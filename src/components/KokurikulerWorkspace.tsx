import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpenCheck,
  Compass,
  Download,
  Layers,
  Printer,
  RefreshCw,
  SlidersHorizontal,
} from 'lucide-react';
import { useSchoolContext } from '../context/SchoolContext.tsx';
import { buildKokurikulerOutput } from '../data/kokurikulerEkskulBuilder.ts';
import type { KokurikulerInput, Semester } from '../types/perangkatAjar.ts';
import {
  getFaseOptionsByJenjang,
  INITIAL_KOKURIKULER_INPUT,
  resolveFaseDanKelas,
  TEMA_PROJEK_P5_OPTIONS,
  validateKokurikulerInput,
} from '../utils/curriculum.ts';
import { downloadSchoolDocumentPdf, printSchoolDocument } from '../utils/schoolExport.ts';
import {
  isMadrasahJenjang,
  SEMESTER_DROPDOWN_OPTIONS,
  TAHUN_PELAJARAN_OPTIONS,
} from '../utils/schoolGovernance.ts';
import { KOKURIKULER_TABS, KokurikulerView } from './kokurikuler/KokurikulerView.tsx';

export const KokurikulerWorkspace: React.FC<{ onNotice?: (msg: string | null) => void }> = ({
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

  const [input, setInput] = useState<KokurikulerInput>(() => {
    const jenjang = activeContext.jenjang;
    const { fase, kelas } = resolveFaseDanKelas(
      jenjang,
      teacherRoleInput.fase,
      teacherRoleInput.kelas
    );
    const defaultKoordinator =
      teacherRoleInput.namaGuru.trim() ||
      masterTeachers[0]?.namaGuru ||
      'Koordinator Projek Kokurikuler';
    return {
      ...INITIAL_KOKURIKULER_INPUT,
      namaKoordinator: defaultKoordinator,
      nipKoordinator: teacherRoleInput.nikNip || masterTeachers[0]?.nikNip || '',
      timFasilitator: 'Tim Guru Lintas Mata Pelajaran & Wali Kelas',
      namaKepalaSekolah: schoolSettings.namaKepalaSekolah,
      nipKepalaSekolah: schoolSettings.nipKepalaSekolah,
      kotaPembuatan: schoolSettings.kotaTempatCetak,
      tanggalPembuatan: schoolSettings.tanggalCetak,
      satuanPendidikan: schoolSettings.namaSekolah || 'Satuan Pendidikan',
      tahunAjaran: schoolSettings.tahunAjaran || '2025/2026',
      semester: schoolSettings.semester || 'Ganjil',
      jenjang,
      fase,
      kelas,
      temaProjek: TEMA_PROJEK_P5_OPTIONS[0],
      topikProjek: 'Sekolah Bersih & Hijau: Pengelolaan Sampah Terpadu Berbasis Aksi Siswa',
      totalJPProjek: 90,
      mapelKolaborasi: 'Pendidikan Pancasila, Bahasa Indonesia, IPAS / IPA, Seni Budaya',
      kondisiSekolah:
        'Tersedia lingkungan belajar yang mendukung proyek kolaboratif peserta didik lintas mata pelajaran.',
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

  // Sync automatically whenever SchoolContext master profile / students update
  useEffect(() => {
    setInput((prev) => {
      const { fase, kelas } = resolveFaseDanKelas(
        schoolSettings.jenjang,
        prev.fase,
        prev.kelas
      );
      return {
        ...prev,
        satuanPendidikan: schoolSettings.namaSekolah || prev.satuanPendidikan,
        jenjang: schoolSettings.jenjang,
        fase,
        kelas,
        tahunAjaran: schoolSettings.tahunAjaran || prev.tahunAjaran,
        semester: schoolSettings.semester || prev.semester,
        namaKepalaSekolah: schoolSettings.namaKepalaSekolah,
        nipKepalaSekolah: schoolSettings.nipKepalaSekolah,
        kotaPembuatan: schoolSettings.kotaTempatCetak,
        tanggalPembuatan: schoolSettings.tanggalCetak,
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
    schoolSettings.semester,
    schoolSettings.namaKepalaSekolah,
    schoolSettings.nipKepalaSekolah,
    schoolSettings.kotaTempatCetak,
    schoolSettings.tanggalCetak,
    masterStudents,
  ]);

  const isMadrasah = isMadrasahJenjang(input.jenjang);
  const faseGroups = useMemo(() => getFaseOptionsByJenjang(input.jenjang), [input.jenjang]);
  const selectedFaseGroup = useMemo(
    () => faseGroups.find((g) => g.fase === input.fase) ?? faseGroups[0],
    [faseGroups, input.fase]
  );

  const tahunOptions = useMemo(() => {
    const base = [...TAHUN_PELAJARAN_OPTIONS] as string[];
    if (input.tahunAjaran && !base.includes(input.tahunAjaran)) {
      base.unshift(input.tahunAjaran);
    }
    return base;
  }, [input.tahunAjaran]);

  const output = useMemo(() => buildKokurikulerOutput(input), [input]);

  const handleSyncFromMaster = () => {
    const { fase, kelas } = resolveFaseDanKelas(
      schoolSettings.jenjang,
      teacherRoleInput.fase,
      teacherRoleInput.kelas
    );
    setInput((prev) => ({
      ...prev,
      satuanPendidikan: schoolSettings.namaSekolah || prev.satuanPendidikan,
      jenjang: schoolSettings.jenjang,
      fase,
      kelas,
      tahunAjaran: schoolSettings.tahunAjaran,
      semester: schoolSettings.semester,
      namaKepalaSekolah: schoolSettings.namaKepalaSekolah,
      nipKepalaSekolah: schoolSettings.nipKepalaSekolah,
      kotaPembuatan: schoolSettings.kotaTempatCetak,
      tanggalPembuatan: schoolSettings.tanggalCetak,
      namaKoordinator:
        teacherRoleInput.namaGuru.trim() || masterTeachers[0]?.namaGuru || prev.namaKoordinator,
      nipKoordinator:
        teacherRoleInput.nikNip.trim() || masterTeachers[0]?.nikNip || prev.nipKoordinator,
      daftarSiswa: masterStudents.map((s, idx) => ({
        no: idx + 1,
        nisn: s.nisn,
        namaSiswa: s.namaSiswa,
        jenisKelamin: s.jenisKelamin,
      })),
    }));
    onNotice?.('Data profil satuan pendidikan dan daftar siswa telah disinkronkan ke modul Kokurikuler.');
  };

  const handleValidateAndApply = () => {
    const res = validateKokurikulerInput(input);
    if (!res.valid) {
      const firstErr = Object.values(res.errors)[0] ?? 'Periksa kembali isian modul projek.';
      setValidationMsg(firstErr);
      return;
    }
    setValidationMsg(null);
    onNotice?.(`Modul Projek Kokurikuler ${isMadrasah ? 'P5RA' : 'P5'} siap dicetak (${paperSize}).`);
  };

  const handlePrint = () => {
    const res = validateKokurikulerInput(input);
    if (!res.valid) {
      const firstErr = Object.values(res.errors)[0] ?? 'Lengkapi data wajib modul projek terlebih dahulu.';
      setValidationMsg(firstErr);
      return;
    }
    setValidationMsg(null);
    printSchoolDocument(
      printContainerRef.current,
      `Modul_Kokurikuler_${isMadrasah ? 'P5RA' : 'P5'}_${input.topikProjek.slice(0, 30)}`,
      paperSize,
      onNotice
    );
  };

  const handleDownloadPdf = async () => {
    const res = validateKokurikulerInput(input);
    if (!res.valid) {
      const firstErr = Object.values(res.errors)[0] ?? 'Lengkapi data wajib modul projek terlebih dahulu.';
      setValidationMsg(firstErr);
      return;
    }
    if (!sheetContainerRef.current) return;
    setValidationMsg(null);
    setDownloadingPdf(true);
    try {
      await downloadSchoolDocumentPdf(
        sheetContainerRef.current,
        `Modul_Kokurikuler_${isMadrasah ? 'P5RA' : 'P5'}_${input.satuanPendidikan}`,
        paperSize
      );
      onNotice?.(`PDF 300 DPI Modul Kokurikuler (${paperSize}) berhasil diunduh.`);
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
              <Compass className="w-3.5 h-3.5" />
              <span>MODUL KOKURIKULER · {isMadrasah ? 'P5RA MADRASAH' : 'P5 NASIONAL'}</span>
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-semibold">
              <BookOpenCheck className="w-3 h-3" />
              <span>4 Lembar Resmi · 5 Tahap &amp; LKPD</span>
            </span>
          </div>
          <h1 className="text-base sm:text-lg font-bold text-[#0F294A] truncate">
            Administrasi Projek Kokurikuler ({isMadrasah ? "P5 & Rahmatan lil 'Alamin" : 'P5 / Profil Lulusan'})
          </h1>
          <p className="text-xs text-slate-600">
            Sinkron otomatis dengan Master Data Sekolah ({input.satuanPendidikan || 'Belum diisi'}) · {masterStudents.length} Siswa terdaftar.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div
            role="group"
            aria-label="Pilih ukuran kertas Kokurikuler"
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
            <span>{showEditor ? 'Tutup Form' : 'Edit Data Projek'}</span>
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

      {/* Form Konfigurasi Modul Kokurikuler */}
      {showEditor && (
        <div className="no-print bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200">
            <div>
              <h2 className="text-sm font-bold text-[#0F294A]">
                Parameter Modul Projek {isMadrasah ? 'P5RA' : 'P5'}
              </h2>
              <p className="text-[11px] text-slate-500">
                Ubah tema, topik, fase, alokasi JP, dan tim fasilitator untuk memperbarui seluruh 4 lembar secara langsung.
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
              <label className="block font-semibold text-slate-700 mb-1">
                Semester <span className="text-red-600">*</span>
              </label>
              <select
                value={input.semester}
                onChange={(e) => setInput((p) => ({ ...p, semester: e.target.value as Semester }))}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
              >
                {SEMESTER_DROPDOWN_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Fase Kurikulum</label>
              <select
                value={input.fase}
                onChange={(e) => {
                  const next = resolveFaseDanKelas(input.jenjang, e.target.value);
                  setInput((p) => ({ ...p, fase: next.fase, kelas: next.kelas }));
                }}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
              >
                {faseGroups.map((g) => (
                  <option key={g.fase} value={g.fase}>
                    {g.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Kelas Sasaran</label>
              <select
                value={input.kelas}
                onChange={(e) => setInput((p) => ({ ...p, kelas: e.target.value }))}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
              >
                {selectedFaseGroup.kelasList.map((kls) => (
                  <option key={kls} value={kls}>
                    {kls}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Nama Koordinator Projek <span className="text-red-600">*</span>
              </label>
              <input
                type="text"
                value={input.namaKoordinator}
                onChange={(e) => setInput((p) => ({ ...p, namaKoordinator: e.target.value }))}
                placeholder="Nama lengkap + gelar"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">NIP / NIY Koordinator</label>
              <input
                type="text"
                value={input.nipKoordinator ?? ''}
                onChange={(e) => setInput((p) => ({ ...p, nipKoordinator: e.target.value }))}
                placeholder="Opsional"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Tema Utama Projek <span className="text-red-600">*</span>
              </label>
              <select
                value={input.temaProjek}
                onChange={(e) => setInput((p) => ({ ...p, temaProjek: e.target.value }))}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
              >
                {TEMA_PROJEK_P5_OPTIONS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Total Alokasi JP Projek <span className="text-red-600">*</span>
              </label>
              <input
                type="number"
                min={10}
                max={400}
                value={input.totalJPProjek}
                onChange={(e) =>
                  setInput((p) => ({
                    ...p,
                    totalJPProjek: Math.max(10, Math.min(400, Number(e.target.value) || 90)),
                  }))
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block font-semibold text-slate-700 mb-1">
                Topik Spesifik Projek <span className="text-red-600">*</span>
              </label>
              <input
                type="text"
                value={input.topikProjek}
                onChange={(e) => setInput((p) => ({ ...p, topikProjek: e.target.value }))}
                placeholder="Contoh: Sekolah Nol Sampah Plastik & Bank Sampah Digital"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block font-semibold text-slate-700 mb-1">
                Mata Pelajaran Terintegrasi / Kolaborasi <span className="text-red-600">*</span>
              </label>
              <input
                type="text"
                value={input.mapelKolaborasi}
                onChange={(e) => setInput((p) => ({ ...p, mapelKolaborasi: e.target.value }))}
                placeholder="Contoh: Biologi, Pendidikan Pancasila, Bahasa Indonesia, Informatika"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block font-semibold text-slate-700 mb-1">Tim Fasilitator</label>
              <input
                type="text"
                value={input.timFasilitator}
                onChange={(e) => setInput((p) => ({ ...p, timFasilitator: e.target.value }))}
                placeholder="Daftar guru fasilitator lintas mapel"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block font-semibold text-slate-700 mb-1">
                Konteks / Kondisi Lingkungan {isMadrasah ? 'Madrasah' : 'Sekolah'}
              </label>
              <input
                type="text"
                value={input.kondisiSekolah}
                onChange={(e) => setInput((p) => ({ ...p, kondisiSekolah: e.target.value }))}
                placeholder="Fasilitas, kebutuhan nyata, dan potensi sekitar sekolah"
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
              <BookOpenCheck className="w-3.5 h-3.5" />
              <span>Validasi &amp; Terapkan ke Dokumen</span>
            </button>
          </div>
        </div>
      )}

      {/* Tab Switcher */}
      <div className="no-print flex flex-wrap items-center gap-2 bg-white border border-slate-200 rounded-xl p-2.5">
        {KOKURIKULER_TABS.map((tab) => {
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
          <span>{showAllSheets ? 'Menampilkan Semua 4 Lembar' : 'Tampilkan Semua Lembar'}</span>
        </button>
      </div>

      {/* Printable Preview Container */}
      <div ref={printContainerRef} id="printable-area" className="print-container">
        <div ref={sheetContainerRef}>
          <KokurikulerView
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
