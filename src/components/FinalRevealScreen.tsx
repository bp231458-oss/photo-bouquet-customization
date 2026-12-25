import { useRef, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Edit3,
  FileText,
  Heart,
  RotateCcw,
  Send,
  Star,
} from 'lucide-react';
import {
  BOW_STYLES,
  GYPSOPHILA_COLORS,
  PHOTO_ARRANGEMENTS,
  RIBBON_COLORS,
  STICKER_SHEET_THEMES,
  WRAPPING_MATERIALS,
  getAllStickers,
  getAllWrappings,
} from '../data/studioCatalog';
import type {
  BouquetDesignState,
  CustomerProfile,
  PriceBreakdown,
  StudioConfig,
} from '../types/bouquet';
import { submitCustomerReview } from '../utils/api';
import { downloadBouquetDesignPng } from '../utils/bouquetCanvasExport';
import {
  buildOrderInquiryMessage,
  formatCurrency,
  getSelectedBouquetSize,
} from '../utils/pricing';
import { downloadDigitalDesignReceipt } from '../utils/receiptExport';
import { BouquetPreview } from './BouquetPreview';
import { OrderInquiryModal } from './OrderInquiryModal';

interface FinalRevealScreenProps {
  design: BouquetDesignState;
  config: StudioConfig;
  breakdown: PriceBreakdown;
  customer: CustomerProfile | null;
  customerToken: string | null;
  designRef: string;
  onEditBouquet: () => void;
  onStartAgain: () => void;
  onOrderButtonClick: () => void;
  onOrderEnquirySent: () => void;
}

export function FinalRevealScreen({
  design,
  config,
  breakdown,
  customer,
  customerToken,
  designRef,
  onEditBouquet,
  onStartAgain,
  onOrderButtonClick,
  onOrderEnquirySent,
}: FinalRevealScreenProps) {
  const revealSvgRef = useRef<SVGSVGElement | null>(null);
  const [isDownloading, setIsDownloading] = useState(false);
  const [isDownloadingReceipt, setIsDownloadingReceipt] = useState(false);
  const [downloadStatus, setDownloadStatus] = useState<string | null>(null);
  const [copiedDetails, setCopiedDetails] = useState(false);
  const [confirmRestart, setConfirmRestart] = useState(false);
  const [orderModalOpen, setOrderModalOpen] = useState(false);

  // Optional 1-10 Rating & Open Feedback
  const [rating, setRating] = useState<number | null>(null);
  const [feedback, setFeedback] = useState('');
  const [feedbackSaving, setFeedbackSaving] = useState(false);
  const [feedbackSaved, setFeedbackSaved] = useState(false);
  const [feedbackError, setFeedbackError] = useState<string | null>(null);

  const sym = config.currencySymbol;
  const selectedSize = getSelectedBouquetSize(config, design.bouquetSizeId);
  const allWraps = getAllWrappings(config);
  const allStickers = getAllStickers(config);

  const selectedWrap = allWraps.find((w) => w.id === design.wrappingPaperId);
  const selectedMaterial = WRAPPING_MATERIALS.find(
    (m) => m.id === design.wrappingMaterial
  );
  const selectedArrangement = PHOTO_ARRANGEMENTS.find(
    (a) => a.id === design.photoArrangement
  );
  const selectedTopRibbon = RIBBON_COLORS.find(
    (r) => r.id === design.ribbonColorId
  );
  const selectedBowStyle = BOW_STYLES.find((b) => b.id === design.bowStyle);
  const selectedHandleRibbon = RIBBON_COLORS.find(
    (r) => r.id === design.handleBowColorId
  );
  const selectedSheetTheme = STICKER_SHEET_THEMES.find(
    (t) => t.id === design.stickerSheetThemeId
  );

  const gypSummary =
    design.gypsophilaColors.length > 0
      ? `${design.gypsophilaColors
          .map(
            (cid) =>
              GYPSOPHILA_COLORS.find((g) => g.id === cid)?.name.replace(
                ' Gypsophila',
                ''
              ) ?? cid
          )
          .join(', ')} (${
          design.gypsophilaCoverage === 'fuller'
            ? 'Fuller coverage'
            : 'Small amount'
        })`
      : 'None added';

  const paidPlaced = design.placedStickers.filter((s) => !s.fromSheet);
  const stickerCounts: Record<string, number> = {};
  for (const s of paidPlaced) {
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
  const individualText = Object.entries(stickerCounts)
    .map(([name, qty]) => `${qty}× ${name}`)
    .join(', ');

  const stickerSelectionSummary =
    breakdown.requiredStickerSheets === 0 && paidPlaced.length === 0
      ? 'None selected'
      : [
          breakdown.requiredStickerSheets > 0
            ? `${breakdown.requiredStickerSheets} printed sheet${
                breakdown.requiredStickerSheets === 1 ? '' : 's'
              } (${selectedSheetTheme?.name ?? 'Custom mix'})`
            : null,
          paidPlaced.length > 0 ? individualText : null,
          breakdown.stickerWoodStickCount > 0
            ? `${breakdown.stickerWoodStickCount} wooden stick${
                breakdown.stickerWoodStickCount === 1 ? '' : 's'
              }`
            : null,
        ]
          .filter(Boolean)
          .join(' · ');

  const handleDownloadDesign = async () => {
    if (!revealSvgRef.current) return;
    setIsDownloading(true);
    setDownloadStatus(null);
    const totalLabel =
      breakdown.finalTotal !== null
        ? `Estimated Total: ${formatCurrency(breakdown.finalTotal, sym)}`
        : `Customisation: ${formatCurrency(breakdown.customizationTotal, sym)} (+ Base Bouquet)`;
    const subtitle = `${designRef} · ${selectedSize.name} · ${breakdown.photoCount} photo${
      breakdown.photoCount === 1 ? '' : 's'
    } · ${totalLabel}`;

    const ok = await downloadBouquetDesignPng(revealSvgRef.current, subtitle);
    setIsDownloading(false);
    setDownloadStatus(
      ok
        ? 'Your bouquet image has been downloaded!'
        : 'Could not generate image automatically. You can take a screenshot or copy your design details.'
    );
    window.setTimeout(() => setDownloadStatus(null), 4000);
  };

  const handleDownloadReceipt = async () => {
    if (!revealSvgRef.current) return;
    setIsDownloadingReceipt(true);
    setDownloadStatus(null);
    const dateLabel = new Date().toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
    const ok = await downloadDigitalDesignReceipt(revealSvgRef.current, {
      businessName: config.businessName,
      customerName: customer?.name ?? 'Guest',
      designRef,
      dateLabel,
      bouquetSizeName: selectedSize.name,
      options: [
        {
          label: 'Photographs & Layout',
          value: `${breakdown.photoCount} photo${breakdown.photoCount === 1 ? '' : 's'} (${selectedArrangement?.name ?? 'Signature Fan'})`,
        },
        {
          label: 'Wrapping',
          value: selectedWrap
            ? `${selectedWrap.name} (${selectedMaterial?.shortLabel ?? 'Paper'} × ${breakdown.wrappingSheetCount})`
            : 'Not selected',
        },
        {
          label: 'Bows',
          value: [
            selectedTopRibbon && design.bowCount > 0
              ? `Top: ${design.bowCount}× ${selectedTopRibbon.name} (${selectedBowStyle?.name})`
              : null,
            selectedHandleRibbon
              ? `Handle: ${design.handleBowSize === 'large' ? 'Large' : 'Small'} ${selectedHandleRibbon.name}`
              : null,
          ]
            .filter(Boolean)
            .join(' · ') || 'None selected',
        },
        { label: 'Gypsophila Flowers', value: gypSummary },
        { label: 'Stickers', value: stickerSelectionSummary },
        {
          label: 'Message Card',
          value: design.personalMessage.trim()
            ? `"${design.personalMessage.trim()}"`
            : 'None added',
        },
      ],
      priceLines: [
        {
          label: `Base Bouquet (${selectedSize.name})`,
          value:
            breakdown.basePrice !== null
              ? formatCurrency(breakdown.basePrice, sym)
              : 'Confirm on enquiry',
        },
        {
          label: `Photo Printing + Lamination (${breakdown.photoCount})`,
          value: formatCurrency(breakdown.photoPrintingAndLaminationCost, sym),
        },
        {
          label: `Wrapping (${breakdown.wrappingSheetCount} sheet${breakdown.wrappingSheetCount === 1 ? '' : 's'})`,
          value: breakdown.wrappingPriceUnconfigured
            ? 'Confirm on enquiry'
            : formatCurrency(breakdown.wrappingPaperCost ?? 0, sym),
        },
        {
          label: 'Decorative Top Bow',
          value: formatCurrency(breakdown.decorativeTopBowCost, sym),
        },
        {
          label: 'Handle Satin Bow',
          value: formatCurrency(breakdown.handleBowCost, sym),
        },
        {
          label: 'Gypsophila Flowers',
          value: formatCurrency(breakdown.gypsophilaCost, sym),
        },
        {
          label: `Sticker Sheets (${breakdown.requiredStickerSheets})`,
          value: formatCurrency(breakdown.stickerSheetCost, sym),
        },
        {
          label: `Wooden Sticker Sticks (${breakdown.stickerWoodStickCount})`,
          value: formatCurrency(breakdown.stickerWoodStickCost, sym),
        },
      ],
      totalLabel:
        breakdown.finalTotal !== null
          ? 'Estimated Bouquet Total'
          : 'Estimated Customisation (+ Base)',
      totalValue:
        breakdown.finalTotal !== null
          ? `${formatCurrency(breakdown.finalTotal, sym)}${breakdown.hasUnconfiguredPrices ? '*' : ''}`
          : `${formatCurrency(breakdown.customizationTotal, sym)}${breakdown.hasUnconfiguredPrices ? '*' : ''}`,
    });
    setIsDownloadingReceipt(false);
    setDownloadStatus(
      ok
        ? `Digital Design Receipt (${designRef}) downloaded!`
        : 'Could not generate receipt on this browser. Please copy your design details.'
    );
    window.setTimeout(() => setDownloadStatus(null), 4500);
  };

  const handleCopyDetails = async () => {
    const baseText = buildOrderInquiryMessage(design, config, breakdown);
    const fullText = `Design Ref: ${designRef}\nCustomer: ${customer?.name ?? 'Guest'}\n\n${baseText}`;
    try {
      await navigator.clipboard.writeText(fullText);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = fullText;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopiedDetails(true);
    window.setTimeout(() => setCopiedDetails(false), 2600);
  };

  const handleSubmitFeedback = async () => {
    setFeedbackError(null);
    if (!rating) {
      setFeedbackError('Please tap a number from 1 to 10 to rate your experience.');
      return;
    }
    if (!customerToken) {
      setFeedbackError('Your session expired. Please register again to submit feedback.');
      return;
    }
    setFeedbackSaving(true);
    try {
      await submitCustomerReview(customerToken, {
        rating,
        feedback: feedback.trim(),
      });
      setFeedbackSaved(true);
    } catch (err) {
      setFeedbackError(
        err instanceof Error ? err.message : 'Could not save feedback right now.'
      );
    } finally {
      setFeedbackSaving(false);
    }
  };

  const handleOpenOrderModal = () => {
    onOrderButtonClick();
    setOrderModalOpen(true);
  };

  return (
    <div className="min-h-screen reveal-bold-surface text-[#0F172A] pb-16">
      <header className="sticky top-0 z-30 bg-[#14532D] text-white shadow-sm">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          <span className="font-editorial text-2xl font-bold whitespace-nowrap">
            {config.businessName}
          </span>
          <div className="flex items-center gap-3">
            <span className="hidden sm:inline-block px-3 py-1 rounded-full bg-white/15 text-[#DCFCE7] text-xs font-bold tabular-nums">
              Ref: {designRef}
            </span>
            <button
              type="button"
              onClick={onEditBouquet}
              className="min-h-[38px] px-4 py-1.5 rounded-full bg-white text-[#14532D] text-xs sm:text-sm font-bold hover:bg-[#DCFCE7] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Edit3 className="w-3.5 h-3.5" />
              Edit My Design
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 pt-8 sm:pt-10 space-y-10">
        <div className="text-center max-w-2xl mx-auto">
          <span className="inline-block px-3.5 py-1 rounded-full bg-[#EDE9FE] text-[#5B21B6] border border-[#DDD6FE] text-xs font-extrabold uppercase tracking-wider mb-3">
            Design Ref {designRef} · {customer?.name ?? 'Your Design'}
          </span>
          <h1 className="font-editorial text-4xl sm:text-5xl font-bold text-[#14532D] text-balance tracking-tight">
            Look What You Created!
          </h1>
          <p className="text-base sm:text-lg font-medium text-[#334155] mt-2">
            Your creativity, your memories, your very own bouquet.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left: Bouquet Visual */}
          <div className="lg:col-span-6 space-y-4">
            <div className="bouquet-stage-surface rounded-3xl border border-[#D6D3C4] p-5 sm:p-7 game-card-shadow">
              <BouquetPreview
                design={design}
                config={config}
                svgRef={revealSvgRef}
                interactive={false}
              />
            </div>

            {downloadStatus && (
              <p
                role="status"
                className="text-center text-xs sm:text-sm font-bold text-[#14532D] bg-[#DCFCE7] border border-[#86EFAC] rounded-2xl px-4 py-2.5"
              >
                {downloadStatus}
              </p>
            )}
          </div>

          {/* Right: Receipt Summary & Buttons */}
          <div className="lg:col-span-6 space-y-5">
            <div className="bg-[#FFFFFF] rounded-3xl border border-[#D6D3C4] overflow-hidden game-card-shadow">
              <div className="px-5 sm:px-6 py-4 bg-[#1E3A8A] text-white flex items-center justify-between gap-2">
                <h2 className="font-editorial text-2xl font-bold">
                  Digital Design Estimate
                </h2>
                <span className="text-xs font-bold text-[#E0F2FE] tabular-nums">
                  {designRef}
                </span>
              </div>

              <div className="p-5 sm:p-6 space-y-5">
                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 text-sm">
                  <div>
                    <dt className="text-xs font-bold uppercase text-[#64748B]">
                      Bouquet Style
                    </dt>
                    <dd className="font-bold text-[#0F172A] mt-0.5">
                      {selectedSize.name}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-bold uppercase text-[#64748B]">
                      Photos &amp; Layout
                    </dt>
                    <dd className="font-bold text-[#0F172A] mt-0.5 tabular-nums">
                      {breakdown.photoCount} photo
                      {breakdown.photoCount === 1 ? '' : 's'} ·{' '}
                      {selectedArrangement?.name ?? 'Signature Fan'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-bold uppercase text-[#64748B]">
                      Wrapping
                    </dt>
                    <dd className="font-bold text-[#0F172A] mt-0.5">
                      {selectedWrap
                        ? `${selectedWrap.name} (${selectedMaterial?.shortLabel ?? 'Paper'} × ${breakdown.wrappingSheetCount})`
                        : 'Not selected'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-bold uppercase text-[#64748B]">
                      Decorative Top Bow
                    </dt>
                    <dd className="font-bold text-[#0F172A] mt-0.5">
                      {selectedTopRibbon && design.bowCount > 0
                        ? `${design.bowCount}× ${selectedTopRibbon.name} (${selectedBowStyle?.name})`
                        : 'None selected'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-bold uppercase text-[#64748B]">
                      Handle Satin Bow
                    </dt>
                    <dd className="font-bold text-[#0F172A] mt-0.5">
                      {selectedHandleRibbon
                        ? `${design.handleBowSize === 'large' ? 'Large' : 'Small'} ${selectedHandleRibbon.name}`
                        : 'None selected'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-bold uppercase text-[#64748B]">
                      Gypsophila
                    </dt>
                    <dd className="font-bold text-[#0F172A] mt-0.5">
                      {gypSummary}
                    </dd>
                  </div>
                  <div className="sm:col-span-2">
                    <dt className="text-xs font-bold uppercase text-[#64748B]">
                      Stickers
                    </dt>
                    <dd className="font-bold text-[#0F172A] mt-0.5">
                      {stickerSelectionSummary}
                    </dd>
                  </div>
                </dl>

                {/* Itemized Price Breakdown */}
                <div className="pt-4 border-t border-[#E5E2D5] space-y-2 text-sm">
                  <p className="text-xs font-extrabold uppercase tracking-wider text-[#5B21B6] mb-1">
                    Itemized Price Estimate
                  </p>
                  <div className="flex justify-between gap-3">
                    <span className="text-[#334155]">Base Bouquet</span>
                    <span className="font-bold tabular-nums">
                      {breakdown.basePrice !== null
                        ? formatCurrency(breakdown.basePrice, sym)
                        : 'Confirmed on enquiry'}
                    </span>
                  </div>
                  <div className="flex justify-between gap-3">
                    <span className="text-[#334155]">
                      PHOTO PRINTING + LAMINATION ({breakdown.photoCount})
                    </span>
                    <span className="font-bold tabular-nums">
                      {formatCurrency(breakdown.photoPrintingAndLaminationCost, sym)}
                    </span>
                  </div>
                  <div className="flex justify-between gap-3">
                    <span className="text-[#334155]">
                      Wrapping ({breakdown.wrappingSheetCount} sheet
                      {breakdown.wrappingSheetCount === 1 ? '' : 's'})
                    </span>
                    <span className="font-bold tabular-nums">
                      {breakdown.wrappingPriceUnconfigured
                        ? 'Confirm on enquiry'
                        : formatCurrency(breakdown.wrappingPaperCost ?? 0, sym)}
                    </span>
                  </div>
                  <div className="flex justify-between gap-3">
                    <span className="text-[#334155]">Decorative Top Bow</span>
                    <span className="font-bold tabular-nums">
                      {formatCurrency(breakdown.decorativeTopBowCost, sym)}
                    </span>
                  </div>
                  <div className="flex justify-between gap-3">
                    <span className="text-[#334155]">Handle Satin Bow</span>
                    <span className="font-bold tabular-nums">
                      {formatCurrency(breakdown.handleBowCost, sym)}
                    </span>
                  </div>
                  <div className="flex justify-between gap-3">
                    <span className="text-[#334155]">Gypsophila</span>
                    <span className="font-bold tabular-nums">
                      {formatCurrency(breakdown.gypsophilaCost, sym)}
                    </span>
                  </div>
                  <div className="flex justify-between gap-3">
                    <span className="text-[#334155]">
                      Sticker Sheets ({breakdown.requiredStickerSheets})
                    </span>
                    <span className="font-bold tabular-nums">
                      {formatCurrency(breakdown.stickerSheetCost, sym)}
                    </span>
                  </div>
                  <div className="flex justify-between gap-3">
                    <span className="text-[#334155]">
                      Wooden Sticker Sticks ({breakdown.stickerWoodStickCount})
                    </span>
                    <span className="font-bold tabular-nums">
                      {formatCurrency(breakdown.stickerWoodStickCost, sym)}
                    </span>
                  </div>

                  <div className="pt-3 mt-2 border-t-2 border-[#14532D]/20 flex items-baseline justify-between gap-3">
                    <span className="font-editorial text-2xl font-bold text-[#14532D]">
                      Estimated Total
                    </span>
                    <span className="font-extrabold text-[#14532D] tabular-nums text-right">
                      {breakdown.finalTotal !== null ? (
                        <span className="text-2xl">
                          {formatCurrency(breakdown.finalTotal, sym)}
                          {breakdown.hasUnconfiguredPrices ? '*' : ''}
                        </span>
                      ) : (
                        <span className="text-base">
                          Base + {formatCurrency(breakdown.customizationTotal, sym)}
                          {breakdown.hasUnconfiguredPrices ? '*' : ''}
                        </span>
                      )}
                    </span>
                  </div>

                  <p className="text-[11px] font-medium text-[#5B21B6] bg-[#EDE9FE] rounded-xl px-3 py-2 mt-2">
                    This is a design estimate only — not a payment receipt or
                    confirmed order invoice. Your order is confirmed only after{' '}
                    {config.businessName} accepts your enquiry.
                  </p>
                </div>
              </div>
            </div>

            {/* Required Action Buttons + Digital Design Receipt */}
            <div className="space-y-2.5">
              <button
                type="button"
                onClick={handleOpenOrderModal}
                className="w-full min-h-[52px] px-6 py-3 rounded-full bg-[#D97706] text-white text-sm sm:text-[15px] font-extrabold tracking-wide hover:bg-[#B45309] inline-flex items-center justify-center gap-2 cursor-pointer game-btn-shadow"
              >
                <Heart className="w-4 h-4 fill-current" />
                <span>I&apos;d Love to Order This!</span>
              </button>

              <button
                type="button"
                disabled={isDownloadingReceipt}
                onClick={handleDownloadReceipt}
                className="w-full min-h-[48px] px-5 py-2.5 rounded-full bg-[#14532D] text-white text-xs sm:text-sm font-bold hover:bg-[#166534] inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                <FileText className="w-4 h-4" />
                <span>
                  {isDownloadingReceipt
                    ? 'Preparing Receipt...'
                    : 'Download Digital Design Receipt'}
                </span>
              </button>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  disabled={isDownloading}
                  onClick={handleDownloadDesign}
                  className="min-h-[46px] px-4 py-2.5 rounded-full bg-[#1E3A8A] text-white text-xs sm:text-sm font-bold hover:bg-[#1D4ED8] inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  <Download className="w-4 h-4" />
                  <span>
                    {isDownloading ? 'Preparing...' : 'Download My Design'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handleCopyDetails}
                  className="min-h-[46px] px-4 py-2.5 rounded-full bg-[#FFFFFF] border-2 border-[#5B21B6] text-[#5B21B6] text-xs sm:text-sm font-bold hover:bg-[#EDE9FE] inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  {copiedDetails ? (
                    <>
                      <Check className="w-4 h-4 text-[#14532D]" />
                      <span className="text-[#14532D]">Copied Details!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" />
                      <span>Copy Design Details</span>
                    </>
                  )}
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={onEditBouquet}
                  className="min-h-[44px] px-4 py-2 rounded-full bg-[#FFFFFF] border border-[#D6D3C4] text-[#0F172A] text-xs sm:text-sm font-bold hover:border-[#14532D] inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Edit3 className="w-4 h-4 text-[#14532D]" />
                  <span>Edit My Design</span>
                </button>

                {!confirmRestart ? (
                  <button
                    type="button"
                    onClick={() => setConfirmRestart(true)}
                    className="min-h-[44px] px-4 py-2 rounded-full bg-[#FFFFFF] border border-[#D6D3C4] text-[#475569] text-xs sm:text-sm font-bold hover:border-[#DC2626] hover:text-[#DC2626] inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>Start Again</span>
                  </button>
                ) : (
                  <div className="min-h-[44px] px-3 py-1 rounded-full bg-[#FEF2F2] border border-[#FCA5A5] flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#B91C1C] pl-2">
                      Start fresh?
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setConfirmRestart(false)}
                        className="px-2.5 py-1 rounded-full bg-white text-xs font-bold text-[#334155] cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setConfirmRestart(false);
                          onStartAgain();
                        }}
                        className="px-2.5 py-1 rounded-full bg-[#DC2626] text-xs font-bold text-white cursor-pointer"
                      >
                        Yes
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* OPTIONAL FEEDBACK & 1–10 RATING SECTION */}
        <section className="max-w-3xl mx-auto bg-[#FFFFFF] rounded-3xl border border-[#D6D3C4] overflow-hidden game-card-shadow">
          <div className="px-6 py-4 bg-[#5B21B6] text-white flex items-center gap-2.5">
            <Star className="w-5 h-5 text-[#FDE68A] fill-current" />
            <div>
              <h2 className="font-editorial text-2xl font-bold">
                Tell Us What You Think!
              </h2>
              <p className="text-xs text-[#EDE9FE]">
                Your feedback helps us make Forever in Bloom even better. (Optional)
              </p>
            </div>
          </div>

          <div className="p-6 space-y-5">
            {feedbackSaved ? (
              <div className="rounded-2xl bg-[#DCFCE7] border border-[#86EFAC] p-5 text-center space-y-2">
                <div className="w-10 h-10 rounded-full bg-[#14532D] text-white flex items-center justify-center mx-auto">
                  <Check className="w-5 h-5" />
                </div>
                <p className="font-editorial text-xl font-bold text-[#14532D]">
                  Thank you for your feedback!
                </p>
                <p className="text-xs text-[#166534]">
                  You rated your experience <strong>{rating}/10</strong>. Your
                  review has been saved for {config.businessName}.
                </p>
                <button
                  type="button"
                  onClick={() => setFeedbackSaved(false)}
                  className="text-xs font-bold text-[#1E3A8A] hover:underline cursor-pointer"
                >
                  Edit my feedback
                </button>
              </div>
            ) : (
              <>
                <div className="space-y-2.5">
                  <p className="text-sm font-bold text-[#0F172A]">
                    How would you rate your experience?
                  </p>
                  <div className="grid grid-cols-5 sm:grid-cols-10 gap-2">
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => {
                      const active = rating === num;
                      return (
                        <button
                          key={num}
                          type="button"
                          onClick={() => setRating(num)}
                          aria-pressed={active}
                          className={`min-h-[44px] rounded-xl border-2 text-sm font-extrabold tabular-nums transition-all cursor-pointer ${
                            active
                              ? 'bg-[#5B21B6] border-[#5B21B6] text-white shadow-sm scale-105'
                              : 'bg-[#FBF9F4] border-[#D6D3C4] text-[#0F172A] hover:border-[#5B21B6] hover:bg-[#EDE9FE]'
                          }`}
                        >
                          {num}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <label className="block space-y-1.5">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#475569]">
                    Share your thoughts (optional)
                  </span>
                  <textarea
                    rows={4}
                    maxLength={1500}
                    value={feedback}
                    onChange={(e) => setFeedback(e.target.value)}
                    placeholder="Share your experience with us. What did you enjoy, and what would you like us to improve?"
                    className="w-full px-4 py-3 rounded-2xl bg-[#FBF9F4] border border-[#CBD5E1] text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#5B21B6] resize-none"
                  />
                </label>

                {feedbackError && (
                  <p className="text-xs font-bold text-[#991B1B] bg-[#FEE2E2] rounded-xl px-3.5 py-2">
                    {feedbackError}
                  </p>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="text-xs text-[#64748B]">
                    You can download your receipt or order even without leaving
                    feedback.
                  </span>
                  <button
                    type="button"
                    disabled={feedbackSaving}
                    onClick={handleSubmitFeedback}
                    className="min-h-[44px] px-6 py-2 rounded-full bg-[#5B21B6] text-white text-xs sm:text-sm font-bold hover:bg-[#4C1D95] disabled:opacity-60 inline-flex items-center gap-2 cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    {feedbackSaving ? 'Submitting...' : 'Submit Feedback'}
                  </button>
                </div>
              </>
            )}
          </div>
        </section>
      </main>

      {orderModalOpen && (
        <OrderInquiryModal
          design={design}
          config={config}
          breakdown={breakdown}
          designRef={designRef}
          customerName={customer?.name}
          onDownloadImage={handleDownloadDesign}
          isDownloading={isDownloading}
          onEnquirySent={onOrderEnquirySent}
          onClose={() => setOrderModalOpen(false)}
        />
      )}
    </div>
  );
}
