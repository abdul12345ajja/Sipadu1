import crypto from 'node:crypto';
import QRCode from 'qrcode';
import {
  formatIdrCurrency,
  getCatalogPackageById,
  getPaymentMethodOption,
  isPromoActive,
  PROMO_BADGE_TEXT,
  PROMO_END_DATE,
  resolvePackagePricing,
  SIPADU_DIGITAL_PACKAGES,
  STORE_PAYMENT_METHODS,
  STORE_SERVICE_FEE_IDR,
  type StorePaymentMethodCode,
} from '../shared/sipaduPackages.ts';
import { FriendlyApiError } from '../src/utils/apiClient.ts';
import { convertStaticQrisToDynamic } from '../src/utils/qrisDynamic.ts';
import { getPaymentSecret, kvGetJson, kvSetJson } from './_qrisShared.js';
import {
  defaultCpnsDb,
  type ContactSupportTicketRecord,
  type CpnsDatabase,
  type StoreBillingDetails,
  type StoreOrderRecord,
} from './cpnsDatabase.ts';
import { getEffectiveStaticQrisConfig } from './qrisBriService.ts';

const STORE_INVOICE_EXPIRY_MS = 24 * 60 * 60 * 1000;

export function signStoreInvoiceToken(order: StoreOrderRecord, env: NodeJS.ProcessEnv): string {
  const secret = getPaymentSecret(env);
  const payload = Buffer.from(
    JSON.stringify({
      t: 'sipadu_store_inv_v1',
      order,
    }),
    'utf8'
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifyStoreInvoiceToken(
  token: unknown,
  expectedOrderCode: string | undefined,
  env: NodeJS.ProcessEnv
): StoreOrderRecord | null {
  if (typeof token !== 'string' || !token.includes('.')) return null;
  const parts = token.split('.');
  if (parts.length !== 2 || !parts[0] || !parts[1]) return null;
  const [payload, sig] = parts;
  const secret = getPaymentSecret(env);
  const expectedSig = crypto.createHmac('sha256', secret).update(payload).digest('base64url');
  const bufA = Buffer.from(sig, 'utf8');
  const bufB = Buffer.from(expectedSig, 'utf8');
  if (bufA.length !== bufB.length || !crypto.timingSafeEqual(bufA, bufB)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      t?: string;
      order?: StoreOrderRecord;
    };
    if (parsed.t !== 'sipadu_store_inv_v1' || !parsed.order?.orderCode) return null;
    if (
      expectedOrderCode &&
      parsed.order.orderCode.toUpperCase() !== expectedOrderCode.trim().toUpperCase()
    ) {
      return null;
    }
    return parsed.order;
  } catch {
    return null;
  }
}

function cleanStr(val: unknown, maxLen = 180): string {
  return String(val ?? '')
    .replace(/[\r\n\t]+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

function resolveDestinationAccount(
  methodCode: StorePaymentMethodCode,
  orderCode: string,
  env: NodeJS.ProcessEnv
): {
  accountNumber: string;
  accountName: string;
  bankLabel: string;
} {
  const suffixDigits = crypto
    .createHash('sha256')
    .update(orderCode)
    .digest('hex')
    .replace(/[^\d]/g, '')
    .slice(0, 8)
    .padEnd(8, '4');

  switch (methodCode) {
    case 'MANUAL_BCA':
      return {
        accountNumber: cleanStr(env.STORE_BANK_BCA_ACCOUNT, 40) || '8210-4489-12',
        accountName: cleanStr(env.STORE_BANK_ACCOUNT_HOLDER, 80) || 'SIPADU Digital Pendidikan',
        bankLabel: 'Bank BCA (Transfer Manual)',
      };
    case 'MANUAL_BRI':
      return {
        accountNumber: cleanStr(env.STORE_BANK_BRI_ACCOUNT, 40) || '0074-0102-8841-508',
        accountName: cleanStr(env.STORE_BANK_ACCOUNT_HOLDER, 80) || 'SIPADU Digital Pendidikan',
        bankLabel: 'Bank BRI (Transfer Manual)',
      };
    case 'MANUAL_BNI':
      return {
        accountNumber: cleanStr(env.STORE_BANK_BNI_ACCOUNT, 40) || '1482-9901-73',
        accountName: cleanStr(env.STORE_BANK_ACCOUNT_HOLDER, 80) || 'SIPADU Digital Pendidikan',
        bankLabel: 'Bank BNI (Transfer Manual)',
      };
    case 'MANUAL_MANDIRI':
      return {
        accountNumber: cleanStr(env.STORE_BANK_MANDIRI_ACCOUNT, 40) || '106-00-1492817-4',
        accountName: cleanStr(env.STORE_BANK_ACCOUNT_HOLDER, 80) || 'SIPADU Digital Pendidikan',
        bankLabel: 'Bank Mandiri (Transfer Manual)',
      };
    case 'DUITKU_VA_BCA':
      return {
        accountNumber: `700701${suffixDigits}`,
        accountName: 'Duitku · SIPADU Digital Pendidikan',
        bankLabel: 'BCA Virtual Account (Duitku)',
      };
    case 'DUITKU_VA_BNI':
      return {
        accountNumber: `800802${suffixDigits}`,
        accountName: 'Duitku · SIPADU Digital Pendidikan',
        bankLabel: 'BNI Virtual Account (Duitku)',
      };
    case 'DUITKU_VA_BRI':
      return {
        accountNumber: `262150${suffixDigits}`,
        accountName: 'Duitku · SIPADU Digital Pendidikan',
        bankLabel: 'BRI Virtual Account / BRIVA (Duitku)',
      };
    case 'DUITKU_QRIS':
      return {
        accountNumber: orderCode,
        accountName: 'SIPADU Digital Pendidikan · QRIS Duitku',
        bankLabel: 'QRIS Nasional (Duitku)',
      };
    case 'DUITKU_EWALLET':
      return {
        accountNumber: `EW-SIP-${suffixDigits}`,
        accountName: 'Duitku · SIPADU Digital Pendidikan',
        bankLabel: 'E-Wallet OVO / DANA / ShopeePay (Duitku)',
      };
  }
}

function buildPaymentInstructions(order: StoreOrderRecord): string[] {
  const totalFormatted = formatIdrCurrency(order.totalAmount);
  if (order.paymentMethodCode === 'DUITKU_QRIS') {
    return [
      'Buka aplikasi m-Banking (BCA Mobile, BRImo, Livin Mandiri, BNI Mobile) atau E-Wallet (OVO, DANA, GoPay, ShopeePay).',
      'Pilih menu Scan QRIS dan pindai kode QR atau masukkan referensi pembayaran QRIS pada invoice ini.',
      `Pastikan nama penerima tertera "${order.destinationAccountName}" dengan nominal tepat ${totalFormatted}.`,
      'Selesaikan otorisasi PIN, lalu klik tombol "Cek Status Transaksi" di bawah untuk memverifikasi status pembayaran.',
    ];
  }

  if (order.paymentMethodCode === 'DUITKU_EWALLET') {
    return [
      'Buka aplikasi Dompet Digital Anda (OVO, DANA, ShopeePay, atau LinkAja).',
      `Pilih menu Pembayaran Merchant / Tagihan Digital dan masukkan kode tagihan ${order.destinationAccountNumber}.`,
      `Periksa total tagihan sebesar ${totalFormatted} (Biaya Layanan Rp 0) atas nama ${order.destinationAccountName}.`,
      'Setelah transaksi berhasil, tekan tombol "Cek Status Transaksi" pada halaman ini untuk pembaruan status.',
    ];
  }

  if (order.paymentProviderGroup === 'DUITKU_GATEWAY') {
    return [
      `Buka aplikasi Mobile Banking / Internet Banking / ATM ${order.destinationBankLabel}.`,
      'Pilih menu Transfer -> Virtual Account (VA).',
      `Masukkan Nomor Virtual Account tujuan: ${order.destinationAccountNumber}.`,
      `Pastikan nama penerima "${order.destinationAccountName}" dan nominal tagihan tepat ${totalFormatted}.`,
      'Simpan bukti transaksi, lalu klik "Cek Status Transaksi" untuk memeriksa konfirmasi otomatis.',
    ];
  }

  return [
    `Lakukan transfer melalui Mobile Banking, Internet Banking, atau ATM ke rekening ${order.destinationBankLabel}.`,
    `Nomor Rekening Tujuan: ${order.destinationAccountNumber} a.n. ${order.destinationAccountName}.`,
    `Transfer tepat sesuai total tagihan ${totalFormatted} (Biaya Layanan Rp 0).`,
    'Cantumkan Kode Pesanan pada berita transfer, lalu tekan "Cek Status Transaksi" atau konfirmasi ke tim Support SIPADU.',
  ];
}

export function getStoreCatalogPayload(nowInput?: Date | number) {
  const promoActive = isPromoActive(nowInput);
  return {
    promoActive,
    promoEndDateIso: PROMO_END_DATE.toISOString(),
    promoBadgeText: promoActive ? PROMO_BADGE_TEXT : null,
    serviceFee: STORE_SERVICE_FEE_IDR,
    currency: 'IDR',
    packages: SIPADU_DIGITAL_PACKAGES.map((pkg) => ({
      ...pkg,
      pricing: resolvePackagePricing(pkg, nowInput),
    })),
    paymentMethods: STORE_PAYMENT_METHODS,
  };
}

export async function createStoreCheckoutOrder(
  input: Record<string, unknown>,
  options: {
    db?: CpnsDatabase;
    env?: NodeJS.ProcessEnv;
    now?: Date | number;
  } = {}
): Promise<{
  order: StoreOrderRecord;
  invoiceToken: string;
  instructions: string[];
  qrImageUrl: string | null;
}> {
  const db = options.db ?? defaultCpnsDb;
  const env = options.env ?? process.env;
  const nowMs =
    options.now instanceof Date
      ? options.now.getTime()
      : typeof options.now === 'number'
        ? options.now
        : Date.now();

  const pkg = getCatalogPackageById(input.packageId);
  if (!pkg) {
    throw new FriendlyApiError(
      'Paket layanan yang dipilih tidak ditemukan di katalog SIPADU.',
      400,
      false,
      'VALIDATION_400'
    );
  }

  const paymentMethod = getPaymentMethodOption(input.paymentMethodCode);
  if (!paymentMethod) {
    throw new FriendlyApiError(
      'Silakan pilih metode pembayaran yang tersedia (Transfer Bank Manual atau Kanal Duitku).',
      400,
      false,
      'VALIDATION_400'
    );
  }

  const rawBilling =
    input.billing && typeof input.billing === 'object'
      ? (input.billing as Record<string, unknown>)
      : input;

  const billing: StoreBillingDetails = {
    firstName: cleanStr(rawBilling.firstName, 60),
    lastName: cleanStr(rawBilling.lastName, 60),
    email: cleanStr(rawBilling.email, 120).toLowerCase(),
    phone: cleanStr(rawBilling.phone, 24),
    address: cleanStr(rawBilling.address, 220),
    city: cleanStr(rawBilling.city, 80),
    province: cleanStr(rawBilling.province, 80),
    postalCode: cleanStr(rawBilling.postalCode, 10),
  };

  if (billing.firstName.length < 2 || billing.lastName.length < 1) {
    throw new FriendlyApiError(
      'Nama Depan dan Nama Belakang pemesan wajib diisi lengkap.',
      400,
      false,
      'VALIDATION_400'
    );
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(billing.email)) {
    throw new FriendlyApiError(
      'Masukkan alamat Email aktif dengan format yang valid.',
      400,
      false,
      'VALIDATION_400'
    );
  }
  const phoneDigits = billing.phone.replace(/[^\d]/g, '');
  if (phoneDigits.length < 9 || phoneDigits.length > 16) {
    throw new FriendlyApiError(
      'Nomor WhatsApp / Telepon aktif wajib diisi (9–15 digit angka).',
      400,
      false,
      'VALIDATION_400'
    );
  }
  if (billing.address.length < 8) {
    throw new FriendlyApiError(
      'Alamat lengkap pemesan wajib diisi minimal 8 karakter.',
      400,
      false,
      'VALIDATION_400'
    );
  }
  if (billing.city.length < 2 || billing.province.length < 2) {
    throw new FriendlyApiError(
      'Kota/Kabupaten dan Provinsi pemesan wajib diisi.',
      400,
      false,
      'VALIDATION_400'
    );
  }
  if (!/^\d{5}$/.test(billing.postalCode)) {
    throw new FriendlyApiError(
      'Kode Pos wajib terdiri dari tepat 5 digit angka.',
      400,
      false,
      'VALIDATION_400'
    );
  }

  const pricing = resolvePackagePricing(pkg, nowMs);
  const randomCode = crypto.randomBytes(3).toString('hex').toUpperCase();
  const timeStampCode = nowMs.toString(36).toUpperCase().slice(-5);
  const orderCode = `INV-SIP-${timeStampCode}-${randomCode}`;
  const dest = resolveDestinationAccount(paymentMethod.code, orderCode, env);

  let qrisString: string | undefined;
  let qrImageUrl: string | null = null;
  if (paymentMethod.code === 'DUITKU_QRIS') {
    const staticCfg = getEffectiveStaticQrisConfig(db, env);
    if (staticCfg.configured && staticCfg.rawStaticQris) {
      qrisString = convertStaticQrisToDynamic(staticCfg.rawStaticQris, pricing.totalPrice);
      qrImageUrl = await QRCode.toDataURL(qrisString, {
        width: 260,
        margin: 2,
        errorCorrectionLevel: 'M',
        color: { dark: '#0B192C', light: '#ffffff' },
      });
    } else {
      qrisString = `SIPADU|DUITKU_QRIS|${orderCode}|IDR|${pricing.totalPrice}`;
      qrImageUrl = await QRCode.toDataURL(qrisString, {
        width: 260,
        margin: 2,
        errorCorrectionLevel: 'M',
        color: { dark: '#0B192C', light: '#ffffff' },
      });
    }
  }

  const order: StoreOrderRecord = {
    orderCode,
    packageId: pkg.id,
    packageName: pkg.name,
    durationLabel: pkg.durationLabel,
    unitNormalPrice: pricing.normalPrice,
    unitActivePrice: pricing.activePrice,
    promoApplied: pricing.promoActive,
    promoLabel: pricing.promoLabel,
    subtotal: pricing.activePrice,
    serviceFee: pricing.serviceFee,
    totalAmount: pricing.totalPrice,
    paymentMethodCode: paymentMethod.code,
    paymentMethodLabel: paymentMethod.label,
    paymentProviderGroup: paymentMethod.group,
    destinationAccountNumber: dest.accountNumber,
    destinationAccountName: dest.accountName,
    destinationBankLabel: dest.bankLabel,
    qrisString,
    billing,
    status: 'PENDING',
    issuedAccessToken: null,
    createdAt: new Date(nowMs).toISOString(),
    expiresAt: new Date(nowMs + STORE_INVOICE_EXPIRY_MS).toISOString(),
    paidAt: null,
  };

  db.saveStoreOrder(order);
  await kvSetJson(`store_inv:${order.orderCode}`, order).catch(() => {});

  const invoiceToken = signStoreInvoiceToken(order, env);
  return {
    order,
    invoiceToken,
    instructions: buildPaymentInstructions(order),
    qrImageUrl,
  };
}

export async function resolveAndCheckStoreInvoice(
  orderCodeRaw: unknown,
  invoiceToken: unknown,
  options: {
    db?: CpnsDatabase;
    env?: NodeJS.ProcessEnv;
    now?: Date | number;
  } = {}
): Promise<{
  order: StoreOrderRecord;
  invoiceToken: string;
  instructions: string[];
  qrImageUrl: string | null;
  statusMessage: string;
  checkedAt: string;
}> {
  const db = options.db ?? defaultCpnsDb;
  const env = options.env ?? process.env;
  const nowMs =
    options.now instanceof Date
      ? options.now.getTime()
      : typeof options.now === 'number'
        ? options.now
        : Date.now();

  const orderCode = cleanStr(orderCodeRaw, 60).toUpperCase();
  if (!orderCode) {
    throw new FriendlyApiError('Kode pesanan / invoice tidak valid.', 400, false, 'VALIDATION_400');
  }

  let order = db.getStoreOrder(orderCode);
  if (!order) {
    const kvOrder = (await kvGetJson(`store_inv:${orderCode}`, env).catch(
      () => null
    )) as StoreOrderRecord | null;
    if (kvOrder) {
      order = kvOrder;
      db.saveStoreOrder(kvOrder);
    }
  }
  if (!order) {
    const verified = verifyStoreInvoiceToken(invoiceToken, orderCode, env);
    if (verified) {
      order = verified;
      db.saveStoreOrder(verified);
    }
  }

  if (!order) {
    throw new FriendlyApiError(
      `Invoice dengan kode ${orderCode} tidak ditemukan.`,
      404,
      false,
      'NOT_FOUND_404'
    );
  }

  // Reflect approved status if admin approved via orderId
  if (order.status === 'PENDING' && db.isOrderApproved(order.orderCode)) {
    order = {
      ...order,
      status: 'PAID',
      paidAt: order.paidAt || new Date(nowMs).toISOString(),
    };
    db.saveStoreOrder(order);
  } else if (order.status === 'PENDING' && nowMs > Date.parse(order.expiresAt)) {
    order = {
      ...order,
      status: 'EXPIRED',
    };
    db.saveStoreOrder(order);
  }

  let qrImageUrl: string | null = null;
  if (order.paymentMethodCode === 'DUITKU_QRIS' && order.qrisString) {
    qrImageUrl = await QRCode.toDataURL(order.qrisString, {
      width: 260,
      margin: 2,
      errorCorrectionLevel: 'M',
      color: { dark: '#0B192C', light: '#ffffff' },
    }).catch(() => null);
  }

  const statusMessage =
    order.status === 'PAID'
      ? 'Pembayaran telah terverifikasi LUNAS. Akses layanan paket aktif pada akun Anda.'
      : order.status === 'EXPIRED'
        ? 'Batas waktu pembayaran 24 jam untuk pesanan ini telah berakhir. Silakan buat pesanan baru.'
        : 'Menunggu Pembayaran — Silakan selesaikan transfer sesuai instruksi sebelum batas waktu berakhir.';

  return {
    order,
    invoiceToken: signStoreInvoiceToken(order, env),
    instructions: buildPaymentInstructions(order),
    qrImageUrl,
    statusMessage,
    checkedAt: new Date(nowMs).toISOString(),
  };
}

export function submitContactSupportTicket(
  input: Record<string, unknown>,
  db: CpnsDatabase = defaultCpnsDb
): {
  ticket: ContactSupportTicketRecord;
  confirmationMessage: string;
} {
  const name = cleanStr(input.name, 100);
  const email = cleanStr(input.email, 120).toLowerCase();
  const phone = cleanStr(input.phone, 24);
  const subject = cleanStr(input.subject, 140);
  const message = cleanStr(input.message, 1500);

  if (name.length < 2) {
    throw new FriendlyApiError('Nama lengkap pengirim wajib diisi.', 400, false, 'VALIDATION_400');
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    throw new FriendlyApiError('Format alamat email tidak valid.', 400, false, 'VALIDATION_400');
  }
  if (subject.length < 3 || message.length < 10) {
    throw new FriendlyApiError(
      'Subjek dan pesan pertanyaan (minimal 10 karakter) wajib diisi.',
      400,
      false,
      'VALIDATION_400'
    );
  }

  const ticket: ContactSupportTicketRecord = {
    ticketId: `TKT-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`,
    name,
    email,
    phone,
    subject,
    message,
    createdAt: new Date().toISOString(),
  };
  db.saveContactTicket(ticket);

  return {
    ticket,
    confirmationMessage: `Pesan Anda telah tercatat dengan nomor tiket ${ticket.ticketId}. Tim SIPADU Digital Pendidikan akan merespons melalui email ${email} maksimal 1x24 jam kerja.`,
  };
}
