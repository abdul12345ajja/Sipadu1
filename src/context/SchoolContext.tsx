import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import type { Jenjang } from '../types/perangkatAjar.ts';
import type {
  ActiveSchoolPrintContext,
  KopSuratConfig,
  PaperSize,
  PpdbApplicant,
  PpdbStatus,
  PrincipalDocsInput,
  SchoolSettings,
  StudentMasterEntry,
  TeacherDocsInput,
  TeacherMasterEntry,
  TeacherRoleInput,
} from '../types/schoolAdmin.ts';
import {
  buildProportionalExamQuestions,
  buildSyncedPromesRows,
  getActiveSemesterRichBabs,
  reconcileBabJpsToTotal,
} from '../data/curriculumCatalog.ts';
import { resolveCurriculumAllocation } from '../data/curriculumStructure.ts';
import { resolveFaseDanKelas } from '../utils/curriculum.ts';
import {
  getGuruKelasSubjectsForClass,
  getPermittedTeacherTypes,
} from '../utils/schoolGovernance.ts';
import {
  DEFAULT_PROTA_GANJIL,
  DEFAULT_PROTA_GENAP,
  loadKopSuratConfig,
  loadMasterStudents,
  loadMasterTeachers,
  loadPaperSize,
  loadPpdbApplicants,
  loadPrincipalDocsInput,
  loadSchoolSettings,
  loadSelectedTeacherId,
  loadTeacherDocsInput,
  loadTeacherRoleInput,
  saveKopSuratConfig,
  saveMasterStudents,
  saveMasterTeachers,
  savePaperSize,
  savePpdbApplicants,
  savePrincipalDocsInput,
  saveSchoolSettings,
  saveSelectedTeacherId,
  saveTeacherDocsInput,
  saveTeacherRoleInput,
} from '../utils/schoolStorage.ts';

export interface NpsnLookupFeedback {
  found: boolean;
  message: string;
}

interface SchoolContextValue {
  schoolSettings: SchoolSettings;
  kopSurat: KopSuratConfig;
  masterTeachers: TeacherMasterEntry[];
  masterStudents: StudentMasterEntry[];
  selectedTeacherId: string;
  teacherRoleInput: TeacherRoleInput;
  principalDocs: PrincipalDocsInput;
  teacherDocs: TeacherDocsInput;
  ppdbApplicants: PpdbApplicant[];
  paperSize: PaperSize;
  activeContext: ActiveSchoolPrintContext;
  updateSchoolSettings: (next: SchoolSettings) => void;
  updateKopSurat: (next: KopSuratConfig) => void;
  addMasterTeacher: (entry: TeacherMasterEntry) => void;
  updateMasterTeacher: (entry: TeacherMasterEntry) => void;
  removeMasterTeacher: (id: string) => void;
  bulkUpsertMasterTeachers: (entries: TeacherMasterEntry[], mode: 'merge' | 'replace') => void;
  clearMasterTeachers: () => void;
  addMasterStudent: (entry: StudentMasterEntry) => void;
  bulkUpsertMasterStudents: (entries: StudentMasterEntry[], mode: 'merge' | 'replace') => void;
  removeMasterStudent: (id: string) => void;
  clearMasterStudents: () => void;
  selectTeacherId: (id: string) => void;
  updateTeacherRoleInput: (next: TeacherRoleInput) => void;
  updatePrincipalDocs: (next: PrincipalDocsInput) => void;
  updateTeacherDocs: (next: TeacherDocsInput) => void;
  addPpdbApplicant: (applicant: PpdbApplicant) => void;
  updatePpdbApplicantStatus: (id: string, status: PpdbStatus, catatanPanitia?: string) => void;
  removePpdbApplicant: (id: string) => void;
  promotePpdbApplicantToStudent: (id: string, kelasRombel: string) => void;
  updatePaperSize: (next: PaperSize) => void;
  applyDapodikEmisImport: (payload: {
    principalUpdate: Partial<SchoolSettings>;
    teachers: TeacherMasterEntry[];
    students: StudentMasterEntry[];
  }) => void;
  fetchAndSyncByNpsn: (rawNpsn: string) => Promise<NpsnLookupFeedback>;
}

const SchoolContext = createContext<SchoolContextValue | null>(null);

export const SchoolProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [schoolSettings, setSchoolSettings] = useState<SchoolSettings>(() => loadSchoolSettings());
  const [kopSurat, setKopSurat] = useState<KopSuratConfig>(() => loadKopSuratConfig());
  const [masterTeachers, setMasterTeachers] = useState<TeacherMasterEntry[]>(() =>
    loadMasterTeachers()
  );
  const [masterStudents, setMasterStudents] = useState<StudentMasterEntry[]>(() =>
    loadMasterStudents()
  );
  const [selectedTeacherId, setSelectedTeacherId] = useState<string>(() =>
    loadSelectedTeacherId()
  );
  const [teacherRoleInput, setTeacherRoleInput] = useState<TeacherRoleInput>(() =>
    loadTeacherRoleInput()
  );
  const [principalDocs, setPrincipalDocs] = useState<PrincipalDocsInput>(() =>
    loadPrincipalDocsInput()
  );
  const [teacherDocs, setTeacherDocs] = useState<TeacherDocsInput>(() => loadTeacherDocsInput());
  const [ppdbApplicants, setPpdbApplicants] = useState<PpdbApplicant[]>(() => loadPpdbApplicants());
  const [paperSize, setPaperSize] = useState<PaperSize>(() => loadPaperSize());

  const computeEffectiveWeeks = useCallback(
    (docs: TeacherDocsInput, semester: TeacherRoleInput['semester']) => {
      const months =
        semester === 'Ganjil'
          ? docs.protaMonthsGanjil.length > 0
            ? docs.protaMonthsGanjil
            : DEFAULT_PROTA_GANJIL
          : docs.protaMonthsGenap.length > 0
            ? docs.protaMonthsGenap
            : DEFAULT_PROTA_GENAP;
      const eff = months.reduce(
        (sum, m) => sum + Math.max(0, m.jumlahMinggu - m.mingguTidakEfektif),
        0
      );
      return { months, effWeeks: Math.max(1, eff) };
    },
    []
  );

  const buildAutoCurriculumDocs = useCallback(
    (
      roleInput: TeacherRoleInput,
      baseDocs: TeacherDocsInput,
      options: { preserveCustomBabCount?: boolean } = {}
    ): TeacherDocsInput => {
      const safeMapel = roleInput.mataPelajaran.trim();
      if (!safeMapel) return baseDocs;
      const { months, effWeeks } = computeEffectiveWeeks(baseDocs, roleInput.semester);
      const jpPerMinggu = Math.max(
        1,
        roleInput.jpPerMinggu ||
          resolveCurriculumAllocation(
            roleInput.jenjang,
            roleInput.fase,
            roleInput.kelas,
            safeMapel,
            roleInput.semester
          ).jpPerMinggu
      );
      const targetSemesterJp = effWeeks * jpPerMinggu;

      const richBabs = getActiveSemesterRichBabs(
        roleInput.jenjang,
        roleInput.fase,
        roleInput.kelas,
        safeMapel,
        roleInput.semester,
        jpPerMinggu,
        targetSemesterJp,
        options.preserveCustomBabCount && baseDocs.babUnits.length > 0
          ? reconcileBabJpsToTotal(baseDocs.babUnits, targetSemesterJp)
          : undefined
      );

      const nextBabUnits = richBabs.map((b, idx) => ({
        id: `bab-auto-${roleInput.semester.toLowerCase()}-${idx + 1}`,
        babLabel: b.babLabel,
        judulBab: b.judulBab,
        elemenCp: b.elemenCp,
        subMateri: b.subMateri,
        tujuanPembelajaran: b.tujuanPembelajaran,
        jp: b.jp,
        kegiatanPendahuluan: b.kegiatanPendahuluan,
        kegiatanInti: b.kegiatanInti,
        kegiatanPenutup: b.kegiatanPenutup,
        diferensiasi: b.diferensiasi,
        rubrikAsesmen: b.rubrikAsesmen,
      }));

      const syncedPromes = buildSyncedPromesRows(richBabs, months, jpPerMinggu);
      const nextPromesRows = syncedPromes.map((sr, idx) => ({
        id: `pr-auto-${idx}`,
        babLabel: richBabs[idx]?.babLabel || `Bab ${idx + 1}`,
        tujuanPembelajaran: sr.uraian,
        jp: sr.jpNumber,
        cells: sr.cells,
      }));

      const shouldAutoQuestions =
        baseDocs.examQuestions.length === 0 ||
        baseDocs.examQuestions.every((q) => q.id.startsWith('q-auto-')) ||
        !options.preserveCustomBabCount;

      const nextExamQuestions = shouldAutoQuestions
        ? buildProportionalExamQuestions(richBabs, safeMapel, roleInput.kelas || 'Kelas 1')
        : baseDocs.examQuestions;

      return {
        ...baseDocs,
        babUnits: nextBabUnits,
        promesRows: nextPromesRows,
        examQuestions: nextExamQuestions,
      };
    },
    [computeEffectiveWeeks]
  );

  const updateSchoolSettings = useCallback(
    (next: SchoolSettings) => {
      setSchoolSettings(next);
      saveSchoolSettings(next);

      if (
        next.tahunAjaran !== teacherRoleInput.tahunAjaran ||
        next.semester !== teacherRoleInput.semester
      ) {
        const semesterChanged = next.semester !== teacherRoleInput.semester;
        const { effWeeks } = computeEffectiveWeeks(teacherDocs, next.semester);
        const alloc = teacherRoleInput.mataPelajaran.trim()
          ? resolveCurriculumAllocation(
              teacherRoleInput.jenjang,
              teacherRoleInput.fase,
              teacherRoleInput.kelas,
              teacherRoleInput.mataPelajaran,
              next.semester
            )
          : null;
        const jpPerMinggu = teacherRoleInput.jpPerMinggu || alloc?.jpPerMinggu || 0;
        const syncedTeacher: TeacherRoleInput = {
          ...teacherRoleInput,
          tahunAjaran: next.tahunAjaran,
          semester: next.semester,
          jpPerMinggu,
          alokasiWaktuJp: jpPerMinggu > 0 ? effWeeks * jpPerMinggu : teacherRoleInput.alokasiWaktuJp,
        };
        setTeacherRoleInput(syncedTeacher);
        saveTeacherRoleInput(syncedTeacher);

        if (semesterChanged && syncedTeacher.mataPelajaran.trim()) {
          const refreshedDocs = buildAutoCurriculumDocs(syncedTeacher, teacherDocs);
          setTeacherDocs(refreshedDocs);
          saveTeacherDocsInput(refreshedDocs);
        }
      }
    },
    [buildAutoCurriculumDocs, computeEffectiveWeeks, teacherDocs, teacherRoleInput]
  );

  const updateKopSurat = useCallback((next: KopSuratConfig) => {
    setKopSurat(next);
    saveKopSuratConfig(next);
  }, []);

  const addMasterTeacher = useCallback((entry: TeacherMasterEntry) => {
    setMasterTeachers((prev) => {
      const next = [...prev, entry];
      saveMasterTeachers(next);
      return next;
    });
  }, []);

  const updateMasterTeacher = useCallback((entry: TeacherMasterEntry) => {
    setMasterTeachers((prev) => {
      const next = prev.map((t) => (t.id === entry.id ? entry : t));
      saveMasterTeachers(next);
      return next;
    });
  }, []);

  const removeMasterTeacher = useCallback(
    (id: string) => {
      setMasterTeachers((prev) => {
        const next = prev.filter((t) => t.id !== id);
        saveMasterTeachers(next);
        if (selectedTeacherId === id) {
          const fallbackId = next[0]?.id ?? '';
          setSelectedTeacherId(fallbackId);
          saveSelectedTeacherId(fallbackId);
        }
        return next;
      });
    },
    [selectedTeacherId]
  );

  const bulkUpsertMasterTeachers = useCallback(
    (entries: TeacherMasterEntry[], mode: 'merge' | 'replace') => {
      if (entries.length === 0) return;
      setMasterTeachers((prev) => {
        let next: TeacherMasterEntry[];
        if (mode === 'replace') {
          next = entries;
        } else {
          const byKey = new Map<string, TeacherMasterEntry>();
          prev.forEach((t) => {
            const key = (t.nikNip || t.namaGuru).trim().toLowerCase();
            byKey.set(key, t);
          });
          entries.forEach((t) => {
            const key = (t.nikNip || t.namaGuru).trim().toLowerCase();
            const existing = byKey.get(key);
            byKey.set(key, existing ? { ...existing, ...t, id: existing.id } : t);
          });
          next = Array.from(byKey.values());
        }
        saveMasterTeachers(next);
        if (!next.some((t) => t.id === selectedTeacherId) && next[0]) {
          setSelectedTeacherId(next[0].id);
          saveSelectedTeacherId(next[0].id);
        }
        return next;
      });
    },
    [selectedTeacherId]
  );

  const clearMasterTeachers = useCallback(() => {
    setMasterTeachers([]);
    saveMasterTeachers([]);
    setSelectedTeacherId('');
    saveSelectedTeacherId('');
  }, []);

  const addMasterStudent = useCallback((entry: StudentMasterEntry) => {
    setMasterStudents((prev) => {
      const next = [...prev, entry];
      saveMasterStudents(next);
      return next;
    });
  }, []);

  const bulkUpsertMasterStudents = useCallback(
    (entries: StudentMasterEntry[], mode: 'merge' | 'replace') => {
      if (entries.length === 0) return;
      setMasterStudents((prev) => {
        let next: StudentMasterEntry[];
        if (mode === 'replace') {
          next = entries;
        } else {
          const byKey = new Map<string, StudentMasterEntry>();
          prev.forEach((s) => {
            const key = (s.nisn || s.nis || s.namaSiswa).trim().toLowerCase();
            byKey.set(key, s);
          });
          entries.forEach((s) => {
            const key = (s.nisn || s.nis || s.namaSiswa).trim().toLowerCase();
            const existing = byKey.get(key);
            byKey.set(key, existing ? { ...existing, ...s, id: existing.id } : s);
          });
          next = Array.from(byKey.values());
        }
        saveMasterStudents(next);
        return next;
      });
    },
    []
  );

  const removeMasterStudent = useCallback((id: string) => {
    setMasterStudents((prev) => {
      const next = prev.filter((s) => s.id !== id);
      saveMasterStudents(next);
      return next;
    });
  }, []);

  const clearMasterStudents = useCallback(() => {
    setMasterStudents([]);
    saveMasterStudents([]);
  }, []);

  const selectTeacherId = useCallback((id: string) => {
    setSelectedTeacherId(id);
    saveSelectedTeacherId(id);
  }, []);

  const updateTeacherRoleInput = useCallback(
    (next: TeacherRoleInput) => {
      const permittedTypes = getPermittedTeacherTypes(next.jenjang);
      const coercedType = permittedTypes.includes(next.teacherType)
        ? next.teacherType
        : permittedTypes[0];

      let nextMapel = next.mataPelajaran;
      if (coercedType === 'wali_kelas') {
        const allowedWaliSubjects = getGuruKelasSubjectsForClass(next.jenjang, next.kelas);
        if (!allowedWaliSubjects.includes(nextMapel)) {
          nextMapel = allowedWaliSubjects[0] ?? 'Pendidikan Pancasila';
        }
      }

      const curriculumChanged =
        next.jenjang !== teacherRoleInput.jenjang ||
        next.fase !== teacherRoleInput.fase ||
        next.kelas !== teacherRoleInput.kelas ||
        nextMapel !== teacherRoleInput.mataPelajaran ||
        next.semester !== teacherRoleInput.semester;

      const jpPerMingguChanged =
        !curriculumChanged && next.jpPerMinggu !== teacherRoleInput.jpPerMinggu;

      const userOverrodeTotalJpOnly =
        !curriculumChanged &&
        !jpPerMingguChanged &&
        next.alokasiWaktuJp !== teacherRoleInput.alokasiWaktuJp;

      const { effWeeks } = computeEffectiveWeeks(teacherDocs, next.semester);
      let nextJpPerMinggu = next.jpPerMinggu;
      let nextAlokasiWaktuJp = next.alokasiWaktuJp;

      if (!userOverrodeTotalJpOnly && nextMapel.trim()) {
        const alloc = resolveCurriculumAllocation(
          next.jenjang,
          next.fase,
          next.kelas,
          nextMapel,
          next.semester
        );
        if (curriculumChanged || !nextJpPerMinggu) {
          nextJpPerMinggu = alloc.jpPerMinggu;
          nextAlokasiWaktuJp = effWeeks * alloc.jpPerMinggu;
        } else if (jpPerMingguChanged) {
          nextAlokasiWaktuJp = effWeeks * Math.max(1, nextJpPerMinggu);
        } else if (!nextAlokasiWaktuJp) {
          nextAlokasiWaktuJp = effWeeks * nextJpPerMinggu;
        }
      }

      const normalizedNext: TeacherRoleInput = {
        ...next,
        teacherType: coercedType,
        mataPelajaran: nextMapel,
        jpPerMinggu: nextJpPerMinggu,
        alokasiWaktuJp: nextAlokasiWaktuJp,
      };
      setTeacherRoleInput(normalizedNext);
      saveTeacherRoleInput(normalizedNext);

      // Auto-populate CP/TP/ATP/Bab, Prota-synced Promes, and Paket Soal on subject/kelas/semester change
      if ((curriculumChanged || jpPerMingguChanged) && nextMapel.trim()) {
        const refreshedDocs = buildAutoCurriculumDocs(normalizedNext, teacherDocs, {
          preserveCustomBabCount: jpPerMingguChanged,
        });
        setTeacherDocs(refreshedDocs);
        saveTeacherDocsInput(refreshedDocs);
      }

      if (
        normalizedNext.tahunAjaran !== schoolSettings.tahunAjaran ||
        normalizedNext.semester !== schoolSettings.semester
      ) {
        const syncedSchool: SchoolSettings = {
          ...schoolSettings,
          tahunAjaran: normalizedNext.tahunAjaran,
          semester: normalizedNext.semester,
        };
        setSchoolSettings(syncedSchool);
        saveSchoolSettings(syncedSchool);
      }
    },
    [
      buildAutoCurriculumDocs,
      computeEffectiveWeeks,
      schoolSettings,
      teacherDocs,
      teacherRoleInput,
    ]
  );

  const updatePrincipalDocs = useCallback((next: PrincipalDocsInput) => {
    setPrincipalDocs(next);
    savePrincipalDocsInput(next);
  }, []);

  const updateTeacherDocs = useCallback(
    (next: TeacherDocsInput) => {
      const protaChanged =
        next.protaMonthsGanjil !== teacherDocs.protaMonthsGanjil ||
        next.protaMonthsGenap !== teacherDocs.protaMonthsGenap;

      let finalDocs = next;
      if (protaChanged && teacherRoleInput.mataPelajaran.trim()) {
        const { months, effWeeks } = computeEffectiveWeeks(next, teacherRoleInput.semester);
        const jpPerMinggu = Math.max(1, teacherRoleInput.jpPerMinggu || 3);
        const targetSemesterJp = effWeeks * jpPerMinggu;

        if (teacherRoleInput.alokasiWaktuJp !== targetSemesterJp) {
          const nextRoleInput: TeacherRoleInput = {
            ...teacherRoleInput,
            alokasiWaktuJp: targetSemesterJp,
          };
          setTeacherRoleInput(nextRoleInput);
          saveTeacherRoleInput(nextRoleInput);
        }

        const reconciledBabs =
          next.babUnits.length > 0
            ? reconcileBabJpsToTotal(next.babUnits, targetSemesterJp)
            : next.babUnits;

        const autoOrEmptyPromes =
          next.promesRows.length === 0 ||
          next.promesRows.every((r) => r.id.startsWith('pr-auto-'));

        let nextPromesRows = next.promesRows;
        if (autoOrEmptyPromes) {
          const richForPromes = getActiveSemesterRichBabs(
            teacherRoleInput.jenjang,
            teacherRoleInput.fase,
            teacherRoleInput.kelas,
            teacherRoleInput.mataPelajaran,
            teacherRoleInput.semester,
            jpPerMinggu,
            targetSemesterJp,
            reconciledBabs.length > 0 ? reconciledBabs : undefined
          );
          const synced = buildSyncedPromesRows(richForPromes, months, jpPerMinggu);
          nextPromesRows = synced.map((sr, idx) => ({
            id: `pr-auto-${idx}`,
            babLabel: richForPromes[idx]?.babLabel || `Bab ${idx + 1}`,
            tujuanPembelajaran: sr.uraian,
            jp: sr.jpNumber,
            cells: sr.cells,
          }));
        }

        finalDocs = {
          ...next,
          babUnits: reconciledBabs,
          promesRows: nextPromesRows,
        };
      }

      setTeacherDocs(finalDocs);
      saveTeacherDocsInput(finalDocs);
    },
    [computeEffectiveWeeks, teacherDocs, teacherRoleInput]
  );

  const addPpdbApplicant = useCallback((applicant: PpdbApplicant) => {
    setPpdbApplicants((prev) => {
      const next = [applicant, ...prev];
      savePpdbApplicants(next);
      return next;
    });
  }, []);

  const updatePpdbApplicantStatus = useCallback(
    (id: string, status: PpdbStatus, catatanPanitia?: string) => {
      setPpdbApplicants((prev) => {
        const next = prev.map((a) =>
          a.id === id
            ? {
                ...a,
                statusSeleksi: status,
                catatanPanitia: catatanPanitia !== undefined ? catatanPanitia : a.catatanPanitia,
              }
            : a
        );
        savePpdbApplicants(next);
        return next;
      });
    },
    []
  );

  const removePpdbApplicant = useCallback((id: string) => {
    setPpdbApplicants((prev) => {
      const next = prev.filter((a) => a.id !== id);
      savePpdbApplicants(next);
      return next;
    });
  }, []);

  const promotePpdbApplicantToStudent = useCallback(
    (id: string, kelasRombel: string) => {
      const target = ppdbApplicants.find((a) => a.id === id);
      if (!target) return;
      const entry: StudentMasterEntry = {
        id: `PD-PPDB-${target.id}`,
        nisn: target.nisn || target.nik,
        namaSiswa: target.namaLengkap,
        jenisKelamin: target.jenisKelamin,
        kelasRombel: kelasRombel.trim() || 'Kelas Baru',
      };
      setMasterStudents((prev) => {
        const exists = prev.some(
          (s) => s.id === entry.id || (s.nisn && entry.nisn && s.nisn === entry.nisn)
        );
        if (exists) return prev;
        const next = [...prev, entry];
        saveMasterStudents(next);
        return next;
      });
    },
    [ppdbApplicants]
  );

  const updatePaperSize = useCallback((next: PaperSize) => {
    setPaperSize(next);
    savePaperSize(next);
  }, []);

  const applyDapodikEmisImport = useCallback(
    (payload: {
      principalUpdate: Partial<SchoolSettings>;
      teachers: TeacherMasterEntry[];
      students: StudentMasterEntry[];
    }) => {
      const nextSettings: SchoolSettings = {
        ...schoolSettings,
        ...payload.principalUpdate,
        jumlahSiswa:
          payload.students.length > 0 ? payload.students.length : schoolSettings.jumlahSiswa,
      };
      updateSchoolSettings(nextSettings);

      if (payload.teachers.length > 0) {
        setMasterTeachers(payload.teachers);
        saveMasterTeachers(payload.teachers);
        setSelectedTeacherId(payload.teachers[0].id);
        saveSelectedTeacherId(payload.teachers[0].id);

        if (principalDocs.teacherAttendance.length === 0) {
          updatePrincipalDocs({
            ...principalDocs,
            teacherAttendance: payload.teachers.map((t) => ({
              id: `att-${t.id}`,
              namaGuru: t.namaGuru,
              nikNip: t.nikNip,
              hadir: 0,
              sakit: 0,
              izin: 0,
              alpa: 0,
            })),
          });
        }
      }

      if (payload.students.length > 0) {
        setMasterStudents(payload.students);
        saveMasterStudents(payload.students);
      }

      const firstTeacher = payload.teachers[0];
      if (firstTeacher) {
        updateTeacherRoleInput({
          ...teacherRoleInput,
          namaGuru: teacherRoleInput.namaGuru || firstTeacher.namaGuru,
          nikNip: teacherRoleInput.nikNip || firstTeacher.nikNip,
          jenjang: firstTeacher.jenjang,
          fase: firstTeacher.fase,
          kelas: firstTeacher.kelas,
          mataPelajaran: firstTeacher.mataPelajaran,
        });
      }
    },
    [
      principalDocs,
      schoolSettings,
      teacherRoleInput,
      updatePrincipalDocs,
      updateSchoolSettings,
      updateTeacherRoleInput,
    ]
  );

  const fetchAndSyncByNpsn = useCallback(
    async (rawNpsn: string): Promise<NpsnLookupFeedback> => {
      const cleanDigits = rawNpsn.replace(/\D+/g, '').slice(0, 8);
      if (!/^\d{8}$/.test(cleanDigits)) {
        return {
          found: false,
          message: 'Masukkan tepat 8 digit angka NPSN sebelum menarik data sekolah.',
        };
      }

      const res = await fetch(`/api/school-npsn?npsn=${encodeURIComponent(cleanDigits)}`, {
        method: 'GET',
        cache: 'no-store',
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        data?: {
          found: boolean;
          npsn: string;
          message?: string;
          namaSekolah?: string;
          jenjang?: Jenjang;
          alamatSekolah?: string;
          desaKelurahan?: string;
          kecamatan?: string;
          kotaKabupaten?: string;
          provinsi?: string;
          statusAkreditasi?: string;
          namaKepalaSekolah?: string;
        };
        error?: string;
      };

      if (!res.ok || !json.ok || !json.data) {
        throw new Error(json.error || 'Gagal menghubungi layanan pencarian NPSN.');
      }

      if (!json.data.found) {
        updateSchoolSettings({ ...schoolSettings, npsn: cleanDigits });
        return {
          found: false,
          message:
            json.data.message ||
            'Profil NPSN belum tersedia di server referensi. Silakan lengkapi profil sekolah secara manual.',
        };
      }

      const d = json.data;
      const nextJenjang = d.jenjang || schoolSettings.jenjang;
      const nextSettings: SchoolSettings = {
        ...schoolSettings,
        npsn: d.npsn,
        namaSekolah: d.namaSekolah || schoolSettings.namaSekolah,
        jenjang: nextJenjang,
        alamatSekolah: d.alamatSekolah || schoolSettings.alamatSekolah,
        desaKelurahan: d.desaKelurahan || schoolSettings.desaKelurahan,
        kecamatan: d.kecamatan || schoolSettings.kecamatan,
        kotaTempatCetak: d.kotaKabupaten || schoolSettings.kotaTempatCetak,
        provinsi: d.provinsi || schoolSettings.provinsi,
        statusAkreditasi: d.statusAkreditasi || schoolSettings.statusAkreditasi,
        namaKepalaSekolah: d.namaKepalaSekolah || schoolSettings.namaKepalaSekolah,
      };
      updateSchoolSettings(nextSettings);

      const resolved = resolveFaseDanKelas(nextJenjang);
      updateTeacherRoleInput({
        ...teacherRoleInput,
        jenjang: nextJenjang,
        fase: resolved.fase,
      });

      return {
        found: true,
        message: `Data sekolah berhasil disinkronkan ke seluruh peran (${nextSettings.namaSekolah || cleanDigits}${nextSettings.kotaTempatCetak ? ` · ${nextSettings.kotaTempatCetak}` : ''}).`,
      };
    },
    [schoolSettings, teacherRoleInput, updateSchoolSettings, updateTeacherRoleInput]
  );

  const activeContext: ActiveSchoolPrintContext = useMemo(() => {
    const permittedTypes = getPermittedTeacherTypes(teacherRoleInput.jenjang);
    const effectiveTeacherType = permittedTypes.includes(teacherRoleInput.teacherType)
      ? teacherRoleInput.teacherType
      : permittedTypes[0];

    const resolvedTeacher: TeacherMasterEntry = {
      id: selectedTeacherId || 'SELF-TEACHER',
      namaGuru: teacherRoleInput.namaGuru,
      nikNip: teacherRoleInput.nikNip,
      jenjang: teacherRoleInput.jenjang,
      fase: teacherRoleInput.fase,
      kelas: teacherRoleInput.kelas,
      mataPelajaran: teacherRoleInput.mataPelajaran,
      teacherType: effectiveTeacherType,
      tugasTambahan:
        effectiveTeacherType === 'wali_kelas' && teacherRoleInput.kelas
          ? `Guru Kelas / Wali ${teacherRoleInput.kelas}`
          : teacherRoleInput.kelas
            ? `Guru Bidang Studi (${teacherRoleInput.kelas})`
            : '',
    };

    return {
      schoolName: schoolSettings.namaSekolah,
      npsn: schoolSettings.npsn,
      alamatSekolah: schoolSettings.alamatSekolah,
      desaKelurahan: schoolSettings.desaKelurahan,
      kecamatan: schoolSettings.kecamatan,
      kotaCetak: schoolSettings.kotaTempatCetak,
      provinsi: schoolSettings.provinsi,
      tanggalCetak: schoolSettings.tanggalCetak,
      tahunAjaran: teacherRoleInput.tahunAjaran || schoolSettings.tahunAjaran,
      semester: teacherRoleInput.semester || schoolSettings.semester,
      jenjang: schoolSettings.jenjang,
      namaKepalaSekolah: schoolSettings.namaKepalaSekolah,
      nipKepalaSekolah: schoolSettings.nipKepalaSekolah,
      statusAkreditasi: schoolSettings.statusAkreditasi,
      jumlahGuru: masterTeachers.length,
      jumlahSiswa: Math.max(schoolSettings.jumlahSiswa, masterStudents.length),
      jumlahRombel: schoolSettings.jumlahRombel ?? 0,
      satuanBiayaBos: schoolSettings.satuanBiayaBos ?? 950000,
      lokasiSekolah: schoolSettings.lokasiSekolah ?? '',
      catatanLokasiSekolah: schoolSettings.catatanLokasiSekolah ?? '',
      kopSurat,
      activeTeacher: resolvedTeacher,
      teacherType: effectiveTeacherType,
      masterTeachers,
      masterStudents,
      alokasiWaktuJp: teacherRoleInput.alokasiWaktuJp,
      jpPerMinggu: teacherRoleInput.jpPerMinggu,
      materiPokok: teacherRoleInput.materiPokok,
      tujuanPembelajaran: teacherRoleInput.tujuanPembelajaran,
      principalDocs,
      teacherDocs,
    };
  }, [
    kopSurat,
    masterStudents,
    masterTeachers,
    principalDocs,
    schoolSettings,
    selectedTeacherId,
    teacherDocs,
    teacherRoleInput,
  ]);

  const value = useMemo<SchoolContextValue>(
    () => ({
      schoolSettings,
      kopSurat,
      masterTeachers,
      masterStudents,
      selectedTeacherId,
      teacherRoleInput,
      principalDocs,
      teacherDocs,
      ppdbApplicants,
      paperSize,
      activeContext,
      updateSchoolSettings,
      updateKopSurat,
      addMasterTeacher,
      updateMasterTeacher,
      removeMasterTeacher,
      bulkUpsertMasterTeachers,
      clearMasterTeachers,
      addMasterStudent,
      bulkUpsertMasterStudents,
      removeMasterStudent,
      clearMasterStudents,
      selectTeacherId,
      updateTeacherRoleInput,
      updatePrincipalDocs,
      updateTeacherDocs,
      addPpdbApplicant,
      updatePpdbApplicantStatus,
      removePpdbApplicant,
      promotePpdbApplicantToStudent,
      updatePaperSize,
      applyDapodikEmisImport,
      fetchAndSyncByNpsn,
    }),
    [
      schoolSettings,
      kopSurat,
      masterTeachers,
      masterStudents,
      selectedTeacherId,
      teacherRoleInput,
      principalDocs,
      teacherDocs,
      ppdbApplicants,
      paperSize,
      activeContext,
      updateSchoolSettings,
      updateKopSurat,
      addMasterTeacher,
      updateMasterTeacher,
      removeMasterTeacher,
      bulkUpsertMasterTeachers,
      clearMasterTeachers,
      addMasterStudent,
      bulkUpsertMasterStudents,
      removeMasterStudent,
      clearMasterStudents,
      selectTeacherId,
      updateTeacherRoleInput,
      updatePrincipalDocs,
      updateTeacherDocs,
      addPpdbApplicant,
      updatePpdbApplicantStatus,
      removePpdbApplicant,
      promotePpdbApplicantToStudent,
      updatePaperSize,
      applyDapodikEmisImport,
      fetchAndSyncByNpsn,
    ]
  );

  return <SchoolContext.Provider value={value}>{children}</SchoolContext.Provider>;
};

export function useSchoolContext(): SchoolContextValue {
  const ctx = useContext(SchoolContext);
  if (!ctx) {
    throw new Error('useSchoolContext harus digunakan di dalam <SchoolProvider>.');
  }
  return ctx;
}
