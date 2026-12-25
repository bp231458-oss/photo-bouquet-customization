import { useMemo, useState } from 'react';
import { Check, Minus, Plus, Sparkles, X } from 'lucide-react';
import {
  STICKER_SHEET_THEMES,
  getAllStickers,
} from '../data/studioCatalog';
import type {
  StickerLibraryItem,
  StickerPlacementType,
  StudioConfig,
} from '../types/bouquet';
import { formatCurrency } from '../utils/pricing';
import { RealStickerThumb } from './StickerGraphic';

interface PinterestBirthdayModalProps {
  config: StudioConfig;
  onAddStickers: (
    selections: Array<{ sticker: StickerLibraryItem; qty: number }>,
    placement: StickerPlacementType
  ) => void;
  onClose: () => void;
}

type CollectionFilter = 'all' | 'birthday' | 'quotes' | 'sheets';

export function PinterestBirthdayModal({
  config,
  onAddStickers,
  onClose,
}: PinterestBirthdayModalProps) {
  const [filter, setFilter] = useState<CollectionFilter>('all');
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [placement, setPlacement] =
    useState<StickerPlacementType>('wrapping-paper');

  const sym = config.currencySymbol;
  const allStickers = useMemo(() => getAllStickers(config), [config]);

  const birthdayAndQuoteStickers = useMemo(() => {
    const base = allStickers.filter(
      (s) =>
        s.category === 'Birthday & Quotes' ||
        s.collectionTag === 'birthday' ||
        s.collectionTag === 'quotes'
    );
    if (filter === 'birthday') {
      return base.filter((s) => s.collectionTag === 'birthday');
    }
    if (filter === 'quotes') {
      return base.filter((s) => s.collectionTag === 'quotes');
    }
    return base;
  }, [allStickers, filter]);

  const pinterestSheets = STICKER_SHEET_THEMES.filter(
    (s) =>
      s.category === 'Birthday & Quotes' ||
      s.category === 'Vintage & Pastel' ||
      s.category === 'Friendship & Love'
  );

  const totalSelectedQty = Object.values(counts).reduce((a, b) => a + b, 0);
  const perSheet = Math.max(1, config.pricing.stickersPerSheet || 8);
  const estSheets =
    totalSelectedQty === 0 ? 0 : Math.ceil(totalSelectedQty / perSheet);
  const estSheetCost = estSheets * config.pricing.stickerSheet;
  const estStickCost =
    placement === 'on-stick'
      ? totalSelectedQty * config.pricing.stickerWoodStickPrice
      : 0;

  const adjustCount = (id: string, delta: number) => {
    setCounts((prev) => {
      const next = Math.max(0, Math.min(10, (prev[id] ?? 0) + delta));
      if (next === 0) {
        const copy = { ...prev };
        delete copy[id];
        return copy;
      }
      return { ...prev, [id]: next };
    });
  };

  const handleQuickPickPack = (packQty: number) => {
    const pool = birthdayAndQuoteStickers.slice(0, packQty);
    const next: Record<string, number> = {};
    pool.forEach((s) => {
      next[s.id] = 1;
    });
    setCounts(next);
  };

  const handleConfirmAdd = () => {
    const selections: Array<{ sticker: StickerLibraryItem; qty: number }> = [];
    for (const [id, qty] of Object.entries(counts)) {
      if (qty <= 0) continue;
      const sticker = allStickers.find((s) => s.id === id);
      if (sticker) selections.push({ sticker, qty });
    }
    if (selections.length === 0) return;
    onAddStickers(selections, placement);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0F172A]/65 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="Birthday and Quotes Sticker Collection"
    >
      <div className="bg-[#FBF9F4] border-2 border-[#14532D]/25 rounded-3xl w-full max-w-4xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 bg-[#14532D] text-white flex items-center justify-between gap-4 shrink-0">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#DCFCE7]">
              Birthday &amp; Quotes Sticker Pack
            </p>
            <h3 className="font-editorial text-2xl sm:text-3xl font-bold">
              Pick Your Stickers &amp; Placement
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-w-[42px] min-h-[42px] rounded-full flex items-center justify-center text-white hover:bg-white/15 cursor-pointer"
            aria-label="Close collection"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Filter Bar */}
        <div className="px-5 py-3 bg-[#FFFFFF] border-b-2 border-[#D6D3C4] flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'all', label: `All (${birthdayAndQuoteStickers.length})` },
                { id: 'birthday', label: 'Birthday' },
                { id: 'quotes', label: 'Sweet Quotes' },
                { id: 'sheets', label: 'Uploaded Sheets' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`min-h-[36px] px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                  filter === tab.id
                    ? 'bg-[#1E3A8A] text-white'
                    : 'bg-[#FBF9F4] border-2 border-[#D6D3C4] text-[#334155] hover:border-[#1E3A8A]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {filter !== 'sheets' && (
            <div className="flex items-center gap-1.5 text-xs">
              <span className="text-[#475569] font-medium hidden sm:inline">
                Quick pick:
              </span>
              {[3, 5, 8].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => handleQuickPickPack(n)}
                  className="min-h-[32px] px-2.5 rounded-lg bg-[#EDE9FE] text-[#0F172A] border border-[#DDD6FE] font-bold hover:bg-[#DCFCE7] cursor-pointer"
                >
                  {n} stickers
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {filter === 'sheets' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {pinterestSheets.map((sheet) => (
                <div
                  key={sheet.id}
                  className="bg-[#FFFFFF] rounded-2xl border-2 border-[#D6D3C4] overflow-hidden flex flex-col"
                >
                  <div className="aspect-[3/4] bg-[#F1F5F9] overflow-hidden">
                    <img
                      src={sheet.previewImage}
                      alt={sheet.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <div className="p-3.5 space-y-2">
                    <div>
                      <p className="font-bold text-sm text-[#0F172A]">
                        {sheet.name}
                      </p>
                      <p className="text-xs text-[#475569] mt-0.5">
                        {sheet.description}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const next = { ...counts };
                        sheet.stickerIds.forEach((sid) => {
                          if (allStickers.some((a) => a.id === sid)) {
                            next[sid] = (next[sid] ?? 0) + 1;
                          }
                        });
                        setCounts(next);
                        setFilter('all');
                      }}
                      className="w-full min-h-[38px] px-3 py-1.5 rounded-full bg-[#14532D] text-white text-xs font-bold hover:bg-[#5B21B6] cursor-pointer"
                    >
                      Select cutouts from this sheet
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {birthdayAndQuoteStickers.map((sticker) => {
                const qty = counts[sticker.id] ?? 0;
                return (
                  <div
                    key={sticker.id}
                    className={`p-3 rounded-2xl border-2 transition-all flex flex-col items-center gap-2 ${
                      qty > 0
                        ? 'bg-[#E0F2FE] border-[#1E3A8A] shadow-xs'
                        : 'bg-[#FFFFFF] border-[#D6D3C4] hover:border-[#14532D]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => adjustCount(sticker.id, 1)}
                      className="w-full aspect-square rounded-xl bg-[#334155]/12 flex items-center justify-center p-2 cursor-pointer"
                      aria-label={`Add ${sticker.name}`}
                    >
                      <RealStickerThumb
                        src={sticker.src}
                        alt={sticker.name}
                        size={82}
                        className="max-w-full max-h-full"
                      />
                    </button>

                    <p className="text-xs font-bold text-[#0F172A] text-center leading-tight line-clamp-2 min-h-[2rem]">
                      {sticker.name}
                    </p>

                    <div className="w-full flex items-center justify-center gap-2">
                      <button
                        type="button"
                        onClick={() => adjustCount(sticker.id, -1)}
                        disabled={qty === 0}
                        className="w-8 h-8 rounded-full border-2 border-[#D6D3C4] bg-[#FFFFFF] flex items-center justify-center text-[#0F172A] disabled:opacity-35 hover:border-[#1E3A8A] cursor-pointer disabled:cursor-not-allowed"
                        aria-label={`Decrease quantity of ${sticker.name}`}
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="min-w-[22px] text-center text-sm font-extrabold tabular-nums text-[#0F172A]">
                        {qty}
                      </span>
                      <button
                        type="button"
                        onClick={() => adjustCount(sticker.id, 1)}
                        className="w-8 h-8 rounded-full bg-[#1E3A8A] text-white flex items-center justify-center hover:bg-[#1E40AF] cursor-pointer"
                        aria-label={`Increase quantity of ${sticker.name}`}
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Sticky Footer: Placement & Sheet Pricing */}
        <div className="px-5 py-4 bg-[#FFFFFF] border-t-2 border-[#D6D3C4] flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <span className="text-[#475569] font-bold mr-1">Placement:</span>
            {(
              [
                { id: 'wrapping-paper', label: 'On Wrap (No stick fee)' },
                {
                  id: 'on-stick',
                  label: `On Stick (+${sym}${config.pricing.stickerWoodStickPrice}/stick)`,
                },
                { id: 'around-flowers', label: 'Around Flowers' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setPlacement(opt.id)}
                className={`min-h-[34px] px-3 rounded-full border-2 font-bold cursor-pointer ${
                  placement === opt.id
                    ? 'bg-[#14532D] border-[#14532D] text-white'
                    : 'bg-[#FBF9F4] border-[#D6D3C4] text-[#334155]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="flex items-center justify-between sm:justify-end gap-3">
            <div className="text-right">
              <p className="text-xs text-[#475569] font-medium tabular-nums">
                {totalSelectedQty} sticker{totalSelectedQty === 1 ? '' : 's'} ·{' '}
                {estSheets} sheet{estSheets === 1 ? '' : 's'}
              </p>
              <p className="text-sm font-extrabold text-[#0F172A] tabular-nums">
                {totalSelectedQty === 0
                  ? `${sym}${config.pricing.stickerSheet}/sheet (up to ${perSheet})`
                  : `+${formatCurrency(estSheetCost + estStickCost, sym)}`}
              </p>
            </div>
            <button
              type="button"
              disabled={totalSelectedQty === 0}
              onClick={handleConfirmAdd}
              className="min-h-[44px] px-5 py-2.5 rounded-full bg-[#D97706] text-white text-xs sm:text-sm font-bold hover:bg-[#B45309] disabled:opacity-45 inline-flex items-center gap-1.5 cursor-pointer disabled:cursor-not-allowed whitespace-nowrap game-btn-shadow"
            >
              {totalSelectedQty > 0 ? (
                <Check className="w-4 h-4" />
              ) : (
                <Sparkles className="w-4 h-4" />
              )}
              Add {totalSelectedQty > 0 ? `${totalSelectedQty} ` : ''}to Bouquet
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
