import { GroceryCategory, Product } from '../types';

interface DistinctItemBlueprint {
  brand: string;
  baseName: string;
  baseMrp: number;
  units: [string, string, string];
  description: string;
  imageKey: string;
  altBrands: [string, string];
}

interface CategoryBlueprint {
  category: GroceryCategory;
  items: DistinctItemBlueprint[];
}

export const CATALOG_IMAGE_MAP: Record<string, string> = {
  // Fruits
  fruits: '/src/assets/images/grocery_fruits_1795839972623.jpg',
  mangoes: '/src/assets/images/sku_alphonso_mangoes_1795857935112.jpg',
  bananas: '/src/assets/images/sku_bananas.jpg',
  oranges: '/src/assets/images/sku_oranges.jpg',
  pomegranate: '/src/assets/images/sku_pomegranate.jpg',
  fruitBasket: '/src/assets/images/produce_bananas_oranges_1795842628126.jpg',
  grapesWatermelon: '/src/assets/images/sku_grapes_watermelon_1795858935385.jpg',
  berriesKiwi: '/src/assets/images/sku_strawberries_kiwi_berries_1795859017502.jpg',

  // Vegetables
  vegetables: '/src/assets/images/grocery_vegetables_1795839971194.jpg',
  greenVeggies: '/src/assets/images/sku_green_veggies_broccoli_1795857937876.jpg',
  cauliflowerCarrots: '/src/assets/images/sku_cauliflower_carrots_1795858936578.jpg',
  tomatoes: '/src/assets/images/sku_tomatoes.jpg',
  onions: '/src/assets/images/sku_onions.jpg',
  potatoes: '/src/assets/images/sku_potatoes.jpg',
  dhania: '/src/assets/images/sku_dhania_chilli.jpg',
  sabziCombo: '/src/assets/images/produce_onion_potato_tomato_1795842628310.jpg',

  // Milk & Dairy
  milk: '/src/assets/images/brand_amul_milk_1795842599300.jpg',
  butter: '/src/assets/images/sku_amul_butter.jpg',
  paneer: '/src/assets/images/sku_malai_paneer_1795843786251.jpg',
  dahi: '/src/assets/images/sku_desi_dahi.jpg',
  ghee: '/src/assets/images/sku_cow_desi_ghee_1795857938494.jpg',
  cheeseMozzarella: '/src/assets/images/sku_cheese_mozzarella_1795858937588.jpg',
  dairyPack: '/src/assets/images/brand_paneer_dahi_1795842600493.jpg',
  dairy: '/src/assets/images/grocery_dairy_bakery_1795839974962.jpg',

  // Ice Creams
  iceCreamTubs: '/src/assets/images/sku_icecream_tubs_scoops_1795859314924.jpg',
  iceCreamConesBars: '/src/assets/images/sku_icecream_cones_bars_1795859315238.jpg',
  kulfiCassata: '/src/assets/images/sku_kulfi_cassata_dessert_1795859317019.jpg',

  // Soft Drinks
  softDrinksCola: '/src/assets/images/sku_soft_drinks_cola_fizz_1795859317081.jpg',
  maaza: '/src/assets/images/sku_maaza_aamras.jpg',
  drinksPack: '/src/assets/images/brand_juices_drinks_1795842626173.jpg',
  coconutCooler: '/src/assets/images/sku_coconut_water_cooler_1795858938315.jpg',

  // Rice, Grains, Dals, Oils, Spices & Pickles
  atta: '/src/assets/images/sku_aashirvaad_atta_1795843780868.jpg',
  rice: '/src/assets/images/sku_basmati_rice_1795843784997.jpg',
  dalsPulses: '/src/assets/images/sku_indian_dals_pulses_1795858938190.jpg',
  oil: '/src/assets/images/sku_sunflower_oil.jpg',
  spices: '/src/assets/images/sku_indian_masala_spices_1795857936379.jpg',
  picklePapad: '/src/assets/images/sku_indian_pickle_papad_1795859018727.jpg',
  honeyOats: '/src/assets/images/sku_honey_oats_peanut_butter_1795859019574.jpg',
  attaOilCombo: '/src/assets/images/brand_atta_oil_1795842603231.jpg',
  grains: '/src/assets/images/grocery_rice_grains_1795839976049.jpg',

  // Snacks & Dry Fruits
  maggi: '/src/assets/images/brand_maggi_noodles_1795842602014.jpg',
  bhujia: '/src/assets/images/sku_aloo_bhujia_1795843783049.jpg',
  chips: '/src/assets/images/sku_masala_chips.jpg',
  cookies: '/src/assets/images/sku_haldiram_cookies.jpg',
  parle: '/src/assets/images/sku_parle_g.jpg',
  dryFruits: '/src/assets/images/sku_almonds_dry_fruits_1795857937279.jpg',
  chocoGranola: '/src/assets/images/sku_chocolate_granola_1795858938564.jpg',
  chipsNamkeenPack: '/src/assets/images/brand_chips_namkeen_1795842602581.jpg',
  snacks: '/src/assets/images/grocery_snacks_drinks_1795839977643.jpg',

  // Beverages (Tea, Coffee, Juices, Hydration)
  tea: '/src/assets/images/sku_tata_tea.jpg',
  coffee: '/src/assets/images/sku_tata_coffee.jpg',
  juice: '/src/assets/images/sku_real_juice.jpg',
  water: '/src/assets/images/sku_bisleri_water.jpg',
  teaCoffeePack: '/src/assets/images/brand_tea_coffee_1795842625031.jpg',

  // Bakery
  bread: '/src/assets/images/sku_brown_bread_1795843784705.jpg',
  croissants: '/src/assets/images/sku_artisan_croissants_1795857939277.jpg',
  muffinsBrownies: '/src/assets/images/sku_muffins_brownies_1795858940582.jpg',
  bakeryPack: '/src/assets/images/brand_biscuits_bread_1795842605343.jpg',

  // Household Essentials
  surf: '/src/assets/images/sku_surf_excel.jpg',
  vim: '/src/assets/images/sku_vim_gel.jpg',
  colin: '/src/assets/images/sku_colin_cleaner.jpg',
  kitchenFoilTowels: '/src/assets/images/sku_kitchen_foil_towels_1795859018418.jpg',
  householdPack: '/src/assets/images/brand_household_clean_1795842626611.jpg',

  // Personal Care
  dettol: '/src/assets/images/sku_dettol_handwash_1795843786427.jpg',
  facewash: '/src/assets/images/sku_himalaya_facewash.jpg',
  toothpaste: '/src/assets/images/sku_dabur_red.jpg',
  hairOil: '/src/assets/images/sku_parachute_oil.jpg',
  shampooLotion: '/src/assets/images/sku_shampoo_body_lotion_1795858942538.jpg',
  personalCarePack: '/src/assets/images/brand_personal_care_1795842627820.jpg',
};

const CATEGORY_BLUEPRINTS: CategoryBlueprint[] = [
  {
    category: 'Ice creams',
    items: [
      { brand: "Kwality Wall's", baseName: 'Cornetto Double Chocolate Cone', baseMrp: 65, units: ['110 ml', 'Pack of 2', 'Pack of 4'], description: 'Crunchy waffle cone filled with smooth chocolate ice cream and choco-nut disc.', imageKey: 'iceCreamConesBars', altBrands: ['Havmor', 'Vadilal'] },
      { brand: 'Amul Ice Cream', baseName: 'Shahi Rajbhog Kesar Dry Fruit Tub', baseMrp: 245, units: ['750 ml', '1 L', '1.25 L'], description: 'Rich real-milk Indian Rajbhog ice cream packed with saffron, cardamom, and roasted nuts.', imageKey: 'iceCreamTubs', altBrands: ['Mother Dairy Ice Cream', 'Cream Bell'] },
      { brand: "Kwality Wall's", baseName: 'Magnum Classic Belgian Almond Bar', baseMrp: 99, units: ['80 ml', 'Pack of 2', 'Pack of 3'], description: 'Velvety vanilla bean ice cream coated in thick cracking Belgian chocolate and almonds.', imageKey: 'iceCreamConesBars', altBrands: ['London Dairy', 'Havmor'] },
      { brand: 'Havmor', baseName: 'Shahi Kesar Pista Matka Kulfi', baseMrp: 85, units: ['100 ml', 'Pack of 2', 'Pack of 4'], description: 'Slow-reduced creamy terracotta pot kulfi infused with Kashmiri saffron and pistachios.', imageKey: 'kulfiCassata', altBrands: ['Amul Ice Cream', 'Mother Dairy Ice Cream'] },
      { brand: 'Baskin Robbins', baseName: 'Mississippi Mud Fudge Pint', baseMrp: 360, units: ['450 ml', '700 ml', '125 ml Cup'], description: 'Decadent chocolate fudge ice cream swirled with dark brownie ribbons and cocoa crunch.', imageKey: 'iceCreamTubs', altBrands: ['London Dairy', 'NIC Natural Ice Creams'] },
      { brand: 'Naturals Ice Cream', baseName: 'Tender Coconut Real Malai Tub', baseMrp: 340, units: ['500 ml', '750 ml', '125 ml Cup'], description: 'Iconic Mumbai-style natural ice cream churned with fresh tender coconut malai.', imageKey: 'iceCreamTubs', altBrands: ['NIC Natural Ice Creams', 'Amul Ice Cream'] },
      { brand: 'Vadilal', baseName: 'Badabite Belgian Choco-Almond Stick', baseMrp: 75, units: ['80 ml', 'Pack of 2', 'Pack of 4'], description: 'Thick dark chocolate shell packed with crunchy roasted almond bits over creamy vanilla.', imageKey: 'iceCreamConesBars', altBrands: ['Arun Icecreams', 'Cream Bell'] },
      { brand: 'NIC Natural Ice Creams', baseName: 'Ratnagiri Alphonso Mango Tub', baseMrp: 325, units: ['500 ml', '750 ml', '100 ml Cup'], description: '100% pure Ratnagiri Alphonso mango pulp blended with fresh cream and zero preservatives.', imageKey: 'iceCreamTubs', altBrands: ['Naturals Ice Cream', 'Amul Ice Cream'] },
      { brand: 'Arun Icecreams', baseName: 'Choco Crunch Waffle Ibar', baseMrp: 55, units: ['75 ml', 'Pack of 3', 'Pack of 6'], description: 'South India’s beloved crisp chocolate-coated waffle ice cream bar on a stick.', imageKey: 'iceCreamConesBars', altBrands: ['Amul Ice Cream', 'Vadilal'] },
      { brand: 'Mother Dairy Ice Cream', baseName: 'Royal Layered Cassata Slice', baseMrp: 70, units: ['150 ml', 'Pack of 2', 'Pack of 4'], description: 'Tri-layer strawberry, vanilla, and pista sponge-base ice cream topped with tutti-frutti.', imageKey: 'kulfiCassata', altBrands: ['Amul Ice Cream', 'Havmor'] },
      { brand: 'Cream Bell', baseName: 'Butterscotch Golden Caramel Brick', baseMrp: 195, units: ['700 ml', '1 L', '1.25 L'], description: 'Crunchy golden praline butterscotch pearls folded into smooth caramelised cream.', imageKey: 'iceCreamTubs', altBrands: ['Amul Ice Cream', 'Vadilal'] },
      { brand: 'London Dairy', baseName: 'Belgian Double Dark Chocolate Tub', baseMrp: 440, units: ['500 ml', '1 L', '125 ml Cup'], description: 'Ultra-smooth European-style double dark chocolate gelato crafted with real cocoa butter.', imageKey: 'iceCreamTubs', altBrands: ['Baskin Robbins', 'NIC Natural Ice Creams'] },
      { brand: "Kwality Wall's", baseName: 'Feast Classic Chocolate Core Stick', baseMrp: 50, units: ['90 ml', 'Pack of 2', 'Pack of 4'], description: 'Thick solid dark chocolate bar hidden inside crispy nut-studded choco shell.', imageKey: 'iceCreamConesBars', altBrands: ['Arun Icecreams', 'Havmor'] },
      { brand: 'Havmor', baseName: 'Zulubar Dark Choco Truffle Stick', baseMrp: 65, units: ['80 ml', 'Pack of 2', 'Pack of 4'], description: 'Double-dipped dark truffle chocolate bar for intense midnight dessert cravings.', imageKey: 'iceCreamConesBars', altBrands: ['Vadilal', 'Cream Bell'] },
      { brand: 'Naturals Ice Cream', baseName: 'Sitaphal Custard Apple Malai Tub', baseMrp: 355, units: ['500 ml', '750 ml', '125 ml Cup'], description: 'Hand-scooped seasonal Indian sitaphal fruit pulp swirled into thick dairy cream.', imageKey: 'iceCreamTubs', altBrands: ['NIC Natural Ice Creams', 'Havmor'] },
      { brand: 'Baskin Robbins', baseName: 'Cotton Candy Wonderland Cup', baseMrp: 115, units: ['125 ml', '450 ml', 'Pack of 2'], description: 'Playful pink-and-blue spun sugar ice cream loved by kids and party hosts.', imageKey: 'iceCreamTubs', altBrands: ['London Dairy', 'Cream Bell'] },
      { brand: 'Amul Ice Cream', baseName: 'Roasted Almond & Anjeer Gold Tub', baseMrp: 265, units: ['750 ml', '1 L', '1.25 L'], description: 'Creamy fig and roasted California almond ice cream made with 100% pure milk.', imageKey: 'iceCreamTubs', altBrands: ['Havmor', 'Mother Dairy Ice Cream'] },
      { brand: 'Vadilal', baseName: 'Malai Rabri Desi Kulfi Stick', baseMrp: 45, units: ['60 ml', 'Pack of 4', 'Pack of 6'], description: 'Dense cardamom-scented slow-cooked rabri kulfi stick reminiscent of old Delhi.', imageKey: 'kulfiCassata', altBrands: ['Mother Dairy Ice Cream', 'Amul Ice Cream'] },
      { brand: 'NIC Natural Ice Creams', baseName: 'Madagascar Vanilla Bean Pint', baseMrp: 295, units: ['500 ml', '750 ml', '100 ml Cup'], description: 'Aromatic speckled Madagascar vanilla bean ice cream ideal alongside warm brownies.', imageKey: 'iceCreamTubs', altBrands: ['London Dairy', 'Baskin Robbins'] },
      { brand: 'Arun Icecreams', baseName: 'Black Currant & Raisins Scoop Tub', baseMrp: 215, units: ['500 ml', '1 L', '125 ml Cup'], description: 'Tangy purple black currant ripple loaded with plump juicy seedless raisins.', imageKey: 'iceCreamTubs', altBrands: ['Amul Ice Cream', 'Cream Bell'] },
      { brand: 'Mother Dairy Ice Cream', baseName: 'Mango Dolly Juicy Fruit Bar', baseMrp: 35, units: ['65 ml', 'Pack of 4', 'Pack of 6'], description: 'Refreshing real mango sorbet shell wrapped around a creamy vanilla ice core.', imageKey: 'iceCreamConesBars', altBrands: ['Amul Ice Cream', 'Arun Icecreams'] },
      { brand: 'Havmor', baseName: 'Cookies & Cream Oreo Crunch Tub', baseMrp: 240, units: ['700 ml', '1 L', '125 ml Cup'], description: 'Crunchy dark cocoa cookie chunks blended generously into sweet whipped vanilla.', imageKey: 'iceCreamTubs', altBrands: ['Baskin Robbins', "Kwality Wall's"] },
      { brand: 'Baskin Robbins', baseName: 'Mint Chocolate Chip Classic Pint', baseMrp: 375, units: ['450 ml', '700 ml', '125 ml Cup'], description: 'Cool peppermint cream studded with crisp bittersweet chocolate flakes.', imageKey: 'iceCreamTubs', altBrands: ['London Dairy', 'NIC Natural Ice Creams'] },
      { brand: 'Amul Ice Cream', baseName: 'Kaju Draksh Golden Raisin Brick', baseMrp: 210, units: ['750 ml', '1 L', '1.25 L'], description: 'Festive Indian favourite packed with crunchy roasted cashews and sweet raisins.', imageKey: 'kulfiCassata', altBrands: ['Vadilal', 'Havmor'] },
      { brand: 'London Dairy', baseName: 'Hazelnut Praline & Tiramisu Tub', baseMrp: 455, units: ['500 ml', '1 L', '125 ml Cup'], description: 'Velvety espresso-kissed tiramisu swirled with roasted Italian hazelnut praline.', imageKey: 'iceCreamTubs', altBrands: ['Baskin Robbins', 'NIC Natural Ice Creams'] },
      { brand: 'Cream Bell', baseName: 'Strawberry Cheesecake Swirl Cone', baseMrp: 60, units: ['110 ml', 'Pack of 2', 'Pack of 4'], description: 'Fruity Mahabaleshwar strawberry ripple topped with crunchy biscuit crumble.', imageKey: 'iceCreamConesBars', altBrands: ["Kwality Wall's", 'Arun Icecreams'] },
      { brand: 'Vadilal', baseName: 'Banarasi Paan Gulkand Kulfi Cup', baseMrp: 80, units: ['100 ml', 'Pack of 2', '500 ml'], description: 'Aromatic sweet betel leaf, rose petal gulkand, and fennel mukhwas dessert cup.', imageKey: 'kulfiCassata', altBrands: ['Havmor', 'NIC Natural Ice Creams'] },
      { brand: 'Amul Ice Cream', baseName: 'Sugar-Free Vanilla Diet Tub', baseMrp: 225, units: ['500 ml', '750 ml', '125 ml Cup'], description: 'Guilt-free creamy low-calorie vanilla dessert made with real milk and zero added sugar.', imageKey: 'iceCreamTubs', altBrands: ['Mother Dairy Ice Cream', 'Baskin Robbins'] },
    ],
  },
  {
    category: 'Soft drinks',
    items: [
      { brand: 'Thums Up', baseName: 'Strong Thunder Cola Soft Drink', baseMrp: 45, units: ['750 ml', '1.25 L', '300 ml Can'], description: 'India’s iconic bold, extra-fizzy dark cola brewed to pair with spicy biryani and snacks.', imageKey: 'softDrinksCola', altBrands: ['Coca-Cola', 'Pepsi'] },
      { brand: 'Coca-Cola', baseName: 'Original Taste Classic Cola', baseMrp: 45, units: ['750 ml', '1.25 L', '300 ml Can'], description: 'Crisp sparkling refreshment served ice-cold for family dinners and celebrations.', imageKey: 'softDrinksCola', altBrands: ['Thums Up', 'Pepsi'] },
      { brand: 'Sprite', baseName: 'Clear Lemon-Lime Sparkling Drink', baseMrp: 42, units: ['750 ml', '1.25 L', '300 ml Can'], description: 'Zero-caffeine crystal clear lemon-lime fizz that cuts heat instantly.', imageKey: 'softDrinksCola', altBrands: ['7UP', 'Limca'] },
      { brand: 'Limca', baseName: 'Cloudy Nimbu Lime & Lemon Fizz', baseMrp: 42, units: ['750 ml', '1.25 L', '300 ml Can'], description: 'Tangy, bubbly Indian nimbu soft drink for hot summer afternoons.', imageKey: 'softDrinksCola', altBrands: ['7UP', 'Sprite'] },
      { brand: 'Fanta', baseName: 'Vibrant Orange Tangy Fizz', baseMrp: 42, units: ['750 ml', '1.25 L', '300 ml Can'], description: 'Bright, juicy sparkling orange soft drink bursting with citrus bubbles.', imageKey: 'drinksPack', altBrands: ['Mirinda', 'Campa'] },
      { brand: 'Pepsi', baseName: 'Pepsi Black Zero Sugar Cola Can', baseMrp: 40, units: ['250 ml Can', '500 ml', 'Pack of 6'], description: 'Maximum crisp cola fizz with zero sugar and zero calories for guilt-free chill.', imageKey: 'softDrinksCola', altBrands: ['Coca-Cola', 'Thums Up'] },
      { brand: 'Mountain Dew', baseName: 'Citrus Blast Neon Energy Fizz', baseMrp: 45, units: ['750 ml', '1.25 L', '250 ml Can'], description: 'Bold zesty citrus soft drink with exhilarating fizz for late-night gaming and trips.', imageKey: 'softDrinksCola', altBrands: ['Sprite', 'Sting'] },
      { brand: '7UP', baseName: 'Nimbooz Real Lemon Juice Fizz', baseMrp: 30, units: ['350 ml', '750 ml', 'Pack of 4'], description: 'Homestyle nimbu pani sparkle crafted with real Indian lemon juice concentrate.', imageKey: 'coconutCooler', altBrands: ['Limca', 'Paper Boat'] },
      { brand: 'Mirinda', baseName: 'Bold Orange Citrus Soft Drink', baseMrp: 42, units: ['750 ml', '1.25 L', '300 ml Can'], description: 'Extra-tangy orange soda loaded with crisp carbonation for party snacking.', imageKey: 'drinksPack', altBrands: ['Fanta', 'Campa'] },
      { brand: 'Appy Fizz', baseName: 'Sparkling Apple Malt Drink', baseMrp: 40, units: ['250 ml', '600 ml', '1 L'], description: 'Champagne-style fizzy sparkling apple drink loved at Indian get-togethers.', imageKey: 'drinksPack', altBrands: ['Paper Boat', 'Frooti'] },
      { brand: 'Frooti', baseName: 'Fresh Alphonso Mango Drink', baseMrp: 45, units: ['600 ml', '1.2 L', 'Pack of 4'], description: 'Juicy, nostalgic Indian mango drink made from sun-ripened Alphonso and Totapuri.', imageKey: 'maaza', altBrands: ['Maaza', 'Slice'] },
      { brand: 'Slice', baseName: 'Thick Aamsutra Mango Nectar', baseMrp: 48, units: ['600 ml', '1.2 L', '250 ml'], description: 'Rich, velvety thick mango drink bursting with indulgent summer mango pulp.', imageKey: 'maaza', altBrands: ['Maaza', 'Frooti'] },
      { brand: 'Sting', baseName: 'Red Berry Electrifying Energy Drink', baseMrp: 25, units: ['250 ml', 'Pack of 4', 'Pack of 6'], description: 'B-vitamin and caffeine infused sparkling strawberry energy boost in a sleek bottle.', imageKey: 'drinksPack', altBrands: ['Red Bull', 'Monster Energy'] },
      { brand: 'Red Bull', baseName: 'Classic Vitality Energy Can', baseMrp: 125, units: ['250 ml Can', '350 ml Can', 'Pack of 4'], description: 'Chilled sparkling taurine and caffeine energy drink for focused workdays.', imageKey: 'softDrinksCola', altBrands: ['Monster Energy', 'Sting'] },
      { brand: 'Lahori Zeera', baseName: 'Desi Cumin & Black Salt Masala Soda', baseMrp: 20, units: ['160 ml', 'Pack of 6', 'Pack of 12'], description: 'Authentic Punjabi roasted jeera, kala namak, and tangy nimbu sparkling refresher.', imageKey: 'coconutCooler', altBrands: ['Paper Boat', 'Kinley'] },
      { brand: 'Schweppes', baseName: 'Crisp Ginger Ale Cocktail Mixer', baseMrp: 60, units: ['300 ml Can', 'Pack of 4', 'Pack of 6'], description: 'Botanical sparkling ginger ale with refined effervescence for mocktails and coolers.', imageKey: 'softDrinksCola', altBrands: ['Kinley', 'Paper Boat'] },
      { brand: 'Schweppes', baseName: 'Original Indian Tonic Water Can', baseMrp: 60, units: ['300 ml Can', 'Pack of 4', 'Pack of 6'], description: 'Crisp quinine-kissed sparkling tonic water with bright citrus finish.', imageKey: 'softDrinksCola', altBrands: ['Kinley', 'Bisleri'] },
      { brand: 'Kinley', baseName: 'Extra Punch Sparkling Club Soda', baseMrp: 22, units: ['750 ml', '1.25 L', 'Pack of 6'], description: 'Zero-calorie high-carbonation sparkling soda for fresh lime sodas and shikanji.', imageKey: 'water', altBrands: ['Bisleri', 'Schweppes'] },
      { brand: 'Campa', baseName: 'Heritage Indian Cola Soft Drink', baseMrp: 35, units: ['500 ml', '1 L', '2 L'], description: 'Classic Indian heritage cola reborn with crisp caramel sweetness and high fizz.', imageKey: 'softDrinksCola', altBrands: ['Thums Up', 'Coca-Cola'] },
      { brand: 'Paper Boat', baseName: 'Tangy Desi Jaljeera Cooler', baseMrp: 35, units: ['200 ml', 'Pack of 4', 'Pack of 6'], description: 'Mint, cumin, dry ginger, and amchur traditional Indian summer cooler.', imageKey: 'coconutCooler', altBrands: ['Lahori Zeera', '7UP'] },
      { brand: 'Paper Boat', baseName: 'Kairi Raw Mango Aam Panna', baseMrp: 35, units: ['200 ml', 'Pack of 4', 'Pack of 6'], description: 'Sweet-tangy roasted green mango drink infused with black salt and mint.', imageKey: 'drinksPack', altBrands: ['Maaza', 'Frooti'] },
      { brand: 'Monster Energy', baseName: 'Ultra Zero Sugar Citrus Can', baseMrp: 130, units: ['350 ml Can', 'Pack of 2', 'Pack of 4'], description: 'Light crisp citrus energy drink with zero sugar and full performance blend.', imageKey: 'softDrinksCola', altBrands: ['Red Bull', 'Sting'] },
      { brand: 'Coca-Cola', baseName: 'Diet Coke Crisp Zero Calorie Can', baseMrp: 45, units: ['300 ml Can', 'Pack of 4', 'Pack of 6'], description: 'Iconic silver-can light cola with zero sugar and crisp bubbly taste.', imageKey: 'softDrinksCola', altBrands: ['Pepsi', 'Thums Up'] },
      { brand: 'Maaza', baseName: 'Gold Extra Pulp Mango Drink', baseMrp: 48, units: ['600 ml', '1.2 L', 'Pack of 4'], description: 'Signature thick Indian mango delight crafted with ripe Alphonso mango puree.', imageKey: 'maaza', altBrands: ['Slice', 'Frooti'] },
      { brand: 'B Fizz', baseName: 'Malt Flavoured Sparkling Fruit Drink', baseMrp: 35, units: ['250 ml', '600 ml', 'Pack of 4'], description: 'Bold non-alcoholic apple-malt fizzy cooler with rich caramel undertones.', imageKey: 'drinksPack', altBrands: ['Appy Fizz', 'Schweppes'] },
      { brand: 'Thums Up', baseName: 'Charged Berry Bolt Caffeine Fizz', baseMrp: 30, units: ['250 ml', 'Pack of 4', 'Pack of 6'], description: 'Berry-spiced strong fizzy energy cola engineered for instant afternoon recharge.', imageKey: 'softDrinksCola', altBrands: ['Sting', 'Mountain Dew'] },
      { brand: 'Campa', baseName: 'Zesty Lemon-Lime Fizz', baseMrp: 30, units: ['500 ml', '1 L', '2 L'], description: 'Chilled sparkling citrus soda delivering crisp street-style nimbu freshness.', imageKey: 'softDrinksCola', altBrands: ['Limca', 'Sprite'] },
      { brand: 'Paper Boat', baseName: 'Zero Sparkling Green Apple Soda', baseMrp: 45, units: ['600 ml', 'Pack of 4', 'Pack of 6'], description: 'Zero-sugar fizzy green apple craft soda for light everyday refreshment.', imageKey: 'coconutCooler', altBrands: ['Appy Fizz', 'Schweppes'] },
    ],
  },
  {
    category: 'Fruits',
    items: [
      { brand: 'Himalayan Harvest', baseName: 'Shimla Royal Crunch Apples', baseMrp: 195, units: ['500 g', '1 kg', '2 kg'], description: 'Crisp orchard-picked Himachal apples sorted fresh for daily fruit bowls.', imageKey: 'fruits', altBrands: ['Fresho', 'Sahyadri Farms'] },
      { brand: 'Ratnagiri Gold', baseName: 'GI Alphonso Hapus Mangoes', baseMrp: 380, units: ['500 g', '1 kg', '4 pcs'], description: 'Naturally hay-ripened saffron-pulp Alphonso mangoes with unforgettable aroma.', imageKey: 'mangoes', altBrands: ['Kisan Direct', 'Sahyadri Farms'] },
      { brand: 'Fresho', baseName: 'Yelakki Sweet Baby Bananas', baseMrp: 68, units: ['500 g', '1 kg', '6 pcs'], description: 'Naturally sweet, thin-skinned South Indian Yelakki bananas rich in potassium.', imageKey: 'bananas', altBrands: ['Kisan Direct', 'Organic India'] },
      { brand: 'Nagpur Pride', baseName: 'Juicy Nagpur Mandarin Oranges', baseMrp: 112, units: ['500 g', '1 kg', '2 kg'], description: 'Easy-peel sweet Nagpur santra loaded with natural Vitamin C.', imageKey: 'oranges', altBrands: ['Fresho', 'Sahyadri Farms'] },
      { brand: 'Solapur Farms', baseName: 'Bhagwa Ruby Pomegranate (Anar)', baseMrp: 155, units: ['500 g', '1 kg', '2 pcs'], description: 'Deep crimson soft-seeded pomegranates ideal for fresh juice and chaat.', imageKey: 'pomegranate', altBrands: ['Fresho', 'Kisan Direct'] },
      { brand: 'Nashik Vineyards', baseName: 'Sonaka Green Seedless Grapes', baseMrp: 118, units: ['500 g', '1 kg', '750 g'], description: 'Crisp, juicy honey-sweet Nashik seedless green grapes rinsed fresh.', imageKey: 'grapesWatermelon', altBrands: ['Sahyadri Farms', 'Fresho'] },
      { brand: 'Mahabaleshwar Farms', baseName: 'Fresh Red Sweet Strawberries', baseMrp: 145, units: ['200 g', '400 g', 'Pack of 2'], description: 'Plump ruby-red Mahabaleshwar strawberries picked at sunrise for desserts.', imageKey: 'berriesKiwi', altBrands: ['Fresho', 'Organic India'] },
      { brand: 'Kisan Direct', baseName: 'Kiran Sweet Red Watermelon', baseMrp: 78, units: ['1 pc', '2 kg', 'Cut 500 g'], description: 'Ultra-hydrating dark-striped summer melon selected for high sweetness.', imageKey: 'grapesWatermelon', altBrands: ['Fresho', 'Sahyadri Farms'] },
      { brand: 'Vazhakulam Farms', baseName: 'Golden Honey Sweet Pineapple', baseMrp: 98, units: ['1 pc', 'Cut 400 g', '2 pcs'], description: 'GI-tagged Kerala Vazhakulam pineapple with low-acid golden sweet rings.', imageKey: 'grapesWatermelon', altBrands: ['Kisan Direct', 'Fresho'] },
      { brand: 'Zespri Select', baseName: 'Emerald Green Kiwi Pack', baseMrp: 148, units: ['3 pcs', '6 pcs', '500 g'], description: 'Tangy-sweet Vitamin C powerhouse kiwis for breakfast bowls and immunity.', imageKey: 'berriesKiwi', altBrands: ['Fresho', 'Himalayan Harvest'] },
      { brand: 'Coorg Orchards', baseName: 'Sun-Ripened Red Disco Papaya', baseMrp: 66, units: ['1 pc', '1 kg', 'Cut 500 g'], description: 'Gut-friendly sweet red papaya perfect with a squeeze of fresh lime.', imageKey: 'oranges', altBrands: ['Kisan Direct', 'Fresho'] },
      { brand: 'Allahabad Harvest', baseName: 'Pink Flesh Sweet Guava (Amrood)', baseMrp: 84, units: ['500 g', '1 kg', '4 pcs'], description: 'Aromatic crunchy guava with rosy-pink sweet centre for chaat masala snacking.', imageKey: 'fruits', altBrands: ['Fresho', 'Kisan Direct'] },
      { brand: 'Gir Orchards', baseName: 'Saffron Kesar Gujarat Mangoes', baseMrp: 310, units: ['500 g', '1 kg', '4 pcs'], description: 'Fibreless sweet Gir Kesar mangoes crafted by nature for thick aamras.', imageKey: 'mangoes', altBrands: ['Sahyadri Farms', 'Kisan Direct'] },
      { brand: 'Dahanu Farms', baseName: 'Honey Sweet Chikoo (Sapota)', baseMrp: 82, units: ['500 g', '1 kg', '6 pcs'], description: 'Malted caramel-sweet coastal chikoo great for milkshakes and smoothies.', imageKey: 'fruitBasket', altBrands: ['Fresho', 'Kisan Direct'] },
      { brand: 'Nilgiri Fresh', baseName: 'Sweet Juicy Mosambi (Sweet Lime)', baseMrp: 92, units: ['500 g', '1 kg', '2 kg'], description: 'Thin-skinned juicy mosambi packed for cold-pressed morning juice.', imageKey: 'fruitBasket', altBrands: ['Kisan Direct', 'Fresho'] },
      { brand: 'Organic India', baseName: 'Fresh Antioxidant Blueberries', baseMrp: 245, units: ['125 g', '250 g', 'Pack of 2'], description: 'Plump sweet-tart blueberries ideal for oats, yogurt bowls, and pancakes.', imageKey: 'berriesKiwi', altBrands: ['Himalayan Harvest', 'Fresho'] },
      { brand: 'Kisan Direct', baseName: 'Aromatic Summer Muskmelon (Kharbuja)', baseMrp: 68, units: ['1 pc', '1.5 kg', 'Cut 500 g'], description: 'Fragrant netted cantaloupe with soft, cooling orange honey flesh.', imageKey: 'oranges', altBrands: ['Fresho', 'Sahyadri Farms'] },
      { brand: 'Sahyadri Farms', baseName: 'Pink Flesh Exotic Dragon Fruit', baseMrp: 135, units: ['1 pc', '2 pcs', '500 g'], description: 'Vibrant antioxidant-rich pitaya with mild crisp speckled flesh.', imageKey: 'pomegranate', altBrands: ['Fresho', 'Organic India'] },
      { brand: 'Himalayan Harvest', baseName: 'Juicy Green Kashmiri Pears (Nashpati)', baseMrp: 158, units: ['500 g', '1 kg', '4 pcs'], description: 'Crisp high-fibre green orchard pears bursting with clean sweetness.', imageKey: 'fruits', altBrands: ['Fresho', 'Kisan Direct'] },
      { brand: 'Muzaffarpur Gold', baseName: 'Shahi Juicy Litchi Bunch', baseMrp: 175, units: ['500 g', '1 kg', '750 g'], description: 'Translucent floral-sweet Bihar Shahi litchis chilled right from harvest.', imageKey: 'berriesKiwi', altBrands: ['Kisan Direct', 'Fresho'] },
      { brand: 'Deccan Orchards', baseName: 'Creamy Sitaphal (Custard Apple)', baseMrp: 138, units: ['500 g', '1 kg', '3 pcs'], description: 'Naturally sweet creamy custard apple prized for smoothies and rabri.', imageKey: 'fruits', altBrands: ['Sahyadri Farms', 'Kisan Direct'] },
      { brand: 'Pollachi Farms', baseName: 'Fresh Green Tender Coconut (Nariyal)', baseMrp: 58, units: ['1 pc', '2 pcs', '4 pcs'], description: 'Naturally sweet electrolyte-rich green tender coconut with soft malai.', imageKey: 'coconutCooler', altBrands: ['Kisan Direct', 'Fresho'] },
      { brand: 'Bangalore Farms', baseName: 'Sharad Seedless Black Grapes', baseMrp: 132, units: ['500 g', '1 kg', '750 g'], description: 'Deep purple sweet grapes rich in resveratrol and juicy crunch.', imageKey: 'grapesWatermelon', altBrands: ['Sahyadri Farms', 'Fresho'] },
      { brand: 'Organic India', baseName: 'Fresh Vitamin-C Desi Amla (Gooseberry)', baseMrp: 64, units: ['250 g', '500 g', '1 kg'], description: 'Tangy immunity-boosting Indian gooseberries for juice, murabba, and achar.', imageKey: 'greenVeggies', altBrands: ['Kisan Direct', 'Fresho'] },
      { brand: 'Himalayan Harvest', baseName: 'Sweet Red Plums (Aloobukhara)', baseMrp: 165, units: ['250 g', '500 g', '1 kg'], description: 'Juicy tangy-sweet hill plums harvested fresh from Himachal orchards.', imageKey: 'berriesKiwi', altBrands: ['Fresho', 'Sahyadri Farms'] },
      { brand: 'Purandar Farms', baseName: 'Fresh Purple Figs (Anjeer)', baseMrp: 178, units: ['250 g', '500 g', '6 pcs'], description: 'Soft honey-hearted Pune Purandar figs loaded with calcium and fibre.', imageKey: 'pomegranate', altBrands: ['Sahyadri Farms', 'Organic India'] },
      { brand: 'Fresho', baseName: 'Tangy Raw Green Mango (Kairi)', baseMrp: 72, units: ['500 g', '1 kg', '4 pcs'], description: 'Crisp sour raw Totapuri mangoes essential for summer aam panna and dal.', imageKey: 'mangoes', altBrands: ['Kisan Direct', 'Sahyadri Farms'] },
      { brand: 'Himalayan Harvest', baseName: 'Velvet Summer Peaches (Aadoo)', baseMrp: 172, units: ['500 g', '1 kg', '4 pcs'], description: 'Fragrant golden-blush stone fruit picked ripe for fruit salads and tarts.', imageKey: 'oranges', altBrands: ['Fresho', 'Organic India'] },
    ],
  },
  {
    category: 'Vegetables',
    items: [
      { brand: 'Fresho', baseName: 'Desi Vine Red Tomatoes (Tamatar)', baseMrp: 52, units: ['500 g', '1 kg', '2 kg'], description: 'Tangy vine-ripened desi tomatoes essential for rich Indian gravies and tadka.', imageKey: 'tomatoes', altBrands: ['Desi Khet', 'Kisan Direct'] },
      { brand: 'Nashik Direct', baseName: 'Dry-Cured Nashik Pink Onions (Pyaaz)', baseMrp: 48, units: ['500 g', '1 kg', '2 kg'], description: 'Firm, pungent everyday onions sorted clean for biryani, curries, and salads.', imageKey: 'onions', altBrands: ['Fresho', 'Desi Khet'] },
      { brand: 'Indore Farms', baseName: 'Chipsona Golden Potatoes (Aloo)', baseMrp: 42, units: ['500 g', '1 kg', '2 kg'], description: 'Low-sugar farm potatoes perfect for crispy fries, aloo gobhi, and parathas.', imageKey: 'potatoes', altBrands: ['Fresho', 'Kisan Direct'] },
      { brand: 'Green Valley', baseName: 'Crisp Green Broccoli Crown', baseMrp: 86, units: ['250 g', '500 g', '1 pc'], description: 'Antioxidant-rich tender green broccoli florets harvested at cool dawn.', imageKey: 'greenVeggies', altBrands: ['Safe Harvest', 'Fresho'] },
      { brand: 'Desi Khet', baseName: 'Snow-White Cauliflower (Phool Gobhi)', baseMrp: 56, units: ['1 pc', '500 g', '2 pcs'], description: 'Tightly packed farm cauliflower head ideal for aloo gobhi and gobhi paratha.', imageKey: 'cauliflowerCarrots', altBrands: ['Fresho', 'Kisan Direct'] },
      { brand: 'Ooty Harvest', baseName: 'Sweet Crunchy Ooty Red Carrots (Gajar)', baseMrp: 68, units: ['500 g', '1 kg', '750 g'], description: 'Vibrant sweet hill carrots perfect for gajar halwa, salads, and pulao.', imageKey: 'cauliflowerCarrots', altBrands: ['Fresho', 'Safe Harvest'] },
      { brand: 'Kisan Direct', baseName: 'Fresh Tender Green Peas (Matar)', baseMrp: 88, units: ['500 g', '1 kg', '250 g'], description: 'Sweet green pods bursting with plump peas for matar paneer and poha.', imageKey: 'cauliflowerCarrots', altBrands: ['Desi Khet', 'Fresho'] },
      { brand: 'Desi Khet', baseName: 'Tender Young Lady Finger (Bhindi)', baseMrp: 58, units: ['500 g', '1 kg', '250 g'], description: 'Snap-fresh slim green bhindi hand-sorted for non-sticky bhindi masala.', imageKey: 'greenVeggies', altBrands: ['Fresho', 'Kisan Direct'] },
      { brand: 'Safe Harvest', baseName: 'Tricolour Red-Yellow-Green Capsicum', baseMrp: 95, units: ['500 g', '3 pcs', '750 g'], description: 'Glossy sweet bell peppers for paneer tikka, stir-fries, and pasta.', imageKey: 'greenVeggies', altBrands: ['Green Valley', 'Fresho'] },
      { brand: 'Fresho', baseName: 'Triple-Washed Baby Spinach (Palak)', baseMrp: 38, units: ['250 g', '500 g', '2 bunches'], description: 'Iron-rich tender green spinach leaves ready for palak paneer and dal.', imageKey: 'vegetables', altBrands: ['Safe Harvest', 'Desi Khet'] },
      { brand: 'Desi Khet', baseName: 'Aromatic Coriander & Spicy Chilli Combo', baseMrp: 28, units: ['150 g', '250 g', '2 bunches'], description: 'Fresh washed dhania leaves with fiery green chillies for chutney and garnish.', imageKey: 'dhania', altBrands: ['Fresho', 'Kisan Direct'] },
      { brand: 'Kisan Direct', baseName: 'Fresh Fenugreek Leaves (Methi)', baseMrp: 36, units: ['250 g', '500 g', '2 bunches'], description: 'Fragrant tender methi bunch essential for methi thepla and aloo methi.', imageKey: 'vegetables', altBrands: ['Desi Khet', 'Fresho'] },
      { brand: 'Fresho', baseName: 'Crisp Green Cabbage (Patta Gobhi)', baseMrp: 44, units: ['1 pc', '600 g', '2 pcs'], description: 'Crunchy layered cabbage ideal for Indo-Chinese noodles, sabzi, and slaw.', imageKey: 'vegetables', altBrands: ['Desi Khet', 'Kisan Direct'] },
      { brand: 'Desi Khet', baseName: 'Tender Bottle Gourd (Lauki / Doodhi)', baseMrp: 46, units: ['1 pc', '750 g', '1 kg'], description: 'Light hydrating lauki great for healthy morning juice, kofta, and dal.', imageKey: 'greenVeggies', altBrands: ['Kisan Direct', 'Fresho'] },
      { brand: 'Kisan Direct', baseName: 'Fresh Green Bitter Gourd (Karela)', baseMrp: 54, units: ['500 g', '1 kg', '250 g'], description: 'Farm-fresh ridged karela for crispy stuffed karela and wellness juices.', imageKey: 'greenVeggies', altBrands: ['Desi Khet', 'Safe Harvest'] },
      { brand: 'Desi Khet', baseName: 'Purple Bharta Brinjal (Baingan)', baseMrp: 52, units: ['500 g', '1 kg', '2 pcs'], description: 'Glossy meaty eggplants ideal for smoky roasted baingan bharta.', imageKey: 'vegetables', altBrands: ['Fresho', 'Kisan Direct'] },
      { brand: 'Green Valley', baseName: 'Crisp French Green Beans', baseMrp: 62, units: ['250 g', '500 g', '1 kg'], description: 'Stringless snap-fresh green beans for South Indian poriyal and fried rice.', imageKey: 'greenVeggies', altBrands: ['Fresho', 'Safe Harvest'] },
      { brand: 'Kisan Direct', baseName: 'Fresh Sambar Drumsticks (Moringa)', baseMrp: 48, units: ['250 g', '500 g', '4 pcs'], description: 'Nutritious tender moringa pods adding authentic flavour to sambar and dal.', imageKey: 'greenVeggies', altBrands: ['Desi Khet', 'Fresho'] },
      { brand: 'Desi Khet', baseName: 'Aromatic Farm Ginger (Adrak)', baseMrp: 45, units: ['200 g', '500 g', '100 g'], description: 'Zesty fibrous Indian ginger root for masala chai, tadka, and pastes.', imageKey: 'potatoes', altBrands: ['Kisan Direct', 'Fresho'] },
      { brand: 'Nashik Direct', baseName: 'Bold Indian Garlic Bulbs (Lahsun)', baseMrp: 65, units: ['250 g', '500 g', '1 kg'], description: 'Pungent aromatic white garlic cloves essential for dals and chutneys.', imageKey: 'onions', altBrands: ['Desi Khet', 'Fresho'] },
      { brand: 'Green Valley', baseName: 'White Button Mushrooms Pack', baseMrp: 68, units: ['200 g', '400 g', 'Pack of 2'], description: 'Clean plump button mushrooms for kadhai mushroom, soups, and omelettes.', imageKey: 'cauliflowerCarrots', altBrands: ['Safe Harvest', 'Fresho'] },
      { brand: 'Kisan Direct', baseName: 'Sweet Golden Corn Cobs (Bhutta)', baseMrp: 55, units: ['2 pcs', '4 pcs', '500 g'], description: 'Juicy American sweet corn cobs ready for butter-masala chaat and soup.', imageKey: 'sabziCombo', altBrands: ['Fresho', 'Green Valley'] },
      { brand: 'Desi Khet', baseName: 'Deep Ruby Beetroot (Chukandar)', baseMrp: 48, units: ['500 g', '1 kg', '250 g'], description: 'Iron-rich earthy sweet beetroots for fresh ABC juice, cutlets, and salads.', imageKey: 'tomatoes', altBrands: ['Fresho', 'Safe Harvest'] },
      { brand: 'Fresho', baseName: 'Crisp English Cucumber (Kheera)', baseMrp: 44, units: ['500 g', '1 kg', '2 pcs'], description: 'Seedless hydrating crunchy cucumbers for raita, sandwiches, and salads.', imageKey: 'greenVeggies', altBrands: ['Green Valley', 'Kisan Direct'] },
      { brand: 'Desi Khet', baseName: 'Fresh White Radish (Mooli)', baseMrp: 38, units: ['500 g', '1 kg', '2 pcs'], description: 'Crisp peppery radish roots ideal for hot winter mooli parathas and sambar.', imageKey: 'cauliflowerCarrots', altBrands: ['Kisan Direct', 'Fresho'] },
      { brand: 'Kisan Direct', baseName: 'Ripe Yellow Pumpkin (Kaddu)', baseMrp: 42, units: ['500 g', '1 kg', 'Cut 400 g'], description: 'Sweet orange-flesh pumpkin for khatta-meetha kaddu sabzi and soups.', imageKey: 'sabziCombo', altBrands: ['Desi Khet', 'Fresho'] },
      { brand: 'Fresho', baseName: 'Juicy Seedless Lemons (Nimbu)', baseMrp: 36, units: ['6 pcs', '250 g', '12 pcs'], description: 'Aromatic yellow Indian lemons bursting with tangy juice for daily hydration.', imageKey: 'dhania', altBrands: ['Kisan Direct', 'Desi Khet'] },
      { brand: 'Green Valley', baseName: 'Hydroponic Green Zucchini & Lettuce', baseMrp: 88, units: ['250 g', '500 g', '1 pack'], description: 'Pesticide-free crisp salad leaves and tender zucchini for light healthy bowls.', imageKey: 'vegetables', altBrands: ['Safe Harvest', 'Fresho'] },
    ],
  },
  {
    category: 'Milk and dairy',
    items: [
      { brand: 'Amul', baseName: 'Gold Full Cream Fresh Milk', baseMrp: 72, units: ['500 ml', '1 L', 'Pack of 2'], description: 'Rich creamy 6% fat homogenised milk for thick malai, kheer, and kadak chai.', imageKey: 'milk', altBrands: ['Mother Dairy', 'Nandini'] },
      { brand: 'Country Delight', baseName: 'Desi Gir Cow A2 Pure Milk', baseMrp: 96, units: ['500 ml', '1 L', 'Pack of 2'], description: 'Farm-tested single-origin A2 cow milk chilled within hours of milking.', imageKey: 'milk', altBrands: ['Amul', 'Mother Dairy'] },
      { brand: 'Amul', baseName: 'Golden Pasteurised Table Butter', baseMrp: 118, units: ['100 g', '200 g', '500 g'], description: 'Creamy Indian salted butter churned smooth for pav bhaji and toast.', imageKey: 'butter', altBrands: ['Nandini', 'Mother Dairy'] },
      { brand: 'Milky Mist', baseName: 'Soft Vacuum-Packed Malai Paneer', baseMrp: 108, units: ['200 g', '400 g', '500 g'], description: 'High-protein soft cottage cheese cubes that stay pillow-soft in gravies.', imageKey: 'paneer', altBrands: ['Amul', 'Mother Dairy'] },
      { brand: 'Two Brothers', baseName: 'Gir Cow Bilona Pure A2 Desi Ghee', baseMrp: 545, units: ['250 ml', '500 ml', '1 L'], description: 'Granular aromatic A2 cow ghee slow-clarified in bilona clay pots.', imageKey: 'ghee', altBrands: ['Amul', 'Country Delight'] },
      { brand: 'Mother Dairy', baseName: 'Thick Probiotic Set Dahi Curd', baseMrp: 58, units: ['200 g', '400 g', '1 kg'], description: 'Naturally cultured creamy Indian curd for cooling raita and sweet lassi.', imageKey: 'dahi', altBrands: ['Amul', 'Milky Mist'] },
      { brand: 'Amul', baseName: 'Processed Cheddar Cheese Slices', baseMrp: 145, units: ['100 g', '200 g', '400 g'], description: 'Rich melty cheddar cheese slices ideal for toasted sandwiches and burgers.', imageKey: 'cheeseMozzarella', altBrands: ['Milky Mist', 'Britannia Dairy'] },
      { brand: 'Milky Mist', baseName: 'Diced Mozzarella Pizza Cheese', baseMrp: 165, units: ['200 g', '400 g', '500 g'], description: 'Stretchy golden-browning shredded mozzarella for homemade pizzas and garlic bread.', imageKey: 'cheeseMozzarella', altBrands: ['Amul', 'Go Cheese'] },
      { brand: 'Epigamia', baseName: 'High-Protein Natural Greek Yogurt', baseMrp: 75, units: ['90 g', '400 g', 'Pack of 2'], description: 'Thick strained creamy Greek yogurt packed with gut-friendly probiotics.', imageKey: 'dahi', altBrands: ['Milky Mist', 'Mother Dairy'] },
      { brand: 'Amul', baseName: 'Spiced Jeera Masala Chaas', baseMrp: 32, units: ['200 ml', '500 ml', '1 L'], description: 'Refreshing cumin-mint buttermilk crafted to cool spicy Indian lunches.', imageKey: 'dahi', altBrands: ['Mother Dairy', 'Nandini'] },
      { brand: 'Amul', baseName: 'Fresh 25% Milk Fat Cooking Cream', baseMrp: 74, units: ['250 ml', '500 ml', '1 L'], description: 'Silky culinary cream for restaurant-style dal makhani, pastas, and desserts.', imageKey: 'dairyPack', altBrands: ['Milky Mist', 'Mother Dairy'] },
      { brand: 'Amul', baseName: 'Mithai Mate Sweetened Condensed Milk', baseMrp: 138, units: ['200 g', '400 g', 'Pack of 2'], description: 'Rich thick condensed milk for instant gajar halwa, kheer, and cakes.', imageKey: 'dairy', altBrands: ['Nestle Milkmaid', 'Mother Dairy'] },
      { brand: 'Mother Dairy', baseName: 'Bengali Sweet Misti Doi Cup', baseMrp: 45, units: ['100 g', '400 g', 'Pack of 2'], description: 'Caramelised earthen-flavour sweet Bengal curd set to silky perfection.', imageKey: 'dahi', altBrands: ['Amul', 'Milky Mist'] },
      { brand: 'Amul', baseName: 'Kesar Elaichi Shrikhand Dessert', baseMrp: 112, units: ['250 g', '500 g', '100 g'], description: 'Velvety saffron-cardamom hung curd delicacy topped with nut slivers.', imageKey: 'dairyPack', altBrands: ['Nandini', 'Chitale Dairy'] },
      { brand: 'Milky Mist', baseName: 'Garlic & Herb Cheese Spread Tub', baseMrp: 118, units: ['180 g', '200 g', '350 g'], description: 'Smooth spreadable creamy cheese infused with roasted garlic and parsley.', imageKey: 'cheeseMozzarella', altBrands: ['Amul', 'Go Cheese'] },
      { brand: 'Amul', baseName: 'Kool Kesar Badam Flavoured Milk', baseMrp: 42, units: ['180 ml', '200 ml', 'Pack of 4'], description: 'Chilled saffron-almond milk drink with real roasted nut aroma.', imageKey: 'milk', altBrands: ['Nandini', 'Mother Dairy'] },
      { brand: 'Country Delight', baseName: 'Unsalted White Homemade Makkhan', baseMrp: 128, units: ['100 g', '200 g', '400 g'], description: 'Fluffy pure white churned butter made for sarson ka saag and makki roti.', imageKey: 'butter', altBrands: ['Amul', 'Mother Dairy'] },
      { brand: 'Milky Mist', baseName: 'High-Protein Soya Fresh Tofu Block', baseMrp: 82, units: ['200 g', '400 g', 'Pack of 2'], description: 'Firm plant-protein soya paneer ideal for stir-fries, bhurji, and fitness bowls.', imageKey: 'paneer', altBrands: ['Health On Plants', 'Country Delight'] },
      { brand: 'Amul', baseName: 'Lactose-Free Easy Digest Milk', baseMrp: 35, units: ['250 ml', '500 ml', 'Pack of 4'], description: 'Real cow milk with lactose broken down for gentle, bloat-free enjoyment.', imageKey: 'milk', altBrands: ['Goodmylk', 'Country Delight'] },
      { brand: 'Mother Dairy', baseName: 'Thick Mango & Rose Punjabi Lassi', baseMrp: 38, units: ['200 ml', '500 ml', 'Pack of 4'], description: 'Chilled creamy probiotic mango-rose sweet lassi ready to sip.', imageKey: 'dairyPack', altBrands: ['Amul', 'Nandini'] },
      { brand: 'Amul', baseName: 'Processed Cheese Cubes Value Pack', baseMrp: 135, units: ['200 g', '400 g', 'Pack of 2'], description: 'Individually foil-wrapped creamy cheese cubes for kids tiffins and chaat.', imageKey: 'cheeseMozzarella', altBrands: ['Go Cheese', 'Milky Mist'] },
      { brand: 'Nandini', baseName: 'Pure Buffalo Granular Desi Ghee', baseMrp: 495, units: ['200 ml', '500 ml', '1 L'], description: 'Rich white-gold granular buffalo ghee prized for laddoos and parathas.', imageKey: 'ghee', altBrands: ['Amul', 'Mother Dairy'] },
      { brand: 'Amul', baseName: 'Pure Fresh Khoya / Mawa Block', baseMrp: 125, units: ['200 g', '400 g', '500 g'], description: 'Slow-simmered milk solids for homemade gulab jamun, gujiya, and barfi.', imageKey: 'paneer', altBrands: ['Mother Dairy', 'Nandini'] },
      { brand: 'Amul', baseName: 'Amulya Dairy Whitener Milk Powder', baseMrp: 245, units: ['200 g', '500 g', '1 kg'], description: 'Instant dissolving rich milk powder for creamy travel tea and desserts.', imageKey: 'dairy', altBrands: ['Nestle Everyday', 'Mother Dairy'] },
      { brand: 'Milky Mist', baseName: 'Salted Whey High-Protein Drink', baseMrp: 65, units: ['200 ml', 'Pack of 2', 'Pack of 4'], description: '15g dairy protein chilled shake with zero added sugar for post-workout recovery.', imageKey: 'milk', altBrands: ['Amul', 'Epigamia'] },
      { brand: 'Amul', baseName: 'Belgian Chocolate Milkshake Can', baseMrp: 45, units: ['180 ml', '200 ml', 'Pack of 4'], description: 'Thick chilled cocoa milkshake made with real toned milk.', imageKey: 'dairy', altBrands: ['Hershey India', 'Mother Dairy'] },
      { brand: 'Country Delight', baseName: 'Fresh Whipping Bakery Cream', baseMrp: 155, units: ['250 ml', '500 ml', '1 L'], description: 'Stiff-peak dairy whipping cream crafted for birthday cakes and fruit trifles.', imageKey: 'dairyPack', altBrands: ['Amul', 'Milky Mist'] },
      { brand: 'Go Cheese', baseName: 'Italian Four-Cheese Pizza Blend', baseMrp: 195, units: ['200 g', '400 g', '500 g'], description: 'Gourmet blend of cheddar, mozzarella, gouda, and parmesan for baked dishes.', imageKey: 'cheeseMozzarella', altBrands: ['Amul', 'Milky Mist'] },
    ],
  },
  {
    category: 'Rice and grains',
    items: [
      { brand: 'India Gate', baseName: 'Classic 2-Year Aged Basmati Rice', baseMrp: 235, units: ['1 kg', '2 kg', '5 kg'], description: 'Extra-long slender aromatic Himalayan grains for royal Hyderabadi biryani.', imageKey: 'rice', altBrands: ['Daawat', 'Fortune'] },
      { brand: 'Aashirvaad', baseName: 'Sharbati 100% Whole Wheat Atta', baseMrp: 289, units: ['1 kg', '5 kg', '10 kg'], description: 'Chakki-milled MP wheat flour that keeps rotis pillow-soft for hours.', imageKey: 'atta', altBrands: ['Fortune', 'Pillsbury'] },
      { brand: 'Tata Sampann', baseName: 'Unpolished Yellow Toor Arhar Dal', baseMrp: 192, units: ['500 g', '1 kg', '2 kg'], description: 'High-protein unpolished pigeon peas retaining natural homestyle aroma.', imageKey: 'dalsPulses', altBrands: ['Organic Tattva', 'Fortune'] },
      { brand: 'Everest', baseName: 'Shahi Garam Masala & Whole Spices', baseMrp: 148, units: ['100 g', '200 g', 'Combo Jar'], description: 'Aromatic hand-roasted Indian garam masala, cardamom, clove, and cinnamon.', imageKey: 'spices', altBrands: ['MDH', 'Tata Sampann'] },
      { brand: 'Fortune', baseName: 'Sunlite Refined Sunflower Oil', baseMrp: 168, units: ['500 ml', '1 L', '5 L'], description: 'Light heart-friendly cooking oil fortified with Vitamins A, D, and E.', imageKey: 'oil', altBrands: ['Saffola', 'Dhara'] },
      { brand: 'Tata Sampann', baseName: 'Unpolished Red Masoor Dal', baseMrp: 142, units: ['500 g', '1 kg', '2 kg'], description: 'Quick-cooking iron-rich red lentils ideal for comforting daily dal tadka.', imageKey: 'dalsPulses', altBrands: ['Organic Tattva', 'Fortune'] },
      { brand: 'Tata Sampann', baseName: 'Jammu Red Rajma Chitra Beans', baseMrp: 175, units: ['500 g', '1 kg', '2 kg'], description: 'Creamy speckled Himalayan kidney beans made for authentic Punjabi rajma chawal.', imageKey: 'dalsPulses', altBrands: ['Organic Tattva', '24 Mantra'] },
      { brand: 'Tata Sampann', baseName: 'Bold White Kabuli Chana Chickpeas', baseMrp: 168, units: ['500 g', '1 kg', '2 kg'], description: 'Large tender chickpeas that cook velvety for Amritsari chole and hummus.', imageKey: 'dalsPulses', altBrands: ['Fortune', 'Organic Tattva'] },
      { brand: 'Daawat', baseName: 'Rozana Sona Masoori Steam Rice', baseMrp: 98, units: ['1 kg', '5 kg', '10 kg'], description: 'Lightweight everyday South Indian cooking rice that steams light and fluffy.', imageKey: 'grains', altBrands: ['India Gate', 'Fortune'] },
      { brand: 'Aashirvaad', baseName: 'Multigrain 6-Grain Healthy Atta', baseMrp: 315, units: ['1 kg', '5 kg', '10 kg'], description: 'Nutritious blend of wheat, soya, channa, oat, maize, and psyllium husk.', imageKey: 'atta', altBrands: ['Pillsbury', 'Organic Tattva'] },
      { brand: 'Tata Sampann', baseName: 'Fine Chana Dal Besan (Gram Flour)', baseMrp: 112, units: ['500 g', '1 kg', '2 kg'], description: '100% pure unblended chickpea flour for crispy pakoras, kadhi, and laddoo.', imageKey: 'grains', altBrands: ['Fortune', 'Rajdhani'] },
      { brand: 'Fortune', baseName: 'Kachi Ghani Pure Mustard Oil', baseMrp: 185, units: ['500 ml', '1 L', '2 L'], description: 'Traditional cold-pressed pungent sarson oil for North Indian pickles and curries.', imageKey: 'oil', altBrands: ['Dhara', 'Patanjali'] },
      { brand: 'Everest', baseName: 'Salem Haldi Pure Turmeric Powder', baseMrp: 84, units: ['100 g', '200 g', '500 g'], description: 'High-curcumin vibrant golden turmeric milled cold to lock essential oils.', imageKey: 'spices', altBrands: ['Tata Sampann', 'MDH'] },
      { brand: 'Everest', baseName: 'Kashmiri Lal Bright Red Chilli Powder', baseMrp: 115, units: ['100 g', '200 g', '500 g'], description: 'Mild-heat deep crimson Kashmiri mirch for restaurant-style tandoori colour.', imageKey: 'spices', altBrands: ['MDH', 'Catch'] },
      { brand: "Mother's Recipe", baseName: 'Traditional Punjabi Mango Achar Pickle', baseMrp: 135, units: ['200 g', '400 g', '500 g'], description: 'Sun-matured raw mango chunks steeped in mustard oil, fennel, and fenugreek.', imageKey: 'picklePapad', altBrands: ['Priya', 'Nilon'] },
      { brand: 'Lijjat', baseName: 'Crispy Black Pepper Urad Papad', baseMrp: 72, units: ['200 g', '400 g', 'Pack of 2'], description: 'Hand-rolled spiced urad dal papad that roasts crisp over open flame.', imageKey: 'picklePapad', altBrands: ["Mother's Recipe", 'Haldiram'] },
      { brand: 'Quaker', baseName: '100% Wholegrain Rolled Breakfast Oats', baseMrp: 195, units: ['400 g', '1 kg', '1.5 kg'], description: 'Heart-healthy soluble-fibre oats ready in 3 minutes for masala or fruit bowls.', imageKey: 'honeyOats', altBrands: ['Saffola', 'Bagrrys'] },
      { brand: 'Dabur', baseName: '100% Pure Himalayan Forest Honey', baseMrp: 245, units: ['250 g', '500 g', '1 kg'], description: 'NMR-tested pure golden wildflower honey with rich antioxidant enzymes.', imageKey: 'honeyOats', altBrands: ['Saffola', 'Organic India'] },
      { brand: 'Pintola', baseName: 'All-Natural Creamy Roasted Peanut Butter', baseMrp: 215, units: ['350 g', '510 g', '1 kg'], description: 'High-protein unsweetened roasted peanut spread with 30g protein per 100g.', imageKey: 'honeyOats', altBrands: ['MyFitness', 'Sundrop'] },
      { brand: 'Tata Sampann', baseName: 'High-Fibre Thick Indori Poha', baseMrp: 76, units: ['500 g', '1 kg', '2 kg'], description: 'Fluffy flattened rice flakes that stay separate for zesty kanda poha.', imageKey: 'grains', altBrands: ['Fortune', 'Organic Tattva'] },
      { brand: 'Rajdhani', baseName: 'Roasted Fine Bombay Sooji / Rava', baseMrp: 68, units: ['500 g', '1 kg', '2 kg'], description: 'Clean durum wheat semolina for fluffy breakfast upma, rava idli, and halwa.', imageKey: 'grains', altBrands: ['Fortune', 'Aashirvaad'] },
      { brand: 'Tata Sampann', baseName: 'Unpolished Yellow Moong & Split Urad Dal', baseMrp: 162, units: ['500 g', '1 kg', '2 kg'], description: 'Light, protein-rich lentils essential for comforting khichdi and crispy dosa.', imageKey: 'dalsPulses', altBrands: ['Organic Tattva', 'Fortune'] },
      { brand: '24 Mantra', baseName: 'Organic Whole Grain Brown Basmati Rice', baseMrp: 198, units: ['500 g', '1 kg', '2 kg'], description: 'Low-GI unpolished bran-intact brown rice for balanced fitness meals.', imageKey: 'rice', altBrands: ['India Gate', 'Daawat'] },
      { brand: '24 Mantra', baseName: 'Organic Finger Millet Ragi & Bajra Flour', baseMrp: 105, units: ['500 g', '1 kg', '2 kg'], description: 'Calcium-rich stone-ground ancient Indian millet flour for rotis and dosas.', imageKey: 'atta', altBrands: ['Organic Tattva', 'Aashirvaad'] },
      { brand: 'Borges', baseName: 'Extra Virgin Cold-Pressed Olive Oil', baseMrp: 585, units: ['250 ml', '500 ml', '1 L'], description: 'Fruity Spanish first-press olive oil for salads, pasta, and sautéing.', imageKey: 'oil', altBrands: ['Figaro', 'Leonardo'] },
      { brand: 'Tata Salt', baseName: 'Himalayan Pink Rock Salt (Sendha Namak)', baseMrp: 115, units: ['500 g', '1 kg', 'Pack of 2'], description: 'Unrefined mineral-rich pink crystal salt ideal for daily cooking and fasting.', imageKey: 'spices', altBrands: ['Catch', 'Organic Tattva'] },
      { brand: 'Organic Tattva', baseName: 'Kolhapur Natural Chemical-Free Jaggery (Gud)', baseMrp: 98, units: ['500 g', '1 kg', '750 g'], description: 'Iron-rich unrefined sugarcane jaggery powder for sweet chai and desserts.', imageKey: 'honeyOats', altBrands: ['24 Mantra', 'Dabur'] },
      { brand: 'Fortune', baseName: 'Monthly Atta & Sunflower Oil Pantry Combo', baseMrp: 425, units: ['Combo 2 kg', 'Combo 5 kg', 'Family Pack'], description: 'Essential Indian kitchen staple combo pairing chakki atta with pure cooking oil.', imageKey: 'attaOilCombo', altBrands: ['Aashirvaad', 'Saffola'] },
    ],
  },
  {
    category: 'Snacks',
    items: [
      { brand: 'Maggi', baseName: '2-Minute Masala Instant Noodles', baseMrp: 60, units: ['140 g', '280 g', '560 g'], description: 'India’s iconic 2-minute spiced masala noodles with roasted tastemaker.', imageKey: 'maggi', altBrands: ['Yippee', 'Ching Secret'] },
      { brand: "Haldiram's", baseName: 'Bikaneri Spicy Aloo Bhujia Namkeen', baseMrp: 95, units: ['150 g', '400 g', '1 kg'], description: 'Crisp mint-spiced potato sev namkeen for evening chai and chaat toppings.', imageKey: 'bhujia', altBrands: ['Bikaji', 'Balaji'] },
      { brand: "Lay's", baseName: 'India Magic Masala Potato Chips', baseMrp: 50, units: ['50 g', '95 g', '167 g'], description: 'Wafer-thin farm potato chips dusted with bold desi chilli and chaat spices.', imageKey: 'chips', altBrands: ['Bingo', 'Balaji'] },
      { brand: 'Farmley', baseName: 'Jumbo California Almonds & Cashew Mix', baseMrp: 325, units: ['200 g', '400 g', '500 g'], description: 'Crunchy premium dry fruit assortment of almonds, whole kaju, pista, and walnuts.', imageKey: 'dryFruits', altBrands: ['Happilo', 'Tulsi Nuts'] },
      { brand: 'Parle', baseName: 'Parle-G Original Gluco Biscuits', baseMrp: 45, units: ['200 g', '400 g', '800 g'], description: 'Timeless wheat-energy tea biscuits loved across every Indian household.', imageKey: 'parle', altBrands: ['Britannia', 'Sunfeast'] },
      { brand: "Haldiram's", baseName: 'Golden Kaju Pista Butter Cookies', baseMrp: 118, units: ['200 g', '350 g', '500 g'], description: 'Rich oven-baked Indian bakery cookies loaded with roasted cashew pieces.', imageKey: 'cookies', altBrands: ['Britannia Good Day', 'Unibic'] },
      { brand: 'Amul', baseName: '70% Single-Origin Dark Chocolate Bar', baseMrp: 135, units: ['150 g', 'Pack of 2', '250 g'], description: 'Velvety bittersweet Indian craft dark chocolate studded with roasted almonds.', imageKey: 'chocoGranola', altBrands: ['Cadbury Bournville', 'Lindt'] },
      { brand: 'Yoga Bar', baseName: 'Dark Chocolate & Almond Crunch Granola', baseMrp: 245, units: ['350 g', '500 g', '1 kg'], description: 'Wholegrain honey-roasted oat clusters with dark cocoa nibs and pumpkin seeds.', imageKey: 'chocoGranola', altBrands: ['True Elements', 'Bagrrys'] },
      { brand: 'Farmley', baseName: 'Roasted Peri-Peri Crunchy Makhana', baseMrp: 135, units: ['60 g', '90 g', '150 g'], description: 'Slow-roasted popped lotus seeds tossed in zesty peri-peri spice and olive oil.', imageKey: 'snacks', altBrands: ['Happilo', 'True Elements'] },
      { brand: 'Happilo', baseName: 'Roasted Salted Iranian Pistachios', baseMrp: 295, units: ['150 g', '250 g', '500 g'], description: 'Naturally split lightly sea-salted green pista kernels for clean snacking.', imageKey: 'dryFruits', altBrands: ['Farmley', 'Tulsi Nuts'] },
      { brand: 'Happilo', baseName: 'Snow-White Kashmiri Walnut Kernels', baseMrp: 315, units: ['200 g', '400 g', '500 g'], description: 'Omega-3 rich half-cut Kashmiri akhrot sealed nitrogen-fresh for crunch.', imageKey: 'dryFruits', altBrands: ['Farmley', 'Organic India'] },
      { brand: 'Lion Dates', baseName: 'Soft Arabian Medjool Seedless Dates', baseMrp: 225, units: ['250 g', '500 g', '1 kg'], description: 'Caramel-sweet natural iron-rich khajoor for instant healthy energy.', imageKey: 'dryFruits', altBrands: ['Farmley', 'Happilo'] },
      { brand: 'Act II', baseName: 'Golden Sizzle Instant Butter Popcorn', baseMrp: 68, units: ['150 g', 'Pack of 3', 'Pack of 6'], description: 'Fluffy cinema-style buttery popcorn that pops hot in 3 minutes.', imageKey: 'snacks', altBrands: ['4700BC', 'Bingo'] },
      { brand: 'Doritos', baseName: 'Nacho Cheese Crunchy Corn Chips', baseMrp: 55, units: ['82 g', '153 g', 'Pack of 2'], description: 'Triangular stone-ground corn tortilla chips seasoned with bold cheddar.', imageKey: 'chips', altBrands: ['Cornitos', 'Too Yumm'] },
      { brand: "Haldiram's", baseName: 'Khatta Meetha & Navratan Mixture', baseMrp: 98, units: ['200 g', '400 g', '1 kg'], description: 'Sweet-tangy crunchy blend of boondi, sev, green peas, and roasted peanuts.', imageKey: 'bhujia', altBrands: ['Bikaji', 'Balaji'] },
      { brand: 'Beyond Snack', baseName: 'Kerala Peri-Peri Thin Banana Chips', baseMrp: 95, units: ['85 g', '150 g', '300 g'], description: 'Authentic thin-sliced Nendran banana chips fried crisp in pure coconut oil.', imageKey: 'chips', altBrands: ['Haldiram', 'Balaji'] },
      { brand: 'Bikaji', baseName: 'Crispy Methi Masala Gujarati Khakhra', baseMrp: 85, units: ['200 g', '400 g', 'Pack of 2'], description: 'Paper-thin roasted whole wheat fenugreek crisps for low-oil tea breaks.', imageKey: 'picklePapad', altBrands: ['Haldiram', 'Paper Boat'] },
      { brand: 'Britannia', baseName: 'Dark Chocolate Bourbon Cream Biscuits', baseMrp: 45, units: ['150 g', '300 g', 'Pack of 3'], description: 'Sugar-dusted dark cocoa biscuits sandwiched with smooth chocolate cream.', imageKey: 'cookies', altBrands: ['Sunfeast Dark Fantasy', 'Oreo'] },
      { brand: "Haldiram's", baseName: 'Crispy Roasted Salted Moong Dal', baseMrp: 82, units: ['150 g', '200 g', '400 g'], description: 'Golden crisp fried yellow moong lentils lightly dusted with rock salt.', imageKey: 'bhujia', altBrands: ['Bikaji', 'Balaji'] },
      { brand: 'Paper Boat', baseName: 'Lonavala Crunchy Peanut Jaggery Chikki', baseMrp: 95, units: ['150 g', '250 g', 'Pack of 2'], description: 'Traditional brittle bar of roasted peanuts caramelised in pure Kolhapur gud.', imageKey: 'chocoGranola', altBrands: ['Haldiram', 'Bikaji'] },
      { brand: 'Kurkure', baseName: 'Masala Munch Crunchy Corn Puffs', baseMrp: 30, units: ['75 g', '150 g', 'Pack of 3'], description: 'Iconic twisted Indian rice-corn sticks coated in tangy street-style masala.', imageKey: 'chipsNamkeenPack', altBrands: ['Bingo Tedhe Medhe', 'Too Yumm'] },
      { brand: 'Haldiram', baseName: 'South Indian Butter Chakli Murukku', baseMrp: 92, units: ['200 g', '400 g', 'Pack of 2'], description: 'Spiral crunchy rice-flour and sesame-butter murukku crafted for filter coffee.', imageKey: 'snacks', altBrands: ['Bikaji', 'A2B'] },
      { brand: 'Yoga Bar', baseName: '20g Whey Protein Almond Fudge Bar', baseMrp: 115, units: ['60 g', 'Pack of 2', 'Pack of 4'], description: 'No-preservative high-protein snack bar with real cocoa, dates, and almonds.', imageKey: 'chocoGranola', altBrands: ['The Whole Truth', 'RiteBite'] },
      { brand: 'Haldiram', baseName: 'Chatpata Hing & Masala Peanuts', baseMrp: 78, units: ['200 g', '400 g', 'Pack of 2'], description: 'Crunchy besan-coated spicy peanuts seasoned with asafoetida and clove.', imageKey: 'chipsNamkeenPack', altBrands: ['Bikaji', 'Balaji'] },
      { brand: 'Unibic', baseName: 'Choco Chip & Oatmeal Digestive Cookies', baseMrp: 95, units: ['150 g', '300 g', '500 g'], description: 'High-fibre rolled oat cookies speckled with rich dark chocolate chips.', imageKey: 'cookies', altBrands: ['Britannia NutriChoice', 'Sunfeast'] },
      { brand: 'Ching Secret', baseName: 'Schezwan Stir-Fry Hakka Noodles', baseMrp: 68, units: ['150 g', '300 g', '600 g'], description: 'Non-sticky Desi-Chinese hakka noodles paired with fiery Schezwan seasoning.', imageKey: 'maggi', altBrands: ['Maggi', 'Top Ramen'] },
      { brand: 'Happilo', baseName: 'Trail Mix Roasted Pumpkin & Chia Seeds', baseMrp: 235, units: ['200 g', '400 g', '500 g'], description: 'Nutrient-dense superseed blend of pumpkin, flax, sunflower, and cranberries.', imageKey: 'dryFruits', altBrands: ['True Elements', 'Farmley'] },
      { brand: "Lay's", baseName: 'Movie Night Chips & Namkeen Party Pack', baseMrp: 148, units: ['300 g', '500 g', 'Party Pack'], description: 'Complete crunchy party assortment of masala potato chips and Bikaneri sev.', imageKey: 'chipsNamkeenPack', altBrands: ["Haldiram's", 'Bingo'] },
    ],
  },
  {
    category: 'Beverages',
    items: [
      { brand: 'Tata Tea', baseName: 'Gold Assam Long-Leaf Kadak Chai', baseMrp: 295, units: ['250 g', '500 g', '1 kg'], description: '15% gently rolled Assam aroma leaves blended with rich CTC grains.', imageKey: 'tea', altBrands: ['Red Label', 'Wagh Bakri'] },
      { brand: 'Tata Coffee', baseName: 'Grand Roasted Instant Coffee', baseMrp: 245, units: ['50 g', '100 g', '200 g'], description: 'Aromatic South Indian Arabica-Robusta crystals with decoction flavour lock.', imageKey: 'coffee', altBrands: ['Nescafe', 'Bru'] },
      { brand: 'Real', baseName: 'Fruit Power Mixed Fruit 100% Juice', baseMrp: 135, units: ['200 ml', '1 L', 'Pack of 2'], description: 'Goodness of 9 tropical fruits packed with Vitamin C and zero preservatives.', imageKey: 'juice', altBrands: ['Tropicana', 'B Natural'] },
      { brand: 'Raw Pressery', baseName: 'Fresh Tender Coconut Electrolyte Water', baseMrp: 65, units: ['200 ml', '500 ml', '1 L'], description: '100% pure cold-filled green coconut water rich in natural potassium.', imageKey: 'coconutCooler', altBrands: ['Paper Boat', 'Real'] },
      { brand: 'Bisleri', baseName: 'Purified Mineral Drinking Water', baseMrp: 25, units: ['1 L', '2 L', 'Pack of 6'], description: '10-step purified hydration enriched with essential magnesium and minerals.', imageKey: 'water', altBrands: ['Kinley', 'Aquafina'] },
      { brand: 'Organic India', baseName: 'Tulsi Ginger Immunity Green Tea', baseMrp: 185, units: ['25 bags', '50 bags', '100 g'], description: 'Soothing antioxidant green tea infused with sacred Indian tulsi and ginger.', imageKey: 'teaCoffeePack', altBrands: ['Lipton', 'Tetley'] },
      { brand: 'Bru', baseName: 'Authentic South Indian Filter Coffee Powder', baseMrp: 210, units: ['200 g', '500 g', '100 g'], description: 'Traditional 80:20 roasted coffee and chicory decoction blend for brass tumbler.', imageKey: 'coffee', altBrands: ['Cothas', 'Tata Coffee'] },
      { brand: 'Tropicana', baseName: '100% Cold-Pressed Valencia Orange Juice', baseMrp: 145, units: ['200 ml', '1 L', 'Pack of 2'], description: 'No-added-sugar pure squeezed orange juice bursting with morning sunshine.', imageKey: 'juice', altBrands: ['Real', 'Raw Pressery'] },
      { brand: 'Sleepy Owl', baseName: 'Hazelnut Iced Cold Coffee Can', baseMrp: 68, units: ['200 ml', 'Pack of 2', 'Pack of 4'], description: 'Creamy ready-to-drink Arabica cold brew latte sweetened lightly with hazelnut.', imageKey: 'coffee', altBrands: ['Nescafe', 'Starbucks India'] },
      { brand: 'B Natural', baseName: 'Ruby Pomegranate Antioxidant Juice', baseMrp: 140, units: ['200 ml', '1 L', 'Pack of 2'], description: 'Not-from-concentrate Indian Bhagwa anar juice retaining rich fruit fibre.', imageKey: 'juice', altBrands: ['Real', 'Raw Pressery'] },
      { brand: 'Wagh Bakri', baseName: 'Spiced Elaichi-Ginger Instant Chai Premix', baseMrp: 195, units: ['140 g', '260 g', '10 sachets'], description: 'Instant 1-minute kadak masala chai sachets with cardamom, clove, and ginger.', imageKey: 'tea', altBrands: ['Girnar', 'Tata Tea'] },
      { brand: 'Hamdard', baseName: 'Rooh Afza Classic Rose Sharbat Syrup', baseMrp: 175, units: ['750 ml', '500 ml', 'Pack of 2'], description: 'Timeless fragrant rose and herbal summer sharbat for chilled milk and falooda.', imageKey: 'drinksPack', altBrands: ['Mapro', 'Guruji'] },
      { brand: 'Cadbury', baseName: 'Bournvita Pro-Health Chocolate Malt', baseMrp: 265, units: ['500 g', '750 g', '1 kg'], description: 'Malted cocoa nutrition powder enriched with Vitamin D, Iron, and Zinc.', imageKey: 'teaCoffeePack', altBrands: ['Horlicks', 'Complan'] },
      { brand: 'Real', baseName: 'Pink Guava Pulpy Fruit Nectar', baseMrp: 128, units: ['200 ml', '1 L', 'Pack of 2'], description: 'Thick fragrant Allahabad pink guava juice awesome with a pinch of chaat masala.', imageKey: 'juice', altBrands: ['B Natural', 'Tropicana'] },
      { brand: 'Lipton', baseName: 'Chilled Peach & Lemon Iced Tea Mix', baseMrp: 165, units: ['250 g', '400 g', '500 ml'], description: 'Instant refreshing tangy iced tea bursting with crisp lemon and peach notes.', imageKey: 'drinksPack', altBrands: ['Nestea', 'Organic India'] },
      { brand: 'Blue Tokai', baseName: 'Medium Roast Attikan Whole Coffee Beans', baseMrp: 440, units: ['250 g', '500 g', '100 g'], description: 'Single-estate Chikmagalur specialty Arabica beans with dark chocolate notes.', imageKey: 'coffee', altBrands: ['Sleepy Owl', 'Tata Coffee'] },
      { brand: 'Organic India', baseName: 'Calming Chamomile Honey Herbal Infusion', baseMrp: 215, units: ['25 bags', '50 bags', '100 g'], description: 'Caffeine-free golden chamomile blossoms for peaceful bedtime relaxation.', imageKey: 'tea', altBrands: ['Typhoo', 'Tetley'] },
      { brand: 'Guruji', baseName: 'Shahi Kesar Badam Thandai Syrup', baseMrp: 245, units: ['750 ml', '500 ml', 'Pack of 2'], description: 'Festive almond, fennel, saffron, and rose-petal cooling milk concentrate.', imageKey: 'drinksPack', altBrands: ['Haldiram', 'Mapro'] },
      { brand: 'Electral', baseName: 'Ready-to-Drink Orange Electrolyte ORS', baseMrp: 35, units: ['200 ml', 'Pack of 4', 'Pack of 6'], description: 'WHO-formula rapid hydration drink replenishing essential salts and energy.', imageKey: 'coconutCooler', altBrands: ['Gatorade', 'Fast&Up'] },
      { brand: 'Himalayan', baseName: 'Natural Mineral Spring Alkaline Water', baseMrp: 65, units: ['1 L', '500 ml', 'Pack of 6'], description: 'Naturally filtered Shivalik mountain spring water with balanced pH 7.4.', imageKey: 'water', altBrands: ['Evocus', 'Bisleri'] },
      { brand: 'Bombae', baseName: 'Ginger Lemon Probiotic Kombucha', baseMrp: 115, units: ['250 ml', 'Pack of 2', 'Pack of 4'], description: 'Naturally fermented sparkling live-culture gut health tea with fiery ginger.', imageKey: 'coconutCooler', altBrands: ['Mossant', 'Raw Pressery'] },
      { brand: 'Red Label', baseName: 'Natural Care 5-Ayurvedic Spice Tea', baseMrp: 285, units: ['250 g', '500 g', '1 kg'], description: 'Immunity-supporting CTC tea infused with ashwagandha, mulethi, and tulsi.', imageKey: 'tea', altBrands: ['Tata Tea', 'Wagh Bakri'] },
      { brand: 'Tropicana', baseName: 'Cranberry & Apple Antioxidant Delight', baseMrp: 145, units: ['200 ml', '1 L', 'Pack of 2'], description: 'Tart ruby cranberry blended with crisp apple juice for refreshing mocktails.', imageKey: 'juice', altBrands: ['Real', 'Ocean Spray'] },
      { brand: 'Cadbury', baseName: 'Velvet Drinking Hot Chocolate Powder', baseMrp: 195, units: ['200 g', '400 g', '500 g'], description: 'Rich silky cocoa powder that whisks into cozy café-style hot chocolate.', imageKey: 'teaCoffeePack', altBrands: ['Hershey India', 'Nestle'] },
      { brand: 'Mapro', baseName: 'Mahabaleshwar Whole Strawberry Crush', baseMrp: 215, units: ['750 ml', '500 ml', '1 L'], description: 'Real fruit pulp squash for thick strawberry shakes, lassi, and sundaes.', imageKey: 'drinksPack', altBrands: ['Mala', 'Hamdard'] },
      { brand: 'Nescafe', baseName: 'Gold Blend Freeze-Dried Coffee Jar', baseMrp: 495, units: ['50 g', '100 g', '200 g'], description: 'Golden-roasted smooth mountain Arabica granules for aromatic black coffee.', imageKey: 'coffee', altBrands: ['Tata Coffee', 'Bru'] },
      { brand: 'Tata Tea', baseName: 'Darjeeling First Flush Whole Leaf Tea', baseMrp: 340, units: ['100 g', '250 g', '500 g'], description: 'Delicate floral muscatel highland tea leaves brewed without milk.', imageKey: 'tea', altBrands: ['Organic India', 'Wagh Bakri'] },
      { brand: 'Tata Tea', baseName: 'Morning Chai & Filter Coffee Gift Duo', baseMrp: 365, units: ['350 g', '500 g', 'Gift Pack'], description: 'Wake-up beverage combo pairing Assam gold tea leaves with dark-roast coffee.', imageKey: 'teaCoffeePack', altBrands: ['Bru', 'Wagh Bakri'] },
    ],
  },
  {
    category: 'Bakery products',
    items: [
      { brand: 'English Oven', baseName: '100% Whole Wheat Brown Bread', baseMrp: 54, units: ['400 g', '450 g', '700 g'], description: 'Zero-maida soft high-fibre wholegrain loaf freshly baked every morning.', imageKey: 'bread', altBrands: ['Harvest Gold', 'Britannia'] },
      { brand: "The Baker's Dozen", baseName: 'Flaky French Butter Croissants', baseMrp: 135, units: ['2 pcs', '4 pcs', '200 g'], description: 'Golden honeycomb-layered artisan butter croissants for café mornings.', imageKey: 'croissants', altBrands: ['Britannia', 'English Oven'] },
      { brand: "The Baker's Dozen", baseName: 'Dark Chocolate Walnut Fudge Brownies', baseMrp: 165, units: ['2 pcs', '4 pcs', '200 g'], description: 'Gooey crackle-top Belgian chocolate brownies loaded with roasted walnuts.', imageKey: 'muffinsBrownies', altBrands: ['Britannia', 'Modern Bakery'] },
      { brand: 'Britannia', baseName: 'Double Choco Chip Bakery Muffins', baseMrp: 115, units: ['4 pcs', '6 pcs', '220 g'], description: 'Fluffy dome-top golden vanilla muffins studded with melty chocolate chips.', imageKey: 'muffinsBrownies', altBrands: ["The Baker's Dozen", 'English Oven'] },
      { brand: 'Harvest Gold', baseName: 'Multigrain Flax & Sesame Seeded Loaf', baseMrp: 72, units: ['400 g', '450 g', 'Pack of 2'], description: 'Nutty crusted bread enriched with flax, sunflower, oats, and melon seeds.', imageKey: 'bakeryPack', altBrands: ['English Oven', "The Baker's Dozen"] },
      { brand: 'Britannia', baseName: 'Toastea Crispy Cardamom Elaichi Rusk', baseMrp: 68, units: ['200 g', '300 g', '600 g'], description: 'Double-baked golden suji rusk lightly scented with green cardamom for chai.', imageKey: 'bakeryPack', altBrands: ['Parle', 'Harvest Gold'] },
      { brand: 'English Oven', baseName: 'Soft Mumbai Ladi Pav Buns', baseMrp: 42, units: ['6 pcs', '12 pcs', '250 g'], description: 'Pillow-soft oven-fresh pav rolls essential for buttery pav bhaji and vada pav.', imageKey: 'dairy', altBrands: ['Harvest Gold', 'Modern Bakery'] },
      { brand: 'Britannia', baseName: 'Eggless Vanilla Marble Tea Cake', baseMrp: 98, units: ['180 g', '250 g', '350 g'], description: 'Moist swirl sponge slice cake baked eggless for afternoon tea.', imageKey: 'croissants', altBrands: ["The Baker's Dozen", 'Monginis'] },
      { brand: 'English Oven', baseName: 'Toasted Sesame Gourmet Burger Buns', baseMrp: 48, units: ['4 pcs', '6 pcs', '250 g'], description: 'Fluffy golden sesame-topped burger buns fresh out of the oven.', imageKey: 'bread', altBrands: ['Harvest Gold', 'Modern Bakery'] },
      { brand: 'English Oven', baseName: 'Whole Wheat Ready Pizza Base', baseMrp: 56, units: ['2 pcs', '4 pcs', '250 g'], description: 'Soft stone-baked wheat pizza crusts ready for quick homemade dinners.', imageKey: 'bakeryPack', altBrands: ['Harvest Gold', "The Baker's Dozen"] },
      { brand: "The Baker's Dozen", baseName: 'Roasted Garlic & Herb Sourdough Loaf', baseMrp: 148, units: ['250 g', '400 g', 'Pack of 2'], description: 'Naturally fermented crusty sourdough infused with confit garlic and oregano.', imageKey: 'bread', altBrands: ['English Oven', 'Modern Bakery'] },
      { brand: 'Britannia', baseName: 'Crispy Jeera & Ajwain Khari Puff', baseMrp: 78, units: ['200 g', '300 g', '400 g'], description: 'Airy multi-layered savoury puff pastry seasoned with carom and cumin seeds.', imageKey: 'croissants', altBrands: ["Haldiram's", 'Harvest Gold'] },
      { brand: "The Baker's Dozen", baseName: 'Pain au Chocolat Filled Pastry', baseMrp: 145, units: ['2 pcs', '4 pcs', '180 g'], description: 'Flaky French pastry wrapped around twin batons of rich dark chocolate.', imageKey: 'croissants', altBrands: ['Britannia', 'English Oven'] },
      { brand: 'English Oven', baseName: 'Soft Whole Wheat Tortilla Wraps', baseMrp: 95, units: ['6 pcs', '8 pcs', '300 g'], description: 'Pliable zero-tear wraps crafted for paneer kathi rolls and burritos.', imageKey: 'bakeryPack', altBrands: ['Fresho Signature', "The Baker's Dozen"] },
      { brand: 'Modern Bakery', baseName: 'Soft Punjabi Tandoori Kulcha Pack', baseMrp: 48, units: ['4 pcs', '6 pcs', '250 g'], description: 'Coriander-flecked soft bakery kulchas ready to warm on tawa with chole.', imageKey: 'dairy', altBrands: ['English Oven', 'Harvest Gold'] },
      { brand: 'Monginis', baseName: 'Festive Rum-Free Dry Fruit Plum Cake', baseMrp: 175, units: ['250 g', '400 g', '500 g'], description: 'Spiced caramel cake packed with candied citrus peel, raisins, and cashews.', imageKey: 'muffinsBrownies', altBrands: ['Britannia', "The Baker's Dozen"] },
      { brand: "The Baker's Dozen", baseName: 'Irani Cafe Classic Mawa Cupcakes', baseMrp: 135, units: ['4 pcs', '6 pcs', '220 g'], description: 'Cardamom-rich buttery khoya cakes baked golden like heritage Mumbai cafés.', imageKey: 'muffinsBrownies', altBrands: ['Monginis', 'Britannia'] },
      { brand: 'Britannia', baseName: 'Soft Milk White Sandwich Bread', baseMrp: 48, units: ['400 g', '450 g', '700 g'], description: 'Super-soft milky white bread slices ideal for club sandwiches and French toast.', imageKey: 'bread', altBrands: ['Harvest Gold', 'Modern Bakery'] },
      { brand: 'English Oven', baseName: 'Mediterranean Whole Wheat Pita Pockets', baseMrp: 82, units: ['4 pcs', '6 pcs', '250 g'], description: 'Soft hollow-pocket flatbreads perfect for hummus, falafel, and paneer wraps.', imageKey: 'bakeryPack', altBrands: ["The Baker's Dozen", 'Modern Bakery'] },
      { brand: "The Baker's Dozen", baseName: 'Crunchy Herb & Sea Salt Breadsticks', baseMrp: 112, units: ['100 g', '180 g', 'Pack of 2'], description: 'Slender Italian grissini baked crisp with olive oil and rosemary for soups.', imageKey: 'croissants', altBrands: ['Unibic', 'English Oven'] },
      { brand: 'Monginis', baseName: 'Chocolate Cream Swiss Roll Slice', baseMrp: 95, units: ['150 g', '250 g', 'Pack of 2'], description: 'Light cocoa sponge rolled tight around whipped vanilla-choco cream.', imageKey: 'muffinsBrownies', altBrands: ['Britannia', 'Modern Bakery'] },
      { brand: "The Baker's Dozen", baseName: 'Italian Rosemary Sea-Salt Focaccia', baseMrp: 128, units: ['200 g', '300 g', 'Pack of 2'], description: 'Dimpled olive-oil artisan flatbread topped with fresh rosemary needles.', imageKey: 'bread', altBrands: ['English Oven', 'Modern Bakery'] },
      { brand: 'Britannia', baseName: 'Glazed Mini Choco-Dip Donut Bites', baseMrp: 118, units: ['4 pcs', '6 pcs', '200 g'], description: 'Pillow-soft ring donuts glazed with dark cocoa and rainbow sprinkles.', imageKey: 'muffinsBrownies', altBrands: ['Monginis', "The Baker's Dozen"] },
      { brand: "The Baker's Dozen", baseName: 'Roasted Almond Espresso Biscotti', baseMrp: 155, units: ['150 g', '250 g', 'Pack of 2'], description: 'Twice-baked crunchy Italian almond biscuits made for dipping in coffee.', imageKey: 'cookies', altBrands: ['Unibic', 'Britannia'] },
      { brand: 'English Oven', baseName: 'Hot Dog & Submarine Sandwich Rolls', baseMrp: 52, units: ['4 pcs', '6 pcs', '250 g'], description: 'Long soft bakery sub rolls ready for loaded paneer tikka subs.', imageKey: 'bread', altBrands: ['Harvest Gold', 'Modern Bakery'] },
      { brand: 'Britannia', baseName: 'Warm Cinnamon Sugar Brioche Rolls', baseMrp: 145, units: ['2 pcs', '4 pcs', '220 g'], description: 'Soft swirled butter pastry glazed with aromatic Ceylon cinnamon icing.', imageKey: 'croissants', altBrands: ["The Baker's Dozen", 'Monginis'] },
      { brand: 'Harvest Gold', baseName: 'High-Protein Oats & Honey Loaf', baseMrp: 78, units: ['400 g', '450 g', 'Pack of 2'], description: 'Wholesome rolled-oat breakfast loaf lightly sweetened with forest honey.', imageKey: 'bakeryPack', altBrands: ['English Oven', "The Baker's Dozen"] },
      { brand: 'Monginis', baseName: 'Blueberry Crumble Bakery Muffins', baseMrp: 125, units: ['4 pcs', '6 pcs', '220 g'], description: 'Tender butter muffins bursting with juicy whole blueberries and streusel top.', imageKey: 'muffinsBrownies', altBrands: ["The Baker's Dozen", 'Britannia'] },
    ],
  },
  {
    category: 'Household essentials',
    items: [
      { brand: 'Surf Excel', baseName: 'Matic Top Load Stain-Remove Detergent', baseMrp: 245, units: ['500 g', '1 kg', '2 kg'], description: 'Deep-clean enzyme powder that lifts tough curry, oil, and mud stains fast.', imageKey: 'surf', altBrands: ['Ariel', 'Tide'] },
      { brand: 'Vim', baseName: '100-Lemon Power Dishwash Liquid Gel', baseMrp: 128, units: ['250 ml', '500 ml', '750 ml'], description: 'Concentrated lemon dish gel that cuts burnt grease with zero white residue.', imageKey: 'vim', altBrands: ['Pril', 'Exo'] },
      { brand: 'Colin', baseName: 'Sparkling Glass & Surface Shine Spray', baseMrp: 118, units: ['250 ml', '500 ml', '1 L'], description: 'Anti-dust streak-free cleaner for mirrors, kitchen tops, and appliances.', imageKey: 'colin', altBrands: ['Mr Muscle', 'Lizol'] },
      { brand: 'Origami', baseName: '3-Ply Ultra-Absorbent Kitchen Towel Rolls', baseMrp: 158, units: ['2 rolls', '4 rolls', '6 rolls'], description: 'Embossed oil-blotting paper rolls crafted from virgin pulp for spotless kitchens.', imageKey: 'kitchenFoilTowels', altBrands: ['Bella', 'Selpak'] },
      { brand: 'Freshwrapp', baseName: 'Heavy-Duty Food-Grade Aluminium Foil', baseMrp: 145, units: ['9 m', '18 m', '72 m'], description: 'Thick tear-resistant kitchen foil that keeps rotis and tiffins piping warm.', imageKey: 'kitchenFoilTowels', altBrands: ['Oddy Uniwraps', 'Origami'] },
      { brand: 'Lizol', baseName: 'Citrus Disinfectant Floor Surface Cleaner', baseMrp: 198, units: ['500 ml', '1 L', '2 L'], description: 'Kills 99.9% household germs leaving sparkling floors and fresh citrus scent.', imageKey: 'householdPack', altBrands: ['Domex', 'Harpic'] },
      { brand: 'Harpic', baseName: 'Power Plus 10x Toilet Bowl Cleaner', baseMrp: 112, units: ['500 ml', '1 L', 'Pack of 2'], description: 'Thick limescale and stain-dissolving formula for hygienic bathrooms.', imageKey: 'colin', altBrands: ['Domex', 'Lizol'] },
      { brand: 'Comfort', baseName: 'Morning Fresh Lily Fabric Conditioner', baseMrp: 225, units: ['400 ml', '860 ml', '1.5 L'], description: 'After-wash softening rinse that locks long-lasting floral fragrance into clothes.', imageKey: 'surf', altBrands: ['Surf Excel', 'Godrej Ezee'] },
      { brand: 'Ariel', baseName: 'Matic Front Load Liquid Detergent', baseMrp: 275, units: ['500 ml', '1 L', '2 L'], description: 'Low-suds colour-protect liquid wash engineered for front-load drums.', imageKey: 'surf', altBrands: ['Surf Excel', 'Tide'] },
      { brand: 'Scotch-Brite', baseName: 'Heavy-Duty Dish Scrub Pads & Steel Wool', baseMrp: 85, units: ['Pack of 3', 'Pack of 5', 'Pack of 8'], description: 'Scratch-safe non-stick sponges paired with rust-free stainless scrubbers.', imageKey: 'vim', altBrands: ['Vim', 'Gala'] },
      { brand: 'Shalimar', baseName: 'Biodegradable Drawstring Garbage Bags', baseMrp: 98, units: ['30 pcs', '60 pcs', '90 pcs'], description: 'Leak-proof medium kitchen bin liners with clean easy-tie handles.', imageKey: 'kitchenFoilTowels', altBrands: ['Origami', 'Ezee'] },
      { brand: 'Good Knight', baseName: 'Gold Flash Mosquito Liquid Vaporiser', baseMrp: 155, units: ['1 Machine + Refill', 'Pack of 2', 'Pack of 4'], description: 'Dual-mode instant mosquito protection shield for peaceful sleep.', imageKey: 'householdPack', altBrands: ['All Out', 'Mortein'] },
      { brand: 'Godrej Aer', baseName: 'Cool Surf Blue Room Spray Freshener', baseMrp: 168, units: ['220 ml', 'Pack of 2', '300 ml'], description: 'Fine-mist instant odour neutraliser filling living rooms with ocean breeze.', imageKey: 'colin', altBrands: ['Odonil', 'Air Wick'] },
      { brand: 'Oddy', baseName: 'Uniwraps Non-Stick Baking & Roti Paper', baseMrp: 132, units: ['11 m', '25 m', 'Pack of 2'], description: 'Greaseproof breathable parchment paper keeping parathas non-soggy.', imageKey: 'kitchenFoilTowels', altBrands: ['Freshwrapp', 'Origami'] },
      { brand: 'Mangaldeep', baseName: 'Sandalwood & Jasmine Puja Agarbatti', baseMrp: 75, units: ['100 sticks', '200 sticks', 'Combo Pack'], description: 'Long-burning charcoal-free temple fragrance incense sticks for daily prayers.', imageKey: 'householdPack', altBrands: ['Cycle Pure', 'Phool'] },
      { brand: 'Origami', baseName: 'Ultra-Soft 2-Ply Facial Tissue Box', baseMrp: 95, units: ['100 pulls', '200 pulls', 'Pack of 3'], description: 'Gentle lint-free tissues for dining tables, cars, and office desks.', imageKey: 'kitchenFoilTowels', altBrands: ['Bella', 'Kleenex'] },
      { brand: 'Vanish', baseName: 'Oxi Action Fabric Stain Remover Gel', baseMrp: 195, units: ['400 ml', '800 ml', '1 L'], description: 'Colour-safe oxygen stain booster lifting coffee, turmeric, and ink marks.', imageKey: 'surf', altBrands: ['Surf Excel', 'Ariel'] },
      { brand: 'Gala', baseName: 'Lint-Free Microfiber Cleaning Cloths', baseMrp: 145, units: ['Pack of 3', 'Pack of 5', 'Pack of 8'], description: 'Super-absorbent reusable cloths for spotless glass, screens, and counters.', imageKey: 'kitchenFoilTowels', altBrands: ['Scotch-Brite', '3M'] },
      { brand: 'Duracell', baseName: 'Ultra AA Alkaline Long-Life Batteries', baseMrp: 165, units: ['Pack of 4', 'Pack of 8', 'Pack of 10'], description: 'Leak-proof high-density cells for TV remotes, wall clocks, and smart locks.', imageKey: 'householdPack', altBrands: ['Eveready', 'Panasonic'] },
      { brand: 'Odonil', baseName: 'Natural Camphor & Lavender Gel Pocket', baseMrp: 115, units: ['Pack of 3', 'Pack of 4', 'Pack of 6'], description: '30-day continuous fragrance blocks for wardrobes and washrooms.', imageKey: 'colin', altBrands: ['Godrej Aer', 'Air Wick'] },
      { brand: 'Mr Muscle', baseName: 'Kitchen Chimney & Gas Hob Degreaser', baseMrp: 185, units: ['500 ml', '750 ml', 'Pack of 2'], description: 'Heavy-duty citrus foam spray dissolving stubborn Indian tadka oil buildup.', imageKey: 'colin', altBrands: ['Colin', 'Vim'] },
      { brand: 'Cycle Pure', baseName: 'Panchadeep Puja Lamp Oil & Cotton Wicks', baseMrp: 165, units: ['500 ml', '1 L', 'Combo Pack'], description: 'Traditional blend of sesame, neem, and castor oils for bright steady diyas.', imageKey: 'oil', altBrands: ['Mangaldeep', 'Patanjali'] },
      { brand: 'Vim', baseName: 'Anti-Bacterial Lemon Dishwash Bar Tub', baseMrp: 65, units: ['250 g', '500 g', 'Pack of 3'], description: 'Power-packed scrub bar with poly-coat base that doesn’t turn soggy.', imageKey: 'vim', altBrands: ['Exo', 'Pril'] },
      { brand: 'Philips', baseName: '9W Cool Daylight LED Saver Bulb', baseMrp: 125, units: ['1 pc', 'Pack of 2', 'Pack of 4'], description: 'Eye-comfort surge-protected bright white LED lamp saving 85% electricity.', imageKey: 'householdPack', altBrands: ['Wipro', 'Syska'] },
      { brand: 'Gala', baseName: 'Spin Mop Microfiber Replacement Refill', baseMrp: 175, units: ['1 pc', 'Pack of 2', 'Pack of 3'], description: 'Deep-reach washable 360-degree mop head picking up fine dust effortlessly.', imageKey: 'kitchenFoilTowels', altBrands: ['Scotch-Brite', 'Spotzero'] },
      { brand: 'Godrej Ezee', baseName: 'Winter Woollen & Silk Liquid Wash', baseMrp: 188, units: ['500 g', '1 kg', '2 kg'], description: 'No-soda pH-neutral gentle liquid keeping sweaters fluffy and shrink-free.', imageKey: 'surf', altBrands: ['Surf Excel', 'Genteel'] },
      { brand: 'Freshwrapp', baseName: 'Stretch Seal Cling Wrap Food Film', baseMrp: 112, units: ['30 m', '60 m', 'Pack of 2'], description: 'Microwave-safe airtight wrap keeping cut fruits and bowls fresh in fridge.', imageKey: 'kitchenFoilTowels', altBrands: ['Oddy', 'Origami'] },
      { brand: 'Surf Excel', baseName: 'Complete Home Hygiene & Surface Care Kit', baseMrp: 318, units: ['Combo Pack', '1.5 L', '2 L'], description: 'All-in-one laundry detergent, lemon dish gel, and floor disinfectant bundle.', imageKey: 'householdPack', altBrands: ['Vim', 'Lizol'] },
    ],
  },
  {
    category: 'Personal care',
    items: [
      { brand: 'Dettol', baseName: 'Original Pine Germ-Guard Handwash Pump', baseMrp: 119, units: ['200 ml', '750 ml', '1.5 L'], description: 'Dermatologically tested pH-balanced handwash killing 99.9% illness germs.', imageKey: 'dettol', altBrands: ['Lifebuoy', 'Savlon'] },
      { brand: 'Himalaya', baseName: 'Purifying Neem & Turmeric Face Wash', baseMrp: 178, units: ['100 ml', '150 ml', '200 ml'], description: 'Soap-free herbal daily cleanser keeping acne-prone skin clear and fresh.', imageKey: 'facewash', altBrands: ['Mamaearth', 'Garnier'] },
      { brand: 'Dabur', baseName: 'Red Ayurvedic Clove & Mint Toothpaste', baseMrp: 125, units: ['100 g', '200 g', '300 g'], description: 'Clinically proven herbal dental paste with clove oil, pudina, and ginger.', imageKey: 'toothpaste', altBrands: ['Colgate', 'Sensodyne'] },
      { brand: 'Parachute', baseName: '100% Pure Sun-Dried Coconut Hair Oil', baseMrp: 132, units: ['175 ml', '300 ml', '600 ml'], description: 'Unrefined pure Indian coconut oil for deep root nourishment and shine.', imageKey: 'hairOil', altBrands: ['Dabur Vatika', 'Bajaj Almond'] },
      { brand: 'Mamaearth', baseName: 'Onion & Plant Keratin Hair Fall Shampoo', baseMrp: 315, units: ['250 ml', '400 ml', '650 ml'], description: 'Sulphate-free botanical shampoo strengthening roots and reducing breakage.', imageKey: 'shampooLotion', altBrands: ['Dove', 'Head & Shoulders'] },
      { brand: 'Vaseline', baseName: 'Aloe Soothe Deep-Moisture Body Lotion', baseMrp: 245, units: ['200 ml', '400 ml', '600 ml'], description: 'Fast-absorbing non-greasy daily body lotion with pure aloe leaf extract.', imageKey: 'shampooLotion', altBrands: ['Nivea', 'Himalaya'] },
      { brand: 'Dove', baseName: 'Cream Beauty Moisturising Bathing Soap', baseMrp: 195, units: ['Pack of 3', 'Pack of 4', 'Pack of 6'], description: '1/4 moisturising cream gentle bar leaving skin supple and hydrated.', imageKey: 'personalCarePack', altBrands: ['Pears', 'Dettol'] },
      { brand: 'Minimalist', baseName: 'SPF 50 PA++++ Invisible Gel Sunscreen', baseMrp: 395, units: ['50 g', '100 g', 'Pack of 2'], description: 'Broad-spectrum sweat-resistant daily sunscreen with zero white cast.', imageKey: 'facewash', altBrands: ['Neutrogena', 'Mamaearth'] },
      { brand: 'Plum', baseName: '15% Vitamin C Brightening Face Serum', baseMrp: 445, units: ['20 ml', '30 ml', '50 ml'], description: 'Lightweight mandarin & ethyl ascorbic acid glow serum for even tone.', imageKey: 'shampooLotion', altBrands: ['Minimalist', 'Garnier'] },
      { brand: 'Pears', baseName: 'Pure Glycerin Gentle Shower Body Wash', baseMrp: 235, units: ['250 ml', '500 ml', '750 ml'], description: 'Soap-free amber glycerin wash preserving natural skin moisture barrier.', imageKey: 'shampooLotion', altBrands: ['Dove', 'Nivea'] },
      { brand: 'Listerine', baseName: 'Cool Mint 12-Hour Germ Mouthwash', baseMrp: 165, units: ['250 ml', '500 ml', '750 ml'], description: 'Refreshing essential-oil oral rinse reaching spots brushing misses.', imageKey: 'toothpaste', altBrands: ['Colgate Plax', 'Dabur'] },
      { brand: 'Colgate', baseName: 'Charcoal Ultra-Soft Bamboo Toothbrush', baseMrp: 125, units: ['Pack of 2', 'Pack of 4', '1 pc'], description: 'Slim charcoal-infused bristles gentle on sensitive gums and enamel.', imageKey: 'toothpaste', altBrands: ['Oral-B', 'Sensodyne'] },
      { brand: 'Nivea', baseName: 'Fresh Active 48h Underarm Roll-On Deo', baseMrp: 215, units: ['50 ml', 'Pack of 2', '100 ml'], description: 'Skin-friendly ocean-extract deodorant delivering all-day sweat odour control.', imageKey: 'personalCarePack', altBrands: ['Dove', 'Rexona'] },
      { brand: 'Dabur', baseName: 'Gulabari Pure Kashmiri Rose Water Toner', baseMrp: 98, units: ['120 ml', '250 ml', '400 ml'], description: 'Natural steam-distilled rose hydrosol cooling and balancing daily skin pH.', imageKey: 'shampooLotion', altBrands: ['Kama Ayurveda', 'Himalaya'] },
      { brand: 'Patanjali', baseName: 'Saundarya Pure Aloe Vera Cooling Gel', baseMrp: 115, units: ['150 ml', '300 ml', 'Pack of 2'], description: 'Multi-purpose soothing aloe gel for sunburn relief, scalp, and hydration.', imageKey: 'facewash', altBrands: ['Mamaearth', 'Himalaya'] },
      { brand: 'Bajaj', baseName: 'Almond Drops Non-Sticky Vitamin E Oil', baseMrp: 145, units: ['100 ml', '200 ml', '475 ml'], description: 'Light sweet almond hair oil packed with 300% Vitamin E for bouncy hair.', imageKey: 'hairOil', altBrands: ['Parachute', 'Dabur'] },
      { brand: 'Gillette', baseName: 'Mach3 Sensitive Shaving Foam & Razor Kit', baseMrp: 285, units: ['Combo Pack', '200 g', 'Pack of 2'], description: 'Rich aloe lather foam paired with 3-blade comfort cartridge for smooth shaves.', imageKey: 'personalCarePack', altBrands: ['Bombay Shaving Co', 'Nivea Men'] },
      { brand: 'Nivea', baseName: 'Original Care Shea Butter Lip Balm', baseMrp: 148, units: ['4.8 g', 'Pack of 2', 'Combo'], description: '24-hour melt-in moisture stick shielding dry lips with natural shea.', imageKey: 'personalCarePack', altBrands: ['Vaseline', 'Himalaya'] },
      { brand: 'Ponds', baseName: 'Sandalwood Natural Radiance Talc Powder', baseMrp: 125, units: ['100 g', '200 g', '400 g'], description: 'Silky sweat-absorbing summer talcum scented with Mysore sandalwood.', imageKey: 'dettol', altBrands: ['Nycil', 'Yardley'] },
      { brand: 'Johnson Baby', baseName: 'No-More-Tears Gentle Head-to-Toe Wash', baseMrp: 245, units: ['200 ml', '500 ml', '750 ml'], description: 'Hypoallergenic tear-free mild cleanser formulated for delicate baby skin.', imageKey: 'shampooLotion', altBrands: ['Himalaya Baby', 'Sebamed'] },
      { brand: 'Dettol', baseName: 'Instant Clinical Hand Sanitizer Gel', baseMrp: 85, units: ['50 ml', '200 ml', '500 ml'], description: 'Quick-dry 70% alcohol rinse-free pocket gel for travel hygiene.', imageKey: 'dettol', altBrands: ['Lifebuoy', 'Savlon'] },
      { brand: 'Dove', baseName: 'Intense Repair Keratin Hair Conditioner', baseMrp: 245, units: ['180 ml', '340 ml', '650 ml'], description: 'Detangling nourishing conditioner sealing split ends for silky smoothness.', imageKey: 'shampooLotion', altBrands: ['Tresemme', 'Mamaearth'] },
      { brand: 'Himalaya', baseName: 'Salicylic & Honey Foot Heel Repair Cream', baseMrp: 118, units: ['50 g', '100 g', 'Pack of 2'], description: 'Herbal sal tree and turmeric balm softening cracked heels overnight.', imageKey: 'facewash', altBrands: ['Krack', 'Vaseline'] },
      { brand: 'Bella', baseName: '100% Pure Organic Cotton Pads & Buds', baseMrp: 95, units: ['80 pads', '160 pads', 'Combo Pack'], description: 'Soft lint-free double-sided cotton rounds for gentle makeup removal.', imageKey: 'personalCarePack', altBrands: ['Johnson', 'Origami'] },
      { brand: 'Head & Shoulders', baseName: 'Cool Menthol Anti-Dandruff Shampoo', baseMrp: 235, units: ['180 ml', '340 ml', '650 ml'], description: 'Refreshing peppermint scalp cleanser eliminating visible flakes from wash one.', imageKey: 'shampooLotion', altBrands: ['Dove', 'Himalaya'] },
      { brand: 'Sensodyne', baseName: 'Rapid Relief Sensitive Teeth Paste', baseMrp: 185, units: ['80 g', '150 g', 'Pack of 2'], description: 'Dentist-recommended desensitising shield for hot chai and cold ice cream.', imageKey: 'toothpaste', altBrands: ['Colgate Sensitive', 'Dabur'] },
      { brand: 'Soulflower', baseName: '100% Pure Rosemary & Eucalyptus Oil', baseMrp: 265, units: ['15 ml', '30 ml', '50 ml'], description: 'Steam-distilled therapeutic essential oil for hair density and steam relief.', imageKey: 'hairOil', altBrands: ['Mamaearth', 'Kama Ayurveda'] },
      { brand: 'Himalaya', baseName: 'Ayurvedic Daily Skin & Bath Care Combo', baseMrp: 298, units: ['Combo Pack', '450 ml', 'Family Box'], description: 'Complete herbal grooming kit featuring neem cleanser, soap, and hair oil.', imageKey: 'personalCarePack', altBrands: ['Dettol', 'Dove'] },
    ],
  },
];

const PACK_EDITIONS: Array<{
  brandSlot: 'primary' | 'alt0' | 'alt1';
  unitIdx: 0 | 1 | 2;
  mrpMultiplier: number;
  offerPercent: number;
  offerTag?: string;
  packSuffix: string;
}> = [
  { brandSlot: 'primary', unitIdx: 0, mrpMultiplier: 1.0, offerPercent: 12, offerTag: '12% off', packSuffix: '' },
  { brandSlot: 'alt0', unitIdx: 1, mrpMultiplier: 1.38, offerPercent: 15, offerTag: '15% off', packSuffix: 'Family Pack' },
  { brandSlot: 'alt1', unitIdx: 2, mrpMultiplier: 1.18, offerPercent: 0, packSuffix: 'Select Edition' },
  { brandSlot: 'primary', unitIdx: 1, mrpMultiplier: 1.52, offerPercent: 20, offerTag: '20% off', packSuffix: 'Super Saver' },
];

function slugify(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
}

/**
 * Generates 1,100+ genuinely diverse Indian grocery SKUs across all 11 categories
 * (including dedicated Ice Creams & Soft Drinks aisles with authentic brands & companies).
 *
 * Crucially iterates OUTER by pack edition and INNER by 28 completely distinct product types
 * per category (308 unique product types total!), so every category page displays 28 different
 * types of products right away with zero repetitive rows.
 * All prices are strictly Indian Rupees (₹ INR) with fixed MRP and optional Offer-only discounts.
 */
export function generateExpandedIndianCatalog(existingIds: Set<string>): Product[] {
  const generated: Product[] = [];
  let seq = 1;

  for (let edIdx = 0; edIdx < PACK_EDITIONS.length; edIdx++) {
    const edition = PACK_EDITIONS[edIdx];
    for (const bp of CATEGORY_BLUEPRINTS) {
      for (let itemIdx = 0; itemIdx < bp.items.length; itemIdx++) {
        const item = bp.items[itemIdx];
        const brand =
          edition.brandSlot === 'primary'
            ? item.brand
            : edition.brandSlot === 'alt0'
              ? item.altBrands[0]
              : item.altBrands[1];
        const unit = item.units[edition.unitIdx];
        const mrp = Math.max(
          20,
          Math.round(item.baseMrp * edition.mrpMultiplier)
        );
        const offerPct = edition.offerPercent;
        const isSpecialOffer = offerPct > 0;
        const price = isSpecialOffer
          ? Math.max(15, Math.round(mrp * (1 - offerPct / 100)))
          : mrp;

        const displayName = edition.packSuffix
          ? `${brand} ${item.baseName} (${edition.packSuffix})`
          : `${brand} ${item.baseName}`;
        const id = `prod-cat-${seq}-${slugify(`${brand}-${item.baseName}`)}`;
        seq += 1;
        if (existingIds.has(id)) continue;

        const stock = 22 + ((seq * 13 + itemIdx * 7) % 105);
        const isPopular = edIdx === 0 && itemIdx < 12;

        generated.push({
          id,
          name: displayName,
          category: bp.category,
          description: `${item.description} Fixed Indian MRP ₹${mrp}${isSpecialOffer ? ` with ${offerPct}% store offer.` : '.'}`,
          unit,
          price,
          mrp,
          stock,
          imageUrl: CATALOG_IMAGE_MAP[item.imageKey] || CATALOG_IMAGE_MAP.fruits,
          isPopular,
          isSpecialOffer,
          offerLabel: isSpecialOffer ? edition.offerTag || `${offerPct}% off` : undefined,
        });
      }
    }
  }

  return generated;
}
