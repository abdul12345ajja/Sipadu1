import crypto from 'node:crypto';
import {
  AUTO_APPROVE_WAIT_MS,
  deriveDeterministicToken,
  evaluateHybridActivation,
  issueStatelessActiveToken,
  kvDeleteKey,
  kvGetJson,
  kvSetJson,
  signApproveKey,
  signRevokeLink,
  signStatelessOrderLink,
  verifyApproveKey,
  verifyStatelessOrderLink,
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
): QrisBriTransactionRecord & { merchantLabel: string; p: string; s: string; revokeSig: string } {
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

  const buyerDisplay = buyerContactClean || buyerWaClean || buyerNameClean || '';
  const { p, s } = signStatelessOrderLink(
    {
      pkg: paket,
      amount: totalBayar,
      buyer: buyerDisplay,
      orderId: idTransaksi,
      createdAt: nowMs,
      stage: 'init',
      sku,
      moduleType,
      documentId,
      unlockedDocumentIds,
      schoolKey,
      userId,
      buyer_name: buyerNameClean || undefined,
      buyer_whatsapp: buyerWaClean || undefined,
    },
    env
  );
  const revokeSig = signRevokeLink(idTransaksi, env);

  const preCreatedToken = deriveDeterministicToken(idTransaksi, paket, moduleType, env);
  if (moduleType === 'CPNS' && userId && isValidCpnsPackageSku(sku)) {
    const pkg = CPNS_PACKAGES[sku];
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
    activation_started_at: null,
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
    p,
    s,
    revokeSig,
  };
}

export function updateBriTransactionContact(
  input: {
    id_transaksi?: unknown;
    approve_token?: unknown;
    p?: unknown;
    s?: unknown;
    buyerName?: unknown;
    buyerWhatsapp?: unknown;
    buyerContact?: unknown;
  },
  db: CpnsDatabase = defaultCpnsDb,
  env: NodeJS.ProcessEnv = process.env
): { updated: boolean; approve_token?: string; p?: string; s?: string; revokeSig?: string } {
  const idTransaksi = String(input.id_transaksi ?? '').trim();
  const approveToken = String(input.approve_token ?? '').trim();
  const pRaw = String(input.p ?? '').trim();
  const sRaw = String(input.s ?? '').trim();

  const signedPs = pRaw && sRaw ? verifyStatelessOrderLink(pRaw, sRaw, env) : null;
  const resolvedId = idTransaksi || signedPs?.orderId || '';
  if (!resolvedId || (!approveToken && !signedPs)) {
    throw new FriendlyApiError(
      'id_transaksi dan kunci otorisasi transaksi wajib diisi.',
      400,
      false,
      'VALIDATION_400'
    );
  }

  const tx = db.getQrisTransaction(resolvedId);
  const statelessPayload = approveToken ? verifyApproveKey(resolvedId, approveToken, env) : null;

  if (!tx && !statelessPayload && !signedPs) {
    throw new FriendlyApiError(
      'Token otorisasi transaksi tidak sesuai atau transaksi tidak ditemukan.',
      403,
      false,
      'FORBIDDEN_403'
    );
  }
  if (
    tx &&
    !statelessPayload &&
    !signedPs &&
    (!tx.approve_token || !safeEqualStrings(tx.approve_token, approveToken))
  ) {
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
  let refreshedPs: { p: string; s: string } | null = null;

  if (tx) {
    if (cleanName) tx.buyer_name = cleanName;
    if (cleanWa) tx.buyer_whatsapp = cleanWa;
    if (cleanContact) tx.buyer_contact = cleanContact;
    refreshedApproveToken = signApproveKey(tx, env);
    tx.approve_token = refreshedApproveToken;
    db.saveQrisTransaction(tx);

    const hasStarted =
      Boolean(tx.activation_started_at) ||
      tx.status === 'MENUNGGU_AKTIVASI' ||
      tx.status === 'LUNAS';
    refreshedPs = signStatelessOrderLink(
      {
        pkg: tx.paket,
        amount: tx.total_bayar,
        buyer: tx.buyer_contact || tx.buyer_whatsapp || tx.buyer_name || '',
        orderId: tx.id_transaksi,
        createdAt: tx.activation_started_at ?? signedPs?.createdAt ?? Date.parse(tx.created_at),
        stage: hasStarted ? 'conf' : (signedPs?.stage ?? 'init'),
        sku: tx.sku,
        moduleType: tx.moduleType,
        documentId: tx.documentId,
        unlockedDocumentIds: tx.unlockedDocumentIds,
        schoolKey: tx.schoolKey,
        userId: tx.userId,
        buyer_name: tx.buyer_name || undefined,
        buyer_whatsapp: tx.buyer_whatsapp || undefined,
      },
      env
    );

    if (tx.moduleType === 'SIPADU' && tx.issued_token) {
      const tokRec = db.getSipaduAdminToken(tx.issued_token);
      if (tokRec && tokRec.status === 'PENDING') {
        if (cleanName) tokRec.targetName = cleanName;
        if (cleanContact || cleanWa) tokRec.targetEmail = cleanContact || cleanWa;
        db.saveSipaduAdminToken(tokRec);
      }
    }
  } else if (signedPs) {
    const updatedBuyer = cleanContact || cleanWa || cleanName || signedPs.buyer;
    refreshedPs = signStatelessOrderLink(
      {
        pkg: signedPs.pkg,
        amount: signedPs.amount,
        buyer: updatedBuyer,
        orderId: signedPs.orderId,
        createdAt: signedPs.createdAt ?? undefined,
        stage: signedPs.stage,
        sku: signedPs.sku,
        moduleType: signedPs.m,
        documentId: signedPs.doc,
        unlockedDocumentIds: signedPs.docs,
        schoolKey: signedPs.sk,
        userId: signedPs.uid,
        buyer_name: cleanName || signedPs.bn,
        buyer_whatsapp: cleanWa || signedPs.wa,
      },
      env
    );
  } else if (statelessPayload) {
    refreshedApproveToken = signApproveKey(
      {
        id_transaksi: resolvedId,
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
    refreshedPs = signStatelessOrderLink(
      {
        pkg: statelessPayload.pkg,
        amount: statelessPayload.amt,
        buyer: cleanContact || cleanWa || cleanName || statelessPayload.bc || '',
        orderId: resolvedId,
        stage: 'init',
        sku: statelessPayload.sku,
        moduleType: statelessPayload.m === 'CPNS' ? 'CPNS' : 'SIPADU',
        documentId: statelessPayload.doc,
        unlockedDocumentIds: statelessPayload.docs,
        schoolKey: statelessPayload.sk,
        userId: statelessPayload.uid || null,
        buyer_name: cleanName || statelessPayload.bn,
        buyer_whatsapp: cleanWa || statelessPayload.bw,
      },
      env
    );
  }

  return {
    updated: true,
    approve_token: refreshedApproveToken || undefined,
    p: refreshedPs?.p,
    s: refreshedPs?.s,
    revokeSig: signRevokeLink(resolvedId, env),
  };
}

export async function syncQrisTransactionToKv(
  tx: QrisBriTransactionRecord,
  env: NodeJS.ProcessEnv = process.env
): Promise<void> {
  await kvSetJson(`qris_tx:${tx.id_transaksi}`, tx, undefined, env);
}

export function checkBriTransactionStatus(
  idTransaksiRaw: unknown,
  db: CpnsDatabase = defaultCpnsDb,
  env: NodeJS.ProcessEnv = process.env
): Omit<QrisBriTransactionRecord, 'approve_token'> & {
  expired: boolean;
  revoked?: boolean;
  autoApproved?: boolean;
  remainingSeconds?: number;
  subscriptionExpiresAt?: string;
} {
  const idTransaksi = String(idTransaksiRaw ?? '').trim();
  if (!idTransaksi) {
    throw new FriendlyApiError('Parameter id transaksi wajib diisi.', 400, false, 'VALIDATION_400');
  }
  let tx = db.getQrisTransaction(idTransaksi);
  if (!tx) {
    throw new FriendlyApiError(
      `Transaksi QRIS ${idTransaksi} tidak ditemukan.`,
      404,
      false,
      'NOT_FOUND_404'
    );
  }

  if (db.isOrderRevoked(idTransaksi) || tx.status === 'DIBATALKAN') {
    const { approve_token: _hiddenApproveToken, ...safeRev } = tx;
    return {
      ...safeRev,
      status: 'DIBATALKAN',
      issued_token: null,
      receipt_token: null,
      expired: false,
      revoked: true,
      autoApproved: false,
      remainingSeconds: 0,
    };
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

  let autoApproved = false;
  let remainingSeconds = 0;

  if (!expired && tx.status !== 'LUNAS') {
    if (db.isOrderApproved(idTransaksi)) {
      const approved = approveQrisBriTransactionByAdmin(idTransaksi, db, env);
      tx = approved.transaction;
    } else {
      const startedAt =
        tx.activation_started_at ??
        (tx.status === 'MENUNGGU_AKTIVASI' || tx.status === 'MENUNGGU_KONFIRMASI'
          ? Date.parse(tx.confirmed_at || tx.created_at)
          : null);
      if (startedAt && Number.isFinite(startedAt) && startedAt > 0) {
        const hybrid = evaluateHybridActivation({
          createdAtMs: startedAt,
          isAdminApproved: false,
          isRevoked: false,
        });
        if (hybrid.active && hybrid.autoApproved) {
          const approved = approveQrisBriTransactionByAdmin(idTransaksi, db, env);
          tx = approved.transaction;
          autoApproved = true;
        } else if (hybrid.status === 'MENUNGGU_AKTIVASI') {
          remainingSeconds = hybrid.remainingSeconds;
        }
      }
    }
  }

  let subscriptionExpiresAt: string | undefined;
  if (tx.status === 'LUNAS' && tx.moduleType === 'SIPADU' && isValidPaymentSku(tx.sku)) {
    const dur = SKU_PRICING[tx.sku].durationMs;
    if (dur && tx.paid_at) {
      subscriptionExpiresAt = new Date(Date.parse(tx.paid_at) + dur).toISOString();
    }
  }

  const { approve_token: _hiddenApproveToken, ...safeTx } = tx;
  const isWaiting =
    tx.status === 'MENUNGGU_AKTIVASI' || tx.status === 'MENUNGGU_KONFIRMASI';
  return {
    ...safeTx,
    issued_token: tx.status === 'LUNAS' || isWaiting ? tx.issued_token : null,
    receipt_token: tx.status === 'LUNAS' ? tx.receipt_token : null,
    expired,
    revoked: false,
    autoApproved,
    remainingSeconds: tx.status === 'LUNAS' ? 0 : remainingSeconds,
    subscriptionExpiresAt,
  };
}

export async function checkBriTransactionStatusAsync(
  idTransaksiRaw: unknown,
  db: CpnsDatabase = defaultCpnsDb,
  env: NodeJS.ProcessEnv = process.env,
  opts?: { p?: unknown; s?: unknown }
): Promise<
  Omit<QrisBriTransactionRecord, 'approve_token'> & {
    expired: boolean;
    revoked?: boolean;
    autoApproved?: boolean;
    remainingSeconds?: number;
    subscriptionExpiresAt?: string;
  }
> {
  const idTransaksi = String(idTransaksiRaw ?? '').trim();
  const signedPs = opts?.p && opts?.s ? verifyStatelessOrderLink(opts.p, opts.s, env) : null;
  const resolvedId = idTransaksi || signedPs?.orderId || '';

  if (resolvedId) {
    const kvRevoked = await kvGetJson(`revoked_tx:${resolvedId}`, env);
    if (kvRevoked) {
      db.markOrderRevoked(
        resolvedId,
        typeof (kvRevoked as { revokedAt?: string }).revokedAt === 'string'
          ? (kvRevoked as { revokedAt: string }).revokedAt
          : new Date().toISOString()
      );
    }

    if (db.isOrderRevoked(resolvedId)) {
      const revTx = db.getQrisTransaction(resolvedId);
      const revBase = revTx || {
        id_transaksi: resolvedId,
        moduleType: (signedPs?.m === 'CPNS' ? 'CPNS' : 'SIPADU') as 'CPNS' | 'SIPADU',
        userId: signedPs?.uid || null,
        paket: signedPs?.pkg || 'Pesanan SIPADU',
        sku: signedPs?.sku || 'TIER_4K',
        documentId: signedPs?.doc || 'DOC-SIPADU',
        unlockedDocumentIds: signedPs?.docs || [signedPs?.doc || 'DOC-SIPADU'],
        schoolKey: signedPs?.sk,
        harga_dasar: signedPs?.amount || 0,
        kode_unik: 0,
        total_bayar: signedPs?.amount || 0,
        qris_dinamis: '',
        status: 'DIBATALKAN' as const,
        created_at: new Date().toISOString(),
        paid_at: null,
        confirmed_at: null,
        issued_token: null,
        receipt_token: null,
      };
      const { approve_token: _ignore, ...safeRev } = revBase as QrisBriTransactionRecord;
      return {
        ...safeRev,
        status: 'DIBATALKAN',
        issued_token: null,
        receipt_token: null,
        expired: false,
        revoked: true,
        remainingSeconds: 0,
      };
    }

    const kvApproved = (await kvGetJson(`approved_tx:${resolvedId}`, env)) as {
      orderId?: string;
      approvedAt?: string;
      token?: string;
    } | null;
    const kvTx = (await kvGetJson(`qris_tx:${resolvedId}`, env)) as QrisBriTransactionRecord | null;
    if (kvTx && kvTx.id_transaksi === resolvedId) {
      const localTx = db.getQrisTransaction(resolvedId);
      if (!localTx || (kvTx.status === 'LUNAS' && localTx.status !== 'LUNAS')) {
        db.saveQrisTransaction(kvTx);
      }
    }
    if (kvApproved?.orderId === resolvedId && kvApproved.token) {
      db.markOrderApproved(resolvedId, kvApproved.token, kvApproved.approvedAt);
    }
  }

  let existing = resolvedId ? db.getQrisTransaction(resolvedId) : null;

  // Early admin approval check (either local DB or KV approved_tx)
  if (resolvedId && (db.isOrderApproved(resolvedId) || existing?.status === 'LUNAS')) {
    if (!existing && signedPs) {
      existing = db.saveQrisTransaction({
        id_transaksi: signedPs.orderId,
        moduleType: signedPs.m === 'CPNS' ? 'CPNS' : 'SIPADU',
        userId: signedPs.uid || null,
        paket: signedPs.pkg,
        sku: signedPs.sku || (signedPs.m === 'CPNS' ? 'CPNS_REGULER' : 'TIER_4K'),
        documentId: signedPs.doc || `DOC-${signedPs.sku || 'SIPADU'}`,
        unlockedDocumentIds:
          Array.isArray(signedPs.docs) && signedPs.docs.length > 0
            ? signedPs.docs
            : [signedPs.doc || `DOC-${signedPs.sku || 'SIPADU'}`],
        schoolKey: signedPs.sk,
        harga_dasar: signedPs.amount,
        kode_unik: 0,
        total_bayar: signedPs.amount,
        qris_dinamis: '',
        status: 'LUNAS',
        created_at: new Date(signedPs.createdAt || Date.now()).toISOString(),
        paid_at: new Date().toISOString(),
        confirmed_at: new Date().toISOString(),
        activation_started_at: signedPs.createdAt || Date.now(),
        buyer_name: signedPs.bn || null,
        buyer_whatsapp: signedPs.wa || null,
        buyer_contact: signedPs.buyer || null,
        issued_token: null,
        receipt_token: null,
      });
    }
    if (existing && (existing.status !== 'LUNAS' || (!existing.receipt_token && existing.moduleType === 'SIPADU') || !existing.issued_token)) {
      const done = approveQrisBriTransactionByAdmin(resolvedId, db, env);
      await syncQrisTransactionToKv(done.transaction, env);
    }
    const finalStatus = checkBriTransactionStatus(resolvedId, db);
    return {
      ...finalStatus,
      remainingSeconds: 0,
      autoApproved: false,
    };
  }

  // Hybrid 30-second countdown check (from confirmation timestamp)
  const activationStartedAt =
    existing?.activation_started_at ??
    (existing?.status === 'MENUNGGU_AKTIVASI' || existing?.status === 'MENUNGGU_KONFIRMASI'
      ? Date.parse(existing.confirmed_at || existing.created_at)
      : null) ??
    (signedPs && signedPs.stage !== 'init' ? signedPs.createdAt : null);

  if (activationStartedAt && Number.isFinite(activationStartedAt) && activationStartedAt > 0) {
    const hybrid = evaluateHybridActivation({
      createdAtMs: activationStartedAt,
      isAdminApproved: false,
      isRevoked: false,
    });

    if (hybrid.active && hybrid.autoApproved) {
      if (!existing && signedPs) {
        existing = db.saveQrisTransaction({
          id_transaksi: signedPs.orderId,
          moduleType: signedPs.m === 'CPNS' ? 'CPNS' : 'SIPADU',
          userId: signedPs.uid || null,
          paket: signedPs.pkg,
          sku: signedPs.sku || (signedPs.m === 'CPNS' ? 'CPNS_REGULER' : 'TIER_4K'),
          documentId: signedPs.doc || `DOC-${signedPs.sku || 'SIPADU'}`,
          unlockedDocumentIds:
            Array.isArray(signedPs.docs) && signedPs.docs.length > 0
              ? signedPs.docs
              : [signedPs.doc || `DOC-${signedPs.sku || 'SIPADU'}`],
          schoolKey: signedPs.sk,
          harga_dasar: signedPs.amount,
          kode_unik: 0,
          total_bayar: signedPs.amount,
          qris_dinamis: '',
          status: 'MENUNGGU_AKTIVASI',
          created_at: new Date(activationStartedAt).toISOString(),
          paid_at: null,
          confirmed_at: new Date(activationStartedAt).toISOString(),
          activation_started_at: activationStartedAt,
          buyer_name: signedPs.bn || null,
          buyer_whatsapp: signedPs.wa || null,
          buyer_contact: signedPs.buyer || null,
          issued_token: null,
          receipt_token: null,
        });
      }
      if (existing) {
        const done = approveQrisBriTransactionByAdmin(existing.id_transaksi, db, env);
        await syncQrisTransactionToKv(done.transaction, env);
        const statusRes = checkBriTransactionStatus(existing.id_transaksi, db);
        return {
          ...statusRes,
          remainingSeconds: 0,
          autoApproved: true,
        };
      }
    }

    if (hybrid.status === 'MENUNGGU_AKTIVASI') {
      const mod: 'CPNS' | 'SIPADU' =
        (existing?.moduleType ?? signedPs?.m) === 'CPNS' ? 'CPNS' : 'SIPADU';
      const pkgName = existing?.paket ?? signedPs?.pkg ?? 'Paket SIPADU';
      const detToken =
        existing?.issued_token || deriveDeterministicToken(resolvedId, pkgName, mod, env);
      if (existing) {
        const { approve_token: _hiddenApproveToken, ...safeTx } = existing;
        return {
          ...safeTx,
          status: 'MENUNGGU_AKTIVASI',
          issued_token: detToken,
          receipt_token: null,
          expired: false,
          remainingSeconds: hybrid.remainingSeconds,
          activation_started_at: activationStartedAt,
        };
      }
      if (signedPs) {
        return {
          id_transaksi: signedPs.orderId,
          moduleType: mod,
          userId: signedPs.uid || null,
          paket: pkgName,
          sku: signedPs.sku || (mod === 'CPNS' ? 'CPNS_REGULER' : 'TIER_4K'),
          documentId: signedPs.doc || `DOC-${signedPs.sku || 'SIPADU'}`,
          unlockedDocumentIds:
            Array.isArray(signedPs.docs) && signedPs.docs.length > 0
              ? signedPs.docs
              : [signedPs.doc || `DOC-${signedPs.sku || 'SIPADU'}`],
          schoolKey: signedPs.sk,
          harga_dasar: signedPs.amount,
          kode_unik: 0,
          total_bayar: signedPs.amount,
          qris_dinamis: '',
          status: 'MENUNGGU_AKTIVASI',
          created_at: new Date(activationStartedAt).toISOString(),
          paid_at: null,
          confirmed_at: new Date(activationStartedAt).toISOString(),
          activation_started_at: activationStartedAt,
          buyer_name: signedPs.bn || null,
          buyer_whatsapp: signedPs.wa || null,
          buyer_contact: signedPs.buyer || null,
          issued_token: detToken,
          receipt_token: null,
          expired: false,
          remainingSeconds: hybrid.remainingSeconds,
        };
      }
    }
  }

  if (!existing && signedPs) {
    return {
      id_transaksi: signedPs.orderId,
      moduleType: signedPs.m === 'CPNS' ? 'CPNS' : 'SIPADU',
      userId: signedPs.uid || null,
      paket: signedPs.pkg,
      sku: signedPs.sku || (signedPs.m === 'CPNS' ? 'CPNS_REGULER' : 'TIER_4K'),
      documentId: signedPs.doc || `DOC-${signedPs.sku || 'SIPADU'}`,
      unlockedDocumentIds:
        Array.isArray(signedPs.docs) && signedPs.docs.length > 0
          ? signedPs.docs
          : [signedPs.doc || `DOC-${signedPs.sku || 'SIPADU'}`],
      schoolKey: signedPs.sk,
      harga_dasar: signedPs.amount,
      kode_unik: 0,
      total_bayar: signedPs.amount,
      qris_dinamis: '',
      status: 'PENDING',
      created_at: new Date().toISOString(),
      paid_at: null,
      confirmed_at: null,
      issued_token: null,
      receipt_token: null,
      expired: false,
      remainingSeconds: Math.ceil(AUTO_APPROVE_WAIT_MS / 1000),
    };
  }
  return checkBriTransactionStatus(resolvedId, db);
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
  fromWaConfirm?: unknown;
  p?: unknown;
  s?: unknown;
}

export function confirmBuyerTransfer(
  input: ConfirmTransferInput,
  cpnsUser: CpnsUserRecord | null,
  db: CpnsDatabase = defaultCpnsDb,
  env: NodeJS.ProcessEnv = process.env
): QrisBriTransactionRecord & {
  p: string;
  s: string;
  revokeSig: string;
  remainingSeconds: number;
} {
  const fromWaConfirm = input.fromWaConfirm === true;
  const buyerNameInput = String(input.buyerName ?? cpnsUser?.namaLengkap ?? '')
    .replace(/[\r\n\t]+/g, ' ')
    .trim()
    .slice(0, 100);
  const rawWaInput = String(input.buyerWhatsapp ?? cpnsUser?.whatsapp ?? '')
    .replace(/[\r\n\t]+/g, ' ')
    .trim()
    .slice(0, 60);
  const rawContactInput = String(
    input.buyerContact ??
      (cpnsUser ? `${cpnsUser.email} / ${cpnsUser.whatsapp}` : rawWaInput)
  )
    .replace(/[\r\n\t]+/g, ' ')
    .trim()
    .slice(0, 140);
  const waDigits = rawWaInput.replace(/[^\d]/g, '');

  if (!fromWaConfirm) {
    if (buyerNameInput.length < 2) {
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
  }

  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();
  const signedPs = input.p && input.s ? verifyStatelessOrderLink(input.p, input.s, env) : null;
  const idTransaksiRaw = String(input.id_transaksi ?? '').trim() || signedPs?.orderId || '';

  if (idTransaksiRaw && db.isOrderRevoked(idTransaksiRaw)) {
    throw new FriendlyApiError(
      'Transaksi ini telah DIBATALKAN oleh Admin karena dana tidak masuk ke BRImerchant.',
      403,
      false,
      'FORBIDDEN_403'
    );
  }

  let existing = idTransaksiRaw ? db.getQrisTransaction(idTransaksiRaw) : null;
  if (!existing && signedPs) {
    existing = db.saveQrisTransaction({
      id_transaksi: signedPs.orderId,
      moduleType: signedPs.m === 'CPNS' ? 'CPNS' : 'SIPADU',
      userId: signedPs.uid || cpnsUser?.userId || null,
      paket: signedPs.pkg,
      sku: signedPs.sku || (signedPs.m === 'CPNS' ? 'CPNS_REGULER' : 'TIER_4K'),
      documentId: signedPs.doc || `DOC-${signedPs.sku || 'SIPADU'}`,
      unlockedDocumentIds:
        Array.isArray(signedPs.docs) && signedPs.docs.length > 0
          ? signedPs.docs
          : [signedPs.doc || `DOC-${signedPs.sku || 'SIPADU'}`],
      schoolKey: signedPs.sk,
      harga_dasar: signedPs.amount,
      kode_unik: 0,
      total_bayar: signedPs.amount,
      qris_dinamis: '',
      status: 'PENDING',
      created_at: nowIso,
      paid_at: null,
      confirmed_at: null,
      activation_started_at: null,
      buyer_name: buyerNameInput || signedPs.bn || null,
      buyer_whatsapp: rawWaInput || signedPs.wa || null,
      buyer_contact: rawContactInput || signedPs.buyer || null,
      issued_token: null,
      receipt_token: null,
    });
  }

  if (existing) {
    const startedAt = existing.activation_started_at || nowMs;
    const detToken =
      existing.issued_token ||
      deriveDeterministicToken(existing.id_transaksi, existing.paket, existing.moduleType, env);
    if (buyerNameInput) existing.buyer_name = buyerNameInput;
    if (rawWaInput) existing.buyer_whatsapp = rawWaInput;
    if (rawContactInput || rawWaInput) existing.buyer_contact = rawContactInput || rawWaInput;
    existing.issued_token = detToken;

    if (existing.status !== 'LUNAS') {
      existing.status = 'MENUNGGU_AKTIVASI';
      existing.confirmed_at = existing.confirmed_at || nowIso;
      existing.activation_started_at = startedAt;
    }
    const saved = db.saveQrisTransaction(existing);
    const signedFresh = signStatelessOrderLink(
      {
        pkg: saved.paket,
        amount: saved.total_bayar,
        buyer: saved.buyer_contact || saved.buyer_whatsapp || saved.buyer_name || '',
        orderId: saved.id_transaksi,
        createdAt: saved.activation_started_at || startedAt,
        sku: saved.sku,
        moduleType: saved.moduleType,
        documentId: saved.documentId,
        unlockedDocumentIds: saved.unlockedDocumentIds,
        schoolKey: saved.schoolKey,
        userId: saved.userId,
        buyer_name: saved.buyer_name || undefined,
        buyer_whatsapp: saved.buyer_whatsapp || undefined,
      },
      env
    );
    const evalNow = evaluateHybridActivation({
      createdAtMs: saved.activation_started_at || startedAt,
      isAdminApproved: saved.status === 'LUNAS',
      isRevoked: false,
      nowMs,
    });
    return {
      ...saved,
      p: signedFresh.p,
      s: signedFresh.s,
      revokeSig: signRevokeLink(saved.id_transaksi, env),
      remainingSeconds: evalNow.remainingSeconds,
    };
  }

  const buyerName = buyerNameInput || 'Pembeli SIPADU';
  const rawWa = rawWaInput || '-';
  const rawContact = rawContactInput || rawWa;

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
    `BRI-${nowMs}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
  const detToken = deriveDeterministicToken(idTransaksi, paket, moduleType, env);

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
    status: 'MENUNGGU_AKTIVASI',
    created_at: nowIso,
    paid_at: null,
    confirmed_at: nowIso,
    activation_started_at: nowMs,
    buyer_name: buyerName,
    buyer_whatsapp: rawWa,
    buyer_contact: rawContact,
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
        buyer_contact: rawContact,
      },
      env
    ),
    issued_token: detToken,
    receipt_token: null,
  };

  const savedCreated = db.saveQrisTransaction(created);
  const signedFresh = signStatelessOrderLink(
    {
      pkg: paket,
      amount: totalBayar,
      buyer: rawContact,
      orderId: idTransaksi,
      createdAt: nowMs,
      sku,
      moduleType,
      documentId,
      unlockedDocumentIds,
      schoolKey,
      userId,
      buyer_name: buyerName,
      buyer_whatsapp: rawWa,
    },
    env
  );
  return {
    ...savedCreated,
    p: signedFresh.p,
    s: signedFresh.s,
    revokeSig: signRevokeLink(idTransaksi, env),
    remainingSeconds: Math.ceil(AUTO_APPROVE_WAIT_MS / 1000),
  };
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

  db.clearOrderRevoked(idTransaksi);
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
    db.markOrderApproved(target.id_transaksi, target.issued_token, target.paid_at || new Date().toISOString());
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
    const cpnsToken = deriveDeterministicToken(target.id_transaksi, target.paket || pkg.name, 'CPNS', env);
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
    db.markOrderApproved(target.id_transaksi, cpnsToken, paidIso);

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
  const sipaduToken = deriveDeterministicToken(
    target.id_transaksi,
    target.paket || SKU_PRICING[sku].label,
    'SIPADU',
    env
  );
  const receiptToken = issueReceiptToken(
    {
      merchantOrderId: target.id_transaksi,
      sku,
      documentId: target.documentId,
      unlockedDocumentIds: target.unlockedDocumentIds,
      schoolKey: target.schoolKey,
      amount: target.total_bayar,
      reference: sipaduToken,
      paidAt: paidIso,
      subscriptionExpiresAt,
    },
    tokenSecret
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
  db.markOrderApproved(target.id_transaksi, sipaduToken, paidIso);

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
  env: NodeJS.ProcessEnv = process.env,
  ps?: { p?: unknown; s?: unknown }
): {
  transaction: QrisBriTransactionRecord;
  tokenType: 'CPNS2026' | 'SIPADU';
  token: string;
  receiptToken: string | null;
  detail: string;
} {
  const signedPs = ps?.p && ps?.s ? verifyStatelessOrderLink(ps.p, ps.s, env) : null;
  const idTransaksi = String(idTransaksiRaw ?? '').trim() || signedPs?.orderId || '';
  const approveKey = String(approveKeyRaw ?? '').trim() || String(ps?.s ?? '').trim();

  if (!idTransaksi || (!approveKey && !signedPs)) {
    throw new FriendlyApiError(
      'Parameter persetujuan transaksi wajib disertakan.',
      400,
      false,
      'VALIDATION_400'
    );
  }

  let target = db.getQrisTransaction(idTransaksi);
  const statelessPayload = approveKey ? verifyApproveKey(idTransaksi, approveKey, env) : null;

  if (!statelessPayload && !signedPs) {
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
  } else if (signedPs) {
    if (!target) {
      target = {
        id_transaksi: signedPs.orderId,
        moduleType: signedPs.m === 'CPNS' ? 'CPNS' : 'SIPADU',
        userId: signedPs.uid || null,
        paket: signedPs.pkg,
        sku: signedPs.sku || (signedPs.m === 'CPNS' ? 'CPNS_REGULER' : 'TIER_4K'),
        documentId: signedPs.doc || 'DOC-SIPADU',
        unlockedDocumentIds:
          Array.isArray(signedPs.docs) && signedPs.docs.length > 0
            ? signedPs.docs
            : [signedPs.doc || 'DOC-SIPADU'],
        schoolKey: signedPs.sk || undefined,
        harga_dasar: Number(signedPs.amount || 0),
        kode_unik: 0,
        total_bayar: Number(signedPs.amount || 0),
        qris_dinamis: '',
        status: 'PENDING',
        created_at: new Date().toISOString(),
        paid_at: null,
        confirmed_at: null,
        buyer_name: signedPs.bn || null,
        buyer_whatsapp: signedPs.wa || null,
        buyer_contact: signedPs.buyer || null,
        approve_token: approveKey,
        issued_token: null,
        receipt_token: null,
      };
      db.saveQrisTransaction(target);
    }
  } else if (statelessPayload && !target) {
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
      created_at: new Date().toISOString(),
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
  } else if (statelessPayload && target) {
    if (!target.buyer_name && statelessPayload.bn) target.buyer_name = statelessPayload.bn;
    if (!target.buyer_whatsapp && statelessPayload.bw) target.buyer_whatsapp = statelessPayload.bw;
    if (!target.buyer_contact && statelessPayload.bc) target.buyer_contact = statelessPayload.bc;
    db.saveQrisTransaction(target);
  }

  return approveQrisBriTransactionByAdmin(idTransaksi, db, env);
}
