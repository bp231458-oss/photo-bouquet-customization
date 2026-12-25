import React, { useState } from 'react';
import {
  ArrowRight,
  Flower2,
  Lock,
  Mail,
  Phone,
  ShieldCheck,
  Sparkles,
  Trash2,
  User,
} from 'lucide-react';
import { HERO_BOUQUET_IMAGE } from '../data/studioCatalog';
import type {
  CustomerProfile,
  DesignSessionSummary,
  StudioConfig,
} from '../types/bouquet';
import { registerCustomer } from '../utils/api';
import { formatCurrency } from '../utils/pricing';

interface WelcomeScreenProps {
  config: StudioConfig;
  existingCustomer: CustomerProfile | null;
  existingSession: DesignSessionSummary | null;
  hasOwnerPhoto: boolean;
  ownerPhotoVersion: string | null;
  onRegistered: (
    token: string,
    customer: CustomerProfile,
    session: DesignSessionSummary
  ) => void;
  onResumeSession: () => void;
  onStartNewSession: () => void;
  onSwitchCustomer: () => void;
  onRequestDeleteData: () => void;
  onOpenOwnerDashboard: () => void;
}

export function WelcomeScreen({
  config,
  existingCustomer,
  existingSession,
  hasOwnerPhoto,
  ownerPhotoVersion,
  onRegistered,
  onResumeSession,
  onStartNewSession,
  onSwitchCustomer,
  onRequestDeleteData,
  onOpenOwnerDashboard,
}: WelcomeScreenProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [marketingConsent, setMarketingConsent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [heroLoadedError, setHeroLoadedError] = useState(false);
  const [ownerPhotoFailed, setOwnerPhotoFailed] = useState(false);

  const sym = config.currencySymbol;
  const p = config.pricing;

  const ownerPhotoUrl =
    hasOwnerPhoto && !ownerPhotoFailed
      ? `/api/brand/owner-photo${ownerPhotoVersion ? `?v=${encodeURIComponent(ownerPhotoVersion)}` : ''}`
      : null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    const trimmedPhone = phone.trim();

    if (!trimmedName) {
      setError('Please enter your name to get started.');
      return;
    }
    if (!trimmedEmail && !trimmedPhone) {
      setError('Please provide either your email address or phone number.');
      return;
    }

    setSubmitting(true);
    try {
      const result = await registerCustomer({
        name: trimmedName,
        email: trimmedEmail,
        phone: trimmedPhone,
        marketingConsent,
      });
      onRegistered(result.token, result.customer, result.session);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not save your details right now. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const pricingRows = [
    {
      label: 'PHOTO PRINTING + LAMINATION',
      note: `Automatic glossy printing (${formatCurrency(p.photoPrintSetPrice, sym)} per ${p.photoPrintSetSize} photos) + lamination & wooden stick (${formatCurrency(p.photoLaminationAndStickPerPhoto, sym)}/photo)`,
      price: `1 photo ${formatCurrency(p.photoPrintSetPrice + p.photoLaminationAndStickPerPhoto, sym)} · 9 photos ${formatCurrency(p.photoPrintSetPrice + 9 * p.photoLaminationAndStickPerPhoto, sym)}`,
    },
    {
      label: 'Wrapping Paper & Textures',
      note: 'Standard paper, Korean-style glossy film & soft cotton fabric',
      price: `From ${formatCurrency(p.wrappingPaper, sym)} / sheet`,
    },
    {
      label: 'Decorative Top Bow',
      note: 'Classic, Double Couture, or Long Trailing satin bow at the collar',
      price: `${formatCurrency(p.decorativeTopBow, sym)} / bow`,
    },
    {
      label: 'Handle Satin Bow (Optional)',
      note: 'Tied neatly around the lower handle in your choice of colour',
      price: `Small ${formatCurrency(p.handleBowSmall, sym)} · Large ${formatCurrency(p.handleBowLarge, sym)}`,
    },
    {
      label: "Gypsophila (Baby's Breath)",
      note: 'Mix White, Yellow & Purple in Small or Fuller coverage',
      price: `${formatCurrency(p.gypsophilaOneColorSmall, sym)} / ${formatCurrency(p.gypsophilaOneColorSmall + p.gypsophilaExtraColorSmall, sym)} / ${formatCurrency(p.gypsophilaOneColorSmall + 2 * p.gypsophilaExtraColorSmall, sym)}`,
    },
    {
      label: 'Printed Sticker Sheets',
      note: `Real cutout stickers (up to ${p.stickersPerSheet} per printed sheet)`,
      price: `${formatCurrency(p.stickerSheet, sym)} / sheet`,
    },
    {
      label: 'Wooden Sticker Sticks',
      note: 'Charged ONLY for stickers mounted on sticks — wrap & flower placement is free',
      price: `${formatCurrency(p.stickerWoodStickPrice, sym)} / stick`,
    },
  ];

  return (
    <div className="min-h-screen bg-[#FBF9F4] text-[#0F172A] flex flex-col">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 bg-[#FBF9F4]/95 backdrop-blur-md border-b border-[#D6D3C4]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-6">
          <a
            href="#top"
            className="font-editorial text-2xl sm:text-[26px] font-bold tracking-tight text-[#14532D] whitespace-nowrap shrink-0"
          >
            {config.businessName}
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-semibold text-[#334155]">
            <a
              href="#behind-brand"
              className="hover:text-[#14532D] transition-colors whitespace-nowrap"
            >
              About Us
            </a>
            <a
              href="#studio-pricing"
              className="hover:text-[#1E3A8A] transition-colors whitespace-nowrap"
            >
              Pricing
            </a>
            <a
              href="#privacy-promise"
              className="hover:text-[#5B21B6] transition-colors whitespace-nowrap"
            >
              Privacy
            </a>
          </nav>

          <button
            type="button"
            onClick={onOpenOwnerDashboard}
            className="min-h-[38px] px-3.5 py-1.5 rounded-full border border-[#D6D3C4] bg-white text-xs font-bold text-[#334155] hover:border-[#1E3A8A] hover:text-[#1E3A8A] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            title="Private Owner Login"
          >
            <Lock className="w-3.5 h-3.5" />
            <span>Owner Login</span>
          </button>
        </div>
      </header>

      <main id="top" className="flex-1">
        {/* Hero + Registration Gate */}
        <section className="hero-bold-surface text-white">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 md:py-16">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
              {/* Left: Registration or Returning Customer Panel */}
              <div className="lg:col-span-6 space-y-5">
                <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#DCFCE7] text-[#14532D] text-xs font-extrabold uppercase tracking-wider">
                  <Sparkles className="w-3.5 h-3.5" />
                  Virtual Bouquet Studio
                </span>

                <div>
                  <h1 className="font-editorial text-balance text-[2.25rem] sm:text-[2.9rem] leading-[1.1] font-bold text-white">
                    Welcome to Forever in Bloom!
                  </h1>
                  <p className="text-base sm:text-[17px] leading-relaxed text-[#E0F2FE] mt-3 max-w-lg">
                    Before you start creating your dream bouquet, let us get to
                    know you.
                  </p>
                </div>

                {existingCustomer ? (
                  <div className="bg-[#FBF9F4] text-[#0F172A] rounded-3xl border-2 border-[#DCFCE7] p-6 space-y-4 shadow-xl">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-xs font-extrabold uppercase tracking-wider text-[#14532D]">
                          Welcome Back
                        </p>
                        <h2 className="font-editorial text-2xl font-bold text-[#0F172A] mt-0.5">
                          Hi, {existingCustomer.name}!
                        </h2>
                        <p className="text-xs text-[#475569] mt-1">
                          {existingCustomer.email || existingCustomer.phone}
                          {existingSession
                            ? ` · Ref ${existingSession.id}`
                            : ''}
                        </p>
                      </div>
                      <span className="px-2.5 py-1 rounded-full bg-[#EDE9FE] text-[#5B21B6] text-[11px] font-bold">
                        Session Active
                      </span>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                      <button
                        type="button"
                        onClick={onResumeSession}
                        className="flex-1 min-h-[48px] px-5 py-2.5 rounded-full bg-[#14532D] text-white text-sm font-extrabold hover:bg-[#166534] inline-flex items-center justify-center gap-2 cursor-pointer game-btn-shadow"
                      >
                        <span>Resume My Design</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={onStartNewSession}
                        className="flex-1 min-h-[48px] px-5 py-2.5 rounded-full bg-[#1E3A8A] text-white text-sm font-extrabold hover:bg-[#1D4ED8] inline-flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <span>Start New Design</span>
                      </button>
                    </div>

                    <div className="pt-3 border-t border-[#E5E2D5] flex flex-wrap items-center justify-between gap-2 text-xs text-[#475569]">
                      <button
                        type="button"
                        onClick={onSwitchCustomer}
                        className="font-semibold text-[#1E3A8A] hover:underline cursor-pointer"
                      >
                        Not {existingCustomer.name}? Switch user
                      </button>
                      <button
                        type="button"
                        onClick={onRequestDeleteData}
                        className="font-semibold text-[#64748B] hover:text-[#DC2626] inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Delete my data
                      </button>
                    </div>
                  </div>
                ) : (
                  <form
                    onSubmit={handleSubmit}
                    className="bg-[#FBF9F4] text-[#0F172A] rounded-3xl border-2 border-[#E0F2FE] p-5 sm:p-6 space-y-4 shadow-xl"
                  >
                    <div className="space-y-3">
                      <label className="block space-y-1">
                        <span className="text-xs font-bold text-[#0F172A] flex items-center gap-1.5">
                          <User className="w-3.5 h-3.5 text-[#14532D]" />
                          Your Name *
                        </span>
                        <input
                          type="text"
                          required
                          maxLength={80}
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          placeholder="e.g. Ananya Sharma"
                          className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#CBD5E1] text-sm text-[#0F172A] focus:outline-none focus:border-[#1E3A8A] focus:ring-2 focus:ring-[#1E3A8A]/20"
                        />
                      </label>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <label className="block space-y-1">
                          <span className="text-xs font-bold text-[#0F172A] flex items-center gap-1.5">
                            <Mail className="w-3.5 h-3.5 text-[#1E3A8A]" />
                            Email Address
                          </span>
                          <input
                            type="email"
                            maxLength={120}
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="you@example.com"
                            className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#CBD5E1] text-sm text-[#0F172A] focus:outline-none focus:border-[#1E3A8A] focus:ring-2 focus:ring-[#1E3A8A]/20"
                          />
                        </label>

                        <label className="block space-y-1">
                          <span className="text-xs font-bold text-[#0F172A] flex items-center gap-1.5">
                            <Phone className="w-3.5 h-3.5 text-[#5B21B6]" />
                            Phone Number
                          </span>
                          <input
                            type="tel"
                            maxLength={20}
                            value={phone}
                            onChange={(e) => setPhone(e.target.value)}
                            placeholder="+91 98765 43210"
                            className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#CBD5E1] text-sm text-[#0F172A] focus:outline-none focus:border-[#5B21B6] focus:ring-2 focus:ring-[#5B21B6]/20"
                          />
                        </label>
                      </div>

                      <p className="text-[11px] font-semibold text-[#1E3A8A] bg-[#E0F2FE] px-3 py-1.5 rounded-lg">
                        Please enter either your email address or phone number
                        (both are welcome, but only one is required).
                      </p>
                    </div>

                    <div className="space-y-2.5 pt-1">
                      <p className="text-[11px] leading-relaxed text-[#475569] flex items-start gap-2">
                        <ShieldCheck className="w-4 h-4 text-[#14532D] shrink-0 mt-0.5" />
                        <span>
                          Your contact details are kept private and used only to
                          manage your bouquet design, respond to enquiries, and
                          process potential orders. Uploaded photos stay inside
                          your browser and are never publicly stored.
                        </span>
                      </p>

                      <label className="flex items-start gap-2.5 text-xs text-[#334155] cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={marketingConsent}
                          onChange={(e) => setMarketingConsent(e.target.checked)}
                          className="mt-0.5 w-4 h-4 accent-[#5B21B6] cursor-pointer"
                        />
                        <span>
                          Optional: I&apos;d like to receive occasional updates
                          and special offers from {config.businessName}.
                        </span>
                      </label>
                    </div>

                    {error && (
                      <p
                        role="alert"
                        className="text-xs font-bold text-[#991B1B] bg-[#FEE2E2] border border-[#FCA5A5] rounded-xl px-3.5 py-2"
                      >
                        {error}
                      </p>
                    )}

                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full min-h-[52px] px-7 py-3 rounded-full bg-[#D97706] text-white text-sm sm:text-base font-extrabold tracking-wider hover:bg-[#B45309] disabled:opacity-60 inline-flex items-center justify-center gap-2 cursor-pointer game-btn-shadow"
                    >
                      <span>{submitting ? 'SAVING...' : "LET'S CREATE!"}</span>
                      <ArrowRight className="w-5 h-5" />
                    </button>
                  </form>
                )}
              </div>

              {/* Right: Hero Visual */}
              <div className="lg:col-span-6 flex">
                <div className="w-full rounded-3xl overflow-hidden bg-[#0F2E22] border-4 border-[#DCFCE7]/80 relative min-h-[280px] sm:min-h-[380px] lg:min-h-[470px] shadow-2xl">
                  {!heroLoadedError ? (
                    <img
                      src={HERO_BOUQUET_IMAGE}
                      alt="Handmade Forever in Bloom photo bouquet wrapped with gypsophila flowers and instant photographs"
                      referrerPolicy="no-referrer"
                      onError={() => setHeroLoadedError(true)}
                      className="w-full h-full object-cover object-center"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center p-10 text-center bg-[#14532D]">
                      <Flower2 className="w-12 h-12 text-[#DCFCE7] mb-3" />
                      <p className="font-editorial text-2xl font-bold text-white">
                        {config.businessName}
                      </p>
                      <p className="text-sm text-[#DCFCE7] mt-1">
                        Handmade Photo Bouquet Studio
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Behind Forever in Bloom (Owner Introduction — real uploaded photo only!) */}
        <section
          id="behind-brand"
          className="bg-[#FFFFFF] border-b border-[#D6D3C4]"
        >
          <div className="max-w-5xl mx-auto px-4 sm:px-6 py-14 md:py-16">
            <div className="rounded-3xl bg-[#EDE9FE]/55 border border-[#DDD6FE] p-6 sm:p-10 flex flex-col md:flex-row items-center gap-7 md:gap-10">
              {ownerPhotoUrl ? (
                <div className="w-36 h-36 sm:w-44 sm:h-44 rounded-3xl overflow-hidden border-4 border-white shadow-md shrink-0 bg-[#E0F2FE]">
                  <img
                    src={ownerPhotoUrl}
                    alt={`Owner of ${config.businessName}`}
                    onError={() => setOwnerPhotoFailed(true)}
                    className="w-full h-full object-cover object-center"
                  />
                </div>
              ) : (
                <div className="w-28 h-28 sm:w-36 sm:h-36 rounded-3xl bg-[#14532D] text-[#DCFCE7] border-4 border-white shadow-md shrink-0 flex flex-col items-center justify-center p-3 text-center">
                  <Flower2 className="w-9 h-9 mb-1" />
                  <span className="text-[10px] font-bold uppercase tracking-wider text-white/90">
                    Handcrafted Studio
                  </span>
                </div>
              )}

              <div className="text-center md:text-left space-y-2.5 max-w-xl">
                <span className="inline-block px-3 py-1 rounded-full bg-[#DCFCE7] text-[#14532D] text-xs font-extrabold uppercase tracking-wider">
                  About Us
                </span>
                <h2 className="font-editorial text-3xl sm:text-4xl font-bold text-[#14532D]">
                  Behind Forever in Bloom
                </h2>
                <p className="text-base sm:text-[17px] leading-relaxed text-[#334155]">
                  Every bouquet is created with creativity, care and the little
                  details that make your memories special.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Transparent Pricing */}
        <section
          id="studio-pricing"
          className="bg-[#F1ECE1] border-b border-[#D6D3C4]"
        >
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-14 md:py-16">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
              <div className="lg:col-span-5">
                <p className="text-xs font-extrabold uppercase tracking-wider text-[#1E3A8A] mb-2">
                  Transparent Pricing
                </p>
                <h2 className="font-editorial text-3xl sm:text-4xl font-bold text-[#0F172A] text-balance mb-4">
                  Know every cost while you design.
                </h2>
                <p className="text-sm sm:text-[15px] leading-relaxed text-[#334155]">
                  Optional decorations are never pre-selected. Mix and match
                  freely to fit your budget and receive an itemized digital
                  design estimate receipt when you finish.
                </p>
              </div>

              <div className="lg:col-span-7 bg-[#FFFFFF] rounded-3xl border border-[#D6D3C4] divide-y divide-[#EFECE4] overflow-hidden game-card-shadow">
                {pricingRows.map((row) => (
                  <div
                    key={row.label}
                    className="px-5 py-4 flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 sm:gap-4"
                  >
                    <div>
                      <p className="text-sm font-bold text-[#0F172A]">
                        {row.label}
                      </p>
                      <p className="text-xs text-[#475569] mt-0.5">
                        {row.note}
                      </p>
                    </div>
                    <span className="text-xs sm:text-sm font-extrabold text-[#14532D] tabular-nums whitespace-nowrap shrink-0">
                      {row.price}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Privacy Promise */}
        <section id="privacy-promise" className="bg-[#E0F2FE]/60">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 text-center">
            <div className="w-12 h-12 rounded-2xl bg-[#1E3A8A] text-white flex items-center justify-center mx-auto mb-3">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-[#1E3A8A] mb-2">
              Your photos &amp; contact details stay private
            </h2>
            <p className="text-sm sm:text-[15px] leading-relaxed text-[#334155] max-w-2xl mx-auto">
              Uploaded bouquet photos stay inside your own browser preview and
              are never stored publicly. Your contact details are visible only
              to the owner of {config.businessName}, and you can request data
              deletion anytime.
            </p>
          </div>
        </section>
      </main>

      <footer className="bg-[#14532D] text-[#DCFCE7]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-7 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
          <p className="font-editorial text-lg font-bold text-white">
            {config.businessName}
          </p>
          <p>
            Virtual Bouquet Designer · Handmade photo bouquets crafted to order
          </p>
        </div>
      </footer>
    </div>
  );
}
