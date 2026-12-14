import React, { useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  BookOpenCheck,
  Building2,
  CheckCircle2,
  Download,
  Eye,
  GraduationCap,
  KeyRound,
  Landmark,
  MailCheck,
  MessageCircle,
  Printer,
  ShieldCheck,
  SlidersHorizontal,
  Target,
} from 'lucide-react';
import {
  PROMO_BADGE_TEXT,
  isPromoActive,
} from '../../shared/sipaduPackages.ts';
import { getWhatsAppSupportPath } from '../utils/schoolGovernance.ts';
import type { ComplianceTab } from './ComplianceInfoModal.tsx';
import type { SampleDocKind } from './SampleDocumentPreviewModal.tsx';
import { SiteFooter, type FooterTargetPath } from './SiteFooter.tsx';

interface PublicLandingPageProps {
  isAuthenticated: boolean;
  onGoHome: () => void;
  onEnterSipadu: () => void;
  onOpenAuth: (mode: 'register' | 'login') => void;
  onOpenCpns: () => void;
  onOpenSkb?: () => void;
  onOpenTka?: () => void;
  onOpenTkaExaminer?: () => void;
  onOpenSiapbos?: () => void;
  onOpenOperatorSurat?: () => void;
  onOpenCatalog?: () => void;
  onNavigatePath?: (path: FooterTargetPath, hash?: string) => void;
  onOpenTokenValidation: () => void;
  onOpenCompliance: (tab: ComplianceTab) => void;
  onOpenSample: (kind?: SampleDocKind) => void;
}

const FEATURE_TAB_CATALOG = {
  guru: {
    title: 'Ruang Guru & Kurikulum (Perangkat Ajar Nasional)',
    subtitle:
      'Sinkron otomatis dengan profil sekolah, NPSN 8 digit, & jenjang SD/MI, SMP/MTs, SMA/SMK/MA.',
    items: [
      'Dokumen 1 KSP / KOM Lengkap (BAB I–VII + 6 Lampiran & Lembar Pengesahan 4 Pejabat)',
      'RKJM 4 Tahunan & RKT / RKAS Tahunan siap cetak kertas F4 / A4',
      'Analisis Capaian Pembelajaran (CP), Tujuan Pembelajaran (TP), & Alur TP (ATP)',
      'Program Tahunan (Prota) & Matriks Program Semester (Promes) sinkron JP otomatis',
      'Modul Ajar Pembelajaran Mendalam (Memahami, Mengaplikasi, Merefleksi) + LKPD siap cetak',
      'Kisi-kisi, Paket Soal Sumatif/Formatif, Rubrik KKTP, Jurnal Harian & Administrasi Wali Kelas',
      'Jadwal Mengajar Pendidik tersedia Gratis (Rp 0) + Ekspor PDF Anti-Edit & Word (.docx)',
    ],
  },
  siapbos: {
    title: 'SIAPBOS (17 Fitur & Dokumen SPJ Dana BOSP Otomatis)',
    subtitle:
      '1x catat transaksi belanja/honor/SPPD langsung menghasilkan satu bendel berkas audit-ready.',
    items: [
      'Beranda Kepala Sekolah (Anti-Pusing) & Pemeriksa Kesiapan Audit Inspektorat otomatis',
      'Master Data Sekolah, Pejabat BOSP, Daftar Pegawai/Guru & Database Rekanan/Toko',
      'Jembatan Impor Excel/CSV langsung dari ARKAS (Kemendikdasmen) & e-RKAM (Kemenag)',
      'Auto-Pilot Kalkulator Pajak (PPN 11%/12%, PPh 21, PPh 22 > Rp 2jt, PPh 23) + Terbilang baku',
      'Cetak Kuitansi Dinas BOSP, Surat Pesanan / SPK, Faktur Rekanan, BAPB, BAST, & SPMU',
      'Daftar Penerimaan Honorarium (PPh 21 otomatis) & Surat Tugas + SPPD 3 Halaman Lengkap',
      'Daftar Hadir/Notulen, BKU, Pembantu Tunai/Bank/Pajak, BA Penutupan Kas, Realisasi 12 Komponen, SPTJM & Bundel 1-Klik PDF',
    ],
  },
  operator: {
    title: 'Ruang Operator Sekolah (Persuratan Masuk & Keluar Terintegrasi)',
    subtitle: 'Terhubung langsung dengan SIAPBOS sehingga nomor surat keluar tidak pernah ganda.',
    items: [
      'Input Surat Masuk & Surat Keluar langsung tersimpan di Cloud Database (aman ganti perangkat)',
      'Auto-Sync Buku Agenda & Laporan Surat bulanan/tahunan lengkap dengan filter & pencarian cepat',
      'Penomoran otomatis lintas modul: SPK, Surat Tugas, SPPD & Pengantar SPJ dari SIAPBOS otomatis tercatat di Surat Keluar',
      'Cetak Buku Agenda Surat Resmi (PDF F4/A4) & Ekspor laporan ke Excel (.xlsx)',
      '4 Template Surat Cepat siap cetak: Ket. Aktif/Mutasi Siswa, Undangan Wali/Komite, Permohonan & Surat Tugas Umum',
      'Unggah lampiran scan surat atau tautan arsip digital Google Drive pada setiap nomor agenda',
    ],
  },
} as const;

const PRINCIPAL_DECISION_PILLARS = [
  {
    index: '01.',
    title: 'Bebas Stres Saat Pemeriksaan SPJ BOSP (Modul SIAPBOS)',
    description:
      'Bendahara tidak lagi mengetik ulang kuitansi, SPK, BAPB, BAST, SPMU, hingga SPPD. Sekali input transaksi atau impor dari ARKAS/e-RKAM, 17 dokumen dinas langsung tercetak rapi dalam 1 bundel PDF.',
  },
  {
    index: '02.',
    title: 'Kesiapan Akreditasi & Supervisi Pengawas',
    description:
      'Seluruh guru memiliki perangkat ajar (Modul Ajar, ATP, Prota, Promes, Asesmen) dengan format yang seragam, rapi, dan tersimpan rapi di cloud sekolah.',
  },
  {
    index: '03.',
    title: 'Dashboard Pantauan Langsung Kepala Sekolah',
    description:
      'Pantau progres pengumpulan perangkat ajar guru, realisasi serapan dana BOSP, dan rekap surat masuk/keluar langsung dari HP Kepala Sekolah kapan saja.',
  },
  {
    index: '04.',
    title: 'Zero-Risk & Legalitas Transaksi Aman',
    description:
      'Mendapatkan paket dokumen administrasi pembelian resmi (Surat Penawaran, Kuitansi Resmi, Faktur/Nota, dan BAST) sehingga bendahara tenang dalam pencatatan pengeluaran sekolah.',
  },
] as const;

export const PublicLandingPage: React.FC<PublicLandingPageProps> = ({
  isAuthenticated,
  onGoHome,
  onEnterSipadu,
  onOpenAuth,
  onOpenCpns,
  onOpenSkb,
  onOpenTka,
  onOpenTkaExaminer,
  onOpenSiapbos,
  onOpenOperatorSurat,
  onOpenCatalog,
  onNavigatePath,
  onOpenTokenValidation,
  onOpenCompliance: _onOpenCompliance,
  onOpenSample,
}) => {
  const promoVisible = isPromoActive();
  const [teacherCount, setTeacherCount] = useState<number>(25);
  const [activeFeatureTab, setActiveFeatureTab] = useState<'guru' | 'siapbos' | 'operator'>(
    'siapbos'
  );

  const manualHoursPerSemester = teacherCount * 12;
  const manualHoursPerYear = manualHoursPerSemester * 2;
  const costPerTeacherMonthly = Math.round(1_250_000 / (teacherCount * 12));

  const formatId = (val: number) => new Intl.NumberFormat('id-ID').format(val);

  const handleGoCatalog = () => {
    if (onOpenCatalog) {
      onOpenCatalog();
    } else if (onNavigatePath) {
      onNavigatePath('/paket');
    }
  };

  const whatsappOfferProUrl = getWhatsAppSupportPath(
    `Halo Admin SIPADU, kami ingin mengaktifkan Akun Sekolah terlebih dahulu dan meminta Surat Penawaran Resmi / Invoice untuk Lisensi Satu Sekolah PRO + SIAPBOS (Rp 1.250.000/Tahun) untuk ${teacherCount} guru.`
  );
  const whatsappOfferRegulerUrl = getWhatsAppSupportPath(
    `Halo Admin SIPADU, kami ingin mengajukan Surat Penawaran Resmi untuk Lisensi Satu Sekolah Reguler (Rp 750.000/Tahun) untuk sekolah kami.`
  );

  const activeFeatureSpec = FEATURE_TAB_CATALOG[activeFeatureTab];

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 flex flex-col">
      {/* Top Bar Contract: 3 Zones (Clickable Brand — 5 concise nav links — 1 Primary Action) */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-xs border-b border-slate-200/90">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 h-16 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={onGoHome}
            className="text-lg font-extrabold tracking-tight text-[#0B192C] hover:text-[#1D4ED8] transition-colors whitespace-nowrap shrink-0"
          >
            SIPADU
          </button>

          <nav
            aria-label="Navigasi cepat portal terpadu SIPADU"
            className="hidden md:flex items-center gap-6 text-xs lg:text-sm font-medium text-slate-600"
          >
            <a
              href="#uji-sampel"
              className="text-[#059669] font-semibold hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Sampel Gratis
            </a>
            <button
              type="button"
              onClick={onEnterSipadu}
              className="hover:text-[#0B192C] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Perangkat Ajar
            </button>
            {onOpenSiapbos && (
              <button
                type="button"
                onClick={onOpenSiapbos}
                className="font-bold text-sky-900 hover:text-[#0B192C] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
              >
                SIAPBOS
              </button>
            )}
            <a
              href="#harga-sekolah"
              className="hover:text-[#0B192C] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Lisensi Sekolah
            </a>
            <button
              type="button"
              onClick={onOpenCpns}
              className="hover:text-[#059669] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              CAT CPNS
            </button>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => (isAuthenticated ? onEnterSipadu() : onOpenAuth('login'))}
              className="px-4 py-2 text-xs font-semibold text-white bg-[#0B192C] hover:bg-[#162D4D] rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              {isAuthenticated ? 'Buka Workspace' : 'Masuk / Daftar'}
            </button>
          </div>
        </div>
      </header>

      {/* Promo Strip */}
      {promoVisible && (
        <div className="bg-[#0B192C] text-white border-b border-[#D4AF37]/40">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-2 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5 text-xs">
            <span className="font-semibold text-[#D4AF37]">{PROMO_BADGE_TEXT}</span>
            <button
              type="button"
              onClick={handleGoCatalog}
              className="inline-flex items-center gap-1.5 font-bold text-white hover:text-[#D4AF37] hover:underline whitespace-nowrap shrink-0 text-left sm:text-right"
            >
              <span>Lihat Paket Bundling &amp; Lisensi Sekolah →</span>
            </button>
          </div>
        </div>
      )}

      {/* Main Conversion Portal */}
      <main className="flex-1 flex flex-col justify-center">
        <section className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-10 py-8 sm:py-10 lg:py-12 space-y-10">
          {/* 1. HERO SECTION BERORIENTASI KEPALA SEKOLAH (TRUST & PEACE OF MIND) */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-9 lg:p-10 space-y-6">
            <div className="max-w-5xl space-y-4">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
                <span className="font-semibold text-[#059669]">
                  Platform Administrasi Resmi SD/MI, SMP/MTs, SMA/SMK/MA
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  Dikembangkan oleh{' '}
                  <strong className="text-[#0B192C]">Abdul Patah Haris, S.Pd.I, Gr.</strong>
                </span>
              </div>

              <h1 className="text-[clamp(1.65rem,3.1vw,2.75rem)] font-extrabold tracking-tight text-[#0B192C] leading-[1.14] text-balance">
                Satu Aplikasi untuk Ketertiban Administrasi Satu Sekolah: Guru Fokus Mengajar, SPJ
                BOS Siap Audit dalam Hitungan Menit, Ruang Operator Terkendali.
              </h1>

              <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-4xl">
                Dilengkapi Sistem <strong>SIAPBOS</strong> (1x Input Otomatis Cetak 17 Berkas SPJ
                BOSP), Generator Perangkat Ajar Kurikulum Terbaru, dan Buku Agenda Surat Operator
                Terintegrasi.
              </p>
            </div>

            {/* Hero Primary CTA + Secondary Action */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pt-2">
              <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3">
                <a
                  href={whatsappOfferProUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[48px] inline-flex items-center justify-center gap-2 px-6 py-3 text-xs sm:text-sm font-bold text-[#0B192C] bg-[#D4AF37] hover:bg-amber-300 rounded-xl transition-colors whitespace-nowrap"
                >
                  <MessageCircle className="w-4 h-4 shrink-0" />
                  <span>Aktifkan Akun Sekolah &amp; Minta Surat Penawaran Resmi (WhatsApp)</span>
                </a>
                <a
                  href="#uji-sampel"
                  className="min-h-[48px] inline-flex items-center justify-center gap-2 px-5 py-3 text-xs sm:text-sm font-bold text-white bg-[#0B192C] hover:bg-[#162D4D] rounded-xl transition-colors whitespace-nowrap"
                >
                  <Download className="w-4 h-4 shrink-0" />
                  <span>Unduh 3 Sampel Gratis (Tanpa Login)</span>
                </a>
              </div>

              <p className="text-xs text-slate-600 lg:text-right max-w-sm">
                Bisa aktivasi akun sekolah terlebih dahulu sambil menunggu proses administrasi
                pencairan sekolah.
              </p>
            </div>

            {/* 3 Lencana Kepercayaan (Trust Badges) di bawah CTA */}
            <div className="pt-5 border-t border-slate-200 grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="flex items-start gap-2.5 text-xs sm:text-[13px] text-slate-800">
                <CheckCircle2 className="w-4 h-4 text-[#059669] shrink-0 mt-0.5" />
                <span>
                  <strong className="text-[#0B192C]">
                    Format Sesuai Standar Pemeriksaan Dinas &amp; Inspektorat
                  </strong>
                </span>
              </div>
              <div className="flex items-start gap-2.5 text-xs sm:text-[13px] text-slate-800">
                <CheckCircle2 className="w-4 h-4 text-[#059669] shrink-0 mt-0.5" />
                <span>
                  <strong className="text-[#0B192C]">
                    Lengkap Dokumen SPJ Pembelian (Invoice, Kuitansi Resmi, BAST &amp; NPWP Penyedia)
                  </strong>
                </span>
              </div>
              <div className="flex items-start gap-2.5 text-xs sm:text-[13px] text-slate-800">
                <CheckCircle2 className="w-4 h-4 text-[#059669] shrink-0 mt-0.5" />
                <span>
                  <strong className="text-[#0B192C]">
                    1 Lisensi Berlaku untuk Seluruh Guru, Bendahara &amp; Operator Sekolah
                  </strong>
                </span>
              </div>
            </div>
          </div>

          {/* 2. SECTION "KENAPA KEPALA SEKOLAH MEMILIH SIPADU.MY.ID?" (4 PILAR KEPUTUSAN) */}
          <div className="space-y-5">
            <div className="max-w-3xl space-y-1.5">
              <p className="text-xs font-semibold text-[#059669]">
                4 Pilar Keputusan Kepala Sekolah
              </p>
              <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#0B192C] text-balance">
                Kenapa Kepala Sekolah Memilih sipadu.my.id?
              </h2>
              <p className="text-xs sm:text-sm text-slate-600">
                Dirancang agar tata kelola kurikulum, pelaporan dana BOSP, dan arsip persuratan
                berjalan tertib tanpa membebani kepala sekolah maupun guru.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {PRINCIPAL_DECISION_PILLARS.map((pillar) => (
                <article
                  key={pillar.index}
                  className="bg-white border border-slate-200 rounded-2xl p-6 space-y-2.5"
                >
                  <div className="flex items-baseline gap-2.5">
                    <span className="text-sm font-extrabold text-[#1D4ED8] font-mono tabular-nums">
                      {pillar.index}
                    </span>
                    <h3 className="text-base font-bold text-[#0B192C]">{pillar.title}</h3>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                    {pillar.description}
                  </p>
                </article>
              ))}
            </div>
          </div>

          {/* 3. SECTION "GARANSI PENYESUAIAN FORMAT GRATIS" (RISK REVERSAL) */}
          <div className="rounded-2xl border-2 border-[#D4AF37] bg-gradient-to-br from-amber-50/90 via-white to-emerald-50/70 p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-2.5 max-w-4xl">
              <div className="flex items-center gap-2 text-xs font-bold text-emerald-800">
                <ShieldCheck className="w-4 h-4 text-[#059669] shrink-0" />
                <span>Jaminan Tanpa Risiko untuk Kepala Sekolah &amp; Bendahara BOSP</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#0B192C]">
                Garansi 100% Sesuai Format Daerah Anda
              </h2>
              <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                Setiap kabupaten/kota terkadang memiliki sedikit perbedaan format kop atau redaksi
                BAST/Kuitansi BOS. Jika ada format dokumen di SIAPBOS atau Perangkat Ajar yang perlu
                disesuaikan dengan arahan Pengawas/Dinas Pendidikan setempat, tim teknis SIPADU akan
                menyesuaikan template sekolah Anda secara <strong>GRATIS dalam 2×24 jam</strong>.
              </p>
            </div>
            <div className="shrink-0">
              <a
                href={whatsappOfferProUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[46px] inline-flex items-center justify-center gap-2 px-5 py-2.5 text-xs font-bold text-white bg-[#059669] hover:bg-emerald-700 rounded-xl transition-colors whitespace-nowrap"
              >
                <MessageCircle className="w-4 h-4 shrink-0" />
                <span>Konsultasikan Format Daerah Anda</span>
              </a>
            </div>
          </div>

          {/* 4. SECTION "UJI COBA KUALITAS SEBELUM MEMBELI (TANPA LOGIN)" */}
          <div
            id="uji-sampel"
            className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-5 scroll-mt-20"
          >
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-3 border-b border-slate-200 pb-4">
              <div className="space-y-1 max-w-3xl">
                <p className="text-xs font-semibold text-[#059669]">
                  Uji Coba Kualitas Sebelum Membeli (Tanpa Login)
                </p>
                <h2 className="text-xl font-extrabold tracking-tight text-[#0B192C]">
                  Bagikan 3 Sampel Dokumen Ini ke Tim Sekolah Anda Hari Ini Juga
                </h2>
                <p className="text-xs sm:text-sm text-slate-600">
                  Minta Wakasek Kurikulum, Bendahara BOSP, dan Operator memeriksa langsung kerapian
                  tata letak kertas F4/A4 sebelum memutuskan aktivasi.
                </p>
              </div>
              <span className="text-xs font-medium text-slate-500 whitespace-nowrap">
                Klik untuk pratinjau &amp; unduh PDF langsung
              </span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <button
                type="button"
                onClick={() => onOpenSample('modul')}
                className="text-left p-5 rounded-xl border border-emerald-200 bg-emerald-50/50 hover:bg-emerald-50 transition-colors flex flex-col justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2 text-xs font-bold text-[#059669]">
                    <BookOpenCheck className="w-4 h-4 shrink-0" />
                    <span>Untuk Diuji Wakasek Kurikulum</span>
                  </div>
                  <p className="text-sm font-bold text-[#0B192C]">
                    Unduh Sampel Modul Ajar (Untuk Diuji Wakasek Kurikulum)
                  </p>
                  <p className="text-xs text-slate-600">
                    Lengkap identitas mapel, Tujuan Pembelajaran, langkah Memahami–Merefleksi,
                    asesmen &amp; lembar LKPD siap cetak.
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#059669]">
                  <Download className="w-3.5 h-3.5 shrink-0" />
                  <span>Pratinjau &amp; Unduh PDF F4 →</span>
                </span>
              </button>

              <button
                type="button"
                onClick={() => onOpenSample('siapbos')}
                className="text-left p-5 rounded-xl border border-amber-300 bg-amber-50/60 hover:bg-amber-50 transition-colors flex flex-col justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2 text-xs font-bold text-amber-800">
                    <Landmark className="w-4 h-4 shrink-0" />
                    <span>Untuk Diuji Bendahara BOSP</span>
                  </div>
                  <p className="text-sm font-bold text-[#0B192C]">
                    Unduh Sampel 1 Bundel SPJ BOSP SIAPBOS (Untuk Diuji Bendahara)
                  </p>
                  <p className="text-xs text-slate-600">
                    Berisi contoh Kuitansi Dinas + PPN/PPh, SPK, BAPB Pemeriksaan, BAST, hingga
                    Surat Tugas &amp; SPPD otomatis.
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0B192C]">
                  <Printer className="w-3.5 h-3.5 shrink-0" />
                  <span>Pratinjau &amp; Unduh PDF F4 →</span>
                </span>
              </button>

              <button
                type="button"
                onClick={() => onOpenSample('operator')}
                className="text-left p-5 rounded-xl border border-sky-200 bg-sky-50/60 hover:bg-sky-50 transition-colors flex flex-col justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2 text-xs font-bold text-[#1D4ED8]">
                    <MailCheck className="w-4 h-4 shrink-0" />
                    <span>Untuk Diuji Operator Sekolah</span>
                  </div>
                  <p className="text-sm font-bold text-[#0B192C]">
                    Unduh Sampel Buku Agenda &amp; Surat Otomatis (Untuk Diuji Operator)
                  </p>
                  <p className="text-xs text-slate-600">
                    Menampilkan Buku Agenda Surat Masuk/Keluar yang sinkron otomatis dengan nomor
                    SPK/SPPD dari SIAPBOS + Template Surat Cepat.
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1D4ED8]">
                  <Download className="w-3.5 h-3.5 shrink-0" />
                  <span>Pratinjau &amp; Unduh PDF F4 →</span>
                </span>
              </button>
            </div>
          </div>

          {/* 5. KALKULATOR EFISIENSI WAKTU & BIAYA PER GURU (INTERAKTIF) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            <div className="lg:col-span-5 bg-[#0B192C] text-white rounded-2xl p-6 sm:p-7 flex flex-col justify-between gap-5">
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#D4AF37]">
                  <SlidersHorizontal className="w-4 h-4 shrink-0" />
                  <span>Kalkulator Efisiensi Sekolah Anda</span>
                </div>
                <h2 className="text-xl font-bold tracking-tight text-white">
                  Hitung Waktu &amp; Biaya yang Dihemat Setiap Semester
                </h2>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Geser jumlah guru di sekolah/madrasah Anda untuk melihat perbandingan biaya
                  lisensi dibandingkan kerja manual puluhan guru &amp; bendahara.
                </p>
              </div>

              <div className="space-y-3 bg-white/5 border border-white/15 rounded-xl p-4">
                <div className="flex items-center justify-between text-xs">
                  <label htmlFor="teacher-count-slider" className="font-semibold text-slate-200">
                    Jumlah Guru di Sekolah:
                  </label>
                  <span className="text-lg font-extrabold text-[#D4AF37] font-mono tabular-nums">
                    {teacherCount} Guru
                  </span>
                </div>
                <input
                  id="teacher-count-slider"
                  type="range"
                  min={10}
                  max={60}
                  step={1}
                  value={teacherCount}
                  onChange={(e) => setTeacherCount(Number(e.target.value))}
                  className="w-full accent-[#D4AF37] cursor-pointer"
                />
                <div className="flex justify-between text-[11px] text-slate-400 font-mono tabular-nums">
                  <span>10 Guru</span>
                  <span>25 Guru</span>
                  <span>40 Guru</span>
                  <span>60 Guru</span>
                </div>
              </div>

              <div className="text-xs text-slate-300">
                Basis perhitungan: Lisensi Satu Sekolah PRO + SIAPBOS{' '}
                <strong className="text-white font-mono tabular-nums">Rp 1.250.000/tahun</strong>{' '}
                tanpa batas jumlah akun guru, bendahara &amp; operator.
              </div>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col justify-between gap-4">
                <div className="space-y-2">
                  <span className="text-xs font-semibold text-red-700">
                    Cara Manual (Ketik &amp; Format Ulang)
                  </span>
                  <p className="text-2xl sm:text-3xl font-extrabold text-slate-900 font-mono tabular-nums">
                    {formatId(manualHoursPerSemester)} jam/semester
                  </p>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    <span className="font-mono tabular-nums font-semibold">{teacherCount} guru</span>{' '}
                    × <span className="font-mono tabular-nums">12 jam/semester</span> menyusun
                    perangkat ajar ({formatId(manualHoursPerYear)} jam kerja/tahun di luar jam
                    mengajar).
                  </p>
                </div>
                <div className="pt-3 border-t border-slate-100 text-xs text-slate-600">
                  Ditambah Bendahara BOSP &amp; Operator habis rata-rata{' '}
                  <strong className="text-slate-900">4 hari kerja/bulan</strong> mengetik kuitansi,
                  SPK, BKU &amp; agenda surat berulang.
                </div>
              </div>

              <div className="bg-emerald-50/70 border border-emerald-200 rounded-2xl p-6 flex flex-col justify-between gap-4">
                <div className="space-y-2">
                  <span className="text-xs font-semibold text-emerald-800">
                    Dengan SIPADU + SIAPBOS
                  </span>
                  <p className="text-2xl sm:text-3xl font-extrabold text-[#0B192C] font-mono tabular-nums">
                    Rp {formatId(costPerTeacherMonthly)}/guru/bln
                  </p>
                  <p className="text-xs text-slate-700 leading-relaxed">
                    Seluruh perangkat ajar guru, surat operator, dan 17 berkas SPJ BOSP selesai
                    dalam hitungan menit dengan format F4/A4 seragam siap audit.
                  </p>
                </div>
                <div className="pt-3 border-t border-emerald-200/80 flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-emerald-900">
                    Hemat {formatId(manualHoursPerYear)} jam kerja/tahun
                  </span>
                  <a
                    href="#harga-sekolah"
                    className="font-bold text-[#0B192C] hover:underline whitespace-nowrap"
                  >
                    Lihat Lisensi →
                  </a>
                </div>
              </div>
            </div>
          </div>

          {/* 6. DAFTAR ISI FITUR LENGKAP (3 TAB INTERAKTIF) */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 pb-4">
              <div className="space-y-1">
                <h2 className="text-xl font-bold tracking-tight text-[#0B192C]">
                  Daftar Isi Fitur Lengkap Ekosistem Sekolah SIPADU
                </h2>
                <p className="text-xs sm:text-sm text-slate-600">
                  Pilih ruang kerja di bawah untuk meninjau rincian dokumen dan fitur yang langsung
                  aktif di sekolah Anda.
                </p>
              </div>

              <div
                role="tablist"
                aria-label="Pilih rincian modul sekolah"
                className="flex flex-wrap gap-1.5 bg-slate-100 p-1 rounded-xl shrink-0"
              >
                {(
                  [
                    { id: 'guru', label: 'Ruang Guru (Perangkat Ajar)' },
                    { id: 'siapbos', label: 'SIAPBOS (17 Fitur SPJ BOSP)' },
                    { id: 'operator', label: 'Ruang Operator (Persuratan)' },
                  ] as const
                ).map((tab) => {
                  const active = activeFeatureTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setActiveFeatureTab(tab.id)}
                      className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-[#0B192C] text-white'
                          : 'text-slate-700 hover:text-[#0B192C] hover:bg-white/60'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-4 space-y-3">
                <h3 className="text-base font-bold text-[#0B192C]">{activeFeatureSpec.title}</h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {activeFeatureSpec.subtitle}
                </p>
                <div className="pt-2 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      activeFeatureTab === 'siapbos' && onOpenSiapbos
                        ? onOpenSiapbos()
                        : activeFeatureTab === 'operator' && onOpenOperatorSurat
                          ? onOpenOperatorSurat()
                          : onEnterSipadu()
                    }
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-[#0B192C] hover:bg-[#162D4D] rounded-lg transition-colors whitespace-nowrap"
                  >
                    <span>
                      Buka Ruang{' '}
                      {activeFeatureTab === 'guru'
                        ? 'Guru'
                        : activeFeatureTab === 'siapbos'
                          ? 'SIAPBOS'
                          : 'Operator'}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onOpenSample(
                        activeFeatureTab === 'siapbos'
                          ? 'siapbos'
                          : activeFeatureTab === 'operator'
                            ? 'operator'
                            : 'modul'
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#0B192C] bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Lihat Sampel PDF</span>
                  </button>
                </div>
              </div>

              <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-3">
                {activeFeatureSpec.items.map((item) => (
                  <div
                    key={item}
                    className="flex items-start gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200/80 text-xs text-slate-800 leading-relaxed"
                  >
                    <CheckCircle2 className="w-4 h-4 text-[#059669] shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* 7. PAKET HARGA "LISENSI SATU SEKOLAH" + SKEMA AKTIVASI MUDAH */}
          <div id="harga-sekolah" className="space-y-5 scroll-mt-20">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
              <div className="space-y-1">
                <p className="text-xs font-semibold text-[#059669]">
                  Model Langganan Resmi Sekolah · Bukan Patungan Per Guru
                </p>
                <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#0B192C]">
                  Paket Harga Lisensi Satu Sekolah &amp; Skema Aktivasi Mudah
                </h2>
              </div>
              <p className="text-xs text-slate-600 max-w-md">
                Jauh lebih hemat daripada puluhan guru &amp; bendahara menghabiskan ratusan jam
                kerja manual. Dilengkapi berkas SPJ pembelian resmi sekolah.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
              {/* Tier 1: Paket Uji Coba (Rp 0) */}
              <article className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col justify-between gap-6">
                <div className="space-y-4">
                  <div className="space-y-1">
                    <span className="text-xs font-semibold text-slate-500">
                      Uji Kualitas Sebelum Memutuskan
                    </span>
                    <h3 className="text-lg font-bold text-[#0B192C]">Paket Uji Coba</h3>
                  </div>

                  <div className="pb-4 border-b border-slate-100">
                    <span className="text-3xl font-extrabold text-[#0B192C] font-mono tabular-nums">
                      Rp 0
                    </span>
                    <span className="text-xs text-slate-500"> · Tanpa Login / Kartu</span>
                  </div>

                  <ul className="space-y-2.5 text-xs text-slate-700">
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-[#059669] shrink-0 mt-0.5" />
                      <span>
                        Unduh 3 sampel dokumen penuh (Modul Ajar + LKPD, Bundel SPJ SIAPBOS, &amp;
                        Buku Agenda Operator)
                      </span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-[#059669] shrink-0 mt-0.5" />
                      <span>Simulasi dashboard Perangkat Ajar, SIAPBOS &amp; Ruang Operator</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-[#059669] shrink-0 mt-0.5" />
                      <span>Cetak Jadwal Mengajar Pendidik tersedia Gratis (Rp 0)</span>
                    </li>
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() => onOpenSample('modul')}
                  className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-bold text-[#0B192C] bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors"
                >
                  <Download className="w-4 h-4 shrink-0" />
                  <span>Unduh 3 Sampel Dokumen Penuh</span>
                </button>
              </article>

              {/* Tier 2: Lisensi Satu Sekolah — Reguler (Rp 750.000 / Tahun) */}
              <article className="bg-white border border-slate-300 rounded-2xl p-6 flex flex-col justify-between gap-6">
                <div className="space-y-4">
                  <div className="space-y-1">
                    <span className="text-xs font-semibold text-[#1D4ED8]">
                      Akademik &amp; Persuratan Sekolah
                    </span>
                    <h3 className="text-lg font-bold text-[#0B192C]">
                      Lisensi Satu Sekolah — Reguler
                    </h3>
                  </div>

                  <div className="pb-4 border-b border-slate-100">
                    <span className="text-3xl font-extrabold text-[#0B192C] font-mono tabular-nums">
                      Rp 750.000
                    </span>
                    <span className="text-xs text-slate-500"> / Tahun · Satu Sekolah</span>
                  </div>

                  <ul className="space-y-2.5 text-xs text-slate-700">
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-[#1D4ED8] shrink-0 mt-0.5" />
                      <span>
                        <strong>Unlimited akun seluruh Guru &amp; Operator</strong> dalam 1 NPSN
                        sekolah
                      </span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-[#1D4ED8] shrink-0 mt-0.5" />
                      <span>
                        Perangkat Ajar lengkap (13 Dokumen Guru + 9 Dokumen Kepala Sekolah:
                        KSP/KOM, RKJM, RKT, CP–Modul Ajar)
                      </span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-[#1D4ED8] shrink-0 mt-0.5" />
                      <span>
                        Ruang Operator Surat Masuk/Keluar otomatis + Buku Agenda &amp; Cloud Save
                      </span>
                    </li>
                  </ul>
                </div>

                <div className="space-y-2">
                  <a
                    href={whatsappOfferRegulerUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-bold text-white bg-[#0B192C] hover:bg-[#162D4D] rounded-xl transition-colors"
                  >
                    <MessageCircle className="w-4 h-4 shrink-0" />
                    <span>Ajukan Lisensi Reguler via WhatsApp</span>
                  </a>
                  <button
                    type="button"
                    onClick={onEnterSipadu}
                    className="w-full py-2 text-xs font-semibold text-slate-600 hover:text-[#0B192C] hover:underline"
                  >
                    Buka Simulasi Workspace →
                  </button>
                </div>
              </article>

              {/* Tier 3: Lisensi Satu Sekolah — PRO + SIAPBOS (Rp 1.250.000 / Tahun — Rekomendasi Kepala Sekolah) */}
              <article className="bg-[#0B192C] text-white border-2 border-[#D4AF37] rounded-2xl p-6 flex flex-col justify-between gap-6 shadow-[0_20px_48px_-18px_rgba(11,25,44,0.5)]">
                <div className="space-y-4">
                  <div className="space-y-1">
                    <span className="text-xs font-bold text-[#D4AF37]">
                      Rekomendasi Kepala Sekolah · Paling Lengkap
                    </span>
                    <h3 className="text-lg font-bold text-white">
                      Lisensi Satu Sekolah — PRO + SIAPBOS
                    </h3>
                  </div>

                  <div className="pb-4 border-b border-white/15">
                    <span className="text-3xl font-extrabold text-[#D4AF37] font-mono tabular-nums">
                      Rp 1.250.000
                    </span>
                    <span className="text-xs text-slate-300"> / Tahun · Satu Sekolah</span>
                  </div>

                  <ul className="space-y-2.5 text-xs text-slate-200">
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-[#D4AF37] shrink-0 mt-0.5" />
                      <span>
                        <strong>Unlimited akun</strong> untuk seluruh Guru, Wakasek, Bendahara, dan
                        Operator.
                      </span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-[#D4AF37] shrink-0 mt-0.5" />
                      <span>
                        Akses penuh{' '}
                        <strong>
                          SIAPBOS (17 Fitur SPJ BOSP Otomatis + Jembatan ARKAS/e-RKAM + Cetak Bundel
                          1-Klik)
                        </strong>
                        .
                      </span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-[#D4AF37] shrink-0 mt-0.5" />
                      <span>
                        <strong>Dashboard Monitoring Kepala Sekolah</strong> (pantau serapan BOSP,
                        perangkat ajar guru &amp; surat).
                      </span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-[#D4AF37] shrink-0 mt-0.5" />
                      <span>
                        <strong>Gratis Paket Administrasi Pembelian Resmi</strong> (Surat
                        Penawaran, Kuitansi, Nota, BAST, NPWP).
                      </span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-[#D4AF37] shrink-0 mt-0.5" />
                      <span>
                        <strong>Garansi Penyesuaian Format Dinas 2×24 Jam</strong> + Grup
                        Pendampingan WhatsApp Prioritas.
                      </span>
                    </li>
                  </ul>
                </div>

                <div className="space-y-2.5">
                  <a
                    href={whatsappOfferProUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 px-4 py-3 text-xs font-bold text-[#0B192C] bg-[#D4AF37] hover:bg-amber-300 rounded-xl transition-colors text-center"
                  >
                    <MessageCircle className="w-4 h-4 shrink-0" />
                    <span>Aktifkan Akun Sekolah &amp; Minta Surat Penawaran Resmi (WhatsApp)</span>
                  </a>
                  <p className="text-[11px] text-slate-300 text-center leading-relaxed">
                    Bisa aktivasi akun sekolah terlebih dahulu sambil menunggu proses administrasi
                    pencairan sekolah.
                  </p>
                  {onOpenSiapbos && (
                    <button
                      type="button"
                      onClick={onOpenSiapbos}
                      className="w-full py-1.5 text-xs font-semibold text-amber-200 hover:text-white hover:underline"
                    >
                      Coba Demo Ruang SIAPBOS Sekarang →
                    </button>
                  )}
                </div>
              </article>
            </div>
          </div>

          {/* 8. EXISTING CORE PORTAL CARDS (SIPADU WORKSPACE + CAT SKD CPNS 2026) */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
            {/* LEFT CARD (Navy & Royal Gold): SIPADU — Sistem Perangkat Ajar & Administrasi Sekolah/Madrasah Digital */}
            <article className="rounded-2xl bg-[#0B192C] text-white border border-[#D4AF37]/45 p-6 sm:p-8 shadow-[0_22px_54px_-22px_rgba(11,25,44,0.45)] flex flex-col justify-between gap-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-3 border-b border-white/15 pb-4">
                  <div className="w-11 h-11 rounded-xl bg-[#D4AF37] text-[#0B192C] flex items-center justify-center shrink-0">
                    <Building2 className="w-5 h-5" />
                  </div>
                  <span className="text-xs font-semibold text-[#D4AF37] text-right">
                    Kurikulum Nasional · SD/MI, SMP/MTs, SMA/SMK/MA
                  </span>
                </div>

                <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white leading-snug">
                  SIPADU — Sistem Perangkat Ajar &amp; Administrasi Sekolah/Madrasah Digital
                </h2>

                <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                  Layanan otomatis penyusunan KSP/KOM, RKJM, RKT, CP, TP, ATP, Prota, Promes, Modul
                  Ajar, dan Bank Soal untuk jenjang SD/MI, SMP/MTs, SMA/SMK/MA sesuai Kurikulum
                  Nasional (Format F4/A4, Kop Surat Resmi, Sinkronisasi NPSN).
                </p>

                <ul className="space-y-2 pt-2 text-xs text-slate-200">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#D4AF37] shrink-0 mt-0.5" />
                    <span>
                      9 Dokumen Kepala Sekolah/Madrasah (KSP/KOM 7 Bab + 6 Lampiran, RKJM, RKT,
                      RKAS BOS)
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#D4AF37] shrink-0 mt-0.5" />
                    <span>
                      13 Perangkat Pembelajaran Guru &amp; Wali Kelas + Jadwal Mengajar Gratis
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#D4AF37] shrink-0 mt-0.5" />
                    <span>
                      Sinkronisasi NPSN 8 Digit, Impor Dapodik/EMIS, Logo Kabupaten &amp; Kop Surat
                    </span>
                  </li>
                </ul>
              </div>

              <div className="space-y-3 pt-4 border-t border-white/15">
                <button
                  type="button"
                  onClick={onEnterSipadu}
                  className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-bold text-[#0B192C] bg-[#D4AF37] hover:bg-amber-300 rounded-xl transition-colors"
                >
                  <span>Masuk Workspace Sekolah &amp; Guru</span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </button>

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
                  <button
                    type="button"
                    onClick={() => onOpenSample('ksp')}
                    className="inline-flex items-center gap-1.5 font-semibold text-[#D4AF37] hover:underline"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Lihat Contoh Dokumen KSP/KOM</span>
                  </button>
                  <button
                    type="button"
                    onClick={onOpenTokenValidation}
                    className="inline-flex items-center gap-1 font-medium text-slate-300 hover:text-white hover:underline"
                  >
                    <KeyRound className="w-3.5 h-3.5" />
                    <span>Validasi Token</span>
                  </button>
                </div>
              </div>
            </article>

            {/* RIGHT CARD (Emerald & Blue): SIMULASI TRY OUT CAT SKD CPNS 2026 */}
            <article className="rounded-2xl bg-white text-slate-900 border border-emerald-600/35 p-6 sm:p-8 shadow-[0_22px_54px_-22px_rgba(5,150,105,0.22)] flex flex-col justify-between gap-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-3 border-b border-slate-200 pb-4">
                  <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#059669] to-[#1D4ED8] text-white flex items-center justify-center shrink-0">
                    <GraduationCap className="w-5 h-5" />
                  </div>
                  <span className="text-xs font-semibold text-[#1D4ED8] text-right">
                    Standar Resmi BKN · TWK · TIU · TKP
                  </span>
                </div>

                <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[#0B192C] leading-snug">
                  SIMULASI TRY OUT CAT SKD CPNS 2026
                </h2>

                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  Sistem simulasi ujian berbasis komputer (CAT) berstandar BKN lengkap dengan
                  kisi-kisi resmi TWK, TIU, TKP, pengatur waktu otomatis, analisis nilai ambang
                  batas, serta pembahasan soal mendalam.
                </p>

                <ul className="space-y-2 pt-2 text-xs text-slate-700">
                  <li className="flex items-start gap-2">
                    <Target className="w-4 h-4 text-[#059669] shrink-0 mt-0.5" />
                    <span>
                      <strong>TWK (Ambang Batas 65):</strong> Nasionalisme, Integritas, Bela
                      Negara, Pilar Negara &amp; Bahasa Negara
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Target className="w-4 h-4 text-[#1D4ED8] shrink-0 mt-0.5" />
                    <span>
                      <strong>TIU (Ambang Batas 80):</strong> Kemampuan Verbal, Numerik, dan
                      Penalaran Figural
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Target className="w-4 h-4 text-[#059669] shrink-0 mt-0.5" />
                    <span>
                      <strong>TKP (Ambang Batas 166):</strong> Skoring bobot 1–5 &amp; pembahasan
                      soal mendalam tiap nomor
                    </span>
                  </li>
                </ul>
              </div>

              <div className="space-y-3 pt-4 border-t border-slate-200">
                <button
                  type="button"
                  onClick={onOpenCpns}
                  className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-bold text-white bg-gradient-to-r from-[#059669] to-[#1D4ED8] hover:from-emerald-700 hover:to-blue-800 rounded-xl shadow-[0_10px_26px_-10px_rgba(5,150,105,0.45)] transition-all"
                >
                  <span>Masuk Ruang Simulasi CAT CPNS</span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </button>

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                  <span className="inline-flex items-center gap-1.5 font-medium text-[#059669]">
                    <BookOpenCheck className="w-3.5 h-3.5 shrink-0" />
                    <span>Akses Simulasi SKD + SKB Adaptif</span>
                  </span>
                  <div className="flex flex-wrap items-center gap-3">
                    {onOpenTka && (
                      <button
                        type="button"
                        onClick={onOpenTka}
                        className="font-bold text-[#0B192C] hover:underline"
                      >
                        Ujian TKA Adaptif (/tka) →
                      </button>
                    )}
                    {onOpenSkb && (
                      <button
                        type="button"
                        onClick={onOpenSkb}
                        className="font-bold text-[#059669] hover:underline"
                      >
                        Simulasi CAT SKB (/skb) →
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={onOpenCpns}
                      className="font-semibold text-[#1D4ED8] hover:underline"
                    >
                      Rute /cpns →
                    </button>
                  </div>
                </div>
              </div>
            </article>
          </div>

          {/* 9. FEATURED MODULE CARD: SIAPBOS & RUANG OPERATOR */}
          {onOpenSiapbos && (
            <article className="rounded-2xl bg-gradient-to-br from-[#0B192C] via-[#0F294A] to-[#0C3559] text-white border-2 border-[#D4AF37]/60 p-6 sm:p-7 shadow-[0_22px_50px_-20px_rgba(11,25,44,0.5)] flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <div className="space-y-3.5 max-w-3xl">
                <div className="flex flex-wrap items-center gap-3">
                  <div className="w-11 h-11 rounded-xl bg-[#D4AF37] text-[#0B192C] flex items-center justify-center shrink-0">
                    <Landmark className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#D4AF37]">
                      Khusus Kepala Sekolah &amp; Bendahara · Kendali BOSP Tanpa Pusing
                    </p>
                    <h2 className="text-lg sm:text-xl font-extrabold tracking-tight text-white">
                      SIAPBOS — 1x Catat Belanja, 17 Berkas SPJ Siap Diperiksa Inspektorat
                    </h2>
                  </div>
                </div>

                <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                  Tersedia <strong>Beranda Kepala Sekolah (Anti-Pusing)</strong>,{' '}
                  <strong>Pemeriksa Kesiapan Audit Otomatis</strong>, dan{' '}
                  <strong>Demo Simulasi Sekolah 1-Klik</strong> untuk langsung melihat hasil SPJ
                  jadi lengkap (Kuitansi, SPK, Faktur, BAPB, BAST, SPMU, BKU, Pajak, &amp; BA Kas).
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1 text-xs">
                  <div className="rounded-lg bg-white/10 border border-white/15 px-3 py-2">
                    <div className="font-bold text-[#D4AF37]">Paket Belanja Cepat</div>
                    <div className="text-[11px] text-slate-200">
                      ATK, Honor, SPPD, Rapat &amp; Servis siap isi dalam hitungan detik
                    </div>
                  </div>
                  <div className="rounded-lg bg-white/10 border border-white/15 px-3 py-2">
                    <div className="font-bold text-emerald-300">Auto-Pilot Pajak BOSP</div>
                    <div className="text-[11px] text-slate-200">
                      PPN 11%, PPh 21, PPh 22 (&gt;2jt) &amp; PPh 23 otomatis terhitung rapi
                    </div>
                  </div>
                  <div className="rounded-lg bg-white/10 border border-white/15 px-3 py-2">
                    <div className="font-bold text-sky-200">Cek Kesiapan Audit</div>
                    <div className="text-[11px] text-slate-200">
                      Peringatan dini berkas kurang lengkap &amp; sinkron nomor ke Operator
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={onOpenSiapbos}
                  className="min-h-[46px] inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-bold text-[#0B192C] bg-[#D4AF37] hover:bg-amber-300 rounded-xl shadow-[0_10px_26px_-10px_rgba(212,175,55,0.45)] transition-colors whitespace-nowrap"
                >
                  <span>Coba Demo Ruang SIAPBOS (/siapbos)</span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </button>
                <button
                  type="button"
                  onClick={() => onOpenSample('siapbos')}
                  className="min-h-[42px] inline-flex items-center justify-center gap-2 px-5 py-2 text-xs font-bold text-amber-200 bg-white/5 hover:bg-white/15 border border-amber-300/40 rounded-xl transition-colors whitespace-nowrap"
                >
                  <Eye className="w-3.5 h-3.5 shrink-0" />
                  <span>Lihat Mini Bundel SPJ (F4)</span>
                </button>
                {onOpenOperatorSurat && (
                  <button
                    type="button"
                    onClick={onOpenOperatorSurat}
                    className="min-h-[42px] inline-flex items-center justify-center gap-2 px-5 py-2 text-xs font-bold text-white bg-white/10 hover:bg-white/20 border border-white/25 rounded-xl transition-colors whitespace-nowrap"
                  >
                    <MailCheck className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                    <span>Ruang Operator &amp; Surat (/operator)</span>
                  </button>
                )}
              </div>
            </article>
          )}

          {/* 10. FEATURED MODULE CARD: UJIAN TKA ADAPTIF (TES KEMAMPUAN AKADEMIK) */}
          {onOpenTka && (
            <article className="rounded-2xl bg-white text-slate-900 border-2 border-[#1D4ED8]/35 p-6 sm:p-7 shadow-[0_18px_42px_-20px_rgba(29,78,216,0.22)] flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <div className="space-y-3 max-w-3xl">
                <div className="flex flex-wrap items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#1D4ED8] text-white flex items-center justify-center shrink-0">
                    <BarChart3 className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#1D4ED8]">
                      Modul Asesmen Siswa · SD/MI, SMP/MTs, SMA/SMK/MA
                    </p>
                    <h2 className="text-lg sm:text-xl font-extrabold tracking-tight text-[#0B192C]">
                      UJIAN TKA ADAPTIF — TES KEMAMPUAN AKADEMIK (40 SOAL HOTS)
                    </h2>
                  </div>
                </div>

                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  Simulasi asesmen <strong>Numerasi &amp; Literasi</strong> berbasis level kognitif{' '}
                  <strong>C4–C6 (HOTS)</strong> dengan mesin adaptif otomatis (mulai Level 2, naik
                  jika benar hingga Level 4, turun jika salah), pengawasan layar penuh ketat
                  anti-tab-switch &amp; anti-screenshot, serta Sertifikat Hasil Simulasi TKA
                  (SHTKA) otomatis.
                </p>

                <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-slate-700 font-medium">
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#059669]" />
                    <span>40 Soal HOTS Adaptif (60 Menit) + SHTKA Otomatis</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-[#1D4ED8]" />
                    <span>Wajib Fullscreen + Watermark + Deteksi 3 Pelanggaran</span>
                  </span>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={onOpenTka}
                  className="min-h-[46px] inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-bold text-white bg-[#1D4ED8] hover:bg-blue-800 rounded-xl shadow-[0_10px_26px_-10px_rgba(29,78,216,0.45)] transition-colors whitespace-nowrap"
                >
                  <span>Ruang Peserta (/tka)</span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </button>
                {onOpenTkaExaminer && (
                  <button
                    type="button"
                    onClick={onOpenTkaExaminer}
                    className="min-h-[44px] inline-flex items-center justify-center gap-2 px-6 py-2.5 text-xs font-extrabold text-[#0B192C] bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-xl transition-colors whitespace-nowrap"
                  >
                    <span>Ruang Penguji (/tka/penguji)</span>
                    <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                  </button>
                )}
              </div>
            </article>
          )}
        </section>
      </main>

      {/* Unified Site Footer Across All Pages */}
      <SiteFooter
        onNavigatePath={onNavigatePath}
        onOpenTokenValidation={onOpenTokenValidation}
      />
    </div>
  );
};
