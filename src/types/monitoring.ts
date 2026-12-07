export interface UserIdentity {
  deviceId: string;
  namaLengkap: string;
  asalSekolah: string;
  kontak: string;
  firstAccessAt: string;
  lastAccessAt: string;
  deviceInfo: string;
  documentCount: number;
}

export interface MonitoredUserRecord extends UserIdentity {
  status: 'Aman' | 'Diblokir';
  banReason?: string;
}

export interface SecurityViolationLog {
  id: string;
  timestamp: string;
  deviceId: string;
  namaLengkap: string;
  asalSekolah: string;
  jenisPelanggaran: string;
  detail: string;
  domain: string;
}

export interface DeviceSecurityState {
  deviceId: string;
  violationCount: number;
  isBanned: boolean;
  banReason?: string;
  bannedAt?: string;
}

export type FeedbackCategory = 'Saran Fitur' | 'Lapor Bug-Error' | 'Pertanyaan';

export interface FeedbackReport {
  id: string;
  timestamp: string;
  deviceId: string;
  namaLengkap: string;
  asalSekolah: string;
  kategori: FeedbackCategory;
  pesan: string;
}

export interface AnalyticsSummary {
  totalPageViews: number;
  featureCounts: Record<string, number>;
  funnelCounts: Record<string, number>;
  exitCounts: Record<string, number>;
  gaMeasurementId: string;
}
