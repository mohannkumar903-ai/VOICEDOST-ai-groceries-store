# VOICE DOST Security Specification (Phase 0)

## 1. Data Invariants
1. **Catalog Integrity**: `/products/{productId}` is publicly readable, but only verified admins can create, update, or delete products. Price must be `> 0`, `mrp >= price`, and `stock >= 0`.
2. **PII Isolation**: `/users/{userId}` contains private PII (`email`, `phone`). Only the owning verified user (`request.auth.uid == userId`) or a verified admin can read it. Customers cannot self-assign `role: "admin"`.
3. **Master Gate Subcollections**: `/users/{userId}/addresses/{addressId}` and `/users/{userId}/wishlist/{productId}` require that the parent `/users/{userId}` document exists and that `request.auth.uid == userId` (or admin).
4. **Order Integrity & Terminal State Locking**: Orders can only be created by verified owners for themselves (`userId == request.auth.uid`), with initial `deliveryStatus == "Placed"`, bounded `items` array (`1..50`), and server timestamps (`request.time`). Once `deliveryStatus` is `"Delivered"` or `"Cancelled"`, non-admin updates are strictly blocked; customers may only cancel while `"Placed"`.
5. **No Client-Delegated List Queries**: `allow list` on `/orders` and `/users` explicitly enforces `resource.data.userId == request.auth.uid` (or bootstrapped verified admin) with zero `get()`/`exists()` lookups inside `allow list`.

## 2. The "Dirty Dozen" Adversarial Payloads (Must All Be Denied)
1. **Privilege Escalation (Create User as Admin)**: Customer creates `/users/uid1` with `role: "admin"`.
2. **Role Tampering (Update User Role)**: Customer updates own `/users/uid1` changing `role` to `"admin"`.
3. **Shadow Field Injection (User)**: Customer updates `/users/uid1` adding ghost key `isVerified: true`.
4. **PII Leak (Read Other User)**: Authenticated `uid2` attempts `get` on `/users/uid1`.
5. **Email Spoofing (Unverified Admin Email)**: Token has `email: "vadlapushpa662@gmail.com"` with `email_verified: false`.
6. **Non-Admin Product Mutation**: Regular customer tries to create or lower price on `/products/prod_apples`.
7. **ID Poisoning**: Creating `/orders/<200-char-junk-id>` or invalid chars (`../evil`).
8. **Orphaned Subcollection Write**: Creating `/users/uid1/addresses/addr1` when parent `/users/uid1` does not exist.
9. **Order Identity Spoofing**: `uid2` creates an order with `userId: "uid1"`.
10. **Order State Shortcutting**: Customer creates an order with `deliveryStatus: "Delivered"` or updates `"Placed"` -> `"Delivered"`.
11. **Terminal State Violation**: Customer tries to update an order already marked `"Delivered"`.
12. **Array / Value Poisoning & Timestamp Forgery**: Creating an order with 60 items, negative `total`, or client-forged `createdAt` not equal to `request.time`.
