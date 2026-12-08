import crypto from 'node:crypto';
import {
  deriveDeterministicCpnsUserId,
  verifyStatelessActiveToken,
} from '../api/_qrisShared.js';
import { CPNS_QUESTIONS } from '../src/data/cpnsQuestions.ts';
import {
  CPNS_EXAM_DURATION_SECONDS,
  type CpnsQuestion,
  type OptionLetter,
} from '../src/data/cpns/types.ts';
import { FriendlyApiError } from '../src/utils/apiClient.ts';
import {
  applyOptionOrder,
  buildShuffledExamPlan,
  evaluateSkdAnswers,
  type SkdExamScoreSummary,
} from '../src/utils/cpnsShuffle.ts';
import {
  type CpnsDatabase,
  type CpnsExamSessionRecord,
  type CpnsPackageSku,
  type CpnsTransactionRecord,
  type CpnsUserRecord,
  defaultCpnsDb,
  type SipaduAdminTokenRecord,
} from './cpnsDatabase.ts';
import {
  getPaymentTokenSecret,
  issueReceiptToken,
  isValidPaymentSku,
  type PaymentSku,
  safeEqualStrings,
  SKU_PRICING,
} from './paymentPricing.ts';

export interface CpnsPackageInfo {
  sku: CpnsPackageSku;
  name: string;
  amount: number;
  quota: number;
  description: string;
}

export const CPNS_PACKAGES: Record<CpnsPackageSku, CpnsPackageInfo> = {
  CPNS_REGULER: {
    sku: 'CPNS_REGULER',
    name: 'Paket Reguler CPNS 2026',
    amount: 15000,
    quota: 1,
    description: '1x percobaan simulasi lengkap 110 soal CAT SKD BKN (terkunci 1 akun)',
  },
  CPNS_HEMAT: {
    sku: 'CPNS_HEMAT',
    name: 'Paket Hemat CPNS 2026',
    amount: 25000,
    quota: 2,
    description: '2x percobaan simulasi lengkap 110 soal CAT SKD BKN (terkunci 1 akun)',
  },
  CPNS_INTENSIF: {
    sku: 'CPNS_INTENSIF',
    name: 'Paket Intensif CPNS 2026',
    amount: 35000,
    quota: 3,
    description: '3x percobaan simulasi lengkap 110 soal CAT SKD BKN (terkunci 1 akun)',
  },
};

const CPNS_VALID_AMOUNTS = new Set(Object.values(CPNS_PACKAGES).map((p) => p.amount));
const EPHEMERAL_CPNS_SECRET = crypto.randomBytes(32).toString('hex');

function getSigningSecret(env: NodeJS.ProcessEnv = process.env): string {
  const fromEnv = (env.AUTH_SESSION_SECRET || '').trim();
  return fromEnv.length >= 12 ? fromEnv : EPHEMERAL_CPNS_SECRET;
}

function normalizeEmail(raw: unknown): string {
  return String(raw ?? '').trim().toLowerCase();
}

function normalizeWhatsapp(raw: unknown): string {
  const digits = String(raw ?? '').replace(/[^\d]/g, '');
  if (digits.startsWith('62')) return `0${digits.slice(2)}`;
  if (digits.startsWith('8')) return `0${digits}`;
  return digits;
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
}

function isValidWhatsapp(waNorm: string): boolean {
  return /^08\d{8,12}$/.test(waNorm) || (waNorm.length >= 9 && waNorm.length <= 15);
}

export function isValidCpnsPackageSku(raw: unknown): raw is CpnsPackageSku {
  return typeof raw === 'string' && raw in CPNS_PACKAGES;
}

function signToken(
  payload: Record<string, unknown>,
  purpose: 'cpns_user' | 'cpns_admin',
  env: NodeJS.ProcessEnv = process.env
): string {
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', `${getSigningSecret(env)}:${purpose}`)
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyToken<T>(
  token: string,
  purpose: 'cpns_user' | 'cpns_admin',
  env: NodeJS.ProcessEnv = process.env
): T | null {
  const idx = token.indexOf('.');
  if (idx <= 0) return null;
  const encoded = token.slice(0, idx);
  const sig = token.slice(idx + 1);
  if (!encoded || !sig) return null;

  const expectedSig = crypto
    .createHmac('sha256', `${getSigningSecret(env)}:${purpose}`)
    .update(encoded)
    .digest('base64url');

  const bufA = Buffer.from(sig, 'utf8');
  const bufB = Buffer.from(expectedSig, 'utf8');
  if (bufA.length !== bufB.length || !crypto.timingSafeEqual(bufA, bufB)) {
    return null;
  }

  try {
    return JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as T;
  } catch {
    return null;
  }
}

export function generateUniqueAccessToken(
  prefix: 'CPNS2026' | 'SIPADU',
  db: CpnsDatabase
): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  for (let attempt = 0; attempt < 25; attempt += 1) {
    const bytes = crypto.randomBytes(6);
    let code = '';
    for (let i = 0; i < 6; i += 1) {
      code += alphabet[bytes[i] % alphabet.length];
    }
    const candidate = `${prefix}-${code}`;
    if (!db.tokenExists(candidate)) {
      return candidate;
    }
  }
  return `${prefix}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
}

// ======================= STEP 1: REGISTER / LOGIN USER =======================

export function registerOrLoginCpnsUser(
  input: { namaLengkap?: unknown; email?: unknown; whatsapp?: unknown },
  db: CpnsDatabase = defaultCpnsDb,
  env: NodeJS.ProcessEnv = process.env
): {
  user: CpnsUserRecord;
  sessionToken: string;
  isReturning: boolean;
} {
  const namaLengkap = String(input.namaLengkap ?? '')
    .replace(/[\r\n\t]+/g, ' ')
    .trim()
    .slice(0, 100);
  const emailRaw = String(input.email ?? '').trim().slice(0, 120);
  const emailNorm = normalizeEmail(emailRaw);
  const whatsappRaw = String(input.whatsapp ?? '').trim().slice(0, 30);
  const whatsappNorm = normalizeWhatsapp(whatsappRaw);

  if (namaLengkap.length < 3) {
    throw new FriendlyApiError(
      'Nama Lengkap wajib diisi minimal 3 karakter.',
      400,
      false,
      'VALIDATION_400'
    );
  }
  if (!isValidEmail(emailNorm)) {
    throw new FriendlyApiError(
      'Masukkan alamat Email aktif yang valid.',
      400,
      false,
      'VALIDATION_400'
    );
  }
  if (!isValidWhatsapp(whatsappNorm)) {
    throw new FriendlyApiError(
      'Masukkan Nomor WhatsApp aktif yang valid (contoh: 0812xxxxxxxx).',
      400,
      false,
      'VALIDATION_400'
    );
  }

  const existing = db.getUserByEmailNorm(emailNorm);
  if (existing) {
    if (existing.whatsappNorm !== whatsappNorm) {
      throw new FriendlyApiError(
        'Email ini sudah terdaftar dengan Nomor WhatsApp berbeda. Gunakan kombinasi Email dan WhatsApp asli Anda.',
        409,
        false,
        'AUTH_401'
      );
    }
    const sessionToken = signToken(
      {
        userId: existing.userId,
        namaLengkap: existing.namaLengkap,
        email: existing.email,
        emailNorm: existing.emailNorm,
        whatsapp: existing.whatsapp,
        whatsappNorm: existing.whatsappNorm,
        createdAt: existing.createdAt,
        exp: Date.now() + 24 * 3600 * 1000,
      },
      'cpns_user',
      env
    );
    return { user: existing, sessionToken, isReturning: true };
  }

  const user: CpnsUserRecord = {
    userId: deriveDeterministicCpnsUserId(emailNorm),
    namaLengkap,
    email: emailRaw,
    emailNorm,
    whatsapp: whatsappRaw,
    whatsappNorm,
    createdAt: new Date().toISOString(),
  };
  db.saveUser(user);

  const sessionToken = signToken(
    {
      userId: user.userId,
      namaLengkap: user.namaLengkap,
      email: user.email,
      emailNorm: user.emailNorm,
      whatsapp: user.whatsapp,
      whatsappNorm: user.whatsappNorm,
      createdAt: user.createdAt,
      exp: Date.now() + 24 * 3600 * 1000,
    },
    'cpns_user',
    env
  );

  return { user, sessionToken, isReturning: false };
}

export function verifyCpnsBearerSession(
  authHeader: string | undefined,
  db: CpnsDatabase = defaultCpnsDb,
  env: NodeJS.ProcessEnv = process.env
): CpnsUserRecord {
  const raw = String(authHeader ?? '').trim();
  const token = raw.toLowerCase().startsWith('bearer ') ? raw.slice(7).trim() : '';
  if (!token) {
    throw new FriendlyApiError(
      'Sesi peserta tidak ditemukan. Silakan lengkapi Registrasi/Login pada Langkah 1.',
      401,
      false,
      'AUTH_401'
    );
  }
  const decoded = verifyToken<{
    userId: string;
    namaLengkap?: string;
    email?: string;
    emailNorm?: string;
    whatsapp?: string;
    whatsappNorm?: string;
    createdAt?: string;
    exp: number;
  }>(token, 'cpns_user', env);
  if (!decoded || !decoded.userId || !Number.isFinite(decoded.exp) || Date.now() > decoded.exp) {
    throw new FriendlyApiError(
      'Sesi peserta telah kedaluwarsa. Silakan masuk kembali di Langkah 1.',
      401,
      false,
      'AUTH_401'
    );
  }
  let user = db.getUserById(decoded.userId);
  if (!user && decoded.emailNorm && decoded.namaLengkap && decoded.whatsappNorm) {
    user = db.saveUser({
      userId: decoded.userId,
      namaLengkap: decoded.namaLengkap,
      email: decoded.email || decoded.emailNorm,
      emailNorm: decoded.emailNorm,
      whatsapp: decoded.whatsapp || decoded.whatsappNorm,
      whatsappNorm: decoded.whatsappNorm,
      createdAt: decoded.createdAt || new Date().toISOString(),
    });
  }
  if (!user) {
    throw new FriendlyApiError(
      'Data peserta tidak ditemukan di database. Silakan daftar ulang di Langkah 1.',
      401,
      false,
      'AUTH_401'
    );
  }
  return user;
}

// ======================= STEP 2: CREATE PENDING ORDER =======================

export function createCpnsOrder(
  user: CpnsUserRecord,
  packageSkuRaw: unknown,
  db: CpnsDatabase = defaultCpnsDb
): CpnsTransactionRecord {
  if (!isValidCpnsPackageSku(packageSkuRaw)) {
    throw new FriendlyApiError(
      'Pilih paket Try Out CPNS yang sah (Paket Reguler, Paket Hemat, atau Paket Intensif).',
      400,
      false,
      'VALIDATION_400'
    );
  }
  const pkg = CPNS_PACKAGES[packageSkuRaw];
  const nowMs = Date.now();
  const merchantOrderId = `CPNS-${nowMs}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

  const tx: CpnsTransactionRecord = {
    merchantOrderId,
    userId: user.userId,
    packageSku: pkg.sku,
    packageName: pkg.name,
    amount: pkg.amount,
    quotaTotal: pkg.quota,
    quotaRemaining: 0,
    status: 'PENDING',
    token: null,
    paymentMethod: 'QRIS_BRI',
    paymentUrl: null,
    qrString: null,
    reference: null,
    createdAt: new Date(nowMs).toISOString(),
    paidAt: null,
  };
  return db.saveTransaction(tx);
}

// ======================= STEP 3: QRIS BRI & MANUAL PAYMENT =======================

export function selectManualCpnsPayment(
  user: CpnsUserRecord,
  merchantOrderId: string,
  db: CpnsDatabase = defaultCpnsDb
): CpnsTransactionRecord {
  const tx = db.getTransaction(merchantOrderId);
  if (!tx || tx.userId !== user.userId) {
    throw new FriendlyApiError(
      'Transaksi CPNS tidak ditemukan atau bukan milik akun Anda.',
      404,
      false,
      'NOT_FOUND_404'
    );
  }
  if (tx.status !== 'PAID') {
    tx.paymentMethod = 'MANUAL';
    db.saveTransaction(tx);
  }
  return tx;
}

export function finalizePaidCpnsTransaction(
  tx: CpnsTransactionRecord,
  reference: string,
  db: CpnsDatabase = defaultCpnsDb
): CpnsTransactionRecord {
  if (tx.status === 'PAID' && tx.token) {
    return tx;
  }
  tx.status = 'PAID';
  tx.token = tx.token || generateUniqueAccessToken('CPNS2026', db);
  tx.quotaRemaining = tx.quotaRemaining > 0 ? tx.quotaRemaining : tx.quotaTotal;
  tx.reference = reference;
  tx.paidAt = tx.paidAt || new Date().toISOString();
  return db.saveTransaction(tx);
}

export async function checkCpnsOrderStatus(
  user: CpnsUserRecord,
  merchantOrderId: string,
  db: CpnsDatabase = defaultCpnsDb
): Promise<{
  transaction: CpnsTransactionRecord;
  statusMessage: string;
}> {
  const tx = db.getTransaction(merchantOrderId);
  if (!tx || tx.userId !== user.userId) {
    throw new FriendlyApiError(
      'Transaksi CPNS tidak ditemukan untuk akun Anda.',
      404,
      false,
      'NOT_FOUND_404'
    );
  }

  if (tx.status === 'PAID' && tx.token) {
    return {
      transaction: tx,
      statusMessage: `Pembayaran LUNAS. Token aktif: ${tx.token} (Sisa kuota ${tx.quotaRemaining}x).`,
    };
  }

  return {
    transaction: {
      ...tx,
      token: null,
    },
    statusMessage:
      tx.paymentMethod === 'MANUAL'
        ? 'Menunggu verifikasi transfer manual dan penerbitan token oleh Admin.'
        : 'Menunggu pembayaran melalui QRIS Dinamis BRImerchant...',
  };
}

// ======================= STEP 4: SERVER TOKEN GUARD & EXAM =======================

export function validateCpnsTokenForUser(
  user: CpnsUserRecord,
  tokenInput: unknown,
  db: CpnsDatabase = defaultCpnsDb,
  env: NodeJS.ProcessEnv = process.env
): {
  valid: true;
  transaction: CpnsTransactionRecord;
} {
  const token = String(tokenInput ?? '').trim().toUpperCase();
  if (!token) {
    throw new FriendlyApiError(
      'Masukkan kode Token Try Out CPNS (contoh: CPNS2026-XXXXXX).',
      400,
      false,
      'VALIDATION_400'
    );
  }

  let tx = db.getTransactionByToken(token);
  if (!tx) {
    const stateless = verifyStatelessActiveToken(token, env);
    if (stateless && stateless.tokenType === 'CPNS2026') {
      if (stateless.userId !== user.userId) {
        throw new FriendlyApiError(
          'Akses Ditolak: Token ini terikat eksklusif pada akun peserta lain dan tidak dapat dipindahtangankan.',
          403,
          false,
          'FORBIDDEN_403'
        );
      }
      const existingOrder = db.getTransaction(stateless.idTransaksi);
      if (existingOrder && existingOrder.status !== 'PAID') {
        // Order exists locally and is still PENDING -> do NOT bypass pre-approval lock!
        tx = existingOrder;
      } else {
        tx = db.saveTransaction({
          merchantOrderId: stateless.idTransaksi,
          userId: stateless.userId,
          packageSku: stateless.sku as CpnsPackageSku,
          packageName: stateless.packageName || 'Paket Try Out CPNS 2026',
          amount: stateless.amount,
          quotaTotal: stateless.quotaTotal || 1,
          quotaRemaining: existingOrder ? existingOrder.quotaRemaining : (stateless.quotaTotal || 1),
          status: 'PAID',
          token,
          paymentMethod: 'QRIS_BRI',
          paymentUrl: null,
          qrString: null,
          reference: stateless.idTransaksi,
          createdAt: stateless.paidAt,
          paidAt: stateless.paidAt,
        });
      }
    }
  }

  if (!tx) {
    throw new FriendlyApiError(
      'Token tidak ditemukan. Pastikan kode token benar atau selesaikan pembayaran terlebih dahulu.',
      404,
      false,
      'NOT_FOUND_404'
    );
  }

  if (tx.userId !== user.userId) {
    throw new FriendlyApiError(
      'Akses Ditolak: Token ini terikat eksklusif pada akun peserta lain dan tidak dapat dipindahtangankan.',
      403,
      false,
      'FORBIDDEN_403'
    );
  }

  if (tx.status !== 'PAID') {
    throw new FriendlyApiError(
      'Transaksi untuk token ini belum berstatus LUNAS (PAID).',
      403,
      false,
      'FORBIDDEN_403'
    );
  }

  if (tx.quotaRemaining <= 0) {
    throw new FriendlyApiError(
      'Kuota percobaan untuk token ini telah habis (0 tersisa). Silakan beli paket baru pada Langkah 2.',
      403,
      false,
      'QUOTA_EXHAUSTED'
    );
  }

  return { valid: true, transaction: tx };
}

export interface ClientExamQuestion {
  index: number;
  id: string;
  category: CpnsQuestion['category'];
  topic: string;
  question: string;
  figural?: CpnsQuestion['figural'];
  optionOrder: OptionLetter[];
  options: Array<{
    key: OptionLetter;
    text: string;
  }>;
}

export interface ClientExamReviewItem {
  index: number;
  id: string;
  category: CpnsQuestion['category'];
  topic: string;
  question: string;
  figural?: CpnsQuestion['figural'];
  optionOrder: OptionLetter[];
  options: Array<{
    displayKey: OptionLetter;
    originalKey: OptionLetter;
    text: string;
    score: number;
  }>;
  userPickedDisplayKey: OptionLetter | null;
  userPickedScore: number;
  bestDisplayKey: OptionLetter;
  explanation: string;
}

function buildClientQuestionsForSession(session: CpnsExamSessionRecord): ClientExamQuestion[] {
  const byId = new Map(CPNS_QUESTIONS.map((q) => [q.id, q]));
  return session.orderedQuestionIds.map((qId, idx) => {
    const q = byId.get(qId);
    if (!q) {
      throw new FriendlyApiError(`Soal ${qId} tidak ditemukan.`, 500, false, 'SERVER_CONFIG_ERROR');
    }
    const order = session.optionOrders[qId];
    const mappedOpts = applyOptionOrder(q, order);
    return {
      index: idx,
      id: q.id,
      category: q.category,
      topic: q.topic,
      question: q.question,
      figural: q.figural,
      optionOrder: order,
      options: mappedOpts.map((m) => ({
        key: m.displayKey,
        text: m.text,
      })),
    };
  });
}

function buildReviewItemsForSession(session: CpnsExamSessionRecord): ClientExamReviewItem[] {
  const byId = new Map(CPNS_QUESTIONS.map((q) => [q.id, q]));
  return session.orderedQuestionIds.map((qId, idx) => {
    const q = byId.get(qId)!;
    const order = session.optionOrders[qId];
    const mappedOpts = applyOptionOrder(q, order);
    const pickedOrig = session.answers[qId] ?? null;
    const pickedEntry = pickedOrig ? mappedOpts.find((m) => m.originalKey === pickedOrig) : null;
    const bestEntry =
      mappedOpts.find((m) => m.originalKey === q.bestOption) ?? mappedOpts[0];

    return {
      index: idx,
      id: q.id,
      category: q.category,
      topic: q.topic,
      question: q.question,
      figural: q.figural,
      optionOrder: order,
      options: mappedOpts,
      userPickedDisplayKey: pickedEntry?.displayKey ?? null,
      userPickedScore: pickedEntry?.score ?? 0,
      bestDisplayKey: bestEntry.displayKey,
      explanation: q.explanation,
    };
  });
}

export function startCpnsExamSession(
  user: CpnsUserRecord,
  input: { token?: unknown; paktaAccepted?: unknown },
  db: CpnsDatabase = defaultCpnsDb
): {
  sessionId: string;
  startedAt: string;
  expiresAt: string;
  durationSeconds: number;
  quotaRemaining: number;
  quotaTotal: number;
  questions: ClientExamQuestion[];
} {
  if (input.paktaAccepted !== true) {
    throw new FriendlyApiError(
      'Anda wajib menyetujui Pakta Integritas & Tata Tertib Ujian terlebih dahulu sebelum memulai ujian.',
      400,
      false,
      'PAKTA_REQUIRED'
    );
  }

  const { transaction } = validateCpnsTokenForUser(user, input.token, db);

  // Atomic server-side quota deduction BEFORE returning questions
  transaction.quotaRemaining = Math.max(0, transaction.quotaRemaining - 1);
  db.saveTransaction(transaction);

  const plan = buildShuffledExamPlan(CPNS_QUESTIONS);
  const nowMs = Date.now();
  const startedAt = new Date(nowMs).toISOString();
  const expiresAt = new Date(nowMs + CPNS_EXAM_DURATION_SECONDS * 1000).toISOString();

  const session: CpnsExamSessionRecord = {
    sessionId: `EXM-${nowMs}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
    userId: user.userId,
    merchantOrderId: transaction.merchantOrderId,
    token: transaction.token!,
    paktaAcceptedAt: startedAt,
    startedAt,
    expiresAt,
    finishedAt: null,
    status: 'ACTIVE',
    tabViolations: 0,
    orderedQuestionIds: plan.orderedQuestionIds,
    optionOrders: plan.optionOrders,
    answers: {},
    resultSummary: null,
  };
  db.saveExamSession(session);

  return {
    sessionId: session.sessionId,
    startedAt,
    expiresAt,
    durationSeconds: CPNS_EXAM_DURATION_SECONDS,
    quotaRemaining: transaction.quotaRemaining,
    quotaTotal: transaction.quotaTotal,
    questions: buildClientQuestionsForSession(session),
  };
}

function mapDisplayAnswersToOriginal(
  session: CpnsExamSessionRecord,
  displayAnswers: Record<string, unknown>
): void {
  const letters: readonly OptionLetter[] = ['A', 'B', 'C', 'D', 'E'];
  for (const [qId, rawDisplayKey] of Object.entries(displayAnswers)) {
    const order = session.optionOrders[qId];
    if (!order) continue;
    const idx = letters.indexOf(String(rawDisplayKey).toUpperCase() as OptionLetter);
    if (idx >= 0 && order[idx]) {
      session.answers[qId] = order[idx];
    }
  }
}

export function saveCpnsExamAnswer(
  user: CpnsUserRecord,
  sessionId: string,
  questionId: string,
  displayKey: unknown,
  db: CpnsDatabase = defaultCpnsDb
): { saved: boolean } {
  const session = db.getExamSession(sessionId);
  if (!session || session.userId !== user.userId) {
    throw new FriendlyApiError('Sesi ujian tidak ditemukan.', 404, false, 'NOT_FOUND_404');
  }
  if (session.status !== 'ACTIVE') {
    throw new FriendlyApiError('Sesi ujian sudah ditutup.', 400, false, 'SESSION_CLOSED');
  }
  mapDisplayAnswersToOriginal(session, { [questionId]: displayKey });
  db.saveExamSession(session);
  return { saved: true };
}

export function recordCpnsViolation(
  user: CpnsUserRecord,
  sessionId: string,
  displayAnswers: Record<string, unknown> | undefined,
  db: CpnsDatabase = defaultCpnsDb
): {
  tabViolations: number;
  terminated: boolean;
  resultSummary?: SkdExamScoreSummary;
  reviewItems?: ClientExamReviewItem[];
  quotaRemaining?: number;
} {
  const session = db.getExamSession(sessionId);
  if (!session || session.userId !== user.userId) {
    throw new FriendlyApiError('Sesi ujian tidak ditemukan.', 404, false, 'NOT_FOUND_404');
  }

  if (displayAnswers && typeof displayAnswers === 'object') {
    mapDisplayAnswersToOriginal(session, displayAnswers);
  }

  if (session.status !== 'ACTIVE') {
    const tx = db.getTransaction(session.merchantOrderId);
    return {
      tabViolations: session.tabViolations,
      terminated: true,
      resultSummary: session.resultSummary ?? evaluateSkdAnswers(CPNS_QUESTIONS, session.answers),
      reviewItems: buildReviewItemsForSession(session),
      quotaRemaining: tx?.quotaRemaining ?? 0,
    };
  }

  session.tabViolations += 1;

  if (session.tabViolations >= 3) {
    const summary = evaluateSkdAnswers(CPNS_QUESTIONS, session.answers);
    session.status = 'TERMINATED_VIOLATION';
    session.finishedAt = new Date().toISOString();
    session.resultSummary = summary;
    db.saveExamSession(session);
    const tx = db.getTransaction(session.merchantOrderId);
    return {
      tabViolations: session.tabViolations,
      terminated: true,
      resultSummary: summary,
      reviewItems: buildReviewItemsForSession(session),
      quotaRemaining: tx?.quotaRemaining ?? 0,
    };
  }

  db.saveExamSession(session);
  return {
    tabViolations: session.tabViolations,
    terminated: false,
  };
}

export function finishCpnsExamSession(
  user: CpnsUserRecord,
  sessionId: string,
  displayAnswers: Record<string, unknown> | undefined,
  db: CpnsDatabase = defaultCpnsDb
): {
  status: CpnsExamSessionRecord['status'];
  finishedAt: string;
  tabViolations: number;
  resultSummary: SkdExamScoreSummary;
  reviewItems: ClientExamReviewItem[];
  quotaRemaining: number;
} {
  const session = db.getExamSession(sessionId);
  if (!session || session.userId !== user.userId) {
    throw new FriendlyApiError('Sesi ujian tidak ditemukan.', 404, false, 'NOT_FOUND_404');
  }

  if (session.status === 'ACTIVE') {
    if (displayAnswers && typeof displayAnswers === 'object') {
      mapDisplayAnswersToOriginal(session, displayAnswers);
    }
    session.status = 'COMPLETED';
    session.finishedAt = new Date().toISOString();
    session.resultSummary = evaluateSkdAnswers(CPNS_QUESTIONS, session.answers);
    db.saveExamSession(session);
  }

  const tx = db.getTransaction(session.merchantOrderId);
  return {
    status: session.status,
    finishedAt: session.finishedAt || new Date().toISOString(),
    tabViolations: session.tabViolations,
    resultSummary: session.resultSummary ?? evaluateSkdAnswers(CPNS_QUESTIONS, session.answers),
    reviewItems: buildReviewItemsForSession(session),
    quotaRemaining: tx?.quotaRemaining ?? 0,
  };
}

// ======================= ADMIN TOKEN GENERATOR (/admin-token) =======================

function hashAdminPassword(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 64).toString('hex');
}

export function getAdminAuthStatus(
  db: CpnsDatabase = defaultCpnsDb,
  env: NodeJS.ProcessEnv = process.env
): {
  mode: 'env_secret' | 'claimed_password' | 'needs_setup';
} {
  const envSecret = (env.AUTH_SESSION_SECRET || '').trim();
  if (envSecret.length >= 6) {
    return { mode: 'env_secret' };
  }
  const existing = db.getAdminCredential();
  if (existing) {
    return { mode: 'claimed_password' };
  }
  return { mode: 'needs_setup' };
}

export function setupInitialAdminPassword(
  passwordRaw: unknown,
  db: CpnsDatabase = defaultCpnsDb,
  env: NodeJS.ProcessEnv = process.env
): { adminToken: string } {
  const status = getAdminAuthStatus(db, env);
  if (status.mode !== 'needs_setup') {
    throw new FriendlyApiError(
      'Kata sandi Admin sudah ditetapkan. Silakan masuk menggunakan kata sandi terdaftar.',
      409,
      false,
      'VALIDATION_400'
    );
  }
  const password = String(passwordRaw ?? '').trim();
  if (password.length < 8) {
    throw new FriendlyApiError(
      'Kata sandi Admin awal minimal 8 karakter.',
      400,
      false,
      'VALIDATION_400'
    );
  }
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = hashAdminPassword(password, salt);
  db.setAdminCredential({ salt, hash, claimedAt: new Date().toISOString() });

  const adminToken = signToken(
    { role: 'super_admin', exp: Date.now() + 12 * 3600 * 1000 },
    'cpns_admin',
    env
  );
  return { adminToken };
}

export function loginAdminTokenConsole(
  passwordRaw: unknown,
  db: CpnsDatabase = defaultCpnsDb,
  env: NodeJS.ProcessEnv = process.env
): { adminToken: string } {
  const password = String(passwordRaw ?? '').trim();
  if (!password) {
    throw new FriendlyApiError('Kata sandi Admin wajib diisi.', 400, false, 'VALIDATION_400');
  }

  const envSecret = (env.AUTH_SESSION_SECRET || '').trim();
  if (envSecret.length >= 6) {
    const bufA = Buffer.from(password, 'utf8');
    const bufB = Buffer.from(envSecret, 'utf8');
    if (bufA.length !== bufB.length || !crypto.timingSafeEqual(bufA, bufB)) {
      throw new FriendlyApiError('Kata sandi Admin tidak sesuai.', 401, false, 'AUTH_401');
    }
    return {
      adminToken: signToken(
        { role: 'super_admin', exp: Date.now() + 12 * 3600 * 1000 },
        'cpns_admin',
        env
      ),
    };
  }

  const cred = db.getAdminCredential();
  if (!cred) {
    throw new FriendlyApiError(
      'Kata sandi Admin belum diatur. Tetapkan kata sandi awal terlebih dahulu.',
      401,
      false,
      'AUTH_401'
    );
  }

  const cand = Buffer.from(hashAdminPassword(password, cred.salt), 'hex');
  const stored = Buffer.from(cred.hash, 'hex');
  if (cand.length !== stored.length || !crypto.timingSafeEqual(cand, stored)) {
    throw new FriendlyApiError('Kata sandi Admin tidak sesuai.', 401, false, 'AUTH_401');
  }

  return {
    adminToken: signToken(
      { role: 'super_admin', exp: Date.now() + 12 * 3600 * 1000 },
      'cpns_admin',
      env
    ),
  };
}

export function verifyAdminBearer(
  authHeader: string | undefined,
  env: NodeJS.ProcessEnv = process.env
): void {
  const raw = String(authHeader ?? '').trim();
  const token = raw.toLowerCase().startsWith('bearer ') ? raw.slice(7).trim() : '';
  if (!token) {
    throw new FriendlyApiError('Otorisasi Admin diperlukan.', 401, false, 'AUTH_401');
  }
  const decoded = verifyToken<{ role?: string; exp?: number }>(token, 'cpns_admin', env);
  if (
    !decoded ||
    decoded.role !== 'super_admin' ||
    !decoded.exp ||
    Date.now() > decoded.exp
  ) {
    throw new FriendlyApiError('Sesi Admin telah berakhir. Silakan login kembali.', 401, false, 'AUTH_401');
  }
}

export function adminListRecords(db: CpnsDatabase = defaultCpnsDb) {
  const usersById = new Map(db.listUsers().map((u) => [u.userId, u]));
  const cpnsTransactions = db.listAllTransactions().map((tx) => ({
    ...tx,
    user: usersById.get(tx.userId) ?? null,
  }));
  const sipaduTokens = db.listSipaduAdminTokens();
  const qrisTransactions = db.listQrisTransactions();
  return { cpnsTransactions, sipaduTokens, qrisTransactions };
}

export function adminGenerateToken(
  input: {
    mode?: 'approve_cpns_order' | 'direct_cpns' | 'direct_sipadu';
    merchantOrderId?: unknown;
    email?: unknown;
    namaLengkap?: unknown;
    whatsapp?: unknown;
    schoolName?: unknown;
    cpnsSku?: unknown;
    sipaduSku?: unknown;
  },
  db: CpnsDatabase = defaultCpnsDb,
  env: NodeJS.ProcessEnv = process.env
): {
  tokenType: 'CPNS2026' | 'SIPADU';
  token: string;
  merchantOrderId: string;
  detail: string;
} {
  const mode = input.mode ?? 'approve_cpns_order';

  if (mode === 'approve_cpns_order') {
    const orderId = String(input.merchantOrderId ?? '').trim();
    const tx = db.getTransaction(orderId);
    if (!tx) {
      throw new FriendlyApiError(
        `Transaksi ${orderId} tidak ditemukan.`,
        404,
        false,
        'NOT_FOUND_404'
      );
    }
    tx.paymentMethod = tx.paymentMethod === 'MANUAL' ? 'MANUAL' : 'ADMIN';
    const updated = finalizePaidCpnsTransaction(tx, `ADMIN-${Date.now()}`, db);
    return {
      tokenType: 'CPNS2026',
      token: updated.token!,
      merchantOrderId: updated.merchantOrderId,
      detail: `${updated.packageName} (${updated.quotaRemaining}x percobaan) diaktifkan.`,
    };
  }

  if (mode === 'direct_cpns') {
    const pkgSku: CpnsPackageSku = isValidCpnsPackageSku(input.cpnsSku)
      ? input.cpnsSku
      : 'CPNS_REGULER';
    const pkg = CPNS_PACKAGES[pkgSku];
    const emailRaw = String(input.email ?? '').trim();
    const emailNorm = normalizeEmail(emailRaw);
    if (!isValidEmail(emailNorm)) {
      throw new FriendlyApiError('Email peserta wajib diisi untuk mengikat token CPNS.', 400, false, 'VALIDATION_400');
    }

    let user = db.getUserByEmailNorm(emailNorm);
    if (!user) {
      const namaLengkap = String(input.namaLengkap ?? '').trim();
      const waRaw = String(input.whatsapp ?? '').trim();
      const waNorm = normalizeWhatsapp(waRaw);
      if (namaLengkap.length < 3 || !isValidWhatsapp(waNorm)) {
        throw new FriendlyApiError(
          'Email peserta belum terdaftar. Lengkapi Nama Lengkap dan Nomor WhatsApp untuk mendaftarkan dan mengikat token.',
          400,
          false,
          'VALIDATION_400'
        );
      }
      user = db.saveUser({
        userId: `CPNSU-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
        namaLengkap,
        email: emailRaw,
        emailNorm,
        whatsapp: waRaw,
        whatsappNorm: waNorm,
        createdAt: new Date().toISOString(),
      });
    }

    const nowMs = Date.now();
    const merchantOrderId = `CPNS-ADM-${nowMs}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
    const token = generateUniqueAccessToken('CPNS2026', db);
    const tx: CpnsTransactionRecord = {
      merchantOrderId,
      userId: user.userId,
      packageSku: pkg.sku,
      packageName: pkg.name,
      amount: pkg.amount,
      quotaTotal: pkg.quota,
      quotaRemaining: pkg.quota,
      status: 'PAID',
      token,
      paymentMethod: 'ADMIN',
      paymentUrl: null,
      qrString: null,
      reference: `ADMIN-${nowMs}`,
      createdAt: new Date(nowMs).toISOString(),
      paidAt: new Date(nowMs).toISOString(),
    };
    db.saveTransaction(tx);
    return {
      tokenType: 'CPNS2026',
      token,
      merchantOrderId,
      detail: `Token ${token} terikat ke ${user.email} (${pkg.name} · ${pkg.quota}x percobaan).`,
    };
  }

  // direct_sipadu
  const sipaduSku: PaymentSku = isValidPaymentSku(input.sipaduSku)
    ? input.sipaduSku
    : 'TEACHER_YEARLY';
  const emailRaw = String(input.email ?? '').trim();
  if (!isValidEmail(normalizeEmail(emailRaw))) {
    throw new FriendlyApiError('Email penerima lisensi SIPADU wajib diisi.', 400, false, 'VALIDATION_400');
  }
  const targetName = String(input.namaLengkap ?? 'Pengguna SIPADU').trim() || 'Pengguna SIPADU';
  const schoolName = String(input.schoolName ?? 'Satuan Pendidikan').trim() || 'Satuan Pendidikan';
  const nowMs = Date.now();
  const merchantOrderId = `SIPADU-ADM-${nowMs}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
  const token = generateUniqueAccessToken('SIPADU', db);
  const pricing = SKU_PRICING[sipaduSku];

  const signingSecret = getPaymentTokenSecret(env) || getSigningSecret(env);
  const subscriptionExpiresAt = pricing.durationMs
    ? new Date(nowMs + pricing.durationMs).toISOString()
    : undefined;
  const receiptToken = issueReceiptToken(
    {
      merchantOrderId,
      sku: sipaduSku,
      documentId: `SUB-${sipaduSku}-${merchantOrderId}`,
      unlockedDocumentIds: [`SUB-${sipaduSku}-${merchantOrderId}`],
      amount: pricing.amount,
      reference: token,
      paidAt: new Date(nowMs).toISOString(),
      subscriptionExpiresAt,
    },
    signingSecret
  );

  const rec: SipaduAdminTokenRecord = {
    token,
    sku: sipaduSku,
    targetEmail: emailRaw,
    targetName,
    schoolName,
    merchantOrderId,
    status: 'ACTIVE',
    createdAt: new Date(nowMs).toISOString(),
    usedAt: null,
    receiptToken,
  };
  db.saveSipaduAdminToken(rec);

  return {
    tokenType: 'SIPADU',
    token,
    merchantOrderId,
    detail: `Token sekali pakai ${token} untuk ${pricing.label} (${emailRaw}).`,
  };
}

export function redeemSipaduAdminToken(
  tokenInput: unknown,
  db: CpnsDatabase = defaultCpnsDb,
  env: NodeJS.ProcessEnv = process.env
): {
  valid: true;
  token: string;
  merchantOrderId: string;
  sku: PaymentSku;
  amount: number;
  targetEmail: string;
  targetName: string;
  schoolName: string;
  receiptToken: string;
} {
  const token = String(tokenInput ?? '').trim().toUpperCase();
  let rec = db.getSipaduAdminToken(token);

  if (!rec) {
    const stateless = verifyStatelessActiveToken(token, env);
    if (stateless && stateless.tokenType === 'SIPADU' && isValidPaymentSku(stateless.sku)) {
      const localQris = db.getQrisTransaction(stateless.idTransaksi);
      if (localQris && localQris.status !== 'LUNAS') {
        throw new FriendlyApiError(
          'Transaksi untuk token ini belum disetujui (masih PENDING).',
          409,
          false,
          'TOKEN_EXHAUSTED'
        );
      }
      const signingSecret = getPaymentTokenSecret(env) || getSigningSecret(env);
      const docId = stateless.documentId || `DOC-${stateless.sku}`;
      const receiptToken = issueReceiptToken(
        {
          merchantOrderId: stateless.idTransaksi,
          sku: stateless.sku,
          documentId: docId,
          unlockedDocumentIds: stateless.unlockedDocumentIds || [docId],
          schoolKey: stateless.schoolKey,
          amount: stateless.amount,
          reference: token,
          paidAt: stateless.paidAt,
          subscriptionExpiresAt: stateless.subscriptionExpiresAt,
        },
        signingSecret
      );
      rec = {
        token,
        sku: stateless.sku,
        targetEmail: 'qris-buyer',
        targetName: 'Pembeli SIPADU',
        schoolName: stateless.schoolKey || stateless.paketLabel || 'Satuan Pendidikan',
        merchantOrderId: stateless.idTransaksi,
        status: 'ACTIVE',
        createdAt: stateless.paidAt,
        usedAt: null,
        receiptToken,
      };
    }
  }

  if (!rec) {
    throw new FriendlyApiError('Token SIPADU tidak ditemukan.', 404, false, 'NOT_FOUND_404');
  }
  if (rec.status !== 'ACTIVE') {
    throw new FriendlyApiError(
      'Token SIPADU ini sudah pernah digunakan atau dibatalkan (hangus setelah dipakai).',
      409,
      false,
      'TOKEN_EXHAUSTED'
    );
  }
  rec.status = 'USED';
  rec.usedAt = new Date().toISOString();
  db.saveSipaduAdminToken(rec);

  return {
    valid: true,
    token: rec.token,
    merchantOrderId: rec.merchantOrderId,
    sku: rec.sku,
    amount: SKU_PRICING[rec.sku].amount,
    targetEmail: rec.targetEmail,
    targetName: rec.targetName,
    schoolName: rec.schoolName,
    receiptToken: rec.receiptToken || rec.token,
  };
}
