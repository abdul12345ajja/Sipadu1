import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Award, CheckCircle2, Download, Loader2, Printer, ShieldAlert, ShieldCheck } from 'lucide-react';
import QRCode from 'qrcode';
import html2canvas from 'html2canvas-pro';
import { jsPDF } from 'jspdf';
import { TKA_LEVEL_CONFIG } from '../../shared/tkaQuestionBank.ts';
import type { TkaExamResultReport, TkaKategoriCapaian } from '../../server/tkaService.ts';

interface TkaCertificateShtkaProps {
  report: TkaExamResultReport;
}

function formatIndonesianDate(isoString: string): string {
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) {
    return '12 Desember 2026';
  }
  return d.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

function formatIndonesianTimeWib(isoString: string): string {
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return '-';
  return `${d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} WIB`;
}

function kategoriToneClass(kategori: TkaKategoriCapaian): string {
  switch (kategori) {
    case 'Mahir':
      return 'text-emerald-800 bg-emerald-50 border-emerald-300';
    case 'Cakap':
      return 'text-sky-900 bg-sky-50 border-sky-300';
    case 'Dasar':
      return 'text-amber-900 bg-amber-50 border-amber-300';
    default:
      return 'text-red-900 bg-red-50 border-red-300';
  }
}

export const TkaCertificateShtka: React.FC<TkaCertificateShtkaProps> = ({ report }) => {
  const sheetRef = useRef<HTMLDivElement | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [pdfError, setPdfError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(report.qrVerificationUrl, {
      width: 168,
      margin: 1,
      errorCorrectionLevel: 'M',
      color: {
        dark: '#0B192C',
        light: '#FFFFFF',
      },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl('');
      });
    return () => {
      active = false;
    };
  }, [report.qrVerificationUrl]);

  const handleDownloadPdf = useCallback(async () => {
    const element = sheetRef.current;
    if (!element || downloadingPdf) return;
    setDownloadingPdf(true);
    setPdfError(null);

    try {
      const canvas = await html2canvas(element, {
        scale: 2,
        useCORS: true,
        backgroundColor: '#ffffff',
        logging: false,
        windowWidth: 1200,
        onclone: (clonedDoc) => {
          const clonedSheet = clonedDoc.querySelector('[data-shtka-sheet="true"]') as HTMLElement | null;
          if (clonedSheet) {
            clonedSheet.style.width = '1122px';
            clonedSheet.style.minWidth = '1122px';
            clonedSheet.style.maxWidth = '1122px';
            clonedSheet.style.minHeight = '793px';
          }
        },
      });

      const imgData = canvas.toDataURL('image/png', 1.0);
      const pdf = new jsPDF({
        orientation: 'landscape',
        unit: 'mm',
        format: 'a4',
      });

      const pageWidth = pdf.internal.pageSize.getWidth(); // 297mm
      const pageHeight = pdf.internal.pageSize.getHeight(); // 210mm
      const margin = 4;
      const availWidth = pageWidth - margin * 2;
      const availHeight = pageHeight - margin * 2;

      const ratio = Math.min(availWidth / canvas.width, availHeight / canvas.height);
      const renderW = canvas.width * ratio;
      const renderH = canvas.height * ratio;
      const offsetX = (pageWidth - renderW) / 2;
      const offsetY = (pageHeight - renderH) / 2;

      pdf.addImage(imgData, 'PNG', offsetX, offsetY, renderW, renderH, undefined, 'FAST');

      const safeNama = report.namaMurid
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '') || 'peserta';
      pdf.save(`${report.nomorSertifikat}-${safeNama}.pdf`);
    } catch {
      setPdfError(
        'Gagal menyusun berkas PDF otomatis di browser. Gunakan tombol Cetak Langsung (A4 Landscape) sebagai alternatif.'
      );
    } finally {
      setDownloadingPdf(false);
    }
  }, [downloadingPdf, report.namaMurid, report.nomorSertifikat]);

  const handlePrintLandscape = useCallback(() => {
    window.print();
  }, []);

  const tanggalUjian = formatIndonesianDate(report.finishedAt);
  const waktuSelesai = formatIndonesianTimeWib(report.finishedAt);
  const isCleanIntegrity =
    report.violationCount === 0 && !report.terminatedByViolation && !report.terminatedByExaminer;

  return (
    <section
      id="sertifikat-shtka"
      className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-6 space-y-5"
    >
      {/* Toolbar Unduh / Cetak SHTKA (Disembunyikan saat cetak) */}
      <div className="no-print flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Award className="w-5 h-5 text-[#B48A1E]" />
            <h2 className="text-base sm:text-lg font-extrabold text-[#0B192C]">
              Sertifikat Hasil Simulasi TKA (SHTKA) Otomatis
            </h2>
          </div>
          <p className="text-xs text-slate-600">
            Format resmi A4 Landscape berstandar Kemendikdasmen dilengkapi QR verifikasi dan skor
            Literasi, Numerasi, serta status integritas pengawasan.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => void handleDownloadPdf()}
            disabled={downloadingPdf}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0B192C] hover:bg-[#162D4D] text-white text-xs sm:text-sm font-bold transition-colors whitespace-nowrap disabled:opacity-60"
          >
            {downloadingPdf ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Menyusun PDF A4 Landscape...</span>
              </>
            ) : (
              <>
                <Download className="w-4 h-4 text-[#D4AF37]" />
                <span>Unduh / Cetak Sertifikat Hasil TKA (PDF)</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handlePrintLandscape}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-[#0B192C] whitespace-nowrap"
          >
            <Printer className="w-4 h-4" />
            <span>Cetak A4 Landscape</span>
          </button>
        </div>
      </div>

      {pdfError && (
        <div
          role="alert"
          className="no-print rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-950"
        >
          {pdfError}
        </div>
      )}

      {/* A4 Landscape Certificate Frame */}
      <div className="overflow-x-auto pb-2">
        <div
          ref={sheetRef}
          data-shtka-sheet="true"
          className="shtka-a4-sheet mx-auto w-[1060px] bg-white text-[#0B192C] border-2 border-[#0B192C] p-3 relative"
        >
          {/* Inner Double Ornamental Border */}
          <div className="border-[3px] border-[#D4AF37] p-1">
            <div className="border border-[#0B192C]/40 px-8 py-6 bg-white relative overflow-hidden">
              {/* Subtle Corner Ornamental Accents */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-0 left-0 w-16 h-16 border-t-4 border-l-4 border-[#0B192C]"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-0 right-0 w-16 h-16 border-t-4 border-r-4 border-[#0B192C]"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute bottom-0 left-0 w-16 h-16 border-b-4 border-l-4 border-[#0B192C]"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute bottom-0 right-0 w-16 h-16 border-b-4 border-r-4 border-[#0B192C]"
              />

              {/* KOP SERTIFIKAT */}
              <header className="flex items-center justify-between gap-6 border-b-2 border-[#0B192C] pb-4">
                <div className="flex items-center gap-4">
                  {/* Academic Emblem SVG */}
                  <svg
                    viewBox="0 0 64 64"
                    className="w-14 h-14 shrink-0"
                    aria-hidden="true"
                  >
                    <circle cx="32" cy="32" r="30" fill="#0B192C" stroke="#D4AF37" strokeWidth="2.5" />
                    <path
                      d="M32 14 L46 21 L46 34 C46 43 39.5 49.5 32 52 C24.5 49.5 18 43 18 34 L18 21 Z"
                      fill="#162D4D"
                      stroke="#D4AF37"
                      strokeWidth="1.8"
                    />
                    <path
                      d="M23 28 L32 23 L41 28 L32 33 Z"
                      fill="#D4AF37"
                    />
                    <path
                      d="M26 32.5 V38.5 C26 40.2 28.7 41.5 32 41.5 C35.3 41.5 38 40.2 38 38.5 V32.5"
                      fill="none"
                      stroke="#FFFFFF"
                      strokeWidth="1.8"
                    />
                  </svg>

                  <div className="space-y-0.5">
                    <p className="text-[11px] font-bold tracking-[0.14em] text-[#8B6914] uppercase">
                      Evaluasi Kompetensi Akademik Terstandar Kemendikdasmen
                    </p>
                    <h3 className="text-[18px] font-extrabold tracking-tight text-[#0B192C] leading-snug">
                      SERTIFIKAT HASIL TES KEMAMPUAN AKADEMIK (SIMULASI) — SIPADU.MY.ID
                    </h3>
                    <p className="text-xs text-slate-600">
                      Sistem Simulasi Evaluasi TKA Bahasa Indonesia (Literasi) &amp; TKA Matematika (Numerasi) Berbasis Stimulus HOTS Adaptif
                    </p>
                  </div>
                </div>

                <div className="text-right shrink-0 border-l border-slate-300 pl-5">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                    Nomor Sertifikat
                  </p>
                  <p className="text-sm font-mono font-extrabold text-[#0B192C] tabular-nums">
                    {report.nomorSertifikat}
                  </p>
                  <p className="text-[11px] font-mono text-slate-600 tabular-nums mt-0.5">
                    Ruang: {report.roomCode}
                  </p>
                </div>
              </header>

              {/* IDENTITAS PESERTA */}
              <div className="grid grid-cols-12 gap-6 py-4 items-center border-b border-slate-200">
                <div className="col-span-7 space-y-2">
                  <p className="text-xs font-medium text-slate-600">
                    Sertifikat ini menerangkan bahwa peserta didik berikut telah mengikuti dan menyelesaikan Evaluasi Simulasi Tes Kemampuan Akademik (TKA):
                  </p>
                  <div className="grid grid-cols-12 gap-y-1.5 text-xs pt-1">
                    <span className="col-span-4 text-slate-500 font-medium">Nama Lengkap</span>
                    <span className="col-span-8 font-extrabold text-base text-[#0B192C]">
                      : {report.namaMurid}
                    </span>

                    <span className="col-span-4 text-slate-500 font-medium">NISN / ID Peserta</span>
                    <span className="col-span-8 font-mono font-bold text-[#0B192C] tabular-nums">
                      : {report.nisn}
                    </span>

                    <span className="col-span-4 text-slate-500 font-medium">Asal Sekolah / Jenjang</span>
                    <span className="col-span-8 font-semibold text-slate-800">
                      : {report.asalSekolah} ({report.jenjang})
                    </span>

                    <span className="col-span-4 text-slate-500 font-medium">Tanggal Ujian</span>
                    <span className="col-span-8 font-semibold text-slate-800 tabular-nums">
                      : {tanggalUjian} · Pukul {waktuSelesai}
                    </span>
                  </div>
                </div>

                <div className="col-span-5 grid grid-cols-2 gap-3">
                  <div className="rounded-xl bg-[#0B192C] text-white p-3.5 text-center space-y-0.5">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-[#D4AF37]">
                      Skor Gabungan Adaptif
                    </p>
                    <p className="text-3xl font-mono font-extrabold tabular-nums">
                      {report.skorAkhir}
                    </p>
                    <p className="text-[11px] font-mono text-slate-300 tabular-nums">
                      dari 1000 ({report.skorPersenBerbobot}%)
                    </p>
                  </div>

                  <div className="rounded-xl bg-slate-50 border border-slate-300 p-3.5 text-center space-y-0.5">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                      Level Kognitif Puncak
                    </p>
                    <p className="text-2xl font-mono font-extrabold text-[#0B192C] tabular-nums">
                      Level {report.highestLevelReached}
                    </p>
                    <p className="text-[11px] font-semibold text-[#0284C7]">
                      {TKA_LEVEL_CONFIG[report.highestLevelReached].cognitiveRange}
                    </p>
                  </div>
                </div>
              </div>

              {/* TABEL NILAI RESMI */}
              <div className="py-4 space-y-2">
                <p className="text-xs font-extrabold uppercase tracking-wider text-[#0B192C]">
                  Rekapitulasi Capaian Kompetensi &amp; Integritas Ujian
                </p>
                <table className="w-full border-collapse border border-[#0B192C] text-xs">
                  <thead>
                    <tr className="bg-[#0B192C] text-white">
                      <th className="border border-[#0B192C] px-3 py-2 text-left font-bold">
                        Komponen Penilaian TKA
                      </th>
                      <th className="border border-[#0B192C] px-3 py-2 text-center font-bold w-32">
                        Skor / Capaian
                      </th>
                      <th className="border border-[#0B192C] px-3 py-2 text-center font-bold w-44">
                        Kategori Capaian
                      </th>
                      <th className="border border-[#0B192C] px-3 py-2 text-left font-bold">
                        Keterangan Evaluasi Adaptif
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td className="border border-slate-300 px-3 py-2.5 font-bold text-[#0B192C]">
                        1. Nilai TKA Bahasa Indonesia (Literasi)
                      </td>
                      <td className="border border-slate-300 px-3 py-2.5 text-center font-mono text-sm font-extrabold text-[#0B192C] tabular-nums">
                        {report.nilaiLiterasiSkala100} / 100
                      </td>
                      <td className="border border-slate-300 px-3 py-2.5 text-center">
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded border text-[11px] font-bold ${kategoriToneClass(
                            report.kategoriLiterasi
                          )}`}
                        >
                          {report.kategoriLiterasi}
                        </span>
                      </td>
                      <td className="border border-slate-300 px-3 py-2.5 text-slate-700 tabular-nums">
                        Menjawab benar {report.literasi.correctCount} dari{' '}
                        {report.literasi.totalQuestions} soal stimulus bacaan &amp; inferensi ({report.literasi.weightedPoints}/{report.literasi.maxWeightedPoints} poin bobot).
                      </td>
                    </tr>

                    <tr className="bg-slate-50/70">
                      <td className="border border-slate-300 px-3 py-2.5 font-bold text-[#0B192C]">
                        2. Nilai TKA Matematika (Numerasi)
                      </td>
                      <td className="border border-slate-300 px-3 py-2.5 text-center font-mono text-sm font-extrabold text-[#0B192C] tabular-nums">
                        {report.nilaiNumerasiSkala100} / 100
                      </td>
                      <td className="border border-slate-300 px-3 py-2.5 text-center">
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded border text-[11px] font-bold ${kategoriToneClass(
                            report.kategoriNumerasi
                          )}`}
                        >
                          {report.kategoriNumerasi}
                        </span>
                      </td>
                      <td className="border border-slate-300 px-3 py-2.5 text-slate-700 tabular-nums">
                        Menjawab benar {report.numerasi.correctCount} dari{' '}
                        {report.numerasi.totalQuestions} soal data tabel/grafik &amp; aljabar terapan ({report.numerasi.weightedPoints}/{report.numerasi.maxWeightedPoints} poin bobot).
                      </td>
                    </tr>

                    <tr>
                      <td className="border border-slate-300 px-3 py-2.5 font-bold text-[#0B192C]">
                        3. Skor Gabungan Adaptif &amp; Level Tertinggi
                      </td>
                      <td className="border border-slate-300 px-3 py-2.5 text-center font-mono text-sm font-extrabold text-[#0B192C] tabular-nums">
                        {report.skorAkhir} / 1000
                      </td>
                      <td className="border border-slate-300 px-3 py-2.5 text-center font-bold text-[#0284C7]">
                        Level {report.highestLevelReached} ({TKA_LEVEL_CONFIG[report.highestLevelReached].cognitiveRange})
                      </td>
                      <td className="border border-slate-300 px-3 py-2.5 text-slate-700">
                        Predikat Akhir: <strong className="text-[#0B192C]">{report.predikat}</strong> · Total benar {report.correctCount}/{report.totalQuestions} soal.
                      </td>
                    </tr>

                    <tr className="bg-slate-50/70">
                      <td className="border border-slate-300 px-3 py-2.5 font-bold text-[#0B192C]">
                        4. Status Integritas Ujian (Proctoring)
                      </td>
                      <td className="border border-slate-300 px-3 py-2.5 text-center font-mono font-bold tabular-nums">
                        {report.violationCount} / 3 Insiden
                      </td>
                      <td className="border border-slate-300 px-3 py-2.5 text-center">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded border text-[11px] font-bold ${
                            isCleanIntegrity
                              ? 'text-emerald-800 bg-emerald-50 border-emerald-300'
                              : 'text-red-900 bg-red-50 border-red-300'
                          }`}
                        >
                          {isCleanIntegrity ? (
                            <CheckCircle2 className="w-3 h-3" />
                          ) : (
                            <ShieldAlert className="w-3 h-3" />
                          )}
                          <span>{report.statusIntegritas}</span>
                        </span>
                      </td>
                      <td className="border border-slate-300 px-3 py-2.5 text-slate-700">
                        {isCleanIntegrity
                          ? 'Peserta menyelesaikan ujian dalam mode Layar Penuh tanpa pelanggaran pengawasan.'
                          : report.terminationReason ||
                            'Tercatat aktivitas pelanggaran pengawasan selama sesi ujian berlangsung.'}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* FOOTER QR CODE & PENGESAHAN */}
              <footer className="pt-3 border-t border-slate-200 flex items-center justify-between gap-6">
                <div className="flex items-center gap-3.5">
                  <div className="w-20 h-20 border border-slate-300 rounded-lg p-1 bg-white flex items-center justify-center shrink-0">
                    {qrDataUrl ? (
                      <img
                        src={qrDataUrl}
                        alt={`QR Verifikasi ${report.nomorSertifikat}`}
                        className="w-full h-full object-contain"
                      />
                    ) : (
                      <span className="text-[10px] font-mono text-slate-400">QR SHTKA</span>
                    )}
                  </div>
                  <div className="space-y-1 text-[11px] text-slate-600 max-w-md">
                    <p className="font-bold text-[#0B192C] flex items-center gap-1.5">
                      <ShieldCheck className="w-3.5 h-3.5 text-[#059669]" />
                      <span>Verifikasi Keaslian Sertifikat Digital</span>
                    </p>
                    <p>
                      Pindai QR Code di samping atau kunjungi <strong>sipadu.my.id/tka</strong> dengan mencantumkan Nomor Sertifikat{' '}
                      <span className="font-mono font-bold text-[#0B192C]">{report.nomorSertifikat}</span> dan ID Sesi{' '}
                      <span className="font-mono font-bold text-[#0B192C]">{report.sessionId}</span>.
                    </p>
                  </div>
                </div>

                <div className="text-right space-y-1 shrink-0">
                  <p className="text-[11px] text-slate-600">
                    Diterbitkan otomatis pada {tanggalUjian}
                  </p>
                  <p className="text-xs font-extrabold text-[#0B192C] pt-4">
                    Tim Evaluasi Akademik SIPADU.MY.ID
                  </p>
                  <p className="text-[10px] font-mono text-slate-500">
                    Dokumen Elektronik Sah · Tanpa Tanda Tangan Basah
                  </p>
                </div>
              </footer>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
