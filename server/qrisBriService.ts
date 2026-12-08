import crypto from 'node:crypto';
import {
  issueStatelessActiveToken,
  kvGetJson,
  kvSetJson,
  signApproveKey,
  verifyApproveKey,
} from '../api/_qrisShared.js';
import { FriendlyApiError } from '../src/utils/apiClient.ts';
import {
  convertStaticQrisToDynamic,
  normalizeStaticQrisInput,
  validateStaticQrisString,
  verifyQrisCrc16,
} from '../src/utils/qrisDynamic.ts';
import {
  type CpnsDatabase,
  type CpnsPackageSku,
  type CpnsTransactionRecord,
  type CpnsUserRecord,
  defaultCpnsDb,
  type QrisBriTransactionRecord,
} from './cpnsDatabase.ts';
import {
  CPNS_PACKAGES,
  isValidCpnsPackageSku,
} from './cpnsService.ts';
import {
  getPaymentTokenSecret,
  issueReceiptToken,
  isValidPaymentSku,
  type PaymentSku,
  safeEqualStrings,
  SKU_PRICING,
} from './paymentPricing.ts';

export const BRI_PENDING_WINDOW_MS = 30 * 60 * 1000;

/**
 * Privacy-first WhatsApp Admin redirect builder.
 * Reads ADMIN_WA_NUMBER strictly from server process.env so the phone number never appears in client UI/HTML.
 */
export function resolveWaRedirectUrl(
  rawText?: unknown,
  env: NodeJS.ProcessEnv = process.env
): string {
  const rawNumber = String(
    env.ADMIN_WA_NUMBER ?? env.WA_ADMIN_NUMBER ?? env.WHATSAPP_ADMIN_NUMBER ?? ''
  ).trim();
  let digits = rawNumber.replace(/[^\d]/g, '');
  if (digits.startsWith('0')) {
    digits = `62${digits.slice(1)}`;
  }

  if (!/^[1-9]\d{8,14}$/.test(digits)) {
    throw new FriendlyApiError(
      'Nomor WhatsApp Admin belum diatur pada konfigurasi server (ADMIN_WA_NUMBER).',
      503,
      false,
      'WA_NOT_CONFIGURED'
    );
  }

  const text = String(rawText ?? '')
    .replace(/\r\n?/g, '\n')
    .replace(/\t+/g, ' ')
    .trim()
    .slice(0, 1500);

  if (!text) {
    return `https://wa.me/${digits}`;
  }
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

export function getEffectiveStaticQrisConfig(
  db: CpnsDatabase = defaultCpnsDb,
  env: NodeJS.ProcessEnv = process.env
): {
  configured: boolean;
  source: 'admin_db' | 'env' | 'none';
  rawStaticQris: string;
  merchantLabel: string;
  updatedAt: string | null;
  crcValid: boolean;
} {
  const fromDb = db.getQrisConfig();
  const normalizedDbQris = normalizeStaticQrisInput(fromDb?.rawStaticQris ?? '');
  if (fromDb && normalizedDbQris) {
    const check = validateStaticQrisString(normalizedDbQris);
    if (check.valid) {
      return {
        configured: true,
        source: 'admin_db',
        rawStaticQris: normalizedDbQris,
        merchantLabel: fromDb.merchantLabel || check.merchantName || 'BRImerchant QRIS',
        updatedAt: fromDb.updatedAt,
        crcValid: verifyQrisCrc16(normalizedDbQris),
      };
    }
  }

  const fromEnv = normalizeStaticQrisInput(
    String(env.QRIS_STATIS_BRI ?? env.QRIS_STATIC_BRI ?? '')
  );
  if (fromEnv) {
    const check = validateStaticQrisString(fromEnv);
    if (check.valid) {
      return {
        configured: true,
        source: 'env',
        rawStaticQris: fromEnv,
        merchantLabel: check.merchantName || 'BRImerchant QRIS',
        updatedAt: null,
        crcValid: verifyQrisCrc16(fromEnv),
      };
    }
  }

  return {
    configured: false,
    source: 'none',
    rawStaticQris: '',
    merchantLabel: 'QRIS Dinamis BRImerchant',
    updatedAt: null,
    crcValid: false,
  };
}

export function saveAdminStaticQrisConfig(
  input: { rawStaticQris?: unknown; merchantLabel?: unknown },
  db: CpnsDatabase = defaultCpnsDb
): {
  configured: boolean;
  merchantLabel: string;
  updatedAt: string;
  crcValid: boolean;
  previewTail: string;
} {
  const rawStaticQris = normalizeStaticQrisInput(String(input.rawStaticQris ?? ''));
  const check = validateStaticQrisString(rawStaticQris);
  if (!check.valid) {
    throw new FriendlyApiError(
      check.reason || 'Format string QRIS Statis BRImerchant tidak valid.',
      400,
      false,
      'VALIDATION_400'
    );
  }

  const merchantLabel =
    String(input.merchantLabel ?? '').trim().slice(0, 80) ||
    check.merchantName ||
    'BRImerchant SIPADU';

  const saved = db.setQrisConfig({
    rawStaticQris,
    merchantLabel,
    updatedAt: new Date().toISOString(),
  });

  return {
    configured: true,
    merchantLabel: saved.merchantLabel,
    updatedAt: saved.updatedAt,
    crcValid: verifyQrisCrc16(saved.rawStaticQris),
    previewTail: `${saved.rawStaticQris.slice(0, 18)}...${saved.rawStaticQris.slice(-8)}`,
  };
}

function pickAvailableUniqueCode(db: CpnsDatabase, nowMs: number): number {
  const activePending = db
    .listQrisTransactions()
    .filter(
      (tx) =>
        tx.status === 'PENDING' &&
        nowMs - Date.parse(tx.created_at) <= BRI_PENDING_WINDOW_MS
    );

  const usedTotalsByBase = new Set<number>();
  for (const tx of activePending) {
    usedTotalsByBase.add(tx.kode_unik);
  }

  const candidates: number[] = [];
  for (let code = 1; code <= 999; code += 1) {
    if (!usedTotalsByBase.has(code)) {
      candidates.push(code);
    }
  }

  if (candidates.length === 0) {
    throw new FriendlyApiError(
      'Antrean kode unik sedang penuh. Coba lagi dalam beberapa saat.',
      429,
      true,
      'RATE_LIMIT_429'
    );
  }

  const randomIndex = crypto.randomInt(0, candidates.length);
  return candidates[randomIndex];
}

export interface CreateBriTransactionInput {
  moduleType?: unknown;
  sku?: unknown;
  packageSku?: unknown;
  documentId?: unknown;
  unlockedDocumentIds?: unknown;
  schoolKey?: unknown;
  paketLabel?: unknown;
  buyerName?: unknown;
  buyerWhatsapp?: unknown;
  buyerContact?: unknown;
}

export function createBriTransaction(
  input: CreateBriTransactionInput,
  cpnsUser: CpnsUserRecord | null,
  db: CpnsDatabase = defaultCpnsDb,
  env: NodeJS.ProcessEnv = process.env
): QrisBriTransactionRecord & { merchantLabel: string } {
  const staticCfg = getEffectiveStaticQrisConfig(db, env);
  if (!staticCfg.configured || !staticCfg.rawStaticQris) {
    throw new FriendlyApiError(
      'Sedang memuat QRIS pembayaran, silakan klik Coba Ulang atau hubungi Admin via WhatsApp.',
      503,
      true,
      'QRIS_BRI_NOT_CONFIGURED'
    );
  }

  const requestedModule = String(input.moduleType ?? '').toUpperCase();
  const isCpns =
    requestedModule === 'CPNS' || isValidCpnsPackageSku(input.packageSku ?? input.sku);

  let moduleType: 'SIPADU' | 'CPNS';
  let sku: string;
  let paket: string;
  let hargaDasar: number;
  let documentId: string;
  let unlockedDocumentIds: string[];
  let userId: string | null = null;
  let schoolKey: string | undefined;

  if (isCpns) {
    if (!cpnsUser) {
      throw new FriendlyApiError(
        'Registrasi / masuk akun peserta CPNS (Langkah 1) diperlukan sebelum membuat tagihan.',
        401,
        false,
        'AUTH_401'
      );
    }
    const cpnsSkuRaw = input.packageSku ?? input.sku;
    if (!isValidCpnsPackageSku(cpnsSkuRaw)) {
      throw new FriendlyApiError('Pilih paket Try Out CPNS yang sah.', 400, false, 'VALIDATION_400');
    }
    const pkg = CPNS_PACKAGES[cpnsSkuRaw];
    moduleType = 'CPNS';
    sku = pkg.sku;
    paket = pkg.name;
    hargaDasar = pkg.amount;
    userId = cpnsUser.userId;
    documentId = `CPNS-BRI-${pkg.sku}`;
    unlockedDocumentIds = [documentId];
  } else {
    const rawSku = input.sku ?? input.packageSku ?? 'TIER_4K';
    if (!isValidPaymentSku(rawSku)) {
      throw new FriendlyApiError(
        'Paket/dokumen yang diminta tidak valid untuk pembayaran QRIS.',
        400,
        false,
        'VALIDATION_400'
      );
    }
    const pricing = SKU_PRICING[rawSku];
    moduleType = 'SIPADU';
    sku = rawSku;
    paket = String(input.paketLabel ?? '').trim().slice(0, 120) || pricing.label;
    hargaDasar = pricing.amount;
    documentId =
      typeof input.documentId === 'string' && input.documentId.trim()
        ? input.documentId.trim().slice(0, 120)
        : `DOC-${rawSku}`;
    unlockedDocumentIds = Array.isArray(input.unlockedDocumentIds)
      ? input.unlockedDocumentIds
          .filter((v): v is string => typeof v === 'string' && v.trim().length > 0)
          .slice(0, 50)
      : [documentId];
    if (unlockedDocumentIds.length === 0) {
      unlockedDocumentIds = [documentId];
    }
    schoolKey = typeof input.schoolKey === 'string' ? input.schoolKey.trim().slice(0, 120) : undefined;
  }

  const nowMs = Date.now();
  const createdIso = new Date(nowMs).toISOString();
  const kodeUnik = pickAvailableUniqueCode(db, nowMs);
  const totalBayar = hargaDasar + kodeUnik;
  const qrisDinamis = convertStaticQrisToDynamic(staticCfg.rawStaticQris, totalBayar);
  const idTransaksi = `BRI-${nowMs}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;

  const buyerNameClean = String(input.buyerName ?? cpnsUser?.namaLengkap ?? '')
    .replace(/[\r\n\t]+/g, ' ')
    .trim()
    .slice(0, 100);
  const buyerWaClean = String(input.buyerWhatsapp ?? cpnsUser?.whatsapp ?? '')
    .replace(/[\r\n\t]+/g, ' ')
    .trim()
    .slice(0, 60);
  const buyerContactClean = String(
    input.buyerContact ??
      (cpnsUser ? `${cpnsUser.email} / ${cpnsUser.whatsapp}` : buyerWaClean)
  )
    .replace(/[\r\n\t]+/g, ' ')
    .trim()
    .slice(0, 140);

  const approveToken = signApproveKey(
    {
      id_transaksi: idTransaksi,
      moduleType,
      sku,
      total_bayar: totalBayar,
      documentId,
      unlockedDocumentIds,
      schoolKey,
      paket,
      userId,
      buyer_name: buyerNameClean || null,
      buyer_whatsapp: buyerWaClean || null,
      buyer_contact: buyerContactClean || buyerWaClean || null,
    },
    env
  );

  let preCreatedToken: string;
  if (moduleType === 'CPNS' && userId && isValidCpnsPackageSku(sku)) {
    const pkg = CPNS_PACKAGES[sku];
    preCreatedToken = issueStatelessActiveToken(
      {
        moduleType: 'CPNS',
        idTransaksi,
        sku: pkg.sku,
        userId,
        quotaTotal: pkg.quota,
        amount: totalBayar,
        paidAtMs: nowMs,
      },
      env
    );
    const cpnsTx: CpnsTransactionRecord = {
      merchantOrderId: idTransaksi,
      userId,
      packageSku: pkg.sku,
      packageName: pkg.name,
      amount: totalBayar,
      quotaTotal: pkg.quota,
      quotaRemaining: 0,
      status: 'PENDING',
      token: preCreatedToken,
      paymentMethod: 'QRIS_BRI',
      paymentUrl: null,
      qrString: qrisDinamis,
      reference: null,
      createdAt: createdIso,
      paidAt: null,
    };
    db.saveTransaction(cpnsTx);
  } else {
    const sipaduSku: PaymentSku = isValidPaymentSku(sku) ? sku : 'TIER_4K';
    preCreatedToken = issueStatelessActiveToken(
      {
        moduleType: 'SIPADU',
        idTransaksi,
        sku: sipaduSku,
        amount: totalBayar,
        documentId,
        schoolKey,
        paidAtMs: nowMs,
      },
      env
    );
    db.saveSipaduAdminToken({
      token: preCreatedToken,
      sku: sipaduSku,
      targetEmail: buyerContactClean || buyerWaClean || 'qris-buyer',
      targetName: buyerNameClean || 'Pembeli SIPADU',
      schoolName: schoolKey || paket,
      merchantOrderId: idTransaksi,
      status: 'PENDING',
      createdAt: createdIso,
      usedAt: null,
      receiptToken: null,
    });
  }

  const record: QrisBriTransactionRecord = {
    id_transaksi: idTransaksi,
    moduleType,
    userId,
    paket,
    sku,
    documentId,
    unlockedDocumentIds,
    schoolKey,
    harga_dasar: hargaDasar,
    kode_unik: kodeUnik,
    total_bayar: totalBayar,
    qris_dinamis: qrisDinamis,
    status: 'PENDING',
    created_at: createdIso,
    paid_at: null,
    confirmed_at: null,
    buyer_name: buyerNameClean || null,
    buyer_whatsapp: buyerWaClean || null,
    buyer_contact: buyerContactClean || buyerWaClean || null,
    approve_token: approveToken,
    issued_token: preCreatedToken,
    receipt_token: null,
  };

  db.saveQrisTransaction(record);

  return {
    ...record,
    merchantLabel: staticCfg.merchantLabel,
  };
}

export function updateBriTransactionContact(
  input: {
    id_transaksi?: unknown;
    approve_token?: unknown;
    buyerName?: unknown;
    buyerWhatsapp?: unknown;
    buyerContact?: unknown;
  },
  db: CpnsDatabase = defaultCpnsDb,
  env: NodeJS.ProcessEnv = process.env
): { updated: boolean; approve_token?: string } {
  const idTransaksi = String(input.id_transaksi ?? '').trim();
  const approveToken = String(input.approve_token ?? '').trim();
  if (!idTransaksi || !approveToken) {
    throw new FriendlyApiError(
      'id_transaksi dan approve_token wajib diisi.',
      400,
      false,
      'VALIDATION_400'
    );
  }

  const tx = db.getQrisTransaction(idTransaksi);
  const statelessPayload = verifyApproveKey(idTransaksi, approveToken, env);

  if (!tx && !statelessPayload) {
    throw new FriendlyApiError('Token otorisasi transaksi tidak sesuai atau transaksi tidak ditemukan.', 403, false, 'FORBIDDEN_403');
  }
  if (tx && !statelessPayload && (!tx.approve_token || !safeEqualStrings(tx.approve_token, approveToken))) {
    throw new FriendlyApiError('Token otorisasi transaksi tidak sesuai.', 403, false, 'FORBIDDEN_403');
  }

  const cleanName = String(input.buyerName ?? '')
    .replace(/[\r\n\t]+/g, ' ')
    .trim()
    .slice(0, 100);
  const cleanWa = String(input.buyerWhatsapp ?? '')
    .replace(/[\r\n\t]+/g, ' ')
    .trim()
    .slice(0, 60);
  const cleanContact = String(input.buyerContact ?? cleanWa)
    .replace(/[\r\n\t]+/g, ' ')
    .trim()
    .slice(0, 140);

  let refreshedApproveToken = approveToken;

  if (tx) {
    if (cleanName) tx.buyer_name = cleanName;
    if (cleanWa) tx.buyer_whatsapp = cleanWa;
    if (cleanContact) tx.buyer_contact = cleanContact;
    refreshedApproveToken = signApproveKey(tx, env);
    tx.approve_token = refreshedApproveToken;
    db.saveQrisTransaction(tx);

    if (tx.moduleType === 'SIPADU' && tx.issued_token) {
      const tokRec = db.getSipaduAdminToken(tx.issued_token);
      if (tokRec && tokRec.status === 'PENDING') {
        if (cleanName) tokRec.targetName = cleanName;
        if (cleanContact || cleanWa) tokRec.targetEmail = cleanContact || cleanWa;
        db.saveSipaduAdminToken(tokRec);
      }
    }
  } else if (statelessPayload) {
    refreshedApproveToken = signApproveKey(
      {
        id_transaksi: idTransaksi,
        moduleType: statelessPayload.m === 'CPNS' ? 'CPNS' : 'SIPADU',
        sku: statelessPayload.sku,
        total_bayar: statelessPayload.amt,
        documentId: statelessPayload.doc,
        unlockedDocumentIds: statelessPayload.docs,
        schoolKey: statelessPayload.sk,
        paket: statelessPayload.pkg,
        userId: statelessPayload.uid || null,
        buyer_name: cleanName || statelessPayload.bn || null,
        buyer_whatsapp: cleanWa || statelessPayload.bw || null,
        buyer_contact: cleanContact || statelessPayload.bc || null,
      },
      env
    );
  }

  return { updated: true, approve_token: refreshedApproveToken };
}

export async function syncQrisTransactionToKv(
  tx: QrisBriTransactionRecord,
  env: NodeJS.ProcessEnv = process.env
): Promise<void> {
  await kvSetJson(`qris_tx:${tx.id_transaksi}`, tx, undefined, env);
}

export function checkBriTransactionStatus(
  idTransaksiRaw: unknown,
  db: CpnsDatabase = defaultCpnsDb
): Omit<QrisBriTransactionRecord, 'approve_token'> & {
  expired: boolean;
  subscriptionExpiresAt?: string;
} {
  const idTransaksi = String(idTransaksiRaw ?? '').trim();
  if (!idTransaksi) {
    throw new FriendlyApiError('Parameter id transaksi wajib diisi.', 400, false, 'VALIDATION_400');
  }
  const tx = db.getQrisTransaction(idTransaksi);
  if (!tx) {
    throw new FriendlyApiError(
      `Transaksi QRIS ${idTransaksi} tidak ditemukan.`,
      404,
      false,
      'NOT_FOUND_404'
    );
  }

  const ageMs = Date.now() - Date.parse(tx.created_at);
  let expired = false;
  if (tx.status === 'PENDING' && ageMs > BRI_PENDING_WINDOW_MS) {
    tx.status = 'EXPIRED';
    db.saveQrisTransaction(tx);
    expired = true;
  } else if (tx.status === 'EXPIRED') {
    expired = true;
  }

  let subscriptionExpiresAt: string | undefined;
  if (tx.status === 'LUNAS' && tx.moduleType === 'SIPADU' && isValidPaymentSku(tx.sku)) {
    const dur = SKU_PRICING[tx.sku].durationMs;
    if (dur && tx.paid_at) {
      subscriptionExpiresAt = new Date(Date.parse(tx.paid_at) + dur).toISOString();
    }
  }

  const { approve_token: _hiddenApproveToken, ...safeTx } = tx;
  return {
    ...safeTx,
    issued_token: tx.status === 'LUNAS' ? tx.issued_token : null,
    receipt_token: tx.status === 'LUNAS' ? tx.receipt_token : null,
    expired,
    subscriptionExpiresAt,
  };
}

export async function checkBriTransactionStatusAsync(
  idTransaksiRaw: unknown,
  db: CpnsDatabase = defaultCpnsDb,
  env: NodeJS.ProcessEnv = process.env
): Promise<
  Omit<QrisBriTransactionRecord, 'approve_token'> & {
    expired: boolean;
    subscriptionExpiresAt?: string;
  }
> {
  const idTransaksi = String(idTransaksiRaw ?? '').trim();
  if (idTransaksi) {
    const kvTx = (await kvGetJson(`qris_tx:${idTransaksi}`, env)) as QrisBriTransactionRecord | null;
    if (kvTx && kvTx.id_transaksi === idTransaksi) {
      const localTx = db.getQrisTransaction(idTransaksi);
      if (!localTx || (kvTx.status === 'LUNAS' && localTx.status !== 'LUNAS')) {
        db.saveQrisTransaction(kvTx);
      }
    }
  }
  return checkBriTransactionStatus(idTransaksiRaw, db);
}

export interface ConfirmTransferInput {
  id_transaksi?: unknown;
  moduleType?: unknown;
  sku?: unknown;
  packageSku?: unknown;
  documentId?: unknown;
  unlockedDocumentIds?: unknown;
  schoolKey?: unknown;
  paketLabel?: unknown;
  total_bayar?: unknown;
  buyerName?: unknown;
  buyerWhatsapp?: unknown;
  buyerContact?: unknown;
}

export function confirmBuyerTransfer(
  input: ConfirmTransferInput,
  cpnsUser: CpnsUserRecord | null,
  db: CpnsDatabase = defaultCpnsDb,
  env: NodeJS.ProcessEnv = process.env
): QrisBriTransactionRecord {
  const buyerName = String(input.buyerName ?? cpnsUser?.namaLengkap ?? '')
    .replace(/[\r\n\t]+/g, ' ')
    .trim()
    .slice(0, 100);
  const rawWa = String(input.buyerWhatsapp ?? cpnsUser?.whatsapp ?? '')
    .replace(/[\r\n\t]+/g, ' ')
    .trim()
    .slice(0, 60);
  const rawContact = String(
    input.buyerContact ??
      (cpnsUser ? `${cpnsUser.email} / ${cpnsUser.whatsapp}` : rawWa)
  )
    .replace(/[\r\n\t]+/g, ' ')
    .trim()
    .slice(0, 140);
  const waDigits = rawWa.replace(/[^\d]/g, '');

  if (buyerName.length < 2) {
    throw new FriendlyApiError(
      'Masukkan Nama Lengkap Anda sebelum menekan tombol Saya Sudah Transfer.',
      400,
      false,
      'VALIDATION_400'
    );
  }
  if (waDigits.length < 8 || waDigits.length > 16) {
    throw new FriendlyApiError(
      'Masukkan Nomor WhatsApp aktif (8-15 digit) agar Admin dapat memverifikasi pembayaran Anda.',
      400,
      false,
      'VALIDATION_400'
    );
  }

  const nowIso = new Date().toISOString();
  const idTransaksiRaw = String(input.id_transaksi ?? '').trim();
  const existing = idTransaksiRaw ? db.getQrisTransaction(idTransaksiRaw) : null;

  if (existing) {
    if (existing.status === 'LUNAS') {
      return existing;
    }
    existing.status = 'MENUNGGU_KONFIRMASI';
    existing.buyer_name = buyerName;
    existing.buyer_whatsapp = rawWa;
    existing.buyer_contact = rawContact || rawWa;
    existing.confirmed_at = existing.confirmed_at || nowIso;
    return db.saveQrisTransaction(existing);
  }

  const requestedModule = String(input.moduleType ?? '').toUpperCase();
  const isCpns =
    requestedModule === 'CPNS' || isValidCpnsPackageSku(input.packageSku ?? input.sku);

  let moduleType: 'SIPADU' | 'CPNS';
  let sku: string;
  let paket: string;
  let hargaDasar: number;
  let documentId: string;
  let unlockedDocumentIds: string[];
  let userId: string | null = null;
  let schoolKey: string | undefined;

  if (isCpns) {
    if (!cpnsUser) {
      throw new FriendlyApiError(
        'Registrasi peserta CPNS (Langkah 1) diperlukan sebelum konfirmasi pembayaran.',
        401,
        false,
        'AUTH_401'
      );
    }
    const cpnsSkuRaw = input.packageSku ?? input.sku;
    if (!isValidCpnsPackageSku(cpnsSkuRaw)) {
      throw new FriendlyApiError('Pilih paket Try Out CPNS yang sah.', 400, false, 'VALIDATION_400');
    }
    const pkg = CPNS_PACKAGES[cpnsSkuRaw];
    moduleType = 'CPNS';
    sku = pkg.sku;
    paket = pkg.name;
    hargaDasar = pkg.amount;
    userId = cpnsUser.userId;
    documentId = `CPNS-BRI-${pkg.sku}`;
    unlockedDocumentIds = [documentId];
  } else {
    const rawSku = input.sku ?? input.packageSku ?? 'TIER_4K';
    if (!isValidPaymentSku(rawSku)) {
      throw new FriendlyApiError(
        'Paket/dokumen yang diminta tidak valid untuk konfirmasi transfer.',
        400,
        false,
        'VALIDATION_400'
      );
    }
    const pricing = SKU_PRICING[rawSku];
    moduleType = 'SIPADU';
    sku = rawSku;
    paket = String(input.paketLabel ?? '').trim().slice(0, 120) || pricing.label;
    hargaDasar = pricing.amount;
    documentId =
      typeof input.documentId === 'string' && input.documentId.trim()
        ? input.documentId.trim().slice(0, 120)
        : `DOC-${rawSku}`;
    unlockedDocumentIds = Array.isArray(input.unlockedDocumentIds)
      ? input.unlockedDocumentIds
          .filter((v): v is string => typeof v === 'string' && v.trim().length > 0)
          .slice(0, 50)
      : [documentId];
    if (unlockedDocumentIds.length === 0) {
      unlockedDocumentIds = [documentId];
    }
    schoolKey =
      typeof input.schoolKey === 'string' ? input.schoolKey.trim().slice(0, 120) : undefined;
  }

  const parsedTotal = Math.round(Number(input.total_bayar ?? hargaDasar));
  const totalBayar =
    Number.isFinite(parsedTotal) && parsedTotal >= hargaDasar && parsedTotal <= hargaDasar + 999
      ? parsedTotal
      : hargaDasar;
  const kodeUnik = Math.max(0, totalBayar - hargaDasar);
  const staticCfg = getEffectiveStaticQrisConfig(db, env);
  const qrisDinamis =
    staticCfg.configured && staticCfg.rawStaticQris
      ? convertStaticQrisToDynamic(staticCfg.rawStaticQris, totalBayar)
      : '';
  const idTransaksi =
    idTransaksiRaw ||
    `BRI-${Date.now()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;

  const created: QrisBriTransactionRecord = {
    id_transaksi: idTransaksi,
    moduleType,
    userId,
    paket,
    sku,
    documentId,
    unlockedDocumentIds,
    schoolKey,
    harga_dasar: hargaDasar,
    kode_unik: kodeUnik,
    total_bayar: totalBayar,
    qris_dinamis: qrisDinamis,
    status: 'MENUNGGU_KONFIRMASI',
    created_at: nowIso,
    paid_at: null,
    confirmed_at: nowIso,
    buyer_name: buyerName,
    buyer_whatsapp: rawWa,
    buyer_contact: rawContact || rawWa,
    approve_token: signApproveKey(
      {
        id_transaksi: idTransaksi,
        moduleType,
        sku,
        total_bayar: totalBayar,
        documentId,
        unlockedDocumentIds,
        schoolKey,
        paket,
        userId,
        buyer_name: buyerName,
        buyer_whatsapp: rawWa,
        buyer_contact: rawContact || rawWa,
      },
      env
    ),
    issued_token: null,
    receipt_token: null,
  };

  return db.saveQrisTransaction(created);
}

export function approveQrisBriTransactionByAdmin(
  idTransaksiRaw: unknown,
  db: CpnsDatabase = defaultCpnsDb,
  env: NodeJS.ProcessEnv = process.env
): {
  transaction: QrisBriTransactionRecord;
  tokenType: 'CPNS2026' | 'SIPADU';
  token: string;
  receiptToken: string | null;
  detail: string;
} {
  const idTransaksi = String(idTransaksiRaw ?? '').trim();
  if (!idTransaksi) {
    throw new FriendlyApiError('ID transaksi wajib diisi.', 400, false, 'VALIDATION_400');
  }

  const target = db.getQrisTransaction(idTransaksi);
  if (!target) {
    throw new FriendlyApiError(
      `Transaksi ${idTransaksi} tidak ditemukan.`,
      404,
      false,
      'NOT_FOUND_404'
    );
  }

  if (
    target.status === 'LUNAS' &&
    target.issued_token &&
    (target.moduleType === 'CPNS' || target.receipt_token)
  ) {
    return {
      transaction: target,
      tokenType: target.moduleType === 'CPNS' ? 'CPNS2026' : 'SIPADU',
      token: target.issued_token,
      receiptToken: target.receipt_token,
      detail: `${target.paket} (${target.buyer_name || 'Pembeli'}) sudah berstatus LUNAS.`,
    };
  }

  const nowMs = Date.now();
  const paidIso = new Date(nowMs).toISOString();
  target.status = 'LUNAS';
  target.paid_at = paidIso;

  if (target.moduleType === 'CPNS' && target.userId && isValidCpnsPackageSku(target.sku)) {
    const pkg = CPNS_PACKAGES[target.sku as CpnsPackageSku];
    const existingCpnsTx = db.getTransaction(target.id_transaksi);
    const cpnsToken =
      (existingCpnsTx?.token && existingCpnsTx.token.length > 20 ? existingCpnsTx.token : null) ||
      (target.issued_token && target.issued_token.length > 20 ? target.issued_token : null) ||
      issueStatelessActiveToken(
        {
          moduleType: 'CPNS',
          idTransaksi: target.id_transaksi,
          sku: pkg.sku,
          userId: target.userId,
          quotaTotal: pkg.quota,
          amount: target.total_bayar,
          paidAtMs: nowMs,
        },
        env
      );
    const cpnsTx: CpnsTransactionRecord = existingCpnsTx
      ? {
          ...existingCpnsTx,
          status: 'PAID',
          token: cpnsToken,
          quotaRemaining:
            existingCpnsTx.quotaRemaining > 0 ? existingCpnsTx.quotaRemaining : pkg.quota,
          reference: existingCpnsTx.reference || `ADMIN-BRI-${nowMs}`,
          paidAt: existingCpnsTx.paidAt || paidIso,
        }
      : {
          merchantOrderId: target.id_transaksi,
          userId: target.userId,
          packageSku: pkg.sku,
          packageName: pkg.name,
          amount: target.total_bayar,
          quotaTotal: pkg.quota,
          quotaRemaining: pkg.quota,
          status: 'PAID',
          token: cpnsToken,
          paymentMethod: 'QRIS_BRI',
          paymentUrl: null,
          qrString: target.qris_dinamis,
          reference: `ADMIN-BRI-${nowMs}`,
          createdAt: target.created_at,
          paidAt: paidIso,
        };
    db.saveTransaction(cpnsTx);
    target.issued_token = cpnsToken;
    db.saveQrisTransaction(target);

    return {
      transaction: target,
      tokenType: 'CPNS2026',
      token: cpnsToken,
      receiptToken: null,
      detail: `${pkg.name} untuk ${target.buyer_name || 'Peserta CPNS'} (${pkg.quota}x kuota) LUNAS & Token aktif.`,
    };
  }

  const tokenSecret = getPaymentTokenSecret(env);
  const sku: PaymentSku = isValidPaymentSku(target.sku) ? target.sku : 'TIER_4K';
  const dur = SKU_PRICING[sku].durationMs;
  const subscriptionExpiresAt = dur ? new Date(nowMs + dur).toISOString() : undefined;
  const receiptToken = issueReceiptToken(
    {
      merchantOrderId: target.id_transaksi,
      sku,
      documentId: target.documentId,
      unlockedDocumentIds: target.unlockedDocumentIds,
      schoolKey: target.schoolKey,
      amount: target.total_bayar,
      reference: `ADMIN-BRI-${nowMs}`,
      paidAt: paidIso,
      subscriptionExpiresAt,
    },
    tokenSecret
  );
  const sipaduToken =
    (target.issued_token && target.issued_token.length > 20 ? target.issued_token : null) ||
    issueStatelessActiveToken(
      {
        moduleType: 'SIPADU',
        idTransaksi: target.id_transaksi,
        sku,
        amount: target.total_bayar,
        documentId: target.documentId,
        schoolKey: target.schoolKey,
        paidAtMs: nowMs,
      },
      env
    );
  const existingSipaduTok = db.getSipaduAdminToken(sipaduToken);
  db.saveSipaduAdminToken({
    token: sipaduToken,
    sku,
    targetEmail:
      target.buyer_contact || target.buyer_whatsapp || existingSipaduTok?.targetEmail || 'qris-buyer',
    targetName: target.buyer_name || existingSipaduTok?.targetName || 'Pembeli SIPADU',
    schoolName: target.schoolKey || target.paket,
    merchantOrderId: target.id_transaksi,
    status: existingSipaduTok?.status === 'USED' ? 'USED' : 'ACTIVE',
    createdAt: existingSipaduTok?.createdAt || paidIso,
    usedAt: existingSipaduTok?.usedAt || null,
    receiptToken,
  });

  target.receipt_token = receiptToken;
  target.issued_token = sipaduToken;
  db.saveQrisTransaction(target);

  return {
    transaction: target,
    tokenType: 'SIPADU',
    token: sipaduToken,
    receiptToken,
    detail: `${target.paket} untuk ${target.buyer_name || 'Pembeli'} LUNAS & Token ${sipaduToken} aktif.`,
  };
}

export function approveQrisBriByApproveToken(
  idTransaksiRaw: unknown,
  approveKeyRaw: unknown,
  db: CpnsDatabase = defaultCpnsDb,
  env: NodeJS.ProcessEnv = process.env
): {
  transaction: QrisBriTransactionRecord;
  tokenType: 'CPNS2026' | 'SIPADU';
  token: string;
  receiptToken: string | null;
  detail: string;
} {
  const idTransaksi = String(idTransaksiRaw ?? '').trim();
  const approveKey = String(approveKeyRaw ?? '').trim();

  if (!idTransaksi || !approveKey) {
    throw new FriendlyApiError(
      'Parameter id transaksi dan key persetujuan wajib disertakan.',
      400,
      false,
      'VALIDATION_400'
    );
  }

  let target = db.getQrisTransaction(idTransaksi);
  const statelessPayload = verifyApproveKey(idTransaksi, approveKey, env);

  if (!statelessPayload) {
    if (!target) {
      throw new FriendlyApiError(
        `Transaksi ${idTransaksi} tidak ditemukan pada sistem.`,
        404,
        false,
        'NOT_FOUND_404'
      );
    }
    if (!target.approve_token || !safeEqualStrings(target.approve_token, approveKey)) {
      throw new FriendlyApiError(
        'Kunci persetujuan (approveToken) tidak valid atau tidak cocok dengan transaksi ini.',
        403,
        false,
        'FORBIDDEN_403'
      );
    }
  } else if (!target) {
    target = {
      id_transaksi: idTransaksi,
      moduleType: statelessPayload.m === 'CPNS' ? 'CPNS' : 'SIPADU',
      userId: statelessPayload.uid || null,
      paket: statelessPayload.pkg || (statelessPayload.m === 'CPNS' ? 'Try Out CAT CPNS' : 'Dokumen SIPADU'),
      sku: statelessPayload.sku || (statelessPayload.m === 'CPNS' ? 'CPNS_REGULER' : 'TIER_4K'),
      documentId: statelessPayload.doc || 'DOC-SIPADU',
      unlockedDocumentIds:
        Array.isArray(statelessPayload.docs) && statelessPayload.docs.length > 0
          ? statelessPayload.docs
          : [statelessPayload.doc || 'DOC-SIPADU'],
      schoolKey: statelessPayload.sk || undefined,
      harga_dasar: Number(statelessPayload.amt || 0),
      kode_unik: 0,
      total_bayar: Number(statelessPayload.amt || 0),
      qris_dinamis: '',
      status: 'PENDING',
      created_at: new Date(statelessPayload.iat || Date.now()).toISOString(),
      paid_at: null,
      confirmed_at: null,
      buyer_name: statelessPayload.bn || null,
      buyer_whatsapp: statelessPayload.bw || null,
      buyer_contact: statelessPayload.bc || null,
      approve_token: approveKey,
      issued_token: null,
      receipt_token: null,
    };
    db.saveQrisTransaction(target);
  } else {
    if (!target.buyer_name && statelessPayload.bn) target.buyer_name = statelessPayload.bn;
    if (!target.buyer_whatsapp && statelessPayload.bw) target.buyer_whatsapp = statelessPayload.bw;
    if (!target.buyer_contact && statelessPayload.bc) target.buyer_contact = statelessPayload.bc;
    db.saveQrisTransaction(target);
  }

  return approveQrisBriTransactionByAdmin(idTransaksi, db, env);
}
