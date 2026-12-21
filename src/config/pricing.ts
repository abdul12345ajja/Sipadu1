import type { DocumentTier, PaymentSku } from '../types/schoolAdmin.ts';

/**
 * Single centralized pricing configuration for SIPADU (sipadu.my.id).
 * Keep shared PaymentSku amounts strictly synchronized with server/paymentPricing.ts.
 * Do NOT duplicate package prices in page components.
 */

export type PricingPlanId =
  | 'guru'
  | 'operator'
  | 'siapbos'
  | 'kepsek'
  | 'all_in_one';

export type PricingPaymentAction =
  | { kind: 'qris_modal'; sku: 'TEACHER_YEARLY' | 'BUNDLE_KEPSEK' | 'SCHOOL_ALL_IN_ONE' }
  | { kind: 'activation_sheet' };

export interface AppPricingPlan {
  id: PricingPlanId;
  sku?: PaymentSku;
  name: string;
  shortName: string;
  category: string;
  audience: string;
  finalPrice: number;
  serviceFee: number;
  durationLabel: string;
  durationDays: number;
  monthlyEquivalent?: string;
  badge?: string;
  featured?: boolean;
  fileFormats: string[];
  includedItems: string[];
  ctaLabel: string;
  actionNote: string;
  paymentAction: PricingPaymentAction;
}

export interface RetailDocumentTierPrice {
  sku: DocumentTier;
  amount: number;
  shortPrice: string;
  badgeLabel: string;
  title: string;
  description: string;
  jenjangLabel: string;
}

export const SERVICE_FEE_IDR = 0;
export const PRIMARY_PACKAGE_CTA_LABEL = 'PILIH & BAYAR PAKET INI';

export const WHATSAPP_ADMIN_PHONE = '6285161029601';

/**
 * Authoritative amounts for shared PaymentSku items (matches server/paymentPricing.ts).
 */
export const SHARED_SKU_AMOUNTS: Record<DocumentTier | PaymentSku, number> = {
  FREE: 0,
  TIER_2K: 2000,
  TIER_3K: 3000,
  TIER_4K: 4000,
  TIER_8K: 8000,
  TIER_15K: 15000,
  TIER_35K: 35000,
  TIER_100K: 100000,
  BUNDLE_MAPEL_TEACHER: 60000,
  TEACHER_YEARLY: 150000,
  BUNDLE_KEPSEK: 170000,
  SCHOOL_ALL_IN_ONE: 2000000,
};

export const RETAIL_DOCUMENT_TIERS: RetailDocumentTierPrice[] = [
  {
    sku: 'FREE',
    amount: SHARED_SKU_AMOUNTS.FREE,
    shortPrice: 'GRATIS',
    badgeLabel: 'Gratis (Rp 0)',
    title: 'Jadwal Mengajar Guru (Gratis)',
    description: 'Gratis cetak & unduh PDF kapan saja tanpa pembayaran.',
    jenjangLabel: 'SD/MI, SMP/MTs, SMA/SMK/MA',
  },
  {
    sku: 'TIER_2K',
    amount: SHARED_SKU_AMOUNTS.TIER_2K,
    shortPrice: 'Rp 2.000',
    badgeLabel: 'Eceran · Rp 2.000',
    title: 'Capaian Pembelajaran (CP) Satuan',
    description: 'Berlaku 1 dokumen Capaian Pembelajaran (CP) BSKAP 046 / KMA sesuai fase.',
    jenjangLabel: 'Fase A – F',
  },
  {
    sku: 'TIER_3K',
    amount: SHARED_SKU_AMOUNTS.TIER_3K,
    shortPrice: 'Rp 3.000',
    badgeLabel: 'Eceran · Rp 3.000',
    title: 'Dokumen Guru Ringan (Satuan)',
    description:
      'Berlaku 1 dokumen (Tujuan Pembelajaran, Program Tahunan, Program Semester, atau Absensi & Nilai).',
    jenjangLabel: 'Per Dokumen / Semester',
  },
  {
    sku: 'TIER_4K',
    amount: SHARED_SKU_AMOUNTS.TIER_4K,
    shortPrice: 'Rp 4.000',
    badgeLabel: 'Eceran · Rp 4.000',
    title: 'Alur Tujuan Pembelajaran (ATP) Satuan',
    description:
      'Berlaku 1 dokumen Alur Tujuan Pembelajaran (ATP) / Silabus lengkap dengan JP & Profil Lulusan.',
    jenjangLabel: 'Lengkap JP & Profil Lulusan',
  },
  {
    sku: 'TIER_8K',
    amount: SHARED_SKU_AMOUNTS.TIER_8K,
    shortPrice: 'Rp 8.000',
    badgeLabel: 'Eceran · Rp 8.000',
    title: 'Dokumen Guru Menengah (Satuan)',
    description:
      'Berlaku 1 dokumen (KKTP/KBM, Jurnal Mengajar Harian, Analisis Hasil & Remedial, atau Administrasi Wali Kelas & BK).',
    jenjangLabel: 'Per Dokumen Guru',
  },
  {
    sku: 'TIER_15K',
    amount: SHARED_SKU_AMOUNTS.TIER_15K,
    shortPrice: 'Rp 15.000',
    badgeLabel: 'Eceran · Rp 15.000',
    title: 'Dokumen Guru Lengkap (Satuan)',
    description:
      'Berlaku 1 dokumen lengkap (Modul Ajar/RPP Pembelajaran Mendalam + LKPD + Rubrik atau Paket Soal Ujian 4 Bagian).',
    jenjangLabel: 'Per Dokumen Lengkap',
  },
  {
    sku: 'TIER_35K',
    amount: SHARED_SKU_AMOUNTS.TIER_35K,
    shortPrice: 'Rp 35.000',
    badgeLabel: 'KS Manajerial · Rp 35.000',
    title: 'Dokumen Manajerial Kepala Sekolah/Madrasah',
    description:
      'Berlaku 1 dokumen (SK Pembagian Tugas & Struktur Org, Kehadiran & Mutasi, Kaldik & Jadwal Induk, atau Supervisi/PKG).',
    jenjangLabel: 'Per Dokumen KS',
  },
  {
    sku: 'TIER_100K',
    amount: SHARED_SKU_AMOUNTS.TIER_100K,
    shortPrice: 'Rp 100.000',
    badgeLabel: 'KS Strategis · Rp 100.000',
    title: 'Dokumen Strategis & KSP Kepala Sekolah/Madrasah',
    description:
      'Berlaku 1 dokumen lengkap (RKJM 4 Tahunan, RKT, RKAS Dana BOS, Dokumen 1 KSP/KOM 7 Bab + 6 Lampiran, atau EDS/Rapor Pendidikan).',
    jenjangLabel: 'Per Dokumen KS',
  },
];

export const TEACHER_MAPEL_BUNDLE_PRICE = SHARED_SKU_AMOUNTS.BUNDLE_MAPEL_TEACHER;

/**
 * 5 canonical SIPADU school administration packages used uniformly across:
 * Landing Page, /paket, QrisPaymentModal, DocumentCatalogView, ComplianceInfoModal.
 */
export const APP_PRICING_PLANS: AppPricingPlan[] = [
  {
    id: 'guru',
    sku: 'TEACHER_YEARLY',
    name: 'Paket Guru',
    shortName: 'Paket Guru',
    category: 'Pendidik & Wali Kelas',
    audience: 'Pembelian pribadi guru (SD/MI, SMP/MTs, SMA/SMK/MA)',
    finalPrice: SHARED_SKU_AMOUNTS.TEACHER_YEARLY,
    serviceFee: SERVICE_FEE_IDR,
    durationLabel: 'Per Tahun (365 Hari)',
    durationDays: 365,
    monthlyEquivalent: 'Setara Rp 12.500 / bulan',
    fileFormats: ['.PDF Siap Cetak Tanpa Watermark', 'Cetak Presisi F4 / A4'],
    includedItems: [
      '13 Dokumen Perangkat Ajar Lengkap (Semester Ganjil & Genap)',
      'CP, TP, ATP/Silabus, Prota, Promes & KKTP/KBM',
      'Modul Ajar / RPP Pembelajaran Mendalam + LKPD & Rubrik',
      'Jurnal Mengajar Harian, Presensi & Daftar Nilai',
      'Analisis Hasil Ulangan, Remedial & Administrasi Wali Kelas / BK',
      'Paket Soal Ujian 4 Bagian + Jadwal Mengajar Gratis (Rp 0)',
    ],
    ctaLabel: PRIMARY_PACKAGE_CTA_LABEL,
    actionNote: 'Tersedia juga eceran mulai Rp 2.000 atau Paket 1 Mapel Rp 60.000 di dalam aplikasi.',
    paymentAction: { kind: 'qris_modal', sku: 'TEACHER_YEARLY' },
  },
  {
    id: 'operator',
    name: 'Paket Operator',
    shortName: 'Paket Operator',
    category: 'Tata Usaha & Persuratan',
    audience: 'Operator sekolah & staf administrasi TU',
    finalPrice: 75000,
    serviceFee: SERVICE_FEE_IDR,
    durationLabel: 'Per Tahun (365 Hari)',
    durationDays: 365,
    monthlyEquivalent: 'Setara Rp 6.250 / bulan',
    fileFormats: ['.PDF Siap Cetak Tanpa Watermark', '.DOCX / Format Cetak F4 & A4'],
    includedItems: [
      '8+ Template Surat Resmi Sekolah Otomatis (Kop & Nomor Sinkron)',
      'Surat Dispensasi, SKL (9 Mapel + Kotak Foto 3×4 cm) & Pindah/Mutasi',
      'Surat Tugas, SPT TU 2 Halaman & Surat Undangan Rapor',
      'Buku Agenda Surat Masuk & Surat Keluar Terintegrasi',
      'Modul PPDB / Penerimaan Murid Baru & Rekap Data Siswa',
      'Format arsip siap cetak sesuai tata naskah dinas',
    ],
    ctaLabel: PRIMARY_PACKAGE_CTA_LABEL,
    actionNote: 'Biaya layanan Rp 0. Aktivasi terverifikasi untuk 1 identitas satuan pendidikan.',
    paymentAction: { kind: 'activation_sheet' },
  },
  {
    id: 'siapbos',
    name: 'Paket SIAP BOS',
    shortName: 'Paket SIAP BOS',
    category: 'Bendahara & Dana BOSP',
    audience: 'Bendahara BOSP Reguler / e-RKAM & Tim BOS',
    finalPrice: 100000,
    serviceFee: SERVICE_FEE_IDR,
    durationLabel: 'Per Tahun (365 Hari)',
    durationDays: 365,
    monthlyEquivalent: 'Setara Rp 8.333 / bulan',
    badge: 'POPULER BENDAHARA',
    fileFormats: ['.PDF Siap Cetak Tanpa Watermark', '.XLSX (Rekap & Perhitungan)'],
    includedItems: [
      '11 Dokumen Penatausahaan & SPJ BOSP Reguler TA 2026',
      'RKAS & Rincian Alokasi 10 Komponen BOSP (Format ARKAS 4)',
      'Buku Kas Umum (BKU) & Buku Pembantu Kas, Bank & Pajak',
      'Kuitansi / BPU otomatis terbilang + PPN/PPh 21/22/23',
      'BAPK Pemeriksaan Kas, Register Penutupan Kas & BAST Barang/Jasa',
      'Rekapitulasi Pajak, Laporan Realisasi & SPTJM Bermeterai',
    ],
    ctaLabel: PRIMARY_PACKAGE_CTA_LABEL,
    actionNote: 'Selaras Permendikdasmen No. 8 Tahun 2026 & Format BOS K-2 e-RKAM V2.',
    paymentAction: { kind: 'activation_sheet' },
  },
  {
    id: 'kepsek',
    sku: 'BUNDLE_KEPSEK',
    name: 'Paket Administrasi Kepala Sekolah',
    shortName: 'Paket Kepala Sekolah',
    category: 'Manajerial & Akreditasi',
    audience: 'Kepala Sekolah / Madrasah & Tim Pengembang Kurikulum',
    finalPrice: SHARED_SKU_AMOUNTS.BUNDLE_KEPSEK,
    serviceFee: SERVICE_FEE_IDR,
    durationLabel: 'Per Tahun (365 Hari)',
    durationDays: 365,
    monthlyEquivalent: 'Setara Rp 14.167 / bulan',
    badge: '9 DOKUMEN LENGKAP',
    fileFormats: ['.PDF Siap Cetak Tanpa Watermark', 'Tata Letak Presisi A4 / F4'],
    includedItems: [
      'KS-01: RKJM 4 Tahunan Lengkap Narasi (2026/2027–2029/2030)',
      'KS-02: RKT (Rencana Kerja Tahunan) 2026/2027',
      'KS-03: RKAS Dana BOSP Reguler TA 2026',
      'KS-04: Dokumen 1 KSP / KOM Lengkap (7 Bab + 6 Lampiran)',
      'KS-05: SK Pembagian Tugas & Struktur Organisasi',
      'KS-06: Rekap Kehadiran Guru & Mutasi Siswa (Sinkron 98,6%)',
      'KS-07: Kalender Pendidikan & Jadwal Pelajaran Induk',
      'KS-08: Instrumen & Hasil Supervisi Akademik / PKG',
      'KS-09: Laporan EDS / Rapor Pendidikan & KIB Sarpras',
    ],
    ctaLabel: PRIMARY_PACKAGE_CTA_LABEL,
    actionNote: 'Seluruh narasi otomatis menyesuaikan Profil, Jumlah Murid, Rombel & Lokasi Sekolah.',
    paymentAction: { kind: 'qris_modal', sku: 'BUNDLE_KEPSEK' },
  },
  {
    id: 'all_in_one',
    sku: 'SCHOOL_ALL_IN_ONE',
    name: 'Paket Lengkap / Sekolah All-in-One',
    shortName: 'Sekolah All-in-One',
    category: 'Lisensi Resmi 1 Satuan Pendidikan',
    audience: 'Unlimited akun per NPSN (Kepsek + Semua Guru + Bendahara + Operator)',
    finalPrice: SHARED_SKU_AMOUNTS.SCHOOL_ALL_IN_ONE,
    serviceFee: SERVICE_FEE_IDR,
    durationLabel: 'Per Tahun (365 Hari) · Unlimited Akun',
    durationDays: 365,
    monthlyEquivalent: 'Setara Rp 166.667 / bulan untuk 1 sekolah',
    badge: 'PALING LENGKAP & HEMAT',
    featured: true,
    fileFormats: ['.DOCX (Editable)', '.XLSX (Editable)', '.PDF Siap Cetak Tanpa Watermark'],
    includedItems: [
      'Seluruh 9 Dokumen Administrasi Kepala Sekolah (KS-01 s.d. KS-09)',
      'Seluruh 13 Dokumen Perangkat Ajar untuk SEMUA Guru per NPSN',
      'Seluruh 11 Dokumen Penatausahaan & SPJ SIAP BOS Reguler',
      'Seluruh 8+ Surat Resmi, Agenda & Modul PPDB Operator Sekolah',
      'Eksklusif Unduh Format Word (.DOCX) Editable untuk seluruh dokumen',
      'Unlimited akun Guru, Operator, Bendahara & Kepsek (1 NPSN)',
      'Invoice & Kuitansi Resmi Sekolah + Prioritas Bantuan Format Daerah',
    ],
    ctaLabel: PRIMARY_PACKAGE_CTA_LABEL,
    actionNote: 'Biaya layanan Rp 0. Dilengkapi Invoice & Kuitansi Resmi untuk arsip SPJ sekolah.',
    paymentAction: { kind: 'qris_modal', sku: 'SCHOOL_ALL_IN_ONE' },
  },
];

export function formatPriceIdr(amount: number): string {
  if (amount === 0) return 'GRATIS (Rp 0)';
  return `Rp ${new Intl.NumberFormat('id-ID').format(amount)}`;
}

export function getPricingPlanById(id: PricingPlanId): AppPricingPlan {
  return APP_PRICING_PLANS.find((plan) => plan.id === id) ?? APP_PRICING_PLANS[0];
}

export function buildPlanActivationWhatsAppUrl(plan: AppPricingPlan): string {
  const message =
    `Halo Admin SIPADU, saya memilih ${plan.name} (${formatPriceIdr(plan.finalPrice)} / ${plan.durationLabel}, Biaya Layanan Rp 0). ` +
    'Mohon panduan aktivasi resmi dan penerbitan invoice untuk sekolah kami.';
  return `https://wa.me/${WHATSAPP_ADMIN_PHONE}?text=${encodeURIComponent(message)}`;
}
