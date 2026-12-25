import React, { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  Clock,
  Download,
  Eye,
  Lock,
  LogOut,
  RefreshCw,
  Search,
  Settings,
  ShoppingBag,
  Star,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type {
  DeletionRequestRecord,
  OrderStatus,
  OwnerAnalyticsResponse,
  OwnerCustomerRecord,
  OwnerReviewRecord,
  OwnerSessionRecord,
  StudioConfig,
} from '../types/bouquet';
import {
  deleteOwnerCustomer,
  deleteOwnerPhoto,
  downloadOwnerCsv,
  fetchOwnerAnalytics,
  fetchOwnerAuthStatus,
  fetchOwnerCustomerDetail,
  fetchOwnerCustomers,
  fetchOwnerDeletionRequests,
  fetchOwnerReviews,
  fetchOwnerSessions,
  loginOwner,
  setupOwnerPassword,
  updateOwnerOrderStatus,
  uploadOwnerPhoto,
} from '../utils/api';
import { formatCurrency } from '../utils/pricing';

type DashboardTab =
  | 'overview'
  | 'abandoned'
  | 'orders'
  | 'reviews'
  | 'customers'
  | 'settings';

interface OwnerDashboardModalProps {
  config: StudioConfig;
  ownerToken: string | null;
  hasOwnerPhoto: boolean;
  ownerPhotoVersion: string | null;
  onOwnerTokenChange: (token: string | null) => void;
  onOwnerPhotoChange: (hasPhoto: boolean, version: string | null) => void;
  onOpenStudioConfig: () => void;
  onClose: () => void;
}

const ORDER_STATUS_META: Record<
  OrderStatus,
  { label: string; badgeClass: string }
> = {
  none: { label: 'None', badgeClass: 'bg-[#F1F5F9] text-[#475569]' },
  new_enquiry: {
    label: 'New Enquiry',
    badgeClass: 'bg-[#E0F2FE] text-[#1E3A8A]',
  },
  contacted: {
    label: 'Contacted',
    badgeClass: 'bg-[#EDE9FE] text-[#5B21B6]',
  },
  confirmed: {
    label: 'Confirmed',
    badgeClass: 'bg-[#DCFCE7] text-[#14532D]',
  },
  completed: {
    label: 'Completed',
    badgeClass: 'bg-[#14532D] text-white',
  },
  cancelled: {
    label: 'Cancelled',
    badgeClass: 'bg-[#FEE2E2] text-[#991B1B]',
  },
};

const FUNNEL_COLORS = [
  '#14532D',
  '#166534',
  '#1E3A8A',
  '#1D4ED8',
  '#5B21B6',
  '#7C3AED',
  '#D97706',
];

function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

export function OwnerDashboardModal({
  config,
  ownerToken,
  hasOwnerPhoto,
  ownerPhotoVersion,
  onOwnerTokenChange,
  onOwnerPhotoChange,
  onOpenStudioConfig,
  onClose,
}: OwnerDashboardModalProps) {
  const sym = config.currencySymbol;

  // Auth state
  const [authStatusLoading, setAuthStatusLoading] = useState(true);
  const [needsFirstRunSetup, setNeedsFirstRunSetup] = useState(false);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [authSubmitting, setAuthSubmitting] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Active dashboard state
  const [activeTab, setActiveTab] = useState<DashboardTab>('overview');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Data
  const [analytics, setAnalytics] = useState<OwnerAnalyticsResponse | null>(null);
  const [sessions, setSessions] = useState<OwnerSessionRecord[]>([]);
  const [sessionFilter, setSessionFilter] = useState<
    'abandoned' | 'started' | 'registered' | 'completed' | 'all'
  >('abandoned');
  const [orderSessions, setOrderSessions] = useState<OwnerSessionRecord[]>([]);
  const [reviews, setReviews] = useState<OwnerReviewRecord[]>([]);
  const [avgRating, setAvgRating] = useState<number | null>(null);
  const [reviewMinRating, setReviewMinRating] = useState<number>(1);
  const [reviewMaxRating, setReviewMaxRating] = useState<number>(10);
  const [reviewFromDate, setReviewFromDate] = useState('');
  const [reviewToDate, setReviewToDate] = useState('');
  const [customers, setCustomers] = useState<OwnerCustomerRecord[]>([]);
  const [customerQuery, setCustomerQuery] = useState('');
  const [deletionRequests, setDeletionRequests] = useState<DeletionRequestRecord[]>([]);
  const [selectedCustomerDetail, setSelectedCustomerDetail] = useState<{
    customer: OwnerCustomerRecord;
    sessions: OwnerSessionRecord[];
    reviews: OwnerReviewRecord[];
  } | null>(null);
  const [confirmDeleteCustomerId, setConfirmDeleteCustomerId] = useState<
    string | null
  >(null);

  // Inline order editor drafts keyed by sessionId
  const [orderDrafts, setOrderDrafts] = useState<
    Record<
      string,
      {
        orderStatus: Exclude<OrderStatus, 'none'>;
        confirmedOrderValue: string;
        ownerNotes: string;
      }
    >
  >({});
  const [savingOrderId, setSavingOrderId] = useState<string | null>(null);

  // Owner photo upload state
  const [photoBusy, setPhotoBusy] = useState(false);

  const showNotice = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice(null), 3200);
  };

  useEffect(() => {
    let active = true;
    setAuthStatusLoading(true);
    fetchOwnerAuthStatus()
      .then((res) => {
        if (!active) return;
        setNeedsFirstRunSetup(res.needsFirstRunSetup);
      })
      .catch(() => {
        if (!active) return;
        setAuthError('Could not reach the server to verify owner status.');
      })
      .finally(() => {
        if (active) setAuthStatusLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const loadDashboardData = useCallback(
    async (token: string) => {
      setLoading(true);
      setError(null);
      try {
        const [analyticsRes, sessionsRes, allOrdersRes, reviewsRes, customersRes, delRes] =
          await Promise.all([
            fetchOwnerAnalytics(token),
            fetchOwnerSessions(token, sessionFilter),
            fetchOwnerSessions(token, 'all'),
            fetchOwnerReviews(token, {
              minRating: reviewMinRating,
              maxRating: reviewMaxRating,
              fromDate: reviewFromDate || undefined,
              toDate: reviewToDate || undefined,
            }),
            fetchOwnerCustomers(token, customerQuery),
            fetchOwnerDeletionRequests(token),
          ]);
        setAnalytics(analyticsRes);
        setSessions(sessionsRes.sessions);
        const orderCandidates = allOrdersRes.sessions.filter(
          (s) =>
            s.orderClicked ||
            s.orderEnquirySent ||
            s.orderStatus !== 'none' ||
            s.status === 'completed'
        );
        setOrderSessions(orderCandidates);
        setOrderDrafts((prev) => {
          const next = { ...prev };
          for (const s of orderCandidates) {
            if (!next[s.id]) {
              next[s.id] = {
                orderStatus:
                  s.orderStatus === 'none' ? 'new_enquiry' : s.orderStatus,
                confirmedOrderValue:
                  s.confirmedOrderValue !== null && s.confirmedOrderValue !== undefined
                    ? String(s.confirmedOrderValue)
                    : '',
                ownerNotes: s.ownerNotes ?? '',
              };
            }
          }
          return next;
        });
        setReviews(reviewsRes.reviews);
        setAvgRating(reviewsRes.averageRating);
        setCustomers(customersRes.customers);
        setDeletionRequests(delRes.requests);
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : 'Failed to load dashboard data.';
        if (msg.toLowerCase().includes('unauthorized') || msg.includes('401')) {
          onOwnerTokenChange(null);
          setAuthError('Your owner session expired. Please sign in again.');
        } else {
          setError(msg);
        }
      } finally {
        setLoading(false);
      }
    },
    [
      sessionFilter,
      reviewMinRating,
      reviewMaxRating,
      reviewFromDate,
      reviewToDate,
      customerQuery,
      onOwnerTokenChange,
    ]
  );

  useEffect(() => {
    if (ownerToken) {
      loadDashboardData(ownerToken);
    }
  }, [ownerToken, loadDashboardData]);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    if (password.length < 8 && needsFirstRunSetup) {
      setAuthError('Please choose a password with at least 8 characters.');
      return;
    }
    if (needsFirstRunSetup && password !== confirmPassword) {
      setAuthError('Passwords do not match.');
      return;
    }
    setAuthSubmitting(true);
    try {
      const res = needsFirstRunSetup
        ? await setupOwnerPassword(password)
        : await loginOwner(password);
      onOwnerTokenChange(res.token);
      setPassword('');
      setConfirmPassword('');
      setNeedsFirstRunSetup(false);
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'Authentication failed.'
      );
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleSaveOrder = async (sessionId: string) => {
    if (!ownerToken) return;
    const draft = orderDrafts[sessionId];
    if (!draft) return;
    setSavingOrderId(sessionId);
    setError(null);
    try {
      const valTrim = draft.confirmedOrderValue.trim();
      const parsedVal = valTrim === '' ? null : Number(valTrim);
      if (parsedVal !== null && (!Number.isFinite(parsedVal) || parsedVal < 0)) {
        setError('Confirmed order value must be a valid non-negative number.');
        setSavingOrderId(null);
        return;
      }
      await updateOwnerOrderStatus(ownerToken, sessionId, {
        orderStatus: draft.orderStatus,
        confirmedOrderValue: parsedVal,
        ownerNotes: draft.ownerNotes.trim(),
      });
      showNotice(`Order status updated for ${sessionId}.`);
      await loadDashboardData(ownerToken);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update order.');
    } finally {
      setSavingOrderId(null);
    }
  };

  const handleViewCustomer = async (customerId: string) => {
    if (!ownerToken) return;
    try {
      const detail = await fetchOwnerCustomerDetail(ownerToken, customerId);
      setSelectedCustomerDetail(detail);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load customer.');
    }
  };

  const handleDeleteCustomer = async (customerId: string) => {
    if (!ownerToken) return;
    try {
      await deleteOwnerCustomer(ownerToken, customerId);
      setConfirmDeleteCustomerId(null);
      if (selectedCustomerDetail?.customer.id === customerId) {
        setSelectedCustomerDetail(null);
      }
      showNotice('Customer record and associated data deleted.');
      await loadDashboardData(ownerToken);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete customer.');
    }
  };

  const handleOwnerPhotoUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !ownerToken) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('Please upload a JPG, PNG, or WEBP photo.');
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      setError('Photo must be 4 MB or smaller.');
      return;
    }
    setPhotoBusy(true);
    setError(null);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () =>
          typeof reader.result === 'string'
            ? resolve(reader.result)
            : reject(new Error('Could not read file'));
        reader.onerror = () => reject(new Error('File read error'));
        reader.readAsDataURL(file);
      });
      const res = await uploadOwnerPhoto(ownerToken, dataUrl);
      onOwnerPhotoChange(true, res.updatedAt);
      showNotice('Owner photo updated on the Welcome screen!');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Photo upload failed.');
    } finally {
      setPhotoBusy(false);
    }
  };

  const handleDeleteOwnerPhoto = async () => {
    if (!ownerToken) return;
    setPhotoBusy(true);
    setError(null);
    try {
      await deleteOwnerPhoto(ownerToken);
      onOwnerPhotoChange(false, null);
      showNotice('Owner photo removed.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not remove photo.');
    } finally {
      setPhotoBusy(false);
    }
  };

  const handleExport = async (type: 'customers' | 'sessions' | 'reviews') => {
    if (!ownerToken) return;
    try {
      await downloadOwnerCsv(ownerToken, type);
      showNotice(`Exported ${type} CSV.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Export failed.');
    }
  };

  // === Auth Gate View ===
  if (!ownerToken) {
    return (
      <div
        className="fixed inset-0 z-50 bg-[#0F172A]/75 backdrop-blur-sm flex items-center justify-center p-4"
        role="dialog"
        aria-modal="true"
        aria-label="Private Owner Login"
      >
        <div className="bg-[#FBF9F4] border-2 border-[#14532D]/25 rounded-3xl w-full max-w-md overflow-hidden shadow-2xl">
          <div className="px-6 py-4 bg-[#14532D] text-white flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Lock className="w-5 h-5 text-[#DCFCE7]" />
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#DCFCE7]">
                  Private Business Area
                </p>
                <h2 className="font-editorial text-2xl font-bold">
                  {needsFirstRunSetup
                    ? 'Set Owner Password'
                    : 'Owner Dashboard Login'}
                </h2>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-9 h-9 rounded-full hover:bg-white/15 flex items-center justify-center cursor-pointer"
              aria-label="Close owner login"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="p-6 space-y-4">
            {authStatusLoading ? (
              <p className="text-sm text-[#475569] text-center py-4">
                Checking access status...
              </p>
            ) : (
              <form onSubmit={handleAuthSubmit} className="space-y-4">
                <p className="text-xs leading-relaxed text-[#334155] bg-[#EDE9FE] border border-[#DDD6FE] rounded-2xl p-3.5">
                  {needsFirstRunSetup
                    ? 'First-time setup: No owner password is set yet. Create a strong password (at least 8 characters) to lock this private dashboard permanently.'
                    : 'Enter your private owner password to view customer insights, abandoned designs, reviews, orders, and studio settings.'}
                </p>

                <label className="block space-y-1">
                  <span className="text-xs font-bold text-[#0F172A]">
                    {needsFirstRunSetup ? 'New Owner Password' : 'Owner Password'}
                  </span>
                  <input
                    type="password"
                    required
                    autoComplete={
                      needsFirstRunSetup ? 'new-password' : 'current-password'
                    }
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter password"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#CBD5E1] text-sm text-[#0F172A] focus:outline-none focus:border-[#1E3A8A]"
                  />
                </label>

                {needsFirstRunSetup && (
                  <label className="block space-y-1">
                    <span className="text-xs font-bold text-[#0F172A]">
                      Confirm Owner Password
                    </span>
                    <input
                      type="password"
                      required
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter password"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#CBD5E1] text-sm text-[#0F172A] focus:outline-none focus:border-[#1E3A8A]"
                    />
                  </label>
                )}

                {authError && (
                  <p className="text-xs font-bold text-[#991B1B] bg-[#FEE2E2] rounded-xl px-3.5 py-2">
                    {authError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={authSubmitting}
                  className="w-full min-h-[46px] rounded-full bg-[#14532D] text-white text-sm font-bold hover:bg-[#166534] disabled:opacity-60 cursor-pointer"
                >
                  {authSubmitting
                    ? 'Verifying...'
                    : needsFirstRunSetup
                    ? 'Create Owner Password & Open'
                    : 'Sign In to Dashboard'}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    );
  }

  // === Authenticated Owner Dashboard ===
  const navTabs: Array<{
    id: DashboardTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'overview', label: 'Overview & Funnel', icon: BarChart3 },
    { id: 'abandoned', label: 'Abandoned Designs', icon: Clock },
    { id: 'orders', label: 'Orders', icon: ShoppingBag },
    { id: 'reviews', label: 'Reviews', icon: Star },
    { id: 'customers', label: 'Customers', icon: Users },
    { id: 'settings', label: 'Brand & Studio', icon: Settings },
  ];

  const ownerPhotoUrl = hasOwnerPhoto
    ? `/api/brand/owner-photo${ownerPhotoVersion ? `?v=${encodeURIComponent(ownerPhotoVersion)}` : ''}`
    : null;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0F172A]/75 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Owner Analytics Dashboard"
    >
      <div className="bg-[#FBF9F4] border-2 border-[#14532D]/30 rounded-3xl w-full max-w-6xl max-h-[94vh] flex flex-col overflow-hidden shadow-2xl">
        {/* Top Bar */}
        <div className="px-5 py-3.5 bg-[#14532D] text-white flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#DCFCE7]">
              Private Owner Analytics · {config.businessName}
            </p>
            <h2 className="font-editorial text-2xl font-bold leading-tight">
              Studio Dashboard
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => loadDashboardData(ownerToken)}
              disabled={loading}
              className="min-h-[36px] px-3 rounded-full bg-white/15 hover:bg-white/25 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
            <button
              type="button"
              onClick={() => onOwnerTokenChange(null)}
              className="min-h-[36px] px-3 rounded-full bg-white/15 hover:bg-white/25 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign Out
            </button>
            <button
              type="button"
              onClick={onClose}
              className="w-9 h-9 rounded-full hover:bg-white/15 flex items-center justify-center cursor-pointer"
              aria-label="Close dashboard"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="px-4 py-2.5 bg-white border-b border-[#D6D3C4] flex flex-wrap gap-1.5 shrink-0">
          {navTabs.map((t) => {
            const Icon = t.icon;
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`min-h-[36px] px-3.5 py-1.5 rounded-full text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                  active
                    ? 'bg-[#1E3A8A] text-white'
                    : 'bg-[#F1ECE1] text-[#0F172A] hover:bg-[#E0F2FE]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>

        {/* Banners */}
        {(error || notice) && (
          <div className="px-5 pt-3 shrink-0 space-y-2">
            {error && (
              <p className="text-xs font-bold text-[#991B1B] bg-[#FEE2E2] border border-[#FCA5A5] rounded-xl px-3.5 py-2">
                {error}
              </p>
            )}
            {notice && (
              <p className="text-xs font-bold text-[#14532D] bg-[#DCFCE7] border border-[#86EFAC] rounded-xl px-3.5 py-2">
                {notice}
              </p>
            )}
          </div>
        )}

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5 text-sm">
          {/* === TAB 1: OVERVIEW & FUNNEL === */}
          {activeTab === 'overview' && analytics && (
            <div className="space-y-6">
              {/* Customer Overview KPIs */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                {[
                  {
                    label: 'Registered Customers',
                    value: analytics.overview.totalRegisteredCustomers,
                    accent: 'text-[#14532D] border-[#DCFCE7] bg-white',
                  },
                  {
                    label: 'Unique Customers',
                    value: analytics.overview.totalUniqueCustomers,
                    accent: 'text-[#1E3A8A] border-[#E0F2FE] bg-white',
                  },
                  {
                    label: 'Design Sessions',
                    value: analytics.overview.totalDesignSessions,
                    accent: 'text-[#5B21B6] border-[#EDE9FE] bg-white',
                  },
                  {
                    label: 'New Registrations',
                    value: analytics.overview.newRegistrations,
                    accent: 'text-[#14532D] border-[#D6D3C4] bg-white',
                  },
                  {
                    label: 'Returning Customers',
                    value: analytics.overview.returningCustomers,
                    accent: 'text-[#D97706] border-[#FEF3C7] bg-white',
                  },
                ].map((kpi) => (
                  <div
                    key={kpi.label}
                    className={`p-4 rounded-2xl border-2 ${kpi.accent} shadow-xs`}
                  >
                    <p className="text-[11px] font-bold uppercase tracking-wide text-[#64748B]">
                      {kpi.label}
                    </p>
                    <p className="text-3xl font-extrabold tabular-nums mt-1">
                      {kpi.value}
                    </p>
                  </div>
                ))}
              </div>

              {/* Journey & Conversion KPIs */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-4 rounded-2xl bg-[#EDE9FE]/60 border border-[#DDD6FE]">
                  <p className="text-[11px] font-bold uppercase text-[#5B21B6]">
                    Registered Never Started
                  </p>
                  <p className="text-2xl font-extrabold tabular-nums text-[#0F172A] mt-1">
                    {analytics.counts.registeredNeverStarted}
                  </p>
                </div>
                <div className="p-4 rounded-2xl bg-[#FEF3C7]/70 border border-[#FDE68A]">
                  <p className="text-[11px] font-bold uppercase text-[#92400E]">
                    Abandoned Designs
                  </p>
                  <p className="text-2xl font-extrabold tabular-nums text-[#0F172A] mt-1">
                    {analytics.counts.abandonedCount}
                  </p>
                </div>
                <div className="p-4 rounded-2xl bg-[#E0F2FE]/80 border border-[#BAE6FD]">
                  <p className="text-[11px] font-bold uppercase text-[#1E3A8A]">
                    Order Enquiries
                  </p>
                  <p className="text-2xl font-extrabold tabular-nums text-[#0F172A] mt-1">
                    {analytics.counts.clickedOrderCount}
                  </p>
                  <p className="text-[11px] text-[#334155] mt-0.5">
                    {analytics.counts.enquiriesReceived} sent to WA/IG
                  </p>
                </div>
                <div className="p-4 rounded-2xl bg-[#DCFCE7]/80 border border-[#86EFAC]">
                  <p className="text-[11px] font-bold uppercase text-[#14532D]">
                    Confirmed Orders
                  </p>
                  <p className="text-2xl font-extrabold tabular-nums text-[#14532D] mt-1">
                    {analytics.counts.confirmedOrders +
                      analytics.counts.completedOrders}
                  </p>
                  <p className="text-[11px] text-[#166534] font-semibold mt-0.5 tabular-nums">
                    {analytics.counts.completedToConfirmedRate}% of completed ·{' '}
                    {formatCurrency(analytics.counts.totalConfirmedValue, sym)}
                  </p>
                </div>
              </div>

              {/* Funnel + Drop-off Charts */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                <div className="bg-white rounded-3xl border border-[#D6D3C4] p-5 space-y-3">
                  <div>
                    <h3 className="font-editorial text-xl font-bold text-[#14532D]">
                      Customer Journey Funnel
                    </h3>
                    <p className="text-xs text-[#64748B]">
                      Real session counts &amp; completion percentages
                    </p>
                  </div>

                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={analytics.funnel}
                        layout="vertical"
                        margin={{ left: 8, right: 20, top: 4, bottom: 4 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="#E5E2D5" />
                        <XAxis type="number" allowDecimals={false} fontSize={11} />
                        <YAxis
                          type="category"
                          dataKey="stage"
                          width={120}
                          fontSize={11}
                        />
                        <Tooltip
                          formatter={(value: unknown, _name: unknown, props: { payload?: { pct?: number } }) => [
                            `${String(value)} (${props?.payload?.pct ?? 0}%)`,
                            'Sessions',
                          ]}
                        />
                        <Bar dataKey="count" radius={[0, 8, 8, 0]}>
                          {analytics.funnel.map((entry, idx) => (
                            <Cell
                              key={entry.stage}
                              fill={FUNNEL_COLORS[idx % FUNNEL_COLORS.length]}
                            />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="bg-white rounded-3xl border border-[#D6D3C4] p-5 space-y-3">
                  <div>
                    <h3 className="font-editorial text-xl font-bold text-[#1E3A8A]">
                      Drop-Off by Last Step
                    </h3>
                    <p className="text-xs text-[#64748B]">
                      Where unfinished designs stop (real recorded sessions only)
                    </p>
                  </div>

                  {analytics.dropOffChart.length > 0 ? (
                    <div className="h-64 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                          data={analytics.dropOffChart}
                          margin={{ left: 4, right: 16, top: 8, bottom: 20 }}
                        >
                          <CartesianGrid strokeDasharray="3 3" stroke="#E5E2D5" />
                          <XAxis
                            dataKey="step"
                            fontSize={11}
                            angle={-15}
                            textAnchor="end"
                          />
                          <YAxis allowDecimals={false} fontSize={11} />
                          <Tooltip />
                          <Bar dataKey="count" fill="#5B21B6" radius={[8, 8, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  ) : (
                    <div className="h-64 flex items-center justify-center rounded-2xl bg-[#FBF9F4] border border-dashed border-[#D6D3C4] text-xs text-[#64748B] text-center px-6">
                      No abandoned sessions recorded yet. Real customer drop-offs
                      will appear here automatically.
                    </div>
                  )}
                </div>
              </div>

              {/* Quick Review Snapshot */}
              <div className="bg-white rounded-2xl border border-[#D6D3C4] p-4 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-[#EDE9FE] text-[#5B21B6] flex items-center justify-center">
                    <Star className="w-5 h-5 fill-current" />
                  </div>
                  <div>
                    <p className="text-xs font-bold uppercase text-[#64748B]">
                      Customer Satisfaction
                    </p>
                    <p className="text-lg font-extrabold text-[#0F172A] tabular-nums">
                      {analytics.counts.averageRating !== null
                        ? `${analytics.counts.averageRating} / 10 average`
                        : 'No ratings yet'}{' '}
                      <span className="text-xs font-semibold text-[#64748B]">
                        ({analytics.counts.totalReviews} review
                        {analytics.counts.totalReviews === 1 ? '' : 's'})
                      </span>
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('reviews')}
                  className="min-h-[38px] px-4 rounded-full bg-[#5B21B6] text-white text-xs font-bold cursor-pointer"
                >
                  View All Reviews
                </button>
              </div>
            </div>
          )}

          {/* === TAB 2: ABANDONED DESIGNS === */}
          {activeTab === 'abandoned' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-editorial text-2xl font-bold text-[#0F172A]">
                    Customer Design Sessions
                  </h3>
                  <p className="text-xs text-[#475569]">
                    Sessions inactive for 30+ minutes or closed before completing
                    are marked abandoned.
                  </p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      { id: 'abandoned', label: 'Abandoned' },
                      { id: 'registered', label: 'Never Started' },
                      { id: 'started', label: 'In Progress' },
                      { id: 'completed', label: 'Completed' },
                      { id: 'all', label: 'All' },
                    ] as const
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setSessionFilter(f.id)}
                      className={`px-3 py-1.5 rounded-full text-xs font-bold cursor-pointer ${
                        sessionFilter === f.id
                          ? 'bg-[#14532D] text-white'
                          : 'bg-white border border-[#D6D3C4] text-[#334155]'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              {sessions.length === 0 ? (
                <div className="bg-white rounded-2xl border border-[#D6D3C4] p-8 text-center text-xs text-[#64748B]">
                  No sessions found for this filter yet.
                </div>
              ) : (
                <div className="space-y-3">
                  {sessions.map((s) => (
                    <div
                      key={s.id}
                      className="bg-white rounded-2xl border border-[#D6D3C4] p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3"
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold text-[#0F172A]">
                            {s.customerName}
                          </span>
                          <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-[#F1ECE1] text-[#334155] tabular-nums">
                            {s.id}
                          </span>
                          <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-[#E0F2FE] text-[#1E3A8A] uppercase">
                            {s.status}
                          </span>
                        </div>
                        <p className="text-xs text-[#475569]">
                          {s.customerEmail || '—'} · {s.customerPhone || '—'}
                        </p>
                        <p className="text-xs text-[#334155]">
                          Last step: <strong>{s.lastStep}</strong> · Photos
                          uploaded:{' '}
                          <strong>
                            {s.uploadedPhotosCount > 0
                              ? `Yes (${s.uploadedPhotosCount})`
                              : 'No'}
                          </strong>{' '}
                          · Last active: {formatDateTime(s.lastActivityAt)}
                        </p>
                        {s.snapshot && (
                          <p className="text-[11px] text-[#5B21B6] bg-[#EDE9FE]/55 rounded-lg px-2.5 py-1.5 inline-block mt-1">
                            {s.snapshot.bouquetSizeName} ·{' '}
                            {s.snapshot.wrappingName || 'No wrap'} ·{' '}
                            {s.snapshot.gypsophila || 'No gypsophila'} ·{' '}
                            {s.snapshot.stickersSummary}
                          </p>
                        )}
                      </div>
                      <div className="text-left lg:text-right shrink-0">
                        <p className="text-[11px] font-bold uppercase text-[#64748B]">
                          Est. Price
                        </p>
                        <p className="text-lg font-extrabold text-[#14532D] tabular-nums">
                          {s.estimatedPrice !== null
                            ? formatCurrency(s.estimatedPrice, sym)
                            : 'Not set'}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* === TAB 3: ORDERS & CONVERSIONS === */}
          {activeTab === 'orders' && (
            <div className="space-y-4">
              <div className="bg-[#EDE9FE] border border-[#DDD6FE] rounded-2xl p-3.5 text-xs text-[#0F172A]">
                <strong className="text-[#5B21B6]">Manual Verification Only:</strong>{' '}
                Clicking “I&apos;d Love to Order This!” or WhatsApp records a{' '}
                <em>New Enquiry</em> — never a confirmed order. Update statuses
                below once you confirm with the customer.
              </div>

              {orderSessions.length === 0 ? (
                <div className="bg-white rounded-2xl border border-[#D6D3C4] p-8 text-center text-xs text-[#64748B]">
                  No completed designs or order enquiries yet.
                </div>
              ) : (
                <div className="space-y-3">
                  {orderSessions.map((s) => {
                    const draft = orderDrafts[s.id] ?? {
                      orderStatus:
                        s.orderStatus === 'none' ? 'new_enquiry' : s.orderStatus,
                      confirmedOrderValue:
                        s.confirmedOrderValue !== null
                          ? String(s.confirmedOrderValue)
                          : '',
                      ownerNotes: s.ownerNotes ?? '',
                    };
                    const badge = ORDER_STATUS_META[s.orderStatus];
                    return (
                      <div
                        key={s.id}
                        className="bg-white rounded-2xl border border-[#D6D3C4] p-4 space-y-3"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-bold text-[#0F172A]">
                                {s.customerName}
                              </span>
                              <span className="text-xs font-bold text-[#64748B] tabular-nums">
                                {s.id}
                              </span>
                              <span
                                className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${badge.badgeClass}`}
                              >
                                {badge.label}
                              </span>
                            </div>
                            <p className="text-xs text-[#475569] mt-0.5">
                              {s.customerEmail || '—'} · {s.customerPhone || '—'} ·{' '}
                              {s.orderEnquirySent
                                ? 'Opened WhatsApp/IG'
                                : s.orderClicked
                                ? 'Clicked Order Button'
                                : 'Completed Design'}
                            </p>
                          </div>
                          <p className="text-sm font-extrabold text-[#14532D] tabular-nums">
                            Est:{' '}
                            {s.estimatedPrice !== null
                              ? formatCurrency(s.estimatedPrice, sym)
                              : '—'}
                          </p>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 pt-2 border-t border-[#EFECE4] items-end">
                          <label className="sm:col-span-3 space-y-1">
                            <span className="text-[10px] font-bold uppercase text-[#64748B]">
                              Order Status
                            </span>
                            <select
                              value={draft.orderStatus}
                              onChange={(e) =>
                                setOrderDrafts((prev) => ({
                                  ...prev,
                                  [s.id]: {
                                    ...draft,
                                    orderStatus: e.target.value as Exclude<
                                      OrderStatus,
                                      'none'
                                    >,
                                  },
                                }))
                              }
                              className="w-full px-3 py-2 rounded-xl border border-[#CBD5E1] text-xs font-bold bg-[#FBF9F4]"
                            >
                              <option value="new_enquiry">New Enquiry</option>
                              <option value="contacted">Contacted</option>
                              <option value="confirmed">Confirmed Order</option>
                              <option value="completed">Completed</option>
                              <option value="cancelled">Cancelled</option>
                            </select>
                          </label>

                          <label className="sm:col-span-3 space-y-1">
                            <span className="text-[10px] font-bold uppercase text-[#64748B]">
                              Confirmed Value ({sym})
                            </span>
                            <input
                              type="number"
                              min={0}
                              value={draft.confirmedOrderValue}
                              onChange={(e) =>
                                setOrderDrafts((prev) => ({
                                  ...prev,
                                  [s.id]: {
                                    ...draft,
                                    confirmedOrderValue: e.target.value,
                                  },
                                }))
                              }
                              placeholder="Optional"
                              className="w-full px-3 py-2 rounded-xl border border-[#CBD5E1] text-xs tabular-nums bg-[#FBF9F4]"
                            />
                          </label>

                          <label className="sm:col-span-4 space-y-1">
                            <span className="text-[10px] font-bold uppercase text-[#64748B]">
                              Private Owner Notes
                            </span>
                            <input
                              type="text"
                              value={draft.ownerNotes}
                              onChange={(e) =>
                                setOrderDrafts((prev) => ({
                                  ...prev,
                                  [s.id]: {
                                    ...draft,
                                    ownerNotes: e.target.value,
                                  },
                                }))
                              }
                              placeholder="e.g. Delivery date, paid advance"
                              className="w-full px-3 py-2 rounded-xl border border-[#CBD5E1] text-xs bg-[#FBF9F4]"
                            />
                          </label>

                          <div className="sm:col-span-2">
                            <button
                              type="button"
                              disabled={savingOrderId === s.id}
                              onClick={() => handleSaveOrder(s.id)}
                              className="w-full min-h-[36px] px-3 rounded-xl bg-[#14532D] text-white text-xs font-bold hover:bg-[#166534] cursor-pointer disabled:opacity-50"
                            >
                              {savingOrderId === s.id ? 'Saving...' : 'Save'}
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* === TAB 4: REVIEWS === */}
          {activeTab === 'reviews' && (
            <div className="space-y-4">
              <div className="bg-white rounded-2xl border border-[#D6D3C4] p-4 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-bold uppercase text-[#5B21B6]">
                    Average Rating
                  </p>
                  <p className="text-3xl font-extrabold text-[#0F172A] tabular-nums">
                    {avgRating !== null ? `${avgRating} / 10` : 'No ratings yet'}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <label className="flex items-center gap-1.5">
                    <span className="font-bold text-[#475569]">Min:</span>
                    <select
                      value={reviewMinRating}
                      onChange={(e) => setReviewMinRating(Number(e.target.value))}
                      className="px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] bg-[#FBF9F4] font-bold"
                    >
                      {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
                        <option key={n} value={n}>
                          {n}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="flex items-center gap-1.5">
                    <span className="font-bold text-[#475569]">Max:</span>
                    <select
                      value={reviewMaxRating}
                      onChange={(e) => setReviewMaxRating(Number(e.target.value))}
                      className="px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] bg-[#FBF9F4] font-bold"
                    >
                      {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
                        <option key={n} value={n}>
                          {n}
                        </option>
                      ))}
                    </select>
                  </label>
                  <input
                    type="date"
                    value={reviewFromDate}
                    onChange={(e) => setReviewFromDate(e.target.value)}
                    className="px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] bg-[#FBF9F4]"
                    aria-label="From date"
                  />
                  <input
                    type="date"
                    value={reviewToDate}
                    onChange={(e) => setReviewToDate(e.target.value)}
                    className="px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] bg-[#FBF9F4]"
                    aria-label="To date"
                  />
                  <button
                    type="button"
                    onClick={() => handleExport('reviews')}
                    className="min-h-[34px] px-3 rounded-full bg-[#1E3A8A] text-white font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" /> CSV
                  </button>
                </div>
              </div>

              {reviews.length === 0 ? (
                <div className="bg-white rounded-2xl border border-[#D6D3C4] p-8 text-center text-xs text-[#64748B]">
                  No customer reviews match these filters yet.
                </div>
              ) : (
                <div className="space-y-3">
                  {reviews.map((r) => (
                    <div
                      key={r.id}
                      className="bg-white rounded-2xl border border-[#D6D3C4] p-4 space-y-1.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-[#0F172A]">
                            {r.customerName}
                          </span>
                          <span className="text-xs px-2 py-0.5 rounded-full bg-[#F1ECE1] text-[#334155] font-bold tabular-nums">
                            {r.designRef}
                          </span>
                        </div>
                        <span className="px-3 py-1 rounded-full bg-[#5B21B6] text-white text-xs font-extrabold tabular-nums">
                          {r.rating} / 10
                        </span>
                      </div>
                      <p className="text-sm text-[#334155] leading-relaxed">
                        {r.feedback || (
                          <em className="text-[#94A3B8]">
                            (Rating submitted without written comment)
                          </em>
                        )}
                      </p>
                      <p className="text-[11px] text-[#64748B]">
                        {formatDateTime(r.createdAt)}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* === TAB 5: CUSTOMERS & CSV === */}
          {activeTab === 'customers' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="relative flex-1 min-w-[220px] max-w-sm">
                  <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={customerQuery}
                    onChange={(e) => setCustomerQuery(e.target.value)}
                    placeholder="Search name, email, or phone..."
                    className="w-full pl-9 pr-3 py-2 rounded-full bg-white border border-[#CBD5E1] text-xs"
                  />
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleExport('customers')}
                    className="min-h-[36px] px-3.5 rounded-full bg-[#14532D] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" /> Customers CSV
                  </button>
                  <button
                    type="button"
                    onClick={() => handleExport('sessions')}
                    className="min-h-[36px] px-3.5 rounded-full bg-[#1E3A8A] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" /> Sessions CSV
                  </button>
                </div>
              </div>

              {customers.length === 0 ? (
                <div className="bg-white rounded-2xl border border-[#D6D3C4] p-8 text-center text-xs text-[#64748B]">
                  No registered customers yet.
                </div>
              ) : (
                <div className="bg-white rounded-2xl border border-[#D6D3C4] overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#F1ECE1] text-[#334155] uppercase text-[10px] font-extrabold">
                      <tr>
                        <th className="px-4 py-3">Customer</th>
                        <th className="px-4 py-3">Contact</th>
                        <th className="px-4 py-3">Marketing</th>
                        <th className="px-4 py-3">Sessions</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EFECE4]">
                      {customers.map((c) => (
                        <tr key={c.id} className="hover:bg-[#FBF9F4]">
                          <td className="px-4 py-3 font-bold text-[#0F172A]">
                            {c.name}
                            <span className="block text-[10px] font-normal text-[#64748B]">
                              Joined {formatDateTime(c.createdAt)}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-[#334155]">
                            <div>{c.email || '—'}</div>
                            <div>{c.phone || '—'}</div>
                          </td>
                          <td className="px-4 py-3">
                            {c.marketingConsent ? (
                              <span className="px-2 py-0.5 rounded-full bg-[#DCFCE7] text-[#14532D] font-bold">
                                Opted in
                              </span>
                            ) : (
                              <span className="text-[#94A3B8]">No</span>
                            )}
                          </td>
                          <td className="px-4 py-3 tabular-nums">
                            {c.sessionCount} ({c.completedCount} done)
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`px-2 py-0.5 rounded-full font-bold ${ORDER_STATUS_META[c.latestOrderStatus].badgeClass}`}
                            >
                              {ORDER_STATUS_META[c.latestOrderStatus].label}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => handleViewCustomer(c.id)}
                              className="px-2.5 py-1 rounded-lg bg-[#E0F2FE] text-[#1E3A8A] font-bold inline-flex items-center gap-1 mr-1.5 cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5" /> View
                            </button>
                            {confirmDeleteCustomerId === c.id ? (
                              <span className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => handleDeleteCustomer(c.id)}
                                  className="px-2.5 py-1 rounded-lg bg-[#DC2626] text-white font-bold cursor-pointer"
                                >
                                  Confirm
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteCustomerId(null)}
                                  className="px-2 py-1 rounded-lg bg-[#F1F5F9] text-[#334155] font-bold cursor-pointer"
                                >
                                  No
                                </button>
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteCustomerId(c.id)}
                                className="px-2.5 py-1 rounded-lg bg-[#FEE2E2] text-[#991B1B] font-bold inline-flex items-center gap-1 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" /> Delete
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Customer Detail Drawer */}
              {selectedCustomerDetail && (
                <div className="bg-white rounded-2xl border-2 border-[#1E3A8A] p-5 space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-[11px] font-bold uppercase text-[#1E3A8A]">
                        Customer Profile
                      </p>
                      <h4 className="font-editorial text-2xl font-bold text-[#0F172A]">
                        {selectedCustomerDetail.customer.name}
                      </h4>
                      <p className="text-xs text-[#475569]">
                        {selectedCustomerDetail.customer.email || 'No email'} ·{' '}
                        {selectedCustomerDetail.customer.phone || 'No phone'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedCustomerDetail(null)}
                      className="w-8 h-8 rounded-full hover:bg-[#F1ECE1] flex items-center justify-center cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                    <div className="space-y-2">
                      <p className="font-extrabold uppercase text-[#64748B]">
                        Design Sessions ({selectedCustomerDetail.sessions.length})
                      </p>
                      {selectedCustomerDetail.sessions.map((s) => (
                        <div
                          key={s.id}
                          className="p-3 rounded-xl bg-[#FBF9F4] border border-[#D6D3C4]"
                        >
                          <p className="font-bold">
                            {s.id} · {s.status} ({s.lastStep})
                          </p>
                          <p className="text-[#475569]">
                            Est:{' '}
                            {s.estimatedPrice !== null
                              ? formatCurrency(s.estimatedPrice, sym)
                              : '—'}{' '}
                            · Order: {ORDER_STATUS_META[s.orderStatus].label}
                          </p>
                        </div>
                      ))}
                    </div>
                    <div className="space-y-2">
                      <p className="font-extrabold uppercase text-[#64748B]">
                        Reviews ({selectedCustomerDetail.reviews.length})
                      </p>
                      {selectedCustomerDetail.reviews.length === 0 ? (
                        <p className="text-[#94A3B8]">No reviews yet.</p>
                      ) : (
                        selectedCustomerDetail.reviews.map((r) => (
                          <div
                            key={r.id}
                            className="p-3 rounded-xl bg-[#EDE9FE]/55 border border-[#DDD6FE]"
                          >
                            <p className="font-bold text-[#5B21B6]">
                              {r.rating}/10 · {r.designRef}
                            </p>
                            <p className="text-[#334155] mt-0.5">
                              {r.feedback || 'No comment'}
                            </p>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Deletion Requests */}
              {deletionRequests.length > 0 && (
                <div className="bg-white rounded-2xl border border-[#FCA5A5] p-4 space-y-2">
                  <p className="text-xs font-extrabold uppercase text-[#991B1B]">
                    Customer Data Deletion Requests ({deletionRequests.length})
                  </p>
                  {deletionRequests.map((dr) => (
                    <div
                      key={dr.id}
                      className="text-xs text-[#334155] flex flex-wrap justify-between gap-2 border-t border-[#FEE2E2] pt-2"
                    >
                      <span>
                        <strong>{dr.customerName}</strong> ({dr.contactNote}) —{' '}
                        {dr.reason || 'No reason specified'}
                      </span>
                      <span className="font-bold uppercase text-[#991B1B]">
                        {dr.status} · {formatDateTime(dr.createdAt)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* === TAB 6: BRAND & STUDIO SETTINGS === */}
          {activeTab === 'settings' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {/* Owner Photo Upload */}
              <div className="bg-white rounded-3xl border border-[#D6D3C4] p-5 space-y-4">
                <div>
                  <h3 className="font-editorial text-2xl font-bold text-[#14532D]">
                    Owner Introduction Photo
                  </h3>
                  <p className="text-xs text-[#475569] mt-1">
                    Displayed in the “Behind Forever in Bloom” section on the
                    Welcome screen. Upload a real photo (JPG, PNG, or WEBP, max
                    4 MB).
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-4">
                  <div className="w-28 h-28 rounded-2xl overflow-hidden border-2 border-[#D6D3C4] bg-[#F1ECE1] flex items-center justify-center shrink-0">
                    {ownerPhotoUrl ? (
                      <img
                        src={ownerPhotoUrl}
                        alt="Uploaded owner portrait"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="text-[11px] font-bold text-[#64748B] text-center px-2">
                        No photo uploaded
                      </span>
                    )}
                  </div>

                  <div className="space-y-2">
                    <label className="min-h-[42px] px-4 py-2 rounded-full bg-[#14532D] text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer hover:bg-[#166534]">
                      <Upload className="w-4 h-4" />
                      {photoBusy
                        ? 'Uploading...'
                        : ownerPhotoUrl
                        ? 'Replace Photo'
                        : 'Upload Owner Photo'}
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={handleOwnerPhotoUpload}
                        disabled={photoBusy}
                        className="hidden"
                      />
                    </label>
                    {ownerPhotoUrl && (
                      <button
                        type="button"
                        disabled={photoBusy}
                        onClick={handleDeleteOwnerPhoto}
                        className="block text-xs font-bold text-[#DC2626] hover:underline cursor-pointer"
                      >
                        Remove photo
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Pricing, Wrappings & Stickers Manager */}
              <div className="bg-white rounded-3xl border border-[#D6D3C4] p-5 space-y-4">
                <div>
                  <h3 className="font-editorial text-2xl font-bold text-[#1E3A8A]">
                    Studio Pricing &amp; Inventory
                  </h3>
                  <p className="text-xs text-[#475569] mt-1">
                    Manage bouquet sizes, base prices, wrapping materials,
                    sticker library, WhatsApp/Instagram details, and private
                    material costs. Changes save securely to the server.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onOpenStudioConfig}
                  className="min-h-[44px] px-5 py-2.5 rounded-full bg-[#1E3A8A] text-white text-xs sm:text-sm font-bold hover:bg-[#1D4ED8] inline-flex items-center gap-2 cursor-pointer"
                >
                  <Settings className="w-4 h-4" />
                  Open Studio Pricing &amp; Cost Controls
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
