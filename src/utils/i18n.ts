import { GroceryCategory } from '../types';

export type LanguageCode = 'en' | 'hi' | 'te' | 'ta' | 'kn' | 'mr';

export interface LanguageOption {
  code: LanguageCode;
  name: string;
  nativeName: string;
  shortLabel: string;
  speechLang: string;
}

export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  { code: 'en', name: 'English', nativeName: 'English', shortLabel: 'EN', speechLang: 'en-IN' },
  { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी', shortLabel: 'हि', speechLang: 'hi-IN' },
  { code: 'te', name: 'Telugu', nativeName: 'తెలుగు', shortLabel: 'తె', speechLang: 'te-IN' },
  { code: 'ta', name: 'Tamil', nativeName: 'தமிழ்', shortLabel: 'த', speechLang: 'ta-IN' },
  { code: 'kn', name: 'Kannada', nativeName: 'ಕನ್ನಡ', shortLabel: 'ಕ', speechLang: 'kn-IN' },
  { code: 'mr', name: 'Marathi', nativeName: 'मराठी', shortLabel: 'म', speechLang: 'mr-IN' },
];

export const DEFAULT_LANGUAGE: LanguageCode = 'en';

export function isValidLanguageCode(value: string | null | undefined): value is LanguageCode {
  return SUPPORTED_LANGUAGES.some((lang) => lang.code === value);
}

export function getLanguageOption(code: LanguageCode): LanguageOption {
  return SUPPORTED_LANGUAGES.find((l) => l.code === code) || SUPPORTED_LANGUAGES[0];
}

export interface TranslationStrings {
  nav: {
    shop: string;
    categories: string;
    aiAssistant: string;
    account: string;
    admin: string;
    cart: string;
    languageLabel: string;
  };
  search: {
    placeholder: string;
    speak: string;
    aiChat: string;
    signInSignUp: string;
  };
  hero: {
    eyebrow: string;
    headline: string;
    subcopy: string;
    shopNow: string;
    startVoice: string;
    askAiChat: string;
    statDeliveryTitle: string;
    statDeliverySub: string;
    statItemsSub: string;
    statFreeTitle: string;
    statFreeSub: string;
    bannerCaption: string;
    bannerHint: string;
  };
  catalog: {
    eyebrow: string;
    headingDefault: string;
    headingOffers: string;
    specialOffers: string;
    allGroceries: string;
    sortFeatured: string;
    sortPriceAsc: string;
    sortPriceDesc: string;
    sortDiscount: string;
    resetFilters: string;
    noMatchTitle: string;
    noMatchSub: string;
    showAll: string;
    askAi: string;
    mrpLabel: string;
    savePrefix: string;
    offSuffix: string;
    inStock: string;
    outOfStock: string;
    soldOut: string;
    addBtn: string;
    onlyLeftPrefix: string;
    onlyLeftSuffix: string;
    inclTaxes: string;
    indianPricesNote: string;
  };
  categories: Record<GroceryCategory, string>;
  voiceStrip: {
    eyebrow: string;
    heading: string;
    subcopy: string;
    openVoice: string;
    openChat: string;
  };
  voiceModal: {
    title: string;
    subtitle: string;
    switchToChat: string;
    listening: string;
    thinking: string;
    tapToSpeak: string;
    typeOrChoose: string;
    inputPlaceholder: string;
    runBtn: string;
    trySaying: string;
    youSaid: string;
    viewCart: string;
    cheapestFound: string;
    addToCart: string;
    filteredTo: string;
    browseNow: string;
    sampleCommands: [string, string, string, string];
  };
  chatDrawer: {
    title: string;
    subtitle: string;
    switchToVoice: string;
    welcome: string;
    thinking: string;
    quickQuestions: string;
    inputPlaceholder: string;
    addAll: string;
    suggestedList: string;
    starterPrompts: [string, string, string, string];
  };
  footer: {
    tagline: string;
    note: string;
  };
}

export const TRANSLATIONS: Record<LanguageCode, TranslationStrings> = {
  en: {
    nav: {
      shop: 'Shop',
      categories: 'Categories',
      aiAssistant: 'AI Assistant',
      account: 'Account',
      admin: 'Admin',
      cart: 'Cart',
      languageLabel: 'Select language',
    },
    search: {
      placeholder: 'Search apples, milk, basmati rice, spinach, snacks...',
      speak: 'Speak',
      aiChat: 'AI Chat',
      signInSignUp: 'Sign In / Sign Up',
    },
    hero: {
      eyebrow: 'Shop Smart · With AI · ₹ Indian Prices',
      headline: 'Fresh daily groceries ordered in seconds with your voice.',
      subcopy:
        'Your groceries. Your voice. Your AI. Shop in English, Hindi, Telugu, Tamil, Kannada, or Marathi with transparent Indian MRP prices and 10-minute doorstep delivery.',
      shopNow: 'Shop Now',
      startVoice: 'Start Voice Shopping',
      askAiChat: 'AI Chat Assistant',
      statDeliveryTitle: '10–15 min',
      statDeliverySub: 'Express delivery',
      statItemsSub: '11 fresh categories',
      statFreeTitle: 'Free ₹299+',
      statFreeSub: 'Zero delivery fee',
      bannerCaption: 'VOICE DOST · YOUR GROCERIES. YOUR VOICE. YOUR AI.',
      bannerHint: 'Try saying: “I want one kilogram of apples” or “Find the cheapest rice.”',
    },
    catalog: {
      eyebrow: 'Daily Fresh Aisle · Best Indian Market Prices (₹)',
      headingDefault: 'Popular Groceries & Categories',
      headingOffers: 'Special Offers & Daily Savings',
      specialOffers: 'Special Offers',
      allGroceries: 'All Groceries',
      sortFeatured: 'Featured & Popular',
      sortPriceAsc: 'Price: Low to High',
      sortPriceDesc: 'Price: High to Low',
      sortDiscount: 'Biggest Savings',
      resetFilters: 'Reset filters',
      noMatchTitle: 'No groceries matched your filter',
      noMatchSub: 'Try clearing your search or ask our AI assistant to recommend a substitute.',
      showAll: 'Show All Groceries',
      askAi: 'Ask AI Assistant',
      mrpLabel: 'MRP',
      savePrefix: 'Save',
      offSuffix: '% off',
      inStock: 'In stock',
      outOfStock: 'Out of stock',
      soldOut: 'Sold Out',
      addBtn: '+ Add',
      onlyLeftPrefix: 'Only',
      onlyLeftSuffix: 'left',
      inclTaxes: 'Inclusive of all taxes',
      indianPricesNote: 'All prices in Indian Rupees (₹ INR)',
    },
    categories: {
      Fruits: 'Fruits',
      Vegetables: 'Vegetables',
      'Milk and dairy': 'Milk and dairy',
      'Ice creams': 'Ice creams',
      'Soft drinks': 'Soft drinks',
      Snacks: 'Snacks',
      Beverages: 'Beverages',
      'Rice and grains': 'Rice and grains',
      'Bakery products': 'Bakery products',
      'Household essentials': 'Household essentials',
      'Personal care': 'Personal care',
    },
    voiceStrip: {
      eyebrow: 'Multilingual AI Shopping Assistant',
      heading: 'Just tell VOICE DOST what you need in your language.',
      subcopy:
        'Speak or type in English, Hindi, Telugu, Tamil, Kannada, or Marathi. Our AI assistant adds exact quantities to your cart, filters categories, and compares Indian prices instantly.',
      openVoice: 'Open AI Voice Assistant',
      openChat: 'Build a List with AI Chat',
    },
    voiceModal: {
      title: 'VOICE DOST · AI Voice Assistant',
      subtitle: 'Speak in your language to add groceries, filter aisles, or find lowest ₹ prices',
      switchToChat: 'Switch to AI Chat',
      listening: 'Listening… speak your grocery request',
      thinking: 'Understanding your request with Gemini AI…',
      tapToSpeak: 'Tap microphone or type a command below',
      typeOrChoose: 'Type or choose a voice command below',
      inputPlaceholder: 'e.g. "I want one kilogram of apples."',
      runBtn: 'Run',
      trySaying: 'Try saying:',
      youSaid: 'You said:',
      viewCart: 'View Cart',
      cheapestFound: 'Cheapest match found:',
      addToCart: '+ Add to Cart',
      filteredTo: 'Filtered store to',
      browseNow: 'Browse now',
      sampleCommands: [
        'I want one kilogram of apples.',
        'Add milk to my cart.',
        'Show me vegetables.',
        'Find the cheapest rice.',
      ],
    },
    chatDrawer: {
      title: 'VOICE DOST AI Assistant',
      subtitle: 'Multilingual grocery advisor & smart list builder',
      switchToVoice: 'Voice Mode',
      welcome:
        'Namaste! I am your VOICE DOST AI assistant. Ask me in English or any Indian language to find products, compare ₹ prices, suggest recipes, or build a ready-to-buy shopping list.',
      thinking: 'Thinking of the freshest options...',
      quickQuestions: 'Quick questions:',
      inputPlaceholder: 'Ask for recipes, ₹ prices, or a shopping list...',
      addAll: 'Add All',
      suggestedList: 'Suggested Shopping List',
      starterPrompts: [
        'Help me prepare a healthy breakfast shopping list.',
        'What is the cheapest rice and dal combo you have?',
        'Suggest fresh snacks under ₹100.',
        'What ingredients do I need for palak paneer?',
      ],
    },
    footer: {
      tagline: 'Your Groceries. Your Voice. Your AI.',
      note: 'Indian MRP prices in ₹ · Fresh produce, dairy & essentials · UPI, Online & Cash on Delivery.',
    },
  },
  hi: {
    nav: {
      shop: 'शॉप',
      categories: 'श्रेणियाँ',
      aiAssistant: 'AI सहायक',
      account: 'खाता',
      admin: 'एडमिन',
      cart: 'कार्ट',
      languageLabel: 'भाषा चुनें',
    },
    search: {
      placeholder: 'सेब, दूध, बासमती चावल, पालक, स्नैक्स खोजें...',
      speak: 'बोलें',
      aiChat: 'AI चैट',
      signInSignUp: 'लॉगिन / साइन अप',
    },
    hero: {
      eyebrow: 'स्मार्ट शॉपिंग · AI के साथ · ₹ भारतीय कीमतें',
      headline: 'अपनी आवाज़ से सेकंडों में ताज़ा रोज़मर्रा का राशन मँगवाएँ।',
      subcopy:
        'आपका किराना। आपकी आवाज़। आपका AI। हिन्दी, अंग्रेज़ी, तेलुगु, तमिल, कन्नड़ या मराठी में बोलकर ऑर्डर करें — सही भारतीय MRP कीमतों और 10 मिनट डिलीवरी के साथ।',
      shopNow: 'अभी खरीदें',
      startVoice: 'वॉइस शॉपिंग शुरू करें',
      askAiChat: 'AI चैट सहायक',
      statDeliveryTitle: '10–15 मिनट',
      statDeliverySub: 'तेज़ डिलीवरी',
      statItemsSub: '11 ताज़ा श्रेणियाँ',
      statFreeTitle: 'फ्री ₹299+',
      statFreeSub: 'कोई डिलीवरी शुल्क नहीं',
      bannerCaption: 'VOICE DOST · आपका किराना। आपकी आवाज़। आपका AI।',
      bannerHint: 'बोलकर देखें: “मुझे एक किलो सेब चाहिए” या “सबसे सस्ता चावल दिखाओ।”',
    },
    catalog: {
      eyebrow: 'ताज़ा किराना स्टोर · किफ़ायती भारतीय कीमतें (₹)',
      headingDefault: 'लोकप्रिय किराना और श्रेणियाँ',
      headingOffers: 'विशेष ऑफ़र और रोज़ाना बचत',
      specialOffers: 'विशेष ऑफ़र',
      allGroceries: 'सभी सामान',
      sortFeatured: 'लोकप्रिय पहले',
      sortPriceAsc: 'कीमत: कम से ज़्यादा',
      sortPriceDesc: 'कीमत: ज़्यादा से कम',
      sortDiscount: 'सबसे ज़्यादा बचत',
      resetFilters: 'फ़िल्टर हटाएँ',
      noMatchTitle: 'कोई सामान नहीं मिला',
      noMatchSub: 'खोज बदलें या हमारे AI सहायक से विकल्प पूछें।',
      showAll: 'सभी सामान दिखाएँ',
      askAi: 'AI सहायक से पूछें',
      mrpLabel: 'MRP',
      savePrefix: 'बचत',
      offSuffix: '% छूट',
      inStock: 'उपलब्ध',
      outOfStock: 'स्टॉक समाप्त',
      soldOut: 'बिक गया',
      addBtn: '+ जोड़ें',
      onlyLeftPrefix: 'केवल',
      onlyLeftSuffix: 'बचे हैं',
      inclTaxes: 'सभी करों सहित',
      indianPricesNote: 'सभी कीमतें भारतीय रुपये (₹ INR) में',
    },
    categories: {
      Fruits: 'फल',
      Vegetables: 'सब्ज़ियाँ',
      'Milk and dairy': 'दूध और डेयरी',
      'Ice creams': 'आइसक्रीम',
      'Soft drinks': 'सॉफ्ट ड्रिंक्स',
      Snacks: 'स्नैक्स',
      Beverages: 'पेय पदार्थ',
      'Rice and grains': 'चावल और अनाज',
      'Bakery products': 'बेकरी उत्पाद',
      'Household essentials': 'घरेलू सामान',
      'Personal care': 'पर्सनल केयर',
    },
    voiceStrip: {
      eyebrow: 'बहुभाषी AI शॉपिंग सहायक',
      heading: 'बस अपनी भाषा में VOICE DOST को बताएँ क्या चाहिए।',
      subcopy:
        'हिन्दी, अंग्रेज़ी या अपनी क्षेत्रीय भाषा में बोलें या लिखें। हमारा AI सहायक तुरंत कार्ट में सामान जोड़ता है और सबसे सस्ती ₹ कीमतें ढूँढता है।',
      openVoice: 'AI वॉइस सहायक खोलें',
      openChat: 'AI चैट से लिस्ट बनाएँ',
    },
    voiceModal: {
      title: 'VOICE DOST · AI वॉइस सहायक',
      subtitle: 'सामान जोड़ने या सबसे कम ₹ कीमत जानने के लिए अपनी भाषा में बोलें',
      switchToChat: 'AI चैट पर जाएँ',
      listening: 'सुन रहा हूँ… अपना ऑर्डर बोलें',
      thinking: 'Gemini AI आपका अनुरोध समझ रहा है…',
      tapToSpeak: 'माइक दबाएँ या नीचे लिखें',
      typeOrChoose: 'नीचे टाइप करें या उदाहरण चुनें',
      inputPlaceholder: 'उदा. "मुझे एक किलो सेब चाहिए।"',
      runBtn: 'भेजें',
      trySaying: 'इन्हें बोलकर देखें:',
      youSaid: 'आपने कहा:',
      viewCart: 'कार्ट देखें',
      cheapestFound: 'सबसे सस्ता विकल्प मिला:',
      addToCart: '+ कार्ट में जोड़ें',
      filteredTo: 'दिखाई जा रही श्रेणी:',
      browseNow: 'अभी देखें',
      sampleCommands: [
        'मुझे एक किलो सेब चाहिए।',
        'मेरे कार्ट में दूध जोड़ो।',
        'मुझे सब्ज़ियाँ दिखाओ।',
        'सबसे सस्ता चावल ढूँढो।',
      ],
    },
    chatDrawer: {
      title: 'VOICE DOST AI सहायक',
      subtitle: 'बहुभाषी किराना गाइड और स्मार्ट शॉपिंग लिस्ट',
      switchToVoice: 'वॉइस मोड',
      welcome:
        'नमस्ते! मैं आपका VOICE DOST AI सहायक हूँ। मुझसे हिन्दी या किसी भी भारतीय भाषा में उत्पाद खोजने, ₹ कीमतों की तुलना करने, या शॉपिंग लिस्ट बनवाने के लिए पूछें।',
      thinking: 'ताज़ा विकल्प खोज रहा हूँ...',
      quickQuestions: 'जल्दी पूछें:',
      inputPlaceholder: 'रेसिपी, ₹ कीमत या शॉपिंग लिस्ट पूछें...',
      addAll: 'सभी जोड़ें',
      suggestedList: 'सुझाई गई शॉपिंग लिस्ट',
      starterPrompts: [
        'स्वस्थ नाश्ते की शॉपिंग लिस्ट बनाने में मदद करें।',
        'सबसे सस्ता चावल और दाल कौन सा है?',
        '₹100 के अंदर ताज़ा स्नैक्स सुझाएँ।',
        'पालक पनीर बनाने के लिए क्या सामान चाहिए?',
      ],
    },
    footer: {
      tagline: 'आपका किराना। आपकी आवाज़। आपका AI।',
      note: 'भारतीय रुपये (₹) में कीमतें · ताज़ी सब्ज़ियाँ, डेयरी और किराना · UPI, ऑनलाइन व कैश ऑन डिलीवरी।',
    },
  },
  te: {
    nav: {
      shop: 'షాప్',
      categories: 'విభాగాలు',
      aiAssistant: 'AI సహాయకుడు',
      account: 'ఖాతా',
      admin: 'అడ్మిన్',
      cart: 'కార్ట్',
      languageLabel: 'భాష ఎంచుకోండి',
    },
    search: {
      placeholder: 'యాపిల్స్, పాలు, బాస్మతి బియ్యం, పాలకూర వెతకండి...',
      speak: 'మాట్లాడండి',
      aiChat: 'AI చాట్',
      signInSignUp: 'లాగిన్ / సైన్ అప్',
    },
    hero: {
      eyebrow: 'స్మార్ట్ షాపింగ్ · AI తో · ₹ భారతీయ ధరలు',
      headline: 'మీ గొంతుతో క్షణాల్లో తాజా నిత్యావసరాలు ఆర్డర్ చేయండి.',
      subcopy:
        'మీ కిరాణా. మీ గొంతు. మీ AI. తెలుగు, హిందీ, తమిళం, కన్నడ, మరాఠీ లేదా ఇంగ్లీష్‌లో షాపింగ్ చేయండి — నిజమైన భారతీయ ₹ ధరలు మరియు 10 నిమిషాల డెలివరీతో.',
      shopNow: 'ఇప్పుడే కొనండి',
      startVoice: 'వాయిస్ షాపింగ్ ప్రారంభించండి',
      askAiChat: 'AI చాట్ సహాయకుడు',
      statDeliveryTitle: '10–15 నిమి.',
      statDeliverySub: 'వేగవంతమైన డెలివరీ',
      statItemsSub: '11 తాజా విభాగాలు',
      statFreeTitle: 'ఉచితం ₹299+',
      statFreeSub: 'డెలివరీ ఛార్జీ లేదు',
      bannerCaption: 'VOICE DOST · మీ కిరాణా. మీ గొంతు. మీ AI.',
      bannerHint: 'ఇలా చెప్పండి: “నాకు ఒక కిలో యాపిల్స్ కావాలి” లేదా “అత్యంత చౌకైన బియ్యం చూపించు.”',
    },
    catalog: {
      eyebrow: 'తాజా కిరాణా · సరసమైన భారతీయ ధరలు (₹)',
      headingDefault: 'ప్రసిద్ధ కిరాణా & విభాగాలు',
      headingOffers: 'ప్రత్యేక ఆఫర్లు & పొదుపు',
      specialOffers: 'ప్రత్యేక ఆఫర్లు',
      allGroceries: 'అన్ని వస్తువులు',
      sortFeatured: 'ప్రసిద్ధమైనవి',
      sortPriceAsc: 'ధర: తక్కువ నుండి ఎక్కువ',
      sortPriceDesc: 'ధర: ఎక్కువ నుండి తక్కువ',
      sortDiscount: 'అత్యధిక పొదుపు',
      resetFilters: 'ఫిల్టర్లు తొలగించు',
      noMatchTitle: 'ఏ వస్తువులూ కనబడలేదు',
      noMatchSub: 'శోధన మార్చండి లేదా మా AI సహాయకుడిని అడగండి.',
      showAll: 'అన్ని వస్తువులు చూపించు',
      askAi: 'AI ని అడగండి',
      mrpLabel: 'MRP',
      savePrefix: 'పొదుపు',
      offSuffix: '% తగ్గింపు',
      inStock: 'అందుబాటులో ఉంది',
      outOfStock: 'స్టాక్ లేదు',
      soldOut: 'అమ్ముడైంది',
      addBtn: '+ జోడించు',
      onlyLeftPrefix: 'కేవలం',
      onlyLeftSuffix: 'మాత్రమే',
      inclTaxes: 'అన్ని పన్నులతో కలిపి',
      indianPricesNote: 'అన్ని ధరలు భారతీయ రూపాయల్లో (₹ INR)',
    },
    categories: {
      Fruits: 'పండ్లు',
      Vegetables: 'కూరగాయలు',
      'Milk and dairy': 'పాలు & డైరీ',
      'Ice creams': 'ఐస్ క్రీమ్స్',
      'Soft drinks': 'సాఫ్ట్ డ్రింక్స్',
      Snacks: 'స్నాక్స్',
      Beverages: 'పానీయాలు',
      'Rice and grains': 'బియ్యం & ధాన్యాలు',
      'Bakery products': 'బేకరీ వస్తువులు',
      'Household essentials': 'గృహ అవసరాలు',
      'Personal care': 'వ్యక్తిగత సంరక్షణ',
    },
    voiceStrip: {
      eyebrow: 'బహుభాషా AI షాపింగ్ సహాయకుడు',
      heading: 'మీకు కావలసినది మీ భాషలో VOICE DOST కు చెప్పండి.',
      subcopy:
        'తెలుగు, హిందీ లేదా ఇంగ్లీష్‌లో మాట్లాడండి. మా AI సహాయకుడు వెంటనే కార్ట్‌లో వస్తువులు చేర్చి, ఉత్తమ ₹ ధరలను చూపిస్తుంది.',
      openVoice: 'AI వాయిస్ సహాయకుడు తెరవండి',
      openChat: 'AI చాట్‌తో లిస్ట్ తయారుచేయండి',
    },
    voiceModal: {
      title: 'VOICE DOST · AI వాయిస్ సహాయకుడు',
      subtitle: 'వస్తువులు చేర్చడానికి లేదా తక్కువ ₹ ధరలు తెలుసుకోవడానికి మాట్లాడండి',
      switchToChat: 'AI చాట్‌కు మారండి',
      listening: 'వింటున్నాను… మీ కిరాణా ఆర్డర్ చెప్పండి',
      thinking: 'Gemini AI మీ అభ్యర్థనను అర్థం చేసుకుంటోంది…',
      tapToSpeak: 'మైక్ నొక్కండి లేదా క్రింద టైప్ చేయండి',
      typeOrChoose: 'క్రింద టైప్ చేయండి లేదా ఉదాహరణ ఎంచుకోండి',
      inputPlaceholder: 'ఉదా. "నాకు ఒక కిలో యాపిల్స్ కావాలి."',
      runBtn: 'పంపు',
      trySaying: 'ఇలా అడగండి:',
      youSaid: 'మీరు చెప్పింది:',
      viewCart: 'కార్ట్ చూడండి',
      cheapestFound: 'అత్యంత తక్కువ ధర వస్తువు:',
      addToCart: '+ కార్ట్‌లో చేర్చు',
      filteredTo: 'ఎంచుకున్న విభాగం:',
      browseNow: 'ఇప్పుడు చూడండి',
      sampleCommands: [
        'నాకు ఒక కిలో యాపిల్స్ కావాలి.',
        'నా కార్ట్‌లో పాలు జోడించు.',
        'నాకు కూరగాయలు చూపించు.',
        'అత్యంత చౌకైన బియ్యం కనుగొను.',
      ],
    },
    chatDrawer: {
      title: 'VOICE DOST AI సహాయకుడు',
      subtitle: 'బహుభాషా కిరాణా సలహాదారు & షాపింగ్ లిస్ట్',
      switchToVoice: 'వాయిస్ మోడ్',
      welcome:
        'నమస్కారం! నేను మీ VOICE DOST AI సహాయకుడిని. తెలుగు లేదా ఏ భారతీయ భాషలోనైనా వస్తువులు, ₹ ధరలు, లేదా షాపింగ్ లిస్ట్ అడగండి.',
      thinking: 'తాజా ఎంపికలను వెతుకుతున్నాను...',
      quickQuestions: 'త్వరిత ప్రశ్నలు:',
      inputPlaceholder: 'రెసిపీలు, ₹ ధరలు లేదా షాపింగ్ లిస్ట్ అడగండి...',
      addAll: 'అన్నీ జోడించు',
      suggestedList: 'సూచించిన షాపింగ్ లిస్ట్',
      starterPrompts: [
        'ఆరోగ్యకరమైన అల్పాహార షాపింగ్ లిస్ట్ తయారుచేయండి.',
        'అత్యంత చౌకైన బియ్యం మరియు పప్పు ఏది?',
        '₹100 లోపు తాజా స్నాక్స్ సూచించండి.',
        'పాలక్ పనీర్ చేయడానికి ఏ పదార్థాలు కావాలి?',
      ],
    },
    footer: {
      tagline: 'మీ కిరాణా. మీ గొంతు. మీ AI.',
      note: 'భారతీయ రూపాయల్లో (₹) ధరలు · తాజా కూరగాయలు, పాలు & నిత్యావసరాలు · UPI, ఆన్‌లైన్ & క్యాష్ ఆన్ డెలివరీ.',
    },
  },
  ta: {
    nav: {
      shop: 'கடை',
      categories: 'வகைகள்',
      aiAssistant: 'AI உதவியாளர்',
      account: 'கணக்கு',
      admin: 'நிர்வாகம்',
      cart: 'கூடை',
      languageLabel: 'மொழியைத் தேர்ந்தெடுக்கவும்',
    },
    search: {
      placeholder: 'ஆப்பிள், பால், பாஸ்மதி அரிசி, கீரை தேடுங்கள்...',
      speak: 'பேசு',
      aiChat: 'AI அரட்டை',
      signInSignUp: 'உள்நுழை / பதிவு',
    },
    hero: {
      eyebrow: 'ஸ்மார்ட் ஷாப்பிங் · AI உடன் · ₹ இந்திய விலைகள்',
      headline: 'உங்கள் குரலால் நொடிகளில் புதிய மளிகைப் பொருட்களை ஆர்டர் செய்யுங்கள்.',
      subcopy:
        'உங்கள் மளிகை. உங்கள் குரல். உங்கள் AI. தமிழ், இந்தி, தெலுங்கு, கன்னடம், மராத்தி அல்லது ஆங்கிலத்தில் ஷாப்பிங் செய்யுங்கள் — வெளிப்படையான இந்திய ₹ விலைகள் மற்றும் 10 நிமிட டெலிவரியுடன்.',
      shopNow: 'இப்போதே வாங்குக',
      startVoice: 'குரல் ஷாப்பிங் தொடங்கு',
      askAiChat: 'AI அரட்டை உதவியாளர்',
      statDeliveryTitle: '10–15 நிமிடம்',
      statDeliverySub: 'விரைவு டெலிவரி',
      statItemsSub: '11 புதிய வகைகள்',
      statFreeTitle: 'இலவசம் ₹299+',
      statFreeSub: 'டெலிவரி கட்டணம் இல்லை',
      bannerCaption: 'VOICE DOST · உங்கள் மளிகை. உங்கள் குரல். உங்கள் AI.',
      bannerHint: 'இப்படி சொல்லுங்கள்: “எனக்கு ஒரு கிலோ ஆப்பிள் வேண்டும்” அல்லது “மலிவான அரிசி காட்டு.”',
    },
    catalog: {
      eyebrow: 'புதிய மளிகை · சிறந்த இந்திய விலைகள் (₹)',
      headingDefault: 'பிரபல மளிகை & வகைகள்',
      headingOffers: 'சிறப்பு சலுகைகள் & சேமிப்பு',
      specialOffers: 'சிறப்பு சலுகைகள்',
      allGroceries: 'அனைத்து பொருட்கள்',
      sortFeatured: 'பிரபலமானவை',
      sortPriceAsc: 'விலை: குறைவு முதல் அதிகம்',
      sortPriceDesc: 'விலை: அதிகம் முதல் குறைவு',
      sortDiscount: 'அதிக சேமிப்பு',
      resetFilters: 'வடிகட்டியை மீட்டமை',
      noMatchTitle: 'பொருட்கள் எதுவும் கிடைக்கவில்லை',
      noMatchSub: 'தேடலை மாற்றவும் அல்லது எங்கள் AI உதவியாளரிடம் கேளுங்கள்.',
      showAll: 'அனைத்து பொருட்களையும் காட்டு',
      askAi: 'AI உதவியாளரிடம் கேள்',
      mrpLabel: 'MRP',
      savePrefix: 'சேமிப்பு',
      offSuffix: '% தள்ளுபடி',
      inStock: 'கையிருப்பில் உள்ளது',
      outOfStock: 'கையிருப்பில் இல்லை',
      soldOut: 'விற்றுவிட்டது',
      addBtn: '+ சேர்',
      onlyLeftPrefix: 'வெறும்',
      onlyLeftSuffix: 'மட்டுமே',
      inclTaxes: 'அனைத்து வரிகளும் அடங்கும்',
      indianPricesNote: 'அனைத்து விலைகளும் இந்திய ரூபாயில் (₹ INR)',
    },
    categories: {
      Fruits: 'பழங்கள்',
      Vegetables: 'காய்கறிகள்',
      'Milk and dairy': 'பால் & பால் பொருட்கள்',
      'Ice creams': 'ஐஸ்கிரீம்',
      'Soft drinks': 'குளிர்பானங்கள்',
      Snacks: 'தின்பண்டங்கள்',
      Beverages: 'பானங்கள்',
      'Rice and grains': 'அரிசி & தானியங்கள்',
      'Bakery products': 'பேக்கரி பொருட்கள்',
      'Household essentials': 'வீட்டு அத்தியாவசியங்கள்',
      'Personal care': 'தனிப்பட்ட பராமரிப்பு',
    },
    voiceStrip: {
      eyebrow: 'பன்மொழி AI ஷாப்பிங் உதவியாளர்',
      heading: 'உங்களுக்கு வேண்டியதை உங்கள் மொழியில் VOICE DOST இடம் சொல்லுங்கள்.',
      subcopy:
        'தமிழ், இந்தி அல்லது ஆங்கிலத்தில் பேசுங்கள். எங்கள் AI உதவியாளர் உடனடியாக கூடையில் சேர்த்து சிறந்த ₹ விலைகளைக் காட்டும்.',
      openVoice: 'AI குரல் உதவியாளரைத் திற',
      openChat: 'AI அரட்டையில் பட்டியல் உருவாக்கு',
    },
    voiceModal: {
      title: 'VOICE DOST · AI குரல் உதவியாளர்',
      subtitle: 'பொருட்களைச் சேர்க்க அல்லது குறைந்த ₹ விலைகளைக் காண பேசுங்கள்',
      switchToChat: 'AI அரட்டைக்கு மாறு',
      listening: 'கேட்கிறேன்… உங்கள் மளிகை ஆர்டரைச் சொல்லுங்கள்',
      thinking: 'Gemini AI உங்கள் கோரிக்கையைப் புரிந்துகொள்கிறது…',
      tapToSpeak: 'மைக்கைத் தட்டவும் அல்லது கீழே தட்டச்சு செய்யவும்',
      typeOrChoose: 'கீழே தட்டச்சு செய்யவும் அல்லது உதாரணத்தைத் தேர்ந்தெடுக்கவும்',
      inputPlaceholder: 'எ.கா. "எனக்கு ஒரு கிலோ ஆப்பிள் வேண்டும்."',
      runBtn: 'அனுப்பு',
      trySaying: 'இவற்றை முயற்சிக்கவும்:',
      youSaid: 'நீங்கள் சொன்னது:',
      viewCart: 'கூடையைக் காண்',
      cheapestFound: 'மலிவான பொருள் கிடைத்தது:',
      addToCart: '+ கூடையில் சேர்',
      filteredTo: 'வடிகட்டப்பட்ட வகை:',
      browseNow: 'இப்போது பார்',
      sampleCommands: [
        'எனக்கு ஒரு கிலோ ஆப்பிள் வேண்டும்.',
        'என் கூடையில் பால் சேர்.',
        'காய்கறிகளைக் காட்டு.',
        'மிக மலிவான அரிசியைக் கண்டுபிடி.',
      ],
    },
    chatDrawer: {
      title: 'VOICE DOST AI உதவியாளர்',
      subtitle: 'பன்மொழி மளிகை ஆலோசகர் & ஷாப்பிங் பட்டியல்',
      switchToVoice: 'குரல் முறை',
      welcome:
        'வணக்கம்! நான் உங்கள் VOICE DOST AI உதவியாளர். தமிழ் அல்லது எந்த இந்திய மொழியிலும் பொருட்கள், ₹ விலைகள் அல்லது ஷாப்பிங் பட்டியலைக் கேளுங்கள்.',
      thinking: 'சிறந்த விருப்பங்களைத் தேடுகிறேன்...',
      quickQuestions: 'விரைவு கேள்விகள்:',
      inputPlaceholder: 'சமையல் குறிப்பு, ₹ விலை அல்லது பட்டியல் கேளுங்கள்...',
      addAll: 'அனைத்தும் சேர்',
      suggestedList: 'பரிந்துரைக்கப்பட்ட பட்டியல்',
      starterPrompts: [
        'ஆரோக்கியமான காலை உணவு ஷாப்பிங் பட்டியல் தயாரித்துத் தாருங்கள்.',
        'மிக மலிவான அரிசி மற்றும் பருப்பு எது?',
        '₹100-க்குள் புதிய தின்பண்டங்களைப் பரிந்துரைக்கவும்.',
        'பாலக் பனீர் செய்ய என்ன பொருட்கள் வேண்டும்?',
      ],
    },
    footer: {
      tagline: 'உங்கள் மளிகை. உங்கள் குரல். உங்கள் AI.',
      note: 'இந்திய ரூபாய் (₹) விலைகள் · புதிய காய்கறிகள், பால் & அத்தியாவசியங்கள் · UPI, ஆன்லைன் & கேஷ் ஆன் டெலிவரி.',
    },
  },
  kn: {
    nav: {
      shop: 'ಅಂಗಡಿ',
      categories: 'ವಿಭಾಗಗಳು',
      aiAssistant: 'AI ಸಹಾಯಕ',
      account: 'ಖಾತೆ',
      admin: 'ಅಡ್ಮಿನ್',
      cart: 'ಕಾರ್ಟ್',
      languageLabel: 'ಭಾಷೆ ಆಯ್ಕೆಮಾಡಿ',
    },
    search: {
      placeholder: 'ಸೇಬು, ಹಾಲು, ಬಾಸ್ಮತಿ ಅಕ್ಕಿ, ಪಾಲಕ್ ಹುಡುಕಿ...',
      speak: 'ಮಾತನಾಡಿ',
      aiChat: 'AI ಚಾಟ್',
      signInSignUp: 'ಲಾಗಿನ್ / ಸೈನ್ ಅಪ್',
    },
    hero: {
      eyebrow: 'ಸ್ಮಾರ್ಟ್ ಶಾಪಿಂಗ್ · AI ಜೊತೆ · ₹ ಭಾರತೀಯ ಬೆಲೆಗಳು',
      headline: 'ನಿಮ್ಮ ಧ್ವನಿಯಿಂದ ಕ್ಷಣಗಳಲ್ಲಿ ತಾಜಾ ದಿನಸಿ ವಸ್ತುಗಳನ್ನು ಆರ್ಡರ್ ಮಾಡಿ.',
      subcopy:
        'ನಿಮ್ಮ ದಿನಸಿ. ನಿಮ್ಮ ಧ್ವನಿ. ನಿಮ್ಮ AI. ಕನ್ನಡ, ಹಿಂದಿ, ತೆಲುಗು, ತಮಿಳು, ಮರಾಠಿ ಅಥವಾ ಇಂಗ್ಲಿಷ್‌ನಲ್ಲಿ ಶಾಪಿಂಗ್ ಮಾಡಿ — ಸ್ಪಷ್ಟ ಭಾರತೀಯ ₹ ಬೆಲೆಗಳು ಮತ್ತು 10 ನಿಮಿಷಗಳ ಡೆಲಿವರಿಯೊಂದಿಗೆ.',
      shopNow: 'ಈಗಲೇ ಖರೀದಿಸಿ',
      startVoice: 'ವಾಯ್ಸ್ ಶಾಪಿಂಗ್ ಆರಂಭಿಸಿ',
      askAiChat: 'AI ಚಾಟ್ ಸಹಾಯಕ',
      statDeliveryTitle: '10–15 ನಿಮಿಷ',
      statDeliverySub: 'ವೇಗದ ಡೆಲಿವರಿ',
      statItemsSub: '11 ತಾಜಾ ವಿಭಾಗಗಳು',
      statFreeTitle: 'ಉಚಿತ ₹299+',
      statFreeSub: 'ಡೆಲಿವರಿ ಶುಲ್ಕವಿಲ್ಲ',
      bannerCaption: 'VOICE DOST · ನಿಮ್ಮ ದಿನಸಿ. ನಿಮ್ಮ ಧ್ವನಿ. ನಿಮ್ಮ AI.',
      bannerHint: 'ಹೀಗೆ ಹೇಳಿ: “ನನಗೆ ಒಂದು ಕಿಲೋ ಸೇಬು ಬೇಕು” ಅಥವಾ “ಅತ್ಯಂತ ಕಡಿಮೆ ಬೆಲೆಯ ಅಕ್ಕಿ ತೋರಿಸು.”',
    },
    catalog: {
      eyebrow: 'ತಾಜಾ ದಿನಸಿ ಮಳಿಗೆ · ಉತ್ತಮ ಭಾರತೀಯ ಬೆಲೆಗಳು (₹)',
      headingDefault: 'ಜನಪ್ರಿಯ ದಿನಸಿ ಮತ್ತು ವಿಭಾಗಗಳು',
      headingOffers: 'ವಿಶೇಷ ಕೊಡುಗೆಗಳು ಮತ್ತು ಉಳಿತಾಯ',
      specialOffers: 'ವಿಶೇಷ ಕೊಡುಗೆಗಳು',
      allGroceries: 'ಎಲ್ಲಾ ವಸ್ತುಗಳು',
      sortFeatured: 'ಜನಪ್ರಿಯವಾದವು',
      sortPriceAsc: 'ಬೆಲೆ: ಕಡಿಮೆಯಿಂದ ಹೆಚ್ಚು',
      sortPriceDesc: 'ಬೆಲೆ: ಹೆಚ್ಚಿನಿಂದ ಕಡಿಮೆ',
      sortDiscount: 'ಅತಿ ಹೆಚ್ಚು ಉಳಿತಾಯ',
      resetFilters: 'ಫಿಲ್ಟರ್ ತೆರವುಗೊಳಿಸಿ',
      noMatchTitle: 'ಯಾವುದೇ ವಸ್ತುಗಳು ಕಂಡುಬಂದಿಲ್ಲ',
      noMatchSub: 'ಹುಡುಕಾಟ ಬದಲಾಯಿಸಿ ಅಥವಾ ನಮ್ಮ AI ಸಹಾಯಕರನ್ನು ಕೇಳಿ.',
      showAll: 'ಎಲ್ಲಾ ವಸ್ತುಗಳನ್ನು ತೋರಿಸಿ',
      askAi: 'AI ಸಹಾಯಕರನ್ನು ಕೇಳಿ',
      mrpLabel: 'MRP',
      savePrefix: 'ಉಳಿತಾಯ',
      offSuffix: '% ರಿಯಾಯಿತಿ',
      inStock: 'ಲಭ್ಯವಿದೆ',
      outOfStock: 'ಸ್ಟಾಕ್ ಇಲ್ಲ',
      soldOut: 'ಮಾರಾಟವಾಗಿದೆ',
      addBtn: '+ ಸೇರಿಸಿ',
      onlyLeftPrefix: 'ಕೇವಲ',
      onlyLeftSuffix: 'ಬಾಕಿ',
      inclTaxes: 'ಎಲ್ಲಾ ತೆರಿಗೆಗಳು ಒಳಗೊಂಡಿವೆ',
      indianPricesNote: 'ಎಲ್ಲಾ ಬೆಲೆಗಳು ಭಾರತೀಯ ರೂಪಾಯಿಗಳಲ್ಲಿ (₹ INR)',
    },
    categories: {
      Fruits: 'ಹಣ್ಣುಗಳು',
      Vegetables: 'ತರಕಾರಿಗಳು',
      'Milk and dairy': 'ಹಾಲು ಮತ್ತು ಡೈರಿ',
      'Ice creams': 'ಐಸ್ ಕ್ರೀಮ್',
      'Soft drinks': 'ಸಾಫ್ಟ್ ಡ್ರಿಂಕ್ಸ್',
      Snacks: 'ತಿಂಡಿಗಳು',
      Beverages: 'ಪಾನೀಯಗಳು',
      'Rice and grains': 'ಅಕ್ಕಿ ಮತ್ತು ಧಾನ್ಯಗಳು',
      'Bakery products': 'ಬೇಕರಿ ಉತ್ಪನ್ನಗಳು',
      'Household essentials': 'ಗೃಹೋಪಯೋಗಿ ವಸ್ತುಗಳು',
      'Personal care': 'ವೈಯಕ್ತಿಕ ಆರೈಕೆ',
    },
    voiceStrip: {
      eyebrow: 'ಬಹುಭಾಷಾ AI ಶಾಪಿಂಗ್ ಸಹಾಯಕ',
      heading: 'ನಿಮಗೆ ಬೇಕಾದುದನ್ನು ನಿಮ್ಮ ಭಾಷೆಯಲ್ಲಿ VOICE DOST ಗೆ ಹೇಳಿ.',
      subcopy:
        'ಕನ್ನಡ, ಹಿಂದಿ ಅಥವಾ ಇಂಗ್ಲಿಷ್‌ನಲ್ಲಿ ಮಾತನಾಡಿ. ನಮ್ಮ AI ಸಹಾಯಕ ತಕ್ಷಣ ಕಾರ್ಟ್‌ಗೆ ಸೇರಿಸುತ್ತದೆ ಮತ್ತು ಅತ್ಯುತ್ತಮ ₹ ಬೆಲೆಗಳನ್ನು ಹುಡುಕುತ್ತದೆ.',
      openVoice: 'AI ವಾಯ್ಸ್ ಸಹಾಯಕ ತೆರೆಯಿರಿ',
      openChat: 'AI ಚಾಟ್‌ನೊಂದಿಗೆ ಪಟ್ಟಿ ಮಾಡಿ',
    },
    voiceModal: {
      title: 'VOICE DOST · AI ವಾಯ್ಸ್ ಸಹಾಯಕ',
      subtitle: 'ವಸ್ತುಗಳನ್ನು ಸೇರಿಸಲು ಅಥವಾ ಕಡಿಮೆ ₹ ಬೆಲೆಗಳನ್ನು ಹುಡುಕಲು ಮಾತನಾಡಿ',
      switchToChat: 'AI ಚಾಟ್‌ಗೆ ಬದಲಿಸಿ',
      listening: 'ಕೇಳಿಸಿಕೊಳ್ಳುತ್ತಿದ್ದೇನೆ… ನಿಮ್ಮ ದಿನಸಿ ಆರ್ಡರ್ ಹೇಳಿ',
      thinking: 'Gemini AI ನಿಮ್ಮ ವಿನಂತಿಯನ್ನು ಅರ್ಥಮಾಡಿಕೊಳ್ಳುತ್ತಿದೆ…',
      tapToSpeak: 'ಮೈಕ್ ಒತ್ತಿರಿ ಅಥವಾ ಕೆಳಗೆ ಟೈಪ್ ಮಾಡಿ',
      typeOrChoose: 'ಕೆಳಗೆ ಟೈಪ್ ಮಾಡಿ ಅಥವಾ ಉದಾಹರಣೆ ಆಯ್ಕೆಮಾಡಿ',
      inputPlaceholder: 'ಉದಾ. "ನನಗೆ ಒಂದು ಕಿಲೋ ಸೇಬು ಬೇಕು."',
      runBtn: 'ಕಳುಹಿಸಿ',
      trySaying: 'ಹೀಗೆ ಪ್ರಯತ್ನಿಸಿ:',
      youSaid: 'ನೀವು ಹೇಳಿದ್ದು:',
      viewCart: 'ಕಾರ್ಟ್ ನೋಡಿ',
      cheapestFound: 'ಅತ್ಯಂತ ಕಡಿಮೆ ಬೆಲೆಯ ವಸ್ತು:',
      addToCart: '+ ಕಾರ್ಟ್‌ಗೆ ಸೇರಿಸಿ',
      filteredTo: 'ಆಯ್ಕೆಮಾಡಿದ ವಿಭಾಗ:',
      browseNow: 'ಈಗ ನೋಡಿ',
      sampleCommands: [
        'ನನಗೆ ಒಂದು ಕಿಲೋ ಸೇಬು ಬೇಕು.',
        'ನನ್ನ ಕಾರ್ಟ್‌ಗೆ ಹಾಲು ಸೇರಿಸು.',
        'ತರಕಾರಿಗಳನ್ನು ತೋರಿಸು.',
        'ಅತ್ಯಂತ ಕಡಿಮೆ ಬೆಲೆಯ ಅಕ್ಕಿ ಹುಡುಕು.',
      ],
    },
    chatDrawer: {
      title: 'VOICE DOST AI ಸಹಾಯಕ',
      subtitle: 'ಬಹುಭಾಷಾ ದಿನಸಿ ಸಲಹೆಗಾರ ಮತ್ತು ಶಾಪಿಂಗ್ ಪಟ್ಟಿ',
      switchToVoice: 'ವಾಯ್ಸ್ ಮೋಡ್',
      welcome:
        'ನಮಸ್ಕಾರ! ನಾನು ನಿಮ್ಮ VOICE DOST AI ಸಹಾಯಕ. ಕನ್ನಡ ಅಥವಾ ಯಾವುದೇ ಭಾರತೀಯ ಭಾಷೆಯಲ್ಲಿ ವಸ್ತುಗಳು, ₹ ಬೆಲೆಗಳು ಅಥವಾ ಶಾಪಿಂಗ್ ಪಟ್ಟಿಗಾಗಿ ಕೇಳಿ.',
      thinking: 'ತಾಜಾ ಆಯ್ಕೆಗಳನ್ನು ಹುಡುಕುತ್ತಿದ್ದೇನೆ...',
      quickQuestions: 'ತ್ವರಿತ ಪ್ರಶ್ನೆಗಳು:',
      inputPlaceholder: 'ರೆಸಿಪಿ, ₹ ಬೆಲೆ ಅಥವಾ ಶಾಪಿಂಗ್ ಪಟ್ಟಿ ಕೇಳಿ...',
      addAll: 'ಎಲ್ಲಾ ಸೇರಿಸಿ',
      suggestedList: 'ಸೂಚಿಸಿದ ಶಾಪಿಂಗ್ ಪಟ್ಟಿ',
      starterPrompts: [
        'ಆರೋಗ್ಯಕರ ಬೆಳಗಿನ ಉಪಾಹಾರದ ಶಾಪಿಂಗ್ ಪಟ್ಟಿ ಮಾಡಿ.',
        'ಅತ್ಯಂತ ಕಡಿಮೆ ಬೆಲೆಯ ಅಕ್ಕಿ ಮತ್ತು ಬೇಳೆ ಯಾವುದು?',
        '₹100 ರ ಒಳಗೆ ತಾಜಾ ತಿಂಡಿಗಳನ್ನು ಸೂಚಿಸಿ.',
        'ಪಾಲಕ್ ಪನೀರ್ ಮಾಡಲು ಯಾವ ಸಾಮಗ್ರಿಗಳು ಬೇಕು?',
      ],
    },
    footer: {
      tagline: 'ನಿಮ್ಮ ದಿನಸಿ. ನಿಮ್ಮ ಧ್ವನಿ. ನಿಮ್ಮ AI.',
      note: 'ಭಾರತೀಯ ರೂಪಾಯಿ (₹) ಬೆಲೆಗಳು · ತಾಜಾ ತರಕಾರಿಗಳು, ಹಾಲು ಮತ್ತು ಅಗತ್ಯ ವಸ್ತುಗಳು · UPI, ಆನ್‌ಲೈನ್ ಮತ್ತು ಕ್ಯಾಶ್ ಆನ್ ಡೆಲಿವರಿ.',
    },
  },
  mr: {
    nav: {
      shop: 'दुकान',
      categories: 'श्रेणी',
      aiAssistant: 'AI सहाय्यक',
      account: 'खाते',
      admin: 'अ‍ॅडमिन',
      cart: 'कार्ट',
      languageLabel: 'भाषा निवडा',
    },
    search: {
      placeholder: 'सफरचंद, दूध, बासमती तांदूळ, पालक शोधा...',
      speak: 'बोला',
      aiChat: 'AI चॅट',
      signInSignUp: 'लॉगिन / साइन अप',
    },
    hero: {
      eyebrow: 'स्मार्ट शॉपिंग · AI सोबत · ₹ भारतीय दर',
      headline: 'तुमच्या आवाजाने काही सेकंदांत ताजे किराणा सामान मागवा.',
      subcopy:
        'तुमचा किराणा. तुमचा आवाज. तुमचा AI. मराठी, हिंदी, इंग्रजी, तेलुगू, तमिळ किंवा कन्नडमध्ये खरेदी करा — पारदर्शक भारतीय ₹ दरांसह आणि 10 मिनिटांत डिलिव्हरी.',
      shopNow: 'आत्ता खरेदी करा',
      startVoice: 'व्हॉइस शॉपिंग सुरू करा',
      askAiChat: 'AI चॅट सहाय्यक',
      statDeliveryTitle: '10–15 मिनिटे',
      statDeliverySub: 'जलद डिलिव्हरी',
      statItemsSub: '11 ताज्या श्रेणी',
      statFreeTitle: 'मोफत ₹299+',
      statFreeSub: 'डिलिव्हरी शुल्क नाही',
      bannerCaption: 'VOICE DOST · तुमचा किराणा. तुमचा आवाज. तुमचा AI.',
      bannerHint: 'असे बोलून पहा: “मला एक किलो सफरचंद हवे आहेत” किंवा “सर्वात स्वस्त तांदूळ दाखव.”',
    },
    catalog: {
      eyebrow: 'ताजा किराणा · किफायतशीर भारतीय दर (₹)',
      headingDefault: 'लोकप्रिय किराणा आणि श्रेणी',
      headingOffers: 'खास ऑफर्स आणि रोजची बचत',
      specialOffers: 'खास ऑफर्स',
      allGroceries: 'सर्व वस्तू',
      sortFeatured: 'लोकप्रिय प्रथम',
      sortPriceAsc: 'किंमत: कमी ते जास्त',
      sortPriceDesc: 'किंमत: जास्त ते कमी',
      sortDiscount: 'सर्वाधिक बचत',
      resetFilters: 'फिल्टर काढा',
      noMatchTitle: 'कोणत्याही वस्तू आढळल्या नाहीत',
      noMatchSub: 'शोध बदला किंवा आमच्या AI सहाय्यकाला पर्याय विचारा.',
      showAll: 'सर्व वस्तू दाखवा',
      askAi: 'AI सहाय्यकाला विचारा',
      mrpLabel: 'MRP',
      savePrefix: 'बचत',
      offSuffix: '% सूट',
      inStock: 'उपलब्ध',
      outOfStock: 'स्टॉक संपला',
      soldOut: 'विकले गेले',
      addBtn: '+ जोडा',
      onlyLeftPrefix: 'फक्त',
      onlyLeftSuffix: 'शिल्लक',
      inclTaxes: 'सर्व करांसह',
      indianPricesNote: 'सर्व किमती भारतीय रुपयांत (₹ INR)',
    },
    categories: {
      Fruits: 'फळे',
      Vegetables: 'भाज्या',
      'Milk and dairy': 'दूध आणि दुग्धजन्य',
      'Ice creams': 'आईस्क्रीम',
      'Soft drinks': 'सॉफ्ट ड्रिंक्स',
      Snacks: 'स्नॅक्स',
      Beverages: 'पेये',
      'Rice and grains': 'तांदूळ आणि धान्य',
      'Bakery products': 'बेकरी उत्पादने',
      'Household essentials': 'घरगुती वस्तू',
      'Personal care': 'पर्सनल केअर',
    },
    voiceStrip: {
      eyebrow: 'बहुभाषिक AI शॉपिंग सहाय्यक',
      heading: 'तुम्हाला काय हवे ते तुमच्या भाषेत VOICE DOST ला सांगा.',
      subcopy:
        'मराठी, हिंदी किंवा इंग्रजीमध्ये बोला किंवा टाइप करा. आमचा AI सहाय्यक लगेच कार्टमध्ये वस्तू जोडतो आणि सर्वोत्तम ₹ दर दाखवतो.',
      openVoice: 'AI व्हॉइस सहाय्यक उघडा',
      openChat: 'AI चॅटसह यादी बनवा',
    },
    voiceModal: {
      title: 'VOICE DOST · AI व्हॉइस सहाय्यक',
      subtitle: 'वस्तू जोडण्यासाठी किंवा कमी ₹ दर शोधण्यासाठी तुमच्या भाषेत बोला',
      switchToChat: 'AI चॅटवर जा',
      listening: 'ऐकत आहे… तुमची ऑर्डर बोला',
      thinking: 'Gemini AI तुमची विनंती समजून घेत आहे…',
      tapToSpeak: 'माइक दाबा किंवा खाली टाइप करा',
      typeOrChoose: 'खाली टाइप करा किंवा उदाहरण निवडा',
      inputPlaceholder: 'उदा. "मला एक किलो सफरचंद हवे आहेत."',
      runBtn: 'पाठवा',
      trySaying: 'हे बोलून पहा:',
      youSaid: 'तुम्ही म्हणालात:',
      viewCart: 'कार्ट पहा',
      cheapestFound: 'सर्वात स्वस्त पर्याय सापडला:',
      addToCart: '+ कार्टमध्ये जोडा',
      filteredTo: 'निवडलेली श्रेणी:',
      browseNow: 'आत्ता पहा',
      sampleCommands: [
        'मला एक किलो सफरचंद हवे आहेत.',
        'माझ्या कार्टमध्ये दूध जोडा.',
        'मला भाज्या दाखवा.',
        'सर्वात स्वस्त तांदूळ शोधा.',
      ],
    },
    chatDrawer: {
      title: 'VOICE DOST AI सहाय्यक',
      subtitle: 'बहुभाषिक किराणा मार्गदर्शक आणि स्मार्ट यादी',
      switchToVoice: 'व्हॉइस मोड',
      welcome:
        'नमस्कार! मी तुमचा VOICE DOST AI सहाय्यक आहे. मराठी किंवा कोणत्याही भारतीय भाषेत वस्तू, ₹ दर किंवा शॉपिंग यादीसाठी मला विचारा.',
      thinking: 'ताजे पर्याय शोधत आहे...',
      quickQuestions: 'झटपट प्रश्न:',
      inputPlaceholder: 'रेसिपी, ₹ दर किंवा शॉपिंग यादी विचारा...',
      addAll: 'सर्व जोडा',
      suggestedList: 'सुचवलेली शॉपिंग यादी',
      starterPrompts: [
        'आरोग्यदायी नाश्त्याची शॉपिंग यादी तयार करा.',
        'सर्वात स्वस्त तांदूळ आणि डाळ कोणती आहे?',
        '₹100 च्या आत ताजे स्नॅक्स सुचवा.',
        'पालक पनीरसाठी कोणते साहित्य लागते?',
      ],
    },
    footer: {
      tagline: 'तुमचा किराणा. तुमचा आवाज. तुमचा AI.',
      note: 'भारतीय रुपये (₹) दर · ताज्या भाज्या, दूध आणि किराणा · UPI, ऑनलाइन आणि कॅश ऑन डिलिव्हरी.',
    },
  },
};

export function getTranslations(code: LanguageCode): TranslationStrings {
  return TRANSLATIONS[code] || TRANSLATIONS.en;
}
