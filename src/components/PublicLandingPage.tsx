import React, { useState } from 'react';
import {
  ArrowRight,
  BookOpenCheck,
  CheckCircle2,
  CloudUpload,
  Download,
  Eye,
  History,
  KeyRound,
  Landmark,
  MailCheck,
  MessageCircle,
  Printer,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react';
import { PROMO_BADGE_TEXT, isPromoActive } from '../../shared/sipaduPackages.ts';
import { getWhatsAppSupportPath } from '../utils/schoolGovernance.ts';
import { PRINCIPAL_SAMPLE_PACK } from '../data/principalSamplePack.ts';
import { SIAPBOS_CATALOG_DOCS } from '../data/siapbosDocCatalog.ts';
import type { ComplianceTab } from './ComplianceInfoModal.tsx';
import { ProtectedSamplePreview } from './ProtectedSamplePreview.tsx';
import {
  SAMPLE_TABS,
  SampleSheetDocumentContent,
  type SampleDocKind,
} from './SampleDocumentPreviewModal.tsx';
import { SchoolPricingCards } from './SchoolPricingCards.tsx';
import { CostEfficiencySection } from './CostEfficiencySection.tsx';
import { EasyOrderStepsSection } from './EasyOrderStepsSection.tsx';
import { FloatingWhatsAppButton } from './FloatingWhatsAppButton.tsx';
import { SipaduFaqSection } from './SipaduFaqSection.tsx';
import { SiteFooter, type FooterTargetPath } from './SiteFooter.tsx';
import { SipaduGuaranteeSection } from './SipaduGuaranteeSection.tsx';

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
    title: 'Ruang Guru & Kurikulum — 13 Perangkat Ajar + 9 Dokumen Kepsek',
    subtitle:
      'Cukup isi identitas sekolah / NPSN 8 digit sekali. Seluruh format F4/A4, kop surat resmi, hingga perhitungan jam mengajar otomatis sinkron tanpa edit manual.',
    items: [
      {
        no: '01',
        title: 'Modul Ajar Pembelajaran Mendalam + LKPD',
        desc: 'Lengkap TP, langkah Memahami–Mengaplikasi–Merefleksi, KKTP, dan lembar kerja siap bagikan.',
      },
      {
        no: '02',
        title: 'Dokumen 1 KSP / KOM Lengkap (BAB I–VII)',
        desc: 'Termasuk analisis Rapor Pendidikan, struktur JP, 6 Lampiran SK, serta Pengesahan 4 Pejabat.',
      },
      {
        no: '03',
        title: 'Prota, Promes & ATP Sinkron JP 100%',
        desc: 'Alokasi pekan efektif dan total jam tatap muka otomatis klop antar dokumen.',
      },
      {
        no: '04',
        title: 'RKJM 4 Tahunan & RKT / RKAS BOS',
        desc: 'Selaras 8 Standar Nasional Pendidikan dan kebutuhan pengawasan kepala sekolah.',
      },
      {
        no: '05',
        title: 'Bank Soal, Kisi-kisi & Jurnal Harian',
        desc: 'Tersedia instrumen sumatif/formatif, administrasi wali kelas, serta rekap nilai.',
      },
      {
        no: '06',
        title: 'Jadwal Mengajar Anti-Bentrok (Gratis Rp 0)',
        desc: 'Ekspor ke PDF anti-edit dan Word (.docx) yang tetap rapi dibuka di laptop mana saja.',
      },
    ],
  },
  siapbos: {
    title: 'SIAPBOS — 1x Catat Belanja, 17 Berkas SPJ Siap Diperiksa Inspektorat',
    subtitle:
      'Dilengkapi jembatan impor Excel/CSV dari ARKAS Kemendikdasmen & e-RKAM V2 Kemenag Madrasah, serta kalkulator PPN/PPh otomatis.',
    items: [
      {
        no: '01',
        title: 'Kuitansi Dinas BOSP & Terbilang Baku',
        desc: 'Kode rekening otomatis beserta pemotongan PPN 11%/12%, PPh 21, PPh 22 (> Rp 2jt), & PPh 23.',
      },
      {
        no: '02',
        title: 'SPK, Faktur Rekanan, BAPB & BAST',
        desc: 'Satu kali input transaksi belanja langsung melahirkan seluruh berkas pengadaan.',
      },
      {
        no: '03',
        title: 'Surat Tugas, SPPD 3 Halaman & Honorarium',
        desc: 'Lengkap kolom I–V perjalanan dinas dan daftar penerimaan honor beserta potongan pajak.',
      },
      {
        no: '04',
        title: 'BKU, Pembantu Bank/Tunai/Pajak & BA Kas',
        desc: 'Pembukuan bulanan dan berita acara penutupan kas terhitung otomatis tanpa selisih.',
      },
      {
        no: '05',
        title: 'Pemeriksa Kesiapan Audit Otomatis',
        desc: 'Mendeteksi dini kekurangan lampiran, tanda tangan, atau kode belanja sebelum pemeriksaan.',
      },
      {
        no: '06',
        title: 'Bundel Audit 1-Klik PDF & Sinkron Operator',
        desc: 'Setiap nomor SPK/SPPD langsung tercatat ke Buku Agenda Surat Keluar Operator tanpa ganda.',
      },
    ],
  },
  operator: {
    title: 'Ruang Operator Sekolah — Persuratan Masuk & Keluar Cloud',
    subtitle:
      'Semua agenda surat tersimpan rapi di Cloud Database sehingga aman saat ganti perangkat dan selalu sinkron dengan penomoran Bendahara SIAPBOS.',
    items: [
      {
        no: '01',
        title: 'Register Surat Masuk & Disposisi KS',
        desc: 'Catat pengirim, nomor agenda, sifat surat, disposisi kepala sekolah, dan lampiran arsip.',
      },
      {
        no: '02',
        title: 'Auto-Sync Nomor Keluar SIAPBOS',
        desc: 'Nomor SPK, Surat Tugas, SPPD, & pengantar SPJ langsung terbukukan tanpa bentrok nomor.',
      },
      {
        no: '03',
        title: '4 Template Surat Cepat Siap Cetak',
        desc: 'Surat Keterangan Aktif/Mutasi Siswa, Undangan Wali/Komite, Permohonan, & Surat Tugas.',
      },
      {
        no: '04',
        title: 'Cetak Buku Agenda F4 & Ekspor Excel (.xlsx)',
        desc: 'Rekapitulasi surat bulanan dan tahunan siap cetak atau diunduh untuk laporan dinas.',
      },
    ],
  },
} as const;

export const PublicLandingPage: React.FC<PublicLandingPageProps> = ({
  isAuthenticated,
  onGoHome,
  onEnterSipadu,
  onOpenAuth,
  onOpenCpns,
  onOpenSkb: _onOpenSkb,
  onOpenTka,
  onOpenTkaExaminer: _onOpenTkaExaminer,
  onOpenSiapbos,
  onOpenOperatorSurat,
  onOpenCatalog,
  onNavigatePath,
  onOpenTokenValidation,
  onOpenCompliance,
  onOpenSample,
}) => {
  const promoVisible = isPromoActive();
  const [activeFeatureTab, setActiveFeatureTab] = useState<'guru' | 'siapbos' | 'operator'>(
    'guru'
  );
  const [inlineSample, setInlineSample] = useState<SampleDocKind>('ksp');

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
  const whatsappRefundClaimUrl = getWhatsAppSupportPath(
    'Halo Admin SIPADU, saya ingin bertanya mengenai klaim Garansi Uang Kembali 100% (7 Hari Tanpa Potongan).'
  );

  const activeFeatureSpec = FEATURE_TAB_CATALOG[activeFeatureTab];

  return (
    <div className="min-h-screen bg-white text-slate-900 flex flex-col">
      {/* Top Bar Contract: 3 Clean Zones */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-xs border-b border-slate-200/90">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={onGoHome}
            className="text-lg font-extrabold tracking-tight text-[#0B192C] hover:text-[#1D4ED8] transition-colors whitespace-nowrap shrink-0"
          >
            SIPADU
          </button>

          <nav
            aria-label="Navigasi utama SIPADU"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
          >
            <a
              href="#uji-sampel"
              className="hover:text-[#0B192C] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Contoh Dokumen
            </a>
            <a
              href="#cara-pesan"
              className="hover:text-[#0B192C] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Cara Pesan
            </a>
            <a
              href="#rincian-modul"
              className="hover:text-[#0B192C] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Fitur
            </a>
            <a
              href="#harga-paket"
              className="hover:text-[#0B192C] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Paket &amp; Harga
            </a>
            <a
              href="#faq"
              className="hover:text-[#0B192C] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              FAQ
            </a>
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => (isAuthenticated ? onEnterSipadu() : onOpenAuth('login'))}
              className="hidden sm:inline-flex px-3 py-2 text-xs font-semibold text-[#0B192C] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              {isAuthenticated ? 'Workspace' : 'Masuk'}
            </button>
            <button
              type="button"
              onClick={handleGoCatalog}
              className="px-4 py-2 text-xs font-extrabold text-[#0B192C] bg-[#D4AF37] hover:bg-amber-300 rounded-lg transition-colors whitespace-nowrap shrink-0 shadow-xs"
            >
              PESAN SEKARANG
            </button>
          </div>
        </div>

        {/* Mobile Quick Links */}
        <div className="md:hidden border-t border-slate-100 bg-[#FDFBF6] px-4 py-2 flex items-center gap-4 overflow-x-auto text-xs">
          <a href="#cara-pesan" className="font-semibold text-[#0B192C] hover:underline whitespace-nowrap shrink-0">
            Cara Pesan
          </a>
          <a href="#uji-sampel" className="font-semibold text-slate-700 hover:underline whitespace-nowrap shrink-0">
            Contoh Dokumen
          </a>
          <a href="#harga-paket" className="font-semibold text-slate-700 hover:underline whitespace-nowrap shrink-0">
            Harga
          </a>
          <a href="#faq" className="font-semibold text-slate-700 hover:underline whitespace-nowrap shrink-0">
            FAQ
          </a>
          <button
            type="button"
            onClick={() => (isAuthenticated ? onEnterSipadu() : onOpenAuth('login'))}
            className="font-semibold text-[#0B192C] hover:underline whitespace-nowrap shrink-0"
          >
            {isAuthenticated ? 'Workspace' : 'Masuk'}
          </button>
        </div>
      </header>

      {/* Subtle Promo Strip */}
      {promoVisible && (
        <div className="bg-[#0B192C] text-white border-b border-[#D4AF37]/30">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-2 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 text-xs">
            <span className="font-semibold text-[#D4AF37]">{PROMO_BADGE_TEXT}</span>
            <button
              type="button"
              onClick={handleGoCatalog}
              className="inline-flex items-center gap-1.5 font-semibold text-white hover:text-[#D4AF37] hover:underline whitespace-nowrap shrink-0 text-left sm:text-right"
            >
              <span>Lihat Katalog Paket &amp; Token Aktivasi →</span>
            </button>
          </div>
        </div>
      )}

      <main className="flex-1">
        {/* ==================== 1. EXECUTIVE INSTITUTIONAL HERO SECTION ==================== */}
        <section className="bg-[#0B192C] text-white border-b-2 border-[#D4AF37]/60 pt-14 pb-16 sm:pt-20 sm:pb-22">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-8">
            <div className="space-y-5">
              <p className="text-xs sm:text-sm font-semibold tracking-wide uppercase text-[#D4AF37]">
                SIPADU · Untuk Kepala Sekolah, Wakasek &amp; Tim Akreditasi / Supervisi
              </p>

              <h1 className="text-[clamp(2rem,4.1vw,3.35rem)] font-extrabold tracking-tight text-white leading-[1.13] text-balance max-w-4xl mx-auto">
                Seluruh Administrasi Kepala Sekolah, Rapi &amp; Siap Supervisi.
              </h1>

              <p className="text-base sm:text-lg text-slate-200 leading-relaxed max-w-3xl mx-auto">
                Susun dokumen perencanaan, RKAS, program kerja, hingga instrumen supervisi dengan
                format resmi yang konsisten. Tinggal sesuaikan identitas sekolah, cetak, dan
                arsipkan.
              </p>
            </div>

            {/* 2 Clear Anti-Confusion CTAs */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3.5 pt-2">
              <button
                type="button"
                onClick={handleGoCatalog}
                className="min-h-[52px] inline-flex items-center justify-center gap-2 px-8 py-3.5 text-sm sm:text-base font-extrabold text-[#0B192C] bg-[#D4AF37] hover:bg-amber-300 rounded-xl transition-colors whitespace-nowrap shadow-md cursor-pointer"
              >
                <ArrowRight className="w-4 h-4 shrink-0" />
                <span>PESAN / AKTIFKAN AKSES</span>
              </button>
              <a
                href="#uji-sampel"
                className="min-h-[52px] inline-flex items-center justify-center gap-2 px-7 py-3.5 text-sm font-semibold text-white bg-transparent border border-amber-200/50 hover:bg-white/10 rounded-xl transition-colors whitespace-nowrap"
              >
                <Eye className="w-4 h-4 shrink-0 text-[#D4AF37]" />
                <span>Lihat Contoh Dokumen</span>
              </a>
            </div>

            {/* Quiet Institutional Trust Strip */}
            <div className="pt-8 border-t border-white/15 grid grid-cols-1 md:grid-cols-3 gap-6 text-left text-xs sm:text-sm text-slate-200 max-w-4xl mx-auto">
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-[#D4AF37] shrink-0 mt-0.5" />
                <span>
                  <strong className="text-white">Tata Naskah Dinas Resmi:</strong> Format A4/F4
                  seragam, pemisahan per Bab rapi, siap diperiksa Pengawas &amp; Auditor.
                </span>
              </div>
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-[#D4AF37] shrink-0 mt-0.5" />
                <span>
                  <strong className="text-white">Identitas Sekolah Terkunci:</strong> Nama Sekolah,
                  NPSN, serta Kepala Sekolah otomatis konsisten di seluruh dokumen.
                </span>
              </div>
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-[#D4AF37] shrink-0 mt-0.5" />
                <span>
                  <strong className="text-white">Garansi Perbaikan 3 x 24 Jam:</strong> Komitmen
                  penuh penyempurnaan tata letak file tanpa biaya tambahan.
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* ==================== 1B. CARA PESAN MUDAH (3 LANGKAH) ==================== */}
        <section className="bg-[#FDFBF6] border-b border-amber-200/70 py-14 sm:py-16">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <EasyOrderStepsSection id="cara-pesan" onOrderClick={handleGoCatalog} />
          </div>
        </section>

        {/* ==================== 2. REVIU LANGSUNG & UNDUH SAMPEL NYATA (TAMPIL DULUAN TANPA ISI DATA) ==================== */}
        <section
          id="uji-sampel"
          className="bg-[#F8FAFC] border-y border-slate-200 py-14 sm:py-18 scroll-mt-20"
        >
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-9">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div className="space-y-2 max-w-3xl">
                <p className="text-xs font-semibold text-[#059669]">
                  Katalog Lengkap {PRINCIPAL_SAMPLE_PACK.length} Kepsek + {SIAPBOS_CATALOG_DOCS.length} SIAP BOS + Guru &amp; Operator · Proteksi Watermark
                </p>
                <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#0B192C] text-balance">
                  Periksa Pratinjau Halaman Awal Seluruh Dokumen Sebelum Membeli
                </h2>
                <p className="text-sm sm:text-base text-slate-600">
                  Seluruh contoh menampilkan halaman awal ber-watermark{' '}
                  <strong className="text-[#0B192C]">CONTOH - SIPADU.MY.ID</strong> memakai data
                  simulasi netral. Isi lengkap, tabel penuh, dan file editable tanpa watermark
                  terbuka setelah aktivasi paket.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onOpenSample(inlineSample)}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 text-xs sm:text-sm font-bold text-[#0B192C] bg-white border border-slate-300 hover:border-[#0B192C] rounded-xl transition-colors whitespace-nowrap shrink-0"
              >
                <Eye className="w-4 h-4 text-[#059669]" />
                <span>Buka Katalog Lengkap (23 Sampel)</span>
              </button>
            </div>

            {/* 3 Spacious Sample Action Cards */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <button
                type="button"
                onClick={() => {
                  setInlineSample('ksp');
                  onOpenSample('ksp');
                }}
                className="text-left p-6 rounded-2xl border border-slate-200 bg-white hover:border-[#059669] transition-colors flex flex-col justify-between gap-5"
              >
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-[#059669]">
                    <BookOpenCheck className="w-4 h-4 shrink-0" />
                    <span>Kepala Sekolah · {PRINCIPAL_SAMPLE_PACK.length} Dokumen</span>
                  </div>
                  <h3 className="text-base font-bold text-[#0B192C]">
                    RKJM, RKT, KSP/KOM, Supervisi/PKG, EDS/KIB, Kaldik, SK Tugas &amp; Mutasi
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                    Seluruh 9 dokumen strategis &amp; manajerial Kepala Sekolah tampil sebagai
                    pratinjau halaman awal ber-watermark.
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#059669]">
                  <Eye className="w-3.5 h-3.5 shrink-0" />
                  <span>Lihat Pratinjau 9 Dokumen Kepsek →</span>
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setInlineSample('siapbos');
                  onOpenSample('siapbos');
                }}
                className="text-left p-6 rounded-2xl border border-slate-200 bg-white hover:border-amber-500 transition-colors flex flex-col justify-between gap-5"
              >
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-amber-800">
                    <Landmark className="w-4 h-4 shrink-0" />
                    <span>SIAP BOS · {SIAPBOS_CATALOG_DOCS.length} Dokumen TA 2026</span>
                  </div>
                  <h3 className="text-base font-bold text-[#0B192C]">
                    BKU, Pembantu Kas/Bank/Pajak, BAPK, Register Kas, Kuitansi, BAST &amp; SPTJM
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                    Seluruh 11 dokumen penatausahaan BOSP Reguler sinkron dengan RKAS, Rincian 10
                    Komponen, Rekap Pajak &amp; Realisasi.
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0B192C]">
                  <Eye className="w-3.5 h-3.5 shrink-0" />
                  <span>Lihat Pratinjau 11 Dokumen SIAP BOS →</span>
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setInlineSample('operator');
                  onOpenSample('operator');
                }}
                className="text-left p-6 rounded-2xl border border-slate-200 bg-white hover:border-[#1D4ED8] transition-colors flex flex-col justify-between gap-5"
              >
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-[#1D4ED8]">
                    <MailCheck className="w-4 h-4 shrink-0" />
                    <span>Guru &amp; Operator · Perangkat &amp; Surat</span>
                  </div>
                  <h3 className="text-base font-bold text-[#0B192C]">
                    Modul Ajar + LKPD, 8+ Surat Resmi Operator &amp; Jadwal Mengajar
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                    Dispensasi, SKL 9 mapel + kotak foto 3×4 cm, mutasi Dapodik, SPT TU, undangan
                    rapor, serta perangkat ajar Kurikulum Merdeka.
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1D4ED8]">
                  <Eye className="w-3.5 h-3.5 shrink-0" />
                  <span>Lihat Pratinjau Guru &amp; Operator →</span>
                </span>
              </button>
            </div>

            {/* Inline Protected Preview Showcase */}
            <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div
                  role="tablist"
                  aria-label="Pilih dokumen untuk dipratinjau"
                  className="flex flex-wrap items-center gap-1.5"
                >
                  {SAMPLE_TABS.map((tab) => {
                    const Icon = tab.icon;
                    const active = inlineSample === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setInlineSample(tab.id)}
                        className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                          active
                            ? 'bg-[#0B192C] text-white'
                            : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                        }`}
                      >
                        <Icon
                          className={`w-3.5 h-3.5 shrink-0 ${
                            active ? 'text-[#D4AF37]' : 'text-slate-500'
                          }`}
                        />
                        <span>{tab.label}</span>
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={() => onOpenSample(inlineSample)}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-[#059669] hover:bg-emerald-700 rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  <Eye className="w-3.5 h-3.5 shrink-0" />
                  <span>Lihat Semua 23 Sampel</span>
                </button>
              </div>

              <div className="bg-slate-100/80 p-4 sm:p-8 max-h-[680px] overflow-y-auto">
                <ProtectedSamplePreview
                  sampleKey={`landing-${inlineSample}`}
                  visiblePages={<SampleSheetDocumentContent kind={inlineSample} />}
                  lockedSectionCount={3}
                  lockedLabel="Isi lengkap dokumen, seluruh halaman inti, tabel penuh, dan file editable (.DOCX / .XLSX / .PDF tanpa watermark)"
                  onGoToPackages={handleGoCatalog}
                />
              </div>
            </div>
          </div>
        </section>

        {/* ==================== 3. CARA PENGGUNAAN & PEMBELIAN (LIHAT DULU, BARU ISI DATA) ==================== */}
        <section id="cara-pakai" className="bg-white py-12 sm:py-14 scroll-mt-20">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-7">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
              <div className="space-y-1">
                <p className="text-xs font-semibold text-[#1D4ED8]">
                  Cara Penggunaan &amp; Pembelian (Risiko Nol)
                </p>
                <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#0B192C]">
                  Lihat Dulu Hasilnya, Cocok Baru Isi Data
                </h2>
              </div>
              <p className="text-xs sm:text-sm text-slate-600 max-w-md">
                Tidak perlu memasukkan data sekolah asli sebelum Anda benar-benar yakin dengan
                kualitas dokumennya.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-5 space-y-1.5">
                <span className="font-mono text-xs font-bold text-[#059669]">01</span>
                <h3 className="text-sm font-bold text-[#0B192C]">Lihat Contoh Jadi Dulu</h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Buka semua contoh surat, Modul Ajar, &amp; SPJ di atas tanpa login dan tanpa isi
                  data apa pun.
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-5 space-y-1.5">
                <span className="font-mono text-xs font-bold text-[#1D4ED8]">02</span>
                <h3 className="text-sm font-bold text-[#0B192C]">Cocok? Baru Isi Data</h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Isi data sekolah hanya setelah format sesuai. Data aman &amp; tidak dibagikan ke
                  pihak lain.
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-5 space-y-1.5">
                <span className="font-mono text-xs font-bold text-[#1D4ED8]">03</span>
                <h3 className="text-sm font-bold text-[#0B192C]">Unduh Word &amp; PDF</h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Hasil otomatis rapi ukuran F4/A4, bebas diedit ulang kapan saja di akun Cloud Anda.
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-5 space-y-1.5">
                <span className="font-mono text-xs font-bold text-[#059669]">04</span>
                <h3 className="text-sm font-bold text-[#0B192C]">Aktivasi Saat Sudah Yakin</h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Bayar via QRIS/Transfer atau WA Admin. Dilindungi garansi uang kembali 100% selama
                  7 hari.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* ==================== 4. RINCIAN MODUL TERPADU (RINGAN, TERSTRUKTUR, BERSIH) ==================== */}
        <section id="rincian-modul" className="bg-[#F8FAFC] border-y border-slate-200 py-16 sm:py-20 scroll-mt-20">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 border-b border-slate-200 pb-6">
              <div className="space-y-2 max-w-3xl">
                <p className="text-xs font-semibold text-[#1D4ED8]">
                  Satu Ekosistem Terpadu · Kemendikdasmen (ARKAS) &amp; Kemenag (e-RKAM V2 Madrasah)
                </p>
                <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#0B192C]">
                  Semua Ruang Kerja Sekolah dalam Satu Akun Ringan
                </h2>
                <p className="text-sm sm:text-base text-slate-600">
                  {activeFeatureSpec.subtitle}
                </p>
              </div>

              <div
                role="tablist"
                aria-label="Pilih ruang kerja SIPADU"
                className="inline-flex flex-wrap gap-1.5 bg-slate-100 p-1 rounded-xl shrink-0"
              >
                {(
                  [
                    { id: 'guru', label: 'Guru & Kepsek (22 Dokumen)' },
                    { id: 'siapbos', label: 'SIAPBOS (17 SPJ)' },
                    { id: 'operator', label: 'Operator (Persuratan)' },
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
                          : 'text-slate-700 hover:text-[#0B192C] hover:bg-white/70'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {activeFeatureSpec.items.map((item) => (
                <article
                  key={item.no}
                  className="p-6 rounded-2xl border border-slate-200 bg-white space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-[#1D4ED8]">{item.no}.</span>
                    <CheckCircle2 className="w-4 h-4 text-[#059669] shrink-0" />
                  </div>
                  <h3 className="text-base font-bold text-[#0B192C] leading-snug">{item.title}</h3>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{item.desc}</p>
                </article>
              ))}
            </div>

            {/* Direct Workspace Entry Bar */}
            <div className="pt-2 flex flex-wrap items-center justify-between gap-4 border-t border-slate-200">
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={onEnterSipadu}
                  className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 text-xs sm:text-sm font-bold text-white bg-[#0B192C] hover:bg-[#162D4D] rounded-xl transition-colors whitespace-nowrap"
                >
                  <span>Buka Generator Guru &amp; Kepsek</span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </button>
                {onOpenSiapbos && (
                  <button
                    type="button"
                    onClick={onOpenSiapbos}
                    className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 text-xs sm:text-sm font-bold text-[#0B192C] bg-[#D4AF37] hover:bg-amber-300 rounded-xl transition-colors whitespace-nowrap"
                  >
                    <Landmark className="w-4 h-4 shrink-0" />
                    <span>Coba Demo SIAPBOS (/siapbos)</span>
                  </button>
                )}
                {onOpenOperatorSurat && (
                  <button
                    type="button"
                    onClick={onOpenOperatorSurat}
                    className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-semibold text-[#0B192C] bg-white border border-slate-300 hover:bg-slate-50 rounded-xl transition-colors whitespace-nowrap"
                  >
                    <MailCheck className="w-4 h-4 text-[#1D4ED8] shrink-0" />
                    <span>Ruang Operator (/operator)</span>
                  </button>
                )}
              </div>

              <div className="flex items-center gap-4 text-xs">
                <button
                  type="button"
                  onClick={() => onOpenSample('ksp')}
                  className="inline-flex items-center gap-1.5 font-semibold text-[#059669] hover:underline"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Pratinjau Dokumen 1 KSP</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenTokenValidation}
                  className="inline-flex items-center gap-1.5 font-semibold text-slate-600 hover:text-[#0B192C] hover:underline"
                >
                  <KeyRound className="w-3.5 h-3.5" />
                  <span>Validasi Token</span>
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* ==================== 5. PROGRAM MITRA UJI COBA GRATIS & KEAMANAN CLOUD ==================== */}
        <section
          id="mitra-uji-coba"
          className="bg-white py-16 sm:py-20 scroll-mt-20"
        >
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
            {/* Mitra Uji Coba Card */}
            <div className="rounded-2xl bg-[#0B192C] text-white border border-[#D4AF37]/60 p-7 sm:p-10 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
              <div className="space-y-3.5 max-w-2xl">
                <div className="flex flex-wrap items-center gap-3 text-xs">
                  <span className="font-bold text-[#D4AF37]">
                    Program Validasi &amp; Pendampingan Awal
                  </span>
                  <span aria-hidden="true" className="text-slate-500">
                    ·
                  </span>
                  <span className="font-mono tabular-nums font-bold text-emerald-300">
                    Tersisa 3 dari 5 kuota sekolah
                  </span>
                </div>

                <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white text-balance">
                  Program Mitra Uji Coba Penuh — Gratis 1 Semester untuk 5 Sekolah Pertama
                </h2>

                <p className="text-sm text-slate-200 leading-relaxed">
                  Akses penuh seluruh modul Guru, Kepala Sekolah, Bendahara SIAPBOS, dan Operator
                  selama 1 semester penuh bagi 5 sekolah/guru mitra pertama yang bersedia memberi
                  masukan kesesuaian format dari pengawas daerah Anda.
                </p>

                <div className="max-w-sm space-y-1.5 pt-1">
                  <div className="flex justify-between text-[11px] font-mono tabular-nums text-slate-300">
                    <span>2 Sekolah Terdaftar</span>
                    <span className="text-[#D4AF37] font-bold">Sisa 3 Kuota</span>
                  </div>
                  <div className="h-2 rounded-full bg-white/15 overflow-hidden">
                    <div className="h-full w-2/5 bg-[#D4AF37] rounded-full" />
                  </div>
                </div>
              </div>

              <div className="flex flex-col items-stretch sm:items-start lg:items-end gap-3 shrink-0">
                <a
                  href={whatsappMitraUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[48px] inline-flex items-center justify-center gap-2 px-6 py-3 text-xs sm:text-sm font-bold text-[#0B192C] bg-[#D4AF37] hover:bg-amber-300 rounded-xl transition-colors whitespace-nowrap"
                >
                  <MessageCircle className="w-4 h-4 shrink-0" />
                  <span>Ajukan Sekolah Jadi Mitra (WhatsApp)</span>
                </a>
                <button
                  type="button"
                  onClick={() => onOpenAuth('register')}
                  className="text-xs font-semibold text-emerald-300 hover:text-white hover:underline text-center lg:text-right"
                >
                  Atau Daftar Akun Uji Coba Sekarang →
                </button>
              </div>
            </div>

            {/* 3 Cloud Data Safety Highlights */}
            <div className="space-y-6">
              <div className="max-w-2xl space-y-1.5">
                <p className="text-xs font-semibold text-[#059669]">
                  Jaminan Keamanan &amp; Penyimpanan Data
                </p>
                <h3 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#0B192C]">
                  Data Tersimpan Aman, Bebas Rasa Takut Hilang
                </h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-[#F8FAFC] border border-slate-200 rounded-2xl p-6 space-y-2.5">
                  <CloudUpload className="w-5 h-5 text-[#1D4ED8]" />
                  <h4 className="text-base font-bold text-[#0B192C]">Auto-Save Real-Time</h4>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                    Lampu mati atau browser tertutup mendadak? Data identitas sekolah, guru, dan
                    jadwal Anda tetap tersimpan rapi di akun cloud.
                  </p>
                </div>

                <div className="bg-[#F8FAFC] border border-slate-200 rounded-2xl p-6 space-y-2.5">
                  <History className="w-5 h-5 text-[#059669]" />
                  <h4 className="text-base font-bold text-[#0B192C]">
                    Arsip &amp; Edit Ulang Tanpa Batas
                  </h4>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                    Semua dokumen tersimpan di Riwayat Dokumen. Salah ketik nama atau NIP? Tinggal
                    buka kembali, perbaiki, lalu unduh ulang.
                  </p>
                </div>

                <div className="bg-[#F8FAFC] border border-slate-200 rounded-2xl p-6 space-y-2.5">
                  <ShieldCheck className="w-5 h-5 text-[#0B192C]" />
                  <h4 className="text-base font-bold text-[#0B192C]">
                    Data Permanen Meski Token Berakhir
                  </h4>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                    Saat masa semester habis, data master sekolah tidak dihapus. Cukup aktifkan token
                    baru tanpa perlu mengetik ulang dari nol.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ==================== KEUNGGULAN & JAMINAN RESMI SIPADU ==================== */}
        <SipaduGuaranteeSection />

        {/* ==================== 6. SKEMA HARGA TERJANGKAU & GARANSI 100% ==================== */}
        <section id="harga-paket" className="bg-[#F8FAFC] border-t border-slate-200 py-16 sm:py-20 scroll-mt-20">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="space-y-1.5 max-w-2xl">
                <p className="text-xs font-semibold text-[#059669]">
                  Tanpa Birokrasi BOS · Aktivasi Instan
                </p>
                <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#0B192C]">
                  Skema Harga Transparan &amp; Hemat
                </h2>
              </div>
              <p className="text-xs sm:text-sm text-slate-600 max-w-md">
                Mulai seharga secangkir kopi per bulan. Bisa dibeli pribadi guru/bendahara atau
                kolektif untuk satu sekolah.
              </p>
            </div>

            <SchoolPricingCards onSelectPlan={() => handleGoCatalog()} />

            {/* 100% Risk-Reversal Guarantee Strip */}
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <div className="space-y-2 max-w-3xl">
                <div className="flex items-center gap-2 text-xs font-bold text-[#059669]">
                  <RotateCcw className="w-4 h-4 shrink-0" />
                  <span>Garansi Kepuasan Pengguna · Berlaku 7 Hari Setelah Aktivasi</span>
                </div>
                <h3 className="text-xl font-extrabold tracking-tight text-[#0B192C]">
                  Garansi Uang Kembali 100% — Tanpa Ribet, Tanpa Potongan
                </h3>
                <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                  Jika setelah membeli Anda merasa hasil cetakan tidak rapi, tidak terbaca pengawas,
                  atau tidak sesuai kebutuhan sekolah Anda, cukup hubungi admin dalam{' '}
                  <strong>7 hari</strong> dan dana Anda kami kembalikan <strong>100% penuh</strong>
                  .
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
                  <span>Tanya Jaminan &amp; Aktivasi</span>
                </a>
                <button
                  type="button"
                  onClick={() => onOpenCompliance('refund')}
                  className="text-xs font-semibold text-[#0B192C] hover:underline text-center"
                >
                  Baca Kebijakan Garansi →
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* ==================== 6B. SIMULASI EFISIENSI BIAYA SEKOLAH ==================== */}
        <section className="bg-[#F8FAFC] border-t border-slate-200 py-14 sm:py-16">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
            <CostEfficiencySection id="simulasi-efisiensi" />
          </div>
        </section>

        {/* ==================== 7. FAQ RINGKAS & CATATAN INISIATOR ==================== */}
        <section className="bg-white border-t border-slate-200 py-16 sm:py-20">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
            {/* Official Interactive FAQ Accordion */}
            <SipaduFaqSection id="faq" />

            {/* Clean Initiator Note (No Thick Left Border) */}
            <div className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-7 sm:p-9 space-y-4">
              <p className="text-xs font-bold text-[#1D4ED8]">Catatan Inisiator SIPADU</p>
              <blockquote className="text-base sm:text-lg font-semibold leading-relaxed text-[#0B192C]">
                “SIPADU dirancang berdasarkan pengalaman nyata mengelola kelas, administrasi kepala
                sekolah, serta pertanggungjawaban dana sekolah, agar rekan-rekan Guru, Bendahara,
                dan Operator tidak lagi lembur memformat tabel setiap akhir semester.”
              </blockquote>
              <div className="pt-3 border-t border-slate-100">
                <p className="text-sm font-bold text-[#0B192C]">
                  Tim Pengembang SIPADU
                </p>
                <p className="text-xs text-slate-600">
                  Inisiator &amp; Perancang Sistem Kurikulum SIPADU (sipadu.my.id)
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Floating WhatsApp Help Button */}
      <FloatingWhatsAppButton message="Halo Admin SIPADU, saya ingin bertanya atau memesan akses administrasi sekolah di sipadu.my.id." />

      {/* Unified Site Footer Across All Pages */}
      <SiteFooter
        onNavigatePath={onNavigatePath}
        onOpenTokenValidation={onOpenTokenValidation}
      />
    </div>
  );
};
