import React from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  Compass,
  Crown,
  Database,
  GraduationCap,
  Landmark,
  Lock,
  MailCheck,
  Users,
} from 'lucide-react';
import { blankOr } from '../data/schoolTemplates.ts';
import type {
  ActiveSchoolPrintContext,
  UserRole,
  VerifiedPaymentReceipt,
} from '../types/schoolAdmin.ts';
import { getInstitutionalTerminology } from '../utils/schoolGovernance.ts';
import {
  doesSubscriptionCoverScope,
  getSubscriptionDaysRemaining,
  TIER_INFO,
} from '../utils/schoolPricing.ts';

interface DashboardSummaryPanelProps {
  role: UserRole;
  context: ActiveSchoolPrintContext;
  ppdbCount: number;
  suratCount?: number;
  siapbosTxCount?: number;
  totalRoleDocuments: number;
  unlockedCount: number;
  subscriptions: VerifiedPaymentReceipt[];
  onOpenSubscriptionModal: () => void;
  onOpenSurat?: () => void;
  onOpenSiapbos?: () => void;
  onOpenKokurikuler?: () => void;
  onOpenEkstrakurikuler?: () => void;
}

export const DashboardSummaryPanel: React.FC<DashboardSummaryPanelProps> = ({
  role,
  context,
  ppdbCount,
  suratCount = 0,
  siapbosTxCount = 0,
  totalRoleDocuments,
  unlockedCount,
  subscriptions,
  onOpenSubscriptionModal,
  onOpenSurat,
  onOpenSiapbos,
  onOpenKokurikuler,
  onOpenEkstrakurikuler,
}) => {
  const term = getInstitutionalTerminology(context.jenjang);
  const scopedSub =
    subscriptions.find((s) =>
      s.sku === 'SCHOOL_ALL_IN_ONE' && doesSubscriptionCoverScope(s, role, Date.now(), context)
    ) ??
    subscriptions.find((s) => doesSubscriptionCoverScope(s, role, Date.now(), context)) ??
    null;
  const subActive = Boolean(scopedSub);
  const subDays = getSubscriptionDaysRemaining(scopedSub);

  return (
    <section className="space-y-5">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#0F294A]">
            {role === 'principal'
              ? `Dashboard Administrasi Manajerial ${term.kepalaLabel}`
              : role === 'operator'
                ? `Dashboard Operator ${term.satuanLabel} & PPDB Siswa Baru`
                : 'Dashboard Perangkat Pembelajaran Guru'}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            {blankOr(context.schoolName, `${term.satuanLabel} Belum Diisi`)} · NPSN{' '}
            {blankOr(context.npsn, '—')} · Tahun Pelajaran {blankOr(context.tahunAjaran, '—')} (
            Semester {context.semester})
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenSubscriptionModal}
          className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto ${
            subActive
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800 hover:bg-emerald-100'
              : 'bg-amber-50 border-amber-300 text-amber-900 hover:bg-amber-100'
          }`}
        >
          {subActive && scopedSub ? (
            <>
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>
                {scopedSub.sku === 'BUNDLE_MAPEL_TEACHER'
                  ? `${TIER_INFO[scopedSub.sku].badgeLabel} Aktif (${scopedSub.lockedFieldsSnapshot?.mataPelajaran || 'Mapel'})`
                  : `${TIER_INFO[scopedSub.sku].badgeLabel} Aktif (${subDays} hari)`}
              </span>
            </>
          ) : (
            <>
              <Crown className="w-3.5 h-3.5 text-amber-700 shrink-0" />
              <span>
                {role === 'principal'
                  ? 'Bundling KS Rp 170rb / All-in-One'
                  : role === 'teacher'
                    ? 'Paket 1 Mapel Rp 60rb · Guru Tahunan Rp 150rb'
                    : `Langganan All-in-One ${term.satuanLabel}`}
              </span>
            </>
          )}
        </button>
      </div>

      {role === 'principal' || role === 'operator' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2">
            <div className="flex items-center justify-between text-slate-500">
              <span className="text-xs font-medium">Master Data PTK / Guru</span>
              <Users className="w-4 h-4 text-[#0F294A]" />
            </div>
            <p className="text-2xl font-bold text-[#0F294A] font-mono tabular-nums">
              {context.jumlahGuru > 0 ? context.jumlahGuru : '—'}
            </p>
            <p className="text-xs text-slate-500 truncate">
              {term.kepalaLabel}:{' '}
              <strong className="text-slate-700">{blankOr(context.namaKepalaSekolah, '—')}</strong>
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2">
            <div className="flex items-center justify-between text-slate-500">
              <span className="text-xs font-medium">Jumlah Peserta Didik</span>
              <GraduationCap className="w-4 h-4 text-[#0F294A]" />
            </div>
            <p className="text-2xl font-bold text-[#0F294A] font-mono tabular-nums">
              {context.jumlahSiswa > 0 ? context.jumlahSiswa : '—'}
            </p>
            <p className="text-xs text-slate-500">
              Jenjang {context.jenjang} · Rombel Terdata
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2">
            <div className="flex items-center justify-between text-slate-500">
              <span className="text-xs font-medium">
                {role === 'operator' ? 'Pendaftar PPDB' : 'Status Akreditasi'}
              </span>
              {role === 'operator' ? (
                <Database className="w-4 h-4 text-emerald-700" />
              ) : (
                <Award className="w-4 h-4 text-amber-600" />
              )}
            </div>
            <p className="text-lg sm:text-xl font-bold text-[#0F294A] truncate font-mono tabular-nums">
              {role === 'operator'
                ? ppdbCount > 0
                  ? `${ppdbCount} Calon Siswa`
                  : '—'
                : blankOr(context.statusAkreditasi, '—')}
            </p>
            <p className="text-xs text-slate-500 font-mono tabular-nums">
              NPSN {blankOr(context.npsn, '—')}
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2">
            <div className="flex items-center justify-between text-slate-500">
              <span className="text-xs font-medium">
                {role === 'operator' ? 'Status Akreditasi' : `Akses Dokumen ${term.kepalaLabel}`}
              </span>
              {role === 'operator' ? (
                <Award className="w-4 h-4 text-amber-600" />
              ) : subActive || unlockedCount > 0 ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              ) : (
                <Lock className="w-4 h-4 text-amber-600" />
              )}
            </div>
            <p className="text-2xl font-bold text-emerald-700 font-mono tabular-nums">
              {role === 'operator'
                ? blankOr(context.statusAkreditasi, '—')
                : subActive
                  ? `${totalRoleDocuments}/${totalRoleDocuments}`
                  : `${unlockedCount}/${totalRoleDocuments}`}
            </p>
            <p className="text-xs text-slate-600">
              {role === 'operator'
                ? 'Sinkronisasi Master Data & PPDB Aktif'
                : subActive
                  ? `Seluruh 9 dokumen ${term.kepalaLabel} terbuka`
                  : 'Pratinjau gratis · Bayar satuan / Bundling KS'}
            </p>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-11 h-11 rounded-lg bg-[#0F294A] text-white flex items-center justify-center shrink-0">
                  <BookOpen className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h2 className="text-sm font-bold text-[#0F294A] truncate">
                    {blankOr(context.activeTeacher.namaGuru, 'Nama Guru Belum Diisi')}
                  </h2>
                  <p className="text-xs text-slate-500 font-mono tabular-nums truncate">
                    NIK/NIP {blankOr(context.activeTeacher.nikNip, '—')}
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold whitespace-nowrap shrink-0">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                <span>
                  {context.schoolName && context.activeTeacher.namaGuru
                    ? 'Siap Cetak'
                    : 'Lengkapi Data'}
                </span>
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-3 border-t border-slate-100 text-xs">
              <div>
                <span className="text-slate-500 block">Mata Pelajaran Aktif</span>
                <span className="font-semibold text-[#0F294A]">
                  {blankOr(context.activeTeacher.mataPelajaran, '—')}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block">Jenjang · Fase · Kelas</span>
                <span className="font-semibold text-slate-900">
                  {context.activeTeacher.jenjang} · {blankOr(context.activeTeacher.fase, '—')} ·{' '}
                  {blankOr(context.activeTeacher.kelas, '—')}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block">Tempat &amp; Tanggal Cetak</span>
                <span className="font-semibold text-slate-900 font-mono tabular-nums">
                  {blankOr(context.kotaCetak, '—')}, {blankOr(context.tanggalCetak, '—')}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block">Status Akses Dokumen Guru</span>
                <span className="font-semibold text-emerald-700 font-mono tabular-nums">
                  {subActive
                    ? `Aktif (${totalRoleDocuments} Dokumen)`
                    : `${unlockedCount} / ${totalRoleDocuments} Terbuka`}
                </span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <CalendarClock className="w-4 h-4 text-amber-600" />
                <h2 className="text-sm font-bold text-[#0F294A]">
                  Jadwal Mengajar &amp; Pengesahan Aktif
                </h2>
              </div>
              <span className="text-xs font-semibold text-slate-500">
                Semester {context.semester}
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-600">
                    <th className="py-2 pr-3 text-left font-semibold">Hari</th>
                    <th className="py-2 pr-3 text-left font-semibold">Jam / Waktu</th>
                    <th className="py-2 pr-3 text-left font-semibold">Kelas</th>
                    <th className="py-2 text-left font-semibold">Mata Pelajaran</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {context.teacherDocs.teacherSchedules.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="py-4 text-center text-slate-500">
                        Belum ada jadwal diisi. Gunakan tab <strong>Jadwal Mengajar</strong> di
                        editor atas.
                      </td>
                    </tr>
                  ) : (
                    context.teacherDocs.teacherSchedules.slice(0, 4).map((row) => (
                      <tr key={row.id}>
                        <td className="py-2 pr-3 font-medium text-slate-800">{blankOr(row.hari, '—')}</td>
                        <td className="py-2 pr-3 font-mono tabular-nums text-slate-600">
                          {blankOr(row.jamKe, '—')} ({blankOr(row.waktu, '—')})
                        </td>
                        <td className="py-2 pr-3 font-semibold text-[#0F294A]">
                          {blankOr(row.kelasRombel, '—')}
                        </td>
                        <td className="py-2 text-slate-700">{blankOr(row.mataPelajaran, '—')}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <p className="text-[11px] text-slate-500 pt-2 border-t border-slate-100">
              {term.kepalaLabel} Penanda Tangan:{' '}
              <strong>{blankOr(context.namaKepalaSekolah, '—')}</strong> (NIP{' '}
              <span className="font-mono">{blankOr(context.nipKepalaSekolah, '—')}</span>)
            </p>
          </div>
        </div>
      )}

      {role === 'operator' && onOpenSurat && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <button
            type="button"
            onClick={onOpenSurat}
            className="text-left bg-white border border-emerald-200 hover:border-emerald-700 rounded-xl p-4 flex items-center justify-between gap-3 transition-colors group"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                <MailCheck className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-[#0F294A] truncate">
                  Surat Masuk &amp; Surat Keluar ({suratCount} Agenda)
                </h3>
                <p className="text-xs text-slate-600 truncate">
                  Auto-numbering lintas modul, Buku Agenda terfilter, &amp; ekspor PDF/Excel
                </p>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-emerald-700 shrink-0" />
          </button>

          {onOpenSiapbos && (
            <button
              type="button"
              onClick={onOpenSiapbos}
              className="text-left bg-white border border-slate-200 hover:border-sky-800 rounded-xl p-4 flex items-center justify-between gap-3 transition-colors group"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-lg bg-sky-50 text-sky-800 flex items-center justify-center shrink-0">
                  <Landmark className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-bold text-[#0F294A] truncate">
                    Pindah ke Ruang SIAPBOS ({siapbosTxCount} Transaksi)
                  </h3>
                  <p className="text-xs text-slate-600 truncate">
                    Masuk ke ruang khusus Bendahara BOSP untuk BKU, Pajak &amp; SPJ
                  </p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-sky-800 shrink-0" />
            </button>
          )}
        </div>
      )}

      {role !== 'operator' && role !== 'siapbos' && onOpenKokurikuler && onOpenEkstrakurikuler && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <button
            type="button"
            onClick={onOpenKokurikuler}
            className="text-left bg-white border border-slate-200 hover:border-[#0F294A] rounded-xl p-4 flex items-center justify-between gap-3 transition-colors group"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-lg bg-[#0F294A]/10 text-[#0F294A] flex items-center justify-center shrink-0">
                <Compass className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-[#0F294A] truncate">
                  Administrasi Kokurikuler ({term.isMadrasah ? 'P5RA' : 'P5'})
                </h3>
                <p className="text-xs text-slate-600 truncate">
                  Modul Projek, Alur JP, Asesmen Dimensi Profil &amp; Rapor (4 Lembar Cetak)
                </p>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-[#0F294A] shrink-0" />
          </button>

          <button
            type="button"
            onClick={onOpenEkstrakurikuler}
            className="text-left bg-white border border-slate-200 hover:border-[#0F294A] rounded-xl p-4 flex items-center justify-between gap-3 transition-colors group"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-lg bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
                <Award className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-[#0F294A] truncate">
                  Administrasi Ekstrakurikuler
                </h3>
                <p className="text-xs text-slate-600 truncate">
                  SK Pembina, Silabus Latihan, Jadwal Semester &amp; Daftar Nilai (6 Lembar Cetak)
                </p>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-[#0F294A] shrink-0" />
          </button>
        </div>
      )}
    </section>
  );
};
