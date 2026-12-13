import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import type { IncomingMessage, ServerResponse } from 'node:http';
import test from 'node:test';
import apiIndexHandler from '../api/index.ts';
import {
  TKA_LEVEL_CONFIG,
  TKA_QUESTION_BANK,
  TKA_TOTAL_QUESTIONS,
  type TkaOptionKey,
} from '../shared/tkaQuestionBank.ts';
import { signAdminMasterBypassToken } from './_qrisShared.js';
import { unsealSkbSessionSnapshot } from './skbToken.ts';
import {
  computeNextAdaptiveLevel,
  computeTkaKategoriCapaian,
  finishTkaExamSession,
  getTkaBankSummary,
  recordTkaViolation,
  startTkaExamSession,
  submitTkaAnswerAndAdvance,
  type TkaExamSessionState,
} from './tkaService.ts';

const TEST_ENV: NodeJS.ProcessEnv = {
  ...process.env,
  TOKEN_SECRET_KEY: 'super-secret-tka-signing-key-2026',
  AUTH_SESSION_SECRET: 'fallback-tka-secret-2026',
};

function pickWrongOption(correct: TkaOptionKey): TkaOptionKey {
  const options: TkaOptionKey[] = ['A', 'B', 'C', 'D', 'E'];
  return options.find((o) => o !== correct) ?? 'A';
}

async function invokeApiHandler(params: {
  method: string;
  url: string;
  body?: unknown;
  headers?: Record<string, string>;
}): Promise<{ statusCode: number; json: Record<string, unknown> }> {
  const req = new EventEmitter() as IncomingMessage & {
    body?: unknown;
    query?: Record<string, string>;
  };
  req.method = params.method;
  req.url = params.url;
  req.headers = {
    'content-type': 'application/json',
    ...(params.headers ?? {}),
  };
  req.body = params.body;

  let statusCode = 200;
  const chunks: string[] = [];
  const res = {
    setHeader: () => res,
    get statusCode() {
      return statusCode;
    },
    set statusCode(code: number) {
      statusCode = code;
    },
    end: (chunk?: unknown) => {
      if (chunk !== undefined) {
        chunks.push(typeof chunk === 'string' ? chunk : Buffer.from(chunk as Uint8Array).toString('utf8'));
      }
    },
  } as unknown as ServerResponse;

  await apiIndexHandler(req, res);
  const raw = chunks.join('');
  return {
    statusCode,
    json: raw ? (JSON.parse(raw) as Record<string, unknown>) : {},
  };
}

test('TKA question bank contains >= 20 curated HOTS questions across Levels 1-4 and both domains', () => {
  assert.ok(TKA_QUESTION_BANK.length >= 20, `Expected >= 20 curated questions, got ${TKA_QUESTION_BANK.length}`);
  const numerasiCount = TKA_QUESTION_BANK.filter((q) => q.domain === 'NUMERASI').length;
  const literasiCount = TKA_QUESTION_BANK.filter((q) => q.domain === 'LITERASI').length;
  assert.ok(numerasiCount >= 10, `Expected >= 10 Numerasi questions, got ${numerasiCount}`);
  assert.ok(literasiCount >= 10, `Expected >= 10 Literasi questions, got ${literasiCount}`);

  const seenIds = new Set<string>();
  for (const q of TKA_QUESTION_BANK) {
    assert.ok(!seenIds.has(q.id), `Duplicate ID found in bank: ${q.id}`);
    seenIds.add(q.id);
    assert.ok(['C4', 'C5', 'C6'].includes(q.cognitive), `Question ${q.id} must be HOTS C4/C5/C6`);
    assert.ok([1, 2, 3, 4].includes(q.level), `Invalid difficulty level on ${q.id}`);
    if (q.domain === 'LITERASI') {
      assert.equal(q.mataUji, 'TKA Bahasa Indonesia (Literasi)');
      const hasStimulusText = Array.isArray(q.stimulus_text) && q.stimulus_text.length >= 2;
      const hasStimulusTable = Boolean(q.stimulus_table && q.stimulus_table.rows.length > 0);
      assert.ok(
        hasStimulusText || hasStimulusTable,
        `Literasi question ${q.id} must have stimulus_text (>= 2 paragraphs) or stimulus_table`
      );
    } else {
      assert.equal(q.mataUji, 'TKA Matematika (Numerasi)');
      assert.ok(q.stimulus_data, `Numerasi question ${q.id} must have stimulus_data`);
    }
    for (const opt of ['A', 'B', 'C', 'D', 'E'] as TkaOptionKey[]) {
      assert.ok(typeof q.opsi[opt] === 'string' && q.opsi[opt].trim().length > 0, `Missing option ${opt} on ${q.id}`);
    }
    assert.ok(['A', 'B', 'C', 'D', 'E'].includes(q.kunciJawaban), `Invalid key on ${q.id}`);
    assert.ok(q.pembahasan.trim().length > 10, `Missing explanation on ${q.id}`);
  }

  for (const lvl of [1, 2, 3, 4] as const) {
    const numAtLevel = TKA_QUESTION_BANK.filter((q) => q.domain === 'NUMERASI' && q.level === lvl);
    const litAtLevel = TKA_QUESTION_BANK.filter((q) => q.domain === 'LITERASI' && q.level === lvl);
    assert.ok(numAtLevel.length >= 2, `Expected >= 2 Numerasi templates at Level ${lvl}`);
    assert.ok(litAtLevel.length >= 2, `Expected >= 2 Literasi templates at Level ${lvl}`);
  }

  const summary = getTkaBankSummary();
  assert.equal(summary.totalExamQuestionsPerSession, TKA_TOTAL_QUESTIONS);
  assert.equal(summary.startingLevel, 2);
  assert.equal(summary.maxViolations, 3);
});

test('computeNextAdaptiveLevel escalates on correct (max 4) and drops on wrong (min 1)', () => {
  assert.equal(computeNextAdaptiveLevel(1, true), 2);
  assert.equal(computeNextAdaptiveLevel(2, true), 3);
  assert.equal(computeNextAdaptiveLevel(3, true), 4);
  assert.equal(computeNextAdaptiveLevel(4, true), 4);

  assert.equal(computeNextAdaptiveLevel(4, false), 3);
  assert.equal(computeNextAdaptiveLevel(3, false), 2);
  assert.equal(computeNextAdaptiveLevel(2, false), 1);
  assert.equal(computeNextAdaptiveLevel(1, false), 1);
});

test('Full 40-question adaptive TKA session: starts at Level 2, adapts up/down, preserves unique IDs, and scores weighted levels', async () => {
  const started = await startTkaExamSession(
    {
      namaMurid: 'Siti Aisyah',
      nisn: '0098765432',
      jenjang: 'SMA/SMK/MA',
      asalSekolah: 'SMAN 1 Nusantara',
    },
    { env: TEST_ENV, now: new Date('2026-12-12T08:00:00.000Z') }
  );

  assert.equal(started.currentLevel, 2);
  assert.equal(started.totalQuestions, 40);
  assert.equal(started.questions.length, 1);
  assert.equal(started.questions[0].level, 2);
  assert.equal('kunciJawaban' in started.questions[0], false);
  assert.equal('pembahasan' in started.questions[0], false);

  let sessionId = started.sessionId;
  let snapshotToken = started.snapshotToken;
  const observedLevels: number[] = [started.questions[0].level];

  for (let nomor = 1; nomor <= TKA_TOTAL_QUESTIONS; nomor++) {
    const sealedState = unsealSkbSessionSnapshot<TkaExamSessionState>(snapshotToken, TEST_ENV);
    assert.ok(sealedState, `Failed to unseal snapshot at question ${nomor}`);
    const currentStoredQ = sealedState.questions.find((q) => q.nomorSoal === nomor);
    assert.ok(currentStoredQ, `Question ${nomor} missing in server state`);

    // Pattern: answer correctly for 1-5 (climbs 2 -> 3 -> 4), then wrong for 6-10 (drops 4 -> 3 -> 2 -> 1), then alternate
    const answerCorrectly =
      nomor <= 5 ? true : nomor <= 10 ? false : nomor % 2 === 1;
    const chosenOption = answerCorrectly
      ? currentStoredQ.kunciJawaban
      : pickWrongOption(currentStoredQ.kunciJawaban);

    const stepResult = await submitTkaAnswerAndAdvance(
      {
        sessionId,
        snapshotToken,
        currentNomorSoal: nomor,
        selectedOption: chosenOption,
      },
      { env: TEST_ENV }
    );

    snapshotToken = stepResult.snapshotToken;
    for (const cq of stepResult.questions) {
      assert.equal('kunciJawaban' in cq, false, 'Client payload must never expose kunciJawaban');
      assert.equal('pembahasan' in cq, false, 'Client payload must never expose pembahasan');
    }

    if (nomor < TKA_TOTAL_QUESTIONS) {
      const nextQ = stepResult.questions.find((q) => q.nomorSoal === nomor + 1);
      assert.ok(nextQ, `Expected question ${nomor + 1} to be generated`);
      observedLevels.push(nextQ.level);
    } else {
      assert.equal(stepResult.readyToFinish, true);
    }
  }

  // Verify trajectory reached Level 4 during streak 1-5 and dropped to Level 1 during wrong streak 6-10
  assert.equal(observedLevels[0], 2);
  assert.equal(observedLevels[1], 3);
  assert.equal(observedLevels[2], 4);
  assert.equal(observedLevels[3], 4);
  assert.equal(observedLevels[4], 4);
  assert.equal(observedLevels[5], 4);
  assert.equal(observedLevels[6], 3);
  assert.equal(observedLevels[7], 2);
  assert.equal(observedLevels[8], 1);
  assert.equal(observedLevels[9], 1);

  const report = await finishTkaExamSession(
    { sessionId, snapshotToken },
    { env: TEST_ENV, now: new Date('2026-12-12T08:42:00.000Z') }
  );

  assert.equal(report.status, 'COMPLETED');
  assert.equal(report.totalQuestions, 40);
  assert.equal(report.answeredCount, 40);
  assert.equal(report.highestLevelReached, 4);
  assert.equal(report.trajectory.length, 40);
  assert.equal(report.reviewItems.length, 40);

  // Verify uniqueness of all 40 questions and equal domain split (20 Numerasi + 20 Literasi)
  const uniqueIds = new Set(report.reviewItems.map((r) => r.id));
  assert.equal(uniqueIds.size, 40, 'All 40 questions in a TKA session must have unique IDs');
  assert.equal(report.numerasi.totalQuestions, 20);
  assert.equal(report.literasi.totalQuestions, 20);

  // Verify weighted score calculation matches item weights
  const expectedEarned = report.reviewItems.reduce((sum, item) => sum + item.earnedPoints, 0);
  const expectedMax = report.reviewItems.reduce(
    (sum, item) => sum + TKA_LEVEL_CONFIG[item.level].weightPoints,
    0
  );
  assert.equal(report.rawWeightedPoints, expectedEarned);
  assert.equal(report.maxPossibleWeightedPoints, expectedMax);
  assert.equal(report.skorAkhir, Math.round((expectedEarned / expectedMax) * 1000));

  // Verify SHTKA Certificate fields
  assert.match(report.nomorSertifikat, /^SHTKA-2026-SIPADU-[A-F0-9]{4}$/);
  assert.ok(report.nilaiLiterasiSkala100 >= 0 && report.nilaiLiterasiSkala100 <= 100);
  assert.ok(report.nilaiNumerasiSkala100 >= 0 && report.nilaiNumerasiSkala100 <= 100);
  assert.equal(report.kategoriLiterasi, computeTkaKategoriCapaian(report.nilaiLiterasiSkala100));
  assert.equal(report.kategoriNumerasi, computeTkaKategoriCapaian(report.nilaiNumerasiSkala100));
  assert.equal(report.statusIntegritas, 'Bersih / 0 Pelanggaran');
  assert.ok(report.qrVerificationUrl.includes(report.nomorSertifikat));
});

test('computeTkaKategoriCapaian maps 0-100 scale to official Kemendikdasmen bands', () => {
  assert.equal(computeTkaKategoriCapaian(92), 'Mahir');
  assert.equal(computeTkaKategoriCapaian(85), 'Mahir');
  assert.equal(computeTkaKategoriCapaian(75), 'Cakap');
  assert.equal(computeTkaKategoriCapaian(55), 'Dasar');
  assert.equal(computeTkaKategoriCapaian(30), 'Perlu Intervensi');
});

test('TKA proctoring logs strikes 1-2, auto-terminates on 3rd strike, and restricts reviewItems strictly to answered questions', async () => {
  const studentSession = await startTkaExamSession(
    {
      namaMurid: 'Bima Pratama',
      nisn: '0081234567',
      jenjang: 'SMP/MTs',
      asalSekolah: 'SMPN 2 Harapan',
    },
    { env: TEST_ENV }
  );

  // Student only answers Question #1 and #2 before triggering violations
  const step1 = await submitTkaAnswerAndAdvance(
    {
      sessionId: studentSession.sessionId,
      snapshotToken: studentSession.snapshotToken,
      currentNomorSoal: 1,
      selectedOption: 'B',
    },
    { env: TEST_ENV }
  );
  const step2 = await submitTkaAnswerAndAdvance(
    {
      sessionId: studentSession.sessionId,
      snapshotToken: step1.snapshotToken,
      currentNomorSoal: 2,
      selectedOption: 'C',
    },
    { env: TEST_ENV }
  );

  const v1 = await recordTkaViolation(
    {
      sessionId: studentSession.sessionId,
      snapshotToken: step2.snapshotToken,
      violationType: 'TAB_SWITCH',
      violationDetail: 'Murid berpindah tab browser.',
    },
    { env: TEST_ENV }
  );
  assert.equal(v1.violationCount, 1);
  assert.equal(v1.terminated, false);

  const v2 = await recordTkaViolation(
    {
      sessionId: studentSession.sessionId,
      snapshotToken: v1.snapshotToken,
      violationType: 'FULLSCREEN_EXIT',
      violationDetail: 'Murid menekan ESC keluar layar penuh.',
    },
    { env: TEST_ENV }
  );
  assert.equal(v2.violationCount, 2);
  assert.equal(v2.terminated, false);

  const v3 = await recordTkaViolation(
    {
      sessionId: studentSession.sessionId,
      snapshotToken: v2.snapshotToken,
      violationType: 'PRINT_SCREEN',
      violationDetail: 'Terdeteksi penekanan tombol PrintScreen.',
    },
    { env: TEST_ENV }
  );
  assert.equal(v3.violationCount, 3);
  assert.equal(v3.terminated, true);
  assert.equal(v3.violationLogs.length, 3);

  const terminatedReport = await finishTkaExamSession(
    {
      sessionId: studentSession.sessionId,
      snapshotToken: v3.snapshotToken,
    },
    { env: TEST_ENV }
  );
  assert.equal(terminatedReport.status, 'TERMINATED_VIOLATION');
  assert.equal(terminatedReport.terminatedByViolation, true);
  assert.equal(terminatedReport.violationLogs.length, 3);
  // Kriteria wajib: HANYA soal yang terjawab (2 soal) yang keluar kunci & pembahasannya
  assert.equal(terminatedReport.answeredCount, 2);
  assert.equal(terminatedReport.reviewItems.length, 2);
  assert.deepEqual(
    terminatedReport.reviewItems.map((r) => r.nomorSoal),
    [1, 2]
  );
});

test('Ruang Penguji is completely separate from developer console and supports live monitoring & force-stop', async () => {
  const roomCode = `UJI-${Date.now().toString(36).toUpperCase()}`;
  const otherRoomCode = `LAIN-${Date.now().toString(36).toUpperCase()}`;

  const createRes = await invokeApiHandler({
    method: 'POST',
    url: '/api/tka/penguji/create-room',
    body: {
      namaPenguji: 'Ibu Rahmawati, S.Pd.',
      asalSekolah: 'SMAN 1 Nusantara',
      roomTitle: 'Try Out TKA Kelas XII IPA 1',
      roomCode,
      pinPenguji: '778899',
    },
  });
  assert.equal(createRes.statusCode, 200);
  assert.equal(createRes.json.ok, true);
  const { pengujiToken } = createRes.json.data as { pengujiToken: string };
  assert.ok(pengujiToken.includes('.'));

  // Wrong PIN rejected
  const badLogin = await invokeApiHandler({
    method: 'POST',
    url: '/api/tka/penguji/login',
    body: { roomCode, pinPenguji: '000000' },
  });
  assert.equal(badLogin.statusCode, 401);

  // Developer bypass token MUST BE REJECTED by Ruang Penguji endpoints
  const devToken = signAdminMasterBypassToken(process.env);
  const devReject = await invokeApiHandler({
    method: 'GET',
    url: '/api/tka/penguji/dashboard',
    headers: { authorization: `Bearer ${devToken.token}` },
  });
  assert.equal(devReject.statusCode, 401);

  // Create second room to verify cross-room isolation
  const otherCreateRes = await invokeApiHandler({
    method: 'POST',
    url: '/api/tka/penguji/create-room',
    body: {
      namaPenguji: 'Pak Budi',
      roomCode: otherRoomCode,
      pinPenguji: '554433',
    },
  });
  const otherToken = (otherCreateRes.json.data as { pengujiToken: string }).pengujiToken;

  // Student joins roomCode via Ruang Peserta (/tka)
  const startRes = await invokeApiHandler({
    method: 'POST',
    url: '/api/tka/exam/start',
    body: {
      namaMurid: 'Dewi Anggraini',
      nisn: '0091122334',
      jenjang: 'SMA/SMK/MA',
      asalSekolah: 'SMAN 1 Nusantara',
      roomCode,
    },
  });
  assert.equal(startRes.statusCode, 200);
  const startData = startRes.json.data as {
    sessionId: string;
    snapshotToken: string;
    roomCode: string;
  };
  assert.equal(startData.roomCode, roomCode);

  // Student answers 1 question and logs 1 violation
  const ansRes = await invokeApiHandler({
    method: 'POST',
    url: '/api/tka/exam/answer',
    body: {
      sessionId: startData.sessionId,
      snapshotToken: startData.snapshotToken,
      currentNomorSoal: 1,
      selectedOption: 'A',
    },
  });
  const ansData = ansRes.json.data as { snapshotToken: string };

  await invokeApiHandler({
    method: 'POST',
    url: '/api/tka/exam/violation',
    body: {
      sessionId: startData.sessionId,
      snapshotToken: ansData.snapshotToken,
      violationType: 'TAB_SWITCH',
      violationDetail: 'Berpindah jendela browser',
    },
  });

  // Examiner fetches live dashboard
  const dashRes = await invokeApiHandler({
    method: 'GET',
    url: '/api/tka/penguji/dashboard',
    headers: { authorization: `Bearer ${pengujiToken}` },
  });
  assert.equal(dashRes.statusCode, 200);
  const dashData = dashRes.json.data as {
    stats: { totalParticipants: number; activeCount: number; totalViolations: number };
    participants: Array<{ sessionId: string; answeredCount: number; violationCount: number }>;
  };
  assert.equal(dashData.stats.totalParticipants, 1);
  assert.equal(dashData.stats.activeCount, 1);
  assert.equal(dashData.stats.totalViolations, 1);
  assert.equal(dashData.participants[0].sessionId, startData.sessionId);
  assert.equal(dashData.participants[0].answeredCount, 1);

  // Other examiner CANNOT view or terminate student outside their room
  const crossView = await invokeApiHandler({
    method: 'GET',
    url: `/api/tka/penguji/participant?sessionId=${encodeURIComponent(startData.sessionId)}`,
    headers: { authorization: `Bearer ${otherToken}` },
  });
  assert.equal(crossView.statusCode, 403);

  // Examiner inspects participant detail: only 1 answered question appears in reviewItems
  const detailRes = await invokeApiHandler({
    method: 'GET',
    url: `/api/tka/penguji/participant?sessionId=${encodeURIComponent(startData.sessionId)}`,
    headers: { authorization: `Bearer ${pengujiToken}` },
  });
  assert.equal(detailRes.statusCode, 200);
  const detailData = detailRes.json.data as { reviewItems: Array<{ nomorSoal: number }> };
  assert.equal(detailData.reviewItems.length, 1);
  assert.equal(detailData.reviewItems[0].nomorSoal, 1);

  // Examiner force-stops student session
  const termRes = await invokeApiHandler({
    method: 'POST',
    url: '/api/tka/penguji/terminate',
    headers: { authorization: `Bearer ${pengujiToken}` },
    body: { sessionId: startData.sessionId },
  });
  assert.equal(termRes.statusCode, 200);

  // Student live status check sees examiner termination immediately
  const statusRes = await invokeApiHandler({
    method: 'POST',
    url: '/api/tka/exam/status',
    body: {
      sessionId: startData.sessionId,
      snapshotToken: ansData.snapshotToken,
    },
  });
  assert.equal(statusRes.statusCode, 200);
  const statusData = statusRes.json.data as { terminatedByExaminer: boolean };
  assert.equal(statusData.terminatedByExaminer, true);
});

test('Single Vercel router api/index.ts serves participant /api/tka/* endpoints end-to-end with answered-only reviewItems', async () => {
  const summaryRes = await invokeApiHandler({
    method: 'GET',
    url: '/api/tka/bank-summary',
  });
  assert.equal(summaryRes.statusCode, 200);
  assert.equal(summaryRes.json.ok, true);
  const summaryData = summaryRes.json.data as { totalExamQuestionsPerSession?: number };
  assert.equal(summaryData.totalExamQuestionsPerSession, 40);

  const startRes = await invokeApiHandler({
    method: 'POST',
    url: '/api/tka/exam/start',
    body: {
      namaMurid: 'Rani Kusuma',
      nisn: '0077654321',
      jenjang: 'SD/MI',
      asalSekolah: 'SDN 3 Merdeka',
    },
  });
  assert.equal(startRes.statusCode, 200);
  assert.equal(startRes.json.ok, true);
  const startData = startRes.json.data as {
    sessionId: string;
    snapshotToken: string;
    currentLevel: number;
  };
  assert.equal(startData.currentLevel, 2);

  const ansRes = await invokeApiHandler({
    method: 'POST',
    url: '/api/tka/exam/answer',
    body: {
      sessionId: startData.sessionId,
      snapshotToken: startData.snapshotToken,
      currentNomorSoal: 1,
      selectedOption: 'A',
    },
  });
  assert.equal(ansRes.statusCode, 200);
  assert.equal(ansRes.json.ok, true);
  const ansData = ansRes.json.data as {
    snapshotToken: string;
    questions: unknown[];
  };
  assert.equal(ansData.questions.length, 2);

  const violRes = await invokeApiHandler({
    method: 'POST',
    url: '/api/tka/exam/violation',
    body: {
      sessionId: startData.sessionId,
      snapshotToken: ansData.snapshotToken,
      violationType: 'TAB_SWITCH',
      violationDetail: 'Uji router violation',
    },
  });
  assert.equal(violRes.statusCode, 200);
  assert.equal(violRes.json.ok, true);

  const finRes = await invokeApiHandler({
    method: 'POST',
    url: '/api/tka/exam/finish',
    body: {
      sessionId: startData.sessionId,
      snapshotToken: (violRes.json.data as { snapshotToken: string }).snapshotToken,
    },
  });
  assert.equal(finRes.statusCode, 200);
  assert.equal(finRes.json.ok, true);
  const finData = finRes.json.data as {
    totalQuestions: number;
    answeredCount: number;
    violationCount: number;
    reviewItems: Array<{ nomorSoal: number }>;
  };
  assert.equal(finData.totalQuestions, 40);
  assert.equal(finData.answeredCount, 1);
  assert.equal(finData.violationCount, 1);
  assert.equal(finData.reviewItems.length, 1);
  assert.equal(finData.reviewItems[0].nomorSoal, 1);
});

test('Peer isolation: friends in the same room receive randomized, disjoint questions without overlap', async () => {
  const roomCode = `ACAK-${Date.now().toString(36).toUpperCase()}`;
  const allPeerQuestionIds: string[] = [];

  for (let friendIdx = 1; friendIdx <= 6; friendIdx++) {
    const started = await startTkaExamSession(
      {
        namaMurid: `Teman ${friendIdx}`,
        nisn: `10002000${friendIdx}`,
        jenjang: 'SMA/SMK/MA',
        asalSekolah: 'SMAN Uji Acak',
        roomCode,
      },
      { env: TEST_ENV }
    );

    let snapshotToken = started.snapshotToken;
    for (let nomor = 1; nomor < 10; nomor++) {
      const sealed = unsealSkbSessionSnapshot<TkaExamSessionState>(snapshotToken, TEST_ENV);
      assert.ok(sealed);
      const q = sealed.questions.find((item) => item.nomorSoal === nomor);
      assert.ok(q);
      const step = await submitTkaAnswerAndAdvance(
        {
          sessionId: started.sessionId,
          snapshotToken,
          currentNomorSoal: nomor,
          selectedOption: q.kunciJawaban,
        },
        { env: TEST_ENV }
      );
      snapshotToken = step.snapshotToken;
    }

    const finalSealed = unsealSkbSessionSnapshot<TkaExamSessionState>(snapshotToken, TEST_ENV);
    assert.ok(finalSealed);
    assert.equal(finalSealed.questions.length, 10);
    for (const q of finalSealed.questions) {
      allPeerQuestionIds.push(q.id);
    }
  }

  assert.equal(allPeerQuestionIds.length, 60);
  const uniquePeerIds = new Set(allPeerQuestionIds);
  assert.equal(
    uniquePeerIds.size,
    60,
    `Expected all 60 questions across 6 friends in room ${roomCode} to be strictly unique, got ${uniquePeerIds.size}`
  );
});

test('Exit & re-entry: student exiting mid-exam and re-entering automatically gets brand-new non-repeating questions', async () => {
  const roomA = `REENTRY-A-${Date.now().toString(36).toUpperCase()}`;
  const roomB = `REENTRY-B-${Date.now().toString(36).toUpperCase()}`;
  const nisn = `0099${Date.now().toString().slice(-6)}`;
  const deviceId = `dev_test_${Date.now().toString(36)}`;

  // Attempt 1: Student answers 5 questions (sees 6 questions total), then abruptly exits WITHOUT finishing
  const attempt1 = await startTkaExamSession(
    {
      namaMurid: 'Rizky Ramadhan',
      nisn,
      jenjang: 'SMA/SMK/MA',
      asalSekolah: 'SMAN 1 Uji',
      roomCode: roomA,
      deviceId,
    },
    { env: TEST_ENV }
  );

  let token1 = attempt1.snapshotToken;
  for (let nomor = 1; nomor <= 5; nomor++) {
    const step = await submitTkaAnswerAndAdvance(
      {
        sessionId: attempt1.sessionId,
        snapshotToken: token1,
        currentNomorSoal: nomor,
        selectedOption: 'B',
      },
      { env: TEST_ENV }
    );
    token1 = step.snapshotToken;
  }

  const sealed1 = unsealSkbSessionSnapshot<TkaExamSessionState>(token1, TEST_ENV);
  assert.ok(sealed1);
  const seenAttempt1 = new Set(sealed1.questions.map((q) => q.id));
  assert.equal(seenAttempt1.size, 6);

  // Attempt 2: Student re-enters (even into a different room or after refresh) with same NISN
  const attempt2 = await startTkaExamSession(
    {
      namaMurid: 'Rizky Ramadhan',
      nisn,
      jenjang: 'SMA/SMK/MA',
      asalSekolah: 'SMAN 1 Uji',
      roomCode: roomB,
    },
    { env: TEST_ENV }
  );

  let token2 = attempt2.snapshotToken;
  for (let nomor = 1; nomor <= 5; nomor++) {
    const step = await submitTkaAnswerAndAdvance(
      {
        sessionId: attempt2.sessionId,
        snapshotToken: token2,
        currentNomorSoal: nomor,
        selectedOption: 'A',
      },
      { env: TEST_ENV }
    );
    token2 = step.snapshotToken;
  }

  const sealed2 = unsealSkbSessionSnapshot<TkaExamSessionState>(token2, TEST_ENV);
  assert.ok(sealed2);
  assert.equal(sealed2.questions.length, 6);
  for (const q of sealed2.questions) {
    assert.equal(
      seenAttempt1.has(q.id),
      false,
      `Re-entry attempt repeated question ID ${q.id} that student already saw before exiting`
    );
  }

  // Attempt 3: Same browser deviceId tries changing NISN -> still blocked from seeing Attempt 1 questions
  const attempt3 = await startTkaExamSession(
    {
      namaMurid: 'Rizky Baru',
      nisn: `9999${Date.now().toString().slice(-6)}`,
      jenjang: 'SMA/SMK/MA',
      asalSekolah: 'SMAN 1 Uji',
      roomCode: roomB,
      deviceId,
      excludeQuestionIds: Array.from(seenAttempt1),
    },
    { env: TEST_ENV }
  );
  assert.equal(
    seenAttempt1.has(attempt3.questions[0].id),
    false,
    'Device ID + client excludeQuestionIds must also prevent repeat of Attempt 1 Question #1'
  );
});

