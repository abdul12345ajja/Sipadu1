import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Download,
  Layers,
  Printer,
  RefreshCw,
  SlidersHorizontal,
} from 'lucide-react';
import { useSchoolContext } from '../context/SchoolContext.tsx';
import { buildEkstrakurikulerOutput } from '../data/kokurikulerEkskulBuilder.ts';
import type { EkstrakurikulerInput } from '../types/perangkatAjar.ts';
import {
  INITIAL_EKSTRAKURIKULER_INPUT,
  JENIS_EKSTRAKURIKULER_OPTIONS,
  validateEkstrakurikulerInput,
} from '../utils/curriculum.ts';
import { downloadSchoolDocumentPdf, printSchoolDocument } from '../utils/schoolExport.ts';
import {
  isMadrasahJenjang,
  supportsWakasek,
  TAHUN_PELAJARAN_OPTIONS,
} from '../utils/schoolGovernance.ts';
import { EKSTRAKURIKULER_TABS, EkstrakurikulerView } from './ekstrakurikuler/EkstrakurikulerView.tsx';

export const EkstrakurikulerWorkspace: React.FC<{ onNotice?: (msg: string | null) => void }> = ({
  onNotice,
}) => {
  const {
    schoolSettings,
    masterTeachers,
    masterStudents,
    teacherRoleInput,
    paperSize,
    updatePaperSize,
    activeContext,
  } = useSchoolContext();

  const [input, setInput] = useState<EkstrakurikulerInput>(() => {
    const jenjang = activeContext.jenjang;
    const wakaKesiswaanTeacher = masterTeachers.find((t) =>
      /kesiswaan/i.test(t.tugasTambahan ?? '')
    );
    const pembinaTeacher =
      masterTeachers.find((t) => /pembina|ekstra/i.test(t.tugasTambahan ?? '')) ??
      masterTeachers[0];
    return {
      ...INITIAL_EKSTRAKURIKULER_INPUT,
      jenisEkstrakurikuler: JENIS_EKSTRAKURIKULER_OPTIONS[0],
      namaEkstrakurikuler: 'Gerakan Pramuka Gugus Depan',
      namaPembina: teacherRoleInput.namaGuru.trim() || pembinaTeacher?.namaGuru || 'Pembina Ekstrakurikuler',
      nipPembina: teacherRoleInput.nikNip.trim() || pembinaTeacher?.nikNip || '',
      namaWakaKesiswaan: supportsWakasek(jenjang)
        ? wakaKesiswaanTeacher?.namaGuru || 'Waka Bidang Kesiswaan'
        : '',
      nipWakaKesiswaan: supportsWakasek(jenjang) ? wakaKesiswaanTeacher?.nikNip || '' : '',
      namaKepalaSekolah: schoolSettings.namaKepalaSekolah,
      nipKepalaSekolah: schoolSettings.nipKepalaSekolah,
      satuanPendidikan: schoolSettings.namaSekolah || 'Satuan Pendidikan',
      tahunAjaran: schoolSettings.tahunAjaran || '2025/2026',
      jenjang,
      kotaPembuatan: schoolSettings.kotaTempatCetak,
      tanggalPembuatan: schoolSettings.tanggalCetak,
      targetPeserta:
        jenjang === 'SD' || jenjang === 'MI'
          ? 'Peserta Didik Kelas IV, V, dan VI'
          : jenjang === 'SMP' || jenjang === 'MTs'
            ? 'Peserta Didik Kelas VII, VIII, dan IX'
            : 'Peserta Didik Kelas X, XI, dan XII',
      estimasiAnggota: Math.max(20, masterStudents.length || 36),
      daftarSiswa: masterStudents.map((s, idx) => ({
        no: idx + 1,
        nisn: s.nisn,
        namaSiswa: s.namaSiswa,
        jenisKelamin: s.jenisKelamin,
      })),
    };
  });

  const [activeTab, setActiveTab] = useState<number>(0);
  const [showAllSheets, setShowAllSheets] = useState<boolean>(false);
  const [showEditor, setShowEditor] = useState<boolean>(true);
  const [downloadingPdf, setDownloadingPdf] = useState<boolean>(false);
  const [validationMsg, setValidationMsg] = useState<string | null>(null);

  const printContainerRef = useRef<HTMLDivElement | null>(null);
  const sheetContainerRef = useRef<HTMLDivElement | null>(null);

  // Sync with SchoolContext whenever master data changes
  useEffect(() => {
    setInput((prev) => {
      const hasWakasek = supportsWakasek(schoolSettings.jenjang);
      return {
        ...prev,
        satuanPendidikan: schoolSettings.namaSekolah || prev.satuanPendidikan,
        jenjang: schoolSettings.jenjang,
        tahunAjaran: schoolSettings.tahunAjaran || prev.tahunAjaran,
        namaKepalaSekolah: schoolSettings.namaKepalaSekolah,
        nipKepalaSekolah: schoolSettings.nipKepalaSekolah,
        kotaPembuatan: schoolSettings.kotaTempatCetak,
        tanggalPembuatan: schoolSettings.tanggalCetak,
        namaWakaKesiswaan: hasWakasek ? prev.namaWakaKesiswaan : '',
        nipWakaKesiswaan: hasWakasek ? prev.nipWakaKesiswaan : '',
        daftarSiswa: masterStudents.map((s, idx) => ({
          no: idx + 1,
          nisn: s.nisn,
          namaSiswa: s.namaSiswa,
          jenisKelamin: s.jenisKelamin,
        })),
      };
    });
  }, [
    schoolSettings.namaSekolah,
    schoolSettings.jenjang,
    schoolSettings.tahunAjaran,
    schoolSettings.namaKepalaSekolah,
    schoolSettings.nipKepalaSekolah,
    schoolSettings.kotaTempatCetak,
    schoolSettings.tanggalCetak,
    masterStudents,
  ]);

  const isMadrasah = isMadrasahJenjang(input.jenjang);
  const hasWakasek = supportsWakasek(input.jenjang);
  const tahunOptions = useMemo(() => {
    const base = [...TAHUN_PELAJARAN_OPTIONS] as string[];
    if (input.tahunAjaran && !base.includes(input.tahunAjaran)) {
      base.unshift(input.tahunAjaran);
    }
    return base;
  }, [input.tahunAjaran]);

  const output = useMemo(() => buildEkstrakurikulerOutput(input), [input]);

  const handleSyncFromMaster = () => {
    const wakaKesiswaanTeacher = masterTeachers.find((t) =>
      /kesiswaan/i.test(t.tugasTambahan ?? '')
    );
    const pembinaTeacher =
      masterTeachers.find((t) => /pembina|ekstra/i.test(t.tugasTambahan ?? '')) ??
      masterTeachers[0];
    setInput((prev) => ({
      ...prev,
      satuanPendidikan: schoolSettings.namaSekolah || prev.satuanPendidikan,
      jenjang: schoolSettings.jenjang,
      tahunAjaran: schoolSettings.tahunAjaran,
      namaKepalaSekolah: schoolSettings.namaKepalaSekolah,
      nipKepalaSekolah: schoolSettings.nipKepalaSekolah,
      kotaPembuatan: schoolSettings.kotaTempatCetak,
      tanggalPembuatan: schoolSettings.tanggalCetak,
      namaPembina:
        teacherRoleInput.namaGuru.trim() || pembinaTeacher?.namaGuru || prev.namaPembina,
      nipPembina: teacherRoleInput.nikNip.trim() || pembinaTeacher?.nikNip || prev.nipPembina,
      namaWakaKesiswaan: supportsWakasek(schoolSettings.jenjang)
        ? wakaKesiswaanTeacher?.namaGuru || prev.namaWakaKesiswaan || 'Waka Bidang Kesiswaan'
        : '',
      nipWakaKesiswaan: supportsWakasek(schoolSettings.jenjang)
        ? wakaKesiswaanTeacher?.nikNip || prev.nipWakaKesiswaan
        : '',
      daftarSiswa: masterStudents.map((s, idx) => ({
        no: idx + 1,
        nisn: s.nisn,
        namaSiswa: s.namaSiswa,
        jenisKelamin: s.jenisKelamin,
      })),
    }));
    onNotice?.(
      'Data master sekolah, pembina, dan daftar hadir anggota berhasil disinkronkan ke Program Ekstrakurikuler.'
    );
  };

  const handleValidateAndApply = () => {
    const res = validateEkstrakurikulerInput(input);
    if (!res.valid) {
      const firstErr = Object.values(res.errors)[0] ?? 'Periksa kembali isian Program Ekstrakurikuler.';
      setValidationMsg(firstErr);
      return;
    }
    setValidationMsg(null);
    onNotice?.(
      `Program Tahunan Ekstrakurikuler ${input.namaEkstrakurikuler} siap dicetak (${paperSize}).`
    );
  };

  const handlePrint = () => {
    const res = validateEkstrakurikulerInput(input);
    if (!res.valid) {
      const firstErr = Object.values(res.errors)[0] ?? 'Lengkapi data wajib terlebih dahulu.';
      setValidationMsg(firstErr);
      return;
    }
    setValidationMsg(null);
    printSchoolDocument(
      printContainerRef.current,
      `Program_Ekstrakurikuler_${input.namaEkstrakurikuler.slice(0, 30)}`,
      paperSize,
      onNotice
    );
  };

  const handleDownloadPdf = async () => {
    const res = validateEkstrakurikulerInput(input);
    if (!res.valid) {
      const firstErr = Object.values(res.errors)[0] ?? 'Lengkapi data wajib terlebih dahulu.';
      setValidationMsg(firstErr);
      return;
    }
    if (!sheetContainerRef.current) return;
    setValidationMsg(null);
    setDownloadingPdf(true);
    try {
      await downloadSchoolDocumentPdf(
        sheetContainerRef.current,
        `Program_Ekstrakurikuler_${input.namaEkstrakurikuler}`,
        paperSize
      );
      onNotice?.(`PDF 300 DPI Program Ekstrakurikuler (${paperSize}) berhasil diunduh.`);
    } finally {
      setDownloadingPdf(false);
    }
  };

  return (
    <section className="space-y-5">
      {/* Top Action Bar */}
      <div className="no-print bg-white border border-slate-200 rounded-xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-[#0F294A] text-amber-300 text-[11px] font-bold">
              <Award className="w-3.5 h-3.5" />
              <span>ADMINISTRASI EKSTRAKURIKULER · 6 LEMBAR LENGKAP</span>
            </span>
            {!hasWakasek && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-semibold">
                <CheckCircle2 className="w-3 h-3" />
                <span>Pengesahan Langsung {isMadrasah ? 'Kepala Madrasah' : 'Kepala Sekolah'} ({input.jenjang})</span>
              </span>
            )}
          </div>
          <h1 className="text-base sm:text-lg font-bold text-[#0F294A] truncate">
            Program Kerja Tahunan, Silabus, Matriks 12 Bulan, RAB &amp; Lampiran Ekstrakurikuler
          </h1>
          <p className="text-xs text-slate-600">
            Sinkron dengan {input.satuanPendidikan || 'Satuan Pendidikan'} · Daftar hadir otomatis ({masterStudents.length} siswa).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div
            role="group"
            aria-label="Pilih ukuran kertas Ekstrakurikuler"
            className="inline-flex items-center rounded-lg border border-slate-300 bg-slate-100 p-0.5 text-[11px] font-semibold"
          >
            <button
              type="button"
              onClick={() => updatePaperSize('F4')}
              className={`px-2.5 py-1.5 rounded-md transition-colors ${
                paperSize === 'F4' ? 'bg-[#0F294A] text-white' : 'text-slate-700 hover:text-[#0F294A]'
              }`}
            >
              F4 (215×330)
            </button>
            <button
              type="button"
              onClick={() => updatePaperSize('A4')}
              className={`px-2.5 py-1.5 rounded-md transition-colors ${
                paperSize === 'A4' ? 'bg-[#0F294A] text-white' : 'text-slate-700 hover:text-[#0F294A]'
              }`}
            >
              A4 (210×297)
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowEditor((prev) => !prev)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#0F294A] bg-slate-100 hover:bg-slate-200 rounded-lg"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>{showEditor ? 'Tutup Form' : 'Edit Program'}</span>
          </button>

          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#0F294A] bg-white border border-slate-300 hover:bg-slate-50 rounded-lg"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Cetak {paperSize}</span>
          </button>

          <button
            type="button"
            onClick={() => void handleDownloadPdf()}
            disabled={downloadingPdf}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#0F294A] hover:bg-[#173B69] rounded-lg disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{downloadingPdf ? 'Membuat PDF...' : 'Download PDF 300 DPI'}</span>
          </button>
        </div>
      </div>

      {/* Form Pengaturan Ekstrakurikuler */}
      {showEditor && (
        <div className="no-print bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200">
            <div>
              <h2 className="text-sm font-bold text-[#0F294A]">
                Konfigurasi Program Tahunan Ekstrakurikuler
              </h2>
              <p className="text-[11px] text-slate-500">
                Sesuaikan bidang ekstrakurikuler, pembina, jadwal latihan, dan estimasi anggota.
              </p>
            </div>
            <button
              type="button"
              onClick={handleSyncFromMaster}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0F294A] bg-amber-50 border border-amber-300 hover:bg-amber-100 rounded-lg"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Sinkronkan Master Sekolah</span>
            </button>
          </div>

          {validationMsg && (
            <div className="bg-red-50 border border-red-200 text-red-800 rounded-lg px-3 py-2 text-xs font-semibold">
              {validationMsg}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3.5 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Bidang Ekstrakurikuler
              </label>
              <select
                value={input.jenisEkstrakurikuler}
                onChange={(e) => {
                  const val = e.target.value;
                  setInput((p) => ({
                    ...p,
                    jenisEkstrakurikuler: val,
                    namaEkstrakurikuler:
                      val === 'Lainnya (Ketik Manual...)' ? p.namaEkstrakurikuler : val,
                  }));
                }}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
              >
                {JENIS_EKSTRAKURIKULER_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Nama Ekstrakurikuler <span className="text-red-600">*</span>
              </label>
              <input
                type="text"
                value={input.namaEkstrakurikuler}
                onChange={(e) => setInput((p) => ({ ...p, namaEkstrakurikuler: e.target.value }))}
                placeholder="Contoh: Gerakan Pramuka Gugus Depan"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Tahun Pelajaran <span className="text-red-600">*</span>
              </label>
              <select
                value={input.tahunAjaran}
                onChange={(e) => setInput((p) => ({ ...p, tahunAjaran: e.target.value }))}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
              >
                {tahunOptions.map((ta) => (
                  <option key={ta} value={ta}>
                    {ta}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Estimasi Anggota</label>
              <input
                type="number"
                min={5}
                max={300}
                value={input.estimasiAnggota}
                onChange={(e) =>
                  setInput((p) => ({
                    ...p,
                    estimasiAnggota: Math.max(5, Math.min(300, Number(e.target.value) || 30)),
                  }))
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Nama Pembina <span className="text-red-600">*</span>
              </label>
              <input
                type="text"
                value={input.namaPembina}
                onChange={(e) => setInput((p) => ({ ...p, namaPembina: e.target.value }))}
                placeholder="Nama lengkap + gelar"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">NIP / NIY Pembina</label>
              <input
                type="text"
                value={input.nipPembina ?? ''}
                onChange={(e) => setInput((p) => ({ ...p, nipPembina: e.target.value }))}
                placeholder="Opsional"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
            </div>

            {hasWakasek && (
              <>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Nama {isMadrasah ? 'Waka Kesiswaan' : 'Wakasek Kesiswaan'}{' '}
                    <span className="text-red-600">*</span>
                  </label>
                  <input
                    type="text"
                    value={input.namaWakaKesiswaan}
                    onChange={(e) => setInput((p) => ({ ...p, namaWakaKesiswaan: e.target.value }))}
                    placeholder="Nama lengkap + gelar"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    NIP {isMadrasah ? 'Waka Kesiswaan' : 'Wakasek Kesiswaan'}
                  </label>
                  <input
                    type="text"
                    value={input.nipWakaKesiswaan ?? ''}
                    onChange={(e) => setInput((p) => ({ ...p, nipWakaKesiswaan: e.target.value }))}
                    placeholder="Opsional"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
              </>
            )}

            <div className="md:col-span-2">
              <label className="block font-semibold text-slate-700 mb-1">Jadwal Latihan Rutin</label>
              <input
                type="text"
                value={input.jadwalLatihan}
                onChange={(e) => setInput((p) => ({ ...p, jadwalLatihan: e.target.value }))}
                placeholder="Contoh: Setiap Hari Jumat, Pukul 14.30 – 16.30 WIB"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block font-semibold text-slate-700 mb-1">Target Peserta</label>
              <input
                type="text"
                value={input.targetPeserta}
                onChange={(e) => setInput((p) => ({ ...p, targetPeserta: e.target.value }))}
                placeholder="Contoh: Peserta Didik Kelas IV, V, dan VI"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleValidateAndApply}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Validasi &amp; Terapkan ke Dokumen</span>
            </button>
          </div>
        </div>
      )}

      {/* Tab Switcher */}
      <div className="no-print flex flex-wrap items-center gap-2 bg-white border border-slate-200 rounded-xl p-2.5">
        {EKSTRAKURIKULER_TABS.map((tab) => {
          const active = !showAllSheets && activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setShowAllSheets(false);
                setActiveTab(tab.id);
              }}
              className={`px-3 py-2 rounded-lg text-xs font-semibold transition-colors ${
                active
                  ? 'bg-[#0F294A] text-white'
                  : 'text-slate-700 hover:bg-slate-100 hover:text-[#0F294A]'
              }`}
            >
              {tab.shortLabel}
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => setShowAllSheets((prev) => !prev)}
          className={`ml-auto inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold border transition-colors ${
            showAllSheets
              ? 'bg-amber-500 text-[#0F294A] border-amber-500'
              : 'bg-amber-50 text-[#0F294A] border-amber-300 hover:bg-amber-100'
          }`}
        >
          <Layers className="w-3.5 h-3.5" />
          <span>{showAllSheets ? 'Menampilkan Semua 6 Lembar' : 'Tampilkan Semua Lembar'}</span>
        </button>
      </div>

      {/* Printable Preview Container */}
      <div ref={printContainerRef} id="printable-area" className="print-container">
        <div ref={sheetContainerRef}>
          <EkstrakurikulerView
            input={input}
            output={output}
            activeTab={activeTab}
            forceShowAll={showAllSheets}
            paperSize={paperSize}
          />
        </div>
      </div>
    </section>
  );
};
