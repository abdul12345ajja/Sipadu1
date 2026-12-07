import type {
  AnalyticsSummary,
  FeedbackCategory,
  FeedbackReport,
  MonitoredUserRecord,
  SecurityViolationLog,
} from '../types/monitoring.ts';
import { isValidGaMeasurementId, isValidWebhookUrl } from '../utils/security.ts';

interface AnalyticsDatabase {
  totalPageViews: number;
  featureCounts: Record<string, number>;
  funnelCounts: Record<string, number>;
  exitCounts: Record<string, number>;
}

interface MonitoringDatabase {
  users: Record<string, MonitoredUserRecord>;
  securityLogs: SecurityViolationLog[];
  feedbackLogs: FeedbackReport[];
  analytics: AnalyticsDatabase;
  gaMeasurementId: string;
  webhookUrl: string;
  adminPinHash: string | null;
}

const STORAGE_KEY = 'perangkat_ajar_monitoring_db_v1';
const ADMIN_SESSION_KEY = 'perangkat_ajar_admin_session_v1';

function emptyAnalytics(): AnalyticsDatabase {
  return {
    totalPageViews: 0,
    featureCounts: {},
    funnelCounts: {},
    exitCounts: {},
  };
}

function emptyDb(): MonitoringDatabase {
  return {
    users: {},
    securityLogs: [],
    feedbackLogs: [],
    analytics: emptyAnalytics(),
    gaMeasurementId: '',
    webhookUrl: '',
    adminPinHash: null,
  };
}

function readDb(): MonitoringDatabase {
  if (typeof window === 'undefined' || !window.localStorage) {
    return emptyDb();
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyDb();
    const parsed = JSON.parse(raw) as Partial<MonitoringDatabase>;
    const rawAnalytics = parsed.analytics;
    return {
      users: parsed.users && typeof parsed.users === 'object' ? parsed.users : {},
      securityLogs: Array.isArray(parsed.securityLogs) ? parsed.securityLogs : [],
      feedbackLogs: Array.isArray(parsed.feedbackLogs) ? parsed.feedbackLogs : [],
      analytics:
        rawAnalytics && typeof rawAnalytics === 'object'
          ? {
              totalPageViews:
                typeof rawAnalytics.totalPageViews === 'number' ? rawAnalytics.totalPageViews : 0,
              featureCounts:
                rawAnalytics.featureCounts && typeof rawAnalytics.featureCounts === 'object'
                  ? rawAnalytics.featureCounts
                  : {},
              funnelCounts:
                rawAnalytics.funnelCounts && typeof rawAnalytics.funnelCounts === 'object'
                  ? rawAnalytics.funnelCounts
                  : {},
              exitCounts:
                rawAnalytics.exitCounts && typeof rawAnalytics.exitCounts === 'object'
                  ? rawAnalytics.exitCounts
                  : {},
            }
          : emptyAnalytics(),
      gaMeasurementId: typeof parsed.gaMeasurementId === 'string' ? parsed.gaMeasurementId : '',
      webhookUrl: typeof parsed.webhookUrl === 'string' ? parsed.webhookUrl : '',
      adminPinHash: typeof parsed.adminPinHash === 'string' ? parsed.adminPinHash : null,
    };
  } catch {
    return emptyDb();
  }
}

function writeDb(db: MonitoringDatabase): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  } catch {
    // Ignore storage quota errors
  }
}

function hashPinSync(pin: string): string {
  // Simple salted deterministic hash for browser-local PIN storage
  let h = 2166136261;
  const salted = `kurikulum_merdeka_${pin}`;
  for (let i = 0; i < salted.length; i += 1) {
    h ^= salted.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return `fnv1a_${(h >>> 0).toString(16)}`;
}

function issueLocalToken(): string {
  const token = `local-admin-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  if (typeof window !== 'undefined' && window.sessionStorage) {
    window.sessionStorage.setItem(ADMIN_SESSION_KEY, token);
  }
  return token;
}

export function getAdminAuthStatusLocal(): {
  configured: boolean;
  source: 'env' | 'claimed' | 'unclaimed';
} {
  const db = readDb();
  return db.adminPinHash
    ? { configured: true, source: 'claimed' }
    : { configured: false, source: 'unclaimed' };
}

export function claimInitialAdminPinLocal(pin: string): string {
  const db = readDb();
  if (db.adminPinHash) {
    throw new Error('PIN Admin sudah dikonfigurasi sebelumnya.');
  }
  const clean = pin.trim();
  if (clean.length < 4 || clean.length > 32) {
    throw new Error('PIN Admin minimal 4 karakter.');
  }
  db.adminPinHash = hashPinSync(clean);
  writeDb(db);
  return issueLocalToken();
}

export function verifyAdminLoginLocal(pin: string): string | null {
  const db = readDb();
  const clean = pin.trim();
  if (!clean || !db.adminPinHash) return null;
  return hashPinSync(clean) === db.adminPinHash ? issueLocalToken() : null;
}

export function revokeAdminTokenLocal(): void {
  if (typeof window !== 'undefined' && window.sessionStorage) {
    window.sessionStorage.removeItem(ADMIN_SESSION_KEY);
  }
}

export function registerOrUpdateUserLocal(input: {
  deviceId: string;
  namaLengkap: string;
  asalSekolah: string;
  kontak: string;
  deviceInfo: string;
  firstAccessAt?: string;
  documentCount?: number;
  clearStaleDomainBan?: boolean;
}): MonitoredUserRecord {
  const db = readDb();
  const now = new Date().toISOString();
  const existing = db.users[input.deviceId];
  const isStaleDomainBan =
    Boolean(input.clearStaleDomainBan) &&
    existing?.status === 'Diblokir' &&
    existing?.banReason === 'PERCOBAAN KLONING / DOMAIN TIDAK RESMI';
  const record: MonitoredUserRecord = {
    deviceId: input.deviceId,
    namaLengkap: input.namaLengkap.trim(),
    asalSekolah: input.asalSekolah.trim(),
    kontak: input.kontak.trim(),
    deviceInfo: input.deviceInfo.trim(),
    firstAccessAt: existing?.firstAccessAt ?? input.firstAccessAt ?? now,
    lastAccessAt: now,
    documentCount: Math.max(existing?.documentCount ?? 0, input.documentCount ?? 0),
    status: isStaleDomainBan ? 'Aman' : existing?.status ?? 'Aman',
    banReason: isStaleDomainBan ? undefined : existing?.banReason,
  };
  db.users[input.deviceId] = record;
  writeDb(db);
  return record;
}

export function incrementUserDocumentCountLocal(deviceId: string): MonitoredUserRecord | null {
  const db = readDb();
  const existing = db.users[deviceId];
  if (!existing) return null;
  existing.documentCount += 1;
  existing.lastAccessAt = new Date().toISOString();
  writeDb(db);
  return existing;
}

export function recordSecurityViolationLocal(input: {
  deviceId: string;
  namaLengkap?: string;
  asalSekolah?: string;
  jenisPelanggaran: string;
  detail: string;
  domain: string;
  shouldBan: boolean;
}): { log: SecurityViolationLog; userStatus: 'Aman' | 'Diblokir' } {
  const db = readDb();
  const now = new Date().toISOString();
  const existing = db.users[input.deviceId];

  const log: SecurityViolationLog = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    timestamp: now,
    deviceId: input.deviceId,
    namaLengkap: existing?.namaLengkap || input.namaLengkap || 'Pengguna Belum Terdaftar',
    asalSekolah: existing?.asalSekolah || input.asalSekolah || '-',
    jenisPelanggaran: input.jenisPelanggaran,
    detail: input.detail,
    domain: input.domain,
  };

  db.securityLogs = [log, ...db.securityLogs].slice(0, 100);

  if (input.shouldBan) {
    if (existing) {
      existing.status = 'Diblokir';
      existing.banReason = input.jenisPelanggaran;
      existing.lastAccessAt = now;
    } else {
      db.users[input.deviceId] = {
        deviceId: input.deviceId,
        namaLengkap: input.namaLengkap || 'Pengguna Anonim',
        asalSekolah: input.asalSekolah || '-',
        kontak: '-',
        deviceInfo: 'Browser Terdeteksi',
        firstAccessAt: now,
        lastAccessAt: now,
        documentCount: 0,
        status: 'Diblokir',
        banReason: input.jenisPelanggaran,
      };
    }
  }

  writeDb(db);
  return {
    log,
    userStatus: db.users[input.deviceId]?.status ?? (input.shouldBan ? 'Diblokir' : 'Aman'),
  };
}

export function recordFeedbackReportLocal(input: {
  deviceId: string;
  namaLengkap: string;
  asalSekolah: string;
  kategori: FeedbackCategory;
  pesan: string;
}): FeedbackReport {
  const db = readDb();
  const report: FeedbackReport = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    timestamp: new Date().toISOString(),
    deviceId: input.deviceId.slice(0, 80),
    namaLengkap: input.namaLengkap.trim().slice(0, 120),
    asalSekolah: input.asalSekolah.trim().slice(0, 140),
    kategori: input.kategori,
    pesan: input.pesan.trim().slice(0, 1500),
  };
  db.feedbackLogs = [report, ...db.feedbackLogs].slice(0, 200);
  writeDb(db);
  return report;
}

function sanitizeEventKey(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_:-]/g, '_')
    .slice(0, 64);
}

export function recordAnalyticsEventLocal(input: {
  category: 'feature' | 'funnel' | 'exit' | 'pageview';
  name: string;
}): void {
  const key = sanitizeEventKey(input.name);
  if (!key) return;
  const db = readDb();

  if (input.category === 'pageview') {
    db.analytics.totalPageViews += 1;
  } else if (input.category === 'feature') {
    db.analytics.featureCounts[key] = (db.analytics.featureCounts[key] || 0) + 1;
  } else if (input.category === 'funnel') {
    db.analytics.funnelCounts[key] = (db.analytics.funnelCounts[key] || 0) + 1;
  } else if (input.category === 'exit') {
    db.analytics.exitCounts[key] = (db.analytics.exitCounts[key] || 0) + 1;
  }

  writeDb(db);
}

export function getPublicAnalyticsConfigLocal(): { gaMeasurementId: string } {
  return { gaMeasurementId: readDb().gaMeasurementId || '' };
}

export function setGaMeasurementIdLocal(rawId: string): string {
  const check = isValidGaMeasurementId(rawId);
  if (!check.valid) {
    throw new Error(check.reason || 'Format Measurement ID GA4 tidak valid.');
  }
  const db = readDb();
  db.gaMeasurementId = check.normalized;
  writeDb(db);
  return db.gaMeasurementId;
}

export function clearStaleDomainBanLocal(deviceId: string): boolean {
  const db = readDb();
  const user = db.users[deviceId];
  if (!user) return false;
  if (user.status === 'Diblokir' && user.banReason === 'PERCOBAAN KLONING / DOMAIN TIDAK RESMI') {
    user.status = 'Aman';
    user.banReason = undefined;
    user.lastAccessAt = new Date().toISOString();
    writeDb(db);
    return true;
  }
  return false;
}

export function getDeviceStatusLocal(deviceId: string): {
  status: 'Aman' | 'Diblokir';
  banReason?: string;
} {
  const user = readDb().users[deviceId];
  if (!user) return { status: 'Aman' };
  return { status: user.status, banReason: user.banReason };
}

export function setUserBanStatusLocal(
  deviceId: string,
  banned: boolean,
  reason?: string
): MonitoredUserRecord | null {
  const db = readDb();
  const user = db.users[deviceId];
  if (!user) return null;
  user.status = banned ? 'Diblokir' : 'Aman';
  user.banReason = banned ? reason || 'Diblokir manual oleh Admin' : undefined;
  user.lastAccessAt = new Date().toISOString();
  writeDb(db);
  return user;
}

export function setWebhookUrlLocal(url: string): string {
  const check = isValidWebhookUrl(url);
  if (!check.valid) {
    throw new Error(check.reason || 'URL webhook tidak valid.');
  }
  const db = readDb();
  db.webhookUrl = url.trim();
  writeDb(db);
  return db.webhookUrl;
}

export function getAdminDashboardDataLocal(): {
  users: MonitoredUserRecord[];
  securityLogs: SecurityViolationLog[];
  feedbackLogs: FeedbackReport[];
  analytics: AnalyticsSummary;
  webhookUrl: string;
} {
  const db = readDb();
  const users = Object.values(db.users).sort((a, b) =>
    b.lastAccessAt.localeCompare(a.lastAccessAt)
  );
  return {
    users,
    securityLogs: db.securityLogs,
    feedbackLogs: db.feedbackLogs,
    analytics: {
      ...db.analytics,
      gaMeasurementId: db.gaMeasurementId,
    },
    webhookUrl: db.webhookUrl,
  };
}
