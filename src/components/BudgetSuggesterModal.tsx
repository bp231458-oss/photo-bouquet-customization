import { useMemo, useState } from 'react';
import {
  Check,
  Flower2,
  Gift,
  Image,
  Sparkles,
  Wallet,
  X,
} from 'lucide-react';
import type { StudioConfig } from '../types/bouquet';
import {
  BUDGET_RANGE_PRESETS,
  type BudgetPreference,
  type BudgetSuggestionCard,
  generateBudgetSuggestions,
} from '../utils/budgetSuggestions';
import { formatCurrency } from '../utils/pricing';

interface BudgetSuggesterModalProps {
  config: StudioConfig;
  initialBudget: number | null;
  hasRealUserPhotos: boolean;
  onApplySuggestion: (
    suggestion: BudgetSuggestionCard,
    budgetLimit: number
  ) => void;
  onSetBudgetOnly: (budgetLimit: number) => void;
  onClose: () => void;
}

const PREFERENCE_OPTIONS: Array<{
  id: BudgetPreference;
  label: string;
  sub: string;
  icon: typeof Sparkles;
}> = [
  { id: 'balanced', label: 'Balanced Mix', sub: 'Best all-rounder', icon: Gift },
  { id: 'photos', label: 'More Photos', sub: 'Max memories', icon: Image },
  { id: 'flowers', label: 'Flowers & Bows', sub: 'Lush blooms', icon: Flower2 },
  { id: 'stickers', label: 'Stickers & Cute', sub: 'Playful cutouts', icon: Sparkles },
];

export function BudgetSuggesterModal({
  config,
  initialBudget,
  hasRealUserPhotos,
  onApplySuggestion,
  onSetBudgetOnly,
  onClose,
}: BudgetSuggesterModalProps) {
  const sym = config.currencySymbol;

  const initialPreset = useMemo(() => {
    if (initialBudget && initialBudget > 0) {
      return (
        BUDGET_RANGE_PRESETS.find(
          (p) => initialBudget >= p.min && initialBudget <= p.max
        )?.id ?? 'custom'
      );
    }
    return '200-350';
  }, [initialBudget]);

  const [selectedPresetId, setSelectedPresetId] = useState<string>(initialPreset);
  const [customMax, setCustomMax] = useState<string>(
    initialBudget && initialBudget > 0 ? String(initialBudget) : '350'
  );
  const [preference, setPreference] = useState<BudgetPreference>('balanced');

  const activeRange = useMemo(() => {
    if (selectedPresetId === 'custom') {
      const parsed = Math.max(50, parseInt(customMax || '350', 10) || 350);
      return {
        min: Math.max(0, Math.round(parsed * 0.65)),
        max: parsed,
        label: `Up to ${formatCurrency(parsed, sym)}`,
      };
    }
    const preset =
      BUDGET_RANGE_PRESETS.find((p) => p.id === selectedPresetId) ??
      BUDGET_RANGE_PRESETS[1];
    return {
      min: preset.min,
      max: preset.max,
      label:
        preset.id === '700-plus'
          ? `${sym}700+`
          : preset.id === 'under-200'
          ? `Under ${sym}200`
          : `${sym}${preset.min} – ${sym}${preset.max}`,
    };
  }, [selectedPresetId, customMax, sym]);

  const suggestions = useMemo(
    () =>
      generateBudgetSuggestions(
        config,
        activeRange.min,
        activeRange.max,
        preference
      ),
    [config, activeRange.min, activeRange.max, preference]
  );

  const anyBaseUnconfigured = suggestions.some((s) => !s.usesBasePrice);

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0F172A]/65 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="Optional Budget Guide and Bouquet Suggestions"
    >
      <div className="bg-[#FBF9F4] border-2 border-[#14532D]/25 rounded-3xl w-full max-w-4xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-5 sm:px-6 py-4 bg-[#14532D] text-white flex items-start justify-between gap-4 shrink-0">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#DCFCE7] inline-flex items-center gap-1.5">
              <Wallet className="w-3.5 h-3.5" />
              Optional Budget Guide
            </p>
            <h2 className="font-editorial text-2xl sm:text-3xl font-bold mt-0.5">
              What&apos;s Your Budget Range?
            </h2>
            <p className="text-xs sm:text-sm text-[#DCFCE7]/90 mt-1">
              Tell us roughly what you want to spend and we&apos;ll suggest matching
              combos — or skip and design completely on your own.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-w-[40px] min-h-[40px] rounded-full flex items-center justify-center text-white hover:bg-white/15 cursor-pointer shrink-0"
            aria-label="Close budget guide"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-6">
          {/* Step 1: Pick Budget Range */}
          <div className="space-y-2.5">
            <p className="text-xs font-extrabold uppercase tracking-wider text-[#14532D]">
              1. Choose a budget range (or type your own)
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
              {BUDGET_RANGE_PRESETS.map((preset) => {
                const active = selectedPresetId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => setSelectedPresetId(preset.id)}
                    className={`p-3 rounded-2xl border-2 text-left transition-all cursor-pointer ${
                      active
                        ? 'bg-[#1E3A8A] border-[#1E3A8A] text-white shadow-sm'
                        : 'bg-white border-[#D6D3C4] text-[#0F172A] hover:border-[#1E3A8A]'
                    }`}
                  >
                    <p className="text-xs font-extrabold tabular-nums">
                      {preset.id === 'under-200'
                        ? `Under ${sym}200`
                        : preset.id === '700-plus'
                        ? `${sym}700+`
                        : `${sym}${preset.min}–${preset.max}`}
                    </p>
                    <p
                      className={`text-[10px] mt-0.5 leading-tight ${
                        active ? 'text-[#E0F2FE]' : 'text-[#64748B]'
                      }`}
                    >
                      {preset.description}
                    </p>
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => setSelectedPresetId('custom')}
                className={`p-3 rounded-2xl border-2 text-left transition-all cursor-pointer ${
                  selectedPresetId === 'custom'
                    ? 'bg-[#5B21B6] border-[#5B21B6] text-white shadow-sm'
                    : 'bg-white border-[#D6D3C4] text-[#0F172A] hover:border-[#5B21B6]'
                }`}
              >
                <p className="text-xs font-extrabold">Custom ({sym})</p>
                <p
                  className={`text-[10px] mt-0.5 leading-tight ${
                    selectedPresetId === 'custom'
                      ? 'text-[#EDE9FE]'
                      : 'text-[#64748B]'
                  }`}
                >
                  Enter exact limit
                </p>
              </button>
            </div>

            {selectedPresetId === 'custom' && (
              <div className="p-3.5 rounded-2xl bg-[#EDE9FE]/55 border border-[#DDD6FE] flex flex-wrap items-center gap-3">
                <label
                  htmlFor="custom-budget-modal-input"
                  className="text-xs font-bold text-[#5B21B6]"
                >
                  Enter your max budget:
                </label>
                <div className="relative w-36">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-bold text-[#475569]">
                    {sym}
                  </span>
                  <input
                    id="custom-budget-modal-input"
                    type="number"
                    min={50}
                    step={25}
                    inputMode="numeric"
                    value={customMax}
                    onChange={(e) => setCustomMax(e.target.value)}
                    placeholder="e.g. 400"
                    className="w-full pl-7 pr-3 py-2 rounded-xl bg-white border border-[#CBD5E1] text-sm font-bold text-[#0F172A] tabular-nums focus:outline-none focus:border-[#5B21B6]"
                  />
                </div>
                <span className="text-[11px] text-[#475569]">
                  Suggestions update instantly below.
                </span>
              </div>
            )}
          </div>

          {/* Step 2: Optional Preference */}
          <div className="space-y-2.5">
            <p className="text-xs font-extrabold uppercase tracking-wider text-[#1E3A8A]">
              2. What do you want to focus on?
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {PREFERENCE_OPTIONS.map((opt) => {
                const Icon = opt.icon;
                const active = preference === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setPreference(opt.id)}
                    className={`p-3 rounded-2xl border-2 text-left transition-all cursor-pointer flex items-center gap-2.5 ${
                      active
                        ? 'bg-[#DCFCE7] border-[#14532D] text-[#14532D]'
                        : 'bg-white border-[#D6D3C4] text-[#0F172A] hover:border-[#14532D]'
                    }`}
                  >
                    <span
                      className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                        active
                          ? 'bg-[#14532D] text-white'
                          : 'bg-[#F1ECE1] text-[#334155]'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold truncate">{opt.label}</p>
                      <p className="text-[10px] text-[#475569] truncate">
                        {opt.sub}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Step 3: Live Suggested Combos */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="text-xs font-extrabold uppercase tracking-wider text-[#5B21B6]">
                3. Suggested Bouquet Combos ({activeRange.label})
              </p>
              {hasRealUserPhotos && (
                <p className="text-[11px] font-semibold text-[#14532D]">
                  Your uploaded photos will be kept safely!
                </p>
              )}
            </div>

            {anyBaseUnconfigured && (
              <p className="text-[11px] font-medium text-[#1E3A8A] bg-[#E0F2FE] border border-[#BAE6FD] rounded-xl px-3.5 py-2">
                Prices below show your live <strong>customisation estimate</strong>{' '}
                (photos, lamination, sticks, wrap, bows, flowers &amp; stickers).
                Base bouquet prices are confirmed by {config.businessName} on
                enquiry unless already set.
              </p>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
              {suggestions.map((card, idx) => (
                <div
                  key={card.id}
                  className={`rounded-3xl border-2 bg-white p-4 flex flex-col justify-between gap-4 transition-all ${
                    idx === 0
                      ? 'border-[#14532D] shadow-md'
                      : 'border-[#D6D3C4]'
                  }`}
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider ${
                          card.fitsBudget
                            ? idx === 0
                              ? 'bg-[#14532D] text-white'
                              : 'bg-[#EDE9FE] text-[#5B21B6]'
                            : 'bg-[#FEF3C7] text-[#92400E]'
                        }`}
                      >
                        {card.badge}
                      </span>
                      <span className="text-base font-extrabold text-[#14532D] tabular-nums">
                        {formatCurrency(card.trackedTotal, sym)}
                      </span>
                    </div>

                    <div>
                      <h3 className="font-editorial text-xl font-bold text-[#0F172A] leading-snug">
                        {card.title}
                      </h3>
                      <p className="text-xs text-[#475569] mt-1 leading-relaxed">
                        {card.tagline}
                      </p>
                    </div>

                    <ul className="space-y-1.5 pt-2 border-t border-[#EFECE4] text-[11px] text-[#334155]">
                      <li className="flex items-start gap-1.5">
                        <Check className="w-3.5 h-3.5 text-[#14532D] shrink-0 mt-0.5" />
                        <span>
                          <strong>{card.photoCount} photos</strong> ({card.bouquetSizeName})
                        </span>
                      </li>
                      <li className="flex items-start gap-1.5">
                        <Check className="w-3.5 h-3.5 text-[#14532D] shrink-0 mt-0.5" />
                        <span>{card.wrappingSummary}</span>
                      </li>
                      <li className="flex items-start gap-1.5">
                        <Check className="w-3.5 h-3.5 text-[#14532D] shrink-0 mt-0.5" />
                        <span>{card.bowSummary}</span>
                      </li>
                      <li className="flex items-start gap-1.5">
                        <Check className="w-3.5 h-3.5 text-[#14532D] shrink-0 mt-0.5" />
                        <span>{card.flowerSummary}</span>
                      </li>
                      <li className="flex items-start gap-1.5">
                        <Check className="w-3.5 h-3.5 text-[#14532D] shrink-0 mt-0.5" />
                        <span>Stickers: {card.stickerSummary}</span>
                      </li>
                    </ul>

                    {!card.fitsBudget && (
                      <p className="text-[11px] font-bold text-[#92400E] bg-[#FEF3C7] rounded-lg px-2.5 py-1">
                        Closest option — {formatCurrency(card.overBy, sym)} above target
                      </p>
                    )}
                    {!card.usesBasePrice && (
                      <p className="text-[10px] font-semibold text-[#64748B]">
                        Customisation only · Base confirmed on enquiry
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => onApplySuggestion(card, activeRange.max)}
                    className={`w-full min-h-[42px] px-4 py-2 rounded-full text-xs font-extrabold cursor-pointer transition-colors ${
                      idx === 0
                        ? 'bg-[#D97706] text-white hover:bg-[#B45309] game-btn-shadow'
                        : 'bg-[#1E3A8A] text-white hover:bg-[#1E40AF]'
                    }`}
                  >
                    Try This Combo &amp; Customise
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Footer — Always Optional! */}
        <div className="px-5 sm:px-6 py-3.5 bg-white border-t border-[#D6D3C4] flex flex-wrap items-center justify-between gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onSetBudgetOnly(activeRange.max)}
            className="min-h-[40px] px-4 py-2 rounded-full bg-[#E0F2FE] text-[#1E3A8A] text-xs font-bold hover:bg-[#BAE6FD] cursor-pointer"
          >
            Just set {formatCurrency(activeRange.max, sym)} budget limit &amp; DIY
          </button>

          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] px-5 py-2 rounded-full border-2 border-[#D6D3C4] bg-[#FBF9F4] text-[#0F172A] text-xs font-bold hover:border-[#14532D] cursor-pointer"
          >
            Skip &amp; Design on My Own
          </button>
        </div>
      </div>
    </div>
  );
}
