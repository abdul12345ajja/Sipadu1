import crypto from 'node:crypto';
import {
  AUTO_APPROVE_WAIT_MS,
  deriveDeterministicCpnsUserId,
  deriveDeterministicToken,
  evaluateHybridActivation,
  kvGetJson,
  verifyDeterministicToken,
  verifyStatelessActiveToken,
  verifyStatelessOrderLink,
} from './_qrisShared.js';
import { CPNS_QUESTIONS } from '../src/data/cpnsQuestions.ts';
import {
  CPNS_EXAM_DURATION_SECONDS,
  type CpnsQuestion,
  type OptionLetter,
} from '../src/data/cpns/types.ts';
import { FriendlyApiError } from '../src/utils/apiClient.ts';
import {
  applyOptionOrder,
  buildShuffledExamPlan,
  evaluateSkdAnswers,
  type SkdExamScoreSummary,
} from '../src/utils/cpnsShuffle.ts';
import {
  type CpnsDatabase,
  type CpnsExamSessionRecord,
  type CpnsPackageSku,
  type CpnsTransactionRecord,
  type CpnsUserRecord,
  defaultCpnsDb,
  type SipaduAdminTokenRecord,
} from './cpnsDatabase.ts';
import { inferCustomJabatanKisiKisi } from '../shared/skbKisiKisi.ts';
import {
  getPaymentTokenSecret,
  issueReceiptToken,
  isValidPaymentSku,
  type PaymentSku,
  safeEqualStrings,
  SKU_PRICING,
} from './paymentPricing.ts';
import {
  deriveDeterministicSkbAccessToken,
  issueSkbTokenProof,
  issueSkdGraduationJwtToken,
} from './skbToken.ts';

export interface CpnsPackageInfo {
  sku: CpnsPackageSku;
  name: string;
  amount: number;
  quota: number;
  description: string;
}

export const CPNS_PACKAGES: Record<CpnsPackageSku, CpnsPackageInfo> = {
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

const CPNS_VALID_AMOUNTS = new Set(Object.values(CPNS_PACKAGES).map((p) => p.amount));
const EPHEMERAL_CPNS_SECRET = crypto.randomBytes(32).toString('hex');

function getSigningSecret(env: NodeJS.ProcessEnv = process.env): string {
  const fromEnv = (env.AUTH_SESSION_SECRET || '').trim();
  return fromEnv.length >= 12 ? fromEnv : EPHEMERAL_CPNS_SECRET;
}

function normalizeEmail(raw: unknown): string {
  return String(raw ?? '').trim().toLowerCase();
}

function normalizeWhatsapp(raw: unknown): string {
  const digits = String(raw ?? '').replace(/[^\d]/g, '');
  if (digits.startsWith('62')) return `0${digits.slice(2)}`;
  if (digits.startsWith('8')) return `0${digits}`;
  return digits;
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
}

function isValidWhatsapp(waNorm: string): boolean {
  return /^08\d{8,12}$/.test(waNorm) || (waNorm.length >= 9 && waNorm.length <= 15);
}

export function isValidCpnsPackageSku(raw: unknown): raw is CpnsPackageSku {
  return typeof raw === 'string' && raw in CPNS_PACKAGES;
}

function signToken(
  payload: Record<string, unknown>,
  purpose: 'cpns_user' | 'cpns_admin',
  env: NodeJS.ProcessEnv = process.env
): string {
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', `${getSigningSecret(env)}:${purpose}`)
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyToken<T>(
  token: string,
  purpose: 'cpns_user' | 'cpns_admin',
  env: NodeJS.ProcessEnv = process.env
): T | null {
  const idx = token.indexOf('.');
  if (idx <= 0) return null;
  const encoded = token.slice(0, idx);
  const sig = token.slice(idx + 1);
  if (!encoded || !sig) return null;

  const expectedSig = crypto
    .createHmac('sha256', `${getSigningSecret(env)}:${purpose}`)
    .update(encoded)
    .digest('base64url');

  const bufA = Buffer.from(sig, 'utf8');
  const bufB = Buffer.from(expectedSig, 'utf8');
  if (bufA.length !== bufB.length || !crypto.timingSafeEqual(bufA, bufB)) {
    return null;
  }

  try {
    return JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as T;
  } catch {
    return null;
  }
}

export function generateUniqueAccessToken(
  prefix: 'CPNS2026' | 'SIPADU',
  db: CpnsDatabase
): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  for (let attempt = 0; attempt < 25; attempt += 1) {
    const bytes = crypto.randomBytes(6);
    let code = '';
    for (let i = 0; i < 6; i += 1) {
      code += alphabet[bytes[i] % alphabet.length];
    }
    const candidate = `${prefix}-${code}`;
    if (!db.tokenExists(candidate)) {
      return candidate;
    }
  }
  return `${prefix}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
}

// ======================= STEP 1: REGISTER / LOGIN USER =======================

export function registerOrLoginCpnsUser(
  input: {
    namaLengkap?: unknown;
    email?: unknown;
    whatsapp?: unknown;
    jabatan?: unknown;
    jenjang?: unknown;
  },
  db: CpnsDatabase = defaultCpnsDb,
  env: NodeJS.ProcessEnv = process.env
): {
  user: CpnsUserRecord;
  sessionToken: string;
  isReturning: boolean;
} {
  const namaLengkap = String(input.namaLengkap ?? '')
    .replace(/[\r\n\t]+/g, ' ')
    .trim()
    .slice(0, 100);
  const emailRaw = String(input.email ?? '').trim().slice(0, 120);
  const emailNorm = normalizeEmail(emailRaw);
  const whatsappRaw = String(input.whatsapp ?? '').trim().slice(0, 30);
  const whatsappNorm = normalizeWhatsapp(whatsappRaw);
  const rawJabatan = String(input.jabatan ?? '').replace(/[\r\n\t]+/g, ' ').trim().slice(0, 120);
  const rawJenjang = String(input.jenjang ?? '').replace(/[\r\n\t]+/g, ' ').trim().slice(0, 40);

  if (namaLengkap.length < 3) {
    throw new FriendlyApiError(
      'Nama Lengkap wajib diisi minimal 3 karakter.',
      400,
      false,
      'VALIDATION_400'
    );
  }
  if (!isValidEmail(emailNorm)) {
    throw new FriendlyApiError(
      'Masukkan alamat Email aktif yang valid.',
      400,
      false,
      'VALIDATION_400'
    );
  }
  if (!isValidWhatsapp(whatsappNorm)) {
    throw new FriendlyApiError(
      'Masukkan Nomor WhatsApp aktif yang valid (contoh: 0812xxxxxxxx).',
      400,
      false,
      'VALIDATION_400'
    );
  }

  const existing = db.getUserByEmailNorm(emailNorm);
  if (existing) {
    if (existing.whatsappNorm !== whatsappNorm) {
      throw new FriendlyApiError(
        'Email ini sudah terdaftar dengan Nomor WhatsApp berbeda. Gunakan kombinasi Email dan WhatsApp asli Anda.',
        409,
        false,
        'AUTH_401'
      );
    }
    const resolvedJabatan =
      rawJabatan || existing.jabatan || 'Analis Kebijakan Ahli Pertama';
    const resolvedJenjang =
      rawJenjang ||
      existing.jenjang ||
      inferCustomJabatanKisiKisi(resolvedJabatan).jenjang;
    const updatedUser: CpnsUserRecord = db.saveUser({
      ...existing,
      namaLengkap: namaLengkap || existing.namaLengkap,
      jabatan: resolvedJabatan,
      jenjang: resolvedJenjang,
    });
    const sessionToken = signToken(
      {
        userId: updatedUser.userId,
        namaLengkap: updatedUser.namaLengkap,
        email: updatedUser.email,
        emailNorm: updatedUser.emailNorm,
        whatsapp: updatedUser.whatsapp,
        whatsappNorm: updatedUser.whatsappNorm,
        jabatan: updatedUser.jabatan,
        jenjang: updatedUser.jenjang,
        createdAt: updatedUser.createdAt,
        exp: Date.now() + 24 * 3600 * 1000,
      },
      'cpns_user',
      env
    );
    return { user: updatedUser, sessionToken, isReturning: true };
  }

  const resolvedJabatan = rawJabatan || 'Analis Kebijakan Ahli Pertama';
  const resolvedJenjang = rawJenjang || inferCustomJabatanKisiKisi(resolvedJabatan).jenjang;

  const user: CpnsUserRecord = {
    userId: deriveDeterministicCpnsUserId(emailNorm),
    namaLengkap,
    email: emailRaw,
    emailNorm,
    whatsapp: whatsappRaw,
    whatsappNorm,
    jabatan: resolvedJabatan,
    jenjang: resolvedJenjang,
    createdAt: new Date().toISOString(),
  };
  db.saveUser(user);

  const sessionToken = signToken(
    {
      userId: user.userId,
      namaLengkap: user.namaLengkap,
      email: user.email,
      emailNorm: user.emailNorm,
      whatsapp: user.whatsapp,
      whatsappNorm: user.whatsappNorm,
      jabatan: user.jabatan,
      jenjang: user.jenjang,
      createdAt: user.createdAt,
      exp: Date.now() + 24 * 3600 * 1000,
    },
    'cpns_user',
    env
  );

  return { user, sessionToken, isReturning: false };
}

export function verifyCpnsBearerSession(
  authHeader: string | undefined,
  db: CpnsDatabase = defaultCpnsDb,
  env: NodeJS.ProcessEnv = process.env
): CpnsUserRecord {
  const raw = String(authHeader ?? '').trim();
  const token = raw.toLowerCase().startsWith('bearer ') ? raw.slice(7).trim() : '';
  if (!token) {
    throw new FriendlyApiError(
      'Sesi peserta tidak ditemukan. Silakan lengkapi Registrasi/Login pada Langkah 1.',
      401,
      false,
      'AUTH_401'
    );
  }
  const decoded = verifyToken<{
    userId: string;
    namaLengkap?: string;
    email?: string;
    emailNorm?: string;
    whatsapp?: string;
    whatsappNorm?: string;
    jabatan?: string;
    jenjang?: string;
    createdAt?: string;
    exp: number;
  }>(token, 'cpns_user', env);
  if (!decoded || !decoded.userId || !Number.isFinite(decoded.exp) || Date.now() > decoded.exp) {
    throw new FriendlyApiError(
      'Sesi peserta telah kedaluwarsa. Silakan masuk kembali di Langkah 1.',
      401,
      false,
      'AUTH_401'
    );
  }
  let user = db.getUserById(decoded.userId);
  if (!user && decoded.emailNorm && decoded.namaLengkap && decoded.whatsappNorm) {
    user = db.saveUser({
      userId: decoded.userId,
      namaLengkap: decoded.namaLengkap,
      email: decoded.email || decoded.emailNorm,
      emailNorm: decoded.emailNorm,
      whatsapp: decoded.whatsapp || decoded.whatsappNorm,
      whatsappNorm: decoded.whatsappNorm,
      jabatan: decoded.jabatan || 'Analis Kebijakan Ahli Pertama',
      jenjang: decoded.jenjang || 'Ahli Pertama',
      createdAt: decoded.createdAt || new Date().toISOString(),
    });
  }
  if (!user) {
    throw new FriendlyApiError(
      'Data peserta tidak ditemukan di database. Silakan daftar ulang di Langkah 1.',
      401,
      false,
      'AUTH_401'
    );
  }
  return user;
}

// ======================= STEP 2: CREATE PENDING ORDER =======================

export function createCpnsOrder(
  user: CpnsUserRecord,
  packageSkuRaw: unknown,
  db: CpnsDatabase = defaultCpnsDb
): CpnsTransactionRecord {
  if (!isValidCpnsPackageSku(packageSkuRaw)) {
    throw new FriendlyApiError(
      'Pilih paket Try Out CPNS yang sah (Paket Reguler, Paket Hemat, atau Paket Intensif).',
      400,
      false,
      'VALIDATION_400'
    );
  }
  const pkg = CPNS_PACKAGES[packageSkuRaw];
  const nowMs = Date.now();
  const merchantOrderId = `CPNS-${nowMs}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

  const tx: CpnsTransactionRecord = {
    merchantOrderId,
    userId: user.userId,
    packageSku: pkg.sku,
    packageName: pkg.name,
    amount: pkg.amount,
    quotaTotal: pkg.quota,
    quotaRemaining: 0,
    status: 'PENDING',
    token: null,
    paymentMethod: 'QRIS_BRI',
    paymentUrl: null,
    qrString: null,
    reference: null,
    createdAt: new Date(nowMs).toISOString(),
    paidAt: null,
  };
  return db.saveTransaction(tx);
}

// ======================= STEP 3: QRIS BRI & MANUAL PAYMENT =======================

export function selectManualCpnsPayment(
  user: CpnsUserRecord,
  merchantOrderId: string,
  db: CpnsDatabase = defaultCpnsDb
): CpnsTransactionRecord {
  const tx = db.getTransaction(merchantOrderId);
  if (!tx || tx.userId !== user.userId) {
    throw new FriendlyApiError(
      'Transaksi CPNS tidak ditemukan atau bukan milik akun Anda.',
      404,
      false,
      'NOT_FOUND_404'
    );
  }
  if (tx.status !== 'PAID') {
    tx.paymentMethod = 'MANUAL';
    db.saveTransaction(tx);
  }
  return tx;
}

export function finalizePaidCpnsTransaction(
  tx: CpnsTransactionRecord,
  reference: string,
  db: CpnsDatabase = defaultCpnsDb
): CpnsTransactionRecord {
  if (tx.status === 'PAID' && tx.token) {
    return tx;
  }
  tx.status = 'PAID';
  tx.token = tx.token || generateUniqueAccessToken('CPNS2026', db);
  tx.quotaRemaining = tx.quotaRemaining > 0 ? tx.quotaRemaining : tx.quotaTotal;
  tx.reference = reference;
  tx.paidAt = tx.paidAt || new Date().toISOString();
  return db.saveTransaction(tx);
}

export async function checkCpnsOrderStatus(
  user: CpnsUserRecord,
  merchantOrderId: string,
  db: CpnsDatabase = defaultCpnsDb
): Promise<{
  transaction: CpnsTransactionRecord;
  statusMessage: string;
}> {
  const tx = db.getTransaction(merchantOrderId);
  if (!tx || tx.userId !== user.userId) {
    throw new FriendlyApiError(
      'Transaksi CPNS tidak ditemukan untuk akun Anda.',
      404,
      false,
      'NOT_FOUND_404'
    );
  }

  if (tx.status === 'PAID' && tx.token) {
    return {
      transaction: tx,
      statusMessage: `Pembayaran LUNAS. Token aktif: ${tx.token} (Sisa kuota ${tx.quotaRemaining}x).`,
    };
  }

  return {
    transaction: {
      ...tx,
      token: null,
    },
    statusMessage:
      tx.paymentMethod === 'MANUAL'
        ? 'Menunggu verifikasi transfer manual dan penerbitan token oleh Admin.'
        : 'Menunggu pembayaran melalui QRIS Dinamis BRImerchant...',
  };
}

// ======================= STEP 4: SERVER TOKEN GUARD & EXAM =======================

export interface DeterministicTokenContext {
  p?: unknown;
  s?: unknown;
  createdAt?: unknown;
  orderId?: unknown;
  id_transaksi?: unknown;
  merchantOrderId?: unknown;
  pkg?: unknown;
  paket?: unknown;
  paketLabel?: unknown;
  sku?: unknown;
  packageSku?: unknown;
  documentId?: unknown;
  unlockedDocumentIds?: unknown;
  schoolKey?: unknown;
  amount?: unknown;
  total_bayar?: unknown;
  candidates?: unknown;
}

export interface VerifiedDeterministicOrder {
  orderId: string;
  pkg: string;
  moduleType: 'CPNS' | 'SIPADU';
  sku: string;
  amount: number;
  documentId: string;
  unlockedDocumentIds: string[];
  schoolKey?: string;
  userId?: string | null;
  createdAtMs: number | null;
  stage: 'init' | 'conf';
  hasSignedPs: boolean;
}

export async function hydrateOrderStateFromKv(
  orderIdRaw: unknown,
  db: CpnsDatabase = defaultCpnsDb,
  env: NodeJS.ProcessEnv = process.env
): Promise<void> {
  const orderId = String(orderIdRaw ?? '').trim();
  if (!orderId) return;

  const kvRevoked = (await kvGetJson(`revoked_tx:${orderId}`, env)) as {
    revokedAt?: string;
  } | null;
  if (kvRevoked) {
    db.markOrderRevoked(
      orderId,
      typeof kvRevoked.revokedAt === 'string' ? kvRevoked.revokedAt : new Date().toISOString()
    );
  }

  const kvApproved = (await kvGetJson(`approved_tx:${orderId}`, env)) as {
    orderId?: string;
    token?: string;
    approvedAt?: string;
  } | null;
  if (kvApproved?.orderId === orderId && kvApproved.token) {
    db.markOrderApproved(orderId, kvApproved.token, kvApproved.approvedAt);
  }

  const kvTx = (await kvGetJson(`qris_tx:${orderId}`, env)) as ReturnType<
    CpnsDatabase['getQrisTransaction']
  >;
  if (kvTx && kvTx.id_transaksi === orderId) {
    const localTx = db.getQrisTransaction(orderId);
    if (
      !localTx ||
      (kvTx.status === 'LUNAS' && localTx.status !== 'LUNAS') ||
      (kvTx.status === 'DIBATALKAN' && localTx.status !== 'DIBATALKAN') ||
      (kvTx.status === 'MENUNGGU_AKTIVASI' && localTx.status === 'PENDING')
    ) {
      db.saveQrisTransaction(kvTx);
    }
  }
}

export function verifyDeterministicOrderCandidates(
  tokenInput: unknown,
  context: DeterministicTokenContext | undefined,
  env: NodeJS.ProcessEnv = process.env
): VerifiedDeterministicOrder | null {
  const token = String(tokenInput ?? '').trim().toUpperCase();
  if (!token) return null;

  const isCpnsToken = token.startsWith('CPNS2026-');
  const isSipaduToken = token.startsWith('SIPADU-');
  if (!isCpnsToken && !isSipaduToken) return null;

  const list: Array<DeterministicTokenContext> = [];
  if (context && typeof context === 'object') {
    list.push(context);
    if (Array.isArray(context.candidates)) {
      for (const c of context.candidates) {
        if (c && typeof c === 'object') {
          list.push(c as DeterministicTokenContext);
        }
      }
    }
  }

  for (const item of list) {
    if (item.p && item.s) {
      const signed = verifyStatelessOrderLink(item.p, item.s, env);
      if (signed && verifyDeterministicToken(token, signed.orderId, signed.pkg, signed.m, env)) {
        const mod: 'CPNS' | 'SIPADU' = signed.m === 'CPNS' ? 'CPNS' : 'SIPADU';
        const defaultSku = mod === 'CPNS' ? 'CPNS_REGULER' : 'TIER_4K';
        const docId = signed.doc || `DOC-${signed.sku || defaultSku}`;
        return {
          orderId: signed.orderId,
          pkg: signed.pkg,
          moduleType: mod,
          sku: signed.sku || defaultSku,
          amount: Number(signed.amount || 0),
          documentId: docId,
          unlockedDocumentIds:
            Array.isArray(signed.docs) && signed.docs.length > 0 ? signed.docs : [docId],
          schoolKey: signed.sk,
          userId: signed.uid || null,
          createdAtMs: signed.createdAt,
          stage: signed.stage === 'init' ? 'init' : 'conf',
          hasSignedPs: true,
        };
      }
    }

    const orderId = String(
      item.orderId ?? item.id_transaksi ?? item.merchantOrderId ?? ''
    ).trim();
    if (!orderId) continue;

    const rawSku = String(item.packageSku ?? item.sku ?? '').trim();
    const pkgCandidates = new Set<string>();
    for (const rawPkg of [item.pkg, item.paket, item.paketLabel]) {
      if (typeof rawPkg === 'string' && rawPkg.trim()) {
        pkgCandidates.add(rawPkg.trim());
      }
    }
    if (isCpnsToken) {
      if (isValidCpnsPackageSku(rawSku)) {
        pkgCandidates.add(CPNS_PACKAGES[rawSku].name);
      }
      for (const pInfo of Object.values(CPNS_PACKAGES)) {
        pkgCandidates.add(pInfo.name);
      }
    } else {
      if (isValidPaymentSku(rawSku)) {
        pkgCandidates.add(SKU_PRICING[rawSku].label);
      }
      for (const sInfo of Object.values(SKU_PRICING)) {
        pkgCandidates.add(sInfo.label);
      }
    }

    for (const pkgName of pkgCandidates) {
      const mod: 'CPNS' | 'SIPADU' = isCpnsToken ? 'CPNS' : 'SIPADU';
      if (verifyDeterministicToken(token, orderId, pkgName, mod, env)) {
        let resolvedSku = rawSku;
        if (isCpnsToken && !isValidCpnsPackageSku(resolvedSku)) {
          resolvedSku =
            Object.values(CPNS_PACKAGES).find((p) => p.name === pkgName)?.sku || 'CPNS_REGULER';
        } else if (!isCpnsToken && !isValidPaymentSku(resolvedSku)) {
          resolvedSku =
            (Object.entries(SKU_PRICING).find(([, v]) => v.label === pkgName)?.[0] as PaymentSku) ||
            'TIER_4K';
        }
        const docId =
          typeof item.documentId === 'string' && item.documentId.trim()
            ? item.documentId.trim()
            : `DOC-${resolvedSku}`;
        const unlocked = Array.isArray(item.unlockedDocumentIds)
          ? item.unlockedDocumentIds.filter((v): v is string => typeof v === 'string' && Boolean(v.trim()))
          : [docId];
        const fallbackAmt = isCpnsToken
          ? CPNS_PACKAGES[resolvedSku as CpnsPackageSku]?.amount || 15000
          : SKU_PRICING[resolvedSku as PaymentSku]?.amount || 4000;
        const parsedAmt = Number(item.amount ?? item.total_bayar ?? fallbackAmt);
        const rawCreatedAt = Number(item.createdAt);
        const briTsMatch = orderId.match(/^BRI-(\d{13})-/);
        const fallbackCreatedAt = briTsMatch ? Number(briTsMatch[1]) : null;
        return {
          orderId,
          pkg: pkgName,
          moduleType: mod,
          sku: resolvedSku,
          amount: Number.isFinite(parsedAmt) && parsedAmt > 0 ? parsedAmt : fallbackAmt,
          documentId: docId,
          unlockedDocumentIds: unlocked.length > 0 ? unlocked : [docId],
          schoolKey:
            typeof item.schoolKey === 'string' && item.schoolKey.trim()
              ? item.schoolKey.trim()
              : undefined,
          userId: null,
          createdAtMs:
            Number.isFinite(rawCreatedAt) && rawCreatedAt > 0
              ? rawCreatedAt
              : fallbackCreatedAt,
          stage: 'conf',
          hasSignedPs: false,
        };
      }
    }
  }

  return null;
}

function resolveHybridDeterministicGate(
  detOrder: VerifiedDeterministicOrder,
  token: string,
  db: CpnsDatabase,
  env: NodeJS.ProcessEnv
): {
  status: 'ACTIVE' | 'MENUNGGU_AKTIVASI' | 'REVOKED' | 'PENDING';
  active: boolean;
  remainingSeconds: number;
  autoApproved: boolean;
  createdAtMs: number | null;
} {
  if (db.isOrderRevoked(detOrder.orderId)) {
    return {
      status: 'REVOKED',
      active: false,
      remainingSeconds: 0,
      autoApproved: false,
      createdAtMs: detOrder.createdAtMs,
    };
  }

  const existingQris = db.getQrisTransaction(detOrder.orderId);
  const existingCpns = detOrder.moduleType === 'CPNS' ? db.getTransaction(detOrder.orderId) : null;
  const existingSipaduTok =
    detOrder.moduleType === 'SIPADU' ? db.getSipaduAdminToken(token) : null;

  if (existingQris?.status === 'DIBATALKAN') {
    return {
      status: 'REVOKED',
      active: false,
      remainingSeconds: 0,
      autoApproved: false,
      createdAtMs: existingQris.activation_started_at ?? detOrder.createdAtMs,
    };
  }

  const isAdminApproved =
    db.isOrderApproved(detOrder.orderId) ||
    existingQris?.status === 'LUNAS' ||
    existingCpns?.status === 'PAID' ||
    existingSipaduTok?.status === 'ACTIVE' ||
    existingSipaduTok?.status === 'USED';

  if (isAdminApproved) {
    return {
      status: 'ACTIVE',
      active: true,
      remainingSeconds: 0,
      autoApproved: false,
      createdAtMs: existingQris?.activation_started_at ?? detOrder.createdAtMs,
    };
  }

  // If transaction exists in DB and is still PENDING without confirmation click, disallow activation
  if (existingQris && existingQris.status === 'PENDING' && !existingQris.activation_started_at) {
    if (detOrder.hasSignedPs && detOrder.stage === 'conf' && detOrder.createdAtMs) {
      // Buyer or external flow provided a confirmation payload whose local DB copy wasn't synced yet
      const hybrid = evaluateHybridActivation({
        createdAtMs: detOrder.createdAtMs,
        isAdminApproved: false,
        isRevoked: false,
      });
      return {
        status: hybrid.status as 'ACTIVE' | 'MENUNGGU_AKTIVASI' | 'REVOKED' | 'PENDING',
        active: hybrid.active,
        remainingSeconds: hybrid.remainingSeconds,
        autoApproved: hybrid.autoApproved,
        createdAtMs: detOrder.createdAtMs,
      };
    }
    return {
      status: 'PENDING',
      active: false,
      remainingSeconds: Math.ceil(AUTO_APPROVE_WAIT_MS / 1000),
      autoApproved: false,
      createdAtMs: null,
    };
  }

  // If cold-start p/s is still in initial QRIS stage (before confirmation click)
  if (!existingQris && detOrder.hasSignedPs && detOrder.stage === 'init') {
    return {
      status: 'PENDING',
      active: false,
      remainingSeconds: Math.ceil(AUTO_APPROVE_WAIT_MS / 1000),
      autoApproved: false,
      createdAtMs: null,
    };
  }

  const startedAtMs =
    existingQris?.activation_started_at ??
    (existingQris?.status === 'MENUNGGU_AKTIVASI' || existingQris?.status === 'MENUNGGU_KONFIRMASI'
      ? Date.parse(existingQris.confirmed_at || existingQris.created_at)
      : null) ??
    detOrder.createdAtMs;

  if (!startedAtMs || !Number.isFinite(startedAtMs) || startedAtMs <= 0) {
    // Legacy/external stateless link without createdAt timestamp -> still verify deterministic token cleanly
    return {
      status: 'ACTIVE',
      active: true,
      remainingSeconds: 0,
      autoApproved: true,
      createdAtMs: null,
    };
  }

  const hybrid = evaluateHybridActivation({
    createdAtMs: startedAtMs,
    isAdminApproved: false,
    isRevoked: false,
  });

  if (hybrid.active && hybrid.autoApproved && existingQris && existingQris.status !== 'LUNAS') {
    existingQris.status = 'LUNAS';
    existingQris.paid_at = existingQris.paid_at || new Date().toISOString();
    db.saveQrisTransaction(existingQris);
  }

  return {
    status: hybrid.status as 'ACTIVE' | 'MENUNGGU_AKTIVASI' | 'REVOKED' | 'PENDING',
    active: hybrid.active,
    remainingSeconds: hybrid.remainingSeconds,
    autoApproved: hybrid.autoApproved,
    createdAtMs: startedAtMs,
  };
}

export function validateCpnsTokenForUser(
  user: CpnsUserRecord,
  tokenInput: unknown,
  db: CpnsDatabase = defaultCpnsDb,
  env: NodeJS.ProcessEnv = process.env,
  extraContext?: DeterministicTokenContext
): {
  valid: true;
  transaction: CpnsTransactionRecord;
} {
  const token = String(tokenInput ?? '').trim().toUpperCase();
  if (!token) {
    throw new FriendlyApiError(
      'Masukkan kode Token Try Out CPNS (contoh: CPNS2026-XXXXXX).',
      400,
      false,
      'VALIDATION_400'
    );
  }

  let tx = db.getTransactionByToken(token);
  if (tx && db.isOrderRevoked(tx.merchantOrderId)) {
    throw new FriendlyApiError(
      'Token ini telah DIBATALKAN oleh Admin karena dana transfer tidak masuk ke BRImerchant.',
      403,
      false,
      'FORBIDDEN_403'
    );
  }

  // Check deterministic HMAC-SHA256(orderId + pkg) with Hybrid 30s timer + Admin override + Revoke guard (no expiration)
  const detOrder = verifyDeterministicOrderCandidates(token, extraContext, env);
  if (detOrder && detOrder.moduleType === 'CPNS') {
    if (detOrder.userId && detOrder.userId !== user.userId) {
      throw new FriendlyApiError(
        'Akses Ditolak: Token ini terikat eksklusif pada akun peserta lain dan tidak dapat dipindahtangankan.',
        403,
        false,
        'FORBIDDEN_403'
      );
    }

    const gate = resolveHybridDeterministicGate(detOrder, token, db, env);
    if (gate.status === 'REVOKED') {
      throw new FriendlyApiError(
        'Token ini telah DIBATALKAN oleh Admin karena dana transfer tidak masuk ke BRImerchant.',
        403,
        false,
        'FORBIDDEN_403'
      );
    }
    if (gate.status === 'PENDING') {
      throw new FriendlyApiError(
        'Silakan tekan tombol Konfirmasi ke WhatsApp Admin / Saya Sudah Transfer setelah melakukan transfer QRIS.',
        403,
        false,
        'FORBIDDEN_403'
      );
    }
    if (gate.status === 'MENUNGGU_AKTIVASI') {
      throw new FriendlyApiError(
        `Token sedang diverifikasi otomatis, aktif dalam ${gate.remainingSeconds} detik...`,
        409,
        true,
        'VALIDATION_400'
      );
    }

    const existingOrder = db.getTransaction(detOrder.orderId);
    const pkgSku: CpnsPackageSku = isValidCpnsPackageSku(detOrder.sku)
      ? detOrder.sku
      : 'CPNS_REGULER';
    const pkg = CPNS_PACKAGES[pkgSku];
    if (existingOrder && existingOrder.status === 'PAID') {
      tx = existingOrder;
    } else {
      tx = db.saveTransaction({
        merchantOrderId: detOrder.orderId,
        userId: existingOrder?.userId || detOrder.userId || user.userId,
        packageSku: pkg.sku,
        packageName: pkg.name,
        amount: detOrder.amount || pkg.amount,
        quotaTotal: pkg.quota,
        quotaRemaining: existingOrder && existingOrder.quotaRemaining > 0 ? existingOrder.quotaRemaining : pkg.quota,
        status: 'PAID',
        token,
        paymentMethod: 'QRIS_BRI',
        paymentUrl: null,
        qrString: existingOrder?.qrString || null,
        reference: detOrder.orderId,
        createdAt: existingOrder?.createdAt || new Date().toISOString(),
        paidAt: existingOrder?.paidAt || new Date().toISOString(),
      });
    }
  } else if (!tx || tx.status !== 'PAID') {
    const stateless = verifyStatelessActiveToken(token, env);
    if (stateless && stateless.tokenType === 'CPNS2026') {
      if (db.isOrderRevoked(stateless.idTransaksi)) {
        throw new FriendlyApiError(
          'Token ini telah DIBATALKAN oleh Admin karena dana transfer tidak masuk ke BRImerchant.',
          403,
          false,
          'FORBIDDEN_403'
        );
      }
      if (stateless.userId !== '*' && stateless.userId !== user.userId) {
        throw new FriendlyApiError(
          'Akses Ditolak: Token ini terikat eksklusif pada akun peserta lain dan tidak dapat dipindahtangankan.',
          403,
          false,
          'FORBIDDEN_403'
        );
      }
      const existingOrder = db.getTransaction(stateless.idTransaksi);
      if (
        existingOrder &&
        existingOrder.userId !== '*' &&
        existingOrder.userId !== user.userId
      ) {
        throw new FriendlyApiError(
          'Akses Ditolak: Token hadiah ini sudah diklaim pada akun peserta lain.',
          403,
          false,
          'FORBIDDEN_403'
        );
      }
      if (existingOrder && existingOrder.status === 'PAID') {
        if (existingOrder.userId === '*') {
          existingOrder.userId = user.userId;
          db.saveTransaction(existingOrder);
        }
        tx = existingOrder;
      } else {
        tx = db.saveTransaction({
          merchantOrderId: stateless.idTransaksi,
          userId: user.userId,
          packageSku: stateless.sku as CpnsPackageSku,
          packageName: stateless.packageName || 'Paket Try Out CPNS 2026',
          amount: stateless.amount,
          quotaTotal: stateless.quotaTotal || 1,
          quotaRemaining: existingOrder ? existingOrder.quotaRemaining : (stateless.quotaTotal || 1),
          status: 'PAID',
          token,
          paymentMethod: 'QRIS_BRI',
          paymentUrl: null,
          qrString: null,
          reference: stateless.idTransaksi,
          createdAt: stateless.paidAt,
          paidAt: stateless.paidAt,
        });
      }
    }
  }

  if (!tx) {
    throw new FriendlyApiError(
      'Token tidak ditemukan. Pastikan kode token benar atau selesaikan pembayaran terlebih dahulu.',
      404,
      false,
      'NOT_FOUND_404'
    );
  }

  if (db.isOrderRevoked(tx.merchantOrderId)) {
    throw new FriendlyApiError(
      'Token ini telah DIBATALKAN oleh Admin karena dana transfer tidak masuk ke BRImerchant.',
      403,
      false,
      'FORBIDDEN_403'
    );
  }

  if (tx.userId === '*') {
    tx = db.saveTransaction({
      ...tx,
      userId: user.userId,
    });
  } else if (tx.userId !== user.userId) {
    throw new FriendlyApiError(
      'Akses Ditolak: Token ini terikat eksklusif pada akun peserta lain dan tidak dapat dipindahtangankan.',
      403,
      false,
      'FORBIDDEN_403'
    );
  }

  if (tx.status !== 'PAID') {
    const qris = db.getQrisTransaction(tx.merchantOrderId);
    const startedAt =
      qris?.activation_started_at ??
      (qris?.status === 'MENUNGGU_AKTIVASI' || qris?.status === 'MENUNGGU_KONFIRMASI'
        ? Date.parse(qris.confirmed_at || qris.created_at)
        : null);
    if (startedAt && Number.isFinite(startedAt) && startedAt > 0) {
      const evalGate = evaluateHybridActivation({
        createdAtMs: startedAt,
        isAdminApproved: db.isOrderApproved(tx.merchantOrderId) || qris?.status === 'LUNAS',
        isRevoked: false,
      });
      if (evalGate.active) {
        const pkgSku: CpnsPackageSku = isValidCpnsPackageSku(tx.packageSku)
          ? tx.packageSku
          : 'CPNS_REGULER';
        tx = db.saveTransaction({
          ...tx,
          status: 'PAID',
          quotaRemaining: tx.quotaRemaining > 0 ? tx.quotaRemaining : CPNS_PACKAGES[pkgSku].quota,
          paidAt: tx.paidAt || new Date().toISOString(),
        });
        if (qris && qris.status !== 'LUNAS') {
          qris.status = 'LUNAS';
          qris.paid_at = qris.paid_at || new Date().toISOString();
          db.saveQrisTransaction(qris);
        }
      } else if (evalGate.status === 'MENUNGGU_AKTIVASI') {
        throw new FriendlyApiError(
          `Token sedang diverifikasi otomatis, aktif dalam ${evalGate.remainingSeconds} detik...`,
          409,
          true,
          'VALIDATION_400'
        );
      }
    }
    if (tx.status !== 'PAID') {
      throw new FriendlyApiError(
        'Transaksi untuk token ini belum aktif. Klik Konfirmasi ke WhatsApp Admin setelah transfer QRIS.',
        403,
        false,
        'FORBIDDEN_403'
      );
    }
  }

  if (tx.quotaRemaining <= 0) {
    throw new FriendlyApiError(
      'Kuota percobaan untuk token ini telah habis (0 tersisa). Silakan beli paket baru pada Langkah 2.',
      403,
      false,
      'QUOTA_EXHAUSTED'
    );
  }

  return { valid: true, transaction: tx };
}

export interface ClientExamQuestion {
  index: number;
  id: string;
  category: CpnsQuestion['category'];
  topic: string;
  question: string;
  figural?: CpnsQuestion['figural'];
  optionOrder: OptionLetter[];
  options: Array<{
    key: OptionLetter;
    text: string;
  }>;
}

export interface ClientExamReviewItem {
  index: number;
  id: string;
  category: CpnsQuestion['category'];
  topic: string;
  question: string;
  figural?: CpnsQuestion['figural'];
  optionOrder: OptionLetter[];
  options: Array<{
    displayKey: OptionLetter;
    originalKey: OptionLetter;
    text: string;
    score: number;
  }>;
  userPickedDisplayKey: OptionLetter | null;
  userPickedScore: number;
  bestDisplayKey: OptionLetter;
  explanation: string;
}

function buildClientQuestionsForSession(session: CpnsExamSessionRecord): ClientExamQuestion[] {
  const byId = new Map(CPNS_QUESTIONS.map((q) => [q.id, q]));
  return session.orderedQuestionIds.map((qId, idx) => {
    const q = byId.get(qId);
    if (!q) {
      throw new FriendlyApiError(`Soal ${qId} tidak ditemukan.`, 500, false, 'SERVER_CONFIG_ERROR');
    }
    const order = session.optionOrders[qId];
    const mappedOpts = applyOptionOrder(q, order);
    return {
      index: idx,
      id: q.id,
      category: q.category,
      topic: q.topic,
      question: q.question,
      figural: q.figural,
      optionOrder: order,
      options: mappedOpts.map((m) => ({
        key: m.displayKey,
        text: m.text,
      })),
    };
  });
}

function buildReviewItemsForSession(session: CpnsExamSessionRecord): ClientExamReviewItem[] {
  const byId = new Map(CPNS_QUESTIONS.map((q) => [q.id, q]));
  return session.orderedQuestionIds.map((qId, idx) => {
    const q = byId.get(qId)!;
    const order = session.optionOrders[qId];
    const mappedOpts = applyOptionOrder(q, order);
    const pickedOrig = session.answers[qId] ?? null;
    const pickedEntry = pickedOrig ? mappedOpts.find((m) => m.originalKey === pickedOrig) : null;
    const bestEntry =
      mappedOpts.find((m) => m.originalKey === q.bestOption) ?? mappedOpts[0];

    return {
      index: idx,
      id: q.id,
      category: q.category,
      topic: q.topic,
      question: q.question,
      figural: q.figural,
      optionOrder: order,
      options: mappedOpts,
      userPickedDisplayKey: pickedEntry?.displayKey ?? null,
      userPickedScore: pickedEntry?.score ?? 0,
      bestDisplayKey: bestEntry.displayKey,
      explanation: q.explanation,
    };
  });
}

export function startCpnsExamSession(
  user: CpnsUserRecord,
  input: DeterministicTokenContext & { token?: unknown; paktaAccepted?: unknown },
  db: CpnsDatabase = defaultCpnsDb,
  env: NodeJS.ProcessEnv = process.env
): {
  sessionId: string;
  startedAt: string;
  expiresAt: string;
  durationSeconds: number;
  quotaRemaining: number;
  quotaTotal: number;
  questions: ClientExamQuestion[];
} {
  if (input.paktaAccepted !== true) {
    throw new FriendlyApiError(
      'Anda wajib menyetujui Pakta Integritas & Tata Tertib Ujian terlebih dahulu sebelum memulai ujian.',
      400,
      false,
      'PAKTA_REQUIRED'
    );
  }

  const { transaction } = validateCpnsTokenForUser(user, input.token, db, env, input);

  // Atomic server-side quota deduction BEFORE returning questions
  transaction.quotaRemaining = Math.max(0, transaction.quotaRemaining - 1);
  db.saveTransaction(transaction);

  const plan = buildShuffledExamPlan(CPNS_QUESTIONS);
  const nowMs = Date.now();
  const startedAt = new Date(nowMs).toISOString();
  const expiresAt = new Date(nowMs + CPNS_EXAM_DURATION_SECONDS * 1000).toISOString();

  const session: CpnsExamSessionRecord = {
    sessionId: `EXM-${nowMs}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
    userId: user.userId,
    merchantOrderId: transaction.merchantOrderId,
    token: transaction.token!,
    paktaAcceptedAt: startedAt,
    startedAt,
    expiresAt,
    finishedAt: null,
    status: 'ACTIVE',
    tabViolations: 0,
    orderedQuestionIds: plan.orderedQuestionIds,
    optionOrders: plan.optionOrders,
    answers: {},
    resultSummary: null,
  };
  db.saveExamSession(session);

  return {
    sessionId: session.sessionId,
    startedAt,
    expiresAt,
    durationSeconds: CPNS_EXAM_DURATION_SECONDS,
    quotaRemaining: transaction.quotaRemaining,
    quotaTotal: transaction.quotaTotal,
    questions: buildClientQuestionsForSession(session),
  };
}

export function validateCpnsVipBypass(
  user: CpnsUserRecord,
  packageSkuInput: unknown,
  db: CpnsDatabase = defaultCpnsDb,
  env: NodeJS.ProcessEnv = process.env
): {
  valid: true;
  vipBypass: true;
  transaction: CpnsTransactionRecord;
} {
  const pkgSku: CpnsPackageSku = isValidCpnsPackageSku(packageSkuInput)
    ? packageSkuInput
    : 'CPNS_INTENSIF';
  const pkg = CPNS_PACKAGES[pkgSku];
  const nowMs = Date.now();
  const orderId = `CPNS-VIP-${nowMs}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
  const vipToken = `CPNS2026-VIP-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

  const tx = db.saveTransaction({
    merchantOrderId: orderId,
    userId: user.userId,
    packageSku: pkg.sku,
    packageName: `${pkg.name} (Mode VIP Admin)`,
    amount: 0,
    quotaTotal: pkg.quota,
    quotaRemaining: pkg.quota,
    status: 'PAID',
    token: vipToken,
    paymentMethod: 'ADMIN',
    paymentUrl: null,
    qrString: null,
    reference: `VIP-BYPASS-${nowMs}`,
    createdAt: new Date(nowMs).toISOString(),
    paidAt: new Date(nowMs).toISOString(),
  });
  void env;
  return { valid: true, vipBypass: true, transaction: tx };
}

export function startCpnsExamSessionVip(
  user: CpnsUserRecord,
  input: { packageSku?: unknown; paktaAccepted?: unknown },
  db: CpnsDatabase = defaultCpnsDb,
  env: NodeJS.ProcessEnv = process.env
): {
  sessionId: string;
  startedAt: string;
  expiresAt: string;
  durationSeconds: number;
  quotaRemaining: number;
  quotaTotal: number;
  questions: ClientExamQuestion[];
} {
  if (input.paktaAccepted !== true) {
    throw new FriendlyApiError(
      'Anda wajib menyetujui Pakta Integritas & Tata Tertib Ujian terlebih dahulu sebelum memulai ujian.',
      400,
      false,
      'PAKTA_REQUIRED'
    );
  }

  const { transaction } = validateCpnsVipBypass(user, input.packageSku, db, env);
  transaction.quotaRemaining = Math.max(0, transaction.quotaRemaining - 1);
  db.saveTransaction(transaction);

  const plan = buildShuffledExamPlan(CPNS_QUESTIONS);
  const nowMs = Date.now();
  const startedAt = new Date(nowMs).toISOString();
  const expiresAt = new Date(nowMs + CPNS_EXAM_DURATION_SECONDS * 1000).toISOString();

  const session: CpnsExamSessionRecord = {
    sessionId: `EXM-${nowMs}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
    userId: user.userId,
    merchantOrderId: transaction.merchantOrderId,
    token: transaction.token!,
    paktaAcceptedAt: startedAt,
    startedAt,
    expiresAt,
    finishedAt: null,
    status: 'ACTIVE',
    tabViolations: 0,
    orderedQuestionIds: plan.orderedQuestionIds,
    optionOrders: plan.optionOrders,
    answers: {},
    resultSummary: null,
  };
  db.saveExamSession(session);

  return {
    sessionId: session.sessionId,
    startedAt,
    expiresAt,
    durationSeconds: CPNS_EXAM_DURATION_SECONDS,
    quotaRemaining: transaction.quotaRemaining,
    quotaTotal: transaction.quotaTotal,
    questions: buildClientQuestionsForSession(session),
  };
}

function mapDisplayAnswersToOriginal(
  session: CpnsExamSessionRecord,
  displayAnswers: Record<string, unknown>
): void {
  const letters: readonly OptionLetter[] = ['A', 'B', 'C', 'D', 'E'];
  for (const [qId, rawDisplayKey] of Object.entries(displayAnswers)) {
    const order = session.optionOrders[qId];
    if (!order) continue;
    const idx = letters.indexOf(String(rawDisplayKey).toUpperCase() as OptionLetter);
    if (idx >= 0 && order[idx]) {
      session.answers[qId] = order[idx];
    }
  }
}

export function saveCpnsExamAnswer(
  user: CpnsUserRecord,
  sessionId: string,
  questionId: string,
  displayKey: unknown,
  db: CpnsDatabase = defaultCpnsDb
): { saved: boolean } {
  const session = db.getExamSession(sessionId);
  if (!session || session.userId !== user.userId) {
    throw new FriendlyApiError('Sesi ujian tidak ditemukan.', 404, false, 'NOT_FOUND_404');
  }
  if (session.status !== 'ACTIVE') {
    throw new FriendlyApiError('Sesi ujian sudah ditutup.', 400, false, 'SESSION_CLOSED');
  }
  mapDisplayAnswersToOriginal(session, { [questionId]: displayKey });
  db.saveExamSession(session);
  return { saved: true };
}

function mintSkbAccessForFinishedSkd(
  user: CpnsUserRecord,
  session: CpnsExamSessionRecord,
  summary: SkdExamScoreSummary,
  db: CpnsDatabase,
  env: NodeJS.ProcessEnv = process.env
): {
  skbToken: string;
  skbTokenProof: string;
  skbGraduationToken: string;
} {
  const jabatan = user.jabatan?.trim() || 'Analis Kebijakan Ahli Pertama';
  const jenjang = user.jenjang?.trim() || inferCustomJabatanKisiKisi(jabatan).jenjang;
  const skbToken = deriveDeterministicSkbAccessToken(
    {
      userId: user.userId,
      skdSessionId: session.sessionId,
      jabatan,
      jenjang,
    },
    env
  );
  const issuedAt = new Date().toISOString();
  db.saveSkbAccessToken({
    skbToken,
    userId: user.userId,
    namaPeserta: user.namaLengkap,
    jabatan,
    jenjang,
    targetSoal: 100,
    skdSessionId: session.sessionId,
    passedAll: summary.passedAll,
    issuedAt,
  });
  const skbTokenProof = issueSkbTokenProof(
    {
      skbToken,
      userId: user.userId,
      skdSessionId: session.sessionId,
      namaPeserta: user.namaLengkap,
      jabatan,
      jenjang,
      targetSoal: 100,
      passedAll: summary.passedAll,
      issuedAt,
    },
    env
  );
  const twk = summary.categories.find((c) => c.category === 'TWK')?.rawScore ?? 0;
  const tiu = summary.categories.find((c) => c.category === 'TIU')?.rawScore ?? 0;
  const tkp = summary.categories.find((c) => c.category === 'TKP')?.rawScore ?? 0;
  const skbGraduationToken = issueSkdGraduationJwtToken(
    {
      namaPeserta: user.namaLengkap,
      jabatan,
      targetSoal: 100,
      userId: user.userId,
      skdSessionId: session.sessionId,
      scores: { twk, tiu, tkp, total: summary.totalScore },
    },
    env
  );

  return { skbToken, skbTokenProof, skbGraduationToken };
}

export function recordCpnsViolation(
  user: CpnsUserRecord,
  sessionId: string,
  displayAnswers: Record<string, unknown> | undefined,
  db: CpnsDatabase = defaultCpnsDb,
  env: NodeJS.ProcessEnv = process.env,
  violationMeta?: { type?: unknown; detail?: unknown; timestamp?: unknown }
): {
  tabViolations: number;
  terminated: boolean;
  sessionId?: string;
  resultSummary?: SkdExamScoreSummary;
  reviewItems?: ClientExamReviewItem[];
  quotaRemaining?: number;
  skbToken?: string;
  skbTokenProof?: string;
  skbGraduationToken?: string;
} {
  const session = db.getExamSession(sessionId);
  if (!session || session.userId !== user.userId) {
    throw new FriendlyApiError('Sesi ujian tidak ditemukan.', 404, false, 'NOT_FOUND_404');
  }

  if (displayAnswers && typeof displayAnswers === 'object') {
    mapDisplayAnswersToOriginal(session, displayAnswers);
  }

  if (session.status !== 'ACTIVE') {
    const tx = db.getTransaction(session.merchantOrderId);
    const summary = session.resultSummary ?? evaluateSkdAnswers(CPNS_QUESTIONS, session.answers);
    const skbAccess = mintSkbAccessForFinishedSkd(user, session, summary, db, env);
    return {
      tabViolations: session.tabViolations,
      terminated: true,
      sessionId: session.sessionId,
      resultSummary: summary,
      reviewItems: buildReviewItemsForSession(session),
      quotaRemaining: tx?.quotaRemaining ?? 0,
      ...skbAccess,
    };
  }

  session.tabViolations += 1;
  if (violationMeta) {
    const logs = Array.isArray(session.violationLogs) ? [...session.violationLogs] : [];
    logs.push({
      type: String(violationMeta.type ?? 'TAB_SWITCH').trim() || 'TAB_SWITCH',
      detail: String(violationMeta.detail ?? 'Pelanggaran fokus ujian').trim() || 'Pelanggaran fokus ujian',
      timestamp: String(violationMeta.timestamp ?? new Date().toISOString()),
    });
    session.violationLogs = logs.slice(-20);
  }

  if (session.tabViolations >= 3) {
    const summary = evaluateSkdAnswers(CPNS_QUESTIONS, session.answers);
    session.status = 'TERMINATED_VIOLATION';
    session.finishedAt = new Date().toISOString();
    session.resultSummary = summary;
    db.saveExamSession(session);
    const tx = db.getTransaction(session.merchantOrderId);
    const skbAccess = mintSkbAccessForFinishedSkd(user, session, summary, db, env);
    return {
      tabViolations: session.tabViolations,
      terminated: true,
      sessionId: session.sessionId,
      resultSummary: summary,
      reviewItems: buildReviewItemsForSession(session),
      quotaRemaining: tx?.quotaRemaining ?? 0,
      ...skbAccess,
    };
  }

  db.saveExamSession(session);
  return {
    tabViolations: session.tabViolations,
    terminated: false,
  };
}

export function finishCpnsExamSession(
  user: CpnsUserRecord,
  sessionId: string,
  displayAnswers: Record<string, unknown> | undefined,
  db: CpnsDatabase = defaultCpnsDb,
  env: NodeJS.ProcessEnv = process.env
): {
  sessionId: string;
  status: CpnsExamSessionRecord['status'];
  finishedAt: string;
  tabViolations: number;
  resultSummary: SkdExamScoreSummary;
  reviewItems: ClientExamReviewItem[];
  quotaRemaining: number;
  skbToken: string;
  skbTokenProof: string;
  skbGraduationToken: string;
} {
  const session = db.getExamSession(sessionId);
  if (!session || session.userId !== user.userId) {
    throw new FriendlyApiError('Sesi ujian tidak ditemukan.', 404, false, 'NOT_FOUND_404');
  }

  if (session.status === 'ACTIVE') {
    if (displayAnswers && typeof displayAnswers === 'object') {
      mapDisplayAnswersToOriginal(session, displayAnswers);
    }
    session.status = 'COMPLETED';
    session.finishedAt = new Date().toISOString();
    session.resultSummary = evaluateSkdAnswers(CPNS_QUESTIONS, session.answers);
    db.saveExamSession(session);
  }

  const tx = db.getTransaction(session.merchantOrderId);
  const summary = session.resultSummary ?? evaluateSkdAnswers(CPNS_QUESTIONS, session.answers);
  const skbAccess = mintSkbAccessForFinishedSkd(user, session, summary, db, env);
  return {
    sessionId: session.sessionId,
    status: session.status,
    finishedAt: session.finishedAt || new Date().toISOString(),
    tabViolations: session.tabViolations,
    resultSummary: summary,
    reviewItems: buildReviewItemsForSession(session),
    quotaRemaining: tx?.quotaRemaining ?? 0,
    ...skbAccess,
  };
}

// ======================= ADMIN TOKEN GENERATOR (/admin-token) =======================

function hashAdminPassword(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 64).toString('hex');
}

export function getAdminAuthStatus(
  db: CpnsDatabase = defaultCpnsDb,
  env: NodeJS.ProcessEnv = process.env
): {
  mode: 'env_secret' | 'claimed_password' | 'needs_setup';
} {
  const envSecret = (env.AUTH_SESSION_SECRET || '').trim();
  if (envSecret.length >= 6) {
    return { mode: 'env_secret' };
  }
  const existing = db.getAdminCredential();
  if (existing) {
    return { mode: 'claimed_password' };
  }
  return { mode: 'needs_setup' };
}

export function setupInitialAdminPassword(
  passwordRaw: unknown,
  db: CpnsDatabase = defaultCpnsDb,
  env: NodeJS.ProcessEnv = process.env
): { adminToken: string } {
  const status = getAdminAuthStatus(db, env);
  if (status.mode !== 'needs_setup') {
    throw new FriendlyApiError(
      'Kata sandi Admin sudah ditetapkan. Silakan masuk menggunakan kata sandi terdaftar.',
      409,
      false,
      'VALIDATION_400'
    );
  }
  const password = String(passwordRaw ?? '').trim();
  if (password.length < 8) {
    throw new FriendlyApiError(
      'Kata sandi Admin awal minimal 8 karakter.',
      400,
      false,
      'VALIDATION_400'
    );
  }
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = hashAdminPassword(password, salt);
  db.setAdminCredential({ salt, hash, claimedAt: new Date().toISOString() });

  const adminToken = signToken(
    { role: 'super_admin', exp: Date.now() + 12 * 3600 * 1000 },
    'cpns_admin',
    env
  );
  return { adminToken };
}

export function loginAdminTokenConsole(
  passwordRaw: unknown,
  db: CpnsDatabase = defaultCpnsDb,
  env: NodeJS.ProcessEnv = process.env
): { adminToken: string } {
  const password = String(passwordRaw ?? '').trim();
  if (!password) {
    throw new FriendlyApiError('Kata sandi Admin wajib diisi.', 400, false, 'VALIDATION_400');
  }

  const envSecret = (env.AUTH_SESSION_SECRET || '').trim();
  if (envSecret.length >= 6) {
    const bufA = Buffer.from(password, 'utf8');
    const bufB = Buffer.from(envSecret, 'utf8');
    if (bufA.length !== bufB.length || !crypto.timingSafeEqual(bufA, bufB)) {
      throw new FriendlyApiError('Kata sandi Admin tidak sesuai.', 401, false, 'AUTH_401');
    }
    return {
      adminToken: signToken(
        { role: 'super_admin', exp: Date.now() + 12 * 3600 * 1000 },
        'cpns_admin',
        env
      ),
    };
  }

  const cred = db.getAdminCredential();
  if (!cred) {
    throw new FriendlyApiError(
      'Kata sandi Admin belum diatur. Tetapkan kata sandi awal terlebih dahulu.',
      401,
      false,
      'AUTH_401'
    );
  }

  const cand = Buffer.from(hashAdminPassword(password, cred.salt), 'hex');
  const stored = Buffer.from(cred.hash, 'hex');
  if (cand.length !== stored.length || !crypto.timingSafeEqual(cand, stored)) {
    throw new FriendlyApiError('Kata sandi Admin tidak sesuai.', 401, false, 'AUTH_401');
  }

  return {
    adminToken: signToken(
      { role: 'super_admin', exp: Date.now() + 12 * 3600 * 1000 },
      'cpns_admin',
      env
    ),
  };
}

export function verifyAdminBearer(
  authHeader: string | undefined,
  env: NodeJS.ProcessEnv = process.env
): void {
  const raw = String(authHeader ?? '').trim();
  const token = raw.toLowerCase().startsWith('bearer ') ? raw.slice(7).trim() : '';
  if (!token) {
    throw new FriendlyApiError('Otorisasi Admin diperlukan.', 401, false, 'AUTH_401');
  }
  const decoded = verifyToken<{ role?: string; exp?: number }>(token, 'cpns_admin', env);
  if (
    !decoded ||
    decoded.role !== 'super_admin' ||
    !decoded.exp ||
    Date.now() > decoded.exp
  ) {
    throw new FriendlyApiError('Sesi Admin telah berakhir. Silakan login kembali.', 401, false, 'AUTH_401');
  }
}

export function adminListRecords(db: CpnsDatabase = defaultCpnsDb) {
  const usersById = new Map(db.listUsers().map((u) => [u.userId, u]));
  const cpnsTransactions = db.listAllTransactions().map((tx) => ({
    ...tx,
    user: usersById.get(tx.userId) ?? null,
  }));
  const sipaduTokens = db.listSipaduAdminTokens();
  const qrisTransactions = db.listQrisTransactions();
  return { cpnsTransactions, sipaduTokens, qrisTransactions };
}

export function adminGenerateToken(
  input: {
    mode?: 'approve_cpns_order' | 'direct_cpns' | 'direct_sipadu';
    merchantOrderId?: unknown;
    email?: unknown;
    namaLengkap?: unknown;
    whatsapp?: unknown;
    schoolName?: unknown;
    cpnsSku?: unknown;
    sipaduSku?: unknown;
  },
  db: CpnsDatabase = defaultCpnsDb,
  env: NodeJS.ProcessEnv = process.env
): {
  tokenType: 'CPNS2026' | 'SIPADU';
  token: string;
  merchantOrderId: string;
  detail: string;
} {
  const mode = input.mode ?? 'approve_cpns_order';

  if (mode === 'approve_cpns_order') {
    const orderId = String(input.merchantOrderId ?? '').trim();
    const tx = db.getTransaction(orderId);
    if (!tx) {
      throw new FriendlyApiError(
        `Transaksi ${orderId} tidak ditemukan.`,
        404,
        false,
        'NOT_FOUND_404'
      );
    }
    tx.paymentMethod = tx.paymentMethod === 'MANUAL' ? 'MANUAL' : 'ADMIN';
    const updated = finalizePaidCpnsTransaction(tx, `ADMIN-${Date.now()}`, db);
    return {
      tokenType: 'CPNS2026',
      token: updated.token!,
      merchantOrderId: updated.merchantOrderId,
      detail: `${updated.packageName} (${updated.quotaRemaining}x percobaan) diaktifkan.`,
    };
  }

  if (mode === 'direct_cpns') {
    const pkgSku: CpnsPackageSku = isValidCpnsPackageSku(input.cpnsSku)
      ? input.cpnsSku
      : 'CPNS_REGULER';
    const pkg = CPNS_PACKAGES[pkgSku];
    const emailRaw = String(input.email ?? '').trim();
    const emailNorm = normalizeEmail(emailRaw);
    if (!isValidEmail(emailNorm)) {
      throw new FriendlyApiError('Email peserta wajib diisi untuk mengikat token CPNS.', 400, false, 'VALIDATION_400');
    }

    let user = db.getUserByEmailNorm(emailNorm);
    if (!user) {
      const namaLengkap = String(input.namaLengkap ?? '').trim();
      const waRaw = String(input.whatsapp ?? '').trim();
      const waNorm = normalizeWhatsapp(waRaw);
      if (namaLengkap.length < 3 || !isValidWhatsapp(waNorm)) {
        throw new FriendlyApiError(
          'Email peserta belum terdaftar. Lengkapi Nama Lengkap dan Nomor WhatsApp untuk mendaftarkan dan mengikat token.',
          400,
          false,
          'VALIDATION_400'
        );
      }
      user = db.saveUser({
        userId: `CPNSU-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
        namaLengkap,
        email: emailRaw,
        emailNorm,
        whatsapp: waRaw,
        whatsappNorm: waNorm,
        createdAt: new Date().toISOString(),
      });
    }

    const nowMs = Date.now();
    const merchantOrderId = `CPNS-ADM-${nowMs}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
    const token = generateUniqueAccessToken('CPNS2026', db);
    const tx: CpnsTransactionRecord = {
      merchantOrderId,
      userId: user.userId,
      packageSku: pkg.sku,
      packageName: pkg.name,
      amount: pkg.amount,
      quotaTotal: pkg.quota,
      quotaRemaining: pkg.quota,
      status: 'PAID',
      token,
      paymentMethod: 'ADMIN',
      paymentUrl: null,
      qrString: null,
      reference: `ADMIN-${nowMs}`,
      createdAt: new Date(nowMs).toISOString(),
      paidAt: new Date(nowMs).toISOString(),
    };
    db.saveTransaction(tx);
    return {
      tokenType: 'CPNS2026',
      token,
      merchantOrderId,
      detail: `Token ${token} terikat ke ${user.email} (${pkg.name} · ${pkg.quota}x percobaan).`,
    };
  }

  // direct_sipadu
  const sipaduSku: PaymentSku = isValidPaymentSku(input.sipaduSku)
    ? input.sipaduSku
    : 'TEACHER_YEARLY';
  const emailRaw = String(input.email ?? '').trim();
  if (!isValidEmail(normalizeEmail(emailRaw))) {
    throw new FriendlyApiError('Email penerima lisensi SIPADU wajib diisi.', 400, false, 'VALIDATION_400');
  }
  const targetName = String(input.namaLengkap ?? 'Pengguna SIPADU').trim() || 'Pengguna SIPADU';
  const schoolName = String(input.schoolName ?? 'Satuan Pendidikan').trim() || 'Satuan Pendidikan';
  const nowMs = Date.now();
  const merchantOrderId = `SIPADU-ADM-${nowMs}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
  const token = generateUniqueAccessToken('SIPADU', db);
  const pricing = SKU_PRICING[sipaduSku];

  const signingSecret = getPaymentTokenSecret(env) || getSigningSecret(env);
  const subscriptionExpiresAt = pricing.durationMs
    ? new Date(nowMs + pricing.durationMs).toISOString()
    : undefined;
  const receiptToken = issueReceiptToken(
    {
      merchantOrderId,
      sku: sipaduSku,
      documentId: `SUB-${sipaduSku}-${merchantOrderId}`,
      unlockedDocumentIds: [`SUB-${sipaduSku}-${merchantOrderId}`],
      amount: pricing.amount,
      reference: token,
      paidAt: new Date(nowMs).toISOString(),
      subscriptionExpiresAt,
    },
    signingSecret
  );

  const rec: SipaduAdminTokenRecord = {
    token,
    sku: sipaduSku,
    targetEmail: emailRaw,
    targetName,
    schoolName,
    merchantOrderId,
    status: 'ACTIVE',
    createdAt: new Date(nowMs).toISOString(),
    usedAt: null,
    receiptToken,
  };
  db.saveSipaduAdminToken(rec);

  return {
    tokenType: 'SIPADU',
    token,
    merchantOrderId,
    detail: `Token sekali pakai ${token} untuk ${pricing.label} (${emailRaw}).`,
  };
}

export function redeemSipaduAdminToken(
  tokenInput: unknown,
  db: CpnsDatabase = defaultCpnsDb,
  env: NodeJS.ProcessEnv = process.env,
  extraContext?: DeterministicTokenContext
): {
  valid: true;
  token: string;
  merchantOrderId: string;
  sku: PaymentSku;
  amount: number;
  targetEmail: string;
  targetName: string;
  schoolName: string;
  receiptToken: string;
} {
  const token = String(tokenInput ?? '').trim().toUpperCase();
  let rec = db.getSipaduAdminToken(token);

  if (rec && db.isOrderRevoked(rec.merchantOrderId)) {
    throw new FriendlyApiError(
      'Token SIPADU ini telah DIBATALKAN oleh Admin karena dana transfer tidak masuk ke BRImerchant.',
      403,
      false,
      'FORBIDDEN_403'
    );
  }

  const detOrder = verifyDeterministicOrderCandidates(token, extraContext, env);
  if (detOrder && detOrder.moduleType === 'SIPADU') {
    const gate = resolveHybridDeterministicGate(detOrder, token, db, env);
    if (gate.status === 'REVOKED') {
      throw new FriendlyApiError(
        'Token SIPADU ini telah DIBATALKAN oleh Admin karena dana transfer tidak masuk ke BRImerchant.',
        403,
        false,
        'FORBIDDEN_403'
      );
    }
    if (gate.status === 'PENDING') {
      throw new FriendlyApiError(
        'Silakan tekan tombol Konfirmasi ke WhatsApp Admin / Saya Sudah Transfer setelah melakukan transfer QRIS.',
        409,
        false,
        'TOKEN_EXHAUSTED'
      );
    }
    if (gate.status === 'MENUNGGU_AKTIVASI') {
      throw new FriendlyApiError(
        `Token sedang diverifikasi otomatis, aktif dalam ${gate.remainingSeconds} detik...`,
        409,
        true,
        'VALIDATION_400'
      );
    }

    const signingSecret = getPaymentTokenSecret(env) || getSigningSecret(env);
    const sku: PaymentSku = isValidPaymentSku(detOrder.sku) ? detOrder.sku : 'TIER_4K';
    const docId = detOrder.documentId || `DOC-${sku}`;
    const dur = SKU_PRICING[sku].durationMs;
    const paidIso = rec?.createdAt || new Date().toISOString();
    const subscriptionExpiresAt = dur ? new Date(Date.now() + dur).toISOString() : undefined;
    const receiptToken =
      rec?.receiptToken ||
      issueReceiptToken(
        {
          merchantOrderId: detOrder.orderId,
          sku,
          documentId: docId,
          unlockedDocumentIds: detOrder.unlockedDocumentIds || [docId],
          schoolKey: detOrder.schoolKey,
          amount: detOrder.amount || SKU_PRICING[sku].amount,
          reference: token,
          paidAt: paidIso,
          subscriptionExpiresAt,
        },
        signingSecret
      );
    rec = {
      token,
      sku,
      targetEmail: rec?.targetEmail || 'qris-buyer',
      targetName: rec?.targetName || 'Pembeli SIPADU',
      schoolName: detOrder.schoolKey || rec?.schoolName || detOrder.pkg || 'Satuan Pendidikan',
      merchantOrderId: detOrder.orderId,
      status: 'ACTIVE',
      createdAt: paidIso,
      usedAt: rec?.usedAt || null,
      receiptToken,
    };
  } else if (!rec || rec.status === 'PENDING') {
    const stateless = verifyStatelessActiveToken(token, env);
    if (stateless && stateless.tokenType === 'SIPADU' && isValidPaymentSku(stateless.sku)) {
      if (db.isOrderRevoked(stateless.idTransaksi)) {
        throw new FriendlyApiError(
          'Token SIPADU ini telah DIBATALKAN oleh Admin.',
          403,
          false,
          'FORBIDDEN_403'
        );
      }
      const localQris = db.getQrisTransaction(stateless.idTransaksi);
      if (localQris && localQris.status !== 'LUNAS') {
        throw new FriendlyApiError(
          'Transaksi untuk token ini belum disetujui (masih PENDING).',
          409,
          false,
          'TOKEN_EXHAUSTED'
        );
      }
      const signingSecret = getPaymentTokenSecret(env) || getSigningSecret(env);
      const requestedDoc =
        typeof extraContext?.documentId === 'string' && extraContext.documentId.trim()
          ? extraContext.documentId.trim()
          : '';
      const docId =
        stateless.documentId === 'GIFT_ANY' && requestedDoc
          ? requestedDoc
          : stateless.documentId || `DOC-${stateless.sku}`;
      const receiptToken = issueReceiptToken(
        {
          merchantOrderId: stateless.idTransaksi,
          sku: stateless.sku,
          documentId: docId,
          unlockedDocumentIds:
            stateless.documentId === 'GIFT_ANY' && requestedDoc
              ? [requestedDoc]
              : stateless.unlockedDocumentIds || [docId],
          schoolKey: String(extraContext?.schoolKey || stateless.schoolKey || '').trim() || undefined,
          amount: stateless.amount,
          reference: token,
          paidAt: stateless.paidAt,
          subscriptionExpiresAt: stateless.subscriptionExpiresAt,
        },
        signingSecret
      );
      rec = {
        token,
        sku: stateless.sku,
        targetEmail: 'qris-buyer',
        targetName: 'Pembeli SIPADU',
        schoolName: stateless.schoolKey || stateless.paketLabel || 'Satuan Pendidikan',
        merchantOrderId: stateless.idTransaksi,
        status: 'ACTIVE',
        createdAt: stateless.paidAt,
        usedAt: null,
        receiptToken,
      };
    } else if (rec && rec.status === 'PENDING') {
      const qris = db.getQrisTransaction(rec.merchantOrderId);
      const startedAt =
        qris?.activation_started_at ??
        (qris?.status === 'MENUNGGU_AKTIVASI' || qris?.status === 'MENUNGGU_KONFIRMASI'
          ? Date.parse(qris.confirmed_at || qris.created_at)
          : null);
      if (startedAt && Number.isFinite(startedAt) && startedAt > 0) {
        const evalGate = evaluateHybridActivation({
          createdAtMs: startedAt,
          isAdminApproved: db.isOrderApproved(rec.merchantOrderId) || qris?.status === 'LUNAS',
          isRevoked: false,
        });
        if (evalGate.active) {
          const signingSecret = getPaymentTokenSecret(env) || getSigningSecret(env);
          const sku = isValidPaymentSku(rec.sku) ? rec.sku : 'TIER_4K';
          const docId = qris?.documentId || `DOC-${sku}`;
          const dur = SKU_PRICING[sku].durationMs;
          const subscriptionExpiresAt = dur ? new Date(Date.now() + dur).toISOString() : undefined;
          const receiptToken =
            rec.receiptToken ||
            issueReceiptToken(
              {
                merchantOrderId: rec.merchantOrderId,
                sku,
                documentId: docId,
                unlockedDocumentIds: qris?.unlockedDocumentIds || [docId],
                schoolKey: qris?.schoolKey,
                amount: qris?.total_bayar || SKU_PRICING[sku].amount,
                reference: token,
                paidAt: new Date().toISOString(),
                subscriptionExpiresAt,
              },
              signingSecret
            );
          rec = db.saveSipaduAdminToken({
            ...rec,
            status: 'ACTIVE',
            receiptToken,
          });
          if (qris && qris.status !== 'LUNAS') {
            qris.status = 'LUNAS';
            qris.paid_at = qris.paid_at || new Date().toISOString();
            qris.receipt_token = receiptToken;
            db.saveQrisTransaction(qris);
          }
        } else if (evalGate.status === 'MENUNGGU_AKTIVASI') {
          throw new FriendlyApiError(
            `Token sedang diverifikasi otomatis, aktif dalam ${evalGate.remainingSeconds} detik...`,
            409,
            true,
            'VALIDATION_400'
          );
        }
      }
    }
  }

  if (!rec) {
    throw new FriendlyApiError('Token SIPADU tidak ditemukan.', 404, false, 'NOT_FOUND_404');
  }
  if (db.isOrderRevoked(rec.merchantOrderId) || rec.status === 'REVOKED') {
    throw new FriendlyApiError(
      'Token SIPADU ini telah DIBATALKAN oleh Admin karena dana transfer tidak masuk ke BRImerchant.',
      403,
      false,
      'FORBIDDEN_403'
    );
  }
  if (!detOrder && rec.status !== 'ACTIVE') {
    throw new FriendlyApiError(
      rec.status === 'PENDING'
        ? 'Token SIPADU masih menunggu verifikasi pembayaran. Klik Konfirmasi ke WhatsApp Admin setelah transfer QRIS.'
        : 'Token SIPADU ini sudah pernah digunakan atau dibatalkan.',
      409,
      false,
      'TOKEN_EXHAUSTED'
    );
  }
  const isGiftToken = rec.merchantOrderId.startsWith('GIFT-SIPADU-');
  const resolvedDocId =
    isGiftToken && typeof extraContext?.documentId === 'string' && extraContext.documentId.trim()
      ? extraContext.documentId.trim()
      : undefined;
  const resolvedReceiptToken =
    resolvedDocId
      ? issueReceiptToken(
          {
            merchantOrderId: rec.merchantOrderId,
            sku: rec.sku,
            documentId: resolvedDocId,
            unlockedDocumentIds: [resolvedDocId],
            schoolKey:
              typeof extraContext?.schoolKey === 'string'
                ? extraContext.schoolKey.trim() || undefined
                : undefined,
            amount: SKU_PRICING[rec.sku].amount,
            reference: rec.token,
            paidAt: rec.createdAt || new Date().toISOString(),
            subscriptionExpiresAt: SKU_PRICING[rec.sku].durationMs
              ? new Date(Date.now() + SKU_PRICING[rec.sku].durationMs!).toISOString()
              : undefined,
          },
          getPaymentTokenSecret(env) || getSigningSecret(env)
        )
      : rec.receiptToken || rec.token;

  rec.status = detOrder || isGiftToken ? 'ACTIVE' : 'USED';
  rec.usedAt = new Date().toISOString();
  db.saveSipaduAdminToken(rec);

  return {
    valid: true,
    token: rec.token,
    merchantOrderId: rec.merchantOrderId,
    sku: rec.sku,
    amount: SKU_PRICING[rec.sku].amount,
    targetEmail: rec.targetEmail,
    targetName: rec.targetName,
    schoolName: rec.schoolName,
    receiptToken: resolvedReceiptToken,
  };
}

export interface HybridVerifyTokenResult {
  found: boolean;
  valid: boolean;
  active: boolean;
  status: 'ACTIVE' | 'PAID' | 'MENUNGGU_AKTIVASI' | 'REVOKED' | 'PENDING' | 'USED' | 'NOT_FOUND';
  remainingSeconds: number;
  createdAt?: number | null;
  autoApproved: boolean;
  revoked: boolean;
  token?: string | null;
  tokenType?: 'CPNS2026' | 'SIPADU';
  merchantOrderId?: string;
  sku?: string;
  packageName?: string;
  schoolName?: string;
  amount?: number;
  receiptToken?: string | null;
  quotaRemaining?: number;
  quotaTotal?: number;
  paidAt?: string | null;
  usedAt?: string | null;
  message: string;
}

export async function verifyHybridTokenAsync(
  input: DeterministicTokenContext & { token?: unknown },
  db: CpnsDatabase = defaultCpnsDb,
  env: NodeJS.ProcessEnv = process.env
): Promise<HybridVerifyTokenResult> {
  const rawToken = String(input.token ?? '').trim().toUpperCase();
  if (!rawToken) {
    return {
      found: false,
      valid: false,
      active: false,
      status: 'NOT_FOUND',
      remainingSeconds: 0,
      autoApproved: false,
      revoked: false,
      message: 'Masukkan kode token untuk memeriksa status.',
    };
  }

  // Hydrate KV for explicit orderId & candidates before checking
  const idsToHydrate = new Set<string>();
  const directOrderId = String(input.orderId ?? input.id_transaksi ?? input.merchantOrderId ?? '').trim();
  if (directOrderId) idsToHydrate.add(directOrderId);
  if (input.p && input.s) {
    const signed = verifyStatelessOrderLink(input.p, input.s, env);
    if (signed?.orderId) idsToHydrate.add(signed.orderId);
  }
  if (Array.isArray(input.candidates)) {
    for (const c of input.candidates) {
      if (!c || typeof c !== 'object') continue;
      const cand = c as DeterministicTokenContext;
      const cid = String(cand.orderId ?? cand.id_transaksi ?? cand.merchantOrderId ?? '').trim();
      if (cid) idsToHydrate.add(cid);
      if (cand.p && cand.s) {
        const sCand = verifyStatelessOrderLink(cand.p, cand.s, env);
        if (sCand?.orderId) idsToHydrate.add(sCand.orderId);
      }
    }
  }

  const localCpns = db.getTransactionByToken(rawToken);
  const localSipadu = db.getSipaduAdminToken(rawToken);
  if (localCpns?.merchantOrderId) idsToHydrate.add(localCpns.merchantOrderId);
  if (localSipadu?.merchantOrderId) idsToHydrate.add(localSipadu.merchantOrderId);

  for (const oid of idsToHydrate) {
    await hydrateOrderStateFromKv(oid, db, env);
  }

  const det = verifyDeterministicOrderCandidates(rawToken, input, env);
  if (det) {
    await hydrateOrderStateFromKv(det.orderId, db, env);
    const gate = resolveHybridDeterministicGate(det, rawToken, db, env);

    if (gate.status === 'REVOKED') {
      return {
        found: true,
        valid: false,
        active: false,
        status: 'REVOKED',
        remainingSeconds: 0,
        createdAt: gate.createdAtMs,
        autoApproved: false,
        revoked: true,
        token: rawToken,
        tokenType: det.moduleType === 'CPNS' ? 'CPNS2026' : 'SIPADU',
        merchantOrderId: det.orderId,
        sku: det.sku,
        packageName: det.pkg,
        schoolName: det.schoolKey || det.pkg,
        amount: det.amount,
        message: 'Token ini telah DIBATALKAN oleh Admin karena dana transfer tidak masuk ke BRImerchant.',
      };
    }

    if (gate.status === 'PENDING') {
      return {
        found: true,
        valid: false,
        active: false,
        status: 'PENDING',
        remainingSeconds: Math.ceil(AUTO_APPROVE_WAIT_MS / 1000),
        createdAt: gate.createdAtMs,
        autoApproved: false,
        revoked: false,
        token: rawToken,
        tokenType: det.moduleType === 'CPNS' ? 'CPNS2026' : 'SIPADU',
        merchantOrderId: det.orderId,
        sku: det.sku,
        packageName: det.pkg,
        schoolName: det.schoolKey || det.pkg,
        amount: det.amount,
        message: 'Pembayaran masih berstatus PENDING. Klik Konfirmasi ke WhatsApp Admin setelah transfer QRIS.',
      };
    }

    if (gate.status === 'MENUNGGU_AKTIVASI') {
      return {
        found: true,
        valid: false,
        active: false,
        status: 'MENUNGGU_AKTIVASI',
        remainingSeconds: gate.remainingSeconds,
        createdAt: gate.createdAtMs,
        autoApproved: false,
        revoked: false,
        token: rawToken,
        tokenType: det.moduleType === 'CPNS' ? 'CPNS2026' : 'SIPADU',
        merchantOrderId: det.orderId,
        sku: det.sku,
        packageName: det.pkg,
        schoolName: det.schoolKey || det.pkg,
        amount: det.amount,
        message: `Token sedang diverifikasi otomatis, aktif dalam ${gate.remainingSeconds} detik...`,
      };
    }

    // ACTIVE! Finalize CPNS quota / SIPADU receiptToken deterministically (never expires)
    if (det.moduleType === 'CPNS') {
      const existingCpns = db.getTransaction(det.orderId);
      const pkgSku: CpnsPackageSku = isValidCpnsPackageSku(det.sku) ? det.sku : 'CPNS_REGULER';
      const pkg = CPNS_PACKAGES[pkgSku];
      return {
        found: true,
        valid: true,
        active: true,
        status: 'ACTIVE',
        remainingSeconds: 0,
        createdAt: gate.createdAtMs,
        autoApproved: gate.autoApproved,
        revoked: false,
        token: rawToken,
        tokenType: 'CPNS2026',
        merchantOrderId: det.orderId,
        sku: pkg.sku,
        packageName: det.pkg,
        amount: det.amount || pkg.amount,
        quotaRemaining: existingCpns ? existingCpns.quotaRemaining : pkg.quota,
        quotaTotal: pkg.quota,
        paidAt: existingCpns?.paidAt || new Date().toISOString(),
        message: gate.autoApproved
          ? 'Token CPNS AKTIF otomatis dan berlaku selamanya sesuai sisa kuota.'
          : 'Token CPNS AKTIF dan disetujui Admin.',
      };
    }

    const sku: PaymentSku = isValidPaymentSku(det.sku) ? det.sku : 'TIER_4K';
    const docId = det.documentId || `DOC-${sku}`;
    const existingSipadu = db.getSipaduAdminToken(rawToken);
    const signingSecret = getPaymentTokenSecret(env) || getSigningSecret(env);
    const dur = SKU_PRICING[sku].durationMs;
    const paidIso = existingSipadu?.createdAt || new Date().toISOString();
    const subscriptionExpiresAt = dur ? new Date(Date.now() + dur).toISOString() : undefined;
    const receiptToken =
      existingSipadu?.receiptToken ||
      issueReceiptToken(
        {
          merchantOrderId: det.orderId,
          sku,
          documentId: docId,
          unlockedDocumentIds: det.unlockedDocumentIds || [docId],
          schoolKey: det.schoolKey,
          amount: det.amount || SKU_PRICING[sku].amount,
          reference: rawToken,
          paidAt: paidIso,
          subscriptionExpiresAt,
        },
        signingSecret
      );
    db.saveSipaduAdminToken({
      token: rawToken,
      sku,
      targetEmail: existingSipadu?.targetEmail || 'qris-buyer',
      targetName: existingSipadu?.targetName || 'Pembeli SIPADU',
      schoolName: det.schoolKey || det.pkg || 'Satuan Pendidikan',
      merchantOrderId: det.orderId,
      status: 'ACTIVE',
      createdAt: paidIso,
      usedAt: existingSipadu?.usedAt || null,
      receiptToken,
    });
    return {
      found: true,
      valid: true,
      active: true,
      status: 'ACTIVE',
      remainingSeconds: 0,
      createdAt: gate.createdAtMs,
      autoApproved: gate.autoApproved,
      revoked: false,
      token: rawToken,
      tokenType: 'SIPADU',
      merchantOrderId: det.orderId,
      sku,
      packageName: det.pkg,
      schoolName: det.schoolKey || det.pkg,
      amount: det.amount || SKU_PRICING[sku].amount,
      receiptToken,
      paidAt: paidIso,
      message: gate.autoApproved
        ? 'Token SIPADU AKTIF otomatis setelah verifikasi 30 detik.'
        : 'Token SIPADU AKTIF dan disetujui Admin.',
    };
  }

  // Fallback to local DB / KV records by token string
  const cpnsTx = db.getTransactionByToken(rawToken);
  if (cpnsTx) {
    await hydrateOrderStateFromKv(cpnsTx.merchantOrderId, db, env);
    if (db.isOrderRevoked(cpnsTx.merchantOrderId)) {
      return {
        found: true,
        valid: false,
        active: false,
        status: 'REVOKED',
        remainingSeconds: 0,
        autoApproved: false,
        revoked: true,
        token: cpnsTx.token,
        tokenType: 'CPNS2026',
        merchantOrderId: cpnsTx.merchantOrderId,
        packageName: cpnsTx.packageName,
        amount: cpnsTx.amount,
        message: 'Token ini telah DIBATALKAN oleh Admin.',
      };
    }
    const qris = db.getQrisTransaction(cpnsTx.merchantOrderId);
    const startedAt =
      qris?.activation_started_at ??
      (qris?.status === 'MENUNGGU_AKTIVASI' || qris?.status === 'MENUNGGU_KONFIRMASI'
        ? Date.parse(qris.confirmed_at || qris.created_at)
        : null);
    const isApproved = db.isOrderApproved(cpnsTx.merchantOrderId) || cpnsTx.status === 'PAID' || qris?.status === 'LUNAS';
    if (!isApproved && startedAt) {
      const ev = evaluateHybridActivation({
        createdAtMs: startedAt,
        isAdminApproved: false,
        isRevoked: false,
      });
      if (ev.status === 'MENUNGGU_AKTIVASI') {
        return {
          found: true,
          valid: false,
          active: false,
          status: 'MENUNGGU_AKTIVASI',
          remainingSeconds: ev.remainingSeconds,
          createdAt: startedAt,
          autoApproved: false,
          revoked: false,
          token: cpnsTx.token,
          tokenType: 'CPNS2026',
          merchantOrderId: cpnsTx.merchantOrderId,
          packageName: cpnsTx.packageName,
          amount: cpnsTx.amount,
          message: `Token sedang diverifikasi otomatis, aktif dalam ${ev.remainingSeconds} detik...`,
        };
      }
      if (ev.active && ev.autoApproved) {
        const pkgSku: CpnsPackageSku = isValidCpnsPackageSku(cpnsTx.packageSku)
          ? cpnsTx.packageSku
          : 'CPNS_REGULER';
        const updatedCpns = db.saveTransaction({
          ...cpnsTx,
          status: 'PAID',
          quotaRemaining: cpnsTx.quotaRemaining > 0 ? cpnsTx.quotaRemaining : CPNS_PACKAGES[pkgSku].quota,
          paidAt: cpnsTx.paidAt || new Date().toISOString(),
        });
        return {
          found: true,
          valid: true,
          active: true,
          status: 'ACTIVE',
          remainingSeconds: 0,
          createdAt: startedAt,
          autoApproved: true,
          revoked: false,
          token: updatedCpns.token,
          tokenType: 'CPNS2026',
          merchantOrderId: updatedCpns.merchantOrderId,
          packageName: updatedCpns.packageName,
          amount: updatedCpns.amount,
          quotaRemaining: updatedCpns.quotaRemaining,
          quotaTotal: updatedCpns.quotaTotal,
          paidAt: updatedCpns.paidAt,
          message: 'Token CPNS AKTIF otomatis setelah verifikasi 30 detik.',
        };
      }
    }
    return {
      found: true,
      valid: isApproved,
      active: isApproved,
      status: isApproved ? 'ACTIVE' : 'PENDING',
      remainingSeconds: 0,
      autoApproved: false,
      revoked: false,
      token: cpnsTx.token,
      tokenType: 'CPNS2026',
      merchantOrderId: cpnsTx.merchantOrderId,
      packageName: cpnsTx.packageName,
      amount: cpnsTx.amount,
      quotaRemaining: cpnsTx.quotaRemaining,
      quotaTotal: cpnsTx.quotaTotal,
      paidAt: cpnsTx.paidAt,
      message: isApproved ? 'Token CPNS AKTIF.' : 'Token CPNS masih menunggu konfirmasi pembayaran.',
    };
  }

  const sipaduTok = db.getSipaduAdminToken(rawToken);
  if (sipaduTok) {
    await hydrateOrderStateFromKv(sipaduTok.merchantOrderId, db, env);
    if (db.isOrderRevoked(sipaduTok.merchantOrderId) || sipaduTok.status === 'REVOKED') {
      return {
        found: true,
        valid: false,
        active: false,
        status: 'REVOKED',
        remainingSeconds: 0,
        autoApproved: false,
        revoked: true,
        token: sipaduTok.token,
        tokenType: 'SIPADU',
        merchantOrderId: sipaduTok.merchantOrderId,
        sku: sipaduTok.sku,
        schoolName: sipaduTok.schoolName,
        message: 'Token SIPADU ini telah DIBATALKAN oleh Admin.',
      };
    }
    const qris = db.getQrisTransaction(sipaduTok.merchantOrderId);
    const isApproved =
      db.isOrderApproved(sipaduTok.merchantOrderId) ||
      sipaduTok.status === 'ACTIVE' ||
      qris?.status === 'LUNAS';
    const startedAt =
      qris?.activation_started_at ??
      (qris?.status === 'MENUNGGU_AKTIVASI' || qris?.status === 'MENUNGGU_KONFIRMASI'
        ? Date.parse(qris.confirmed_at || qris.created_at)
        : null);
    if (!isApproved && sipaduTok.status === 'PENDING' && startedAt) {
      const ev = evaluateHybridActivation({
        createdAtMs: startedAt,
        isAdminApproved: false,
        isRevoked: false,
      });
      if (ev.status === 'MENUNGGU_AKTIVASI') {
        return {
          found: true,
          valid: false,
          active: false,
          status: 'MENUNGGU_AKTIVASI',
          remainingSeconds: ev.remainingSeconds,
          createdAt: startedAt,
          autoApproved: false,
          revoked: false,
          token: sipaduTok.token,
          tokenType: 'SIPADU',
          merchantOrderId: sipaduTok.merchantOrderId,
          sku: sipaduTok.sku,
          schoolName: sipaduTok.schoolName,
          message: `Token sedang diverifikasi otomatis, aktif dalam ${ev.remainingSeconds} detik...`,
        };
      }
      if (ev.active && ev.autoApproved) {
        const signingSecret = getPaymentTokenSecret(env) || getSigningSecret(env);
        const sku = isValidPaymentSku(sipaduTok.sku) ? sipaduTok.sku : 'TIER_4K';
        const docId = qris?.documentId || `DOC-${sku}`;
        const dur = SKU_PRICING[sku].durationMs;
        const receiptToken =
          sipaduTok.receiptToken ||
          issueReceiptToken(
            {
              merchantOrderId: sipaduTok.merchantOrderId,
              sku,
              documentId: docId,
              unlockedDocumentIds: qris?.unlockedDocumentIds || [docId],
              schoolKey: qris?.schoolKey,
              amount: qris?.total_bayar || SKU_PRICING[sku].amount,
              reference: sipaduTok.token,
              paidAt: new Date().toISOString(),
              subscriptionExpiresAt: dur ? new Date(Date.now() + dur).toISOString() : undefined,
            },
            signingSecret
          );
        const updatedTok = db.saveSipaduAdminToken({
          ...sipaduTok,
          status: 'ACTIVE',
          receiptToken,
        });
        return {
          found: true,
          valid: true,
          active: true,
          status: 'ACTIVE',
          remainingSeconds: 0,
          createdAt: startedAt,
          autoApproved: true,
          revoked: false,
          token: updatedTok.token,
          tokenType: 'SIPADU',
          merchantOrderId: updatedTok.merchantOrderId,
          sku: updatedTok.sku,
          schoolName: updatedTok.schoolName,
          receiptToken: updatedTok.receiptToken,
          paidAt: updatedTok.createdAt,
          message: 'Token SIPADU AKTIF otomatis setelah verifikasi 30 detik.',
        };
      }
    }
    const isUsable = sipaduTok.status === 'ACTIVE' || isApproved;
    return {
      found: true,
      valid: isUsable,
      active: isUsable,
      status: sipaduTok.status,
      remainingSeconds: 0,
      autoApproved: false,
      revoked: false,
      token: sipaduTok.token,
      tokenType: 'SIPADU',
      merchantOrderId: sipaduTok.merchantOrderId,
      sku: sipaduTok.sku,
      schoolName: sipaduTok.schoolName,
      receiptToken: sipaduTok.receiptToken,
      paidAt: sipaduTok.createdAt,
      usedAt: sipaduTok.usedAt,
      message: isUsable ? 'Token SIPADU AKTIF.' : `Status token: ${sipaduTok.status}`,
    };
  }

  const kvSipadu = (await kvGetJson(`sipadu_tok:${rawToken}`, env)) as SipaduAdminTokenRecord | null;
  if (kvSipadu) {
    await hydrateOrderStateFromKv(kvSipadu.merchantOrderId, db, env);
    if (db.isOrderRevoked(kvSipadu.merchantOrderId)) {
      return {
        found: true,
        valid: false,
        active: false,
        status: 'REVOKED',
        remainingSeconds: 0,
        autoApproved: false,
        revoked: true,
        token: kvSipadu.token,
        tokenType: 'SIPADU',
        merchantOrderId: kvSipadu.merchantOrderId,
        sku: kvSipadu.sku,
        schoolName: kvSipadu.schoolName,
        message: 'Token SIPADU ini telah DIBATALKAN oleh Admin.',
      };
    }
    return {
      found: true,
      valid: kvSipadu.status === 'ACTIVE',
      active: kvSipadu.status === 'ACTIVE',
      status: kvSipadu.status,
      remainingSeconds: 0,
      autoApproved: false,
      revoked: false,
      token: kvSipadu.token,
      tokenType: 'SIPADU',
      merchantOrderId: kvSipadu.merchantOrderId,
      sku: kvSipadu.sku,
      schoolName: kvSipadu.schoolName,
      receiptToken: kvSipadu.receiptToken,
      paidAt: kvSipadu.createdAt,
      usedAt: kvSipadu.usedAt,
      message: kvSipadu.status === 'ACTIVE' ? 'Token SIPADU AKTIF.' : `Status token: ${kvSipadu.status}`,
    };
  }

  const stateless = verifyStatelessActiveToken(rawToken, env);
  if (stateless) {
    await hydrateOrderStateFromKv(stateless.idTransaksi, db, env);
    if (db.isOrderRevoked(stateless.idTransaksi)) {
      return {
        found: true,
        valid: false,
        active: false,
        status: 'REVOKED',
        remainingSeconds: 0,
        autoApproved: false,
        revoked: true,
        token: stateless.token,
        tokenType: stateless.tokenType === 'CPNS2026' ? 'CPNS2026' : 'SIPADU',
        merchantOrderId: stateless.idTransaksi,
        message: 'Token ini telah DIBATALKAN oleh Admin.',
      };
    }
    if (stateless.tokenType === 'CPNS2026') {
      return {
        found: true,
        valid: true,
        active: true,
        status: 'ACTIVE',
        remainingSeconds: 0,
        autoApproved: false,
        revoked: false,
        token: stateless.token,
        tokenType: 'CPNS2026',
        merchantOrderId: stateless.idTransaksi,
        packageName: stateless.packageName,
        amount: stateless.amount,
        quotaRemaining: stateless.quotaTotal,
        quotaTotal: stateless.quotaTotal,
        paidAt: stateless.paidAt,
        message: 'Token CPNS AKTIF.',
      };
    }
    return {
      found: true,
      valid: true,
      active: true,
      status: 'ACTIVE',
      remainingSeconds: 0,
      autoApproved: false,
      revoked: false,
      token: stateless.token,
      tokenType: 'SIPADU',
      merchantOrderId: stateless.idTransaksi,
      sku: stateless.sku,
      schoolName: stateless.schoolKey || stateless.paketLabel,
      paidAt: stateless.paidAt,
      message: 'Token SIPADU AKTIF.',
    };
  }

  return {
    found: false,
    valid: false,
    active: false,
    status: 'NOT_FOUND',
    remainingSeconds: 0,
    autoApproved: false,
    revoked: false,
    message: 'Kode token CPNS2026 / SIPADU tidak ditemukan pada sistem.',
  };
}
