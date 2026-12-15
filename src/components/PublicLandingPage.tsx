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
  RotateCcw,
  ShieldCheck,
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
      '1x catat transaksi belanja/honor/SPPD langsung menghasilkan satu bendel berkas siap cetak.',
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
  onOpenCompliance,
  onOpenSample,
}) => {
  const promoVisible = isPromoActive();
  const [guruBillingCycle, setGuruBillingCycle] = useState<'semester' | 'tahun'>('tahun');
  const [activeFeatureTab, setActiveFeatureTab] = useState<'guru' | 'siapbos' | 'operator'>(
    'guru'
  );

  const handleGoCatalog = () => {
    if (onOpenCatalog) {
      onOpenCatalog();
    } else if (onNavigatePath) {
      onNavigatePath('/paket');
    }
  };

  const whatsappMitraUrl = getWhatsAppSupportPath(
    'Halo Admin SIPADU, saya ingin mengajukan sekolah / akun kami untuk Program Mitra Uji Coba Penuh GRATIS 1 Semester (kuota 5 sekolah pertama).'
  );
  const whatsappGuruUrl = getWhatsAppSupportPath(
    guruBillingCycle === 'semester'
      ? 'Halo Admin SIPADU, saya ingin mengaktifkan Paket Mandiri Guru — Perangkat Ajar (Rp 35.000 / Semester) untuk pembelian pribadi.'
      : 'Halo Admin SIPADU, saya ingin mengaktifkan Paket Mandiri Guru — Perangkat Ajar (Rp 50.000 / Tahun) untuk pembelian pribadi.'
  );
  const whatsappSiapbosOperatorUrl = getWhatsAppSupportPath(
    'Halo Admin SIPADU, saya ingin mengaktifkan Paket Praktis Bendahara & Operator — SIAPBOS + Persuratan (Rp 75.000 / Tahun).'
  );
  const whatsappYayasanUrl = getWhatsAppSupportPath(
    'Halo Admin SIPADU, kami ingin mengaktifkan Paket Yayasan / Sekolah Swasta — All-In-One 1 Sekolah (Rp 350.000 / Tahun).'
  );
  const whatsappRefundClaimUrl = getWhatsAppSupportPath(
    'Halo Admin SIPADU, saya ingin bertanya mengenai klaim Garansi Uang Kembali 100% (7 Hari Tanpa Potongan).'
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
            <a
              href="#mitra-uji-coba"
              className="hover:text-[#0B192C] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Mitra Uji Coba
            </a>
            <a
              href="#harga-paket"
              className="hover:text-[#0B192C] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Harga Hemat
            </a>
            {onOpenSiapbos && (
              <button
                type="button"
                onClick={onOpenSiapbos}
                className="font-bold text-sky-900 hover:text-[#0B192C] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
              >
                SIAPBOS
              </button>
            )}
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
              <span>Lihat Katalog Paket &amp; Aktivasi Instan →</span>
            </button>
          </div>
        </div>
      )}

      {/* Main Conversion Portal */}
      <main className="flex-1 flex flex-col justify-center">
        <section className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-10 py-8 sm:py-10 lg:py-12 space-y-10">
          {/* 1. HERO SECTION: FOKUS SOLUSI PRAKTIS UNTUK GURU, BENDAHARA & OPERATOR */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-9 lg:p-10 space-y-6">
            <div className="max-w-5xl space-y-4">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
                <span className="font-semibold text-[#059669]">
                  Aplikasi Web Otomatis Administrasi Sekolah · SD/MI, SMP/MTs, SMA/SMK/MA
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  Dikembangkan oleh{' '}
                  <strong className="text-[#0B192C]">Abdul Patah Haris, S.Pd.I, Gr.</strong>
                </span>
              </div>

              <h1 className="text-[clamp(1.7rem,3.2vw,2.85rem)] font-extrabold tracking-tight text-[#0B192C] leading-[1.13] text-balance">
                Selesaikan Administrasi Kelas, SPJ BOSP, dan Persuratan Sekolah dalam Hitungan
                Menit—Bukan Berminggu-minggu.
              </h1>

              <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-4xl">
                Aplikasi web otomatis siap cetak: cukup sekali isi data, Modul Ajar guru, 17 berkas
                SPJ SIAPBOS (Kuitansi, SPK, BAST, SPPD, BKU), dan Buku Agenda Surat Operator langsung
                jadi &amp; tersimpan aman di Cloud.
              </p>
            </div>

            {/* 2 Tombol Aksi Utama (CTA) */}
            <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3 pt-1">
              <a
                href="#uji-sampel"
                className="min-h-[48px] inline-flex items-center justify-center gap-2 px-6 py-3 text-xs sm:text-sm font-bold text-white bg-[#059669] hover:bg-emerald-700 rounded-xl transition-colors whitespace-nowrap"
              >
                <Download className="w-4 h-4 shrink-0" />
                <span>Coba Sampel Gratis Sekarang (Tanpa Daftar)</span>
              </a>
              <a
                href="#mitra-uji-coba"
                className="min-h-[48px] inline-flex items-center justify-center gap-2 px-6 py-3 text-xs sm:text-sm font-bold text-[#0B192C] bg-[#D4AF37] hover:bg-amber-300 rounded-xl transition-colors whitespace-nowrap"
              >
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span>Daftar Program Mitra Uji Coba Gratis (Sisa 5 Kuota Sekolah)</span>
              </a>
            </div>

            {/* Reassurance strip without pill clutter */}
            <div className="pt-4 border-t border-slate-200 grid grid-cols-1 md:grid-cols-3 gap-3 text-xs text-slate-700">
              <div className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#059669] shrink-0 mt-0.5" />
                <span>
                  <strong className="text-[#0B192C]">Beli Pribadi Tanpa Birokrasi:</strong> Mulai Rp
                  35.000/semester tanpa menunggu pencairan dana sekolah.
                </span>
              </div>
              <div className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#059669] shrink-0 mt-0.5" />
                <span>
                  <strong className="text-[#0B192C]">Cetak Presisi F4/A4 &amp; PDF/Word:</strong>{' '}
                  Format rapi tinggal ganti nama sekolah &amp; guru.
                </span>
              </div>
              <div className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#059669] shrink-0 mt-0.5" />
                <span>
                  <strong className="text-[#0B192C]">Garansi Uang Kembali 100%:</strong> Jika format
                  tidak sesuai, dana kembali penuh dalam 7 hari.
                </span>
              </div>
            </div>
          </div>

          {/* 2. SECTION "UJI KUALITAS DOKUMEN GRATIS" (TANPA LOGIN) */}
          <div
            id="uji-sampel"
            className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-5 scroll-mt-20"
          >
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-3 border-b border-slate-200 pb-4">
              <div className="space-y-1 max-w-3xl">
                <p className="text-xs font-semibold text-[#059669]">
                  Uji Kualitas Dokumen Gratis (Tanpa Login)
                </p>
                <h2 className="text-xl font-extrabold tracking-tight text-[#0B192C]">
                  Unduh &amp; Cetak Sampel Nyata untuk Diuji ke Pengawas atau Bendahara Senior
                </h2>
                <p className="text-xs sm:text-sm text-slate-600">
                  Klik salah satu kartu di bawah untuk langsung melihat pratinjau ukuran kertas
                  F4/A4 dan mengunduh file PDF contoh tanpa perlu mendaftar.
                </p>
              </div>
              <span className="text-xs font-medium text-slate-500 whitespace-nowrap">
                Gratis · Tanpa Pendaftaran · Siap Cetak
              </span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              {/* Sampel 1 (Untuk Guru) */}
              <button
                type="button"
                onClick={() => onOpenSample('modul')}
                className="text-left p-5 rounded-xl border border-emerald-200 bg-emerald-50/50 hover:bg-emerald-50 transition-colors flex flex-col justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2 text-xs font-bold text-[#059669]">
                    <BookOpenCheck className="w-4 h-4 shrink-0" />
                    <span>Sampel 1 (Untuk Guru)</span>
                  </div>
                  <p className="text-sm font-bold text-[#0B192C]">
                    1 File Modul Ajar Kurikulum Merdeka Siap Cetak
                  </p>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Rapi, lengkap Tujuan Pembelajaran (TP), Langkah Pembelajaran (Memahami,
                    Mengaplikasi, Merefleksi), Asesmen KKTP, dan lembar LKPD siap cetak.
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#059669]">
                  <Download className="w-3.5 h-3.5 shrink-0" />
                  <span>Pratinjau &amp; Unduh Sampel Guru (PDF) →</span>
                </span>
              </button>

              {/* Sampel 2 (Untuk Bendahara / Staf TU) */}
              <button
                type="button"
                onClick={() => onOpenSample('siapbos')}
                className="text-left p-5 rounded-xl border border-amber-300 bg-amber-50/60 hover:bg-amber-50 transition-colors flex flex-col justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2 text-xs font-bold text-amber-800">
                    <Landmark className="w-4 h-4 shrink-0" />
                    <span>Sampel 2 (Untuk Bendahara / Staf TU)</span>
                  </div>
                  <p className="text-sm font-bold text-[#0B192C]">
                    1 File PDF Mini Bundel SIAPBOS (1x Input)
                  </p>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Contoh hasil cetak otomatis Kuitansi Dinas + PPN/PPh, SPK, BAPB Pemeriksaan,
                    BAST, hingga Surat Tugas &amp; SPPD dari 1x input data.
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0B192C]">
                  <Printer className="w-3.5 h-3.5 shrink-0" />
                  <span>Pratinjau &amp; Unduh Mini Bundel SIAPBOS →</span>
                </span>
              </button>

              {/* Sampel 3 (Untuk Operator Sekolah) */}
              <button
                type="button"
                onClick={() => onOpenSample('operator')}
                className="text-left p-5 rounded-xl border border-sky-200 bg-sky-50/60 hover:bg-sky-50 transition-colors flex flex-col justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2 text-xs font-bold text-[#1D4ED8]">
                    <MailCheck className="w-4 h-4 shrink-0" />
                    <span>Sampel 3 (Untuk Operator Sekolah)</span>
                  </div>
                  <p className="text-sm font-bold text-[#0B192C]">
                    1 File Format Buku Agenda Surat Masuk &amp; Keluar Otomatis
                  </p>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Menampilkan Buku Agenda terintegrasi dengan nomor SPK/SPPD dari SIAPBOS tanpa
                    input ganda, beserta contoh Template Surat Cepat.
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1D4ED8]">
                  <Download className="w-3.5 h-3.5 shrink-0" />
                  <span>Pratinjau &amp; Unduh Sampel Operator (PDF) →</span>
                </span>
              </button>
            </div>
          </div>

          {/* 3. PROGRAM "MITRA UJI COBA GRATIS" (VALIDASI & TESTIMONI NYATA) */}
          <div
            id="mitra-uji-coba"
            className="rounded-2xl bg-[#0B192C] text-white border-2 border-[#D4AF37] p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6 scroll-mt-20"
          >
            <div className="space-y-3 max-w-3xl">
              <div className="flex flex-wrap items-center gap-3 text-xs">
                <span className="font-bold text-[#D4AF37]">
                  Program Validasi &amp; Pendampingan Awal
                </span>
                <span aria-hidden="true" className="text-slate-500">
                  ·
                </span>
                <span className="font-mono tabular-nums font-bold text-emerald-300">
                  Tersisa 3 dari 5 kuota
                </span>
              </div>

              <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-white text-balance">
                Program Mitra Uji Coba Penuh — Gratis untuk 5 Sekolah Pertama
              </h2>

              <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                Kami membuka akses penuh GRATIS selama 1 semester untuk 5 guru, bendahara, atau
                sekolah mitra pertama yang bersedia menguji sistem kami dan memberikan masukan format
                dokumen sesuai pengawas daerah Anda.
              </p>

              {/* Progress indicator for quota */}
              <div className="max-w-sm space-y-1.5 pt-1">
                <div className="flex justify-between text-[11px] font-mono tabular-nums text-slate-300">
                  <span>2 Sekolah Terdaftar</span>
                  <span className="text-[#D4AF37] font-bold">Tersisa 3 dari 5 kuota</span>
                </div>
                <div className="h-2 rounded-full bg-white/15 overflow-hidden">
                  <div className="h-full w-2/5 bg-[#D4AF37] rounded-full" />
                </div>
              </div>
            </div>

            <div className="flex flex-col items-stretch sm:items-start lg:items-end gap-2.5 shrink-0">
              <a
                href={whatsappMitraUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[48px] inline-flex items-center justify-center gap-2 px-6 py-3 text-xs sm:text-sm font-bold text-[#0B192C] bg-[#D4AF37] hover:bg-amber-300 rounded-xl transition-colors whitespace-nowrap"
              >
                <MessageCircle className="w-4 h-4 shrink-0" />
                <span>Ajukan Sekolah Anda Jadi Mitra Uji Coba (via WhatsApp)</span>
              </a>
              <button
                type="button"
                onClick={() => onOpenAuth('register')}
                className="text-xs font-semibold text-emerald-300 hover:text-white hover:underline text-center lg:text-right py-1"
              >
                Atau Daftar Akun Uji Coba Sekarang →
              </button>
            </div>
          </div>

          {/* 4. SKEMA HARGA TERJANGKAU & AMAN (TANPA RIBET BIROKRASI BOS) */}
          <div id="harga-paket" className="space-y-6 scroll-mt-20">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
              <div className="space-y-1 max-w-3xl">
                <p className="text-xs font-semibold text-[#059669]">
                  Tanpa Ribet Birokrasi BOS · Cocok untuk Pembelian Pribadi &amp; Sekolah Swasta
                </p>
                <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#0B192C]">
                  Skema Harga Terjangkau &amp; Aman (Aktivasi Langsung)
                </h2>
              </div>
              <p className="text-xs text-slate-600 max-w-md">
                Mulai seharga secangkir kopi per bulan. Pembelian pribadi guru/bendahara tidak
                memerlukan proses SPJ atau menunggu pencairan dana sekolah.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
              {/* Paket 1: Paket Mandiri Guru — Perangkat Ajar */}
              <article className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col justify-between gap-6">
                <div className="space-y-4">
                  <div className="space-y-1">
                    <span className="text-xs font-semibold text-[#059669]">
                      Pembelian Pribadi Guru
                    </span>
                    <h3 className="text-lg font-bold text-[#0B192C]">
                      Paket Mandiri Guru — Perangkat Ajar
                    </h3>
                  </div>

                  {/* Interactive Semester vs Tahun selector */}
                  <div className="space-y-2 pb-4 border-b border-slate-100">
                    <div
                      role="tablist"
                      aria-label="Pilih masa aktif Paket Mandiri Guru"
                      className="inline-flex rounded-lg bg-slate-100 p-1 text-xs"
                    >
                      <button
                        type="button"
                        role="tab"
                        aria-selected={guruBillingCycle === 'semester'}
                        onClick={() => setGuruBillingCycle('semester')}
                        className={`px-3 py-1 font-semibold rounded-md transition-colors whitespace-nowrap ${
                          guruBillingCycle === 'semester'
                            ? 'bg-white text-[#0B192C] shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        1 Semester
                      </button>
                      <button
                        type="button"
                        role="tab"
                        aria-selected={guruBillingCycle === 'tahun'}
                        onClick={() => setGuruBillingCycle('tahun')}
                        className={`px-3 py-1 font-semibold rounded-md transition-colors whitespace-nowrap ${
                          guruBillingCycle === 'tahun'
                            ? 'bg-white text-[#0B192C] shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        1 Tahun (Hemat)
                      </button>
                    </div>
                    <div className="flex items-baseline gap-2">
                      <span className="text-3xl font-extrabold text-[#0B192C] font-mono tabular-nums">
                        {guruBillingCycle === 'semester' ? 'Rp 35.000' : 'Rp 50.000'}
                      </span>
                      <span className="text-xs text-slate-500">
                        / {guruBillingCycle === 'semester' ? 'Semester' : 'Tahun'}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500">
                      Pilihan tersedia: Rp 35.000 / Semester atau Rp 50.000 / Tahun
                    </p>
                  </div>

                  <ul className="space-y-2.5 text-xs text-slate-700">
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-[#059669] shrink-0 mt-0.5" />
                      <span>
                        Akses penuh generator Modul Ajar, ATP, Prota, Promes, Jurnal Mengajar, &amp;
                        Bank Soal untuk jenjang/mapel pilihan.
                      </span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-[#059669] shrink-0 mt-0.5" />
                      <span>
                        Format rapi tinggal ganti nama sekolah &amp; guru, tersimpan di Cloud.
                      </span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-[#059669] shrink-0 mt-0.5" />
                      <span>
                        <em>
                          Cocok untuk pembelian pribadi guru tanpa perlu menunggu pencairan dana
                          sekolah.
                        </em>
                      </span>
                    </li>
                  </ul>
                </div>

                <div className="space-y-2">
                  <a
                    href={whatsappGuruUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-bold text-white bg-[#059669] hover:bg-emerald-700 rounded-xl transition-colors"
                  >
                    <MessageCircle className="w-4 h-4 shrink-0" />
                    <span>
                      Aktifkan Paket Guru (
                      {guruBillingCycle === 'semester' ? 'Rp 35rb' : 'Rp 50rb'})
                    </span>
                  </a>
                  <button
                    type="button"
                    onClick={onEnterSipadu}
                    className="w-full py-1.5 text-xs font-semibold text-slate-600 hover:text-[#0B192C] hover:underline"
                  >
                    Coba Generator Perangkat Ajar →
                  </button>
                </div>
              </article>

              {/* Paket 2: Paket Praktis Bendahara & Operator — SIAPBOS + Persuratan (Paling Laris) */}
              <article className="bg-[#0B192C] text-white border-2 border-[#D4AF37] rounded-2xl p-6 flex flex-col justify-between gap-6 shadow-[0_20px_48px_-18px_rgba(11,25,44,0.5)]">
                <div className="space-y-4">
                  <div className="space-y-1">
                    <span className="text-xs font-bold text-[#D4AF37]">
                      Paling Laris · Pembelian Pribadi Staf / Sekolah
                    </span>
                    <h3 className="text-lg font-bold text-white">
                      Paket Praktis Bendahara &amp; Operator — SIAPBOS + Persuratan
                    </h3>
                  </div>

                  <div className="pb-4 border-b border-white/15">
                    <span className="text-3xl font-extrabold text-[#D4AF37] font-mono tabular-nums">
                      Rp 75.000
                    </span>
                    <span className="text-xs text-slate-300"> / Tahun (Setara Rp 6.250/bln)</span>
                  </div>

                  <ul className="space-y-2.5 text-xs text-slate-200">
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-[#D4AF37] shrink-0 mt-0.5" />
                      <span>
                        Akses penuh <strong>17 Fitur SIAPBOS</strong> (1x input cetak Kuitansi, SPK,
                        Faktur, BAPB, BAST, SPMU, Honor, SPPD, BKU, SPTJM, Impor ARKAS/e-RKAM,
                        Kalkulator Pajak, &amp; Cetak Bundel 1-Klik).
                      </span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-[#D4AF37] shrink-0 mt-0.5" />
                      <span>
                        Akses penuh <strong>Ruang Operator</strong> (Surat Masuk &amp; Keluar
                        terintegrasi nomor otomatis + Template Surat Mutasi/Undangan).
                      </span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-[#D4AF37] shrink-0 mt-0.5" />
                      <span>
                        Penyimpanan Cloud Online aman (buka dari laptop/HP mana saja tanpa takut
                        data hilang).
                      </span>
                    </li>
                  </ul>
                </div>

                <div className="space-y-2">
                  <a
                    href={whatsappSiapbosOperatorUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 px-4 py-3 text-xs font-bold text-[#0B192C] bg-[#D4AF37] hover:bg-amber-300 rounded-xl transition-colors text-center"
                  >
                    <MessageCircle className="w-4 h-4 shrink-0" />
                    <span>Aktifkan SIAPBOS + Operator (Rp 75rb/Thn)</span>
                  </a>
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

              {/* Paket 3: Paket Yayasan / Sekolah Swasta — All-In-One 1 Sekolah */}
              <article className="bg-white border border-slate-300 rounded-2xl p-6 flex flex-col justify-between gap-6">
                <div className="space-y-4">
                  <div className="space-y-1">
                    <span className="text-xs font-semibold text-[#1D4ED8]">
                      Kas Internal Sekolah Swasta / Yayasan
                    </span>
                    <h3 className="text-lg font-bold text-[#0B192C]">
                      Paket Yayasan / Sekolah Swasta — All-In-One 1 Sekolah
                    </h3>
                  </div>

                  <div className="pb-4 border-b border-slate-100">
                    <span className="text-3xl font-extrabold text-[#0B192C] font-mono tabular-nums">
                      Rp 350.000
                    </span>
                    <span className="text-xs text-slate-500"> / Tahun · Unlimited Akun</span>
                  </div>

                  <ul className="space-y-2.5 text-xs text-slate-700">
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-[#1D4ED8] shrink-0 mt-0.5" />
                      <span>
                        Berlaku untuk <strong>1 Sekolah Swasta / Yayasan</strong> (Unlimited akun
                        untuk seluruh Guru, Bendahara, dan Operator).
                      </span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-[#1D4ED8] shrink-0 mt-0.5" />
                      <span>
                        Akses seluruh modul Perangkat Ajar + SIAPBOS (17 dokumen SPJ) + Ruang
                        Operator Persuratan.
                      </span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-[#1D4ED8] shrink-0 mt-0.5" />
                      <span>
                        Prioritas bantuan teknis penyesuaian format &amp; pendampingan langsung via
                        WhatsApp.
                      </span>
                    </li>
                  </ul>
                </div>

                <div className="space-y-2">
                  <a
                    href={whatsappYayasanUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-bold text-white bg-[#0B192C] hover:bg-[#162D4D] rounded-xl transition-colors"
                  >
                    <MessageCircle className="w-4 h-4 shrink-0" />
                    <span>Aktifkan Paket Yayasan / Swasta (Rp 350rb)</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => onOpenAuth('register')}
                    className="w-full py-1.5 text-xs font-semibold text-slate-600 hover:text-[#0B192C] hover:underline"
                  >
                    Daftar Akun Sekolah Sekarang →
                  </button>
                </div>
              </article>
            </div>

            {/* 5. KOTAK "GARANSI UANG KEMBALI 100% TANPA POTONGAN" (RISK REVERSAL) */}
            <div className="rounded-2xl border-2 border-[#059669] bg-gradient-to-br from-emerald-50 via-white to-amber-50/70 p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <div className="space-y-2.5 max-w-4xl">
                <div className="flex items-center gap-2 text-xs font-bold text-[#059669]">
                  <RotateCcw className="w-4 h-4 shrink-0" />
                  <span>Jaminan Kepuasan Pengguna (Berlaku 7 Hari Setelah Aktivasi)</span>
                </div>
                <h3 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#0B192C]">
                  Garansi Uang Kembali 100% — Tanpa Ribet, Tanpa Potongan
                </h3>
                <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                  Kami menjamin seluruh hasil cetakan dokumen di{' '}
                  <strong>SIPADU.MY.ID</strong> rapi, terstruktur, dan sesuai format administrasi
                  sekolah saat ini. Jika setelah membeli Anda merasa format dokumen berantakan,
                  tidak bisa dipakai, atau tidak sesuai kebutuhan Anda, cukup hubungi admin dalam{' '}
                  <strong>7 hari</strong> dan uang Anda kami kembalikan <strong>100% penuh</strong>.
                </p>
              </div>
              <div className="flex flex-col gap-2 shrink-0">
                <a
                  href={whatsappRefundClaimUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 text-xs font-bold text-white bg-[#059669] hover:bg-emerald-700 rounded-xl transition-colors whitespace-nowrap"
                >
                  <ShieldCheck className="w-4 h-4 shrink-0" />
                  <span>Tanya Jaminan &amp; Aktivasi (WhatsApp)</span>
                </a>
                <button
                  type="button"
                  onClick={() => onOpenCompliance('refund')}
                  className="text-xs font-semibold text-[#0B192C] hover:underline text-center"
                >
                  Baca Kebijakan Garansi Lengkap →
                </button>
              </div>
            </div>
          </div>

          {/* 6. DAFTAR ISI FITUR LENGKAP (3 TAB INTERAKTIF) */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 pb-4">
              <div className="space-y-1">
                <h2 className="text-xl font-bold tracking-tight text-[#0B192C]">
                  Rincian Fitur Aplikasi Web SIPADU (Cetak Otomatis Real-Time)
                </h2>
                <p className="text-xs sm:text-sm text-slate-600">
                  Pilih ruang kerja di bawah untuk melihat daftar dokumen siap cetak yang langsung
                  dihasilkan sistem.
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

          {/* 7. EXISTING CORE PORTAL CARDS (SIPADU WORKSPACE + CAT SKD CPNS 2026) */}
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

          {/* 8. FEATURED MODULE CARD: SIAPBOS & RUANG OPERATOR */}
          {onOpenSiapbos && (
            <article className="rounded-2xl bg-gradient-to-br from-[#0B192C] via-[#0F294A] to-[#0C3559] text-white border-2 border-[#D4AF37]/60 p-6 sm:p-7 shadow-[0_22px_50px_-20px_rgba(11,25,44,0.5)] flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <div className="space-y-3.5 max-w-3xl">
                <div className="flex flex-wrap items-center gap-3">
                  <div className="w-11 h-11 rounded-xl bg-[#D4AF37] text-[#0B192C] flex items-center justify-center shrink-0">
                    <Landmark className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#D4AF37]">
                      Khusus Bendahara &amp; Operator · Kendali BOSP Tanpa Pusing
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

          {/* 9. FEATURED MODULE CARD: UJIAN TKA ADAPTIF (TES KEMAMPUAN AKADEMIK) */}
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
