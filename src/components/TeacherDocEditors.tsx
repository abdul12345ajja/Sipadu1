import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  CalendarRange,
  CheckCircle2,
  Clock,
  FileQuestion,
  Grid2x2,
  Layers,
  Plus,
  RefreshCw,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useSchoolContext } from '../context/SchoolContext.tsx';
import {
  buildProportionalExamQuestions,
  buildSemesterBabSet,
  buildSyncedPromesRows,
  reconcileBabJpsToTotal,
} from '../data/curriculumCatalog.ts';
import { resolveEffectiveBabUnits } from '../data/schoolTemplates.ts';
import { resolveCurriculumAllocation } from '../data/curriculumStructure.ts';
import { DEFAULT_PROTA_GANJIL, DEFAULT_PROTA_GENAP } from '../utils/schoolStorage.ts';
import type { BabUnitEntry, ExamQuestionItem } from '../types/schoolAdmin.ts';

type TeacherEditorTab =
  | 'bab_units'
  | 'prota'
  | 'promes'
  | 'jadwal'
  | 'soal'
  | 'walikelas';

const PROMES_CYCLE = ['', 'JP', 'STS', 'SAS', 'LIBUR'] as const;

export const TeacherDocEditors: React.FC = () => {
  const {
    teacherDocs,
    teacherRoleInput,
    masterStudents,
    activeContext,
    updateTeacherDocs,
    updateTeacherRoleInput,
  } = useSchoolContext();

  const [activeTab, setActiveTab] = useState<TeacherEditorTab>('bab_units');
  const [customBabCount, setCustomBabCount] = useState<number>(
    teacherDocs.babUnits.length > 0 ? teacherDocs.babUnits.length : 10
  );

  const tabs: Array<{ id: TeacherEditorTab; label: string; icon: React.ReactNode }> = [
    { id: 'bab_units', label: 'Bab / Sub-Materi & Modul', icon: <Layers className="w-3.5 h-3.5" /> },
    { id: 'prota', label: 'Prota Pekan Efektif', icon: <CalendarRange className="w-3.5 h-3.5" /> },
    { id: 'promes', label: 'Matriks Promes', icon: <Grid2x2 className="w-3.5 h-3.5" /> },
    { id: 'jadwal', label: 'Jadwal Mengajar', icon: <Clock className="w-3.5 h-3.5" /> },
    { id: 'soal', label: 'Paket Soal Ujian', icon: <FileQuestion className="w-3.5 h-3.5" /> },
    { id: 'walikelas', label: 'Denah, Inventaris & BK', icon: <BookOpen className="w-3.5 h-3.5" /> },
  ];

  const activeMapel = teacherRoleInput.mataPelajaran.trim() || 'Pendidikan Pancasila';
  const activeAlloc = useMemo(
    () =>
      resolveCurriculumAllocation(
        teacherRoleInput.jenjang,
        teacherRoleInput.fase,
        teacherRoleInput.kelas,
        activeMapel,
        teacherRoleInput.semester
      ),
    [
      teacherRoleInput.jenjang,
      teacherRoleInput.fase,
      teacherRoleInput.kelas,
      activeMapel,
      teacherRoleInput.semester,
    ]
  );

  const jpPerMinggu =
    teacherRoleInput.jpPerMinggu > 0 ? teacherRoleInput.jpPerMinggu : activeAlloc.jpPerMinggu;

  const activeMonths =
    teacherRoleInput.semester === 'Ganjil'
      ? teacherDocs.protaMonthsGanjil.length > 0
        ? teacherDocs.protaMonthsGanjil
        : DEFAULT_PROTA_GANJIL
      : teacherDocs.protaMonthsGenap.length > 0
        ? teacherDocs.protaMonthsGenap
        : DEFAULT_PROTA_GENAP;

  const activeEffWeeks = activeMonths.reduce(
    (sum, m) => sum + Math.max(0, m.jumlahMinggu - m.mingguTidakEfektif),
    0
  );
  const ganjilEffWeeks = (
    teacherDocs.protaMonthsGanjil.length > 0 ? teacherDocs.protaMonthsGanjil : DEFAULT_PROTA_GANJIL
  ).reduce((sum, m) => sum + Math.max(0, m.jumlahMinggu - m.mingguTidakEfektif), 0);
  const genapEffWeeks = (
    teacherDocs.protaMonthsGenap.length > 0 ? teacherDocs.protaMonthsGenap : DEFAULT_PROTA_GENAP
  ).reduce((sum, m) => sum + Math.max(0, m.jumlahMinggu - m.mingguTidakEfektif), 0);

  const targetSemesterJp = Math.max(1, activeEffWeeks * jpPerMinggu);
  const effectiveBabs = useMemo(() => resolveEffectiveBabUnits(activeContext), [activeContext]);
  const babJpSum = effectiveBabs.reduce((sum, b) => sum + b.jp, 0);
  const promesJpSum =
    teacherDocs.promesRows.length > 0
      ? teacherDocs.promesRows.reduce((sum, r) => sum + r.jp, 0)
      : targetSemesterJp;
  const isJpSynced = babJpSum === targetSemesterJp && promesJpSum === targetSemesterJp;

  const coveredBabCount = useMemo(() => {
    const keys = new Set<string>();
    teacherDocs.examQuestions.forEach((q) => {
      const label = (q.babTp || '').split(':')[0]?.trim().toLowerCase();
      if (label) keys.add(label);
    });
    return keys.size;
  }, [teacherDocs.examQuestions]);

  const applyBabsAndSyncAll = (
    rawBabs: BabUnitEntry[],
    opts?: { forceQuestions?: boolean; skipReconcile?: boolean }
  ) => {
    const reconciledBabs = opts?.skipReconcile
      ? rawBabs
      : reconcileBabJpsToTotal(rawBabs, targetSemesterJp);
    const syncedPromes = buildSyncedPromesRows(reconciledBabs, activeMonths, jpPerMinggu);
    const shouldUpdateQuestions =
      opts?.forceQuestions ||
      teacherDocs.examQuestions.length === 0 ||
      teacherDocs.examQuestions.every((q) => q.id.startsWith('q-auto-'));

    updateTeacherDocs({
      ...teacherDocs,
      babUnits: reconciledBabs,
      promesRows: syncedPromes.map((sr, idx) => ({
        id: `pr-auto-${idx}`,
        babLabel: reconciledBabs[idx]?.babLabel || `Bab ${idx + 1}`,
        tujuanPembelajaran: sr.uraian,
        jp: sr.jpNumber,
        cells: sr.cells,
      })),
      ...(shouldUpdateQuestions
        ? {
            examQuestions: buildProportionalExamQuestions(
              reconciledBabs,
              activeMapel,
              teacherRoleInput.kelas
            ),
          }
        : {}),
    });
  };

  const handleGenerateBabCount = (count: number) => {
    const safeCount = Math.max(1, Math.min(12, Math.round(count)));
    setCustomBabCount(safeCount);
    const generated = buildSemesterBabSet(
      teacherRoleInput.jenjang,
      teacherRoleInput.fase,
      teacherRoleInput.kelas,
      activeMapel,
      teacherRoleInput.semester,
      safeCount,
      jpPerMinggu,
      targetSemesterJp
    );
    applyBabsAndSyncAll(
      generated.map((g, i) => ({
        ...g,
        id: `bab-${Date.now().toString(36)}-${i}`,
      })),
      { forceQuestions: true }
    );
  };

  const handleLoadStarterBabs = () => {
    const generated = resolveEffectiveBabUnits(activeContext);
    setCustomBabCount(generated.length);
    applyBabsAndSyncAll(
      generated.map((g, i) => ({
        ...g,
        id: `bab-${Date.now().toString(36)}-${i}`,
      })),
      { forceQuestions: true }
    );
  };

  const handleAddBab = () => {
    const nextIdx = effectiveBabs.length + 1;
    const baseBabs: BabUnitEntry[] =
      teacherDocs.babUnits.length > 0
        ? teacherDocs.babUnits
        : effectiveBabs.map((b, i) => ({ ...b, id: `bab-${Date.now().toString(36)}-${i}` }));
    const item: BabUnitEntry = {
      id: `bab-${Date.now().toString(36)}`,
      babLabel: `Bab ${nextIdx}`,
      judulBab: `Pendalaman Materi ${activeMapel} (Bab ${nextIdx})`,
      elemenCp: effectiveBabs[0]?.elemenCp || 'Pemahaman Konsep',
      subMateri: `1) Konsep inti Bab ${nextIdx}; 2) Analisis & latihan terstruktur; 3) Aplikasi kontekstual`,
      tujuanPembelajaran: `Peserta didik ${teacherRoleInput.kelas} mampu memahami dan menerapkan konsep Bab ${nextIdx} secara tepat.`,
      jp: Math.max(2, jpPerMinggu),
      kegiatanPendahuluan: 'Salam, doa, apersepsi bermakna, dan penyampaian tujuan pembelajaran.',
      kegiatanInti: 'Eksplorasi konsep, diskusi kelompok mengerjakan LKPD terstruktur, dan presentasi.',
      kegiatanPenutup: 'Penguatan konsep, refleksi peserta didik, dan asesmen formatif singkat.',
      diferensiasi: 'Pendampingan bertahap & pengayaan analitis sesuai profil belajar siswa.',
      rubrikAsesmen: 'Ketepatan konsep (40%), analisis LKPD (35%), kolaborasi (25%).',
    };
    const nextList = [...baseBabs, item];
    setCustomBabCount(nextList.length);
    applyBabsAndSyncAll(nextList);
  };

  const handleReconcileBabAndPromes = () => {
    const sourceBabs: BabUnitEntry[] =
      teacherDocs.babUnits.length > 0
        ? teacherDocs.babUnits
        : effectiveBabs.map((b, i) => ({ ...b, id: `bab-${Date.now().toString(36)}-${i}` }));
    applyBabsAndSyncAll(sourceBabs);
  };

  const syncPromesFromBabs = () => {
    const babs = reconcileBabJpsToTotal(resolveEffectiveBabUnits(activeContext), targetSemesterJp);
    const synced = buildSyncedPromesRows(babs, activeMonths, jpPerMinggu);
    updateTeacherDocs({
      ...teacherDocs,
      ...(teacherDocs.babUnits.length > 0 ? { babUnits: babs } : {}),
      promesRows: synced.map((sr, idx) => ({
        id: `pr-auto-${idx}`,
        babLabel: babs[idx]?.babLabel || `Bab ${idx + 1}`,
        tujuanPembelajaran: sr.uraian,
        jp: sr.jpNumber,
        cells: sr.cells,
      })),
    });
  };

  const handleRegenerateQuestions = () => {
    const questions = buildProportionalExamQuestions(
      effectiveBabs,
      activeMapel,
      teacherRoleInput.kelas
    );
    updateTeacherDocs({
      ...teacherDocs,
      examQuestions: questions,
    });
  };

  const monthNames =
    teacherRoleInput.semester === 'Ganjil'
      ? ['Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des']
      : ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun'];

  const totalSeats = Math.max(1, Math.min(8, teacherDocs.seatingRows || 3)) *
    Math.max(2, Math.min(6, teacherDocs.seatingCols || 4));

  const autoFillSeatsFromMaster = () => {
    const targetNorm = teacherRoleInput.kelas.trim().toLowerCase();
    const matched = masterStudents.filter((s) =>
      targetNorm ? s.kelasRombel.trim().toLowerCase().includes(targetNorm) : true
    );
    const pool = matched.length > 0 ? matched : masterStudents;
    const nextSeats = Array.from({ length: totalSeats }, (_, i) => pool[i]?.namaSiswa || '');
    updateTeacherDocs({
      ...teacherDocs,
      seatingSeats: nextSeats,
    });
  };

  return (
    <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-4">
      <div>
        <h3 className="text-xs font-bold uppercase tracking-wider text-[#0F294A]">
          Editor Konten Perangkat Pembelajaran Guru (13 Dokumen Terintegrasi)
        </h3>
        <p className="text-[11px] text-slate-600">
          Susun Bab/Sub-Materi, Prota Pekan Efektif, Matriks Promes, Jadwal Mengajar, Paket Soal Ujian, hingga Denah &amp; BK Wali Kelas.
        </p>
      </div>

      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
              activeTab === tab.id
                ? 'bg-[#0F294A] text-white border-[#0F294A]'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
            }`}
          >
            {tab.icon}
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {/* 1. BAB / UNIT */}
      {activeTab === 'bab_units' && (
        <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="font-bold text-[#0F294A] block">
                Daftar Bab / Unit Materi ({effectiveBabs.length} Bab Aktif · {babJpSum} JP)
              </span>
              <span className="text-[11px] text-slate-500">
                Jumlah Modul Ajar &amp; cakupan Paket Soal otomatis mengikuti jumlah Bab di bawah ini.
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleLoadStarterBabs}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 font-semibold text-[#0F294A] bg-amber-100 border border-amber-300 hover:bg-amber-200 rounded-md"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-700" />
                <span>Reset Sesuai Katalog CP</span>
              </button>
              <button
                type="button"
                onClick={handleAddBab}
                className="inline-flex items-center gap-1 px-3 py-1.5 font-semibold text-white bg-[#0F294A] rounded-md"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tambah Bab</span>
              </button>
            </div>
          </div>

          {/* Preset Jumlah Bab/Materi (mis. 4, 6, 8, 10 Bab) + Status Sinkron JP */}
          <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-semibold text-[#0F294A] mr-1">
                Atur Jumlah Bab / Materi:
              </span>
              {[4, 6, 8, 10].map((cnt) => (
                <button
                  key={cnt}
                  type="button"
                  onClick={() => handleGenerateBabCount(cnt)}
                  className={`px-2.5 py-1 rounded border font-semibold transition-colors ${
                    effectiveBabs.length === cnt
                      ? 'bg-[#0F294A] text-white border-[#0F294A]'
                      : 'bg-white text-slate-700 border-slate-300 hover:border-[#0F294A]'
                  }`}
                >
                  {cnt} Bab
                </button>
              ))}
              <div className="inline-flex items-center gap-1 ml-1">
                <input
                  type="number"
                  min={1}
                  max={12}
                  value={customBabCount}
                  onChange={(e) =>
                    setCustomBabCount(Math.max(1, Math.min(12, Number(e.target.value) || 1)))
                  }
                  className="w-14 px-2 py-1 bg-white border border-slate-300 rounded font-mono text-center"
                />
                <button
                  type="button"
                  onClick={() => handleGenerateBabCount(customBabCount)}
                  className="px-2.5 py-1 rounded bg-emerald-700 text-white font-semibold hover:bg-emerald-800"
                >
                  Terapkan
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded font-mono text-[11px] font-semibold ${
                  isJpSynced
                    ? 'bg-emerald-100 text-emerald-900'
                    : 'bg-amber-100 text-amber-950'
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span>
                  Bab: {babJpSum} JP · Prota: {targetSemesterJp} JP · Promes: {promesJpSum} JP
                </span>
              </span>
              {!isJpSynced && (
                <button
                  type="button"
                  onClick={handleReconcileBabAndPromes}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#0F294A] text-white font-semibold"
                >
                  <RefreshCw className="w-3 h-3" />
                  <span>Samakan JP Bab ke Prota</span>
                </button>
              )}
            </div>
          </div>

          {teacherDocs.babUnits.length === 0 ? (
            <p className="text-slate-500 py-3">
              Saat ini dokumen menggunakan {effectiveBabs.length} Bab otomatis dari Elemen CP dengan materi ajar lengkap. Pilih jumlah Bab di atas (mis. 8 atau 10 Bab) atau klik &ldquo;Reset Sesuai Katalog CP&rdquo; untuk menyunting tiap Bab.
            </p>
          ) : (
            <div className="space-y-3">
              {teacherDocs.babUnits.map((b) => (
                <div key={b.id} className="border border-slate-200 rounded-lg p-3 bg-slate-50/70 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 flex-1">
                      <input
                        type="text"
                        value={b.babLabel}
                        placeholder="Bab 1"
                        onChange={(e) =>
                          updateTeacherDocs({
                            ...teacherDocs,
                            babUnits: teacherDocs.babUnits.map((u) =>
                              u.id === b.id ? { ...u, babLabel: e.target.value } : u
                            ),
                          })
                        }
                        className="px-2.5 py-1.5 bg-white border border-slate-300 rounded font-semibold"
                      />
                      <input
                        type="text"
                        value={b.judulBab}
                        placeholder="Judul Bab / Topik"
                        onChange={(e) =>
                          updateTeacherDocs({
                            ...teacherDocs,
                            babUnits: teacherDocs.babUnits.map((u) =>
                              u.id === b.id ? { ...u, judulBab: e.target.value } : u
                            ),
                          })
                        }
                        className="px-2.5 py-1.5 bg-white border border-slate-300 rounded sm:col-span-2"
                      />
                      <input
                        type="number"
                        min={1}
                        value={b.jp}
                        onChange={(e) =>
                          updateTeacherDocs({
                            ...teacherDocs,
                            babUnits: teacherDocs.babUnits.map((u) =>
                              u.id === b.id ? { ...u, jp: Math.max(1, Number(e.target.value) || 1) } : u
                            ),
                          })
                        }
                        className="px-2.5 py-1.5 bg-white border border-slate-300 rounded font-mono"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const filtered = teacherDocs.babUnits.filter((u) => u.id !== b.id);
                        setCustomBabCount(filtered.length || 1);
                        if (filtered.length > 0) {
                          applyBabsAndSyncAll(filtered);
                        } else {
                          updateTeacherDocs({ ...teacherDocs, babUnits: [] });
                        }
                      }}
                      className="p-1.5 text-slate-400 hover:text-red-600"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={b.subMateri}
                      placeholder="Sub-materi pokok..."
                      onChange={(e) =>
                        updateTeacherDocs({
                          ...teacherDocs,
                          babUnits: teacherDocs.babUnits.map((u) =>
                            u.id === b.id ? { ...u, subMateri: e.target.value } : u
                          ),
                        })
                      }
                      className="px-2.5 py-1.5 bg-white border border-slate-300 rounded"
                    />
                    <input
                      type="text"
                      value={b.tujuanPembelajaran}
                      placeholder="Tujuan Pembelajaran (TP) spesifik..."
                      onChange={(e) =>
                        updateTeacherDocs({
                          ...teacherDocs,
                          babUnits: teacherDocs.babUnits.map((u) =>
                            u.id === b.id ? { ...u, tujuanPembelajaran: e.target.value } : u
                          ),
                        })
                      }
                      className="px-2.5 py-1.5 bg-white border border-slate-300 rounded"
                    />
                    <input
                      type="text"
                      value={b.kegiatanInti}
                      placeholder="Kegiatan Inti Modul Ajar..."
                      onChange={(e) =>
                        updateTeacherDocs({
                          ...teacherDocs,
                          babUnits: teacherDocs.babUnits.map((u) =>
                            u.id === b.id ? { ...u, kegiatanInti: e.target.value } : u
                          ),
                        })
                      }
                      className="px-2.5 py-1.5 bg-white border border-slate-300 rounded"
                    />
                    <input
                      type="text"
                      value={b.rubrikAsesmen}
                      placeholder="Rubrik & Bobot Asesmen..."
                      onChange={(e) =>
                        updateTeacherDocs({
                          ...teacherDocs,
                          babUnits: teacherDocs.babUnits.map((u) =>
                            u.id === b.id ? { ...u, rubrikAsesmen: e.target.value } : u
                          ),
                        })
                      }
                      className="px-2.5 py-1.5 bg-white border border-slate-300 rounded"
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 2. PROTA */}
      {activeTab === 'prota' && (
        <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="space-y-1">
              <span className="font-semibold text-slate-700">Beban Jam Pelajaran per Minggu (JP)</span>
              <input
                type="number"
                min={1}
                max={20}
                value={jpPerMinggu}
                onChange={(e) =>
                  updateTeacherRoleInput({
                    ...teacherRoleInput,
                    jpPerMinggu: Math.max(1, Math.min(20, Number(e.target.value) || 2)),
                  })
                }
                className="w-32 block px-3 py-1.5 border border-slate-300 rounded-md font-mono"
              />
            </label>
            <div className="flex flex-wrap items-center gap-2">
              <div className="bg-emerald-50 border border-emerald-200 rounded-md px-3 py-1.5 font-mono text-[11px] text-emerald-900 font-semibold">
                Ganjil: {ganjilEffWeeks} Mg ({ganjilEffWeeks * jpPerMinggu} JP) · Genap:{' '}
                {genapEffWeeks} Mg ({genapEffWeeks * jpPerMinggu} JP) · Total:{' '}
                {(ganjilEffWeeks + genapEffWeeks) * jpPerMinggu} JP
              </div>
              {!isJpSynced && (
                <button
                  type="button"
                  onClick={handleReconcileBabAndPromes}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-[#0F294A] text-white font-semibold"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Sinkronkan Bab &amp; Promes ({targetSemesterJp} JP)</span>
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
            {[
              { label: 'Semester Ganjil (Jul–Des)', key: 'protaMonthsGanjil' as const },
              { label: 'Semester Genap (Jan–Jun)', key: 'protaMonthsGenap' as const },
            ].map((group) => (
              <div key={group.key} className="border border-slate-200 rounded-lg overflow-hidden">
                <div className="bg-slate-50 px-3 py-2 font-bold text-[#0F294A] border-b border-slate-200">
                  {group.label}
                </div>
                <table className="w-full text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-600">
                      <th className="p-2 text-left">Bulan</th>
                      <th className="p-2 text-right w-16">Total</th>
                      <th className="p-2 text-right w-20">Non-Efektif</th>
                      <th className="p-2 text-right w-16">Efektif</th>
                      <th className="p-2 text-left">Keterangan</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {teacherDocs[group.key].map((m) => (
                      <tr key={m.id}>
                        <td className="p-2 font-semibold">{m.bulan}</td>
                        <td className="p-1.5">
                          <input
                            type="number"
                            min={1}
                            max={6}
                            value={m.jumlahMinggu}
                            onChange={(e) =>
                              updateTeacherDocs({
                                ...teacherDocs,
                                [group.key]: teacherDocs[group.key].map((r) =>
                                  r.id === m.id
                                    ? { ...r, jumlahMinggu: Math.max(1, Number(e.target.value) || 4) }
                                    : r
                                ),
                              })
                            }
                            className="w-full px-1.5 py-1 border border-slate-300 rounded font-mono text-right"
                          />
                        </td>
                        <td className="p-1.5">
                          <input
                            type="number"
                            min={0}
                            max={m.jumlahMinggu}
                            value={m.mingguTidakEfektif}
                            onChange={(e) =>
                              updateTeacherDocs({
                                ...teacherDocs,
                                [group.key]: teacherDocs[group.key].map((r) =>
                                  r.id === m.id
                                    ? {
                                        ...r,
                                        mingguTidakEfektif: Math.max(
                                          0,
                                          Math.min(m.jumlahMinggu, Number(e.target.value) || 0)
                                        ),
                                      }
                                    : r
                                ),
                              })
                            }
                            className="w-full px-1.5 py-1 border border-slate-300 rounded font-mono text-right"
                          />
                        </td>
                        <td className="p-2 text-right font-mono font-bold text-emerald-700">
                          {Math.max(0, m.jumlahMinggu - m.mingguTidakEfektif)}
                        </td>
                        <td className="p-1.5">
                          <input
                            type="text"
                            value={m.keteranganTidakEfektif}
                            onChange={(e) =>
                              updateTeacherDocs({
                                ...teacherDocs,
                                [group.key]: teacherDocs[group.key].map((r) =>
                                  r.id === m.id ? { ...r, keteranganTidakEfektif: e.target.value } : r
                                ),
                              })
                            }
                            className="w-full px-2 py-1 border border-slate-300 rounded"
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 3. PROMES */}
      {activeTab === 'promes' && (
        <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="font-bold text-[#0F294A] block">
                Grid Interaktif Matriks Program Semester ({teacherRoleInput.semester})
              </span>
              <span className="text-[11px] text-slate-500">
                Total JP Prota Semester {teacherRoleInput.semester}:{' '}
                <strong className="font-mono text-emerald-800">{targetSemesterJp} JP</strong> · Total JP
                Promes: <strong className="font-mono text-[#0F294A]">{promesJpSum} JP</strong>{' '}
                {promesJpSum === targetSemesterJp ? '(Sinkron 100%)' : '(Klik Sinkron Baris)'}.
              </span>
            </div>
            <button
              type="button"
              onClick={syncPromesFromBabs}
              className="px-3 py-1.5 font-semibold text-[#0F294A] bg-amber-100 border border-amber-300 hover:bg-amber-200 rounded-md"
            >
              Sinkron Baris dari Daftar Bab
            </button>
          </div>

          {teacherDocs.promesRows.length === 0 ? (
            <p className="text-slate-500 py-2">
              Klik &ldquo;Sinkron Baris dari Daftar Bab&rdquo; untuk mengedit matriks kalender Promes secara interaktif.
            </p>
          ) : (
            <div className="overflow-x-auto border border-slate-200 rounded-lg">
              <table className="w-full text-[11px] border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200">
                    <th className="p-2 text-left min-w-[160px]" rowSpan={2}>
                      Bab / Tujuan Pembelajaran
                    </th>
                    {monthNames.map((m) => (
                      <th key={m} colSpan={5} className="p-1 text-center border-l border-slate-200">
                        {m}
                      </th>
                    ))}
                  </tr>
                  <tr className="bg-slate-50 border-b border-slate-200">
                    {monthNames.flatMap((m) =>
                      ['1', '2', '3', '4', '5'].map((w) => (
                        <th key={`${m}-${w}`} className="p-0.5 text-center border-l border-slate-200 w-6">
                          {w}
                        </th>
                      ))
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {teacherDocs.promesRows.map((pr) => (
                    <tr key={pr.id}>
                      <td className="p-2 font-medium text-slate-800">
                        <span className="font-bold text-[#0F294A]">{pr.babLabel}:</span>{' '}
                        <span className="line-clamp-2">{pr.tujuanPembelajaran}</span>
                      </td>
                      {Array.from({ length: 30 }, (_, idx) => {
                        const val = pr.cells[idx] || '';
                        const cls =
                          val === 'JP'
                            ? 'bg-emerald-500 text-white'
                            : val === 'STS'
                              ? 'bg-amber-400 text-[#0F294A]'
                              : val === 'SAS'
                                ? 'bg-red-500 text-white'
                                : val === 'LIBUR'
                                  ? 'bg-slate-300 text-slate-700'
                                  : 'bg-white hover:bg-slate-100 text-slate-400';
                        return (
                          <td key={idx} className="p-0 border-l border-slate-200 text-center">
                            <button
                              type="button"
                              onClick={() => {
                                const curIdx = PROMES_CYCLE.indexOf(
                                  (val as (typeof PROMES_CYCLE)[number]) || ''
                                );
                                const nextVal = PROMES_CYCLE[(curIdx + 1) % PROMES_CYCLE.length];
                                updateTeacherDocs({
                                  ...teacherDocs,
                                  promesRows: teacherDocs.promesRows.map((r) =>
                                    r.id === pr.id
                                      ? {
                                          ...r,
                                          cells: Array.from({ length: 30 }, (_, i) =>
                                            i === idx ? nextVal : r.cells[i] || ''
                                          ),
                                        }
                                      : r
                                  ),
                                });
                              }}
                              className={`w-full h-7 text-[9px] font-bold transition-colors ${cls}`}
                            >
                              {val === 'JP' ? '✓' : val || '·'}
                            </button>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* 4. JADWAL MENGAJAR (NO RUANG COLUMN) */}
      {activeTab === 'jadwal' && (
        <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-bold text-[#0F294A]">
              Jadwal Mengajar Guru (Hari, Jam Ke, Waktu, Mapel, Kelas/Rombel)
            </span>
            <button
              type="button"
              onClick={() =>
                updateTeacherDocs({
                  ...teacherDocs,
                  teacherSchedules: [
                    ...teacherDocs.teacherSchedules,
                    {
                      id: `sch-${Date.now().toString(36)}`,
                      hari: 'Senin',
                      jamKe: '1–2',
                      waktu: '07.30–08.50',
                      mataPelajaran: teacherRoleInput.mataPelajaran,
                      kelasRombel: teacherRoleInput.kelas,
                    },
                  ],
                })
              }
              className="inline-flex items-center gap-1 px-3 py-1.5 font-semibold text-white bg-[#0F294A] rounded-md"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Tambah Jam Mengajar</span>
            </button>
          </div>
          <div className="overflow-x-auto border border-slate-200 rounded-lg">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  <th className="p-2 text-left">Hari</th>
                  <th className="p-2 text-left">Jam Ke-</th>
                  <th className="p-2 text-left">Waktu</th>
                  <th className="p-2 text-left">Mata Pelajaran</th>
                  <th className="p-2 text-left">Kelas / Rombel</th>
                  <th className="p-2 text-center">Hapus</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {teacherDocs.teacherSchedules.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-4 text-center text-slate-500">
                      Belum ada jadwal mengajar. Klik &ldquo;Tambah Jam Mengajar&rdquo; untuk mengisi jadwal tatap muka.
                    </td>
                  </tr>
                ) : (
                  teacherDocs.teacherSchedules.map((row) => (
                    <tr key={row.id}>
                      {(['hari', 'jamKe', 'waktu', 'mataPelajaran', 'kelasRombel'] as const).map(
                        (field) => (
                          <td key={field} className="p-1.5">
                            <input
                              type="text"
                              value={row[field]}
                              onChange={(e) =>
                                updateTeacherDocs({
                                  ...teacherDocs,
                                  teacherSchedules: teacherDocs.teacherSchedules.map((r) =>
                                    r.id === row.id ? { ...r, [field]: e.target.value } : r
                                  ),
                                })
                              }
                              className="w-full px-2 py-1 border border-slate-300 rounded"
                            />
                          </td>
                        )
                      )}
                      <td className="p-1.5 text-center">
                        <button
                          type="button"
                          onClick={() =>
                            updateTeacherDocs({
                              ...teacherDocs,
                              teacherSchedules: teacherDocs.teacherSchedules.filter(
                                (r) => r.id !== row.id
                              ),
                            })
                          }
                          className="p-1 text-slate-400 hover:text-red-600"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 5. PAKET SOAL UJIAN */}
      {activeTab === 'soal' && (
        <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="font-bold text-[#0F294A] block">
                Butir Kisi-Kisi, Naskah Soal, Kunci &amp; Skor ({teacherDocs.examQuestions.length} Butir)
              </span>
              <span className="text-[11px] text-slate-500">
                Cakupan Materi:{' '}
                <strong className="font-mono text-[#0F294A]">
                  {coveredBabCount} / {effectiveBabs.length} Bab
                </strong>{' '}
                (otomatis 2 PG + 1 Uraian per Bab jika di-generate proporsional).
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleRegenerateQuestions}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 font-semibold text-[#0F294A] bg-amber-100 border border-amber-300 hover:bg-amber-200 rounded-md"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-700" />
                <span>Generate Soal Proporsional ({effectiveBabs.length} Bab)</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  const nextNo = String(teacherDocs.examQuestions.length + 1);
                  const q: ExamQuestionItem = {
                    id: `q-${Date.now().toString(36)}`,
                    nomor: nextNo,
                    babTp: '',
                    indikatorSoal: '',
                    levelKognitif: 'C3',
                    bentukSoal: 'Pilihan Ganda',
                    naskahSoal: '',
                    kunciJawaban: '',
                    skorMaksimal: 1,
                  };
                  updateTeacherDocs({
                    ...teacherDocs,
                    examQuestions: [...teacherDocs.examQuestions, q],
                  });
                }}
                className="inline-flex items-center gap-1 px-3 py-1.5 font-semibold text-white bg-[#0F294A] rounded-md"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tambah Butir Soal</span>
              </button>
            </div>
          </div>
          {teacherDocs.examQuestions.map((q) => (
            <div key={q.id} className="border border-slate-200 rounded-lg p-3 bg-slate-50/70 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono font-bold text-[#0F294A]">No. {q.nomor}</span>
                  <select
                    value={q.levelKognitif}
                    onChange={(e) =>
                      updateTeacherDocs({
                        ...teacherDocs,
                        examQuestions: teacherDocs.examQuestions.map((r) =>
                          r.id === q.id
                            ? { ...r, levelKognitif: e.target.value as ExamQuestionItem['levelKognitif'] }
                            : r
                        ),
                      })
                    }
                    className="px-2 py-1 border border-slate-300 rounded bg-white font-mono"
                  >
                    {['C1', 'C2', 'C3', 'C4', 'C5', 'C6'].map((lvl) => (
                      <option key={lvl} value={lvl}>
                        {lvl}
                      </option>
                    ))}
                  </select>
                  <select
                    value={q.bentukSoal}
                    onChange={(e) =>
                      updateTeacherDocs({
                        ...teacherDocs,
                        examQuestions: teacherDocs.examQuestions.map((r) =>
                          r.id === q.id
                            ? { ...r, bentukSoal: e.target.value as ExamQuestionItem['bentukSoal'] }
                            : r
                        ),
                      })
                    }
                    className="px-2 py-1 border border-slate-300 rounded bg-white"
                  >
                    <option value="Pilihan Ganda">Pilihan Ganda</option>
                    <option value="Uraian">Uraian</option>
                  </select>
                  <input
                    type="number"
                    min={1}
                    value={q.skorMaksimal}
                    onChange={(e) =>
                      updateTeacherDocs({
                        ...teacherDocs,
                        examQuestions: teacherDocs.examQuestions.map((r) =>
                          r.id === q.id
                            ? { ...r, skorMaksimal: Math.max(1, Number(e.target.value) || 1) }
                            : r
                        ),
                      })
                    }
                    className="w-16 px-2 py-1 border border-slate-300 rounded bg-white font-mono"
                    title="Skor maksimal"
                  />
                </div>
                <button
                  type="button"
                  onClick={() =>
                    updateTeacherDocs({
                      ...teacherDocs,
                      examQuestions: teacherDocs.examQuestions.filter((r) => r.id !== q.id),
                    })
                  }
                  className="p-1 text-slate-400 hover:text-red-600"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-2">
                <input
                  type="text"
                  value={q.babTp}
                  placeholder="Bab / Tujuan Pembelajaran"
                  onChange={(e) =>
                    updateTeacherDocs({
                      ...teacherDocs,
                      examQuestions: teacherDocs.examQuestions.map((r) =>
                        r.id === q.id ? { ...r, babTp: e.target.value } : r
                      ),
                    })
                  }
                  className="px-2.5 py-1.5 bg-white border border-slate-300 rounded"
                />
                <input
                  type="text"
                  value={q.indikatorSoal}
                  placeholder="Indikator Soal"
                  onChange={(e) =>
                    updateTeacherDocs({
                      ...teacherDocs,
                      examQuestions: teacherDocs.examQuestions.map((r) =>
                        r.id === q.id ? { ...r, indikatorSoal: e.target.value } : r
                      ),
                    })
                  }
                  className="px-2.5 py-1.5 bg-white border border-slate-300 rounded"
                />
                <textarea
                  rows={2}
                  value={q.naskahSoal}
                  placeholder="Naskah soal dan opsi A/B/C/D..."
                  onChange={(e) =>
                    updateTeacherDocs({
                      ...teacherDocs,
                      examQuestions: teacherDocs.examQuestions.map((r) =>
                        r.id === q.id ? { ...r, naskahSoal: e.target.value } : r
                      ),
                    })
                  }
                  className="px-2.5 py-1.5 bg-white border border-slate-300 rounded"
                />
                <textarea
                  rows={2}
                  value={q.kunciJawaban}
                  placeholder="Kunci jawaban / pedoman penskoran..."
                  onChange={(e) =>
                    updateTeacherDocs({
                      ...teacherDocs,
                      examQuestions: teacherDocs.examQuestions.map((r) =>
                        r.id === q.id ? { ...r, kunciJawaban: e.target.value } : r
                      ),
                    })
                  }
                  className="px-2.5 py-1.5 bg-white border border-slate-300 rounded"
                />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 6. WALI KELAS: DENAH DINAMIS, INVENTARIS, BK */}
      {activeTab === 'walikelas' && (
        <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-4 text-xs">
          {/* Interactive Seating Grid */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold text-[#0F294A]">
                1. Pengaturan Denah Tempat Duduk Interaktif
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex items-center gap-1.5">
                  <span className="text-slate-600">Baris:</span>
                  <input
                    type="number"
                    min={1}
                    max={8}
                    value={teacherDocs.seatingRows || 3}
                    onChange={(e) => {
                      const nextRows = Math.max(1, Math.min(8, Number(e.target.value) || 3));
                      const cols = Math.max(2, Math.min(6, teacherDocs.seatingCols || 4));
                      const len = nextRows * cols;
                      updateTeacherDocs({
                        ...teacherDocs,
                        seatingRows: nextRows,
                        seatingSeats: Array.from({ length: len }, (_, i) => teacherDocs.seatingSeats[i] || ''),
                      });
                    }}
                    className="w-14 px-2 py-1 border border-slate-300 rounded font-mono"
                  />
                </label>
                <label className="inline-flex items-center gap-1.5">
                  <span className="text-slate-600">Kolom:</span>
                  <input
                    type="number"
                    min={2}
                    max={6}
                    value={teacherDocs.seatingCols || 4}
                    onChange={(e) => {
                      const nextCols = Math.max(2, Math.min(6, Number(e.target.value) || 4));
                      const rows = Math.max(1, Math.min(8, teacherDocs.seatingRows || 3));
                      const len = rows * nextCols;
                      updateTeacherDocs({
                        ...teacherDocs,
                        seatingCols: nextCols,
                        seatingSeats: Array.from({ length: len }, (_, i) => teacherDocs.seatingSeats[i] || ''),
                      });
                    }}
                    className="w-14 px-2 py-1 border border-slate-300 rounded font-mono"
                  />
                </label>
                {masterStudents.length > 0 && (
                  <button
                    type="button"
                    onClick={autoFillSeatsFromMaster}
                    className="px-2.5 py-1 font-semibold text-[#0F294A] bg-amber-100 border border-amber-300 hover:bg-amber-200 rounded"
                  >
                    Isi dari Master Siswa
                  </button>
                )}
              </div>
            </div>

            <div
              className={`grid gap-2 ${
                ({
                  2: 'grid-cols-2',
                  3: 'grid-cols-3',
                  4: 'grid-cols-4',
                  5: 'grid-cols-5',
                  6: 'grid-cols-6',
                } as Record<number, string>)[Math.max(2, Math.min(6, teacherDocs.seatingCols || 4))] ||
                'grid-cols-4'
              }`}
            >
              {Array.from({ length: totalSeats }, (_, idx) => (
                <input
                  key={idx}
                  type="text"
                  placeholder={`Meja ${idx + 1}`}
                  value={teacherDocs.seatingSeats[idx] || ''}
                  onChange={(e) => {
                    const nextSeats = Array.from(
                      { length: totalSeats },
                      (_, i) => (i === idx ? e.target.value : teacherDocs.seatingSeats[i] || '')
                    );
                    updateTeacherDocs({ ...teacherDocs, seatingSeats: nextSeats });
                  }}
                  className="px-2.5 py-1.5 border border-slate-300 rounded text-center"
                />
              ))}
            </div>
          </div>

          {/* Inventaris Kelas */}
          <div className="pt-3 border-t border-slate-200 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-[#0F294A]">2. Inventaris Perlengkapan Kelas</span>
              <button
                type="button"
                onClick={() =>
                  updateTeacherDocs({
                    ...teacherDocs,
                    inventoryItems: [
                      ...teacherDocs.inventoryItems,
                      {
                        id: `inv-${Date.now().toString(36)}`,
                        namaBarang: '',
                        jumlah: 1,
                        kondisi: 'Baik',
                        keterangan: '',
                      },
                    ],
                  })
                }
                className="inline-flex items-center gap-1 px-2.5 py-1 font-semibold text-white bg-[#0F294A] rounded"
              >
                <Plus className="w-3 h-3" />
                <span>Tambah Barang</span>
              </button>
            </div>
            {teacherDocs.inventoryItems.map((it) => (
              <div key={it.id} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                <input
                  type="text"
                  placeholder="Nama barang (Meja, Kursi, Papan Tulis...)"
                  value={it.namaBarang}
                  onChange={(e) =>
                    updateTeacherDocs({
                      ...teacherDocs,
                      inventoryItems: teacherDocs.inventoryItems.map((r) =>
                        r.id === it.id ? { ...r, namaBarang: e.target.value } : r
                      ),
                    })
                  }
                  className="sm:col-span-5 px-2.5 py-1.5 border border-slate-300 rounded"
                />
                <input
                  type="number"
                  min={0}
                  value={it.jumlah}
                  onChange={(e) =>
                    updateTeacherDocs({
                      ...teacherDocs,
                      inventoryItems: teacherDocs.inventoryItems.map((r) =>
                        r.id === it.id ? { ...r, jumlah: Math.max(0, Number(e.target.value) || 0) } : r
                      ),
                    })
                  }
                  className="sm:col-span-2 px-2 py-1.5 border border-slate-300 rounded font-mono"
                />
                <select
                  value={it.kondisi}
                  onChange={(e) =>
                    updateTeacherDocs({
                      ...teacherDocs,
                      inventoryItems: teacherDocs.inventoryItems.map((r) =>
                        r.id === it.id
                          ? { ...r, kondisi: e.target.value as 'Baik' | 'Rusak Ringan' | 'Rusak Berat' }
                          : r
                      ),
                    })
                  }
                  className="sm:col-span-2 px-2 py-1.5 border border-slate-300 rounded bg-white"
                >
                  <option value="Baik">Baik</option>
                  <option value="Rusak Ringan">Rusak Ringan</option>
                  <option value="Rusak Berat">Rusak Berat</option>
                </select>
                <input
                  type="text"
                  placeholder="Keterangan"
                  value={it.keterangan}
                  onChange={(e) =>
                    updateTeacherDocs({
                      ...teacherDocs,
                      inventoryItems: teacherDocs.inventoryItems.map((r) =>
                        r.id === it.id ? { ...r, keterangan: e.target.value } : r
                      ),
                    })
                  }
                  className="sm:col-span-2 px-2 py-1.5 border border-slate-300 rounded"
                />
                <button
                  type="button"
                  onClick={() =>
                    updateTeacherDocs({
                      ...teacherDocs,
                      inventoryItems: teacherDocs.inventoryItems.filter((r) => r.id !== it.id),
                    })
                  }
                  className="sm:col-span-1 p-1.5 text-slate-400 hover:text-red-600 justify-self-center"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>

          {/* Catatan BK */}
          <div className="pt-3 border-t border-slate-200 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-[#0F294A]">3. Catatan Bimbingan Konseling (BK) Siswa</span>
              <button
                type="button"
                onClick={() =>
                  updateTeacherDocs({
                    ...teacherDocs,
                    bkRecords: [
                      ...teacherDocs.bkRecords,
                      {
                        id: `bk-${Date.now().toString(36)}`,
                        tanggal: new Date().toISOString().slice(0, 10),
                        namaSiswa: '',
                        permasalahan: '',
                        tindakLanjut: '',
                      },
                    ],
                  })
                }
                className="inline-flex items-center gap-1 px-2.5 py-1 font-semibold text-white bg-[#0F294A] rounded"
              >
                <Plus className="w-3 h-3" />
                <span>Tambah Catatan BK</span>
              </button>
            </div>
            {teacherDocs.bkRecords.map((bk) => (
              <div key={bk.id} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                <input
                  type="date"
                  value={bk.tanggal}
                  onChange={(e) =>
                    updateTeacherDocs({
                      ...teacherDocs,
                      bkRecords: teacherDocs.bkRecords.map((r) =>
                        r.id === bk.id ? { ...r, tanggal: e.target.value } : r
                      ),
                    })
                  }
                  className="sm:col-span-2 px-2 py-1.5 border border-slate-300 rounded font-mono"
                />
                <input
                  type="text"
                  placeholder="Nama siswa"
                  value={bk.namaSiswa}
                  onChange={(e) =>
                    updateTeacherDocs({
                      ...teacherDocs,
                      bkRecords: teacherDocs.bkRecords.map((r) =>
                        r.id === bk.id ? { ...r, namaSiswa: e.target.value } : r
                      ),
                    })
                  }
                  className="sm:col-span-3 px-2 py-1.5 border border-slate-300 rounded"
                />
                <input
                  type="text"
                  placeholder="Permasalahan / catatan"
                  value={bk.permasalahan}
                  onChange={(e) =>
                    updateTeacherDocs({
                      ...teacherDocs,
                      bkRecords: teacherDocs.bkRecords.map((r) =>
                        r.id === bk.id ? { ...r, permasalahan: e.target.value } : r
                      ),
                    })
                  }
                  className="sm:col-span-3 px-2 py-1.5 border border-slate-300 rounded"
                />
                <input
                  type="text"
                  placeholder="Tindak lanjut pembinaan"
                  value={bk.tindakLanjut}
                  onChange={(e) =>
                    updateTeacherDocs({
                      ...teacherDocs,
                      bkRecords: teacherDocs.bkRecords.map((r) =>
                        r.id === bk.id ? { ...r, tindakLanjut: e.target.value } : r
                      ),
                    })
                  }
                  className="sm:col-span-3 px-2 py-1.5 border border-slate-300 rounded"
                />
                <button
                  type="button"
                  onClick={() =>
                    updateTeacherDocs({
                      ...teacherDocs,
                      bkRecords: teacherDocs.bkRecords.filter((r) => r.id !== bk.id),
                    })
                  }
                  className="sm:col-span-1 p-1.5 text-slate-400 hover:text-red-600 justify-self-center"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
