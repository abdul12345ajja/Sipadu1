import React from 'react';
import {
  ArrowRight,
  BookOpenCheck,
  Building2,
  CheckCircle2,
  Clock,
  ExternalLink,
  Eye,
  GraduationCap,
  KeyRound,
  Mail,
  MapPin,
  MessageCircle,
  ShieldCheck,
  Target,
} from 'lucide-react';
import {
  APP_BUSINESS_ADDRESS,
  APP_COPYRIGHT_FULL,
  APP_DOMAIN_URL,
  APP_OFFICIAL_NAME,
  APP_SUPPORT_EMAIL,
  APP_SUPPORT_HOURS,
  getWhatsAppSupportPath,
} from '../utils/schoolGovernance.ts';
import type { ComplianceTab } from './ComplianceInfoModal.tsx';
import type { SampleDocKind } from './SampleDocumentPreviewModal.tsx';

interface PublicLandingPageProps {
  isAuthenticated: boolean;
  onGoHome: () => void;
  onEnterSipadu: () => void;
  onOpenAuth: (mode: 'register' | 'login') => void;
  onOpenCpns: () => void;
  onOpenSkb?: () => void;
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
  onOpenTokenValidation,
  onOpenCompliance,
  onOpenSample,
}) => {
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
            className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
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
              Perangkat Ajar &amp; Sekolah
            </button>
            <button
              type="button"
              onClick={onOpenCpns}
              className="hover:text-[#059669] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Try Out CAT CPNS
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
                  <div className="flex items-center gap-3">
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
        </section>
      </main>

      {/* Unified Footer (No Exposed Price Tables — All Licensing & Legal Links Accessible via Footer) */}
      <footer id="kontak" className="bg-[#0B192C] text-slate-200 border-t border-[#1E3352]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-10 space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
            <div className="md:col-span-5 space-y-2.5">
              <p className="text-base font-extrabold text-white tracking-tight">SIPADU</p>
              <p className="text-xs text-slate-300 leading-relaxed">{APP_OFFICIAL_NAME}</p>
              <p className="text-xs text-[#D4AF37] font-medium">{APP_COPYRIGHT_FULL}</p>
            </div>

            <div className="md:col-span-3 space-y-2.5">
              <h3 className="text-xs font-bold text-white tracking-wide">
                Kebijakan &amp; Informasi Resmi
              </h3>
              <ul className="space-y-1.5 text-xs">
                <li>
                  <button
                    type="button"
                    onClick={() => onOpenCompliance('pricing')}
                    className="text-slate-300 hover:text-[#D4AF37] hover:underline text-left transition-colors"
                  >
                    Skema Lisensi &amp; Biaya
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onOpenCompliance('terms')}
                    className="text-slate-300 hover:text-[#D4AF37] hover:underline text-left transition-colors"
                  >
                    Syarat &amp; Ketentuan
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onOpenCompliance('privacy')}
                    className="text-slate-300 hover:text-[#D4AF37] hover:underline text-left transition-colors"
                  >
                    Kebijakan Privasi
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onOpenCompliance('refund')}
                    className="text-slate-300 hover:text-[#D4AF37] hover:underline text-left transition-colors"
                  >
                    Kebijakan Pengembalian Dana
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onOpenCompliance('contact')}
                    className="text-slate-300 hover:text-[#D4AF37] hover:underline text-left transition-colors"
                  >
                    Kontak Layanan Pelanggan
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={onOpenTokenValidation}
                    className="text-slate-300 hover:text-[#D4AF37] hover:underline text-left transition-colors"
                  >
                    Validasi Token Transaksi
                  </button>
                </li>
              </ul>
            </div>

            <div className="md:col-span-4 space-y-2.5">
              <h3 className="text-xs font-bold text-white tracking-wide">
                Kontak Layanan Pelanggan
              </h3>
              <ul className="space-y-1.5 text-xs text-slate-300">
                <li className="flex items-start gap-2">
                  <Mail className="w-3.5 h-3.5 text-[#D4AF37] shrink-0 mt-0.5" />
                  <a
                    href={`mailto:${APP_SUPPORT_EMAIL}`}
                    className="hover:text-[#D4AF37] hover:underline break-all"
                  >
                    {APP_SUPPORT_EMAIL}
                  </a>
                </li>
                <li className="flex items-start gap-2">
                  <MessageCircle className="w-3.5 h-3.5 text-[#059669] shrink-0 mt-0.5" />
                  <span>Layanan Konsultasi Resmi via WhatsApp Admin</span>
                </li>
                <li className="flex items-start gap-2">
                  <Clock className="w-3.5 h-3.5 text-[#D4AF37] shrink-0 mt-0.5" />
                  <span>{APP_SUPPORT_HOURS}</span>
                </li>
                <li className="flex items-start gap-2">
                  <MapPin className="w-3.5 h-3.5 text-[#D4AF37] shrink-0 mt-0.5" />
                  <span>{APP_BUSINESS_ADDRESS}</span>
                </li>
              </ul>

              <div className="pt-1">
                <a
                  href={getWhatsAppSupportPath(
                    'Halo Admin SIPADU, saya ingin berkonsultasi mengenai layanan SIPADU dan CAT CPNS.'
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#059669] hover:bg-emerald-600 text-white text-xs font-semibold transition-colors whitespace-nowrap"
                >
                  <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>Hubungi WhatsApp Admin</span>
                  <ExternalLink className="w-3 h-3 shrink-0" />
                </a>
              </div>
            </div>
          </div>

          <div className="pt-5 border-t border-white/10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-[11px] text-slate-300">
            <span>{APP_COPYRIGHT_FULL}</span>
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-[#059669]" />
              <span>{APP_DOMAIN_URL}</span>
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
};
