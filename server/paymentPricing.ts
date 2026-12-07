import crypto from 'node:crypto';
import type { LockedFieldsSnapshot, TeacherType } from '../src/types/schoolAdmin.ts';
import { FriendlyApiError } from '../src/utils/apiClient.ts';

export type PaymentSku =
  | 'TIER_2K'
  | 'TIER_3K'
  | 'TIER_4K'
  | 'TIER_8K'
  | 'TIER_15K'
  | 'TIER_35K'
  | 'TIER_100K'
  | 'BUNDLE_MAPEL_TEACHER'
  | 'TEACHER_YEARLY'
  | 'BUNDLE_KEPSEK'
  | 'SCHOOL_ALL_IN_ONE';

export const SKU_PRICING: Record<
  PaymentSku,
  { amount: number; label: string; durationMs?: number; isLicense?: boolean }
> = {
  TIER_2K: { amount: 2000, label: 'Capaian Pembelajaran (CP) Satuan' },
  TIER_3K: { amount: 3000, label: 'Dokumen Guru Ringan (TP / Prota / Promes / Absensi & Nilai)' },
  TIER_4K: { amount: 4000, label: 'Alur Tujuan Pembelajaran (ATP) / Silabus Satuan' },
  TIER_8K: { amount: 8000, label: 'Dokumen Guru Menengah (KKTP / Jurnal / Analisis / Wali Kelas & BK)' },
  TIER_15K: { amount: 15000, label: 'Dokumen Guru Lengkap (Modul Ajar/RPP / Paket Soal)' },
  TIER_35K: { amount: 35000, label: 'Dokumen Manajerial Kepala Sekolah/Madrasah' },
  TIER_100K: { amount: 100000, label: 'Dokumen Strategis & Akreditasi Kepala Sekolah/Madrasah' },
  BUNDLE_MAPEL_TEACHER: {
    amount: 60000,
    label: 'Paket Guru 1 Mapel Lengkap (13 Dokumen · Kunci Anti-Transfer)',
    isLicense: true,
  },
  TEACHER_YEARLY: {
    amount: 150000,
    label: 'Paket Guru Tahunan (Semua Dokumen Guru / 365 Hari · Kunci Anti-Transfer)',
    durationMs: 365 * 24 * 60 * 60 * 1000,
    isLicense: true,
  },
  BUNDLE_KEPSEK: {
    amount: 170000,
    label: 'Paket Bundling Kepala Sekolah (9 Dokumen / 365 Hari · Kunci Anti-Transfer)',
    durationMs: 365 * 24 * 60 * 60 * 1000,
    isLicense: true,
  },
  SCHOOL_ALL_IN_ONE: {
    amount: 2000000,
    label: 'Paket Satu Sekolah / Madrasah All-in-One (1 Tahun · Kunci Anti-Transfer)',
    durationMs: 365 * 24 * 60 * 60 * 1000,
    isLicense: true,
  },
};

export const QRIS_FIXED_AMOUNT = 15000;
export const SUBSCRIPTION_DURATION_MS = 365 * 24 * 60 * 60 * 1000;

export type PaymentOrderStatus = 'PENDING' | 'PAID' | 'FAILED' | 'EXPIRED';

export interface ReceiptStatusResult {
  merchantOrderId: string;
  sku?: PaymentSku;
  documentId?: string;
  unlockedDocumentIds?: string[];
  schoolKey?: string;
  lockedFieldsSnapshot?: LockedFieldsSnapshot;
  amount: number;
  status: PaymentOrderStatus;
  statusCode: string;
  paidAt?: string;
  subscriptionExpiresAt?: string;
  reference?: string;
  receiptToken?: string;
  statusMessage?: string;
}

const EPHEMERAL_FALLBACK_SECRET = crypto.randomBytes(32).toString('hex');

export function isValidPaymentSku(raw: unknown): raw is PaymentSku {
  return typeof raw === 'string' && raw in SKU_PRICING;
}

export function isLicensePackageSku(sku: PaymentSku): boolean {
  return Boolean(SKU_PRICING[sku].isLicense);
}

export function isSubscriptionPaymentSku(sku: PaymentSku): boolean {
  return Boolean(SKU_PRICING[sku].durationMs);
}

export function getPaymentTokenSecret(env: NodeJS.ProcessEnv = process.env): string {
  const configured = (
    env.PAYMENT_TOKEN_SECRET ||
    env.AUTH_SESSION_SECRET ||
    env.GEMINI_API_KEY ||
    ''
  ).trim();
  return configured || EPHEMERAL_FALLBACK_SECRET;
}

function sanitizeShortText(value: unknown, fallback = '', maxLen = 120): string {
  if (typeof value !== 'string') return fallback;
  return value.replace(/[\r\n\t]+/g, ' ').trim().slice(0, maxLen) || fallback;
}

export function sanitizeLockedFieldsSnapshot(raw: unknown): LockedFieldsSnapshot | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const obj = raw as Record<string, unknown>;
  const teacherTypeRaw = sanitizeShortText(obj.teacherType, '', 24);
  const teacherType: TeacherType | undefined =
    teacherTypeRaw === 'wali_kelas' || teacherTypeRaw === 'bidang_studi'
      ? teacherTypeRaw
      : undefined;

  const cleaned: LockedFieldsSnapshot = {
    schoolName: sanitizeShortText(obj.schoolName, '', 120) || undefined,
    npsn: sanitizeShortText(obj.npsn, '', 20) || undefined,
    namaKepalaSekolah: sanitizeShortText(obj.namaKepalaSekolah, '', 100) || undefined,
    namaGuru: sanitizeShortText(obj.namaGuru, '', 100) || undefined,
    teacherType,
    mataPelajaran: sanitizeShortText(obj.mataPelajaran, '', 100) || undefined,
    tahunAjaran: sanitizeShortText(obj.tahunAjaran, '', 40) || undefined,
  };

  const hasAny = Object.values(cleaned).some((v) => v !== undefined);
  return hasAny ? cleaned : undefined;
}

export function computeSubscriptionExpiryIso(sku: PaymentSku, paidAtMs: number): string | undefined {
  const durationMs = SKU_PRICING[sku].durationMs;
  if (!durationMs) return undefined;
  return new Date(paidAtMs + durationMs).toISOString();
}

export function safeEqualStrings(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function signPayload(payload: object, secret: string): string {
  if (!secret) {
    throw new FriendlyApiError('Token secret tidak tersedia.', 500, false, 'SERVER_500');
  }
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifySignedPayload<T>(token: string, secret: string): T | null {
  if (!token || !secret) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;
  const expectedSig = crypto.createHmac('sha256', secret).update(encoded).digest('base64url');
  if (!safeEqualStrings(sig, expectedSig)) return null;
  try {
    return JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as T;
  } catch {
    return null;
  }
}

export function issueReceiptToken(
  params: {
    merchantOrderId: string;
    sku: PaymentSku;
    documentId: string;
    unlockedDocumentIds: string[];
    schoolKey?: string;
    lockedFieldsSnapshot?: LockedFieldsSnapshot;
    amount: number;
    reference: string;
    paidAt: string;
    subscriptionExpiresAt?: string;
  },
  secret: string
): string {
  return signPayload(
    {
      type: 'sipadu_qris_receipt_v5',
      merchantOrderId: params.merchantOrderId,
      sku: params.sku,
      documentId: params.documentId,
      unlockedDocumentIds: params.unlockedDocumentIds,
      schoolKey: params.schoolKey || '',
      lockedFieldsSnapshot: params.lockedFieldsSnapshot || null,
      amount: params.amount,
      reference: params.reference,
      paidAt: params.paidAt,
      subscriptionExpiresAt: params.subscriptionExpiresAt || null,
    },
    secret
  );
}

export function verifyReceiptToken(
  token: string,
  expectedOrderId?: string,
  expectedDocumentId?: string,
  env: NodeJS.ProcessEnv = process.env
): {
  valid: boolean;
  expired?: boolean;
  sku?: PaymentSku;
  merchantOrderId?: string;
  documentId?: string;
  unlockedDocumentIds?: string[];
  schoolKey?: string;
  lockedFieldsSnapshot?: LockedFieldsSnapshot;
  amount?: number;
  paidAt?: string;
  subscriptionExpiresAt?: string;
  reference?: string;
} {
  const tokenSecret = getPaymentTokenSecret(env);
  const parsed = verifySignedPayload<{
    type?: string;
    sku?: PaymentSku;
    merchantOrderId?: string;
    documentId?: string;
    unlockedDocumentIds?: string[];
    schoolKey?: string;
    lockedFieldsSnapshot?: LockedFieldsSnapshot | null;
    amount?: number;
    paidAt?: string;
    subscriptionExpiresAt?: string | null;
    reference?: string;
  }>(token, tokenSecret);

  if (
    !parsed ||
    parsed.type !== 'sipadu_qris_receipt_v5' ||
    !parsed.merchantOrderId ||
    !isValidPaymentSku(parsed.sku) ||
    !parsed.documentId
  ) {
    return { valid: false };
  }

  const isBriOrder = parsed.merchantOrderId.startsWith('BRI-');
  const expectedPrice = SKU_PRICING[parsed.sku].amount;
  const amountMatches = isBriOrder
    ? typeof parsed.amount === 'number' &&
      parsed.amount >= expectedPrice &&
      parsed.amount <= expectedPrice + 999
    : parsed.amount === expectedPrice;
  if (!amountMatches) {
    return { valid: false };
  }

  if (expectedOrderId && parsed.merchantOrderId !== expectedOrderId) {
    return { valid: false };
  }

  if (isSubscriptionPaymentSku(parsed.sku)) {
    const expMs = parsed.subscriptionExpiresAt ? Date.parse(parsed.subscriptionExpiresAt) : NaN;
    if (!Number.isFinite(expMs) || Date.now() >= expMs) {
      return { valid: false, expired: true, sku: parsed.sku };
    }
  } else if (!isLicensePackageSku(parsed.sku) && expectedDocumentId) {
    const unlockedList = Array.isArray(parsed.unlockedDocumentIds)
      ? parsed.unlockedDocumentIds
      : [parsed.documentId];
    if (!unlockedList.includes(expectedDocumentId) && parsed.documentId !== expectedDocumentId) {
      return { valid: false };
    }
  }

  return {
    valid: true,
    sku: parsed.sku,
    merchantOrderId: parsed.merchantOrderId,
    documentId: parsed.documentId,
    unlockedDocumentIds: Array.isArray(parsed.unlockedDocumentIds)
      ? parsed.unlockedDocumentIds
      : [parsed.documentId],
    schoolKey: parsed.schoolKey || undefined,
    lockedFieldsSnapshot: sanitizeLockedFieldsSnapshot(parsed.lockedFieldsSnapshot),
    amount: parsed.amount,
    paidAt: parsed.paidAt,
    subscriptionExpiresAt: parsed.subscriptionExpiresAt || undefined,
    reference: parsed.reference,
  };
}

export function checkReceiptPaymentStatus(
  params: {
    merchantOrderId: string;
    documentId?: string;
    sku?: PaymentSku;
    receiptToken?: string;
  },
  env: NodeJS.ProcessEnv = process.env
): ReceiptStatusResult {
  const merchantOrderId = sanitizeShortText(params.merchantOrderId, '', 80);
  const documentId = sanitizeShortText(params.documentId, '', 120);
  if (!merchantOrderId) {
    throw new FriendlyApiError('merchantOrderId wajib diisi.', 400, false, 'VALIDATION_400');
  }

  if (params.receiptToken) {
    const verified = verifyReceiptToken(
      params.receiptToken,
      merchantOrderId,
      documentId || undefined,
      env
    );
    if (verified.expired) {
      return {
        merchantOrderId,
        sku: verified.sku,
        amount: SKU_PRICING[verified.sku || 'SCHOOL_ALL_IN_ONE'].amount,
        status: 'EXPIRED',
        statusCode: '02',
        statusMessage: 'Masa aktif paket langganan Anda telah berakhir. Silakan perpanjang.',
      };
    }
    if (verified.valid && verified.sku && verified.amount) {
      return {
        merchantOrderId,
        sku: verified.sku,
        documentId: verified.documentId,
        unlockedDocumentIds: verified.unlockedDocumentIds,
        schoolKey: verified.schoolKey,
        lockedFieldsSnapshot: verified.lockedFieldsSnapshot,
        amount: verified.amount,
        status: 'PAID',
        statusCode: '00',
        paidAt: verified.paidAt,
        subscriptionExpiresAt: verified.subscriptionExpiresAt,
        reference: verified.reference,
        receiptToken: params.receiptToken,
        statusMessage: 'Pembayaran QRIS terverifikasi LUNAS (00).',
      };
    }
  }

  throw new FriendlyApiError(
    `Transaksi atau token pesanan ${merchantOrderId} tidak ditemukan pada server QRIS BRImerchant.`,
    404,
    false,
    'NOT_FOUND_404'
  );
}
