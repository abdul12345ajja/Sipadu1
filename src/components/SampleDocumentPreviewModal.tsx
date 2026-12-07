import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpenCheck,
  CalendarDays,
  FileCheck2,
  Printer,
  X,
} from 'lucide-react';

export type SampleDocKind = 'ksp' | 'modul' | 'jadwal';

interface SampleDocumentPreviewModalProps {
  open: boolean;
  initialSample?: SampleDocKind;
  onStartFree: () => void;
  onClose: () => void;
}

const SAMPLE_TABS: Array<{
  id: SampleDocKind;
  label: string;
  paperNote: string;
  icon: React.FC<{ className?: string }>;
}> = [
  {
    id: 'ksp',
    label: 'Dokumen 1 KSP / KOM',
    paperNote: 'F4 · Tata Naskah Dinas',
    icon: FileCheck2,
  },
  {
    id: 'modul',
    label: 'Modul Ajar + LKPD',
    paperNote: 'A4 / F4 · Pembelajaran Mendalam',
    icon: BookOpenCheck,
  },
  {
    id: 'jadwal',
    label: 'Jadwal Mengajar (Gratis Rp 0)',
    paperNote: 'F4 Lanskap / Potret',
    icon: CalendarDays,
  },
];

export const SampleDocumentPreviewModal: React.FC<SampleDocumentPreviewModalProps> = ({
  open,
  initialSample = 'ksp',
  onStartFree,
  onClose,
}) => {
  const [activeSample, setActiveSample] = useState<SampleDocKind>(initialSample);

  React.useEffect(() => {
    if (open) {
      setActiveSample(initialSample);
    }
  }, [open, initialSample]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="sample-preview-title"
      className="no-print fixed inset-0 z-[88] flex items-center justify-center bg-[#0B192C]/80 backdrop-blur-[2px] p-3 sm:p-5"
    >
      <div className="w-full max-w-4xl max-h-[92vh] rounded-2xl bg-white border border-slate-200 shadow-2xl flex flex-col overflow-hidden">
        {/* Sticky Header with "← Kembali" */}
        <div className="sticky top-0 z-10 px-5 sm:px-6 py-4 bg-[#0B192C] text-white flex items-center justify-between gap-4 shrink-0 border-b border-white/10">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-white/10 hover:bg-white/20 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
              <span>Kembali</span>
            </button>
            <div className="min-w-0">
              <h2 id="sample-preview-title" className="text-sm sm:text-base font-bold truncate">
                Contoh Kualitas Tata Letak Dokumen Resmi SIPADU (Kertas F4 &amp; A4)
              </h2>
              <p className="text-[11px] text-slate-300 truncate mt-0.5">
                Pratinjau standar naskah dinas siap cetak tanpa tabel terpotong
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup pratinjau contoh dokumen"
            className="p-2 rounded-lg text-slate-300 hover:bg-white/10 hover:text-white transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Sample Switcher */}
        <div className="px-5 sm:px-6 py-2.5 bg-[#F8FAFC] border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div role="tablist" aria-label="Pilih contoh dokumen" className="flex flex-wrap gap-1.5">
            {SAMPLE_TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeSample === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveSample(tab.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'bg-[#0B192C] text-white'
                      : 'text-slate-700 hover:bg-slate-200/70 hover:text-[#0B192C]'
                  }`}
                >
                  <Icon
                    className={`w-3.5 h-3.5 shrink-0 ${
                      isActive ? 'text-[#D4AF37]' : 'text-slate-500'
                    }`}
                  />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
            <Printer className="w-3.5 h-3.5 text-[#059669]" />
            <span>{SAMPLE_TABS.find((t) => t.id === activeSample)?.paperNote}</span>
          </span>
        </div>

        {/* Simulated Official Paper Sheet Viewport */}
        <div className="p-4 sm:p-6 overflow-y-auto bg-slate-100 flex-1">
          <div className="max-w-[680px] mx-auto bg-white border border-slate-300 shadow-[0_12px_36px_-12px_rgba(11,25,44,0.16)] px-6 sm:px-10 py-8 sm:py-10 text-slate-900 font-serif text-[12px] sm:text-[13px] leading-relaxed space-y-5">
            {/* Official Kop Surat Preview */}
            <div className="border-b-[3px] border-double border-slate-900 pb-3 flex items-center gap-4">
              <div className="w-12 h-14 rounded border border-slate-300 bg-slate-50 flex flex-col items-center justify-center text-[9px] font-sans font-bold text-[#0B192C] shrink-0 text-center leading-tight">
                <span>LOGO</span>
                <span>KAB/KOTA</span>
              </div>
              <div className="flex-1 text-center space-y-0.5">
                <p className="text-[11px] sm:text-xs font-bold uppercase tracking-wide">
                  PEMERINTAH KABUPATEN / DINAS PENDIDIKAN SETEMPAT
                </p>
                <p className="text-sm sm:text-base font-bold uppercase text-[#0B192C]">
                  SATUAN PENDIDIKAN SESUAI NPSN TERDAFTAR
                </p>
                <p className="text-[10px] sm:text-[11px] text-slate-600 font-sans">
                  Alamat Lengkap Sekolah · NPSN 8 Digit · Email Resmi · Kode Pos
                </p>
              </div>
              <div className="w-12 h-14 rounded border border-slate-300 bg-slate-50 flex flex-col items-center justify-center text-[9px] font-sans font-bold text-[#059669] shrink-0 text-center leading-tight">
                <span>LOGO</span>
                <span>SEKOLAH</span>
              </div>
            </div>

            {activeSample === 'ksp' && (
              <div className="space-y-4">
                <div className="text-center space-y-1">
                  <p className="font-bold uppercase text-sm">BAB I.</p>
                  <p className="font-bold uppercase text-sm">PENDAHULUAN</p>
                </div>

                <div className="space-y-2 text-justify">
                  <p className="font-bold">A. Karakteristik Satuan Pendidikan &amp; Rasional</p>
                  <p>
                    Kurikulum Satuan Pendidikan (KSP) disusun berdasarkan analisis konteks riil
                    sekolah/madrasah, capaian Rapor Pendidikan, dan kebutuhan peserta didik sesuai
                    Permendikbudristek Nomor 12 Tahun 2024 serta Keputusan Kepala BSKAP Nomor
                    046/H/KR/2025.
                  </p>
                </div>

                <div className="pt-2 border-t border-slate-200 space-y-2">
                  <div className="text-center space-y-0.5">
                    <p className="font-bold uppercase text-sm">LEMBAR PENGESAHAN</p>
                    <p className="text-[11px] text-slate-600">
                      Format otomatis 4 pejabat penandatangan resmi pada kertas F4
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-x-6 gap-y-5 pt-2 text-[11px] font-sans">
                    <div>
                      <p>Menyetujui,</p>
                      <p>Ketua Komite Sekolah</p>
                      <div className="h-9" />
                      <p className="font-bold underline">[Nama Ketua Komite Terisi Otomatis]</p>
                    </div>
                    <div>
                      <p>Ditetapkan di Satuan Pendidikan</p>
                      <p className="font-normal">Kepala Sekolah [Nama Sekolah]</p>
                      <div className="h-9" />
                      <p className="font-bold underline">[Nama Kepala Sekolah]</p>
                      <p>NIP. [NIP Kepala Sekolah]</p>
                    </div>
                    <div>
                      <p>Mengetahui,</p>
                      <p>Pengawas Pembina</p>
                      <div className="h-9" />
                      <p className="font-bold underline">[Nama Pengawas Pembina]</p>
                      <p>NIP. [NIP Pengawas]</p>
                    </div>
                    <div>
                      <p>Mengesahkan,</p>
                      <p>Kepala Dinas Pendidikan Kab./Kota</p>
                      <div className="h-9" />
                      <p className="font-bold underline">[Nama Kepala Dinas]</p>
                      <p>NIP. [NIP Kepala Dinas]</p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeSample === 'modul' && (
              <div className="space-y-4">
                <div className="text-center space-y-1">
                  <p className="font-bold uppercase text-sm">
                    MODUL AJAR KURIKULUM NASIONAL (PEMBELAJARAN MENDALAM)
                  </p>
                  <p className="text-xs font-sans text-slate-600">
                    Otomatis sinkron dengan CP, TP, ATP, Prota, dan Matriks Promes
                  </p>
                </div>

                <table className="w-full border-collapse border border-slate-800 text-[11px] font-sans">
                  <tbody>
                    <tr>
                      <td className="border border-slate-800 px-2.5 py-1.5 font-semibold w-1/3 bg-slate-50">
                        Penyusun / Mata Pelajaran
                      </td>
                      <td className="border border-slate-800 px-2.5 py-1.5">
                        Terisi Otomatis dari Profil Guru &amp; Mapel Terpilih
                      </td>
                    </tr>
                    <tr>
                      <td className="border border-slate-800 px-2.5 py-1.5 font-semibold bg-slate-50">
                        Dimensi Profil Lulusan
                      </td>
                      <td className="border border-slate-800 px-2.5 py-1.5">
                        Keimanan &amp; Ketakwaan, Penalaran Kritis, Kreativitas, Kolaborasi,
                        Kemandirian
                      </td>
                    </tr>
                    <tr>
                      <td className="border border-slate-800 px-2.5 py-1.5 font-semibold bg-slate-50">
                        Pengalaman Belajar Inti
                      </td>
                      <td className="border border-slate-800 px-2.5 py-1.5">
                        1. Memahami (Berkesadaran) · 2. Mengaplikasi (Bermakna) · 3. Merefleksi
                        (Menggembirakan)
                      </td>
                    </tr>
                    <tr>
                      <td className="border border-slate-800 px-2.5 py-1.5 font-semibold bg-slate-50">
                        Kelengkapan Lampiran
                      </td>
                      <td className="border border-slate-800 px-2.5 py-1.5">
                        LKPD Terstruktur, Rubrik Asesmen Formatif/Sumatif, Remedial &amp; Pengayaan
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            )}

            {activeSample === 'jadwal' && (
              <div className="space-y-4">
                <div className="text-center space-y-1">
                  <p className="font-bold uppercase text-sm">
                    JADWAL MENGAJAR PENDIDIK · TAHUN AJARAN AKTIF
                  </p>
                  <p className="text-xs font-sans font-semibold text-[#059669]">
                    Tersedia Gratis (Rp 0) untuk dicetak &amp; diunduh PDF F4/A4 setelah masuk
                  </p>
                </div>

                <table className="w-full border-collapse border border-slate-800 text-[11px] font-sans">
                  <thead>
                    <tr className="bg-slate-100">
                      <th className="border border-slate-800 px-2 py-1.5 text-left">Hari</th>
                      <th className="border border-slate-800 px-2 py-1.5 text-left">Jam Ke-</th>
                      <th className="border border-slate-800 px-2 py-1.5 text-left">Waktu</th>
                      <th className="border border-slate-800 px-2 py-1.5 text-left">Kelas / Rombel</th>
                      <th className="border border-slate-800 px-2 py-1.5 text-left">Mata Pelajaran</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td className="border border-slate-800 px-2 py-1.5 font-medium">Senin</td>
                      <td className="border border-slate-800 px-2 py-1.5 font-mono">1 – 3</td>
                      <td className="border border-slate-800 px-2 py-1.5 font-mono">07.30 – 09.15</td>
                      <td className="border border-slate-800 px-2 py-1.5">Sesuai Input</td>
                      <td className="border border-slate-800 px-2 py-1.5">Mapel Terdaftar</td>
                    </tr>
                    <tr>
                      <td className="border border-slate-800 px-2 py-1.5 font-medium">Rabu</td>
                      <td className="border border-slate-800 px-2 py-1.5 font-mono">4 – 6</td>
                      <td className="border border-slate-800 px-2 py-1.5 font-mono">10.00 – 11.45</td>
                      <td className="border border-slate-800 px-2 py-1.5">Sesuai Input</td>
                      <td className="border border-slate-800 px-2 py-1.5">Mapel Terdaftar</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 sm:px-6 py-3.5 border-t border-slate-200 bg-white flex flex-wrap items-center justify-between gap-3 shrink-0">
          <p className="text-xs text-slate-600">
            Coba langsung dengan data sekolah Anda — penyusunan dokumen &amp; Jadwal Mengajar gratis.
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
            >
              Tutup
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onStartFree();
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#059669] hover:bg-emerald-700 rounded-lg transition-colors whitespace-nowrap"
            >
              <span>Mulai Buat Perangkat Gratis</span>
              <ArrowRight className="w-3.5 h-3.5 shrink-0" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
