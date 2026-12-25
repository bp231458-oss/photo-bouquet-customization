import {
  BOW_STYLES,
  GYPSOPHILA_COLORS,
  PHOTO_ARRANGEMENTS,
  RIBBON_COLORS,
  STICKER_SHEET_THEMES,
  WRAPPING_MATERIALS,
  getAllStickers,
  getAllWrappings,
  getWrappingPrice,
} from '../data/studioCatalog';
import type {
  BouquetDesignState,
  BouquetProductionCosts,
  BouquetSizeOption,
  PriceBreakdown,
  StudioConfig,
} from '../types/bouquet';

export function getSelectedBouquetSize(
  config: StudioConfig,
  bouquetSizeId: string
): BouquetSizeOption {
  return (
    config.bouquetSizes.find((s) => s.id === bouquetSizeId) ??
    config.bouquetSizes[0]
  );
}

/** Internal owner-only production cost calculator (never shown to customers). */
export function calculateOwnerProductionCost(costs?: BouquetProductionCosts): number {
  if (!costs) return 0;
  const ribbonTotal =
    Math.max(0, costs.roseCount) *
    Math.max(0, costs.ribbonPerRoseMeters) *
    Math.max(0, costs.ribbonCostPerMeter);
  const subtotal =
    ribbonTotal +
    Math.max(0, costs.greenStemsCost) +
    Math.max(0, costs.glueCost) +
    Math.max(0, costs.tapeOtherCost) +
    Math.max(0, costs.baseWrappingCost) +
    Math.max(0, costs.labourContribution);
  const wastage = (subtotal * Math.max(0, costs.wastagePercent)) / 100;
  return Math.round(subtotal + wastage);
}

export function calculatePriceBreakdown(
  design: BouquetDesignState,
  config: StudioConfig
): PriceBreakdown {
  const { pricing } = config;
  const selectedSize = getSelectedBouquetSize(config, design.bouquetSizeId);

  // 1. PHOTO PRINTING + LAMINATION (automatic: glossy sheet ₹40 per 9 + ₹20/photo for lamination & wooden stick)
  const photoCount = design.photos.length;
  const photoPrintSets =
    photoCount === 0 ? 0 : Math.ceil(photoCount / Math.max(1, pricing.photoPrintSetSize));
  const photoSheetTotal = photoPrintSets * pricing.photoPrintSetPrice;
  const photoLaminationAndStickTotal =
    photoCount * pricing.photoLaminationAndStickPerPhoto;
  const photoPrintingAndLaminationCost =
    photoSheetTotal + photoLaminationAndStickTotal;

  // 2. WRAPPING PAPER (per-wrapping owner-configured price + material surcharge when using default solid)
  const wrappingSelected = Boolean(design.wrappingPaperId);
  const wrappingSheetCount = wrappingSelected
    ? Math.max(1, design.wrappingSheetCount || 1)
    : 0;
  let wrappingUnitPrice: number | null = 0;
  if (wrappingSelected) {
    const baseWrapPrice = getWrappingPrice(design.wrappingPaperId, config);
    if (baseWrapPrice === null) {
      wrappingUnitPrice = null;
    } else {
      const wrapObj = getAllWrappings(config).find(
        (w) => w.id === design.wrappingPaperId
      );
      const effectiveDefaultMat = wrapObj?.defaultMaterial ?? 'standard-paper';
      const isDefaultMat = effectiveDefaultMat === design.wrappingMaterial;
      const surcharge = isDefaultMat
        ? 0
        : pricing.wrappingMaterialSurcharges?.[design.wrappingMaterial] ?? 0;
      wrappingUnitPrice = Math.max(0, baseWrapPrice + surcharge);
    }
  }
  const wrappingPriceUnconfigured = wrappingSelected && wrappingUnitPrice === null;
  const wrappingPaperCost =
    wrappingSelected && wrappingUnitPrice !== null
      ? wrappingUnitPrice * wrappingSheetCount
      : wrappingSelected
      ? null
      : 0;

  // 3. DECORATIVE TOP BOW (independent from handle satin bow)
  const decorativeTopBowCount =
    design.ribbonColorId && design.bowCount > 0 ? design.bowCount : 0;
  const topBowUnit = pricing.decorativeTopBow ?? pricing.ribbonBow;
  const decorativeTopBowCost = decorativeTopBowCount * topBowUnit;

  // 4. HANDLE SATIN BOW (independent, optional: Small ₹10, Large ₹15)
  const handleBowSelected = Boolean(design.handleBowColorId);
  const handleBowCost = handleBowSelected
    ? design.handleBowSize === 'large'
      ? pricing.handleBowLarge
      : pricing.handleBowSmall
    : 0;

  // 5. GYPSOPHILA / BABY'S BREATH (multi-colour checkboxes + coverage + cost-floor guard!)
  const uniqueGypColors = Array.from(new Set(design.gypsophilaColors));
  const gypsophilaColorCount = uniqueGypColors.length;
  const gypsophilaSelected = gypsophilaColorCount > 0;
  let gypsophilaCost = 0;
  let gypsophilaAllocatedCost = 0;

  if (gypsophilaSelected) {
    const smallPrice =
      pricing.gypsophilaOneColorSmall +
      Math.max(0, gypsophilaColorCount - 1) * pricing.gypsophilaExtraColorSmall;
    const fullerAdder =
      design.gypsophilaCoverage === 'fuller'
        ? gypsophilaColorCount * pricing.gypsophilaFullerExtraPerColor
        : 0;
    const rawCustomerPrice = smallPrice + fullerAdder;

    const fraction =
      design.gypsophilaCoverage === 'fuller'
        ? pricing.gypsophilaFullerAllocationFraction
        : pricing.gypsophilaSmallAllocationFraction;
    gypsophilaAllocatedCost = Math.ceil(
      gypsophilaColorCount * pricing.gypsophilaBunchCost * fraction
    );
    // Guarantee selling price never drops below allocated material cost
    gypsophilaCost = Math.max(rawCustomerPrice, gypsophilaAllocatedCost);
  }

  // 6. STICKER CUSTOMISATION (Option A: printed sticker sheets ₹40/sheet, ₹10 ONLY per wooden stick!)
  const activeCustomCutouts = design.placedStickers.filter(
    (s) => !s.fromSheet && s.pricingKind === 'custom-cutout'
  );
  const sheetPrintedStickers = design.placedStickers.filter(
    (s) => !s.fromSheet && s.pricingKind !== 'custom-cutout'
  );

  const perSheet = Math.max(1, pricing.stickersPerSheet || 8);
  const sheetsNeededForPlaced =
    sheetPrintedStickers.length === 0
      ? 0
      : Math.ceil(sheetPrintedStickers.length / perSheet);
  const requiredStickerSheets = Math.max(
    design.stickerSheetCount || 0,
    sheetsNeededForPlaced
  );
  const stickerSheetCost = requiredStickerSheets * pricing.stickerSheet;

  // Wooden stick charge: ONLY for stickers placed 'on-stick' (never on wrapping paper or around flowers!)
  const stickerWoodStickCount = design.placedStickers.filter(
    (s) => !s.fromSheet && s.placement === 'on-stick'
  ).length;
  const stickerWoodStickCost =
    stickerWoodStickCount * pricing.stickerWoodStickPrice;

  // Optional separate custom cut-out pricing if owner uses it
  const customCutoutStickerCount = activeCustomCutouts.length;
  const cc = pricing.customCutoutSticker;
  const customCutoutUnitPrice = cc?.sellingPricePerSticker ?? null;
  let customCutoutStickerCost: number | null = 0;
  let customCutoutDiscountApplied = 0;
  const customCutoutPriceUnconfigured =
    customCutoutStickerCount > 0 && customCutoutUnitPrice === null;

  if (customCutoutStickerCount > 0 && customCutoutUnitPrice !== null) {
    const subtotal = customCutoutStickerCount * customCutoutUnitPrice;
    if (
      cc.discountMinQty !== null &&
      cc.discountPercent !== null &&
      cc.discountPercent > 0 &&
      customCutoutStickerCount >= cc.discountMinQty
    ) {
      customCutoutDiscountApplied = Math.round(
        (subtotal * cc.discountPercent) / 100
      );
    }
    customCutoutStickerCost = Math.max(0, subtotal - customCutoutDiscountApplied);
  } else if (customCutoutStickerCount > 0) {
    customCutoutStickerCost = null;
  }

  const stickersTotalCost =
    stickerSheetCost + stickerWoodStickCost + (customCutoutStickerCost ?? 0);

  const customizationTotal =
    photoPrintingAndLaminationCost +
    (wrappingPaperCost ?? 0) +
    decorativeTopBowCost +
    handleBowCost +
    gypsophilaCost +
    stickersTotalCost;

  const effectiveBasePrice =
    design.customBasePrice !== null
      ? design.customBasePrice
      : selectedSize.basePrice;

  const hasUnconfiguredPrices =
    wrappingPriceUnconfigured || customCutoutPriceUnconfigured;

  const finalTotal =
    effectiveBasePrice !== null ? effectiveBasePrice + customizationTotal : null;

  return {
    basePrice: effectiveBasePrice,
    photoCount,
    photoPrintSets,
    photoSheetTotal,
    photoLaminationAndStickTotal,
    photoPrintingAndLaminationCost,
    photoPrintingCost: photoPrintingAndLaminationCost,
    laminatedCount: photoCount,
    laminationCost: 0,
    wrappingSelected,
    wrappingSheetCount,
    wrappingUnitPrice,
    wrappingPaperCost,
    wrappingPriceUnconfigured,
    decorativeTopBowCount,
    decorativeTopBowCost,
    ribbonBowCost: decorativeTopBowCost,
    handleBowSelected,
    handleBowCost,
    gypsophilaSelected,
    gypsophilaColorCount,
    gypsophilaCost,
    gypsophilaAllocatedCost,
    requiredStickerSheets,
    stickerSheetCost,
    stickerWoodStickCount,
    stickerWoodStickCost,
    customCutoutStickerCount,
    customCutoutUnitPrice,
    customCutoutDiscountApplied,
    customCutoutStickerCost,
    customCutoutPriceUnconfigured,
    stickersTotalCost,
    customizationTotal,
    finalTotal,
    hasUnconfiguredPrices,
  };
}

export function formatCurrency(amount: number, symbol = '₹'): string {
  return `${symbol}${amount.toLocaleString('en-IN')}`;
}

export function buildOrderInquiryMessage(
  design: BouquetDesignState,
  config: StudioConfig,
  breakdown: PriceBreakdown
): string {
  const sym = config.currencySymbol;
  const size = getSelectedBouquetSize(config, design.bouquetSizeId);
  const allWraps = getAllWrappings(config);
  const allStickers = getAllStickers(config);
  const wrap = allWraps.find((w) => w.id === design.wrappingPaperId);
  const material = WRAPPING_MATERIALS.find(
    (m) => m.id === design.wrappingMaterial
  );
  const arrangement = PHOTO_ARRANGEMENTS.find(
    (a) => a.id === design.photoArrangement
  );
  const topRibbon = RIBBON_COLORS.find((r) => r.id === design.ribbonColorId);
  const bowStyle = BOW_STYLES.find((b) => b.id === design.bowStyle);
  const handleRibbon = RIBBON_COLORS.find(
    (r) => r.id === design.handleBowColorId
  );
  const sheetTheme = STICKER_SHEET_THEMES.find(
    (t) => t.id === design.stickerSheetThemeId
  );

  const gypNames = design.gypsophilaColors.map(
    (cid) => GYPSOPHILA_COLORS.find((g) => g.id === cid)?.name ?? cid
  );

  const userStickers = design.placedStickers.filter((s) => !s.fromSheet);
  const stickerCounts: Record<string, number> = {};
  for (const s of userStickers) {
    const item = allStickers.find((m) => m.id === s.stickerId);
    const label = item ? item.name : s.stickerId;
    const placeTag =
      s.placement === 'on-stick'
        ? ' [On Stick]'
        : s.placement === 'around-flowers'
        ? ' [Around Flowers]'
        : ' [On Wrap]';
    stickerCounts[`${label}${placeTag}`] =
      (stickerCounts[`${label}${placeTag}`] || 0) + 1;
  }
  const stickerDetailText = Object.entries(stickerCounts)
    .map(([name, qty]) => `${qty}× ${name}`)
    .join(', ');

  const lines: string[] = [
    `Hello ${config.businessName}! I designed a custom photo bouquet in your Virtual Bouquet Designer and would love to inquire about ordering it:`,
    '',
    `BOUQUET DESIGN`,
    `• Bouquet Size: ${size.name} (${size.recommendedRange})`,
    `• Photographs: ${breakdown.photoCount} photo${breakdown.photoCount === 1 ? '' : 's'} (Auto-includes glossy printing, lamination & wooden sticks)`,
    `• Photo Arrangement: ${arrangement?.name ?? 'Signature Fan'}`,
    `• Wrapping Material: ${wrap ? material?.name ?? 'Standard Paper' : 'Not selected'}`,
    `• Wrapping Design & Colour: ${
      wrap
        ? `${wrap.name} (${wrap.category}) × ${breakdown.wrappingSheetCount} sheet${breakdown.wrappingSheetCount === 1 ? '' : 's'}`
        : 'Not selected'
    }`,
    `• Decorative Top Bow: ${
      topRibbon && design.bowCount > 0
        ? `${design.bowCount}× ${topRibbon.name} (${bowStyle?.name ?? 'Classic'})`
        : 'None'
    }`,
    `• Handle Satin Bow: ${
      handleRibbon
        ? `${design.handleBowSize === 'large' ? 'Large' : 'Small'} ${handleRibbon.name}`
        : 'None'
    }`,
    `• Gypsophila: ${
      gypNames.length > 0
        ? `${gypNames.join(', ')} (${design.gypsophilaCoverage === 'fuller' ? 'Fuller coverage' : 'Small amount'})`
        : 'None'
    }`,
    `• Stickers: ${
      breakdown.requiredStickerSheets > 0 || userStickers.length > 0
        ? [
            breakdown.requiredStickerSheets > 0
              ? `${breakdown.requiredStickerSheets} printed sheet${breakdown.requiredStickerSheets === 1 ? '' : 's'} (${sheetTheme?.name ?? 'Custom mix'})`
              : null,
            userStickers.length > 0 ? stickerDetailText : null,
            breakdown.stickerWoodStickCount > 0
              ? `${breakdown.stickerWoodStickCount} wooden sticker stick${breakdown.stickerWoodStickCount === 1 ? '' : 's'}`
              : null,
          ]
            .filter(Boolean)
            .join(' · ')
        : 'None'
    }`,
    `• Personal Message Card: ${
      design.personalMessage.trim()
        ? `"${design.personalMessage.trim()}"${design.messageFrom.trim() ? ` — ${design.messageFrom.trim()}` : ''}`
        : 'None'
    }`,
    '',
    `ESTIMATED PRICE BREAKDOWN`,
    `• Base Bouquet: ${
      breakdown.basePrice !== null
        ? formatCurrency(breakdown.basePrice, sym)
        : 'To be confirmed by Forever in Bloom'
    }`,
    `• Photo Printing + Lamination (${breakdown.photoCount} photo${breakdown.photoCount === 1 ? '' : 's'}, ${breakdown.photoPrintSets} sheet${breakdown.photoPrintSets === 1 ? '' : 's'} + sticks): ${formatCurrency(breakdown.photoPrintingAndLaminationCost, sym)}`,
    `• Wrapping: ${
      breakdown.wrappingPriceUnconfigured
        ? 'To be confirmed by Forever in Bloom'
        : formatCurrency(breakdown.wrappingPaperCost ?? 0, sym)
    }`,
    `• Decorative Top Bow: ${formatCurrency(breakdown.decorativeTopBowCost, sym)}`,
    `• Handle Satin Bow: ${formatCurrency(breakdown.handleBowCost, sym)}`,
    `• Gypsophila: ${formatCurrency(breakdown.gypsophilaCost, sym)}`,
    `• Sticker Printing Sheets (${breakdown.requiredStickerSheets}): ${formatCurrency(breakdown.stickerSheetCost, sym)}`,
    `• Wooden Sticker Sticks (${breakdown.stickerWoodStickCount}): ${formatCurrency(breakdown.stickerWoodStickCost, sym)}`,
    ...(breakdown.customCutoutStickerCount > 0
      ? [
          `• Custom Cut-Out Stickers (${breakdown.customCutoutStickerCount}): ${
            breakdown.customCutoutStickerCost !== null
              ? formatCurrency(breakdown.customCutoutStickerCost, sym)
              : 'To be confirmed by Forever in Bloom'
          }`,
        ]
      : []),
    `• Customization Subtotal: ${formatCurrency(breakdown.customizationTotal, sym)}${
      breakdown.hasUnconfiguredPrices ? ' (+ items to confirm)' : ''
    }`,
    `• Estimated Total: ${
      breakdown.finalTotal !== null
        ? `${formatCurrency(breakdown.finalTotal, sym)}${
            breakdown.hasUnconfiguredPrices ? ' (+ items to confirm)' : ''
          }`
        : `Base Bouquet + ${formatCurrency(breakdown.customizationTotal, sym)}${
            breakdown.hasUnconfiguredPrices ? ' (+ items to confirm)' : ''
          }`
    }`,
    '',
    `Note: This is an order inquiry — not an automatic confirmation. I will share my photos once you confirm availability and final details.`,
  ];

  return lines.join('\n');
}
