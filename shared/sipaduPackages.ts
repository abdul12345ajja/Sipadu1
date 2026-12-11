export const PROMO_END_DATE = new Date('2026-12-31T23:59:59+07:00');
export const PROMO_BADGE_TEXT = 'PROMO AKHIR TAHUN — Berlaku hingga 31 Desember 2026';
export const STORE_SERVICE_FEE_IDR = 0;

export type SipaduCatalogPackageId =
  | 'PAKET_SKD_2026'
  | 'PAKET_SKB_HOTS'
  | 'PAKET_BUNDLING_LENGKAP';

export interface SipaduCatalogPackage {
  id: SipaduCatalogPackageId;
  slug: string;
  name: string;
  category: string;
  targetAudience: string;
  normalPrice: number;
  promoPrice: number;
  durationLabel: string;
  durationDays: number;
  shortSummary: string;
  fullDescription: string;
  features: string[];
  deliverables: string[];
  featured?: boolean;
}

export type StorePaymentMethodCode =
  | 'MANUAL_BCA'
  | 'MANUAL_BRI'
  | 'MANUAL_BNI'
  | 'MANUAL_MANDIRI'
  | 'DUITKU_VA_BCA'
  | 'DUITKU_VA_BNI'
  | 'DUITKU_VA_BRI'
  | 'DUITKU_QRIS'
  | 'DUITKU_EWALLET';

export interface StorePaymentMethodOption {
  code: StorePaymentMethodCode;
  group: 'MANUAL_TRANSFER' | 'DUITKU_GATEWAY';
  label: string;
  providerName: string;
  description: string;
  feeIdr: number;
  settlementTime: string;
}

export const SIPADU_DIGITAL_PACKAGES: readonly SipaduCatalogPackage[] = [
  {
    id: 'PAKET_SKD_2026',
    slug: 'simulasi-cat-skd-cpns-2026',
    name: 'Paket Simulasi CAT SKD CPNS 2026',
    category: 'Seleksi ASN · CAT SKD',
    targetAudience: 'Pelamar CPNS Umum & Tenaga Pendidik',
    normalPrice: 50000,
    promoPrice: 25000,
    durationLabel: 'Aktif 30 Hari · 3x Sesi Ujian Lengkap (110 Soal)',
    durationDays: 30,
    shortSummary:
      'Simulasi ujian berbasis komputer (CAT) 110 soal TWK, TIU, dan TKP standar resmi PermenPANRB No. 6 Tahun 2024 lengkap dengan pengatur waktu, anti-cheat proctoring, dan pembahasan.',
    fullDescription:
      'Dirancang menyerupai atmosfer ujian CAT BKN sesungguhnya. Setiap sesi menyajikan 110 butir soal acak terkalibrasi (30 TWK, 35 TIU termasuk penalaran figural SVG, dan 45 TKP skala bobot 1–5) dengan batas waktu 100 menit serta evaluasi ambang batas otomatis (TWK ≥ 65, TIU ≥ 80, TKP ≥ 166). Setelah ujian selesai, peserta langsung memperoleh analisis skor, pembahasan regulasi tiap nomor, dan penerbitan Token Akses ke Ruang SKB.',
    features: [
      '3x kuota percobaan penuh simulasi CAT SKD (110 soal / 100 menit)',
      'Bank soal HOTS TWK, TIU (Verbal, Numerik, Figural SVG), dan TKP terbaru',
      'Evaluasi kelulusan Passing Grade resmi PermenPANRB No. 6/2024 otomatis',
      'Kunci jawaban, bobot poin TKP 1–5, dan pembahasan detail setiap nomor',
      'Sistem pengawasan ujian ketat (layar penuh & deteksi fokus) untuk membiasakan disiplin CAT',
      'Otomatis menerbitkan Token Akses ke Ruang Latihan CAT SKB CPNS',
    ],
    deliverables: [
      'Token Aktivasi SKD CPNS (berlaku 3x sesi ujian penuh)',
      'Rapor evaluasi skor per subtest (TWK, TIU, TKP) & riwayat pembahasan',
      'Token kelulusan akses lanjutan menuju modul SKB Adaptif',
    ],
    featured: false,
  },
  {
    id: 'PAKET_SKB_HOTS',
    slug: 'simulasi-cat-skb-guru-umum-hots',
    name: 'Paket Simulasi CAT SKB Guru & Umum HOTS',
    category: 'Seleksi ASN · CAT SKB Adaptif',
    targetAudience: 'Formasi Guru SD/SMP/SMA/SMK, Kesehatan & Teknis',
    normalPrice: 70000,
    promoPrice: 35000,
    durationLabel: 'Aktif 30 Hari · Simulasi Adaptif 80 / 100 Soal',
    durationDays: 30,
    shortSummary:
      'Latihan CAT SKB Adaptif berbasis kisi-kisi resmi Surat MenPANRB No. B/5457/M.SM.01.00/2024 dengan pembobotan 30% Pedagogik/Umum dan 70% Kompetensi Profesional sesuai mapel.',
    fullDescription:
      'Mesin penyusun soal adaptif yang menyesuaikan tingkat kesulitan (Level 1 sampai Level 4) secara real-time berdasarkan jawaban peserta pada soal sebelumnya. Mendukung pemetaan jabatan Guru Ahli Pertama (PGSD, PAI, PJOK, Bahasa Inggris SD, mapel SMP/SMA/SMK) maupun formasi Non-Guru (Kesehatan, Pranata Komputer, Analis Kebijakan, Auditor, dan lainnya) beserta komposisi soal Literasi Studi Kasus & Numerasi Analisis.',
    features: [
      'Pemilihan Formasi Jabatan, Jenjang (SD/SMP/SMA/SMK & ASN), serta Bidang Studi spesifik',
      'Komposisi resmi 30% Kemampuan Umum/Pedagogik + 70% Kemampuan Khusus/Profesional',
      'Algoritma tingkat kesulitan adaptif real-time (Level 1–4) berbasis performa jawaban',
      'Pilihan target latihan 80 atau 100 soal HOTS dengan batas waktu 90 menit',
      'Skoring skala 500 lengkap dengan pemecahan akurasi Literasi vs Numerasi',
      'Pembahasan mendalam disertai dasar hukum dan regulasi aktif tiap butir soal',
    ],
    deliverables: [
      'Token Akses Ruang CAT SKB Adaptif HOTS selama 30 hari',
      'Rekap analitik Kompetensi Pedagogik/Umum vs Profesional/Khusus',
      'Kunci jawaban dan dasar regulasi setiap soal yang dikerjakan',
    ],
    featured: false,
  },
  {
    id: 'PAKET_BUNDLING_LENGKAP',
    slug: 'bundling-skd-skb-perangkat-ajar',
    name: 'Paket Bundling Lengkap SKD + SKB + Perangkat Ajar',
    category: 'Bundling Terpadu · Paling Hemat',
    targetAudience: 'Guru, Calon ASN Pendidik & Tenaga Kependidikan',
    normalPrice: 100000,
    promoPrice: 50000,
    durationLabel: 'Aktif 1 Tahun (365 Hari) · Akses Seluruh Modul',
    durationDays: 365,
    shortSummary:
      'Solusi menyeluruh dalam satu aktivasi: seluruh simulasi CAT SKD CPNS 2026, CAT SKB Guru & Umum Adaptif HOTS, serta akses penyusunan 13 Perangkat Ajar Guru Kurikulum Nasional F4/A4.',
    fullDescription:
      'Paket paling bernilai bagi pendidik maupun pejuang NIP 2026 yang membutuhkan persiapan seleksi ASN sekaligus kelengkapan administrasi pembelajaran di satuan pendidikan. Mencakup kuota simulasi CAT SKD & SKB penuh serta akses Workspace SIPADU untuk menyusun CP, TP, ATP, Prota, Promes, Modul Ajar/RPP Pembelajaran Mendalam, LKPD, Kisi-kisi & Paket Soal dalam format cetak presisi F4/A4 dan PDF 300 DPI.',
    features: [
      'Seluruh fasilitas Paket Simulasi CAT SKD CPNS 2026 (110 Soal BKN)',
      'Seluruh fasilitas Paket Simulasi CAT SKB Guru & Umum HOTS Adaptif',
      'Akses 13 Perangkat Pembelajaran Guru Kurikulum Nasional (CP s.d. Bank Soal & Wali Kelas)',
      'Sinkronisasi NPSN 8 digit, kop surat resmi sekolah/madrasah, dan ekspor PDF/cetak F4 & A4',
      'Masa aktif penuh 365 hari kalender tanpa biaya tambahan per dokumen',
      'Dukungan prioritas layanan pelanggan via Email dan WhatsApp Admin SIPADU',
    ],
    deliverables: [
      'Akses penuh CAT SKD + CAT SKB Adaptif + Workspace Perangkat Ajar Guru',
      'Lisensi digital terdaftar atas nama & kontak pembeli selama 1 tahun',
      'Bukti transaksi & invoice resmi dalam aplikasi sipadu.my.id',
    ],
    featured: true,
  },
];

export const STORE_PAYMENT_METHODS: readonly StorePaymentMethodOption[] = [
  {
    code: 'DUITKU_VA_BCA',
    group: 'DUITKU_GATEWAY',
    label: 'Virtual Account BCA (Duitku)',
    providerName: 'Duitku · BCA Virtual Account',
    description: 'Pembayaran otomatis via m-BCA, KlikBCA, atau ATM BCA menggunakan nomor VA unik.',
    feeIdr: 0,
    settlementTime: 'Terverifikasi Otomatis',
  },
  {
    code: 'DUITKU_VA_BNI',
    group: 'DUITKU_GATEWAY',
    label: 'Virtual Account BNI (Duitku)',
    providerName: 'Duitku · BNI Virtual Account',
    description: 'Pembayaran via BNI Mobile Banking, ATM BNI, atau transfer antarbank ke VA BNI.',
    feeIdr: 0,
    settlementTime: 'Terverifikasi Otomatis',
  },
  {
    code: 'DUITKU_VA_BRI',
    group: 'DUITKU_GATEWAY',
    label: 'Virtual Account BRI (Duitku)',
    providerName: 'Duitku · BRIVA',
    description: 'Pembayaran cepat via aplikasi BRImo, Internet Banking BRI, atau ATM BRI.',
    feeIdr: 0,
    settlementTime: 'Terverifikasi Otomatis',
  },
  {
    code: 'DUITKU_QRIS',
    group: 'DUITKU_GATEWAY',
    label: 'QRIS Nasional (Duitku)',
    providerName: 'Duitku · QRIS Standar BI',
    description: 'Scan QR dari BCA Mobile, BRImo, Livin Mandiri, GoPay, OVO, DANA, atau ShopeePay.',
    feeIdr: 0,
    settlementTime: 'Instan Real-Time',
  },
  {
    code: 'DUITKU_EWALLET',
    group: 'DUITKU_GATEWAY',
    label: 'E-Wallet OVO / DANA / ShopeePay (Duitku)',
    providerName: 'Duitku · Dompet Digital',
    description: 'Pembayaran langsung melalui dompet digital OVO, DANA, ShopeePay, atau LinkAja.',
    feeIdr: 0,
    settlementTime: 'Instan Real-Time',
  },
  {
    code: 'MANUAL_BCA',
    group: 'MANUAL_TRANSFER',
    label: 'Transfer Bank Manual — BCA',
    providerName: 'Bank Central Asia (BCA)',
    description: 'Transfer manual ke rekening tujuan BCA sesuai nominal invoice, lalu cek status.',
    feeIdr: 0,
    settlementTime: 'Maks. 15 Menit Jam Kerja',
  },
  {
    code: 'MANUAL_BRI',
    group: 'MANUAL_TRANSFER',
    label: 'Transfer Bank Manual — BRI',
    providerName: 'Bank Rakyat Indonesia (BRI)',
    description: 'Transfer manual via BRImo/ATM ke rekening BRI sesuai total tagihan pada invoice.',
    feeIdr: 0,
    settlementTime: 'Maks. 15 Menit Jam Kerja',
  },
  {
    code: 'MANUAL_BNI',
    group: 'MANUAL_TRANSFER',
    label: 'Transfer Bank Manual — BNI',
    providerName: 'Bank Negara Indonesia (BNI)',
    description: 'Transfer manual via BNI Mobile/ATM ke rekening tujuan BNI.',
    feeIdr: 0,
    settlementTime: 'Maks. 15 Menit Jam Kerja',
  },
  {
    code: 'MANUAL_MANDIRI',
    group: 'MANUAL_TRANSFER',
    label: 'Transfer Bank Manual — Mandiri',
    providerName: 'Bank Mandiri',
    description: 'Transfer manual via Livin by Mandiri/ATM ke rekening tujuan Bank Mandiri.',
    feeIdr: 0,
    settlementTime: 'Maks. 15 Menit Jam Kerja',
  },
];

export function isPromoActive(nowInput?: Date | number): boolean {
  const nowMs =
    nowInput instanceof Date
      ? nowInput.getTime()
      : typeof nowInput === 'number'
        ? nowInput
        : Date.now();
  return Number.isFinite(nowMs) && nowMs <= PROMO_END_DATE.getTime();
}

export interface ResolvedPackagePricing {
  promoActive: boolean;
  promoEndDateIso: string;
  promoLabel: string | null;
  normalPrice: number;
  activePrice: number;
  discountAmount: number;
  discountPercent: number;
  serviceFee: number;
  totalPrice: number;
}

export function resolvePackagePricing(
  pkg: Pick<SipaduCatalogPackage, 'normalPrice' | 'promoPrice'>,
  nowInput?: Date | number
): ResolvedPackagePricing {
  const promoActive = isPromoActive(nowInput);
  const activePrice = promoActive ? pkg.promoPrice : pkg.normalPrice;
  const discountAmount = promoActive ? Math.max(0, pkg.normalPrice - pkg.promoPrice) : 0;
  const discountPercent =
    promoActive && pkg.normalPrice > 0
      ? Math.round((discountAmount / pkg.normalPrice) * 100)
      : 0;

  return {
    promoActive,
    promoEndDateIso: PROMO_END_DATE.toISOString(),
    promoLabel: promoActive ? PROMO_BADGE_TEXT : null,
    normalPrice: pkg.normalPrice,
    activePrice,
    discountAmount,
    discountPercent,
    serviceFee: STORE_SERVICE_FEE_IDR,
    totalPrice: activePrice + STORE_SERVICE_FEE_IDR,
  };
}

export function getCatalogPackageById(id: unknown): SipaduCatalogPackage | null {
  if (typeof id !== 'string') return null;
  return SIPADU_DIGITAL_PACKAGES.find((item) => item.id === id || item.slug === id) ?? null;
}

export function getPaymentMethodOption(code: unknown): StorePaymentMethodOption | null {
  if (typeof code !== 'string') return null;
  return STORE_PAYMENT_METHODS.find((m) => m.code === code) ?? null;
}

export function formatIdrCurrency(amount: number): string {
  return `Rp ${new Intl.NumberFormat('id-ID').format(Math.max(0, Math.round(amount)))}`;
}
