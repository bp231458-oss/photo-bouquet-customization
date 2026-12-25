import type {
  CustomerProfile,
  DeletionRequestRecord,
  DesignSessionSummary,
  DesignSnapshot,
  OrderStatus,
  OwnerAnalyticsResponse,
  OwnerCustomerRecord,
  OwnerReviewRecord,
  OwnerSessionRecord,
  StudioConfig,
} from '../types/bouquet';

export const CUSTOMER_TOKEN_STORAGE_KEY = 'fib_customer_session_token_v1';

export type TrackedEventType =
  | 'entered_designer'
  | 'uploaded_photos'
  | 'selected_wrapping'
  | 'added_flowers'
  | 'added_stickers'
  | 'customized_bouquet'
  | 'viewed_final_preview'
  | 'completed_design'
  | 'clicked_order_button'
  | 'sent_order_enquiry'
  | 'session_left';

async function apiJson<T>(
  url: string,
  options: RequestInit = {},
  token?: string | null
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) ?? {}),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  const res = await fetch(url, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(
      typeof data?.error === 'string'
        ? data.error
        : `Request failed (${res.status})`
    );
  }
  return data as T;
}

// === Public Brand ===
export function fetchPublicBrand() {
  return apiJson<{
    hasOwnerPhoto: boolean;
    ownerPhotoUpdatedAt: string | null;
    studioConfig: Partial<StudioConfig> | null;
  }>('/api/brand/public');
}

// === Customer Auth & Tracking ===
export function registerCustomer(payload: {
  name: string;
  email: string;
  phone: string;
  marketingConsent: boolean;
}) {
  return apiJson<{
    token: string;
    customer: CustomerProfile;
    session: DesignSessionSummary;
  }>('/api/customers/register', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function fetchCurrentCustomer(token: string) {
  return apiJson<{
    customer: CustomerProfile;
    session: DesignSessionSummary | null;
  }>('/api/customer/me', { method: 'GET' }, token);
}

export function startNewCustomerSession(token: string) {
  return apiJson<{
    token: string;
    session: DesignSessionSummary;
  }>('/api/customer/session/new', { method: 'POST' }, token);
}

export function trackCustomerEvent(
  token: string,
  payload: {
    eventType: TrackedEventType;
    step?: string;
    photoCount?: number;
    estimatedPrice?: number | null;
    basePrice?: number | null;
    designSnapshot?: DesignSnapshot;
  }
) {
  return apiJson<{
    ok: boolean;
    status: string;
    lastStep: string;
    orderStatus: OrderStatus;
  }>(
    '/api/customer/events',
    { method: 'POST', body: JSON.stringify(payload) },
    token
  );
}

export function submitCustomerReview(
  token: string,
  payload: { rating: number; feedback: string }
) {
  return apiJson<{ ok: boolean; id: string; updated: boolean }>(
    '/api/customer/reviews',
    { method: 'POST', body: JSON.stringify(payload) },
    token
  );
}

export function submitDeletionRequest(
  token: string,
  payload: { reason: string; deleteImmediately: boolean }
) {
  return apiJson<{ ok: boolean; deleted: boolean; id?: string }>(
    '/api/customer/deletion-request',
    { method: 'POST', body: JSON.stringify(payload) },
    token
  );
}

// === Owner Auth (Token held strictly in React memory) ===
export function fetchOwnerAuthStatus() {
  return apiJson<{
    envPasswordConfigured: boolean;
    hasClaimedPassword: boolean;
    needsFirstRunSetup: boolean;
  }>('/api/owner/auth-status');
}

export function setupOwnerPassword(password: string) {
  return apiJson<{ token: string }>('/api/owner/setup', {
    method: 'POST',
    body: JSON.stringify({ password }),
  });
}

export function loginOwner(password: string) {
  return apiJson<{ token: string }>('/api/owner/login', {
    method: 'POST',
    body: JSON.stringify({ password }),
  });
}

// === Owner Protected Data ===
export function fetchOwnerAnalytics(token: string) {
  return apiJson<OwnerAnalyticsResponse>('/api/owner/analytics', {}, token);
}

export function fetchOwnerSessions(token: string, status = 'all') {
  return apiJson<{ sessions: OwnerSessionRecord[] }>(
    `/api/owner/sessions?status=${encodeURIComponent(status)}`,
    {},
    token
  );
}

export function updateOwnerOrderStatus(
  token: string,
  sessionId: string,
  payload: {
    orderStatus: Exclude<OrderStatus, 'none'>;
    confirmedOrderValue: number | null;
    ownerNotes: string;
  }
) {
  return apiJson<{ ok: boolean }>(
    `/api/owner/sessions/${encodeURIComponent(sessionId)}/order`,
    { method: 'PATCH', body: JSON.stringify(payload) },
    token
  );
}

export function fetchOwnerCustomers(token: string, query = '') {
  return apiJson<{ customers: OwnerCustomerRecord[] }>(
    `/api/owner/customers?q=${encodeURIComponent(query)}`,
    {},
    token
  );
}

export function fetchOwnerCustomerDetail(token: string, customerId: string) {
  return apiJson<{
    customer: OwnerCustomerRecord;
    sessions: OwnerSessionRecord[];
    reviews: OwnerReviewRecord[];
  }>(`/api/owner/customers/${encodeURIComponent(customerId)}`, {}, token);
}

export function deleteOwnerCustomer(token: string, customerId: string) {
  return apiJson<{ ok: boolean }>(
    `/api/owner/customers/${encodeURIComponent(customerId)}`,
    { method: 'DELETE' },
    token
  );
}

export function fetchOwnerReviews(
  token: string,
  filters: { minRating?: number; maxRating?: number; fromDate?: string; toDate?: string } = {}
) {
  const params = new URLSearchParams();
  if (filters.minRating) params.set('minRating', String(filters.minRating));
  if (filters.maxRating) params.set('maxRating', String(filters.maxRating));
  if (filters.fromDate) params.set('fromDate', filters.fromDate);
  if (filters.toDate) params.set('toDate', filters.toDate);
  return apiJson<{ reviews: OwnerReviewRecord[]; averageRating: number | null }>(
    `/api/owner/reviews?${params.toString()}`,
    {},
    token
  );
}

export function fetchOwnerDeletionRequests(token: string) {
  return apiJson<{ requests: DeletionRequestRecord[] }>(
    '/api/owner/deletion-requests',
    {},
    token
  );
}

export function fetchOwnerStudioConfig(token: string) {
  return apiJson<{ studioConfig: StudioConfig | null }>(
    '/api/owner/config',
    {},
    token
  );
}

export function saveOwnerStudioConfig(token: string, studioConfig: StudioConfig) {
  return apiJson<{ ok: boolean }>(
    '/api/owner/config',
    { method: 'PUT', body: JSON.stringify({ studioConfig }) },
    token
  );
}

export function uploadOwnerPhoto(token: string, dataUrl: string) {
  return apiJson<{ ok: boolean; updatedAt: string }>(
    '/api/owner/photo',
    { method: 'POST', body: JSON.stringify({ dataUrl }) },
    token
  );
}

export function deleteOwnerPhoto(token: string) {
  return apiJson<{ ok: boolean }>('/api/owner/photo', { method: 'DELETE' }, token);
}

export async function downloadOwnerCsv(
  token: string,
  type: 'customers' | 'sessions' | 'reviews'
): Promise<void> {
  const res = await fetch(`/api/owner/export/csv?type=${encodeURIComponent(type)}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error('Failed to export CSV.');
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `forever-in-bloom-${type}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
