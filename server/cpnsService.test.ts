import assert from 'node:assert/strict';
import test from 'node:test';
import { computeCrc16Ccitt } from '../src/utils/qrisDynamic.ts';
import { CpnsDatabase } from './cpnsDatabase.ts';
import {
  adminGenerateToken,
  createCpnsOrder,
  finishCpnsExamSession,
  getAdminAuthStatus,
  loginAdminTokenConsole,
  recordCpnsViolation,
  redeemSipaduAdminToken,
  registerOrLoginCpnsUser,
  saveCpnsExamAnswer,
  setupInitialAdminPassword,
  startCpnsExamSession,
  validateCpnsTokenForUser,
} from './cpnsService.ts';
import {
  approveQrisBriTransactionByAdmin,
  confirmBuyerTransfer,
  createBriTransaction,
} from './qrisBriService.ts';

function buildSampleStaticQris(): string {
  const payload =
    '00020101021126290011ID.CO.BRI.WWW0108936000025204829953033605802ID5912SIPADU STORE6015SERDANG BEDAGAI6304';
  return `${payload}${computeCrc16Ccitt(payload)}`;
}

const TEST_ENV = {
  AUTH_SESSION_SECRET: 'unit-test-secret-sipadu-2026',
  QRIS_STATIS_BRI: buildSampleStaticQris(),
} as NodeJS.ProcessEnv;

test('Alur berurutan 4 langkah CPNS, kunci kepemilikan token 1 akun, pemotongan kuota atomik, dan konfirmasi Admin /admin-token', () => {
  const db = new CpnsDatabase(null);

  // Step 1: Register 2 users
  const regA = registerOrLoginCpnsUser(
    { namaLengkap: 'Andi Pratama', email: 'andi@example.com', whatsapp: '081234567890' },
    db,
    TEST_ENV
  );
  const regB = registerOrLoginCpnsUser(
    { namaLengkap: 'Budi Santoso', email: 'budi@example.com', whatsapp: '081299998888' },
    db,
    TEST_ENV
  );

  // Step 2: Create PENDING order (no token issued yet)
  const order = createCpnsOrder(regA.user, 'CPNS_HEMAT', db);
  assert.equal(order.status, 'PENDING');
  assert.equal(order.paymentMethod, 'QRIS_BRI');
  assert.equal(order.token, null);
  assert.equal(order.amount, 25000);
  assert.equal(order.quotaTotal, 2);

  // Step 3: Create Dynamic BRImerchant QRIS, click "Saya Sudah Transfer", then Admin approves on /admin-token
  const briTx = createBriTransaction(
    { moduleType: 'CPNS', packageSku: 'CPNS_HEMAT' },
    regA.user,
    db,
    TEST_ENV
  );
  assert.equal(briTx.harga_dasar, 25000);
  assert.equal(briTx.total_bayar, 25000 + briTx.kode_unik);

  const confirmed = confirmBuyerTransfer(
    { id_transaksi: briTx.id_transaksi },
    regA.user,
    db,
    TEST_ENV
  );
  assert.equal(confirmed.status, 'MENUNGGU_KONFIRMASI');
  assert.equal(confirmed.buyer_name, 'Andi Pratama');

  const approved = approveQrisBriTransactionByAdmin(briTx.id_transaksi, db, TEST_ENV);
  assert.equal(approved.transaction.status, 'LUNAS');
  assert.ok(approved.token && approved.token.startsWith('CPNS2026-'));

  const issuedToken = approved.token;

  // Cross-account theft prevention: User B cannot validate User A's token
  assert.throws(
    () => validateCpnsTokenForUser(regB.user, issuedToken, db),
    (err: { errorType?: string; status?: number }) =>
      err.errorType === 'FORBIDDEN_403' && err.status === 403
  );

  // Step 4 Guard: Cannot start exam without accepting Pakta Integritas
  assert.throws(
    () => startCpnsExamSession(regA.user, { token: issuedToken, paktaAccepted: false }, db),
    (err: { errorType?: string }) => err.errorType === 'PAKTA_REQUIRED'
  );

  // Start Exam attempt #1: deducts quota 2 -> 1, strips answers/explanations from client payload
  const started = startCpnsExamSession(
    regA.user,
    { token: issuedToken, paktaAccepted: true },
    db
  );
  assert.equal(started.questions.length, 110);
  assert.equal(started.quotaRemaining, 1);
  assert.equal(started.quotaTotal, 2);
  assert.equal('explanation' in started.questions[0], false);
  assert.equal('bestOption' in started.questions[0], false);

  // Save an answer & finish exam
  saveCpnsExamAnswer(regA.user, started.sessionId, started.questions[0].id, 'A', db);
  const finished = finishCpnsExamSession(
    regA.user,
    started.sessionId,
    { [started.questions[1].id]: 'B' },
    db
  );
  assert.equal(finished.status, 'COMPLETED');
  assert.equal(finished.reviewItems.length, 110);
  assert.equal(finished.quotaRemaining, 1);

  // Attempt #2 uses last quota (1 -> 0) and tests 3x violation auto-termination
  const started2 = startCpnsExamSession(
    regA.user,
    { token: issuedToken, paktaAccepted: true },
    db
  );
  assert.equal(started2.quotaRemaining, 0);

  const v1 = recordCpnsViolation(regA.user, started2.sessionId, undefined, db);
  assert.equal(v1.tabViolations, 1);
  assert.equal(v1.terminated, false);

  const v2 = recordCpnsViolation(regA.user, started2.sessionId, undefined, db);
  assert.equal(v2.tabViolations, 2);
  assert.equal(v2.terminated, false);

  const v3 = recordCpnsViolation(regA.user, started2.sessionId, undefined, db);
  assert.equal(v3.tabViolations, 3);
  assert.equal(v3.terminated, true);
  assert.ok(v3.resultSummary);

  // Attempt #3 fails because quotaRemaining === 0
  assert.throws(
    () => validateCpnsTokenForUser(regA.user, issuedToken, db),
    (err: { errorType?: string }) => err.errorType === 'QUOTA_EXHAUSTED'
  );
});

test('Admin Token Console mendukung setup/login aman serta menerbitkan token SIPADU sekali pakai yang hangus setelah dipakai', () => {
  const db = new CpnsDatabase(null);
  const noSecretEnv = {} as NodeJS.ProcessEnv;

  assert.equal(getAdminAuthStatus(db, noSecretEnv).mode, 'needs_setup');
  const setupRes = setupInitialAdminPassword('AdminSipadu2026!', db, noSecretEnv);
  assert.ok(setupRes.adminToken);
  assert.equal(getAdminAuthStatus(db, noSecretEnv).mode, 'claimed_password');

  assert.throws(
    () => loginAdminTokenConsole('wrong-pass', db, noSecretEnv),
    (err: { status?: number }) => err.status === 401
  );
  const loginRes = loginAdminTokenConsole('AdminSipadu2026!', db, noSecretEnv);
  assert.ok(loginRes.adminToken);

  const issuedSipadu = adminGenerateToken(
    {
      mode: 'direct_sipadu',
      email: 'kepsek@sekolah.sch.id',
      namaLengkap: 'Abdul Patah Haris',
      schoolName: 'SDN 101929 Perbaungan',
      sipaduSku: 'BUNDLE_KEPSEK',
    },
    db,
    noSecretEnv
  );
  assert.equal(issuedSipadu.tokenType, 'SIPADU');
  assert.ok(issuedSipadu.token.startsWith('SIPADU-'));

  // First redemption succeeds
  const redeemed = redeemSipaduAdminToken(issuedSipadu.token, db);
  assert.equal(redeemed.valid, true);
  assert.equal(redeemed.sku, 'BUNDLE_KEPSEK');

  // Replay attempt fails (single-use burn)
  assert.throws(
    () => redeemSipaduAdminToken(issuedSipadu.token, db),
    (err: { errorType?: string; status?: number }) =>
      err.errorType === 'TOKEN_EXHAUSTED' && err.status === 409
  );
});
