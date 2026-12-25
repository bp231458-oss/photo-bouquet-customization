import { HeartHandshake, Sparkles, Wallet } from 'lucide-react';
import {
  BOW_STYLES,
  GYPSOPHILA_COLORS,
  RIBBON_COLORS,
  WRAPPING_MATERIALS,
  getAllWrappings,
} from '../data/studioCatalog';
import type {
  BouquetDesignState,
  PriceBreakdown,
  StudioConfig,
} from '../types/bouquet';
import { formatCurrency, getSelectedBouquetSize } from '../utils/pricing';

interface PriceCalculatorPanelProps {
  design: BouquetDesignState;
  config: StudioConfig;
  breakdown: PriceBreakdown;
  onBudgetChange: (limit: number | null) => void;
  onBasePriceChange: (price: number | null) => void;
  onOpenBudgetSuggester?: () => void;
  compact?: boolean;
}

export function PriceCalculatorPanel({
  design,
  config,
  breakdown,
  onBudgetChange,
  onBasePriceChange,
  onOpenBudgetSuggester,
  compact = false,
}: PriceCalculatorPanelProps) {
  const sym = config.currencySymbol;
  const p = config.pricing;
  const selectedSize = getSelectedBouquetSize(config, design.bouquetSizeId);
  const allWraps = getAllWrappings(config);
  const selectedWrap = allWraps.find((w) => w.id === design.wrappingPaperId);
  const selectedMaterial = WRAPPING_MATERIALS.find(
    (m) => m.id === design.wrappingMaterial
  );
  const selectedTopRibbon = RIBBON_COLORS.find(
    (r) => r.id === design.ribbonColorId
  );
  const selectedBowStyle = BOW_STYLES.find((b) => b.id === design.bowStyle);
  const selectedHandleRibbon = RIBBON_COLORS.find(
    (r) => r.id === design.handleBowColorId
  );

  const gypLabelList = design.gypsophilaColors.map(
    (cid) => GYPSOPHILA_COLORS.find((g) => g.id === cid)?.id ?? cid
  );

  const trackedSpend =
    breakdown.finalTotal !== null
      ? breakdown.finalTotal
      : breakdown.customizationTotal;

  const hasBudget = design.budgetLimit !== null && design.budgetLimit > 0;
  const isOverBudget = hasBudget && trackedSpend > (design.budgetLimit ?? 0);
  const budgetPct = hasBudget
    ? Math.min(100, Math.round((trackedSpend / (design.budgetLimit ?? 1)) * 100))
    : 0;

  return (
    <div className="bg-[#FFFFFF] rounded-3xl border-2 border-[#14532D]/20 overflow-hidden game-card-shadow">
      {/* Bold Header Banner */}
      <div className="px-5 py-3.5 bg-[#14532D] text-white flex items-center justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#DCFCE7]">
            Live Price Calculator
          </p>
          <p className="font-editorial text-lg font-bold leading-snug">
            See every detail before you order
          </p>
        </div>
        <span className="text-right font-extrabold text-xl tabular-nums text-[#DCFCE7] shrink-0">
          {breakdown.finalTotal !== null
            ? formatCurrency(breakdown.finalTotal, sym)
            : formatCurrency(breakdown.customizationTotal, sym)}
          {breakdown.hasUnconfiguredPrices ? '*' : ''}
        </span>
      </div>

      <div className={compact ? 'p-4 space-y-4' : 'p-5 space-y-5'}>
        {/* Budget Tracker */}
        <div className="p-3.5 rounded-2xl bg-[#FBF9F4] border-2 border-[#D6D3C4] space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="customer-budget-input"
              className="text-xs font-bold text-[#0F172A] inline-flex items-center gap-1.5"
            >
              <Wallet className="w-3.5 h-3.5 text-[#14532D]" aria-hidden="true" />
              Your Preferred Budget (Optional)
            </label>
            {hasBudget && (
              <button
                type="button"
                onClick={() => onBudgetChange(null)}
                className="text-xs font-semibold text-[#14532D] hover:underline cursor-pointer"
              >
                Clear
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-bold text-[#475569]">
                {sym}
              </span>
              <input
                id="customer-budget-input"
                type="number"
                min={0}
                step={20}
                inputMode="numeric"
                value={design.budgetLimit ?? ''}
                onChange={(e) => {
                  const val = e.target.value.trim();
                  if (val === '') onBudgetChange(null);
                  else {
                    const num = Math.max(0, parseInt(val, 10));
                    onBudgetChange(Number.isNaN(num) ? null : num);
                  }
                }}
                placeholder="Enter budget"
                className="w-full min-h-[40px] pl-7 pr-3 py-1.5 rounded-xl bg-[#FFFFFF] border-2 border-[#D6D3C4] text-sm font-semibold text-[#0F172A] tabular-nums placeholder:text-[#94A3B8] focus:outline-none focus:border-[#1E3A8A]"
              />
            </div>
            <div className="flex items-center gap-1 shrink-0">
              {[250, 400, 600].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => onBudgetChange(preset)}
                  className={`min-h-[40px] px-2.5 rounded-xl text-xs font-bold tabular-nums transition-colors cursor-pointer ${
                    design.budgetLimit === preset
                      ? 'bg-[#1E3A8A] text-white'
                      : 'bg-[#FFFFFF] border-2 border-[#D6D3C4] text-[#334155] hover:border-[#1E3A8A]'
                  }`}
                >
                  {sym}
                  {preset}
                </button>
              ))}
            </div>
          </div>

          {hasBudget && (
            <div className="space-y-1.5 pt-1">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#475569] font-medium">
                  {breakdown.basePrice !== null
                    ? 'Current bouquet total'
                    : 'Current customization'}
                </span>
                <span
                  className={`font-bold tabular-nums ${
                    isOverBudget ? 'text-[#B45309]' : 'text-[#14532D]'
                  }`}
                >
                  {formatCurrency(trackedSpend, sym)} /{' '}
                  {formatCurrency(design.budgetLimit ?? 0, sym)}
                </span>
              </div>
              <div className="w-full h-2.5 rounded-full bg-[#D6D3C4] overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-200 ${
                    isOverBudget ? 'bg-[#D97706]' : 'bg-[#14532D]'
                  }`}
                  style={{ width: `${budgetPct}%` }}
                />
              </div>
              {isOverBudget ? (
                <div
                  className="mt-2 p-2.5 rounded-xl bg-[#FFF7ED] border-2 border-[#FDBA74] flex items-start gap-2 text-xs text-[#9A3412] font-medium"
                  role="status"
                >
                  <HeartHandshake className="w-4 h-4 shrink-0 mt-0.5 text-[#D97706]" />
                  <span>
                    Your creativity is awesome! Try adjusting a few add-ons to
                    stay within your budget.
                  </span>
                </div>
              ) : (
                <p className="text-xs font-semibold text-[#166534]">
                  {formatCurrency((design.budgetLimit ?? 0) - trackedSpend, sym)}{' '}
                  left to play with!
                </p>
              )}
            </div>
          )}

          {onOpenBudgetSuggester && (
            <button
              type="button"
              onClick={onOpenBudgetSuggester}
              className="w-full min-h-[38px] px-3 py-1.5 rounded-xl bg-[#EDE9FE] border border-[#DDD6FE] text-[#5B21B6] text-xs font-bold hover:bg-[#DDD6FE]/70 transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Suggest Bouquet Combos for My Budget</span>
            </button>
          )}
        </div>

        {/* Base Bouquet Price (Strictly Separate, Never Invented) */}
        <div className="pb-3.5 border-b-2 border-[#F1EAE0]">
          <div className="flex items-center justify-between gap-3 mb-2">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wide text-[#5B21B6]">
                Base Bouquet (Separate)
              </p>
              <p className="text-sm font-bold text-[#0F172A]">
                {selectedSize.name}
              </p>
            </div>
            <div className="text-right">
              {breakdown.basePrice !== null ? (
                <p className="text-base font-extrabold text-[#0F172A] tabular-nums">
                  {formatCurrency(breakdown.basePrice, sym)}
                </p>
              ) : (
                <p className="text-xs font-bold text-[#1E3A8A]">
                  Confirmed on inquiry
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <label
              htmlFor="editable-base-price"
              className="text-xs font-medium text-[#475569] whitespace-nowrap"
            >
              Custom base ({sym}):
            </label>
            <input
              id="editable-base-price"
              type="number"
              min={0}
              step={10}
              inputMode="numeric"
              value={
                design.customBasePrice !== null
                  ? design.customBasePrice
                  : selectedSize.basePrice !== null
                  ? selectedSize.basePrice
                  : ''
              }
              onChange={(e) => {
                const raw = e.target.value.trim();
                if (raw === '') onBasePriceChange(null);
                else {
                  const val = Math.max(0, parseInt(raw, 10));
                  onBasePriceChange(Number.isNaN(val) ? null : val);
                }
              }}
              placeholder="Not set yet (optional)"
              className="flex-1 min-h-[38px] px-3 py-1 rounded-lg bg-[#FBF9F4] border-2 border-[#D6D3C4] text-xs sm:text-sm font-semibold text-[#0F172A] tabular-nums placeholder:text-[#94A3B8] focus:outline-none focus:border-[#14532D]"
            />
            {design.customBasePrice !== null && (
              <button
                type="button"
                onClick={() => onBasePriceChange(null)}
                className="text-xs font-bold text-[#14532D] hover:underline cursor-pointer"
              >
                Reset
              </button>
            )}
          </div>
        </div>

        {/* Itemized Breakdown */}
        <div className="space-y-2.5 text-sm">
          <p className="text-[11px] font-bold uppercase tracking-wide text-[#14532D]">
            Itemised Breakdown
          </p>

          {/* 1. PHOTO PRINTING + LAMINATION (Auto-includes glossy print, lamination & wooden stick!) */}
          <div className="flex items-baseline justify-between gap-3">
            <div className="min-w-0">
              <span className="font-bold text-[#0F172A]">
                PHOTO PRINTING + LAMINATION
              </span>
              <span className="block text-xs text-[#475569]">
                {breakdown.photoCount === 0
                  ? 'No photographs added yet'
                  : `${breakdown.photoCount} photo${breakdown.photoCount === 1 ? '' : 's'} · ${breakdown.photoPrintSets} sheet${breakdown.photoPrintSets === 1 ? '' : 's'} + lamination & sticks included`}
              </span>
            </div>
            <span className="font-bold text-[#0F172A] tabular-nums shrink-0">
              {formatCurrency(breakdown.photoPrintingAndLaminationCost, sym)}
            </span>
          </div>

          {/* 2. Wrapping */}
          <div className="flex items-baseline justify-between gap-3">
            <div className="min-w-0">
              <span className="font-semibold text-[#0F172A]">Wrapping</span>
              <span className="block text-xs text-[#475569]">
                {selectedWrap
                  ? `${selectedWrap.name} · ${selectedMaterial?.shortLabel ?? 'Paper'} × ${breakdown.wrappingSheetCount}`
                  : 'Not selected'}
              </span>
            </div>
            <span className="font-bold text-[#0F172A] tabular-nums shrink-0">
              {breakdown.wrappingPriceUnconfigured ? (
                <span className="text-xs text-[#1E3A8A]">Confirm</span>
              ) : (
                formatCurrency(breakdown.wrappingPaperCost ?? 0, sym)
              )}
            </span>
          </div>

          {/* 3. Decorative Top Bow */}
          <div className="flex items-baseline justify-between gap-3">
            <div className="min-w-0">
              <span className="font-semibold text-[#0F172A]">
                Decorative Top Bow
              </span>
              <span className="block text-xs text-[#475569]">
                {selectedTopRibbon && design.bowCount > 0
                  ? `${design.bowCount}× ${selectedTopRibbon.name} (${selectedBowStyle?.name})`
                  : 'Not selected'}
              </span>
            </div>
            <span className="font-bold text-[#0F172A] tabular-nums shrink-0">
              {formatCurrency(breakdown.decorativeTopBowCost, sym)}
            </span>
          </div>

          {/* 4. Handle Satin Bow */}
          <div className="flex items-baseline justify-between gap-3">
            <div className="min-w-0">
              <span className="font-semibold text-[#0F172A]">
                Handle Satin Bow
              </span>
              <span className="block text-xs text-[#475569]">
                {selectedHandleRibbon
                  ? `${design.handleBowSize === 'large' ? 'Large' : 'Small'} · ${selectedHandleRibbon.name}`
                  : 'Not selected'}
              </span>
            </div>
            <span className="font-bold text-[#0F172A] tabular-nums shrink-0">
              {formatCurrency(breakdown.handleBowCost, sym)}
            </span>
          </div>

          {/* 5. Gypsophila */}
          <div className="flex items-baseline justify-between gap-3">
            <div className="min-w-0">
              <span className="font-semibold text-[#0F172A]">Gypsophila</span>
              <span className="block text-xs text-[#475569] capitalize">
                {gypLabelList.length > 0
                  ? `${gypLabelList.join(', ')} (${design.gypsophilaCoverage === 'fuller' ? 'fuller' : 'small'})`
                  : 'Not selected'}
              </span>
            </div>
            <span className="font-bold text-[#0F172A] tabular-nums shrink-0">
              {formatCurrency(breakdown.gypsophilaCost, sym)}
            </span>
          </div>

          {/* 6. Sticker Printing Sheets */}
          <div className="flex items-baseline justify-between gap-3">
            <div className="min-w-0">
              <span className="font-semibold text-[#0F172A]">
                Sticker Printing Sheets
              </span>
              <span className="block text-xs text-[#475569]">
                {breakdown.requiredStickerSheets > 0
                  ? `${breakdown.requiredStickerSheets} sheet${breakdown.requiredStickerSheets === 1 ? '' : 's'} × ${formatCurrency(p.stickerSheet, sym)} (up to ${p.stickersPerSheet}/sheet)`
                  : 'None selected'}
              </span>
            </div>
            <span className="font-bold text-[#0F172A] tabular-nums shrink-0">
              {formatCurrency(breakdown.stickerSheetCost, sym)}
            </span>
          </div>

          {/* 7. Wooden Sticker Sticks */}
          <div className="flex items-baseline justify-between gap-3">
            <div className="min-w-0">
              <span className="font-semibold text-[#0F172A]">
                Wooden Sticker Sticks
              </span>
              <span className="block text-xs text-[#475569]">
                {breakdown.stickerWoodStickCount > 0
                  ? `${breakdown.stickerWoodStickCount} stick${breakdown.stickerWoodStickCount === 1 ? '' : 's'} × ${formatCurrency(p.stickerWoodStickPrice, sym)}`
                  : 'Wrap / flower stickers need ₹0 sticks'}
              </span>
            </div>
            <span className="font-bold text-[#0F172A] tabular-nums shrink-0">
              {formatCurrency(breakdown.stickerWoodStickCost, sym)}
            </span>
          </div>

          {/* 8. Optional Custom Cut-Outs */}
          {breakdown.customCutoutStickerCount > 0 && (
            <div className="flex items-baseline justify-between gap-3">
              <div className="min-w-0">
                <span className="font-semibold text-[#0F172A]">
                  Custom Cut-Out Stickers
                </span>
                <span className="block text-xs text-[#475569]">
                  {breakdown.customCutoutStickerCount} selected
                  {breakdown.customCutoutDiscountApplied > 0
                    ? ` (−${formatCurrency(breakdown.customCutoutDiscountApplied, sym)} discount)`
                    : ''}
                </span>
              </div>
              <span className="font-bold text-[#0F172A] tabular-nums shrink-0">
                {breakdown.customCutoutPriceUnconfigured ? (
                  <span className="text-xs text-[#1E3A8A]">Confirm</span>
                ) : (
                  formatCurrency(breakdown.customCutoutStickerCost ?? 0, sym)
                )}
              </span>
            </div>
          )}
        </div>

        {/* Totals */}
        <div className="pt-3.5 border-t-2 border-[#D6D3C4] space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="font-medium text-[#475569]">
              Customization Subtotal
            </span>
            <span className="font-bold text-[#0F172A] tabular-nums">
              {formatCurrency(breakdown.customizationTotal, sym)}
              {breakdown.hasUnconfiguredPrices ? '*' : ''}
            </span>
          </div>

          <div className="flex items-baseline justify-between gap-3 pt-2 border-t border-[#F1EAE0]">
            <span className="font-editorial text-xl font-bold text-[#0F172A]">
              Estimated Total
            </span>
            <span className="text-right font-extrabold text-[#B45309] tabular-nums">
              {breakdown.finalTotal !== null ? (
                <span className="text-2xl">
                  {formatCurrency(breakdown.finalTotal, sym)}
                  {breakdown.hasUnconfiguredPrices ? '*' : ''}
                </span>
              ) : (
                <span className="text-sm sm:text-base">
                  Base + {formatCurrency(breakdown.customizationTotal, sym)}
                  {breakdown.hasUnconfiguredPrices ? '*' : ''}
                </span>
              )}
            </span>
          </div>

          {breakdown.hasUnconfiguredPrices && (
            <p className="text-[11px] font-medium text-[#1E3A8A] leading-snug">
              * Unpriced premium items will be confirmed by {config.businessName}{' '}
              when you send your enquiry.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
