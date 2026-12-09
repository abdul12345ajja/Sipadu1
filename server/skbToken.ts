import crypto from 'node:crypto';
import { FriendlyApiError } from '../src/utils/apiClient.ts';

export interface SkdGraduationJwtPayload {
  typ: 'SKD_GRAD_SKB_V1';
  nama_peserta: string;
  jabatan: string;
  target_soal: 80 | 100;
  userId?: string;
  skdSessionId?: string;
  scores?: {
    twk: number;
    tiu: number;
    tkp: number;
    total: number;
  };
  iat: number;
  exp: number;
}

let cachedEphemeralJwtSecret: string | null = null;

function getSkbTokenSecret(env: NodeJS.ProcessEnv = process.env): string {
  const configured = (env.TOKEN_SECRET_KEY || env.AUTH_SESSION_SECRET || '').trim();
  if (configured.length >= 16) {
    return configured;
  }
  if (!cachedEphemeralJwtSecret) {
    cachedEphemeralJwtSecret = crypto.randomBytes(32).toString('hex');
  }
  return cachedEphemeralJwtSecret;
}

export function normalizeSkbTargetSoal(raw: unknown): 80 | 100 {
  const n = Number(raw);
  return n === 80 ? 80 : 100;
}

function safeEqualStrings(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

/**
 * Mints a standard HS256 JWT token signed with process.env.TOKEN_SECRET_KEY
 * containing participant name, target position (jabatan), and SKB question count (80 or 100).
 */
export function issueSkdGraduationJwtToken(
  params: {
    namaPeserta: string;
    jabatan: string;
    targetSoal: 80 | 100;
    userId?: string;
    skdSessionId?: string;
    scores?: { twk: number; tiu: number; tkp: number; total: number };
    ttlMs?: number;
  },
  env: NodeJS.ProcessEnv = process.env
): string {
  const secret = getSkbTokenSecret(env);
  const nowSec = Math.floor(Date.now() / 1000);
  const ttlSec = Math.floor((params.ttlMs ?? 30 * 24 * 60 * 60 * 1000) / 1000);

  const headerB64 = Buffer.from(
    JSON.stringify({ alg: 'HS256', typ: 'JWT' }),
    'utf8'
  ).toString('base64url');

  const payload: SkdGraduationJwtPayload = {
    typ: 'SKD_GRAD_SKB_V1',
    nama_peserta: String(params.namaPeserta || '').trim() || 'Peserta SKD CPNS',
    jabatan: String(params.jabatan || '').trim() || 'Analis Kebijakan Ahli Pertama',
    target_soal: normalizeSkbTargetSoal(params.targetSoal),
    ...(params.userId ? { userId: params.userId } : {}),
    ...(params.skdSessionId ? { skdSessionId: params.skdSessionId } : {}),
    ...(params.scores ? { scores: params.scores } : {}),
    iat: nowSec,
    exp: nowSec + ttlSec,
  };

  const payloadB64 = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const signingInput = `${headerB64}.${payloadB64}`;
  const sigB64 = crypto
    .createHmac('sha256', secret)
    .update(signingInput)
    .digest('base64url');

  return `${signingInput}.${sigB64}`;
}

export function verifySkdGraduationJwtToken(
  rawToken: unknown,
  env: NodeJS.ProcessEnv = process.env
): SkdGraduationJwtPayload {
  const token = String(rawToken ?? '').trim();
  if (!token) {
    throw new FriendlyApiError(
      'Masukkan kode Token Kelulusan SKD (JWT) terlebih dahulu atau pilih Mode Demo.',
      400,
      false,
      'VALIDATION_400'
    );
  }

  const parts = token.split('.');
  if (parts.length !== 3) {
    throw new FriendlyApiError(
      'Format token SKB tidak valid. Pastikan Anda menyalin seluruh kode JWT (3 bagian bertitik).',
      401,
      false,
      'AUTH_401'
    );
  }

  const [headerB64, payloadB64, sigB64] = parts;
  if (!headerB64 || !payloadB64 || !sigB64) {
    throw new FriendlyApiError('Token kelulusan SKB tidak lengkap.', 401, false, 'AUTH_401');
  }

  const secret = getSkbTokenSecret(env);
  const expectedSig = crypto
    .createHmac('sha256', secret)
    .update(`${headerB64}.${payloadB64}`)
    .digest('base64url');

  if (!safeEqualStrings(sigB64, expectedSig)) {
    throw new FriendlyApiError(
      'Tanda tangan Token Kelulusan SKB tidak valid atau token sudah dimodifikasi.',
      401,
      false,
      'AUTH_401'
    );
  }

  try {
    const parsedHeader = JSON.parse(Buffer.from(headerB64, 'base64url').toString('utf8')) as {
      alg?: string;
    };
    if (parsedHeader.alg !== 'HS256') {
      throw new Error('Invalid alg');
    }

    const parsedPayload = JSON.parse(
      Buffer.from(payloadB64, 'base64url').toString('utf8')
    ) as SkdGraduationJwtPayload;

    if (
      !parsedPayload ||
      parsedPayload.typ !== 'SKD_GRAD_SKB_V1' ||
      !parsedPayload.nama_peserta ||
      !parsedPayload.jabatan
    ) {
      throw new Error('Invalid payload');
    }

    const nowSec = Math.floor(Date.now() / 1000);
    if (parsedPayload.exp && nowSec > parsedPayload.exp) {
      throw new FriendlyApiError(
        'Token Kelulusan SKB telah melewati masa berlaku. Lakukan simulasi SKD ulang atau gunakan Mode Demo.',
        401,
        false,
        'AUTH_401'
      );
    }

    return {
      ...parsedPayload,
      target_soal: normalizeSkbTargetSoal(parsedPayload.target_soal),
    };
  } catch (err) {
    if (err instanceof FriendlyApiError) throw err;
    throw new FriendlyApiError(
      'Payload Token Kelulusan SKB tidak dapat dibaca atau rusak.',
      401,
      false,
      'AUTH_401'
    );
  }
}

/**
 * Encrypts & authenticates stateless SKB session snapshot using AES-256-GCM
 * derived from TOKEN_SECRET_KEY so answer keys never leak to the browser
 * and progress survives Vercel serverless cold-starts across requests.
 */
export function sealSkbSessionSnapshot<T>(
  snapshot: T,
  env: NodeJS.ProcessEnv = process.env
): string {
  const key = crypto
    .createHash('sha256')
    .update(`${getSkbTokenSecret(env)}:skb_aes_snapshot_v1`)
    .digest();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const plaintext = Buffer.from(JSON.stringify(snapshot), 'utf8');
  const encrypted = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  const tag = cipher.getAuthTag();
  return [
    iv.toString('base64url'),
    tag.toString('base64url'),
    encrypted.toString('base64url'),
  ].join('.');
}

export function unsealSkbSessionSnapshot<T>(
  sealed: unknown,
  env: NodeJS.ProcessEnv = process.env
): T | null {
  const raw = String(sealed ?? '').trim();
  const parts = raw.split('.');
  if (parts.length !== 3) return null;
  try {
    const iv = Buffer.from(parts[0], 'base64url');
    const tag = Buffer.from(parts[1], 'base64url');
    const ciphertext = Buffer.from(parts[2], 'base64url');
    if (iv.length !== 12 || tag.length !== 16) return null;

    const key = crypto
      .createHash('sha256')
      .update(`${getSkbTokenSecret(env)}:skb_aes_snapshot_v1`)
      .digest();
    const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
    decipher.setAuthTag(tag);
    const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
    return JSON.parse(decrypted.toString('utf8')) as T;
  } catch {
    return null;
  }
}

export interface SkbTokenProofPayload {
  typ: 'SKB_ACCESS_PROOF_V1';
  skbToken: string;
  userId: string;
  skdSessionId: string;
  namaPeserta: string;
  jabatan: string;
  jenjang: string;
  targetSoal: 80 | 100;
  passedAll: boolean;
  issuedAt: string;
}

/**
 * Generates an uppercase, trim-safe SKB token (e.g., SKB-8F3A19C2-4B7D)
 * deterministically signed from session & user data using TOKEN_SECRET_KEY.
 */
export function deriveDeterministicSkbAccessToken(
  params: {
    userId: string;
    skdSessionId: string;
    jabatan: string;
    jenjang?: string;
  },
  env: NodeJS.ProcessEnv = process.env
): string {
  const secret = getSkbTokenSecret(env);
  const digest = crypto
    .createHmac('sha256', `${secret}:skb_access_token_v1`)
    .update(
      `${params.userId.trim()}|${params.skdSessionId.trim()}|${params.jabatan.trim()}|${(params.jenjang || '').trim()}`
    )
    .digest('hex')
    .toUpperCase();
  return `SKB-${digest.slice(0, 8)}-${digest.slice(8, 12)}`;
}

/**
 * Seals an authenticated proof envelope for Vercel serverless cold-start compatibility
 * so an uppercase SKB token issued on Lambda A can be verified on Lambda B without shared disk.
 */
export function issueSkbTokenProof(
  record: Omit<SkbTokenProofPayload, 'typ'>,
  env: NodeJS.ProcessEnv = process.env
): string {
  const payload: SkbTokenProofPayload = {
    typ: 'SKB_ACCESS_PROOF_V1',
    ...record,
    skbToken: record.skbToken.trim().toUpperCase(),
    targetSoal: normalizeSkbTargetSoal(record.targetSoal),
  };
  return sealSkbSessionSnapshot(payload, env);
}

export function verifySkbTokenProof(
  rawInputToken: unknown,
  proofToken: unknown,
  env: NodeJS.ProcessEnv = process.env
): SkbTokenProofPayload | null {
  const norm = String(rawInputToken ?? '').trim().toUpperCase();
  if (!norm || !proofToken) return null;
  const parsed = unsealSkbSessionSnapshot<SkbTokenProofPayload>(proofToken, env);
  if (!parsed || parsed.typ !== 'SKB_ACCESS_PROOF_V1') return null;
  if (parsed.skbToken.trim().toUpperCase() !== norm) return null;
  return parsed;
}

