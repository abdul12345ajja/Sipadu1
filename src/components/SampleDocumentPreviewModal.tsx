import React, { useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpenCheck,
  CalendarDays,
  Download,
  FileCheck2,
  Landmark,
  MailCheck,
  Printer,
  X,
} from 'lucide-react';
import { downloadSchoolDocumentPdf, printSchoolDocument } from '../utils/schoolExport.ts';

export type SampleDocKind = 'ksp' | 'modul' | 'jadwal' | 'siapbos' | 'operator';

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
  fileTitle: string;
  icon: React.FC<{ className?: string }>;
}> = [
  {
    id: 'modul',
    label: 'Sampel 1 · Modul Ajar + LKPD',
    paperNote: 'F4 / A4 · Untuk Wakasek Kurikulum & Guru',
    fileTitle: 'Sampel_Modul_Ajar_Kurikulum_Merdeka_SIPADU',
    icon: BookOpenCheck,
  },
  {
    id: 'siapbos',
    label: 'Sampel 2 · Bundel SPJ SIAPBOS',
    paperNote: 'F4 · Untuk Bendahara (Kuitansi–SPPD)',
    fileTitle: 'Sampel_Bundel_SPJ_BOSP_SIAPBOS_SIPADU',
    icon: Landmark,
  },
  {
    id: 'operator',
    label: 'Sampel 3 · Buku Agenda & Surat Operator',
    paperNote: 'F4 · Untuk Operator Sekolah (Auto-Sync)',
    fileTitle: 'Sampel_Buku_Agenda_Surat_Operator_SIPADU',
    icon: MailCheck,
  },
  {
    id: 'ksp',
    label: 'Dokumen 1 KSP / KOM',
    paperNote: 'F4 · Tata Naskah Dinas',
    fileTitle: 'Sampel_Dokumen_1_KSP_KOM_SIPADU',
    icon: FileCheck2,
  },
  {
    id: 'jadwal',
    label: 'Jadwal Mengajar (Gratis Rp 0)',
    paperNote: 'F4 Lanskap / Potret',
    fileTitle: 'Sampel_Jadwal_Mengajar_SIPADU',
    icon: CalendarDays,
  },
];

export const SampleDocumentPreviewModal: React.FC<SampleDocumentPreviewModalProps> = ({
  open,
  initialSample = 'modul',
  onStartFree,
  onClose,
}) => {
  const [activeSample, setActiveSample] = useState<SampleDocKind>(initialSample);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [pdfNotice, setPdfNotice] = useState<string | null>(null);
  const sheetViewportRef = useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    if (open) {
      setActiveSample(initialSample);
      setPdfNotice(null);
    }
  }, [open, initialSample]);

  if (!open) return null;

  const currentTab = SAMPLE_TABS.find((t) => t.id === activeSample) ?? SAMPLE_TABS[0];

  const handlePrintSample = () => {
    setPdfNotice(null);
    printSchoolDocument(sheetViewportRef.current, currentTab.fileTitle, 'F4', (msg) =>
      setPdfNotice(msg)
    );
  };

  const handleDownloadPdfSample = async () => {
    if (!sheetViewportRef.current || downloadingPdf) return;
    setDownloadingPdf(true);
    setPdfNotice(null);
    try {
      await downloadSchoolDocumentPdf(sheetViewportRef.current, currentTab.fileTitle, 'F4');
      setPdfNotice('File PDF sampel berhasil diunduh ke perangkat Anda (tanpa perlu login).');
    } catch {
      setPdfNotice('Gagal menyusun PDF otomatis. Gunakan tombol Cetak F4 lalu pilih Simpan sebagai PDF.');
    } finally {
      setDownloadingPdf(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="sample-preview-title"
      className="no-print fixed inset-0 z-[88] flex items-center justify-center bg-[#0B192C]/80 backdrop-blur-[2px] p-3 sm:p-5"
    >
      <div className="w-full max-w-5xl max-h-[92vh] rounded-2xl bg-white border border-slate-200 shadow-2xl flex flex-col overflow-hidden">
        {/* Sticky Header with Back, Title, Direct PDF & Print */}
        <div className="sticky top-0 z-10 px-5 sm:px-6 py-4 bg-[#0B192C] text-white flex flex-wrap items-center justify-between gap-3 shrink-0 border-b border-white/10">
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
                Pratinjau &amp; Unduh Sampel Dokumen Resmi (Gratis Tanpa Login)
              </h2>
              <p className="text-[11px] text-slate-300 truncate mt-0.5">
                {currentTab.paperNote} · Tata letak siap cetak tanpa tabel terpotong
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handlePrintSample}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-white/10 hover:bg-white/20 rounded-lg transition-colors whitespace-nowrap"
            >
              <Printer className="w-3.5 h-3.5 shrink-0" />
              <span>Cetak F4</span>
            </button>
            <button
              type="button"
              disabled={downloadingPdf}
              onClick={() => void handleDownloadPdfSample()}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold text-[#0B192C] bg-[#D4AF37] hover:bg-amber-300 rounded-lg transition-colors whitespace-nowrap disabled:opacity-60"
            >
              <Download className="w-3.5 h-3.5 shrink-0" />
              <span>{downloadingPdf ? 'Menyusun PDF...' : 'Unduh PDF Gratis'}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup pratinjau contoh dokumen"
              className="p-2 rounded-lg text-slate-300 hover:bg-white/10 hover:text-white transition-colors shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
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
                  onClick={() => {
                    setActiveSample(tab.id);
                    setPdfNotice(null);
                  }}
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
            <span>{currentTab.paperNote}</span>
          </span>
        </div>

        {pdfNotice && (
          <div className="px-5 sm:px-6 py-2 bg-emerald-50 border-b border-emerald-200 text-xs text-emerald-900 font-medium">
            {pdfNotice}
          </div>
        )}

        {/* Simulated Official Paper Sheet Viewport */}
        <div className="p-4 sm:p-6 overflow-y-auto bg-slate-100 flex-1">
          <div ref={sheetViewportRef} className="space-y-6">
            {/* ==================== SAMPEL 1: MODUL AJAR KURIKULUM MERDEKA + LKPD ==================== */}
            {activeSample === 'modul' && (
              <>
                <div className="a4-sheet paper-f4 max-w-[700px] mx-auto bg-white border border-slate-300 shadow-[0_12px_36px_-12px_rgba(11,25,44,0.16)] px-6 sm:px-10 py-8 sm:py-10 text-slate-900 font-serif text-[12px] sm:text-[13px] leading-relaxed space-y-4">
                  {/* Kop Resmi */}
                  <div className="border-b-[3px] border-double border-slate-900 pb-3 flex items-center gap-4">
                    <div className="w-12 h-14 rounded border border-slate-300 bg-slate-50 flex flex-col items-center justify-center text-[9px] font-sans font-bold text-[#0B192C] shrink-0 text-center leading-tight">
                      <span>LOGO</span>
                      <span>DAERAH</span>
                    </div>
                    <div className="flex-1 text-center space-y-0.5">
                      <p className="text-[11px] font-bold uppercase tracking-wide">
                        PEMERINTAH KABUPATEN · DINAS PENDIDIKAN SETEMPAT
                      </p>
                      <p className="text-sm sm:text-base font-bold uppercase text-[#0B192C]">
                        SMP NEGERI / SATUAN PENDIDIKAN CONTOH (SAMPEL SIPADU)
                      </p>
                      <p className="text-[10px] text-slate-600 font-sans">
                        Jl. Pendidikan Nusantara No. 10 · NPSN Terdaftar · Format Resmi F4/A4
                      </p>
                    </div>
                    <div className="w-12 h-14 rounded border border-slate-300 bg-slate-50 flex flex-col items-center justify-center text-[9px] font-sans font-bold text-[#059669] shrink-0 text-center leading-tight">
                      <span>LOGO</span>
                      <span>SEKOLAH</span>
                    </div>
                  </div>

                  <div className="text-center space-y-1">
                    <p className="font-bold uppercase text-sm">
                      MODUL AJAR KURIKULUM MERDEKA (PEMBELAJARAN MENDALAM)
                    </p>
                    <p className="text-xs font-sans text-slate-600">
                      Sampel Uji Coba Wakasek Kurikulum &amp; Guru Senior · Sinkron CP, TP, ATP &amp;
                      Asesmen
                    </p>
                  </div>

                  {/* A. Identitas Umum */}
                  <table className="w-full border-collapse border border-slate-800 text-[11px] font-sans">
                    <tbody>
                      <tr>
                        <td className="border border-slate-800 px-2.5 py-1.5 font-semibold w-1/3 bg-slate-50">
                          Mata Pelajaran / Fase
                        </td>
                        <td className="border border-slate-800 px-2.5 py-1.5">
                          Matematika / Fase D (Kelas VII SMP/MTs) · Semester Ganjil
                        </td>
                      </tr>
                      <tr>
                        <td className="border border-slate-800 px-2.5 py-1.5 font-semibold bg-slate-50">
                          Materi Pokok &amp; Alokasi
                        </td>
                        <td className="border border-slate-800 px-2.5 py-1.5">
                          Rasio, Proporsi, &amp; Aritmetika Sosial dalam Kehidupan · 2 × 40 Menit (1
                          Pertemuan)
                        </td>
                      </tr>
                      <tr>
                        <td className="border border-slate-800 px-2.5 py-1.5 font-semibold bg-slate-50">
                          Dimensi Profil Lulusan
                        </td>
                        <td className="border border-slate-800 px-2.5 py-1.5">
                          Penalaran Kritis, Kreativitas, Kolaborasi, dan Kemandirian
                        </td>
                      </tr>
                    </tbody>
                  </table>

                  {/* B. Tujuan Pembelajaran */}
                  <div className="space-y-1.5 font-sans text-[11.5px]">
                    <p className="font-bold text-[#0B192C]">A. Tujuan Pembelajaran (TP)</p>
                    <ol className="list-decimal pl-5 space-y-1">
                      <li>
                        Peserta didik mampu memodelkan masalah rasio senilai dan persentase diskon
                        kontekstual secara tepat.
                      </li>
                      <li>
                        Peserta didik mampu mengevaluasi pilihan belanja paling efisien dengan
                        menjelaskan alasan matematisnya di depan kelompok.
                      </li>
                    </ol>
                  </div>

                  {/* C. Langkah Pembelajaran Mendalam */}
                  <div className="space-y-1.5 font-sans text-[11.5px]">
                    <p className="font-bold text-[#0B192C]">
                      B. Langkah Kegiatan Pembelajaran (Memahami · Mengaplikasi · Merefleksi)
                    </p>
                    <table className="w-full border-collapse border border-slate-800 text-[11px]">
                      <thead>
                        <tr className="bg-slate-100">
                          <th className="border border-slate-800 px-2 py-1.5 text-left w-28">
                            Tahap
                          </th>
                          <th className="border border-slate-800 px-2 py-1.5 text-left">
                            Aktivitas Guru &amp; Peserta Didik
                          </th>
                          <th className="border border-slate-800 px-2 py-1.5 text-center w-20">
                            Waktu
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr>
                          <td className="border border-slate-800 px-2 py-1.5 font-semibold align-top">
                            1. Memahami (Berkesadaran)
                          </td>
                          <td className="border border-slate-800 px-2 py-1.5">
                            Guru menyajikan dua brosur promo alat tulis koperasi sekolah. Murid
                            mengamati selisih harga satuan vs paket bundel serta menyusun pertanyaan
                            pemantik awal.
                          </td>
                          <td className="border border-slate-800 px-2 py-1.5 text-center font-mono">
                            15 mnt
                          </td>
                        </tr>
                        <tr>
                          <td className="border border-slate-800 px-2 py-1.5 font-semibold align-top">
                            2. Mengaplikasi (Bermakna)
                          </td>
                          <td className="border border-slate-800 px-2 py-1.5">
                            Dalam kelompok kecil (4 orang), murid menyelesaikan LKPD proyek belanja
                            perlengkapan kelas dengan anggaran Rp 250.000 menggunakan tabel rasio dan
                            persentase.
                          </td>
                          <td className="border border-slate-800 px-2 py-1.5 text-center font-mono">
                            50 mnt
                          </td>
                        </tr>
                        <tr>
                          <td className="border border-slate-800 px-2 py-1.5 font-semibold align-top">
                            3. Merefleksi (Menggembirakan)
                          </td>
                          <td className="border border-slate-800 px-2 py-1.5">
                            Perwakilan kelompok mempresentasikan keputusan anggaran, saling
                            menanggapi, dan menuliskan satu strategi berhemat yang dapat diterapkan di
                            rumah.
                          </td>
                          <td className="border border-slate-800 px-2 py-1.5 text-center font-mono">
                            15 mnt
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>

                  {/* D. Asesmen & Rubrik */}
                  <div className="space-y-1.5 font-sans text-[11.5px]">
                    <p className="font-bold text-[#0B192C]">
                      C. Asesmen Formatif &amp; Kriteria Ketercapaian (KKTP)
                    </p>
                    <p>
                      Observasi proses diskusi kelompok dan penilaian produk LKPD menggunakan rubrik
                      4 tingkat (<em>Perlu Bimbingan, Cukup, Cakap, Mahir</em>) serta tindak lanjut
                      remedial/pengayaan terlampir.
                    </p>
                  </div>
                </div>

                {/* Halaman 2 Sampel 1: LKPD Siap Cetak */}
                <div className="a4-sheet paper-f4 max-w-[700px] mx-auto bg-white border border-slate-300 shadow-[0_12px_36px_-12px_rgba(11,25,44,0.16)] px-6 sm:px-10 py-8 sm:py-10 text-slate-900 font-serif text-[12px] sm:text-[13px] leading-relaxed space-y-4">
                  <div className="border-b-2 border-[#0B192C] pb-2 flex items-center justify-between font-sans text-xs">
                    <span className="font-bold uppercase text-[#0B192C]">
                      LAMPIRAN: LEMBAR KERJA PESERTA DIDIK (LKPD)
                    </span>
                    <span className="font-mono text-[11px] text-slate-600">
                      Matematika · Fase D
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-3 text-[11px] font-sans border border-slate-300 p-3 bg-slate-50">
                    <div>Nama Kelompok / Siswa : ........................................</div>
                    <div>Kelas / Tanggal : ........................................</div>
                  </div>

                  <div className="space-y-2 font-sans text-[11.5px]">
                    <p className="font-bold">Studi Kasus Kontekstual: Pengadaan Alat Tulis Kelas</p>
                    <p>
                      Koperasi sekolah membutuhkan <strong>20 pack kertas</strong> dan{' '}
                      <strong>10 kotak spidol</strong> dengan pagu anggaran maksimal Rp 1.000.000.
                      Bandingkan penawaran Toko A (diskon 10% untuk pembelian di atas Rp 500.000)
                      dengan Toko B (beli 4 gratis 1 pack kertas) di bawah ini:
                    </p>
                    <table className="w-full border-collapse border border-slate-800 text-[11px]">
                      <thead>
                        <tr className="bg-slate-100">
                          <th className="border border-slate-800 px-2 py-1.5 text-left">
                            Pilihan Rekanan
                          </th>
                          <th className="border border-slate-800 px-2 py-1.5 text-right">
                            Total Harga Kotor
                          </th>
                          <th className="border border-slate-800 px-2 py-1.5 text-right">
                            Potongan / Bonus
                          </th>
                          <th className="border border-slate-800 px-2 py-1.5 text-right">
                            Total Dibayar
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr>
                          <td className="border border-slate-800 px-2 py-2">Toko A (Diskon 10%)</td>
                          <td className="border border-slate-800 px-2 py-2 text-right font-mono">
                            Rp ...................
                          </td>
                          <td className="border border-slate-800 px-2 py-2 text-right font-mono">
                            Rp ...................
                          </td>
                          <td className="border border-slate-800 px-2 py-2 text-right font-mono">
                            Rp ...................
                          </td>
                        </tr>
                        <tr>
                          <td className="border border-slate-800 px-2 py-2">
                            Toko B (Beli 4 Gratis 1)
                          </td>
                          <td className="border border-slate-800 px-2 py-2 text-right font-mono">
                            Rp ...................
                          </td>
                          <td className="border border-slate-800 px-2 py-2 text-right font-mono">
                            Rp ...................
                          </td>
                          <td className="border border-slate-800 px-2 py-2 text-right font-mono">
                            Rp ...................
                          </td>
                        </tr>
                      </tbody>
                    </table>
                    <p className="pt-1">
                      <strong>Kesimpulan Kelompok:</strong> Toko yang paling hemat adalah
                      .............................. dengan selisih penghematan sebesar Rp
                      ..............................
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-8 pt-6 text-center text-[11px] font-sans">
                    <div>
                      <p>Mengetahui,</p>
                      <p>Kepala Sekolah / Wakasek Kurikulum</p>
                      <div className="h-10" />
                      <p className="font-bold underline">[Terisi Otomatis Data Sekolah]</p>
                    </div>
                    <div>
                      <p>Guru Mata Pelajaran</p>
                      <p>&nbsp;</p>
                      <div className="h-10" />
                      <p className="font-bold underline">[Terisi Otomatis Data Guru]</p>
                    </div>
                  </div>
                </div>
              </>
            )}

            {/* ==================== SAMPEL 2: MINI BUNDEL SPJ SIAPBOS (KUITANSI + SPK + BAPB + BAST + ST/SPPD) ==================== */}
            {activeSample === 'siapbos' && (
              <>
                {/* Lembar 1: Kuitansi Dinas BOSP & SPK */}
                <div className="a4-sheet paper-f4 max-w-[700px] mx-auto bg-white border border-slate-300 shadow-[0_12px_36px_-12px_rgba(11,25,44,0.16)] px-6 sm:px-10 py-8 sm:py-10 text-slate-900 font-serif text-[12px] sm:text-[13px] leading-relaxed space-y-5">
                  <div className="border-b-[3px] border-double border-slate-900 pb-3 flex items-center gap-4">
                    <div className="w-12 h-14 rounded border border-slate-300 bg-slate-50 flex flex-col items-center justify-center text-[9px] font-sans font-bold text-[#0B192C] shrink-0 text-center leading-tight">
                      <span>LOGO</span>
                      <span>DAERAH</span>
                    </div>
                    <div className="flex-1 text-center space-y-0.5">
                      <p className="text-[11px] font-bold uppercase tracking-wide">
                        PEMERINTAH KABUPATEN · DINAS PENDIDIKAN SETEMPAT
                      </p>
                      <p className="text-sm sm:text-base font-bold uppercase text-[#0B192C]">
                        SD / SMP CONTOH PENERIMA DANA BOSP
                      </p>
                      <p className="text-[10px] text-slate-600 font-sans">
                        Contoh Hasil Cetakan Otomatis SIAPBOS · 1x Input Menjadi Bundel SPJ F4/A4
                      </p>
                    </div>
                    <div className="w-12 h-14 rounded border border-slate-300 bg-slate-50 flex flex-col items-center justify-center text-[9px] font-sans font-bold text-[#059669] shrink-0 text-center leading-tight">
                      <span>LOGO</span>
                      <span>SEKOLAH</span>
                    </div>
                  </div>

                  {/* Bagian 1: Kuitansi Dinas */}
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-300 pb-2 text-[11px] font-sans">
                      <div>
                        <p className="font-bold uppercase text-sm text-[#0B192C] font-serif">
                          1. KUITANSI DINAS / BUKTI PENGELUARAN KAS DANA BOSP
                        </p>
                      </div>
                      <div className="text-right font-mono tabular-nums text-[10px]">
                        <div>Kode Rekening: 5.1.02.01.01.0024</div>
                        <div>No. Bukti: BKU-2026-001 · TA 2026</div>
                      </div>
                    </div>

                    <table className="w-full text-[11px] font-sans border-collapse">
                      <tbody>
                        <tr>
                          <td className="py-1 w-36 font-semibold align-top">Sudah terima dari</td>
                          <td className="py-1 w-4 align-top">:</td>
                          <td className="py-1">Bendahara Dana BOSP [Nama Sekolah Terdaftar]</td>
                        </tr>
                        <tr>
                          <td className="py-1 font-semibold align-top">Uang sejumlah</td>
                          <td className="py-1 align-top">:</td>
                          <td className="py-1 font-bold italic bg-slate-50 px-2 border border-slate-200">
                            Tiga Juta Tiga Ratus Tiga Puluh Ribu Rupiah
                          </td>
                        </tr>
                        <tr>
                          <td className="py-1 font-semibold align-top">Untuk pembayaran</td>
                          <td className="py-1 align-top">:</td>
                          <td className="py-1">
                            Belanja Kertas HVS, Tinta Printer, &amp; Perlengkapan ATK Operasional
                            sesuai SPK &amp; Faktur terlampir
                          </td>
                        </tr>
                      </tbody>
                    </table>

                    <div className="border border-slate-800 p-2.5 text-[11px] font-mono tabular-nums grid grid-cols-2 sm:grid-cols-4 gap-2 bg-slate-50">
                      <div>
                        <span className="block text-[10px] text-slate-500 font-sans">Nilai Bruto</span>
                        <strong>Rp 3.330.000</strong>
                      </div>
                      <div>
                        <span className="block text-[10px] text-slate-500 font-sans">PPN (11%)</span>
                        <strong>Rp 330.000</strong>
                      </div>
                      <div>
                        <span className="block text-[10px] text-slate-500 font-sans">PPh 22 (1,5%)</span>
                        <strong>Rp 45.000</strong>
                      </div>
                      <div>
                        <span className="block text-[10px] text-slate-500 font-sans">Dibayar Netto</span>
                        <strong className="text-[#0B192C]">Rp 2.955.000</strong>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-4 pt-2 text-center text-[10px] font-sans">
                      <div>
                        <p>Mengetahui / Setuju Dibayar,</p>
                        <p className="font-semibold">Kepala Sekolah</p>
                        <div className="h-8" />
                        <p className="font-bold underline">[Nama Kepala Sekolah]</p>
                      </div>
                      <div>
                        <p>Lunas Dibayar,</p>
                        <p className="font-semibold">Bendahara BOSP</p>
                        <div className="h-8" />
                        <p className="font-bold underline">[Nama Bendahara]</p>
                      </div>
                      <div>
                        <p>Yang Menerima,</p>
                        <p className="font-semibold">CV Mitra Aksara Edukasi</p>
                        <div className="h-8" />
                        <p className="font-bold underline">[Pemilik / Stempel Toko]</p>
                      </div>
                    </div>
                  </div>

                  {/* Bagian 2: Surat Pesanan / SPK */}
                  <div className="pt-4 border-t-2 border-dashed border-slate-300 space-y-2 font-sans text-[11px]">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-bold uppercase text-xs text-[#0B192C] font-serif">
                        2. SURAT PESANAN / SURAT PERINTAH KERJA (SPK)
                      </p>
                      <span className="font-mono text-[10px] text-slate-600">
                        Nomor Otomatis Surat Keluar: 027/001/SEK/II/2026
                      </span>
                    </div>
                    <p>
                      Memerintahkan kepada rekanan CV Mitra Aksara Edukasi untuk menyediakan
                      barang/jasa berikut sesuai spesifikasi:
                    </p>
                    <table className="w-full border-collapse border border-slate-800 text-[10.5px]">
                      <thead>
                        <tr className="bg-slate-100">
                          <th className="border border-slate-800 px-2 py-1 text-center w-8">No</th>
                          <th className="border border-slate-800 px-2 py-1 text-left">Nama Barang</th>
                          <th className="border border-slate-800 px-2 py-1 text-center w-16">Vol</th>
                          <th className="border border-slate-800 px-2 py-1 text-right">Harga Satuan</th>
                          <th className="border border-slate-800 px-2 py-1 text-right">Jumlah</th>
                        </tr>
                      </thead>
                      <tbody className="font-mono tabular-nums">
                        <tr>
                          <td className="border border-slate-800 px-2 py-1 text-center">1</td>
                          <td className="border border-slate-800 px-2 py-1 font-sans">
                            Kertas HVS A4 70gr (1 Dus / 5 Rim)
                          </td>
                          <td className="border border-slate-800 px-2 py-1 text-center">6 Dus</td>
                          <td className="border border-slate-800 px-2 py-1 text-right">Rp 265.000</td>
                          <td className="border border-slate-800 px-2 py-1 text-right">Rp 1.590.000</td>
                        </tr>
                        <tr>
                          <td className="border border-slate-800 px-2 py-1 text-center">2</td>
                          <td className="border border-slate-800 px-2 py-1 font-sans">
                            Tinta Printer Original Set 4 Warna
                          </td>
                          <td className="border border-slate-800 px-2 py-1 text-center">4 Set</td>
                          <td className="border border-slate-800 px-2 py-1 text-right">Rp 360.000</td>
                          <td className="border border-slate-800 px-2 py-1 text-right">Rp 1.440.000</td>
                        </tr>
                        <tr>
                          <td className="border border-slate-800 px-2 py-1 text-center">3</td>
                          <td className="border border-slate-800 px-2 py-1 font-sans">
                            Spidol Boardmarker &amp; Map Arsip SPJ
                          </td>
                          <td className="border border-slate-800 px-2 py-1 text-center">1 Pkt</td>
                          <td className="border border-slate-800 px-2 py-1 text-right">Rp 300.000</td>
                          <td className="border border-slate-800 px-2 py-1 text-right">Rp 300.000</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Lembar 2: BAPB + BAST + Surat Tugas / SPPD */}
                <div className="a4-sheet paper-f4 max-w-[700px] mx-auto bg-white border border-slate-300 shadow-[0_12px_36px_-12px_rgba(11,25,44,0.16)] px-6 sm:px-10 py-8 sm:py-10 text-slate-900 font-serif text-[12px] sm:text-[13px] leading-relaxed space-y-5">
                  <div className="border-b-2 border-[#0B192C] pb-2 flex items-center justify-between font-sans text-xs">
                    <span className="font-bold uppercase text-[#0B192C]">
                      MINI BUNDEL SPJ SIAPBOS (LANJUTAN BERKAS PEMERIKSAAN)
                    </span>
                    <span className="font-mono text-[10px] text-slate-600">
                      BAPB · BAST · Surat Tugas/SPPD
                    </span>
                  </div>

                  {/* 3. BAPB */}
                  <div className="space-y-1.5 font-sans text-[11px]">
                    <p className="font-bold uppercase text-xs text-[#0B192C] font-serif">
                      3. BERITA ACARA PEMERIKSAAN BARANG (BAPB)
                    </p>
                    <p>
                      Berdasarkan SK Tim Pemeriksa Barang Sekolah, telah dilaksanakan pemeriksaan fisik
                      atas pengadaan ATK Dana BOSP senilai <strong>Rp 3.330.000</strong> dengan hasil:
                      <strong> 100% Baik, Lengkap, dan Sesuai Spesifikasi SPK</strong>.
                    </p>
                  </div>

                  {/* 4. BAST */}
                  <div className="space-y-1.5 font-sans text-[11px] pt-2 border-t border-slate-200">
                    <p className="font-bold uppercase text-xs text-[#0B192C] font-serif">
                      4. BERITA ACARA SERAH TERIMA (BAST) BARANG / JASA
                    </p>
                    <p>
                      Pihak Pertama (CV Mitra Aksara Edukasi) telah menyerahkan seluruh barang dalam
                      kondisi baru kepada Pihak Kedua (Kepala Sekolah Penerima BOSP) untuk digunakan
                      pada kegiatan operasional pendidikan.
                    </p>
                    <div className="grid grid-cols-2 gap-6 pt-2 text-center text-[10px]">
                      <div>
                        <p>Yang Menyerahkan (Rekanan),</p>
                        <div className="h-7" />
                        <p className="font-bold underline">[Pemilik Toko / Rekanan]</p>
                      </div>
                      <div>
                        <p>Yang Menerima (Kepala Sekolah),</p>
                        <div className="h-7" />
                        <p className="font-bold underline">[Nama &amp; NIP Kepala Sekolah]</p>
                      </div>
                    </div>
                  </div>

                  {/* 5. Surat Tugas & SPPD */}
                  <div className="space-y-2 font-sans text-[11px] pt-3 border-t-2 border-dashed border-slate-300">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-bold uppercase text-xs text-[#0B192C] font-serif">
                        5. SURAT TUGAS &amp; SPPD (OTOMATIS MASUK REGISTER OPERATOR)
                      </p>
                      <span className="font-mono text-[10px] text-slate-600">
                        No. SPPD: 094/003/SEK/III/2026
                      </span>
                    </div>
                    <table className="w-full border-collapse border border-slate-800 text-[10.5px]">
                      <tbody>
                        <tr>
                          <td className="border border-slate-800 px-2 py-1 font-semibold w-40 bg-slate-50">
                            Pegawai Ditugaskan
                          </td>
                          <td className="border border-slate-800 px-2 py-1">
                            [Nama Guru / Operator] · Golongan / Jabatan Terisi Otomatis
                          </td>
                        </tr>
                        <tr>
                          <td className="border border-slate-800 px-2 py-1 font-semibold bg-slate-50">
                            Maksud Perjalanan
                          </td>
                          <td className="border border-slate-800 px-2 py-1">
                            Koordinasi Pendataan Dapodik/EMIS &amp; Verifikasi Berkas BOSP Dinas
                          </td>
                        </tr>
                        <tr>
                          <td className="border border-slate-800 px-2 py-1 font-semibold bg-slate-50">
                            Kelengkapan Cetak
                          </td>
                          <td className="border border-slate-800 px-2 py-1">
                            Otomatis terbit 3 halaman penuh: Surat Tugas + SPPD Kolom I–V + Rincian
                            Biaya Perjalanan Dinas
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>
              </>
            )}

            {/* ==================== SAMPEL 3: BUKU AGENDA & SURAT OTOMATIS OPERATOR ==================== */}
            {activeSample === 'operator' && (
              <>
                {/* Lembar 1: Buku Agenda Surat Masuk & Keluar Terintegrasi */}
                <div className="a4-sheet paper-f4 max-w-[700px] mx-auto bg-white border border-slate-300 shadow-[0_12px_36px_-12px_rgba(11,25,44,0.16)] px-6 sm:px-10 py-8 sm:py-10 text-slate-900 font-serif text-[12px] sm:text-[13px] leading-relaxed space-y-5">
                  <div className="border-b-[3px] border-double border-slate-900 pb-3 flex items-center gap-4">
                    <div className="w-12 h-14 rounded border border-slate-300 bg-slate-50 flex flex-col items-center justify-center text-[9px] font-sans font-bold text-[#0B192C] shrink-0 text-center leading-tight">
                      <span>LOGO</span>
                      <span>DAERAH</span>
                    </div>
                    <div className="flex-1 text-center space-y-0.5">
                      <p className="text-[11px] font-bold uppercase tracking-wide">
                        PEMERINTAH KABUPATEN · DINAS PENDIDIKAN SETEMPAT
                      </p>
                      <p className="text-sm sm:text-base font-bold uppercase text-[#0B192C]">
                        BUKU AGENDA SURAT MASUK &amp; SURAT KELUAR SEKOLAH
                      </p>
                      <p className="text-[10px] text-slate-600 font-sans">
                        Contoh Cetakan Otomatis Ruang Operator SIPADU · Sinkron Nomor SIAPBOS
                      </p>
                    </div>
                    <div className="w-12 h-14 rounded border border-slate-300 bg-slate-50 flex flex-col items-center justify-center text-[9px] font-sans font-bold text-[#059669] shrink-0 text-center leading-tight">
                      <span>LOGO</span>
                      <span>SEKOLAH</span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-sans">
                    <div>
                      <strong>Periode Laporan:</strong> Semester Genap / Tahun Anggaran 2026
                    </div>
                    <div className="font-mono tabular-nums text-slate-700">
                      Status: Tersinkron Cloud Sekolah
                    </div>
                  </div>

                  <table className="w-full border-collapse border border-slate-800 text-[10.5px] font-sans">
                    <thead>
                      <tr className="bg-slate-100">
                        <th className="border border-slate-800 px-2 py-1.5 text-center w-9">No</th>
                        <th className="border border-slate-800 px-2 py-1.5 text-left w-20">Jenis</th>
                        <th className="border border-slate-800 px-2 py-1.5 text-left">Nomor &amp; Tanggal Surat</th>
                        <th className="border border-slate-800 px-2 py-1.5 text-left">Asal / Tujuan</th>
                        <th className="border border-slate-800 px-2 py-1.5 text-left">Perihal &amp; Sumber</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td className="border border-slate-800 px-2 py-1.5 text-center font-mono">001</td>
                        <td className="border border-slate-800 px-2 py-1.5 font-semibold text-[#1D4ED8]">
                          KELUAR
                        </td>
                        <td className="border border-slate-800 px-2 py-1.5 font-mono tabular-nums">
                          027/001/SEK/II/2026
                          <div className="text-[9.5px] text-slate-500">12 Feb 2026</div>
                        </td>
                        <td className="border border-slate-800 px-2 py-1.5">CV Mitra Aksara Edukasi</td>
                        <td className="border border-slate-800 px-2 py-1.5">
                          SPK Pengadaan ATK BOSP
                          <div className="text-[9.5px] font-semibold text-[#059669]">
                            Auto-Sync dari SIAPBOS
                          </div>
                        </td>
                      </tr>
                      <tr>
                        <td className="border border-slate-800 px-2 py-1.5 text-center font-mono">002</td>
                        <td className="border border-slate-800 px-2 py-1.5 font-semibold text-[#1D4ED8]">
                          KELUAR
                        </td>
                        <td className="border border-slate-800 px-2 py-1.5 font-mono tabular-nums">
                          094/002/SEK/II/2026
                          <div className="text-[9.5px] text-slate-500">18 Feb 2026</div>
                        </td>
                        <td className="border border-slate-800 px-2 py-1.5">Dinas Pendidikan Kab.</td>
                        <td className="border border-slate-800 px-2 py-1.5">
                          Surat Tugas &amp; SPPD Verifikasi BOSP
                          <div className="text-[9.5px] font-semibold text-[#059669]">
                            Auto-Sync dari SIAPBOS
                          </div>
                        </td>
                      </tr>
                      <tr>
                        <td className="border border-slate-800 px-2 py-1.5 text-center font-mono">003</td>
                        <td className="border border-slate-800 px-2 py-1.5 font-semibold text-amber-800">
                          MASUK
                        </td>
                        <td className="border border-slate-800 px-2 py-1.5 font-mono tabular-nums">
                          421.2/118/DISDIK/2026
                          <div className="text-[9.5px] text-slate-500">21 Feb 2026</div>
                        </td>
                        <td className="border border-slate-800 px-2 py-1.5">Bidang Dikdas Dinas</td>
                        <td className="border border-slate-800 px-2 py-1.5">
                          Undangan Rapat Koordinasi Asesmen &amp; BOSP
                          <div className="text-[9.5px] text-slate-500">Disposisi: Kepala Sekolah</div>
                        </td>
                      </tr>
                      <tr>
                        <td className="border border-slate-800 px-2 py-1.5 text-center font-mono">004</td>
                        <td className="border border-slate-800 px-2 py-1.5 font-semibold text-[#1D4ED8]">
                          KELUAR
                        </td>
                        <td className="border border-slate-800 px-2 py-1.5 font-mono tabular-nums">
                          421.2/004/SEK/III/2026
                          <div className="text-[9.5px] text-slate-500">03 Mar 2026</div>
                        </td>
                        <td className="border border-slate-800 px-2 py-1.5">Orang Tua / Wali Siswa</td>
                        <td className="border border-slate-800 px-2 py-1.5">
                          Surat Keterangan Aktif Sekolah (Template Cepat)
                          <div className="text-[9.5px] text-slate-500">Input Ruang Operator</div>
                        </td>
                      </tr>
                    </tbody>
                  </table>

                  <div className="grid grid-cols-2 gap-8 pt-4 text-center text-[11px] font-sans">
                    <div>
                      <p>Mengetahui,</p>
                      <p>Kepala Sekolah</p>
                      <div className="h-9" />
                      <p className="font-bold underline">[Nama &amp; NIP Kepala Sekolah]</p>
                    </div>
                    <div>
                      <p>Operator Administrasi Sekolah,</p>
                      <p>&nbsp;</p>
                      <div className="h-9" />
                      <p className="font-bold underline">[Nama Operator Sekolah]</p>
                    </div>
                  </div>
                </div>

                {/* Lembar 2: Contoh Template Surat Keluar Otomatis */}
                <div className="a4-sheet paper-f4 max-w-[700px] mx-auto bg-white border border-slate-300 shadow-[0_12px_36px_-12px_rgba(11,25,44,0.16)] px-6 sm:px-10 py-8 sm:py-10 text-slate-900 font-serif text-[12px] sm:text-[13px] leading-relaxed space-y-5">
                  <div className="border-b-[3px] border-double border-slate-900 pb-3 text-center space-y-0.5">
                    <p className="text-[11px] font-bold uppercase tracking-wide">
                      PEMERINTAH KABUPATEN · DINAS PENDIDIKAN SETEMPAT
                    </p>
                    <p className="text-sm sm:text-base font-bold uppercase text-[#0B192C]">
                      [NAMA SATUAN PENDIDIKAN SESUAI NPSN]
                    </p>
                    <p className="text-[10px] text-slate-600 font-sans">
                      Alamat Lengkap Sekolah · Email Resmi · Terhubung Register Surat Keluar
                    </p>
                  </div>

                  <div className="text-center space-y-0.5">
                    <p className="font-bold uppercase underline text-sm">
                      SURAT KETERANGAN AKTIF SEKOLAH
                    </p>
                    <p className="font-mono text-xs">Nomor: 421.2/004/SEK/III/2026</p>
                  </div>

                  <div className="space-y-3 text-justify font-sans text-[11.5px]">
                    <p>
                      Yang bertanda tangan di bawah ini Kepala Sekolah menerangkan dengan
                      sesungguhnya bahwa:
                    </p>
                    <table className="w-full text-[11.5px]">
                      <tbody>
                        <tr>
                          <td className="py-1 w-40 font-semibold">Nama Peserta Didik</td>
                          <td className="py-1 w-4">:</td>
                          <td className="py-1">[Terisi Otomatis dari Form Template Cepat]</td>
                        </tr>
                        <tr>
                          <td className="py-1 font-semibold">NISN / Kelas</td>
                          <td className="py-1">:</td>
                          <td className="py-1 font-mono">0098765432 / Kelas VIII-A</td>
                        </tr>
                        <tr>
                          <td className="py-1 font-semibold">Status Keaktifan</td>
                          <td className="py-1">:</td>
                          <td className="py-1">Terdaftar aktif mengikuti pembelajaran TA 2025/2026</td>
                        </tr>
                      </tbody>
                    </table>
                    <p>
                      Nomor surat di atas otomatis tercatat ke dalam <strong>Buku Agenda Surat
                      Keluar</strong> pada database cloud sekolah sehingga tidak pernah terjadi
                      duplikasi nomor antara Operator dan Bendahara SIAPBOS.
                    </p>
                  </div>

                  <div className="flex justify-end pt-4 text-[11px] font-sans">
                    <div className="w-60 text-center">
                      <p>Ditetapkan di [Kota/Kabupaten], 03 Maret 2026</p>
                      <p className="font-semibold">Kepala Sekolah,</p>
                      <div className="h-10" />
                      <p className="font-bold underline">[Nama Kepala Sekolah]</p>
                      <p>NIP. [NIP Kepala Sekolah]</p>
                    </div>
                  </div>
                </div>
              </>
            )}

            {/* ==================== KSP & JADWAL MENGAJAR ==================== */}
            {activeSample === 'ksp' && (
              <div className="a4-sheet paper-f4 max-w-[700px] mx-auto bg-white border border-slate-300 shadow-[0_12px_36px_-12px_rgba(11,25,44,0.16)] px-6 sm:px-10 py-8 sm:py-10 text-slate-900 font-serif text-[12px] sm:text-[13px] leading-relaxed space-y-5">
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
              </div>
            )}

            {activeSample === 'jadwal' && (
              <div className="a4-sheet paper-f4 max-w-[700px] mx-auto bg-white border border-slate-300 shadow-[0_12px_36px_-12px_rgba(11,25,44,0.16)] px-6 sm:px-10 py-8 sm:py-10 text-slate-900 font-serif text-[12px] sm:text-[13px] leading-relaxed space-y-5">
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
            Sampel di atas dapat langsung diunduh PDF atau dicetak tanpa perlu mendaftar.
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
              <span>Buka Aplikasi SIPADU</span>
              <ArrowRight className="w-3.5 h-3.5 shrink-0" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
