import { useState } from 'react';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Instagram,
  MessageCircle,
  X,
} from 'lucide-react';
import type {
  BouquetDesignState,
  PriceBreakdown,
  StudioConfig,
} from '../types/bouquet';
import { buildOrderInquiryMessage } from '../utils/pricing';

interface OrderInquiryModalProps {
  design: BouquetDesignState;
  config: StudioConfig;
  breakdown: PriceBreakdown;
  designRef?: string;
  customerName?: string;
  onDownloadImage: () => Promise<void>;
  isDownloading: boolean;
  onEnquirySent?: () => void;
  onClose: () => void;
}

export function OrderInquiryModal({
  design,
  config,
  breakdown,
  designRef,
  customerName,
  onDownloadImage,
  isDownloading,
  onEnquirySent,
  onClose,
}: OrderInquiryModalProps) {
  const [copied, setCopied] = useState(false);
  const [igCopiedNotice, setIgCopiedNotice] = useState(false);

  const baseMessage = buildOrderInquiryMessage(design, config, breakdown);
  const headerLines = [
    designRef ? `Design Ref: ${designRef}` : null,
    customerName ? `Customer: ${customerName}` : null,
  ].filter(Boolean);
  const inquiryMessage =
    headerLines.length > 0 ? `${headerLines.join('\n')}\n\n${baseMessage}` : baseMessage;
  const encodedMessage = encodeURIComponent(inquiryMessage);

  const cleanWhatsapp = config.whatsappNumber.replace(/[^\d]/g, '');
  const whatsappUrl = cleanWhatsapp
    ? `https://wa.me/${cleanWhatsapp}?text=${encodedMessage}`
    : `https://api.whatsapp.com/send?text=${encodedMessage}`;

  const cleanIgHandle = config.instagramHandle.replace(/^@/, '').trim();
  const instagramUrl = cleanIgHandle
    ? `https://ig.me/m/${cleanIgHandle}`
    : 'https://www.instagram.com/';

  const handleCopyMessage = async () => {
    try {
      await navigator.clipboard.writeText(inquiryMessage);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2400);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = inquiryMessage;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2400);
    }
  };

  const handleWhatsappClick = () => {
    onEnquirySent?.();
  };

  const handleInstagramClick = async () => {
    onEnquirySent?.();
    await handleCopyMessage();
    setIgCopiedNotice(true);
    window.setTimeout(() => setIgCopiedNotice(false), 4500);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0F172A]/65 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Send Bouquet Order Inquiry"
    >
      <div className="bg-[#FBF9F4] border-2 border-[#14532D]/25 rounded-3xl w-full max-w-xl max-h-[92vh] overflow-y-auto shadow-2xl">
        <div className="px-5 sm:px-6 py-4 bg-[#14532D] text-white flex items-center justify-between gap-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#DCFCE7]">
              Order Enquiry · {config.businessName}
              {designRef ? ` · ${designRef}` : ''}
            </p>
            <h3 className="font-editorial text-2xl sm:text-3xl font-bold">
              Send Your Bouquet Design
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-w-[42px] min-h-[42px] rounded-full flex items-center justify-center text-white hover:bg-white/15 cursor-pointer"
            aria-label="Close inquiry dialog"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 sm:p-6 space-y-5">
          <div className="p-3.5 rounded-2xl bg-[#EDE9FE] border border-[#DDD6FE] text-xs sm:text-sm text-[#0F172A] leading-relaxed">
            <strong className="font-bold text-[#5B21B6]">
              This is an order enquiry, not an automatic order confirmation.
            </strong>{' '}
            No payment is collected here—your order is confirmed only after{' '}
            {config.businessName} reviews your details and replies.
          </div>

          <div className="p-4 rounded-2xl bg-[#FFFFFF] border border-[#D6D3C4] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-sm font-bold text-[#0F172A]">
                1. Download your bouquet preview (optional)
              </p>
              <p className="text-xs text-[#475569] mt-0.5">
                Attach the saved image when messaging us on WhatsApp or
                Instagram.
              </p>
            </div>
            <button
              type="button"
              disabled={isDownloading}
              onClick={onDownloadImage}
              className="min-h-[42px] px-4 py-2 rounded-full bg-[#1E3A8A] text-white text-xs font-bold hover:bg-[#1D4ED8] inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
            >
              <Download className="w-3.5 h-3.5" />
              {isDownloading ? 'Saving...' : 'Download Image'}
            </button>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-bold text-[#0F172A]">
                2. Your prepared enquiry message
              </p>
              <button
                type="button"
                onClick={handleCopyMessage}
                className="min-h-[36px] px-3.5 py-1 rounded-full bg-[#FFFFFF] border border-[#D6D3C4] text-xs font-bold text-[#0F172A] hover:border-[#1E3A8A] inline-flex items-center gap-1.5 cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#14532D]" />
                    Copied!
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-[#1E3A8A]" />
                    Copy Message
                  </>
                )}
              </button>
            </div>

            <pre className="w-full max-h-56 overflow-y-auto whitespace-pre-wrap font-sans text-xs leading-relaxed text-[#1E293B] bg-[#FFFFFF] border border-[#D6D3C4] rounded-2xl p-4">
              {inquiryMessage}
            </pre>
          </div>

          <div className="space-y-2.5">
            <p className="text-sm font-bold text-[#0F172A]">
              3. Send enquiry to {config.businessName}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={handleWhatsappClick}
                className="min-h-[48px] px-5 py-3 rounded-full bg-[#14532D] text-white text-sm font-bold hover:bg-[#166534] transition-colors inline-flex items-center justify-center gap-2 game-btn-shadow"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Send via WhatsApp</span>
                <ExternalLink className="w-3.5 h-3.5 opacity-80" />
              </a>

              <a
                href={instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={handleInstagramClick}
                className="min-h-[48px] px-5 py-3 rounded-full bg-[#D97706] text-white text-sm font-bold hover:bg-[#B45309] transition-colors inline-flex items-center justify-center gap-2 game-btn-shadow"
              >
                <Instagram className="w-4 h-4" />
                <span>Send via Instagram DM</span>
                <ExternalLink className="w-3.5 h-3.5 opacity-80" />
              </a>
            </div>

            {igCopiedNotice && (
              <p className="text-xs font-semibold text-[#14532D] bg-[#DCFCE7] border border-[#86EFAC] rounded-xl px-3.5 py-2.5">
                Your design details are copied! Paste into your Instagram DM
                {cleanIgHandle ? ` to @${cleanIgHandle}` : ''} and attach your
                bouquet image.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
