import assert from 'node:assert/strict';
import test from 'node:test';
import apiIndexHandler from '../api/index.ts';
import { signAdminMasterBypassToken } from './_qrisShared.js';
import {
  buildSkbKisiKisiWithBidangStudi,
  getJenjangOptionsForJabatan,
  inferCustomJabatanKisiKisi,
  resolveSkbBidangStudiOptions,
} from '../shared/skbKisiKisi.ts';
import { CpnsDatabase } from './cpnsDatabase.ts';
import {
  finishCpnsExamSession,
  registerOrLoginCpnsUser,
  startCpnsExamSessionVip,
} from './cpnsService.ts';
import {
  buildSkbPrompt,
  determineNextTipeHots,
  determineSkbSegmen,
  finishSkbExamSession,
  getSkbServerStatus,
  issueSkdGraduationTokenForUser,
  recordSkbViolationSession,
  resolveServerGeminiApiKey,
  saveAndAdvanceSkbQuestion,
  startSkbExamSession,
  verifySkbEntryToken,
  verifySkbEntryTokenAsync,
  type SkbQuestionGeneratorContext,
  type SkbQuestionGeneratorFn,
} from './skbService.ts';
import {
  issueSkdGraduationJwtToken,
  sealSkbSessionSnapshot,
  unsealSkbSessionSnapshot,
  verifySkdGraduationJwtToken,
} from './skbToken.ts';

const TEST_ENV: NodeJS.ProcessEnv = {
  ...process.env,
  TOKEN_SECRET_KEY: 'super-secret-skb-jwt-signing-key-for-tests-2026',
  AUTH_SESSION_SECRET: 'fallback-auth-secret-2026',
};

function createStubGenerator(capturedContexts: SkbQuestionGeneratorContext[]): SkbQuestionGeneratorFn {
  return async (ctx) => {
    capturedContexts.push(ctx);
    return {
      nomor_soal: ctx.nomorSoal,
      tipe_hots: ctx.targetTipeHots,
      pertanyaan: `[Soal #${ctx.nomorSoal} · ${ctx.segmen} · L${ctx.adaptiveLevel}] Analisis skenario ${ctx.jabatan} topik unik ke-${ctx.nomorSoal}.`,
      opsi: {
        A: `Tindakan sesuai regulasi aktif #${ctx.nomorSoal}`,
        B: 'Alternatif kurang tepat B',
        C: 'Alternatif kurang tepat C',
        D: 'Alternatif kurang tepat D',
        E: 'Alternatif kurang tepat E',
      },
      kunci_jawaban: 'A',
      pembahasan: `Berdasarkan regulasi terbaru (${ctx.kisiKisi.regulasiTerbaruOverride[0]}), opsi A adalah langkah paling tepat.`,
      ringkasan_topik: `Topik-${ctx.nomorSoal}-${ctx.targetTipeHots}-L${ctx.adaptiveLevel}`,
    };
  };
}

test('JWT HS256 SKD Graduation Token signs, verifies, rejects tampering and expiration', () => {
  const token = issueSkdGraduationJwtToken(
    {
      namaPeserta: 'Budi Santoso',
      jabatan: 'Pranata Komputer Ahli Pertama',
      targetSoal: 80,
      scores: { twk: 100, tiu: 120, tkp: 195, total: 415 },
    },
    TEST_ENV
  );

  const verified = verifySkbEntryToken(token, TEST_ENV);
  assert.equal(verified.valid, true);
  assert.equal(verified.payload.nama_peserta, 'Budi Santoso');
  assert.equal(verified.payload.jabatan, 'Pranata Komputer Ahli Pertama');
  assert.equal(verified.payload.target_soal, 80);
  assert.equal(verified.kisiKisi.jenjang, 'Ahli Pertama');

  // Tamper signature
  const parts = token.split('.');
  const tampered = `${parts[0]}.${parts[1]}.tamperedSignatureXYZ`;
  assert.throws(() => verifySkdGraduationJwtToken(tampered, TEST_ENV), /Tanda tangan/);

  // Wrong secret rejected
  assert.throws(
    () =>
      verifySkdGraduationJwtToken(token, {
        ...TEST_ENV,
        TOKEN_SECRET_KEY: 'completely-different-secret-key-999999',
      }),
    /Tanda tangan/
  );

  // Expired token rejected
  const expiredToken = issueSkdGraduationJwtToken(
    {
      namaPeserta: 'Expired User',
      jabatan: 'Analis Kebijakan Ahli Pertama',
      targetSoal: 100,
      ttlMs: -5000,
    },
    TEST_ENV
  );
  assert.throws(() => verifySkdGraduationJwtToken(expiredToken, TEST_ENV), /masa berlaku/);
});

test('inferCustomJabatanKisiKisi calibrates Jenjang Terampil vs Ahli Pertama and custom jabatan', () => {
  const prakomTerampil = inferCustomJabatanKisiKisi('Pranata Komputer Terampil');
  assert.equal(prakomTerampil.jenjang, 'Terampil');

  const customApoteker = inferCustomJabatanKisiKisi('Apoteker Ahli Muda');
  assert.equal(customApoteker.jenjang, 'Ahli Muda');
  assert.match(customApoteker.referensiMenpan, /B\/5457\/M\.SM\.01\.00\/2024/);
});

test('issueSkdGraduationTokenForUser allows both non-passing and passing SKD sessions with locked jabatan & jenjang', async () => {
  const db = new CpnsDatabase(null);
  const { user } = registerOrLoginCpnsUser(
    {
      namaLengkap: 'Siti Aminah',
      email: 'siti@example.com',
      whatsapp: '081234567890',
      jabatan: 'Auditor Ahli Pertama',
      jenjang: 'Ahli Pertama',
    },
    db,
    TEST_ENV
  );
  assert.equal(user.jabatan, 'Auditor Ahli Pertama');
  assert.equal(user.jenjang, 'Ahli Pertama');

  db.saveExamSession({
    sessionId: 'EXM-FAIL',
    userId: user.userId,
    merchantOrderId: 'ORD-1',
    token: 'TOK-1',
    paktaAcceptedAt: new Date().toISOString(),
    startedAt: new Date().toISOString(),
    expiresAt: new Date(Date.now() + 60000).toISOString(),
    finishedAt: new Date().toISOString(),
    status: 'COMPLETED',
    tabViolations: 0,
    orderedQuestionIds: [],
    optionOrders: {},
    answers: {},
    resultSummary: {
      totalScore: 280,
      maxTotalScore: 550,
      passedAll: false,
      categories: [
        { category: 'TWK', label: 'Tes Wawasan Kebangsaan (TWK)', rawScore: 55, maxPossible: 150, passingGrade: 65, passed: false, answeredCount: 20, questionCount: 30 },
        { category: 'TIU', label: 'Tes Intelegensia Umum (TIU)', rawScore: 95, maxPossible: 175, passingGrade: 80, passed: true, answeredCount: 25, questionCount: 35 },
        { category: 'TKP', label: 'Tes Karakteristik Pribadi (TKP)', rawScore: 130, maxPossible: 225, passingGrade: 166, passed: false, answeredCount: 40, questionCount: 45 },
      ],
    },
  });

  // Non-passing SKD MUST still receive valid SKB access token
  const failIssued = await issueSkdGraduationTokenForUser(
    user,
    { sessionId: 'EXM-FAIL', targetSoal: 80 },
    db,
    TEST_ENV
  );
  assert.match(failIssued.skbToken, /^SKB-[A-F0-9]{8}-[A-F0-9]{4}$/);
  assert.equal(failIssued.payload.nama_peserta, 'Siti Aminah');
  assert.equal(failIssued.payload.jabatan, 'Auditor Ahli Pertama');
  assert.equal(failIssued.kisiKisi.jenjang, 'Ahli Pertama');
  assert.equal(failIssued.payload.target_soal, 80);

  // Verify token entry automatically trims spaces and converts lowercase -> uppercase
  const verifiedTrimmed = await verifySkbEntryTokenAsync(
    `  ${failIssued.skbToken.toLowerCase()}   `,
    TEST_ENV,
    { db, skbTokenProof: failIssued.skbTokenProof }
  );
  assert.equal(verifiedTrimmed.valid, true);
  assert.equal(verifiedTrimmed.normalizedToken, failIssued.skbToken);
  assert.equal(verifiedTrimmed.jabatan, 'Auditor Ahli Pertama');
  assert.equal(verifiedTrimmed.jenjang, 'Ahli Pertama');

  db.saveExamSession({
    sessionId: 'EXM-PASS',
    userId: user.userId,
    merchantOrderId: 'ORD-1',
    token: 'TOK-1',
    paktaAcceptedAt: new Date().toISOString(),
    startedAt: new Date().toISOString(),
    expiresAt: new Date(Date.now() + 60000).toISOString(),
    finishedAt: new Date().toISOString(),
    status: 'COMPLETED',
    tabViolations: 0,
    orderedQuestionIds: [],
    optionOrders: {},
    answers: {},
    resultSummary: {
      totalScore: 410,
      maxTotalScore: 550,
      passedAll: true,
      categories: [
        { category: 'TWK', label: 'Tes Wawasan Kebangsaan (TWK)', rawScore: 100, maxPossible: 150, passingGrade: 65, passed: true, answeredCount: 30, questionCount: 30 },
        { category: 'TIU', label: 'Tes Intelegensia Umum (TIU)', rawScore: 120, maxPossible: 175, passingGrade: 80, passed: true, answeredCount: 35, questionCount: 35 },
        { category: 'TKP', label: 'Tes Karakteristik Pribadi (TKP)', rawScore: 190, maxPossible: 225, passingGrade: 166, passed: true, answeredCount: 45, questionCount: 45 },
      ],
    },
  });

  const issued = await issueSkdGraduationTokenForUser(
    user,
    { sessionId: 'EXM-PASS', jabatan: 'Auditor Ahli Pertama', targetSoal: 80 },
    db,
    TEST_ENV
  );
  assert.equal(issued.payload.nama_peserta, 'Siti Aminah');
  assert.equal(issued.payload.jabatan, 'Auditor Ahli Pertama');
  assert.equal(issued.payload.target_soal, 80);
});

test('finishCpnsExamSession mints SKB token even when failing SKD, and startSkbExamSession locks jabatan with trim+uppercase token', async () => {
  const db = new CpnsDatabase(null);
  const { user } = registerOrLoginCpnsUser(
    {
      namaLengkap: 'Bagus Pratama',
      email: 'bagus@example.com',
      whatsapp: '081345678901',
      jabatan: 'Pranata Komputer Terampil',
      jenjang: 'Terampil',
    },
    db,
    TEST_ENV
  );

  const startedSkd = startCpnsExamSessionVip(
    user,
    { packageSku: 'CPNS_REGULER', paktaAccepted: true },
    db,
    TEST_ENV
  );
  // Finish immediately with 0 answers (fails SKD passing grade)
  const finishedSkd = finishCpnsExamSession(user, startedSkd.sessionId, {}, db, TEST_ENV);
  assert.equal(finishedSkd.resultSummary.passedAll, false);
  assert.match(finishedSkd.skbToken || '', /^SKB-[A-F0-9]{8}-[A-F0-9]{4}$/);
  assert.ok(finishedSkd.skbTokenProof);

  // Use clean fresh DB instance to simulate stateless serverless cold start using skbTokenProof
  const freshDb = new CpnsDatabase(null);
  const captured: SkbQuestionGeneratorContext[] = [];
  const generatorFn = createStubGenerator(captured);

  const skbSession = await startSkbExamSession(
    {
      mode: 'TOKEN_SKD',
      token: `  ${finishedSkd.skbToken!.toLowerCase()}  `,
      skbTokenProof: finishedSkd.skbTokenProof,
      jabatan: user.jabatan,
      jenjang: user.jenjang,
    },
    { db: freshDb, env: TEST_ENV, generatorFn }
  );

  assert.equal(skbSession.namaPeserta, 'Bagus Pratama');
  assert.equal(skbSession.jabatan, 'Pranata Komputer Terampil');
  assert.equal(skbSession.jenjang, 'Terampil');
  assert.equal(captured[0].jabatan, 'Pranata Komputer Terampil');
  assert.equal(captured[0].kisiKisi.jenjang, 'Terampil');

  // Invalid token must fail
  await assert.rejects(
    () =>
      startSkbExamSession(
        {
          mode: 'TOKEN_SKD',
          token: '  skb-invalid-9999 ',
          skbTokenProof: finishedSkd.skbTokenProof,
        },
        { db: freshDb, env: TEST_ENV, generatorFn }
      ),
    /Token SKB tidak valid/
  );
});

test('SKB Adaptive Flow: 1 question per click, Literasi/Numerasi alternation, +1/-1 leveling, topic history, hidden kunci_jawaban, and final grading', async () => {
  const db = new CpnsDatabase(null);
  const captured: SkbQuestionGeneratorContext[] = [];
  const generatorFn = createStubGenerator(captured);

  const started = await startSkbExamSession(
    {
      mode: 'DEMO',
      namaPeserta: 'Rahmat Hidayat',
      jabatan: 'Analis Kebijakan Ahli Pertama',
      targetSoal: 80,
    },
    { db, env: TEST_ENV, generatorFn }
  );

  // Confirm only 1 question generated initially & kunci_jawaban/pembahasan are omitted
  assert.equal(captured.length, 1);
  assert.equal(started.targetSoal, 80);
  assert.equal(started.adaptiveLevel, 2);
  assert.equal(started.currentQuestion.nomor_soal, 1);
  assert.equal(started.currentQuestion.tipe_hots, 'LITERASI');
  assert.equal(started.currentQuestion.segmen, 'KEMAMPUAN_UMUM');
  assert.equal('kunci_jawaban' in started.currentQuestion, false);
  assert.equal('pembahasan' in started.currentQuestion, false);
  assert.equal(started.snapshotToken.includes('kunci_jawaban'), false);

  // Step 1 -> Answer Q1 CORRECT ('A'): Level should increase 2 -> 3 and switch to NUMERASI
  const step2 = await saveAndAdvanceSkbQuestion(
    {
      sessionId: started.sessionId,
      snapshotToken: started.snapshotToken,
      currentNomorSoal: 1,
      selectedOption: 'A',
    },
    { db, env: TEST_ENV, generatorFn }
  );

  assert.equal(step2.completed, false);
  if (step2.completed) throw new Error('Expected step2 not completed');
  assert.equal(step2.adaptiveLevel, 3);
  assert.equal(step2.nextQuestion.nomor_soal, 2);
  assert.equal(step2.nextQuestion.tipe_hots, 'NUMERASI');
  assert.equal(captured[1].lastResult, 'BENAR');
  assert.deepEqual(captured[1].riwayatTopik, ['Topik-1-LITERASI-L2']);

  // Step 2 -> Answer Q2 CORRECT ('A'): Level should increase 3 -> 4 and switch back to LITERASI
  const step3 = await saveAndAdvanceSkbQuestion(
    {
      sessionId: started.sessionId,
      snapshotToken: step2.snapshotToken,
      currentNomorSoal: 2,
      selectedOption: 'A',
    },
    { db, env: TEST_ENV, generatorFn }
  );

  assert.equal(step3.completed, false);
  if (step3.completed) throw new Error('Expected step3 not completed');
  assert.equal(step3.adaptiveLevel, 4);
  assert.equal(step3.nextQuestion.nomor_soal, 3);
  assert.equal(step3.nextQuestion.tipe_hots, 'LITERASI');

  // Step 3 -> Answer Q3 WRONG ('C'): Level should decrease 4 -> 3 and pass lastResult='SALAH' + lastTopik
  const step4 = await saveAndAdvanceSkbQuestion(
    {
      sessionId: started.sessionId,
      snapshotToken: step3.snapshotToken,
      currentNomorSoal: 3,
      selectedOption: 'C',
    },
    { db, env: TEST_ENV, generatorFn }
  );

  assert.equal(step4.completed, false);
  if (step4.completed) throw new Error('Expected step4 not completed');
  assert.equal(step4.adaptiveLevel, 3);
  assert.equal(step4.nextQuestion.nomor_soal, 4);
  assert.equal(step4.nextQuestion.tipe_hots, 'NUMERASI');
  assert.equal(captured[3].lastResult, 'SALAH');
  assert.equal(captured[3].lastTopik, 'Topik-3-LITERASI-L4');
  assert.equal(captured[3].riwayatTopik.length, 3);

  // Navigate back to Q1 (already generated) -> must NOT invoke Gemini again
  const backAdvance = await saveAndAdvanceSkbQuestion(
    {
      sessionId: started.sessionId,
      snapshotToken: step4.snapshotToken,
      currentNomorSoal: 1,
      selectedOption: 'A',
    },
    { db, env: TEST_ENV, generatorFn }
  );
  assert.equal(captured.length, 4);
  assert.equal(backAdvance.completed, false);
  if (!backAdvance.completed) {
    assert.equal(backAdvance.nextQuestion.nomor_soal, 2);
  }

  // Finish exam after Q4 answered 'B' (wrong): total 2 right (Q1, Q2) & 2 wrong (Q3, Q4)
  const finished = finishSkbExamSession(
    {
      sessionId: started.sessionId,
      snapshotToken: step4.snapshotToken,
      currentNomorSoal: 4,
      selectedOption: 'B',
    },
    { db, env: TEST_ENV }
  );

  assert.equal(finished.results.generatedCount, 4);
  assert.equal(finished.results.correctCount, 2);
  assert.equal(finished.results.wrongCount, 2);
  assert.equal(finished.results.unansweredCount, 0);
  assert.equal(finished.results.literasiTotal, 2);
  assert.equal(finished.results.literasiCorrect, 1);
  assert.equal(finished.results.numerasiTotal, 2);
  assert.equal(finished.results.numerasiCorrect, 1);
  assert.equal(finished.results.skorSkala500, Math.round((2 / 80) * 500));
  assert.equal(finished.results.reviewItems.length, 4);
  assert.match(finished.results.reviewItems[0].pembahasan, /UU No\. 20 Tahun 2023/);
});

test('Segmen & Alternation rules map 80 vs 100 question cutoffs cleanly', () => {
  assert.equal(determineSkbSegmen(24, 80), 'KEMAMPUAN_UMUM');
  assert.equal(determineSkbSegmen(25, 80), 'KEMAMPUAN_KHUSUS');
  assert.equal(determineSkbSegmen(30, 100), 'KEMAMPUAN_UMUM');
  assert.equal(determineSkbSegmen(31, 100), 'KEMAMPUAN_KHUSUS');

  assert.equal(determineNextTipeHots([]), 'LITERASI');
  assert.equal(determineNextTipeHots([{ tipe_hots: 'LITERASI' }]), 'NUMERASI');
  assert.equal(
    determineNextTipeHots([{ tipe_hots: 'LITERASI' }, { tipe_hots: 'NUMERASI' }]),
    'LITERASI'
  );

  // AES-256-GCM snapshot seal/unseal roundtrip
  const sealed = sealSkbSessionSnapshot({ hello: 'skb-secret-state', n: 42 }, TEST_ENV);
  const unsealed = unsealSkbSessionSnapshot<{ hello: string; n: number }>(sealed, TEST_ENV);
  assert.deepEqual(unsealed, { hello: 'skb-secret-state', n: 42 });
  assert.equal(unsealSkbSessionSnapshot(`${sealed}x`, TEST_ENV), null);
});

test('SKB Admin Bypass verifies HMAC bypass token, skips SKD/SKB token guard, and isolates results from regular DB', async () => {
  const db = new CpnsDatabase(null);
  const captured: SkbQuestionGeneratorContext[] = [];
  const generatorFn = createStubGenerator(captured);

  // 1. Missing or forged admin bypass token must be rejected
  await assert.rejects(
    () =>
      startSkbExamSession(
        {
          mode: 'ADMIN_BYPASS',
          namaPeserta: 'Attacker',
          jabatan: 'Analis Kebijakan Ahli Pertama',
          targetSoal: 80,
        },
        { db, env: TEST_ENV, generatorFn }
      ),
    /Mode Rahasia Admin ditolak/
  );

  await assert.rejects(
    () =>
      startSkbExamSession(
        {
          mode: 'ADMIN_BYPASS',
          namaPeserta: 'Attacker',
          jabatan: 'Analis Kebijakan Ahli Pertama',
        },
        { db, env: TEST_ENV, generatorFn, adminBypassHeader: 'Bearer forged.token' }
      ),
    /Mode Rahasia Admin ditolak/
  );

  // 2. Valid HMAC-signed admin bypass token starts SKB without SKD or SKB token
  const adminIssued = signAdminMasterBypassToken(TEST_ENV);
  const started = await startSkbExamSession(
    {
      mode: 'ADMIN_BYPASS',
      namaPeserta: 'Admin Pratinjau SIPADU',
      jabatan: 'Guru Ahli Pertama',
      jenjang: 'Ahli Pertama',
      targetSoal: 80,
    },
    {
      db,
      env: TEST_ENV,
      generatorFn,
      adminBypassHeader: `Bearer ${adminIssued.token}`,
    }
  );

  assert.equal(started.mode, 'ADMIN_BYPASS');
  assert.equal(started.isAdminBypass, true);
  assert.equal(started.jabatan, 'Guru Ahli Pertama');
  assert.equal(started.targetSoal, 80);
  assert.equal(db.getSkbSession(started.sessionId), null);
  assert.equal(db.listRegularSkbSessions().length, 0);

  // 3. Advance & finish without persisting to regular participant DB
  const step2 = await saveAndAdvanceSkbQuestion(
    {
      sessionId: started.sessionId,
      snapshotToken: started.snapshotToken,
      currentNomorSoal: 1,
      selectedOption: 'A',
    },
    { db, env: TEST_ENV, generatorFn }
  );
  assert.equal(step2.completed, false);
  assert.equal(db.listRegularSkbSessions().length, 0);

  const finished = finishSkbExamSession(
    {
      sessionId: started.sessionId,
      snapshotToken: step2.snapshotToken,
      currentNomorSoal: 2,
      selectedOption: 'B',
    },
    { db, env: TEST_ENV }
  );
  assert.equal(finished.results.mode, 'ADMIN_BYPASS');
  assert.equal(finished.results.isAdminBypass, true);
  assert.equal(finished.results.persistedToDatabase, false);
  assert.equal(finished.results.correctCount, 1);
  assert.equal(db.getSkbSession(started.sessionId), null);
  assert.equal(db.listRegularSkbSessions().length, 0);
  assert.equal(db.getSkbAdminPreviewSession(started.sessionId), null);

  // 4. Optional saveAdminPreview requires valid adminBypassHeader and writes only to isolated archive
  assert.throws(
    () =>
      finishSkbExamSession(
        {
          sessionId: started.sessionId,
          snapshotToken: finished.snapshotToken,
          saveAdminPreview: true,
        },
        { db, env: TEST_ENV }
      ),
    /Sesi Ruang Admin tidak valid/
  );

  const savedPreview = finishSkbExamSession(
    {
      sessionId: started.sessionId,
      snapshotToken: finished.snapshotToken,
      saveAdminPreview: true,
    },
    {
      db,
      env: TEST_ENV,
      adminBypassHeader: `Bearer ${adminIssued.token}`,
    }
  );
  assert.equal(savedPreview.results.persistedToDatabase, true);
  assert.ok(db.getSkbAdminPreviewSession(started.sessionId));
  assert.equal(db.listRegularSkbSessions().length, 0);
});

test('resolveServerGeminiApiKey strips quotes, skips placeholders, and checks Vercel/AI Studio env fallbacks', () => {
  assert.deepEqual(
    resolveServerGeminiApiKey({ GEMINI_API_KEY: 'MY_GEMINI_API_KEY' }),
    { apiKey: '', source: null }
  );

  assert.deepEqual(
    resolveServerGeminiApiKey({
      GEMINI_API_KEY: 'MY_GEMINI_API_KEY',
      GOOGLE_API_KEY: '  "AIzaSyRealKeyFromVercel123"  ',
    }),
    { apiKey: 'AIzaSyRealKeyFromVercel123', source: 'GOOGLE_API_KEY' }
  );

  const viteStatus = getSkbServerStatus({
    VITE_GEMINI_API_KEY: "'AIzaSyViteKey456'",
  });
  assert.equal(viteStatus.geminiConfigured, true);
  assert.equal(viteStatus.activeEnvSource, 'VITE_GEMINI_API_KEY');

  const nextPublicStatus = getSkbServerStatus({
    NEXT_PUBLIC_GEMINI_API_KEY: 'AIzaSyNextPublic789',
  });
  assert.equal(nextPublicStatus.geminiConfigured, true);
  assert.equal(nextPublicStatus.activeEnvSource, 'NEXT_PUBLIC_GEMINI_API_KEY');

  const quotedMain = getSkbServerStatus({
    GEMINI_API_KEY: '"AIzaSyMainKey999"',
  });
  assert.equal(quotedMain.geminiConfigured, true);
  assert.equal(quotedMain.activeEnvSource, 'GEMINI_API_KEY');
});

test('Bidang Studi catalog covers all 9 Guru SD options, SMP, SMA/SMK, and Non-Guru specializations', () => {
  assert.deepEqual(getJenjangOptionsForJabatan('Guru Ahli Pertama'), ['SD', 'SMP', 'SMA/SMK']);

  const guruSdOptions = resolveSkbBidangStudiOptions('Guru Ahli Pertama', 'SD').map((o) => o.label);
  assert.equal(guruSdOptions.length, 9);
  assert.ok(guruSdOptions.some((l) => l.includes('PGSD - Lintas 5 Mapel')));
  assert.ok(guruSdOptions.includes('Pendidikan Agama Islam (PAI)'));
  assert.ok(guruSdOptions.includes('Pendidikan Agama Kristen'));
  assert.ok(guruSdOptions.includes('Pendidikan Agama Katolik'));
  assert.ok(guruSdOptions.includes('Pendidikan Agama Hindu'));
  assert.ok(guruSdOptions.includes('Pendidikan Agama Buddha'));
  assert.ok(guruSdOptions.includes('Pendidikan Jasmani, Olahraga, dan Kesehatan (PJOK)'));
  assert.ok(guruSdOptions.includes('Bahasa Inggris SD'));
  assert.ok(guruSdOptions.includes('Seni Budaya dan Prakarya (SBdP)'));

  const guruSmpOptions = resolveSkbBidangStudiOptions('Guru Ahli Pertama', 'SMP').map((o) => o.label);
  assert.ok(guruSmpOptions.some((l) => l.includes('Matematika')));
  assert.ok(guruSmpOptions.some((l) => l.includes('Bimbingan dan Konseling')));

  const guruSmkOptions = resolveSkbBidangStudiOptions('Guru Ahli Pertama', 'SMA/SMK').map((o) => o.label);
  assert.ok(guruSmkOptions.some((l) => l.includes('Kejuruan / Produktif SMK')));

  const prakomOptions = resolveSkbBidangStudiOptions('Pranata Komputer Ahli Pertama', 'Ahli Pertama');
  assert.ok(prakomOptions.some((o) => o.label.includes('OWASP')));

  const perawatOptions = resolveSkbBidangStudiOptions('Perawat Terampil', 'Terampil');
  assert.ok(perawatOptions.some((o) => o.label.includes('Gawat Darurat')));
});

test('SKB generator propagates Bidang Studi & Jenjang and builds 30% Pedagogik / 70% Profesional prompts', async () => {
  const db = new CpnsDatabase(null);
  const captured: SkbQuestionGeneratorContext[] = [];
  const generatorFn = createStubGenerator(captured);
  const adminIssued = signAdminMasterBypassToken(TEST_ENV);

  const started = await startSkbExamSession(
    {
      mode: 'ADMIN_BYPASS',
      namaPeserta: 'Admin Guru PAI',
      jabatan: 'Guru Ahli Pertama',
      jenjang: 'SD',
      bidangStudi: 'Pendidikan Agama Islam (PAI)',
      targetSoal: 80,
    },
    {
      db,
      env: TEST_ENV,
      generatorFn,
      adminBypassHeader: `Bearer ${adminIssued.token}`,
    }
  );

  assert.equal(started.jenjang, 'SD');
  assert.equal(started.bidangStudi, 'Pendidikan Agama Islam (PAI)');
  assert.equal(captured[0].bidangStudi, 'Pendidikan Agama Islam (PAI)');
  assert.equal(captured[0].jenjang, 'SD');

  const promptQ1 = buildSkbPrompt(captured[0]);
  assert.match(promptQ1, /KOMPETENSI PEDAGOGIK \/ KEMAMPUAN UMUM — Porsi Resmi 30%/);
  assert.match(promptQ1, /Pendidikan Agama Islam \(PAI\)/);

  // Verify Q2 preserves bidangStudi & jenjang across snapshot hydration
  await saveAndAdvanceSkbQuestion(
    {
      sessionId: started.sessionId,
      snapshotToken: started.snapshotToken,
      currentNomorSoal: 1,
      selectedOption: 'A',
    },
    { db, env: TEST_ENV, generatorFn }
  );
  assert.equal(captured[1].bidangStudi, 'Pendidikan Agama Islam (PAI)');
  assert.equal(captured[1].jenjang, 'SD');

  // Verify Bahasa Inggris SD KEMAMPUAN_KHUSUS (70%) prompt instructs English questions
  const englishKisi = buildSkbKisiKisiWithBidangStudi({
    jabatan: 'Guru Ahli Pertama',
    jenjang: 'SD',
    bidangStudi: 'Bahasa Inggris SD',
  });
  const englishKhususPrompt = buildSkbPrompt({
    namaPeserta: 'Test',
    jabatan: 'Guru Ahli Pertama',
    jenjang: 'SD',
    bidangStudi: 'Bahasa Inggris SD',
    kisiKisi: englishKisi,
    targetSoal: 100,
    nomorSoal: 31,
    segmen: 'KEMAMPUAN_KHUSUS',
    targetTipeHots: 'LITERASI',
    adaptiveLevel: 2,
    lastResult: null,
    lastTopik: null,
    riwayatTopik: [],
  });
  assert.match(englishKhususPrompt, /Porsi Resmi 70%/);
  assert.match(englishKhususPrompt, /WAJIB ditulis dalam Bahasa Inggris/);
});

test('api/index.ts routes health, generate-skb status (reading GEMINI_API_KEY), and endpoint query fallback', async () => {
  const prevGeminiKey = process.env.GEMINI_API_KEY;
  process.env.GEMINI_API_KEY = '"AIzaSyUnifiedIndexKey12345"';

  function makeRes() {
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
      json() {
        return JSON.parse(body);
      },
    };
  }

  try {
    const healthRes = makeRes();
    await apiIndexHandler(
      { method: 'GET', url: '/api/index?__route=health', query: { __route: 'health' }, headers: {} } as never,
      healthRes as never
    );
    assert.equal(healthRes.statusCode, 200);
    assert.equal(healthRes.json().status, 'healthy');

    const skbStatusRes = makeRes();
    await apiIndexHandler(
      {
        method: 'GET',
        url: '/api/index?__route=generate-skb',
        query: { __route: 'generate-skb' },
        headers: {},
      } as never,
      skbStatusRes as never
    );
    assert.equal(skbStatusRes.statusCode, 200);
    assert.equal(skbStatusRes.json().ok, true);
    assert.equal(skbStatusRes.json().data.geminiConfigured, true);

    const endpointFallbackRes = makeRes();
    await apiIndexHandler(
      {
        method: 'GET',
        url: '/api/index?endpoint=skb/status',
        query: { endpoint: 'skb/status' },
        headers: {},
      } as never,
      endpointFallbackRes as never
    );
    assert.equal(endpointFallbackRes.statusCode, 200);
    assert.equal(endpointFallbackRes.json().data.geminiConfigured, true);
  } finally {
    if (prevGeminiKey === undefined) {
      delete process.env.GEMINI_API_KEY;
    } else {
      process.env.GEMINI_API_KEY = prevGeminiKey;
    }
  }
});

test('SKB proctoring records violations, terminates at 3 strikes, and exempts Admin bypass sessions', async () => {
  const db = new CpnsDatabase(null);
  const captured: SkbQuestionGeneratorContext[] = [];
  const stubGen = createStubGenerator(captured);

  const gradToken = issueSkdGraduationJwtToken(
    {
      namaPeserta: 'Sari Wulandari',
      jabatan: 'Guru Ahli Pertama',
      targetSoal: 80,
      scores: { twk: 95, tiu: 110, tkp: 190, total: 395 },
    },
    TEST_ENV
  );

  const started = await startSkbExamSession(
    {
      mode: 'TOKEN_SKD',
      token: gradToken,
      namaPeserta: 'Sari Wulandari',
      jabatan: 'Guru Ahli Pertama',
      jenjang: 'SD',
      bidangStudi: 'Bahasa Inggris SD',
      targetSoal: 80,
    },
    { db, env: TEST_ENV, generatorFn: stubGen }
  );

  const v1 = recordSkbViolationSession(
    {
      sessionId: started.sessionId,
      snapshotToken: started.snapshotToken,
      violationType: 'TAB_SWITCH',
      violationDetail: 'Berpindah ke tab browser lain',
      currentNomorSoal: 1,
      selectedOption: 'A',
    },
    { db, env: TEST_ENV }
  );
  assert.equal(v1.violationCount, 1);
  assert.equal(v1.terminated, false);

  const v2 = recordSkbViolationSession(
    {
      sessionId: started.sessionId,
      snapshotToken: v1.snapshotToken,
      violationType: 'SCREENSHOT_ATTEMPT',
      violationDetail: 'PrintScreen terdeteksi',
      currentNomorSoal: 1,
      selectedOption: 'A',
    },
    { db, env: TEST_ENV }
  );
  assert.equal(v2.violationCount, 2);
  assert.equal(v2.terminated, false);

  const v3 = recordSkbViolationSession(
    {
      sessionId: started.sessionId,
      snapshotToken: v2.snapshotToken,
      violationType: 'WINDOW_BLUR',
      violationDetail: 'Membuka jendela aplikasi lain',
      currentNomorSoal: 1,
      selectedOption: 'A',
    },
    { db, env: TEST_ENV }
  );
  assert.equal(v3.violationCount, 3);
  assert.equal(v3.terminated, true);
  assert.ok(v3.results);
  assert.equal(v3.results.status, 'TERMINATED_VIOLATION');
  assert.equal(v3.results.terminatedByViolation, true);
  assert.match(v3.results.terminationReason || '', /Diskualifikasi \/ Selesai Otomatis/);
  assert.equal(v3.results.correctCount, 1);

  // Admin bypass session must be completely exempt from violation tracking/disqualification
  const adminIssued = signAdminMasterBypassToken(TEST_ENV);
  const adminHeader = `Bearer ${adminIssued.token}`;
  const adminStarted = await startSkbExamSession(
    {
      mode: 'ADMIN_BYPASS',
      namaPeserta: 'Admin Penguji',
      jabatan: 'Guru Ahli Pertama',
      jenjang: 'SD',
      bidangStudi: 'Guru Kelas SD (PGSD - Lintas 5 Mapel: B. Indonesia, Matematika, IPA, IPS, PPKn)',
      targetSoal: 80,
    },
    { db, env: TEST_ENV, adminBypassHeader: adminHeader, generatorFn: stubGen }
  );

  const adminViolationAttempt = recordSkbViolationSession(
    {
      sessionId: adminStarted.sessionId,
      snapshotToken: adminStarted.snapshotToken,
      violationType: 'TAB_SWITCH',
      violationDetail: 'Admin switch tab',
    },
    { db, env: TEST_ENV }
  );
  assert.equal(adminViolationAttempt.violationCount, 0);
  assert.equal(adminViolationAttempt.terminated, false);
});



