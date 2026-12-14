import React from 'react';
import {
  ArrowRight,
  BarChart3,
  BookOpenCheck,
  Building2,
  CheckCircle2,
  Eye,
  GraduationCap,
  KeyRound,
  Landmark,
  MailCheck,
  ShieldCheck,
  Target,
} from 'lucide-react';
import {
  PROMO_BADGE_TEXT,
  isPromoActive,
} from '../../shared/sipaduPackages.ts';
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
  const handleGoCatalog = () => {
    if (onOpenCatalog) {
      onOpenCatalog();
    } else if (onNavigatePath) {
      onNavigatePath('/paket');
    }
  };
  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 flex flex-col">
      {/* Top Bar Contract: 3 Zones (Clickable Brand — 4 Quick-Switch Links — 1 Primary Action) */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-xs border-b border-slate-200/90">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 h-16 flex items-center justify-between gap-6 lg:gap-8">
          <button
            type="button"
            onClick={onGoHome}
            className="text-lg font-extrabold tracking-tight text-[#0B192C] hover:text-[#1D4ED8] transition-colors whitespace-nowrap shrink-0"
          >
            SIPADU
          </button>

          <nav
            aria-label="Navigasi cepat portal terpadu SIPADU"
            className="hidden md:flex items-center gap-4 lg:gap-5 text-xs lg:text-sm font-medium text-slate-600"
          >
            <button
              type="button"
              onClick={onGoHome}
              className="text-[#0B192C] font-semibold hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Beranda Portal
            </button>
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
                SIAPBOS (BOSP)
              </button>
            )}
            <button
              type="button"
              onClick={onOpenCpns}
              className="hover:text-[#059669] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              CAT CPNS
            </button>
            {onOpenTka && (
              <button
                type="button"
                onClick={onOpenTka}
                className="font-bold text-[#1D4ED8] hover:text-[#0B192C] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
              >
                Ujian TKA
              </button>
            )}
            <button
              type="button"
              onClick={handleGoCatalog}
              className="hover:text-[#0B192C] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Paket &amp; Harga
            </button>
            <button
              type="button"
              onClick={onOpenTokenValidation}
              className="hover:text-[#0B192C] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Validasi Token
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

      {/* Auto-Expiring 2026 End-of-Year Promo Strip */}
      {promoVisible && (
        <div className="bg-[#0B192C] text-white border-b border-[#D4AF37]/40">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-2.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs">
            <span className="font-semibold text-[#D4AF37]">{PROMO_BADGE_TEXT}</span>
            <button
              type="button"
              onClick={handleGoCatalog}
              className="inline-flex items-center gap-1.5 font-bold text-white hover:text-[#D4AF37] hover:underline whitespace-nowrap shrink-0 text-left sm:text-right"
            >
              <span>Lihat Paket Bundling Promo Mulai Rp 25.000 →</span>
            </button>
          </div>
        </div>
      )}

      {/* Main Executive One-Screen Unified Portal */}
      <main className="flex-1 flex flex-col justify-center">
        <section className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-10 py-8 sm:py-10 lg:py-12 space-y-7">
          {/* Unified Portal Header & Identity */}
          <div className="max-w-4xl space-y-2.5">
            <h1 className="text-[clamp(1.75rem,3.4vw,2.75rem)] font-extrabold tracking-tight text-[#0B192C] leading-[1.12] text-balance">
              PORTAL DIGITAL PENDIDIKAN &amp; SELEKSI ASN — SIPADU
            </h1>
            <p className="text-sm sm:text-base font-medium text-slate-600 leading-relaxed">
              Dikembangkan oleh{' '}
              <strong className="font-semibold text-[#0B192C]">
                Abdul Patah Haris, S.Pd.I, Gr.
              </strong>{' '}
              • Satu Akses Terpadu untuk Administrasi Sekolah/Madrasah &amp; Simulasi CAT CPNS
            </p>
          </div>

          {/* Mobile Quick Switch Bar */}
          <div className="flex md:hidden flex-wrap items-center gap-2">
            {onOpenSiapbos && (
              <button
                type="button"
                onClick={onOpenSiapbos}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-amber-300 bg-[#0B192C] rounded-lg"
              >
                <Landmark className="w-3.5 h-3.5" />
                <span>SIAPBOS (BOSP)</span>
              </button>
            )}
            {onOpenTka && (
              <button
                type="button"
                onClick={onOpenTka}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-white bg-[#1D4ED8] rounded-lg"
              >
                <BarChart3 className="w-3.5 h-3.5" />
                <span>Ujian TKA (/tka)</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleGoCatalog}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-[#0B192C] rounded-lg"
            >
              <span>Katalog Paket</span>
            </button>
            <button
              type="button"
              onClick={onOpenTokenValidation}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#0B192C] bg-white border border-slate-300 rounded-lg"
            >
              <KeyRound className="w-3.5 h-3.5 text-[#9A740F]" />
              <span>Validasi Token</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenSample('ksp')}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#0B192C] bg-white border border-slate-300 rounded-lg"
            >
              <Eye className="w-3.5 h-3.5 text-[#059669]" />
              <span>Contoh Dokumen F4/A4</span>
            </button>
          </div>

          {/* 2-Column Side-by-Side Interactive Portal Cards */}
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
                    <span>Lihat Contoh Dokumen Resmi F4/A4</span>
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

          {/* FEATURED MODULE CARD: SIAPBOS (SISTEM ADMINISTRASI & PELAPORAN DANA BOSP) */}
          {onOpenSiapbos && (
            <article className="rounded-2xl bg-gradient-to-br from-[#0B192C] via-[#0F294A] to-[#0C3559] text-white border-2 border-[#D4AF37]/60 p-6 sm:p-7 shadow-[0_22px_50px_-20px_rgba(11,25,44,0.5)] flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <div className="space-y-3 max-w-3xl">
                <div className="flex flex-wrap items-center gap-3">
                  <div className="w-11 h-11 rounded-xl bg-[#D4AF37] text-[#0B192C] flex items-center justify-center shrink-0">
                    <Landmark className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#D4AF37]">
                      Modul Keuangan Sekolah · Single-Input Multi-Output
                    </p>
                    <h2 className="text-lg sm:text-xl font-extrabold tracking-tight text-white">
                      SIAPBOS — Sistem Administrasi &amp; Pelaporan Dana BOSP
                    </h2>
                  </div>
                </div>

                <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                  Ruang khusus Bendahara &amp; Pengelola Dana BOSP (terpisah dari tugas Operator):
                  sekali input transaksi belanja/honor/SPPD langsung menghasilkan{' '}
                  <strong>BKU, Buku Pembantu Kas/Bank/Pajak, BA Penutupan Kas</strong>, serta
                  cetak 1-klik <strong>15+ berkas resmi SPJ F4/A4</strong> dengan kalkulator PPN,
                  PPh 21, PPh 22 &amp; PPh 23 otomatis.
                </p>

                <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-slate-200 font-medium">
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#D4AF37]" />
                    <span>Impor Excel ARKAS / e-RKAM &amp; Database Rekanan</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Nomor SPK/ST/SPPD Otomatis Sinkron ke Surat Keluar Operator</span>
                  </span>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={onOpenSiapbos}
                  className="min-h-[46px] inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-bold text-[#0B192C] bg-[#D4AF37] hover:bg-amber-300 rounded-xl shadow-[0_10px_26px_-10px_rgba(212,175,55,0.45)] transition-colors whitespace-nowrap"
                >
                  <span>Masuk Ruang SIAPBOS (/siapbos)</span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </button>
                {onOpenOperatorSurat && (
                  <button
                    type="button"
                    onClick={onOpenOperatorSurat}
                    className="min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 text-xs font-bold text-white bg-white/10 hover:bg-white/20 border border-white/25 rounded-xl transition-colors whitespace-nowrap"
                  >
                    <MailCheck className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                    <span>Ruang Operator &amp; Surat (/operator)</span>
                  </button>
                )}
              </div>
            </article>
          )}

          {/* FEATURED MODULE CARD: UJIAN TKA ADAPTIF (TES KEMAMPUAN AKADEMIK) */}
          {onOpenTka && (
            <article className="rounded-2xl bg-white text-slate-900 border-2 border-[#1D4ED8]/35 p-6 sm:p-7 shadow-[0_18px_42px_-20px_rgba(29,78,216,0.22)] flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <div className="space-y-3 max-w-3xl">
                <div className="flex flex-wrap items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#1D4ED8] text-white flex items-center justify-center shrink-0">
                    <BarChart3 className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#1D4ED8]">
                      Modul Baru · SD/MI, SMP/MTs, SMA/SMK/MA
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
                  anti-tab-switch &amp; anti-screenshot, serta rapor skor berbobot murid.
                </p>

                <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-slate-700 font-medium">
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#059669]" />
                    <span>40 Soal HOTS Adaptif (60 Menit)</span>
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
