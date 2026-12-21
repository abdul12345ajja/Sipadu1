import { SHARED_SKU_AMOUNTS } from '../config/pricing.ts';
import type {
  ActiveSchoolPrintContext,
  DocumentTier,
  LockedFieldsSnapshot,
  PaymentSku,
  UserRole,
  VerifiedPaymentReceipt,
} from '../types/schoolAdmin.ts';

export const TIER_INFO: Record<
  DocumentTier | PaymentSku,
  {
    sku: DocumentTier | PaymentSku;
    amount: number;
    shortPrice: string;
    badgeLabel: string;
    title: string;
    description: string;
    durationDays?: number;
    scopeUnlock: 'free' | 'single_doc' | 'teacher_mapel' | 'principal_all' | 'teacher_all' | 'school_all';
  }
> = {
  FREE: {
    sku: 'FREE',
    amount: SHARED_SKU_AMOUNTS.FREE,
    shortPrice: 'GRATIS',
    badgeLabel: 'Gratis (Rp 0)',
    title: 'Jadwal Mengajar Guru (Gratis)',
    description: 'Gratis cetak & unduh PDF kapan saja tanpa pembayaran.',
    scopeUnlock: 'free',
  },
  TIER_2K: {
    sku: 'TIER_2K',
    amount: SHARED_SKU_AMOUNTS.TIER_2K,
    shortPrice: 'Rp 2.000',
    badgeLabel: 'Eceran · Rp 2.000',
    title: 'Capaian Pembelajaran (CP) Satuan',
    description: 'Berlaku 1 dokumen Capaian Pembelajaran (CP) BSKAP 046 / KMA sesuai fase.',
    scopeUnlock: 'single_doc',
  },
  TIER_3K: {
    sku: 'TIER_3K',
    amount: SHARED_SKU_AMOUNTS.TIER_3K,
    shortPrice: 'Rp 3.000',
    badgeLabel: 'Eceran · Rp 3.000',
    title: 'Dokumen Guru Ringan (Satuan)',
    description:
      'Berlaku 1 dokumen (Tujuan Pembelajaran, Program Tahunan, Program Semester, atau Absensi & Nilai).',
    scopeUnlock: 'single_doc',
  },
  TIER_4K: {
    sku: 'TIER_4K',
    amount: SHARED_SKU_AMOUNTS.TIER_4K,
    shortPrice: 'Rp 4.000',
    badgeLabel: 'Eceran · Rp 4.000',
    title: 'Alur Tujuan Pembelajaran (ATP) Satuan',
    description: 'Berlaku 1 dokumen Alur Tujuan Pembelajaran (ATP) / Silabus lengkap dengan JP & Profil Lulusan.',
    scopeUnlock: 'single_doc',
  },
  TIER_8K: {
    sku: 'TIER_8K',
    amount: SHARED_SKU_AMOUNTS.TIER_8K,
    shortPrice: 'Rp 8.000',
    badgeLabel: 'Eceran · Rp 8.000',
    title: 'Dokumen Guru Menengah (Satuan)',
    description:
      'Berlaku 1 dokumen (KKTP/KBM, Jurnal Mengajar Harian, Analisis Hasil & Remedial, atau Administrasi Wali Kelas & BK).',
    scopeUnlock: 'single_doc',
  },
  TIER_15K: {
    sku: 'TIER_15K',
    amount: SHARED_SKU_AMOUNTS.TIER_15K,
    shortPrice: 'Rp 15.000',
    badgeLabel: 'Eceran · Rp 15.000',
    title: 'Dokumen Guru Lengkap (Satuan)',
    description:
      'Berlaku 1 dokumen lengkap (Modul Ajar/RPP Pembelajaran Mendalam + LKPD + Rubrik atau Paket Soal Ujian 4 Bagian).',
    scopeUnlock: 'single_doc',
  },
  TIER_35K: {
    sku: 'TIER_35K',
    amount: SHARED_SKU_AMOUNTS.TIER_35K,
    shortPrice: 'Rp 35.000',
    badgeLabel: 'KS Manajerial · Rp 35.000',
    title: 'Dokumen Manajerial Kepala Sekolah/Madrasah',
    description:
      'Berlaku 1 dokumen (SK Pembagian Tugas & Struktur Org, Kehadiran & Mutasi, Kaldik & Jadwal Induk, atau Supervisi/PKG).',
    scopeUnlock: 'single_doc',
  },
  TIER_100K: {
    sku: 'TIER_100K',
    amount: SHARED_SKU_AMOUNTS.TIER_100K,
    shortPrice: 'Rp 100.000',
    badgeLabel: 'KS Strategis · Rp 100.000',
    title: 'Dokumen Strategis & KSP Kepala Sekolah/Madrasah',
    description:
      'Berlaku 1 dokumen lengkap (RKJM 4 Tahunan, RKT, RKAS Dana BOS, Dokumen 1 KSP/KOM 7 Bab + 6 Lampiran, atau EDS/Rapor Pendidikan).',
    scopeUnlock: 'single_doc',
  },
  BUNDLE_MAPEL_TEACHER: {
    sku: 'BUNDLE_MAPEL_TEACHER',
    amount: SHARED_SKU_AMOUNTS.BUNDLE_MAPEL_TEACHER,
    shortPrice: 'Rp 60.000',
    badgeLabel: 'Paket Guru 1 Mapel',
    title: 'Paket Guru 1 Mapel (13 Dokumen)',
    description:
      'Sekali bayar untuk 13 dokumen Guru pada 1 Mata Pelajaran, Nama Guru, Nama Sekolah, dan Tahun Ajaran terkunci (Anti-Transfer).',
    scopeUnlock: 'teacher_mapel',
  },
  TEACHER_YEARLY: {
    sku: 'TEACHER_YEARLY',
    amount: SHARED_SKU_AMOUNTS.TEACHER_YEARLY,
    shortPrice: 'Rp 150.000 / thn',
    badgeLabel: 'Guru Tahunan',
    title: 'Paket Guru Tahunan (1 Tahun / 365 Hari)',
    description:
      'Akses penuh seluruh dokumen Guru (sesuai Tipe Guru: Wali Kelas atau Mapel) selama 365 hari dengan kunci identitas Guru & Sekolah.',
    durationDays: 365,
    scopeUnlock: 'teacher_all',
  },
  BUNDLE_KEPSEK: {
    sku: 'BUNDLE_KEPSEK',
    amount: SHARED_SKU_AMOUNTS.BUNDLE_KEPSEK,
    shortPrice: 'Rp 170.000 / thn',
    badgeLabel: 'Bundling KS/KM',
    title: 'Paket Bundling Kepala Sekolah / Madrasah (9 Dokumen)',
    description:
      'Berlaku 1 Tahun (365 hari). Membuka seluruh 9 dokumen manajerial & strategis Kepala Sekolah/Madrasah dengan kunci identitas KS & Satuan Pendidikan.',
    durationDays: 365,
    scopeUnlock: 'principal_all',
  },
  SCHOOL_ALL_IN_ONE: {
    sku: 'SCHOOL_ALL_IN_ONE',
    amount: SHARED_SKU_AMOUNTS.SCHOOL_ALL_IN_ONE,
    shortPrice: 'Rp 2.000.000 / thn',
    badgeLabel: 'Satu Sekolah All-in-One',
    title: 'Paket Satu Sekolah / Madrasah All-in-One (1 Tahun)',
    description:
      'Akses penuh Kepala Sekolah/Madrasah + Seluruh Guru + Operator Sekolah + Ekspor Word (.docx) selama 365 hari dengan kunci NPSN & Sekolah.',
    durationDays: 365,
    scopeUnlock: 'school_all',
  },
};

export type SubscriptionLicenseSku =
  | 'BUNDLE_MAPEL_TEACHER'
  | 'TEACHER_YEARLY'
  | 'BUNDLE_KEPSEK'
  | 'SCHOOL_ALL_IN_ONE';

export const SUBSCRIPTION_SKUS: SubscriptionLicenseSku[] = [
  'BUNDLE_MAPEL_TEACHER',
  'TEACHER_YEARLY',
  'BUNDLE_KEPSEK',
  'SCHOOL_ALL_IN_ONE',
];

export function isSubscriptionSku(sku: unknown): sku is SubscriptionLicenseSku {
  return typeof sku === 'string' && SUBSCRIPTION_SKUS.includes(sku as SubscriptionLicenseSku);
}

function fnv1aHex(input: string, seed = 0x811c9dc5): string {
  let hash = seed >>> 0;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(16).padStart(8, '0');
}

function norm(v: unknown): string {
  return String(v ?? '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

export function computeScopedDocumentId(
  templateId: string,
  ownerScope: 'principal' | 'teacher',
  ctx: ActiveSchoolPrintContext
): string {
  const baseParts = [
    templateId,
    ownerScope,
    norm(ctx.npsn),
    norm(ctx.schoolName),
    norm(ctx.tahunAjaran),
    norm(ctx.semester),
    norm(ctx.jenjang),
  ];

  if (ownerScope === 'teacher') {
    baseParts.push(
      norm(ctx.teacherType),
      norm(ctx.activeTeacher?.id),
      norm(ctx.activeTeacher?.namaGuru),
      norm(ctx.activeTeacher?.nikNip),
      norm(ctx.activeTeacher?.jenjang),
      norm(ctx.activeTeacher?.fase),
      norm(ctx.activeTeacher?.kelas),
      norm(ctx.activeTeacher?.mataPelajaran)
    );
  }

  const raw = baseParts.join('|');
  const h1 = fnv1aHex(raw, 0x811c9dc5);
  const h2 = fnv1aHex(raw.split('').reverse().join(''), 0x9e3779b9);
  return `DOC-${templateId.toUpperCase()}-${h1}${h2}`.slice(0, 96);
}

export function computeSchoolKey(npsn: string, schoolName: string): string {
  const raw = `${norm(npsn)}|${norm(schoolName)}`;
  return `SCH-${fnv1aHex(raw, 0x811c9dc5)}`;
}

export function buildLockedFieldsSnapshotForSku(
  sku: PaymentSku,
  ctx: ActiveSchoolPrintContext
): LockedFieldsSnapshot | undefined {
  if (!isSubscriptionSku(sku)) return undefined;
  if (sku === 'BUNDLE_MAPEL_TEACHER') {
    return {
      mataPelajaran: ctx.activeTeacher.mataPelajaran.trim(),
      namaGuru: ctx.activeTeacher.namaGuru.trim(),
      schoolName: ctx.schoolName.trim(),
      tahunAjaran: ctx.tahunAjaran.trim(),
    };
  }
  if (sku === 'TEACHER_YEARLY') {
    return {
      namaGuru: ctx.activeTeacher.namaGuru.trim(),
      teacherType: ctx.teacherType,
      mataPelajaran:
        ctx.teacherType === 'bidang_studi' ? ctx.activeTeacher.mataPelajaran.trim() : undefined,
      schoolName: ctx.schoolName.trim(),
      namaKepalaSekolah: ctx.namaKepalaSekolah.trim(),
      tahunAjaran: ctx.tahunAjaran.trim(),
    };
  }
  if (sku === 'BUNDLE_KEPSEK') {
    return {
      namaKepalaSekolah: ctx.namaKepalaSekolah.trim(),
      schoolName: ctx.schoolName.trim(),
      tahunAjaran: ctx.tahunAjaran.trim(),
    };
  }
  if (sku === 'SCHOOL_ALL_IN_ONE') {
    return {
      schoolName: ctx.schoolName.trim(),
      npsn: ctx.npsn.trim(),
      tahunAjaran: ctx.tahunAjaran.trim(),
    };
  }
  return undefined;
}

export function isSubscriptionActive(
  sub: VerifiedPaymentReceipt | null | undefined,
  nowMs = Date.now()
): boolean {
  if (!sub || !isSubscriptionSku(sub.sku) || !sub.receiptToken) {
    return false;
  }
  // BUNDLE_MAPEL_TEACHER is a permanent 1-mapel bundle without time expiry
  if (sub.sku === 'BUNDLE_MAPEL_TEACHER') {
    return true;
  }
  if (!sub.subscriptionExpiresAt) {
    return false;
  }
  const expMs = Date.parse(sub.subscriptionExpiresAt);
  return Number.isFinite(expMs) && nowMs < expMs;
}

function matchesLockedField(lockedVal: string | undefined, currentVal: string | undefined): boolean {
  if (!lockedVal) return true;
  return norm(lockedVal) === norm(currentVal);
}

export function doesBundleCoverTeacherContext(
  sub: VerifiedPaymentReceipt,
  ctx: ActiveSchoolPrintContext
): boolean {
  const snap = sub.lockedFieldsSnapshot;
  if (!snap) return true;
  return (
    matchesLockedField(snap.mataPelajaran, ctx.activeTeacher.mataPelajaran) &&
    matchesLockedField(snap.namaGuru, ctx.activeTeacher.namaGuru) &&
    matchesLockedField(snap.schoolName, ctx.schoolName) &&
    matchesLockedField(snap.tahunAjaran, ctx.tahunAjaran)
  );
}

export function doesSubscriptionCoverScope(
  sub: VerifiedPaymentReceipt | null | undefined,
  ownerScope: UserRole,
  nowMs = Date.now(),
  ctx?: ActiveSchoolPrintContext
): boolean {
  if (!isSubscriptionActive(sub, nowMs) || !sub) return false;
  const snap = sub.lockedFieldsSnapshot;

  if (sub.sku === 'SCHOOL_ALL_IN_ONE') {
    if (ctx && snap) {
      return (
        matchesLockedField(snap.schoolName, ctx.schoolName) &&
        matchesLockedField(snap.npsn, ctx.npsn) &&
        matchesLockedField(snap.tahunAjaran, ctx.tahunAjaran)
      );
    }
    return true;
  }

  if (sub.sku === 'BUNDLE_KEPSEK') {
    if (ownerScope !== 'principal') return false;
    if (ctx && snap) {
      return (
        matchesLockedField(snap.namaKepalaSekolah, ctx.namaKepalaSekolah) &&
        matchesLockedField(snap.schoolName, ctx.schoolName) &&
        matchesLockedField(snap.tahunAjaran, ctx.tahunAjaran)
      );
    }
    return true;
  }

  if (sub.sku === 'TEACHER_YEARLY') {
    if (ownerScope !== 'teacher') return false;
    if (ctx && snap) {
      return (
        matchesLockedField(snap.namaGuru, ctx.activeTeacher.namaGuru) &&
        (!snap.teacherType || snap.teacherType === ctx.teacherType) &&
        (ctx.teacherType !== 'bidang_studi' ||
          matchesLockedField(snap.mataPelajaran, ctx.activeTeacher.mataPelajaran)) &&
        matchesLockedField(snap.schoolName, ctx.schoolName) &&
        matchesLockedField(snap.namaKepalaSekolah, ctx.namaKepalaSekolah) &&
        matchesLockedField(snap.tahunAjaran, ctx.tahunAjaran)
      );
    }
    return true;
  }

  if (sub.sku === 'BUNDLE_MAPEL_TEACHER') {
    if (ownerScope !== 'teacher') return false;
    if (ctx) {
      return doesBundleCoverTeacherContext(sub, ctx);
    }
    return true;
  }

  return false;
}

export interface ActiveFieldLocks {
  schoolName: boolean;
  npsn: boolean;
  tahunAjaran: boolean;
  namaKepalaSekolah: boolean;
  namaGuru: boolean;
  teacherType: boolean;
  mataPelajaran: boolean;
  activeMapelBundle?: VerifiedPaymentReceipt;
  activeLicenses: VerifiedPaymentReceipt[];
  lockSummaryLabels: string[];
}

export function computeActiveFieldLocks(
  subscriptions: VerifiedPaymentReceipt[],
  role: UserRole,
  nowMs = Date.now()
): ActiveFieldLocks {
  const active = subscriptions.filter((sub) => isSubscriptionActive(sub, nowMs));
  const locks: ActiveFieldLocks = {
    schoolName: false,
    npsn: false,
    tahunAjaran: false,
    namaKepalaSekolah: false,
    namaGuru: false,
    teacherType: false,
    mataPelajaran: false,
    activeLicenses: active,
    lockSummaryLabels: [],
  };

  for (const sub of active) {
    if (sub.sku === 'SCHOOL_ALL_IN_ONE') {
      locks.schoolName = true;
      locks.npsn = true;
      locks.tahunAjaran = true;
      locks.lockSummaryLabels.push('All-in-One Sekolah (Kunci Sekolah, NPSN, Tahun Ajaran)');
    } else if (sub.sku === 'BUNDLE_KEPSEK' && role === 'principal') {
      locks.namaKepalaSekolah = true;
      locks.schoolName = true;
      locks.tahunAjaran = true;
      locks.lockSummaryLabels.push('Bundling KS (Kunci Kepala Sekolah, Sekolah, Tahun Ajaran)');
    } else if (sub.sku === 'TEACHER_YEARLY' && role === 'teacher') {
      locks.namaGuru = true;
      locks.teacherType = true;
      if (sub.lockedFieldsSnapshot?.teacherType === 'bidang_studi') {
        locks.mataPelajaran = true;
      }
      locks.schoolName = true;
      locks.namaKepalaSekolah = true;
      locks.tahunAjaran = true;
      locks.lockSummaryLabels.push('Guru Tahunan (Kunci Identitas Guru, Sekolah, KS, Tahun Ajaran)');
    } else if (sub.sku === 'BUNDLE_MAPEL_TEACHER' && role === 'teacher') {
      locks.activeMapelBundle = sub;
      locks.namaGuru = true;
      locks.schoolName = true;
      locks.tahunAjaran = true;
      locks.mataPelajaran = true;
      locks.lockSummaryLabels.push(
        `Paket 1 Mapel (${sub.lockedFieldsSnapshot?.mataPelajaran || 'Mapel Terkunci'})`
      );
    }
  }

  return locks;
}

export function getSubscriptionDaysRemaining(
  sub: VerifiedPaymentReceipt | null | undefined,
  nowMs = Date.now()
): number {
  if (!isSubscriptionActive(sub, nowMs) || !sub?.subscriptionExpiresAt) return 0;
  const diff = Date.parse(sub.subscriptionExpiresAt) - nowMs;
  return Math.max(1, Math.ceil(diff / (24 * 60 * 60 * 1000)));
}

export function formatRupiah(amount: number): string {
  return amount === 0 ? 'GRATIS (Rp 0)' : `Rp ${new Intl.NumberFormat('id-ID').format(amount)}`;
}
