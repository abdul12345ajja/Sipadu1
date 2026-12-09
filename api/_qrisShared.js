import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export const CPNS_PACKAGES_META = {
  CPNS_REGULER: {
    sku: 'CPNS_REGULER',
    name: 'Paket Reguler CPNS 2026',
    amount: 15000,
    quota: 1,
    description: '1x percobaan simulasi lengkap 110 soal CAT SKD BKN (terkunci 1 akun)',
  },
  CPNS_HEMAT: {
    sku: 'CPNS_HEMAT',
    name: 'Paket Hemat CPNS 2026',
    amount: 25000,
    quota: 2,
    description: '2x percobaan simulasi lengkap 110 soal CAT SKD BKN (terkunci 1 akun)',
  },
  CPNS_INTENSIF: {
    sku: 'CPNS_INTENSIF',
    name: 'Paket Intensif CPNS 2026',
    amount: 35000,
    quota: 3,
    description: '3x percobaan simulasi lengkap 110 soal CAT SKD BKN (terkunci 1 akun)',
  },
};

export const SIPADU_SKU_META = {
  TIER_2K: { amount: 2000, label: 'Capaian Pembelajaran (CP) Satuan', durationMs: 0 },
  TIER_3K: { amount: 3000, label: 'Dokumen Guru Ringan (TP / Prota / Promes / Absensi & Nilai)', durationMs: 0 },
  TIER_4K: { amount: 4000, label: 'Alur Tujuan Pembelajaran (ATP) / Silabus Satuan', durationMs: 0 },
  TIER_8K: { amount: 8000, label: 'Dokumen Guru Menengah (KKTP / Jurnal / Analisis / Wali Kelas & BK)', durationMs: 0 },
  TIER_15K: { amount: 15000, label: 'Dokumen Guru Lengkap (Modul Ajar/RPP / Paket Soal)', durationMs: 0 },
  TIER_35K: { amount: 35000, label: 'Dokumen Manajerial Kepala Sekolah/Madrasah', durationMs: 0 },
  TIER_100K: { amount: 100000, label: 'Dokumen Strategis & Akreditasi Kepala Sekolah/Madrasah', durationMs: 0 },
  BUNDLE_MAPEL_TEACHER: {
    amount: 60000,
    label: 'Paket Guru 1 Mapel Lengkap (13 Dokumen · Kunci Anti-Transfer)',
    durationMs: 0,
  },
  TEACHER_YEARLY: {
    amount: 150000,
    label: 'Paket Guru Tahunan (Semua Dokumen Guru / 365 Hari · Kunci Anti-Transfer)',
    durationMs: 365 * 24 * 60 * 60 * 1000,
  },
  BUNDLE_KEPSEK: {
    amount: 170000,
    label: 'Paket Bundling Kepala Sekolah (9 Dokumen / 365 Hari · Kunci Anti-Transfer)',
    durationMs: 365 * 24 * 60 * 60 * 1000,
  },
  SCHOOL_ALL_IN_ONE: {
    amount: 2000000,
    label: 'Paket Satu Sekolah / Madrasah All-in-One (1 Tahun · Kunci Anti-Transfer)',
    durationMs: 365 * 24 * 60 * 60 * 1000,
  },
};

const EPHEMERAL_FALLBACK_SECRET = crypto.randomBytes(32).toString('hex');
const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
const KV_TTL_SECONDS = 30 * 24 * 60 * 60;

export function getAuthSessionSecret(env = process.env) {
  const configured = String(
    env.AUTH_SESSION_SECRET ||
      env.PAYMENT_TOKEN_SECRET ||
      env.GEMINI_API_KEY ||
      ''
  ).trim();
  return configured || EPHEMERAL_FALLBACK_SECRET;
}

export function getPaymentSecret(env = process.env) {
  const configured = String(
    env.PAYMENT_TOKEN_SECRET ||
      env.AUTH_SESSION_SECRET ||
      env.GEMINI_API_KEY ||
      ''
  ).trim();
  return configured || EPHEMERAL_FALLBACK_SECRET;
}

export function safeEqualStrings(a, b) {
  const bufA = Buffer.from(String(a ?? ''), 'utf8');
  const bufB = Buffer.from(String(b ?? ''), 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function resolveSharedDbPath(env = process.env) {
  const custom = String(env.SIPADU_DB_PATH || '').trim();
  if (custom) return custom;
  if (env.VERCEL || env.NOW_REGION) {
    return path.join(os.tmpdir(), 'sipadu-platform.json');
  }
  return path.resolve(process.cwd(), '.data', 'cpns-platform.json');
}

export function readSharedDbState(dbPath = resolveSharedDbPath()) {
  const empty = {
    users: {},
    usersByEmail: {},
    transactions: {},
    tokenIndex: {},
    examSessions: {},
    sipaduAdminTokens: {},
    adminCredential: null,
    qrisConfig: null,
    qrisTransactions: {},
    revokedOrders: {},
    approvedOrders: {},
  };
  try {
    if (!fs.existsSync(dbPath)) return empty;
    const raw = fs.readFileSync(dbPath, 'utf8');
    const parsed = JSON.parse(raw);
    return {
      users: parsed.users || {},
      usersByEmail: parsed.usersByEmail || {},
      transactions: parsed.transactions || {},
      tokenIndex: parsed.tokenIndex || {},
      examSessions: parsed.examSessions || {},
      sipaduAdminTokens: parsed.sipaduAdminTokens || {},
      adminCredential: parsed.adminCredential ?? null,
      qrisConfig: parsed.qrisConfig ?? null,
      qrisTransactions: parsed.qrisTransactions || {},
      revokedOrders: parsed.revokedOrders || {},
      approvedOrders: parsed.approvedOrders || {},
    };
  } catch {
    return empty;
  }
}

export function writeSharedDbState(state, dbPath = resolveSharedDbPath()) {
  try {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
    const tmpPath = `${dbPath}.${process.pid}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(state, null, 2), 'utf8');
    fs.renameSync(tmpPath, dbPath);
    return true;
  } catch {
    const fallbackPath = path.join(os.tmpdir(), 'sipadu-platform.json');
    if (fallbackPath === dbPath) return false;
    try {
      fs.mkdirSync(path.dirname(fallbackPath), { recursive: true });
      const tmpPath = `${fallbackPath}.${process.pid}.tmp`;
      fs.writeFileSync(tmpPath, JSON.stringify(state, null, 2), 'utf8');
      fs.renameSync(tmpPath, fallbackPath);
      return true;
    } catch {
      return false;
    }
  }
}

// ==================== OPTIONAL VERCEL KV / UPSTASH REDIS REST ====================

function getKvConfig(env = process.env) {
  const url = String(
    env.KV_REST_API_URL || env.UPSTASH_REDIS_REST_URL || ''
  )
    .trim()
    .replace(/\/+$/, '');
  const token = String(
    env.KV_REST_API_TOKEN || env.UPSTASH_REDIS_REST_TOKEN || ''
  ).trim();
  if (!url || !token) return null;
  return { url, token };
}

export async function kvGetJson(key, env = process.env) {
  const cfg = getKvConfig(env);
  if (!cfg || !key) return null;
  try {
    const res = await fetch(`${cfg.url}/get/${encodeURIComponent(key)}`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${cfg.token}` },
    });
    if (!res.ok) return null;
    const data = await res.json().catch(() => null);
    if (!data || data.result === null || data.result === undefined) return null;
    if (typeof data.result === 'string') {
      return JSON.parse(data.result);
    }
    return data.result;
  } catch {
    return null;
  }
}

export async function kvSetJson(key, value, ttlSeconds = KV_TTL_SECONDS, env = process.env) {
  const cfg = getKvConfig(env);
  if (!cfg || !key) return false;
  try {
    const res = await fetch(`${cfg.url}/set/${encodeURIComponent(key)}`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${cfg.token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify([JSON.stringify(value), 'EX', ttlSeconds]),
    });
    if (res.ok) return true;
    const fallbackRes = await fetch(
      `${cfg.url}/set/${encodeURIComponent(key)}?EX=${encodeURIComponent(String(ttlSeconds))}`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${cfg.token}`,
          'Content-Type': 'text/plain; charset=utf-8',
        },
        body: JSON.stringify(value),
      }
    );
    return fallbackRes.ok;
  } catch {
    return false;
  }
}

export async function kvDeleteKey(key, env = process.env) {
  const cfg = getKvConfig(env);
  if (!cfg || !key) return false;
  try {
    const res = await fetch(`${cfg.url}/del/${encodeURIComponent(key)}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${cfg.token}` },
    });
    return res.ok;
  } catch {
    return false;
  }
}

// ==================== RFC 4648 BASE32 (UPPERCASE-SAFE) ====================

export function encodeBase32(buf) {
  let bits = 0;
  let value = 0;
  let out = '';
  for (let i = 0; i < buf.length; i += 1) {
    value = (value << 8) | buf[i];
    bits += 8;
    while (bits >= 5) {
      out += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) {
    out += BASE32_ALPHABET[(value << (5 - bits)) & 31];
  }
  return out;
}

export function decodeBase32(str) {
  const clean = String(str || '')
    .toUpperCase()
    .replace(/[^A-Z2-7]/g, '');
  if (!clean) return null;
  let bits = 0;
  let value = 0;
  const bytes = [];
  for (let i = 0; i < clean.length; i += 1) {
    const idx = BASE32_ALPHABET.indexOf(clean[i]);
    if (idx === -1) return null;
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }
  return Buffer.from(bytes);
}

// ==================== STATELESS HYBRID APPROVAL & REVOKE (NO EXPIRATION) ====================

export const AUTO_APPROVE_WAIT_MS = 30_000;

export function signStatelessOrderLink(params, env = process.env) {
  const secret = getAuthSessionSecret(env);
  const parsedCreatedAt = Number(params.createdAt);
  const createdAt =
    Number.isFinite(parsedCreatedAt) && parsedCreatedAt > 0 ? Math.round(parsedCreatedAt) : Date.now();
  const payload = {
    pkg: String(params.pkg ?? params.paket ?? '').slice(0, 140),
    amount: Number(params.amount ?? params.total_bayar ?? 0),
    buyer: String(params.buyer ?? params.buyer_contact ?? params.buyer_whatsapp ?? params.buyer_name ?? '').slice(0, 140),
    orderId: String(params.orderId ?? params.id_transaksi ?? '').trim(),
    createdAt,
    ...(params.stage === 'init' ? { st: 'init' } : {}),
    ...(params.sku ? { sku: String(params.sku).slice(0, 40) } : {}),
    ...(params.moduleType ? { m: params.moduleType === 'CPNS' ? 'CPNS' : 'SIPADU' } : {}),
    ...(params.documentId ? { doc: String(params.documentId).slice(0, 120) } : {}),
    ...(Array.isArray(params.unlockedDocumentIds) && params.unlockedDocumentIds.length > 0
      ? { docs: params.unlockedDocumentIds.slice(0, 12) }
      : {}),
    ...(params.schoolKey ? { sk: String(params.schoolKey).slice(0, 120) } : {}),
    ...(params.userId ? { uid: String(params.userId).slice(0, 60) } : {}),
    ...(params.buyer_name ? { bn: String(params.buyer_name).slice(0, 100) } : {}),
    ...(params.buyer_whatsapp ? { wa: String(params.buyer_whatsapp).slice(0, 60) } : {}),
  };
  const p = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const s = crypto.createHmac('sha256', secret).update(p).digest('base64url');
  return { p, s, payload };
}

export function verifyStatelessOrderLink(pRaw, sRaw, env = process.env) {
  const p = String(pRaw ?? '').trim();
  const s = String(sRaw ?? '').trim();
  if (!p || !s) return null;

  const secret = getAuthSessionSecret(env);
  const expectedB64u = crypto.createHmac('sha256', secret).update(p).digest('base64url');
  const expectedHex = crypto.createHmac('sha256', secret).update(p).digest('hex');

  if (!safeEqualStrings(s, expectedB64u) && !safeEqualStrings(s.toLowerCase(), expectedHex)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(p, 'base64url').toString('utf8'));
    if (!parsed || typeof parsed !== 'object') return null;
    const orderId = String(parsed.orderId || parsed.id || '').trim();
    const pkg = String(parsed.pkg || '').trim();
    if (!orderId || !pkg) return null;
    const rawCreatedAt = Number(parsed.createdAt);
    return {
      pkg,
      amount: Number(parsed.amount || 0),
      buyer: String(parsed.buyer || '').trim(),
      orderId,
      createdAt: Number.isFinite(rawCreatedAt) && rawCreatedAt > 0 ? rawCreatedAt : null,
      stage: parsed.st === 'init' ? 'init' : 'conf',
      sku: parsed.sku ? String(parsed.sku) : undefined,
      m:
        parsed.m === 'CPNS' ||
        pkg.toUpperCase().includes('CPNS') ||
        orderId.toUpperCase().includes('CPNS')
          ? 'CPNS'
          : 'SIPADU',
      doc: parsed.doc ? String(parsed.doc) : undefined,
      docs: Array.isArray(parsed.docs) ? parsed.docs : undefined,
      sk: parsed.sk ? String(parsed.sk) : undefined,
      uid: parsed.uid ? String(parsed.uid) : undefined,
      bn: parsed.bn ? String(parsed.bn) : undefined,
      wa: parsed.wa ? String(parsed.wa) : undefined,
    };
  } catch {
    return null;
  }
}

export function signRevokeLink(orderId, env = process.env) {
  const cleanId = String(orderId ?? '').trim();
  if (!cleanId) return '';
  const secret = getAuthSessionSecret(env);
  return crypto
    .createHmac('sha256', `${secret}:qris_revoke_v1`)
    .update(cleanId)
    .digest('base64url');
}

export function verifyRevokeLink(orderId, sigRaw, env = process.env) {
  const cleanId = String(orderId ?? '').trim();
  const sig = String(sigRaw ?? '').trim();
  if (!cleanId || !sig) return false;
  const secret = getAuthSessionSecret(env);
  const expectedB64u = crypto
    .createHmac('sha256', `${secret}:qris_revoke_v1`)
    .update(cleanId)
    .digest('base64url');
  const expectedHex = crypto
    .createHmac('sha256', `${secret}:qris_revoke_v1`)
    .update(cleanId)
    .digest('hex');
  return safeEqualStrings(sig, expectedB64u) || safeEqualStrings(sig.toLowerCase(), expectedHex);
}

export function evaluateHybridActivation({
  createdAtMs,
  isAdminApproved = false,
  isRevoked = false,
  nowMs = Date.now(),
  waitMs = AUTO_APPROVE_WAIT_MS,
}) {
  if (isRevoked) {
    return {
      status: 'REVOKED',
      active: false,
      remainingSeconds: 0,
      autoApproved: false,
    };
  }
  if (isAdminApproved) {
    return {
      status: 'ACTIVE',
      active: true,
      remainingSeconds: 0,
      autoApproved: false,
    };
  }
  const ts = Number(createdAtMs);
  if (!Number.isFinite(ts) || ts <= 0) {
    return {
      status: 'PENDING',
      active: false,
      remainingSeconds: Math.ceil(waitMs / 1000),
      autoApproved: false,
    };
  }
  const elapsed = Math.max(0, nowMs - ts);
  if (elapsed >= waitMs) {
    return {
      status: 'ACTIVE',
      active: true,
      remainingSeconds: 0,
      autoApproved: true,
    };
  }
  return {
    status: 'MENUNGGU_AKTIVASI',
    active: false,
    remainingSeconds: Math.max(1, Math.ceil((waitMs - elapsed) / 1000)),
    autoApproved: false,
  };
}

export function deriveDeterministicToken(orderId, pkg, moduleType, env = process.env) {
  const secret = getAuthSessionSecret(env);
  const cleanOrderId = String(orderId ?? '').trim();
  const cleanPkg = String(pkg ?? '').trim();
  const digest = crypto
    .createHmac('sha256', secret)
    .update(`${cleanOrderId}${cleanPkg}`)
    .digest('hex')
    .toUpperCase();
  const isCpns =
    moduleType === 'CPNS' ||
    cleanPkg.toUpperCase().includes('CPNS') ||
    cleanOrderId.toUpperCase().includes('CPNS');
  const prefix = isCpns ? 'CPNS2026' : 'SIPADU';
  return `${prefix}-${digest.slice(0, 8)}`;
}

export function verifyDeterministicToken(tokenInput, orderId, pkg, moduleType, env = process.env) {
  const candidate = String(tokenInput ?? '').trim().toUpperCase();
  if (!candidate || !orderId || !pkg) return false;
  const expected = deriveDeterministicToken(orderId, pkg, moduleType, env);
  return safeEqualStrings(candidate, expected);
}

export function signApproveKey(params, env = process.env) {
  const secret = getAuthSessionSecret(env);
  const payload = {
    v: 1,
    id: String(params.id_transaksi || ''),
    m: params.moduleType === 'CPNS' ? 'CPNS' : 'SIPADU',
    sku: String(params.sku || ''),
    amt: Number(params.total_bayar || 0),
    doc: String(params.documentId || ''),
    docs: Array.isArray(params.unlockedDocumentIds)
      ? params.unlockedDocumentIds.slice(0, 12)
      : [String(params.documentId || '')],
    sk: params.schoolKey ? String(params.schoolKey) : '',
    pkg: String(params.paket || '').slice(0, 120),
    uid: params.userId ? String(params.userId) : '',
    bn: params.buyer_name ? String(params.buyer_name).slice(0, 100) : '',
    bw: params.buyer_whatsapp ? String(params.buyer_whatsapp).slice(0, 60) : '',
    bc: params.buyer_contact ? String(params.buyer_contact).slice(0, 140) : '',
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', `${secret}:qris_approve_v1`)
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifyApproveKey(idTransaksi, approveKey, env = process.env) {
  const rawKey = String(approveKey || '').trim();
  const dotIdx = rawKey.indexOf('.');
  if (dotIdx <= 0) return null;
  const encoded = rawKey.slice(0, dotIdx);
  const sig = rawKey.slice(dotIdx + 1);
  if (!encoded || !sig) return null;

  const secret = getAuthSessionSecret(env);
  const expectedSig = crypto
    .createHmac('sha256', `${secret}:qris_approve_v1`)
    .update(encoded)
    .digest('base64url');

  if (!safeEqualStrings(sig, expectedSig)) return null;

  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
    if (!parsed || parsed.v !== 1 || !parsed.id) return null;
    if (idTransaksi && parsed.id !== String(idTransaksi).trim()) return null;
    return parsed;
  } catch {
    return null;
  }
}

// ==================== STATELESS BUYER ACTIVE TOKEN (HMAC-SHA256) ====================

function sanitizeTokenField(val, maxLen = 80) {
  return String(val ?? '')
    .replace(/\|/g, '_')
    .replace(/[\r\n\t]+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

export function issueStatelessActiveToken(params, env = process.env) {
  const secret = getAuthSessionSecret(env);
  const paidSec = Math.floor((params.paidAtMs || Date.now()) / 1000);
  const isCpns = params.moduleType === 'CPNS';

  if (isCpns) {
    const pkg = CPNS_PACKAGES_META[params.sku] || CPNS_PACKAGES_META.CPNS_REGULER;
    const quota = Number(params.quotaTotal || pkg.quota || 1);
    const rawLine = [
      'C1',
      sanitizeTokenField(params.idTransaksi, 64),
      sanitizeTokenField(pkg.sku, 32),
      sanitizeTokenField(params.userId, 48),
      String(quota),
      String(Math.round(Number(params.amount || pkg.amount))),
      String(paidSec),
    ].join('|');
    const b32Payload = encodeBase32(Buffer.from(rawLine, 'utf8'));
    const mac = crypto
      .createHmac('sha256', `${secret}:cpns_active_v1`)
      .update(b32Payload)
      .digest()
      .subarray(0, 16);
    const b32Sig = encodeBase32(mac);
    return `CPNS2026-${b32Payload}-${b32Sig}`;
  }

  const sku = SIPADU_SKU_META[params.sku] ? params.sku : 'TIER_4K';
  const rawLine = [
    'S1',
    sanitizeTokenField(params.idTransaksi, 64),
    sanitizeTokenField(sku, 32),
    String(Math.round(Number(params.amount || SIPADU_SKU_META[sku].amount))),
    String(paidSec),
    sanitizeTokenField(params.documentId || `DOC-${sku}`, 96),
    sanitizeTokenField(params.schoolKey || '', 80),
  ].join('|');
  const b32Payload = encodeBase32(Buffer.from(rawLine, 'utf8'));
  const mac = crypto
    .createHmac('sha256', `${secret}:sipadu_active_v1`)
    .update(b32Payload)
    .digest()
    .subarray(0, 16);
  const b32Sig = encodeBase32(mac);
  return `SIPADU-${b32Payload}-${b32Sig}`;
}

export function verifyStatelessActiveToken(rawToken, env = process.env) {
  const normalized = String(rawToken || '').trim().toUpperCase();
  const isCpns = normalized.startsWith('CPNS2026-');
  const isSipadu = normalized.startsWith('SIPADU-');
  if (!isCpns && !isSipadu) return null;

  const rest = isCpns ? normalized.slice('CPNS2026-'.length) : normalized.slice('SIPADU-'.length);
  const dashIdx = rest.lastIndexOf('-');
  if (dashIdx <= 0) return null;

  const b32Payload = rest.slice(0, dashIdx);
  const b32Sig = rest.slice(dashIdx + 1);
  if (!b32Payload || !b32Sig) return null;

  const secret = getAuthSessionSecret(env);
  const purpose = isCpns ? 'cpns_active_v1' : 'sipadu_active_v1';
  const expectedMac = crypto
    .createHmac('sha256', `${secret}:${purpose}`)
    .update(b32Payload)
    .digest()
    .subarray(0, 16);
  const expectedSig = encodeBase32(expectedMac);

  if (!safeEqualStrings(b32Sig, expectedSig)) return null;

  const decodedBuf = decodeBase32(b32Payload);
  if (!decodedBuf) return null;
  const parts = decodedBuf.toString('utf8').split('|');

  if (isCpns) {
    if (parts.length < 7 || parts[0] !== 'C1') return null;
    const [, idTransaksi, sku, userId, quotaStr, amountStr, paidSecStr] = parts;
    const pkg = CPNS_PACKAGES_META[sku];
    if (!pkg || !idTransaksi || !userId) return null;
    const paidAtMs = Number(paidSecStr) * 1000;
    const quotaTotal = Math.max(1, Number(quotaStr) || pkg.quota);
    const amount = Number(amountStr) || pkg.amount;
    return {
      valid: true,
      tokenType: 'CPNS2026',
      token: normalized,
      idTransaksi,
      sku: pkg.sku,
      packageName: pkg.name,
      userId,
      quotaTotal,
      amount,
      paidAt: Number.isFinite(paidAtMs) ? new Date(paidAtMs).toISOString() : new Date().toISOString(),
    };
  }

  if (parts.length < 7 || parts[0] !== 'S1') return null;
  const [, idTransaksi, sku, amountStr, paidSecStr, documentId, schoolKey] = parts;
  const meta = SIPADU_SKU_META[sku];
  if (!meta || !idTransaksi) return null;
  const paidAtMs = Number(paidSecStr) * 1000;
  const amount = Number(amountStr) || meta.amount;
  const subscriptionExpiresAt =
    meta.durationMs && Number.isFinite(paidAtMs)
      ? new Date(paidAtMs + meta.durationMs).toISOString()
      : undefined;
  return {
    valid: true,
    tokenType: 'SIPADU',
    token: normalized,
    idTransaksi,
    sku,
    paketLabel: meta.label,
    amount,
    documentId: documentId || `DOC-${sku}`,
    unlockedDocumentIds: [documentId || `DOC-${sku}`],
    schoolKey: schoolKey || undefined,
    paidAt: Number.isFinite(paidAtMs) ? new Date(paidAtMs).toISOString() : new Date().toISOString(),
    subscriptionExpiresAt,
  };
}

export function issueReceiptTokenStandalone(params, env = process.env) {
  const secret = getPaymentSecret(env);
  const encoded = Buffer.from(
    JSON.stringify({
      type: 'sipadu_qris_receipt_v5',
      merchantOrderId: params.merchantOrderId,
      sku: params.sku,
      documentId: params.documentId,
      unlockedDocumentIds: Array.isArray(params.unlockedDocumentIds)
        ? params.unlockedDocumentIds
        : [params.documentId],
      schoolKey: params.schoolKey || '',
      lockedFieldsSnapshot: null,
      amount: params.amount,
      reference: params.reference,
      paidAt: params.paidAt,
      subscriptionExpiresAt: params.subscriptionExpiresAt || null,
    }),
    'utf8'
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

export function deriveDeterministicCpnsUserId(emailNorm) {
  const clean = String(emailNorm || '').trim().toLowerCase();
  const hash = crypto.createHash('sha256').update(clean).digest('hex').slice(0, 8).toUpperCase();
  return `CPNSU-${hash}`;
}

// ==================== MASTER ADMIN BYPASS (/ruang-admin & /api/admin-bypass) ====================

const ADMIN_BYPASS_SESSION_TTL_MS = 24 * 60 * 60 * 1000;

export function verifyAdminMasterPin(submittedPin, env = process.env) {
  const expected = String(env.ADMIN_MASTER_PIN ?? '').trim();
  if (!expected) {
    return { ok: false, configured: false };
  }
  const candidate = String(submittedPin ?? '').trim();
  if (!candidate) {
    return { ok: false, configured: true };
  }
  const digestA = crypto.createHash('sha256').update(candidate, 'utf8').digest();
  const digestB = crypto.createHash('sha256').update(expected, 'utf8').digest();
  return {
    ok: crypto.timingSafeEqual(digestA, digestB),
    configured: true,
  };
}

export function signAdminMasterBypassToken(env = process.env, ttlMs = ADMIN_BYPASS_SESSION_TTL_MS) {
  const secret = getAuthSessionSecret(env);
  const nowMs = Date.now();
  const payload = {
    role: 'master_admin_bypass',
    bypassPayment: true,
    iat: nowMs,
    exp: nowMs + ttlMs,
    jti: crypto.randomBytes(8).toString('hex'),
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', `${secret}:admin_master_bypass_v1`)
    .update(encoded)
    .digest('base64url');
  return {
    token: `${encoded}.${sig}`,
    expiresAt: new Date(payload.exp).toISOString(),
  };
}

export function verifyAdminMasterBypassToken(rawTokenOrHeader, env = process.env) {
  const raw = String(rawTokenOrHeader ?? '').trim();
  if (!raw) return null;
  const token = raw.toLowerCase().startsWith('bearer ') ? raw.slice(7).trim() : raw;
  const dotIdx = token.indexOf('.');
  if (dotIdx <= 0) return null;

  const encoded = token.slice(0, dotIdx);
  const sig = token.slice(dotIdx + 1);
  if (!encoded || !sig) return null;

  const secret = getAuthSessionSecret(env);
  const expectedSig = crypto
    .createHmac('sha256', `${secret}:admin_master_bypass_v1`)
    .update(encoded)
    .digest('base64url');

  if (!safeEqualStrings(sig, expectedSig)) return null;

  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
    if (
      !parsed ||
      parsed.role !== 'master_admin_bypass' ||
      parsed.bypassPayment !== true ||
      !Number.isFinite(Number(parsed.exp)) ||
      Date.now() > Number(parsed.exp)
    ) {
      return null;
    }
    return {
      role: 'master_admin_bypass',
      bypassPayment: true,
      iat: Number(parsed.iat || 0),
      exp: Number(parsed.exp),
    };
  } catch {
    return null;
  }
}

export function mintInstantGiftToken(
  params,
  env = process.env
) {
  const rawSku = String(params?.sku ?? '').trim().toUpperCase();
  const targetEmail = String(params?.targetEmail ?? '').trim().toLowerCase();
  const schoolKey = String(params?.schoolKey ?? '').trim().slice(0, 80);
  const nowMs = Date.now();
  const randHex = crypto.randomBytes(3).toString('hex').toUpperCase();

  if (rawSku in CPNS_PACKAGES_META) {
    const pkg = CPNS_PACKAGES_META[rawSku];
    const orderId = `GIFT-CPNS-${nowMs}-${randHex}`;
    const userId = targetEmail ? deriveDeterministicCpnsUserId(targetEmail) : '*';
    const token = issueStatelessActiveToken(
      {
        moduleType: 'CPNS',
        idTransaksi: orderId,
        sku: pkg.sku,
        userId,
        quotaTotal: pkg.quota,
        amount: pkg.amount,
        paidAtMs: nowMs,
      },
      env
    );
    return {
      token,
      tokenType: 'CPNS2026',
      sku: pkg.sku,
      packageName: pkg.name,
      merchantOrderId: orderId,
      amount: pkg.amount,
      quotaTotal: pkg.quota,
      userId,
      receiptToken: null,
      createdAt: new Date(nowMs).toISOString(),
    };
  }

  const sipaduSku = rawSku in SIPADU_SKU_META ? rawSku : 'SCHOOL_ALL_IN_ONE';
  const meta = SIPADU_SKU_META[sipaduSku];
  const orderId = `GIFT-SIPADU-${nowMs}-${randHex}`;
  const isLicenseSub =
    sipaduSku === 'BUNDLE_MAPEL_TEACHER' ||
    sipaduSku === 'TEACHER_YEARLY' ||
    sipaduSku === 'BUNDLE_KEPSEK' ||
    sipaduSku === 'SCHOOL_ALL_IN_ONE';
  const docId = isLicenseSub ? `SUB-${sipaduSku}-${schoolKey || 'GIFT'}` : 'GIFT_ANY';
  const paidAtIso = new Date(nowMs).toISOString();
  const subscriptionExpiresAt =
    meta.durationMs > 0 ? new Date(nowMs + meta.durationMs).toISOString() : undefined;

  const token = issueStatelessActiveToken(
    {
      moduleType: 'SIPADU',
      idTransaksi: orderId,
      sku: sipaduSku,
      amount: meta.amount,
      paidAtMs: nowMs,
      documentId: docId,
      schoolKey,
    },
    env
  );

  const receiptToken = issueReceiptTokenStandalone(
    {
      merchantOrderId: orderId,
      sku: sipaduSku,
      documentId: docId,
      unlockedDocumentIds: [docId],
      schoolKey,
      amount: meta.amount,
      reference: token,
      paidAt: paidAtIso,
      subscriptionExpiresAt,
    },
    env
  );

  return {
    token,
    tokenType: 'SIPADU',
    sku: sipaduSku,
    packageName: meta.label,
    merchantOrderId: orderId,
    amount: meta.amount,
    documentId: docId,
    schoolKey: schoolKey || undefined,
    receiptToken,
    subscriptionExpiresAt,
    createdAt: paidAtIso,
  };
}

