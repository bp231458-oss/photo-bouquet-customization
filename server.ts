import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import { createServer as createViteServer } from 'vite';
import {
  OWNER_PHOTO_DIR,
  deleteSetting,
  getSetting,
  initDatabase,
  setSetting,
} from './src/server/db.ts';

const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';

// Ephemeral in-memory fallback when SESSION_SECRET is unset (never hardcoded)
const SESSION_SECRET =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.trim().length >= 16
    ? process.env.SESSION_SECRET.trim()
    : crypto.randomBytes(32).toString('hex');

const db = initDatabase();

// Allowed event types & statuses (strict allowlists)
const ALLOWED_EVENTS = new Set([
  'registered',
  'entered_designer',
  'uploaded_photos',
  'selected_wrapping',
  'added_flowers',
  'added_stickers',
  'customized_bouquet',
  'viewed_final_preview',
  'completed_design',
  'submitted_feedback',
  'clicked_order_button',
  'sent_order_enquiry',
  'session_left',
]);

const ALLOWED_ORDER_STATUSES = new Set([
  'new_enquiry',
  'contacted',
  'confirmed',
  'completed',
  'cancelled',
]);

const ABANDON_TIMEOUT_MS = 30 * 60 * 1000; // 30 min inactivity -> classified as abandoned

type OwnerTokenPayload = {
  role: 'owner';
  exp: number;
};

type CustomerTokenPayload = {
  role: 'customer';
  customerId: string;
  sessionId: string;
  exp: number;
};

type AuthPayload = OwnerTokenPayload | CustomerTokenPayload;

function signToken(payload: AuthPayload): string {
  const data = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(data)
    .digest('base64url');
  return `${data}.${sig}`;
}

function verifyToken(token: string): AuthPayload | null {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [data, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(data)
    .digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const decoded = JSON.parse(
      Buffer.from(data, 'base64url').toString('utf8')
    ) as AuthPayload;
    if (!decoded || typeof decoded.exp !== 'number' || decoded.exp < Date.now()) {
      return null;
    }
    return decoded;
  } catch {
    return null;
  }
}

function extractBearer(req: Request): string {
  const authHeader = req.headers.authorization;
  if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  return '';
}

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password: string, stored: string): boolean {
  const parts = stored.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(keyHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function safeCompareString(a: string, b: string): boolean {
  const ha = crypto.createHash('sha256').update(a).digest();
  const hb = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(ha, hb);
}

function sanitizeText(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim().slice(0, maxLen);
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
}

function normalizePhone(raw: string): string {
  return raw.replace(/[^\d+]/g, '').slice(0, 20);
}

function isValidPhone(phone: string): boolean {
  const digits = phone.replace(/\D/g, '');
  return digits.length >= 7 && digits.length <= 15;
}

function makeDesignRef(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = crypto.randomBytes(6);
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += alphabet[bytes[i] % alphabet.length];
  }
  return `FIB-${code}`;
}

function csvCell(value: unknown): string {
  const str = value === null || value === undefined ? '' : String(value);
  // Neutralize spreadsheet formula injection
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${safe.replace(/"/g, '""')}"`;
}

function effectiveSessionStatus(row: Record<string, unknown>): string {
  const completedAt = row.completed_at;
  const startedAt = row.started_at;
  const rawStatus = String(row.status || 'registered');
  if (completedAt || rawStatus === 'completed') return 'completed';
  if (!startedAt) return 'registered';
  if (rawStatus === 'abandoned') return 'abandoned';
  const lastActivity = Date.parse(String(row.last_activity_at || ''));
  if (Number.isFinite(lastActivity) && Date.now() - lastActivity > ABANDON_TIMEOUT_MS) {
    return 'abandoned';
  }
  return 'started';
}

function stripPrivateConfigForPublic(cfg: unknown): unknown {
  if (!cfg || typeof cfg !== 'object') return null;
  const copy = JSON.parse(JSON.stringify(cfg)) as Record<string, unknown>;
  if (Array.isArray(copy.bouquetSizes)) {
    copy.bouquetSizes = copy.bouquetSizes.map((sz: unknown) => {
      if (!sz || typeof sz !== 'object') return sz;
      const { productionCosts: _drop, ...safeSz } = sz as Record<string, unknown>;
      return safeSz;
    });
  }
  if (copy.pricing && typeof copy.pricing === 'object') {
    const pr = copy.pricing as Record<string, unknown>;
    delete pr.ownerCosts;
    delete pr.gypsophilaBunchCost;
    delete pr.gypsophilaSmallAllocationFraction;
    delete pr.gypsophilaFullerAllocationFraction;
    if (pr.customCutoutSticker && typeof pr.customCutoutSticker === 'object') {
      const cc = pr.customCutoutSticker as Record<string, unknown>;
      delete cc.printingCost;
      delete cc.stickMaterialCost;
      delete cc.handlingCharge;
    }
  }
  return copy;
}

// Simple login rate limiter (in-memory per IP)
const loginAttempts = new Map<string, { count: number; resetAt: number }>();
function checkLoginRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = loginAttempts.get(ip);
  if (!entry || entry.resetAt < now) {
    loginAttempts.set(ip, { count: 1, resetAt: now + 15 * 60 * 1000 });
    return true;
  }
  if (entry.count >= 12) return false;
  entry.count += 1;
  return true;
}

// Express Auth Middlewares
function requireOwnerAuth(req: Request, res: Response, next: NextFunction): void {
  const token = extractBearer(req);
  const payload = verifyToken(token);
  if (!payload || payload.role !== 'owner') {
    res.status(401).json({ error: 'Owner authentication required.' });
    return;
  }
  next();
}

interface AuthedCustomerRequest extends Request {
  customerAuth?: CustomerTokenPayload;
}

function requireCustomerAuth(
  req: AuthedCustomerRequest,
  res: Response,
  next: NextFunction
): void {
  const token = extractBearer(req);
  const payload = verifyToken(token);
  if (!payload || payload.role !== 'customer') {
    res.status(401).json({ error: 'Valid customer session required.' });
    return;
  }
  // Verify customer still exists (handles deletions cleanly)
  const exists = db
    .prepare('SELECT id FROM customers WHERE id = ?')
    .get(payload.customerId);
  if (!exists) {
    res.status(401).json({ error: 'Customer session no longer exists.' });
    return;
  }
  req.customerAuth = payload;
  next();
}

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(express.json({ limit: '6mb' }));

// Security headers on API responses
app.use('/api', (_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'no-store');
  next();
});

// ========================
// PUBLIC BRAND ENDPOINTS
// ========================
app.get('/api/brand/public', (_req, res) => {
  const photoMeta = getSetting<{ filename: string; mime: string; updatedAt: string }>(
    db,
    'owner_photo_meta'
  );
  const rawConfig = getSetting<Record<string, unknown>>(db, 'studio_config');
  res.json({
    hasOwnerPhoto: Boolean(photoMeta?.filename),
    ownerPhotoUpdatedAt: photoMeta?.updatedAt ?? null,
    studioConfig: stripPrivateConfigForPublic(rawConfig),
  });
});

app.get('/api/brand/owner-photo', (_req, res) => {
  const photoMeta = getSetting<{ filename: string; mime: string }>(
    db,
    'owner_photo_meta'
  );
  if (!photoMeta?.filename) {
    res.status(404).end();
    return;
  }
  const allowedFiles = new Set([
    'owner-photo.jpg',
    'owner-photo.png',
    'owner-photo.webp',
  ]);
  if (!allowedFiles.has(photoMeta.filename)) {
    res.status(404).end();
    return;
  }
  const resolved = path.resolve(OWNER_PHOTO_DIR, photoMeta.filename);
  if (!resolved.startsWith(OWNER_PHOTO_DIR + path.sep) || !fs.existsSync(resolved)) {
    res.status(404).end();
    return;
  }
  res.setHeader('Content-Type', photoMeta.mime);
  res.setHeader('Cache-Control', 'public, max-age=300');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.sendFile(resolved);
});

// ========================
// CUSTOMER REGISTRATION & SESSION
// ========================
app.post('/api/customers/register', (req, res) => {
  const name = sanitizeText(req.body?.name, 80);
  const rawEmail = sanitizeText(req.body?.email, 120).toLowerCase();
  const rawPhone = normalizePhone(sanitizeText(req.body?.phone, 30));
  const marketingConsent = Boolean(req.body?.marketingConsent);

  if (name.length < 1) {
    res.status(400).json({ error: 'Please enter your name.' });
    return;
  }
  if (!rawEmail && !rawPhone) {
    res.status(400).json({
      error: 'Please enter either an email address or a phone number.',
    });
    return;
  }
  if (rawEmail && !isValidEmail(rawEmail)) {
    res.status(400).json({ error: 'Please enter a valid email address.' });
    return;
  }
  if (rawPhone && !isValidPhone(rawPhone)) {
    res.status(400).json({ error: 'Please enter a valid phone number.' });
    return;
  }

  const now = new Date().toISOString();
  // Detect returning customer by email or phone
  let existing: Record<string, unknown> | undefined;
  if (rawEmail) {
    existing = db
      .prepare('SELECT * FROM customers WHERE email = ? LIMIT 1')
      .get(rawEmail);
  }
  if (!existing && rawPhone) {
    existing = db
      .prepare('SELECT * FROM customers WHERE phone = ? LIMIT 1')
      .get(rawPhone);
  }

  let customerId: string;
  let isReturning = false;

  if (existing && typeof existing.id === 'string') {
    customerId = existing.id;
    isReturning = true;
    const nextEmail = rawEmail || (existing.email as string | null) || null;
    const nextPhone = rawPhone || (existing.phone as string | null) || null;
    const nextConsent = marketingConsent ? 1 : Number(existing.marketing_consent || 0);
    db.prepare(
      `UPDATE customers
       SET name = ?, email = ?, phone = ?, marketing_consent = ?, last_seen_at = ?, returning_count = returning_count + 1
       WHERE id = ?`
    ).run(name, nextEmail, nextPhone, nextConsent, now, customerId);
  } else {
    customerId = crypto.randomUUID();
    db.prepare(
      `INSERT INTO customers (id, name, email, phone, marketing_consent, created_at, last_seen_at, returning_count)
       VALUES (?, ?, ?, ?, ?, ?, ?, 0)`
    ).run(
      customerId,
      name,
      rawEmail || null,
      rawPhone || null,
      marketingConsent ? 1 : 0,
      now,
      now
    );
  }

  const sessionId = makeDesignRef();
  db.prepare(
    `INSERT INTO design_sessions (
      id, customer_id, status, last_step, registered_at, last_activity_at
    ) VALUES (?, ?, 'registered', 'registered', ?, ?)`
  ).run(sessionId, customerId, now, now);

  db.prepare(
    `INSERT INTO session_events (session_id, customer_id, event_type, step, metadata_json, created_at)
     VALUES (?, ?, 'registered', 'registered', ?, ?)`
  ).run(
    sessionId,
    customerId,
    JSON.stringify({ isReturning, marketingConsent }),
    now
  );

  const token = signToken({
    role: 'customer',
    customerId,
    sessionId,
    exp: Date.now() + 7 * 24 * 60 * 60 * 1000,
  });

  res.status(201).json({
    token,
    customer: {
      id: customerId,
      name,
      email: rawEmail || null,
      phone: rawPhone || null,
      marketingConsent,
      isReturning,
    },
    session: {
      id: sessionId,
      status: 'registered',
      lastStep: 'registered',
      registeredAt: now,
    },
  });
});

app.get('/api/customer/me', requireCustomerAuth, (req: AuthedCustomerRequest, res) => {
  const auth = req.customerAuth!;
  const customer = db
    .prepare('SELECT id, name, email, phone, marketing_consent, created_at, returning_count FROM customers WHERE id = ?')
    .get(auth.customerId);
  if (!customer) {
    res.status(404).json({ error: 'Customer not found.' });
    return;
  }
  const session = db
    .prepare(
      `SELECT id, status, last_step, estimated_price, base_price, order_clicked, order_status, registered_at, started_at, completed_at, last_activity_at
       FROM design_sessions WHERE id = ? AND customer_id = ?`
    )
    .get(auth.sessionId, auth.customerId);

  res.json({
    customer: {
      id: customer.id,
      name: customer.name,
      email: customer.email,
      phone: customer.phone,
      marketingConsent: Boolean(customer.marketing_consent),
      createdAt: customer.created_at,
      isReturning: Number(customer.returning_count || 0) > 0,
    },
    session: session
      ? {
          id: session.id,
          status: session.status,
          lastStep: session.last_step,
          estimatedPrice: session.estimated_price,
          basePrice: session.base_price,
          orderClicked: Boolean(session.order_clicked),
          orderStatus: session.order_status,
          registeredAt: session.registered_at,
          startedAt: session.started_at,
          completedAt: session.completed_at,
          lastActivityAt: session.last_activity_at,
        }
      : null,
  });
});

app.post('/api/customer/session/new', requireCustomerAuth, (req: AuthedCustomerRequest, res) => {
  const auth = req.customerAuth!;
  const now = new Date().toISOString();
  const sessionId = makeDesignRef();
  db.prepare(
    `INSERT INTO design_sessions (id, customer_id, status, last_step, registered_at, started_at, last_activity_at)
     VALUES (?, ?, 'started', 'size', ?, ?, ?)`
  ).run(sessionId, auth.customerId, now, now, now);

  db.prepare(
    `INSERT INTO session_events (session_id, customer_id, event_type, step, metadata_json, created_at)
     VALUES (?, ?, 'entered_designer', 'size', ?, ?)`
  ).run(sessionId, auth.customerId, JSON.stringify({ restarted: true }), now);

  db.prepare('UPDATE customers SET last_seen_at = ? WHERE id = ?').run(now, auth.customerId);

  const token = signToken({
    role: 'customer',
    customerId: auth.customerId,
    sessionId,
    exp: Date.now() + 7 * 24 * 60 * 60 * 1000,
  });
  res.status(201).json({
    token,
    session: { id: sessionId, status: 'started', lastStep: 'size', registeredAt: now, startedAt: now },
  });
});

app.post('/api/customer/events', requireCustomerAuth, (req: AuthedCustomerRequest, res) => {
  const auth = req.customerAuth!;
  const eventType = sanitizeText(req.body?.eventType, 50);
  if (!ALLOWED_EVENTS.has(eventType)) {
    res.status(400).json({ error: 'Unsupported event type.' });
    return;
  }

  const step = sanitizeText(req.body?.step, 30) || null;
  const now = new Date().toISOString();
  const rawPrice = req.body?.estimatedPrice;
  const estimatedPrice =
    typeof rawPrice === 'number' && Number.isFinite(rawPrice) && rawPrice >= 0
      ? rawPrice
      : null;
  const rawBasePrice = req.body?.basePrice;
  const basePrice =
    typeof rawBasePrice === 'number' && Number.isFinite(rawBasePrice) && rawBasePrice >= 0
      ? rawBasePrice
      : null;
  const photoCount =
    typeof req.body?.photoCount === 'number' && Number.isFinite(req.body.photoCount)
      ? Math.max(0, Math.min(30, Math.round(req.body.photoCount)))
      : null;

  // Sanitized design snapshot metadata only — never store raw base64 customer photos
  let snapshotJson: string | null = null;
  if (req.body?.designSnapshot && typeof req.body.designSnapshot === 'object') {
    const serialized = JSON.stringify(req.body.designSnapshot);
    if (serialized.length <= 12000 && !serialized.includes('data:image/')) {
      snapshotJson = serialized;
    }
  }

  const session = db
    .prepare('SELECT * FROM design_sessions WHERE id = ? AND customer_id = ?')
    .get(auth.sessionId, auth.customerId);
  if (!session) {
    res.status(404).json({ error: 'Session not found.' });
    return;
  }

  let nextStatus = String(session.status || 'registered');
  let nextStartedAt = (session.started_at as string | null) ?? null;
  let nextCompletedAt = (session.completed_at as string | null) ?? null;
  let nextOrderClicked = Number(session.order_clicked || 0);
  let nextOrderEnquirySent = Number(session.order_enquiry_sent || 0);
  let nextOrderStatus = String(session.order_status || 'none');

  if (eventType === 'entered_designer') {
    if (!nextStartedAt) nextStartedAt = now;
    if (nextStatus === 'registered' || nextStatus === 'abandoned') nextStatus = 'started';
  }
  if (eventType === 'completed_design' || eventType === 'viewed_final_preview') {
    if (!nextStartedAt) nextStartedAt = now;
    if (eventType === 'completed_design') {
      nextStatus = 'completed';
      if (!nextCompletedAt) nextCompletedAt = now;
    }
  }
  if (eventType === 'session_left' && !nextCompletedAt && nextStartedAt) {
    nextStatus = 'abandoned';
  }
  if (eventType === 'clicked_order_button') {
    nextOrderClicked = 1;
    // Never mark as confirmed order — only 'new_enquiry' if no status yet!
    if (nextOrderStatus === 'none') nextOrderStatus = 'new_enquiry';
  }
  if (eventType === 'sent_order_enquiry') {
    nextOrderClicked = 1;
    nextOrderEnquirySent = 1;
    if (nextOrderStatus === 'none') nextOrderStatus = 'new_enquiry';
  }

  const nextHasWrap =
    eventType === 'selected_wrapping' || Number(session.has_wrapping || 0) === 1 ? 1 : 0;
  const nextHasFlowers =
    eventType === 'added_flowers' || Number(session.has_flowers || 0) === 1 ? 1 : 0;
  const nextHasStickers =
    eventType === 'added_stickers' || Number(session.has_stickers || 0) === 1 ? 1 : 0;
  const nextHasCustom =
    eventType === 'customized_bouquet' ||
    eventType === 'uploaded_photos' ||
    eventType === 'selected_wrapping' ||
    eventType === 'added_flowers' ||
    eventType === 'added_stickers' ||
    Number(session.has_customized || 0) === 1
      ? 1
      : 0;

  const nextStep =
    eventType === 'completed_design'
      ? 'completed'
      : step || String(session.last_step || 'registered');

  db.prepare(
    `UPDATE design_sessions SET
       status = ?,
       last_step = ?,
       uploaded_photos_count = COALESCE(?, uploaded_photos_count),
       has_wrapping = ?,
       has_flowers = ?,
       has_stickers = ?,
       has_customized = ?,
       estimated_price = COALESCE(?, estimated_price),
       base_price = COALESCE(?, base_price),
       design_snapshot_json = COALESCE(?, design_snapshot_json),
       order_clicked = ?,
       order_enquiry_sent = ?,
       order_status = ?,
       started_at = ?,
       completed_at = ?,
       last_activity_at = ?
     WHERE id = ? AND customer_id = ?`
  ).run(
    nextStatus,
    nextStep,
    photoCount,
    nextHasWrap,
    nextHasFlowers,
    nextHasStickers,
    nextHasCustom,
    estimatedPrice,
    basePrice,
    snapshotJson,
    nextOrderClicked,
    nextOrderEnquirySent,
    nextOrderStatus,
    nextStartedAt,
    nextCompletedAt,
    now,
    auth.sessionId,
    auth.customerId
  );

  db.prepare(
    `INSERT INTO session_events (session_id, customer_id, event_type, step, metadata_json, created_at)
     VALUES (?, ?, ?, ?, ?, ?)`
  ).run(
    auth.sessionId,
    auth.customerId,
    eventType,
    nextStep,
    estimatedPrice !== null || photoCount !== null
      ? JSON.stringify({ estimatedPrice, photoCount })
      : null,
    now
  );

  db.prepare('UPDATE customers SET last_seen_at = ? WHERE id = ?').run(now, auth.customerId);

  res.json({ ok: true, status: nextStatus, lastStep: nextStep, orderStatus: nextOrderStatus });
});

app.post('/api/customer/reviews', requireCustomerAuth, (req: AuthedCustomerRequest, res) => {
  const auth = req.customerAuth!;
  const ratingRaw = Number(req.body?.rating);
  if (!Number.isInteger(ratingRaw) || ratingRaw < 1 || ratingRaw > 10) {
    res.status(400).json({ error: 'Please select a rating between 1 and 10.' });
    return;
  }
  const feedback = sanitizeText(req.body?.feedback, 1500);
  const customer = db
    .prepare('SELECT name FROM customers WHERE id = ?')
    .get(auth.customerId) as { name?: string } | undefined;
  const customerName = customer?.name || 'Customer';
  const now = new Date().toISOString();

  // Upsert one review per session so re-submitting updates cleanly
  const existing = db
    .prepare('SELECT id FROM reviews WHERE session_id = ? AND customer_id = ?')
    .get(auth.sessionId, auth.customerId) as { id?: string } | undefined;

  if (existing?.id) {
    db.prepare(
      'UPDATE reviews SET rating = ?, feedback = ?, created_at = ? WHERE id = ?'
    ).run(ratingRaw, feedback, now, existing.id);
    res.json({ ok: true, id: existing.id, updated: true });
    return;
  }

  const reviewId = crypto.randomUUID();
  db.prepare(
    `INSERT INTO reviews (id, session_id, customer_id, customer_name, design_ref, rating, feedback, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(reviewId, auth.sessionId, auth.customerId, customerName, auth.sessionId, ratingRaw, feedback, now);

  db.prepare(
    `INSERT INTO session_events (session_id, customer_id, event_type, step, metadata_json, created_at)
     VALUES (?, ?, 'submitted_feedback', 'completed', ?, ?)`
  ).run(auth.sessionId, auth.customerId, JSON.stringify({ rating: ratingRaw }), now);

  res.status(201).json({ ok: true, id: reviewId, updated: false });
});

app.post('/api/customer/deletion-request', requireCustomerAuth, (req: AuthedCustomerRequest, res) => {
  const auth = req.customerAuth!;
  const reason = sanitizeText(req.body?.reason, 500);
  const deleteImmediately = Boolean(req.body?.deleteImmediately);
  const customer = db
    .prepare('SELECT id, name, email, phone FROM customers WHERE id = ?')
    .get(auth.customerId) as { id: string; name: string; email: string | null; phone: string | null } | undefined;

  if (!customer) {
    res.status(404).json({ error: 'Customer record not found.' });
    return;
  }
  const now = new Date().toISOString();
  const contactNote = [customer.email, customer.phone].filter(Boolean).join(' / ') || 'On file';

  if (deleteImmediately) {
    db.prepare('DELETE FROM customers WHERE id = ?').run(customer.id);
    res.json({ ok: true, deleted: true });
    return;
  }

  const reqId = crypto.randomUUID();
  db.prepare(
    `INSERT INTO deletion_requests (id, customer_id, customer_name, contact_note, reason, status, created_at)
     VALUES (?, ?, ?, ?, ?, 'pending', ?)`
  ).run(reqId, customer.id, customer.name, contactNote, reason, now);

  res.status(201).json({ ok: true, id: reqId, deleted: false });
});

// ========================
// OWNER AUTHENTICATION
// ========================
app.get('/api/owner/auth-status', (_req, res) => {
  const envConfigured = Boolean(
    process.env.OWNER_DASHBOARD_PASSWORD &&
      process.env.OWNER_DASHBOARD_PASSWORD.trim().length > 0
  );
  const storedHash = getSetting<string>(db, 'owner_auth_hash');
  res.json({
    envPasswordConfigured: envConfigured,
    hasClaimedPassword: Boolean(storedHash),
    needsFirstRunSetup: !envConfigured && !storedHash,
  });
});

app.post('/api/owner/setup', (req, res) => {
  const envPassword = process.env.OWNER_DASHBOARD_PASSWORD?.trim();
  if (envPassword && envPassword.length > 0) {
    res.status(403).json({
      error: 'Owner password is already configured via environment secrets.',
    });
    return;
  }
  const existingHash = getSetting<string>(db, 'owner_auth_hash');
  if (existingHash) {
    res.status(403).json({
      error: 'Owner password has already been claimed. Please sign in.',
    });
    return;
  }
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  if (password.length < 8) {
    res.status(400).json({
      error: 'Please choose an owner password with at least 8 characters.',
    });
    return;
  }
  setSetting(db, 'owner_auth_hash', hashPassword(password));
  const token = signToken({
    role: 'owner',
    exp: Date.now() + 12 * 60 * 60 * 1000,
  });
  res.status(201).json({ token });
});

app.post('/api/owner/login', (req, res) => {
  const ip = req.ip || 'unknown';
  if (!checkLoginRateLimit(ip)) {
    res.status(429).json({
      error: 'Too many login attempts. Please wait a few minutes and try again.',
    });
    return;
  }
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  if (!password) {
    res.status(400).json({ error: 'Please enter the owner password.' });
    return;
  }

  const envPassword = process.env.OWNER_DASHBOARD_PASSWORD?.trim();
  let ok = false;
  if (envPassword && envPassword.length > 0) {
    ok = safeCompareString(password, envPassword);
  } else {
    const storedHash = getSetting<string>(db, 'owner_auth_hash');
    if (storedHash) {
      ok = verifyPassword(password, storedHash);
    }
  }

  if (!ok) {
    res.status(401).json({ error: 'Incorrect owner password.' });
    return;
  }

  const token = signToken({
    role: 'owner',
    exp: Date.now() + 12 * 60 * 60 * 1000,
  });
  res.json({ token });
});

// ========================
// OWNER PROTECTED ANALYTICS & MANAGEMENT
// ========================
app.get('/api/owner/analytics', requireOwnerAuth, (_req, res) => {
  const totalUniqueCustomers = Number(
    (db.prepare('SELECT COUNT(*) as c FROM customers').get() as { c: number }).c
  );
  const returningCustomers = Number(
    (
      db
        .prepare('SELECT COUNT(*) as c FROM customers WHERE returning_count > 0')
        .get() as { c: number }
    ).c
  );
  const newRegistrations = Math.max(0, totalUniqueCustomers - returningCustomers);

  const sessions = db
    .prepare('SELECT * FROM design_sessions ORDER BY registered_at DESC')
    .all();

  const totalSessions = sessions.length;
  let registeredNeverStarted = 0;
  let startedCount = 0;
  let abandonedCount = 0;
  let completedCount = 0;
  let clickedOrderCount = 0;
  let enquiriesReceived = 0;
  let confirmedOrders = 0;
  let completedOrders = 0;
  let cancelledOrders = 0;
  let totalConfirmedValue = 0;

  const abandonByStep: Record<string, number> = {};

  for (const s of sessions) {
    const st = effectiveSessionStatus(s);
    if (st === 'registered') {
      registeredNeverStarted += 1;
    } else {
      startedCount += 1;
      if (st === 'abandoned') {
        abandonedCount += 1;
        const step = String(s.last_step || 'size');
        abandonByStep[step] = (abandonByStep[step] || 0) + 1;
      } else if (st === 'completed') {
        completedCount += 1;
      }
    }

    if (Number(s.order_clicked || 0) === 1) clickedOrderCount += 1;
    if (Number(s.order_enquiry_sent || 0) === 1 || String(s.order_status) !== 'none') {
      enquiriesReceived += 1;
    }
    const os = String(s.order_status || 'none');
    if (os === 'confirmed' || os === 'completed') {
      confirmedOrders += 1;
      if (os === 'completed') completedOrders += 1;
      const val =
        typeof s.confirmed_order_value === 'number'
          ? s.confirmed_order_value
          : typeof s.estimated_price === 'number'
          ? s.estimated_price
          : 0;
      totalConfirmedValue += val;
    } else if (os === 'cancelled') {
      cancelledOrders += 1;
    }
  }

  const reviewStats = db
    .prepare('SELECT COUNT(*) as count, AVG(rating) as avgRating FROM reviews')
    .get() as { count: number; avgRating: number | null };
  const totalReviews = Number(reviewStats.count || 0);
  const averageRating =
    reviewStats.avgRating !== null ? Number(Number(reviewStats.avgRating).toFixed(1)) : null;

  const pct = (num: number, den: number) =>
    den > 0 ? Math.round((num / den) * 100) : 0;

  const funnel = [
    { stage: 'Registered', count: totalSessions, pct: totalSessions > 0 ? 100 : 0 },
    { stage: 'Started Designing', count: startedCount, pct: pct(startedCount, totalSessions) },
    { stage: 'Completed Design', count: completedCount, pct: pct(completedCount, totalSessions) },
    { stage: 'Submitted Review', count: totalReviews, pct: pct(totalReviews, totalSessions) },
    { stage: 'Clicked Order', count: clickedOrderCount, pct: pct(clickedOrderCount, totalSessions) },
    { stage: 'Confirmed Orders', count: confirmedOrders, pct: pct(confirmedOrders, totalSessions) },
  ];

  const dropOffChart = Object.entries(abandonByStep).map(([step, count]) => ({
    step,
    count,
  }));

  res.json({
    overview: {
      totalRegisteredCustomers: totalUniqueCustomers,
      totalUniqueCustomers,
      totalDesignSessions: totalSessions,
      newRegistrations,
      returningCustomers,
    },
    counts: {
      registeredNeverStarted,
      startedCount,
      abandonedCount,
      completedCount,
      totalReviews,
      clickedOrderCount,
      enquiriesReceived,
      confirmedOrders,
      completedOrders,
      cancelledOrders,
      totalConfirmedValue: Math.round(totalConfirmedValue),
      averageRating,
      completedToConfirmedRate: pct(confirmedOrders, completedCount),
    },
    funnel,
    dropOffChart,
  });
});

app.get('/api/owner/sessions', requireOwnerAuth, (req, res) => {
  const statusFilter = sanitizeText(req.query.status, 24);
  const rows = db
    .prepare(
      `SELECT ds.*, c.name AS customer_name, c.email AS customer_email, c.phone AS customer_phone, c.marketing_consent
       FROM design_sessions ds
       JOIN customers c ON c.id = ds.customer_id
       ORDER BY ds.last_activity_at DESC
       LIMIT 500`
    )
    .all();

  const mapped = rows
    .map((r) => {
      let snapshot: unknown = null;
      if (typeof r.design_snapshot_json === 'string') {
        try {
          snapshot = JSON.parse(r.design_snapshot_json);
        } catch {
          snapshot = null;
        }
      }
      return {
        id: r.id,
        customerId: r.customer_id,
        customerName: r.customer_name,
        customerEmail: r.customer_email,
        customerPhone: r.customer_phone,
        marketingConsent: Boolean(r.marketing_consent),
        status: effectiveSessionStatus(r),
        lastStep: r.last_step,
        uploadedPhotosCount: Number(r.uploaded_photos_count || 0),
        hasWrapping: Boolean(r.has_wrapping),
        hasFlowers: Boolean(r.has_flowers),
        hasStickers: Boolean(r.has_stickers),
        estimatedPrice: r.estimated_price,
        basePrice: r.base_price,
        snapshot,
        orderClicked: Boolean(r.order_clicked),
        orderEnquirySent: Boolean(r.order_enquiry_sent),
        orderStatus: r.order_status,
        confirmedOrderValue: r.confirmed_order_value,
        ownerNotes: r.owner_notes || '',
        registeredAt: r.registered_at,
        startedAt: r.started_at,
        completedAt: r.completed_at,
        lastActivityAt: r.last_activity_at,
      };
    })
    .filter((item) => (!statusFilter || statusFilter === 'all' ? true : item.status === statusFilter));

  res.json({ sessions: mapped });
});

app.patch('/api/owner/sessions/:id/order', requireOwnerAuth, (req, res) => {
  const sessionId = sanitizeText(req.params.id, 30);
  const orderStatus = sanitizeText(req.body?.orderStatus, 30);
  if (!ALLOWED_ORDER_STATUSES.has(orderStatus)) {
    res.status(400).json({ error: 'Invalid order status.' });
    return;
  }
  const rawVal = req.body?.confirmedOrderValue;
  const confirmedValue =
    rawVal === null || rawVal === '' || rawVal === undefined
      ? null
      : typeof rawVal === 'number' && Number.isFinite(rawVal) && rawVal >= 0
      ? rawVal
      : Number.isFinite(Number(rawVal)) && Number(rawVal) >= 0
      ? Number(rawVal)
      : null;
  const ownerNotes = sanitizeText(req.body?.ownerNotes, 800);

  const result = db
    .prepare(
      `UPDATE design_sessions
       SET order_status = ?, confirmed_order_value = ?, owner_notes = ?, last_activity_at = ?
       WHERE id = ?`
    )
    .run(orderStatus, confirmedValue, ownerNotes, new Date().toISOString(), sessionId);

  if (Number(result.changes) === 0) {
    res.status(404).json({ error: 'Design session not found.' });
    return;
  }
  res.json({ ok: true });
});

app.get('/api/owner/customers', requireOwnerAuth, (req, res) => {
  const q = sanitizeText(req.query.q, 80).toLowerCase();
  const rows = db
    .prepare(
      `SELECT
         c.*,
         COUNT(DISTINCT ds.id) AS session_count,
         SUM(CASE WHEN ds.completed_at IS NOT NULL THEN 1 ELSE 0 END) AS completed_count,
         COUNT(DISTINCT r.id) AS review_count,
         MAX(ds.last_activity_at) AS latest_activity,
         (SELECT ds2.order_status FROM design_sessions ds2 WHERE ds2.customer_id = c.id ORDER BY ds2.last_activity_at DESC LIMIT 1) AS latest_order_status
       FROM customers c
       LEFT JOIN design_sessions ds ON ds.customer_id = c.id
       LEFT JOIN reviews r ON r.customer_id = c.id
       GROUP BY c.id
       ORDER BY c.last_seen_at DESC
       LIMIT 500`
    )
    .all();

  const customers = rows
    .map((r) => ({
      id: r.id,
      name: String(r.name || ''),
      email: r.email ? String(r.email) : null,
      phone: r.phone ? String(r.phone) : null,
      marketingConsent: Boolean(r.marketing_consent),
      createdAt: r.created_at,
      lastSeenAt: r.last_seen_at,
      returningCount: Number(r.returning_count || 0),
      sessionCount: Number(r.session_count || 0),
      completedCount: Number(r.completed_count || 0),
      reviewCount: Number(r.review_count || 0),
      latestActivity: r.latest_activity,
      latestOrderStatus: r.latest_order_status || 'none',
    }))
    .filter((c) => {
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        (c.email ?? '').toLowerCase().includes(q) ||
        (c.phone ?? '').toLowerCase().includes(q)
      );
    });

  res.json({ customers });
});

app.get('/api/owner/customers/:id', requireOwnerAuth, (req, res) => {
  const customerId = sanitizeText(req.params.id, 80);
  const customer = db
    .prepare('SELECT * FROM customers WHERE id = ?')
    .get(customerId);
  if (!customer) {
    res.status(404).json({ error: 'Customer not found.' });
    return;
  }
  const sessions = db
    .prepare('SELECT * FROM design_sessions WHERE customer_id = ? ORDER BY registered_at DESC')
    .all(customerId)
    .map((r) => ({
      id: r.id,
      status: effectiveSessionStatus(r),
      lastStep: r.last_step,
      uploadedPhotosCount: Number(r.uploaded_photos_count || 0),
      estimatedPrice: r.estimated_price,
      orderClicked: Boolean(r.order_clicked),
      orderStatus: r.order_status,
      confirmedOrderValue: r.confirmed_order_value,
      ownerNotes: r.owner_notes || '',
      registeredAt: r.registered_at,
      startedAt: r.started_at,
      completedAt: r.completed_at,
      lastActivityAt: r.last_activity_at,
      snapshot:
        typeof r.design_snapshot_json === 'string'
          ? (() => {
              try {
                return JSON.parse(r.design_snapshot_json);
              } catch {
                return null;
              }
            })()
          : null,
    }));

  const reviews = db
    .prepare('SELECT * FROM reviews WHERE customer_id = ? ORDER BY created_at DESC')
    .all(customerId)
    .map((r) => ({
      id: r.id,
      sessionId: r.session_id,
      designRef: r.design_ref,
      rating: Number(r.rating),
      feedback: String(r.feedback || ''),
      createdAt: r.created_at,
    }));

  res.json({
    customer: {
      id: customer.id,
      name: customer.name,
      email: customer.email,
      phone: customer.phone,
      marketingConsent: Boolean(customer.marketing_consent),
      createdAt: customer.created_at,
      lastSeenAt: customer.last_seen_at,
      returningCount: Number(customer.returning_count || 0),
    },
    sessions,
    reviews,
  });
});

app.delete('/api/owner/customers/:id', requireOwnerAuth, (req, res) => {
  const customerId = sanitizeText(req.params.id, 80);
  const result = db.prepare('DELETE FROM customers WHERE id = ?').run(customerId);
  db.prepare(
    `UPDATE deletion_requests SET status = 'completed' WHERE customer_id IS NULL OR customer_id = ?`
  ).run(customerId);
  if (Number(result.changes) === 0) {
    res.status(404).json({ error: 'Customer not found.' });
    return;
  }
  res.json({ ok: true });
});

app.get('/api/owner/reviews', requireOwnerAuth, (req, res) => {
  const minRating = Number(req.query.minRating || 1);
  const maxRating = Number(req.query.maxRating || 10);
  const fromDate = sanitizeText(req.query.fromDate, 20);
  const toDate = sanitizeText(req.query.toDate, 20);

  const rows = db
    .prepare('SELECT * FROM reviews ORDER BY created_at DESC LIMIT 500')
    .all();

  const filtered = rows
    .map((r) => ({
      id: String(r.id),
      sessionId: String(r.session_id),
      customerName: String(r.customer_name),
      designRef: String(r.design_ref),
      rating: Number(r.rating),
      feedback: String(r.feedback || ''),
      createdAt: String(r.created_at),
    }))
    .filter((r) => {
      if (Number.isFinite(minRating) && r.rating < minRating) return false;
      if (Number.isFinite(maxRating) && r.rating > maxRating) return false;
      if (fromDate && r.createdAt.slice(0, 10) < fromDate) return false;
      if (toDate && r.createdAt.slice(0, 10) > toDate) return false;
      return true;
    });

  const avg =
    filtered.length > 0
      ? Number(
          (
            filtered.reduce((acc, r) => acc + r.rating, 0) / filtered.length
          ).toFixed(1)
        )
      : null;

  res.json({ reviews: filtered, averageRating: avg });
});

app.get('/api/owner/deletion-requests', requireOwnerAuth, (_req, res) => {
  const rows = db
    .prepare('SELECT * FROM deletion_requests ORDER BY created_at DESC LIMIT 200')
    .all();
  res.json({
    requests: rows.map((r) => ({
      id: r.id,
      customerId: r.customer_id,
      customerName: r.customer_name,
      contactNote: r.contact_note,
      reason: r.reason,
      status: r.status,
      createdAt: r.created_at,
    })),
  });
});

app.get('/api/owner/export/csv', requireOwnerAuth, (req, res) => {
  const type = sanitizeText(req.query.type, 20) || 'customers';
  let lines: string[] = [];

  if (type === 'sessions') {
    lines.push(
      ['Session Ref', 'Customer Name', 'Email', 'Phone', 'Status', 'Last Step', 'Photos', 'Estimated Price', 'Order Clicked', 'Order Status', 'Confirmed Value', 'Registered At', 'Last Activity'].map(csvCell).join(',')
    );
    const rows = db
      .prepare(
        `SELECT ds.*, c.name AS customer_name, c.email AS customer_email, c.phone AS customer_phone
         FROM design_sessions ds JOIN customers c ON c.id = ds.customer_id ORDER BY ds.registered_at DESC`
      )
      .all();
    for (const r of rows) {
      lines.push(
        [r.id, r.customer_name, r.customer_email, r.customer_phone, effectiveSessionStatus(r), r.last_step, r.uploaded_photos_count, r.estimated_price, r.order_clicked ? 'Yes' : 'No', r.order_status, r.confirmed_order_value, r.registered_at, r.last_activity_at]
          .map(csvCell)
          .join(',')
      );
    }
  } else if (type === 'reviews') {
    lines.push(
      ['Review ID', 'Design Ref', 'Customer Name', 'Rating (1-10)', 'Feedback', 'Submitted At'].map(csvCell).join(',')
    );
    const rows = db.prepare('SELECT * FROM reviews ORDER BY created_at DESC').all();
    for (const r of rows) {
      lines.push([r.id, r.design_ref, r.customer_name, r.rating, r.feedback, r.created_at].map(csvCell).join(','));
    }
  } else {
    lines.push(
      ['Customer ID', 'Name', 'Email', 'Phone', 'Marketing Consent', 'Returning Count', 'Registered At', 'Last Seen At'].map(csvCell).join(',')
    );
    const rows = db.prepare('SELECT * FROM customers ORDER BY created_at DESC').all();
    for (const r of rows) {
      lines.push(
        [r.id, r.name, r.email, r.phone, r.marketing_consent ? 'Yes' : 'No', r.returning_count, r.created_at, r.last_seen_at]
          .map(csvCell)
          .join(',')
      );
    }
  }

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="forever-in-bloom-${type}.csv"`
  );
  res.send(lines.join('\r\n'));
});

// Private Owner Studio Config
app.get('/api/owner/config', requireOwnerAuth, (_req, res) => {
  const cfg = getSetting<Record<string, unknown>>(db, 'studio_config');
  res.json({ studioConfig: cfg });
});

app.put('/api/owner/config', requireOwnerAuth, (req, res) => {
  const cfg = req.body?.studioConfig;
  if (!cfg || typeof cfg !== 'object') {
    res.status(400).json({ error: 'Invalid studio configuration.' });
    return;
  }
  setSetting(db, 'studio_config', cfg);
  res.json({ ok: true });
});

// Owner Photo Upload (validated image bytes saved safely inside ./data/)
app.post('/api/owner/photo', requireOwnerAuth, (req, res) => {
  const dataUrl = typeof req.body?.dataUrl === 'string' ? req.body.dataUrl : '';
  const match = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
  if (!match) {
    res.status(400).json({
      error: 'Please upload a valid JPG, PNG, or WEBP image.',
    });
    return;
  }
  const mime = match[1];
  const base64Data = match[2];
  const buffer = Buffer.from(base64Data, 'base64');
  if (buffer.length === 0 || buffer.length > 4 * 1024 * 1024) {
    res.status(400).json({ error: 'Image must be smaller than 4 MB.' });
    return;
  }

  // Verify magic bytes
  const isJpeg = buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  const isPng =
    buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47;
  const isWebp =
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP';

  if (
    (mime === 'image/jpeg' && !isJpeg) ||
    (mime === 'image/png' && !isPng) ||
    (mime === 'image/webp' && !isWebp)
  ) {
    res.status(400).json({ error: 'Uploaded file does not match its image type.' });
    return;
  }

  const ext = mime === 'image/png' ? 'png' : mime === 'image/webp' ? 'webp' : 'jpg';
  const filename = `owner-photo.${ext}`;
  const targetPath = path.resolve(OWNER_PHOTO_DIR, filename);
  if (!targetPath.startsWith(OWNER_PHOTO_DIR + path.sep)) {
    res.status(400).json({ error: 'Invalid upload destination.' });
    return;
  }

  // Remove any previous owner-photo files of other extensions
  for (const oldName of ['owner-photo.jpg', 'owner-photo.png', 'owner-photo.webp']) {
    const oldPath = path.resolve(OWNER_PHOTO_DIR, oldName);
    if (oldName !== filename && fs.existsSync(oldPath)) {
      fs.unlinkSync(oldPath);
    }
  }

  fs.writeFileSync(targetPath, buffer);
  const updatedAt = new Date().toISOString();
  setSetting(db, 'owner_photo_meta', { filename, mime, updatedAt });

  res.json({ ok: true, updatedAt });
});

app.delete('/api/owner/photo', requireOwnerAuth, (_req, res) => {
  for (const oldName of ['owner-photo.jpg', 'owner-photo.png', 'owner-photo.webp']) {
    const oldPath = path.resolve(OWNER_PHOTO_DIR, oldName);
    if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
  }
  deleteSetting(db, 'owner_photo_meta');
  res.json({ ok: true });
});

// ========================
// VITE DEV / PROD STATIC HOSTING
// ========================
async function startServer() {
  if (!IS_PROD) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Forever in Bloom server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
