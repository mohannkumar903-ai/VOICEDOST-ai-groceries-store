import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  ConfirmationResult,
  createUserWithEmailAndPassword,
  getMultiFactorResolver,
  GoogleAuthProvider,
  linkWithPhoneNumber,
  linkWithPopup,
  multiFactor,
  MultiFactorError,
  MultiFactorResolver,
  PhoneAuthProvider,
  PhoneMultiFactorGenerator,
  PhoneMultiFactorInfo,
  RecaptchaVerifier,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPhoneNumber,
  signInWithPopup,
  signOut as firebaseSignOut,
  User,
} from 'firebase/auth';
import {
  auth,
  BOOTSTRAPPED_ADMIN_EMAIL,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from './firebase';
import {
  Address,
  CartItem,
  DeliveryStatus,
  LoyaltyTransaction,
  LoyaltyVoucher,
  Order,
  PaymentStatus,
  Product,
  UserProfile,
} from '../types';
import { DEFAULT_LANGUAGE, isValidLanguageCode, LanguageCode } from '../utils/i18n';
import { FLAGSHIP_PRODUCTS } from '../data/seedCatalog';
import {
  extractMfaFactorSummaries,
  isMultiFactorRequiredError,
  MfaFactorSummary,
  normalizeMfaDisplayName,
} from '../utils/phoneAuth';

let activeRecaptchaVerifier: RecaptchaVerifier | null = null;

function clearRecaptchaVerifier() {
  if (activeRecaptchaVerifier) {
    try {
      activeRecaptchaVerifier.clear();
    } catch {
      // Ignore cleanup errors if element unmounted
    }
    activeRecaptchaVerifier = null;
  }
}

function getOrCreateRecaptchaVerifier(containerId: string): RecaptchaVerifier {
  clearRecaptchaVerifier();
  activeRecaptchaVerifier = new RecaptchaVerifier(auth, containerId, {
    size: 'invisible',
  });
  return activeRecaptchaVerifier;
}

function timestampToIso(value: unknown): string {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (typeof value === 'string') return value;
  return new Date().toISOString();
}

export function isUserBootstrappedAdmin(user: User | null): boolean {
  return Boolean(
    user &&
      user.emailVerified &&
      user.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase()
  );
}

export async function signInWithGoogle(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  await ensureUserProfile(result.user);
  return result.user;
}

export async function switchGoogleAccount(): Promise<User> {
  const pickerProvider = new GoogleAuthProvider();
  pickerProvider.setCustomParameters({ prompt: 'select_account' });
  const result = await signInWithPopup(auth, pickerProvider);
  await ensureUserProfile(result.user);
  return result.user;
}

export async function signInWithEmailPassword(email: string, password: string): Promise<User> {
  const result = await signInWithEmailAndPassword(auth, email, password);
  await ensureUserProfile(result.user);
  return result.user;
}

export async function signUpWithEmailPassword(email: string, password: string): Promise<User> {
  const result = await createUserWithEmailAndPassword(auth, email, password);
  try {
    await sendEmailVerification(result.user);
  } catch {
    // Non-fatal if rate-limited; user can trigger resend from Account Security
  }
  await ensureUserProfile(result.user);
  return result.user;
}

export async function resendCurrentUserVerificationEmail(): Promise<void> {
  if (!auth.currentUser) {
    throw new Error('Sign in first to send an email verification link.');
  }
  await sendEmailVerification(auth.currentUser);
}

export async function startPhoneOtpSignIn(
  phoneE164: string,
  recaptchaContainerId: string
): Promise<ConfirmationResult> {
  const verifier = getOrCreateRecaptchaVerifier(recaptchaContainerId);
  try {
    return await signInWithPhoneNumber(auth, phoneE164, verifier);
  } catch (err) {
    clearRecaptchaVerifier();
    throw err;
  }
}

export async function startLinkPhoneNumber(
  phoneE164: string,
  recaptchaContainerId: string
): Promise<ConfirmationResult> {
  if (!auth.currentUser) {
    throw new Error('Sign in first before linking a phone number.');
  }
  const verifier = getOrCreateRecaptchaVerifier(recaptchaContainerId);
  try {
    return await linkWithPhoneNumber(auth.currentUser, phoneE164, verifier);
  } catch (err) {
    clearRecaptchaVerifier();
    throw err;
  }
}

export async function verifyPhoneOtpConfirmation(
  confirmation: ConfirmationResult,
  otpCode: string
): Promise<User> {
  const result = await confirmation.confirm(otpCode);
  clearRecaptchaVerifier();
  await ensureUserProfile(result.user);
  return result.user;
}

export async function linkGoogleToCurrentUser(): Promise<User> {
  if (!auth.currentUser) {
    throw new Error('Sign in with your phone number first to link a Gmail account.');
  }
  const result = await linkWithPopup(auth.currentUser, googleProvider);
  await ensureUserProfile(result.user);
  return result.user;
}

/**
 * Returns the current signed-in user's enrolled Firebase Multi-Factor Authentication factors.
 */
export function getEnrolledMfaFactors(user: User | null): MfaFactorSummary[] {
  if (!user) return [];
  try {
    const enrolled = multiFactor(user).enrolledFactors as Array<
      PhoneMultiFactorInfo & { phoneNumber?: string }
    >;
    return extractMfaFactorSummaries(enrolled);
  } catch {
    return [];
  }
}

/**
 * Step 1 of Firebase SMS MFA Enrollment:
 * Gets a MultiFactorSession and sends an SMS verification code to the user's second-factor phone.
 */
export async function startSmsMfaEnrollment(
  phoneE164: string,
  recaptchaContainerId: string
): Promise<string> {
  const currentUser = auth.currentUser;
  if (!currentUser) {
    throw new Error('Sign in first before enrolling 2-Step SMS Verification.');
  }
  const session = await multiFactor(currentUser).getSession();
  const verifier = getOrCreateRecaptchaVerifier(recaptchaContainerId);
  const phoneAuthProvider = new PhoneAuthProvider(auth);
  try {
    return await phoneAuthProvider.verifyPhoneNumber(
      { phoneNumber: phoneE164, session },
      verifier
    );
  } catch (err) {
    clearRecaptchaVerifier();
    throw err;
  }
}

/**
 * Step 2 of Firebase SMS MFA Enrollment:
 * Builds PhoneAuthCredential -> PhoneMultiFactorGenerator.assertion -> multiFactor(user).enroll().
 */
export async function completeSmsMfaEnrollment(
  verificationId: string,
  otpCode: string,
  displayName: string
): Promise<User> {
  const currentUser = auth.currentUser;
  if (!currentUser) {
    throw new Error('Sign in first before completing 2-Step SMS Verification.');
  }
  const cred = PhoneAuthProvider.credential(verificationId, otpCode);
  const assertion = PhoneMultiFactorGenerator.assertion(cred);
  await multiFactor(currentUser).enroll(assertion, normalizeMfaDisplayName(displayName));
  clearRecaptchaVerifier();
  await currentUser.reload();
  return auth.currentUser || currentUser;
}

/**
 * Removes an enrolled SMS second factor by its factor UID.
 */
export async function unenrollSmsMfaFactor(factorUid: string): Promise<User> {
  const currentUser = auth.currentUser;
  if (!currentUser) {
    throw new Error('Sign in first to manage enrolled 2-Step Verification devices.');
  }
  const target = multiFactor(currentUser).enrolledFactors.find((f) => f.uid === factorUid);
  if (!target) {
    throw new Error('Selected 2-Step Verification factor was not found.');
  }
  await multiFactor(currentUser).unenroll(target);
  await currentUser.reload();
  return auth.currentUser || currentUser;
}

/**
 * Converts a Firebase auth/multi-factor-auth-required error into a MultiFactorResolver.
 */
export function extractMultiFactorResolver(error: unknown): MultiFactorResolver | null {
  if (!isMultiFactorRequiredError(error)) return null;
  try {
    return getMultiFactorResolver(auth, error as MultiFactorError);
  } catch {
    return null;
  }
}

/**
 * Step 1 of Firebase SMS MFA Sign-In Challenge:
 * Sends the SMS verification code to the chosen enrolled MultiFactorInfo hint.
 */
export async function sendSmsMfaChallengeCode(
  resolver: MultiFactorResolver,
  hintIndex: number,
  recaptchaContainerId: string
): Promise<string> {
  const selectedHint = resolver.hints[hintIndex] || resolver.hints[0];
  if (!selectedHint) {
    throw new Error('No enrolled second-factor phone number was found for this account.');
  }
  const verifier = getOrCreateRecaptchaVerifier(recaptchaContainerId);
  const phoneAuthProvider = new PhoneAuthProvider(auth);
  try {
    return await phoneAuthProvider.verifyPhoneNumber(
      { multiFactorHint: selectedHint, session: resolver.session },
      verifier
    );
  } catch (err) {
    clearRecaptchaVerifier();
    throw err;
  }
}

/**
 * Step 2 of Firebase SMS MFA Sign-In Challenge:
 * Resolves sign-in with PhoneAuthProvider.credential + PhoneMultiFactorGenerator.assertion.
 */
export async function resolveSmsMfaSignIn(
  resolver: MultiFactorResolver,
  verificationId: string,
  otpCode: string
): Promise<User> {
  const cred = PhoneAuthProvider.credential(verificationId, otpCode);
  const assertion = PhoneMultiFactorGenerator.assertion(cred);
  const result = await resolver.resolveSignIn(assertion);
  clearRecaptchaVerifier();
  await ensureUserProfile(result.user);
  return result.user;
}

export async function signOutUser(): Promise<void> {
  clearRecaptchaVerifier();
  await firebaseSignOut(auth);
}

export async function ensureUserProfile(user: User): Promise<UserProfile> {
  const userPath = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const data = snap.data();
      const mergedEmail = String(data.email || user.email || '').slice(0, 160);
      const mergedPhone = String(data.phone || user.phoneNumber || '').slice(0, 24);
      const mergedName = String(
        data.displayName || user.displayName || (mergedPhone ? `Shopper ${mergedPhone.slice(-4)}` : 'Shopper')
      ).slice(0, 100);

      // Sync newly linked Gmail or Phone Number into existing Firestore profile
      if (
        (user.email && !data.email) ||
        (user.phoneNumber && !data.phone)
      ) {
        await updateDoc(ref, {
          displayName: mergedName,
          email: mergedEmail,
          phone: mergedPhone,
          updatedAt: serverTimestamp(),
        });
      }

      return {
        uid: user.uid,
        displayName: mergedName,
        email: mergedEmail,
        phone: mergedPhone,
        role: data.role === 'admin' ? 'admin' : 'customer',
        createdAt: timestampToIso(data.createdAt),
        updatedAt: timestampToIso(data.updatedAt),
      };
    }

    const role: 'customer' | 'admin' = isUserBootstrappedAdmin(user) ? 'admin' : 'customer';
    const phone = (user.phoneNumber || '').slice(0, 24);
    const email = (user.email || '').slice(0, 160);
    const displayName = (
      user.displayName ||
      user.email?.split('@')[0] ||
      (phone ? `Shopper ${phone.slice(-4)}` : 'Shopper')
    ).slice(0, 100);

    await setDoc(ref, {
      uid: user.uid,
      displayName,
      email,
      phone,
      role,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    return {
      uid: user.uid,
      displayName,
      email,
      phone,
      role,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }
}

export async function updateUserProfileRecord(
  userId: string,
  updates: { displayName: string; phone: string }
): Promise<void> {
  const path = `users/${userId}`;
  try {
    await updateDoc(doc(db, 'users', userId), {
      displayName: updates.displayName.trim().slice(0, 100),
      phone: updates.phone.trim().slice(0, 24),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function subscribeProducts(
  onData: (products: Product[]) => void,
  onError?: (err: Error) => void
) {
  const path = 'products';
  return onSnapshot(
    collection(db, path),
    (snapshot) => {
      const list: Product[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          name: String(data.name || ''),
          category: data.category,
          description: String(data.description || ''),
          unit: String(data.unit || ''),
          price: Number(data.price || 0),
          mrp: Number(data.mrp || data.price || 0),
          stock: Math.max(0, Math.round(Number(data.stock || 0))),
          imageUrl: String(data.imageUrl || ''),
          isPopular: Boolean(data.isPopular),
          isSpecialOffer: Boolean(data.isSpecialOffer),
          offerLabel: typeof data.offerLabel === 'string' ? data.offerLabel : undefined,
          createdAt: timestampToIso(data.createdAt),
          updatedAt: timestampToIso(data.updatedAt),
        };
      });
      onData(list);
    },
    (error) => {
      if (onError) {
        onError(error);
      } else {
        handleFirestoreError(error, OperationType.LIST, path);
      }
    }
  );
}

export async function seedCatalogToFirestore(): Promise<void> {
  const path = 'products';
  try {
    const batch = writeBatch(db);
    for (const product of FLAGSHIP_PRODUCTS) {
      const ref = doc(db, 'products', product.id);
      const payload: Record<string, unknown> = {
        id: product.id,
        name: product.name.slice(0, 120),
        category: product.category,
        description: product.description.slice(0, 600),
        unit: product.unit.slice(0, 40),
        price: Number(product.price),
        mrp: Math.max(Number(product.price), Number(product.mrp)),
        stock: Math.max(0, Math.round(Number(product.stock))),
        imageUrl: product.imageUrl.slice(0, 500),
        isPopular: Boolean(product.isPopular),
        isSpecialOffer: Boolean(product.isSpecialOffer),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (product.offerLabel) {
        payload.offerLabel = product.offerLabel.slice(0, 60);
      }
      batch.set(ref, payload);
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveProductToFirestore(product: Product, isNew: boolean): Promise<void> {
  const path = `products/${product.id}`;
  const ref = doc(db, 'products', product.id);
  const price = Math.max(1, Number(product.price));
  const mrp = Math.max(price, Number(product.mrp));
  const stock = Math.max(0, Math.round(Number(product.stock)));

  try {
    if (isNew) {
      const payload: Record<string, unknown> = {
        id: product.id,
        name: product.name.trim().slice(0, 120),
        category: product.category,
        description: product.description.trim().slice(0, 600),
        unit: product.unit.trim().slice(0, 40),
        price,
        mrp,
        stock,
        imageUrl: product.imageUrl.trim().slice(0, 500),
        isPopular: Boolean(product.isPopular),
        isSpecialOffer: Boolean(product.isSpecialOffer),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (product.offerLabel && product.offerLabel.trim()) {
        payload.offerLabel = product.offerLabel.trim().slice(0, 60);
      }
      await setDoc(ref, payload);
    } else {
      // Base MRP is fixed & immutable; only offer price (<= MRP), offer flags, stock, and metadata update
      const updates: Record<string, unknown> = {
        name: product.name.trim().slice(0, 120),
        category: product.category,
        description: product.description.trim().slice(0, 600),
        unit: product.unit.trim().slice(0, 40),
        price,
        stock,
        imageUrl: product.imageUrl.trim().slice(0, 500),
        isPopular: Boolean(product.isPopular),
        isSpecialOffer: Boolean(product.isSpecialOffer),
        updatedAt: serverTimestamp(),
      };
      if (product.offerLabel && product.offerLabel.trim()) {
        updates.offerLabel = product.offerLabel.trim().slice(0, 60);
      }
      await updateDoc(ref, updates);
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteProductFromFirestore(productId: string): Promise<void> {
  const path = `products/${productId}`;
  try {
    await deleteDoc(doc(db, 'products', productId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribeUserAddresses(userId: string, onData: (addresses: Address[]) => void) {
  const path = `users/${userId}/addresses`;
  const q = query(collection(db, path), where('userId', '==', userId));
  return onSnapshot(
    q,
    (snapshot) => {
      const list: Address[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          userId: String(data.userId),
          label: String(data.label),
          recipientName: String(data.recipientName),
          phone: String(data.phone),
          street: String(data.street),
          city: String(data.city),
          postalCode: String(data.postalCode),
          isDefault: Boolean(data.isDefault),
          createdAt: timestampToIso(data.createdAt),
          updatedAt: timestampToIso(data.updatedAt),
        };
      });
      onData(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function saveUserAddress(userId: string, address: Address, isNew: boolean): Promise<void> {
  const path = `users/${userId}/addresses/${address.id}`;
  const ref = doc(db, 'users', userId, 'addresses', address.id);
  try {
    if (isNew) {
      await setDoc(ref, {
        id: address.id,
        userId,
        label: address.label.trim().slice(0, 40),
        recipientName: address.recipientName.trim().slice(0, 100),
        phone: address.phone.trim().slice(0, 24),
        street: address.street.trim().slice(0, 240),
        city: address.city.trim().slice(0, 80),
        postalCode: address.postalCode.trim().slice(0, 16),
        isDefault: Boolean(address.isDefault),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        label: address.label.trim().slice(0, 40),
        recipientName: address.recipientName.trim().slice(0, 100),
        phone: address.phone.trim().slice(0, 24),
        street: address.street.trim().slice(0, 240),
        city: address.city.trim().slice(0, 80),
        postalCode: address.postalCode.trim().slice(0, 16),
        isDefault: Boolean(address.isDefault),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteUserAddress(userId: string, addressId: string): Promise<void> {
  const path = `users/${userId}/addresses/${addressId}`;
  try {
    await deleteDoc(doc(db, 'users', userId, 'addresses', addressId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribeUserWishlist(userId: string, onData: (productIds: string[]) => void) {
  const path = `users/${userId}/wishlist`;
  const q = query(collection(db, path), where('userId', '==', userId));
  return onSnapshot(
    q,
    (snapshot) => {
      onData(snapshot.docs.map((d) => String(d.data().productId || d.id)));
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function toggleWishlistInFirestore(
  userId: string,
  productId: string,
  currentlySaved: boolean
): Promise<void> {
  const path = `users/${userId}/wishlist/${productId}`;
  const ref = doc(db, 'users', userId, 'wishlist', productId);
  try {
    if (currentlySaved) {
      await deleteDoc(ref);
    } else {
      await setDoc(ref, {
        userId,
        productId,
        addedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, currentlySaved ? OperationType.DELETE : OperationType.CREATE, path);
  }
}

export function subscribeOrders(
  userId: string,
  isAdminView: boolean,
  onData: (orders: Order[]) => void
) {
  const path = 'orders';
  const q = isAdminView
    ? collection(db, path)
    : query(collection(db, path), where('userId', '==', userId));

  return onSnapshot(
    q,
    (snapshot) => {
      const list: Order[] = snapshot.docs
        .map((d) => {
          const data = d.data();
          return {
            id: d.id,
            userId: String(data.userId),
            customerName: String(data.customerName),
            customerEmail: String(data.customerEmail),
            customerPhone: String(data.customerPhone),
            deliveryAddress: String(data.deliveryAddress),
            items: Array.isArray(data.items) ? data.items : [],
            subtotal: Number(data.subtotal || 0),
            deliveryFee: Number(data.deliveryFee || 0),
            discount: Number(data.discount || 0),
            total: Number(data.total || 0),
            paymentMethod: data.paymentMethod,
            paymentReference: typeof data.paymentReference === 'string' ? data.paymentReference : undefined,
            paymentStatus: data.paymentStatus,
            deliveryStatus: data.deliveryStatus,
            createdAt: timestampToIso(data.createdAt),
            updatedAt: timestampToIso(data.updatedAt),
          };
        })
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      onData(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function createOrderInFirestore(order: Order): Promise<void> {
  const path = `orders/${order.id}`;
  const ref = doc(db, 'orders', order.id);
  try {
    const payload: Record<string, unknown> = {
      id: order.id,
      userId: order.userId,
      customerName: order.customerName.trim().slice(0, 100),
      customerEmail: order.customerEmail.trim().slice(0, 160),
      customerPhone: order.customerPhone.trim().slice(0, 24),
      deliveryAddress: order.deliveryAddress.trim().slice(0, 360),
      items: order.items.slice(0, 50),
      subtotal: Number(order.subtotal),
      deliveryFee: Number(order.deliveryFee),
      discount: Number(order.discount),
      total: Number(order.total),
      paymentMethod: order.paymentMethod,
      paymentStatus: order.paymentStatus,
      deliveryStatus: 'Placed',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (order.paymentReference && order.paymentReference.trim()) {
      payload.paymentReference = order.paymentReference.trim().slice(0, 80);
    }
    await setDoc(ref, payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateOrderStatusInFirestore(
  orderId: string,
  deliveryStatus: DeliveryStatus,
  paymentStatus?: PaymentStatus
): Promise<void> {
  const path = `orders/${orderId}`;
  try {
    const payload: Record<string, unknown> = {
      deliveryStatus,
      updatedAt: serverTimestamp(),
    };
    if (paymentStatus) {
      payload.paymentStatus = paymentStatus;
    }
    await updateDoc(doc(db, 'orders', orderId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function subscribeCustomersAdmin(onData: (users: UserProfile[]) => void) {
  const path = 'users';
  return onSnapshot(
    collection(db, path),
    (snapshot) => {
      const list: UserProfile[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          uid: d.id,
          displayName: String(data.displayName || 'Shopper'),
          email: String(data.email || ''),
          phone: typeof data.phone === 'string' ? data.phone : '',
          role: data.role === 'admin' ? 'admin' : 'customer',
          createdAt: timestampToIso(data.createdAt),
          updatedAt: timestampToIso(data.updatedAt),
        };
      });
      onData(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribeUserLoyaltyTransactions(
  userId: string,
  onData: (transactions: LoyaltyTransaction[]) => void
) {
  const path = `users/${userId}/loyaltyTransactions`;
  const q = query(collection(db, path), where('userId', '==', userId));
  return onSnapshot(
    q,
    (snapshot) => {
      const list: LoyaltyTransaction[] = snapshot.docs
        .map((d) => {
          const data = d.data();
          return {
            id: d.id,
            userId: String(data.userId),
            type: data.type === 'redeemed' ? ('redeemed' as const) : ('earned' as const),
            points: Math.max(1, Math.round(Number(data.points || 0))),
            title: String(data.title || 'Dost Points update'),
            orderId: typeof data.orderId === 'string' ? data.orderId : undefined,
            voucherId: typeof data.voucherId === 'string' ? data.voucherId : undefined,
            discountAmount:
              typeof data.discountAmount === 'number' ? data.discountAmount : undefined,
            createdAt: timestampToIso(data.createdAt),
          };
        })
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      onData(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribeUserVouchers(
  userId: string,
  onData: (vouchers: LoyaltyVoucher[]) => void
) {
  const path = `users/${userId}/vouchers`;
  const q = query(collection(db, path), where('userId', '==', userId));
  return onSnapshot(
    q,
    (snapshot) => {
      const list: LoyaltyVoucher[] = snapshot.docs
        .map((d) => {
          const data = d.data();
          return {
            id: d.id,
            userId: String(data.userId),
            code: String(data.code),
            label: String(data.label),
            discountAmount: Number(data.discountAmount || 0),
            minOrderAmount: Number(data.minOrderAmount || 0),
            pointsCost: Math.max(1, Math.round(Number(data.pointsCost || 0))),
            status: data.status === 'used' ? ('used' as const) : ('active' as const),
            usedOrderId: typeof data.usedOrderId === 'string' ? data.usedOrderId : undefined,
            createdAt: timestampToIso(data.createdAt),
            updatedAt: timestampToIso(data.updatedAt),
          };
        })
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      onData(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function recordLoyaltyTransactionInFirestore(
  userId: string,
  tx: LoyaltyTransaction
): Promise<void> {
  const path = `users/${userId}/loyaltyTransactions/${tx.id}`;
  const ref = doc(db, 'users', userId, 'loyaltyTransactions', tx.id);
  try {
    const payload: Record<string, unknown> = {
      id: tx.id,
      userId,
      type: tx.type,
      points: Math.max(1, Math.round(tx.points)),
      title: tx.title.trim().slice(0, 120),
      createdAt: serverTimestamp(),
    };
    if (tx.orderId) payload.orderId = tx.orderId.slice(0, 128);
    if (tx.voucherId) payload.voucherId = tx.voucherId.slice(0, 128);
    if (typeof tx.discountAmount === 'number') payload.discountAmount = tx.discountAmount;
    await setDoc(ref, payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function redeemDostPointsInFirestore(
  userId: string,
  tx: LoyaltyTransaction,
  voucher: LoyaltyVoucher
): Promise<void> {
  const path = `users/${userId}/vouchers/${voucher.id}`;
  try {
    const batch = writeBatch(db);
    const txRef = doc(db, 'users', userId, 'loyaltyTransactions', tx.id);
    const voucherRef = doc(db, 'users', userId, 'vouchers', voucher.id);

    const txPayload: Record<string, unknown> = {
      id: tx.id,
      userId,
      type: 'redeemed',
      points: Math.max(1, Math.round(tx.points)),
      title: tx.title.trim().slice(0, 120),
      voucherId: voucher.id,
      discountAmount: Number(voucher.discountAmount),
      createdAt: serverTimestamp(),
    };

    const voucherPayload: Record<string, unknown> = {
      id: voucher.id,
      userId,
      code: voucher.code.trim().slice(0, 40),
      label: voucher.label.trim().slice(0, 80),
      discountAmount: Number(voucher.discountAmount),
      minOrderAmount: Number(voucher.minOrderAmount),
      pointsCost: Math.max(1, Math.round(voucher.pointsCost)),
      status: 'active',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    batch.set(txRef, txPayload);
    batch.set(voucherRef, voucherPayload);
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function markVoucherUsedInFirestore(
  userId: string,
  voucherId: string,
  orderId: string
): Promise<void> {
  const path = `users/${userId}/vouchers/${voucherId}`;
  try {
    await updateDoc(doc(db, 'users', userId, 'vouchers', voucherId), {
      status: 'used',
      usedOrderId: orderId.slice(0, 128),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export interface CloudSyncPayload {
  cartItems: CartItem[];
  language: LanguageCode;
  githubRepoUrl: string;
  updatedAt: string;
}

export function subscribeUserSyncState(
  userId: string,
  onData: (payload: CloudSyncPayload | null) => void
) {
  const path = `users/${userId}/syncState/primary`;
  const ref = doc(db, 'users', userId, 'syncState', 'primary');
  return onSnapshot(
    ref,
    (snap) => {
      if (!snap.exists()) {
        onData(null);
        return;
      }
      const data = snap.data();
      const rawItems = Array.isArray(data.cartItems) ? data.cartItems : [];
      const cartItems: CartItem[] = rawItems.filter(
        (i: unknown): i is CartItem =>
          Boolean(
            i &&
              typeof i === 'object' &&
              'product' in i &&
              'quantity' in i &&
              (i as CartItem).product?.id
          )
      );
      const language =
        typeof data.language === 'string' && isValidLanguageCode(data.language)
          ? data.language
          : DEFAULT_LANGUAGE;
      const githubRepoUrl = typeof data.githubRepoUrl === 'string' ? data.githubRepoUrl : '';
      onData({
        cartItems,
        language,
        githubRepoUrl,
        updatedAt: timestampToIso(data.updatedAt),
      });
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, path);
    }
  );
}

export async function saveUserSyncStateInFirestore(
  userId: string,
  payload: {
    cartItems: CartItem[];
    language: LanguageCode;
    githubRepoUrl: string;
  }
): Promise<void> {
  const path = `users/${userId}/syncState/primary`;
  const ref = doc(db, 'users', userId, 'syncState', 'primary');
  try {
    await setDoc(ref, {
      id: 'primary',
      userId,
      cartItems: payload.cartItems.slice(0, 50),
      language: payload.language,
      githubRepoUrl: payload.githubRepoUrl.trim().slice(0, 240),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

