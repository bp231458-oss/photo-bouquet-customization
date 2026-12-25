import type {
  BowStyleOption,
  GypsophilaColorId,
  PhotoArrangementStyle,
  RibbonColorOption,
  StickerCategory,
  StickerLibraryItem,
  StickerSheetTheme,
  StudioConfig,
  WrappingMaterialId,
  WrappingPaperOption,
} from '../types/bouquet';

export const HERO_BOUQUET_IMAGE =
  '/src/assets/images/hero_photo_bouquet_1797231301821.jpg';
export const REAL_BOUQUET_REFERENCE_IMAGE =
  '/assets/aistudio/WhatsApp_Image_2026-12-08_at_3.55.20_PM_0da6f6c5.jpeg';

export interface SamplePhotoAsset {
  id: string;
  src: string;
  name: string;
  caption: string;
}

export const SAMPLE_PHOTOS: SamplePhotoAsset[] = [
  {
    id: 'sample-coffee',
    src: '/src/assets/images/sample_memory_coffee_1797231302934.jpg',
    name: 'Sunday Cafe Morning',
    caption: 'slow mornings',
  },
  {
    id: 'sample-beach',
    src: '/src/assets/images/sample_memory_beach_1797231303634.jpg',
    name: 'Sunset Shoreline',
    caption: 'golden hour',
  },
  {
    id: 'sample-picnic',
    src: '/src/assets/images/sample_memory_picnic_1797231302422.jpg',
    name: 'Garden Picnic',
    caption: 'sweet summer',
  },
  {
    id: 'sample-meadow',
    src: '/src/assets/images/sample_memory_meadow_1797231302808.jpg',
    name: 'Lavender Meadow',
    caption: 'in bloom',
  },
  {
    id: 'sample-cake',
    src: '/src/assets/images/sample_memory_cake_1797231304865.jpg',
    name: 'Birthday Sparkler',
    caption: 'make a wish',
  },
];

export const NINE_SAMPLE_CAPTIONS = [
  'best day ever',
  'my happy place',
  'golden hour',
  'in bloom',
  'sweet summer',
  'slow mornings',
  'always smiling',
  'forever & always',
  'make a wish',
];

export const PHOTO_ARRANGEMENTS: Array<{
  id: PhotoArrangementStyle;
  name: string;
  description: string;
}> = [
  {
    id: 'signature-fan',
    name: 'Signature Fan',
    description: 'Varied heights & angled mix inspired by our 9-photo bestseller',
  },
  {
    id: 'classic-arch',
    name: 'Balanced Arch',
    description: 'Symmetrical semicircular fan of keepsake prints',
  },
  {
    id: 'cascading-tiers',
    name: 'Cascading Tiers',
    description: 'Elevated back tier with layered lower foreground prints',
  },
  {
    id: 'tight-cluster',
    name: 'Cozy Cluster',
    description: 'Close-knit overlapping arrangement for a lush full look',
  },
];

export const WRAPPING_MATERIALS: Array<{
  id: WrappingMaterialId;
  name: string;
  shortLabel: string;
  description: string;
}> = [
  {
    id: 'standard-paper',
    name: 'Standard Paper Wrapping',
    shortLabel: 'Paper',
    description: 'Matte craft paper texture with crisp natural folds',
  },
  {
    id: 'korean-plastic',
    name: 'Premium Plastic / Korean-Style',
    shortLabel: 'Korean Film',
    description: 'Slightly glossy finish with semi-transparent layered wings',
  },
  {
    id: 'soft-fabric',
    name: 'Soft Fabric / Cotton-Style',
    shortLabel: 'Cotton Fabric',
    description: 'Softer draped folds with subtle woven cotton texture',
  },
];

export const WRAPPING_PAPERS: WrappingPaperOption[] = [
  // === LIGHT COLOURS ===
  {
    id: 'pastel-pink',
    name: 'Pastel Pink',
    category: 'Light Colours',
    primaryColor: '#F6D5DF',
    innerColor: '#FDF2F6',
    accentColor: '#E6B4C4',
    edgeColor: '#DB9CAF',
    pattern: 'solid',
    swatchDescription: 'Soft blush pastel sheet',
    defaultPrice: 20,
  },
  {
    id: 'light-pink',
    name: 'Light Pink',
    category: 'Light Colours',
    primaryColor: '#FBE4EB',
    innerColor: '#FFF7F9',
    accentColor: '#EFC9D5',
    edgeColor: '#E3AEC0',
    pattern: 'solid',
    swatchDescription: 'Airy petal-light pink wrap',
    defaultPrice: 20,
  },
  {
    id: 'warm-cream',
    name: 'Cream',
    category: 'Light Colours',
    primaryColor: '#F3E7D4',
    innerColor: '#FBF5EC',
    accentColor: '#DFCCB0',
    edgeColor: '#CBB18D',
    pattern: 'solid',
    swatchDescription: 'Warm vanilla cream wrap',
    defaultPrice: 20,
  },
  {
    id: 'pure-white',
    name: 'White',
    category: 'Light Colours',
    primaryColor: '#F8F5F3',
    innerColor: '#FFFFFF',
    accentColor: '#E9E2DD',
    edgeColor: '#D6CBC4',
    pattern: 'solid',
    swatchDescription: 'Crisp pure white studio wrap',
    defaultPrice: 20,
  },
  {
    id: 'pastel-blue',
    name: 'Pastel Blue',
    category: 'Light Colours',
    primaryColor: '#D4E4F2',
    innerColor: '#EEF5FC',
    accentColor: '#B2CBE2',
    edgeColor: '#91B1CE',
    pattern: 'solid',
    swatchDescription: 'Delicate baby sky blue wrap',
    defaultPrice: 20,
  },
  {
    id: 'light-blue',
    name: 'Light Blue (Cotton)',
    category: 'Light Colours',
    primaryColor: '#C9DFEE',
    innerColor: '#EAF4FA',
    accentColor: '#A3C4DC',
    edgeColor: '#7EA7C6',
    pattern: 'solid',
    swatchDescription: 'Selected light blue soft cotton-style wrapping',
    defaultPrice: 25,
    defaultMaterial: 'soft-fabric',
  },
  {
    id: 'soft-lavender',
    name: 'Lavender',
    category: 'Light Colours',
    primaryColor: '#E3D5EE',
    innerColor: '#F4EDFA',
    accentColor: '#C7B0DC',
    edgeColor: '#AF92C9',
    pattern: 'solid',
    swatchDescription: 'Gentle lilac-lavender sheet',
    defaultPrice: 20,
  },
  {
    id: 'soft-peach',
    name: 'Soft Peach',
    category: 'Light Colours',
    primaryColor: '#F9DACB',
    innerColor: '#FEF1EB',
    accentColor: '#E8B8A2',
    edgeColor: '#D79A80',
    pattern: 'solid',
    swatchDescription: 'Warm apricot-peach pastel wrap',
    defaultPrice: 20,
  },

  // === DARK COLOURS ===
  {
    id: 'dark-pink',
    name: 'Dark Pink',
    category: 'Dark Colours',
    primaryColor: '#B5426B',
    innerColor: '#D26B90',
    accentColor: '#8E2E50',
    edgeColor: '#6D1E3A',
    pattern: 'solid',
    swatchDescription: 'Rich raspberry-rose wrapping sheet',
    defaultPrice: 20,
  },
  {
    id: 'hot-pink',
    name: 'Hot Pink',
    category: 'Dark Colours',
    primaryColor: '#E03B78',
    innerColor: '#F26F9F',
    accentColor: '#BA255C',
    edgeColor: '#8F1643',
    pattern: 'solid',
    swatchDescription: 'Bold vibrant magenta-pink sheet',
    defaultPrice: 20,
  },
  {
    id: 'burgundy',
    name: 'Burgundy',
    category: 'Dark Colours',
    primaryColor: '#6D2434',
    innerColor: '#8A3B4C',
    accentColor: '#4E1723',
    edgeColor: '#360D16',
    pattern: 'solid',
    swatchDescription: 'Classic velvet burgundy wrap',
    defaultPrice: 20,
  },
  {
    id: 'wine-red',
    name: 'Wine Red',
    category: 'Dark Colours',
    primaryColor: '#7D202C',
    innerColor: '#9C3744',
    accentColor: '#59131C',
    edgeColor: '#3D0A11',
    pattern: 'solid',
    swatchDescription: 'Deep romantic merlot wine shade',
    defaultPrice: 20,
  },
  {
    id: 'navy-blue',
    name: 'Navy Blue',
    category: 'Dark Colours',
    primaryColor: '#1E3152',
    innerColor: '#344B73',
    accentColor: '#14233C',
    edgeColor: '#0C1628',
    pattern: 'solid',
    swatchDescription: 'Midnight editorial navy sheet',
    defaultPrice: 20,
  },
  {
    id: 'dark-purple',
    name: 'Dark Purple',
    category: 'Dark Colours',
    primaryColor: '#4D3263',
    innerColor: '#6A4C83',
    accentColor: '#352047',
    edgeColor: '#231330',
    pattern: 'solid',
    swatchDescription: 'Royal plum-purple matte wrap',
    defaultPrice: 20,
  },
  {
    id: 'classic-black',
    name: 'Black',
    category: 'Dark Colours',
    primaryColor: '#242124',
    innerColor: '#3A353A',
    accentColor: '#171517',
    edgeColor: '#0A090A',
    pattern: 'solid',
    swatchDescription: 'Timeless obsidian matte black wrap',
    defaultPrice: 20,
  },
  {
    id: 'deep-maroon',
    name: 'Deep Maroon',
    category: 'Dark Colours',
    primaryColor: '#591D23',
    innerColor: '#752F36',
    accentColor: '#3D1116',
    edgeColor: '#29090C',
    pattern: 'solid',
    swatchDescription: 'Sultry dark maroon studio paper',
    defaultPrice: 20,
  },

  // === PREMIUM DESIGNS ===
  {
    id: 'black-gold-border',
    name: 'Black & Golden Border',
    category: 'Premium Designs',
    primaryColor: '#201D20',
    innerColor: '#332E33',
    accentColor: '#131113',
    edgeColor: '#D4B269',
    pattern: 'gold-border',
    swatchDescription: 'Signature luxury matte black sheet framed in metallic gold',
    defaultPrice: null,
    defaultMaterial: 'korean-plastic',
  },
  {
    id: 'white-gold-border',
    name: 'White & Golden Border',
    category: 'Premium Designs',
    primaryColor: '#F7F3EE',
    innerColor: '#FFFFFF',
    accentColor: '#E9E0D5',
    edgeColor: '#C8A96B',
    pattern: 'gold-border',
    swatchDescription: 'Translucent pearl white Korean wrap edged in champagne gold',
    defaultPrice: 25,
    defaultMaterial: 'korean-plastic',
  },
  {
    id: 'dark-pink-patterned',
    name: 'Dark Pink Patterned',
    category: 'Premium Designs',
    primaryColor: '#B8406A',
    innerColor: '#D4668D',
    accentColor: '#8B2A4D',
    edgeColor: '#E5BF78',
    pattern: 'elegant-dark-pink',
    swatchDescription: 'Rich berry-pink paper with delicate rose & gold scrollwork',
    defaultPrice: null,
  },
  {
    id: 'navy-gold-detail',
    name: 'Navy & Gold Detailing',
    category: 'Premium Designs',
    primaryColor: '#1C2E4F',
    innerColor: '#2F466E',
    accentColor: '#111E36',
    edgeColor: '#D9B972',
    pattern: 'gold-detail',
    swatchDescription: 'Midnight navy wrap with gold line accents & border',
    defaultPrice: null,
    defaultMaterial: 'korean-plastic',
  },
  {
    id: 'deep-purple-floral',
    name: 'Deep Purple Floral',
    category: 'Premium Designs',
    primaryColor: '#482E5E',
    innerColor: '#61447A',
    accentColor: '#321E42',
    edgeColor: '#C7A6DC',
    pattern: 'floral-purple',
    swatchDescription: 'Plum wrapping sheet printed with subtle lavender blossoms',
    defaultPrice: null,
  },
  {
    id: 'cream-delicate-floral',
    name: 'Cream Delicate Floral',
    category: 'Premium Designs',
    primaryColor: '#F6EEE0',
    innerColor: '#FDF9F2',
    accentColor: '#E5D5BA',
    edgeColor: '#C9A96E',
    pattern: 'floral-cream',
    swatchDescription: 'Soft ivory-cream paper with dainty botanical floral prints',
    defaultPrice: null,
  },
  {
    id: 'light-blue-patterned',
    name: 'Light Blue Patterned',
    category: 'Premium Designs',
    primaryColor: '#CBE0F0',
    innerColor: '#EBF4FB',
    accentColor: '#A5C3DA',
    edgeColor: '#83A6C2',
    pattern: 'floral-blue',
    swatchDescription: 'Soft sky-blue sheet with elegant botanical trellis print',
    defaultPrice: null,
  },
  {
    id: 'luxury-minimalist',
    name: 'Luxury Minimalist',
    category: 'Premium Designs',
    primaryColor: '#EFEAE4',
    innerColor: '#FAF7F4',
    accentColor: '#DED5CA',
    edgeColor: '#BFA780',
    pattern: 'luxury-minimal',
    swatchDescription: 'Warm stone-ivory minimalist wrap with fine champagne pin-stripes',
    defaultPrice: null,
    defaultMaterial: 'soft-fabric',
  },
];

export const RIBBON_COLORS: RibbonColorOption[] = [
  { id: 'pink', name: 'Pink', color: '#E48EA7', highlight: '#F6C0D0', shadow: '#B8627C' },
  { id: 'hot-pink', name: 'Hot Pink', color: '#E52669', highlight: '#FF6E9F', shadow: '#AB1449' },
  { id: 'white', name: 'White', color: '#F5F1EE', highlight: '#FFFFFF', shadow: '#D3C7C0' },
  { id: 'red', name: 'Red', color: '#C03C50', highlight: '#E2697A', shadow: '#892232' },
  { id: 'lavender', name: 'Lavender', color: '#B193CC', highlight: '#D5C1E8', shadow: '#8467A0' },
  { id: 'cream', name: 'Cream', color: '#E7D5B8', highlight: '#F6ECDC', shadow: '#C2AA84' },
  { id: 'blue', name: 'Blue', color: '#6E9AC4', highlight: '#9FC2E3', shadow: '#4B749B' },
  { id: 'burgundy', name: 'Burgundy', color: '#782538', highlight: '#A3485E', shadow: '#4F1422' },
  { id: 'champagne', name: 'Champagne Gold', color: '#D3B686', highlight: '#EAD4B0', shadow: '#A88A5B' },
  { id: 'sage', name: 'Sage Green', color: '#8CA88D', highlight: '#B5CEB6', shadow: '#658066' },
  { id: 'royal-purple', name: 'Royal Purple', color: '#5B21B6', highlight: '#8B5CF6', shadow: '#3B0764' },
  { id: 'electric-blue', name: 'Electric Blue', color: '#2563EB', highlight: '#60A5FA', shadow: '#1E3A8A' },
  { id: 'teal', name: 'Teal', color: '#0D9488', highlight: '#2DD4BF', shadow: '#115E59' },
];

export const BOW_STYLES: BowStyleOption[] = [
  { id: 'classic', name: 'Classic Satin', description: 'Timeless neat loops with soft ribbon tails' },
  { id: 'double', name: 'Double Couture', description: 'Layered double-wing bow for extra fullness' },
  { id: 'trailing', name: 'Long Trailing', description: 'Romantic flowing ribbons that cascade down' },
];

export const GYPSOPHILA_COLORS: Array<{
  id: GypsophilaColorId;
  name: string;
  petal: string;
  petalTint: string;
  center: string;
  swatch: string;
}> = [
  {
    id: 'white',
    name: 'White Gypsophila',
    petal: '#FFFFFF',
    petalTint: '#F5F2EB',
    center: '#EBD99D',
    swatch: '#F8F6F1',
  },
  {
    id: 'yellow',
    name: 'Yellow Gypsophila',
    petal: '#FCEB9A',
    petalTint: '#F7DC6F',
    center: '#D99E34',
    swatch: '#F7DC6F',
  },
  {
    id: 'purple',
    name: 'Purple Gypsophila',
    petal: '#DFC7F2',
    petalTint: '#C49BE5',
    center: '#7A549C',
    swatch: '#C49BE5',
  },
];

export const STICKER_CATEGORIES: StickerCategory[] = [
  'Birthday & Quotes',
  'Bows',
  'Hearts',
  'Flowers',
  'Butterflies',
  'Teddy Bears & Cute',
  'Friendship & Love',
  'Vintage & Pastel',
  'Custom Stickers',
];

const CO = '/assets/stickers/cutouts';
const SH = '/assets/stickers/sheets';

/**
 * REAL sticker library extracted directly from the owner's uploaded Pinterest sheets!
 * Every asset is a transparent PNG cutout preserving the original colors & artwork.
 */
export const REAL_STICKER_LIBRARY: StickerLibraryItem[] = [
  // === BIRTHDAY & QUOTES (Pinterest Birthday Collection!) ===
  { id: 'bday_happy_script', name: 'Happy Birthday Script', src: `${CO}/bday_happy_script.png`, category: 'Birthday & Quotes', collectionTag: 'birthday', pricingKind: 'individual' },
  { id: 'bday_happy_balloons', name: 'Happy Birthday Balloons', src: `${CO}/bday_happy_balloons.png`, category: 'Birthday & Quotes', collectionTag: 'birthday', pricingKind: 'individual' },
  { id: 'bday_happy_banner', name: 'Happy Birthday Banner', src: `${CO}/bday_happy_banner.png`, category: 'Birthday & Quotes', collectionTag: 'birthday', pricingKind: 'individual' },
  { id: 'bday_happy_clean', name: 'Happy Birthday Classic', src: `${CO}/bday_happy_clean.png`, category: 'Birthday & Quotes', collectionTag: 'birthday', pricingKind: 'individual' },
  { id: 'bday_happy_alt', name: 'Happy Birthday Bold', src: `${CO}/bday_happy_alt.png`, category: 'Birthday & Quotes', collectionTag: 'birthday', pricingKind: 'individual' },
  { id: 'bday_cake_bears', name: 'Birthday Cake Bears', src: `${CO}/bday_cake_bears.png`, category: 'Birthday & Quotes', collectionTag: 'birthday', pricingKind: 'individual' },
  { id: 'cupcake_pink', name: 'Birthday Cupcake', src: `${CO}/cupcake_pink.png`, category: 'Birthday & Quotes', collectionTag: 'birthday', pricingKind: 'individual' },
  { id: 'gift_box_hearts', name: 'Birthday Gift Box', src: `${CO}/gift_box_hearts.png`, category: 'Birthday & Quotes', collectionTag: 'birthday', pricingKind: 'individual' },
  { id: 'quote_1111_make_wish', name: '11:11 Make a Wish', src: `${CO}/quote_1111_make_wish.png`, category: 'Birthday & Quotes', collectionTag: 'quotes', pricingKind: 'individual' },
  { id: 'quote_1111', name: '11:11 Angel Number', src: `${CO}/quote_1111.png`, category: 'Birthday & Quotes', collectionTag: 'quotes', pricingKind: 'individual' },
  { id: 'quote_my_happy_place', name: 'My Happy Place', src: `${CO}/quote_my_happy_place.png`, category: 'Birthday & Quotes', collectionTag: 'quotes', pricingKind: 'individual' },
  { id: 'quote_favorite_person', name: 'Favorite Person', src: `${CO}/quote_favorite_person.png`, category: 'Birthday & Quotes', collectionTag: 'quotes', pricingKind: 'individual' },
  { id: 'quote_forever_always', name: 'Forever & Always', src: `${CO}/quote_forever_always.png`, category: 'Birthday & Quotes', collectionTag: 'quotes', pricingKind: 'individual' },
  { id: 'quote_sunshine', name: 'You Are My Sunshine', src: `${CO}/quote_sunshine.png`, category: 'Birthday & Quotes', collectionTag: 'quotes', pricingKind: 'individual' },
  { id: 'quote_good_vibes', name: 'Good Vibes', src: `${CO}/quote_good_vibes.png`, category: 'Birthday & Quotes', collectionTag: 'quotes', pricingKind: 'individual' },
  { id: 'quote_better_together', name: 'Better Together', src: `${CO}/quote_better_together.png`, category: 'Birthday & Quotes', collectionTag: 'quotes', pricingKind: 'individual' },
  { id: 'quote_love_beginning', name: 'Love Beginning & End', src: `${CO}/quote_love_beginning.png`, category: 'Birthday & Quotes', collectionTag: 'quotes', pricingKind: 'individual' },
  { id: 'quote_youre_mine', name: "You're Mine", src: `${CO}/quote_youre_mine.png`, category: 'Birthday & Quotes', collectionTag: 'quotes', pricingKind: 'individual' },
  { id: 'quote_cutie_pie', name: 'Cutie Pie', src: `${CO}/quote_cutie_pie.png`, category: 'Birthday & Quotes', collectionTag: 'quotes', pricingKind: 'individual' },
  { id: 'quote_laughs_memories', name: 'Laughs & Memories', src: `${CO}/quote_laughs_memories.png`, category: 'Birthday & Quotes', collectionTag: 'quotes', pricingKind: 'individual' },

  // === BOWS ===
  { id: 'bow_pink_coquette', name: 'Pink Coquette Bow', src: `${CO}/bow_pink_coquette.png`, category: 'Bows', collectionTag: 'general', pricingKind: 'individual' },
  { id: 'bow_pink_satin', name: 'Pink Satin Bow', src: `${CO}/bow_pink_satin.png`, category: 'Bows', collectionTag: 'general', pricingKind: 'individual' },
  { id: 'bow_pink_soft', name: 'Soft Blush Bow', src: `${CO}/bow_pink_soft.png`, category: 'Bows', collectionTag: 'general', pricingKind: 'individual' },
  { id: 'bow_gold_gingham', name: 'Gold Gingham Bow', src: `${CO}/bow_gold_gingham.png`, category: 'Bows', collectionTag: 'general', pricingKind: 'individual' },
  { id: 'bow_burgundy_velvet', name: 'Burgundy Velvet Bow', src: `${CO}/bow_burgundy_velvet.png`, category: 'Bows', collectionTag: 'general', pricingKind: 'individual' },

  // === HEARTS ===
  { id: 'heart_pink_layered', name: 'Pink Layered Heart', src: `${CO}/heart_pink_layered.png`, category: 'Hearts', collectionTag: 'general', pricingKind: 'individual' },
  { id: 'heart_red_layered', name: 'Red Layered Heart', src: `${CO}/heart_red_layered.png`, category: 'Hearts', collectionTag: 'general', pricingKind: 'individual' },
  { id: 'heart_red_glitter', name: 'Red Glitter Heart', src: `${CO}/heart_red_glitter.png`, category: 'Hearts', collectionTag: 'general', pricingKind: 'individual' },
  { id: 'envelope_pink_heart', name: 'Heart Love Letter', src: `${CO}/envelope_pink_heart.png`, category: 'Hearts', collectionTag: 'general', pricingKind: 'individual' },

  // === FLOWERS ===
  { id: 'bouquet_lavender', name: 'Lavender Bouquet', src: `${CO}/bouquet_lavender.png`, category: 'Flowers', collectionTag: 'general', pricingKind: 'individual' },
  { id: 'bouquet_pink_roses', name: 'Pink Rose Bouquet', src: `${CO}/bouquet_pink_roses.png`, category: 'Flowers', collectionTag: 'general', pricingKind: 'individual' },
  { id: 'bouquet_red_roses', name: 'Red Rose Bouquet', src: `${CO}/bouquet_red_roses.png`, category: 'Flowers', collectionTag: 'general', pricingKind: 'individual' },
  { id: 'bouquet_sunflowers', name: 'Sunflower Bouquet', src: `${CO}/bouquet_sunflowers.png`, category: 'Flowers', collectionTag: 'general', pricingKind: 'individual' },
  { id: 'bouquet_tulips_pink', name: 'Pink Tulip Bouquet', src: `${CO}/bouquet_tulips_pink.png`, category: 'Flowers', collectionTag: 'general', pricingKind: 'individual' },
  { id: 'bouquet_pink_vase', name: 'Pink Roses in Vase', src: `${CO}/bouquet_pink_vase.png`, category: 'Flowers', collectionTag: 'general', pricingKind: 'individual' },
  { id: 'flowers_pink_tulips', name: 'Pink Tulip Cluster', src: `${CO}/flowers_pink_tulips.png`, category: 'Flowers', collectionTag: 'general', pricingKind: 'individual' },
  { id: 'flower_plumeria', name: 'Plumeria Bloom', src: `${CO}/flower_plumeria.png`, category: 'Flowers', collectionTag: 'general', pricingKind: 'individual' },
  { id: 'flower_sunflower', name: 'Sunny Sunflower', src: `${CO}/flower_sunflower.png`, category: 'Flowers', collectionTag: 'general', pricingKind: 'individual' },
  { id: 'flower_lily_pink', name: 'Pink Lily', src: `${CO}/flower_lily_pink.png`, category: 'Flowers', collectionTag: 'general', pricingKind: 'individual' },

  // === BUTTERFLIES ===
  { id: 'butterfly_pink', name: 'Pink Butterfly', src: `${CO}/butterfly_pink.png`, category: 'Butterflies', collectionTag: 'general', pricingKind: 'individual' },
  { id: 'butterfly_monarch', name: 'Monarch Butterfly', src: `${CO}/butterfly_monarch.png`, category: 'Butterflies', collectionTag: 'general', pricingKind: 'individual' },
  { id: 'butterfly_magenta', name: 'Magenta Butterfly', src: `${CO}/butterfly_magenta.png`, category: 'Butterflies', collectionTag: 'general', pricingKind: 'individual' },

  // === TEDDY BEARS & CUTE ===
  { id: 'bears_milk_mocha_hug', name: 'Milk & Mocha Hug', src: `${CO}/bears_milk_mocha_hug.png`, category: 'Teddy Bears & Cute', collectionTag: 'general', pricingKind: 'individual' },
  { id: 'bear_holding_heart', name: 'Bear Holding Heart', src: `${CO}/bear_holding_heart.png`, category: 'Teddy Bears & Cute', collectionTag: 'general', pricingKind: 'individual' },
  { id: 'bears_cuddle_pair', name: 'Cuddle Bear Pair', src: `${CO}/bears_cuddle_pair.png`, category: 'Teddy Bears & Cute', collectionTag: 'general', pricingKind: 'individual' },
  { id: 'teddy_bear_bow', name: 'Plush Teddy w/ Bow', src: `${CO}/teddy_bear_bow.png`, category: 'Teddy Bears & Cute', collectionTag: 'general', pricingKind: 'individual' },
  { id: 'cute_octopus', name: 'Cute Pink Octopus', src: `${CO}/cute_octopus.png`, category: 'Teddy Bears & Cute', collectionTag: 'general', pricingKind: 'individual' },
  { id: 'ghosts_happy_pair', name: 'Happy Ghosts Pair', src: `${CO}/ghosts_happy_pair.png`, category: 'Teddy Bears & Cute', collectionTag: 'general', pricingKind: 'individual' },
  { id: 'ghost_holding_heart', name: 'Sweet Ghost Heart', src: `${CO}/ghost_holding_heart.png`, category: 'Teddy Bears & Cute', collectionTag: 'general', pricingKind: 'individual' },
  { id: 'penguin_heart_balloons', name: 'Penguin w/ Balloons', src: `${CO}/penguin_heart_balloons.png`, category: 'Teddy Bears & Cute', collectionTag: 'general', pricingKind: 'individual' },

  // === FRIENDSHIP & LOVE ===
  { id: 'quote_besties', name: 'Besties Hearts', src: `${CO}/quote_besties.png`, category: 'Friendship & Love', collectionTag: 'quotes', pricingKind: 'individual' },
  { id: 'quote_soul_sisters', name: 'Soul Sisters', src: `${CO}/quote_soul_sisters.png`, category: 'Friendship & Love', collectionTag: 'quotes', pricingKind: 'individual' },
  { id: 'quote_always_sister', name: 'Always My Sister', src: `${CO}/quote_always_sister.png`, category: 'Friendship & Love', collectionTag: 'quotes', pricingKind: 'individual' },
  { id: 'friends_heart_hands', name: 'Besties Heart Hands', src: `${CO}/friends_heart_hands.png`, category: 'Friendship & Love', collectionTag: 'general', pricingKind: 'individual' },
  { id: 'couple_cute_kiss', name: 'Sweet Couple Kiss', src: `${CO}/couple_cute_kiss.png`, category: 'Friendship & Love', collectionTag: 'general', pricingKind: 'individual' },

  // === VINTAGE & PASTEL ===
  { id: 'camera_pink_polaroid', name: 'Pink Instax Camera', src: `${CO}/camera_pink_polaroid.png`, category: 'Vintage & Pastel', collectionTag: 'general', pricingKind: 'individual' },
  { id: 'quote_memories_strip', name: 'Memories Strip', src: `${CO}/quote_memories_strip.png`, category: 'Vintage & Pastel', collectionTag: 'quotes', pricingKind: 'individual' },
  { id: 'quote_memories_ticket', name: 'Memories Ticket', src: `${CO}/quote_memories_ticket.png`, category: 'Vintage & Pastel', collectionTag: 'quotes', pricingKind: 'individual' },
  { id: 'rainbow_pastel', name: 'Pastel Rainbow', src: `${CO}/rainbow_pastel.png`, category: 'Vintage & Pastel', collectionTag: 'general', pricingKind: 'individual' },
];

/**
 * Curated Pinterest Sticker Sheet Collections referencing the owner's actual uploaded sheets.
 */
export const STICKER_SHEET_THEMES: StickerSheetTheme[] = [
  {
    id: 'coquette-floral-sheet',
    name: 'Coquette Aesthetic Birthday Sheet',
    description: 'Happy Birthday, pink bows, rose bouquets, octopus, butterflies & quotes',
    previewImage: `${SH}/sheet_coquette_floral.png`,
    category: 'Birthday & Quotes',
    stickerIds: [
      'bday_happy_script',
      'bow_pink_coquette',
      'heart_pink_layered',
      'cute_octopus',
      'butterfly_pink',
      'bouquet_lavender',
      'quote_good_vibes',
    ],
  },
  {
    id: 'birthday-bows-tulips-sheet',
    name: 'Birthday Quotes & Bows Sheet',
    description: 'My Happy Place, Forever & Always, Favorite Person, pink bows & tulips',
    previewImage: `${SH}/sheet_birthday_bows_tulips.png`,
    category: 'Birthday & Quotes',
    stickerIds: [
      'bday_happy_alt',
      'quote_my_happy_place',
      'bow_pink_satin',
      'quote_favorite_person',
      'quote_forever_always',
      'flowers_pink_tulips',
      'bow_burgundy_velvet',
    ],
  },
  {
    id: 'birthday-bears-sheet',
    name: 'Birthday Bears & 11:11 Sheet',
    description: 'Happy Birthday banner, 11:11, cute bears, pastel rainbow & love notes',
    previewImage: `${SH}/sheet_birthday_bears_white.png`,
    category: 'Teddy Bears & Cute',
    stickerIds: [
      'bday_happy_banner',
      'quote_1111',
      'bday_cake_bears',
      'rainbow_pastel',
      'bears_milk_mocha_hug',
      'quote_love_beginning',
    ],
  },
  {
    id: 'birthday-couples-sheet',
    name: 'Birthday Gift & Romance Sheet',
    description: 'Balloons Happy Birthday, gift box, tulip bouquet, 11:11 Make a Wish & penguin',
    previewImage: `${SH}/sheet_birthday_couples_bouquet.png`,
    category: 'Friendship & Love',
    stickerIds: [
      'bday_happy_balloons',
      'bouquet_tulips_pink',
      'gift_box_hearts',
      'quote_1111_make_wish',
      'penguin_heart_balloons',
      'ghost_holding_heart',
    ],
  },
  {
    id: 'besties-aesthetic-sheet',
    name: 'Besties & Friendship Sheet',
    description: 'Besties, Soul Sisters, Always My Sister, plush teddy & plumeria',
    previewImage: `${SH}/sheet_besties_aesthetic.png`,
    category: 'Friendship & Love',
    stickerIds: [
      'quote_besties',
      'teddy_bear_bow',
      'flower_plumeria',
      'quote_laughs_memories',
      'quote_always_sister',
      'flower_lily_pink',
    ],
  },
  {
    id: 'vintage-quotes-sheet',
    name: 'Vintage Quotes Collage',
    description: 'Timeless love & birthday keepsake quotes on warm parchment notes',
    previewImage: `${SH}/sheet_vintage_love_quotes.png`,
    category: 'Vintage & Pastel',
    stickerIds: [
      'quote_forever_always',
      'quote_my_happy_place',
      'quote_memories_ticket',
      'quote_memories_strip',
      'quote_sunshine',
      'quote_love_beginning',
    ],
  },
];

export const DEFAULT_STUDIO_CONFIG: StudioConfig = {
  businessName: 'Forever in Bloom',
  currencySymbol: '₹',
  instagramHandle: '',
  whatsappNumber: '',
  bouquetSizes: [
    {
      id: 'petite',
      name: 'Petite Memory Bouquet',
      tagline: 'Sweet & intimate cluster ideal for 3–5 favourite moments',
      recommendedRange: '3–5 photos',
      minPhotos: 1,
      maxPhotos: 9,
      basePrice: null,
      productionCosts: {
        roseCount: 3,
        ribbonPerRoseMeters: 1.2,
        ribbonCostPerMeter: 5,
        greenStemsCost: 0,
        glueCost: 0,
        tapeOtherCost: 0,
        baseWrappingCost: 0,
        labourContribution: 0,
        wastagePercent: 5,
      },
    },
    {
      id: 'classic',
      name: 'Classic 9-Photo Bouquet',
      tagline: 'Our signature 6–9 photo arrangement inspired by our handmade bestseller',
      recommendedRange: '6–9 photos',
      minPhotos: 1,
      maxPhotos: 9,
      basePrice: null,
      productionCosts: {
        roseCount: 5,
        ribbonPerRoseMeters: 1.2,
        ribbonCostPerMeter: 5,
        greenStemsCost: 0,
        glueCost: 0,
        tapeOtherCost: 0,
        baseWrappingCost: 0,
        labourContribution: 0,
        wastagePercent: 5,
      },
    },
    {
      id: 'signature',
      name: 'Signature Keepsake Bouquet',
      tagline: 'A lush, generous floral wrap holding 10–12 treasured memories',
      recommendedRange: '10–12 photos',
      minPhotos: 1,
      maxPhotos: 15,
      basePrice: null,
      productionCosts: {
        roseCount: 7,
        ribbonPerRoseMeters: 1.2,
        ribbonCostPerMeter: 5,
        greenStemsCost: 0,
        glueCost: 0,
        tapeOtherCost: 0,
        baseWrappingCost: 0,
        labourContribution: 0,
        wastagePercent: 5,
      },
    },
    {
      id: 'grand',
      name: 'Grand Celebration Bouquet',
      tagline: 'Statement handmade bouquet showcasing up to 18 memories',
      recommendedRange: '13–18 photos',
      minPhotos: 1,
      maxPhotos: 18,
      basePrice: null,
      productionCosts: {
        roseCount: 9,
        ribbonPerRoseMeters: 1.2,
        ribbonCostPerMeter: 5,
        greenStemsCost: 0,
        glueCost: 0,
        tapeOtherCost: 0,
        baseWrappingCost: 0,
        labourContribution: 0,
        wastagePercent: 5,
      },
    },
  ],
  pricing: {
    wrappingPaper: 20,
    basicWrapping: 20,
    lightBlueCottonWrapping: 25,
    wrappingMaterialSurcharges: {
      'standard-paper': 0,
      'korean-plastic': 5,
      'soft-fabric': 5,
    },
    decorativeTopBow: 10,
    ribbonBow: 10,
    handleBowSmall: 10,
    handleBowLarge: 15,
    gypsophilaBunchCost: 50,
    gypsophilaOneColorSmall: 40,
    gypsophilaExtraColorSmall: 20,
    gypsophilaFullerExtraPerColor: 20,
    gypsophilaSmallAllocationFraction: 0.4,
    gypsophilaFullerAllocationFraction: 0.65,
    gypsophila: 40,
    stickerSheet: 40,
    stickersPerSheet: 8,
    stickerWoodStickPrice: 10,
    ownerCosts: {
      photoSheetCost: 30,
      laminationCostPerPhoto: 10,
      photoStickCost: 7,
      wrappingSheetCost: 15,
      stickerSheetCost: 30,
      stickerStickCost: 8,
    },
    photoPrintSetPrice: 40,
    photoPrintSetSize: 9,
    photoLaminationAndStickPerPhoto: 20,
    laminationPerPhoto: 0,
    individualSticker: 0,
    wrappingPrices: Object.fromEntries(
      WRAPPING_PAPERS.map((w) => [w.id, w.defaultPrice])
    ),
    customCutoutSticker: {
      printingCost: null,
      stickMaterialCost: null,
      handlingCharge: null,
      sellingPricePerSticker: null,
      discountMinQty: null,
      discountPercent: null,
    },
  },
};

export function getAllWrappings(config: StudioConfig): WrappingPaperOption[] {
  const extras: WrappingPaperOption[] = (config.extraWrappings ?? []).map((w) => ({
    id: w.id,
    name: w.name,
    category: w.category,
    primaryColor: w.primaryColor,
    innerColor: w.innerColor,
    accentColor: w.accentColor,
    edgeColor: w.edgeColor,
    pattern: w.imageUrl ? 'custom-image' : 'solid',
    swatchDescription: 'Custom owner-added wrapping design',
    defaultPrice: w.price,
    defaultMaterial: w.material,
    customImageUrl: w.imageUrl,
  }));
  return [...WRAPPING_PAPERS, ...extras];
}

export function getAllStickers(config: StudioConfig): StickerLibraryItem[] {
  const extras: StickerLibraryItem[] = (config.extraStickers ?? []).map((s) => ({
    id: s.id,
    name: s.name,
    src: s.src,
    category: s.category,
    collectionTag: s.category === 'Birthday & Quotes' ? 'birthday' : 'general',
    pricingKind: s.kind,
  }));
  return [...REAL_STICKER_LIBRARY, ...extras];
}

export function getWrappingPrice(
  wrappingId: string | null,
  config: StudioConfig
): number | null {
  if (!wrappingId) return 0;
  if (wrappingId in (config.pricing.wrappingPrices ?? {})) {
    return config.pricing.wrappingPrices[wrappingId];
  }
  const extra = (config.extraWrappings ?? []).find((w) => w.id === wrappingId);
  if (extra) return extra.price;
  const builtin = WRAPPING_PAPERS.find((w) => w.id === wrappingId);
  return builtin ? builtin.defaultPrice : null;
}
