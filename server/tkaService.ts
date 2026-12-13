import crypto from 'node:crypto';
import {
  extractTkaBaseKey,
  selectUniqueTkaQuestion,
  stripTkaAnswerKeys,
  TKA_DURATION_SECONDS,
  TKA_LEVEL_CONFIG,
  TKA_QUESTION_BANK,
  TKA_TOTAL_QUESTIONS,
  type TkaBankQuestion,
  type TkaClientQuestion,
  type TkaCognitiveLevel,
  type TkaDifficultyLevel,
  type TkaDomain,
  type TkaOptionKey,
} from '../shared/tkaQuestionBank.ts';
import { FriendlyApiError } from '../src/utils/apiClient.ts';
import { kvGetJson, kvSetJson } from './_qrisShared.js';
import { sealSkbSessionSnapshot, unsealSkbSessionSnapshot } from './skbToken.ts';

export type TkaJenjang = 'SD/MI' | 'SMP/MTs' | 'SMA/SMK/MA';

export interface TkaViolationLogEntry {
  count: number;
  type: string;
  detail: string;
  timestamp: string;
}

export interface TkaSessionStoredQuestion extends TkaBankQuestion {
  nomorSoal: number;
}

export interface TkaExamSessionState {
  sessionId: string;
  roomCode: string;
  namaMurid: string;
  nisn: string;
  jenjang: TkaJenjang;
  asalSekolah: string;
  startedAt: string;
  lastActivityAt: string;
  expiresAt: string;
  finishedAt: string | null;
  status: 'ACTIVE' | 'COMPLETED' | 'TERMINATED_VIOLATION';
  currentLevel: TkaDifficultyLevel;
  highestLevelReached: TkaDifficultyLevel;
  variantCounter: number;
  questions: TkaSessionStoredQuestion[];
  answers: Record<number, TkaOptionKey>;
  flagged: number[];
  violationCount: number;
  violationLogs: TkaViolationLogEntry[];
  terminatedByViolation: boolean;
  terminatedByExaminer: boolean;
  terminationReason?: string;
  deviceId?: string;
  clientExcludedIds?: string[];
}

export interface TkaDomainPerformance {
  domain: TkaDomain;
  totalQuestions: number;
  answeredCount: number;
  correctCount: number;
  accuracyPercent: number;
  weightedPoints: number;
  maxWeightedPoints: number;
  highestLevelReached: TkaDifficultyLevel;
  byLevel: Record<
    TkaDifficultyLevel,
    { total: number; correct: number; weightPoints: number }
  >;
}

export interface TkaTrajectoryPoint {
  nomorSoal: number;
  domain: TkaDomain;
  level: TkaDifficultyLevel;
  cognitive: TkaCognitiveLevel;
  answered: boolean;
  isCorrect: boolean;
}

export interface TkaReviewItem {
  nomorSoal: number;
  id: string;
  domain: TkaDomain;
  level: TkaDifficultyLevel;
  cognitive: TkaCognitiveLevel;
  topik: string;
  pertanyaan: string;
  opsi: Record<TkaOptionKey, string>;
  selectedOption: TkaOptionKey;
  kunciJawaban: TkaOptionKey;
  isCorrect: boolean;
  weightPoints: number;
  earnedPoints: number;
  pembahasan: string;
}

export type TkaKategoriCapaian = 'Perlu Intervensi' | 'Dasar' | 'Cakap' | 'Mahir';

export interface TkaExamResultReport {
  sessionId: string;
  roomCode: string;
  namaMurid: string;
  nisn: string;
  jenjang: TkaJenjang;
  asalSekolah: string;
  status: 'COMPLETED' | 'TERMINATED_VIOLATION';
  startedAt: string;
  finishedAt: string;
  totalQuestions: number;
  answeredCount: number;
  correctCount: number;
  rawWeightedPoints: number;
  maxPossibleWeightedPoints: number;
  skorAkhir: number; // Skala 0 - 1000 berbasis bobot adaptif
  skorPersenBerbobot: number; // 0 - 100
  predikat: string;
  highestLevelReached: TkaDifficultyLevel;
  numerasi: TkaDomainPerformance;
  literasi: TkaDomainPerformance;
  // Data Resmi Sertifikat Hasil Simulasi TKA (SHTKA)
  nomorSertifikat: string;
  nilaiLiterasiSkala100: number;
  kategoriLiterasi: TkaKategoriCapaian;
  nilaiNumerasiSkala100: number;
  kategoriNumerasi: TkaKategoriCapaian;
  statusIntegritas: string;
  qrVerificationUrl: string;
  levelStats: Array<{
    level: TkaDifficultyLevel;
    label: string;
    cognitiveRange: string;
    weightPoints: number;
    totalPresented: number;
    correctCount: number;
  }>;
  trajectory: TkaTrajectoryPoint[];
  violationCount: number;
  violationLogs: TkaViolationLogEntry[];
  terminatedByViolation: boolean;
  terminatedByExaminer: boolean;
  terminationReason: string | null;
  // Hanya berisi soal yang BENAR-BENAR DIJAWAB oleh peserta
  reviewItems: TkaReviewItem[];
}

export interface TkaExaminerRoomStored {
  roomCode: string;
  roomTitle: string;
  namaPenguji: string;
  asalSekolah: string;
  pinSalt: string;
  pinHash: string;
  createdAt: string;
}

export interface TkaExaminerRoomPublic {
  roomCode: string;
  roomTitle: string;
  namaPenguji: string;
  asalSekolah: string;
  createdAt: string;
}

export interface TkaExaminerSessionClaims {
  role: 'penguji_tka';
  roomCode: string;
  roomTitle: string;
  namaPenguji: string;
  asalSekolah: string;
  iat: number;
  exp: number;
}

export interface TkaRoomParticipantMonitorEntry {
  sessionId: string;
  roomCode: string;
  namaMurid: string;
  nisn: string;
  jenjang: TkaJenjang;
  asalSekolah: string;
  status: 'ACTIVE' | 'COMPLETED' | 'TERMINATED_VIOLATION';
  currentNomorSoal: number;
  totalQuestions: number;
  answeredCount: number;
  correctCount: number;
  currentLevel: TkaDifficultyLevel;
  highestLevelReached: TkaDifficultyLevel;
  violationCount: number;
  maxViolations: number;
  violationLogs: TkaViolationLogEntry[];
  terminatedByViolation: boolean;
  terminatedByExaminer: boolean;
  terminationReason: string | null;
  skorAkhir: number | null;
  skorPersenBerbobot: number | null;
  numerasiCorrect: number;
  literasiCorrect: number;
  startedAt: string;
  lastActivityAt: string;
  finishedAt: string | null;
}

const MEMORY_TKA_SESSIONS = new Map<string, TkaExamSessionState>();
const MEMORY_TKA_ROOMS = new Map<string, TkaExaminerRoomStored>();
const MEMORY_TKA_ROOM_MONITORS = new Map<string, Record<string, TkaRoomParticipantMonitorEntry>>();
const MEMORY_TKA_ROOM_USED_QUESTIONS = new Map<string, Record<string, number>>();
const MEMORY_TKA_PARTICIPANT_HISTORY = new Map<string, Record<string, number>>();
const MAX_TKA_VIOLATIONS = 3;
const DEFAULT_ROOM_CODE = 'UMUM';
const EXAMINER_TOKEN_TTL_MS = 24 * 60 * 60 * 1000;
const ROOM_USED_TTL_MS = 24 * 60 * 60 * 1000;
const PARTICIPANT_HISTORY_TTL_MS = 30 * 24 * 60 * 60 * 1000;

function serverRandomInt(maxExclusive: number): number {
  if (maxExclusive <= 1) return 0;
  return crypto.randomInt(0, maxExclusive);
}

function normalizeNisnKey(nisn: string): string {
  return nisn
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]+/g, '');
}

function normalizeDeviceIdKey(raw: unknown): string {
  return String(raw ?? '')
    .trim()
    .replace(/[^A-Za-z0-9_-]+/g, '')
    .slice(0, 64);
}

function sanitizeClientExcludeIds(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const cleaned: string[] = [];
  for (const item of raw) {
    const s = String(item ?? '').trim();
    if (/^TKA-[A-Z0-9-]+$/i.test(s) && s.length <= 64) {
      cleaned.push(s);
    }
    if (cleaned.length >= 250) break;
  }
  return cleaned;
}

function pruneTimestampMap(
  record: Record<string, number>,
  nowMs: number,
  ttlMs: number,
  maxEntries: number
): Record<string, number> {
  const entries = Object.entries(record).filter(
    ([id, ts]) => Boolean(id) && typeof ts === 'number' && nowMs - ts <= ttlMs
  );
  if (entries.length > maxEntries) {
    entries.sort((a, b) => b[1] - a[1]);
    entries.length = maxEntries;
  }
  return Object.fromEntries(entries);
}

async function loadRoomUsedQuestionMap(
  roomCode: string,
  env: NodeJS.ProcessEnv,
  nowMs = Date.now()
): Promise<Record<string, number>> {
  let map = MEMORY_TKA_ROOM_USED_QUESTIONS.get(roomCode);
  if (!map) {
    const fromKv = (await kvGetJson(`tka_room_used_q:${roomCode}`, env).catch(() => null)) as
      | Record<string, number>
      | null;
    map = fromKv && typeof fromKv === 'object' ? { ...fromKv } : {};
  }
  const pruned = pruneTimestampMap(map, nowMs, ROOM_USED_TTL_MS, 2000);
  MEMORY_TKA_ROOM_USED_QUESTIONS.set(roomCode, pruned);
  return pruned;
}

async function loadParticipantHistoryMap(
  historyKey: string,
  env: NodeJS.ProcessEnv,
  nowMs = Date.now()
): Promise<Record<string, number>> {
  if (!historyKey) return {};
  let map = MEMORY_TKA_PARTICIPANT_HISTORY.get(historyKey);
  if (!map) {
    const fromKv = (await kvGetJson(`tka_user_qhist:${historyKey}`, env).catch(() => null)) as
      | Record<string, number>
      | null;
    map = fromKv && typeof fromKv === 'object' ? { ...fromKv } : {};
  }
  const pruned = pruneTimestampMap(map, nowMs, PARTICIPANT_HISTORY_TTL_MS, 500);
  MEMORY_TKA_PARTICIPANT_HISTORY.set(historyKey, pruned);
  return pruned;
}

async function collectTkaExclusionContext(params: {
  roomCode: string;
  nisn: string;
  deviceId?: string;
  sessionQuestions?: TkaSessionStoredQuestion[];
  clientExcludedIds?: string[];
  env: NodeJS.ProcessEnv;
  nowMs?: number;
}): Promise<{ usedQuestionIds: Set<string>; excludedBaseKeys: Set<string> }> {
  const nowMs = params.nowMs ?? Date.now();
  const nisnKey = normalizeNisnKey(params.nisn);
  const devKey = normalizeDeviceIdKey(params.deviceId);

  const [roomMap, nisnMap, devMap] = await Promise.all([
    loadRoomUsedQuestionMap(params.roomCode, params.env, nowMs),
    nisnKey ? loadParticipantHistoryMap(`nisn:${nisnKey}`, params.env, nowMs) : Promise.resolve({}),
    devKey ? loadParticipantHistoryMap(`dev:${devKey}`, params.env, nowMs) : Promise.resolve({}),
  ]);

  const usedQuestionIds = new Set<string>();
  const excludedBaseKeys = new Set<string>();

  const register = (id: string) => {
    if (!id) return;
    usedQuestionIds.add(id);
    const baseKey = extractTkaBaseKey(id);
    if (baseKey) excludedBaseKeys.add(baseKey);
  };

  for (const id of Object.keys(roomMap)) register(id);
  for (const id of Object.keys(nisnMap)) register(id);
  for (const id of Object.keys(devMap)) register(id);
  for (const id of params.clientExcludedIds ?? []) register(id);
  for (const q of params.sessionQuestions ?? []) register(q.id);

  return { usedQuestionIds, excludedBaseKeys };
}

async function recordServedTkaQuestion(params: {
  roomCode: string;
  nisn: string;
  deviceId?: string;
  questionId: string;
  env: NodeJS.ProcessEnv;
  nowMs?: number;
}): Promise<void> {
  const nowMs = params.nowMs ?? Date.now();
  const roomMap = await loadRoomUsedQuestionMap(params.roomCode, params.env, nowMs);
  roomMap[params.questionId] = nowMs;
  const prunedRoom = pruneTimestampMap(roomMap, nowMs, ROOM_USED_TTL_MS, 2000);
  MEMORY_TKA_ROOM_USED_QUESTIONS.set(params.roomCode, prunedRoom);

  const writes: Array<Promise<unknown>> = [
    kvSetJson(`tka_room_used_q:${params.roomCode}`, prunedRoom).catch(() => {}),
  ];

  const nisnKey = normalizeNisnKey(params.nisn);
  if (nisnKey) {
    const key = `nisn:${nisnKey}`;
    const uMap = await loadParticipantHistoryMap(key, params.env, nowMs);
    uMap[params.questionId] = nowMs;
    const prunedUser = pruneTimestampMap(uMap, nowMs, PARTICIPANT_HISTORY_TTL_MS, 500);
    MEMORY_TKA_PARTICIPANT_HISTORY.set(key, prunedUser);
    writes.push(kvSetJson(`tka_user_qhist:${key}`, prunedUser).catch(() => {}));
  }

  const devKey = normalizeDeviceIdKey(params.deviceId);
  if (devKey) {
    const key = `dev:${devKey}`;
    const dMap = await loadParticipantHistoryMap(key, params.env, nowMs);
    dMap[params.questionId] = nowMs;
    const prunedDev = pruneTimestampMap(dMap, nowMs, PARTICIPANT_HISTORY_TTL_MS, 500);
    MEMORY_TKA_PARTICIPANT_HISTORY.set(key, prunedDev);
    writes.push(kvSetJson(`tka_user_qhist:${key}`, prunedDev).catch(() => {}));
  }

  await Promise.all(writes);
}

function getTkaSigningSecret(env: NodeJS.ProcessEnv): string {
  const raw =
    env.TOKEN_SECRET_KEY ||
    env.AUTH_SESSION_SECRET ||
    env.ADMIN_MASTER_PIN ||
    'sipadu-tka-default-signing-secret-2026';
  return String(raw).trim();
}

function hashExaminerPin(pin: string, salt: string, env: NodeJS.ProcessEnv): string {
  return crypto
    .createHmac('sha256', `${getTkaSigningSecret(env)}:tka_pin:${salt}`)
    .update(pin)
    .digest('hex');
}

function safeEqualHex(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function normalizeRoomCode(raw: unknown, allowEmptyToDefault = true): string {
  const cleaned = String(raw ?? '')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 24);
  if (!cleaned) {
    return allowEmptyToDefault ? DEFAULT_ROOM_CODE : '';
  }
  return cleaned;
}

function normalizeOptionKey(raw: unknown): TkaOptionKey | null {
  const s = String(raw ?? '').trim().toUpperCase();
  if (s === 'A' || s === 'B' || s === 'C' || s === 'D' || s === 'E') {
    return s;
  }
  return null;
}

function normalizeJenjang(raw: unknown): TkaJenjang {
  const s = String(raw ?? '').trim().toUpperCase();
  if (s.includes('SD') || s.includes('MI')) return 'SD/MI';
  if (s.includes('SMP') || s.includes('MTS')) return 'SMP/MTs';
  return 'SMA/SMK/MA';
}

function domainForSlot(nomorSoal: number): TkaDomain {
  return nomorSoal % 2 === 1 ? 'NUMERASI' : 'LITERASI';
}

/**
 * Aturan Mesin Adaptif TKA:
 * - Jawaban BENAR -> naik 1 level (maksimal Level 4 / C6).
 * - Jawaban SALAH atau kosong -> turun 1 level (minimal Level 1 / C4 Awal).
 */
export function computeNextAdaptiveLevel(
  currentLevel: TkaDifficultyLevel,
  isCorrect: boolean
): TkaDifficultyLevel {
  if (isCorrect) {
    return (currentLevel < 4 ? currentLevel + 1 : 4) as TkaDifficultyLevel;
  }
  return (currentLevel > 1 ? currentLevel - 1 : 1) as TkaDifficultyLevel;
}

function sanitizeQuestionsForClient(
  questions: TkaSessionStoredQuestion[]
): TkaClientQuestion[] {
  return questions.map((q) => stripTkaAnswerKeys(q, q.nomorSoal));
}

function buildMonitorEntryFromSession(
  session: TkaExamSessionState
): TkaRoomParticipantMonitorEntry {
  let answeredCount = 0;
  let correctCount = 0;
  let numerasiCorrect = 0;
  let literasiCorrect = 0;
  let earnedPoints = 0;
  let maxPoints = 0;

  for (const q of session.questions) {
    const w = TKA_LEVEL_CONFIG[q.level].weightPoints;
    maxPoints += w;
    const ans = session.answers[q.nomorSoal] ?? null;
    if (ans) {
      answeredCount += 1;
      if (ans === q.kunciJawaban) {
        correctCount += 1;
        earnedPoints += w;
        if (q.domain === 'NUMERASI') numerasiCorrect += 1;
        else literasiCorrect += 1;
      }
    }
  }

  const isFinished = session.status !== 'ACTIVE';
  const skorAkhir =
    isFinished && maxPoints > 0 ? Math.round((earnedPoints / maxPoints) * 1000) : null;
  const skorPersenBerbobot =
    isFinished && maxPoints > 0 ? Math.round((earnedPoints / maxPoints) * 100) : null;

  return {
    sessionId: session.sessionId,
    roomCode: session.roomCode,
    namaMurid: session.namaMurid,
    nisn: session.nisn,
    jenjang: session.jenjang,
    asalSekolah: session.asalSekolah,
    status: session.status,
    currentNomorSoal: Math.min(TKA_TOTAL_QUESTIONS, session.questions.length),
    totalQuestions: TKA_TOTAL_QUESTIONS,
    answeredCount,
    correctCount,
    currentLevel: session.currentLevel,
    highestLevelReached: session.highestLevelReached,
    violationCount: session.violationCount,
    maxViolations: MAX_TKA_VIOLATIONS,
    violationLogs: session.violationLogs,
    terminatedByViolation: session.terminatedByViolation,
    terminatedByExaminer: session.terminatedByExaminer,
    terminationReason: session.terminationReason ?? null,
    skorAkhir,
    skorPersenBerbobot,
    numerasiCorrect,
    literasiCorrect,
    startedAt: session.startedAt,
    lastActivityAt: session.lastActivityAt,
    finishedAt: session.finishedAt,
  };
}

async function syncSessionToRoomMonitor(
  session: TkaExamSessionState,
  env: NodeJS.ProcessEnv
): Promise<void> {
  const roomCode = session.roomCode || DEFAULT_ROOM_CODE;
  let roomMap = MEMORY_TKA_ROOM_MONITORS.get(roomCode);
  if (!roomMap) {
    const fromKv = (await kvGetJson(`tka_room_monitor:${roomCode}`, env).catch(() => null)) as
      | Record<string, TkaRoomParticipantMonitorEntry>
      | null;
    roomMap = fromKv && typeof fromKv === 'object' ? { ...fromKv } : {};
  }
  roomMap[session.sessionId] = buildMonitorEntryFromSession(session);
  MEMORY_TKA_ROOM_MONITORS.set(roomCode, roomMap);
  await kvSetJson(`tka_room_monitor:${roomCode}`, roomMap).catch(() => {});
}

async function saveTkaSessionState(
  session: TkaExamSessionState,
  env: NodeJS.ProcessEnv
): Promise<string> {
  MEMORY_TKA_SESSIONS.set(session.sessionId, session);
  await kvSetJson(`tka_sess:${session.sessionId}`, session).catch(() => {});
  await syncSessionToRoomMonitor(session, env);
  return sealSkbSessionSnapshot(session, env);
}

async function resolveTkaSessionState(
  sessionIdRaw: unknown,
  snapshotTokenRaw: unknown,
  env: NodeJS.ProcessEnv
): Promise<TkaExamSessionState> {
  const sessionId = String(sessionIdRaw ?? '').trim();
  if (!sessionId) {
    throw new FriendlyApiError(
      'Identitas sesi ujian TKA tidak ditemukan.',
      400,
      false,
      'VALIDATION_400'
    );
  }

  let session = MEMORY_TKA_SESSIONS.get(sessionId) ?? null;

  if (!session) {
    const fromKv = (await kvGetJson(`tka_sess:${sessionId}`, env).catch(
      () => null
    )) as TkaExamSessionState | null;
    if (fromKv && fromKv.sessionId === sessionId) {
      session = fromKv;
      MEMORY_TKA_SESSIONS.set(sessionId, fromKv);
    }
  }

  if (!session && snapshotTokenRaw) {
    const unsealed = unsealSkbSessionSnapshot<TkaExamSessionState>(snapshotTokenRaw, env);
    if (unsealed && unsealed.sessionId === sessionId) {
      session = unsealed;
      MEMORY_TKA_SESSIONS.set(sessionId, unsealed);
    }
  }

  if (!session) {
    throw new FriendlyApiError(
      'Sesi ujian TKA telah berakhir atau tidak valid. Silakan mulai ulang sesi ujian.',
      404,
      false,
      'NOT_FOUND_404'
    );
  }

  return session;
}

export function getTkaBankSummary() {
  const levels: TkaDifficultyLevel[] = [1, 2, 3, 4];
  const byLevel = levels.map((lvl) => {
    const items = TKA_QUESTION_BANK.filter((q) => q.level === lvl);
    return {
      ...TKA_LEVEL_CONFIG[lvl],
      numerasiCount: items.filter((q) => q.domain === 'NUMERASI').length,
      literasiCount: items.filter((q) => q.domain === 'LITERASI').length,
    };
  });

  return {
    totalCuratedTemplateQuestions: TKA_QUESTION_BANK.length,
    totalExamQuestionsPerSession: TKA_TOTAL_QUESTIONS,
    durationSeconds: TKA_DURATION_SECONDS,
    startingLevel: 2 as TkaDifficultyLevel,
    maxViolations: MAX_TKA_VIOLATIONS,
    domains: ['NUMERASI', 'LITERASI'] as TkaDomain[],
    byLevel,
  };
}

// ==================== RUANG PESERTA (PESERTA DIDIK) ====================

export async function startTkaExamSession(
  input: Record<string, unknown>,
  options: {
    env?: NodeJS.ProcessEnv;
    now?: Date | number;
  } = {}
): Promise<{
  sessionId: string;
  snapshotToken: string;
  roomCode: string;
  namaMurid: string;
  nisn: string;
  jenjang: TkaJenjang;
  asalSekolah: string;
  totalQuestions: number;
  durationSeconds: number;
  startedAt: string;
  expiresAt: string;
  currentNomorSoal: number;
  currentLevel: TkaDifficultyLevel;
  questions: TkaClientQuestion[];
  answers: Record<number, TkaOptionKey>;
}> {
  const env = options.env ?? process.env;
  const nowMs =
    options.now instanceof Date
      ? options.now.getTime()
      : typeof options.now === 'number'
        ? options.now
        : Date.now();

  const namaMurid = String(input.namaMurid ?? '').trim();
  const nisn = String(input.nisn ?? '').trim();
  const asalSekolah = String(input.asalSekolah ?? '').trim() || 'Sekolah Peserta SIPADU';
  const jenjang = normalizeJenjang(input.jenjang);
  const roomCode = normalizeRoomCode(input.roomCode ?? input.kodeRuang, true);
  const deviceId = normalizeDeviceIdKey(input.deviceId);
  const clientExcludedIds = sanitizeClientExcludeIds(input.excludeQuestionIds);

  if (namaMurid.length < 2) {
    throw new FriendlyApiError(
      'Nama Lengkap Murid wajib diisi (minimal 2 karakter).',
      400,
      false,
      'VALIDATION_400'
    );
  }

  if (nisn.length < 4) {
    throw new FriendlyApiError(
      'NISN / Nomor Induk Murid wajib diisi (minimal 4 karakter).',
      400,
      false,
      'VALIDATION_400'
    );
  }

  const sessionId = `TKA-${nowMs.toString(36).toUpperCase()}-${crypto
    .randomBytes(3)
    .toString('hex')
    .toUpperCase()}`;

  // Kumpulkan seluruh soal milik teman sekamar + soal yang pernah dilihat peserta ini (bila keluar-masuk)
  const { usedQuestionIds, excludedBaseKeys } = await collectTkaExclusionContext({
    roomCode,
    nisn,
    deviceId,
    clientExcludedIds,
    env,
    nowMs,
  });

  // Ujian TKA Adaptif selalu dimulai dari Level 2 (Menengah C4-C5), namun soal & opsi dipilih ACAK unik
  const initialLevel: TkaDifficultyLevel = 2;
  const firstQuestion = selectUniqueTkaQuestion({
    domain: domainForSlot(1),
    targetLevel: initialLevel,
    usedQuestionIds,
    excludedBaseKeys,
    variantCounter: serverRandomInt(500),
    randomInt: serverRandomInt,
  });

  const storedQ1: TkaSessionStoredQuestion = {
    ...firstQuestion,
    nomorSoal: 1,
  };

  await recordServedTkaQuestion({
    roomCode,
    nisn,
    deviceId,
    questionId: firstQuestion.id,
    env,
    nowMs,
  });

  const nowIso = new Date(nowMs).toISOString();
  const session: TkaExamSessionState = {
    sessionId,
    roomCode,
    namaMurid,
    nisn,
    jenjang,
    asalSekolah,
    startedAt: nowIso,
    lastActivityAt: nowIso,
    expiresAt: new Date(nowMs + TKA_DURATION_SECONDS * 1000).toISOString(),
    finishedAt: null,
    status: 'ACTIVE',
    currentLevel: initialLevel,
    highestLevelReached: initialLevel,
    variantCounter: 1,
    questions: [storedQ1],
    answers: {},
    flagged: [],
    violationCount: 0,
    violationLogs: [],
    terminatedByViolation: false,
    terminatedByExaminer: false,
    deviceId: deviceId || undefined,
    clientExcludedIds: clientExcludedIds.length > 0 ? clientExcludedIds : undefined,
  };

  const snapshotToken = await saveTkaSessionState(session, env);

  return {
    sessionId: session.sessionId,
    snapshotToken,
    roomCode: session.roomCode,
    namaMurid: session.namaMurid,
    nisn: session.nisn,
    jenjang: session.jenjang,
    asalSekolah: session.asalSekolah,
    totalQuestions: TKA_TOTAL_QUESTIONS,
    durationSeconds: TKA_DURATION_SECONDS,
    startedAt: session.startedAt,
    expiresAt: session.expiresAt,
    currentNomorSoal: 1,
    currentLevel: session.currentLevel,
    questions: sanitizeQuestionsForClient(session.questions),
    answers: session.answers,
  };
}

export async function submitTkaAnswerAndAdvance(
  input: {
    sessionId?: unknown;
    snapshotToken?: unknown;
    currentNomorSoal?: unknown;
    selectedOption?: unknown;
    editedAnswers?: Record<string, unknown>;
    flagged?: unknown;
  },
  options: {
    env?: NodeJS.ProcessEnv;
  } = {}
): Promise<{
  sessionId: string;
  snapshotToken: string;
  currentNomorSoal: number;
  currentLevel: TkaDifficultyLevel;
  highestLevelReached: TkaDifficultyLevel;
  lastAdaptation: {
    previousNomor: number;
    previousLevel: TkaDifficultyLevel;
    nextLevel: TkaDifficultyLevel;
    action: 'NAIK' | 'TURUN' | 'TETAP';
  } | null;
  questions: TkaClientQuestion[];
  answers: Record<number, TkaOptionKey>;
  flagged: number[];
  readyToFinish: boolean;
  terminatedByExaminer: boolean;
  terminationReason: string | null;
}> {
  const env = options.env ?? process.env;
  const session = await resolveTkaSessionState(input.sessionId, input.snapshotToken, env);

  if (session.terminatedByExaminer || session.status !== 'ACTIVE') {
    if (session.terminatedByExaminer) {
      const snapshotToken = await saveTkaSessionState(session, env);
      return {
        sessionId: session.sessionId,
        snapshotToken,
        currentNomorSoal: session.questions.length,
        currentLevel: session.currentLevel,
        highestLevelReached: session.highestLevelReached,
        lastAdaptation: null,
        questions: sanitizeQuestionsForClient(session.questions),
        answers: session.answers,
        flagged: session.flagged,
        readyToFinish: true,
        terminatedByExaminer: true,
        terminationReason:
          session.terminationReason || 'Sesi ujian dihentikan oleh Penguji.',
      };
    }
    throw new FriendlyApiError(
      'Sesi ujian TKA sudah selesai atau dikunci.',
      400,
      false,
      'VALIDATION_400'
    );
  }

  // Merge any edited answers for already-unlocked questions
  if (input.editedAnswers && typeof input.editedAnswers === 'object') {
    for (const [k, v] of Object.entries(input.editedAnswers)) {
      const n = Number(k);
      const opt = normalizeOptionKey(v);
      if (Number.isInteger(n) && n >= 1 && n <= session.questions.length && opt) {
        session.answers[n] = opt;
      }
    }
  }

  if (Array.isArray(input.flagged)) {
    session.flagged = input.flagged
      .map((x) => Number(x))
      .filter((x) => Number.isInteger(x) && x >= 1 && x <= TKA_TOTAL_QUESTIONS);
  }

  const currentNomor = Math.max(
    1,
    Math.min(session.questions.length, Number(input.currentNomorSoal) || session.questions.length)
  );
  const currentQ = session.questions.find((q) => q.nomorSoal === currentNomor);
  const chosen = normalizeOptionKey(input.selectedOption) ?? session.answers[currentNomor] ?? null;
  if (currentQ && chosen) {
    session.answers[currentNomor] = chosen;
  }

  session.lastActivityAt = new Date().toISOString();

  let lastAdaptation: {
    previousNomor: number;
    previousLevel: TkaDifficultyLevel;
    nextLevel: TkaDifficultyLevel;
    action: 'NAIK' | 'TURUN' | 'TETAP';
  } | null = null;

  // Generate the next unseen question adaptively if user is advancing from the frontier question
  const frontierNomor = session.questions.length;
  if (currentNomor === frontierNomor && frontierNomor < TKA_TOTAL_QUESTIONS) {
    const frontierQ = session.questions[frontierNomor - 1];
    const frontierAns = session.answers[frontierNomor] ?? null;
    const isCorrect = Boolean(frontierQ && frontierAns && frontierAns === frontierQ.kunciJawaban);
    const prevLevel = frontierQ ? frontierQ.level : session.currentLevel;
    const nextLevel = computeNextAdaptiveLevel(prevLevel, isCorrect);

    session.currentLevel = nextLevel;
    if (nextLevel > session.highestLevelReached) {
      session.highestLevelReached = nextLevel;
    }

    const { usedQuestionIds, excludedBaseKeys } = await collectTkaExclusionContext({
      roomCode: session.roomCode,
      nisn: session.nisn,
      deviceId: session.deviceId,
      sessionQuestions: session.questions,
      clientExcludedIds: session.clientExcludedIds,
      env,
    });
    const nextNomor = frontierNomor + 1;
    const nextBankQ = selectUniqueTkaQuestion({
      domain: domainForSlot(nextNomor),
      targetLevel: nextLevel,
      usedQuestionIds,
      excludedBaseKeys,
      variantCounter: session.variantCounter + serverRandomInt(100),
      randomInt: serverRandomInt,
    });
    session.variantCounter += 1;

    await recordServedTkaQuestion({
      roomCode: session.roomCode,
      nisn: session.nisn,
      deviceId: session.deviceId,
      questionId: nextBankQ.id,
      env,
    });

    session.questions.push({
      ...nextBankQ,
      nomorSoal: nextNomor,
    });

    lastAdaptation = {
      previousNomor: frontierNomor,
      previousLevel: prevLevel,
      nextLevel,
      action:
        nextLevel > prevLevel ? 'NAIK' : nextLevel < prevLevel ? 'TURUN' : 'TETAP',
    };
  }

  const nextActiveNomor = Math.min(TKA_TOTAL_QUESTIONS, currentNomor + 1);
  const snapshotToken = await saveTkaSessionState(session, env);

  return {
    sessionId: session.sessionId,
    snapshotToken,
    currentNomorSoal:
      currentNomor < session.questions.length ? currentNomor + 1 : nextActiveNomor,
    currentLevel: session.currentLevel,
    highestLevelReached: session.highestLevelReached,
    lastAdaptation,
    questions: sanitizeQuestionsForClient(session.questions),
    answers: session.answers,
    flagged: session.flagged,
    readyToFinish:
      session.questions.length >= TKA_TOTAL_QUESTIONS && currentNomor >= TKA_TOTAL_QUESTIONS,
    terminatedByExaminer: false,
    terminationReason: null,
  };
}

export async function recordTkaViolation(
  input: {
    sessionId?: unknown;
    snapshotToken?: unknown;
    violationType?: unknown;
    violationDetail?: unknown;
    timestamp?: unknown;
    editedAnswers?: Record<string, unknown>;
  },
  options: {
    env?: NodeJS.ProcessEnv;
    now?: Date | number;
  } = {}
): Promise<{
  sessionId: string;
  snapshotToken: string;
  violationCount: number;
  maxViolations: number;
  terminated: boolean;
  terminatedByExaminer: boolean;
  terminationReason: string | null;
  violationLogs: TkaViolationLogEntry[];
}> {
  const env = options.env ?? process.env;
  const nowIso =
    options.now instanceof Date
      ? options.now.toISOString()
      : typeof options.now === 'number'
        ? new Date(options.now).toISOString()
        : new Date().toISOString();

  const session = await resolveTkaSessionState(input.sessionId, input.snapshotToken, env);

  if (input.editedAnswers && typeof input.editedAnswers === 'object') {
    for (const [k, v] of Object.entries(input.editedAnswers)) {
      const n = Number(k);
      const opt = normalizeOptionKey(v);
      if (Number.isInteger(n) && n >= 1 && n <= session.questions.length && opt) {
        session.answers[n] = opt;
      }
    }
  }

  session.lastActivityAt = nowIso;

  if (session.status === 'ACTIVE') {
    const nextCount = session.violationCount + 1;
    session.violationCount = nextCount;
    session.violationLogs.push({
      count: nextCount,
      type: String(input.violationType ?? 'TAB_SWITCH').trim().toUpperCase(),
      detail:
        String(input.violationDetail ?? '').trim() ||
        'Terdeteksi pelanggaran keluar mode pengawasan ujian TKA.',
      timestamp:
        typeof input.timestamp === 'string' && input.timestamp.trim()
          ? input.timestamp.trim()
          : nowIso,
    });

    if (nextCount >= MAX_TKA_VIOLATIONS) {
      session.terminatedByViolation = true;
      session.terminationReason =
        'Ujian dihentikan otomatis karena pelanggaran proctoring mencapai batas maksimal 3 kali.';
      session.status = 'TERMINATED_VIOLATION';
    }
  }

  const snapshotToken = await saveTkaSessionState(session, env);
  return {
    sessionId: session.sessionId,
    snapshotToken,
    violationCount: session.violationCount,
    maxViolations: MAX_TKA_VIOLATIONS,
    terminated: session.terminatedByViolation,
    terminatedByExaminer: session.terminatedByExaminer,
    terminationReason: session.terminationReason ?? null,
    violationLogs: session.violationLogs,
  };
}

export async function getTkaParticipantLiveStatus(
  sessionIdRaw: unknown,
  snapshotTokenRaw: unknown,
  options: { env?: NodeJS.ProcessEnv } = {}
): Promise<{
  sessionId: string;
  status: 'ACTIVE' | 'COMPLETED' | 'TERMINATED_VIOLATION';
  terminatedByExaminer: boolean;
  terminatedByViolation: boolean;
  terminationReason: string | null;
  violationCount: number;
}> {
  const env = options.env ?? process.env;
  const session = await resolveTkaSessionState(sessionIdRaw, snapshotTokenRaw, env);
  return {
    sessionId: session.sessionId,
    status: session.status,
    terminatedByExaminer: session.terminatedByExaminer,
    terminatedByViolation: session.terminatedByViolation,
    terminationReason: session.terminationReason ?? null,
    violationCount: session.violationCount,
  };
}

function buildDomainPerformance(
  domain: TkaDomain,
  questions: TkaSessionStoredQuestion[],
  answers: Record<number, TkaOptionKey>
): TkaDomainPerformance {
  const domainQuestions = questions.filter((q) => q.domain === domain);
  const byLevel: Record<
    TkaDifficultyLevel,
    { total: number; correct: number; weightPoints: number }
  > = {
    1: { total: 0, correct: 0, weightPoints: TKA_LEVEL_CONFIG[1].weightPoints },
    2: { total: 0, correct: 0, weightPoints: TKA_LEVEL_CONFIG[2].weightPoints },
    3: { total: 0, correct: 0, weightPoints: TKA_LEVEL_CONFIG[3].weightPoints },
    4: { total: 0, correct: 0, weightPoints: TKA_LEVEL_CONFIG[4].weightPoints },
  };

  let answeredCount = 0;
  let correctCount = 0;
  let weightedPoints = 0;
  let maxWeightedPoints = 0;
  let highestLevelReached: TkaDifficultyLevel = 1;

  for (const q of domainQuestions) {
    const weight = TKA_LEVEL_CONFIG[q.level].weightPoints;
    maxWeightedPoints += weight;
    byLevel[q.level].total += 1;
    if (q.level > highestLevelReached) {
      highestLevelReached = q.level;
    }
    const ans = answers[q.nomorSoal] ?? null;
    if (ans) {
      answeredCount += 1;
      if (ans === q.kunciJawaban) {
        correctCount += 1;
        weightedPoints += weight;
        byLevel[q.level].correct += 1;
      }
    }
  }

  return {
    domain,
    totalQuestions: domainQuestions.length,
    answeredCount,
    correctCount,
    accuracyPercent:
      domainQuestions.length > 0
        ? Math.round((correctCount / domainQuestions.length) * 100)
        : 0,
    weightedPoints,
    maxWeightedPoints,
    highestLevelReached,
    byLevel,
  };
}

function resolveTkaPredikat(
  skorAkhir: number,
  terminatedByViolation: boolean,
  terminatedByExaminer: boolean
): string {
  if (terminatedByExaminer) {
    return 'Sesi Dihentikan oleh Penguji';
  }
  if (terminatedByViolation) {
    return 'Diskualifikasi Proctoring (Batas Pelanggaran Terlampaui)';
  }
  if (skorAkhir >= 820) return 'Sangat Unggul (Penalaran C5–C6 Istimewa)';
  if (skorAkhir >= 680) return 'Unggul (Cakap HOTS Adaptif)';
  if (skorAkhir >= 520) return 'Kompeten (Analisis Menengah)';
  return 'Perlu Penguatan Penalaran HOTS';
}

export function computeTkaKategoriCapaian(score100: number): TkaKategoriCapaian {
  if (score100 >= 85) return 'Mahir';
  if (score100 >= 70) return 'Cakap';
  if (score100 >= 50) return 'Dasar';
  return 'Perlu Intervensi';
}

function generateShtkaCertificateNumber(
  sessionId: string,
  finishedAtIso: string,
  env: NodeJS.ProcessEnv = process.env
): string {
  const parsedDate = new Date(finishedAtIso);
  const year = Number.isNaN(parsedDate.getTime()) ? 2026 : parsedDate.getUTCFullYear();
  const suffix = crypto
    .createHmac('sha256', `${getTkaSigningSecret(env)}:shtka_cert_v1`)
    .update(sessionId)
    .digest('hex')
    .slice(0, 4)
    .toUpperCase();
  return `SHTKA-${year}-SIPADU-${suffix}`;
}

function compileExamResultReport(
  session: TkaExamSessionState,
  env: NodeJS.ProcessEnv = process.env
): TkaExamResultReport {
  const numerasi = buildDomainPerformance('NUMERASI', session.questions, session.answers);
  const literasi = buildDomainPerformance('LITERASI', session.questions, session.answers);

  const rawWeightedPoints = numerasi.weightedPoints + literasi.weightedPoints;
  const maxPossibleWeightedPoints = numerasi.maxWeightedPoints + literasi.maxWeightedPoints;
  const skorPersenBerbobot =
    maxPossibleWeightedPoints > 0
      ? Math.round((rawWeightedPoints / maxPossibleWeightedPoints) * 100)
      : 0;
  const skorAkhir =
    maxPossibleWeightedPoints > 0
      ? Math.round((rawWeightedPoints / maxPossibleWeightedPoints) * 1000)
      : 0;

  const nilaiLiterasiSkala100 =
    literasi.maxWeightedPoints > 0
      ? Math.round((literasi.weightedPoints / literasi.maxWeightedPoints) * 100)
      : literasi.accuracyPercent;
  const nilaiNumerasiSkala100 =
    numerasi.maxWeightedPoints > 0
      ? Math.round((numerasi.weightedPoints / numerasi.maxWeightedPoints) * 100)
      : numerasi.accuracyPercent;
  const kategoriLiterasi = computeTkaKategoriCapaian(nilaiLiterasiSkala100);
  const kategoriNumerasi = computeTkaKategoriCapaian(nilaiNumerasiSkala100);

  const finishedAt = session.finishedAt || session.lastActivityAt;
  const nomorSertifikat = generateShtkaCertificateNumber(session.sessionId, finishedAt, env);
  const statusIntegritas =
    session.violationCount === 0 && !session.terminatedByViolation && !session.terminatedByExaminer
      ? 'Bersih / 0 Pelanggaran'
      : session.terminatedByExaminer
        ? `Dihentikan Penguji (${session.violationCount} Pelanggaran)`
        : session.terminatedByViolation
          ? `Terdiskualifikasi (${session.violationCount} Pelanggaran)`
          : `Tercatat ${session.violationCount} Pelanggaran`;
  const qrVerificationUrl = `https://sipadu.my.id/tka?verifikasi=${encodeURIComponent(nomorSertifikat)}&sesi=${encodeURIComponent(session.sessionId)}`;

  let answeredCount = 0;
  let correctCount = 0;
  const trajectory: TkaTrajectoryPoint[] = [];
  const reviewItems: TkaReviewItem[] = [];

  for (const q of session.questions) {
    const selectedOption = session.answers[q.nomorSoal] ?? null;
    const isCorrect = Boolean(selectedOption && selectedOption === q.kunciJawaban);
    const weightPoints = TKA_LEVEL_CONFIG[q.level].weightPoints;
    if (selectedOption) answeredCount += 1;
    if (isCorrect) correctCount += 1;

    trajectory.push({
      nomorSoal: q.nomorSoal,
      domain: q.domain,
      level: q.level,
      cognitive: q.cognitive,
      answered: Boolean(selectedOption),
      isCorrect,
    });

    // WAJIB: Hanya soal yang TERJAWAB yang dikeluarkan Kunci Jawaban & Pembahasan HOTS-nya.
    // Soal yang tidak dijawab TIDAK pernah membocorkan kunci jawaban atau pembahasan.
    if (selectedOption) {
      reviewItems.push({
        nomorSoal: q.nomorSoal,
        id: q.id,
        domain: q.domain,
        level: q.level,
        cognitive: q.cognitive,
        topik: q.topik,
        pertanyaan: q.pertanyaan,
        opsi: q.opsi,
        selectedOption,
        kunciJawaban: q.kunciJawaban,
        isCorrect,
        weightPoints,
        earnedPoints: isCorrect ? weightPoints : 0,
        pembahasan: q.pembahasan,
      });
    }
  }

  const levels: TkaDifficultyLevel[] = [1, 2, 3, 4];
  const levelStats = levels.map((lvl) => {
    const presentedAtLvl = session.questions.filter((q) => q.level === lvl);
    const correctAtLvl = presentedAtLvl.filter(
      (q) => (session.answers[q.nomorSoal] ?? null) === q.kunciJawaban
    );
    return {
      level: lvl,
      label: TKA_LEVEL_CONFIG[lvl].label,
      cognitiveRange: TKA_LEVEL_CONFIG[lvl].cognitiveRange,
      weightPoints: TKA_LEVEL_CONFIG[lvl].weightPoints,
      totalPresented: presentedAtLvl.length,
      correctCount: correctAtLvl.length,
    };
  });

  return {
    sessionId: session.sessionId,
    roomCode: session.roomCode,
    namaMurid: session.namaMurid,
    nisn: session.nisn,
    jenjang: session.jenjang,
    asalSekolah: session.asalSekolah,
    status:
      session.status === 'TERMINATED_VIOLATION'
        ? 'TERMINATED_VIOLATION'
        : 'COMPLETED',
    startedAt: session.startedAt,
    finishedAt,
    totalQuestions: TKA_TOTAL_QUESTIONS,
    answeredCount,
    correctCount,
    rawWeightedPoints,
    maxPossibleWeightedPoints,
    skorAkhir,
    skorPersenBerbobot,
    predikat: resolveTkaPredikat(
      skorAkhir,
      session.terminatedByViolation,
      session.terminatedByExaminer
    ),
    highestLevelReached: session.highestLevelReached,
    numerasi,
    literasi,
    nomorSertifikat,
    nilaiLiterasiSkala100,
    kategoriLiterasi,
    nilaiNumerasiSkala100,
    kategoriNumerasi,
    statusIntegritas,
    qrVerificationUrl,
    levelStats,
    trajectory,
    violationCount: session.violationCount,
    violationLogs: session.violationLogs,
    terminatedByViolation: session.terminatedByViolation,
    terminatedByExaminer: session.terminatedByExaminer,
    terminationReason: session.terminationReason ?? null,
    reviewItems,
  };
}

export async function finishTkaExamSession(
  input: {
    sessionId?: unknown;
    snapshotToken?: unknown;
    editedAnswers?: Record<string, unknown>;
    terminatedByViolation?: unknown;
    violationCount?: unknown;
    violationLogs?: unknown;
    terminationReason?: unknown;
  },
  options: {
    env?: NodeJS.ProcessEnv;
    now?: Date | number;
  } = {}
): Promise<TkaExamResultReport> {
  const env = options.env ?? process.env;
  const nowIso =
    options.now instanceof Date
      ? options.now.toISOString()
      : typeof options.now === 'number'
        ? new Date(options.now).toISOString()
        : new Date().toISOString();

  const session = await resolveTkaSessionState(input.sessionId, input.snapshotToken, env);

  if (input.editedAnswers && typeof input.editedAnswers === 'object' && !session.terminatedByExaminer) {
    for (const [k, v] of Object.entries(input.editedAnswers)) {
      const n = Number(k);
      const opt = normalizeOptionKey(v);
      if (Number.isInteger(n) && n >= 1 && n <= session.questions.length && opt) {
        session.answers[n] = opt;
      }
    }
  }

  if (input.terminatedByViolation === true) {
    session.terminatedByViolation = true;
    session.status = 'TERMINATED_VIOLATION';
    session.terminationReason =
      session.terminationReason ||
      String(input.terminationReason ?? '').trim() ||
      'Ujian dihentikan otomatis karena pelanggaran batas toleransi proctoring.';
    if (typeof input.violationCount === 'number' && input.violationCount > session.violationCount) {
      session.violationCount = input.violationCount;
    }
    if (Array.isArray(input.violationLogs) && input.violationLogs.length > session.violationLogs.length) {
      session.violationLogs = (input.violationLogs as TkaViolationLogEntry[]).slice(0, 20);
    }
  } else if (session.status === 'ACTIVE') {
    session.status = 'COMPLETED';
  }

  // Lengkapi slot 40 soal untuk konsistensi perhitungan bobot maksimal ujian (tetapi TIDAK membocorkan kunci/pembahasan soal yang tak terjawab, dan tidak mengotori histori soal yang belum pernah dilihat)
  const usedIds = new Set(session.questions.map((q) => q.id));
  while (session.questions.length < TKA_TOTAL_QUESTIONS) {
    const nextNomor = session.questions.length + 1;
    const filler = selectUniqueTkaQuestion({
      domain: domainForSlot(nextNomor),
      targetLevel: session.currentLevel,
      usedQuestionIds: usedIds,
      variantCounter: session.variantCounter,
      randomInt: serverRandomInt,
    });
    usedIds.add(filler.id);
    session.variantCounter += 1;
    session.questions.push({ ...filler, nomorSoal: nextNomor });
  }

  session.finishedAt = session.finishedAt || nowIso;
  session.lastActivityAt = nowIso;
  await saveTkaSessionState(session, env);

  return compileExamResultReport(session, env);
}

// ==================== RUANG PENGUJI (TERPISAH & BEBAS PENGEMBANG) ====================

function signTkaExaminerToken(
  room: TkaExaminerRoomPublic,
  env: NodeJS.ProcessEnv,
  nowMs = Date.now()
): string {
  const claims: TkaExaminerSessionClaims = {
    role: 'penguji_tka',
    roomCode: room.roomCode,
    roomTitle: room.roomTitle,
    namaPenguji: room.namaPenguji,
    asalSekolah: room.asalSekolah,
    iat: nowMs,
    exp: nowMs + EXAMINER_TOKEN_TTL_MS,
  };
  const encoded = Buffer.from(JSON.stringify(claims), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', `${getTkaSigningSecret(env)}:tka_examiner_room_v1`)
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifyTkaExaminerBearer(
  authHeader: string,
  env: NodeJS.ProcessEnv = process.env
): TkaExaminerSessionClaims {
  const token = String(authHeader ?? '')
    .replace(/^Bearer\s+/i, '')
    .trim();
  const dotIdx = token.indexOf('.');
  if (!token || dotIdx <= 0) {
    throw new FriendlyApiError(
      'Sesi Ruang Penguji belum terautentikasi. Silakan masuk dengan Kode Ruang & PIN Penguji.',
      401,
      false,
      'UNAUTHORIZED_401'
    );
  }
  const encoded = token.slice(0, dotIdx);
  const sig = token.slice(dotIdx + 1);
  const expectedSig = crypto
    .createHmac('sha256', `${getTkaSigningSecret(env)}:tka_examiner_room_v1`)
    .update(encoded)
    .digest('base64url');

  if (!safeEqualHex(sig, expectedSig)) {
    throw new FriendlyApiError(
      'Token sesi Ruang Penguji tidak valid. Token Pengembang/Admin tidak diizinkan di Ruang Penguji.',
      401,
      false,
      'UNAUTHORIZED_401'
    );
  }

  let parsed: TkaExaminerSessionClaims;
  try {
    parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as TkaExaminerSessionClaims;
  } catch {
    throw new FriendlyApiError('Format token Ruang Penguji rusak.', 401, false, 'UNAUTHORIZED_401');
  }

  if (parsed.role !== 'penguji_tka' || !parsed.roomCode || Date.now() > parsed.exp) {
    throw new FriendlyApiError(
      'Sesi Ruang Penguji telah berakhir. Silakan masuk kembali dengan PIN Penguji.',
      401,
      false,
      'UNAUTHORIZED_401'
    );
  }

  return parsed;
}

function toPublicRoom(room: TkaExaminerRoomStored): TkaExaminerRoomPublic {
  return {
    roomCode: room.roomCode,
    roomTitle: room.roomTitle,
    namaPenguji: room.namaPenguji,
    asalSekolah: room.asalSekolah,
    createdAt: room.createdAt,
  };
}

async function resolveExaminerRoomRecord(
  roomCode: string,
  env: NodeJS.ProcessEnv
): Promise<TkaExaminerRoomStored | null> {
  const mem = MEMORY_TKA_ROOMS.get(roomCode);
  if (mem) return mem;
  const fromKv = (await kvGetJson(`tka_room:${roomCode}`, env).catch(
    () => null
  )) as TkaExaminerRoomStored | null;
  if (fromKv && fromKv.roomCode === roomCode) {
    MEMORY_TKA_ROOMS.set(roomCode, fromKv);
    return fromKv;
  }
  return null;
}

export async function createTkaExaminerRoom(
  input: Record<string, unknown>,
  options: { env?: NodeJS.ProcessEnv; now?: Date | number } = {}
): Promise<{ room: TkaExaminerRoomPublic; pengujiToken: string }> {
  const env = options.env ?? process.env;
  const nowMs =
    options.now instanceof Date
      ? options.now.getTime()
      : typeof options.now === 'number'
        ? options.now
        : Date.now();

  const namaPenguji = String(input.namaPenguji ?? '').trim();
  const asalSekolah = String(input.asalSekolah ?? '').trim() || 'Sekolah Penyelenggara';
  const roomTitle =
    String(input.roomTitle ?? '').trim() || `Ruang Ujian TKA · ${asalSekolah}`;
  const pinPenguji = String(input.pinPenguji ?? '').trim();

  if (namaPenguji.length < 2) {
    throw new FriendlyApiError(
      'Nama Penguji / Guru wajib diisi (minimal 2 karakter).',
      400,
      false,
      'VALIDATION_400'
    );
  }

  if (pinPenguji.length < 4) {
    throw new FriendlyApiError(
      'PIN Penguji wajib minimal 4 karakter agar ruang pemantauan aman.',
      400,
      false,
      'VALIDATION_400'
    );
  }

  let roomCode = normalizeRoomCode(input.roomCode ?? input.kodeRuang, false);
  if (!roomCode) {
    roomCode = `TKA-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
  }
  if (roomCode === DEFAULT_ROOM_CODE || roomCode.length < 3) {
    throw new FriendlyApiError(
      'Kode Ruang Penguji minimal 3 karakter dan tidak boleh menggunakan kode UMUM.',
      400,
      false,
      'VALIDATION_400'
    );
  }

  const existing = await resolveExaminerRoomRecord(roomCode, env);
  if (existing) {
    throw new FriendlyApiError(
      `Kode Ruang "${roomCode}" sudah digunakan oleh penguji lain. Gunakan kode lain atau masuk lewat tab Buka Ruang.`,
      409,
      false,
      'VALIDATION_400'
    );
  }

  const pinSalt = crypto.randomBytes(8).toString('hex');
  const stored: TkaExaminerRoomStored = {
    roomCode,
    roomTitle,
    namaPenguji,
    asalSekolah,
    pinSalt,
    pinHash: hashExaminerPin(pinPenguji, pinSalt, env),
    createdAt: new Date(nowMs).toISOString(),
  };

  MEMORY_TKA_ROOMS.set(roomCode, stored);
  await kvSetJson(`tka_room:${roomCode}`, stored).catch(() => {});

  const publicRoom = toPublicRoom(stored);
  const pengujiToken = signTkaExaminerToken(publicRoom, env, nowMs);
  return { room: publicRoom, pengujiToken };
}

export async function loginTkaExaminerRoom(
  input: Record<string, unknown>,
  options: { env?: NodeJS.ProcessEnv; now?: Date | number } = {}
): Promise<{ room: TkaExaminerRoomPublic; pengujiToken: string }> {
  const env = options.env ?? process.env;
  const nowMs =
    options.now instanceof Date
      ? options.now.getTime()
      : typeof options.now === 'number'
        ? options.now
        : Date.now();

  const roomCode = normalizeRoomCode(input.roomCode ?? input.kodeRuang, false);
  const pinPenguji = String(input.pinPenguji ?? '').trim();

  if (!roomCode || !pinPenguji) {
    throw new FriendlyApiError(
      'Kode Ruang Penguji dan PIN Penguji wajib diisi.',
      400,
      false,
      'VALIDATION_400'
    );
  }

  const stored = await resolveExaminerRoomRecord(roomCode, env);
  if (!stored) {
    throw new FriendlyApiError(
      `Ruang Penguji dengan kode "${roomCode}" tidak ditemukan. Buat ruang baru terlebih dahulu jika belum ada.`,
      404,
      false,
      'NOT_FOUND_404'
    );
  }

  const candidateHash = hashExaminerPin(pinPenguji, stored.pinSalt, env);
  if (!safeEqualHex(candidateHash, stored.pinHash)) {
    throw new FriendlyApiError(
      'PIN Penguji tidak sesuai untuk ruang ini.',
      401,
      false,
      'UNAUTHORIZED_401'
    );
  }

  const publicRoom = toPublicRoom(stored);
  const pengujiToken = signTkaExaminerToken(publicRoom, env, nowMs);
  return { room: publicRoom, pengujiToken };
}

export async function getTkaExaminerRoomDashboard(
  authHeader: string,
  options: { env?: NodeJS.ProcessEnv } = {}
): Promise<{
  room: TkaExaminerRoomPublic;
  stats: {
    totalParticipants: number;
    activeCount: number;
    completedCount: number;
    terminatedCount: number;
    averageScore: number;
    totalViolations: number;
  };
  participants: TkaRoomParticipantMonitorEntry[];
}> {
  const env = options.env ?? process.env;
  const claims = verifyTkaExaminerBearer(authHeader, env);
  const roomRecord = await resolveExaminerRoomRecord(claims.roomCode, env);
  const room: TkaExaminerRoomPublic = roomRecord
    ? toPublicRoom(roomRecord)
    : {
        roomCode: claims.roomCode,
        roomTitle: claims.roomTitle,
        namaPenguji: claims.namaPenguji,
        asalSekolah: claims.asalSekolah,
        createdAt: new Date(claims.iat).toISOString(),
      };

  let monitorMap = MEMORY_TKA_ROOM_MONITORS.get(claims.roomCode);
  if (!monitorMap) {
    const fromKv = (await kvGetJson(`tka_room_monitor:${claims.roomCode}`, env).catch(() => null)) as
      | Record<string, TkaRoomParticipantMonitorEntry>
      | null;
    monitorMap = fromKv && typeof fromKv === 'object' ? fromKv : {};
    MEMORY_TKA_ROOM_MONITORS.set(claims.roomCode, monitorMap);
  }

  const participants = Object.values(monitorMap).sort((a, b) =>
    b.lastActivityAt.localeCompare(a.lastActivityAt)
  );

  const activeCount = participants.filter((p) => p.status === 'ACTIVE').length;
  const completedCount = participants.filter((p) => p.status === 'COMPLETED').length;
  const terminatedCount = participants.filter((p) => p.status === 'TERMINATED_VIOLATION').length;
  const finishedWithScore = participants.filter((p) => typeof p.skorAkhir === 'number');
  const averageScore =
    finishedWithScore.length > 0
      ? Math.round(
          finishedWithScore.reduce((sum, p) => sum + (p.skorAkhir ?? 0), 0) /
            finishedWithScore.length
        )
      : 0;
  const totalViolations = participants.reduce((sum, p) => sum + p.violationCount, 0);

  return {
    room,
    stats: {
      totalParticipants: participants.length,
      activeCount,
      completedCount,
      terminatedCount,
      averageScore,
      totalViolations,
    },
    participants,
  };
}

export async function getTkaExaminerParticipantDetail(
  authHeader: string,
  sessionIdRaw: unknown,
  options: { env?: NodeJS.ProcessEnv } = {}
): Promise<TkaExamResultReport & { liveMonitor: TkaRoomParticipantMonitorEntry }> {
  const env = options.env ?? process.env;
  const claims = verifyTkaExaminerBearer(authHeader, env);
  const session = await resolveTkaSessionState(sessionIdRaw, undefined, env);

  if (session.roomCode !== claims.roomCode) {
    throw new FriendlyApiError(
      'Peserta ini tidak berada di dalam Ruang Penguji Anda.',
      403,
      false,
      'UNAUTHORIZED_401'
    );
  }

  const report = compileExamResultReport(session, env);
  return {
    ...report,
    liveMonitor: buildMonitorEntryFromSession(session),
  };
}

export async function terminateTkaParticipantByExaminer(
  authHeader: string,
  input: { sessionId?: unknown; reason?: unknown },
  options: { env?: NodeJS.ProcessEnv; now?: Date | number } = {}
): Promise<TkaRoomParticipantMonitorEntry> {
  const env = options.env ?? process.env;
  const nowIso =
    options.now instanceof Date
      ? options.now.toISOString()
      : typeof options.now === 'number'
        ? new Date(options.now).toISOString()
        : new Date().toISOString();

  const claims = verifyTkaExaminerBearer(authHeader, env);
  const session = await resolveTkaSessionState(input.sessionId, undefined, env);

  if (session.roomCode !== claims.roomCode) {
    throw new FriendlyApiError(
      'Anda hanya dapat menghentikan sesi peserta di dalam Ruang Penguji Anda sendiri.',
      403,
      false,
      'UNAUTHORIZED_401'
    );
  }

  const reason =
    String(input.reason ?? '').trim() ||
    `Ujian dihentikan langsung oleh Penguji (${claims.namaPenguji}) melalui Ruang Penguji.`;

  if (session.status === 'ACTIVE') {
    session.status = 'TERMINATED_VIOLATION';
    session.terminatedByViolation = true;
    session.terminatedByExaminer = true;
    session.terminationReason = reason;
    session.finishedAt = nowIso;
    session.lastActivityAt = nowIso;
    session.violationCount += 1;
    session.violationLogs.push({
      count: session.violationCount,
      type: 'EXAMINER_FORCE_STOP',
      detail: reason,
      timestamp: nowIso,
    });
    await saveTkaSessionState(session, env);
  }

  return buildMonitorEntryFromSession(session);
}
