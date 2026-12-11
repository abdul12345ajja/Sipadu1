import assert from 'node:assert/strict';
import { Readable } from 'node:stream';
import test from 'node:test';
import handler from '../api/index.ts';
import { CpnsDatabase } from './cpnsDatabase.ts';
import {
  createStoreCheckoutOrder,
  getStoreCatalogPayload,
  resolveAndCheckStoreInvoice,
  submitContactSupportTicket,
} from './storeService.ts';

function invokeApiHandler(options: {
  method: 'GET' | 'POST';
  url: string;
  body?: unknown;
}): Promise<{ statusCode: number; json: Record<string, unknown> }> {
  return new Promise((resolve, reject) => {
    const rawBody =
      options.body !== undefined ? JSON.stringify(options.body) : '';
    const stream = Readable.from(rawBody ? [Buffer.from(rawBody, 'utf8')] : []);
    const req = Object.assign(stream, {
      method: options.method,
      url: options.url,
      headers: {
        'content-type': 'application/json',
      },
    });

    let statusCode = 200;
    const chunks: Buffer[] = [];
    const res = {
      get statusCode() {
        return statusCode;
      },
      set statusCode(val: number) {
        statusCode = val;
      },
      setHeader() {
        return this;
      },
      end(chunk?: unknown) {
        if (chunk !== undefined && chunk !== null) {
          chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk)));
        }
        const text = Buffer.concat(chunks).toString('utf8');
        try {
          resolve({ statusCode, json: text ? JSON.parse(text) : {} });
        } catch (err) {
          reject(err);
        }
      },
    };

    void handler(req as never, res as never).catch(reject);
  });
}

const VALID_BILLING = {
  firstName: 'Siti',
  lastName: 'Rahmawati',
  email: 'siti.rahmawati@contoh.sch.id',
  phone: '081234567890',
  address: 'Jl. Pendidikan No. 18, Kel. Simpang Tiga',
  city: 'Kab. Serdang Bedagai',
  province: 'Sumatera Utara',
  postalCode: '20986',
};

test('store promo pricing automatically expires on 2027-01-01 00:00 WIB', () => {
  const beforeCutoff = new Date('2026-12-31T23:59:59+07:00');
  const catalogBefore = getStoreCatalogPayload(beforeCutoff);
  assert.equal(catalogBefore.promoActive, true);
  assert.ok(catalogBefore.promoBadgeText);

  const skdBefore = catalogBefore.packages.find((p) => p.id === 'PAKET_SKD_2026');
  const skbBefore = catalogBefore.packages.find((p) => p.id === 'PAKET_SKB_HOTS');
  const bundleBefore = catalogBefore.packages.find((p) => p.id === 'PAKET_BUNDLING_LENGKAP');
  assert.equal(skdBefore?.pricing.activePrice, 25000);
  assert.equal(skbBefore?.pricing.activePrice, 35000);
  assert.equal(bundleBefore?.pricing.activePrice, 50000);

  const afterCutoff = new Date('2027-01-01T00:00:00+07:00');
  const catalogAfter = getStoreCatalogPayload(afterCutoff);
  assert.equal(catalogAfter.promoActive, false);
  assert.equal(catalogAfter.promoBadgeText, null);

  const skdAfter = catalogAfter.packages.find((p) => p.id === 'PAKET_SKD_2026');
  const skbAfter = catalogAfter.packages.find((p) => p.id === 'PAKET_SKB_HOTS');
  const bundleAfter = catalogAfter.packages.find((p) => p.id === 'PAKET_BUNDLING_LENGKAP');
  assert.equal(skdAfter?.pricing.activePrice, 50000);
  assert.equal(skdAfter?.pricing.discountAmount, 0);
  assert.equal(skbAfter?.pricing.activePrice, 70000);
  assert.equal(bundleAfter?.pricing.activePrice, 100000);
});

test('createStoreCheckoutOrder enforces billing fields and charges promo vs normal price by date', async () => {
  const db = new CpnsDatabase(null);
  const env = { QRIS_PAYMENT_SECRET: 'test-store-secret-key-2026' };

  await assert.rejects(
    () =>
      createStoreCheckoutOrder(
        {
          packageId: 'PAKET_SKD_2026',
          paymentMethodCode: 'DUITKU_VA_BCA',
          billing: { ...VALID_BILLING, postalCode: '123' },
        },
        { db, env, now: new Date('2026-12-20T10:00:00+07:00') }
      ),
    /Kode Pos/i
  );

  const promoCheckout = await createStoreCheckoutOrder(
    {
      packageId: 'PAKET_BUNDLING_LENGKAP',
      paymentMethodCode: 'DUITKU_QRIS',
      billing: VALID_BILLING,
    },
    { db, env, now: new Date('2026-12-20T10:00:00+07:00') }
  );
  assert.equal(promoCheckout.order.totalAmount, 50000);
  assert.equal(promoCheckout.order.serviceFee, 0);
  assert.equal(promoCheckout.order.promoApplied, true);
  assert.ok(promoCheckout.qrImageUrl?.startsWith('data:image/png;base64,'));

  const normalCheckout = await createStoreCheckoutOrder(
    {
      packageId: 'PAKET_BUNDLING_LENGKAP',
      paymentMethodCode: 'MANUAL_BCA',
      billing: VALID_BILLING,
    },
    { db, env, now: new Date('2027-01-01T00:05:00+07:00') }
  );
  assert.equal(normalCheckout.order.totalAmount, 100000);
  assert.equal(normalCheckout.order.promoApplied, false);
  assert.equal(normalCheckout.order.paymentProviderGroup, 'MANUAL_TRANSFER');
});

test('resolveAndCheckStoreInvoice verifies stateless token, expiry, and PAID status', async () => {
  const db = new CpnsDatabase(null);
  const env = { QRIS_PAYMENT_SECRET: 'test-store-secret-key-2026' };
  const createdAt = new Date('2026-12-15T09:00:00+07:00');

  const created = await createStoreCheckoutOrder(
    {
      packageId: 'PAKET_SKB_HOTS',
      paymentMethodCode: 'DUITKU_VA_BNI',
      billing: VALID_BILLING,
    },
    { db, env, now: createdAt }
  );

  // Stateless lookup on a fresh DB instance via invoiceToken
  const freshDb = new CpnsDatabase(null);
  const checkedPending = await resolveAndCheckStoreInvoice(
    created.order.orderCode,
    created.invoiceToken,
    { db: freshDb, env, now: new Date('2026-12-15T12:00:00+07:00') }
  );
  assert.equal(checkedPending.order.status, 'PENDING');
  assert.equal(checkedPending.order.totalAmount, 35000);

  // After 24h deadline -> EXPIRED
  const checkedExpired = await resolveAndCheckStoreInvoice(
    created.order.orderCode,
    created.invoiceToken,
    { db: freshDb, env, now: new Date('2026-12-16T09:01:00+07:00') }
  );
  assert.equal(checkedExpired.order.status, 'EXPIRED');

  // If approved before expiry -> PAID
  db.markOrderApproved(created.order.orderCode, 'ADMIN-TOK');
  const checkedPaid = await resolveAndCheckStoreInvoice(
    created.order.orderCode,
    created.invoiceToken,
    { db, env, now: new Date('2026-12-15T12:00:00+07:00') }
  );
  assert.equal(checkedPaid.order.status, 'PAID');
});

test('submitContactSupportTicket validates and records support inquiries', () => {
  const db = new CpnsDatabase(null);
  assert.throws(
    () =>
      submitContactSupportTicket(
        {
          name: 'Budi',
          email: 'invalid-email',
          subject: 'Bantuan',
          message: 'Mohon bantu cek transaksi saya.',
        },
        db
      ),
    /email/i
  );

  const res = submitContactSupportTicket(
    {
      name: 'Budi Santoso',
      email: 'budi@contoh.id',
      phone: '08123456789',
      subject: 'Konfirmasi Transfer BCA',
      message: 'Saya sudah transfer untuk kode invoice INV-SIP-123.',
    },
    db
  );
  assert.ok(res.ticket.ticketId.startsWith('TKT-'));
  assert.ok(res.confirmationMessage.includes(res.ticket.ticketId));
});

test('/api/index.ts exposes unified store catalog, checkout, invoice, check-status, and contact routes', async () => {
  const pkgRes = await invokeApiHandler({
    method: 'GET',
    url: '/api/index?__route=store/packages',
  });
  assert.equal(pkgRes.statusCode, 200);
  assert.equal(pkgRes.json.ok, true);

  const checkoutRes = await invokeApiHandler({
    method: 'POST',
    url: '/api/index?__route=store/checkout',
    body: {
      packageId: 'PAKET_SKD_2026',
      paymentMethodCode: 'DUITKU_VA_BRI',
      billing: VALID_BILLING,
    },
  });
  assert.equal(checkoutRes.statusCode, 200);
  const checkoutData = checkoutRes.json.data as {
    order: { orderCode: string };
    invoiceToken: string;
  };
  assert.ok(checkoutData.order.orderCode.startsWith('INV-SIP-'));

  const statusRes = await invokeApiHandler({
    method: 'POST',
    url: '/api/index?__route=store/check-status',
    body: {
      orderCode: checkoutData.order.orderCode,
      invoiceToken: checkoutData.invoiceToken,
    },
  });
  assert.equal(statusRes.statusCode, 200);
  assert.equal((statusRes.json.data as { order: { status: string } }).order.status, 'PENDING');
});
