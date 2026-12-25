/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { DataDeletionModal } from './components/DataDeletionModal';
import { FinalRevealScreen } from './components/FinalRevealScreen';
import { OwnerConfigModal } from './components/OwnerConfigModal';
import { OwnerDashboardModal } from './components/OwnerDashboardModal';
import { StudioWorkspace } from './components/StudioWorkspace';
import { WelcomeScreen } from './components/WelcomeScreen';
import {
  DEFAULT_STUDIO_CONFIG,
  GYPSOPHILA_COLORS,
  PHOTO_ARRANGEMENTS,
  RIBBON_COLORS,
  WRAPPING_MATERIALS,
  getAllWrappings,
} from './data/studioCatalog';
import type {
  BouquetDesignState,
  CustomerProfile,
  DesignSessionSummary,
  DesignSnapshot,
  PriceBreakdown,
  StudioConfig,
} from './types/bouquet';
import {
  CUSTOMER_TOKEN_STORAGE_KEY,
  fetchCurrentCustomer,
  fetchOwnerStudioConfig,
  fetchPublicBrand,
  saveOwnerStudioConfig,
  startNewCustomerSession,
  trackCustomerEvent,
  type TrackedEventType,
} from './utils/api';
import {
  calculatePriceBreakdown,
  getSelectedBouquetSize,
} from './utils/pricing';

type AppView = 'welcome' | 'studio' | 'reveal';

const OWNER_CONFIG_STORAGE_KEY = 'fib_owner_config_v2';

function createInitialDesign(defaultSizeId: string): BouquetDesignState {
  const defaultSlots =
    defaultSizeId === 'petite'
      ? 5
      : defaultSizeId === 'signature'
      ? 12
      : defaultSizeId === 'grand'
      ? 18
      : 9;
  return {
    bouquetSizeId: defaultSizeId,
    targetPhotoSlots: defaultSlots,
    photoArrangement: 'signature-fan',
    customBasePrice: null,
    photos: [],
    // Never automatically select optional paid decorations
    wrappingMaterial: 'standard-paper',
    wrappingPaperId: null,
    wrappingSheetCount: 1,
    ribbonColorId: null,
    bowStyle: 'classic',
    bowCount: 0,
    handleBowColorId: null,
    handleBowSize: 'small',
    gypsophilaColors: [],
    gypsophilaCoverage: 'small',
    stickerSheetCount: 0,
    stickerSheetThemeId: 'coquette-floral-sheet',
    placedStickers: [],
    personalMessage: '',
    messageFrom: '',
    budgetLimit: null,
  };
}

function isValidConfig(data: unknown): data is StudioConfig {
  if (!data || typeof data !== 'object') return false;
  const candidate = data as Partial<StudioConfig>;
  return (
    typeof candidate.businessName === 'string' &&
    Array.isArray(candidate.bouquetSizes) &&
    candidate.bouquetSizes.length > 0 &&
    typeof candidate.pricing === 'object' &&
    candidate.pricing !== null
  );
}

function mergeStudioConfig(
  base: StudioConfig,
  override: Partial<StudioConfig>
): StudioConfig {
  const mergedSizes = (override.bouquetSizes ?? base.bouquetSizes).map((sz) => {
    const fallback = base.bouquetSizes.find((b) => b.id === sz.id);
    return {
      ...fallback,
      ...sz,
      productionCosts: sz.productionCosts
        ? {
            ...(fallback?.productionCosts ?? {
              roseCount: 0,
              ribbonPerRoseMeters: 1.2,
              ribbonCostPerMeter: 5,
              greenStemsCost: 0,
              glueCost: 0,
              tapeOtherCost: 0,
              baseWrappingCost: 0,
              labourContribution: 0,
              wastagePercent: 5,
            }),
            ...sz.productionCosts,
          }
        : fallback?.productionCosts,
    };
  });

  return {
    ...base,
    ...override,
    bouquetSizes: mergedSizes,
    pricing: {
      ...base.pricing,
      ...(override.pricing ?? {}),
      wrappingMaterialSurcharges: {
        ...base.pricing.wrappingMaterialSurcharges,
        ...(override.pricing?.wrappingMaterialSurcharges ?? {}),
      },
      ownerCosts: {
        ...base.pricing.ownerCosts,
        ...(override.pricing?.ownerCosts ?? {}),
      },
      wrappingPrices: {
        ...base.pricing.wrappingPrices,
        ...(override.pricing?.wrappingPrices ?? {}),
      },
      customCutoutSticker: {
        ...base.pricing.customCutoutSticker,
        ...(override.pricing?.customCutoutSticker ?? {}),
      },
    },
  };
}

function buildDesignSnapshot(
  design: BouquetDesignState,
  config: StudioConfig,
  breakdown: PriceBreakdown
): DesignSnapshot {
  const size = getSelectedBouquetSize(config, design.bouquetSizeId);
  const allWraps = getAllWrappings(config);
  const wrap = allWraps.find((w) => w.id === design.wrappingPaperId);
  const mat = WRAPPING_MATERIALS.find((m) => m.id === design.wrappingMaterial);
  const arr = PHOTO_ARRANGEMENTS.find((a) => a.id === design.photoArrangement);
  const topRib = RIBBON_COLORS.find((r) => r.id === design.ribbonColorId);
  const handleRib = RIBBON_COLORS.find((r) => r.id === design.handleBowColorId);
  const gypNames = design.gypsophilaColors.map(
    (cid) =>
      GYPSOPHILA_COLORS.find((g) => g.id === cid)?.name.replace(
        ' Gypsophila',
        ''
      ) ?? cid
  );

  // Strictly metadata only — NEVER include base64 photo data URLs!
  return {
    bouquetSizeName: size.name,
    photoCount: breakdown.photoCount,
    arrangement: arr?.name ?? 'Signature Fan',
    wrappingName: wrap?.name ?? null,
    wrappingMaterial: wrap ? mat?.shortLabel ?? null : null,
    wrappingSheetCount: wrap ? design.wrappingSheetCount : 0,
    topBow:
      topRib && design.bowCount > 0
        ? `${design.bowCount}× ${topRib.name}`
        : null,
    handleBow: handleRib
      ? `${design.handleBowSize === 'large' ? 'Large' : 'Small'} ${handleRib.name}`
      : null,
    gypsophila:
      gypNames.length > 0
        ? `${gypNames.join(', ')} (${design.gypsophilaCoverage})`
        : null,
    stickersSummary:
      breakdown.requiredStickerSheets > 0 || design.placedStickers.length > 0
        ? `${design.placedStickers.length} placed · ${breakdown.requiredStickerSheets} sheet${
            breakdown.requiredStickerSheets === 1 ? '' : 's'
          }`
        : 'None',
    messageCard: design.personalMessage.trim()
      ? design.personalMessage.trim().slice(0, 90)
      : null,
    customizationTotal: breakdown.customizationTotal,
    basePrice: breakdown.basePrice,
    estimatedTotal: breakdown.finalTotal,
  };
}

export default function App() {
  const [config, setConfig] = useState<StudioConfig>(DEFAULT_STUDIO_CONFIG);
  const [view, setView] = useState<AppView>('welcome');
  const [ownerDashboardOpen, setOwnerDashboardOpen] = useState(false);
  const [ownerConfigOpen, setOwnerConfigOpen] = useState(false);
  const [deletionModalOpen, setDeletionModalOpen] = useState(false);

  // Strictly in-memory owner auth token (NEVER saved to localStorage/sessionStorage!)
  const [ownerToken, setOwnerToken] = useState<string | null>(null);

  // Public brand owner photo flag
  const [hasOwnerPhoto, setHasOwnerPhoto] = useState(false);
  const [ownerPhotoVersion, setOwnerPhotoVersion] = useState<string | null>(null);

  // Customer registration & active session
  const [customerToken, setCustomerToken] = useState<string | null>(() => {
    try {
      return localStorage.getItem(CUSTOMER_TOKEN_STORAGE_KEY);
    } catch {
      return null;
    }
  });
  const [customer, setCustomer] = useState<CustomerProfile | null>(null);
  const [activeSession, setActiveSession] = useState<DesignSessionSummary | null>(
    null
  );

  const [design, setDesign] = useState<BouquetDesignState>(() =>
    createInitialDesign(DEFAULT_STUDIO_CONFIG.bouquetSizes[1]?.id ?? 'classic')
  );

  const studioPreviewSvgRef = useRef<SVGSVGElement | null>(null);
  const designStepRef = useRef<string>('size');
  const completedRef = useRef<boolean>(false);

  const breakdown = useMemo(
    () => calculatePriceBreakdown(design, config),
    [design, config]
  );

  const latestRef = useRef({
    customerToken,
    design,
    config,
    breakdown,
    view,
  });
  useEffect(() => {
    latestRef.current = { customerToken, design, config, breakdown, view };
  }, [customerToken, design, config, breakdown, view]);

  // Load runtime pricing-config.json merged with public server config
  useEffect(() => {
    let active = true;
    Promise.all([
      fetch('/pricing-config.json', { cache: 'no-store' })
        .then((r) => (r.ok ? r.json() : null))
        .catch(() => null),
      fetchPublicBrand().catch(() => null),
    ]).then(([localJson, publicBrand]) => {
      if (!active) return;
      let next = DEFAULT_STUDIO_CONFIG;
      if (isValidConfig(localJson)) {
        next = mergeStudioConfig(DEFAULT_STUDIO_CONFIG, localJson);
      }
      if (publicBrand) {
        setHasOwnerPhoto(Boolean(publicBrand.hasOwnerPhoto));
        setOwnerPhotoVersion(publicBrand.ownerPhotoUpdatedAt ?? null);
        if (publicBrand.studioConfig && typeof publicBrand.studioConfig === 'object') {
          next = mergeStudioConfig(next, publicBrand.studioConfig);
        }
      }
      setConfig(next);
      setDesign((prev) => {
        const exists = next.bouquetSizes.some((s) => s.id === prev.bouquetSizeId);
        return exists
          ? prev
          : { ...prev, bouquetSizeId: next.bouquetSizes[0].id };
      });
    });

    return () => {
      active = false;
    };
  }, []);

  // Restore returning customer session if token exists
  useEffect(() => {
    if (!customerToken) return;
    let active = true;
    fetchCurrentCustomer(customerToken)
      .then((res) => {
        if (!active) return;
        setCustomer(res.customer);
        setActiveSession(res.session);
        completedRef.current = res.session?.status === 'completed';
      })
      .catch(() => {
        if (!active) return;
        try {
          localStorage.removeItem(CUSTOMER_TOKEN_STORAGE_KEY);
        } catch {
          // ignore
        }
        setCustomerToken(null);
        setCustomer(null);
        setActiveSession(null);
      });
    return () => {
      active = false;
    };
  }, [customerToken]);

  // When owner authenticates, pull full server config (including private owner costs)
  useEffect(() => {
    if (!ownerToken) return;
    let active = true;
    fetchOwnerStudioConfig(ownerToken)
      .then((res) => {
        if (!active || !res.studioConfig) return;
        setConfig((prev) => mergeStudioConfig(prev, res.studioConfig!));
      })
      .catch(() => {
        // ignore if config hasn't been saved to DB yet
      });
    return () => {
      active = false;
    };
  }, [ownerToken]);

  // Hidden owner trigger: ?owner=1 or Ctrl+Shift+O (opens login-gated OwnerDashboardModal)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('owner') === '1') {
      setOwnerDashboardOpen(true);
    }
    const handleKey = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'o') {
        e.preventDefault();
        setOwnerDashboardOpen(true);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, []);

  // Fire-and-forget tracking helper
  const emitEvent = useCallback(
    (
      eventType: TrackedEventType,
      stepOverride?: string,
      overrideToken?: string
    ) => {
      const { customerToken: tok, design: d, config: c, breakdown: b } =
        latestRef.current;
      const activeTok = overrideToken ?? tok;
      if (!activeTok) return;
      const snapshot = buildDesignSnapshot(d, c, b);
      trackCustomerEvent(activeTok, {
        eventType,
        step: stepOverride ?? designStepRef.current,
        photoCount: b.photoCount,
        estimatedPrice: b.finalTotal ?? b.customizationTotal,
        basePrice: b.basePrice,
        designSnapshot: snapshot,
      }).catch(() => {
        // non-blocking telemetry
      });
    },
    []
  );

  // Track pagehide as session_left if customer entered studio and hasn't completed
  useEffect(() => {
    const handlePageHide = () => {
      const { customerToken: tok, design: d, config: c, breakdown: b, view: v } =
        latestRef.current;
      if (!tok || v === 'welcome' || completedRef.current) return;
      const payload = JSON.stringify({
        eventType: 'session_left',
        step: designStepRef.current,
        photoCount: b.photoCount,
        estimatedPrice: b.finalTotal ?? b.customizationTotal,
        basePrice: b.basePrice,
        designSnapshot: buildDesignSnapshot(d, c, b),
      });
      fetch('/api/customer/events', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${tok}`,
        },
        body: payload,
        keepalive: true,
      }).catch(() => {
        // ignore
      });
    };
    window.addEventListener('pagehide', handlePageHide);
    return () => window.removeEventListener('pagehide', handlePageHide);
  }, []);

  // Debounced snapshot sync while customizing inside StudioWorkspace
  useEffect(() => {
    if (view !== 'studio' || !customerToken) return;
    const timer = window.setTimeout(() => {
      emitEvent('customized_bouquet');
    }, 4000);
    return () => window.clearTimeout(timer);
  }, [design, view, customerToken, emitEvent]);

  const handleRegistered = (
    token: string,
    profile: CustomerProfile,
    session: DesignSessionSummary
  ) => {
    try {
      localStorage.setItem(CUSTOMER_TOKEN_STORAGE_KEY, token);
    } catch {
      // ignore
    }
    setCustomerToken(token);
    setCustomer(profile);
    setActiveSession(session);
    completedRef.current = false;
    designStepRef.current = 'size';
    setView('studio');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    window.setTimeout(() => emitEvent('entered_designer', 'size', token), 50);
  };

  const handleResumeSession = () => {
    setView('studio');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    emitEvent('entered_designer', designStepRef.current);
  };

  const handleStartNewSession = async () => {
    if (!customerToken) {
      setView('welcome');
      return;
    }
    try {
      const res = await startNewCustomerSession(customerToken);
      try {
        localStorage.setItem(CUSTOMER_TOKEN_STORAGE_KEY, res.token);
      } catch {
        // ignore
      }
      setCustomerToken(res.token);
      setActiveSession(res.session);
      completedRef.current = false;
      designStepRef.current = 'size';
      const defaultSize =
        config.bouquetSizes[1]?.id ?? config.bouquetSizes[0]?.id ?? 'classic';
      setDesign(createInitialDesign(defaultSize));
      setView('studio');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      window.setTimeout(
        () => emitEvent('entered_designer', 'size', res.token),
        50
      );
    } catch {
      setView('welcome');
    }
  };

  const handleSwitchCustomer = () => {
    try {
      localStorage.removeItem(CUSTOMER_TOKEN_STORAGE_KEY);
    } catch {
      // ignore
    }
    setCustomerToken(null);
    setCustomer(null);
    setActiveSession(null);
    completedRef.current = false;
    const defaultSize =
      config.bouquetSizes[1]?.id ?? config.bouquetSizes[0]?.id ?? 'classic';
    setDesign(createInitialDesign(defaultSize));
    setView('welcome');
  };

  const handleDataDeleted = () => {
    handleSwitchCustomer();
  };

  const handleCompleteDesign = () => {
    completedRef.current = true;
    designStepRef.current = 'reveal';
    setView('reveal');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    emitEvent('viewed_final_preview', 'reveal');
    emitEvent('completed_design', 'reveal');
  };

  const handleEditBouquet = () => {
    setView('studio');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleStartAgain = () => {
    if (customerToken) {
      handleStartNewSession();
      return;
    }
    const defaultSize =
      config.bouquetSizes[1]?.id ?? config.bouquetSizes[0]?.id ?? 'classic';
    setDesign(createInitialDesign(defaultSize));
    setView('studio');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveOwnerConfig = async (next: StudioConfig) => {
    setConfig(next);
    if (ownerToken) {
      try {
        await saveOwnerStudioConfig(ownerToken, next);
      } catch {
        // fallback copy kept only in memory if request fails
      }
    }
    try {
      localStorage.removeItem(OWNER_CONFIG_STORAGE_KEY);
    } catch {
      // ignore
    }
  };

  const handleResetOwnerConfig = async () => {
    setConfig(DEFAULT_STUDIO_CONFIG);
    if (ownerToken) {
      try {
        await saveOwnerStudioConfig(ownerToken, DEFAULT_STUDIO_CONFIG);
      } catch {
        // ignore
      }
    }
    try {
      localStorage.removeItem(OWNER_CONFIG_STORAGE_KEY);
    } catch {
      // ignore
    }
  };

  return (
    <>
      {view === 'welcome' && (
        <WelcomeScreen
          config={config}
          existingCustomer={customer}
          existingSession={activeSession}
          hasOwnerPhoto={hasOwnerPhoto}
          ownerPhotoVersion={ownerPhotoVersion}
          onRegistered={handleRegistered}
          onResumeSession={handleResumeSession}
          onStartNewSession={handleStartNewSession}
          onSwitchCustomer={handleSwitchCustomer}
          onRequestDeleteData={() => setDeletionModalOpen(true)}
          onOpenOwnerDashboard={() => setOwnerDashboardOpen(true)}
        />
      )}

      {view === 'reveal' && (
        <FinalRevealScreen
          design={design}
          config={config}
          breakdown={breakdown}
          customer={customer}
          customerToken={customerToken}
          designRef={activeSession?.id ?? 'FIB-GUEST'}
          onEditBouquet={handleEditBouquet}
          onStartAgain={handleStartAgain}
          onOrderButtonClick={() => emitEvent('clicked_order_button', 'reveal')}
          onOrderEnquirySent={() => emitEvent('sent_order_enquiry', 'reveal')}
        />
      )}

      {view === 'studio' && (
        <StudioWorkspace
          design={design}
          config={config}
          breakdown={breakdown}
          customerName={customer?.name}
          designRef={activeSession?.id}
          onUpdateDesign={setDesign}
          onBackToWelcome={() => {
            setView('welcome');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onCompleteDesign={handleCompleteDesign}
          onStepChange={(step) => {
            designStepRef.current = step;
          }}
          onTrackAction={(action) => emitEvent(action)}
          onRequestDeleteData={() => setDeletionModalOpen(true)}
          previewSvgRef={studioPreviewSvgRef}
        />
      )}

      {deletionModalOpen && customer && customerToken && (
        <DataDeletionModal
          customer={customer}
          customerToken={customerToken}
          onDeleted={handleDataDeleted}
          onClose={() => setDeletionModalOpen(false)}
        />
      )}

      {ownerDashboardOpen && !ownerConfigOpen && (
        <OwnerDashboardModal
          config={config}
          ownerToken={ownerToken}
          hasOwnerPhoto={hasOwnerPhoto}
          ownerPhotoVersion={ownerPhotoVersion}
          onOwnerTokenChange={setOwnerToken}
          onOwnerPhotoChange={(hasPhoto, version) => {
            setHasOwnerPhoto(hasPhoto);
            setOwnerPhotoVersion(version);
          }}
          onOpenStudioConfig={() => setOwnerConfigOpen(true)}
          onClose={() => setOwnerDashboardOpen(false)}
        />
      )}

      {ownerConfigOpen && ownerToken && (
        <OwnerConfigModal
          config={config}
          onSaveConfig={handleSaveOwnerConfig}
          onResetDefaults={handleResetOwnerConfig}
          onClose={() => setOwnerConfigOpen(false)}
        />
      )}
    </>
  );
}
