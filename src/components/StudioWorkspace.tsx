import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Crop,
  Flower2,
  ImagePlus,
  Minus,
  Plus,
  Receipt,
  RefreshCw,
  RotateCcw,
  RotateCw,
  ShieldCheck,
  Sparkles,
  Trash2,
  Wallet,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  BOW_STYLES,
  GYPSOPHILA_COLORS,
  NINE_SAMPLE_CAPTIONS,
  PHOTO_ARRANGEMENTS,
  REAL_BOUQUET_REFERENCE_IMAGE,
  RIBBON_COLORS,
  SAMPLE_PHOTOS,
  STICKER_CATEGORIES,
  STICKER_SHEET_THEMES,
  WRAPPING_MATERIALS,
  getAllStickers,
  getAllWrappings,
  getWrappingPrice,
} from '../data/studioCatalog';
import type {
  BouquetDesignState,
  BouquetPhoto,
  GypsophilaColorId,
  HandleBowSizeId,
  PriceBreakdown,
  StickerCategory,
  StickerLibraryItem,
  StickerPlacementType,
  StudioConfig,
  WrappingCategory,
} from '../types/bouquet';
import { getNextStickerSlot } from '../utils/bouquetLayout';
import {
  type BudgetSuggestionCard,
  applySuggestionToDesign,
} from '../utils/budgetSuggestions';
import { formatCurrency, getSelectedBouquetSize } from '../utils/pricing';
import { BouquetPreview } from './BouquetPreview';
import { BudgetSuggesterModal } from './BudgetSuggesterModal';
import { PhotoCropModal } from './PhotoCropModal';
import { PinterestBirthdayModal } from './PinterestBirthdayModal';
import { PriceCalculatorPanel } from './PriceCalculatorPanel';
import { RealStickerThumb } from './StickerGraphic';

type StudioTab = 'size' | 'photos' | 'wrap' | 'decor';

interface StudioWorkspaceProps {
  design: BouquetDesignState;
  config: StudioConfig;
  breakdown: PriceBreakdown;
  customerName?: string;
  designRef?: string;
  onUpdateDesign: (
    updater: (prev: BouquetDesignState) => BouquetDesignState
  ) => void;
  onBackToWelcome: () => void;
  onCompleteDesign: () => void;
  onStepChange?: (step: StudioTab) => void;
  onTrackAction?: (
    action:
      | 'uploaded_photos'
      | 'selected_wrapping'
      | 'added_flowers'
      | 'added_stickers'
      | 'customized_bouquet'
  ) => void;
  onRequestDeleteData?: () => void;
  previewSvgRef: React.RefObject<SVGSVGElement | null>;
}

const ACCEPTED_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error('Could not read file'));
    };
    reader.onerror = () => reject(new Error('File read error'));
    reader.readAsDataURL(file);
  });
}

function getSlotRangeForSize(sizeId: string): {
  defaultSlots: number;
  options: number[];
} {
  switch (sizeId) {
    case 'petite':
      return { defaultSlots: 5, options: [3, 4, 5] };
    case 'classic':
      return { defaultSlots: 9, options: [6, 7, 8, 9] };
    case 'signature':
      return { defaultSlots: 12, options: [10, 11, 12] };
    case 'grand':
      return { defaultSlots: 18, options: [13, 14, 15, 16, 17, 18] };
    default:
      return { defaultSlots: 9, options: [6, 7, 8, 9] };
  }
}

const PLACEMENT_OPTIONS: Array<{
  id: StickerPlacementType;
  short: string;
  label: string;
}> = [
  { id: 'wrapping-paper', short: 'On Wrap', label: 'Directly on Wrap (₹0 stick)' },
  { id: 'on-stick', short: 'On Stick', label: 'On Wooden Stick' },
  { id: 'around-flowers', short: 'Around Flowers', label: 'Around Flowers (₹0 stick)' },
];

export function StudioWorkspace({
  design,
  config,
  breakdown,
  customerName,
  designRef,
  onUpdateDesign,
  onBackToWelcome,
  onCompleteDesign,
  onStepChange,
  onTrackAction,
  onRequestDeleteData,
  previewSvgRef,
}: StudioWorkspaceProps) {
  const [activeTab, setActiveTabState] = useState<StudioTab>('size');
  const setActiveTab = (tab: StudioTab) => {
    setActiveTabState(tab);
    onStepChange?.(tab);
  };
  const [editingPhotoId, setEditingPhotoId] = useState<string | null>(null);
  const [selectedStickerId, setSelectedStickerId] = useState<string | null>(null);
  const [uploadNotice, setUploadNotice] = useState<string | null>(null);
  const [mobilePriceOpen, setMobilePriceOpen] = useState(false);
  const [showQuickStickers, setShowQuickStickers] = useState(false);
  const [previewZoom, setPreviewZoom] = useState<number>(1);
  const [activeWrapCat, setActiveWrapCat] = useState<WrappingCategory>('Light Colours');
  const [activeStickerCat, setActiveStickerCat] =
    useState<StickerCategory>('Birthday & Quotes');
  const [newStickerPlacement, setNewStickerPlacement] =
    useState<StickerPlacementType>('wrapping-paper');
  const [birthdayModalOpen, setBirthdayModalOpen] = useState(false);
  const [budgetModalOpen, setBudgetModalOpen] = useState(false);
  const [budgetAppliedNotice, setBudgetAppliedNotice] = useState<string | null>(
    null
  );

  const multiUploadRef = useRef<HTMLInputElement | null>(null);
  const replaceInputRef = useRef<HTMLInputElement | null>(null);
  const replaceTargetIdRef = useRef<string | null>(null);

  const sym = config.currencySymbol;
  const p = config.pricing;
  const selectedSize = getSelectedBouquetSize(config, design.bouquetSizeId);
  const activeSlotRange = getSlotRangeForSize(selectedSize.id);

  const allWrappings = useMemo(() => getAllWrappings(config), [config]);
  const allStickers = useMemo(() => getAllStickers(config), [config]);

  const filteredWrappings = useMemo(
    () => allWrappings.filter((w) => w.category === activeWrapCat),
    [allWrappings, activeWrapCat]
  );

  const filteredStickers = useMemo(
    () => allStickers.filter((s) => s.category === activeStickerCat),
    [allStickers, activeStickerCat]
  );

  const editingPhotoIndex = design.photos.findIndex(
    (ph) => ph.id === editingPhotoId
  );
  const editingPhoto =
    editingPhotoIndex >= 0 ? design.photos[editingPhotoIndex] : null;

  const selectedPlacedSticker =
    design.placedStickers.find((s) => s.id === selectedStickerId) ?? null;
  const selectedStickerMeta = selectedPlacedSticker
    ? allStickers.find((m) => m.id === selectedPlacedSticker.stickerId) ?? null
    : null;

  const hasOnlySamples =
    design.photos.length > 0 && design.photos.every((ph) => ph.isSample);

  const handleMultiFileUpload = async (
    files: FileList | null,
    replaceSamplesIfOnlySamples = true
  ) => {
    if (!files || files.length === 0) return;
    setUploadNotice(null);

    const validFiles = Array.from(files).filter((f) => {
      const ext = f.name.toLowerCase();
      return (
        ACCEPTED_TYPES.includes(f.type) ||
        ext.endsWith('.jpg') ||
        ext.endsWith('.jpeg') ||
        ext.endsWith('.png') ||
        ext.endsWith('.webp')
      );
    });

    if (validFiles.length === 0) {
      setUploadNotice('Please choose JPG, JPEG, PNG, or WEBP image files.');
      return;
    }

    const existingCount =
      replaceSamplesIfOnlySamples && hasOnlySamples ? 0 : design.photos.length;
    const remainingSlots = Math.max(0, 18 - existingCount);

    if (remainingSlots === 0) {
      setUploadNotice(
        'Your bouquet already holds the maximum of 18 photographs. Remove or replace one to add a new photo.'
      );
      return;
    }

    const toProcess = validFiles.slice(0, remainingSlots);
    const created: BouquetPhoto[] = [];

    for (const file of toProcess) {
      try {
        const dataUrl = await readFileAsDataUrl(file);
        created.push({
          id: `photo-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          src: dataUrl,
          name: file.name.replace(/\.[^/.]+$/, ''),
          isSample: false,
          laminated: true,
          cropX: 0,
          cropY: 0,
          zoom: 1,
          rotateOffset: 0,
          caption: '',
        });
      } catch {
        // Ignore single unreadable file
      }
    }

    if (created.length > 0) {
      onUpdateDesign((prev) => {
        const onlySamples =
          prev.photos.length > 0 && prev.photos.every((ph) => ph.isSample);
        const base =
          replaceSamplesIfOnlySamples && onlySamples ? [] : prev.photos;
        return {
          ...prev,
          photos: [...base, ...created],
        };
      });
      onTrackAction?.('uploaded_photos');

      if (validFiles.length > remainingSlots) {
        setUploadNotice(
          `Added ${created.length} photos (up to 18 photos fit in one bouquet).`
        );
      }
    }

    if (multiUploadRef.current) {
      multiUploadRef.current.value = '';
    }
  };

  const triggerReplacePhoto = (photoId: string) => {
    replaceTargetIdRef.current = photoId;
    replaceInputRef.current?.click();
  };

  const handleReplaceFileChange = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    const targetId = replaceTargetIdRef.current;
    if (!file || !targetId) return;

    try {
      const dataUrl = await readFileAsDataUrl(file);
      onUpdateDesign((prev) => ({
        ...prev,
        photos: prev.photos.map((ph) =>
          ph.id === targetId
            ? {
                ...ph,
                src: dataUrl,
                name: file.name.replace(/\.[^/.]+$/, ''),
                isSample: false,
                laminated: true,
                cropX: 0,
                cropY: 0,
                zoom: 1,
                rotateOffset: 0,
              }
            : ph
        ),
      }));
      onTrackAction?.('uploaded_photos');
    } catch {
      setUploadNotice('Unable to load that image file. Please try another.');
    } finally {
      e.target.value = '';
      replaceTargetIdRef.current = null;
    }
  };

  const handleLoadSampleCount = (count: number) => {
    setUploadNotice(null);
    const sampleItems: BouquetPhoto[] = Array.from({ length: count }, (_, idx) => {
      const s = SAMPLE_PHOTOS[idx % SAMPLE_PHOTOS.length];
      return {
        id: `sample-${Date.now()}-${idx}`,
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
    onUpdateDesign((prev) => ({
      ...prev,
      bouquetSizeId:
        count <= 5
          ? 'petite'
          : count <= 9
          ? 'classic'
          : count <= 12
          ? 'signature'
          : 'grand',
      targetPhotoSlots: count,
      photos: sampleItems,
    }));
  };

  const handleApplySignatureBouquetStyle = () => {
    setUploadNotice(null);
    onUpdateDesign((prev) => {
      const nextPhotos =
        prev.photos.length > 0 && prev.photos.some((ph) => !ph.isSample)
          ? prev.photos
          : Array.from({ length: 9 }, (_, idx) => {
              const s = SAMPLE_PHOTOS[idx % SAMPLE_PHOTOS.length];
              return {
                id: `sample-${Date.now()}-${idx}`,
                src: s.src,
                name: s.name,
                isSample: true,
                laminated: true,
                cropX: 0,
                cropY: 0,
                zoom: 1,
                rotateOffset: 0,
                caption: NINE_SAMPLE_CAPTIONS[idx % NINE_SAMPLE_CAPTIONS.length],
                orientation: 'auto' as const,
              };
            });

      return {
        ...prev,
        bouquetSizeId: 'classic',
        photoArrangement: 'signature-fan',
        targetPhotoSlots: Math.max(9, nextPhotos.length),
        photos: nextPhotos,
        wrappingMaterial: 'korean-plastic',
        wrappingPaperId: 'white-gold-border',
        wrappingSheetCount: 1,
        ribbonColorId: 'hot-pink',
        bowStyle: 'trailing',
        bowCount: 1,
        handleBowColorId: 'hot-pink',
        handleBowSize: 'large',
        gypsophilaColors: ['white', 'purple'],
        gypsophilaCoverage: 'small',
        stickerSheetCount: 1,
        stickerSheetThemeId: 'coquette-floral-sheet',
        personalMessage:
          prev.personalMessage.trim() || 'You make every moment feel like home',
      };
    });
    setActiveTab('photos');
  };

  const handleAddSingleSample = (sample: (typeof SAMPLE_PHOTOS)[number]) => {
    if (design.photos.length >= 18) {
      setUploadNotice('Maximum of 18 photographs reached.');
      return;
    }
    onUpdateDesign((prev) => ({
      ...prev,
      photos: [
        ...prev.photos,
        {
          id: `sample-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          src: sample.src,
          name: sample.name,
          isSample: true,
          laminated: true,
          cropX: 0,
          cropY: 0,
          zoom: 1,
          rotateOffset: 0,
          caption: sample.caption,
        },
      ],
    }));
  };

  const handleMovePhoto = (index: number, direction: -1 | 1) => {
    onUpdateDesign((prev) => {
      const target = index + direction;
      if (target < 0 || target >= prev.photos.length) return prev;
      const copy = [...prev.photos];
      const [item] = copy.splice(index, 1);
      copy.splice(target, 0, item);
      return { ...prev, photos: copy };
    });
  };

  const handleRemovePhoto = (photoId: string) => {
    onUpdateDesign((prev) => ({
      ...prev,
      photos: prev.photos.filter((ph) => ph.id !== photoId),
    }));
  };

  const handleSelectTopRibbon = (ribbonId: string | null) => {
    onUpdateDesign((prev) => {
      if (ribbonId === null) {
        return { ...prev, ribbonColorId: null, bowCount: 0 };
      }
      return {
        ...prev,
        ribbonColorId: ribbonId,
        bowCount: prev.bowCount > 0 ? prev.bowCount : 1,
      };
    });
  };

  const handleToggleGypsophilaColor = (colorId: GypsophilaColorId) => {
    onUpdateDesign((prev) => {
      const exists = prev.gypsophilaColors.includes(colorId);
      const next = exists
        ? prev.gypsophilaColors.filter((c) => c !== colorId)
        : [...prev.gypsophilaColors, colorId];
      return { ...prev, gypsophilaColors: next };
    });
    if (!design.gypsophilaColors.includes(colorId)) {
      onTrackAction?.('added_flowers');
    }
  };

  const handleAddPlacedSticker = (
    sticker: StickerLibraryItem,
    placementOverride?: StickerPlacementType
  ) => {
    const newId = `st-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const chosenPlacement = placementOverride ?? newStickerPlacement;
    onUpdateDesign((prev) => {
      const slot = getNextStickerSlot(prev.placedStickers.length);
      return {
        ...prev,
        placedStickers: [
          ...prev.placedStickers,
          {
            id: newId,
            stickerId: sticker.id,
            x: slot.x,
            y: slot.y,
            scale: slot.scale,
            rotate: slot.rotate,
            placement: chosenPlacement,
            pricingKind: 'individual',
          },
        ],
      };
    });
    setSelectedStickerId(newId);
    onTrackAction?.('added_stickers');
  };

  const handleAddBulkStickers = (
    selections: Array<{ sticker: StickerLibraryItem; qty: number }>,
    placement: StickerPlacementType
  ) => {
    onUpdateDesign((prev) => {
      const additions = [];
      let idx = prev.placedStickers.length;
      for (const { sticker, qty } of selections) {
        for (let i = 0; i < qty; i++) {
          const slot = getNextStickerSlot(idx++);
          additions.push({
            id: `st-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 5)}`,
            stickerId: sticker.id,
            x: slot.x,
            y: slot.y,
            scale: slot.scale,
            rotate: slot.rotate,
            placement,
            pricingKind: 'individual' as const,
          });
        }
      }
      if (additions.length > 0) {
        setSelectedStickerId(additions[additions.length - 1].id);
      }
      return {
        ...prev,
        placedStickers: [...prev.placedStickers, ...additions],
      };
    });
    if (selections.length > 0) {
      onTrackAction?.('added_stickers');
    }
  };

  const handleMoveSticker = (stickerId: string, x: number, y: number) => {
    onUpdateDesign((prev) => ({
      ...prev,
      placedStickers: prev.placedStickers.map((s) =>
        s.id === stickerId ? { ...s, x, y } : s
      ),
    }));
  };

  const handleUpdateSelectedSticker = (
    patch: Partial<{ scale: number; rotate: number; placement: StickerPlacementType }>
  ) => {
    if (!selectedStickerId) return;
    onUpdateDesign((prev) => ({
      ...prev,
      placedStickers: prev.placedStickers.map((s) =>
        s.id === selectedStickerId ? { ...s, ...patch } : s
      ),
    }));
  };

  const handleDuplicateSelectedSticker = () => {
    if (!selectedPlacedSticker) return;
    const newId = `st-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    onUpdateDesign((prev) => ({
      ...prev,
      placedStickers: [
        ...prev.placedStickers,
        {
          ...selectedPlacedSticker,
          id: newId,
          x: Math.min(500, selectedPlacedSticker.x + 26),
          y: Math.min(520, selectedPlacedSticker.y + 18),
        },
      ],
    }));
    setSelectedStickerId(newId);
  };

  const handleRemovePlacedSticker = (stickerId: string) => {
    onUpdateDesign((prev) => ({
      ...prev,
      placedStickers: prev.placedStickers.filter((s) => s.id !== stickerId),
    }));
    if (selectedStickerId === stickerId) setSelectedStickerId(null);
  };

  const tabs: Array<{ id: StudioTab; step: string; label: string }> = [
    { id: 'size', step: '01', label: 'Bouquet' },
    { id: 'photos', step: '02', label: 'Photos' },
    { id: 'wrap', step: '03', label: 'Wrap & Bows' },
    { id: 'decor', step: '04', label: 'Flowers & Stickers' },
  ];

  const tabOrder: StudioTab[] = ['size', 'photos', 'wrap', 'decor'];
  const currentTabIdx = tabOrder.indexOf(activeTab);

  const trackedSpend =
    breakdown.finalTotal !== null
      ? breakdown.finalTotal
      : breakdown.customizationTotal;
  const isOverBudget =
    design.budgetLimit !== null &&
    design.budgetLimit > 0 &&
    trackedSpend > design.budgetLimit;

  const hasGyp = design.gypsophilaColors.length > 0;
  const hasStickers =
    design.placedStickers.length > 0 || design.stickerSheetCount > 0;

  const activePlacementCase =
    hasGyp && hasStickers
      ? 'Smart layout: front & side gypsophila keeps every sticker clear'
      : hasGyp
      ? 'Fuller natural gypsophila woven around photos & sides'
      : hasStickers
      ? 'Drag any sticker directly on the bouquet to reposition'
      : 'Clean modern photo bouquet preview';

  const gypSmall1 = p.gypsophilaOneColorSmall;
  const gypSmall2 = p.gypsophilaOneColorSmall + p.gypsophilaExtraColorSmall;
  const gypSmall3 = p.gypsophilaOneColorSmall + 2 * p.gypsophilaExtraColorSmall;

  return (
    <div className="min-h-screen bg-[#FBF9F4] text-[#0F172A] pb-24 lg:pb-12">
      {/* Hidden native file inputs */}
      <input
        ref={multiUploadRef}
        type="file"
        accept="image/jpeg,image/jpg,image/png,image/webp"
        multiple
        onChange={(e) => handleMultiFileUpload(e.target.files, true)}
        className="hidden"
      />
      <input
        ref={replaceInputRef}
        type="file"
        accept="image/jpeg,image/jpg,image/png,image/webp"
        onChange={handleReplaceFileChange}
        className="hidden"
      />

      {/* Bold Studio Top Bar */}
      <header className="sticky top-0 z-30 bg-[#14532D] text-white shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={onBackToWelcome}
            className="min-h-[40px] inline-flex items-center gap-2 text-sm font-bold text-[#EDE9FE] hover:text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-4 h-4 text-[#DCFCE7]" />
            <span className="font-editorial text-xl font-bold text-white">
              {config.businessName}
            </span>
          </button>

          <nav
            className="hidden md:flex items-center gap-1 p-1 rounded-full bg-[#0F2E22]/65"
            aria-label="Studio steps"
          >
            {tabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === tab.id
                    ? 'bg-[#DCFCE7] text-[#0F172A]'
                    : 'text-[#DCFCE7] hover:text-white'
                }`}
              >
                {tab.step}. {tab.label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            {(customerName || designRef) && (
              <span className="hidden xl:inline-block px-3 py-1 rounded-full bg-white/15 text-[#DCFCE7] text-[11px] font-bold tabular-nums">
                {customerName ? `${customerName} · ` : ''}
                {designRef ?? ''}
              </span>
            )}
            <button
              type="button"
              onClick={onCompleteDesign}
              className="min-h-[38px] px-4 sm:px-5 py-1.5 rounded-full bg-[#D97706] text-white text-xs sm:text-sm font-extrabold hover:bg-[#B45309] active:scale-[0.98] transition-all whitespace-nowrap shrink-0 cursor-pointer game-btn-shadow"
            >
              Reveal Bouquet
            </button>
          </div>
        </div>
      </header>

      {/* Main Responsive 2-Column Studio */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-5 lg:pt-7">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          {/* LEFT COLUMN: LIVE BOUQUET PREVIEW */}
          <div className="lg:col-span-6 lg:sticky lg:top-20 space-y-5">
            <div className="bouquet-stage-surface rounded-3xl border-2 border-[#D6D3C4] p-4 sm:p-6 space-y-3.5 game-card-shadow">
              {/* Header + Zoom */}
              <div className="flex items-center justify-between gap-2 text-xs text-[#475569]">
                <div className="min-w-0">
                  <span className="font-extrabold text-[#14532D]">
                    Live Bouquet Preview
                  </span>
                  <span className="ml-2 font-semibold tabular-nums hidden sm:inline">
                    {design.photos.length} /{' '}
                    {Math.max(design.photos.length, design.targetPhotoSlots)}{' '}
                    spaces · {selectedSize.name}
                  </span>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      setPreviewZoom((z) => Math.max(0.85, +(z - 0.15).toFixed(2)))
                    }
                    className="w-8 h-8 rounded-full bg-[#FFFFFF] border-2 border-[#D6D3C4] flex items-center justify-center text-[#0F172A] hover:border-[#1E3A8A] cursor-pointer"
                    aria-label="Zoom out preview"
                  >
                    <ZoomOut className="w-3.5 h-3.5" />
                  </button>
                  <span className="min-w-[38px] text-center text-[11px] font-bold tabular-nums text-[#0F172A]">
                    {Math.round(previewZoom * 100)}%
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setPreviewZoom((z) => Math.min(1.5, +(z + 0.15).toFixed(2)))
                    }
                    className="w-8 h-8 rounded-full bg-[#FFFFFF] border-2 border-[#D6D3C4] flex items-center justify-center text-[#0F172A] hover:border-[#1E3A8A] cursor-pointer"
                    aria-label="Zoom in preview"
                  >
                    <ZoomIn className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <BouquetPreview
                design={design}
                config={config}
                svgRef={previewSvgRef}
                selectedPhotoId={editingPhotoId}
                selectedStickerId={selectedStickerId}
                onSelectPhoto={(photo) => setEditingPhotoId(photo.id)}
                onSelectSticker={setSelectedStickerId}
                onMoveSticker={handleMoveSticker}
                onEmptySlotClick={() => multiUploadRef.current?.click()}
                showEmptySlots
                zoom={previewZoom}
              />

              {/* Selected Sticker Edit Toolbar (Resize / Rotate / Placement / Duplicate / Remove) */}
              {selectedPlacedSticker && (
                <div className="p-3.5 rounded-2xl bg-[#FFFFFF] border-2 border-[#1E3A8A] shadow-sm space-y-2.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-extrabold text-[#1E40AF] truncate">
                      Selected: {selectedStickerMeta?.name ?? 'Sticker'} (drag to
                      move)
                    </span>
                    <button
                      type="button"
                      onClick={() => setSelectedStickerId(null)}
                      className="text-[#475569] hover:text-[#0F172A] cursor-pointer"
                      aria-label="Deselect sticker"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Placement Switcher */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    {PLACEMENT_OPTIONS.map((opt) => {
                      const active = selectedPlacedSticker.placement === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() =>
                            handleUpdateSelectedSticker({ placement: opt.id })
                          }
                          className={`min-h-[30px] px-2.5 rounded-full text-[11px] font-bold border transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#14532D] border-[#14532D] text-white'
                              : 'bg-[#FBF9F4] border-[#CBD5E1] text-[#334155]'
                          }`}
                        >
                          {opt.id === 'on-stick'
                            ? `${opt.short} (+${sym}${p.stickerWoodStickPrice})`
                            : opt.short}
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        handleUpdateSelectedSticker({
                          scale: Math.max(
                            0.5,
                            +(selectedPlacedSticker.scale - 0.12).toFixed(2)
                          ),
                        })
                      }
                      className="min-h-[32px] px-2.5 rounded-lg bg-[#F1ECE1] border border-[#D6D3C4] text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Minus className="w-3.5 h-3.5" /> Smaller
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleUpdateSelectedSticker({
                          scale: Math.min(
                            2.0,
                            +(selectedPlacedSticker.scale + 0.12).toFixed(2)
                          ),
                        })
                      }
                      className="min-h-[32px] px-2.5 rounded-lg bg-[#F1ECE1] border border-[#D6D3C4] text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" /> Larger
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleUpdateSelectedSticker({
                          rotate: selectedPlacedSticker.rotate - 10,
                        })
                      }
                      className="min-h-[32px] px-2.5 rounded-lg bg-[#F1ECE1] border border-[#D6D3C4] text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" /> Tilt L
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleUpdateSelectedSticker({
                          rotate: selectedPlacedSticker.rotate + 10,
                        })
                      }
                      className="min-h-[32px] px-2.5 rounded-lg bg-[#F1ECE1] border border-[#D6D3C4] text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <RotateCw className="w-3.5 h-3.5" /> Tilt R
                    </button>
                    <button
                      type="button"
                      onClick={handleDuplicateSelectedSticker}
                      className="min-h-[32px] px-2.5 rounded-lg bg-[#F1ECE1] border border-[#D6D3C4] text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" /> Copy
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleRemovePlacedSticker(selectedPlacedSticker.id)
                      }
                      className="min-h-[32px] px-2.5 rounded-lg bg-[#FEF2F2] border border-[#FCA5A5] text-xs font-bold text-[#B91C1C] inline-flex items-center gap-1 cursor-pointer ml-auto"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Remove
                    </button>
                  </div>
                </div>
              )}

              <p className="text-center text-xs font-medium text-[#475569]">
                {activePlacementCase}
              </p>

              {/* Quick Interactive Controls right inside Live Bouquet Preview */}
              <div className="pt-3.5 border-t-2 border-[#EFE8DA] space-y-3">
                {/* Row 1: Photo Spaces + Upload */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-xs font-bold text-[#0F172A] mr-0.5">
                      Spaces ({selectedSize.recommendedRange}):
                    </span>
                    {activeSlotRange.options.map((slotNum) => (
                      <button
                        key={slotNum}
                        type="button"
                        onClick={() =>
                          onUpdateDesign((prev) => ({
                            ...prev,
                            targetPhotoSlots: slotNum,
                          }))
                        }
                        className={`min-w-[34px] min-h-[34px] px-2 rounded-lg text-xs font-extrabold tabular-nums transition-colors cursor-pointer ${
                          design.targetPhotoSlots === slotNum
                            ? 'bg-[#1E3A8A] text-white'
                            : 'bg-[#FFFFFF] border-2 border-[#D6D3C4] text-[#0F172A] hover:border-[#1E3A8A]'
                        }`}
                      >
                        {slotNum}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => multiUploadRef.current?.click()}
                    className="min-h-[34px] px-3 py-1 rounded-full bg-[#D97706] text-white text-xs font-bold hover:bg-[#B45309] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <ImagePlus className="w-3.5 h-3.5" />
                    Add Photos
                  </button>
                </div>

                {/* Row 2: Multi-Colour Gypsophila Checkboxes + Coverage + Stickers */}
                <div className="flex flex-wrap items-center gap-2">
                  <div className="inline-flex flex-wrap items-center gap-1 bg-[#FFFFFF] p-1 rounded-2xl border-2 border-[#D6D3C4]">
                    <span className="text-[11px] font-bold text-[#166534] px-1.5 inline-flex items-center gap-1">
                      <Flower2 className="w-3.5 h-3.5" /> Gyp:
                    </span>
                    {GYPSOPHILA_COLORS.map((gc) => {
                      const checked = design.gypsophilaColors.includes(gc.id);
                      return (
                        <button
                          key={gc.id}
                          type="button"
                          onClick={() => handleToggleGypsophilaColor(gc.id)}
                          aria-pressed={checked}
                          className={`min-h-[28px] px-2 rounded-xl text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer transition-colors ${
                            checked
                              ? 'bg-[#14532D] text-white'
                              : 'bg-[#FBF9F4] text-[#334155] hover:bg-[#F1F5F9]'
                          }`}
                        >
                          <span
                            className="w-3 h-3 rounded-full border border-black/20 shrink-0"
                            style={{ backgroundColor: gc.swatch }}
                          />
                          {gc.id.charAt(0).toUpperCase() + gc.id.slice(1)}
                        </button>
                      );
                    })}
                    {design.gypsophilaColors.length > 0 && (
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateDesign((prev) => ({
                            ...prev,
                            gypsophilaCoverage:
                              prev.gypsophilaCoverage === 'small'
                                ? 'fuller'
                                : 'small',
                          }))
                        }
                        className="min-h-[28px] px-2 rounded-xl bg-[#EDE9FE] text-[#0F172A] text-[10px] font-extrabold uppercase cursor-pointer"
                      >
                        {design.gypsophilaCoverage === 'fuller'
                          ? 'Fuller'
                          : 'Small'}
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowQuickStickers((v) => !v)}
                    className={`min-h-[38px] px-3.5 py-1.5 rounded-full text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                      showQuickStickers || design.placedStickers.length > 0
                        ? 'bg-[#14532D] text-white'
                        : 'bg-[#FFFFFF] border-2 border-[#D6D3C4] text-[#0F172A] hover:border-[#14532D]'
                    }`}
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Stickers ({design.placedStickers.length})</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setBirthdayModalOpen(true)}
                    className="min-h-[38px] px-3.5 py-1.5 rounded-full bg-[#EDE9FE] border-2 border-[#DDD6FE] text-xs font-extrabold text-[#0F172A] hover:bg-[#DCFCE7] cursor-pointer"
                  >
                    More Stickers
                  </button>
                </div>

                {/* Expandable Real Sticker Cutouts Quick Tray */}
                {showQuickStickers && (
                  <div className="p-3 rounded-2xl bg-[#FFFFFF] border-2 border-[#D6D3C4] space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-bold text-[#0F172A]">
                        Tap a sticker ({formatCurrency(p.stickerSheet, sym)}/sheet of{' '}
                        {p.stickersPerSheet})
                      </span>
                      {design.placedStickers.length > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            onUpdateDesign((prev) => ({
                              ...prev,
                              placedStickers: [],
                            }));
                            setSelectedStickerId(null);
                          }}
                          className="font-bold text-[#DC2626] hover:underline cursor-pointer"
                        >
                          Clear ({design.placedStickers.length})
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-4 gap-2">
                      {allStickers.slice(0, 8).map((st) => (
                        <button
                          key={st.id}
                          type="button"
                          onClick={() =>
                            handleAddPlacedSticker(st, newStickerPlacement)
                          }
                          className="p-2 rounded-xl bg-[#334155]/10 border border-[#CBD5E1] hover:border-[#1E3A8A] flex flex-col items-center gap-1 cursor-pointer"
                        >
                          <RealStickerThumb src={st.src} alt={st.name} size={42} />
                          <span className="text-[10px] font-bold text-[#0F172A] text-center leading-tight truncate w-full">
                            {st.name}
                          </span>
                        </button>
                      ))}
                    </div>
                    <div className="flex items-center justify-between pt-1">
                      <button
                        type="button"
                        onClick={() => setBirthdayModalOpen(true)}
                        className="text-xs font-bold text-[#1E3A8A] hover:underline cursor-pointer"
                      >
                        Browse Birthday &amp; Quotes
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setShowQuickStickers(false);
                          setActiveTab('decor');
                        }}
                        className="text-xs font-bold text-[#14532D] hover:underline cursor-pointer"
                      >
                        See all {allStickers.length} stickers →
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Desktop Live Price Calculator */}
            <div className="hidden lg:block">
              <PriceCalculatorPanel
                design={design}
                config={config}
                breakdown={breakdown}
                onBudgetChange={(limit) =>
                  onUpdateDesign((prev) => ({ ...prev, budgetLimit: limit }))
                }
                onBasePriceChange={(price) =>
                  onUpdateDesign((prev) => ({ ...prev, customBasePrice: price }))
                }
                onOpenBudgetSuggester={() => setBudgetModalOpen(true)}
              />
            </div>
          </div>

          {/* RIGHT COLUMN: CUSTOMIZATION STUDIO */}
          <div className="lg:col-span-6 space-y-5">
            {/* Mobile Step Tabs */}
            <div
              className="grid grid-cols-4 gap-1 p-1 rounded-2xl bg-[#14532D] md:hidden"
              role="tablist"
              aria-label="Customization sections"
            >
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`min-h-[42px] px-1 py-2 rounded-xl text-[10px] font-extrabold transition-colors whitespace-nowrap truncate cursor-pointer ${
                    activeTab === tab.id
                      ? 'bg-[#DCFCE7] text-[#0F172A]'
                      : 'text-[#DCFCE7]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {budgetAppliedNotice && (
              <p
                role="status"
                className="text-xs font-bold text-[#14532D] bg-[#DCFCE7] border border-[#86EFAC] rounded-xl px-3.5 py-2.5"
              >
                {budgetAppliedNotice}
              </p>
            )}

            {/* === STEP 1: CHOOSE YOUR BOUQUET === */}
            {activeTab === 'size' && (
              <section className="bg-[#FFFFFF] rounded-3xl border-2 border-[#D6D3C4] p-5 sm:p-6 space-y-5 game-card-shadow">
                <div>
                  <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#14532D] text-white text-[11px] font-extrabold uppercase tracking-wider">
                    Step 01
                  </span>
                  <h2 className="font-editorial text-3xl font-bold text-[#0F172A] mt-2">
                    Choose Your Bouquet
                  </h2>
                  <p className="text-sm text-[#475569] mt-1">
                    Pick the bouquet size that fits your memories. Base bouquet
                    price stays separate from customisation charges.
                  </p>
                </div>

                {/* Optional Budget Guide Card */}
                <div className="p-4 rounded-2xl bg-[#EDE9FE]/70 border-2 border-[#DDD6FE] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <span className="w-10 h-10 rounded-xl bg-[#5B21B6] text-white flex items-center justify-center shrink-0">
                      <Wallet className="w-5 h-5" />
                    </span>
                    <div>
                      <p className="text-sm font-extrabold text-[#5B21B6]">
                        Have a budget in mind? (Optional)
                      </p>
                      <p className="text-xs text-[#334155] mt-0.5 leading-relaxed">
                        Choose a price range and we&apos;ll suggest matching
                        bouquet combos — or skip and design freely on your own.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setBudgetModalOpen(true)}
                    className="min-h-[40px] px-4 py-2 rounded-full bg-[#5B21B6] text-white text-xs font-extrabold hover:bg-[#4C1D95] transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Suggest for My Budget</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {config.bouquetSizes.map((size) => {
                    const isSelected = design.bouquetSizeId === size.id;
                    const range = getSlotRangeForSize(size.id);
                    return (
                      <button
                        key={size.id}
                        type="button"
                        onClick={() =>
                          onUpdateDesign((prev) => ({
                            ...prev,
                            bouquetSizeId: size.id,
                            targetPhotoSlots: range.defaultSlots,
                          }))
                        }
                        className={`text-left p-4 rounded-2xl border-2 transition-all cursor-pointer flex flex-col justify-between gap-3 ${
                          isSelected
                            ? 'bg-[#E0F2FE] border-[#1E3A8A] shadow-sm'
                            : 'bg-[#FBF9F4] border-[#D6D3C4] hover:border-[#14532D]'
                        }`}
                      >
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <p className="font-editorial text-xl font-bold text-[#0F172A]">
                              {size.name}
                            </p>
                            {isSelected && (
                              <span className="w-6 h-6 rounded-full bg-[#1E3A8A] text-white flex items-center justify-center shrink-0 mt-0.5">
                                <Check className="w-3.5 h-3.5" />
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-[#475569] mt-1 leading-relaxed">
                            {size.tagline}
                          </p>
                        </div>

                        <div className="pt-2.5 border-t border-[#D6D3C4] flex items-center justify-between text-xs">
                          <span className="text-[#0F172A] font-bold">
                            {size.recommendedRange}
                          </span>
                          <span className="font-extrabold text-[#14532D] tabular-nums">
                            {size.basePrice !== null
                              ? `Base ${formatCurrency(size.basePrice, sym)}`
                              : 'Base: On inquiry'}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Photo Spaces Selector */}
                <div className="p-4 rounded-2xl bg-[#F1ECE1] border-2 border-[#D6D3C4] flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-extrabold text-[#0F172A]">
                      Photo spaces in preview ({selectedSize.recommendedRange})
                    </p>
                    <p className="text-[11px] text-[#475569] mt-0.5">
                      Choose how many photo slots appear inside your bouquet
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {activeSlotRange.options.map((slotNum) => (
                      <button
                        key={slotNum}
                        type="button"
                        onClick={() =>
                          onUpdateDesign((prev) => ({
                            ...prev,
                            targetPhotoSlots: slotNum,
                          }))
                        }
                        className={`min-w-[40px] min-h-[40px] px-2.5 rounded-xl text-xs font-extrabold tabular-nums transition-colors cursor-pointer ${
                          design.targetPhotoSlots === slotNum
                            ? 'bg-[#1E3A8A] text-white'
                            : 'bg-[#FFFFFF] border-2 border-[#D6D3C4] text-[#0F172A] hover:border-[#1E3A8A]'
                        }`}
                      >
                        {slotNum}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Signature Real Bouquet Inspiration */}
                <div className="p-4 rounded-2xl bg-[#FBF9F4] border-2 border-[#14532D]/25 flex flex-col sm:flex-row items-center gap-4">
                  <img
                    src={REAL_BOUQUET_REFERENCE_IMAGE}
                    alt="Real handmade 9-photo Forever in Bloom bouquet"
                    referrerPolicy="no-referrer"
                    className="w-24 h-32 sm:w-22 sm:h-28 rounded-xl object-cover border-2 border-[#14532D]/30 shrink-0"
                  />
                  <div className="flex-1 text-center sm:text-left space-y-2">
                    <div>
                      <p className="font-editorial text-xl font-bold text-[#14532D]">
                        Signature 9-Photo Bouquet Look
                      </p>
                      <p className="text-xs text-[#475569] leading-relaxed mt-0.5">
                        Try our real handmade bouquet combo: 9 photos, White &amp;
                        Gold wrap, top &amp; handle bows, White &amp; Purple
                        gypsophila. Edit anything afterwards!
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleApplySignatureBouquetStyle}
                      className="min-h-[40px] px-4 py-2 rounded-full bg-[#14532D] text-white text-xs font-bold hover:bg-[#5B21B6] transition-colors cursor-pointer"
                    >
                      Try This 9-Photo Style
                    </button>
                  </div>
                </div>

                {/* Automatic Photo Printing + Lamination Table */}
                <div className="p-4 rounded-2xl bg-[#DCFCE7]/45 border-2 border-[#86EFAC]/50 text-xs text-[#0F172A] space-y-2">
                  <p className="font-extrabold uppercase tracking-wider text-[#166534]">
                    PHOTO PRINTING + LAMINATION (Included Automatically)
                  </p>
                  <p className="leading-relaxed">
                    Every photo automatically includes glossy printing (
                    <strong>
                      {formatCurrency(p.photoPrintSetPrice, sym)} / sheet
                    </strong>{' '}
                    of up to {p.photoPrintSetSize} photos), lamination, and one
                    wooden photo stick (
                    <strong>
                      {formatCurrency(p.photoLaminationAndStickPerPhoto, sym)} /
                      photo
                    </strong>
                    ).
                  </p>
                  <div className="grid grid-cols-3 sm:grid-cols-9 gap-1.5 pt-1 text-center tabular-nums">
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
                      <div
                        key={n}
                        className="py-1.5 px-1 rounded-lg bg-white border border-[#86EFAC]/40"
                      >
                        <span className="block text-[10px] font-semibold text-[#475569]">
                          {n} pic{n === 1 ? '' : 's'}
                        </span>
                        <span className="block text-xs font-extrabold text-[#166534]">
                          {sym}
                          {Math.ceil(n / p.photoPrintSetSize) *
                            p.photoPrintSetPrice +
                            n * p.photoLaminationAndStickPerPhoto}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </section>
            )}

            {/* === STEP 2: UPLOAD, ARRANGE, CROP PHOTOGRAPHS === */}
            {activeTab === 'photos' && (
              <section className="bg-[#FFFFFF] rounded-3xl border-2 border-[#D6D3C4] p-5 sm:p-6 space-y-5 game-card-shadow">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#1E3A8A] text-white text-[11px] font-extrabold uppercase tracking-wider">
                      Step 02
                    </span>
                    <h2 className="font-editorial text-3xl font-bold text-[#0F172A] mt-2">
                      Your Photographs
                    </h2>
                    <p className="text-sm text-[#475569] mt-1">
                      Upload your own memories (JPG, JPEG, PNG, WEBP) or try our
                      sample photos first.
                    </p>
                  </div>
                  <div className="text-right text-xs text-[#475569] tabular-nums">
                    <p className="font-extrabold text-[#0F172A]">
                      {design.photos.length} / 18 photos
                    </p>
                    <p className="font-bold text-[#166534]">
                      {formatCurrency(
                        breakdown.photoPrintingAndLaminationCost,
                        sym
                      )}{' '}
                      auto-total
                    </p>
                  </div>
                </div>

                {/* Upload Dropzone */}
                <div
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    handleMultiFileUpload(e.dataTransfer.files, true);
                  }}
                  className="rounded-2xl border-2 border-dashed border-[#1E3A8A]/50 bg-[#E0F2FE]/60 p-5 text-center space-y-3"
                >
                  <div className="w-12 h-12 rounded-2xl bg-[#1E3A8A] text-white flex items-center justify-center mx-auto">
                    <ImagePlus className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-[#0F172A]">
                      Upload photographs from your phone or computer
                    </p>
                    <p className="text-xs text-[#475569] mt-0.5">
                      Select multiple pictures at once · JPG, JPEG, PNG, WEBP
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() => multiUploadRef.current?.click()}
                      className="min-h-[44px] px-5 py-2.5 rounded-full bg-[#D97706] text-white text-xs sm:text-sm font-extrabold hover:bg-[#B45309] transition-colors cursor-pointer game-btn-shadow"
                    >
                      {hasOnlySamples
                        ? 'Upload My Photos (Replaces Samples)'
                        : 'Choose Photographs'}
                    </button>

                    {design.photos.length === 0 && (
                      <button
                        type="button"
                        onClick={() => handleLoadSampleCount(9)}
                        className="min-h-[44px] px-5 py-2.5 rounded-full bg-[#FFFFFF] border-2 border-[#14532D]/40 text-[#14532D] text-xs sm:text-sm font-bold hover:bg-[#EDE9FE] transition-colors cursor-pointer"
                      >
                        Try 9 Sample Photos
                      </button>
                    )}
                  </div>

                  <p className="text-[11px] font-medium text-[#334155] inline-flex items-center justify-center gap-1.5 pt-1">
                    <ShieldCheck className="w-3.5 h-3.5 text-[#14532D] shrink-0" />
                    Private in your browser — never published or shared.
                  </p>
                </div>

                {/* Automatic Inclusion Banner (NO lamination checkbox/toggle!) */}
                <div className="px-4 py-3 rounded-2xl bg-[#DCFCE7]/50 border border-[#86EFAC] flex items-center gap-2.5 text-xs font-bold text-[#166534]">
                  <Sparkles className="w-4 h-4 shrink-0 text-[#14532D]" />
                  <span>
                    PHOTO PRINTING + LAMINATION: Every photo automatically
                    includes glossy printing, lamination, and a wooden photo
                    stick.
                  </span>
                </div>

                {uploadNotice && (
                  <p className="text-xs font-bold text-[#B91C1C] bg-[#FEF2F2] border-2 border-[#FCA5A5] rounded-xl px-3.5 py-2.5">
                    {uploadNotice}
                  </p>
                )}

                {/* 4 Photo Arrangement Styles */}
                <div className="space-y-2.5">
                  <p className="text-xs font-extrabold uppercase tracking-wider text-[#0F172A]">
                    Photo Arrangement Style
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    {PHOTO_ARRANGEMENTS.map((arr) => {
                      const active = design.photoArrangement === arr.id;
                      return (
                        <button
                          key={arr.id}
                          type="button"
                          onClick={() =>
                            onUpdateDesign((prev) => ({
                              ...prev,
                              photoArrangement: arr.id,
                            }))
                          }
                          className={`text-left p-3 rounded-xl border-2 transition-all cursor-pointer ${
                            active
                              ? 'bg-[#E0F2FE] border-[#1E3A8A]'
                              : 'bg-[#FBF9F4] border-[#D6D3C4] hover:border-[#14532D]'
                          }`}
                        >
                          <p className="text-xs font-bold text-[#0F172A]">
                            {arr.name}
                          </p>
                          <p className="text-[11px] text-[#475569] leading-snug mt-0.5">
                            {arr.description}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Quick Sample Presets */}
                <div className="p-3.5 rounded-2xl bg-[#F1ECE1] border-2 border-[#D6D3C4] space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-extrabold text-[#0F172A]">
                      Quick Sample Layouts
                    </p>
                    <button
                      type="button"
                      onClick={handleApplySignatureBouquetStyle}
                      className="text-xs font-bold text-[#14532D] hover:underline cursor-pointer"
                    >
                      Apply full 9-photo look
                    </button>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { count: 5, label: '5 Photos', sub: `${sym}${p.photoPrintSetPrice + 5 * p.photoLaminationAndStickPerPhoto}` },
                      { count: 9, label: '9 Photos', sub: `${sym}${p.photoPrintSetPrice + 9 * p.photoLaminationAndStickPerPhoto}` },
                      { count: 12, label: '12 Photos', sub: `${sym}${2 * p.photoPrintSetPrice + 12 * p.photoLaminationAndStickPerPhoto}` },
                    ].map((preset) => (
                      <button
                        key={preset.count}
                        type="button"
                        onClick={() => handleLoadSampleCount(preset.count)}
                        className={`min-h-[46px] px-2.5 py-2 rounded-xl border-2 text-center transition-colors cursor-pointer ${
                          design.photos.length === preset.count
                            ? 'bg-[#1E3A8A] border-[#1E3A8A] text-white'
                            : 'bg-[#FFFFFF] border-[#D6D3C4] text-[#0F172A] hover:border-[#1E3A8A]'
                        }`}
                      >
                        <span className="block text-xs font-bold">
                          {preset.label}
                        </span>
                        <span className="block text-[10px] opacity-80 tabular-nums">
                          {preset.sub}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Sample Photo Tray */}
                <div className="space-y-2">
                  <p className="text-xs font-bold text-[#475569]">
                    Or tap a sample photo to add:
                  </p>
                  <div className="grid grid-cols-5 gap-2">
                    {SAMPLE_PHOTOS.map((sample) => (
                      <button
                        key={sample.id}
                        type="button"
                        onClick={() => handleAddSingleSample(sample)}
                        className="group relative aspect-[3/4] rounded-xl overflow-hidden border-2 border-[#D6D3C4] hover:border-[#D97706] transition-all cursor-pointer bg-[#F1ECE1]"
                        title={`Add sample: ${sample.name}`}
                      >
                        <img
                          src={sample.src}
                          alt={sample.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                        />
                        <span className="absolute inset-x-0 bottom-0 bg-[#0F172A]/75 text-white text-[10px] py-0.5 font-bold">
                          + Add
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Active Photographs List */}
                {design.photos.length > 0 && (
                  <div className="space-y-3 pt-2 border-t-2 border-[#F1EAE0]">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-sm font-extrabold text-[#0F172A]">
                          Your Bouquet Photographs ({design.photos.length})
                        </p>
                        <p className="text-xs font-medium text-[#166534]">
                          All photos auto-laminated &amp; mounted on wooden sticks
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateDesign((prev) => ({ ...prev, photos: [] }))
                        }
                        className="px-2.5 py-1.5 rounded-lg text-xs font-bold text-[#DC2626] hover:bg-[#FEF2F2] cursor-pointer"
                      >
                        Clear All Photos
                      </button>
                    </div>

                    <div className="space-y-2.5">
                      {design.photos.map((photo, idx) => (
                        <div
                          key={photo.id}
                          className="p-3 rounded-2xl bg-[#FBF9F4] border-2 border-[#D6D3C4] flex items-center gap-3"
                        >
                          <button
                            type="button"
                            onClick={() => setEditingPhotoId(photo.id)}
                            className="relative w-14 h-16 rounded-lg overflow-hidden border-2 border-[#CBD5E1] bg-[#FFFFFF] shrink-0 cursor-pointer"
                            title="Preview, crop, and rotate photo"
                          >
                            <img
                              src={photo.src}
                              alt={photo.name}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                              style={{
                                transform: `translate(${photo.cropX}%, ${photo.cropY}%) scale(${photo.zoom}) rotate(${photo.rotateOffset ?? 0}deg)`,
                              }}
                            />
                            <div className="absolute inset-0 lamination-sheen pointer-events-none" />
                          </button>

                          <div className="flex-1 min-w-0 space-y-2">
                            <div className="flex items-center justify-between gap-2">
                              <p className="text-xs sm:text-sm font-bold text-[#0F172A] truncate">
                                #{idx + 1} · {photo.name}
                                {photo.isSample ? ' (Sample)' : ''}
                              </p>
                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  type="button"
                                  disabled={idx === 0}
                                  onClick={() => handleMovePhoto(idx, -1)}
                                  className="w-8 h-8 rounded-lg border border-[#CBD5E1] bg-[#FFFFFF] flex items-center justify-center text-[#0F172A] disabled:opacity-35 hover:bg-[#F1ECE1] cursor-pointer disabled:cursor-not-allowed"
                                  aria-label={`Move photo ${idx + 1} earlier`}
                                >
                                  <ChevronLeft className="w-4 h-4" />
                                </button>
                                <button
                                  type="button"
                                  disabled={idx === design.photos.length - 1}
                                  onClick={() => handleMovePhoto(idx, 1)}
                                  className="w-8 h-8 rounded-lg border border-[#CBD5E1] bg-[#FFFFFF] flex items-center justify-center text-[#0F172A] disabled:opacity-35 hover:bg-[#F1ECE1] cursor-pointer disabled:cursor-not-allowed"
                                  aria-label={`Move photo ${idx + 1} later`}
                                >
                                  <ChevronRight className="w-4 h-4" />
                                </button>
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => setEditingPhotoId(photo.id)}
                                className="min-h-[34px] px-2.5 py-1 rounded-lg bg-[#FFFFFF] border border-[#CBD5E1] text-xs font-bold text-[#0F172A] hover:border-[#1E3A8A] inline-flex items-center gap-1 cursor-pointer"
                              >
                                <Crop className="w-3.5 h-3.5 text-[#1E3A8A]" />
                                Crop / Rotate
                              </button>
                              <button
                                type="button"
                                onClick={() => triggerReplacePhoto(photo.id)}
                                className="min-h-[34px] px-2.5 py-1 rounded-lg bg-[#FFFFFF] border border-[#CBD5E1] text-xs font-bold text-[#0F172A] hover:border-[#14532D] inline-flex items-center gap-1 cursor-pointer"
                              >
                                <RefreshCw className="w-3.5 h-3.5 text-[#14532D]" />
                                Replace
                              </button>
                              <button
                                type="button"
                                onClick={() => handleRemovePhoto(photo.id)}
                                className="min-h-[34px] px-2 py-1 rounded-lg bg-[#FEF2F2] border border-[#FCA5A5] text-xs text-[#B91C1C] hover:bg-[#FEE2E2] inline-flex items-center gap-1 cursor-pointer ml-auto"
                                aria-label={`Remove photo ${idx + 1}`}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </section>
            )}

            {/* === STEP 3: WRAPPING, SHEET COUNT, DECORATIVE TOP BOW & HANDLE SATIN BOW === */}
            {activeTab === 'wrap' && (
              <section className="bg-[#FFFFFF] rounded-3xl border-2 border-[#D6D3C4] p-5 sm:p-6 space-y-6 game-card-shadow">
                <div>
                  <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#14532D] text-white text-[11px] font-extrabold uppercase tracking-wider">
                    Step 03
                  </span>
                  <h2 className="font-editorial text-3xl font-bold text-[#0F172A] mt-2">
                    Wrapping &amp; Satin Bows
                  </h2>
                  <p className="text-sm text-[#475569] mt-1">
                    Pick your wrapping texture &amp; sheet count, then customise
                    your top collar bow and handle satin bow independently.
                  </p>
                </div>

                {/* Wrapping Material Selector */}
                <div className="space-y-2.5">
                  <p className="text-xs font-extrabold uppercase tracking-wider text-[#0F172A]">
                    Wrapping Material Texture
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {WRAPPING_MATERIALS.map((mat) => {
                      const active = design.wrappingMaterial === mat.id;
                      const surcharge =
                        p.wrappingMaterialSurcharges?.[mat.id] ?? 0;
                      return (
                        <button
                          key={mat.id}
                          type="button"
                          onClick={() =>
                            onUpdateDesign((prev) => ({
                              ...prev,
                              wrappingMaterial: mat.id,
                            }))
                          }
                          className={`text-left p-3.5 rounded-2xl border-2 transition-all cursor-pointer ${
                            active
                              ? 'bg-[#E0F2FE] border-[#1E3A8A]'
                              : 'bg-[#FBF9F4] border-[#D6D3C4] hover:border-[#14532D]'
                          }`}
                        >
                          <p className="text-xs font-bold text-[#0F172A]">
                            {mat.shortLabel}
                            {surcharge > 0 ? ` (+${sym}${surcharge})` : ''}
                          </p>
                          <p className="text-[11px] text-[#475569] mt-1 leading-snug">
                            {mat.description}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Wrapping Category Tabs & Swatches */}
                <div className="space-y-3 pt-2 border-t-2 border-[#F1EAE0]">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-extrabold text-[#0F172A]">
                      Wrapping Colours &amp; Designs
                    </p>
                    {design.wrappingPaperId && (
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateDesign((prev) => ({
                            ...prev,
                            wrappingPaperId: null,
                          }))
                        }
                        className="text-xs font-bold text-[#DC2626] hover:underline cursor-pointer"
                      >
                        Remove wrapping
                      </button>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {(
                      [
                        'Light Colours',
                        'Dark Colours',
                        'Premium Designs',
                      ] as WrappingCategory[]
                    ).map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setActiveWrapCat(cat)}
                        className={`min-h-[38px] px-4 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                          activeWrapCat === cat
                            ? 'bg-[#14532D] text-white'
                            : 'bg-[#FBF9F4] border-2 border-[#D6D3C4] text-[#0F172A] hover:border-[#14532D]'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                    {filteredWrappings.map((wrap) => {
                      const active = design.wrappingPaperId === wrap.id;
                      const price = getWrappingPrice(wrap.id, config);
                      const isGold =
                        wrap.pattern === 'gold-border' ||
                        wrap.pattern === 'gold-detail';
                      return (
                        <button
                          key={wrap.id}
                          type="button"
                          onClick={() => {
                            onUpdateDesign((prev) => ({
                              ...prev,
                              wrappingPaperId: active ? null : wrap.id,
                              wrappingMaterial:
                                !active && wrap.defaultMaterial
                                  ? wrap.defaultMaterial
                                  : prev.wrappingMaterial,
                            }));
                            if (!active) onTrackAction?.('selected_wrapping');
                          }}
                          className={`p-3 rounded-2xl border-2 text-left transition-all cursor-pointer flex items-center gap-2.5 ${
                            active
                              ? 'bg-[#E0F2FE] border-[#1E3A8A]'
                              : 'bg-[#FBF9F4] border-[#D6D3C4] hover:border-[#14532D]'
                          }`}
                        >
                          <span
                            className="w-10 h-10 rounded-xl shrink-0 relative overflow-hidden"
                            style={{
                              backgroundColor: wrap.primaryColor,
                              border: isGold
                                ? '2.5px solid #C8A96B'
                                : `1px solid ${wrap.edgeColor}`,
                              backgroundImage: wrap.customImageUrl
                                ? `url(${wrap.customImageUrl})`
                                : undefined,
                              backgroundSize: 'cover',
                            }}
                          />
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-[#0F172A] leading-tight truncate">
                              {wrap.name}
                            </p>
                            <p className="text-[11px] font-bold text-[#14532D] tabular-nums mt-0.5">
                              {price !== null
                                ? `${formatCurrency(price, sym)}/sheet`
                                : 'Confirm price'}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Wrapping Sheet Count Stepper (1–4 sheets) */}
                  {design.wrappingPaperId && (
                    <div className="flex items-center justify-between p-3.5 rounded-2xl bg-[#F1ECE1] border-2 border-[#D6D3C4]">
                      <div>
                        <p className="text-xs font-extrabold text-[#0F172A]">
                          Number of Wrapping Sheets
                        </p>
                        <p className="text-[11px] text-[#475569]">
                          Add extra sheets for fuller layered wings
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateDesign((prev) => ({
                              ...prev,
                              wrappingSheetCount: Math.max(
                                1,
                                prev.wrappingSheetCount - 1
                              ),
                            }))
                          }
                          className="w-9 h-9 rounded-full border-2 border-[#CBD5E1] bg-white flex items-center justify-center cursor-pointer"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="min-w-[24px] text-center text-sm font-extrabold tabular-nums">
                          {design.wrappingSheetCount}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateDesign((prev) => ({
                              ...prev,
                              wrappingSheetCount: Math.min(
                                4,
                                prev.wrappingSheetCount + 1
                              ),
                            }))
                          }
                          className="w-9 h-9 rounded-full bg-[#1E3A8A] text-white flex items-center justify-center cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* DECORATIVE TOP BOW (Independent!) */}
                <div className="space-y-3.5 pt-4 border-t-2 border-[#F1EAE0]">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-extrabold text-[#0F172A]">
                        Decorative Top Bow ({formatCurrency(p.decorativeTopBow, sym)}{' '}
                        / bow)
                      </p>
                      <p className="text-xs text-[#475569]">
                        Tied at the bouquet collar waist · completely separate
                        from the handle bow
                      </p>
                    </div>
                    {design.ribbonColorId && design.bowCount > 0 && (
                      <button
                        type="button"
                        onClick={() => handleSelectTopRibbon(null)}
                        className="text-xs font-bold text-[#DC2626] hover:underline cursor-pointer"
                      >
                        Remove top bow
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                    {RIBBON_COLORS.map((rib) => {
                      const active =
                        design.ribbonColorId === rib.id && design.bowCount > 0;
                      return (
                        <button
                          key={rib.id}
                          type="button"
                          onClick={() =>
                            handleSelectTopRibbon(active ? null : rib.id)
                          }
                          className={`p-2 rounded-xl border-2 flex flex-col items-center gap-1 transition-all cursor-pointer ${
                            active
                              ? 'bg-[#E0F2FE] border-[#1E3A8A]'
                              : 'bg-[#FBF9F4] border-[#D6D3C4] hover:border-[#14532D]'
                          }`}
                        >
                          <span
                            className="w-6 h-6 rounded-full border border-black/15"
                            style={{ backgroundColor: rib.color }}
                          />
                          <span className="text-[10px] font-bold text-[#0F172A] text-center leading-tight">
                            {rib.name}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {design.ribbonColorId && design.bowCount > 0 && (
                    <div className="space-y-3 pt-1">
                      <div className="grid grid-cols-3 gap-2">
                        {BOW_STYLES.map((st) => (
                          <button
                            key={st.id}
                            type="button"
                            onClick={() =>
                              onUpdateDesign((prev) => ({
                                ...prev,
                                bowStyle: st.id,
                              }))
                            }
                            className={`p-2.5 rounded-xl border-2 text-center text-xs font-bold cursor-pointer ${
                              design.bowStyle === st.id
                                ? 'bg-[#1E3A8A] border-[#1E3A8A] text-white'
                                : 'bg-[#FBF9F4] border-[#D6D3C4] text-[#0F172A]'
                            }`}
                          >
                            {st.name}
                          </button>
                        ))}
                      </div>

                      <div className="flex items-center justify-between p-3 rounded-xl bg-[#F1ECE1] border-2 border-[#D6D3C4]">
                        <span className="text-xs font-bold text-[#0F172A]">
                          Number of top bows (main + mini accents)
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateDesign((prev) => ({
                                ...prev,
                                bowCount: Math.max(0, prev.bowCount - 1),
                              }))
                            }
                            className="w-8 h-8 rounded-full border border-[#CBD5E1] bg-white flex items-center justify-center cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="min-w-[24px] text-center text-sm font-extrabold tabular-nums">
                            {design.bowCount}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateDesign((prev) => ({
                                ...prev,
                                bowCount: Math.min(3, prev.bowCount + 1),
                              }))
                            }
                            className="w-8 h-8 rounded-full bg-[#1E3A8A] text-white flex items-center justify-center cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* HANDLE SATIN BOW (NEW SEPARATE SECTION!) */}
                <div className="space-y-3.5 pt-4 border-t-2 border-[#F1EAE0] bg-[#EDE9FE]/70 -mx-5 sm:-mx-6 px-5 sm:px-6 pb-5 rounded-b-3xl">
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-3">
                    <div>
                      <p className="text-sm font-extrabold uppercase tracking-wide text-[#14532D]">
                        HANDLE SATIN BOW (Optional)
                      </p>
                      <p className="text-xs text-[#475569]">
                        Tied visibly around the lower bouquet handle · Small{' '}
                        {formatCurrency(p.handleBowSmall, sym)} · Large{' '}
                        {formatCurrency(p.handleBowLarge, sym)}
                      </p>
                    </div>
                    {design.handleBowColorId && (
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateDesign((prev) => ({
                            ...prev,
                            handleBowColorId: null,
                          }))
                        }
                        className="text-xs font-bold text-[#DC2626] hover:underline cursor-pointer"
                      >
                        Remove handle bow
                      </button>
                    )}
                  </div>

                  {/* Size Toggle */}
                  <div className="grid grid-cols-2 gap-2.5">
                    {(
                      [
                        {
                          id: 'small' as HandleBowSizeId,
                          label: `Small Satin Bow · ${formatCurrency(p.handleBowSmall, sym)}`,
                        },
                        {
                          id: 'large' as HandleBowSizeId,
                          label: `Large Satin Bow · ${formatCurrency(p.handleBowLarge, sym)}`,
                        },
                      ]
                    ).map((sz) => {
                      const active = design.handleBowSize === sz.id;
                      return (
                        <button
                          key={sz.id}
                          type="button"
                          onClick={() =>
                            onUpdateDesign((prev) => ({
                              ...prev,
                              handleBowSize: sz.id,
                            }))
                          }
                          className={`min-h-[42px] px-3 py-2 rounded-xl border-2 text-xs font-extrabold cursor-pointer transition-colors ${
                            active
                              ? 'bg-[#14532D] border-[#14532D] text-white'
                              : 'bg-[#FFFFFF] border-[#D6D3C4] text-[#0F172A]'
                          }`}
                        >
                          {sz.label}
                        </button>
                      );
                    })}
                  </div>

                  {/* Handle Bow Colour Picker */}
                  <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                    {RIBBON_COLORS.map((rib) => {
                      const active = design.handleBowColorId === rib.id;
                      return (
                        <button
                          key={`handle-${rib.id}`}
                          type="button"
                          onClick={() =>
                            onUpdateDesign((prev) => ({
                              ...prev,
                              handleBowColorId: active ? null : rib.id,
                            }))
                          }
                          className={`p-2 rounded-xl border-2 flex flex-col items-center gap-1 transition-all cursor-pointer ${
                            active
                              ? 'bg-[#FFFFFF] border-[#D97706] ring-2 ring-[#D97706]/30'
                              : 'bg-[#FFFFFF] border-[#D6D3C4] hover:border-[#14532D]'
                          }`}
                        >
                          <span
                            className="w-6 h-6 rounded-full border border-black/15"
                            style={{ backgroundColor: rib.color }}
                          />
                          <span className="text-[10px] font-bold text-[#0F172A] text-center leading-tight">
                            {rib.name}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </section>
            )}

            {/* === STEP 4: MULTI-COLOUR GYPSOPHILA, STICKERS WITH PLACEMENT & MESSAGE CARD === */}
            {activeTab === 'decor' && (
              <section className="bg-[#FFFFFF] rounded-3xl border-2 border-[#D6D3C4] p-5 sm:p-6 space-y-6 game-card-shadow">
                <div>
                  <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#14532D] text-white text-[11px] font-extrabold uppercase tracking-wider">
                    Step 04
                  </span>
                  <h2 className="font-editorial text-3xl font-bold text-[#0F172A] mt-2">
                    Flowers, Stickers &amp; Note
                  </h2>
                  <p className="text-sm text-[#475569] mt-1">
                    Blend multiple gypsophila colours, place real stickers on
                    the wrap or on wooden sticks, and add a personal note card.
                  </p>
                </div>

                {/* Multi-Colour Gypsophila Checkboxes + Coverage Selector */}
                <div className="p-4 rounded-2xl bg-[#DCFCE7]/35 border-2 border-[#86EFAC]/60 space-y-3.5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-extrabold text-[#0F172A] flex items-center gap-1.5">
                        <Flower2 className="w-4 h-4 text-[#14532D]" />
                        Gypsophila (Baby&apos;s Breath)
                      </p>
                      <p className="text-xs text-[#334155] mt-0.5">
                        Mix 1, 2, or all 3 colours · Small: {sym}
                        {gypSmall1} / {sym}
                        {gypSmall2} / {sym}
                        {gypSmall3} · Fuller adds +{sym}
                        {p.gypsophilaFullerExtraPerColor}/colour
                      </p>
                    </div>
                    {design.gypsophilaColors.length > 0 && (
                      <span className="px-2.5 py-1 rounded-full bg-[#14532D] text-white text-xs font-extrabold tabular-nums">
                        +{formatCurrency(breakdown.gypsophilaCost, sym)}
                      </span>
                    )}
                  </div>

                  {/* Multi-colour Checkboxes */}
                  <div className="grid grid-cols-3 gap-2">
                    {GYPSOPHILA_COLORS.map((gc) => {
                      const checked = design.gypsophilaColors.includes(gc.id);
                      return (
                        <label
                          key={gc.id}
                          className={`p-2.5 rounded-xl border-2 flex items-center gap-2 cursor-pointer transition-all ${
                            checked
                              ? 'bg-[#FFFFFF] border-[#14532D] ring-2 ring-[#14532D]/25'
                              : 'bg-[#FFFFFF]/80 border-[#CBD5E1] hover:border-[#14532D]'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => handleToggleGypsophilaColor(gc.id)}
                            className="w-4 h-4 accent-[#14532D] cursor-pointer"
                          />
                          <span
                            className="w-5 h-5 rounded-full border border-black/15 shrink-0"
                            style={{ backgroundColor: gc.swatch }}
                          />
                          <span className="text-xs font-bold text-[#0F172A] truncate">
                            {gc.id.charAt(0).toUpperCase() + gc.id.slice(1)}
                          </span>
                        </label>
                      );
                    })}
                  </div>

                  {/* Coverage Toggle */}
                  {design.gypsophilaColors.length > 0 && (
                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateDesign((prev) => ({
                            ...prev,
                            gypsophilaCoverage: 'small',
                          }))
                        }
                        className={`min-h-[40px] px-3 py-2 rounded-xl border-2 text-xs font-bold cursor-pointer ${
                          design.gypsophilaCoverage === 'small'
                            ? 'bg-[#14532D] border-[#14532D] text-white'
                            : 'bg-white border-[#CBD5E1] text-[#0F172A]'
                        }`}
                      >
                        Small amount (Standard)
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateDesign((prev) => ({
                            ...prev,
                            gypsophilaCoverage: 'fuller',
                          }))
                        }
                        className={`min-h-[40px] px-3 py-2 rounded-xl border-2 text-xs font-bold cursor-pointer ${
                          design.gypsophilaCoverage === 'fuller'
                            ? 'bg-[#14532D] border-[#14532D] text-white'
                            : 'bg-white border-[#CBD5E1] text-[#0F172A]'
                        }`}
                      >
                        Fuller coverage (+{sym}
                        {p.gypsophilaFullerExtraPerColor}/colour)
                      </button>
                    </div>
                  )}
                </div>

                {/* Printed Sticker Sheets */}
                <div className="space-y-3 pt-2 border-t-2 border-[#F1EAE0]">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-extrabold text-[#0F172A]">
                        Printed Sticker Sheets (
                        {formatCurrency(p.stickerSheet, sym)} / sheet)
                      </p>
                      <p className="text-xs text-[#475569]">
                        Up to {p.stickersPerSheet} cutout stickers per sheet ·
                        extra manual sheets optional
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateDesign((prev) => ({
                            ...prev,
                            stickerSheetCount: Math.max(
                              0,
                              prev.stickerSheetCount - 1
                            ),
                          }))
                        }
                        className="w-9 h-9 rounded-full border-2 border-[#CBD5E1] bg-white flex items-center justify-center cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="min-w-[22px] text-center text-sm font-extrabold tabular-nums">
                        {design.stickerSheetCount}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateDesign((prev) => ({
                            ...prev,
                            stickerSheetCount: prev.stickerSheetCount + 1,
                          }))
                        }
                        className="w-9 h-9 rounded-full bg-[#14532D] text-white flex items-center justify-center cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {STICKER_SHEET_THEMES.map((theme) => {
                      const active = design.stickerSheetThemeId === theme.id;
                      return (
                        <button
                          key={theme.id}
                          type="button"
                          onClick={() =>
                            onUpdateDesign((prev) => ({
                              ...prev,
                              stickerSheetThemeId: theme.id,
                            }))
                          }
                          className={`p-2 rounded-xl border-2 text-left transition-all cursor-pointer ${
                            active
                              ? 'bg-[#E0F2FE] border-[#1E3A8A]'
                              : 'bg-[#FBF9F4] border-[#D6D3C4] hover:border-[#14532D]'
                          }`}
                        >
                          <div className="aspect-[4/3] rounded-lg bg-[#E2E8F0] overflow-hidden mb-1.5">
                            <img
                              src={theme.previewImage}
                              alt={theme.name}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <p className="text-[11px] font-bold text-[#0F172A] leading-tight truncate">
                            {theme.name}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Real Pinterest Cutout Stickers Browser + Placement Selector */}
                <div className="space-y-3 pt-4 border-t-2 border-[#F1EAE0]">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-extrabold text-[#0F172A]">
                        Place Real Cutout Stickers
                      </p>
                      <p className="text-xs text-[#475569]">
                        Choose placement below — wooden sticks (+{sym}
                        {p.stickerWoodStickPrice}) apply ONLY to “On Wooden
                        Stick”!
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setBirthdayModalOpen(true)}
                      className="min-h-[38px] px-4 py-1.5 rounded-full bg-[#EDE9FE] border-2 border-[#DDD6FE] text-[#0F172A] text-xs font-extrabold hover:bg-[#DCFCE7] cursor-pointer whitespace-nowrap"
                    >
                      More Birthday &amp; Quotes
                    </button>
                  </div>

                  {/* Placement Selector for New Stickers */}
                  <div className="p-3 rounded-2xl bg-[#F1ECE1] border-2 border-[#D6D3C4] space-y-2">
                    <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#0F172A]">
                      Where to place new stickers:
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {PLACEMENT_OPTIONS.map((opt) => {
                        const active = newStickerPlacement === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setNewStickerPlacement(opt.id)}
                            className={`min-h-[34px] px-3 rounded-full border-2 text-xs font-bold cursor-pointer transition-colors ${
                              active
                                ? 'bg-[#14532D] border-[#14532D] text-white'
                                : 'bg-white border-[#CBD5E1] text-[#0F172A]'
                            }`}
                          >
                            {opt.id === 'on-stick'
                              ? `On Wooden Stick (+${sym}${p.stickerWoodStickPrice}/stick)`
                              : opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Category Tabs */}
                  <div className="flex flex-wrap gap-1.5">
                    {STICKER_CATEGORIES.map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setActiveStickerCat(cat)}
                        className={`min-h-[34px] px-3 py-1 rounded-full text-[11px] font-bold cursor-pointer ${
                          activeStickerCat === cat
                            ? 'bg-[#1E3A8A] text-white'
                            : 'bg-[#FBF9F4] border-2 border-[#D6D3C4] text-[#0F172A] hover:border-[#1E3A8A]'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>

                  {/* Real PNG Cutout Grid */}
                  {filteredStickers.length > 0 ? (
                    <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                      {filteredStickers.map((st) => (
                        <button
                          key={st.id}
                          type="button"
                          onClick={() => handleAddPlacedSticker(st)}
                          className="p-2.5 rounded-2xl bg-[#334155]/10 border-2 border-[#D6D3C4] hover:border-[#1E3A8A] flex flex-col items-center gap-1.5 transition-all cursor-pointer"
                        >
                          <RealStickerThumb src={st.src} alt={st.name} size={54} />
                          <span className="text-[10px] font-bold text-[#0F172A] text-center leading-tight line-clamp-2">
                            {st.name}
                          </span>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-[#475569] p-4 rounded-xl bg-[#FBF9F4] border border-[#D6D3C4] text-center">
                      No stickers uploaded in {activeStickerCat} yet.
                    </p>
                  )}

                  {/* Active Placed Stickers List */}
                  {design.placedStickers.length > 0 && (
                    <div className="pt-2 space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-extrabold text-[#0F172A]">
                          Added to Bouquet ({design.placedStickers.length} ·{' '}
                          {breakdown.requiredStickerSheets} sheet
                          {breakdown.requiredStickerSheets === 1 ? '' : 's'}
                          {breakdown.stickerWoodStickCount > 0
                            ? ` · ${breakdown.stickerWoodStickCount} stick${
                                breakdown.stickerWoodStickCount === 1 ? '' : 's'
                              }`
                            : ''}
                          )
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            onUpdateDesign((prev) => ({
                              ...prev,
                              placedStickers: [],
                            }));
                            setSelectedStickerId(null);
                          }}
                          className="font-bold text-[#DC2626] hover:underline cursor-pointer"
                        >
                          Remove all
                        </button>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {design.placedStickers.map((ps) => {
                          const meta = allStickers.find(
                            (m) => m.id === ps.stickerId
                          );
                          const isSel = selectedStickerId === ps.id;
                          return (
                            <span
                              key={ps.id}
                              onClick={() => setSelectedStickerId(ps.id)}
                              className={`inline-flex items-center gap-1.5 pl-1.5 pr-1 py-1 rounded-full border-2 text-[11px] font-bold cursor-pointer ${
                                isSel
                                  ? 'bg-[#E0F2FE] border-[#1E3A8A]'
                                  : 'bg-[#FBF9F4] border-[#D6D3C4]'
                              }`}
                            >
                              {meta && (
                                <img
                                  src={meta.src}
                                  alt={meta.name}
                                  referrerPolicy="no-referrer"
                                  className="w-5 h-5 object-contain"
                                />
                              )}
                              <span className="max-w-[110px] truncate text-[#0F172A]">
                                {meta?.name ?? 'Sticker'}
                                {ps.placement === 'on-stick' ? ' 🪵' : ''}
                              </span>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleRemovePlacedSticker(ps.id);
                                }}
                                className="w-5 h-5 rounded-full hover:bg-[#FEE2E2] flex items-center justify-center text-[#DC2626] cursor-pointer"
                                aria-label="Remove sticker"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>

                {/* Personal Message Card */}
                <div className="space-y-3 pt-4 border-t-2 border-[#F1EAE0]">
                  <div>
                    <p className="text-sm font-extrabold text-[#0F172A]">
                      Personal Message Card (Optional · Free Preview)
                    </p>
                    <p className="text-xs text-[#475569]">
                      Tucked cleanly beside your photos as a mini keepsake note
                    </p>
                  </div>

                  <textarea
                    rows={3}
                    maxLength={90}
                    value={design.personalMessage}
                    onChange={(e) =>
                      onUpdateDesign((prev) => ({
                        ...prev,
                        personalMessage: e.target.value,
                      }))
                    }
                    placeholder="Write a sweet birthday or love note..."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#FBF9F4] border-2 border-[#D6D3C4] text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#14532D] resize-none"
                  />

                  <input
                    type="text"
                    maxLength={24}
                    value={design.messageFrom}
                    onChange={(e) =>
                      onUpdateDesign((prev) => ({
                        ...prev,
                        messageFrom: e.target.value,
                      }))
                    }
                    placeholder="From (optional)"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#FBF9F4] border-2 border-[#D6D3C4] text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#14532D]"
                  />
                </div>
              </section>
            )}

            {/* Step Navigation Buttons */}
            <div className="flex items-center justify-between gap-3">
              <button
                type="button"
                disabled={currentTabIdx === 0}
                onClick={() => setActiveTab(tabOrder[currentTabIdx - 1])}
                className="min-h-[46px] px-5 py-2.5 rounded-full bg-[#FFFFFF] border-2 border-[#D6D3C4] text-sm font-bold text-[#0F172A] disabled:opacity-40 inline-flex items-center gap-1.5 cursor-pointer disabled:cursor-not-allowed"
              >
                <ArrowLeft className="w-4 h-4" /> Previous
              </button>

              {currentTabIdx < tabOrder.length - 1 ? (
                <button
                  type="button"
                  onClick={() => setActiveTab(tabOrder[currentTabIdx + 1])}
                  className="min-h-[46px] px-6 py-2.5 rounded-full bg-[#14532D] text-white text-sm font-extrabold hover:bg-[#166534] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  Next Step <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onCompleteDesign}
                  className="min-h-[46px] px-6 py-2.5 rounded-full bg-[#D97706] text-white text-sm font-extrabold hover:bg-[#B45309] inline-flex items-center gap-1.5 cursor-pointer game-btn-shadow"
                >
                  Reveal My Bouquet <ArrowRight className="w-4 h-4" />
                </button>
              )}
            </div>

            {onRequestDeleteData && customerName && (
              <div className="pt-2 text-center">
                <button
                  type="button"
                  onClick={onRequestDeleteData}
                  className="text-[11px] font-semibold text-[#64748B] hover:text-[#DC2626] underline cursor-pointer"
                >
                  Privacy: Request deletion of my contact data
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Compact Sticky Price Bar */}
      <div className="fixed bottom-0 inset-x-0 z-30 lg:hidden bg-[#0F172A] text-white px-4 py-2.5 shadow-xl">
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setMobilePriceOpen(true)}
            className="text-left min-w-0 flex-1 cursor-pointer"
          >
            <p className="text-[11px] text-[#CBD5E1] flex items-center gap-1">
              <Receipt className="w-3.5 h-3.5 text-[#DCFCE7]" />
              {breakdown.finalTotal !== null ? 'Bouquet Total' : 'Customisation'}
              {isOverBudget ? ' · Over budget' : ''}
            </p>
            <p className="text-base font-extrabold text-[#DCFCE7] tabular-nums truncate">
              {breakdown.finalTotal !== null
                ? formatCurrency(breakdown.finalTotal, sym)
                : formatCurrency(breakdown.customizationTotal, sym)}
              {breakdown.hasUnconfiguredPrices ? '*' : ''}
            </p>
          </button>

          <button
            type="button"
            onClick={onCompleteDesign}
            className="min-h-[42px] px-5 py-2 rounded-full bg-[#D97706] text-white text-xs font-extrabold whitespace-nowrap shrink-0 cursor-pointer"
          >
            Reveal Bouquet
          </button>
        </div>
      </div>

      {/* Mobile Price Breakdown Drawer */}
      {mobilePriceOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#0F172A]/65 backdrop-blur-sm flex items-end justify-center lg:hidden"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-[#FBF9F4] rounded-t-3xl w-full max-h-[85vh] overflow-y-auto p-4 space-y-3">
            <div className="flex items-center justify-between px-1">
              <p className="font-editorial text-xl font-bold text-[#14532D]">
                Live Price Summary
              </p>
              <button
                type="button"
                onClick={() => setMobilePriceOpen(false)}
                className="w-10 h-10 rounded-full flex items-center justify-center hover:bg-[#F1ECE1] cursor-pointer"
                aria-label="Close price summary"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <PriceCalculatorPanel
              design={design}
              config={config}
              breakdown={breakdown}
              compact
              onBudgetChange={(limit) =>
                onUpdateDesign((prev) => ({ ...prev, budgetLimit: limit }))
              }
              onBasePriceChange={(price) =>
                onUpdateDesign((prev) => ({ ...prev, customBasePrice: price }))
              }
              onOpenBudgetSuggester={() => {
                setMobilePriceOpen(false);
                setBudgetModalOpen(true);
              }}
            />
          </div>
        </div>
      )}

      {/* Photo Crop / Rotate Modal (Lamination Auto-Included) */}
      {editingPhoto && (
        <PhotoCropModal
          photo={editingPhoto}
          slotNumber={editingPhotoIndex + 1}
          onUpdate={(patch) =>
            onUpdateDesign((prev) => ({
              ...prev,
              photos: prev.photos.map((ph) =>
                ph.id === editingPhoto.id ? { ...ph, ...patch } : ph
              ),
            }))
          }
          onClose={() => setEditingPhotoId(null)}
        />
      )}

      {/* Pinterest Birthday & Quotes Collection Modal */}
      {birthdayModalOpen && (
        <PinterestBirthdayModal
          config={config}
          onAddStickers={handleAddBulkStickers}
          onClose={() => setBirthdayModalOpen(false)}
        />
      )}

      {/* Optional Budget Range & Smart Suggestions Modal */}
      {budgetModalOpen && (
        <BudgetSuggesterModal
          config={config}
          initialBudget={design.budgetLimit}
          hasRealUserPhotos={design.photos.some((ph) => !ph.isSample)}
          onApplySuggestion={(
            suggestion: BudgetSuggestionCard,
            budgetLimit: number
          ) => {
            onUpdateDesign((prev) =>
              applySuggestionToDesign(prev, suggestion, budgetLimit)
            );
            onTrackAction?.('customized_bouquet');
            setBudgetModalOpen(false);
            setBudgetAppliedNotice(
              `Applied "${suggestion.title}" (${formatCurrency(
                suggestion.trackedTotal,
                sym
              )} est.) with a ${formatCurrency(
                budgetLimit,
                sym
              )} budget target. Customize anything you like!`
            );
            window.setTimeout(() => setBudgetAppliedNotice(null), 5000);
          }}
          onSetBudgetOnly={(budgetLimit: number) => {
            onUpdateDesign((prev) => ({ ...prev, budgetLimit }));
            setBudgetModalOpen(false);
            setBudgetAppliedNotice(
              `Budget target set to ${formatCurrency(
                budgetLimit,
                sym
              )}. Enjoy designing on your own!`
            );
            window.setTimeout(() => setBudgetAppliedNotice(null), 4000);
          }}
          onClose={() => setBudgetModalOpen(false)}
        />
      )}
    </div>
  );
}
