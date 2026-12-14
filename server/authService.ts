import crypto from 'node:crypto';
import type { UserRole } from '../src/types/schoolAdmin.ts';
import { FriendlyApiError } from '../src/utils/apiClient.ts';

export interface AuthUserProfile {
  userId: string;
  namaLengkap: string;
  kontak: string;
  primaryRole: UserRole;
  npsn: string;
  createdAt: string;
}

interface StoredAccountRecord {
  user: AuthUserProfile;
  salt: string;
  passwordHash: string;
}

const EPHEMERAL_SESSION_SECRET = crypto.randomBytes(32).toString('hex');

function getSessionSecret(): string {
  const fromEnv = (process.env.AUTH_SESSION_SECRET || '').trim();
  return fromEnv.length >= 16 ? fromEnv : EPHEMERAL_SESSION_SECRET;
}

const accountStore = new Map<string, StoredAccountRecord>();

function normalizeKontak(raw: unknown): string {
  return String(raw ?? '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '');
}

function isValidKontak(kontak: string): boolean {
  const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(kontak);
  const digits = kontak.replace(/[^\d]/g, '');
  const isPhone = /^(\+?62|0)8\d{7,12}$/.test(kontak) || (digits.length >= 9 && digits.length <= 15);
  return isEmail || isPhone;
}

function hashPassword(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 64).toString('hex');
}

function signHmac(payloadB64: string, purpose: 'session' | 'credential'): string {
  return crypto
    .createHmac('sha256', `${getSessionSecret()}:${purpose}`)
    .update(payloadB64)
    .digest('base64url');
}

function createSignedToken(payload: Record<string, unknown>, purpose: 'session' | 'credential'): string {
  const body = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = signHmac(body, purpose);
  return `${body}.${sig}`;
}

function verifySignedToken<T>(token: string, purpose: 'session' | 'credential'): T | null {
  const dotIdx = token.indexOf('.');
  if (dotIdx <= 0) return null;
  const body = token.slice(0, dotIdx);
  const sig = token.slice(dotIdx + 1);
  if (!body || !sig) return null;

  const expected = signHmac(body, purpose);
  const sigBuf = Buffer.from(sig, 'utf8');
  const expBuf = Buffer.from(expected, 'utf8');
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    return JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as T;
  } catch {
    return null;
  }
}

export function registerAccount(input: {
  namaLengkap?: unknown;
  kontak?: unknown;
  password?: unknown;
  primaryRole?: unknown;
  npsn?: unknown;
}): {
  user: AuthUserProfile;
  sessionToken: string;
  credentialProof: string;
} {
  const namaLengkap = String(input.namaLengkap ?? '').trim().slice(0, 120);
  const kontakRaw = String(input.kontak ?? '').trim().slice(0, 120);
  const kontak = normalizeKontak(kontakRaw);
  const password = String(input.password ?? '');
  const primaryRole: UserRole | null =
    input.primaryRole === 'principal' ||
    input.primaryRole === 'teacher' ||
    input.primaryRole === 'operator' ||
    input.primaryRole === 'siapbos'
      ? input.primaryRole
      : null;
  const npsn = String(input.npsn ?? '').replace(/\D+/g, '').slice(0, 8);

  if (namaLengkap.length < 3) {
    throw new FriendlyApiError(
      'Nama lengkap dan gelar wajib diisi minimal 3 karakter.',
      400,
      false,
      'VALIDATION_400'
    );
  }
  if (!isValidKontak(kontak)) {
    throw new FriendlyApiError(
      'Masukkan alamat Email atau Nomor WhatsApp aktif yang valid.',
      400,
      false,
      'VALIDATION_400'
    );
  }
  if (password.length < 8) {
    throw new FriendlyApiError(
      'Kata sandi wajib terdiri dari minimal 8 karakter.',
      400,
      false,
      'VALIDATION_400'
    );
  }
  if (!primaryRole) {
    throw new FriendlyApiError(
      'Pilih peran utama antara Kepala Sekolah, Guru, atau Operator Sekolah.',
      400,
      false,
      'VALIDATION_400'
    );
  }
  if (!/^\d{8}$/.test(npsn)) {
    throw new FriendlyApiError(
      'NPSN Sekolah wajib terdiri dari tepat 8 digit angka.',
      400,
      false,
      'VALIDATION_400'
    );
  }

  if (accountStore.has(kontak)) {
    throw new FriendlyApiError(
      'Email atau Nomor WhatsApp ini sudah terdaftar. Silakan masuk menggunakan kata sandi Anda.',
      409,
      false,
      'VALIDATION_400'
    );
  }

  const salt = crypto.randomBytes(16).toString('hex');
  const passwordHash = hashPassword(password, salt);
  const user: AuthUserProfile = {
    userId: `USR-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
    namaLengkap,
    kontak: kontakRaw,
    primaryRole,
    npsn,
    createdAt: new Date().toISOString(),
  };

  const record: StoredAccountRecord = { user, salt, passwordHash };
  accountStore.set(kontak, record);

  const sessionToken = createSignedToken(
    {
      user,
      exp: Date.now() + 30 * 24 * 60 * 60 * 1000,
    },
    'session'
  );

  const credentialProof = createSignedToken(
    {
      kontakNorm: kontak,
      user,
      salt,
      passwordHash,
    },
    'credential'
  );

  return { user, sessionToken, credentialProof };
}

export function loginAccount(input: {
  kontak?: unknown;
  password?: unknown;
  credentialProof?: unknown;
}): {
  user: AuthUserProfile;
  sessionToken: string;
} {
  const kontak = normalizeKontak(input.kontak);
  const password = String(input.password ?? '');

  if (!kontak || !password) {
    throw new FriendlyApiError(
      'Email/No. WhatsApp dan kata sandi wajib diisi.',
      400,
      false,
      'VALIDATION_400'
    );
  }

  let record = accountStore.get(kontak) ?? null;

  if (!record && typeof input.credentialProof === 'string' && input.credentialProof.trim()) {
    const verifiedProof = verifySignedToken<{
      kontakNorm: string;
      user: AuthUserProfile;
      salt: string;
      passwordHash: string;
    }>(input.credentialProof.trim(), 'credential');

    if (verifiedProof && verifiedProof.kontakNorm === kontak) {
      record = {
        user: verifiedProof.user,
        salt: verifiedProof.salt,
        passwordHash: verifiedProof.passwordHash,
      };
      accountStore.set(kontak, record);
    }
  }

  if (!record) {
    throw new FriendlyApiError(
      'Akun belum ditemukan atau kata sandi salah. Silakan daftar akun terlebih dahulu.',
      401,
      false,
      'AUTH_401'
    );
  }

  const candidateHash = hashPassword(password, record.salt);
  const candBuf = Buffer.from(candidateHash, 'hex');
  const storedBuf = Buffer.from(record.passwordHash, 'hex');
  if (candBuf.length !== storedBuf.length || !crypto.timingSafeEqual(candBuf, storedBuf)) {
    throw new FriendlyApiError(
      'Email/No. WhatsApp atau kata sandi yang Anda masukkan tidak sesuai.',
      401,
      false,
      'AUTH_401'
    );
  }

  const sessionToken = createSignedToken(
    {
      user: record.user,
      exp: Date.now() + 30 * 24 * 60 * 60 * 1000,
    },
    'session'
  );

  return { user: record.user, sessionToken };
}

export function verifyBearerSession(authHeader?: string): AuthUserProfile {
  const raw = String(authHeader ?? '').trim();
  const token = raw.toLowerCase().startsWith('bearer ') ? raw.slice(7).trim() : '';
  if (!token) {
    throw new FriendlyApiError('Sesi login tidak ditemukan.', 401, false, 'AUTH_401');
  }
  const decoded = verifySignedToken<{ user: AuthUserProfile; exp: number }>(token, 'session');
  if (!decoded || !decoded.user || !Number.isFinite(decoded.exp) || Date.now() > decoded.exp) {
    throw new FriendlyApiError('Sesi login telah berakhir. Silakan masuk kembali.', 401, false, 'AUTH_401');
  }
  return decoded.user;
}
