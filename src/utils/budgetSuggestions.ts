import {
  GYPSOPHILA_COLORS,
  NINE_SAMPLE_CAPTIONS,
  RIBBON_COLORS,
  SAMPLE_PHOTOS,
  WRAPPING_MATERIALS,
  getAllStickers,
  getAllWrappings,
} from '../data/studioCatalog';
import type {
  BouquetDesignState,
  BouquetPhoto,
  BowStyleId,
  GypsophilaColorId,
  GypsophilaCoverageId,
  HandleBowSizeId,
  PhotoArrangementStyle,
  PlacedSticker,
  PriceBreakdown,
  StickerPlacementType,
  StudioConfig,
  WrappingMaterialId,
} from '../types/bouquet';
import { getNextStickerSlot } from './bouquetLayout';
import { calculatePriceBreakdown, getSelectedBouquetSize } from './pricing';

export type BudgetPreference = 'balanced' | 'photos' | 'flowers' | 'stickers';

export interface BudgetRangePreset {
  id: string;
  label: string;
  min: number;
  max: number;
  description: string;
}

export const BUDGET_RANGE_PRESETS: BudgetRangePreset[] = [
  {
    id: 'under-200',
    label: 'Under 200',
    min: 0,
    max: 200,
    description: 'Sweet & simple keepsake',
  },
  {
    id: '200-350',
    label: '200 – 350',
    min: 200,
    max: 350,
    description: 'Most popular everyday gift',
  },
  {
    id: '350-500',
    label: '350 – 500',
    min: 350,
    max: 500,
    description: 'Rich photos, bows & blooms',
  },
  {
    id: '500-700',
    label: '500 – 700',
    min: 500,
    max: 700,
    description: 'Statement celebration look',
  },
  {
    id: '700-plus',
    label: '700+',
    min: 700,
    max: 1200,
    description: 'Grand all-out bouquet',
  },
];

interface SuggestionBlueprint {
  id: string;
  title: string;
  tagline: string;
  focus: BudgetPreference;
  bouquetSizeId: string;
  photoCount: number;
  photoArrangement: PhotoArrangementStyle;
  wrappingMaterial: WrappingMaterialId;
  wrappingPaperId: string;
  wrappingSheetCount: number;
  ribbonColorId: string | null;
  bowStyle: BowStyleId;
  bowCount: number;
  handleBowColorId: string | null;
  handleBowSize: HandleBowSizeId;
  gypsophilaColors: GypsophilaColorId[];
  gypsophilaCoverage: GypsophilaCoverageId;
  stickerCount: number;
  stickerPlacement: StickerPlacementType;
  stickerSheetThemeId: string;
  stickerCategoryHint?: 'birthday' | 'quotes' | 'general';
}

export interface BudgetSuggestionCard {
  id: string;
  title: string;
  badge: string;
  tagline: string;
  focus: BudgetPreference;
  bouquetSizeName: string;
  photoCount: number;
  wrappingSummary: string;
  bowSummary: string;
  flowerSummary: string;
  stickerSummary: string;
  breakdown: PriceBreakdown;
  trackedTotal: number;
  usesBasePrice: boolean;
  fitsBudget: boolean;
  overBy: number;
  designPatch: Omit<BouquetDesignState, 'photos' | 'customBasePrice' | 'personalMessage' | 'messageFrom' | 'budgetLimit'>;
  samplePhotoCount: number;
}

const BLUEPRINTS: SuggestionBlueprint[] = [
  // === ULTRA BUDGET / MINIMAL (Under ~₹200 customisation) ===
  {
    id: 'petite-sweet-3',
    title: 'Sweet Minimal Trio',
    tagline: '3 glossy laminated memories wrapped neatly with a classic satin bow.',
    focus: 'balanced',
    bouquetSizeId: 'petite',
    photoCount: 3,
    photoArrangement: 'classic-arch',
    wrappingMaterial: 'standard-paper',
    wrappingPaperId: 'warm-cream',
    wrappingSheetCount: 1,
    ribbonColorId: 'sage',
    bowStyle: 'classic',
    bowCount: 1,
    handleBowColorId: null,
    handleBowSize: 'small',
    gypsophilaColors: [],
    gypsophilaCoverage: 'small',
    stickerCount: 0,
    stickerPlacement: 'wrapping-paper',
    stickerSheetThemeId: 'coquette-floral-sheet',
  },
  {
    id: 'petite-bloom-3',
    title: 'Daisy Whisper Mini',
    tagline: '3 photos paired with soft white gypsophila and cream craft wrap.',
    focus: 'flowers',
    bouquetSizeId: 'petite',
    photoCount: 3,
    photoArrangement: 'signature-fan',
    wrappingMaterial: 'standard-paper',
    wrappingPaperId: 'pure-white',
    wrappingSheetCount: 1,
    ribbonColorId: 'champagne',
    bowStyle: 'classic',
    bowCount: 1,
    handleBowColorId: null,
    handleBowSize: 'small',
    gypsophilaColors: ['white'],
    gypsophilaCoverage: 'small',
    stickerCount: 0,
    stickerPlacement: 'wrapping-paper',
    stickerSheetThemeId: 'coquette-floral-sheet',
  },
  {
    id: 'petite-sticker-3',
    title: 'Cute Note Mini',
    tagline: '3 photos plus a printed sheet of 4 cute wrap stickers — no extra stick fee!',
    focus: 'stickers',
    bouquetSizeId: 'petite',
    photoCount: 3,
    photoArrangement: 'signature-fan',
    wrappingMaterial: 'standard-paper',
    wrappingPaperId: 'soft-lavender',
    wrappingSheetCount: 1,
    ribbonColorId: 'lavender',
    bowStyle: 'classic',
    bowCount: 1,
    handleBowColorId: null,
    handleBowSize: 'small',
    gypsophilaColors: [],
    gypsophilaCoverage: 'small',
    stickerCount: 4,
    stickerPlacement: 'wrapping-paper',
    stickerSheetThemeId: 'coquette-floral-sheet',
    stickerCategoryHint: 'quotes',
  },
  {
    id: 'petite-photo-5',
    title: 'Memory-First Petite',
    tagline: 'Squeezes 5 laminated photos into a crisp cream-wrapped keepsake.',
    focus: 'photos',
    bouquetSizeId: 'petite',
    photoCount: 5,
    photoArrangement: 'classic-arch',
    wrappingMaterial: 'standard-paper',
    wrappingPaperId: 'warm-cream',
    wrappingSheetCount: 1,
    ribbonColorId: 'burgundy',
    bowStyle: 'classic',
    bowCount: 1,
    handleBowColorId: null,
    handleBowSize: 'small',
    gypsophilaColors: [],
    gypsophilaCoverage: 'small',
    stickerCount: 0,
    stickerPlacement: 'wrapping-paper',
    stickerSheetThemeId: 'coquette-floral-sheet',
  },

  // === SWEET SPOT (₹200 – ₹350 customisation) ===
  {
    id: 'classic-balanced-5',
    title: 'Balanced Pastel Charm',
    tagline: '5 photos, soft cotton-blue wrap, top & handle bows plus white gypsophila.',
    focus: 'balanced',
    bouquetSizeId: 'petite',
    photoCount: 5,
    photoArrangement: 'signature-fan',
    wrappingMaterial: 'soft-fabric',
    wrappingPaperId: 'light-blue',
    wrappingSheetCount: 1,
    ribbonColorId: 'blue',
    bowStyle: 'double',
    bowCount: 1,
    handleBowColorId: 'white',
    handleBowSize: 'small',
    gypsophilaColors: ['white'],
    gypsophilaCoverage: 'small',
    stickerCount: 0,
    stickerPlacement: 'wrapping-paper',
    stickerSheetThemeId: 'coquette-floral-sheet',
  },
  {
    id: 'classic-stickers-5',
    title: 'Birthday Sticker Joy',
    tagline: '5 photos, white & gold Korean wrap, bow, and 6 cute stickers right on the wrap.',
    focus: 'stickers',
    bouquetSizeId: 'petite',
    photoCount: 5,
    photoArrangement: 'signature-fan',
    wrappingMaterial: 'korean-plastic',
    wrappingPaperId: 'white-gold-border',
    wrappingSheetCount: 1,
    ribbonColorId: 'royal-purple',
    bowStyle: 'classic',
    bowCount: 1,
    handleBowColorId: 'lavender',
    handleBowSize: 'small',
    gypsophilaColors: [],
    gypsophilaCoverage: 'small',
    stickerCount: 6,
    stickerPlacement: 'wrapping-paper',
    stickerSheetThemeId: 'coquette-floral-sheet',
    stickerCategoryHint: 'birthday',
  },
  {
    id: 'classic-photo-9',
    title: 'Signature 9-Photo Starter',
    tagline: 'All 9 memories on one economical print sheet with white & gold border wrap.',
    focus: 'photos',
    bouquetSizeId: 'classic',
    photoCount: 9,
    photoArrangement: 'signature-fan',
    wrappingMaterial: 'korean-plastic',
    wrappingPaperId: 'white-gold-border',
    wrappingSheetCount: 1,
    ribbonColorId: 'champagne',
    bowStyle: 'trailing',
    bowCount: 1,
    handleBowColorId: 'champagne',
    handleBowSize: 'small',
    gypsophilaColors: [],
    gypsophilaCoverage: 'small',
    stickerCount: 0,
    stickerPlacement: 'wrapping-paper',
    stickerSheetThemeId: 'coquette-floral-sheet',
  },
  {
    id: 'classic-flower-6',
    title: 'Garden Breeze 6',
    tagline: '6 photos wrapped in lavender paired with dual-colour white & purple gypsophila.',
    focus: 'flowers',
    bouquetSizeId: 'classic',
    photoCount: 6,
    photoArrangement: 'classic-arch',
    wrappingMaterial: 'standard-paper',
    wrappingPaperId: 'soft-lavender',
    wrappingSheetCount: 1,
    ribbonColorId: 'royal-purple',
    bowStyle: 'trailing',
    bowCount: 1,
    handleBowColorId: 'lavender',
    handleBowSize: 'small',
    gypsophilaColors: ['white', 'purple'],
    gypsophilaCoverage: 'small',
    stickerCount: 0,
    stickerPlacement: 'wrapping-paper',
    stickerSheetThemeId: 'coquette-floral-sheet',
  },
  {
    id: 'classic-sticker-6',
    title: 'Playful Collage 6',
    tagline: '6 photos with white gypsophila and 6 curated wrap stickers.',
    focus: 'stickers',
    bouquetSizeId: 'classic',
    photoCount: 6,
    photoArrangement: 'signature-fan',
    wrappingMaterial: 'standard-paper',
    wrappingPaperId: 'warm-cream',
    wrappingSheetCount: 1,
    ribbonColorId: 'teal',
    bowStyle: 'classic',
    bowCount: 1,
    handleBowColorId: 'sage',
    handleBowSize: 'small',
    gypsophilaColors: ['white'],
    gypsophilaCoverage: 'small',
    stickerCount: 6,
    stickerPlacement: 'wrapping-paper',
    stickerSheetThemeId: 'coquette-floral-sheet',
    stickerCategoryHint: 'quotes',
  },

  // === SIGNATURE TIER (₹350 – ₹500 customisation) ===
  {
    id: 'sig-balanced-9',
    title: 'Signature 9-Photo Icon',
    tagline: 'Inspired by our bestseller: 9 photos, gold-trim Korean wrap, bows, white & purple blooms & stickers.',
    focus: 'balanced',
    bouquetSizeId: 'classic',
    photoCount: 9,
    photoArrangement: 'signature-fan',
    wrappingMaterial: 'korean-plastic',
    wrappingPaperId: 'white-gold-border',
    wrappingSheetCount: 2,
    ribbonColorId: 'royal-purple',
    bowStyle: 'trailing',
    bowCount: 1,
    handleBowColorId: 'champagne',
    handleBowSize: 'large',
    gypsophilaColors: ['white', 'purple'],
    gypsophilaCoverage: 'small',
    stickerCount: 6,
    stickerPlacement: 'wrapping-paper',
    stickerSheetThemeId: 'coquette-floral-sheet',
    stickerCategoryHint: 'birthday',
  },
  {
    id: 'sig-photos-12',
    title: 'Twelve Memories Classic',
    tagline: '12 laminated prints in layered navy wrap with double satin bows.',
    focus: 'photos',
    bouquetSizeId: 'signature',
    photoCount: 12,
    photoArrangement: 'cascading-tiers',
    wrappingMaterial: 'standard-paper',
    wrappingPaperId: 'navy-blue',
    wrappingSheetCount: 2,
    ribbonColorId: 'champagne',
    bowStyle: 'double',
    bowCount: 1,
    handleBowColorId: 'electric-blue',
    handleBowSize: 'large',
    gypsophilaColors: ['white'],
    gypsophilaCoverage: 'small',
    stickerCount: 0,
    stickerPlacement: 'wrapping-paper',
    stickerSheetThemeId: 'coquette-floral-sheet',
  },
  {
    id: 'sig-flowers-9',
    title: 'Cloud of Blooms 9',
    tagline: '9 photos framed by fuller white & purple gypsophila and dual satin bows.',
    focus: 'flowers',
    bouquetSizeId: 'classic',
    photoCount: 9,
    photoArrangement: 'tight-cluster',
    wrappingMaterial: 'soft-fabric',
    wrappingPaperId: 'light-blue',
    wrappingSheetCount: 2,
    ribbonColorId: 'blue',
    bowStyle: 'trailing',
    bowCount: 2,
    handleBowColorId: 'white',
    handleBowSize: 'large',
    gypsophilaColors: ['white', 'purple'],
    gypsophilaCoverage: 'fuller',
    stickerCount: 0,
    stickerPlacement: 'wrapping-paper',
    stickerSheetThemeId: 'coquette-floral-sheet',
  },
  {
    id: 'sig-stickers-9',
    title: 'Scrapbook Lover 9',
    tagline: '9 photos plus 8 stickers (2 on wooden sticks!) and sweet white blooms.',
    focus: 'stickers',
    bouquetSizeId: 'classic',
    photoCount: 9,
    photoArrangement: 'signature-fan',
    wrappingMaterial: 'korean-plastic',
    wrappingPaperId: 'white-gold-border',
    wrappingSheetCount: 1,
    ribbonColorId: 'electric-blue',
    bowStyle: 'double',
    bowCount: 1,
    handleBowColorId: 'royal-purple',
    handleBowSize: 'large',
    gypsophilaColors: ['white'],
    gypsophilaCoverage: 'small',
    stickerCount: 8,
    stickerPlacement: 'wrapping-paper',
    stickerSheetThemeId: 'coquette-floral-sheet',
    stickerCategoryHint: 'quotes',
  },

  // === STATEMENT TIER (₹500 – ₹700+ customisation) ===
  {
    id: 'grand-balanced-12',
    title: 'Celebration Deluxe 12',
    tagline: '12 photos, layered Korean gold wrap, fuller triple-tone flowers & curated sticker pack.',
    focus: 'balanced',
    bouquetSizeId: 'signature',
    photoCount: 12,
    photoArrangement: 'cascading-tiers',
    wrappingMaterial: 'korean-plastic',
    wrappingPaperId: 'white-gold-border',
    wrappingSheetCount: 2,
    ribbonColorId: 'champagne',
    bowStyle: 'trailing',
    bowCount: 2,
    handleBowColorId: 'royal-purple',
    handleBowSize: 'large',
    gypsophilaColors: ['white', 'purple'],
    gypsophilaCoverage: 'fuller',
    stickerCount: 8,
    stickerPlacement: 'wrapping-paper',
    stickerSheetThemeId: 'coquette-floral-sheet',
    stickerCategoryHint: 'birthday',
  },
  {
    id: 'grand-photos-16',
    title: 'Storybook Grand 16',
    tagline: 'Showcase 16 cherished memories with dark royal wrap & subtle gold bows.',
    focus: 'photos',
    bouquetSizeId: 'grand',
    photoCount: 16,
    photoArrangement: 'cascading-tiers',
    wrappingMaterial: 'korean-plastic',
    wrappingPaperId: 'white-gold-border',
    wrappingSheetCount: 3,
    ribbonColorId: 'champagne',
    bowStyle: 'double',
    bowCount: 2,
    handleBowColorId: 'champagne',
    handleBowSize: 'large',
    gypsophilaColors: ['white'],
    gypsophilaCoverage: 'small',
    stickerCount: 0,
    stickerPlacement: 'wrapping-paper',
    stickerSheetThemeId: 'coquette-floral-sheet',
  },
  {
    id: 'grand-flowers-12',
    title: 'Botanical Dream 12',
    tagline: '12 photos nestled in fuller white, yellow & purple gypsophila clouds.',
    focus: 'flowers',
    bouquetSizeId: 'signature',
    photoCount: 12,
    photoArrangement: 'tight-cluster',
    wrappingMaterial: 'soft-fabric',
    wrappingPaperId: 'light-blue',
    wrappingSheetCount: 3,
    ribbonColorId: 'sage',
    bowStyle: 'trailing',
    bowCount: 2,
    handleBowColorId: 'champagne',
    handleBowSize: 'large',
    gypsophilaColors: ['white', 'yellow', 'purple'],
    gypsophilaCoverage: 'fuller',
    stickerCount: 4,
    stickerPlacement: 'around-flowers',
    stickerSheetThemeId: 'coquette-floral-sheet',
  },
  {
    id: 'grand-stickers-15',
    title: 'Ultimate Memory Showstopper',
    tagline: '15 photos, 3 layered sheets, fuller blooms, 3 bows & stick-mounted stickers!',
    focus: 'stickers',
    bouquetSizeId: 'grand',
    photoCount: 15,
    photoArrangement: 'signature-fan',
    wrappingMaterial: 'korean-plastic',
    wrappingPaperId: 'white-gold-border',
    wrappingSheetCount: 3,
    ribbonColorId: 'royal-purple',
    bowStyle: 'trailing',
    bowCount: 2,
    handleBowColorId: 'electric-blue',
    handleBowSize: 'large',
    gypsophilaColors: ['white', 'purple', 'yellow'],
    gypsophilaCoverage: 'fuller',
    stickerCount: 8,
    stickerPlacement: 'on-stick',
    stickerSheetThemeId: 'coquette-floral-sheet',
    stickerCategoryHint: 'birthday',
  },
];

function buildSamplePhotos(count: number): BouquetPhoto[] {
  return Array.from({ length: count }, (_, idx) => {
    const s = SAMPLE_PHOTOS[idx % SAMPLE_PHOTOS.length];
    return {
      id: `sample-suggest-${Date.now()}-${idx}`,
      src: s.src,
      name: s.name,
      isSample: true,
      laminated: true,
      cropX: 0,
      cropY: 0,
      zoom: 1,
      rotateOffset: 0,
      caption: NINE_SAMPLE_CAPTIONS[idx % NINE_SAMPLE_CAPTIONS.length],
      orientation: 'auto',
    };
  });
}

function buildPlacedStickers(
  count: number,
  placement: StickerPlacementType,
  hint: 'birthday' | 'quotes' | 'general' | undefined,
  config: StudioConfig
): PlacedSticker[] {
  if (count <= 0) return [];
  const all = getAllStickers(config);
  const preferred = hint
    ? all.filter((s) => s.collectionTag === hint)
    : all;
  const pool = preferred.length >= count ? preferred : [...preferred, ...all];
  const uniqueIds: string[] = [];
  for (const s of pool) {
    if (!uniqueIds.includes(s.id)) uniqueIds.push(s.id);
    if (uniqueIds.length >= count) break;
  }
  return uniqueIds.map((stickerId, idx) => {
    const slot = getNextStickerSlot(idx);
    return {
      id: `stk-sug-${idx}-${stickerId}`,
      stickerId,
      x: slot.x,
      y: slot.y,
      scale: slot.scale,
      rotate: slot.rotate,
      placement,
      pricingKind: 'individual' as const,
    };
  });
}

const BADGE_BY_FOCUS: Record<BudgetPreference, string> = {
  balanced: 'Best Match',
  photos: 'Photo-Packed',
  flowers: 'Flower-Forward',
  stickers: 'Cute & Sticker-Rich',
};

export function generateBudgetSuggestions(
  config: StudioConfig,
  minBudget: number,
  maxBudget: number,
  preference: BudgetPreference
): BudgetSuggestionCard[] {
  const allWraps = getAllWrappings(config);
  const validSizeIds = new Set(config.bouquetSizes.map((s) => s.id));
  const fallbackSizeId = config.bouquetSizes[0]?.id ?? 'classic';

  const evaluated: BudgetSuggestionCard[] = BLUEPRINTS.map((bp) => {
    const sizeId = validSizeIds.has(bp.bouquetSizeId)
      ? bp.bouquetSizeId
      : fallbackSizeId;
    const sizeObj = getSelectedBouquetSize(config, sizeId);
    const wrapObj =
      allWraps.find((w) => w.id === bp.wrappingPaperId) ??
      allWraps.find((w) => w.id === 'warm-cream') ??
      allWraps[0];

    const placedStickers = buildPlacedStickers(
      bp.stickerCount,
      bp.stickerPlacement,
      bp.stickerCategoryHint,
      config
    );

    const designPatch: BudgetSuggestionCard['designPatch'] = {
      bouquetSizeId: sizeId,
      targetPhotoSlots: bp.photoCount,
      photoArrangement: bp.photoArrangement,
      wrappingMaterial: bp.wrappingMaterial,
      wrappingPaperId: wrapObj?.id ?? null,
      wrappingSheetCount: bp.wrappingSheetCount,
      ribbonColorId: bp.ribbonColorId,
      bowStyle: bp.bowStyle,
      bowCount: bp.ribbonColorId ? bp.bowCount : 0,
      handleBowColorId: bp.handleBowColorId,
      handleBowSize: bp.handleBowSize,
      gypsophilaColors: bp.gypsophilaColors,
      gypsophilaCoverage: bp.gypsophilaCoverage,
      stickerSheetCount: 0,
      stickerSheetThemeId: bp.stickerSheetThemeId,
      placedStickers,
    };

    const probeDesign: BouquetDesignState = {
      ...designPatch,
      photos: Array.from({ length: bp.photoCount }, (_, idx) => ({
        id: `probe-${idx}`,
        src: '',
        name: `Photo ${idx + 1}`,
        isSample: true,
        laminated: true,
        cropX: 0,
        cropY: 0,
        zoom: 1,
        caption: '',
      })),
      customBasePrice: null,
      personalMessage: '',
      messageFrom: '',
      budgetLimit: maxBudget,
    };

    const breakdown = calculatePriceBreakdown(probeDesign, config);
    const usesBasePrice = breakdown.finalTotal !== null;
    const trackedTotal =
      breakdown.finalTotal !== null
        ? breakdown.finalTotal
        : breakdown.customizationTotal;
    const fitsBudget = trackedTotal <= maxBudget;
    const overBy = Math.max(0, trackedTotal - maxBudget);

    const matLabel =
      WRAPPING_MATERIALS.find((m) => m.id === bp.wrappingMaterial)?.shortLabel ??
      'Paper';
    const topRib = RIBBON_COLORS.find((r) => r.id === bp.ribbonColorId);
    const handleRib = RIBBON_COLORS.find((r) => r.id === bp.handleBowColorId);

    const bowParts = [
      topRib && bp.bowCount > 0 ? `${bp.bowCount}× ${topRib.name} top bow` : null,
      handleRib
        ? `${bp.handleBowSize === 'large' ? 'Large' : 'Small'} ${handleRib.name} handle bow`
        : null,
    ].filter(Boolean);

    const gypNames = bp.gypsophilaColors.map(
      (cid) =>
        GYPSOPHILA_COLORS.find((g) => g.id === cid)?.name.replace(
          ' Gypsophila',
          ''
        ) ?? cid
    );

    const stickerSummary =
      bp.stickerCount > 0
        ? `${bp.stickerCount} stickers (${breakdown.requiredStickerSheets} sheet${
            breakdown.requiredStickerSheets === 1 ? '' : 's'
          }${bp.stickerPlacement === 'on-stick' ? ', on sticks' : ', on wrap/flowers'})`
        : 'None';

    return {
      id: bp.id,
      title: bp.title,
      badge: BADGE_BY_FOCUS[bp.focus],
      tagline: bp.tagline,
      focus: bp.focus,
      bouquetSizeName: sizeObj.name,
      photoCount: bp.photoCount,
      wrappingSummary: wrapObj
        ? `${wrapObj.name} · ${matLabel} × ${bp.wrappingSheetCount}`
        : 'No wrapping',
      bowSummary: bowParts.length > 0 ? bowParts.join(' + ') : 'No bows',
      flowerSummary:
        gypNames.length > 0
          ? `${gypNames.join(', ')} (${bp.gypsophilaCoverage})`
          : 'No flowers',
      stickerSummary,
      breakdown,
      trackedTotal,
      usesBasePrice,
      fitsBudget,
      overBy,
      designPatch,
      samplePhotoCount: bp.photoCount,
    };
  });

  // Sort: prefer items inside budget, then matching focus, then closest to target range midpoint
  const midpoint = (minBudget + maxBudget) / 2;
  const inBudget = evaluated.filter((c) => c.fitsBudget);

  const score = (c: BudgetSuggestionCard) => {
    const focusBonus = c.focus === preference ? 45 : 0;
    const inRangeBonus = c.trackedTotal >= minBudget && c.trackedTotal <= maxBudget ? 30 : 0;
    const proximityPenalty = Math.abs(c.trackedTotal - midpoint) * 0.25;
    return focusBonus + inRangeBonus - proximityPenalty;
  };

  if (inBudget.length >= 3) {
    const sorted = [...inBudget].sort((a, b) => score(b) - score(a));
    // Ensure variety: pick top match for chosen preference first, then distinct focuses
    const chosen: BudgetSuggestionCard[] = [];
    const prefPick = sorted.find((c) => c.focus === preference);
    if (prefPick) chosen.push(prefPick);

    for (const c of sorted) {
      if (chosen.length >= 3) break;
      if (chosen.some((x) => x.id === c.id)) continue;
      if (chosen.length < 3 && !chosen.some((x) => x.focus === c.focus)) {
        chosen.push(c);
      }
    }
    for (const c of sorted) {
      if (chosen.length >= 3) break;
      if (!chosen.some((x) => x.id === c.id)) chosen.push(c);
    }
    return chosen.map((c, idx) => ({
      ...c,
      badge: idx === 0 ? 'Best Match' : BADGE_BY_FOCUS[c.focus],
    }));
  }

  // Fallback for very low custom budgets: return closest affordable options
  const byPrice = [...evaluated].sort((a, b) => {
    if (a.fitsBudget !== b.fitsBudget) return a.fitsBudget ? -1 : 1;
    return Math.abs(a.trackedTotal - maxBudget) - Math.abs(b.trackedTotal - maxBudget);
  });
  return byPrice.slice(0, 3).map((c, idx) => ({
    ...c,
    badge: c.fitsBudget
      ? idx === 0
        ? 'Best Match'
        : BADGE_BY_FOCUS[c.focus]
      : 'Closest Option',
  }));
}

export function applySuggestionToDesign(
  prev: BouquetDesignState,
  suggestion: BudgetSuggestionCard,
  budgetLimit: number
): BouquetDesignState {
  const hasRealUserPhotos = prev.photos.some((p) => !p.isSample);
  const nextPhotos = hasRealUserPhotos
    ? prev.photos
    : buildSamplePhotos(suggestion.samplePhotoCount);

  return {
    ...prev,
    ...suggestion.designPatch,
    targetPhotoSlots: hasRealUserPhotos
      ? Math.max(prev.photos.length, suggestion.samplePhotoCount)
      : suggestion.samplePhotoCount,
    photos: nextPhotos,
    budgetLimit,
  };
}
