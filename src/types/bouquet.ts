export interface BouquetProductionCosts {
  roseCount: number;
  ribbonPerRoseMeters: number;
  ribbonCostPerMeter: number;
  greenStemsCost: number;
  glueCost: number;
  tapeOtherCost: number;
  baseWrappingCost: number;
  labourContribution: number;
  wastagePercent: number;
}

export interface BouquetSizeOption {
  id: string;
  name: string;
  tagline: string;
  recommendedRange: string;
  minPhotos: number;
  maxPhotos: number;
  /** Customer-facing selling base price (null = confirmed on inquiry, never invented) */
  basePrice: number | null;
  /** Private owner-only production cost breakdown */
  productionCosts?: BouquetProductionCosts;
}

export interface CustomCutoutPricingConfig {
  printingCost: number | null;
  stickMaterialCost: number | null;
  handlingCharge: number | null;
  sellingPricePerSticker: number | null;
  discountMinQty: number | null;
  discountPercent: number | null;
}

export interface StudioPricingRules {
  /** Default customer price per wrapping sheet (₹20 default; owner cost ~₹15) */
  wrappingPaper: number;
  basicWrapping: number;
  lightBlueCottonWrapping: number;
  /** Per-material customer price surcharge added per sheet */
  wrappingMaterialSurcharges: Record<WrappingMaterialId, number>;
  /** Decorative top bow price (independent from handle satin bow) */
  decorativeTopBow: number;
  /** Legacy alias kept for compatibility */
  ribbonBow: number;
  /** Handle satin bow prices */
  handleBowSmall: number;
  handleBowLarge: number;
  /** Gypsophila starting prices & cost protection */
  gypsophilaBunchCost: number;
  gypsophilaOneColorSmall: number;
  gypsophilaExtraColorSmall: number;
  gypsophilaFullerExtraPerColor: number;
  gypsophilaSmallAllocationFraction: number;
  gypsophilaFullerAllocationFraction: number;
  /** Legacy single gypsophila price alias */
  gypsophila: number;
  /** Sticker sheet printing & stick pricing */
  stickerSheet: number;
  stickersPerSheet: number;
  stickerWoodStickPrice: number;
  /** Private owner material costs (never exposed to customers) */
  ownerCosts: {
    photoSheetCost: number;
    laminationCostPerPhoto: number;
    photoStickCost: number;
    wrappingSheetCost: number;
    stickerSheetCost: number;
    stickerStickCost: number;
  };
  /** Photo printing + automatic lamination + wooden stick pricing */
  photoPrintSetPrice: number;
  photoPrintSetSize: number;
  photoLaminationAndStickPerPhoto: number;
  /** Legacy field kept for compatibility (now bundled automatically) */
  laminationPerPhoto: number;
  individualSticker: number;
  /** Per-wrapping-id custom price overrides (null = confirm on inquiry) */
  wrappingPrices: Record<string, number | null>;
  customCutoutSticker: CustomCutoutPricingConfig;
}

export interface CustomStickerAsset {
  id: string;
  name: string;
  src: string;
  category: StickerCategory;
  kind: 'individual' | 'custom-cutout';
  isOwnerAdded?: boolean;
}

export interface CustomWrappingAsset {
  id: string;
  name: string;
  material: WrappingMaterialId;
  category: WrappingCategory;
  imageUrl?: string;
  primaryColor: string;
  innerColor: string;
  accentColor: string;
  edgeColor: string;
  price: number | null;
}

export interface StudioConfig {
  businessName: string;
  currencySymbol: string;
  instagramHandle: string;
  whatsappNumber: string;
  bouquetSizes: BouquetSizeOption[];
  pricing: StudioPricingRules;
  extraWrappings?: CustomWrappingAsset[];
  extraStickers?: CustomStickerAsset[];
}

export type PhotoArrangementStyle =
  | 'signature-fan'
  | 'classic-arch'
  | 'cascading-tiers'
  | 'tight-cluster';

export interface BouquetPhoto {
  id: string;
  src: string;
  name: string;
  isSample: boolean;
  /** Always automatically laminated & mounted on a wooden stick */
  laminated: boolean;
  cropX: number;
  cropY: number;
  zoom: number;
  rotateOffset?: number;
  caption: string;
  orientation?: 'auto' | 'portrait' | 'landscape';
}

export type WrappingMaterialId = 'standard-paper' | 'korean-plastic' | 'soft-fabric';

export type WrappingCategory = 'Light Colours' | 'Dark Colours' | 'Premium Designs';

export type WrappingPatternType =
  | 'gold-border'
  | 'gold-detail'
  | 'solid'
  | 'floral-rose'
  | 'floral-purple'
  | 'floral-cream'
  | 'floral-blue'
  | 'elegant-dark-pink'
  | 'luxury-minimal'
  | 'gingham'
  | 'pearl-dot'
  | 'custom-image';

export interface WrappingPaperOption {
  id: string;
  name: string;
  category: WrappingCategory;
  primaryColor: string;
  innerColor: string;
  accentColor: string;
  edgeColor: string;
  pattern: WrappingPatternType;
  swatchDescription: string;
  defaultPrice: number | null;
  defaultMaterial?: WrappingMaterialId;
  customImageUrl?: string;
}

export interface RibbonColorOption {
  id: string;
  name: string;
  color: string;
  highlight: string;
  shadow: string;
}

export type BowStyleId = 'classic' | 'double' | 'trailing';
export type HandleBowSizeId = 'small' | 'large';

export interface BowStyleOption {
  id: BowStyleId;
  name: string;
  description: string;
}

export type GypsophilaColorId = 'white' | 'yellow' | 'purple';
export type GypsophilaCoverageId = 'small' | 'fuller';

export type StickerCategory =
  | 'Birthday & Quotes'
  | 'Bows'
  | 'Hearts'
  | 'Flowers'
  | 'Butterflies'
  | 'Teddy Bears & Cute'
  | 'Friendship & Love'
  | 'Vintage & Pastel'
  | 'Custom Stickers';

export type StickerPlacementType = 'wrapping-paper' | 'on-stick' | 'around-flowers';

export interface StickerSheetTheme {
  id: string;
  name: string;
  description: string;
  previewImage: string;
  category: StickerCategory;
  stickerIds: string[];
}

export interface StickerLibraryItem {
  id: string;
  name: string;
  src: string;
  category: StickerCategory;
  collectionTag?: 'birthday' | 'quotes' | 'general';
  pricingKind: 'individual' | 'custom-cutout';
}

export interface PlacedSticker {
  id: string;
  stickerId: string;
  x: number;
  y: number;
  scale: number;
  rotate: number;
  /** Placement controls wooden stick charge (only 'on-stick' incurs ₹10 stick fee) */
  placement: StickerPlacementType;
  pricingKind: 'individual' | 'custom-cutout';
  fromSheet?: boolean;
}

export interface BouquetDesignState {
  bouquetSizeId: string;
  targetPhotoSlots: number;
  photoArrangement: PhotoArrangementStyle;
  customBasePrice: number | null;
  photos: BouquetPhoto[];
  wrappingMaterial: WrappingMaterialId;
  wrappingPaperId: string | null;
  wrappingSheetCount: number;
  /** Decorative top/front bow (independent from handle satin bow) */
  ribbonColorId: string | null;
  bowStyle: BowStyleId;
  bowCount: number;
  /** Handle satin bow tied around bouquet handle (independent, optional) */
  handleBowColorId: string | null;
  handleBowSize: HandleBowSizeId;
  /** Gypsophila multi-colour checkboxes + coverage */
  gypsophilaColors: GypsophilaColorId[];
  gypsophilaCoverage: GypsophilaCoverageId;
  /** Explicit extra blank sticker sheets added manually (optional) */
  stickerSheetCount: number;
  stickerSheetThemeId: string;
  /** Individual stickers chosen from real library & placed on bouquet */
  placedStickers: PlacedSticker[];
  personalMessage: string;
  messageFrom: string;
  budgetLimit: number | null;
}

export interface PriceBreakdown {
  basePrice: number | null;
  photoCount: number;
  photoPrintSets: number;
  photoSheetTotal: number;
  photoLaminationAndStickTotal: number;
  /** Combined PHOTO PRINTING + LAMINATION (auto-includes stick) */
  photoPrintingAndLaminationCost: number;
  /** Kept for compatibility */
  photoPrintingCost: number;
  laminatedCount: number;
  laminationCost: number;
  wrappingSelected: boolean;
  wrappingSheetCount: number;
  wrappingUnitPrice: number | null;
  wrappingPaperCost: number | null;
  wrappingPriceUnconfigured: boolean;
  decorativeTopBowCount: number;
  decorativeTopBowCost: number;
  /** Alias for compatibility */
  ribbonBowCost: number;
  handleBowSelected: boolean;
  handleBowCost: number;
  gypsophilaSelected: boolean;
  gypsophilaColorCount: number;
  gypsophilaCost: number;
  gypsophilaAllocatedCost: number;
  /** Printed sticker sheets required (covers both selected theme sheets and placed stickers) */
  requiredStickerSheets: number;
  stickerSheetCost: number;
  /** Wooden sticker sticks (only for placement === 'on-stick') */
  stickerWoodStickCount: number;
  stickerWoodStickCost: number;
  customCutoutStickerCount: number;
  customCutoutUnitPrice: number | null;
  customCutoutDiscountApplied: number;
  customCutoutStickerCost: number | null;
  customCutoutPriceUnconfigured: boolean;
  stickersTotalCost: number;
  customizationTotal: number;
  finalTotal: number | null;
  hasUnconfiguredPrices: boolean;
}

/* === Customer Registration, Tracking, Feedback & Owner Analytics Types === */

export interface CustomerProfile {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  marketingConsent: boolean;
  isReturning?: boolean;
  createdAt?: string;
}

export type OrderStatus =
  | 'none'
  | 'new_enquiry'
  | 'contacted'
  | 'confirmed'
  | 'completed'
  | 'cancelled';

export interface DesignSessionSummary {
  id: string;
  status: 'registered' | 'started' | 'abandoned' | 'completed';
  lastStep: string;
  estimatedPrice?: number | null;
  basePrice?: number | null;
  orderClicked?: boolean;
  orderStatus?: OrderStatus;
  registeredAt: string;
  startedAt?: string | null;
  completedAt?: string | null;
  lastActivityAt?: string;
}

export interface DesignSnapshot {
  bouquetSizeName: string;
  photoCount: number;
  arrangement: string;
  wrappingName: string | null;
  wrappingMaterial: string | null;
  wrappingSheetCount: number;
  topBow: string | null;
  handleBow: string | null;
  gypsophila: string | null;
  stickersSummary: string;
  messageCard: string | null;
  customizationTotal: number;
  basePrice: number | null;
  estimatedTotal: number | null;
}

export interface OwnerAnalyticsResponse {
  overview: {
    totalRegisteredCustomers: number;
    totalUniqueCustomers: number;
    totalDesignSessions: number;
    newRegistrations: number;
    returningCustomers: number;
  };
  counts: {
    registeredNeverStarted: number;
    startedCount: number;
    abandonedCount: number;
    completedCount: number;
    totalReviews: number;
    clickedOrderCount: number;
    enquiriesReceived: number;
    confirmedOrders: number;
    completedOrders: number;
    cancelledOrders: number;
    totalConfirmedValue: number;
    averageRating: number | null;
    completedToConfirmedRate: number;
  };
  funnel: Array<{ stage: string; count: number; pct: number }>;
  dropOffChart: Array<{ step: string; count: number }>;
}

export interface OwnerSessionRecord {
  id: string;
  customerId: string;
  customerName: string;
  customerEmail: string | null;
  customerPhone: string | null;
  marketingConsent: boolean;
  status: 'registered' | 'started' | 'abandoned' | 'completed';
  lastStep: string;
  uploadedPhotosCount: number;
  hasWrapping: boolean;
  hasFlowers: boolean;
  hasStickers: boolean;
  estimatedPrice: number | null;
  basePrice: number | null;
  snapshot: DesignSnapshot | null;
  orderClicked: boolean;
  orderEnquirySent: boolean;
  orderStatus: OrderStatus;
  confirmedOrderValue: number | null;
  ownerNotes: string;
  registeredAt: string;
  startedAt: string | null;
  completedAt: string | null;
  lastActivityAt: string;
}

export interface OwnerCustomerRecord {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  marketingConsent: boolean;
  createdAt: string;
  lastSeenAt: string;
  returningCount: number;
  sessionCount: number;
  completedCount: number;
  reviewCount: number;
  latestActivity: string | null;
  latestOrderStatus: OrderStatus;
}

export interface OwnerReviewRecord {
  id: string;
  sessionId: string;
  customerName: string;
  designRef: string;
  rating: number;
  feedback: string;
  createdAt: string;
}

export interface DeletionRequestRecord {
  id: string;
  customerId: string | null;
  customerName: string;
  contactNote: string;
  reason: string;
  status: string;
  createdAt: string;
}

