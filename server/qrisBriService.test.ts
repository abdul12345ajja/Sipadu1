import assert from 'node:assert/strict';
import test from 'node:test';
import { computeCrc16Ccitt, verifyQrisCrc16 } from '../src/utils/qrisDynamic.ts';
import { CpnsDatabase } from './cpnsDatabase.ts';
import { registerOrLoginCpnsUser, validateCpnsTokenForUser } from './cpnsService.ts';
import { verifyReceiptToken } from './paymentPricing.ts';
import {
  approveQrisBriByApproveToken,
  approveQrisBriTransactionByAdmin,
  BRI_PENDING_WINDOW_MS,
  checkBriTransactionStatus,
  confirmBuyerTransfer,
  createBriTransaction,
  getEffectiveStaticQrisConfig,
  resolveWaRedirectUrl,
  saveAdminStaticQrisConfig,
  updateBriTransactionContact,
} from './qrisBriService.ts';
import { redeemSipaduAdminToken, verifyHybridTokenAsync } from './cpnsService.ts';
import {
  AUTO_APPROVE_WAIT_MS,
  deriveDeterministicToken,
  signRevokeLink,
  signStatelessOrderLink,
  verifyRevokeLink,
  verifyStatelessOrderLink,
} from '../api/_qrisShared.js';

function buildValidStaticQris(): string {
  const payloadNoCrc =
    '00020101021126290011ID.CO.BRI.WWW0108936000025204829953033605802ID5912SIPADU STORE6015SERDANG BEDAGAI6304';
  return `${payloadNoCrc}${computeCrc16Ccitt(payloadNoCrc)}`;
}

const TEST_ENV = {
  AUTH_SESSION_SECRET: 'test-sipadu-session-secret-2026',
  ADMIN_WA_NUMBER: '081234567890',
  QRIS_STATIS_BRI: `  "${buildValidStaticQris().slice(0, 40)}\n${buildValidStaticQris().slice(40)}"  `,
} as NodeJS.ProcessEnv;

test('getEffectiveStaticQrisConfig membersihkan spasi/newline QRIS_STATIS_BRI dan menampilkan pesan netral jika kosong', () => {
  const db = new CpnsDatabase(null);
  const cfg = getEffectiveStaticQrisConfig(db, TEST_ENV);
  assert.equal(cfg.configured, true);
  assert.equal(cfg.source, 'env');
  assert.equal(cfg.crcValid, true);

  assert.throws(
    () =>
      createBriTransaction(
        { moduleType: 'SIPADU', sku: 'TIER_4K' },
        null,
        db,
        { AUTH_SESSION_SECRET: 'x' } as NodeJS.ProcessEnv
      ),
    (err: { status?: number; message?: string }) =>
      err.status === 503 &&
      Boolean(err.message?.includes('Sedang memuat QRIS pembayaran')) &&
      !String(err.message).toLowerCase().includes('duitku')
  );
});

test('resolveWaRedirectUrl merahasiakan nomor WA di server, menormalisasi 08->62, dan menjaga baris baru (newline)', () => {
  const msg = 'Halo Admin SIPADU, saya sudah transfer QRIS:\n- Paket: Modul Ajar\n\nhttps://www.sipadu.my.id/api/approve?id=BRI-1&key=abc';
  const url = resolveWaRedirectUrl(msg, TEST_ENV);
  assert.equal(url, `https://wa.me/6281234567890?text=${encodeURIComponent(msg)}`);

  assert.throws(
    () => resolveWaRedirectUrl('Halo', { ...TEST_ENV, ADMIN_WA_NUMBER: '' }),
    (err: { status?: number }) => err.status === 503
  );
});

test('Alur penuh SIPADU QRIS BRImerchant: kode unik, Saya Sudah Transfer (MENUNGGU_AKTIVASI 30s), dan TERIMA & AKTIFKAN TOKEN -> LUNAS', () => {
  const db = new CpnsDatabase(null);

  const tx = createBriTransaction(
    {
      moduleType: 'SIPADU',
      sku: 'TIER_4K',
      documentId: 'MODUL_AJAR',
      unlockedDocumentIds: ['MODUL_AJAR'],
      paketLabel: 'Modul Ajar Merdeka',
    },
    null,
    db,
    TEST_ENV
  );

  assert.ok(tx.id_transaksi.startsWith('BRI-'));
  assert.equal(tx.status, 'PENDING');
  assert.equal(tx.harga_dasar, 4000);
  assert.ok(tx.kode_unik >= 1 && tx.kode_unik <= 999);
  assert.equal(tx.total_bayar, 4000 + tx.kode_unik);
  assert.equal(verifyQrisCrc16(tx.qris_dinamis), true);
  assert.ok(tx.approve_token && tx.approve_token.length >= 32);
  assert.ok(tx.revokeSig && verifyRevokeLink(tx.id_transaksi, tx.revokeSig, TEST_ENV));
  assert.ok(tx.issued_token && tx.issued_token.startsWith('SIPADU-'));

  // Sebelum konfirmasi/disetujui Admin, status check menyembunyikan approve_token + issued_token
  const pendingCheck = checkBriTransactionStatus(tx.id_transaksi, db);
  assert.equal(pendingCheck.status, 'PENDING');
  assert.equal(pendingCheck.issued_token, null);
  assert.equal(pendingCheck.receipt_token, null);
  assert.equal('approve_token' in pendingCheck, false);
  assert.throws(
    () => redeemSipaduAdminToken(tx.issued_token!, db),
    (err: { status?: number }) => err.status === 409
  );

  // Pembeli menekan "Saya Sudah Transfer" tanpa nama/WA ditolak 400 (kecuali fromWaConfirm: true)
  assert.throws(
    () =>
      confirmBuyerTransfer(
        { id_transaksi: tx.id_transaksi, buyerName: '', buyerWhatsapp: '123' },
        null,
        db,
        TEST_ENV
      ),
    (err: { status?: number }) => err.status === 400
  );

  // Konfirmasi sah mencatat MENUNGGU_AKTIVASI dengan timer 30 detik & menampilkan token pratinjau
  const confirmed = confirmBuyerTransfer(
    {
      id_transaksi: tx.id_transaksi,
      buyerName: 'Rina Marlina',
      buyerWhatsapp: '081355556666',
    },
    null,
    db,
    TEST_ENV
  );
  assert.equal(confirmed.status, 'MENUNGGU_AKTIVASI');
  assert.equal(confirmed.buyer_name, 'Rina Marlina');
  assert.equal(confirmed.buyer_whatsapp, '081355556666');
  assert.ok(typeof confirmed.activation_started_at === 'number' && confirmed.activation_started_at > 0);
  assert.equal(confirmed.remainingSeconds, Math.ceil(AUTO_APPROVE_WAIT_MS / 1000));
  assert.equal(confirmed.issued_token, tx.issued_token);

  // Selama < 30 detik dan belum di-approve admin, redeem ditolak 409 dengan pesan hitung mundur
  assert.throws(
    () => redeemSipaduAdminToken(tx.issued_token!, db, TEST_ENV),
    (err: { status?: number; message?: string }) =>
      err.status === 409 && Boolean(err.message?.includes('aktif dalam'))
  );

  // Admin klik "TERIMA & AKTIFKAN TOKEN" sebelum 30 detik habis -> langsung LUNAS seketika
  const approved = approveQrisBriTransactionByAdmin(tx.id_transaksi, db, TEST_ENV);
  assert.equal(approved.transaction.status, 'LUNAS');
  assert.equal(approved.tokenType, 'SIPADU');
  assert.equal(approved.token, tx.issued_token);
  assert.ok(approved.receiptToken);

  const polled = checkBriTransactionStatus(tx.id_transaksi, db);
  assert.equal(polled.status, 'LUNAS');
  assert.ok(polled.receipt_token);
  assert.equal(polled.issued_token, tx.issued_token);

  const receipt = verifyReceiptToken(polled.receipt_token!, tx.id_transaksi, 'MODUL_AJAR', TEST_ENV);
  assert.equal(receipt.valid, true);
  assert.equal(receipt.sku, 'TIER_4K');
  assert.equal(receipt.amount, tx.total_bayar);
  assert.deepEqual(receipt.unlockedDocumentIds, ['MODUL_AJAR']);
});

test('Alur 1-klik WA Approve: sinkronisasi kontak, validasi approveToken, & aktivasi otomatis token SIPADU dan CPNS', () => {
  const db = new CpnsDatabase(null);

  // 1. Alur SIPADU via updateBriTransactionContact + approveQrisBriByApproveToken
  const sipaduTx = createBriTransaction(
    {
      moduleType: 'SIPADU',
      sku: 'TIER_4K',
      documentId: 'MODUL_AJAR',
      paketLabel: 'Modul Ajar IPAS',
    },
    null,
    db,
    TEST_ENV
  );
  assert.throws(
    () =>
      updateBriTransactionContact(
        { id_transaksi: sipaduTx.id_transaksi, approve_token: 'salah', buyerWhatsapp: '081200001111' },
        db
      ),
    (err: { status?: number }) => err.status === 403
  );
  updateBriTransactionContact(
    {
      id_transaksi: sipaduTx.id_transaksi,
      approve_token: sipaduTx.approve_token!,
      buyerName: 'Dewi Lestari',
      buyerWhatsapp: '081200001111',
      buyerContact: '081200001111',
    },
    db
  );
  assert.throws(
    () => approveQrisBriByApproveToken(sipaduTx.id_transaksi, 'kunci-salah', db, TEST_ENV),
    (err: { status?: number }) => err.status === 403
  );
  const sipaduApproved = approveQrisBriByApproveToken(
    sipaduTx.id_transaksi,
    sipaduTx.approve_token!,
    db,
    TEST_ENV
  );
  assert.equal(sipaduApproved.transaction.status, 'LUNAS');
  assert.equal(sipaduApproved.transaction.buyer_name, 'Dewi Lestari');
  assert.equal(sipaduApproved.transaction.buyer_whatsapp, '081200001111');
  assert.equal(sipaduApproved.token, sipaduTx.issued_token);

  const redeemed = redeemSipaduAdminToken(sipaduApproved.token, db);
  assert.equal(redeemed.valid, true);
  assert.equal(redeemed.merchantOrderId, sipaduTx.id_transaksi);

  // 2. Alur CPNS: token CPNS2026 dibuat PENDING saat Langkah 3, ditolak 403 sebelum approve, lalu langsung aktif saat 1-klik approve
  const reg = registerOrLoginCpnsUser(
    { namaLengkap: 'Budi Santoso', email: 'budi@example.com', whatsapp: '081399990000' },
    db,
    TEST_ENV
  );
  const cpnsTx = createBriTransaction(
    { moduleType: 'CPNS', packageSku: 'CPNS_HEMAT' },
    reg.user,
    db,
    TEST_ENV
  );
  assert.ok(cpnsTx.issued_token?.startsWith('CPNS2026-'));
  assert.throws(
    () => validateCpnsTokenForUser(reg.user, cpnsTx.issued_token!, db),
    (err: { status?: number }) => err.status === 403
  );

  const cpnsApproved = approveQrisBriByApproveToken(
    cpnsTx.id_transaksi,
    cpnsTx.approve_token!,
    db,
    TEST_ENV
  );
  assert.equal(cpnsApproved.transaction.status, 'LUNAS');
  assert.equal(cpnsApproved.token, cpnsTx.issued_token);

  const cpnsValid = validateCpnsTokenForUser(reg.user, cpnsApproved.token, db);
  assert.equal(cpnsValid.valid, true);
  assert.equal(cpnsValid.transaction.quotaRemaining, 2);
});

test('Alur CPNS QRIS BRImerchant: MENUNGGU_AKTIVASI, TERIMA & AKTIFKAN TOKEN terikat pada userId, serta penolakan tagihan kedaluwarsa', () => {
  const db = new CpnsDatabase(null);
  saveAdminStaticQrisConfig(
    { rawStaticQris: buildValidStaticQris(), merchantLabel: 'SIPADU BRI TEST' },
    db
  );

  const reg = registerOrLoginCpnsUser(
    { namaLengkap: 'Siti Rahmawati', email: 'siti@example.com', whatsapp: '081311112222' },
    db,
    TEST_ENV
  );

  const cpnsTx = createBriTransaction(
    { moduleType: 'CPNS', packageSku: 'CPNS_REGULER' },
    reg.user,
    db,
    TEST_ENV
  );

  assert.equal(cpnsTx.harga_dasar, 15000);
  assert.equal(cpnsTx.total_bayar, 15000 + cpnsTx.kode_unik);

  // Buat transaksi PENDING kedaluwarsa (>30 menit lalu)
  const expiredTx = createBriTransaction(
    { moduleType: 'SIPADU', sku: 'TIER_3K', documentId: 'PROTA' },
    null,
    db,
    TEST_ENV
  );
  expiredTx.created_at = new Date(Date.now() - BRI_PENDING_WINDOW_MS - 60_000).toISOString();
  db.saveQrisTransaction(expiredTx);

  const expiredCheck = checkBriTransactionStatus(expiredTx.id_transaksi, db);
  assert.equal(expiredCheck.status, 'EXPIRED');
  assert.equal(expiredCheck.expired, true);

  // Pembeli CPNS klik "Saya Sudah Transfer"
  const waiting = confirmBuyerTransfer(
    { id_transaksi: cpnsTx.id_transaksi },
    reg.user,
    db,
    TEST_ENV
  );
  assert.equal(waiting.status, 'MENUNGGU_AKTIVASI');
  assert.equal(waiting.buyer_name, 'Siti Rahmawati');
  assert.ok((waiting.remainingSeconds ?? 0) > 0 && (waiting.remainingSeconds ?? 0) <= 30);

  // Admin klik "TERIMA & AKTIFKAN TOKEN" -> status LUNAS & Token CPNS2026 langsung aktif
  const approved = approveQrisBriTransactionByAdmin(cpnsTx.id_transaksi, db, TEST_ENV);
  assert.equal(approved.transaction.status, 'LUNAS');
  assert.ok(approved.token.startsWith('CPNS2026-'));

  const validation = validateCpnsTokenForUser(reg.user, approved.token, db);
  assert.equal(validation.valid, true);
  assert.equal(validation.transaction.quotaRemaining, 1);
});

test('Sistem Hibrida 30 detik (Otomatis + Manual) Stateless tanpa kadaluarsa & pembatalan Admin via Revoke', async () => {
  const db = new CpnsDatabase(null);

  // 1. Transaksi SIPADU lalu pembeli tekan "Konfirmasi ke WhatsApp Admin" (fromWaConfirm: true, tanpa isi nama/WA manual)
  const sipaduTx = createBriTransaction(
    {
      moduleType: 'SIPADU',
      sku: 'TIER_15K',
      documentId: 'MODUL_AJAR_IPA',
      schoolKey: '20201122',
      paketLabel: 'Modul Ajar IPA Kelas 7',
    },
    null,
    db,
    TEST_ENV
  );

  assert.ok(sipaduTx.p && sipaduTx.s);
  const verifiedInit = verifyStatelessOrderLink(sipaduTx.p, sipaduTx.s, TEST_ENV);
  assert.ok(verifiedInit);
  assert.equal(verifiedInit.stage, 'init');
  assert.equal('exp' in JSON.parse(Buffer.from(sipaduTx.p, 'base64url').toString('utf8')), false);

  const waConfirmed = confirmBuyerTransfer(
    { id_transaksi: sipaduTx.id_transaksi, fromWaConfirm: true },
    null,
    db,
    TEST_ENV
  );
  assert.equal(waConfirmed.status, 'MENUNGGU_AKTIVASI');
  assert.equal(waConfirmed.remainingSeconds, 30);
  assert.equal(waConfirmed.issued_token, sipaduTx.issued_token);
  assert.ok(waConfirmed.p && waConfirmed.s);
  const verifiedConf = verifyStatelessOrderLink(waConfirmed.p!, waConfirmed.s!, TEST_ENV);
  assert.equal(verifiedConf?.stage, 'conf');

  // Selama < 30 detik: verifyHybridTokenAsync mengembalikan MENUNGGU_AKTIVASI & hitung mundur
  const earlyVerify = await verifyHybridTokenAsync(
    { token: sipaduTx.issued_token!, p: waConfirmed.p, s: waConfirmed.s },
    db,
    TEST_ENV
  );
  assert.equal(earlyVerify.status, 'MENUNGGU_AKTIVASI');
  assert.equal(earlyVerify.active, false);
  assert.ok(earlyVerify.remainingSeconds >= 1 && earlyVerify.remainingSeconds <= 30);
  assert.ok(earlyVerify.message.includes('aktif dalam'));

  // 2. Simulasi melewati 30 detik: auto-approve aktif otomatis tanpa klik Admin!
  const storedQris = db.getQrisTransaction(sipaduTx.id_transaksi)!;
  storedQris.activation_started_at = Date.now() - AUTO_APPROVE_WAIT_MS - 1000;
  db.saveQrisTransaction(storedQris);

  const autoStatus = checkBriTransactionStatus(sipaduTx.id_transaksi, db, TEST_ENV);
  assert.equal(autoStatus.status, 'LUNAS');
  assert.equal(autoStatus.autoApproved, true);
  assert.equal(autoStatus.issued_token, sipaduTx.issued_token);
  assert.ok(autoStatus.receipt_token);

  const autoRedeemed = redeemSipaduAdminToken(sipaduTx.issued_token!, db, TEST_ENV);
  assert.equal(autoRedeemed.valid, true);
  assert.equal(autoRedeemed.merchantOrderId, sipaduTx.id_transaksi);

  // 3. Simulasi cold-start (container baru tanpa DB) dengan payload konfirmasi berumur > 30 detik & bahkan berhari-hari (no expiration)
  const daysAgo = Date.now() - 14 * 24 * 60 * 60 * 1000;
  const oldConfirmedPs = signStatelessOrderLink(
    {
      pkg: 'Modul Ajar IPA Kelas 7',
      amount: sipaduTx.total_bayar,
      buyer: '081234560000',
      orderId: sipaduTx.id_transaksi,
      sku: 'TIER_15K',
      moduleType: 'SIPADU',
      documentId: 'MODUL_AJAR_IPA',
      schoolKey: '20201122',
      createdAt: daysAgo,
      stage: 'conf',
    },
    TEST_ENV
  );

  const coldAutoVerify = await verifyHybridTokenAsync(
    { token: sipaduTx.issued_token!, p: oldConfirmedPs.p, s: oldConfirmedPs.s },
    new CpnsDatabase(null),
    TEST_ENV
  );
  assert.equal(coldAutoVerify.valid, true);
  assert.equal(coldAutoVerify.active, true);
  assert.equal(coldAutoVerify.status, 'ACTIVE');
  assert.equal(coldAutoVerify.autoApproved, true);

  const coldRedeem = redeemSipaduAdminToken(
    sipaduTx.issued_token!,
    new CpnsDatabase(null),
    TEST_ENV,
    { p: oldConfirmedPs.p, s: oldConfirmedPs.s }
  );
  assert.equal(coldRedeem.valid, true);
  assert.equal(coldRedeem.sku, 'TIER_15K');

  // 4. Simulasi CPNS: early admin approve langsung membuka sebelum 30 detik, sedangkan auto-30s membuka tanpa admin
  const reg = registerOrLoginCpnsUser(
    { namaLengkap: 'Lina Kartika', email: 'lina@example.com', whatsapp: '081344445555' },
    db,
    TEST_ENV
  );
  const cpnsTx = createBriTransaction(
    { moduleType: 'CPNS', packageSku: 'CPNS_INTENSIF' },
    reg.user,
    db,
    TEST_ENV
  );
  const cpnsConf = confirmBuyerTransfer(
    { id_transaksi: cpnsTx.id_transaksi, fromWaConfirm: true },
    reg.user,
    db,
    TEST_ENV
  );
  assert.equal(cpnsConf.status, 'MENUNGGU_AKTIVASI');
  assert.throws(
    () => validateCpnsTokenForUser(reg.user, cpnsTx.issued_token!, db, TEST_ENV),
    (err: { status?: number; message?: string }) =>
      err.status === 409 && Boolean(err.message?.includes('aktif dalam'))
  );

  // Admin klik approve sebelum 30 detik
  const cpnsEarlyApproved = approveQrisBriByApproveToken(
    undefined,
    undefined,
    db,
    TEST_ENV,
    { p: cpnsConf.p, s: cpnsConf.s }
  );
  assert.equal(cpnsEarlyApproved.transaction.status, 'LUNAS');
  const cpnsValidNow = validateCpnsTokenForUser(reg.user, cpnsEarlyApproved.token, db, TEST_ENV);
  assert.equal(cpnsValidNow.valid, true);
  assert.equal(cpnsValidNow.transaction.quotaRemaining, 3);

  // 5. Jika Admin membatalkan (revoke) pesanan, token DIBLOKIR PERMANEN meski sudah lewat 30 detik
  const revokeOrderTx = createBriTransaction(
    {
      moduleType: 'SIPADU',
      sku: 'TIER_4K',
      documentId: 'MODUL_AJAR',
      paketLabel: 'Modul Ajar Merdeka',
    },
    null,
    db,
    TEST_ENV
  );
  const revConf = confirmBuyerTransfer(
    { id_transaksi: revokeOrderTx.id_transaksi, fromWaConfirm: true },
    null,
    db,
    TEST_ENV
  );
  const revSig = signRevokeLink(revokeOrderTx.id_transaksi, TEST_ENV);
  assert.equal(verifyRevokeLink(revokeOrderTx.id_transaksi, revSig, TEST_ENV), true);

  // Simulasikan timer sudah lewat 30 detik, namun admin menandai revoke
  const revRow = db.getQrisTransaction(revokeOrderTx.id_transaksi)!;
  revRow.activation_started_at = Date.now() - 60_000;
  revRow.status = 'DIBATALKAN';
  db.saveQrisTransaction(revRow);
  db.markOrderRevoked(revokeOrderTx.id_transaksi);

  const revokedStatus = checkBriTransactionStatus(revokeOrderTx.id_transaksi, db, TEST_ENV);
  assert.equal(revokedStatus.status, 'DIBATALKAN');
  assert.equal(revokedStatus.revoked, true);
  assert.equal(revokedStatus.issued_token, null);

  const revokedVerify = await verifyHybridTokenAsync(
    { token: revokeOrderTx.issued_token!, p: revConf.p, s: revConf.s },
    db,
    TEST_ENV
  );
  assert.equal(revokedVerify.status, 'REVOKED');
  assert.equal(revokedVerify.active, false);
  assert.equal(revokedVerify.revoked, true);

  assert.throws(
    () => redeemSipaduAdminToken(revokeOrderTx.issued_token!, db, TEST_ENV),
    (err: { status?: number }) => err.status === 403
  );
});


