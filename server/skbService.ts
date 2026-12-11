import crypto from 'node:crypto';
import { GoogleGenAI, ThinkingLevel, Type, type Schema } from '@google/genai';
import { kvGetJson, kvSetJson, verifyAdminMasterBypassToken } from './_qrisShared.js';
import {
  buildSkbKisiKisiWithBidangStudi,
  inferCustomJabatanKisiKisi,
  isGuruFormasi,
  SKB_KISI_KISI_CATALOG,
  type SkbJabatanKisiKisi,
} from '../shared/skbKisiKisi.ts';
import type { OptionLetter } from '../src/data/cpns/types.ts';
import { FriendlyApiError } from '../src/utils/apiClient.ts';
import { cleanAndParseJson, toClientFriendlyError } from '../src/utils/geminiHelpers.ts';
import {
  defaultCpnsDb,
  type CpnsDatabase,
  type CpnsUserRecord,
  type SkbAccessTokenRecord,
  type SkbExamSessionRecord,
  type SkbStoredQuestion,
} from './cpnsDatabase.ts';
import {
  deriveDeterministicSkbAccessToken,
  issueSkbTokenProof,
  issueSkdGraduationJwtToken,
  normalizeSkbTargetSoal,
  sealSkbSessionSnapshot,
  unsealSkbSessionSnapshot,
  verifySkbTokenProof,
  verifySkdGraduationJwtToken,
  type SkdGraduationJwtPayload,
} from './skbToken.ts';

export const SKB_EXAM_DURATION_SECONDS = 90 * 60; // 90 menit (5400 detik)

const SERVER_GEMINI_ENV_KEYS = [
  'GEMINI_API_KEY',
  'GOOGLE_GENERATIVE_AI_API_KEY',
  'GOOGLE_API_KEY',
  'API_KEY',
  'VITE_GEMINI_API_KEY',
  'NEXT_PUBLIC_GEMINI_API_KEY',
] as const;

const PLACEHOLDER_API_KEYS = new Set([
  'MY_GEMINI_API_KEY',
  'YOUR_API_KEY',
  'YOUR_GEMINI_API_KEY',
  'REPLACE_ME',
  'UNDEFINED',
  'NULL',
]);

export function resolveServerGeminiApiKey(env: NodeJS.ProcessEnv = process.env): {
  apiKey: string;
  source: string | null;
} {
  for (const keyName of SERVER_GEMINI_ENV_KEYS) {
    const raw = env[keyName];
    if (typeof raw !== 'string') continue;
    const cleaned = raw
      .trim()
      .replace(/^(['"])(.*)\1$/, '$2')
      .trim();
    if (!cleaned) continue;
    if (PLACEHOLDER_API_KEYS.has(cleaned.toUpperCase())) continue;
    return { apiKey: cleaned, source: keyName };
  }
  return { apiKey: '', source: null };
}

export function getSkbServerStatus(env: NodeJS.ProcessEnv = process.env): {
  geminiConfigured: boolean;
  provider: 'server';
  checkedVars: readonly string[];
  activeEnvSource: string | null;
} {
  const resolved = resolveServerGeminiApiKey(env);
  return {
    geminiConfigured: Boolean(resolved.apiKey),
    provider: 'server',
    checkedVars: SERVER_GEMINI_ENV_KEYS,
    activeEnvSource: resolved.source,
  };
}

export interface SkbQuestionGeneratorContext {
  namaPeserta: string;
  jabatan: string;
  jenjang: string;
  bidangStudi?: string;
  kisiKisi: SkbJabatanKisiKisi;
  targetSoal: 80 | 100;
  nomorSoal: number;
  segmen: 'KEMAMPUAN_UMUM' | 'KEMAMPUAN_KHUSUS';
  targetTipeHots: 'LITERASI' | 'NUMERASI';
  adaptiveLevel: number;
  lastResult: 'BENAR' | 'SALAH' | null;
  lastTopik: string | null;
  riwayatTopik: string[];
}

export interface GeneratedSkbQuestionRaw {
  nomor_soal: number;
  tipe_hots: 'LITERASI' | 'NUMERASI';
  pertanyaan: string;
  opsi: {
    A: string;
    B: string;
    C: string;
    D: string;
    E: string;
  };
  kunci_jawaban: OptionLetter;
  pembahasan: string;
  ringkasan_topik: string;
}

export type SkbQuestionGeneratorFn = (
  ctx: SkbQuestionGeneratorContext,
  env?: NodeJS.ProcessEnv
) => Promise<GeneratedSkbQuestionRaw>;

export interface ClientSkbQuestion {
  nomor_soal: number;
  segmen: 'KEMAMPUAN_UMUM' | 'KEMAMPUAN_KHUSUS';
  tipe_hots: 'LITERASI' | 'NUMERASI';
  adaptive_level: number;
  pertanyaan: string;
  opsi: {
    A: string;
    B: string;
    C: string;
    D: string;
    E: string;
  };
}

export interface SkbReviewItem {
  nomor_soal: number;
  segmen: 'KEMAMPUAN_UMUM' | 'KEMAMPUAN_KHUSUS';
  tipe_hots: 'LITERASI' | 'NUMERASI';
  adaptive_level: number;
  pertanyaan: string;
  opsi: {
    A: string;
    B: string;
    C: string;
    D: string;
    E: string;
  };
  userAnswer: OptionLetter | null;
  kunci_jawaban: OptionLetter;
  isCorrect: boolean;
  pembahasan: string;
  ringkasan_topik: string;
}

export interface SkbResultSummary {
  sessionId: string;
  mode: 'TOKEN_SKD' | 'DEMO' | 'ADMIN_BYPASS';
  status?: 'ACTIVE' | 'COMPLETED' | 'TERMINATED_VIOLATION';
  violationCount?: number;
  terminatedByViolation?: boolean;
  terminationReason?: string;
  isAdminBypass?: boolean;
  persistedToDatabase?: boolean;
  namaPeserta: string;
  jabatan: string;
  jenjang?: string;
  bidangStudi?: string;
  referensiMenpan: string;
  targetSoal: 80 | 100;
  generatedCount: number;
  answeredCount: number;
  correctCount: number;
  wrongCount: number;
  unansweredCount: number;
  skorSkala500: number;
  akurasiGeneratedPersen: number;
  literasiTotal: number;
  literasiCorrect: number;
  numerasiTotal: number;
  numerasiCorrect: number;
  umumTotal: number;
  umumCorrect: number;
  khususTotal: number;
  khususCorrect: number;
  startedAt: string;
  finishedAt: string;
  reviewItems: SkbReviewItem[];
}

const VALID_OPTIONS: readonly OptionLetter[] = ['A', 'B', 'C', 'D', 'E'];

const skbQuestionSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    nomor_soal: { type: Type.INTEGER },
    tipe_hots: { type: Type.STRING, enum: ['LITERASI', 'NUMERASI'] },
    pertanyaan: { type: Type.STRING },
    opsi: {
      type: Type.OBJECT,
      properties: {
        A: { type: Type.STRING },
        B: { type: Type.STRING },
        C: { type: Type.STRING },
        D: { type: Type.STRING },
        E: { type: Type.STRING },
      },
      required: ['A', 'B', 'C', 'D', 'E'],
    },
    kunci_jawaban: { type: Type.STRING, enum: ['A', 'B', 'C', 'D', 'E'] },
    pembahasan: { type: Type.STRING },
    ringkasan_topik: { type: Type.STRING },
  },
  required: [
    'nomor_soal',
    'tipe_hots',
    'pertanyaan',
    'opsi',
    'kunci_jawaban',
    'pembahasan',
    'ringkasan_topik',
  ],
};

function sanitizeOptionLetter(raw: unknown): OptionLetter {
  const upper = String(raw ?? '').trim().toUpperCase();
  if ((VALID_OPTIONS as readonly string[]).includes(upper)) {
    return upper as OptionLetter;
  }
  return 'A';
}

function getUmumCutoff(targetSoal: 80 | 100): number {
  return targetSoal === 80 ? 24 : 30;
}

export function determineSkbSegmen(
  nomorSoal: number,
  targetSoal: 80 | 100
): 'KEMAMPUAN_UMUM' | 'KEMAMPUAN_KHUSUS' {
  return nomorSoal <= getUmumCutoff(targetSoal) ? 'KEMAMPUAN_UMUM' : 'KEMAMPUAN_KHUSUS';
}

export function determineNextTipeHots(
  existingQuestions: Array<{ tipe_hots: 'LITERASI' | 'NUMERASI' }>
): 'LITERASI' | 'NUMERASI' {
  if (existingQuestions.length === 0) return 'LITERASI';
  const prev = existingQuestions[existingQuestions.length - 1];
  return prev.tipe_hots === 'LITERASI' ? 'NUMERASI' : 'LITERASI';
}

export function buildSkbPrompt(ctx: SkbQuestionGeneratorContext): string {
  const levelDescriptions: Record<number, string> = {
    1: 'Level 1 (C4 Dasar-Menengah): Analisis kasus operasional/regulasi standar dengan pengecoh yang menguji pemahaman prinsip fundamental.',
    2: 'Level 2 (C4–C5 Analitik): Studi kasus multi-variabel dengan 2–3 kondisi yang harus disintesis sebelum memilih tindakan paling tepat.',
    3: 'Level 3 (C5 Evaluatif): Evaluasi konflik regulasi/data kuantitatif/pedagogis kompleks atau dilema pengambilan keputusan strategis dengan pengecoh sangat mirip.',
    4: 'Level 4 (C6 Puncak HOTS BKN): Perancangan solusi/kebijakan/pembelajaran/kalkulasi berantai tingkat lanjut dengan anomali data dan pengecualian regulasi terbaru.',
  };

  const guru = isGuruFormasi(ctx.jabatan);
  const bidangLabel = ctx.bidangStudi || ctx.kisiKisi.bidangStudi || ctx.jabatan;

  const jenjangDepthRule = guru
    ? `Kalibrasi Jenjang Pendidikan Guru (${ctx.kisiKisi.jenjang}): Sesuaikan tingkat perkembangan kognitif siswa, Capaian Pembelajaran (CP) Kurikulum Merdeka (Permendikbudristek No. 12 Tahun 2024), dan kompleksitas materi bidang studi "${bidangLabel}" khusus untuk jenjang ${ctx.kisiKisi.jenjang}.`
    : ctx.kisiKisi.jenjang === 'Pemula' ||
        ctx.kisiKisi.jenjang === 'Terampil' ||
        ctx.kisiKisi.jenjang === 'Mahir' ||
        ctx.kisiKisi.jenjang === 'Penyelia'
      ? `Kalibrasi Jenjang ${ctx.kisiKisi.jenjang} (Keterampilan): Fokus pada penerapan teknis lapangan, kepatuhan SOP operasional, penanganan kasus harian, serta perhitungan praktis teknis pada spesialisasi "${bidangLabel}".`
      : `Kalibrasi Jenjang ${ctx.kisiKisi.jenjang} (Keahlian): Fokus pada analisis kebijakan, penalaran konseptual/teoritis mendalam, evaluasi dampak lintas unit, dan pengambilan keputusan strategis pada spesialisasi "${bidangLabel}".`;

  const adaptiveInstruction =
    ctx.lastResult === 'BENAR'
      ? `PESERTA MENJAWAB BENAR SOAL SEBELUMNYA. Naikkan ketajaman kognitif ke ${levelDescriptions[ctx.adaptiveLevel]} dan WAJIB memilih sub-topik BARU yang belum ada di riwayat_topik.`
      : ctx.lastResult === 'SALAH'
        ? `PESERTA MENJAWAB SALAH pada topik "${ctx.lastTopik || 'sebelumnya'}". Turunkan/pertahankan ke ${levelDescriptions[ctx.adaptiveLevel]}. WAJIB uji ulang konsep fundamental yang sama atau serumpun menggunakan SKENARIO, ANGKA, dan KONTEKS YANG SEPENUHNYA BERBEDA (dilarang menyalin redaksi soal sebelumnya).`
        : `Ini adalah SOAL PERTAMA (${levelDescriptions[ctx.adaptiveLevel]}). Buka ujian dengan skenario otentik standar CAT BKN.`;

  const umumCutoff = getUmumCutoff(ctx.targetSoal);
  const segmenLabel =
    ctx.segmen === 'KEMAMPUAN_UMUM'
      ? guru
        ? `KOMPETENSI PEDAGOGIK / KEMAMPUAN UMUM — Porsi Resmi 30% (Nomor 1–${umumCutoff} dari ${ctx.targetSoal} soal). Fokus materi: ${ctx.kisiKisi.kemampuanUmum.join('; ')}.`
        : `KEMAMPUAN UMUM — Porsi Resmi 30% (Nomor 1–${umumCutoff} dari ${ctx.targetSoal} soal). Fokus materi: ${ctx.kisiKisi.kemampuanUmum.join('; ')}.`
      : guru
        ? `KOMPETENSI PROFESIONAL SPESIFIK BIDANG STUDI "${bidangLabel}" (${ctx.kisiKisi.jenjang}) — Porsi Resmi 70% (Nomor ${umumCutoff + 1}–${ctx.targetSoal} dari ${ctx.targetSoal} soal). Fokus penguasaan materi profesional wajib: ${ctx.kisiKisi.kemampuanKhusus.join('; ')}.`
        : `KEMAMPUAN KHUSUS / PROFESIONAL SPESIFIK "${bidangLabel}" — Porsi Resmi 70% (Nomor ${umumCutoff + 1}–${ctx.targetSoal} dari ${ctx.targetSoal} soal). Fokus kompetensi inti: ${ctx.kisiKisi.kemampuanKhusus.join('; ')}.`;

  const specialDomainRules: string[] = [];
  if (guru && bidangLabel.toLowerCase().includes('pgsd')) {
    const pgsdSubjects = ['Bahasa Indonesia SD', 'Matematika SD', 'IPA SD', 'IPS SD', 'PPKn SD'];
    const rotatingSubject = pgsdSubjects[(ctx.nomorSoal - 1) % pgsdSubjects.length];
    if (ctx.segmen === 'KEMAMPUAN_KHUSUS') {
      specialDomainRules.push(
        `- ATURAN PGSD LINTAS 5 MAPEL: Untuk nomor ${ctx.nomorSoal} ini pada segmen Profesional PGSD, prioritaskan kajian mendalam mata pelajaran "${rotatingSubject}" tingkat SD (atau integrasi HOTS lintas mapel SD agar kelima mapel B. Indonesia, Matematika, IPA, IPS, PPKn teruji merata).`
      );
    }
  }
  if (ctx.kisiKisi.requiresEnglishKhusus && ctx.segmen === 'KEMAMPUAN_KHUSUS') {
    specialDomainRules.push(
      `- ATURAN BAHASA KHUSUS BIDANG STUDI BAHASA INGGRIS: Untuk segmen Kompetensi Profesional (KEMAMPUAN_KHUSUS) ini, "pertanyaan" dan seluruh 5 "opsi" (A–E) WAJIB ditulis dalam Bahasa Inggris akademik/pedagogis standar yang sesuai jenjang ${ctx.kisiKisi.jenjang}. Sementara field "pembahasan" dijelaskan secara komprehensif dalam Bahasa Indonesia yang jelas.`
    );
  }

  const tipeInstruction =
    ctx.targetTipeHots === 'LITERASI'
      ? `TIPE HOTS WAJIB: LITERASI. Buat studi kasus / vignette naratif nyata (3–6 kalimat kaya konteks sesuai "${bidangLabel}" jenjang ${ctx.kisiKisi.jenjang}) di mana peserta harus menganalisis dan mengambil keputusan paling tepat sesuai teori/kurikulum/regulasi yang berlaku.`
      : `TIPE HOTS WAJIB: NUMERASI. Buat studi kasus berbasis tabel/data angka/skor asesmen/persentase/anggaran/jadwal/rasio/dosis/kinerja sesuai bidang "${bidangLabel}" (proporsi hitungan rumpun ini ~${ctx.kisiKisi.proporsiHitunganPersen}%) yang membutuhkan minimal 2 langkah perhitungan logis-analitik (bukan hafalan rumus tunggal). Pastikan angka konsisten 100% dengan satu jawaban benar eksak di opsi.`;

  const topicHistoryText =
    ctx.riwayatTopik.length > 0
      ? ctx.riwayatTopik.slice(-30).map((t, idx) => `${idx + 1}. ${t}`).join('\n')
      : '(Belum ada — ini soal pertama)';

  return [
    'Anda adalah Panitia Seleksi Nasional (Panselnas) BKN Pembuat Soal Resmi SKB CPNS berbasis CAT.',
    'Tugas Anda: hasilkan TEPAT 1 (SATU) butir soal SKB HOTS (C4–C6) berkualitas tinggi dalam format JSON terstruktur.',
    '',
    '=== PROFIL PESERTA & KISI-KISI MENPANRB (30% UMUM/PEDAGOGIK + 70% KHUSUS/PROFESIONAL) ===',
    `Referensi Resmi: ${ctx.kisiKisi.referensiMenpan}`,
    `Jabatan Dilamar: ${ctx.jabatan} (${ctx.kisiKisi.rumpun})`,
    `Jenjang: ${ctx.kisiKisi.jenjang}`,
    `Bidang Studi / Spesialisasi: ${bidangLabel}`,
    jenjangDepthRule,
    `Nomor Soal: ${ctx.nomorSoal} dari ${ctx.targetSoal}`,
    `Segmen Soal: ${segmenLabel}`,
    ...specialDomainRules,
    '',
    '=== ATURAN REGULASI TERBARU (WAJIB DIPATUHI) ===',
    ...ctx.kisiKisi.regulasiTerbaruOverride.map((r) => `- ${r}`),
    '- Jelaskan dasar regulasi/konsep keilmuan aktif tersebut secara eksplisit di field "pembahasan".',
    '',
    '=== ARAHAN ADAPTIF & TIPE HOTS ===',
    adaptiveInstruction,
    tipeInstruction,
    '',
    '=== ANTI-PENGULANGAN TOPIK (DILARANG MENGULANG TOPIK/SKENARIO INI) ===',
    topicHistoryText,
    '',
    '=== STANDAR MUTU BUTIR SOAL CAT BKN ===',
    ctx.kisiKisi.requiresEnglishKhusus && ctx.segmen === 'KEMAMPUAN_KHUSUS'
      ? '1. Gunakan Bahasa Inggris akademik yang gramatikal dan autentik untuk pertanyaan serta opsi A–E, dan Bahasa Indonesia baku PUEBI untuk pembahasan.'
      : '1. Gunakan Bahasa Indonesia baku PUEBI/EYD V, netral, profesional, bebas ambiguitas.',
    '2. Semua 5 opsi (A, B, C, D, E) harus homogen panjangnya, logis sebagai pengecoh (distractor berkualitas), tanpa opsi "Semua benar/salah".',
    '3. Pastikan "kunci_jawaban" konsisten 100% dengan analisis hitungan/hukum/keilmuan di "pembahasan".',
    '4. "ringkasan_topik" ditulis singkat padat (maksimal 10 kata) sebagai penanda topik unik agar tidak terulang di nomor berikutnya.',
    '5. Kembalikan HANYA JSON sesuai schema tanpa teks di luar JSON.',
  ].join('\n');
}

function normalizeGeneratedQuestion(
  raw: Record<string, unknown>,
  ctx: SkbQuestionGeneratorContext
): GeneratedSkbQuestionRaw {
  const opsiRaw = (raw.opsi && typeof raw.opsi === 'object' ? raw.opsi : {}) as Record<
    string,
    unknown
  >;
  const pertanyaan = String(raw.pertanyaan ?? '').trim();
  const pembahasan = String(raw.pembahasan ?? '').trim();
  const ringkasanTopik = String(raw.ringkasan_topik ?? '').trim() || `Subtopik SKB #${ctx.nomorSoal}`;

  const A = String(opsiRaw.A ?? raw.opsi_a ?? '').trim();
  const B = String(opsiRaw.B ?? raw.opsi_b ?? '').trim();
  const C = String(opsiRaw.C ?? raw.opsi_c ?? '').trim();
  const D = String(opsiRaw.D ?? raw.opsi_d ?? '').trim();
  const E = String(opsiRaw.E ?? raw.opsi_e ?? '').trim();

  if (!pertanyaan || !A || !B || !C || !D || !E || !pembahasan) {
    throw new FriendlyApiError(
      'Respons Gemini API belum memuat komponen soal & opsi A–E secara lengkap.',
      502,
      true,
      'JSON_PARSE_ERROR'
    );
  }

  return {
    nomor_soal: ctx.nomorSoal,
    tipe_hots: ctx.targetTipeHots,
    pertanyaan,
    opsi: { A, B, C, D, E },
    kunci_jawaban: sanitizeOptionLetter(raw.kunci_jawaban),
    pembahasan,
    ringkasan_topik: ringkasanTopik.slice(0, 140),
  };
}

export async function generateSingleSkbQuestionWithGemini(
  ctx: SkbQuestionGeneratorContext,
  env: NodeJS.ProcessEnv = process.env
): Promise<GeneratedSkbQuestionRaw> {
  const { apiKey } = resolveServerGeminiApiKey(env);
  if (!apiKey) {
    throw new FriendlyApiError(
      'GEMINI_API_KEY belum dikonfigurasi di server. Atur variabel lingkungan GEMINI_API_KEY pada AI Studio / Vercel lalu redeploy untuk mengaktifkan pembuat soal SKB adaptif.',
      500,
      false,
      'API_KEY_EMPTY'
    );
  }

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });

  const prompt = buildSkbPrompt(ctx);
  const modelAttempts: Array<{ model: string; thinkingLevel?: ThinkingLevel }> = [
    { model: 'gemini-4-hydrogen', thinkingLevel: ThinkingLevel.LOW },
    { model: 'gemini-3.1-flash-lite', thinkingLevel: ThinkingLevel.MINIMAL },
    { model: 'gemini-3-flash-preview' },
    { model: 'gemini-2.5-flash' },
  ];

  let lastError: unknown = null;

  for (const attempt of modelAttempts) {
    try {
      const response = await ai.models.generateContent({
        model: attempt.model,
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: skbQuestionSchema,
          ...(attempt.thinkingLevel ? { thinkingConfig: { thinkingLevel: attempt.thinkingLevel } } : {}),
          maxOutputTokens: 2048,
        },
      });

      const rawText = response.text?.trim() || '';
      if (!rawText) {
        throw new Error('Empty response text from Gemini');
      }

      const parsed = cleanAndParseJson<Record<string, unknown>>(rawText);
      return normalizeGeneratedQuestion(parsed, ctx);
    } catch (err) {
      lastError = err;
      const friendly = toClientFriendlyError(err);
      // Do not fall back on auth errors (invalid key)
      if (friendly.errorType === 'API_KEY_EMPTY' || friendly.errorType === 'API_KEY_INVALID') {
        throw friendly;
      }
    }
  }

  throw toClientFriendlyError(lastError);
}

function toClientQuestion(q: SkbStoredQuestion): ClientSkbQuestion {
  return {
    nomor_soal: q.nomor_soal,
    segmen: q.segmen,
    tipe_hots: q.tipe_hots,
    adaptive_level: q.adaptive_level,
    pertanyaan: q.pertanyaan,
    opsi: { ...q.opsi },
  };
}

export function listSkbKisiKisiCatalog(): SkbJabatanKisiKisi[] {
  return SKB_KISI_KISI_CATALOG;
}

export async function issueSkdGraduationTokenForUser(
  user: CpnsUserRecord,
  input: {
    sessionId?: unknown;
    jabatan?: unknown;
    jenjang?: unknown;
    bidangStudi?: unknown;
    targetSoal?: unknown;
  },
  db: CpnsDatabase = defaultCpnsDb,
  env: NodeJS.ProcessEnv = process.env
): Promise<{
  token: string;
  skbToken: string;
  skbTokenProof: string;
  jwtToken: string;
  payload: SkdGraduationJwtPayload;
  kisiKisi: SkbJabatanKisiKisi;
}> {
  const sessionId = String(input.sessionId ?? '').trim();
  const session = sessionId ? db.getExamSession(sessionId) : null;

  if (!session || session.userId !== user.userId) {
    throw new FriendlyApiError(
      'Sesi hasil ujian SKD tidak ditemukan atau bukan milik akun ini.',
      404,
      false,
      'NOT_FOUND_404'
    );
  }

  if (!session.resultSummary) {
    throw new FriendlyApiError(
      'Sesi ujian SKD belum diselesaikan. Tekan tombol Selesai SKD terlebih dahulu.',
      400,
      false,
      'VALIDATION_400'
    );
  }

  const jabatan =
    String(input.jabatan ?? '').trim() ||
    user.jabatan?.trim() ||
    'Analis Kebijakan Ahli Pertama';
  const targetSoal = normalizeSkbTargetSoal(input.targetSoal ?? 100);
  const kisiKisi = buildSkbKisiKisiWithBidangStudi({
    jabatan,
    jenjang: String(input.jenjang ?? user.jenjang ?? '').trim() || undefined,
    bidangStudi: String(input.bidangStudi ?? '').trim() || undefined,
  });

  // Persist selected jabatan/jenjang on user profile cleanly
  db.saveUser({
    ...user,
    jabatan: kisiKisi.namaJabatan,
    jenjang: kisiKisi.jenjang,
  });

  const skbToken = deriveDeterministicSkbAccessToken(
    {
      userId: user.userId,
      skdSessionId: session.sessionId,
      jabatan: kisiKisi.namaJabatan,
      jenjang: kisiKisi.jenjang,
    },
    env
  );
  const issuedAt = new Date().toISOString();
  const tokenRecord: SkbAccessTokenRecord = {
    skbToken,
    userId: user.userId,
    namaPeserta: user.namaLengkap,
    jabatan: kisiKisi.namaJabatan,
    jenjang: kisiKisi.jenjang,
    bidangStudi: kisiKisi.bidangStudi,
    targetSoal,
    skdSessionId: session.sessionId,
    passedAll: Boolean(session.resultSummary.passedAll),
    issuedAt,
  };
  db.saveSkbAccessToken(tokenRecord);
  await kvSetJson(`skb_tok:${skbToken}`, tokenRecord);

  const skbTokenProof = issueSkbTokenProof(tokenRecord, env);

  const cats = session.resultSummary.categories;
  const twk = cats.find((c) => c.category === 'TWK')?.rawScore ?? 0;
  const tiu = cats.find((c) => c.category === 'TIU')?.rawScore ?? 0;
  const tkp = cats.find((c) => c.category === 'TKP')?.rawScore ?? 0;

  const jwtToken = issueSkdGraduationJwtToken(
    {
      namaPeserta: user.namaLengkap,
      jabatan: kisiKisi.namaJabatan,
      targetSoal,
      userId: user.userId,
      skdSessionId: session.sessionId,
      scores: { twk, tiu, tkp, total: session.resultSummary.totalScore },
    },
    env
  );

  const payload = verifySkdGraduationJwtToken(jwtToken, env);
  return {
    token: skbToken,
    skbToken,
    skbTokenProof,
    jwtToken,
    payload,
    kisiKisi,
  };
}

function resolveSyncSkbTokenRecord(
  rawToken: unknown,
  env: NodeJS.ProcessEnv = process.env,
  options: {
    db?: CpnsDatabase;
    skbTokenProof?: unknown;
    jabatan?: unknown;
    jenjang?: unknown;
    bidangStudi?: unknown;
    namaPeserta?: unknown;
    targetSoal?: unknown;
  } = {}
): {
  valid: true;
  normalizedToken: string;
  namaPeserta: string;
  jabatan: string;
  jenjang: string;
  bidangStudi?: string;
  targetSoal: 80 | 100;
  payload: SkdGraduationJwtPayload;
  kisiKisi: SkbJabatanKisiKisi;
} | null {
  const db = options.db ?? defaultCpnsDb;
  const rawTrimmed = String(rawToken ?? '').trim();
  const normalized = rawTrimmed.toUpperCase();

  if (!normalized) {
    throw new FriendlyApiError(
      'Masukkan Token SKB terlebih dahulu.',
      400,
      false,
      'VALIDATION_400'
    );
  }

  // 1. Check signed JWT (if user provided 3 dot-separated segments)
  if (/^eyj[a-z0-9_-]+\.[a-z0-9_-]+\.[a-z0-9_-]+$/i.test(rawTrimmed)) {
    const jwtPayload = verifySkdGraduationJwtToken(rawTrimmed, env);
    const kisiKisi = buildSkbKisiKisiWithBidangStudi({
      jabatan: jwtPayload.jabatan,
      jenjang: String(options.jenjang ?? '').trim() || undefined,
      bidangStudi: String(options.bidangStudi ?? '').trim() || undefined,
    });
    return {
      valid: true,
      normalizedToken: rawTrimmed,
      namaPeserta: jwtPayload.nama_peserta,
      jabatan: kisiKisi.namaJabatan,
      jenjang: kisiKisi.jenjang,
      bidangStudi: kisiKisi.bidangStudi,
      targetSoal: jwtPayload.target_soal,
      payload: jwtPayload,
      kisiKisi,
    };
  }

  // 2. Check SKB-XXXX-YYYY in DB or sealed stateless proof
  const dbSkb = db.getSkbAccessToken(normalized);
  if (dbSkb) {
    const kisiKisi = buildSkbKisiKisiWithBidangStudi({
      jabatan: dbSkb.jabatan,
      jenjang: String(options.jenjang ?? dbSkb.jenjang ?? '').trim() || dbSkb.jenjang,
      bidangStudi: String(options.bidangStudi ?? dbSkb.bidangStudi ?? '').trim() || undefined,
    });
    return {
      valid: true,
      normalizedToken: normalized,
      namaPeserta: dbSkb.namaPeserta,
      jabatan: kisiKisi.namaJabatan,
      jenjang: kisiKisi.jenjang,
      bidangStudi: kisiKisi.bidangStudi,
      targetSoal: dbSkb.targetSoal,
      payload: {
        typ: 'SKD_GRAD_SKB_V1',
        nama_peserta: dbSkb.namaPeserta,
        jabatan: kisiKisi.namaJabatan,
        target_soal: dbSkb.targetSoal,
        userId: dbSkb.userId,
        skdSessionId: dbSkb.skdSessionId,
        iat: Math.floor(Date.now() / 1000),
        exp: Math.floor(Date.now() / 1000) + 30 * 24 * 3600,
      },
      kisiKisi,
    };
  }

  const proofPayload = verifySkbTokenProof(normalized, options.skbTokenProof, env);
  if (proofPayload) {
    const kisiKisi = buildSkbKisiKisiWithBidangStudi({
      jabatan: proofPayload.jabatan,
      jenjang: String(options.jenjang ?? proofPayload.jenjang ?? '').trim() || proofPayload.jenjang,
      bidangStudi: String(options.bidangStudi ?? '').trim() || undefined,
    });
    return {
      valid: true,
      normalizedToken: normalized,
      namaPeserta: proofPayload.namaPeserta,
      jabatan: kisiKisi.namaJabatan,
      jenjang: kisiKisi.jenjang,
      bidangStudi: kisiKisi.bidangStudi,
      targetSoal: proofPayload.targetSoal,
      payload: {
        typ: 'SKD_GRAD_SKB_V1',
        nama_peserta: proofPayload.namaPeserta,
        jabatan: kisiKisi.namaJabatan,
        target_soal: proofPayload.targetSoal,
        userId: proofPayload.userId,
        skdSessionId: proofPayload.skdSessionId,
        iat: Math.floor(Date.now() / 1000),
        exp: Math.floor(Date.now() / 1000) + 30 * 24 * 3600,
      },
      kisiKisi,
    };
  }

  // 3. Also accept active paid CPNS2026-* or SIPADU-* / Admin instant token when paired with saved jabatan
  const cpnsTx = db.getTransactionByToken(normalized);
  if (cpnsTx && cpnsTx.status === 'PAID') {
    const user = db.getUserById(cpnsTx.userId);
    const jabatan =
      String(options.jabatan ?? '').trim() ||
      user?.jabatan?.trim() ||
      'Analis Kebijakan Ahli Pertama';
    const kisiKisi = buildSkbKisiKisiWithBidangStudi({
      jabatan,
      jenjang: String(options.jenjang ?? user?.jenjang ?? '').trim() || undefined,
      bidangStudi: String(options.bidangStudi ?? '').trim() || undefined,
    });
    const namaPeserta =
      String(options.namaPeserta ?? '').trim() || user?.namaLengkap || 'Peserta SKB';
    const targetSoal = normalizeSkbTargetSoal(options.targetSoal ?? 100);
    return {
      valid: true,
      normalizedToken: normalized,
      namaPeserta,
      jabatan: kisiKisi.namaJabatan,
      jenjang: kisiKisi.jenjang,
      bidangStudi: kisiKisi.bidangStudi,
      targetSoal,
      payload: {
        typ: 'SKD_GRAD_SKB_V1',
        nama_peserta: namaPeserta,
        jabatan: kisiKisi.namaJabatan,
        target_soal: targetSoal,
        userId: cpnsTx.userId,
        iat: Math.floor(Date.now() / 1000),
        exp: Math.floor(Date.now() / 1000) + 30 * 24 * 3600,
      },
      kisiKisi,
    };
  }

  const adminToken = db.getSipaduAdminToken(normalized);
  if (adminToken && adminToken.status !== 'REVOKED') {
    const jabatan =
      String(options.jabatan ?? '').trim() || 'Analis Kebijakan Ahli Pertama';
    const kisiKisi = buildSkbKisiKisiWithBidangStudi({
      jabatan,
      jenjang: String(options.jenjang ?? '').trim() || undefined,
      bidangStudi: String(options.bidangStudi ?? '').trim() || undefined,
    });
    const namaPeserta =
      String(options.namaPeserta ?? '').trim() || adminToken.targetName || 'Peserta SKB';
    const targetSoal = normalizeSkbTargetSoal(options.targetSoal ?? 100);
    return {
      valid: true,
      normalizedToken: normalized,
      namaPeserta,
      jabatan: kisiKisi.namaJabatan,
      jenjang: kisiKisi.jenjang,
      bidangStudi: kisiKisi.bidangStudi,
      targetSoal,
      payload: {
        typ: 'SKD_GRAD_SKB_V1',
        nama_peserta: namaPeserta,
        jabatan: kisiKisi.namaJabatan,
        target_soal: targetSoal,
        iat: Math.floor(Date.now() / 1000),
        exp: Math.floor(Date.now() / 1000) + 30 * 24 * 3600,
      },
      kisiKisi,
    };
  }

  return null;
}

export function verifySkbEntryToken(
  rawToken: unknown,
  env: NodeJS.ProcessEnv = process.env,
  options: {
    db?: CpnsDatabase;
    skbTokenProof?: unknown;
    jabatan?: unknown;
    jenjang?: unknown;
    bidangStudi?: unknown;
    namaPeserta?: unknown;
    targetSoal?: unknown;
  } = {}
): {
  valid: true;
  normalizedToken: string;
  payload: SkdGraduationJwtPayload;
  kisiKisi: SkbJabatanKisiKisi;
} {
  const resolved = resolveSyncSkbTokenRecord(rawToken, env, options);
  if (resolved) {
    return {
      valid: true,
      normalizedToken: resolved.normalizedToken,
      payload: resolved.payload,
      kisiKisi: resolved.kisiKisi,
    };
  }

  throw new FriendlyApiError(
    'Token SKB tidak valid atau tidak terdaftar. Pastikan Anda menyalin Token SKB dari hasil SKD tanpa kesalahan.',
    401,
    false,
    'AUTH_401'
  );
}

export async function verifySkbEntryTokenAsync(
  rawToken: unknown,
  env: NodeJS.ProcessEnv = process.env,
  options: {
    db?: CpnsDatabase;
    skbTokenProof?: unknown;
    jabatan?: unknown;
    jenjang?: unknown;
    bidangStudi?: unknown;
    namaPeserta?: unknown;
    targetSoal?: unknown;
  } = {}
): Promise<{
  valid: true;
  normalizedToken: string;
  namaPeserta: string;
  jabatan: string;
  jenjang: string;
  bidangStudi?: string;
  targetSoal: 80 | 100;
  payload: SkdGraduationJwtPayload;
  kisiKisi: SkbJabatanKisiKisi;
}> {
  const db = options.db ?? defaultCpnsDb;
  const syncResolved = resolveSyncSkbTokenRecord(rawToken, env, options);
  if (syncResolved) {
    return syncResolved;
  }

  const normalized = String(rawToken ?? '').trim().toUpperCase();
  const kvRecord = (await kvGetJson(`skb_tok:${normalized}`)) as SkbAccessTokenRecord | null;
  if (kvRecord && kvRecord.skbToken) {
    db.saveSkbAccessToken(kvRecord);
    const kisiKisi = buildSkbKisiKisiWithBidangStudi({
      jabatan: kvRecord.jabatan,
      jenjang: String(options.jenjang ?? kvRecord.jenjang ?? '').trim() || kvRecord.jenjang,
      bidangStudi: String(options.bidangStudi ?? kvRecord.bidangStudi ?? '').trim() || undefined,
    });
    return {
      valid: true,
      normalizedToken: normalized,
      namaPeserta: kvRecord.namaPeserta,
      jabatan: kisiKisi.namaJabatan,
      jenjang: kisiKisi.jenjang,
      bidangStudi: kisiKisi.bidangStudi,
      targetSoal: kvRecord.targetSoal,
      payload: {
        typ: 'SKD_GRAD_SKB_V1',
        nama_peserta: kvRecord.namaPeserta,
        jabatan: kisiKisi.namaJabatan,
        target_soal: kvRecord.targetSoal,
        userId: kvRecord.userId,
        skdSessionId: kvRecord.skdSessionId,
        iat: Math.floor(Date.now() / 1000),
        exp: Math.floor(Date.now() / 1000) + 30 * 24 * 3600,
      },
      kisiKisi,
    };
  }

  throw new FriendlyApiError(
    'Token SKB tidak valid atau tidak terdaftar. Pastikan Anda menyalin Token SKB dari hasil SKD tanpa kesalahan.',
    401,
    false,
    'AUTH_401'
  );
}

export async function startSkbExamSession(
  input: {
    mode?: unknown;
    token?: unknown;
    skbTokenProof?: unknown;
    namaPeserta?: unknown;
    jabatan?: unknown;
    jenjang?: unknown;
    bidangStudi?: unknown;
    targetSoal?: unknown;
  },
  options: {
    db?: CpnsDatabase;
    env?: NodeJS.ProcessEnv;
    generatorFn?: SkbQuestionGeneratorFn;
    adminBypassHeader?: unknown;
  } = {}
): Promise<{
  sessionId: string;
  snapshotToken: string;
  mode: 'TOKEN_SKD' | 'DEMO' | 'ADMIN_BYPASS';
  isAdminBypass: boolean;
  namaPeserta: string;
  jabatan: string;
  jenjang: string;
  bidangStudi?: string;
  kisiKisi: SkbJabatanKisiKisi;
  targetSoal: 80 | 100;
  durationSeconds: number;
  startedAt: string;
  expiresAt: string;
  adaptiveLevel: number;
  currentQuestion: ClientSkbQuestion;
}> {
  const db = options.db ?? defaultCpnsDb;
  const env = options.env ?? process.env;
  const generatorFn = options.generatorFn ?? generateSingleSkbQuestionWithGemini;

  const modeRaw = String(input.mode ?? '').trim().toUpperCase();
  const normalizedToken = String(input.token ?? '').trim().toUpperCase();
  const verifiedAdminBypass = options.adminBypassHeader
    ? verifyAdminMasterBypassToken(options.adminBypassHeader, env)
    : null;

  const wantsAdminBypass =
    modeRaw === 'ADMIN_BYPASS' ||
    (Boolean(verifiedAdminBypass) && !normalizedToken && modeRaw !== 'DEMO');

  const resolvedMode: 'TOKEN_SKD' | 'DEMO' | 'ADMIN_BYPASS' = wantsAdminBypass
    ? 'ADMIN_BYPASS'
    : modeRaw === 'DEMO'
      ? 'DEMO'
      : 'TOKEN_SKD';

  let namaPeserta: string;
  let jabatan: string;
  let jenjang: string;
  let bidangStudi: string | undefined;
  let targetSoal: 80 | 100;
  let kisiKisi: SkbJabatanKisiKisi;

  if (resolvedMode === 'ADMIN_BYPASS') {
    if (!verifiedAdminBypass) {
      throw new FriendlyApiError(
        'Akses Mode Rahasia Admin ditolak: token sesi Ruang Admin tidak valid atau telah kedaluwarsa.',
        401,
        false,
        'AUTH_401'
      );
    }
    namaPeserta = String(input.namaPeserta ?? '').trim() || 'Admin Pratinjau SIPADU';
    jabatan = String(input.jabatan ?? '').trim() || 'Analis Kebijakan Ahli Pertama';
    targetSoal = normalizeSkbTargetSoal(input.targetSoal ?? 100);
    kisiKisi = buildSkbKisiKisiWithBidangStudi({
      jabatan,
      jenjang: String(input.jenjang ?? '').trim() || undefined,
      bidangStudi: String(input.bidangStudi ?? '').trim() || undefined,
    });
    jabatan = kisiKisi.namaJabatan;
    jenjang = kisiKisi.jenjang;
    bidangStudi = kisiKisi.bidangStudi;
  } else if (resolvedMode === 'TOKEN_SKD') {
    if (!normalizedToken) {
      throw new FriendlyApiError(
        'Masukkan Token SKB terlebih dahulu sebelum memulai ujian.',
        400,
        false,
        'VALIDATION_400'
      );
    }
    const verified = await verifySkbEntryTokenAsync(input.token, env, {
      db,
      skbTokenProof: input.skbTokenProof,
      jabatan: input.jabatan,
      jenjang: input.jenjang,
      bidangStudi: input.bidangStudi,
      namaPeserta: input.namaPeserta,
      targetSoal: input.targetSoal,
    });
    namaPeserta = verified.namaPeserta;
    jabatan = verified.jabatan;
    jenjang = verified.jenjang;
    bidangStudi = verified.bidangStudi;
    targetSoal = verified.targetSoal;
    kisiKisi = verified.kisiKisi;
  } else {
    namaPeserta = String(input.namaPeserta ?? '').trim() || 'Peserta Demo SKB';
    jabatan = String(input.jabatan ?? '').trim();
    if (!jabatan) {
      throw new FriendlyApiError(
        'Pilih atau tuliskan Jabatan Formasi CPNS sebelum memulai simulasi.',
        400,
        false,
        'VALIDATION_400'
      );
    }
    targetSoal = normalizeSkbTargetSoal(input.targetSoal ?? 100);
    kisiKisi = buildSkbKisiKisiWithBidangStudi({
      jabatan,
      jenjang: String(input.jenjang ?? '').trim() || undefined,
      bidangStudi: String(input.bidangStudi ?? '').trim() || undefined,
    });
    jabatan = kisiKisi.namaJabatan;
    jenjang = kisiKisi.jenjang;
    bidangStudi = kisiKisi.bidangStudi;
  }

  const segmen = determineSkbSegmen(1, targetSoal);
  const targetTipeHots = determineNextTipeHots([]);
  const initialLevel = 2;

  const generated = await generatorFn(
    {
      namaPeserta,
      jabatan: kisiKisi.namaJabatan,
      jenjang: kisiKisi.jenjang,
      bidangStudi: kisiKisi.bidangStudi,
      kisiKisi,
      targetSoal,
      nomorSoal: 1,
      segmen,
      targetTipeHots,
      adaptiveLevel: initialLevel,
      lastResult: null,
      lastTopik: null,
      riwayatTopik: [],
    },
    env
  );

  const q1: SkbStoredQuestion = {
    nomor_soal: 1,
    segmen,
    tipe_hots: generated.tipe_hots,
    adaptive_level: initialLevel,
    pertanyaan: generated.pertanyaan,
    opsi: generated.opsi,
    kunci_jawaban: generated.kunci_jawaban,
    pembahasan: generated.pembahasan,
    ringkasan_topik: generated.ringkasan_topik,
  };

  const nowMs = Date.now();
  const startedAt = new Date(nowMs).toISOString();
  const expiresAt = new Date(nowMs + SKB_EXAM_DURATION_SECONDS * 1000).toISOString();
  const isAdminBypass = resolvedMode === 'ADMIN_BYPASS';

  const session: SkbExamSessionRecord = {
    sessionId: `${isAdminBypass ? 'SKB-ADM' : 'SKB'}-${nowMs}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
    mode: resolvedMode,
    isAdminBypass,
    persistedToDatabase: false,
    namaPeserta,
    jabatan: kisiKisi.namaJabatan,
    jenjang,
    bidangStudi,
    targetSoal,
    startedAt,
    expiresAt,
    finishedAt: null,
    status: 'ACTIVE',
    adaptiveLevel: initialLevel,
    lastResult: null,
    lastTopik: q1.ringkasan_topik,
    riwayatTopik: [q1.ringkasan_topik],
    questions: [q1],
    answers: {},
  };

  if (!isAdminBypass) {
    db.saveSkbSession(session);
  }
  const snapshotToken = sealSkbSessionSnapshot(session, env);

  return {
    sessionId: session.sessionId,
    snapshotToken,
    mode: session.mode,
    isAdminBypass,
    namaPeserta: session.namaPeserta,
    jabatan: session.jabatan,
    jenjang,
    bidangStudi,
    kisiKisi,
    targetSoal: session.targetSoal,
    durationSeconds: SKB_EXAM_DURATION_SECONDS,
    startedAt,
    expiresAt,
    adaptiveLevel: session.adaptiveLevel,
    currentQuestion: toClientQuestion(q1),
  };
}

function hydrateSkbSession(
  sessionId: unknown,
  snapshotToken: unknown,
  db: CpnsDatabase,
  env: NodeJS.ProcessEnv
): SkbExamSessionRecord {
  const sid = String(sessionId ?? '').trim();
  const fromSnapshot = snapshotToken ? unsealSkbSessionSnapshot<SkbExamSessionRecord>(snapshotToken, env) : null;
  const fromDb = sid ? db.getSkbSession(sid) : null;

  if (fromSnapshot && (!sid || fromSnapshot.sessionId === sid)) {
    if (fromDb && fromDb.questions.length > fromSnapshot.questions.length) {
      return fromDb;
    }
    return fromSnapshot;
  }
  if (fromDb) {
    return fromDb;
  }

  throw new FriendlyApiError(
    'Sesi ujian SKB tidak ditemukan atau token sesi telah rusak. Silakan mulai ulang simulasi.',
    404,
    false,
    'NOT_FOUND_404'
  );
}

function applyEditedAnswers(
  session: SkbExamSessionRecord,
  editedAnswers?: Record<string, unknown>
): void {
  if (!editedAnswers || typeof editedAnswers !== 'object') return;
  for (const [k, v] of Object.entries(editedAnswers)) {
    const num = Number(k);
    if (!Number.isInteger(num) || num < 1 || num > session.questions.length) continue;
    const upper = String(v ?? '').trim().toUpperCase();
    if ((VALID_OPTIONS as readonly string[]).includes(upper)) {
      session.answers[num] = upper as OptionLetter;
    }
  }
}

export function buildSkbResultSummary(session: SkbExamSessionRecord): SkbResultSummary {
  const kisiKisi = buildSkbKisiKisiWithBidangStudi({
    jabatan: session.jabatan,
    jenjang: session.jenjang,
    bidangStudi: session.bidangStudi,
  });
  let answeredCount = 0;
  let correctCount = 0;
  let wrongCount = 0;
  let literasiTotal = 0;
  let literasiCorrect = 0;
  let numerasiTotal = 0;
  let numerasiCorrect = 0;
  let umumTotal = 0;
  let umumCorrect = 0;
  let khususTotal = 0;
  let khususCorrect = 0;

  const reviewItems: SkbReviewItem[] = session.questions.map((q) => {
    const userAnswer = session.answers[q.nomor_soal] ?? null;
    const isCorrect = userAnswer !== null && userAnswer === q.kunci_jawaban;

    if (userAnswer !== null) {
      answeredCount += 1;
      if (isCorrect) correctCount += 1;
      else wrongCount += 1;
    }

    if (q.tipe_hots === 'LITERASI') {
      literasiTotal += 1;
      if (isCorrect) literasiCorrect += 1;
    } else {
      numerasiTotal += 1;
      if (isCorrect) numerasiCorrect += 1;
    }

    if (q.segmen === 'KEMAMPUAN_UMUM') {
      umumTotal += 1;
      if (isCorrect) umumCorrect += 1;
    } else {
      khususTotal += 1;
      if (isCorrect) khususCorrect += 1;
    }

    return {
      nomor_soal: q.nomor_soal,
      segmen: q.segmen,
      tipe_hots: q.tipe_hots,
      adaptive_level: q.adaptive_level,
      pertanyaan: q.pertanyaan,
      opsi: { ...q.opsi },
      userAnswer,
      kunci_jawaban: q.kunci_jawaban,
      isCorrect,
      pembahasan: q.pembahasan,
      ringkasan_topik: q.ringkasan_topik,
    };
  });

  const unansweredCount = Math.max(0, session.questions.length - answeredCount);
  const skorSkala500 = Math.round((correctCount / session.targetSoal) * 500);
  const akurasiGeneratedPersen =
    session.questions.length > 0
      ? Math.round((correctCount / session.questions.length) * 100)
      : 0;

  const isAdminBypass = Boolean(session.isAdminBypass || session.mode === 'ADMIN_BYPASS');

  return {
    sessionId: session.sessionId,
    mode: session.mode,
    status: session.status,
    violationCount: session.violationCount ?? 0,
    terminatedByViolation:
      Boolean(session.terminatedByViolation) || session.status === 'TERMINATED_VIOLATION',
    terminationReason: session.terminationReason,
    isAdminBypass,
    persistedToDatabase: isAdminBypass ? Boolean(session.persistedToDatabase) : true,
    namaPeserta: session.namaPeserta,
    jabatan: session.jabatan,
    jenjang: kisiKisi.jenjang,
    bidangStudi: session.bidangStudi || kisiKisi.bidangStudi,
    referensiMenpan: kisiKisi.referensiMenpan,
    targetSoal: session.targetSoal,
    generatedCount: session.questions.length,
    answeredCount,
    correctCount,
    wrongCount,
    unansweredCount,
    skorSkala500,
    akurasiGeneratedPersen,
    literasiTotal,
    literasiCorrect,
    numerasiTotal,
    numerasiCorrect,
    umumTotal,
    umumCorrect,
    khususTotal,
    khususCorrect,
    startedAt: session.startedAt,
    finishedAt: session.finishedAt || new Date().toISOString(),
    reviewItems,
  };
}

export async function saveAndAdvanceSkbQuestion(
  input: {
    sessionId: unknown;
    snapshotToken?: unknown;
    currentNomorSoal: unknown;
    selectedOption?: unknown;
    editedAnswers?: Record<string, unknown>;
  },
  options: {
    db?: CpnsDatabase;
    env?: NodeJS.ProcessEnv;
    generatorFn?: SkbQuestionGeneratorFn;
  } = {}
): Promise<
  | {
      completed: false;
      snapshotToken: string;
      adaptiveLevel: number;
      lastEvaluatedNomor: number;
      generatedCount: number;
      nextQuestion: ClientSkbQuestion;
    }
  | {
      completed: true;
      snapshotToken: string;
      results: SkbResultSummary;
    }
> {
  const db = options.db ?? defaultCpnsDb;
  const env = options.env ?? process.env;
  const generatorFn = options.generatorFn ?? generateSingleSkbQuestionWithGemini;

  const session = hydrateSkbSession(input.sessionId, input.snapshotToken, db, env);
  if (session.status !== 'ACTIVE') {
    const snapshotToken = sealSkbSessionSnapshot(session, env);
    return {
      completed: true,
      snapshotToken,
      results: buildSkbResultSummary(session),
    };
  }

  // Check 90-minute timer
  if (Date.now() > Date.parse(session.expiresAt) + 5_000) {
    session.status = 'COMPLETED';
    session.finishedAt = new Date().toISOString();
    db.saveSkbSession(session);
    const snapshotToken = sealSkbSessionSnapshot(session, env);
    return {
      completed: true,
      snapshotToken,
      results: buildSkbResultSummary(session),
    };
  }

  applyEditedAnswers(session, input.editedAnswers);

  const currentNomor = Number(input.currentNomorSoal);
  const currentIdx = session.questions.findIndex((q) => q.nomor_soal === currentNomor);
  if (currentIdx === -1) {
    throw new FriendlyApiError(
      `Nomor soal ${String(input.currentNomorSoal)} belum dibuka dalam sesi ini.`,
      400,
      false,
      'VALIDATION_400'
    );
  }

  const rawSelected = String(input.selectedOption ?? '').trim().toUpperCase();
  if ((VALID_OPTIONS as readonly string[]).includes(rawSelected)) {
    session.answers[currentNomor] = rawSelected as OptionLetter;
  }

  // If user navigated back to an earlier question and clicked Simpan & Lanjutkan,
  // advance to the already-generated next question without invoking Gemini again.
  const existingNext = session.questions.find((q) => q.nomor_soal === currentNomor + 1);
  if (existingNext) {
    db.saveSkbSession(session);
    const snapshotToken = sealSkbSessionSnapshot(session, env);
    return {
      completed: false,
      snapshotToken,
      adaptiveLevel: session.adaptiveLevel,
      lastEvaluatedNomor: currentNomor,
      generatedCount: session.questions.length,
      nextQuestion: toClientQuestion(existingNext),
    };
  }

  // If participant has reached the final question (80 or 100), finish the exam
  if (currentNomor >= session.targetSoal) {
    session.status = 'COMPLETED';
    session.finishedAt = new Date().toISOString();
    db.saveSkbSession(session);
    const snapshotToken = sealSkbSessionSnapshot(session, env);
    return {
      completed: true,
      snapshotToken,
      results: buildSkbResultSummary(session),
    };
  }

  // Evaluate latest frontier question to drive adaptive engine
  const latestQ = session.questions[session.questions.length - 1];
  const latestPicked = session.answers[latestQ.nomor_soal] ?? null;
  const wasCorrect = latestPicked !== null && latestPicked === latestQ.kunci_jawaban;
  const nextResult: 'BENAR' | 'SALAH' = wasCorrect ? 'BENAR' : 'SALAH';
  const nextLevel = wasCorrect
    ? Math.min(4, session.adaptiveLevel + 1)
    : Math.max(1, session.adaptiveLevel - 1);

  const nextNomor = session.questions.length + 1;
  const kisiKisi = buildSkbKisiKisiWithBidangStudi({
    jabatan: session.jabatan,
    jenjang: session.jenjang,
    bidangStudi: session.bidangStudi,
  });
  const segmen = determineSkbSegmen(nextNomor, session.targetSoal);
  const targetTipeHots = determineNextTipeHots(session.questions);

  const generated = await generatorFn(
    {
      namaPeserta: session.namaPeserta,
      jabatan: session.jabatan,
      jenjang: kisiKisi.jenjang,
      bidangStudi: session.bidangStudi || kisiKisi.bidangStudi,
      kisiKisi,
      targetSoal: session.targetSoal,
      nomorSoal: nextNomor,
      segmen,
      targetTipeHots,
      adaptiveLevel: nextLevel,
      lastResult: nextResult,
      lastTopik: latestQ.ringkasan_topik,
      riwayatTopik: [...session.riwayatTopik],
    },
    env
  );

  const nextStored: SkbStoredQuestion = {
    nomor_soal: nextNomor,
    segmen,
    tipe_hots: generated.tipe_hots,
    adaptive_level: nextLevel,
    pertanyaan: generated.pertanyaan,
    opsi: generated.opsi,
    kunci_jawaban: generated.kunci_jawaban,
    pembahasan: generated.pembahasan,
    ringkasan_topik: generated.ringkasan_topik,
  };

  session.adaptiveLevel = nextLevel;
  session.lastResult = nextResult;
  session.lastTopik = latestQ.ringkasan_topik;
  if (!session.riwayatTopik.includes(nextStored.ringkasan_topik)) {
    session.riwayatTopik.push(nextStored.ringkasan_topik);
  }
  session.questions.push(nextStored);
  db.saveSkbSession(session);

  const snapshotToken = sealSkbSessionSnapshot(session, env);
  return {
    completed: false,
    snapshotToken,
    adaptiveLevel: session.adaptiveLevel,
    lastEvaluatedNomor: currentNomor,
    generatedCount: session.questions.length,
    nextQuestion: toClientQuestion(nextStored),
  };
}

export function recordSkbViolationSession(
  input: {
    sessionId: unknown;
    snapshotToken?: unknown;
    violationType?: unknown;
    violationDetail?: unknown;
    timestamp?: unknown;
    currentNomorSoal?: unknown;
    selectedOption?: unknown;
    editedAnswers?: Record<string, unknown>;
  },
  options: {
    db?: CpnsDatabase;
    env?: NodeJS.ProcessEnv;
  } = {}
): {
  violationCount: number;
  terminated: boolean;
  snapshotToken: string;
  results?: SkbResultSummary;
} {
  const db = options.db ?? defaultCpnsDb;
  const env = options.env ?? process.env;

  const session = hydrateSkbSession(input.sessionId, input.snapshotToken, db, env);
  const isAdminBypass = Boolean(session.isAdminBypass || session.mode === 'ADMIN_BYPASS');

  if (isAdminBypass) {
    return {
      violationCount: 0,
      terminated: false,
      snapshotToken: sealSkbSessionSnapshot(session, env),
    };
  }

  applyEditedAnswers(session, input.editedAnswers);
  const currentNomor = Number(input.currentNomorSoal);
  const rawSelected = String(input.selectedOption ?? '').trim().toUpperCase();
  if (
    Number.isInteger(currentNomor) &&
    currentNomor >= 1 &&
    currentNomor <= session.questions.length &&
    (VALID_OPTIONS as readonly string[]).includes(rawSelected)
  ) {
    session.answers[currentNomor] = rawSelected as OptionLetter;
  }

  if (session.status !== 'ACTIVE') {
    const snapshotToken = sealSkbSessionSnapshot(session, env);
    return {
      violationCount: session.violationCount ?? 0,
      terminated: true,
      snapshotToken,
      results: buildSkbResultSummary(session),
    };
  }

  const nextCount = (session.violationCount ?? 0) + 1;
  session.violationCount = nextCount;
  const logs = Array.isArray(session.violationLogs) ? [...session.violationLogs] : [];
  logs.push({
    type: String(input.violationType ?? 'TAB_SWITCH').trim() || 'TAB_SWITCH',
    detail:
      String(input.violationDetail ?? 'Meninggalkan halaman ujian / pindah tab').trim() ||
      'Meninggalkan halaman ujian / pindah tab',
    timestamp: String(input.timestamp ?? new Date().toISOString()),
  });
  session.violationLogs = logs.slice(-20);

  if (nextCount >= 3) {
    session.status = 'TERMINATED_VIOLATION';
    session.terminatedByViolation = true;
    session.terminationReason =
      'Diskualifikasi / Selesai Otomatis karena Pelanggaran Batas Pindah Tab';
    session.finishedAt = new Date().toISOString();
    db.saveSkbSession(session);
    const snapshotToken = sealSkbSessionSnapshot(session, env);
    return {
      violationCount: nextCount,
      terminated: true,
      snapshotToken,
      results: buildSkbResultSummary(session),
    };
  }

  db.saveSkbSession(session);
  return {
    violationCount: nextCount,
    terminated: false,
    snapshotToken: sealSkbSessionSnapshot(session, env),
  };
}

export function finishSkbExamSession(
  input: {
    sessionId: unknown;
    snapshotToken?: unknown;
    currentNomorSoal?: unknown;
    selectedOption?: unknown;
    editedAnswers?: Record<string, unknown>;
    saveAdminPreview?: unknown;
    terminatedByViolation?: unknown;
    violationCount?: unknown;
    violationLogs?: unknown;
    terminationReason?: unknown;
  },
  options: {
    db?: CpnsDatabase;
    env?: NodeJS.ProcessEnv;
    adminBypassHeader?: unknown;
  } = {}
): {
  results: SkbResultSummary;
  snapshotToken: string;
} {
  const db = options.db ?? defaultCpnsDb;
  const env = options.env ?? process.env;

  const session = hydrateSkbSession(input.sessionId, input.snapshotToken, db, env);
  const isAdminBypass = Boolean(session.isAdminBypass || session.mode === 'ADMIN_BYPASS');

  if (session.status === 'ACTIVE') {
    applyEditedAnswers(session, input.editedAnswers);

    const currentNomor = Number(input.currentNomorSoal);
    const rawSelected = String(input.selectedOption ?? '').trim().toUpperCase();
    if (
      Number.isInteger(currentNomor) &&
      currentNomor >= 1 &&
      currentNomor <= session.questions.length &&
      (VALID_OPTIONS as readonly string[]).includes(rawSelected)
    ) {
      session.answers[currentNomor] = rawSelected as OptionLetter;
    }

    if (!isAdminBypass && input.terminatedByViolation === true) {
      session.status = 'TERMINATED_VIOLATION';
      session.terminatedByViolation = true;
      const incomingCount = Number(input.violationCount);
      session.violationCount = Math.max(
        session.violationCount ?? 0,
        Number.isFinite(incomingCount) && incomingCount > 0 ? Math.floor(incomingCount) : 3
      );
      session.terminationReason =
        String(
          input.terminationReason ??
            'Diskualifikasi / Selesai Otomatis karena Pelanggaran Batas Pindah Tab'
        ).trim() || 'Diskualifikasi / Selesai Otomatis karena Pelanggaran Batas Pindah Tab';
      if (Array.isArray(input.violationLogs)) {
        session.violationLogs = input.violationLogs
          .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
          .slice(-20)
          .map((item) => ({
            type: String(item.type ?? 'VIOLATION'),
            detail: String(item.detail ?? ''),
            timestamp: String(item.timestamp ?? new Date().toISOString()),
          }));
      }
    } else {
      session.status = 'COMPLETED';
    }

    session.finishedAt = new Date().toISOString();
    if (!isAdminBypass) {
      db.saveSkbSession(session);
    }
  }

  if (isAdminBypass && input.saveAdminPreview === true) {
    const verifiedAdmin = options.adminBypassHeader
      ? verifyAdminMasterBypassToken(options.adminBypassHeader, env)
      : null;
    if (!verifiedAdmin) {
      throw new FriendlyApiError(
        'Sesi Ruang Admin tidak valid untuk menyimpan pratinjau SKB.',
        401,
        false,
        'AUTH_401'
      );
    }
    session.persistedToDatabase = true;
    db.saveSkbAdminPreviewSession(session);
  }

  return {
    results: buildSkbResultSummary(session),
    snapshotToken: sealSkbSessionSnapshot(session, env),
  };
}

export { inferCustomJabatanKisiKisi };
