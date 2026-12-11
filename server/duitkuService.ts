import crypto from 'node:crypto';
import QRCode from 'qrcode';
import type { StorePaymentMethodCode } from '../shared/sipaduPackages.ts';
import { FriendlyApiError } from '../src/utils/apiClient.ts';
import { kvGetJson, kvSetJson } from './_qrisShared.js';
import { defaultCpnsDb, type CpnsDatabase, type StoreOrderRecord } from './cpnsDatabase.ts';
import { adminGenerateToken } from './cpnsService.ts';
import { createStoreCheckoutOrder, signStoreInvoiceToken } from './storeService.ts';

export type DuitkuEnvironment = 'sandbox' | 'production';

export const DUITKU_SANDBOX_INQUIRY_URL =
  'https://sandbox.duitku.com/webapi/api/merchant/v2/inquiry';
export const DUITKU_PRODUCTION_INQUIRY_URL =
  'https://passport.duitku.com/webapi/api/merchant/v2/inquiry';

export const DEFAULT_DUITKU_CALLBACK_URL = 'https://sipadu.my.id/api/duitku-callback';
export const DEFAULT_DUITKU_RETURN_URL = 'https://sipadu.my.id/invoice';

export interface DuitkuConfig {
  configured: boolean;
  merchantCode: string;
  apiKey: string;
  envMode: DuitkuEnvironment;
  inquiryUrl: string;
  callbackUrl: string;
  returnUrl: string;
}

export interface DuitkuInquiryFetchResponse {
  statusCode?: string;
  statusMessage?: string;
  merchantCode?: string;
  reference?: string;
  paymentUrl?: string;
  vaNumber?: string;
  qrString?: string;
  amount?: string | number;
}

export type DuitkuFetchFn = (
  url: string,
  init: {
    method: 'POST';
    headers: Record<string, string>;
    body: string;
  }
) => Promise<{
  ok: boolean;
  status: number;
  text: () => Promise<string>;
}>;

function cleanEnvValue(raw: unknown): string {
  return String(raw ?? '')
    .trim()
    .replace(/^['"]+|['"]+$/g, '');
}

export function resolveDuitkuConfig(env: NodeJS.ProcessEnv = process.env): DuitkuConfig {
  const merchantCode = cleanEnvValue(env.DUITKU_MERCHANT_CODE);
  const apiKey = cleanEnvValue(env.DUITKU_API_KEY);
  const rawEnvMode = cleanEnvValue(env.DUITKU_ENV).toLowerCase();
  const envMode: DuitkuEnvironment = rawEnvMode === 'production' ? 'production' : 'sandbox';
  const inquiryUrl =
    envMode === 'production' ? DUITKU_PRODUCTION_INQUIRY_URL : DUITKU_SANDBOX_INQUIRY_URL;

  const callbackUrl = cleanEnvValue(env.DUITKU_CALLBACK_URL) || DEFAULT_DUITKU_CALLBACK_URL;
  const returnUrl = cleanEnvValue(env.DUITKU_RETURN_URL) || DEFAULT_DUITKU_RETURN_URL;

  return {
    configured: Boolean(merchantCode && apiKey),
    merchantCode,
    apiKey,
    envMode,
    inquiryUrl,
    callbackUrl,
    returnUrl,
  };
}

/**
 * Duitku API v2 Create Inquiry Signature:
 * MD5(merchantCode + merchantOrderId + paymentAmount + apiKey)
 */
export function computeDuitkuInquirySignature(params: {
  merchantCode: string;
  merchantOrderId: string;
  paymentAmount: number;
  apiKey: string;
}): string {
  const raw = `${params.merchantCode}${params.merchantOrderId}${Math.round(params.paymentAmount)}${params.apiKey}`;
  return crypto.createHash('md5').update(raw, 'utf8').digest('hex');
}

/**
 * Duitku API v2 Callback Signature:
 * MD5(merchantCode + amount + merchantOrderId + apiKey)
 */
export function computeDuitkuCallbackSignature(params: {
  merchantCode: string;
  amount: string | number;
  merchantOrderId: string;
  apiKey: string;
}): string {
  const raw = `${params.merchantCode}${String(params.amount)}${params.merchantOrderId}${params.apiKey}`;
  return crypto.createHash('md5').update(raw, 'utf8').digest('hex');
}

export function verifyDuitkuCallbackSignature(
  providedSignature: unknown,
  expectedSignature: string
): boolean {
  const normalizedProvided = String(providedSignature ?? '').trim().toLowerCase();
  const normalizedExpected = expectedSignature.trim().toLowerCase();
  if (!normalizedProvided || normalizedProvided.length !== normalizedExpected.length) {
    return false;
  }
  if (!/^[0-9a-f]{32}$/.test(normalizedProvided)) {
    return false;
  }
  return crypto.timingSafeEqual(
    Buffer.from(normalizedProvided, 'utf8'),
    Buffer.from(normalizedExpected, 'utf8')
  );
}

export function mapStoreMethodToDuitkuPaymentCode(
  code: StorePaymentMethodCode | string,
  env: NodeJS.ProcessEnv = process.env
): string | null {
  switch (code) {
    case 'DUITKU_VA_BCA':
      return 'BC';
    case 'DUITKU_VA_BNI':
      return 'I1';
    case 'DUITKU_VA_BRI':
      return 'BR';
    case 'DUITKU_QRIS':
      return cleanEnvValue(env.DUITKU_QRIS_PAYMENT_METHOD) || 'NQ';
    case 'DUITKU_EWALLET':
      return cleanEnvValue(env.DUITKU_EWALLET_PAYMENT_METHOD) || 'OV';
    default:
      return null;
  }
}

function sanitizeHttpsUrl(rawUrl: unknown): string | null {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) return null;
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'https:') return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

async function defaultDuitkuFetch(
  url: string,
  init: { method: 'POST'; headers: Record<string, string>; body: string }
) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  try {
    return await fetch(url, {
      ...init,
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timeout);
  }
}

export async function createDuitkuInvoiceForCheckout(
  input: Record<string, unknown>,
  options: {
    db?: CpnsDatabase;
    env?: NodeJS.ProcessEnv;
    now?: Date | number;
    fetchFn?: DuitkuFetchFn;
  } = {}
): Promise<{
  mode: 'DUITKU_LIVE' | 'MANUAL_FALLBACK';
  fallbackReason?: string;
  order: StoreOrderRecord;
  invoiceToken: string;
  instructions: string[];
  qrImageUrl: string | null;
  paymentUrl: string | null;
  vaNumber: string | null;
  qrString: string | null;
  reference: string | null;
}> {
  const db = options.db ?? defaultCpnsDb;
  const env = options.env ?? process.env;
  const fetchFn = options.fetchFn ?? defaultDuitkuFetch;

  const baseCheckout = await createStoreCheckoutOrder(input, {
    db,
    env,
    now: options.now,
  });

  const duitkuConfig = resolveDuitkuConfig(env);
  const duitkuMethodCode = mapStoreMethodToDuitkuPaymentCode(
    baseCheckout.order.paymentMethodCode,
    env
  );

  // If user chose Manual Bank Transfer OR Duitku credentials are not configured yet,
  // gracefully return manual bank/QRIS fallback instructions without throwing an error.
  if (
    baseCheckout.order.paymentProviderGroup !== 'DUITKU_GATEWAY' ||
    !duitkuMethodCode ||
    !duitkuConfig.configured
  ) {
    const reason =
      baseCheckout.order.paymentProviderGroup !== 'DUITKU_GATEWAY'
        ? undefined
        : 'Kredensial DUITKU_MERCHANT_CODE / DUITKU_API_KEY belum diisi di server; transaksi dialihkan ke mode transfer manual.';
    return {
      mode: 'MANUAL_FALLBACK',
      fallbackReason: reason,
      order: baseCheckout.order,
      invoiceToken: baseCheckout.invoiceToken,
      instructions: baseCheckout.instructions,
      qrImageUrl: baseCheckout.qrImageUrl,
      paymentUrl: null,
      vaNumber:
        baseCheckout.order.paymentMethodCode === 'DUITKU_QRIS'
          ? null
          : baseCheckout.order.destinationAccountNumber,
      qrString: baseCheckout.order.qrisString ?? null,
      reference: null,
    };
  }

  const order = baseCheckout.order;
  const fullName = `${order.billing.firstName} ${order.billing.lastName}`.trim();
  const signature = computeDuitkuInquirySignature({
    merchantCode: duitkuConfig.merchantCode,
    merchantOrderId: order.orderCode,
    paymentAmount: order.totalAmount,
    apiKey: duitkuConfig.apiKey,
  });

  const inquiryBody = {
    merchantCode: duitkuConfig.merchantCode,
    paymentAmount: order.totalAmount,
    paymentMethod: duitkuMethodCode,
    merchantOrderId: order.orderCode,
    productDetails: order.packageName,
    additionalParam: order.packageId,
    merchantUserId: order.billing.email,
    customerVaName: fullName.slice(0, 50),
    email: order.billing.email,
    phoneNumber: order.billing.phone,
    itemDetails: [
      {
        name: order.packageName.slice(0, 50),
        price: order.totalAmount,
        quantity: 1,
      },
    ],
    customerDetail: {
      firstName: order.billing.firstName,
      lastName: order.billing.lastName,
      email: order.billing.email,
      phoneNumber: order.billing.phone,
      billingAddress: {
        firstName: order.billing.firstName,
        lastName: order.billing.lastName,
        address: order.billing.address,
        city: order.billing.city,
        postalCode: order.billing.postalCode,
        phone: order.billing.phone,
        countryCode: 'ID',
      },
    },
    callbackUrl: duitkuConfig.callbackUrl,
    returnUrl: duitkuConfig.returnUrl,
    signature,
    expiryPeriod: 1440,
  };

  let responseData: DuitkuInquiryFetchResponse;
  try {
    const resp = await fetchFn(duitkuConfig.inquiryUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(inquiryBody),
    });

    const rawText = await resp.text();
    try {
      responseData = rawText ? (JSON.parse(rawText) as DuitkuInquiryFetchResponse) : {};
    } catch {
      throw new FriendlyApiError(
        'Respons gateway Duitku tidak berformat JSON yang valid.',
        502,
        true,
        'UPSTREAM_502'
      );
    }

    if (!resp.ok || (responseData.statusCode && responseData.statusCode !== '00')) {
      throw new FriendlyApiError(
        responseData.statusMessage ||
          `Permintaan ke gateway Duitku ditolak (HTTP ${resp.status}).`,
        502,
        true,
        'UPSTREAM_502'
      );
    }
  } catch (err) {
    if (err instanceof FriendlyApiError) throw err;
    throw new FriendlyApiError(
      'Tidak dapat terhubung ke server Payment Gateway Duitku. Silakan coba ulang atau gunakan Transfer Bank Manual.',
      502,
      true,
      'UPSTREAM_502'
    );
  }

  const paymentUrl = sanitizeHttpsUrl(responseData.paymentUrl);
  const vaNumber =
    typeof responseData.vaNumber === 'string' && responseData.vaNumber.trim()
      ? responseData.vaNumber.trim()
      : null;
  const qrString =
    typeof responseData.qrString === 'string' && responseData.qrString.trim()
      ? responseData.qrString.trim()
      : order.qrisString ?? null;
  const reference =
    typeof responseData.reference === 'string' && responseData.reference.trim()
      ? responseData.reference.trim()
      : null;

  let qrImageUrl = baseCheckout.qrImageUrl;
  if (qrString && (qrString !== order.qrisString || !qrImageUrl)) {
    qrImageUrl = await QRCode.toDataURL(qrString, {
      width: 260,
      margin: 2,
      errorCorrectionLevel: 'M',
      color: { dark: '#0B192C', light: '#ffffff' },
    }).catch(() => qrImageUrl);
  }

  const updatedOrder: StoreOrderRecord = {
    ...order,
    destinationAccountNumber: vaNumber || order.destinationAccountNumber,
    qrisString: qrString ?? order.qrisString,
    paymentUrl,
    duitkuReference: reference,
    duitkuEnv: duitkuConfig.envMode,
    duitkuPaymentMethod: duitkuMethodCode,
  };

  db.saveStoreOrder(updatedOrder);
  await kvSetJson(`store_inv:${updatedOrder.orderCode}`, updatedOrder).catch(() => {});

  const refreshedToken = signStoreInvoiceToken(updatedOrder, env);

  return {
    mode: 'DUITKU_LIVE',
    order: updatedOrder,
    invoiceToken: refreshedToken,
    instructions: baseCheckout.instructions,
    qrImageUrl,
    paymentUrl,
    vaNumber,
    qrString,
    reference,
  };
}

function activateStoreOrderPackages(
  order: StoreOrderRecord,
  db: CpnsDatabase,
  env: NodeJS.ProcessEnv,
  nowMs: number
): {
  primaryToken: string;
  activatedTokens: {
    cpnsToken?: string | null;
    skbToken?: string | null;
    sipaduToken?: string | null;
  };
} {
  const fullName = `${order.billing.firstName} ${order.billing.lastName}`.trim() || 'Peserta SIPADU';
  const email = order.billing.email;
  const whatsapp = order.billing.phone;
  const nowIso = new Date(nowMs).toISOString();

  let cpnsToken: string | null = null;
  let skbToken: string | null = null;
  let sipaduToken: string | null = null;

  if (order.packageId === 'PAKET_SKD_2026' || order.packageId === 'PAKET_BUNDLING_LENGKAP') {
    const generatedCpns = adminGenerateToken(
      {
        mode: 'direct_cpns',
        cpnsSku: 'CPNS_INTENSIF',
        email,
        namaLengkap: fullName,
        whatsapp,
      },
      db,
      env
    );
    cpnsToken = generatedCpns.token;
  }

  if (order.packageId === 'PAKET_SKB_HOTS' || order.packageId === 'PAKET_BUNDLING_LENGKAP') {
    const shortSkbCode = `SKB-DUITKU-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    db.saveSkbAccessToken({
      skbToken: shortSkbCode,
      userId: email,
      namaPeserta: fullName,
      jabatan: 'Guru Ahli Pertama',
      jenjang: 'SD',
      targetSoal: 100,
      skdSessionId: order.orderCode,
      passedAll: true,
      issuedAt: nowIso,
    });
    skbToken = shortSkbCode;
  }

  if (order.packageId === 'PAKET_BUNDLING_LENGKAP') {
    const generatedSipadu = adminGenerateToken(
      {
        mode: 'direct_sipadu',
        sipaduSku: 'SCHOOL_ALL_IN_ONE',
        email,
        namaLengkap: fullName,
        schoolName: order.billing.city || 'Satuan Pendidikan',
      },
      db,
      env
    );
    sipaduToken = generatedSipadu.token;
  }

  const primaryToken =
    (order.packageId === 'PAKET_SKD_2026' && cpnsToken) ||
    (order.packageId === 'PAKET_SKB_HOTS' && skbToken) ||
    sipaduToken ||
    cpnsToken ||
    skbToken ||
    `SIPADU-${order.orderCode}`;

  return {
    primaryToken,
    activatedTokens: {
      cpnsToken,
      skbToken,
      sipaduToken,
    },
  };
}

export async function processDuitkuCallback(
  payload: Record<string, unknown>,
  options: {
    db?: CpnsDatabase;
    env?: NodeJS.ProcessEnv;
    now?: Date | number;
  } = {}
): Promise<{
  received: true;
  merchantOrderId: string;
  resultCode: string;
  status: 'PAID' | 'PENDING' | 'EXPIRED';
  reference: string | null;
  issuedAccessToken: string | null;
  alreadyPaid: boolean;
}> {
  const db = options.db ?? defaultCpnsDb;
  const env = options.env ?? process.env;
  const nowMs =
    options.now instanceof Date
      ? options.now.getTime()
      : typeof options.now === 'number'
        ? options.now
        : Date.now();

  const duitkuConfig = resolveDuitkuConfig(env);
  if (!duitkuConfig.configured) {
    throw new FriendlyApiError(
      'Konfigurasi server Duitku (DUITKU_MERCHANT_CODE / DUITKU_API_KEY) belum diatur.',
      503,
      false,
      'VALIDATION_400'
    );
  }

  const merchantCode = String(payload.merchantCode ?? '').trim();
  const amountRaw = String(payload.amount ?? '').trim();
  const merchantOrderId = String(payload.merchantOrderId ?? '').trim().toUpperCase();
  const resultCode = String(payload.resultCode ?? '').trim();
  const signature = String(payload.signature ?? '').trim();
  const reference =
    typeof payload.reference === 'string' && payload.reference.trim()
      ? payload.reference.trim()
      : null;

  if (!merchantCode || !amountRaw || !merchantOrderId || !resultCode || !signature) {
    throw new FriendlyApiError(
      'Payload callback Duitku tidak lengkap.',
      400,
      false,
      'VALIDATION_400'
    );
  }

  if (merchantCode !== duitkuConfig.merchantCode) {
    throw new FriendlyApiError(
      'Merchant Code callback Duitku tidak cocok.',
      403,
      false,
      'VALIDATION_400'
    );
  }

  const expectedSig = computeDuitkuCallbackSignature({
    merchantCode,
    amount: amountRaw,
    merchantOrderId,
    apiKey: duitkuConfig.apiKey,
  });

  if (!verifyDuitkuCallbackSignature(signature, expectedSig)) {
    throw new FriendlyApiError(
      'Signature MD5 callback Duitku tidak valid.',
      403,
      false,
      'VALIDATION_400'
    );
  }

  let order = db.getStoreOrder(merchantOrderId);
  if (!order) {
    const kvOrder = (await kvGetJson(`store_inv:${merchantOrderId}`, env).catch(
      () => null
    )) as StoreOrderRecord | null;
    if (kvOrder) {
      order = kvOrder;
      db.saveStoreOrder(kvOrder);
    }
  }

  if (!order) {
    throw new FriendlyApiError(
      `Pesanan ${merchantOrderId} tidak ditemukan di database SIPADU.`,
      404,
      false,
      'NOT_FOUND_404'
    );
  }

  const numericAmount = Math.round(Number(amountRaw));
  if (!Number.isFinite(numericAmount) || numericAmount !== order.totalAmount) {
    throw new FriendlyApiError(
      'Nominal pembayaran pada callback Duitku tidak sesuai dengan total tagihan pesanan.',
      400,
      false,
      'VALIDATION_400'
    );
  }

  if (resultCode !== '00') {
    return {
      received: true,
      merchantOrderId: order.orderCode,
      resultCode,
      status: order.status,
      reference,
      issuedAccessToken: order.issuedAccessToken ?? null,
      alreadyPaid: order.status === 'PAID',
    };
  }

  if (order.status === 'PAID' && order.issuedAccessToken) {
    return {
      received: true,
      merchantOrderId: order.orderCode,
      resultCode,
      status: 'PAID',
      reference: order.duitkuReference ?? reference,
      issuedAccessToken: order.issuedAccessToken,
      alreadyPaid: true,
    };
  }

  const activation = activateStoreOrderPackages(order, db, env, nowMs);
  const paidAt = new Date(nowMs).toISOString();

  const paidOrder: StoreOrderRecord = {
    ...order,
    status: 'PAID',
    paidAt,
    duitkuReference: reference ?? order.duitkuReference ?? null,
    issuedAccessToken: activation.primaryToken,
    activatedTokens: activation.activatedTokens,
  };

  db.saveStoreOrder(paidOrder);
  db.markOrderApproved(paidOrder.orderCode, activation.primaryToken, paidAt);
  await kvSetJson(`store_inv:${paidOrder.orderCode}`, paidOrder).catch(() => {});

  if (activation.activatedTokens.skbToken) {
    const skbRec = db.getSkbAccessToken(activation.activatedTokens.skbToken);
    if (skbRec) {
      await kvSetJson(`skb_tok:${skbRec.skbToken}`, skbRec).catch(() => {});
    }
  }

  return {
    received: true,
    merchantOrderId: paidOrder.orderCode,
    resultCode,
    status: 'PAID',
    reference: paidOrder.duitkuReference ?? null,
    issuedAccessToken: paidOrder.issuedAccessToken ?? null,
    alreadyPaid: false,
  };
}
