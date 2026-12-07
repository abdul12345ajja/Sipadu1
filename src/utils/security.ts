import type { MonitoredUserRecord, UserIdentity } from '../types/monitoring.ts';

// Base64 encoding of "Abdul Patah Haris, S.Pd.I."
export const AUTHOR_NAME_B64 = 'QWJkdWwgUGF0YWggSGFyaXMsIFMuUGQuSS4=';

export function decodeAuthorIdentity(b64: string = AUTHOR_NAME_B64): string {
  if (typeof globalThis.atob === 'function') {
    const binary = globalThis.atob(b64);
    const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
    return new TextDecoder().decode(bytes);
  }
  return Buffer.from(b64, 'base64').toString('utf8');
}

export const EXPECTED_AUTHOR_NAME = decodeAuthorIdentity(AUTHOR_NAME_B64);

export const PRINT_DOCX_WATERMARK = `Disusun menggunakan Aplikasi SIPADU — © ${EXPECTED_AUTHOR_NAME}`;

function matchesHostOrSubdomain(hostname: string, baseDomain: string): boolean {
  return hostname === baseDomain || hostname.endsWith(`.${baseDomain}`);
}

export function isAiStudioPreviewHost(hostname: string): boolean {
  const clean = hostname.trim().toLowerCase().replace(/\.+$/, '');
  if (!clean) return false;
  return (
    matchesHostOrSubdomain(clean, 'aistudio.google.com') ||
    matchesHostOrSubdomain(clean, 'usercontent.goog')
  );
}

export function isAuthorizedDomain(hostname: string): boolean {
  const clean = hostname.trim().toLowerCase().replace(/\.+$/, '');
  if (!clean) return false;
  if (clean === 'localhost' || clean === '127.0.0.1' || clean === '[::1]') {
    return true;
  }
  if (isAiStudioPreviewHost(clean)) {
    return true;
  }
  if (matchesHostOrSubdomain(clean, 'sipadu.my.id')) {
    return true;
  }
  if (
    clean.endsWith('.run.app') ||
    clean.endsWith('.web.app') ||
    clean.endsWith('.firebaseapp.com') ||
    clean.endsWith('.vercel.app') ||
    clean.endsWith('.vercel.sh')
  ) {
    return true;
  }
  return false;
}


export function isValidWebhookUrl(rawUrl: string): { valid: boolean; reason?: string } {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return { valid: true };
  }
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { valid: false, reason: 'Format URL webhook tidak valid.' };
  }
  if (parsed.protocol !== 'https:') {
    return { valid: false, reason: 'URL webhook harus menggunakan protokol HTTPS.' };
  }
  const host = parsed.hostname.toLowerCase();
  const isPrivateOrLocal =
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host === '0.0.0.0' ||
    host === '[::1]' ||
    host === '169.254.169.254' ||
    host.startsWith('10.') ||
    host.startsWith('192.168.') ||
    /^172\.(1[6-9]|2\d|3[0-1])\./.test(host) ||
    host.endsWith('.local') ||
    host.endsWith('.internal');

  if (isPrivateOrLocal) {
    return { valid: false, reason: 'Alamat jaringan lokal atau internal tidak diizinkan.' };
  }

  return { valid: true };
}

export function validateGatekeeperInput(data: {
  namaLengkap: string;
  asalSekolah: string;
  kontak: string;
}): { valid: boolean; errors: { namaLengkap?: string; asalSekolah?: string; kontak?: string } } {
  const errors: { namaLengkap?: string; asalSekolah?: string; kontak?: string } = {};
  if (!data.namaLengkap.trim() || data.namaLengkap.trim().length < 3) {
    errors.namaLengkap = 'Nama lengkap & gelar wajib diisi minimal 3 karakter.';
  }
  if (!data.asalSekolah.trim() || data.asalSekolah.trim().length < 3) {
    errors.asalSekolah = 'Asal sekolah / instansi wajib diisi.';
  }
  if (!data.kontak.trim() || data.kontak.trim().length < 6) {
    errors.kontak = 'Nomor WhatsApp atau Email aktif wajib diisi.';
  }
  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function detectBrowserSummary(userAgent: string): string {
  const ua = userAgent || '';
  let browser = 'Browser Lainnya';
  if (ua.includes('Edg/')) browser = 'Microsoft Edge';
  else if (ua.includes('Chrome/')) browser = 'Google Chrome';
  else if (ua.includes('Firefox/')) browser = 'Mozilla Firefox';
  else if (ua.includes('Safari/')) browser = 'Apple Safari';

  let os = 'Desktop';
  if (ua.includes('Android')) os = 'Android';
  else if (ua.includes('iPhone') || ua.includes('iPad')) os = 'iOS';
  else if (ua.includes('Windows')) os = 'Windows';
  else if (ua.includes('Mac OS')) os = 'macOS';
  else if (ua.includes('Linux')) os = 'Linux';

  return `${browser} · ${os}`;
}

export function escapeCsvCell(value: string | number): string {
  const str = String(value ?? '');
  // Guard against spreadsheet formula injection (=, +, -, @)
  const safeStr = /^[=+\-@]/.test(str) ? `'${str}` : str;
  if (safeStr.includes(',') || safeStr.includes('"') || safeStr.includes('\n')) {
    return `"${safeStr.replace(/"/g, '""')}"`;
  }
  return safeStr;
}

export function generateUsersCsv(users: MonitoredUserRecord[]): string {
  const headers = [
    'Device ID',
    'Nama Lengkap & Gelar',
    'Asal Sekolah / Instansi',
    'WhatsApp / Email',
    'Perangkat / Browser',
    'Waktu Akses Pertama',
    'Waktu Akses Terakhir',
    'Jumlah Dokumen Dihasilkan',
    'Status',
    'Alasan Blokir',
  ];
  const lines = [
    headers.map(escapeCsvCell).join(','),
    ...users.map((u) =>
      [
        u.deviceId,
        u.namaLengkap,
        u.asalSekolah,
        u.kontak,
        u.deviceInfo,
        u.firstAccessAt,
        u.lastAccessAt,
        u.documentCount,
        u.status,
        u.banReason ?? '-',
      ]
        .map(escapeCsvCell)
        .join(',')
    ),
  ];
  return lines.join('\n');
}

export function isDevToolsShortcut(e: {
  key: string;
  ctrlKey: boolean;
  shiftKey: boolean;
  metaKey: boolean;
  altKey: boolean;
}): boolean {
  const key = (e.key || '').toUpperCase();
  if (key === 'F12') return true;
  if ((e.ctrlKey || e.metaKey) && e.shiftKey && ['I', 'J', 'C'].includes(key)) {
    return true;
  }
  if ((e.ctrlKey || e.metaKey) && e.altKey && ['I', 'J', 'C'].includes(key)) {
    return true;
  }
  if ((e.ctrlKey || e.metaKey) && key === 'U') {
    return true;
  }
  return false;
}

export function isValidGaMeasurementId(rawId: string): {
  valid: boolean;
  normalized: string;
  reason?: string;
} {
  const normalized = rawId.trim().toUpperCase();
  if (!normalized) {
    return { valid: true, normalized: '' };
  }
  if (!/^G-[A-Z0-9]{4,20}$/.test(normalized)) {
    return {
      valid: false,
      normalized,
      reason: 'Measurement ID GA4 harus berformat G-XXXXXXXXXX (huruf kapital & angka).',
    };
  }
  return { valid: true, normalized };
}

export type { UserIdentity };
