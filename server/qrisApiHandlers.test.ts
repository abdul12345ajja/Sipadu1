import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import approveHandler, { renderApproveSuccessHtml } from '../api/approve.js';
import gatewayHandler from '../api/gateway.ts';
import { signApproveKey, verifyStatelessActiveToken } from '../api/_qrisShared.js';
import waHandler from '../api/wa.js';
import qrisHandler from '../api/qris.js';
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
    const multilineMsg = 'Halo Admin SIPADU, saya sudah transfer QRIS:\n- Paket: Modul Ajar\n\nhttps://www.sipadu.my.id/api/approve?id=BRI-1&key=xyz';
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

test('api/approve.js memvalidasi id/key (DB maupun stateless HMAC cold-start), mengaktifkan transaksi & token menjadi PAID/LUNAS/ACTIVE, serta merender HTML ramah HP & aman XSS', async () => {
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
      sipaduAdminTokens: {
        'SIPADU-XYZ789': {
          token: 'SIPADU-XYZ789',
          sku: 'TIER_4K',
          targetEmail: '081355556666',
          targetName: 'Rina Marlina',
          schoolName: 'SDN 1 Perbaungan',
          merchantOrderId: 'BRI-SIPADU-1',
          status: 'PENDING',
          createdAt: new Date().toISOString(),
          usedAt: null,
          receiptToken: null,
        },
      },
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
          issued_token: 'CPNS2026-ABC123',
          receipt_token: null,
        },
        'BRI-SIPADU-1': {
          id_transaksi: 'BRI-SIPADU-1',
          moduleType: 'SIPADU',
          userId: null,
          paket: 'Modul Ajar Merdeka',
          sku: 'TIER_4K',
          documentId: 'MODUL_AJAR',
          unlockedDocumentIds: ['MODUL_AJAR'],
          harga_dasar: 4000,
          kode_unik: 45,
          total_bayar: 4045,
          qris_dinamis: '000201',
          status: 'PENDING',
          created_at: new Date().toISOString(),
          paid_at: null,
          confirmed_at: null,
          buyer_name: 'Rina Marlina',
          buyer_whatsapp: '081355556666',
          buyer_contact: '081355556666',
          approve_token: 'valid-sipadu-approve-key-987654',
          issued_token: 'SIPADU-XYZ789',
          receipt_token: null,
        },
      },
      examSessions: {},
      qrisConfig: null,
    };
    fs.writeFileSync(dbFile, JSON.stringify(initialState, null, 2), 'utf8');

    // 1. Parameter hilang -> 400
    const missingRes = createMockRes();
    await approveHandler({ method: 'GET', url: '/api/approve?id=BRI-CPNS-1', query: { id: 'BRI-CPNS-1' } }, missingRes);
    assert.equal(missingRes.statusCode, 400);

    // 2. Kunci salah -> 403
    const badKeyRes = createMockRes();
    await approveHandler(
      {
        method: 'GET',
        url: '/api/approve?id=BRI-CPNS-1&key=wrong-key',
        query: { id: 'BRI-CPNS-1', key: 'wrong-key' },
      },
      badKeyRes
    );
    assert.equal(badKeyRes.statusCode, 403);

    // 3. Kunci valid CPNS -> 200 HTML + DB terbarui ke LUNAS & PAID + token stateless aktif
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
    assert.ok(cpnsHtml.includes('✅ PEMBAYARAN DISETUJUI! Token CPNS2026-'));
    assert.ok(cpnsHtml.includes('untuk Paket Reguler CPNS 2026 sudah aktif.'));
    assert.ok(cpnsHtml.includes('Kirim Token ke Pembeli via WA'));
    assert.ok(cpnsHtml.includes('https://wa.me/6281277778888?text='));

    // 4. Kunci valid SIPADU -> 200 HTML + sipaduAdminTokens ACTIVE + receiptToken terbit
    const okSipaduRes = createMockRes();
    await approveHandler(
      {
        method: 'GET',
        url: '/api/approve?id=BRI-SIPADU-1&key=valid-sipadu-approve-key-987654',
        query: { id: 'BRI-SIPADU-1', key: 'valid-sipadu-approve-key-987654' },
      },
      okSipaduRes
    );
    assert.equal(okSipaduRes.statusCode, 200);
    const sipaduHtml = okSipaduRes.getBody();
    assert.ok(sipaduHtml.includes('✅ PEMBAYARAN DISETUJUI! Token SIPADU-'));
    assert.ok(sipaduHtml.includes('untuk Modul Ajar Merdeka sudah aktif.'));

    const saved = JSON.parse(fs.readFileSync(dbFile, 'utf8'));
    const issuedCpnsToken = saved.qrisTransactions['BRI-CPNS-1'].issued_token;
    const issuedSipaduToken = saved.qrisTransactions['BRI-SIPADU-1'].issued_token;
    assert.equal(saved.qrisTransactions['BRI-CPNS-1'].status, 'LUNAS');
    assert.equal(saved.transactions['BRI-CPNS-1'].status, 'PAID');
    assert.equal(saved.transactions['BRI-CPNS-1'].quotaRemaining, 1);
    assert.equal(saved.tokenIndex[issuedCpnsToken], 'BRI-CPNS-1');
    assert.ok(verifyStatelessActiveToken(issuedCpnsToken));
    assert.equal(saved.qrisTransactions['BRI-SIPADU-1'].status, 'LUNAS');
    assert.ok(saved.qrisTransactions['BRI-SIPADU-1'].receipt_token);
    assert.equal(saved.sipaduAdminTokens[issuedSipaduToken].status, 'ACTIVE');
    assert.ok(saved.sipaduAdminTokens[issuedSipaduToken].receiptToken);
    assert.ok(verifyStatelessActiveToken(issuedSipaduToken));

    // 5. True stateless cold-start (file DB tidak ada sama sekali) memakai HMAC approve_token
    fs.rmSync(dbFile, { force: true });
    const statelessKey = signApproveKey({
      id_transaksi: 'BRI-STATELESS-99',
      moduleType: 'SIPADU',
      sku: 'TIER_8K',
      total_bayar: 8321,
      documentId: 'KKTP_MATEMATIKA',
      unlockedDocumentIds: ['KKTP_MATEMATIKA'],
      schoolKey: '10203040',
      paket: 'KKTP Matematika Fase D',
      buyer_name: 'Hendra Wijaya',
      buyer_whatsapp: '081299998888',
      buyer_contact: '081299998888',
    });
    const coldRes = createMockRes();
    await approveHandler(
      {
        method: 'GET',
        url: `/api/approve?id=BRI-STATELESS-99&key=${encodeURIComponent(statelessKey)}`,
        query: { id: 'BRI-STATELESS-99', key: statelessKey },
      },
      coldRes
    );
    assert.equal(coldRes.statusCode, 200);
    const coldHtml = coldRes.getBody();
    const tokenMatch = coldHtml.match(/data-token="(SIPADU-[A-Z0-9-]+)"/);
    assert.ok(tokenMatch && tokenMatch[1], 'Cold-start approve HTML harus menampilkan token SIPADU aktif');
    assert.ok(coldHtml.includes('KKTP Matematika Fase D'));
    assert.ok(coldHtml.includes('Kirim Token ke Pembeli via WA'));
    assert.ok(coldHtml.includes('https://wa.me/6281299998888?text='));

    // Cek token hasil cold-start via api/gateway.ts /api/token-check
    const gwCheckRes = createMockRes();
    await gatewayHandler(
      {
        method: 'GET',
        url: `/api/gateway?__route=token-check&token=${encodeURIComponent(tokenMatch[1])}`,
        headers: {},
        query: { __route: 'token-check', token: tokenMatch[1] },
      } as never,
      gwCheckRes as never
    );
    assert.equal(gwCheckRes.statusCode, 200);
    const gwJson = JSON.parse(gwCheckRes.getBody()) as {
      ok: boolean;
      data: { found: boolean; tokenType: string; status: string; merchantOrderId: string };
    };
    assert.equal(gwJson.ok, true);
    assert.equal(gwJson.data.found, true);
    assert.equal(gwJson.data.tokenType, 'SIPADU');
    assert.equal(gwJson.data.status, 'ACTIVE');
    assert.equal(gwJson.data.merchantOrderId, 'BRI-STATELESS-99');

    // 6. Escaping HTML mencegah XSS pada nama paket / pembeli
    const escapedHtml = renderApproveSuccessHtml({
      token: 'SIPADU-SAFE1',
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
