import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import approveHandler, { renderApproveSuccessHtml } from './handlers/approve.js';
import adminBypassHandler, { clearAdminBypassRateLimitForTests } from './handlers/admin-bypass.js';
import revokeHandler, { renderRevokeSuccessHtml } from './handlers/revoke.js';
import gatewayHandler from '../api/index.ts';
import {
  deriveDeterministicToken,
  signRevokeLink,
  signStatelessOrderLink,
} from './_qrisShared.js';
import waHandler from './handlers/wa.js';
import qrisHandler from './handlers/qris.js';
import { verifyQrisCrc16 } from '../src/utils/qrisDynamic.ts';

const SAMPLE_STATIC_BRI =
  '00020101021126570011ID.CO.BRI.WWW0118936000020000123456021000001234560303UME51440014ID.CO.QRIS.WWW0215ID10234567890120303UME5204829953033605802ID5912SIPADU STORE6010PERBAUNGAN61052098663042C9C';

function createMockRes() {
  const headers: Record<string, string> = {};
  let body = '';
  return {
    statusCode: 200,
    headers,
    setHeader(name: string, val: string) {
      headers[name.toLowerCase()] = String(val);
    },
    end(chunk?: string) {
      if (chunk) body += chunk;
    },
    getBody() {
      return body;
    },
  };
}

test('api/wa.js mengarahkan 302 ke wa.me dengan normalisasi 08->62, menjaga baris baru, & merahasiakan nomor saat belum diatur', () => {
  const prevAdminWa = process.env.ADMIN_WA_NUMBER;
  const prevWaAdmin = process.env.WA_ADMIN_NUMBER;
  try {
    delete process.env.ADMIN_WA_NUMBER;
    delete process.env.WA_ADMIN_NUMBER;

    const missingRes = createMockRes();
    waHandler(
      { method: 'GET', url: '/api/wa?text=Halo%20Admin', query: { text: 'Halo Admin' } },
      missingRes
    );
    assert.equal(missingRes.statusCode, 503);

    process.env.WA_ADMIN_NUMBER = '0812-3456-7890';
    const multilineMsg =
      'Halo Admin SIPADU, saya sudah transfer QRIS:\n- Paket: Modul Ajar\n\nhttps://www.sipadu.my.id/api/approve?p=abc&s=xyz';
    const okRes = createMockRes();
    waHandler(
      {
        method: 'GET',
        url: `/api/wa?text=${encodeURIComponent(multilineMsg)}`,
        query: { text: multilineMsg },
      },
      okRes
    );
    assert.equal(okRes.statusCode, 302);
    assert.equal(
      okRes.headers.location,
      `https://wa.me/6281234567890?text=${encodeURIComponent(multilineMsg)}`
    );
  } finally {
    if (prevAdminWa !== undefined) process.env.ADMIN_WA_NUMBER = prevAdminWa;
    else delete process.env.ADMIN_WA_NUMBER;
    if (prevWaAdmin !== undefined) process.env.WA_ADMIN_NUMBER = prevWaAdmin;
    else delete process.env.WA_ADMIN_NUMBER;
  }
});

test('api/approve.js memvalidasi p/s stateless (tanpa DB & tanpa kadaluarsa), menghasilkan token deterministik konsisten, serta aman XSS', async () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sipadu-approve-test-'));
  const dbFile = path.join(tempDir, 'cpns-platform.json');
  const prevDbPath = process.env.SIPADU_DB_PATH;
  const prevAuthSecret = process.env.AUTH_SESSION_SECRET;

  try {
    process.env.SIPADU_DB_PATH = dbFile;
    process.env.AUTH_SESSION_SECRET = 'test-approve-secret-2026';

    const initialState = {
      users: {},
      usersByEmail: {},
      transactions: {
        'BRI-CPNS-1': {
          merchantOrderId: 'BRI-CPNS-1',
          userId: 'CPNSU-11112222',
          packageSku: 'CPNS_REGULER',
          packageName: 'Paket Reguler CPNS 2026',
          amount: 15123,
          quotaTotal: 1,
          quotaRemaining: 0,
          status: 'PENDING',
          token: 'CPNS2026-ABC123',
          paymentMethod: 'QRIS_BRI',
          paymentUrl: null,
          qrString: '000201',
          reference: null,
          createdAt: new Date().toISOString(),
          paidAt: null,
        },
      },
      tokenIndex: {},
      sipaduAdminTokens: {},
      qrisTransactions: {
        'BRI-CPNS-1': {
          id_transaksi: 'BRI-CPNS-1',
          moduleType: 'CPNS',
          userId: 'CPNSU-11112222',
          paket: 'Paket Reguler CPNS 2026',
          sku: 'CPNS_REGULER',
          documentId: 'CPNS-BRI-CPNS_REGULER',
          unlockedDocumentIds: ['CPNS-BRI-CPNS_REGULER'],
          harga_dasar: 15000,
          kode_unik: 123,
          total_bayar: 15123,
          qris_dinamis: '000201',
          status: 'PENDING',
          created_at: new Date().toISOString(),
          paid_at: null,
          confirmed_at: null,
          buyer_name: 'Siti Aminah',
          buyer_whatsapp: '081277778888',
          buyer_contact: 'siti@example.com / 081277778888',
          approve_token: 'valid-cpns-approve-key-123456',
          issued_token: null,
          receipt_token: null,
        },
      },
      examSessions: {},
      qrisConfig: null,
    };
    fs.writeFileSync(dbFile, JSON.stringify(initialState, null, 2), 'utf8');

    // 1. Parameter hilang -> 400
    const missingRes = createMockRes();
    await approveHandler({ method: 'GET', url: '/api/approve?p=onlyp', query: { p: 'onlyp' } }, missingRes);
    assert.equal(missingRes.statusCode, 400);

    // 2. Signature s tidak cocok -> 403
    const sipaduPs = signStatelessOrderLink({
      pkg: 'KKTP Matematika Fase D',
      amount: 8321,
      buyer: '081299998888',
      orderId: 'BRI-STATELESS-99',
      sku: 'TIER_8K',
      moduleType: 'SIPADU',
      documentId: 'KKTP_MATEMATIKA',
      schoolKey: '10203040',
      buyer_name: 'Hendra Wijaya',
      buyer_whatsapp: '081299998888',
    });

    const badSigRes = createMockRes();
    await approveHandler(
      {
        method: 'GET',
        url: `/api/approve?p=${encodeURIComponent(sipaduPs.p)}&s=tampered-sig`,
        query: { p: sipaduPs.p, s: 'tampered-sig' },
      },
      badSigRes
    );
    assert.equal(badSigRes.statusCode, 403);

    // 3. Legacy id/key DB valid CPNS -> 200 HTML + DB terbarui + token deterministik
    const okCpnsRes = createMockRes();
    await approveHandler(
      {
        method: 'GET',
        url: '/api/approve?id=BRI-CPNS-1&key=valid-cpns-approve-key-123456',
        query: { id: 'BRI-CPNS-1', key: 'valid-cpns-approve-key-123456' },
      },
      okCpnsRes
    );
    assert.equal(okCpnsRes.statusCode, 200);
    const cpnsHtml = okCpnsRes.getBody();
    const expectedCpnsTok = deriveDeterministicToken('BRI-CPNS-1', 'Paket Reguler CPNS 2026', 'CPNS');
    assert.ok(cpnsHtml.includes(`✅ PEMBAYARAN DISETUJUI! Kode Token Aktif: ${expectedCpnsTok}`));
    assert.ok(cpnsHtml.includes('Kirim Kode Token ke Pembeli'));
    assert.ok(cpnsHtml.includes('https://wa.me/6281277778888?text='));

    // 4. Pure stateless cold-start p/s tanpa file DB sama sekali -> tetap 200 dan deterministik meski diklik berulang kali
    fs.rmSync(dbFile, { force: true });
    const coldRes1 = createMockRes();
    await approveHandler(
      {
        method: 'GET',
        url: `/api/approve?p=${encodeURIComponent(sipaduPs.p)}&s=${encodeURIComponent(sipaduPs.s)}`,
        query: { p: sipaduPs.p, s: sipaduPs.s },
      },
      coldRes1
    );
    assert.equal(coldRes1.statusCode, 200);
    const coldHtml1 = coldRes1.getBody();
    const expectedSipaduTok = deriveDeterministicToken('BRI-STATELESS-99', 'KKTP Matematika Fase D', 'SIPADU');
    assert.ok(coldHtml1.includes(`✅ PEMBAYARAN DISETUJUI! Kode Token Aktif: ${expectedSipaduTok}`));
    assert.ok(coldHtml1.includes('KKTP Matematika Fase D'));
    assert.ok(coldHtml1.includes('Kirim Kode Token ke Pembeli'));
    assert.ok(coldHtml1.includes('https://wa.me/6281299998888?text='));

    // Klik kedua setelah file DB dihapus lagi -> hasil token 100% identik
    fs.rmSync(dbFile, { force: true });
    const coldRes2 = createMockRes();
    await approveHandler(
      {
        method: 'GET',
        url: `/api/approve?p=${encodeURIComponent(sipaduPs.p)}&s=${encodeURIComponent(sipaduPs.s)}`,
        query: { p: sipaduPs.p, s: sipaduPs.s },
      },
      coldRes2
    );
    assert.equal(coldRes2.statusCode, 200);
    assert.ok(coldRes2.getBody().includes(`✅ PEMBAYARAN DISETUJUI! Kode Token Aktif: ${expectedSipaduTok}`));

    // 5. Verifikasi via POST /api/gateway?__route=token-check & verify-token ketika sudah di-approve admin (< 30s)
    const gwCheckRes = createMockRes();
    await gatewayHandler(
      {
        method: 'POST',
        url: '/api/gateway?__route=verify-token',
        headers: { 'content-type': 'application/json' },
        query: { __route: 'verify-token' },
        body: {
          token: expectedSipaduTok,
          candidates: [
            {
              orderId: 'BRI-STATELESS-99',
              pkg: 'KKTP Matematika Fase D',
              sku: 'TIER_8K',
              p: sipaduPs.p,
              s: sipaduPs.s,
            },
          ],
        },
      } as never,
      gwCheckRes as never
    );
    assert.equal(gwCheckRes.statusCode, 200);
    const gwJson = JSON.parse(gwCheckRes.getBody()) as {
      ok: boolean;
      data: {
        found: boolean;
        active: boolean;
        tokenType: string;
        status: string;
        merchantOrderId: string;
        token: string;
      };
    };
    assert.equal(gwJson.ok, true);
    assert.equal(gwJson.data.found, true);
    assert.equal(gwJson.data.active, true);
    assert.equal(gwJson.data.token, expectedSipaduTok);
    assert.equal(gwJson.data.tokenType, 'SIPADU');
    assert.equal(gwJson.data.status, 'ACTIVE');
    assert.equal(gwJson.data.merchantOrderId, 'BRI-STATELESS-99');

    // 5b. Pure cold-start (DB kosong): < 30s -> MENUNGGU_AKTIVASI dengan remainingSeconds; >= 30s -> ACTIVE otomatis tanpa exp
    fs.rmSync(dbFile, { force: true });
    const freshOrder = signStatelessOrderLink({
      pkg: 'Modul Ajar Matematika',
      amount: 4321,
      buyer: '081212345678',
      orderId: 'BRI-HYBRID-WAIT',
      sku: 'TIER_4K',
      moduleType: 'SIPADU',
      createdAt: Date.now() - 5_000,
      stage: 'conf',
    });
    const freshTok = deriveDeterministicToken('BRI-HYBRID-WAIT', 'Modul Ajar Matematika', 'SIPADU');

    const waitRes = createMockRes();
    await gatewayHandler(
      {
        method: 'POST',
        url: '/api/gateway?__route=verify-token',
        headers: { 'content-type': 'application/json' },
        query: { __route: 'verify-token' },
        body: { token: freshTok, p: freshOrder.p, s: freshOrder.s },
      } as never,
      waitRes as never
    );
    assert.equal(waitRes.statusCode, 200);
    const waitJson = JSON.parse(waitRes.getBody()) as {
      ok: boolean;
      data: { active: boolean; status: string; remainingSeconds: number; message: string };
    };
    assert.equal(waitJson.ok, true);
    assert.equal(waitJson.data.active, false);
    assert.equal(waitJson.data.status, 'MENUNGGU_AKTIVASI');
    assert.ok(waitJson.data.remainingSeconds >= 1 && waitJson.data.remainingSeconds <= 30);

    const maturedOrder = signStatelessOrderLink({
      pkg: 'Modul Ajar Matematika',
      amount: 4321,
      buyer: '081212345678',
      orderId: 'BRI-HYBRID-READY',
      sku: 'TIER_4K',
      moduleType: 'SIPADU',
      createdAt: Date.now() - 35_000,
      stage: 'conf',
    });
    const maturedTok = deriveDeterministicToken('BRI-HYBRID-READY', 'Modul Ajar Matematika', 'SIPADU');

    const autoRes = createMockRes();
    await gatewayHandler(
      {
        method: 'POST',
        url: '/api/gateway?__route=verify-token',
        headers: { 'content-type': 'application/json' },
        query: { __route: 'verify-token' },
        body: { token: maturedTok, p: maturedOrder.p, s: maturedOrder.s },
      } as never,
      autoRes as never
    );
    assert.equal(autoRes.statusCode, 200);
    const autoJson = JSON.parse(autoRes.getBody()) as {
      ok: boolean;
      data: { active: boolean; status: string; autoApproved: boolean; remainingSeconds: number };
    };
    assert.equal(autoJson.ok, true);
    assert.equal(autoJson.data.active, true);
    assert.equal(autoJson.data.status, 'ACTIVE');
    assert.equal(autoJson.data.autoApproved, true);
    assert.equal(autoJson.data.remainingSeconds, 0);

    // 6. Escaping HTML mencegah XSS pada nama paket / pembeli
    const escapedHtml = renderApproveSuccessHtml({
      token: 'SIPADU-SAFE1234',
      paket: '<script>alert(1)</script>',
      totalBayar: 4001,
      idTransaksi: 'BRI-XSS',
      buyerName: '<b>Budi</b>',
      buyerWhatsapp: '',
      buyerContact: 'budi@example.com',
    });
    assert.equal(escapedHtml.includes('<script>alert(1)</script>'), false);
    assert.ok(escapedHtml.includes('&lt;script&gt;alert(1)&lt;/script&gt;'));
    assert.ok(escapedHtml.includes('https://wa.me/?text='));
  } finally {
    if (prevDbPath !== undefined) process.env.SIPADU_DB_PATH = prevDbPath;
    else delete process.env.SIPADU_DB_PATH;
    if (prevAuthSecret !== undefined) process.env.AUTH_SESSION_SECRET = prevAuthSecret;
    else delete process.env.AUTH_SESSION_SECRET;
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});

test('api/revoke.js memvalidasi HMAC s, membatalkan token secara permanen meski > 30 detik, dan aman XSS', async () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sipadu-revoke-test-'));
  const dbFile = path.join(tempDir, 'cpns-platform.json');
  const prevDbPath = process.env.SIPADU_DB_PATH;
  const prevAuthSecret = process.env.AUTH_SESSION_SECRET;

  try {
    process.env.SIPADU_DB_PATH = dbFile;
    process.env.AUTH_SESSION_SECRET = 'test-revoke-secret-2026';

    const orderId = 'BRI-REVOKE-TEST-77';
    const orderLink = signStatelessOrderLink({
      pkg: 'Prota & Promes SD',
      amount: 3456,
      buyer: '081234567899',
      orderId,
      sku: 'TIER_3K',
      moduleType: 'SIPADU',
      createdAt: Date.now() - 45_000,
      stage: 'conf',
    });
    const tok = deriveDeterministicToken(orderId, 'Prota & Promes SD', 'SIPADU');

    // Parameter kurang -> 400
    const badReqRes = createMockRes();
    await revokeHandler({ method: 'GET', url: '/api/revoke?id=BRI-1', query: { id: 'BRI-1' } }, badReqRes);
    assert.equal(badReqRes.statusCode, 400);

    // Signature HMAC salah -> 403
    const badSigRes = createMockRes();
    await revokeHandler(
      {
        method: 'GET',
        url: `/api/revoke?id=${orderId}&s=forged`,
        query: { id: orderId, s: 'forged' },
      },
      badSigRes
    );
    assert.equal(badSigRes.statusCode, 403);

    // Signature HMAC sah -> 200 + membatalkan pesanan
    const sig = signRevokeLink(orderId);
    const okRes = createMockRes();
    await revokeHandler(
      {
        method: 'GET',
        url: `/api/revoke?id=${encodeURIComponent(orderId)}&s=${encodeURIComponent(sig)}`,
        query: { id: orderId, s: sig },
      },
      okRes
    );
    assert.equal(okRes.statusCode, 200);
    assert.ok(okRes.getBody().includes('🚫 TOKEN DIBATALKAN!'));
    assert.ok(okRes.getBody().includes(orderId));

    // Verifikasi token ditolak REVOKED walau sudah > 30 detik
    const verifyRevokedRes = createMockRes();
    await gatewayHandler(
      {
        method: 'POST',
        url: '/api/gateway?__route=verify-token',
        headers: { 'content-type': 'application/json' },
        query: { __route: 'verify-token' },
        body: { token: tok, p: orderLink.p, s: orderLink.s },
      } as never,
      verifyRevokedRes as never
    );
    assert.equal(verifyRevokedRes.statusCode, 200);
    const revJson = JSON.parse(verifyRevokedRes.getBody()) as {
      ok: boolean;
      data: { active: boolean; status: string; revoked: boolean };
    };
    assert.equal(revJson.ok, true);
    assert.equal(revJson.data.active, false);
    assert.equal(revJson.data.status, 'REVOKED');
    assert.equal(revJson.data.revoked, true);

    // XSS escaping check
    const escapedHtml = renderRevokeSuccessHtml({
      orderId: '<script>alert("xss")</script>',
      revokedAt: new Date().toISOString(),
    });
    assert.equal(escapedHtml.includes('<script>alert("xss")</script>'), false);
    assert.ok(escapedHtml.includes('&lt;script&gt;'));
  } finally {
    if (prevDbPath !== undefined) process.env.SIPADU_DB_PATH = prevDbPath;
    else delete process.env.SIPADU_DB_PATH;
    if (prevAuthSecret !== undefined) process.env.AUTH_SESSION_SECRET = prevAuthSecret;
    else delete process.env.AUTH_SESSION_SECRET;
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});

test('api/qris.js menghasilkan QRIS dinamis + qrImageUrl data URL PNG & membersihkan spasi/kutipan QRIS_STATIS_BRI', async () => {
  const prevStatic = process.env.QRIS_STATIS_BRI;
  try {
    process.env.QRIS_STATIS_BRI = `  "${SAMPLE_STATIC_BRI.slice(0, 40)}\n${SAMPLE_STATIC_BRI.slice(40)}"  `;

    const okRes = createMockRes();
    await qrisHandler(
      { method: 'GET', url: '/api/qris?amount=15000', query: { amount: '15000' } },
      okRes
    );
    assert.equal(okRes.statusCode, 200);
    const parsed = JSON.parse(okRes.getBody()) as {
      ok: boolean;
      amount: number;
      qrisString: string;
      qrImageUrl: string;
      merchantLabel: string;
      data: { qrImageUrl: string; qrisString: string };
    };
    assert.equal(parsed.ok, true);
    assert.equal(parsed.amount, 15000);
    assert.ok(parsed.qrisString.includes('010212'));
    assert.ok(parsed.qrisString.includes('5405150005802ID'));
    assert.equal(verifyQrisCrc16(parsed.qrisString), true);
    assert.ok(parsed.qrImageUrl.startsWith('data:image/png;base64,'));
    assert.equal(parsed.data.qrImageUrl, parsed.qrImageUrl);

    const badAmountRes = createMockRes();
    await qrisHandler({ method: 'GET', url: '/api/qris?amount=0', query: { amount: '0' } }, badAmountRes);
    assert.equal(badAmountRes.statusCode, 400);

    delete process.env.QRIS_STATIS_BRI;
    const unconfiguredRes = createMockRes();
    await qrisHandler(
      { method: 'GET', url: '/api/qris?amount=15000', query: { amount: '15000' } },
      unconfiguredRes
    );
    assert.equal(unconfiguredRes.statusCode, 503);
    const unconfJson = JSON.parse(unconfiguredRes.getBody()) as { error: string };
    assert.ok(unconfJson.error.includes('Coba Ulang'));
    assert.ok(!unconfJson.error.toLowerCase().includes('duitku'));
  } finally {
    if (prevStatic !== undefined) process.env.QRIS_STATIS_BRI = prevStatic;
    else delete process.env.QRIS_STATIS_BRI;
  }
});

test('api/admin-bypass.js memvalidasi ADMIN_MASTER_PIN, menerbitkan sesi VIP HMAC, generator token instan aktif, & VIP bypass gateway', async () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sipadu-admin-bypass-test-'));
  const dbFile = path.join(tempDir, 'cpns-platform.json');
  const prevDbPath = process.env.SIPADU_DB_PATH;
  const prevAuthSecret = process.env.AUTH_SESSION_SECRET;
  const prevMasterPin = process.env.ADMIN_MASTER_PIN;

  try {
    process.env.SIPADU_DB_PATH = dbFile;
    process.env.AUTH_SESSION_SECRET = 'test-master-bypass-secret-2026';
    clearAdminBypassRateLimitForTests();

    // 1. Jika ADMIN_MASTER_PIN belum diatur -> 503
    delete process.env.ADMIN_MASTER_PIN;
    const unconfiguredRes = createMockRes();
    await adminBypassHandler(
      {
        method: 'POST',
        url: '/api/admin-bypass',
        headers: { 'content-type': 'application/json' },
        body: { action: 'login', pin: '123456' },
      },
      unconfiguredRes
    );
    assert.equal(unconfiguredRes.statusCode, 503);

    // 2. PIN salah -> 401 "PIN Rahasia Salah"
    process.env.ADMIN_MASTER_PIN = 'PIN-SUPER-RAHASIA-2026';
    const wrongPinRes = createMockRes();
    await adminBypassHandler(
      {
        method: 'POST',
        url: '/api/admin-bypass',
        headers: { 'content-type': 'application/json' },
        body: { action: 'login', pin: 'salah-banget' },
      },
      wrongPinRes
    );
    assert.equal(wrongPinRes.statusCode, 401);
    const wrongJson = JSON.parse(wrongPinRes.getBody()) as { ok: boolean; error: string };
    assert.equal(wrongJson.ok, false);
    assert.equal(wrongJson.error, 'PIN Rahasia Salah');

    // 3. Generator token tanpa otorisasi VIP -> 401
    const unauthGenRes = createMockRes();
    await adminBypassHandler(
      {
        method: 'POST',
        url: '/api/admin-bypass',
        headers: { 'content-type': 'application/json' },
        body: { action: 'generate-token', sku: 'CPNS_INTENSIF' },
      },
      unauthGenRes
    );
    assert.equal(unauthGenRes.statusCode, 401);

    // 4. PIN benar -> 200 dengan HMAC bypassToken
    const okLoginRes = createMockRes();
    await adminBypassHandler(
      {
        method: 'POST',
        url: '/api/admin-bypass',
        headers: { 'content-type': 'application/json' },
        body: { action: 'login', pin: 'PIN-SUPER-RAHASIA-2026' },
      },
      okLoginRes
    );
    assert.equal(okLoginRes.statusCode, 200);
    const loginJson = JSON.parse(okLoginRes.getBody()) as {
      ok: boolean;
      data: { authenticated: boolean; bypassPayment: boolean; bypassToken: string };
    };
    assert.equal(loginJson.ok, true);
    assert.equal(loginJson.data.authenticated, true);
    assert.equal(loginJson.data.bypassPayment, true);
    assert.ok(loginJson.data.bypassToken.includes('.'));

    const vipBearer = `Bearer ${loginJson.data.bypassToken}`;

    // 5. Generate Token Gratis Instan CPNS -> langsung ACTIVE (tanpa tunggu 30 detik) & bisa dipakai peserta mana pun
    const genCpnsRes = createMockRes();
    await adminBypassHandler(
      {
        method: 'POST',
        url: '/api/admin-bypass',
        headers: { 'content-type': 'application/json', 'x-admin-bypass': vipBearer },
        body: { action: 'generate-token', sku: 'CPNS_INTENSIF' },
      },
      genCpnsRes
    );
    assert.equal(genCpnsRes.statusCode, 200);
    const genCpnsJson = JSON.parse(genCpnsRes.getBody()) as {
      ok: boolean;
      data: { token: string; tokenType: string; quotaTotal: number };
    };
    assert.equal(genCpnsJson.ok, true);
    assert.ok(genCpnsJson.data.token.startsWith('CPNS2026-'));
    assert.equal(genCpnsJson.data.quotaTotal, 3);

    const verifyInstantCpnsRes = createMockRes();
    await gatewayHandler(
      {
        method: 'POST',
        url: '/api/gateway?__route=verify-token',
        headers: { 'content-type': 'application/json' },
        query: { __route: 'verify-token' },
        body: { token: genCpnsJson.data.token },
      } as never,
      verifyInstantCpnsRes as never
    );
    assert.equal(verifyInstantCpnsRes.statusCode, 200);
    const verCpns = JSON.parse(verifyInstantCpnsRes.getBody()) as {
      ok: boolean;
      data: { active: boolean; status: string; remainingSeconds: number };
    };
    assert.equal(verCpns.ok, true);
    assert.equal(verCpns.data.active, true);
    assert.equal(verCpns.data.remainingSeconds, 0);

    // Daftar akun peserta CPNS & validasi token hadiah wildcard + start ujian via VIP bypass
    const authUserRes = createMockRes();
    await gatewayHandler(
      {
        method: 'POST',
        url: '/api/gateway?__route=cpns/auth',
        headers: { 'content-type': 'application/json' },
        query: { __route: 'cpns/auth' },
        body: {
          namaLengkap: 'Kerabat VIP Admin',
          email: 'kerabat@sipadu.my.id',
          whatsapp: '081288887777',
        },
      } as never,
      authUserRes as never
    );
    assert.equal(authUserRes.statusCode, 200);
    const cpnsAuthJson = JSON.parse(authUserRes.getBody()) as {
      ok: boolean;
      data: { sessionToken: string };
    };
    const cpnsBearer = `Bearer ${cpnsAuthJson.data.sessionToken}`;

    const claimGiftRes = createMockRes();
    await gatewayHandler(
      {
        method: 'POST',
        url: '/api/gateway?__route=cpns/validate-token',
        headers: { 'content-type': 'application/json', authorization: cpnsBearer },
        query: { __route: 'cpns/validate-token' },
        body: { token: genCpnsJson.data.token },
      } as never,
      claimGiftRes as never
    );
    assert.equal(claimGiftRes.statusCode, 200);
    const claimGiftJson = JSON.parse(claimGiftRes.getBody()) as {
      ok: boolean;
      data: { valid: boolean; transaction: { status: string; quotaRemaining: number } };
    };
    assert.equal(claimGiftJson.data.valid, true);
    assert.equal(claimGiftJson.data.transaction.status, 'PAID');
    assert.equal(claimGiftJson.data.transaction.quotaRemaining, 3);

    // 6. Generate Token Gratis Instan SIPADU & redeem untuk dokumen manapun
    const genSipaduRes = createMockRes();
    await adminBypassHandler(
      {
        method: 'POST',
        url: '/api/admin-bypass',
        headers: { 'content-type': 'application/json', 'x-admin-bypass': vipBearer },
        body: { action: 'generate-token', sku: 'TIER_4K' },
      },
      genSipaduRes
    );
    assert.equal(genSipaduRes.statusCode, 200);
    const genSipaduJson = JSON.parse(genSipaduRes.getBody()) as {
      ok: boolean;
      data: { token: string; tokenType: string };
    };
    assert.ok(genSipaduJson.data.token.startsWith('SIPADU-'));

    const redeemGiftRes = createMockRes();
    await gatewayHandler(
      {
        method: 'POST',
        url: '/api/gateway?__route=sipadu/validate-admin-token',
        headers: { 'content-type': 'application/json' },
        query: { __route: 'sipadu/validate-admin-token' },
        body: { token: genSipaduJson.data.token, documentId: 'MODUL_AJAR_IPA_7' },
      } as never,
      redeemGiftRes as never
    );
    assert.equal(redeemGiftRes.statusCode, 200);
    const redeemJson = JSON.parse(redeemGiftRes.getBody()) as {
      ok: boolean;
      data: { valid: boolean; receiptToken: string };
    };
    assert.equal(redeemJson.data.valid, true);
    assert.ok(redeemJson.data.receiptToken.includes('.'));

    // 7. Gateway check-payment-status & VIP cpns/exam/start dengan header X-Admin-Bypass sah
    const vipCheckRes = createMockRes();
    await gatewayHandler(
      {
        method: 'GET',
        url: '/api/gateway?__route=check-payment-status&merchantOrderId=SIPADU-DOC-99',
        headers: { 'x-admin-bypass': vipBearer },
        query: { __route: 'check-payment-status', merchantOrderId: 'SIPADU-DOC-99' },
      } as never,
      vipCheckRes as never
    );
    assert.equal(vipCheckRes.statusCode, 200);
    const vipCheckJson = JSON.parse(vipCheckRes.getBody()) as {
      ok: boolean;
      data: { status: string; statusCode: string };
    };
    assert.equal(vipCheckJson.data.status, 'PAID');
    assert.equal(vipCheckJson.data.statusCode, '00');

    const vipExamRes = createMockRes();
    await gatewayHandler(
      {
        method: 'POST',
        url: '/api/gateway?__route=cpns/exam/start',
        headers: {
          'content-type': 'application/json',
          authorization: cpnsBearer,
          'x-admin-bypass': vipBearer,
        },
        query: { __route: 'cpns/exam/start' },
        body: { vipBypass: true, packageSku: 'CPNS_HEMAT', paktaAccepted: true },
      } as never,
      vipExamRes as never
    );
    assert.equal(vipExamRes.statusCode, 200);
    const vipExamJson = JSON.parse(vipExamRes.getBody()) as {
      ok: boolean;
      data: { sessionId: string; questions: Array<unknown> };
    };
    assert.equal(vipExamJson.ok, true);
    assert.ok(vipExamJson.data.sessionId.startsWith('EXM-'));
    assert.equal(vipExamJson.data.questions.length, 110);

    // 8. Token VIP palsu pada gateway cpns/validate-token harus tetap DITOLAK (tidak bisa bypass)
    const forgedBypassRes = createMockRes();
    await gatewayHandler(
      {
        method: 'POST',
        url: '/api/gateway?__route=cpns/validate-token',
        headers: {
          'content-type': 'application/json',
          authorization: cpnsBearer,
          'x-admin-bypass': 'Bearer forged.token',
        },
        query: { __route: 'cpns/validate-token' },
        body: { vipBypass: true, packageSku: 'CPNS_INTENSIF' },
      } as never,
      forgedBypassRes as never
    );
    assert.notEqual(forgedBypassRes.statusCode, 200);
  } finally {
    clearAdminBypassRateLimitForTests();
    if (prevDbPath !== undefined) process.env.SIPADU_DB_PATH = prevDbPath;
    else delete process.env.SIPADU_DB_PATH;
    if (prevAuthSecret !== undefined) process.env.AUTH_SESSION_SECRET = prevAuthSecret;
    else delete process.env.AUTH_SESSION_SECRET;
    if (prevMasterPin !== undefined) process.env.ADMIN_MASTER_PIN = prevMasterPin;
    else delete process.env.ADMIN_MASTER_PIN;
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});

