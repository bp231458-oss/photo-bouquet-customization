import React, { useState } from 'react';
import { Download, Plus, RotateCcw, Save, Trash2, Upload, X } from 'lucide-react';
import {
  STICKER_CATEGORIES,
  WRAPPING_MATERIALS,
  WRAPPING_PAPERS,
} from '../data/studioCatalog';
import type {
  BouquetProductionCosts,
  BouquetSizeOption,
  CustomStickerAsset,
  CustomWrappingAsset,
  StickerCategory,
  StudioConfig,
  WrappingCategory,
  WrappingMaterialId,
} from '../types/bouquet';
import { calculateOwnerProductionCost, formatCurrency } from '../utils/pricing';
import { RealStickerThumb } from './StickerGraphic';

type OwnerTab = 'sizes' | 'wrappings' | 'stickers' | 'pricing' | 'costs' | 'contact';

interface OwnerConfigModalProps {
  config: StudioConfig;
  onSaveConfig: (next: StudioConfig) => void;
  onResetDefaults: () => void;
  onClose: () => void;
}

const DEFAULT_PROD_COSTS: BouquetProductionCosts = {
  roseCount: 5,
  ribbonPerRoseMeters: 1.2,
  ribbonCostPerMeter: 5,
  greenStemsCost: 0,
  glueCost: 0,
  tapeOtherCost: 0,
  baseWrappingCost: 0,
  labourContribution: 0,
  wastagePercent: 5,
};

function parseNullableNumber(raw: string): number | null {
  const trimmed = raw.trim();
  if (trimmed === '') return null;
  const n = Number(trimmed);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error('Read failed'));
    };
    reader.onerror = () => reject(new Error('Read error'));
    reader.readAsDataURL(file);
  });
}

export function OwnerConfigModal({
  config,
  onSaveConfig,
  onResetDefaults,
  onClose,
}: OwnerConfigModalProps) {
  const [draft, setDraft] = useState<StudioConfig>(() =>
    JSON.parse(JSON.stringify(config))
  );
  const [tab, setTab] = useState<OwnerTab>('sizes');
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  // New bouquet size form
  const [newSizeName, setNewSizeName] = useState('');
  const [newSizeRange, setNewSizeRange] = useState('6–9 photos');
  const [newSizePrice, setNewSizePrice] = useState('');

  // New wrapping upload form
  const [newWrapName, setNewWrapName] = useState('');
  const [newWrapMat, setNewWrapMat] = useState<WrappingMaterialId>('korean-plastic');
  const [newWrapCat, setNewWrapCat] = useState<WrappingCategory>('Premium Designs');
  const [newWrapColor, setNewWrapColor] = useState('#1E3A8A');
  const [newWrapPrice, setNewWrapPrice] = useState('');
  const [newWrapImage, setNewWrapImage] = useState<string | undefined>(undefined);

  // New sticker upload form
  const [newStickerName, setNewStickerName] = useState('');
  const [newStickerCat, setNewStickerCat] = useState<StickerCategory>('Custom Stickers');
  const [newStickerKind, setNewStickerKind] = useState<'individual' | 'custom-cutout'>(
    'individual'
  );
  const [newStickerSrc, setNewStickerSrc] = useState<string | null>(null);

  const sym = draft.currencySymbol;

  const updateSize = (id: string, patch: Partial<BouquetSizeOption>) => {
    setDraft((prev) => ({
      ...prev,
      bouquetSizes: prev.bouquetSizes.map((s) =>
        s.id === id ? { ...s, ...patch } : s
      ),
    }));
  };

  const updateProdCost = (
    id: string,
    key: keyof BouquetProductionCosts,
    value: number
  ) => {
    setDraft((prev) => ({
      ...prev,
      bouquetSizes: prev.bouquetSizes.map((s) =>
        s.id === id
          ? {
              ...s,
              productionCosts: {
                ...(s.productionCosts ?? DEFAULT_PROD_COSTS),
                [key]: value,
              },
            }
          : s
      ),
    }));
  };

  const handleAddSize = () => {
    if (!newSizeName.trim()) return;
    const id = `custom-${Date.now()}`;
    setDraft((prev) => ({
      ...prev,
      bouquetSizes: [
        ...prev.bouquetSizes,
        {
          id,
          name: newSizeName.trim(),
          tagline: `Custom bouquet size (${newSizeRange.trim() || 'Flexible'})`,
          recommendedRange: newSizeRange.trim() || '6–9 photos',
          minPhotos: 1,
          maxPhotos: 18,
          basePrice: parseNullableNumber(newSizePrice),
          productionCosts: { ...DEFAULT_PROD_COSTS },
        },
      ],
    }));
    setNewSizeName('');
    setNewSizePrice('');
  };

  const handleRemoveSize = (id: string) => {
    if (draft.bouquetSizes.length <= 1) return;
    setDraft((prev) => ({
      ...prev,
      bouquetSizes: prev.bouquetSizes.filter((s) => s.id !== id),
    }));
  };

  const handleWrapImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const url = await fileToDataUrl(file);
      setNewWrapImage(url);
    } catch {
      // ignore
    }
    e.target.value = '';
  };

  const handleAddWrapping = () => {
    if (!newWrapName.trim()) return;
    const id = `wrap-custom-${Date.now()}`;
    const price = parseNullableNumber(newWrapPrice);
    const added: CustomWrappingAsset = {
      id,
      name: newWrapName.trim(),
      material: newWrapMat,
      category: newWrapCat,
      imageUrl: newWrapImage,
      primaryColor: newWrapColor,
      innerColor: '#FFFFFF',
      accentColor: newWrapColor,
      edgeColor: '#C8A96B',
      price,
    };
    setDraft((prev) => ({
      ...prev,
      extraWrappings: [...(prev.extraWrappings ?? []), added],
      pricing: {
        ...prev.pricing,
        wrappingPrices: {
          ...prev.pricing.wrappingPrices,
          [id]: price,
        },
      },
    }));
    setNewWrapName('');
    setNewWrapPrice('');
    setNewWrapImage(undefined);
  };

  const handleStickerImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const url = await fileToDataUrl(file);
      setNewStickerSrc(url);
    } catch {
      // ignore
    }
    e.target.value = '';
  };

  const handleAddSticker = () => {
    if (!newStickerName.trim() || !newStickerSrc) return;
    const added: CustomStickerAsset = {
      id: `stk-custom-${Date.now()}`,
      name: newStickerName.trim(),
      src: newStickerSrc,
      category: newStickerCat,
      kind: newStickerKind,
      isOwnerAdded: true,
    };
    setDraft((prev) => ({
      ...prev,
      extraStickers: [...(prev.extraStickers ?? []), added],
    }));
    setNewStickerName('');
    setNewStickerSrc(null);
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(draft, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'pricing-config.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleSave = () => {
    onSaveConfig(draft);
    setSavedNotice('Studio settings saved to the server.');
    window.setTimeout(() => setSavedNotice(null), 2600);
  };

  const cc = draft.pricing.customCutoutSticker;
  const oc = draft.pricing.ownerCosts;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0F172A]/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="Private Studio Configuration"
    >
      <div className="bg-[#FBF9F4] border-2 border-[#14532D]/30 rounded-3xl w-full max-w-5xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 bg-[#0F172A] text-white flex items-center justify-between gap-4 shrink-0">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#DCFCE7]">
              Private Business Owner Mode · Hidden From Customers
            </p>
            <h3 className="font-editorial text-2xl font-bold">
              Forever in Bloom Studio &amp; Cost Controls
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-w-[40px] min-h-[40px] rounded-full flex items-center justify-center hover:bg-white/15 cursor-pointer"
            aria-label="Close owner settings"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="px-5 py-2.5 bg-[#FFFFFF] border-b-2 border-[#D6D3C4] flex flex-wrap gap-1.5 shrink-0">
          {(
            [
              { id: 'sizes', label: 'Sizes & Base Prices' },
              { id: 'pricing', label: 'Selling Prices & Bows' },
              { id: 'costs', label: 'Private Cost Calculator' },
              { id: 'wrappings', label: 'Wrappings & Uploads' },
              { id: 'stickers', label: 'Sticker Library' },
              { id: 'contact', label: 'Contact & Cut-Outs' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`min-h-[36px] px-3.5 py-1.5 rounded-full text-xs font-bold cursor-pointer transition-colors ${
                tab === item.id
                  ? 'bg-[#14532D] text-white'
                  : 'bg-[#F1ECE1] text-[#0F172A] hover:bg-[#EDE3CE]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5 text-sm">
          {/* TAB 1: SIZES & BASE SELLING PRICES */}
          {tab === 'sizes' && (
            <div className="space-y-4">
              <p className="text-xs text-[#475569]">
                Leave base selling price blank to keep it as “Confirm on inquiry”.
                Base prices remain strictly separate from customer customisation
                charges.
              </p>
              <div className="space-y-2.5">
                {draft.bouquetSizes.map((sz) => {
                  const internalEst = calculateOwnerProductionCost(
                    sz.productionCosts
                  );
                  return (
                    <div
                      key={sz.id}
                      className="p-3.5 rounded-2xl bg-[#FFFFFF] border-2 border-[#D6D3C4] grid grid-cols-1 sm:grid-cols-12 gap-3 items-center"
                    >
                      <input
                        type="text"
                        value={sz.name}
                        onChange={(e) => updateSize(sz.id, { name: e.target.value })}
                        className="sm:col-span-4 px-3 py-2 rounded-xl border border-[#CBD5E1] text-sm font-medium text-[#0F172A]"
                        placeholder="Size name"
                      />
                      <input
                        type="text"
                        value={sz.recommendedRange}
                        onChange={(e) =>
                          updateSize(sz.id, { recommendedRange: e.target.value })
                        }
                        className="sm:col-span-2 px-3 py-2 rounded-xl border border-[#CBD5E1] text-xs"
                        placeholder="e.g. 6–9 photos"
                      />
                      <div className="sm:col-span-3 flex items-center gap-1.5">
                        <span className="text-xs font-bold text-[#475569]">
                          {sym}
                        </span>
                        <input
                          type="number"
                          min={0}
                          value={sz.basePrice ?? ''}
                          onChange={(e) =>
                            updateSize(sz.id, {
                              basePrice: parseNullableNumber(e.target.value),
                            })
                          }
                          className="w-full px-3 py-2 rounded-xl border border-[#CBD5E1] text-sm font-semibold tabular-nums"
                          placeholder="Not set"
                        />
                      </div>
                      <div className="sm:col-span-2 text-right">
                        <p className="text-[10px] font-bold uppercase text-[#64748B]">
                          Est. Cost
                        </p>
                        <p className="text-xs font-extrabold text-[#14532D] tabular-nums">
                          {formatCurrency(internalEst, sym)}
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={draft.bouquetSizes.length <= 1}
                        onClick={() => handleRemoveSize(sz.id)}
                        className="sm:col-span-1 flex items-center justify-center p-2 text-[#DC2626] disabled:opacity-30 cursor-pointer"
                        title="Remove size"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  );
                })}
              </div>

              <div className="p-4 rounded-2xl bg-[#F1ECE1] border-2 border-[#D6D3C4] space-y-2.5">
                <p className="text-xs font-bold text-[#0F172A]">
                  Add a New Bouquet Size
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                  <input
                    type="text"
                    value={newSizeName}
                    onChange={(e) => setNewSizeName(e.target.value)}
                    placeholder="e.g. Mini Rose Photo Bouquet"
                    className="sm:col-span-5 px-3 py-2 rounded-xl bg-white border border-[#CBD5E1] text-xs"
                  />
                  <input
                    type="text"
                    value={newSizeRange}
                    onChange={(e) => setNewSizeRange(e.target.value)}
                    placeholder="Photo range"
                    className="sm:col-span-3 px-3 py-2 rounded-xl bg-white border border-[#CBD5E1] text-xs"
                  />
                  <input
                    type="number"
                    min={0}
                    value={newSizePrice}
                    onChange={(e) => setNewSizePrice(e.target.value)}
                    placeholder={`Base ${sym} (optional)`}
                    className="sm:col-span-2 px-3 py-2 rounded-xl bg-white border border-[#CBD5E1] text-xs tabular-nums"
                  />
                  <button
                    type="button"
                    onClick={handleAddSize}
                    className="sm:col-span-2 px-3 py-2 rounded-xl bg-[#14532D] text-white text-xs font-bold inline-flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: CUSTOMER SELLING PRICES */}
          {tab === 'pricing' && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {[
                  {
                    key: 'photoPrintSetPrice',
                    label: `Glossy photo sheet (per ${draft.pricing.photoPrintSetSize} photos)`,
                  },
                  {
                    key: 'photoLaminationAndStickPerPhoto',
                    label: 'Lamination + stick per photo',
                  },
                  { key: 'wrappingPaper', label: 'Default wrapping per sheet' },
                  { key: 'decorativeTopBow', label: 'Decorative top bow (each)' },
                  { key: 'handleBowSmall', label: 'Handle satin bow — Small' },
                  { key: 'handleBowLarge', label: 'Handle satin bow — Large' },
                  {
                    key: 'gypsophilaOneColorSmall',
                    label: 'Gypsophila 1 colour (small)',
                  },
                  {
                    key: 'gypsophilaExtraColorSmall',
                    label: 'Gypsophila extra colour (small)',
                  },
                  {
                    key: 'gypsophilaFullerExtraPerColor',
                    label: 'Gypsophila fuller adder / colour',
                  },
                  { key: 'stickerSheet', label: 'Sticker sheet price' },
                  { key: 'stickersPerSheet', label: 'Stickers per sheet (qty)' },
                  {
                    key: 'stickerWoodStickPrice',
                    label: 'Wooden sticker stick (on-stick only)',
                  },
                ].map((f) => (
                  <div
                    key={f.key}
                    className="p-3 rounded-xl bg-white border-2 border-[#D6D3C4] flex items-center justify-between gap-2"
                  >
                    <label className="text-xs font-bold text-[#0F172A] leading-tight">
                      {f.label}
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={
                        draft.pricing[f.key as keyof typeof draft.pricing] as number
                      }
                      onChange={(e) => {
                        const n = parseNullableNumber(e.target.value);
                        if (n === null) return;
                        setDraft((prev) => ({
                          ...prev,
                          pricing: { ...prev.pricing, [f.key]: n },
                        }));
                      }}
                      className="w-20 px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] text-sm font-bold tabular-nums text-right"
                    />
                  </div>
                ))}
              </div>

              {/* Material Surcharges */}
              <div className="p-4 rounded-2xl bg-[#F1ECE1] border-2 border-[#D6D3C4] space-y-2.5">
                <p className="text-xs font-bold text-[#0F172A]">
                  Wrapping Material Surcharges (Added per sheet when switching away
                  from a wrapping&apos;s default material)
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {WRAPPING_MATERIALS.map((mat) => (
                    <div
                      key={mat.id}
                      className="p-2.5 rounded-xl bg-white border border-[#CBD5E1] flex items-center justify-between gap-2"
                    >
                      <span className="text-xs font-semibold text-[#0F172A]">
                        {mat.shortLabel}
                      </span>
                      <div className="flex items-center gap-1">
                        <span className="text-xs text-[#64748B]">+{sym}</span>
                        <input
                          type="number"
                          min={0}
                          value={
                            draft.pricing.wrappingMaterialSurcharges?.[mat.id] ?? 0
                          }
                          onChange={(e) => {
                            const n = parseNullableNumber(e.target.value);
                            if (n === null) return;
                            setDraft((prev) => ({
                              ...prev,
                              pricing: {
                                ...prev.pricing,
                                wrappingMaterialSurcharges: {
                                  ...prev.pricing.wrappingMaterialSurcharges,
                                  [mat.id]: n,
                                },
                              },
                            }));
                          }}
                          className="w-16 px-2 py-1 rounded-lg border border-[#CBD5E1] text-xs font-bold tabular-nums text-right"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: PRIVATE INTERNAL PRODUCTION COST CALCULATOR */}
          {tab === 'costs' && (
            <div className="space-y-5">
              <div className="p-3.5 rounded-2xl bg-[#EDE9FE] border-2 border-[#DDD6FE] text-xs font-semibold text-[#0F172A]">
                All values below are strictly private to you and never shown to
                customers. Use them to track real material costs and safeguard
                margins.
              </div>

              {/* Material Unit Costs */}
              <div className="space-y-2.5">
                <p className="text-xs font-bold uppercase tracking-wider text-[#14532D]">
                  Actual Material Costs (Owner Reference)
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {[
                    { key: 'photoSheetCost', label: `Photo glossy sheet cost (${sym})` },
                    {
                      key: 'laminationCostPerPhoto',
                      label: `Lamination / photo (${sym})`,
                    },
                    { key: 'photoStickCost', label: `Photo wooden stick (${sym})` },
                    { key: 'wrappingSheetCost', label: `Wrapping sheet cost (${sym})` },
                    { key: 'stickerSheetCost', label: `Sticker sheet print (${sym})` },
                    { key: 'stickerStickCost', label: `Sticker wooden stick (${sym})` },
                  ].map((f) => (
                    <div
                      key={f.key}
                      className="p-3 rounded-xl bg-white border-2 border-[#D6D3C4] flex items-center justify-between gap-2"
                    >
                      <label className="text-xs font-semibold text-[#0F172A]">
                        {f.label}
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={oc[f.key as keyof typeof oc] ?? 0}
                        onChange={(e) => {
                          const n = parseNullableNumber(e.target.value);
                          if (n === null) return;
                          setDraft((prev) => ({
                            ...prev,
                            pricing: {
                              ...prev.pricing,
                              ownerCosts: {
                                ...prev.pricing.ownerCosts,
                                [f.key]: n,
                              },
                            },
                          }));
                        }}
                        className="w-20 px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] text-sm font-bold tabular-nums text-right"
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Gypsophila Bunch Cost Floor Protection */}
              <div className="p-4 rounded-2xl bg-[#F1ECE1] border-2 border-[#D6D3C4] space-y-2.5">
                <p className="text-xs font-bold text-[#0F172A]">
                  Gypsophila Cost-Floor Protection (Guarantees selling price never
                  drops below allocated bunch cost)
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div className="p-2.5 rounded-xl bg-white border border-[#CBD5E1] flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold">Full bunch cost ({sym})</span>
                    <input
                      type="number"
                      min={0}
                      value={draft.pricing.gypsophilaBunchCost}
                      onChange={(e) => {
                        const n = parseNullableNumber(e.target.value);
                        if (n === null) return;
                        setDraft((prev) => ({
                          ...prev,
                          pricing: { ...prev.pricing, gypsophilaBunchCost: n },
                        }));
                      }}
                      className="w-16 px-2 py-1 rounded-lg border border-[#CBD5E1] text-xs font-bold tabular-nums text-right"
                    />
                  </div>
                  <div className="p-2.5 rounded-xl bg-white border border-[#CBD5E1] flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold">Small fraction (0–1)</span>
                    <input
                      type="number"
                      min={0}
                      max={1}
                      step={0.05}
                      value={draft.pricing.gypsophilaSmallAllocationFraction}
                      onChange={(e) => {
                        const n = Number(e.target.value);
                        if (!Number.isFinite(n) || n < 0 || n > 1) return;
                        setDraft((prev) => ({
                          ...prev,
                          pricing: {
                            ...prev.pricing,
                            gypsophilaSmallAllocationFraction: n,
                          },
                        }));
                      }}
                      className="w-16 px-2 py-1 rounded-lg border border-[#CBD5E1] text-xs font-bold tabular-nums text-right"
                    />
                  </div>
                  <div className="p-2.5 rounded-xl bg-white border border-[#CBD5E1] flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold">Fuller fraction (0–1)</span>
                    <input
                      type="number"
                      min={0}
                      max={1}
                      step={0.05}
                      value={draft.pricing.gypsophilaFullerAllocationFraction}
                      onChange={(e) => {
                        const n = Number(e.target.value);
                        if (!Number.isFinite(n) || n < 0 || n > 1) return;
                        setDraft((prev) => ({
                          ...prev,
                          pricing: {
                            ...prev.pricing,
                            gypsophilaFullerAllocationFraction: n,
                          },
                        }));
                      }}
                      className="w-16 px-2 py-1 rounded-lg border border-[#CBD5E1] text-xs font-bold tabular-nums text-right"
                    />
                  </div>
                </div>
              </div>

              {/* Per-Size Bouquet Base Production Cost Calculator */}
              <div className="space-y-3">
                <p className="text-xs font-bold uppercase tracking-wider text-[#14532D]">
                  Per-Size Production Cost Estimator
                </p>
                {draft.bouquetSizes.map((sz) => {
                  const pc = sz.productionCosts ?? DEFAULT_PROD_COSTS;
                  const internalTotal = calculateOwnerProductionCost(pc);
                  const margin =
                    sz.basePrice !== null ? sz.basePrice - internalTotal : null;
                  return (
                    <div
                      key={sz.id}
                      className="p-4 rounded-2xl bg-white border-2 border-[#D6D3C4] space-y-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="font-editorial text-lg font-bold text-[#0F172A]">
                          {sz.name}
                        </p>
                        <div className="flex items-center gap-3 text-xs font-bold tabular-nums">
                          <span className="px-2.5 py-1 rounded-lg bg-[#E0F2FE] text-[#1E40AF]">
                            Internal Cost: {formatCurrency(internalTotal, sym)}
                          </span>
                          {margin !== null && (
                            <span
                              className={`px-2.5 py-1 rounded-lg ${
                                margin >= 0
                                  ? 'bg-[#DCFCE7] text-[#166534]'
                                  : 'bg-[#FEE2E2] text-[#B91C1C]'
                              }`}
                            >
                              Margin: {formatCurrency(margin, sym)}
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
                        {(
                          [
                            { key: 'roseCount', label: 'Roses (qty)' },
                            {
                              key: 'ribbonPerRoseMeters',
                              label: 'Ribbon/rose (m)',
                            },
                            { key: 'ribbonCostPerMeter', label: `Ribbon (${sym}/m)` },
                            { key: 'greenStemsCost', label: `Green stems (${sym})` },
                            { key: 'glueCost', label: `Glue (${sym})` },
                            { key: 'tapeOtherCost', label: `Tape/other (${sym})` },
                            { key: 'baseWrappingCost', label: `Base wrap (${sym})` },
                            { key: 'labourContribution', label: `Labour (${sym})` },
                            { key: 'wastagePercent', label: 'Wastage (%)' },
                          ] as const
                        ).map((field) => (
                          <label key={field.key} className="space-y-1 block">
                            <span className="text-[10px] font-bold text-[#64748B] block">
                              {field.label}
                            </span>
                            <input
                              type="number"
                              min={0}
                              step={field.key === 'ribbonPerRoseMeters' ? 0.1 : 1}
                              value={pc[field.key]}
                              onChange={(e) => {
                                const n = Number(e.target.value);
                                if (!Number.isFinite(n) || n < 0) return;
                                updateProdCost(sz.id, field.key, n);
                              }}
                              className="w-full px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] text-xs font-bold tabular-nums"
                            />
                          </label>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 4: WRAPPINGS & UPLOADS */}
          {tab === 'wrappings' && (
            <div className="space-y-5">
              <div className="p-4 rounded-2xl bg-[#F1ECE1] border-2 border-[#D6D3C4] space-y-3">
                <p className="text-xs font-bold text-[#0F172A]">
                  Upload New Wrapping Design or Colour
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  <input
                    type="text"
                    value={newWrapName}
                    onChange={(e) => setNewWrapName(e.target.value)}
                    placeholder="Wrapping name"
                    className="px-3 py-2 rounded-xl bg-white border border-[#CBD5E1] text-xs"
                  />
                  <select
                    value={newWrapMat}
                    onChange={(e) =>
                      setNewWrapMat(e.target.value as WrappingMaterialId)
                    }
                    className="px-3 py-2 rounded-xl bg-white border border-[#CBD5E1] text-xs"
                  >
                    {WRAPPING_MATERIALS.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name}
                      </option>
                    ))}
                  </select>
                  <select
                    value={newWrapCat}
                    onChange={(e) =>
                      setNewWrapCat(e.target.value as WrappingCategory)
                    }
                    className="px-3 py-2 rounded-xl bg-white border border-[#CBD5E1] text-xs"
                  >
                    <option value="Light Colours">Light Colours</option>
                    <option value="Dark Colours">Dark Colours</option>
                    <option value="Premium Designs">Premium Designs</option>
                  </select>
                  <div className="flex items-center gap-2 bg-white border border-[#CBD5E1] rounded-xl px-3 py-1.5">
                    <span className="text-xs text-[#475569]">Swatch:</span>
                    <input
                      type="color"
                      value={newWrapColor}
                      onChange={(e) => setNewWrapColor(e.target.value)}
                      className="w-7 h-6 cursor-pointer border-0"
                    />
                  </div>
                  <input
                    type="number"
                    min={0}
                    value={newWrapPrice}
                    onChange={(e) => setNewWrapPrice(e.target.value)}
                    placeholder={`Price (${sym}/sheet, blank = confirm)`}
                    className="px-3 py-2 rounded-xl bg-white border border-[#CBD5E1] text-xs tabular-nums"
                  />
                  <label className="px-3 py-2 rounded-xl bg-white border border-[#14532D]/40 text-xs text-[#0F172A] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer">
                    <Upload className="w-3.5 h-3.5 text-[#14532D]" />
                    {newWrapImage ? 'Image Ready' : 'Upload Texture'}
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handleWrapImageUpload}
                      className="hidden"
                    />
                  </label>
                </div>
                <button
                  type="button"
                  onClick={handleAddWrapping}
                  className="px-4 py-2 rounded-full bg-[#14532D] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Wrapping Option
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {WRAPPING_PAPERS.map((w) => {
                  const val =
                    w.id in (draft.pricing.wrappingPrices ?? {})
                      ? draft.pricing.wrappingPrices[w.id]
                      : w.defaultPrice;
                  return (
                    <div
                      key={w.id}
                      className="px-3 py-2.5 rounded-xl bg-white border-2 border-[#D6D3C4] flex items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-6 h-6 rounded-md border border-black/15 shrink-0"
                          style={{ backgroundColor: w.primaryColor }}
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-[#0F172A] truncate">
                            {w.name}
                          </p>
                          <p className="text-[10px] text-[#64748B]">
                            {w.category}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <span className="text-xs text-[#64748B]">{sym}</span>
                        <input
                          type="number"
                          min={0}
                          value={val ?? ''}
                          placeholder="—"
                          onChange={(e) =>
                            setDraft((prev) => ({
                              ...prev,
                              pricing: {
                                ...prev.pricing,
                                wrappingPrices: {
                                  ...prev.pricing.wrappingPrices,
                                  [w.id]: parseNullableNumber(e.target.value),
                                },
                              },
                            }))
                          }
                          className="w-16 px-2 py-1 rounded-lg border border-[#CBD5E1] text-xs font-bold tabular-nums text-right"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 5: STICKERS */}
          {tab === 'stickers' && (
            <div className="space-y-5">
              <div className="p-4 rounded-2xl bg-[#F1ECE1] border-2 border-[#D6D3C4] space-y-3">
                <p className="text-xs font-bold text-[#0F172A]">
                  Add Custom Sticker / Pinterest PNG Cutout
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                  <input
                    type="text"
                    value={newStickerName}
                    onChange={(e) => setNewStickerName(e.target.value)}
                    placeholder="Sticker name"
                    className="px-3 py-2 rounded-xl bg-white border border-[#CBD5E1] text-xs"
                  />
                  <select
                    value={newStickerCat}
                    onChange={(e) =>
                      setNewStickerCat(e.target.value as StickerCategory)
                    }
                    className="px-3 py-2 rounded-xl bg-white border border-[#CBD5E1] text-xs"
                  >
                    {STICKER_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                  <select
                    value={newStickerKind}
                    onChange={(e) =>
                      setNewStickerKind(
                        e.target.value as 'individual' | 'custom-cutout'
                      )
                    }
                    className="px-3 py-2 rounded-xl bg-white border border-[#CBD5E1] text-xs"
                  >
                    <option value="individual">
                      Printed Sheet ({sym}
                      {draft.pricing.stickerSheet}/sheet)
                    </option>
                    <option value="custom-cutout">
                      Custom Cut-Out (separate price)
                    </option>
                  </select>
                  <label className="px-3 py-2 rounded-xl bg-white border border-[#14532D]/40 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer">
                    <Upload className="w-3.5 h-3.5 text-[#14532D]" />
                    {newStickerSrc ? 'Sticker Ready' : 'Upload PNG'}
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handleStickerImageUpload}
                      className="hidden"
                    />
                  </label>
                </div>
                <button
                  type="button"
                  disabled={!newStickerName.trim() || !newStickerSrc}
                  onClick={handleAddSticker}
                  className="px-4 py-2 rounded-full bg-[#14532D] text-white text-xs font-bold disabled:opacity-45 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Sticker to Library
                </button>
              </div>

              {(draft.extraStickers ?? []).length > 0 ? (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {(draft.extraStickers ?? []).map((st) => (
                    <div
                      key={st.id}
                      className="p-3 rounded-2xl bg-white border-2 border-[#D6D3C4] flex flex-col items-center gap-1.5"
                    >
                      <RealStickerThumb src={st.src} alt={st.name} size={56} />
                      <p className="text-xs font-bold text-[#0F172A] text-center truncate w-full">
                        {st.name}
                      </p>
                      <p className="text-[10px] text-[#64748B]">
                        {st.kind === 'custom-cutout' ? 'Custom Cut-Out' : 'Printed Sheet'}
                      </p>
                      <button
                        type="button"
                        onClick={() =>
                          setDraft((prev) => ({
                            ...prev,
                            extraStickers: (prev.extraStickers ?? []).filter(
                              (x) => x.id !== st.id
                            ),
                          }))
                        }
                        className="text-[11px] font-semibold text-[#DC2626] hover:underline cursor-pointer"
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-[#475569]">
                  No extra owner-uploaded stickers yet. Your 59 extracted
                  Pinterest cutouts remain active in the studio.
                </p>
              )}
            </div>
          )}

          {/* TAB 6: CONTACT & CUSTOM CUT-OUT PRICING */}
          {tab === 'contact' && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="p-3.5 rounded-xl bg-white border-2 border-[#D6D3C4] space-y-1">
                  <label className="text-xs font-bold text-[#0F172A]">
                    Instagram Handle
                  </label>
                  <input
                    type="text"
                    value={draft.instagramHandle}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        instagramHandle: e.target.value,
                      }))
                    }
                    placeholder="@foreverinbloom"
                    className="w-full px-3 py-2 rounded-xl border border-[#CBD5E1] text-xs"
                  />
                </div>
                <div className="p-3.5 rounded-xl bg-white border-2 border-[#D6D3C4] space-y-1">
                  <label className="text-xs font-bold text-[#0F172A]">
                    WhatsApp Number (with country code)
                  </label>
                  <input
                    type="text"
                    value={draft.whatsappNumber}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        whatsappNumber: e.target.value,
                      }))
                    }
                    placeholder="91XXXXXXXXXX"
                    className="w-full px-3 py-2 rounded-xl border border-[#CBD5E1] text-xs"
                  />
                </div>
              </div>

              <div className="space-y-2.5 pt-2 border-t border-[#D6D3C4]">
                <p className="text-xs font-bold text-[#14532D]">
                  Optional Custom Cut-Out Sticker Overrides (Leave blank if using
                  standard printed sheets)
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {[
                    { key: 'printingCost', label: `Printing cost (${sym}, internal)` },
                    { key: 'stickMaterialCost', label: `Stick cost (${sym}, internal)` },
                    { key: 'handlingCharge', label: `Handling charge (${sym}, internal)` },
                    {
                      key: 'sellingPricePerSticker',
                      label: `Selling price / cut-out (${sym})`,
                    },
                    { key: 'discountMinQty', label: 'Optional discount min qty' },
                    { key: 'discountPercent', label: 'Optional discount %' },
                  ].map((field) => (
                    <div
                      key={field.key}
                      className="p-3 rounded-xl bg-white border-2 border-[#D6D3C4] flex items-center justify-between gap-2"
                    >
                      <label className="text-xs font-semibold text-[#0F172A]">
                        {field.label}
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={cc[field.key as keyof typeof cc] ?? ''}
                        placeholder="Not set"
                        onChange={(e) =>
                          setDraft((prev) => ({
                            ...prev,
                            pricing: {
                              ...prev.pricing,
                              customCutoutSticker: {
                                ...prev.pricing.customCutoutSticker,
                                [field.key]: parseNullableNumber(e.target.value),
                              },
                            },
                          }))
                        }
                        className="w-24 px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] text-xs font-bold tabular-nums text-right"
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 bg-[#FFFFFF] border-t-2 border-[#D6D3C4] flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleExportJson}
              className="min-h-[40px] px-3.5 py-2 rounded-full border-2 border-[#D6D3C4] text-xs font-bold text-[#0F172A] hover:bg-[#F1ECE1] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" /> Export JSON
            </button>
            <button
              type="button"
              onClick={() => {
                onResetDefaults();
                onClose();
              }}
              className="min-h-[40px] px-3.5 py-2 rounded-full border-2 border-[#FECACA] text-xs font-bold text-[#B91C1C] hover:bg-[#FEF2F2] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Reset Defaults
            </button>
          </div>

          <div className="flex items-center gap-3">
            {savedNotice && (
              <span className="text-xs text-[#166534] font-bold">
                {savedNotice}
              </span>
            )}
            <button
              type="button"
              onClick={handleSave}
              className="min-h-[42px] px-5 py-2 rounded-full bg-[#D97706] text-white text-xs sm:text-sm font-bold hover:bg-[#B45309] inline-flex items-center gap-1.5 cursor-pointer game-btn-shadow"
            >
              <Save className="w-4 h-4" /> Save Configuration
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
