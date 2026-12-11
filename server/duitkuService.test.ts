import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { Readable } from 'node:stream';
import test from 'node:test';
import handler from '../api/index.ts';
import { CpnsDatabase } from './cpnsDatabase.ts';
import {
  computeDuitkuCallbackSignature,
  computeDuitkuInquirySignature,
  createDuitkuInvoiceForCheckout,
  DUITKU_PRODUCTION_INQUIRY_URL,
  DUITKU_SANDBOX_INQUIRY_URL,
  processDuitkuCallback,
  resolveDuitkuConfig,
  verifyDuitkuCallbackSignature,
} from './duitkuService.ts';

function invokeApiHandler(options: {
  method: 'GET' | 'POST';
  url: string;
  body?: unknown;
  contentType?: string;
}): Promise<{ statusCode: number; json: Record<string, unknown> }> {
  return new Promise((resolve, reject) => {
    const contentType = options.contentType || 'application/json';
    let rawBody = '';
    if (options.body !== undefined) {
      rawBody =
        typeof options.body === 'string' ? options.body : JSON.stringify(options.body);
    }
    const stream = Readable.from(rawBody ? [Buffer.from(rawBody, 'utf8')] : []);
    const req = Object.assign(stream, {
      method: options.method,
      url: options.url,
      headers: {
        'content-type': contentType,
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
  firstName: 'Ahmad',
  lastName: 'Fauzi',
  email: 'ahmad.fauzi@contoh.sch.id',
  phone: '081298765432',
  address: 'Jl. Merdeka Pendidikan No. 45',
  city: 'Kab. Deli Serdang',
  province: 'Sumatera Utara',
  postalCode: '20512',
};

test('resolveDuitkuConfig switches between sandbox and production URLs and defaults to sipadu.my.id URLs', () => {
  const sandboxCfg = resolveDuitkuConfig({
    DUITKU_MERCHANT_CODE: 'D1234',
    DUITKU_API_KEY: 'secret-key-abc',
    DUITKU_ENV: 'sandbox',
  });
  assert.equal(sandboxCfg.configured, true);
  assert.equal(sandboxCfg.envMode, 'sandbox');
  assert.equal(sandboxCfg.inquiryUrl, DUITKU_SANDBOX_INQUIRY_URL);
  assert.equal(sandboxCfg.callbackUrl, 'https://sipadu.my.id/api/duitku-callback');
  assert.equal(sandboxCfg.returnUrl, 'https://sipadu.my.id/invoice');

  const prodCfg = resolveDuitkuConfig({
    DUITKU_MERCHANT_CODE: 'D1234',
    DUITKU_API_KEY: 'secret-key-abc',
    DUITKU_ENV: 'production',
  });
  assert.equal(prodCfg.configured, true);
  assert.equal(prodCfg.envMode, 'production');
  assert.equal(prodCfg.inquiryUrl, DUITKU_PRODUCTION_INQUIRY_URL);

  const unconfiguredCfg = resolveDuitkuConfig({});
  assert.equal(unconfiguredCfg.configured, false);
  assert.equal(unconfiguredCfg.inquiryUrl, DUITKU_SANDBOX_INQUIRY_URL);
});

test('computeDuitkuInquirySignature & computeDuitkuCallbackSignature match official Duitku MD5 formulas', () => {
  const inquirySig = computeDuitkuInquirySignature({
    merchantCode: 'D9999',
    merchantOrderId: 'INV-SIP-001',
    paymentAmount: 50000,
    apiKey: 'api-key-999',
  });
  const expectedInquiry = crypto
    .createHash('md5')
    .update('D9999INV-SIP-00150000api-key-999', 'utf8')
    .digest('hex');
  assert.equal(inquirySig, expectedInquiry);

  const callbackSig = computeDuitkuCallbackSignature({
    merchantCode: 'D9999',
    amount: '50000',
    merchantOrderId: 'INV-SIP-001',
    apiKey: 'api-key-999',
  });
  const expectedCallback = crypto
    .createHash('md5')
    .update('D999950000INV-SIP-001api-key-999', 'utf8')
    .digest('hex');
  assert.equal(callbackSig, expectedCallback);
  assert.equal(verifyDuitkuCallbackSignature(callbackSig.toUpperCase(), callbackSig), true);
  assert.equal(verifyDuitkuCallbackSignature('0'.repeat(32), callbackSig), false);
  assert.equal(verifyDuitkuCallbackSignature('short', callbackSig), false);
});

test('createDuitkuInvoiceForCheckout falls back gracefully when credentials are empty or manual bank is selected', async () => {
  const db = new CpnsDatabase(null);
  const envNoCreds = { QRIS_PAYMENT_SECRET: 'test-store-secret-2026' };

  const fallbackResult = await createDuitkuInvoiceForCheckout(
    {
      packageId: 'PAKET_SKD_2026',
      paymentMethodCode: 'DUITKU_VA_BCA',
      billing: VALID_BILLING,
    },
    { db, env: envNoCreds, now: new Date('2026-12-10T10:00:00+07:00') }
  );
  assert.equal(fallbackResult.mode, 'MANUAL_FALLBACK');
  assert.ok(fallbackResult.fallbackReason?.includes('DUITKU_MERCHANT_CODE'));
  assert.equal(fallbackResult.paymentUrl, null);
  assert.equal(fallbackResult.order.totalAmount, 25000);

  const manualResult = await createDuitkuInvoiceForCheckout(
    {
      packageId: 'PAKET_SKD_2026',
      paymentMethodCode: 'MANUAL_BCA',
      billing: VALID_BILLING,
    },
    {
      db,
      env: {
        ...envNoCreds,
        DUITKU_MERCHANT_CODE: 'D1234',
        DUITKU_API_KEY: 'my-secret',
      },
      now: new Date('2026-12-10T10:00:00+07:00'),
    }
  );
  assert.equal(manualResult.mode, 'MANUAL_FALLBACK');
  assert.equal(manualResult.fallbackReason, undefined);
});

test('createDuitkuInvoiceForCheckout posts MD5-signed inquiry to Duitku and persists paymentUrl/vaNumber/reference', async () => {
  const db = new CpnsDatabase(null);
  const env = {
    QRIS_PAYMENT_SECRET: 'test-store-secret-2026',
    DUITKU_MERCHANT_CODE: 'DSIPADU1',
    DUITKU_API_KEY: 'duitku-api-key-secret',
    DUITKU_ENV: 'sandbox',
  };

  let capturedUrl = '';
  let capturedBody: Record<string, unknown> = {};

  const stubFetch = async (
    url: string,
    init: { method: 'POST'; headers: Record<string, string>; body: string }
  ) => {
    capturedUrl = url;
    capturedBody = JSON.parse(init.body) as Record<string, unknown>;
    return {
      ok: true,
      status: 200,
      text: async () =>
        JSON.stringify({
          statusCode: '00',
          statusMessage: 'SUCCESS',
          merchantCode: 'DSIPADU1',
          reference: 'DSIPADU-REF-88811',
          paymentUrl: 'https://sandbox.duitku.com/topup/topupdirectv2.aspx?ref=DSIPADU-REF-88811',
          vaNumber: '70070123456789',
          amount: '50000',
        }),
    };
  };

  const result = await createDuitkuInvoiceForCheckout(
    {
      packageId: 'PAKET_BUNDLING_LENGKAP',
      paymentMethodCode: 'DUITKU_VA_BCA',
      billing: VALID_BILLING,
    },
    {
      db,
      env,
      now: new Date('2026-12-10T10:00:00+07:00'),
      fetchFn: stubFetch,
    }
  );

  assert.equal(capturedUrl, DUITKU_SANDBOX_INQUIRY_URL);
  assert.equal(capturedBody.merchantCode, 'DSIPADU1');
  assert.equal(capturedBody.paymentAmount, 50000);
  assert.equal(capturedBody.paymentMethod, 'BC');
  assert.equal(capturedBody.callbackUrl, 'https://sipadu.my.id/api/duitku-callback');
  assert.equal(capturedBody.returnUrl, 'https://sipadu.my.id/invoice');

  const expectedSig = computeDuitkuInquirySignature({
    merchantCode: 'DSIPADU1',
    merchantOrderId: result.order.orderCode,
    paymentAmount: 50000,
    apiKey: 'duitku-api-key-secret',
  });
  assert.equal(capturedBody.signature, expectedSig);

  assert.equal(result.mode, 'DUITKU_LIVE');
  assert.equal(result.vaNumber, '70070123456789');
  assert.equal(result.reference, 'DSIPADU-REF-88811');
  assert.equal(
    result.paymentUrl,
    'https://sandbox.duitku.com/topup/topupdirectv2.aspx?ref=DSIPADU-REF-88811'
  );
  assert.equal(result.order.destinationAccountNumber, '70070123456789');
  assert.equal(result.order.duitkuReference, 'DSIPADU-REF-88811');
});

test('processDuitkuCallback validates MD5 signature, amount, and activates SKD/SKB/Bundling packages idempotently', async () => {
  const db = new CpnsDatabase(null);
  const env = {
    QRIS_PAYMENT_SECRET: 'test-store-secret-2026',
    DUITKU_MERCHANT_CODE: 'DSIPADU1',
    DUITKU_API_KEY: 'duitku-api-key-secret',
    DUITKU_ENV: 'production',
  };

  const stubFetch = async () => ({
    ok: true,
    status: 200,
    text: async () =>
      JSON.stringify({
        statusCode: '00',
        reference: 'REF-PROD-999',
        paymentUrl: 'https://passport.duitku.com/pay/REF-PROD-999',
        qrString: '00020101021226610016ID.CO.BRI.WWW',
      }),
  });

  const checkout = await createDuitkuInvoiceForCheckout(
    {
      packageId: 'PAKET_BUNDLING_LENGKAP',
      paymentMethodCode: 'DUITKU_QRIS',
      billing: VALID_BILLING,
    },
    { db, env, now: new Date('2026-12-10T10:00:00+07:00'), fetchFn: stubFetch }
  );

  const validSig = computeDuitkuCallbackSignature({
    merchantCode: 'DSIPADU1',
    amount: checkout.order.totalAmount,
    merchantOrderId: checkout.order.orderCode,
    apiKey: 'duitku-api-key-secret',
  });

  // Invalid signature rejected
  await assert.rejects(
    () =>
      processDuitkuCallback(
        {
          merchantCode: 'DSIPADU1',
          amount: String(checkout.order.totalAmount),
          merchantOrderId: checkout.order.orderCode,
          resultCode: '00',
          signature: 'f'.repeat(32),
        },
        { db, env }
      ),
    /Signature MD5/i
  );

  // Mismatched amount rejected (even if signed with wrong amount)
  const wrongAmountSig = computeDuitkuCallbackSignature({
    merchantCode: 'DSIPADU1',
    amount: 1000,
    merchantOrderId: checkout.order.orderCode,
    apiKey: 'duitku-api-key-secret',
  });
  await assert.rejects(
    () =>
      processDuitkuCallback(
        {
          merchantCode: 'DSIPADU1',
          amount: '1000',
          merchantOrderId: checkout.order.orderCode,
          resultCode: '00',
          signature: wrongAmountSig,
        },
        { db, env }
      ),
    /Nominal pembayaran/i
  );

  // Pending resultCode '01' does not mark PAID
  const pendingCallback = await processDuitkuCallback(
    {
      merchantCode: 'DSIPADU1',
      amount: String(checkout.order.totalAmount),
      merchantOrderId: checkout.order.orderCode,
      resultCode: '01',
      signature: validSig,
    },
    { db, env }
  );
  assert.equal(pendingCallback.status, 'PENDING');
  assert.equal(pendingCallback.issuedAccessToken, null);

  // Valid '00' callback activates CPNS SKD, SKB, and SIPADU tokens
  const paidCallback = await processDuitkuCallback(
    {
      merchantCode: 'DSIPADU1',
      amount: String(checkout.order.totalAmount),
      merchantOrderId: checkout.order.orderCode,
      resultCode: '00',
      reference: 'REF-PROD-999',
      signature: validSig,
    },
    { db, env }
  );
  assert.equal(paidCallback.status, 'PAID');
  assert.equal(paidCallback.alreadyPaid, false);
  assert.ok(paidCallback.issuedAccessToken);

  const storedOrder = db.getStoreOrder(checkout.order.orderCode);
  assert.equal(storedOrder?.status, 'PAID');
  assert.ok(storedOrder?.activatedTokens?.cpnsToken);
  assert.ok(storedOrder?.activatedTokens?.skbToken?.startsWith('SKB-DUITKU-'));
  assert.ok(storedOrder?.activatedTokens?.sipaduToken);

  // Repeated callback is idempotent
  const repeatCallback = await processDuitkuCallback(
    {
      merchantCode: 'DSIPADU1',
      amount: String(checkout.order.totalAmount),
      merchantOrderId: checkout.order.orderCode,
      resultCode: '00',
      reference: 'REF-PROD-999',
      signature: validSig,
    },
    { db, env }
  );
  assert.equal(repeatCallback.status, 'PAID');
  assert.equal(repeatCallback.alreadyPaid, true);
  assert.equal(repeatCallback.issuedAccessToken, paidCallback.issuedAccessToken);
});

test('/api/index.ts supports /api/duitku/create-invoice and form-urlencoded /api/duitku-callback', async () => {
  const prevMerchant = process.env.DUITKU_MERCHANT_CODE;
  const prevKey = process.env.DUITKU_API_KEY;
  delete process.env.DUITKU_MERCHANT_CODE;
  delete process.env.DUITKU_API_KEY;

  try {
    const statusRes = await invokeApiHandler({
      method: 'GET',
      url: '/api/index?__route=duitku/status',
    });
    assert.equal(statusRes.statusCode, 200);
    assert.equal((statusRes.json.data as { configured: boolean }).configured, false);

    const createRes = await invokeApiHandler({
      method: 'POST',
      url: '/api/index?__route=duitku/create-invoice',
      body: {
        packageId: 'PAKET_SKD_2026',
        paymentMethodCode: 'DUITKU_VA_BRI',
        billing: VALID_BILLING,
      },
    });
    assert.equal(createRes.statusCode, 200);
    const createdData = createRes.json.data as {
      mode: string;
      order: { orderCode: string; totalAmount: number };
    };
    assert.equal(createdData.mode, 'MANUAL_FALLBACK');

    process.env.DUITKU_MERCHANT_CODE = 'DTEST1';
    process.env.DUITKU_API_KEY = 'secret-test-key';

    const formSig = computeDuitkuCallbackSignature({
      merchantCode: 'DTEST1',
      amount: createdData.order.totalAmount,
      merchantOrderId: createdData.order.orderCode,
      apiKey: 'secret-test-key',
    });

    const formPayload = new URLSearchParams({
      merchantCode: 'DTEST1',
      amount: String(createdData.order.totalAmount),
      merchantOrderId: createdData.order.orderCode,
      resultCode: '00',
      reference: 'FORM-CB-123',
      signature: formSig,
    }).toString();

    const callbackRes = await invokeApiHandler({
      method: 'POST',
      url: '/api/index?__route=duitku-callback',
      body: formPayload,
      contentType: 'application/x-www-form-urlencoded',
    });
    assert.equal(callbackRes.statusCode, 200);
    const callbackData = callbackRes.json.data as {
      status: string;
      merchantOrderId: string;
      issuedAccessToken: string | null;
    };
    assert.equal(callbackData.status, 'PAID');
    assert.equal(callbackData.merchantOrderId, createdData.order.orderCode);
    assert.ok(callbackData.issuedAccessToken);
  } finally {
    if (prevMerchant !== undefined) process.env.DUITKU_MERCHANT_CODE = prevMerchant;
    else delete process.env.DUITKU_MERCHANT_CODE;
    if (prevKey !== undefined) process.env.DUITKU_API_KEY = prevKey;
    else delete process.env.DUITKU_API_KEY;
  }
});
