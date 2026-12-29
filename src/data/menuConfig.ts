/**
 * ============================================================================
 *  SUFRA MENU CONFIGURATION — فول القرموشي
 *  Single source of truth for restaurant branding, scene photography assets,
 *  categories, dishes, pricing, variants, live visual topping effects, and
 *  fallback visual descriptors.
 *  All UI & WebGL components read purely from these exports.
 * ============================================================================
 */

export type DishSlot =
  | 'hero'
  | 'innerRight'
  | 'innerLeft'
  | 'outerRight'
  | 'outerLeft';

export type DishVessel =
  | 'steel-bowl'
  | 'ceramic-plate'
  | 'cup'
  | 'glass-cup'
  | 'ramekin';

export type DishRenderKind =
  | 'foul'
  | 'lentils'
  | 'masoub'
  | 'areekah'
  | 'kebdah'
  | 'shakshouka'
  | 'lahsa'
  | 'mutabbaq-savory'
  | 'mutabbaq-sweet'
  | 'beans-stew'
  | 'tea-milk'
  | 'tea-red'
  | 'coffee'
  | 'juice'
  | 'cheese-bread'
  | 'sauce-red'
  | 'sauce-tahini'
  | 'greens-pickles';

export type ToppingEffectId =
  | 'none'
  | 'olive-oil'
  | 'ghee'
  | 'tahini-ghee'
  | 'smoked'
  | 'masoub-fakher'
  | 'masoub-deluxe'
  | 'melted-cheese'
  | 'extra-cheese'
  | 'spicy-chili'
  | 'savory-filling'
  | 'honey-qishta'
  | 'pot-upgrade'
  | 'sesame-ghee'
  | 'tuna-egg'
  | 'citrus-gloss'
  | 'extra-portion';

export interface DishVisualSpec {
  kind: DishRenderKind;
  vessel: DishVessel;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  seed: number;
}

export interface DishVariant {
  id: string;
  label: string;
  price: number;
  /** Visual topping/add-on animated live onto the plate in Dish Detail view */
  toppingEffect?: ToppingEffectId;
}

export interface MenuItem {
  id: string;
  name: string;
  categoryId: string;
  /** Local WebP/PNG or remote top-down transparent circular dish photography */
  image: string;
  /** Set true when image already includes a transparent background & vessel rim */
  imagePreframed?: boolean;
  slot: DishSlot;
  basePrice: number;
  variants?: DishVariant[];
  /** Optional procedural fallback visual recipe if image fails to load */
  visual?: DishVisualSpec;
}

export interface Category {
  id: string;
  label: string;
}

export interface ThemeColors {
  tableclothDark: string;
  tableclothMid: string;
  tableclothWhite: string;
  accentYellow: string;
  accentYellowHover: string;
  accentDarkText: string;
  categoryBarBg: string;
  pillBg: string;
}

export interface SceneAssets {
  tablecloth: string;
  flatbread: string;
}

export interface RestaurantConfig {
  name: string;
  currency: string;
  themeColors: ThemeColors;
  assets: SceneAssets;
}

export const RESTAURANT_CONFIG: RestaurantConfig = {
  name: 'فول القرموشي',
  currency: 'ريال',
  themeColors: {
    tableclothDark: '#1b6b3c',
    tableclothMid: '#4f9c6b',
    tableclothWhite: '#f4f2ea',
    accentYellow: '#f7c929',
    accentYellowHover: '#ffd542',
    accentDarkText: '#111d15',
    categoryBarBg: 'rgba(11, 34, 20, 0.86)',
    pillBg: 'rgba(10, 22, 15, 0.82)',
  },
  assets: {
    tablecloth: './images/tablecloth.webp',
    flatbread: './images/tamees-bread.webp',
  },
};

export const CATEGORIES: Category[] = [
  { id: 'foul-lentils', label: 'الفول والعدس' },
  { id: 'masoub-areekah', label: 'المعصوب والعريكة' },
  { id: 'qalayat', label: 'القلويات' },
  { id: 'mutabbaq', label: 'المطبق' },
  { id: 'extras-drinks', label: 'الشامي والمشروبات' },
];

export const MENU_ITEMS: MenuItem[] = [
  // ==========================================================================
  // HERO CLUSTER (4 Stainless-Steel Bowls sitting directly on Tamees Bread)
  // ==========================================================================
  {
    id: 'foul-qlaba',
    name: 'فول قلابة',
    categoryId: 'foul-lentils',
    image: './images/foul-qlaba.webp',
    imagePreframed: true,
    slot: 'hero',
    basePrice: 10,
    variants: [
      { id: 'sada', label: 'عادي', price: 10, toppingEffect: 'none' },
      { id: 'olive-oil', label: 'زيت زيتون', price: 12, toppingEffect: 'olive-oil' },
      { id: 'ghee', label: 'سمن', price: 13, toppingEffect: 'ghee' },
      { id: 'mubakhar', label: 'مبخر', price: 15, toppingEffect: 'smoked' },
    ],
    visual: {
      kind: 'foul',
      vessel: 'steel-bowl',
      primaryColor: '#7a4522',
      secondaryColor: '#9e5d2e',
      accentColor: '#d98a2b',
      seed: 101,
    },
  },
  {
    id: 'foul-jarrah',
    name: 'فول جرة قرموشي',
    categoryId: 'foul-lentils',
    image: './images/foul-jarrah.webp',
    imagePreframed: true,
    slot: 'hero',
    basePrice: 11,
    variants: [
      { id: 'regular', label: 'عادي', price: 11, toppingEffect: 'none' },
      { id: 'olive-oil', label: 'زيت زيتون', price: 12, toppingEffect: 'olive-oil' },
      { id: 'ghee', label: 'سمن', price: 13, toppingEffect: 'ghee' },
      { id: 'tahini-ghee', label: 'سمن وطحينة', price: 14, toppingEffect: 'tahini-ghee' },
      { id: 'mubakhar', label: 'مبخر', price: 16, toppingEffect: 'smoked' },
    ],
    visual: {
      kind: 'foul',
      vessel: 'steel-bowl',
      primaryColor: '#69391c',
      secondaryColor: '#8d5228',
      accentColor: '#e8d7b4',
      seed: 202,
    },
  },
  {
    id: 'adas-qlaba',
    name: 'عدس قلابة',
    categoryId: 'foul-lentils',
    image: './images/adas-qlaba.webp',
    imagePreframed: true,
    slot: 'hero',
    basePrice: 10,
    variants: [
      { id: 'regular', label: 'عادي', price: 10, toppingEffect: 'none' },
      { id: 'olive-oil', label: 'زيت زيتون', price: 11, toppingEffect: 'olive-oil' },
      { id: 'ghee', label: 'سمن', price: 12, toppingEffect: 'ghee' },
      { id: 'mubakhar', label: 'مبخر', price: 14, toppingEffect: 'smoked' },
    ],
    visual: {
      kind: 'lentils',
      vessel: 'steel-bowl',
      primaryColor: '#c97b1e',
      secondaryColor: '#e09d32',
      accentColor: '#f6d155',
      seed: 303,
    },
  },
  {
    id: 'masoub-royal',
    name: 'معصوب ملكي',
    categoryId: 'masoub-areekah',
    image: './images/masoub-royal.webp',
    imagePreframed: true,
    slot: 'hero',
    basePrice: 16,
    variants: [
      { id: 'qishta-honey', label: 'قشطة وعسل', price: 16, toppingEffect: 'none' },
      { id: 'fakher', label: 'فاخر', price: 20, toppingEffect: 'masoub-fakher' },
      { id: 'deluxe', label: 'ديلوكس', price: 24, toppingEffect: 'masoub-deluxe' },
    ],
    visual: {
      kind: 'masoub',
      vessel: 'steel-bowl',
      primaryColor: '#d99e44',
      secondaryColor: '#faf3e1',
      accentColor: '#e39617',
      seed: 404,
    },
  },

  // ==========================================================================
  // INNER RIGHT COLUMN (3 Medium Plates — Right of Flatbread)
  // ==========================================================================
  {
    id: 'areekah-southern',
    name: 'عريكة جنوبية',
    categoryId: 'masoub-areekah',
    image: './images/areekah-southern.webp',
    imagePreframed: true,
    slot: 'innerRight',
    basePrice: 18,
    variants: [
      { id: 'qishta-honey', label: 'قشطة وعسل', price: 18, toppingEffect: 'none' },
      { id: 'fakher', label: 'فاخر', price: 22, toppingEffect: 'masoub-fakher' },
      { id: 'deluxe', label: 'ديلوكس', price: 26, toppingEffect: 'masoub-deluxe' },
    ],
    visual: {
      kind: 'areekah',
      vessel: 'ceramic-plate',
      primaryColor: '#8f5222',
      secondaryColor: '#fdf6e4',
      accentColor: '#d98816',
      seed: 505,
    },
  },
  {
    id: 'kebdah-saj',
    name: 'كبدة صاج',
    categoryId: 'qalayat',
    image: './images/kebdah-saj.webp',
    imagePreframed: true,
    slot: 'innerRight',
    basePrice: 22,
    variants: [
      { id: 'regular', label: 'عادي', price: 22, toppingEffect: 'none' },
      { id: 'cheese', label: 'بالجبن', price: 26, toppingEffect: 'melted-cheese' },
      { id: 'spicy', label: 'حار', price: 23, toppingEffect: 'spicy-chili' },
    ],
    visual: {
      kind: 'kebdah',
      vessel: 'ceramic-plate',
      primaryColor: '#56291a',
      secondaryColor: '#803d22',
      accentColor: '#4c9e3c',
      seed: 606,
    },
  },
  {
    id: 'shakshouka-adani',
    name: 'شكشوكة عدني',
    categoryId: 'qalayat',
    image: './images/shakshouka-adani.webp',
    imagePreframed: true,
    slot: 'innerRight',
    basePrice: 12,
    variants: [
      { id: 'regular', label: 'عادي', price: 12, toppingEffect: 'none' },
      { id: 'cheese', label: 'بالجبن', price: 15, toppingEffect: 'melted-cheese' },
      { id: 'spicy', label: 'حار', price: 13, toppingEffect: 'spicy-chili' },
    ],
    visual: {
      kind: 'shakshouka',
      vessel: 'ceramic-plate',
      primaryColor: '#c94324',
      secondaryColor: '#f5cc45',
      accentColor: '#3f8f38',
      seed: 707,
    },
  },

  // ==========================================================================
  // INNER LEFT COLUMN (3 Medium Plates — Left of Flatbread)
  // ==========================================================================
  {
    id: 'lahsa-cheese',
    name: 'لحسة جبن',
    categoryId: 'qalayat',
    image: './images/lahsa-cheese.webp',
    imagePreframed: true,
    slot: 'innerLeft',
    basePrice: 15,
    variants: [
      { id: 'cream-cheese', label: 'جبن سائل', price: 15, toppingEffect: 'none' },
      { id: 'double-cheese', label: 'دبل جبن', price: 18, toppingEffect: 'extra-cheese' },
      { id: 'spicy', label: 'حار', price: 16, toppingEffect: 'spicy-chili' },
    ],
    visual: {
      kind: 'lahsa',
      vessel: 'ceramic-plate',
      primaryColor: '#f2ca52',
      secondaryColor: '#fff9e6',
      accentColor: '#cf532b',
      seed: 808,
    },
  },
  {
    id: 'mutabbaq-savory',
    name: 'مطبق مالح',
    categoryId: 'mutabbaq',
    image: './images/mutabbaq-savory.webp',
    imagePreframed: true,
    slot: 'innerLeft',
    basePrice: 11,
    variants: [
      { id: 'meat', label: 'لحم', price: 12, toppingEffect: 'none' },
      { id: 'chicken', label: 'دجاج', price: 11, toppingEffect: 'savory-filling' },
      { id: 'tuna', label: 'تونة', price: 13, toppingEffect: 'tuna-egg' },
      { id: 'veggie', label: 'خضار', price: 10, toppingEffect: 'olive-oil' },
    ],
    visual: {
      kind: 'mutabbaq-savory',
      vessel: 'ceramic-plate',
      primaryColor: '#d99c46',
      secondaryColor: '#9c5a1e',
      accentColor: '#b9cf3c',
      seed: 909,
    },
  },
  {
    id: 'mutabbaq-sweet',
    name: 'مطبق حلو',
    categoryId: 'mutabbaq',
    image: './images/mutabbaq-sweet.webp',
    imagePreframed: true,
    slot: 'innerLeft',
    basePrice: 12,
    variants: [
      { id: 'banana-qishta', label: 'موز وقشطة', price: 12, toppingEffect: 'none' },
      { id: 'cheese-honey', label: 'جبن وعسل', price: 14, toppingEffect: 'honey-qishta' },
      { id: 'deluxe', label: 'ديلوكس', price: 17, toppingEffect: 'masoub-deluxe' },
    ],
    visual: {
      kind: 'mutabbaq-sweet',
      vessel: 'ceramic-plate',
      primaryColor: '#e2aa4d',
      secondaryColor: '#fff6de',
      accentColor: '#d48712',
      seed: 1010,
    },
  },

  // ==========================================================================
  // OUTER RIGHT COLUMN (5 Smaller Items — Drinks, Tea & Coffee)
  // ==========================================================================
  {
    id: 'adani-tea',
    name: 'شاي عدني',
    categoryId: 'extras-drinks',
    image: './images/adani-tea.webp',
    imagePreframed: true,
    slot: 'outerRight',
    basePrice: 5,
    variants: [
      { id: 'cup', label: 'كوب', price: 5, toppingEffect: 'none' },
      { id: 'pot-medium', label: 'براد وسط', price: 14, toppingEffect: 'pot-upgrade' },
      { id: 'pot-large', label: 'براد كبير', price: 20, toppingEffect: 'pot-upgrade' },
    ],
    visual: {
      kind: 'tea-milk',
      vessel: 'cup',
      primaryColor: '#c9884a',
      secondaryColor: '#e8b982',
      accentColor: '#f7e5c6',
      seed: 1111,
    },
  },
  {
    id: 'red-mint-tea',
    name: 'شاي بنعناع',
    categoryId: 'extras-drinks',
    image: './images/red-mint-tea.webp',
    imagePreframed: true,
    slot: 'outerRight',
    basePrice: 3,
    variants: [
      { id: 'cup', label: 'كوب', price: 3, toppingEffect: 'none' },
      { id: 'pot', label: 'براد', price: 10, toppingEffect: 'pot-upgrade' },
    ],
    visual: {
      kind: 'tea-red',
      vessel: 'glass-cup',
      primaryColor: '#8c2214',
      secondaryColor: '#bd3f1d',
      accentColor: '#369946',
      seed: 1212,
    },
  },
  {
    id: 'karak-tea',
    name: 'شاي كرك',
    categoryId: 'extras-drinks',
    image: './images/karak-tea.webp',
    imagePreframed: true,
    slot: 'outerRight',
    basePrice: 6,
    variants: [
      { id: 'cup', label: 'كوب', price: 6, toppingEffect: 'none' },
      { id: 'pot', label: 'براد', price: 16, toppingEffect: 'pot-upgrade' },
    ],
    visual: {
      kind: 'tea-milk',
      vessel: 'cup',
      primaryColor: '#b56e32',
      secondaryColor: '#dda05d',
      accentColor: '#f5d06c',
      seed: 1313,
    },
  },
  {
    id: 'saudi-coffee',
    name: 'قهوة سعودية',
    categoryId: 'extras-drinks',
    image: './images/saudi-coffee.webp',
    imagePreframed: true,
    slot: 'outerRight',
    basePrice: 8,
    variants: [
      { id: 'cup', label: 'فنجان', price: 8, toppingEffect: 'none' },
      { id: 'dallah-s', label: 'دلة صغيرة', price: 18, toppingEffect: 'pot-upgrade' },
      { id: 'dallah-l', label: 'دلة كبيرة', price: 28, toppingEffect: 'pot-upgrade' },
    ],
    visual: {
      kind: 'coffee',
      vessel: 'cup',
      primaryColor: '#b38324',
      secondaryColor: '#d9b048',
      accentColor: '#f7de88',
      seed: 1414,
    },
  },
  {
    id: 'fresh-orange',
    name: 'عصير برتقال',
    categoryId: 'extras-drinks',
    image: './images/fresh-orange.webp',
    imagePreframed: true,
    slot: 'outerRight',
    basePrice: 10,
    variants: [
      { id: 'small', label: 'صغير', price: 10, toppingEffect: 'none' },
      { id: 'large', label: 'كبير', price: 14, toppingEffect: 'citrus-gloss' },
    ],
    visual: {
      kind: 'juice',
      vessel: 'glass-cup',
      primaryColor: '#eb7d15',
      secondaryColor: '#ffa826',
      accentColor: '#ffd466',
      seed: 1515,
    },
  },

  // ==========================================================================
  // OUTER LEFT COLUMN (5 Smaller Items — Shami, Breads & Condiments)
  // ==========================================================================
  {
    id: 'tamees-cheese',
    name: 'تميس بالجبن',
    categoryId: 'extras-drinks',
    image: './images/tamees-cheese.webp',
    imagePreframed: true,
    slot: 'outerLeft',
    basePrice: 8,
    variants: [
      { id: 'cheddar', label: 'جبن شيدر', price: 8, toppingEffect: 'none' },
      { id: 'ghee-sesame', label: 'سمن وسمسم', price: 6, toppingEffect: 'sesame-ghee' },
      { id: 'biscuit', label: 'بسكوت', price: 5, toppingEffect: 'honey-qishta' },
    ],
    visual: {
      kind: 'cheese-bread',
      vessel: 'ceramic-plate',
      primaryColor: '#df9d46',
      secondaryColor: '#f7d560',
      accentColor: '#a85a1c',
      seed: 1616,
    },
  },
  {
    id: 'fasolia-dry',
    name: 'فاصوليا ناشفة',
    categoryId: 'qalayat',
    image: './images/fasolia-dry.webp',
    imagePreframed: true,
    slot: 'outerLeft',
    basePrice: 11,
    variants: [
      { id: 'regular', label: 'عادي', price: 11, toppingEffect: 'none' },
      { id: 'tuna', label: 'بالتونة', price: 15, toppingEffect: 'tuna-egg' },
      { id: 'egg', label: 'بالبيض', price: 14, toppingEffect: 'melted-cheese' },
    ],
    visual: {
      kind: 'beans-stew',
      vessel: 'steel-bowl',
      primaryColor: '#ad3520',
      secondaryColor: '#ead3b0',
      accentColor: '#48963c',
      seed: 1717,
    },
  },
  {
    id: 'spicy-daqoos',
    name: 'دقس حار',
    categoryId: 'extras-drinks',
    image: './images/spicy-daqoos.webp',
    imagePreframed: true,
    slot: 'outerLeft',
    basePrice: 3,
    variants: [
      { id: 'small', label: 'صغير', price: 3, toppingEffect: 'none' },
      { id: 'large', label: 'كبير', price: 5, toppingEffect: 'spicy-chili' },
    ],
    visual: {
      kind: 'sauce-red',
      vessel: 'ramekin',
      primaryColor: '#bd2618',
      secondaryColor: '#e04224',
      accentColor: '#469e38',
      seed: 1818,
    },
  },
  {
    id: 'tahini-lemon',
    name: 'طحينة بالليمون',
    categoryId: 'extras-drinks',
    image: './images/tahini-lemon.webp',
    imagePreframed: true,
    slot: 'outerLeft',
    basePrice: 4,
    variants: [
      { id: 'small', label: 'صغير', price: 4, toppingEffect: 'none' },
      { id: 'large', label: 'كبير', price: 6, toppingEffect: 'olive-oil' },
    ],
    visual: {
      kind: 'sauce-tahini',
      vessel: 'ramekin',
      primaryColor: '#e8d8b7',
      secondaryColor: '#d9be8c',
      accentColor: '#9c7822',
      seed: 1919,
    },
  },
  {
    id: 'greens-pickles',
    name: 'خضار ومخلل',
    categoryId: 'extras-drinks',
    image: './images/greens-pickles.webp',
    imagePreframed: true,
    slot: 'outerLeft',
    basePrice: 4,
    variants: [
      { id: 'onion-rocca', label: 'بصل وجرجير', price: 4, toppingEffect: 'none' },
      { id: 'mixed-pickles', label: 'مخلل مشكل', price: 5, toppingEffect: 'extra-portion' },
    ],
    visual: {
      kind: 'greens-pickles',
      vessel: 'ramekin',
      primaryColor: '#367d34',
      secondaryColor: '#b3346c',
      accentColor: '#e6c839',
      seed: 2020,
    },
  },
];
