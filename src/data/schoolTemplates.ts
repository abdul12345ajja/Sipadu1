import type { Jenjang } from '../types/perangkatAjar.ts';
import type {
  ActiveSchoolPrintContext,
  AdminDocumentBlock,
  AdminDocumentTemplateMeta,
  BabUnitEntry,
  DocumentCategory,
  HydratedAdminDocument,
  PromesMatrixMonth,
  PromesMatrixRow,
  StudentMasterEntry,
  TeacherMasterEntry,
  UserRole,
} from '../types/schoolAdmin.ts';
import { getRegulationShortLabel, resolveKepka046SubjectProfile } from '../utils/kepka046.ts';
import { resolveEffectiveLogos } from '../utils/regionalLogos.ts';
import {
  getInstitutionalTerminology,
  isMadrasahJenjang,
  sanitizeTugasTambahanForJenjang,
  supportsWakasek,
} from '../utils/schoolGovernance.ts';
import { computeScopedDocumentId } from '../utils/schoolPricing.ts';
import {
  type RichBabUnit,
  buildProportionalExamQuestions,
  buildSyncedPromesRows,
  getActiveSemesterRichBabs,
  getCurriculumBabCatalog,
  reconcileBabJpsToTotal,
} from './curriculumCatalog.ts';
import { resolveCurriculumAllocation } from './curriculumStructure.ts';
import {
  DEFAULT_PROTA_GANJIL,
  DEFAULT_PROTA_GENAP,
  DEFAULT_TODAY_ISO,
  EMPTY_KOP_SURAT,
  EMPTY_MASTER_STUDENTS,
  EMPTY_MASTER_TEACHERS,
  EMPTY_PRINCIPAL_DOCS_INPUT,
  EMPTY_SCHOOL_SETTINGS,
  EMPTY_TEACHER_DOCS_INPUT,
  EMPTY_TEACHER_ROLE_INPUT,
} from '../utils/schoolStorage.ts';

export {
  DEFAULT_TODAY_ISO,
  EMPTY_KOP_SURAT as DEFAULT_KOP_SURAT,
  EMPTY_MASTER_STUDENTS as DEFAULT_MASTER_STUDENTS,
  EMPTY_MASTER_TEACHERS as DEFAULT_MASTER_TEACHERS,
  EMPTY_SCHOOL_SETTINGS as DEFAULT_SCHOOL_SETTINGS,
  EMPTY_TEACHER_ROLE_INPUT as DEFAULT_TEACHER_ROLE_INPUT,
};

const DOTS = '...........................';

export function blankOr(val: unknown, fallback = DOTS): string {
  const s = String(val ?? '').trim();
  return s.length > 0 ? s : fallback;
}

export function formatRupiahId(n: number): string {
  return `Rp ${new Intl.NumberFormat('id-ID').format(Math.round(n || 0))}`;
}

export const DOCUMENT_TEMPLATES: AdminDocumentTemplateMeta[] = [
  // ================= KEPALA SEKOLAH / MADRASAH (9 DOKUMEN MANAJERIAL KHUSUS) =================
  {
    id: 'ks-rkjm',
    ownerScope: 'principal',
    category: 'ks_perencanaan',
    categoryLabel: 'Perencanaan Sekolah',
    code: 'KS-01',
    title: 'Rencana Kerja Jangka Menengah (RKJM — 4 Tahunan)',
    summary:
      'Dokumen perencanaan strategis 4 tahunan berbasis 8 Standar Nasional Pendidikan dengan target indikator jangka menengah.',
    tier: 'TIER_100K',
    signerMode: 'principal',
  },
  {
    id: 'ks-rkt',
    ownerScope: 'principal',
    category: 'ks_perencanaan',
    categoryLabel: 'Perencanaan Sekolah',
    code: 'KS-02',
    title: 'Rencana Kerja Tahunan (RKT)',
    summary:
      'Program kerja operasional tahunan satuan pendidikan beserta target capaian, penanggung jawab struktural, dan sumber pendanaan.',
    tier: 'TIER_100K',
    signerMode: 'principal',
  },
  {
    id: 'ks-rkas-bos',
    ownerScope: 'principal',
    category: 'ks_perencanaan',
    categoryLabel: 'Perencanaan Sekolah',
    code: 'KS-03',
    title: 'RKAS & Rincian Anggaran Dana BOS',
    summary:
      'Tabel input dinamis uraian belanja, kode rekening, volume, satuan, dan harga satuan dengan hitung otomatis total & saldo BOS.',
    tier: 'TIER_100K',
    signerMode: 'principal',
  },
  {
    id: 'ks-kosp',
    ownerScope: 'principal',
    category: 'ks_perencanaan',
    categoryLabel: 'Perencanaan Sekolah',
    code: 'KS-04',
    title: 'Dokumen 1 Kurikulum Satuan Pendidikan (KSP / KOM)',
    summary:
      'Dokumen 1 KSP/KOM lengkap: Halaman Sampul, Lembar Pengesahan 4 Pihak, Analisis SWOT & Rapor Pendidikan (BAB I–VII), dan 6 Lampiran SK/Rapat/Validasi.',
    tier: 'TIER_100K',
    signerMode: 'principal',
  },
  {
    id: 'ks-sk-struktur',
    ownerScope: 'principal',
    category: 'ks_manajerial',
    categoryLabel: 'Manajerial & Kepegawaian',
    code: 'KS-05',
    title: 'SK Pembagian Tugas Guru & Struktur Organisasi',
    summary:
      'Naskah SK resmi (Menimbang, Mengingat, Memutuskan Diktum I–VI), pemetaan daftar guru, jabatan sesuai jenjang, total JTM, dan Struktur Organisasi.',
    tier: 'TIER_35K',
    signerMode: 'principal',
  },
  {
    id: 'ks-kehadiran-mutasi',
    ownerScope: 'principal',
    category: 'ks_manajerial',
    categoryLabel: 'Manajerial & Kepegawaian',
    code: 'KS-06',
    title: 'Rekapitulasi Kehadiran Guru & Mutasi Siswa',
    summary:
      'Rekap presensi bulanan PTK (Hadir, Sakit, Izin, Alpa, %) serta mutasi masuk/keluar peserta didik L/P per kelas.',
    tier: 'TIER_35K',
    signerMode: 'principal',
  },
  {
    id: 'ks-kaldik-jadwal',
    ownerScope: 'principal',
    category: 'ks_manajerial',
    categoryLabel: 'Manajerial & Kepegawaian',
    code: 'KS-07',
    title: 'Kalender Pendidikan & Jadwal Pelajaran Induk',
    summary:
      'Rekap hari efektif sekolah/madrasah, libur nasional, agenda resmi, dan matriks jadwal pelajaran induk terintegrasi kode guru.',
    tier: 'TIER_35K',
    signerMode: 'principal',
  },
  {
    id: 'ks-supervisi-pkg',
    ownerScope: 'principal',
    category: 'ks_supervisi',
    categoryLabel: 'Supervisi & Evaluasi',
    code: 'KS-08',
    title: 'Instrumen & Hasil Supervisi / PKG Kepala Sekolah',
    summary:
      'Instrumen Pra-Observasi, Observasi Kelas, dan Pasca-Observasi skor 1–4 dengan kalkulasi nilai akhir & predikat PKG.',
    tier: 'TIER_35K',
    signerMode: 'principal',
  },
  {
    id: 'ks-eds-rapor',
    ownerScope: 'principal',
    category: 'ks_supervisi',
    categoryLabel: 'Supervisi & Evaluasi',
    code: 'KS-09',
    title: 'Laporan EDS / Rapor Pendidikan & KIB Sarpras',
    summary:
      'Evaluasi Diri Sekolah berbasis Rapor Pendidikan, tindak lanjut PBD, dan Kartu Inventaris Barang (KIB) sarana satuan pendidikan.',
    tier: 'TIER_100K',
    signerMode: 'principal',
  },

  // ================= GURU (13 DOKUMEN PERANGKAT AJAR LENGKAP) =================
  {
    id: 'gr-cp',
    ownerScope: 'teacher',
    category: 'gr_perencanaan',
    categoryLabel: 'Perencanaan Pembelajaran',
    code: 'GR-01',
    title: 'Capaian Pembelajaran (CP) & Analisis Elemen',
    summary:
      'Pemetaan Capaian Pembelajaran per Fase, elemen resmi mata pelajaran, serta uraian kompetensi per Bab materi.',
    tier: 'TIER_2K',
    signerMode: 'both',
  },
  {
    id: 'gr-tp',
    ownerScope: 'teacher',
    category: 'gr_perencanaan',
    categoryLabel: 'Perencanaan Pembelajaran',
    code: 'GR-02',
    title: 'Tujuan Pembelajaran (TP) Rinci per Bab',
    summary:
      'Perumusan Tujuan Pembelajaran operasional berbasis Bab/Unit lengkap dengan sub-materi pokok dan indikator ketercapaian.',
    tier: 'TIER_3K',
    signerMode: 'both',
  },
  {
    id: 'gr-atp',
    ownerScope: 'teacher',
    category: 'gr_perencanaan',
    categoryLabel: 'Perencanaan Pembelajaran',
    code: 'GR-03',
    title: 'Alur Tujuan Pembelajaran (ATP) / Silabus',
    summary:
      'Sistematika alur Bab, sub-materi, tujuan pembelajaran, strategi diferensiasi, dan alokasi JP per semester.',
    tier: 'TIER_4K',
    signerMode: 'both',
  },
  {
    id: 'gr-prota',
    ownerScope: 'teacher',
    category: 'gr_perencanaan',
    categoryLabel: 'Perencanaan Pembelajaran',
    code: 'GR-04',
    title: 'Program Tahunan (Prota) & Pekan Efektif',
    summary:
      'Perhitungan Minggu Efektif, Minggu Tidak Efektif (STS/SAS/Libur), serta distribusi JP per Bab dalam 1 tahun ajaran.',
    tier: 'TIER_3K',
    signerMode: 'both',
  },
  {
    id: 'gr-promes',
    ownerScope: 'teacher',
    category: 'gr_perencanaan',
    categoryLabel: 'Perencanaan Pembelajaran',
    code: 'GR-05',
    title: 'Program Semester (Promes) Matriks Kalender',
    summary:
      'Matriks kalender pendidikan 6 bulan × 5 minggu terarsir sesuai pekan efektif mengajar, STS, dan SAS.',
    tier: 'TIER_3K',
    signerMode: 'both',
  },
  {
    id: 'gr-modul-ajar',
    ownerScope: 'teacher',
    category: 'gr_perencanaan',
    categoryLabel: 'Perencanaan Pembelajaran',
    code: 'GR-06',
    title: 'Modul Ajar / RPP Mendalam (plus LKPD & Rubrik)',
    summary:
      'Uraian rinci per Bab meliputi sub-materi, pendahuluan, kegiatan inti berdiferensiasi, penutup, LKPD, dan rubrik berbobot.',
    tier: 'TIER_15K',
    signerMode: 'both',
  },
  {
    id: 'gr-kktp',
    ownerScope: 'teacher',
    category: 'gr_perencanaan',
    categoryLabel: 'Perencanaan Pembelajaran',
    code: 'GR-07',
    title: 'Kriteria Ketercapaian Tujuan Pembelajaran (KKTP)',
    summary:
      'Rubrik deskripsi kompetensi per Bab dan skala interval nilai 4 tingkat beserta tindak lanjut ketuntasan murid.',
    tier: 'TIER_8K',
    signerMode: 'both',
  },
  {
    id: 'gr-jadwal-mengajar',
    ownerScope: 'teacher',
    category: 'gr_pelaksanaan',
    categoryLabel: 'Pelaksanaan & Jurnal',
    code: 'GR-08',
    title: 'Jadwal Mengajar Guru per Rombel (Gratis)',
    summary:
      'Jadwal tatap muka guru per Hari, Jam ke-, Waktu, Mata Pelajaran, dan Kelas/Rombel — gratis cetak & unduh PDF tanpa bayar.',
    tier: 'FREE',
    signerMode: 'both',
  },
  {
    id: 'gr-jurnal-harian',
    ownerScope: 'teacher',
    category: 'gr_pelaksanaan',
    categoryLabel: 'Pelaksanaan & Jurnal',
    code: 'GR-09',
    title: 'Jurnal Harian Mengajar Guru',
    summary:
      'Catatan pelaksanaan KBM per pertemuan berisi Bab/Sub-Materi, TP tercapai, presensi kelas, dan refleksi pembelajaran.',
    tier: 'TIER_8K',
    signerMode: 'both',
  },
  {
    id: 'gr-absensi-nilai',
    ownerScope: 'teacher',
    category: 'gr_pelaksanaan',
    categoryLabel: 'Pelaksanaan & Jurnal',
    code: 'GR-10',
    title: 'Presensi & Daftar Nilai Peserta Didik',
    summary:
      'Format daftar hadir kelas dan rekap nilai Formatif, Sumatif Lingkup Materi, dan SAS otomatis dari Master Siswa.',
    tier: 'TIER_3K',
    signerMode: 'both',
  },
  {
    id: 'gr-paket-soal',
    ownerScope: 'teacher',
    category: 'gr_asesmen',
    categoryLabel: 'Asesmen & Evaluasi',
    code: 'GR-11',
    title: 'Kisi-Kisi & Paket Soal Ujian Lengkap',
    summary:
      'Satu kesatuan utuh: (1) Kisi-kisi Level C1–C6, (2) Naskah Soal PG & Uraian, (3) Kunci & Penskoran, (4) Format Analisis.',
    tier: 'TIER_15K',
    signerMode: 'both',
  },
  {
    id: 'gr-analisis-remedial',
    ownerScope: 'teacher',
    category: 'gr_asesmen',
    categoryLabel: 'Asesmen & Evaluasi',
    code: 'GR-12',
    title: 'Analisis Hasil Ulangan, Remedial & Pengayaan',
    summary:
      'Rekapitulasi ketuntasan klasikal per siswa, analisis daya serap butir soal, dan program tindak lanjut remedial/pengayaan.',
    tier: 'TIER_8K',
    signerMode: 'both',
  },
  {
    id: 'gr-walikelas-bk',
    ownerScope: 'teacher',
    category: 'gr_walikelas',
    categoryLabel: 'Wali Kelas & BK',
    code: 'GR-13',
    title: 'Administrasi Wali Kelas & Catatan BK',
    summary:
      'Denah Tempat Duduk siswa per meja, Buku Inventaris Ruang Kelas, serta Catatan Bimbingan Konseling / Kasus Siswa.',
    tier: 'TIER_8K',
    signerMode: 'both',
  },
];

export function getCategoriesForRole(
  role: UserRole
): Array<{ id: DocumentCategory; label: string }> {
  if (role === 'principal') {
    return [
      { id: 'all', label: 'Semua Dokumen Manajerial' },
      { id: 'ks_perencanaan', label: 'Perencanaan Sekolah' },
      { id: 'ks_manajerial', label: 'Manajerial & Kepegawaian' },
      { id: 'ks_supervisi', label: 'Supervisi & Evaluasi' },
    ];
  }

  if (role === 'operator' || role === 'siapbos') {
    return [];
  }

  return [
    { id: 'all', label: 'Semua Dokumen Guru (13)' },
    { id: 'gr_perencanaan', label: 'Perencanaan Pembelajaran (7)' },
    { id: 'gr_pelaksanaan', label: 'Pelaksanaan & Jurnal (3)' },
    { id: 'gr_asesmen', label: 'Asesmen & Evaluasi (2)' },
    { id: 'gr_walikelas', label: 'Wali Kelas & BK (1)' },
  ];
}

export function formatIndonesianDate(isoDate: string): string {
  if (!isoDate.trim()) return DOTS;
  const parsed = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) {
    return DOTS;
  }
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(parsed);
}

export function resolveClassStudents(
  masterStudents: StudentMasterEntry[] | undefined,
  kelasTarget: string
): StudentMasterEntry[] {
  const pool = masterStudents ?? [];
  if (pool.length === 0) return [];
  const targetNorm = kelasTarget.trim().toLowerCase();
  if (!targetNorm) return pool;
  const exactOrPrefix = pool.filter((s) => {
    const k = s.kelasRombel.trim().toLowerCase();
    return k === targetNorm || k.startsWith(targetNorm) || targetNorm.startsWith(k);
  });
  return exactOrPrefix.length > 0 ? exactOrPrefix : pool;
}

export function buildSchoolLocationLine(ctx: ActiveSchoolPrintContext): string {
  const parts = [
    ctx.alamatSekolah,
    ctx.desaKelurahan ? `Kel./Desa ${ctx.desaKelurahan}` : '',
    ctx.kecamatan,
    ctx.kotaCetak,
    ctx.provinsi,
  ]
    .map((v) => (v || '').trim())
    .filter(Boolean);
  return parts.length > 0 ? Array.from(new Set(parts)).join(', ') : DOTS;
}

export function resolveEffectiveBabUnits(ctx: ActiveSchoolPrintContext): RichBabUnit[] {
  const teacher = ctx.activeTeacher;
  const mapel = teacher.mataPelajaran.trim() || 'Pendidikan Pancasila';
  const alloc = resolveCurriculumAllocation(
    teacher.jenjang,
    teacher.fase,
    teacher.kelas,
    mapel,
    ctx.semester
  );
  const jpPerMinggu = ctx.jpPerMinggu && ctx.jpPerMinggu > 0 ? ctx.jpPerMinggu : alloc.jpPerMinggu;

  const activeMonths =
    ctx.semester === 'Ganjil'
      ? ctx.teacherDocs.protaMonthsGanjil.length > 0
        ? ctx.teacherDocs.protaMonthsGanjil
        : DEFAULT_PROTA_GANJIL
      : ctx.teacherDocs.protaMonthsGenap.length > 0
        ? ctx.teacherDocs.protaMonthsGenap
        : DEFAULT_PROTA_GENAP;

  const effWeeks = activeMonths.reduce(
    (s, m) => s + Math.max(0, m.jumlahMinggu - m.mingguTidakEfektif),
    0
  );
  const effectiveSemesterJp =
    effWeeks > 0
      ? effWeeks * jpPerMinggu
      : ctx.alokasiWaktuJp && ctx.alokasiWaktuJp > 0
        ? ctx.alokasiWaktuJp
        : alloc.semesterJp;

  const userCustomBabs = ctx.teacherDocs.babUnits.length > 0 ? ctx.teacherDocs.babUnits : undefined;
  const resolved = getActiveSemesterRichBabs(
    teacher.jenjang,
    teacher.fase,
    teacher.kelas,
    mapel,
    ctx.semester,
    jpPerMinggu,
    effectiveSemesterJp,
    userCustomBabs
  );

  const customTopic = (ctx.materiPokok || '').trim();
  const customTp = (ctx.tujuanPembelajaran || '').trim();
  if (!userCustomBabs && (customTopic || customTp) && resolved.length > 0) {
    resolved[0] = {
      ...resolved[0],
      judulBab: customTopic || resolved[0].judulBab,
      tujuanPembelajaran: customTp || resolved[0].tujuanPembelajaran,
    };
  }
  return resolved;
}

function buildIntrakurikulerScheduleRows(jenjang: Jenjang): string[][] {
  const isMadrasah = isMadrasahJenjang(jenjang);
  if (jenjang === 'PAUD') {
    return [
      ['1', 'Nilai Agama dan Budi Pekerti', '360 menit/minggu', 'Intrakurikuler & pembiasaan harian'],
      ['2', 'Jati Diri (Motorik, Sosial-Emosional)', '360 menit/minggu', 'Bermain aktif & terarah'],
      ['3', 'Dasar-dasar Literasi, Matematika, Sains, Rekayasa & Seni', '360 menit/minggu', 'Projek eksplorasi tematik'],
    ];
  }
  if (jenjang === 'SD' || jenjang === 'MI') {
    return [
      [
        '1',
        isMadrasah
          ? 'Rumpun PAI & Bahasa Arab (Al-Qur\'an Hadis, Akidah Akhlak, Fikih, SKI, Bahasa Arab)'
          : 'Pendidikan Agama & Budi Pekerti',
        isMadrasah ? '8 JP (MI)' : '3 JP + 1 P5',
        isMadrasah ? 'KMA 450/2024 & KMA 1503/2025' : 'Permendikbudristek 12/2024',
      ],
      ['2', 'Pendidikan Pancasila', '4 JP + 1 P5', 'Wajib'],
      ['3', 'Bahasa Indonesia', '6–8 JP', 'Wajib'],
      ['4', 'Matematika', '5–6 JP', 'Wajib'],
      ['5', 'Ilmu Pengetahuan Alam dan Sosial (IPAS)', '5 JP (Fase B–C)', 'Kelas III–VI'],
      ['6', 'PJOK', '3 JP + 1 P5', 'Guru Mapel PJOK'],
      ['7', 'Seni Budaya & Prakarya (Pilihan)', '3 JP + 1 P5', 'Seni Musik/Rupa/Tari/Teater'],
      ['8', 'Bahasa Inggris', '2 JP', 'Mulai Kelas III (Wajib)'],
      ['9', 'Muatan Lokal / Bahasa Daerah', '2 JP', 'Sesuai Peraturan Daerah / Yayasan'],
    ];
  }
  if (jenjang === 'SMP' || jenjang === 'MTs') {
    return [
      [
        '1',
        isMadrasah
          ? 'Rumpun PAI & Bahasa Arab (Al-Qur\'an Hadis, Akidah Akhlak, Fikih, SKI, Bahasa Arab)'
          : 'Pendidikan Agama & Budi Pekerti',
        isMadrasah ? '11 JP (MTs)' : '3 JP',
        isMadrasah ? 'KMA 450/2024 & KMA 1503/2025' : 'Permendikbudristek 12/2024',
      ],
      ['2', 'Pendidikan Pancasila', '3 JP', 'Wajib'],
      ['3', 'Bahasa Indonesia', '6 JP', 'Wajib'],
      ['4', 'Matematika', '5 JP', 'Wajib'],
      ['5', 'Ilmu Pengetahuan Alam (IPA)', '5 JP', 'Wajib'],
      ['6', 'Ilmu Pengetahuan Sosial (IPS)', '4 JP', 'Wajib'],
      ['7', 'Bahasa Inggris', '4 JP', 'Wajib'],
      ['8', 'PJOK, Informatika & Seni Prakarya', '3 + 3 + 3 JP', 'Wajib / Pilihan'],
      ['9', 'Muatan Lokal / Riset & Tahfidz', '2 JP', 'Kekhasan Satuan Pendidikan'],
    ];
  }
  return [
    [
      '1',
      isMadrasah
        ? 'Rumpun PAI & Bahasa Arab (Al-Qur\'an Hadis, Akidah Akhlak, Fikih, SKI, Bahasa Arab)'
        : 'Pendidikan Agama & Budi Pekerti',
      isMadrasah ? '10–12 JP (MA)' : '3 JP',
      isMadrasah ? 'KMA 450/2024 & KMA 1503/2025' : 'Permendikbudristek 12/2024',
    ],
    ['2', 'Pendidikan Pancasila, Bahasa Indonesia, Matematika, Bahasa Inggris', '2 + 4 + 4 + 3 JP', 'Kelompok Mata Pelajaran Umum'],
    ['3', 'IPA / IPS Terpadu (Fase E) & Pilihan Peminatan (Fase F)', '12–20 JP', jenjang === 'SMK' ? 'Konsentrasi Keahlian & PKL' : 'Peminatan MIPA / IPS / Bahasa'],
    ['4', 'PJOK, Sejarah, Seni Budaya, & Muatan Lokal', '3 + 2 + 2 + 2 JP', 'Kelompok Wajib & Lokal'],
  ];
}

function buildBlocksForTemplate(
  tpl: AdminDocumentTemplateMeta,
  ctx: ActiveSchoolPrintContext,
  regulationLabel: string
): AdminDocumentBlock[] {
  const teacher = ctx.activeTeacher;
  const docJenjang: Jenjang = tpl.ownerScope === 'teacher' ? teacher.jenjang : ctx.jenjang;
  const term = getInstitutionalTerminology(docJenjang);
  const wakasekOk = supportsWakasek(docJenjang);
  const wakaPrefix = term.isMadrasah ? 'Wakamad' : 'Wakasek';
  const satuanFieldLabel = term.isMadrasah ? 'Nama Madrasah' : 'Satuan Pendidikan';

  const mapel = blankOr(teacher.mataPelajaran, DOTS);
  const kelas = blankOr(teacher.kelas, DOTS);
  const fase = blankOr(teacher.fase, DOTS);
  const schoolName = blankOr(ctx.schoolName, DOTS);
  const npsn = blankOr(ctx.npsn, DOTS);
  const tahunAjaran = blankOr(ctx.tahunAjaran, DOTS);
  const headName = blankOr(ctx.namaKepalaSekolah, DOTS);
  const headNip = blankOr(ctx.nipKepalaSekolah, DOTS);
  const teacherName = blankOr(teacher.namaGuru, DOTS);
  const teacherNip = blankOr(teacher.nikNip, DOTS);
  const akreditasi = blankOr(ctx.statusAkreditasi, DOTS);
  const studentCountDisplay = ctx.jumlahSiswa > 0 ? `${ctx.jumlahSiswa} Peserta Didik` : DOTS;
  const teacherCountDisplay = ctx.jumlahGuru > 0 ? `${ctx.jumlahGuru} Pendidik` : DOTS;
  const classStudents = resolveClassStudents(ctx.masterStudents, teacher.kelas);
  const babUnits = resolveEffectiveBabUnits(ctx);
  const officialAlloc = resolveCurriculumAllocation(
    teacher.jenjang,
    teacher.fase,
    teacher.kelas,
    teacher.mataPelajaran || 'Pendidikan Pancasila',
    ctx.semester
  );
  const jpPerMinggu =
    ctx.jpPerMinggu && ctx.jpPerMinggu > 0 ? ctx.jpPerMinggu : officialAlloc.jpPerMinggu;
  const schoolLocationLine = buildSchoolLocationLine(ctx);
  const formattedDate = formatIndonesianDate(ctx.tanggalCetak);

  switch (tpl.id) {
    // ================= 9 KEPALA SEKOLAH / MADRASAH TEMPLATES =================
    case 'ks-rkjm':
      return [
        {
          id: 'rkjm-meta',
          kind: 'keyvalue',
          title: 'Identitas Rencana Kerja Jangka Menengah (4 Tahunan)',
          rows: [
            { label: satuanFieldLabel, value: schoolName },
            { label: 'NPSN', value: npsn },
            { label: 'Tahun Pelajaran', value: `${tahunAjaran} (Semester ${ctx.semester})` },
            { label: 'Periode RKJM (4 Tahun)', value: blankOr(ctx.principalDocs.periodeRkjm, DOTS) },
            { label: 'Status Akreditasi', value: akreditasi },
            { label: 'Jumlah PTK & Peserta Didik', value: `${teacherCountDisplay} · ${studentCountDisplay}` },
            { label: `${term.kepalaLabel} Penanggung Jawab`, value: `${headName} (NIP. ${headNip})` },
            ...(ctx.kopSurat.includeRegulationRef && regulationLabel
              ? [{ label: 'Rujukan Regulasi', value: regulationLabel }]
              : []),
          ],
        },
        {
          id: 'rkjm-kata-pengantar',
          kind: 'prose',
          title: 'KATA PENGANTAR',
          centeredTitle: true,
          pageBreakBefore: true,
          headerLines: { line1: 'KATA PENGANTAR', line2: `RENCANA KERJA JANGKA MENENGAH (RKJM) ${schoolName.toUpperCase()}` },
          paragraphs: [
            `Puji syukur ke hadirat Tuhan Yang Maha Esa atas rahmat dan hidayah-Nya sehingga dokumen Rencana Kerja Jangka Menengah (RKJM) ${schoolName} periode 4 (empat) tahunan ini dapat disusun secara sistematis, partisipatif, dan berbasis data mutu pendidikan.`,
            `Dokumen ini menjadi pedoman strategis dalam mengarahkan seluruh kebijakan akademik, penguatan kompetensi pendidik dan tenaga kependidikan, pemenuhan sarana prasarana, serta tata kelola keuangan yang transparan dan akuntabel selama empat tahun ke depan.`,
            `Ucapan terima kasih dan penghargaan disampaikan kepada seluruh dewan guru, tenaga kependidikan, Komite ${term.satuanLabel}, pengawas pembina, serta pemangku kepentingan yang telah memberikan masukan konstruktif. Semoga dokumen ini benar-benar bermanfaat dalam meningkatkan mutu layanan pendidikan di ${schoolName}.`,
          ],
        },
        {
          id: 'rkjm-bab1',
          kind: 'prose',
          title: 'BAB I. PENDAHULUAN',
          pageBreakBefore: true,
          headerLines: { line1: 'BAB I.', line2: 'PENDAHULUAN' },
          paragraphs: [],
          subsections: [
            {
              heading: 'A. Latar Belakang',
              paragraphs: [
                `Perubahan kebijakan pendidikan nasional, dinamika kebutuhan peserta didik, serta tuntutan peningkatan capaian literasi, numerasi, dan karakter menuntut ${schoolName} memiliki peta jalan pembangunan yang terukur dalam rentang empat tahun. Perencanaan jangka menengah berbasis data Rapor Pendidikan memastikan setiap program dan penganggaran selaras dengan akar masalah yang paling berdampak terhadap kualitas belajar peserta didik.`,
              ],
            },
            {
              heading: 'B. Landasan Hukum',
              numberedItems: term.landasanHukumList.slice(0, 6),
            },
            {
              heading: 'C. Tujuan dan Sasaran Strategis',
              bulletItems: [
                `Menetapkan arah pengembangan mutu ${term.satuanLabel.toLowerCase()} secara berkelanjutan berbasis 8 Standar Nasional Pendidikan.`,
                'Menyelaraskan program prioritas Rapor Pendidikan dengan alokasi sumber daya dan perencanaan pembiayaan RKAS BOS.',
                'Menyediakan indikator capaian tahunan yang objektif bagi evaluasi kinerja kepala satuan pendidikan, pendidik, dan tenaga kependidikan.',
                `Sasaran meliputi seluruh rombongan belajar (${studentCountDisplay}), PTK (${teacherCountDisplay}), Komite ${term.satuanLabel}, serta ekosistem lingkungan belajar.`,
              ],
            },
          ],
        },
        {
          id: 'rkjm-bab2',
          kind: 'prose',
          title: 'BAB II. PEMBAHASAN & ANALISIS STRATEGIS 4 TAHUNAN',
          pageBreakBefore: true,
          headerLines: { line1: 'BAB II.', line2: 'PEMBAHASAN DAN ANALISIS STRATEGIS' },
          paragraphs: [
            ctx.principalDocs.rkjmRingkasan.trim() ||
              `Berdasarkan hasil refleksi dan analisis kebutuhan ${schoolName}, fokus pembangunan empat tahunan diarahkan pada penguatan pembelajaran mendalam, transformasi kepemimpinan instruksional, revitalisasi budaya baca-tulis-hitung, serta digitalisasi tata kelola administrasi dan pelaporan keuangan.`,
          ],
          subsections: [
            {
              heading: 'A. Kendala Strategis di Lapangan',
              bulletItems: [
                'Variasi tingkat penguasaan pendidik terhadap asesmen formatif berdiferensiasi dan pemanfaatan perangkat ajar digital.',
                'Keterbatasan ketersediaan sarana pendukung praktik pembelajaran kontekstual serta pemeliharaan rutin ruang belajar.',
                'Perlunya peningkatan konsistensi keterlibatan orang tua/wali dalam pendampingan literasi dan pembiasaan karakter di rumah.',
              ],
            },
            {
              heading: 'B. Solusi, Tindak Lanjut & Rekomendasi Jangka Menengah',
              bulletItems: [
                'Mengaktifkan komunitas belajar (Kombel) secara terjadwal dua kali per bulan untuk berbagi praktik baik dan telaah modul ajar.',
                'Mengalokasikan anggaran pemeliharaan dan pengadaan sarana prioritas secara bertahap pada RKAS BOS tahunan sesuai skala urgensi.',
                `Memperkuat kemitraan strategis dengan Komite ${term.satuanLabel}, pengawas pembina, serta forum ${term.isMadrasah ? 'KKG/MGMP Madrasah' : 'KKG/MGMP'} setempat.`,
              ],
            },
          ],
        },
        {
          id: 'rkjm-tbl',
          kind: 'table',
          title: 'Tabel 2.1 Peta Strategis 4 Tahunan Berbasis 8 Standar Nasional Pendidikan',
          columns: ['No', 'Standar Nasional', 'Sasaran Strategis 4 Tahun', 'Indikator Ketercapaian', 'Sumber Dana'],
          rows: [
            ['1', 'Standar Isi & Proses', `Penguatan pembelajaran mendalam dan kurikulum kontekstual ${term.satuanLabel.toLowerCase()}`, '100% pendidik menyusun ATP & Modul Ajar aktif', 'BOS Reguler'],
            ['2', 'Standar Kompetensi Lulusan', 'Peningkatan capaian literasi, numerasi, dan karakter lulusan', 'Capaian Rapor Pendidikan meningkat bertahap tiap tahun', 'BOS Reguler'],
            ['3', 'Standar PTK', 'Peningkatan kompetensi pedagogik & profesional PTK', 'Pelatihan komunitas belajar minimal 2 kali per semester', 'BOS Reguler'],
            ['4', 'Standar Sarana & Prasarana', 'Pemenuhan ruang belajar layak dan perangkat pembelajaran digital', 'Seluruh kelas memenuhi standar ruang aman & nyaman', 'BOS / APBD / Kemenag'],
            ['5', 'Standar Pengelolaan & Pembiayaan', `Tata kelola administrasi ${term.satuanLabel.toLowerCase()} & pelaporan keuangan transparan`, 'RKAS dan pelaporan BOS tepat waktu & akuntabel', 'BOS Reguler'],
          ],
        },
        {
          id: 'rkjm-bab3',
          kind: 'prose',
          title: 'BAB III. PENUTUP & KESIMPULAN',
          pageBreakBefore: true,
          headerLines: { line1: 'BAB III.', line2: 'PENUTUP DAN KESIMPULAN' },
          paragraphs: [
            `Rencana Kerja Jangka Menengah (RKJM) ${schoolName} merupakan komitmen bersama seluruh warga satuan pendidikan untuk mewujudkan layanan belajar yang bermutu, inklusif, aman, dan berdaya saing. Keberhasilan pelaksanaan program memerlukan kedisiplinan dalam monitoring, evaluasi berkala setiap akhir semester, serta penyesuaian taktis berbasis bukti nyata.`,
            `Demikian dokumen RKJM ini ditetapkan sebagai acuan penyusunan Rencana Kerja Tahunan (RKT) dan RKAS BOS selama empat tahun mendatang. Tembusan dokumen ini disampaikan kepada Dinas Pendidikan/Kantor Kemenag setempat, Pengawas Pembina, dan Komite ${term.satuanLabel}.`,
          ],
        },
      ];

    case 'ks-rkt':
      return [
        {
          id: 'rkt-meta',
          kind: 'keyvalue',
          title: 'Identitas Rencana Kerja & Laporan Program Tahunan (RKT)',
          rows: [
            { label: satuanFieldLabel, value: schoolName },
            { label: 'NPSN', value: npsn },
            { label: 'Tahun Pelajaran', value: `${tahunAjaran} (Semester ${ctx.semester})` },
            { label: `${term.kepalaLabel} Penanggung Jawab`, value: `${headName} (NIP. ${headNip})` },
            { label: 'Jumlah PTK & Peserta Didik', value: `${teacherCountDisplay} · ${studentCountDisplay}` },
            ...(ctx.kopSurat.includeRegulationRef && regulationLabel
              ? [{ label: 'Rujukan Regulasi', value: regulationLabel }]
              : []),
          ],
        },
        {
          id: 'rkt-kata-pengantar',
          kind: 'prose',
          title: 'KATA PENGANTAR',
          centeredTitle: true,
          pageBreakBefore: true,
          headerLines: { line1: 'KATA PENGANTAR', line2: `PROGRAM KERJA & RENCANA KERJA TAHUNAN (RKT) ${tahunAjaran}` },
          paragraphs: [
            `Segala puji syukur dipanjatkan kepada Tuhan Yang Maha Esa karena dokumen Rencana Kerja Tahunan (RKT) dan Program Kerja ${term.kepalaLabel} ${schoolName} Tahun Pelajaran ${tahunAjaran} dapat diselesaikan dengan baik sebagai penjabaran operasional dari RKJM.`,
            `Program kerja ini memadukan hasil evaluasi kinerja tahun sebelumnya, rekomendasi Rapor Pendidikan, serta kebutuhan riil peserta didik dan pendidik agar setiap kegiatan terlaksana efektif, tepat sasaran, dan dapat dipertanggungjawabkan secara administratif maupun keuangan.`,
          ],
        },
        {
          id: 'rkt-bab1',
          kind: 'prose',
          title: 'BAB I. PENDAHULUAN',
          pageBreakBefore: true,
          headerLines: { line1: 'BAB I.', line2: 'PENDAHULUAN' },
          paragraphs: [],
          subsections: [
            {
              heading: 'A. Latar Belakang',
              paragraphs: [
                `Sebagai pemimpin pembelajaran sekaligus manajer satuan pendidikan, ${term.kepalaLabel} wajib merumuskan program kerja tahunan yang sistematis guna menjamin kesinambungan layanan kurikulum, kesiswaan, pendidik dan tenaga kependidikan, sarana prasarana, serta akuntabilitas pembiayaan Dana BOS/BOSP sepanjang Tahun Pelajaran ${tahunAjaran}.`,
              ],
            },
            {
              heading: 'B. Dasar Hukum',
              numberedItems: term.landasanHukumList.slice(0, 6),
            },
            {
              heading: 'C. Tujuan dan Sasaran',
              bulletItems: [
                'Mengoperasionalkan target strategis RKJM menjadi agenda kerja bulanan dan semesteran yang terukur.',
                'Menyelaraskan jadwal supervisi akademik, asesmen satuan pendidikan, serta pelaporan SPJ keuangan.',
                'Memastikan pembagian tanggung jawab yang jelas antara pimpinan, koordinator program, pendidik, bendahara, dan operator.',
              ],
            },
          ],
        },
        {
          id: 'rkt-bab2',
          kind: 'prose',
          title: 'BAB II. PEMBAHASAN PROGRAM, KENDALA & TINDAK LANJUT',
          pageBreakBefore: true,
          headerLines: { line1: 'BAB II.', line2: 'PEMBAHASAN DAN ANALISIS PROGRAM KERJA' },
          paragraphs: [
            ctx.principalDocs.rktRingkasan.trim() ||
              `Pelaksanaan program kerja ${schoolName} pada Tahun Pelajaran ${tahunAjaran} berfokus pada lima pilar utama: (1) Kurikulum & Pembelajaran Mendalam, (2) Penguatan Karakter & Kesiswaan, (3) Supervisi Klinis & Penilaian Kinerja Guru (PKG), (4) Asesmen Mutu Satuan Pendidikan, serta (5) Tata Kelola Sarana Prasarana & Keuangan BOS yang transparan.`,
          ],
          subsections: [
            {
              heading: 'A. Analisis Kendala Pelaksanaan di Lapangan',
              bulletItems: [
                'Jadwal kegiatan lintas bidang kerap berdekatan pada pertengahan dan akhir semester sehingga menuntut penyesuaian kalender kerja.',
                'Keterbatasan waktu pendampingan individu guru saat pelaksanaan projek kokurikuler dan asesmen sumatif.',
                'Tantangan penyesuaian administrasi SPJ BOS agar seluruh bukti pajak dan dokumen pendukung sinkron tepat waktu.',
              ],
            },
            {
              heading: 'B. Strategi Solusi & Rekomendasi Tindak Lanjut',
              bulletItems: [
                'Menetapkan matriks jadwal terpadu dan rapat koordinasi bulanan awal pekan untuk meminimalkan benturan agenda.',
                `Membentuk tim kerja kolaboratif (${wakasekOk ? `${wakaPrefix} bidang terkait` : 'koordinator kurikulum, kesiswaan, dan sarpras'}) dengan uraian tugas tertulis.`,
                'Menerapkan pencatatan kas, pajak, dan arsip surat dinas secara digital agar pelaporan semester maupun tahunan selalu siap diperiksa.',
              ],
            },
          ],
        },
        {
          id: 'rkt-tbl',
          kind: 'table',
          title: `Tabel 2.1 Matriks Program Kerja Operasional Tahun Pelajaran ${tahunAjaran}`,
          columns: ['No', 'Bidang Program', 'Kegiatan Operasional Tahunan', 'Target Waktu', 'Penanggung Jawab'],
          rows: [
            [
              '1',
              'Kurikulum & Pembelajaran',
              `Lokakarya penyusunan ${term.isMadrasah ? 'KOM' : 'KSP'}, ATP, Prota, Promes & Modul Ajar`,
              'Juli (Awal Tahun)',
              wakasekOk ? `${wakaPrefix} Kurikulum` : 'Koordinator Tim Pengembang Kurikulum',
            ],
            [
              '2',
              'Kesiswaan & Karakter',
              `Pelaksanaan ${term.isMadrasah ? 'MATSAMA' : 'MPLS'}, kokurikuler ${term.isMadrasah ? 'P5RA' : 'P5'}, dan ekstrakurikuler`,
              'Juli – Juni',
              wakasekOk ? `${wakaPrefix} Kesiswaan` : 'Koordinator Kesiswaan & Pembina Karakter',
            ],
            ['3', 'Supervisi & PKG', 'Supervisi akademik kelas (Pra, Observasi, Pasca) & penilaian PKG', 'September & Maret', headName],
            ['4', 'Asesmen Satuan Pendidikan', 'Penyelenggaraan Sumatif Tengah Semester, SAS/SAT, & ANBK', 'Sept, Des, Mar, Jun', 'Panitia Asesmen'],
            ['5', 'Sarana & Keuangan', 'Penyusunan RKAS BOS, pemeliharaan kelas, dan pelaporan KIB', 'Januari & Desember', wakasekOk ? `Bendahara BOS & ${wakaPrefix} Sarpras` : 'Bendahara BOS & Pengurus Barang'],
          ],
        },
        {
          id: 'rkt-bab3',
          kind: 'prose',
          title: 'BAB III. PENUTUP & KESIMPULAN',
          pageBreakBefore: true,
          headerLines: { line1: 'BAB III.', line2: 'PENUTUP DAN KESIMPULAN' },
          paragraphs: [
            `Dengan tersusunnya Program Kerja dan Rencana Kerja Tahunan (RKT) Tahun Pelajaran ${tahunAjaran}, seluruh unsur di ${schoolName} memiliki arah kerja yang jelas, terukur, dan terkoordinasi. Evaluasi capaian akan dilakukan secara berkala pada setiap akhir semester untuk memperbaiki kekurangan serta memperkuat praktik baik.`,
            `Semoga Tuhan Yang Maha Esa senantiasa melimpahkan kemudahan dan keberkahan bagi seluruh upaya peningkatan mutu pendidikan di ${schoolName}.`,
          ],
        },
      ];

    case 'ks-rkas-bos': {
      const items = ctx.principalDocs.rkasItems;
      const totalBelanja = items.reduce(
        (sum, item) => sum + Math.max(0, item.volume) * Math.max(0, item.hargaSatuan),
        0
      );
      const pagu = Math.max(0, ctx.principalDocs.paguBosTahunan);
      const saldo = pagu - totalBelanja;

      return [
        {
          id: 'rkas-meta',
          kind: 'keyvalue',
          title: 'Ringkasan Pagu & Realisasi RKAS Dana BOS',
          rows: [
            { label: satuanFieldLabel, value: schoolName },
            { label: 'NPSN', value: npsn },
            { label: 'Tahun Pelajaran', value: `${tahunAjaran} (Semester ${ctx.semester})` },
            { label: 'Jumlah Peserta Didik Terdaftar', value: studentCountDisplay },
            { label: 'Total Pagu Penerimaan BOS', value: pagu > 0 ? formatRupiahId(pagu) : DOTS },
            { label: 'Total Rencana Pengeluaran', value: items.length > 0 ? formatRupiahId(totalBelanja) : DOTS },
            { label: 'Sisa / Saldo Anggaran BOS', value: pagu > 0 || items.length > 0 ? formatRupiahId(saldo) : DOTS },
          ],
        },
        {
          id: 'rkas-tbl',
          kind: 'table',
          title: `Rincian Anggaran Belanja ${term.satuanLabel} (RKAS BOS)`,
          columns: ['No', 'Kode Rekening', 'Uraian Kegiatan / Belanja', 'Volume', 'Satuan', 'Harga Satuan', 'Jumlah'],
          rows:
            items.length > 0
              ? [
                  ...items.map((item, idx) => [
                    String(idx + 1),
                    blankOr(item.kodeRekening),
                    blankOr(item.uraianKegiatan),
                    String(item.volume),
                    blankOr(item.satuan, 'Unit'),
                    formatRupiahId(item.hargaSatuan),
                    formatRupiahId(item.volume * item.hargaSatuan),
                  ]),
                  ['', '', 'TOTAL RENCANA PENGELUARAN', '', '', '', formatRupiahId(totalBelanja)],
                ]
              : [
                  ['1', DOTS, 'Belum ada rincian belanja — tambahkan melalui Editor RKAS BOS di atas', '-', '-', DOTS, DOTS],
                ],
        },
      ];
    }

    case 'ks-kosp': {
      const kosp = ctx.principalDocs.kosp;
      const docSingkatan = term.isMadrasah ? 'KOM' : 'KSP';
      const docKepanjangan = term.isMadrasah
        ? 'Kurikulum Operasional Madrasah (KOM)'
        : 'Kurikulum Satuan Pendidikan (KSP)';
      const satuanLower = term.satuanLabel.toLowerCase();
      const satuanUpper = term.satuanLabel.toUpperCase();
      const regulasiKurikulum = term.isMadrasah
        ? 'KMA Nomor 450 Tahun 2024, KMA Nomor 1503 Tahun 2025, serta Capaian Pembelajaran Keputusan Kepala BSKAP Nomor 046/H/KR/2025'
        : 'Permendikbudristek Nomor 12 Tahun 2024 serta Capaian Pembelajaran Keputusan Kepala BSKAP Nomor 046/H/KR/2025';
      const swotS = blankOr(
        kosp.swotStrength,
        `Pendidik berkualifikasi S1/S2 yang berpengalaman (${teacherCountDisplay}), budaya religius serta kedisiplinan warga ${satuanLower} terbina baik, iklim belajar aman, dan dukungan ${term.komiteLabel} sangat aktif.`
      );
      const swotW = blankOr(
        kosp.swotWeakness,
        'Optimalisasi pembelajaran berdiferensiasi berbasis asesmen diagnostik awal, pemanfaatan perangkat TIK interaktif di seluruh rombel, dan variasi strategi penguatan literasi-numerasi perlu terus ditingkatkan.'
      );
      const swotO = blankOr(
        kosp.swotOpportunity,
        `Dukungan penuh kebijakan Kurikulum Merdeka (${term.isMadrasah ? 'KMA 450/2024 & KMA 1503/2025' : 'Permendikbudristek 12/2024'}), aktivasi Komunitas Belajar, kemitraan orang tua, dunia usaha/masyarakat, dan pembinaan intensif dari ${term.pengawasLabel}.`
      );
      const swotT = blankOr(
        kosp.swotThreat,
        'Kesenjangan literasi digital di lingkungan keluarga, paparan gawai yang kurang terkontrol, serta dinamika perubahan sosial-budaya peserta didik di luar jam belajar.'
      );

      const tpkRows: string[][] = kosp.timPengembangKurikulum?.trim()
        ? kosp.timPengembangKurikulum
            .split(/\n+/)
            .map((line) => line.trim())
            .filter(Boolean)
            .map((line, idx) => {
              const parts = line.split(/[:|-]/).map((p) => p.trim());
              return [
                String(idx + 1),
                parts[0] || `Anggota TPK ${idx + 1}`,
                parts[1] || 'Tim Pengembang Kurikulum',
                parts.slice(2).join(' - ') || `Penyusunan, penelaahan & validasi operasional ${docSingkatan}`,
              ];
            })
        : [
            ['1', headName, `${term.kepalaLabel} (Penanggung Jawab)`, `Mengarahkan kebijakan penyusunan, peninjauan & penetapan ${docSingkatan}`],
            [
              '2',
              ctx.masterTeachers[0]?.namaGuru || DOTS,
              wakasekOk ? `${wakaPrefix} Kurikulum (Ketua Tim)` : 'Koordinator Tim Pengembang Kurikulum (Ketua)',
              'Mengoordinasikan analisis CP, struktur kurikulum, beban belajar & jadwal pembelajaran',
            ],
            [
              '3',
              ctx.masterTeachers[1]?.namaGuru || DOTS,
              wakasekOk ? `${wakaPrefix} Kesiswaan / Guru Mapel` : 'Perwakilan Guru Kelas / Guru Mata Pelajaran',
              `Merumuskan program kokurikuler ${term.isMadrasah ? 'P5RA' : 'P5'}, pembiasaan & ekstrakurikuler`,
            ],
            [
              '4',
              ctx.principalDocs.pengawasNama.trim() || DOTS,
              `${term.pengawasLabel} (Narasumber / Verifikator)`,
              'Membimbing, menelaah & memvalidasi kelayakan dokumen sesuai standar nasional',
            ],
            [
              '5',
              blankOr(kosp.komiteNama, DOTS),
              `Ketua ${term.komiteLabel} (Mitra Masyarakat)`,
              'Memberikan pertimbangan aspirasi masyarakat & persetujuan penetapan dokumen',
            ],
          ];

      const kaldikRows =
        ctx.principalDocs.kaldikEvents.length > 0
          ? ctx.principalDocs.kaldikEvents.map((ev, idx) => [
              String(idx + 1),
              blankOr(ev.bulan),
              `${ev.hariEfektif} Hari`,
              `${ev.liburNasional} Hari`,
              blankOr(ev.kegiatanSekolah),
            ])
          : [
              ['1', 'Juli – September', '58 Hari', '6 Hari', `${term.isMadrasah ? 'MATSAMA' : 'MPLS'}, Asesmen Diagnostik Awal, Penguatan KBM & Sumatif Tengah Semester (STS) Ganjil`],
              ['2', 'Oktober – Desember', '55 Hari', '8 Hari', `Gelar Karya ${term.isMadrasah ? 'P5RA' : 'P5'}, Asesmen Nasional/ANBK, Sumatif Akhir Semester (SAS) & Pembagian Rapor`],
              ['3', 'Januari – Maret', '56 Hari', '7 Hari', `Awal Semester Genap, Pendalaman Materi, STS Genap & Kegiatan Keagamaan/${term.isMadrasah ? 'P5RA' : 'P5'}`],
              ['4', 'April – Juni', '52 Hari', '9 Hari', 'Ujian Satuan Pendidikan, Sumatif Akhir Tahun (SAT), Pengolahan Rapor & Rapat Kenaikan Kelas'],
            ];

      const rapatAttendeeRows: string[][] =
        ctx.masterTeachers.length > 0
          ? [
              ['1', headName, term.kepalaLabel, '1. ...................'],
              ...ctx.masterTeachers.slice(0, 12).map((t, idx) => [
                String(idx + 2),
                t.namaGuru,
                sanitizeTugasTambahanForJenjang(t.tugasTambahan, docJenjang) || 'Pendidik / Guru',
                `${idx + 2}. ...................`,
              ]),
              [
                String(Math.min(12, ctx.masterTeachers.length) + 2),
                blankOr(kosp.komiteNama, DOTS),
                `Ketua ${term.komiteLabel}`,
                `${Math.min(12, ctx.masterTeachers.length) + 2}. ...................`,
              ],
            ]
          : [
              ['1', headName, term.kepalaLabel, '1. ...................'],
              ['2', DOTS, wakasekOk ? `${wakaPrefix} Kurikulum` : 'Koordinator Tim Pengembang Kurikulum', '2. ...................'],
              ['3', DOTS, 'Perwakilan Dewan Guru / Wali Kelas', '3. ...................'],
              ['4', blankOr(kosp.komiteNama, DOTS), `Ketua ${term.komiteLabel}`, '4. ...................'],
              ['5', ctx.principalDocs.pengawasNama.trim() || DOTS, term.pengawasLabel, '5. ...................'],
            ];

      // Parse user-entered multi-line Misi into clean aligned 1, 2, 3 items
      const parsedMisiItems = kosp.misi
        .split(/\n+/)
        .map((line) => line.replace(/^\s*\d+[\.\)]\s*/, '').trim())
        .filter(Boolean);
      const misiNumberedItems =
        parsedMisiItems.length > 0
          ? parsedMisiItems
          : [
              `Menanamkan keimanan, ketakwaan kepada Tuhan Yang Maha Esa, serta pembiasaan akhlak mulia bagi seluruh warga ${satuanLower}.`,
              `Menyelenggarakan proses pembelajaran mendalam yang aktif, kreatif, berdiferensiasi, dan berpusat pada peserta didik sesuai karakteristiknya.`,
              `Mengembangkan budaya literasi, numerasi, riset sederhana, serta pemanfaatan teknologi informasi secara bijak dan produktif.`,
              `Membentuk karakter kemandirian, gotong royong, kepemimpinan, dan kepedulian lingkungan melalui kegiatan ${term.kokurikulerLabel} serta ekstrakurikuler.`,
              `Membangun tata kelola ${satuanLower} yang transparan, partisipatif, dan akuntabel bersama ${term.komiteLabel} serta pemangku kepentingan.`,
            ];

      const parsedTujuanItems = kosp.tujuanSekolah
        .split(/\n+/)
        .map((line) => line.replace(/^\s*\d+[\.\)]\s*/, '').trim())
        .filter(Boolean);
      const tujuanNumberedItems =
        parsedTujuanItems.length > 0
          ? parsedTujuanItems
          : [
              `Tujuan Jangka Pendek (1 Tahun Pelajaran): Terlaksananya 100% perangkat ajar berdiferensiasi (ATP, Prota, Promes, Modul Ajar, dan asesmen formatif-sumatif) serta meningkatnya kedisiplinan dan budaya literasi pagi.`,
              `Tujuan Jangka Menengah (2–3 Tahun Pelajaran): Tercapainya peningkatan signifikan seluruh indikator Rapor Pendidikan pada kategori Baik, terlaksananya gelar karya ${term.isMadrasah ? 'P5RA' : 'P5'} bermakna setiap semester, dan penguatan kompetensi pendidik melalui Komunitas Belajar.`,
              `Tujuan Jangka Panjang (4 Tahun Pelajaran): Menghasilkan lulusan yang berakhlak mulia, menguasai kompetensi literasi-numerasi standar nasional, bernalar kritis, kreatif, sehat jasmani-rohani, serta siap melanjutkan ke jenjang pendidikan berikutnya maupun bermasyarakat.`,
            ];

      const kspHeadName = blankOr(ctx.namaKepalaSekolah, 'Abdul Patah Haris');
      const kspInstansiInduk =
        !term.isMadrasah && ctx.kotaCetak.trim()
          ? docJenjang === 'SMA' || docJenjang === 'SMK'
            ? `${term.instansiInduk}\n${ctx.kotaCetak.trim().toUpperCase()}`
            : `PEMERINTAH ${ctx.kotaCetak.trim().toUpperCase()}\nDINAS PENDIDIKAN`
          : term.instansiInduk;

      return [
        // HALAMAN 1: COVER RESMI
        {
          id: 'kosp-cover',
          kind: 'cover',
          title: term.kurikulumDocTitle,
          documentLabel: term.isMadrasah
            ? 'KURIKULUM OPERASIONAL MADRASAH (KOM)'
            : 'KURIKULUM SATUAN PENDIDIKAN (KSP)',
          schoolName,
          tahunAjaran,
          npsn,
          alamat: schoolLocationLine,
          kodePos: blankOr(kosp.kodePos, DOTS),
          instansiInduk: kspInstansiInduk,
        },
        // HALAMAN 2: LEMBAR PENGESAHAN (4 PEJABAT RESMI)
        {
          id: 'kosp-pengesahan',
          kind: 'pengesahan',
          title: 'LEMBAR PENGESAHAN',
          statement: `Setelah memperhatikan pertimbangan dari ${term.komiteLabel}, hasil verifikasi dan validasi ${term.pengawasLabel}, serta kesepakatan dalam rapat pleno Dewan Pendidik ${schoolName}, maka dengan ini ${docKepanjangan} Tahun Pelajaran ${tahunAjaran} ditetapkan dan disahkan untuk diberlakukan secara resmi pada tahun pelajaran tersebut.`,
          cityDateLine: `${blankOr(ctx.kotaCetak, DOTS)}, ${formattedDate}`,
          komiteJabatan: `Ketua ${term.komiteLabel}`,
          komiteNama: blankOr(kosp.komiteNama, DOTS),
          kepalaJabatan: term.kepalaLabel,
          kepalaNama: kspHeadName,
          kepalaNip: headNip,
          pengawasJabatan: ctx.principalDocs.pengawasJabatan.trim() || term.pengawasLabel,
          pengawasNama: blankOr(ctx.principalDocs.pengawasNama, DOTS),
          pengawasNip: blankOr(ctx.principalDocs.pengawasNip, DOTS),
          dinasJabatan: term.dinasPengesahJabatan,
          dinasNama: blankOr(kosp.dinasPengesahNama, DOTS),
          dinasNip: blankOr(kosp.dinasPengesahNip, DOTS),
        },
        // HALAMAN 3: KATA PENGANTAR (RATA TENGAH)
        {
          id: 'kosp-kata-pengantar',
          kind: 'prose',
          title: 'KATA PENGANTAR',
          centeredTitle: true,
          pageBreakBefore: true,
          pageBreakAfter: true,
          paragraphs: [
            `Puji syukur ke hadirat Tuhan Yang Maha Esa atas limpahan rahmat dan karunia-Nya sehingga penyusunan Dokumen 1 ${docKepanjangan} ${schoolName} Tahun Pelajaran ${tahunAjaran} dapat diselesaikan dengan baik dan tepat waktu.`,
            `Dokumen ${docSingkatan} ini disusun sebagai pedoman resmi penyelenggaraan pendidikan dan pembelajaran di ${schoolName} yang mengacu pada ${regulasiKurikulum}. Seluruh komponen di dalamnya diselaraskan dengan karakteristik satuan pendidikan, hasil refleksi Rapor Pendidikan, analisis SWOT, serta kebutuhan belajar peserta didik agar terwujud layanan pendidikan yang berkesadaran, bermakna, dan menggembirakan.`,
            `Penyusunan dokumen ini terlaksana berkat kerja sama sinergis seluruh Tim Pengembang Kurikulum (TPK), Dewan Pendidik, Tenaga Kependidikan, bimbingan ${term.pengawasLabel}, serta dukungan penuh ${term.komiteLabel}. Untuk itu, ucapan terima kasih yang sebesar-besarnya kami sampaikan kepada seluruh pihak yang telah berkontribusi memberikan pemikiran dan masukan konstruktif.`,
            `Kami menyadari bahwa kurikulum operasional bersifat dinamis dan perlu terus dievaluasi secara berkala. Oleh karena itu, kritik dan saran yang membangun sangat kami harapkan demi penyempurnaan mutu layanan pendidikan di ${schoolName} pada masa mendatang.`,
          ],
          signOff: {
            locationDate: `${blankOr(ctx.kotaCetak, DOTS)}, ${formattedDate}`,
            roleLabel: `Tim Pengembang Kurikulum ${schoolName}`,
            name: kspHeadName,
          },
        },
        // HALAMAN 4: DAFTAR ISI (VERTIKAL + TITIK-TITIK + HALAMAN)
        {
          id: 'kosp-daftar-isi',
          kind: 'toc',
          title: 'DAFTAR ISI',
          pageBreakBefore: true,
          pageBreakAfter: true,
          entries: [
            { label: 'HALAMAN SAMPUL (COVER)', page: 'i', bold: true },
            { label: 'LEMBAR PENGESAHAN', page: 'ii', bold: true },
            { label: 'KATA PENGANTAR', page: 'iii', bold: true },
            { label: 'DAFTAR ISI', page: 'iv', bold: true },
            { label: 'BAB I. PENDAHULUAN', page: '1', bold: true },
            { label: 'A. Rasional dan Latar Belakang', page: '1', indent: 1 },
            { label: `B. Karakteristik ${term.satuanLabel}`, page: '1', indent: 1 },
            { label: 'C. Profil Rapor Pendidikan dan Analisis Kebutuhan', page: '2', indent: 1 },
            { label: 'D. Analisis Konteks Nyata (SWOT)', page: '2', indent: 1 },
            { label: 'E. Landasan Hukum Penyusunan', page: '3', indent: 1 },
            { label: `BAB II. VISI, MISI, DAN TUJUAN ${satuanUpper}`, page: '4', bold: true },
            { label: `A. Visi ${term.satuanLabel}`, page: '4', indent: 1 },
            { label: `B. Misi ${term.satuanLabel}`, page: '4', indent: 1 },
            { label: `C. Tujuan ${term.satuanLabel}`, page: '5', indent: 1 },
            { label: 'BAB III. PENGORGANISASIAN PEMBELAJARAN', page: '6', bold: true },
            { label: 'A. Pembelajaran Intrakurikuler dan Muatan Lokal', page: '6', indent: 1 },
            { label: 'B. Struktur Kurikulum dan Alokasi Beban Belajar', page: '6', indent: 1 },
            { label: `C. Pembelajaran Kokurikuler (${term.isMadrasah ? 'P5RA' : 'P5'})`, page: '7', indent: 1 },
            { label: 'D. Ekstrakurikuler dan Pengembangan Diri', page: '8', indent: 1 },
            { label: 'E. Program Pembiasaan Budaya Positif', page: '8', indent: 1 },
            { label: 'F. Pengaturan Asesmen dan KKTP', page: '9', indent: 1 },
            { label: 'G. Kriteria Kenaikan Kelas dan Kelulusan', page: '9', indent: 1 },
            { label: 'BAB IV. KALENDER PENDIDIKAN DAN HARI EFEKTIF', page: '10', bold: true },
            { label: 'BAB V. PERENCANAAN PEMBELAJARAN', page: '12', bold: true },
            { label: 'BAB VI. PENDAMPINGAN, EVALUASI, DAN PENGEMBANGAN PROFESIONAL', page: '14', bold: true },
            { label: 'BAB VII. PENUTUP', page: '16', bold: true },
            { label: 'LAMPIRAN-LAMPIRAN RESMI (LAMPIRAN 1 S.D. 6)', page: '17', bold: true },
          ],
        },
        // HALAMAN 5: BAB I PENDAHULUAN
        {
          id: 'kosp-identitas',
          kind: 'keyvalue',
          pageBreakBefore: true,
          title: `BAB I. PENDAHULUAN`,
          headerLines: {
            line1: 'BAB I.',
            line2: 'PENDAHULUAN',
            subHeadingAfter: `IDENTITAS ${satuanUpper}`,
          },
          rows: [
            { label: satuanFieldLabel, value: schoolName },
            { label: 'NPSN', value: npsn },
            { label: 'Tahun Pelajaran', value: `${tahunAjaran} (Semester ${ctx.semester})` },
            { label: 'Jenjang / Status Akreditasi', value: `${docJenjang} / Akreditasi ${akreditasi}` },
            { label: 'Alamat & Kode Pos', value: `${schoolLocationLine} (Kode Pos: ${blankOr(kosp.kodePos, DOTS)})` },
            { label: 'Instansi Induk Pembina', value: term.instansiInduk },
            { label: `Data PTK & Siswa (${term.sistemDataLabel})`, value: `${teacherCountDisplay} · ${studentCountDisplay}` },
          ],
        },
        {
          id: 'kosp-bab1',
          kind: 'prose',
          title: 'URAIAN PENDAHULUAN DAN ANALISIS KONTEKS',
          paragraphs: [],
          subsections: [
            {
              heading: 'A. Rasional dan Latar Belakang',
              paragraphs: [
                `Penyusunan ${docKepanjangan} merupakan wujud nyata implementasi otonomi ${satuanLower} dalam merancang, melaksanakan, dan mengevaluasi program pembelajaran yang berpusat pada peserta didik. Kurikulum operasional ini disusun agar seluruh kegiatan pendidikan memiliki arah yang jelas, terukur, serta relevan dengan perkembangan ilmu pengetahuan, teknologi, dan nilai-nilai luhur Pancasila.`,
                `Melalui kerangka Kurikulum Merdeka yang mengutamakan pembelajaran mendalam, ${schoolName} berkomitmen menghadirkan pengalaman belajar yang bermakna, kontekstual, dan ramah anak bagi seluruh ${studentCountDisplay} di bawah bimbingan ${teacherCountDisplay}.`,
              ],
            },
            {
              heading: `B. Karakteristik ${term.satuanLabel}`,
              paragraphs: [
                blankOr(
                  kosp.karakteristik,
                  `${schoolName} yang berlokasi di ${schoolLocationLine} memiliki lingkungan sosial, budaya, dan geografis yang kondusif untuk pengembangan potensi akademik maupun nonakademik peserta didik. Keragaman latar belakang keluarga peserta didik dikelola secara inklusif melalui pendekatan pembelajaran berdiferensiasi serta kemitraan aktif bersama orang tua dan ${term.komiteLabel}.`
                ),
                `Dari aspek sumber daya manusia, penyelenggaraan pendidikan didukung oleh ${teacherCountDisplay} yang terus meningkatkan kompetensi pedagogik, profesional, sosial, dan kepribadian melalui forum Komunitas Belajar internal maupun pelatihan eksternal.`,
              ],
            },
            {
              heading: 'C. Profil Rapor Pendidikan dan Analisis Kebutuhan',
              paragraphs: [
                blankOr(
                  kosp.raporPendidikanCatatan,
                  `Berdasarkan hasil evaluasi Rapor Pendidikan dan Perencanaan Berbasis Data (PBD), ${schoolName} memprioritaskan program peningkatan mutu pada tiga pilar utama, yaitu penguatan kemampuan literasi membaca teks informasi dan sastra, penguatan numerasi pemecahan masalah kontekstual, serta pemeliharaan iklim keamanan, kebinekaan, dan karakter peserta didik.`
                ),
              ],
            },
            {
              heading: 'D. Analisis Konteks Nyata (SWOT)',
              paragraphs: [
                `Analisis kondisi internal (Strengths dan Weaknesses) serta kondisi eksternal (Opportunities dan Threats) dilakukan oleh Tim Pengembang Kurikulum bersama Dewan Pendidik guna memetakan prioritas strategi pembelajaran sebagaimana tersaji pada matriks SWOT di bawah ini.`,
              ],
            },
          ],
        },
        {
          id: 'kosp-swot-tbl',
          kind: 'table',
          title: 'Tabel 1.1 Matriks Analisis SWOT Satuan Pendidikan',
          columns: ['Komponen Analisis', `Kondisi Nyata / Temuan ${term.satuanLabel}`, 'Arah Kebijakan Kurikulum'],
          rows: [
            ['Strengths (Kekuatan)', swotS, 'Dipertahankan & dijadikan keunggulan layanan pembelajaran serta pembiasaan karakter'],
            ['Weaknesses (Kelemahan)', swotW, 'Ditindaklanjuti melalui komunitas belajar guru, workshop/IHT & supervisi klinis'],
            ['Opportunities (Peluang)', swotO, 'Dioptimalkan melalui kemitraan orang tua, instansi pembina & program daerah'],
            ['Threats (Tantangan)', swotT, 'Dimitigasi lewat penguatan budaya positif, literasi digital & layanan pendampingan'],
          ],
        },
        {
          id: 'kosp-bab1-hukum',
          kind: 'prose',
          title: 'E. LANDASAN HUKUM PENYUSUNAN',
          pageBreakAfter: true,
          paragraphs: [
            `Penyusunan Dokumen 1 ${docKepanjangan} ${schoolName} Tahun Pelajaran ${tahunAjaran} berpedoman pada peraturan perundang-undangan dan regulasi pendidikan yang berlaku, meliputi:`,
          ],
          subsections: [
            {
              numberedItems: term.landasanHukumList,
            },
          ],
        },
        // HALAMAN 6: BAB II VISI, MISI, DAN TUJUAN
        {
          id: 'kosp-bab2',
          kind: 'prose',
          pageBreakBefore: true,
          pageBreakAfter: true,
          title: `BAB II. VISI, MISI, DAN TUJUAN ${satuanUpper}`,
          headerLines: {
            line1: 'BAB II.',
            line2: `VISI, MISI, DAN TUJUAN ${satuanUpper}`,
            subHeadingAfter: `IDENTITAS ${satuanUpper}`,
          },
          paragraphs: [
            `${schoolName} (NPSN: ${npsn}) — Jenjang ${docJenjang}, Akreditasi ${akreditasi}, beralamat di ${schoolLocationLine}.`,
          ],
          subsections: [
            {
              heading: `A. Visi ${term.satuanLabel}`,
              paragraphs: [
                blankOr(
                  kosp.visi,
                  `Terwujudnya peserta didik ${schoolName} yang beriman dan bertakwa kepada Tuhan Yang Maha Esa, berakhlak mulia, unggul dalam prestasi literasi dan numerasi, bernalar kritis, kreatif, mandiri, serta peduli lingkungan.`
                ),
                `Indikator ketercapaian visi tersebut dijabarkan secara operasional pada pembentukan karakter Profil Lulusan, penguasaan kompetensi abad ke-21, budaya mutu pembelajaran di kelas, serta harmonisasi lingkungan belajar yang aman dan inklusif.`,
              ],
            },
            {
              heading: `B. Misi ${term.satuanLabel}`,
              paragraphs: [
                `Untuk mewujudkan visi yang telah ditetapkan, ${schoolName} merumuskan misi operasional sebagai langkah strategis bersama seluruh warga ${satuanLower}:`,
              ],
              numberedItems: misiNumberedItems,
            },
            {
              heading: `C. Tujuan ${term.satuanLabel}`,
              paragraphs: [
                `Mengacu pada visi dan misi di atas, tujuan penyelenggaraan pendidikan di ${schoolName} dirumuskan dalam target bertahap jangka pendek, menengah, dan panjang sebagai berikut:`,
              ],
              numberedItems: tujuanNumberedItems,
            },
          ],
        },
        // HALAMAN 7: BAB III PENGORGANISASIAN PEMBELAJARAN
        {
          id: 'kosp-bab3-prose',
          kind: 'prose',
          pageBreakBefore: true,
          title: 'BAB III. PENGORGANISASIAN PEMBELAJARAN',
          headerLines: {
            line1: 'BAB III.',
            line2: 'PENGORGANISASIAN PEMBELAJARAN',
          },
          paragraphs: [],
          subsections: [
            {
              heading: 'A. Pembelajaran Intrakurikuler dan Muatan Lokal',
              paragraphs: [
                blankOr(
                  kosp.intrakurikuler,
                  `Pembelajaran intrakurikuler mencakup seluruh mata pelajaran wajib, mata pelajaran pilihan, serta muatan lokal daerah yang dirancang untuk mencapai Capaian Pembelajaran (CP) pada setiap fase sesuai ${regulasiKurikulum}.`
                ),
                `Pelaksanaan kegiatan belajar mengajar menerapkan pendekatan pembelajaran mendalam (berkesadaran, bermakna, dan menggembirakan) dengan memperhatikan kesiapan, minat, dan profil belajar peserta didik (pembelajaran berdiferensiasi).`,
              ],
            },
            {
              heading: 'B. Struktur Kurikulum dan Alokasi Beban Belajar',
              paragraphs: [
                `Pengaturan beban belajar per minggu dan per tahun disusun mengacu pada struktur kurikulum resmi jenjang ${docJenjang} dengan mempertimbangkan 36 minggu efektif dalam satu tahun pelajaran. Rincian alokasi Jam Pelajaran (JP) per mata pelajaran disajikan pada Tabel 3.1 di bawah ini.`,
              ],
            },
          ],
        },
        {
          id: 'kosp-bab3-jp-tbl',
          kind: 'table',
          title: `Tabel 3.1 Struktur Intrakurikuler & Beban Belajar (${docJenjang})`,
          columns: ['No', 'Mata Pelajaran / Rumpun', 'Alokasi JP / Beban Belajar', 'Keterangan Regulasi'],
          rows: buildIntrakurikulerScheduleRows(docJenjang),
        },
        {
          id: 'kosp-bab3-koku-prose',
          kind: 'prose',
          title: `C. PEMBELAJARAN KOKURIKULER (${term.isMadrasah ? 'P5RA' : 'P5 / PROJEK KARAKTER'})`,
          paragraphs: [],
          subsections: [
            {
              paragraphs: [
                blankOr(
                  kosp.kokurikuler,
                  `Kegiatan kokurikuler ${term.kokurikulerLabel} dilaksanakan secara lintas disiplin ilmu untuk menguatkan delapan dimensi profil lulusan serta nilai karakter kebangsaan dan keagamaan. Pelaksanaannya dijadwalkan secara terstruktur melalui sistem blok atau reguler terpadu disertai pameran/gelar karya pada akhir projek.`
                ),
              ],
            },
          ],
        },
        {
          id: 'kosp-bab3-koku-tbl',
          kind: 'table',
          title: `Tabel 3.2 Matriks Program Kokurikuler (${term.isMadrasah ? 'P5RA' : 'P5'}) & Ekstrakurikuler`,
          columns: ['Jenis Kegiatan', 'Tema / Bidang Fokus', 'Sasaran Nilai Karakter', 'Pelaksanaan & JP'],
          rows: [
            ['Kokurikuler 1', 'Gaya Hidup Berkelanjutan & Peduli Lingkungan', 'Beriman, Gotong Royong, Kreatif', 'Semester Ganjil (Terjadwal)'],
            ['Kokurikuler 2', 'Kearifan Lokal & Kebinekaan Indonesia', 'Berkebinekaan Global, Bernalar Kritis', 'Semester Genap (Gelar Karya)'],
            ['Ekstrakurikuler Wajib', 'Pendidikan Kepramukaan / Kepanduan', 'Kemandirian, Kepemimpinan & Disiplin', 'Setiap Pekan (2 JP)'],
            ['Ekstrakurikuler Pilihan', 'Olahraga, Seni, Sains/KIR & Keagamaan', 'Minat Bakat & Prestasi Peserta Didik', 'Terjadwal Sesuai Pilihan'],
          ],
        },
        {
          id: 'kosp-bab3-lanjutan',
          kind: 'prose',
          title: 'D. EKSTRAKURIKULER, PEMBIASAAN, ASESMEN & KRITERIA KELULUSAN',
          paragraphs: [],
          subsections: [
            {
              heading: 'D. Program Ekstrakurikuler dan Pengembangan Diri',
              paragraphs: [
                blankOr(
                  kosp.ekstrakurikuler,
                  `Program ekstrakurikuler dan pengembangan diri diarahkan untuk memfasilitasi bakat, minat, kepemimpinan, serta potensi nonakademik peserta didik melalui kegiatan wajib maupun pilihan:`
                ),
              ],
              numberedItems: [
                'Ekstrakurikuler Wajib: Pendidikan Kepramukaan / Kepanduan sebagai wahana pembinaan kemandirian, cinta tanah air, dan ketangkasan.',
                'Ekstrakurikuler Pilihan Bidang Olahraga dan Kesehatan: Futsal, bola voli, bulu tangkis, pencak silat, dan PMR/UKS.',
                'Ekstrakurikuler Pilihan Bidang Seni, Sains, dan Keagamaan: Seni tari/musik, Karya Ilmiah Remaja (KIR)/olimpiade sains, baca tulis Al-Qur’an/tahfidz, serta pembinaan ibadah.',
                blankOr(
                  kosp.pengembanganDiri,
                  'Layanan Bimbingan Konseling dan Pendampingan Karier/Belajar: Konseling pribadi-sosial, deteksi dini kesulitan belajar, dan pendampingan prestasi lomba.'
                ),
              ],
            },
            {
              heading: 'E. Program Pembiasaan Budaya Positif',
              paragraphs: [
                blankOr(
                  kosp.pembiasaanProgram,
                  `Pembiasaan karakter positif dibangun secara konsisten melalui budaya ${satuanLower} yang ramah anak dan religius:`
                ),
              ],
              numberedItems: [
                'Pembiasaan Rutin Harian: Penyambutan pagi 5S (Senyum, Salam, Sapa, Sopan, Santun), doa bersama sebelum dan sesudah belajar, serta gerakan literasi membaca 15 menit sebelum jam pelajaran pertama.',
                'Pembiasaan Keagamaan dan Kebersihan: Salat berjamaah/pembinaan rohani sesuai agama peserta didik, Jumat Bersih dan Sehat, serta gerakan peduli sampah kelas.',
                'Pembiasaan Spontan dan Keteladanan: Budaya antre, menjaga kebersihan fasilitas umum, berbahasa santun, serta keteladanan kedisiplinan oleh seluruh pendidik dan tenaga kependidikan.',
              ],
            },
            {
              heading: 'F. Pengaturan Asesmen dan Kriteria Ketercapaian Tujuan Pembelajaran (KKTP)',
              paragraphs: [
                `Penilaian hasil belajar peserta didik berpedoman pada prinsip keadilan, objektivitas, dan keterpaduan dalam proses pembelajaran melalui tiga bentuk asesmen:`,
              ],
              numberedItems: [
                'Asesmen Diagnostik (Awal Pembelajaran): Dilakukan pada awal tahun atau awal lingkup materi untuk memetakan kesiapan belajar, minat, dan kebutuhan dukungan peserta didik.',
                'Asesmen Formatif (Selama Proses KBM): Berupa observasi kelas, kuis singkat, diskusi, dan umpan balik langsung guna memperbaiki strategi mengajar dan membantu murid mencapai Tujuan Pembelajaran.',
                'Asesmen Sumatif (Lingkup Materi, STS & SAS/SAT): Dilaksanakan untuk memastikan ketercapaian keseluruhan Tujuan Pembelajaran pada akhir unit maupun akhir semester.',
              ],
            },
          ],
        },
        {
          id: 'kosp-bab3-kktp-tbl',
          kind: 'table',
          title: 'Tabel 3.3 Acuan KKTP (Kriteria Ketercapaian Tujuan Pembelajaran)',
          columns: ['Interval Skor', 'Kategori Penguasaan', 'Kriteria Deskriptif', 'Tindak Lanjut'],
          rows: [
            ['0 – 60', 'Belum Mencapai Ketuntasan', 'Memerlukan bimbingan intensif menyeluruh', 'Remedial terbimbing pada seluruh indikator'],
            ['61 – 74', 'Belum Mencapai di Bagian Tertentu', 'Menguasai konsep dasar, perlu penguatan aplikasi', 'Remedial terfokus pada bagian indikator tertentu'],
            ['75 – 87', 'Sudah Mencapai Ketuntasan (Baik)', 'Mencapai standar TP dan mampu mengaplikasikan', 'Tuntas, siap melanjutkan ke TP berikutnya'],
            ['88 – 100', 'Sangat Baik (Melampaui Target)', 'Menunjukkan pemikiran kritis & kreasi mandiri', 'Diberikan pengayaan / proyek tingkat lanjut'],
          ],
        },
        {
          id: 'kosp-bab3-kelulusan',
          kind: 'prose',
          title: 'G. KRITERIA KENAIKAN KELAS DAN KELULUSAN',
          pageBreakAfter: true,
          paragraphs: [
            `Penetapan kenaikan kelas dan kelulusan peserta didik diputuskan melalui rapat dewan pendidik ${schoolName} dengan mengacu pada ketentuan:`,
          ],
          subsections: [
            {
              numberedItems: [
                'Menyelesaikan seluruh program pembelajaran intrakurikuler pada dua semester (Ganjil dan Genap) tahun pelajaran berjalan.',
                `Mengikuti dan berpartisipasi aktif dalam kegiatan kokurikuler ${term.isMadrasah ? 'P5RA' : 'P5'} sesuai tema yang ditetapkan ${satuanLower}.`,
                'Memperoleh deskripsi capaian kompetensi dan laporan kemajuan belajar (rapor) yang menunjukkan perkembangan sikap/perilaku minimal berkategori Baik.',
                'Memenuhi tingkat kehadiran minimal yang ditetapkan dalam tata tertib akademik tanpa alasan ketidakhadiran tanpa keterangan (alpa) melampaui batas toleransi.',
                'Khusus tingkat akhir jenjang, telah mengikuti seluruh rangkaian Asesmen Sumatif Akhir Jenjang sesuai peraturan yang berlaku.',
              ],
            },
          ],
        },
        // HALAMAN 8: BAB IV KALENDER PENDIDIKAN
        {
          id: 'kosp-bab4-prose',
          kind: 'prose',
          pageBreakBefore: true,
          title: 'BAB IV. KALENDER PENDIDIKAN DAN HARI EFEKTIF',
          headerLines: {
            line1: 'BAB IV.',
            line2: 'KALENDER PENDIDIKAN DAN HARI EFEKTIF',
          },
          paragraphs: [],
          subsections: [
            {
              heading: 'A. Pengaturan Permulaan Tahun Pelajaran dan Minggu Efektif',
              paragraphs: [
                `Kalender Pendidikan ${schoolName} Tahun Pelajaran ${tahunAjaran} disusun dengan memadukan kalender pendidikan resmi dari ${term.instansiInduk} serta agenda program kerja ${satuanLower}. Permulaan tahun pelajaran dimulai pada bulan Juli dan berakhir pada bulan Juni tahun berikutnya.`,
              ],
              numberedItems: [
                'Semester Ganjil berlangsung selama bulan Juli hingga Desember dengan minimal 18 minggu efektif pembelajaran tatap muka.',
                'Semester Genap berlangsung selama bulan Januari hingga Juni dengan minimal 18 minggu efektif pembelajaran tatap muka.',
                'Pengaturan waktu libur meliputi jeda tengah semester/akhir semester, libur hari besar nasional dan keagamaan, serta libur khusus daerah sesuai ketetapan pemerintah.',
              ],
            },
            {
              heading: `B. Matriks Penjabaran Kalender Pendidikan (${tahunAjaran})`,
              paragraphs: [
                `Rekapitulasi distribusi hari efektif belajar, hari libur resmi, dan agenda akademik utama per triwulan tersaji dalam Tabel 4.1 berikut.`,
              ],
            },
          ],
        },
        {
          id: 'kosp-bab4-kaldik',
          kind: 'table',
          pageBreakAfter: true,
          title: `Tabel 4.1 Penjabaran Kalender Pendidikan & Rekap Hari Efektif (${tahunAjaran})`,
          columns: ['No', 'Rentang Bulan / Periode', 'Hari Efektif', 'Hari Non-Efektif / Libur', 'Agenda Akademik & Kegiatan'],
          rows: kaldikRows,
        },
        // HALAMAN 9: BAB V PERENCANAAN PEMBELAJARAN
        {
          id: 'kosp-bab5-perencanaan',
          kind: 'prose',
          pageBreakBefore: true,
          pageBreakAfter: true,
          title: 'BAB V. PERENCANAAN PEMBELAJARAN',
          headerLines: {
            line1: 'BAB V.',
            line2: 'PERENCANAAN PEMBELAJARAN',
          },
          paragraphs: [],
          subsections: [
            {
              heading: 'A. Perencanaan Pembelajaran Ruang Lingkup Satuan Pendidikan',
              paragraphs: [
                blankOr(
                  kosp.perencanaanPembelajaran,
                  `Pada tingkat satuan pendidikan, Tim Pengembang Kurikulum bersama seluruh pendidik melakukan analisis Capaian Pembelajaran (CP) per fase guna merumuskan Tujuan Pembelajaran (TP) dan menyusun Alur Tujuan Pembelajaran (ATP) yang runtut lintas kelas dan lintas semester.`
                ),
                `ATP tersebut kemudian dijabarkan secara terpadu ke dalam Program Tahunan (Prota), Program Semester (Promes), dan kalender asesmen bersama agar tidak terjadi tumpang tindih materi maupun beban tugas berlebih bagi peserta didik.`,
              ],
            },
            {
              heading: 'B. Perencanaan Pembelajaran Ruang Lingkup Kelas',
              paragraphs: [
                `Pada ruang lingkup kelas, setiap pendidik wajib menyusun Modul Ajar atau Rencana Pelaksanaan Pembelajaran (RPP) yang kontekstual, fleksibel, dan berorientasi pada pembelajaran mendalam. Setiap modul ajar sekurang-kurangnya memuat komponen:`,
              ],
              numberedItems: [
                'Identitas Modul Ajar (satuan pendidikan, fase, kelas, semester, mata pelajaran, alokasi waktu JP, dan profil lulusan yang disasar).',
                'Tujuan Pembelajaran operasional beserta Kriteria Ketercapaian Tujuan Pembelajaran (KKTP) dan asesmen diagnostik awal.',
                'Langkah Kegiatan Pembelajaran Inti berdiferensiasi yang mencakup tahap Pendahuluan (apersepsi dan pertanyaan pemantik), Kegiatan Inti (memahami, mengaplikasi, merefleksi), serta Kegiatan Penutup.',
                'Lembar Kerja Peserta Didik (LKPD), bahan bacaan pendidik-peserta didik, media pembelajaran kontekstual, serta instrumen rubrik asesmen dan tindak lanjut remedial-pengayaan.',
              ],
            },
            {
              heading: 'C. Prinsip Pembelajaran Berdiferensiasi dan Inklusif',
              paragraphs: [
                `Agar setiap peserta didik berkembang optimal sesuai potensinya, pendidik menerapkan empat strategi diferensiasi di dalam kelas:`,
              ],
              numberedItems: [
                'Diferensiasi Konten: Menyajikan bahan ajar dalam variasi format teks, visual, audio, maupun benda konkret.',
                'Diferensiasi Proses: Menyediakan pendampingan bertahap (scaffolding), kerja kelompok heterogen, atau stasiun belajar sesuai kesiapan murid.',
                'Diferensiasi Produk: Memberi keleluasaan murid menunjukkan penguasaan konsep melalui laporan tertulis, presentasi lisan, poster, maupun prototipe karya.',
                'Diferensiasi Lingkungan Belajar: Mengatur tata ruang kelas yang aman, nyaman, interaktif, serta mendukung kolaborasi positif.',
              ],
            },
          ],
        },
        // HALAMAN 10: BAB VI PENDAMPINGAN, EVALUASI, DAN PENGEMBANGAN PROFESIONAL
        {
          id: 'kosp-bab6-evaluasi',
          kind: 'prose',
          pageBreakBefore: true,
          pageBreakAfter: true,
          title: 'BAB VI. PENDAMPINGAN, EVALUASI, DAN PENGEMBANGAN PROFESIONAL',
          headerLines: {
            line1: 'BAB VI.',
            line2: 'PENDAMPINGAN, EVALUASI, DAN PENGEMBANGAN PROFESIONAL',
          },
          paragraphs: [],
          subsections: [
            {
              heading: 'A. Pendampingan Pembelajaran (Supervisi Klinis dan Coaching)',
              paragraphs: [
                blankOr(
                  kosp.evaluasiPendampingan,
                  `${term.kepalaLabel} bersama ${term.pengawasLabel} serta tim pendamping internal melaksanakan supervisi akademik berbasis pendekatan coaching sekurang-kurangnya dua kali setiap semester dengan siklus terstruktur:`
                ),
              ],
              numberedItems: [
                'Tahap Pra-Observasi: Penelaahan perangkat ajar (ATP, Modul Ajar, LKPD, dan instrumen asesmen) serta kesepakatan fokus pengamatan di kelas.',
                'Tahap Observasi Pelaksanaan: Pengamatan langsung proses pembelajaran mendalam, interaksi guru-murid, manajemen kelas, dan pemanfaatan media pembelajaran.',
                'Tahap Pasca-Observasi (Refleksi & Tindak Lanjut): Dialog reflektif berbasis data pengamatan untuk merumuskan rencana perbaikan dan dukungan pengembangan profesional guru.',
              ],
            },
            {
              heading: 'B. Evaluasi Implementasi Kurikulum',
              paragraphs: [
                `Evaluasi keterlaksanaan ${docSingkatan} dijalankan secara sistematis melalui dua rentang waktu:`,
              ],
              numberedItems: [
                'Evaluasi Jangka Pendek (Per Unit / Per Semester): Mengukur efektivitas alokasi waktu KBM, ketercapaian ATP, efektivitas instrumen asesmen, serta kendala teknis pelaksanaan pembelajaran di tiap kelas.',
                `Evaluasi Jangka Panjang (Tahunan): Dilaksanakan pada akhir tahun pelajaran melalui rapat pleno Dewan Pendidik dan ${term.komiteLabel} dengan merujuk pada Rapor Pendidikan serta masukan pemangku kepentingan untuk pemutakhiran ${docSingkatan} tahun berikutnya.`,
              ],
            },
            {
              heading: 'C. Pengembangan Keprofesian Berkelanjutan (PKB) dan Komunitas Belajar',
              paragraphs: [
                `Peningkatan mutu pendidik dan tenaga kependidikan diselenggarakan secara berkelanjutan melalui program:`,
              ],
              numberedItems: [
                `Aktivasi Komunitas Belajar (Kombel) internal ${schoolName} secara rutin setiap bulan untuk berbagi praktik baik pembelajaran berdiferensiasi dan asesmen formatif.`,
                'Penyelenggaraan In-House Training (IHT) dan lokakarya penyusunan modul ajar, pemanfaatan platform pembelajaran digital, serta penguatan literasi-numerasi.',
                `Partisipasi aktif pendidik pada forum KKG/MGMP, pelatihan mandiri platform kemitraan pendidikan, dan bimbingan teknis bersama ${term.pengawasLabel}.`,
              ],
            },
          ],
        },
        // HALAMAN 11: BAB VII PENUTUP
        {
          id: 'kosp-bab7-penutup',
          kind: 'prose',
          pageBreakBefore: true,
          pageBreakAfter: true,
          title: 'BAB VII. PENUTUP',
          headerLines: {
            line1: 'BAB VII.',
            line2: 'PENUTUP',
          },
          paragraphs: [],
          subsections: [
            {
              heading: 'A. Kesimpulan Operasional',
              paragraphs: [
                `Dokumen 1 ${docKepanjangan} ${schoolName} Tahun Pelajaran ${tahunAjaran} ini merupakan pedoman resmi, operasional, dan mengikat bagi seluruh pemangku kepentingan di lingkungan ${satuanLower} dalam merencanakan, melaksanakan, mengawasi, dan mengevaluasi seluruh program layanan pendidikan.`,
              ],
            },
            {
              heading: 'B. Harapan dan Komitmen Pelaksanaan',
              paragraphs: [
                `Keberhasilan implementasi kurikulum ini sangat bergantung pada dedikasi, kolaborasi, dan komitmen bersama antara ${term.kepalaLabel}, seluruh Dewan Pendidik, Tenaga Kependidikan, peserta didik, orang tua/wali, serta ${term.komiteLabel}. Diharapkan seluruh program pembelajaran intrakurikuler, ${term.kokurikulerLabel}, ekstrakurikuler, dan pembiasaan karakter berjalan selaras demi mencetak generasi unggul yang berakhlak mulia.`,
              ],
            },
            {
              heading: 'C. Ketentuan Pemberlakuan dan Peninjauan',
              paragraphs: [
                `Kurikulum ini mulai berlaku sejak tanggal ditetapkan pada Lembar Pengesahan untuk Tahun Pelajaran ${tahunAjaran} dan akan ditinjau kembali pada akhir tahun pelajaran sesuai dinamika regulasi pendidikan serta hasil evaluasi Rapor Pendidikan terbaru.`,
              ],
            },
          ],
        },
        // ================= 6 LAMPIRAN RESMI KSP =================
        {
          id: 'kosp-lamp1-sk',
          kind: 'prose',
          showKopSurat: true,
          pageBreakBefore: true,
          pageBreakAfter: true,
          title: `LAMPIRAN 1: SK PEMBERLAKUAN ${docSingkatan} TAHUN PELAJARAN ${tahunAjaran}`,
          headerLines: {
            line1: 'LAMPIRAN 1:',
            line2: `SK PEMBERLAKUAN ${docSingkatan} TAHUN PELAJARAN ${tahunAjaran}`,
            extraCenteredLines: [
              {
                text: `KEPUTUSAN ${term.kepalaLabel.toUpperCase()} ${schoolName.toUpperCase()}`,
                bold: false,
              },
              {
                text: `NOMOR: ${blankOr(ctx.kopSurat.nomorSurat, '........................................')}`,
                bold: false,
              },
              {
                text: `TENTANG PENETAPAN DAN PEMBERLAKUAN ${docSingkatan.toUpperCase()} TAHUN PELAJARAN ${tahunAjaran}`,
                bold: true,
                spaceAfter: true,
              },
            ],
          },
          paragraphs: [],
          subsections: [
            {
              heading: 'MENIMBANG:',
              numberedItems: [
                `Bahwa dalam rangka menjamin kelancaran, ketertiban, dan mutu penyelenggaraan pembelajaran Tahun Pelajaran ${tahunAjaran}, perlu menetapkan berlakunya Dokumen 1 ${docKepanjangan} ${schoolName}.`,
                `Bahwa rancangan Dokumen 1 ${docSingkatan} telah dibahas bersama Tim Pengembang Kurikulum, Dewan Pendidik, ${term.komiteLabel}, dan diverifikasi oleh ${term.pengawasLabel}.`,
              ],
            },
            {
              heading: 'MENGINGAT:',
              numberedItems: term.landasanHukumList.slice(0, 4),
            },
            {
              heading: 'MEMUTUSKAN / MENETAPKAN:',
              numberedItems: [
                `Kesatu: Memberlakukan Dokumen 1 ${docKepanjangan} ${schoolName} Tahun Pelajaran ${tahunAjaran} sebagai pedoman resmi penyelenggaraan pendidikan.`,
                `Kedua: Seluruh pendidik dan tenaga kependidikan wajib menjadikan dokumen kurikulum ini sebagai acuan dalam menyusun perangkat ajar dan melaksanakan tugas pembelajaran.`,
                `Ketiga: Keputusan ini berlaku sejak tanggal ditetapkan (${formattedDate}), dan apabila terdapat kekeliruan di kemudian hari akan diadakan perbaikan sebagaimana mestinya.`,
              ],
            },
          ],
          signOff: {
            locationDate: `Ditetapkan di ${blankOr(ctx.kotaCetak, DOTS)}, ${formattedDate}`,
            roleLabel: `${term.kepalaLabel} ${schoolName}`,
            name: kspHeadName,
            nipLine: `NIP. ${headNip}`,
          },
        },
        {
          id: 'kosp-lamp2-tpk',
          kind: 'table',
          pageBreakBefore: true,
          pageBreakAfter: true,
          title: 'LAMPIRAN 2: SUSUNAN TIM PENGEMBANG KURIKULUM (TPK)',
          headerLines: {
            line1: 'LAMPIRAN 2:',
            line2: 'SUSUNAN TIM PENGEMBANG KURIKULUM (TPK)',
          },
          columns: ['No', 'Nama Personil', 'Jabatan dalam Dinas / TPK', 'Uraian Tugas'],
          rows: tpkRows,
        },
        {
          id: 'kosp-lamp3-undangan',
          kind: 'prose',
          showKopSurat: true,
          pageBreakBefore: true,
          pageBreakAfter: true,
          title: `LAMPIRAN 3: SURAT UNDANGAN RAPAT PENYUSUNAN & PENINJAUAN ${docSingkatan}`,
          headerLines: {
            line1: 'LAMPIRAN 3:',
            line2: `SURAT UNDANGAN RAPAT PENYUSUNAN & PENINJAUAN ${docSingkatan}`,
          },
          paragraphs: [
            `Nomor Surat: ${blankOr(ctx.kopSurat.nomorSurat, '........................................')}`,
            `Perihal: Undangan Rapat Pleno Penyusunan, Peninjauan, dan Penetapan ${docKepanjangan} Tahun Pelajaran ${tahunAjaran}`,
            `Kepada Yth. Bapak/Ibu Dewan Guru, Pengurus ${term.komiteLabel}, dan ${term.pengawasLabel} di Tempat.`,
            `Dengan hormat, dalam rangka finalisasi Dokumen 1 ${docKepanjangan} ${schoolName} Tahun Pelajaran ${tahunAjaran}, kami mengharap kehadiran Bapak/Ibu pada rapat pleno yang insyaallah dilaksanakan pada tanggal ${blankOr(kosp.tanggalRapatKsp, formattedDate)} bertempat di Ruang Rapat ${schoolName}. Mengingat pentingnya agenda pembahasan Visi, Misi, struktur kurikulum, dan kalender pendidikan tersebut, dimohon hadir tepat pada waktunya.`,
          ],
          signOff: {
            locationDate: `${blankOr(ctx.kotaCetak, DOTS)}, ${formattedDate}`,
            roleLabel: `${term.kepalaLabel} ${schoolName}`,
            name: kspHeadName,
            nipLine: `NIP. ${headNip}`,
          },
        },
        {
          id: 'kosp-lamp4-notulen',
          kind: 'prose',
          pageBreakBefore: true,
          pageBreakAfter: true,
          title: `LAMPIRAN 4: BERITA ACARA & NOTULEN RAPAT PENETAPAN VISI, MISI & ${docSingkatan}`,
          headerLines: {
            line1: 'LAMPIRAN 4:',
            line2: `BERITA ACARA & NOTULEN RAPAT PENETAPAN VISI, MISI & ${docSingkatan}`,
          },
          paragraphs: [
            `Pada hari/tanggal ${blankOr(kosp.tanggalRapatKsp, formattedDate)}, bertempat di ${schoolName}, telah dilaksanakan rapat pleno Dewan Pendidik bersama pengurus ${term.komiteLabel} dan ${term.pengawasLabel} dalam rangka peninjauan dan penetapan Dokumen 1 ${docKepanjangan} Tahun Pelajaran ${tahunAjaran}.`,
          ],
          subsections: [
            {
              heading: 'Pokok-Pokok Hasil Kesepakatan Rapat:',
              numberedItems: [
                'Penyelarasan hasil analisis SWOT dan refleksi Rapor Pendidikan sebagai dasar penentuan program prioritas pembelajaran.',
                `Penetapan dan pengesahan rumusan Visi, Misi, dan Tujuan ${term.satuanLabel} untuk Tahun Pelajaran ${tahunAjaran}.`,
                `Penetapan struktur pengorganisasian pembelajaran intrakurikuler, ${term.kokurikulerLabel}, program pembiasaan positif, serta ekstrakurikuler.`,
                'Penetapan Kalender Pendidikan, acuan KKTP, kriteria kenaikan kelas/kelulusan, serta mekanisme supervisi dan evaluasi kurikulum.',
              ],
            },
          ],
        },
        {
          id: 'kosp-lamp5-hadir',
          kind: 'table',
          pageBreakBefore: true,
          pageBreakAfter: true,
          title: `LAMPIRAN 5: DAFTAR HADIR RAPAT PENYUSUNAN ${docSingkatan}`,
          headerLines: {
            line1: 'LAMPIRAN 5:',
            line2: `DAFTAR HADIR RAPAT PENYUSUNAN ${docSingkatan}`,
          },
          columns: ['No', 'Nama Lengkap', 'Jabatan / Unsur', 'Tanda Tangan'],
          rows: rapatAttendeeRows,
        },
        {
          id: 'kosp-lamp6-validasi',
          kind: 'table',
          pageBreakBefore: true,
          title: `LAMPIRAN 6: INSTRUMEN VALIDASI / VERIFIKASI DOKUMEN OLEH ${term.pengawasLabel.toUpperCase()}`,
          headerLines: {
            line1: 'LAMPIRAN 6:',
            line2: `INSTRUMEN VALIDASI / VERIFIKASI DOKUMEN OLEH ${term.pengawasLabel.toUpperCase()}`,
          },
          columns: ['No', 'Komponen Dokumen 1 yang Divalidasi', 'Kelengkapan', 'Catatan / Rekomendasi Verifikator'],
          rows: [
            ['1', 'Halaman Sampul / Cover (Judul, Logo, NPSN, Tahun Pelajaran, Alamat)', 'Ada / Lengkap', 'Sesuai pedoman tata naskah dinas'],
            ['2', 'Lembar Pengesahan (4 Pejabat: Komite, Kepala, Pengawas, Dinas/Kemenag)', 'Ada / Lengkap', 'Siap ditandatangani & distempel resmi'],
            ['3', 'Kata Pengantar, Daftar Isi, BAB I & II (Konteks SWOT, Hukum, Visi-Misi)', 'Ada / Lengkap', 'Terstruktur, Times New Roman 12pt, spasi 1.5'],
            ['4', 'BAB III & IV (Struktur Mapel, P5/P5RA, KKTP & Kalender Pendidikan)', 'Ada / Lengkap', 'Sesuai alokasi JP regulasi berlaku'],
            ['5', 'BAB V–VII & Lampiran 1–5 (Perencanaan, Evaluasi, SK, TPK & Notulen)', 'Ada / Lengkap', blankOr(kosp.pengawasCatatanValidasi, 'Dokumen layak disahkan untuk diberlakukan')],
          ],
        },
      ];
    }

    case 'ks-sk-struktur': {
      const teachers = ctx.masterTeachers;
      const totalJtm = teachers.reduce((sum, t) => sum + (Number(t.jtm) || 0), 0);
      const structuralRows: string[][] = [
        [term.kepalaLabel, headName, headNip, 'Penanggung Jawab Manajemen, Kebijakan & Supervisi'],
        [`Komite ${term.satuanLabel}`, DOTS, '-', 'Mitra Pertimbangan & Dukungan Masyarakat'],
      ];

      if (wakasekOk) {
        structuralRows.push(
          [`${wakaPrefix} Kurikulum`, teachers[0]?.namaGuru || DOTS, teachers[0]?.nikNip || DOTS, 'Koordinator Pembelajaran, Jadwal & Asesmen'],
          [`${wakaPrefix} Kesiswaan`, teachers[1]?.namaGuru || DOTS, teachers[1]?.nikNip || DOTS, `Pembina Karakter, ${term.isMadrasah ? 'P5RA' : 'P5'} & Ekstrakurikuler`]
        );
      } else {
        structuralRows.push(
          ['Koordinator Tim Pengembang Kurikulum', teachers[0]?.namaGuru || DOTS, teachers[0]?.nikNip || DOTS, 'Penyusunan Kurikulum, ATP & Modul Ajar (Koordinator Kurikulum Jenjang Dasar)'],
          ['Bendahara BOS & Pengelola Administrasi', DOTS, DOTS, `Tata kelola RKAS BOS & Operator ${term.sistemDataLabel}`]
        );
      }

      if (teachers.length > 0) {
        const extraTeachers = teachers
          .filter((t) => Boolean((t.tugasTambahan || '').trim()))
          .map((t) => [
            sanitizeTugasTambahanForJenjang(t.tugasTambahan, docJenjang) || 'Guru / Wali Kelas',
            t.namaGuru,
            t.nikNip,
            `Mengampu ${t.mataPelajaran} (${t.kelas})`,
          ]);
        structuralRows.push(...extraTeachers);
      } else {
        structuralRows.push([
          wakasekOk ? `${wakaPrefix} / Wali Kelas` : 'Guru Kelas I–VI / Guru Mapel PAI & PJOK',
          DOTS,
          DOTS,
          'Tambahkan daftar pendidik melalui Master Data Guru / Impor Excel Dapodik/EMIS',
        ]);
      }

      return [
        {
          id: 'sk-meta',
          kind: 'keyvalue',
          title: 'Identitas Surat Keputusan Pembagian Tugas',
          rows: [
            { label: satuanFieldLabel, value: schoolName },
            { label: 'NPSN', value: npsn },
            { label: 'Tahun Pelajaran', value: `${tahunAjaran} (Semester ${ctx.semester})` },
            { label: `Pejabat Penetap (${term.kepalaLabel})`, value: `${headName} (NIP. ${headNip})` },
          ],
        },
        {
          id: 'sk-prose',
          kind: 'prose',
          title: `Keputusan ${term.kepalaLabel} Tentang Pembagian Tugas Mengajar & Struktur Organisasi`,
          paragraphs: [
            `MENIMBANG: a. Bahwa dalam rangka kelancaran pelaksanaan proses pembelajaran, bimbingan peserta didik, serta tertib administrasi pada ${schoolName} Tahun Pelajaran ${tahunAjaran} Semester ${ctx.semester}, perlu ditetapkan Pembagian Tugas Pendidik dan Struktur Organisasi ${term.satuanLabel}; b. Bahwa guru dan tenaga kependidikan yang tercantum dalam lampiran keputusan ini dipandang cakap dan memenuhi syarat kualifikasi akademik.`,
            `MENGINGAT: ${term.landasanHukumList.slice(0, 5).join(' ')}`,
            `MEMUTUSKAN / MENETAPKAN:\nKESATU: Menetapkan pembagian tugas mengajar guru, wali kelas, serta tugas tambahan struktural pada ${schoolName} Tahun Pelajaran ${tahunAjaran} Semester ${ctx.semester} sebagaimana terlampir;\nKEDUA: Menetapkan Struktur Organisasi ${term.satuanLabel} sesuai ketentuan jenjang ${docJenjang}${wakasekOk ? ` lengkap dengan unsur ${wakaPrefix}` : ' (Kepala, Komite, Bendahara, Operator, Koordinator Kurikulum, Guru Kelas & Guru Mapel)'};\nKETIGA: Setiap pendidik wajib menyusun perangkat ajar (CP, TP, ATP, Prota, Promes, Modul Ajar, KKTP) serta melaksanakan asesmen autentik;\nKEEMPAT: Beban Jam Tatap Muka (JTM) masing-masing guru berpedoman pada struktur kurikulum berlaku;\nKELIMA: Segala biaya akibat pelaksanaan keputusan ini dibebankan pada RKAS BOS yang relevan;\nKEENAM: Keputusan ini berlaku sejak tanggal ditetapkan (${formattedDate}) dan akan ditinjau kembali jika terdapat kekeliruan.`,
          ],
        },
        {
          id: 'sk-struktur-org',
          kind: 'table',
          title: `LAMPIRAN I — Struktur Organisasi ${term.satuanLabel} (Jenjang ${docJenjang})`,
          pageBreakBefore: true,
          headerLines: { line1: 'LAMPIRAN I:', line2: `STRUKTUR ORGANISASI ${schoolName.toUpperCase()}` },
          columns: ['Jabatan Struktural', 'Nama Pejabat / Pendidik', 'NIK / NIP', 'Keterangan Tugas'],
          rows: structuralRows,
        },
        {
          id: 'sk-tbl',
          kind: 'table',
          title: 'LAMPIRAN II — Daftar Pembagian Tugas Mengajar & JTM',
          pageBreakBefore: true,
          headerLines: { line1: 'LAMPIRAN II:', line2: `DAFTAR PEMBAGIAN TUGAS MENGAJAR & JTM TAHUN PELAJARAN ${tahunAjaran}` },
          columns: ['No', 'Kode', 'Nama Guru', 'NIK / NIP', 'Mata Pelajaran & Kelas', 'Jabatan / Tugas Tambahan', 'JTM'],
          rows:
            teachers.length > 0
              ? [
                  ...teachers.map((g, idx) => [
                    String(idx + 1),
                    g.kodeGuru || `G-${String(idx + 1).padStart(2, '0')}`,
                    g.namaGuru,
                    g.nikNip,
                    `${g.mataPelajaran} (${g.kelas})`,
                    sanitizeTugasTambahanForJenjang(g.tugasTambahan, docJenjang) || 'Guru Mata Pelajaran',
                    `${Number(g.jtm) || 0} JP`,
                  ]),
                  ['', '', 'TOTAL BEBAN JAM TATAP MUKA (JTM)', '', '', '', `${totalJtm} JP`],
                ]
              : [['1', '-', DOTS, DOTS, `Belum ada data guru — tambahkan via Master Data Guru / Impor ${term.sistemDataLabel}`, DOTS, '0 JP']],
        },
      ];
    }

    case 'ks-kehadiran-mutasi': {
      const attRows =
        ctx.principalDocs.teacherAttendance.length > 0
          ? ctx.principalDocs.teacherAttendance
          : ctx.masterTeachers.map((t) => ({
              id: `att-${t.id}`,
              namaGuru: t.namaGuru,
              nikNip: t.nikNip,
              hadir: 0,
              sakit: 0,
              izin: 0,
              alpa: 0,
            }));
      const mutRows = ctx.principalDocs.studentMutations;

      return [
        {
          id: 'kehadiran-meta',
          kind: 'keyvalue',
          title: `Identitas Rekapitulasi Kehadiran & Mutasi ${term.satuanLabel}`,
          rows: [
            { label: satuanFieldLabel, value: schoolName },
            { label: 'NPSN', value: npsn },
            { label: 'Tahun Pelajaran', value: `${tahunAjaran} (Semester ${ctx.semester})` },
            { label: 'Bulan Laporan', value: blankOr(ctx.principalDocs.bulanRekapKehadiran, DOTS) },
          ],
        },
        {
          id: 'kehadiran-tbl',
          kind: 'table',
          title: `Rekapitulasi Kehadiran Guru Bulanan (${blankOr(ctx.principalDocs.bulanRekapKehadiran, 'Bulan Aktif')})`,
          columns: ['No', 'Nama Guru', 'NIK / NIP', 'Hadir', 'Sakit', 'Izin', 'Alpa', '% Kehadiran'],
          rows:
            attRows.length > 0
              ? attRows.map((r, idx) => {
                  const totalHari = r.hadir + r.sakit + r.izin + r.alpa;
                  const pct = totalHari > 0 ? `${((r.hadir / totalHari) * 100).toFixed(1)}%` : DOTS;
                  return [
                    String(idx + 1),
                    blankOr(r.namaGuru),
                    blankOr(r.nikNip),
                    String(r.hadir),
                    String(r.sakit),
                    String(r.izin),
                    String(r.alpa),
                    pct,
                  ];
                })
              : [['1', DOTS, DOTS, '0', '0', '0', '0', DOTS]],
        },
        {
          id: 'mutasi-tbl',
          kind: 'table',
          title: 'Rekapitulasi Mutasi Peserta Didik per Kelas (L/P)',
          columns: ['Kelas', 'Awal (L)', 'Awal (P)', 'Masuk (L/P)', 'Keluar (L/P)', 'Akhir (L)', 'Akhir (P)', 'Total Akhir'],
          rows:
            mutRows.length > 0
              ? mutRows.map((m) => {
                  const akhirL = Math.max(0, m.awalL + m.masukL - m.keluarL);
                  const akhirP = Math.max(0, m.awalP + m.masukP - m.keluarP);
                  return [
                    blankOr(m.kelas),
                    String(m.awalL),
                    String(m.awalP),
                    `${m.masukL}/${m.masukP}`,
                    `${m.keluarL}/${m.keluarP}`,
                    String(akhirL),
                    String(akhirP),
                    `${akhirL + akhirP}`,
                  ];
                })
              : [[DOTS, '0', '0', '0/0', '0/0', '0', '0', '0']],
        },
      ];
    }

    case 'ks-kaldik-jadwal': {
      const events = ctx.principalDocs.kaldikEvents;
      const scheds = ctx.principalDocs.masterSchedule;
      return [
        {
          id: 'kaldik-meta',
          kind: 'keyvalue',
          title: `Identitas Kalender Pendidikan & Jadwal Induk ${term.satuanLabel}`,
          rows: [
            { label: satuanFieldLabel, value: schoolName },
            { label: 'NPSN', value: npsn },
            { label: 'Tahun Pelajaran', value: `${tahunAjaran} (Semester ${ctx.semester})` },
            { label: term.kepalaLabel, value: `${headName} (NIP. ${headNip})` },
          ],
        },
        {
          id: 'kaldik-tbl',
          kind: 'table',
          title: `Kalender Pendidikan Semester ${ctx.semester} ${tahunAjaran}`,
          columns: ['No', 'Bulan', 'Hari Efektif', 'Libur Nasional', `Kegiatan Resmi ${term.satuanLabel}`],
          rows:
            events.length > 0
              ? events.map((ev, idx) => [
                  String(idx + 1),
                  blankOr(ev.bulan),
                  `${ev.hariEfektif} Hari`,
                  `${ev.liburNasional} Hari`,
                  blankOr(ev.kegiatanSekolah),
                ])
              : [['1', DOTS, DOTS, DOTS, 'Tambahkan rincian hari efektif & kegiatan pada Editor Kalender Pendidikan']],
        },
        {
          id: 'jadwal-induk-tbl',
          kind: 'table',
          title: `Matriks Jadwal Pelajaran Induk ${term.satuanLabel} (Terintegrasi Kode Guru)`,
          columns: ['Hari', 'Jam Ke', 'Waktu', 'Kelas', 'Mata Pelajaran', 'Kode Guru'],
          rows:
            scheds.length > 0
              ? scheds.map((s) => [
                  blankOr(s.hari),
                  blankOr(s.jamKe),
                  blankOr(s.waktu),
                  blankOr(s.kelas),
                  blankOr(s.mataPelajaran),
                  blankOr(s.kodeGuru),
                ])
              : [[DOTS, '-', '-', DOTS, 'Tambahkan baris jadwal induk pada Editor Kalender & Jadwal Induk', '-']],
        },
      ];
    }

    case 'ks-supervisi-pkg': {
      const scores = ctx.principalDocs.supervisiScores;
      const rated = scores.filter((s) => s.skor > 0);
      const avgRaw = rated.length > 0 ? rated.reduce((sum, s) => sum + s.skor, 0) / rated.length : 0;
      const finalScore = rated.length > 0 ? Math.round((avgRaw / 4) * 1000) / 10 : 0;
      const predikat =
        rated.length === 0
          ? DOTS
          : finalScore >= 91
            ? 'Amat Baik'
            : finalScore >= 76
              ? 'Baik'
              : finalScore >= 61
                ? 'Cukup'
                : 'Perlu Pembinaan';

      return [
        {
          id: 'pkg-meta',
          kind: 'keyvalue',
          title: 'Identitas Laporan Supervisi Akademik, Manajerial & PKG',
          rows: [
            { label: satuanFieldLabel, value: schoolName },
            { label: 'NPSN', value: npsn },
            { label: 'Tahun Pelajaran', value: `${tahunAjaran} (Semester ${ctx.semester})` },
            { label: 'Nama Guru yang Disupervisi', value: blankOr(ctx.principalDocs.supervisiNamaGuru, DOTS) },
            { label: 'Mata Pelajaran & Kelas', value: blankOr(ctx.principalDocs.supervisiMapelKelas, DOTS) },
            { label: `Supervisor (${term.kepalaLabel})`, value: `${headName} (NIP. ${headNip})` },
            { label: 'Nilai Akhir PKG (Skala 100)', value: rated.length > 0 ? `${finalScore.toFixed(1)}` : DOTS },
            { label: 'Predikat Kinerja Guru', value: predikat },
          ],
        },
        {
          id: 'pkg-kata-pengantar',
          kind: 'prose',
          title: 'KATA PENGANTAR',
          centeredTitle: true,
          pageBreakBefore: true,
          headerLines: { line1: 'KATA PENGANTAR', line2: `LAPORAN SUPERVISI AKADEMIK, MANAJERIAL & PKG` },
          paragraphs: [
            `Puji syukur ke hadirat Tuhan Yang Maha Esa atas terlaksananya program Supervisi Akademik, Supervisi Manajerial, dan Penilaian Kinerja Guru (PKG) di ${schoolName} pada Tahun Pelajaran ${tahunAjaran} Semester ${ctx.semester}.`,
            `Laporan ini disusun sebagai bentuk akuntabilitas kepemimpinan pembelajaran sekaligus instrumen pembinaan profesional berkelanjutan untuk memastikan setiap proses belajar di kelas berjalan efektif, berpusat pada peserta didik, dan sesuai standar nasional pendidikan.`,
          ],
        },
        {
          id: 'pkg-bab1',
          kind: 'prose',
          title: 'BAB I. PENDAHULUAN',
          pageBreakBefore: true,
          headerLines: { line1: 'BAB I.', line2: 'PENDAHULUAN' },
          paragraphs: [],
          subsections: [
            {
              heading: 'A. Latar Belakang',
              paragraphs: [
                `Peningkatan mutu hasil belajar peserta didik sangat ditentukan oleh kualitas interaksi pedagogik di ruang kelas dan ketertiban administrasi pembelajaran. Melalui supervisi klinis yang meliputi tahap pra-observasi, observasi kelas, dan pasca-observasi, ${term.kepalaLabel} dapat memetakan kekuatan mengajar sekaligus memberikan umpan balik yang konstruktif, objektif, dan berorientasi solusi.`,
              ],
            },
            {
              heading: 'B. Dasar Hukum',
              numberedItems: term.landasanHukumList.slice(0, 5),
            },
            {
              heading: 'C. Tujuan dan Sasaran',
              bulletItems: [
                'Menilai kesesuaian perencanaan (Modul Ajar/ATP/KKTP) dengan praktik pelaksanaan pembelajaran di kelas.',
                'Mengukur capaian kinerja guru secara objektif melalui instrumen skala 1–4 pada tahap pra, observasi, dan pasca-observasi.',
                'Menyusun rencana tindak lanjut pembinaan profesional guru serta program pendampingan komunitas belajar.',
              ],
            },
          ],
        },
        {
          id: 'pkg-bab2',
          kind: 'prose',
          title: 'BAB II. PEMBAHASAN & ANALISIS HASIL SUPERVISI',
          pageBreakBefore: true,
          headerLines: { line1: 'BAB II.', line2: 'PEMBAHASAN DAN ANALISIS HASIL SUPERVISI' },
          paragraphs: [
            `Berdasarkan rangkaian pengamatan dokumen perencanaan, pelaksanaan pembelajaran tatap muka, serta wawancara reflektif pasca-observasi pada ${blankOr(ctx.principalDocs.supervisiNamaGuru, 'pendidik yang disupervisi')}, diperoleh gambaran umum kinerja dengan skor akhir ${rated.length > 0 ? `${finalScore.toFixed(1)} (Predikat: ${predikat})` : 'sebagaimana tercantum pada instrumen penilaian berikut'}.`,
          ],
          subsections: [
            {
              heading: 'A. Analisis Kekuatan & Kendala Lapangan',
              bulletItems: [
                'Kekuatan: kesiapan administrasi inti, penguasaan materi pokok, serta penciptaan suasana kelas yang kondusif.',
                'Kendala: diferensiasi instruksional bagi peserta didik dengan kecepatan belajar beragam serta pemanfaatan asesmen formatif secara real-time masih perlu dioptimalkan.',
              ],
            },
            {
              heading: 'B. Tindak Lanjut & Rekomendasi Pembinaan',
              bulletItems: [
                'Melakukan sesi coaching individual serta berbagi praktik baik pada forum komunitas belajar sekolah/madrasah.',
                'Menyediakan contoh rubrik KKTP dan lembar asesmen formatif singkat untuk mempermudah pemetaan capaian belajar per pertemuan.',
                'Menjadwalkan supervisi tindak lanjut pada siklus semester berikutnya guna memverifikasi peningkatan kualitas pembelajaran.',
              ],
            },
          ],
        },
        {
          id: 'pkg-tbl',
          kind: 'table',
          title: 'Tabel 2.1 Instrumen Penilaian Pra-Observasi, Observasi, dan Pasca-Observasi (Skor 1–4)',
          columns: ['No', 'Tahap Supervisi', 'Indikator Penilaian', 'Skor (1–4)', 'Catatan & Rekomendasi'],
          rows: scores.map((s, idx) => [
            String(idx + 1),
            s.tahap,
            s.indikator,
            s.skor > 0 ? String(s.skor) : DOTS,
            blankOr(s.catatan, '-'),
          ]),
        },
        {
          id: 'pkg-bab3',
          kind: 'prose',
          title: 'BAB III. KESIMPULAN & PENUTUP',
          pageBreakBefore: true,
          headerLines: { line1: 'BAB III.', line2: 'KESIMPULAN DAN PENUTUP' },
          paragraphs: [
            `Pelaksanaan Supervisi Akademik, Manajerial, dan Penilaian Kinerja Guru (PKG) di ${schoolName} berjalan tertib, objektif, dan berorientasi pada perbaikan mutu pembelajaran berkelanjutan. Hasil analisis ini menjadi rujukan langsung dalam penyusunan program pengembangan keprofesian berkelanjutan (PKB) dan perencanaan kegiatan peningkatan kompetensi pada RKT/RKAS berikutnya.`,
            `Demikian laporan ini dibuat dengan sebenar-benarnya untuk dipergunakan sebagaimana mestinya.`,
          ],
        },
      ];
    }

    case 'ks-eds-rapor':
      return [
        {
          id: 'eds-meta',
          kind: 'keyvalue',
          title: `Identitas Laporan Evaluasi Diri ${term.satuanLabel} (EDS) & Sarana Prasarana`,
          rows: [
            { label: satuanFieldLabel, value: schoolName },
            { label: 'NPSN', value: npsn },
            { label: 'Tahun Pelajaran', value: `${tahunAjaran} (Semester ${ctx.semester})` },
            { label: 'Status Akreditasi', value: akreditasi },
            { label: `${term.kepalaLabel} Penanggung Jawab`, value: `${headName} (NIP. ${headNip})` },
          ],
        },
        {
          id: 'eds-kata-pengantar',
          kind: 'prose',
          title: 'KATA PENGANTAR',
          centeredTitle: true,
          pageBreakBefore: true,
          headerLines: { line1: 'KATA PENGANTAR', line2: `LAPORAN EVALUASI DIRI ${term.satuanLabel.toUpperCase()} (EDS)` },
          paragraphs: [
            `Puji syukur ke hadirat Tuhan Yang Maha Esa karena Laporan Evaluasi Diri ${term.satuanLabel} (EDS) berbasis Rapor Pendidikan dan Rekapitulasi Sarana Prasarana (KIB) ${schoolName} Tahun Pelajaran ${tahunAjaran} dapat disusun secara lengkap dan objektif.`,
            `Dokumen ini merupakan landasan utama dalam Perencanaan Berbasis Data (PBD) agar setiap program perbaikan mutu, penguatan kompetensi PTK, serta belanja operasional BOS/BOSP benar-benar menjawab akar persoalan di satuan pendidikan.`,
          ],
        },
        {
          id: 'eds-bab1',
          kind: 'prose',
          title: 'BAB I. PENDAHULUAN',
          pageBreakBefore: true,
          headerLines: { line1: 'BAB I.', line2: 'PENDAHULUAN' },
          paragraphs: [],
          subsections: [
            {
              heading: 'A. Latar Belakang',
              paragraphs: [
                `Sistem penjaminan mutu internal menuntut ${schoolName} melakukan refleksi tahunan yang jujur dan terukur terhadap delapan standar nasional pendidikan serta indikator prioritas Rapor Pendidikan. Melalui analisis capaian literasi, numerasi, karakter, iklim keamanan, serta kondisi sarana prasarana, pimpinan dapat mengambil keputusan strategis berbasis bukti nyata.`,
              ],
            },
            {
              heading: 'B. Dasar Hukum',
              numberedItems: term.landasanHukumList.slice(0, 5),
            },
            {
              heading: 'C. Tujuan dan Sasaran',
              bulletItems: [
                'Mengidentifikasi capaian layanan pendidikan yang sudah baik serta indikator prioritas yang memerlukan intervensi segera.',
                'Menetapkan akar masalah beserta rencana tindak lanjut PBD yang realistis dan terukur.',
                'Memutakhirkan kondisi aset/sarana prasarana (KIB-A, KIB-B, KIB-C) sebagai bahan perencanaan pemeliharaan rutin dan pengadaan.',
              ],
            },
          ],
        },
        {
          id: 'eds-bab2',
          kind: 'prose',
          title: 'BAB II. PEMBAHASAN & ANALISIS CAPAIAN EDS / RAPOR PENDIDIKAN',
          pageBreakBefore: true,
          headerLines: { line1: 'BAB II.', line2: 'PEMBAHASAN DAN ANALISIS CAPAIAN' },
          paragraphs: [
            `Berdasarkan pemetaan awal Rapor Pendidikan dan tinjauan lapangan terhadap iklim belajar di ${schoolName}, indikator Literasi (A.1), Numerasi (A.2), Indeks Karakter (A.3), serta Kualitas Pembelajaran (D.1) menjadi prioritas utama perbaikan berkelanjutan. Pemeliharaan aset dan peralatan pembelajaran turut dianalisis agar mendukung kelancaran kegiatan belajar mengajar.`,
          ],
          subsections: [
            {
              heading: 'A. Kendala & Akar Masalah Utama',
              bulletItems: [
                'Sebagian peserta didik membutuhkan pendampingan lebih intensif pada pemahaman bacaan inferensial dan soal pemecahan masalah numerasi.',
                'Variasi pemanfaatan hasil asesmen diagnostik awal dalam merancang kelompok belajar diferensiasi.',
                'Sebagian sarana pendukung ruang kelas dan perangkat TIK memerlukan jadwal pemeliharaan preventif yang teratur.',
              ],
            },
            {
              heading: 'B. Solusi Nyata & Rekomendasi Tindak Lanjut PBD',
              bulletItems: [
                'Menjalankan program pembiasaan literasi 15 menit terpandu serta klinik numerasi kontekstual setiap pekan.',
                'Mengoptimalkan komunitas belajar pendidik untuk merancang asesmen formatif dan tindak lanjut remedial/pengayaan.',
                'Mengintegrasikan daftar prioritas perbaikan sarana KIB-B dan KIB-C ke dalam penyusunan RKAS BOS tahun berjalan.',
              ],
            },
          ],
        },
        {
          id: 'eds-tbl',
          kind: 'table',
          title: 'Tabel 2.1 Matriks Indikator Rapor Pendidikan & Tindak Lanjut PBD',
          columns: ['Indikator Prioritas', `Capaian ${term.satuanLabel}`, 'Akar Masalah', 'Rencana Tindak Lanjut PBD'],
          rows: [
            ['A.1 Kemampuan Literasi', DOTS, 'Perlu pemetaan kecakapan membaca pemahaman', 'Penguatan pojok baca & literasi lintas mapel'],
            ['A.2 Kemampuan Numerasi', DOTS, 'Pembiasaan soal pemecahan masalah kontekstual', 'Klinik numerasi terstruktur setiap pekan'],
            ['A.3 Indeks Karakter', DOTS, 'Pembiasaan nilai profil lulusan di kelas', 'Integrasi pembiasaan positif & kokurikuler'],
            ['D.1 Kualitas Pembelajaran', DOTS, 'Optimalisasi asesmen formatif & diferensiasi', 'Supervisi klinis dan penguatan komunitas belajar'],
          ],
        },
        {
          id: 'kib-tbl',
          kind: 'table',
          title: `Tabel 2.2 Ringkasan Kartu Inventaris Barang (KIB) Sarpras ${term.satuanLabel}`,
          columns: ['Kode KIB', 'Jenis Aset / Barang', 'Jumlah', 'Kondisi', 'Keterangan'],
          rows: [
            ['KIB-A', `Tanah & Lingkungan ${term.satuanLabel}`, DOTS, DOTS, 'Sesuai sertifikat/dokumen aset resmi'],
            ['KIB-B', 'Peralatan & Mesin (Komputer, Proyektor, Meubelair)', DOTS, DOTS, 'Rekap inventaris barang operasional'],
            ['KIB-C', 'Gedung & Bangunan (Ruang Kelas, Lab, Perpustakaan)', DOTS, DOTS, 'Kondisi kelayakan bangunan satuan pendidikan'],
          ],
        },
        {
          id: 'eds-bab3',
          kind: 'prose',
          title: 'BAB III. KESIMPULAN & PENUTUP',
          pageBreakBefore: true,
          headerLines: { line1: 'BAB III.', line2: 'KESIMPULAN DAN PENUTUP' },
          paragraphs: [
            `Laporan Evaluasi Diri ${term.satuanLabel} (EDS) ini memberikan potret menyeluruh mengenai kekuatan, tantangan, serta arah kebijakan perbaikan mutu di ${schoolName}. Seluruh rekomendasi tindak lanjut akan dituangkan ke dalam Rencana Kerja Tahunan (RKT) dan dianggarkan secara proporsional pada RKAS BOS/BOSP.`,
            `Demikian laporan ini disusun sebagai bahan pertanggungjawaban dan acuan bersama dalam mewujudkan ekosistem pendidikan yang bermutu, aman, dan berdaya saing.`,
          ],
        },
      ];

    // ================= 13 GURU TEMPLATES =================
    case 'gr-cp': {
      const profile = resolveKepka046SubjectProfile(
        teacher.mataPelajaran || 'Pendidikan Pancasila',
        teacher.jenjang,
        teacher.fase
      );
      return [
        {
          id: 'cp-meta',
          kind: 'keyvalue',
          title: 'Identitas Capaian Pembelajaran (CP)',
          rows: [
            { label: satuanFieldLabel, value: schoolName },
            { label: 'NPSN', value: npsn },
            { label: 'Tahun Pelajaran', value: `${tahunAjaran} (Semester ${ctx.semester})` },
            { label: 'Mata Pelajaran', value: mapel },
            { label: 'Jenjang / Fase / Kelas', value: `${teacher.jenjang} / ${fase} / ${kelas}` },
            { label: 'Beban Jam Resmi', value: `${jpPerMinggu} JP/Minggu (${officialAlloc.semesterJp} JP/Semester · ${officialAlloc.annualJp} JP/Tahun)` },
            { label: 'Guru Pengampu', value: `${teacherName} (NIK/NIP: ${teacherNip})` },
            ...(ctx.kopSurat.includeRegulationRef && regulationLabel
              ? [{ label: 'Rujukan Regulasi', value: regulationLabel }]
              : []),
          ],
        },
        {
          id: 'cp-rasional',
          kind: 'prose',
          title: `Rasional & Karakteristik Capaian Pembelajaran — ${mapel} (${fase})`,
          paragraphs: [
            `KARAKTERISTIK MATA PELAJARAN: ${profile.pendekatanKhusus}. ${profile.catatanKhusus}`,
            `CAKUPAN FASE (${fase} · ${kelas}): Pada semester ${ctx.semester}, Capaian Pembelajaran diturunkan ke dalam ${babUnits.length} Bab/Unit pembelajaran terstruktur dengan total alokasi ${babUnits.reduce((s, b) => s + b.jp, 0)} JP.`,
          ],
        },
        {
          id: 'cp-elemen-tbl',
          kind: 'table',
          title: `Pemetaan Elemen Resmi & Rasional Capaian Pembelajaran — ${mapel}`,
          columns: ['No', 'Elemen Capaian Pembelajaran', 'Deskripsi Kompetensi Inti Fase', 'Keterkaitan Bab'],
          rows: profile.elemenResmi.map((el, idx) => {
            const matchedBabs = babUnits
              .filter((b) => b.elemenCp.toLowerCase() === el.toLowerCase())
              .map((b) => b.babLabel);
            return [
              String(idx + 1),
              el,
              `Peserta didik pada ${fase} (${kelas}) memahami, menganalisis, dan menerapkan kompetensi pada elemen ${el} secara kontekstual sesuai karakteristik ${profile.pendekatanKhusus}.`,
              matchedBabs.length > 0 ? matchedBabs.join(', ') : babUnits[idx]?.babLabel || `Bab ${idx + 1}`,
            ];
          }),
        },
      ];
    }

    case 'gr-tp':
      return [
        {
          id: 'tp-meta',
          kind: 'keyvalue',
          title: 'Identitas Rumusan Tujuan Pembelajaran (TP)',
          rows: [
            { label: satuanFieldLabel, value: schoolName },
            { label: 'NPSN', value: npsn },
            { label: 'Tahun Pelajaran', value: `${tahunAjaran} (Semester ${ctx.semester})` },
            { label: 'Mata Pelajaran / Fase / Kelas', value: `${mapel} · ${fase} · ${kelas}` },
            { label: 'Penyusun', value: `${teacherName} (NIK/NIP: ${teacherNip})` },
          ],
        },
        {
          id: 'tp-tbl',
          kind: 'table',
          title: `Uraian Tujuan Pembelajaran Rinci per Bab & Sub-Materi (${mapel})`,
          columns: ['Bab / Kode', 'Judul Bab & Sub-Materi', 'Elemen CP', 'Rumusan Tujuan Pembelajaran (TP)', 'JP'],
          rows: babUnits.map((b, idx) => [
            `${b.babLabel} (TP.${idx + 1})`,
            `${b.judulBab} — Sub-materi: ${b.subMateri}`,
            b.elemenCp,
            b.tujuanPembelajaran,
            `${b.jp} JP`,
          ]),
        },
      ];

    case 'gr-atp':
      return [
        {
          id: 'atp-meta',
          kind: 'keyvalue',
          title: 'Identitas Alur Tujuan Pembelajaran (ATP)',
          rows: [
            { label: satuanFieldLabel, value: schoolName },
            { label: 'NPSN', value: npsn },
            { label: 'Tahun Pelajaran', value: `${tahunAjaran} (Semester ${ctx.semester})` },
            { label: 'Mata Pelajaran / Fase / Kelas', value: `${mapel} · ${fase} · ${kelas}` },
            { label: 'Penyusun', value: `${teacherName} (NIK/NIP: ${teacherNip})` },
          ],
        },
        {
          id: 'atp-prose',
          kind: 'prose',
          title: `Alur Logis Pembelajaran & Pengurutan Kompetensi (${mapel} · ${fase})`,
          paragraphs: [
            `Alur Tujuan Pembelajaran (ATP) disusun secara sistematis dari konsep dasar menuju analisis terapan lintas ${babUnits.length} Bab materi untuk ${kelas} Semester ${ctx.semester}.`,
          ],
        },
        {
          id: 'atp-tbl',
          kind: 'table',
          title: 'Matriks Alur Tujuan Pembelajaran (ATP) / Silabus',
          columns: ['Urutan Bab', 'Elemen CP', 'Sub-Materi Pokok', 'Tujuan Pembelajaran', 'Strategi Diferensiasi', 'JP'],
          rows: babUnits.map((b) => [
            `${b.babLabel}: ${b.judulBab}`,
            b.elemenCp,
            b.subMateri,
            b.tujuanPembelajaran,
            b.diferensiasi,
            `${b.jp} JP`,
          ]),
        },
      ];

    case 'gr-prota': {
      const ganjil =
        ctx.teacherDocs.protaMonthsGanjil.length > 0
          ? ctx.teacherDocs.protaMonthsGanjil
          : DEFAULT_PROTA_GANJIL;
      const genap =
        ctx.teacherDocs.protaMonthsGenap.length > 0
          ? ctx.teacherDocs.protaMonthsGenap
          : DEFAULT_PROTA_GENAP;
      const allMonths = [...ganjil, ...genap];
      const totalMinggu = allMonths.reduce((s, m) => s + m.jumlahMinggu, 0);
      const totalTidakEfektif = allMonths.reduce((s, m) => s + m.mingguTidakEfektif, 0);
      const ganjilEfektif = ganjil.reduce(
        (s, m) => s + Math.max(0, m.jumlahMinggu - m.mingguTidakEfektif),
        0
      );
      const genapEfektif = genap.reduce(
        (s, m) => s + Math.max(0, m.jumlahMinggu - m.mingguTidakEfektif),
        0
      );
      const totalEfektif = ganjilEfektif + genapEfektif;
      const ganjilTotalJp = ganjilEfektif * jpPerMinggu;
      const genapTotalJp = genapEfektif * jpPerMinggu;
      const totalJpEfektif = ganjilTotalJp + genapTotalJp;

      const fullCatalogGanjil = getCurriculumBabCatalog(
        teacher.jenjang,
        teacher.fase,
        teacher.kelas,
        teacher.mataPelajaran || 'Pendidikan Pancasila',
        jpPerMinggu,
        ganjilTotalJp
      ).filter((b) => b.semester === 'Ganjil');

      const fullCatalogGenap = getCurriculumBabCatalog(
        teacher.jenjang,
        teacher.fase,
        teacher.kelas,
        teacher.mataPelajaran || 'Pendidikan Pancasila',
        jpPerMinggu,
        genapTotalJp
      ).filter((b) => b.semester === 'Genap');

      const ganjilBabs =
        ctx.semester === 'Ganjil'
          ? reconcileBabJpsToTotal(babUnits, ganjilTotalJp)
          : reconcileBabJpsToTotal(fullCatalogGanjil, ganjilTotalJp);
      const genapBabs =
        ctx.semester === 'Genap'
          ? reconcileBabJpsToTotal(babUnits, genapTotalJp)
          : reconcileBabJpsToTotal(fullCatalogGenap, genapTotalJp);
      const allAnnualBabs = [
        ...ganjilBabs.map((b) => ({ ...b, semesterLabel: 'Ganjil' })),
        ...genapBabs.map((b) => ({ ...b, semesterLabel: 'Genap' })),
      ];
      const totalAnnualAllocatedJp = allAnnualBabs.reduce((s, b) => s + b.jp, 0);

      return [
        {
          id: 'prota-meta',
          kind: 'keyvalue',
          title: 'Rekapitulasi Minggu Efektif & Total JP Tahunan',
          rows: [
            { label: satuanFieldLabel, value: schoolName },
            { label: 'NPSN', value: npsn },
            { label: 'Tahun Pelajaran', value: `${tahunAjaran} (Semester ${ctx.semester})` },
            { label: 'Mata Pelajaran / Kelas', value: `${mapel} · ${teacher.jenjang} ${kelas}` },
            { label: 'Rujukan Struktur Kurikulum', value: officialAlloc.regulationRef },
            { label: 'Beban Jam per Minggu', value: `${jpPerMinggu} JP / Minggu` },
            {
              label: 'Pekan Efektif (Ganjil / Genap / Tahun)',
              value: `${ganjilEfektif} Mg (${ganjilTotalJp} JP) + ${genapEfektif} Mg (${genapTotalJp} JP) = ${totalEfektif} Minggu (${totalJpEfektif} JP)`,
            },
            {
              label: 'Total Minggu Tidak Efektif',
              value: `${totalTidakEfektif} Minggu dari ${totalMinggu} Minggu Kalender`,
            },
          ],
        },
        {
          id: 'prota-pekan-tbl',
          kind: 'table',
          title: 'Perhitungan Rincian Pekan Efektif per Bulan (Semester Ganjil & Genap)',
          columns: [
            'Bulan',
            'Jml Minggu',
            'Tidak Efektif',
            'Minggu Efektif',
            'JP Tersedia',
            'Keterangan Non-Efektif',
          ],
          columnWidths: ['16%', '12%', '12%', '13%', '13%', '34%'],
          rows: [
            ...allMonths.map((m) => {
              const eff = Math.max(0, m.jumlahMinggu - m.mingguTidakEfektif);
              return [
                m.bulan,
                String(m.jumlahMinggu),
                String(m.mingguTidakEfektif),
                String(eff),
                `${eff * jpPerMinggu} JP`,
                m.keteranganTidakEfektif || '-',
              ];
            }),
            [
              'TOTAL 1 TAHUN',
              String(totalMinggu),
              String(totalTidakEfektif),
              String(totalEfektif),
              `${totalJpEfektif} JP`,
              'Sinkron 100% dengan Promes Ganjil & Genap',
            ],
          ],
        },
        {
          id: 'prota-dist-tbl',
          kind: 'table',
          title: `Distribusi Alokasi Waktu Tahunan per Bab Materi — ${mapel}`,
          columns: ['Semester', 'Bab / Unit', 'Judul Bab & Sub-Materi', 'Elemen CP', 'Alokasi JP'],
          columnWidths: ['11%', '11%', '42%', '22%', '14%'],
          rows: [
            ...allAnnualBabs.map((b) => [
              b.semesterLabel,
              b.babLabel,
              `${b.judulBab} (${b.subMateri})`,
              b.elemenCp,
              `${b.jp} JP`,
            ]),
            [
              'TAHUNAN',
              `${allAnnualBabs.length} Bab`,
              `Semester Ganjil (${ganjilBabs.reduce((s, b) => s + b.jp, 0)} JP) + Semester Genap (${genapBabs.reduce((s, b) => s + b.jp, 0)} JP)`,
              'Sinkron Promes',
              `${totalAnnualAllocatedJp} JP`,
            ],
          ],
        },
      ];
    }

    case 'gr-promes': {
      const activeMonths =
        ctx.semester === 'Ganjil'
          ? ctx.teacherDocs.protaMonthsGanjil.length > 0
            ? ctx.teacherDocs.protaMonthsGanjil
            : DEFAULT_PROTA_GANJIL
          : ctx.teacherDocs.protaMonthsGenap.length > 0
            ? ctx.teacherDocs.protaMonthsGenap
            : DEFAULT_PROTA_GENAP;

      const monthNames =
        ctx.semester === 'Ganjil'
          ? ['Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember']
          : ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni'];

      const months: PromesMatrixMonth[] = monthNames.map((label) => ({
        label,
        weeks: ['1', '2', '3', '4', '5'],
      }));

      const activeEffWeeks = activeMonths.reduce(
        (s, m) => s + Math.max(0, m.jumlahMinggu - m.mingguTidakEfektif),
        0
      );
      const expectedSemesterJp = activeEffWeeks * jpPerMinggu;
      const reconciledBabs = reconcileBabJpsToTotal(babUnits, expectedSemesterJp);
      const syncedAutoRows = buildSyncedPromesRows(reconciledBabs, activeMonths, jpPerMinggu);
      const storedPromesSum = ctx.teacherDocs.promesRows.reduce((s, r) => s + r.jp, 0);
      const canUseStoredPromes =
        ctx.teacherDocs.promesRows.length === reconciledBabs.length &&
        storedPromesSum === expectedSemesterJp;

      const rows: PromesMatrixRow[] = canUseStoredPromes
        ? ctx.teacherDocs.promesRows.map((pr, idx) => ({
            no: String(idx + 1),
            uraian: `${pr.babLabel}: ${pr.tujuanPembelajaran}`,
            jp: `${pr.jp} JP`,
            cells: Array.from({ length: 30 }, (_, i) => pr.cells[i] || ''),
          }))
        : syncedAutoRows.map((sr) => ({
            no: sr.no,
            uraian: sr.uraian,
            jp: sr.jp,
            cells: sr.cells,
          }));

      const totalPromesJp = canUseStoredPromes
        ? storedPromesSum
        : syncedAutoRows.reduce((s, r) => s + r.jpNumber, 0);

      return [
        {
          id: 'promes-meta',
          kind: 'keyvalue',
          title: 'Identitas Program Semester (Promes) — Sinkron Prota',
          rows: [
            { label: satuanFieldLabel, value: schoolName },
            { label: 'NPSN', value: npsn },
            { label: 'Tahun Pelajaran', value: `${tahunAjaran} (Semester ${ctx.semester})` },
            { label: 'Mata Pelajaran / Kelas', value: `${mapel} · ${kelas}` },
            {
              label: 'Pekan & JP Efektif Semester',
              value: `${activeEffWeeks} Minggu Efektif × ${jpPerMinggu} JP/Mg = ${totalPromesJp} JP (100% Sinkron Prota)`,
            },
            { label: 'Guru Pengampu', value: `${teacherName} (NIK/NIP: ${teacherNip})` },
          ],
        },
        {
          id: 'promes-matrix',
          kind: 'promes_matrix',
          title: `Matriks Kalender Program Semester ${ctx.semester} — ${mapel} (${kelas})`,
          months,
          rows,
        },
      ];
    }

    case 'gr-modul-ajar':
      return [
        {
          id: 'modul-meta',
          kind: 'keyvalue',
          title: `Informasi Umum Modul Ajar / RPP Mendalam (${babUnits.length} Modul Bab Semester ${ctx.semester})`,
          rows: [
            { label: satuanFieldLabel, value: schoolName },
            { label: 'NPSN', value: npsn },
            { label: 'Tahun Pelajaran', value: `${tahunAjaran} (Semester ${ctx.semester})` },
            { label: 'Penyusun (Guru Pengampu)', value: `${teacherName} (NIK/NIP: ${teacherNip})` },
            { label: 'Mata Pelajaran / Jenjang', value: `${mapel} · ${teacher.jenjang} (${fase} · ${kelas})` },
            {
              label: 'Jumlah Peserta Didik Kelas',
              value: classStudents.length > 0 ? `${classStudents.length} Siswa` : studentCountDisplay,
            },
            {
              label: 'Total Alokasi Bab Terencana',
              value: `${babUnits.reduce((s, b) => s + b.jp, 0)} JP (${jpPerMinggu} JP/Minggu · ${babUnits.length} Bab Lengkap)`,
            },
          ],
        },
        ...babUnits.flatMap<AdminDocumentBlock>((b, idx) => [
          {
            id: `modul-${b.id}-prose`,
            kind: 'prose',
            pageBreakBefore: idx > 0,
            title: `MODUL AJAR ${b.babLabel.toUpperCase()}: ${b.judulBab} (${b.jp} JP · Elemen ${b.elemenCp})`,
            paragraphs: [
              `IDENTITAS & TARGET BAB: ${b.babLabel} (${b.judulBab}) dialokasikan sebanyak ${b.jp} JP (${b.pertemuanList.length} Pertemuan tatap muka) untuk ${kelas} Semester ${ctx.semester}. Sub-materi pokok meliputi: ${b.subMateri}.`,
              `TUJUAN PEMBELAJARAN SPESIFIK: ${b.tujuanPembelajaran}`,
              `PEMAHAMAN BERMAKNA & DIFERENSIASI: ${b.bahanBacaan.konsepInti} Strategi diferensiasi: ${b.diferensiasi}`,
            ],
          },
          {
            id: `modul-${b.id}-pertemuan-tbl`,
            kind: 'table',
            title: `Rancangan Pertemuan Pembelajaran Mendalam — ${b.babLabel}`,
            columns: [
              'Pertemuan',
              'Fokus Sub-Materi',
              'Pendahuluan & Pemantik',
              'Inti (Memahami · Mengaplikasi · Merefleksi)',
              'Penutup & Tindak Lanjut',
            ],
            columnWidths: ['11%', '17%', '21%', '32%', '19%'],
            rows: b.pertemuanList.map((pt) => [
              `Pert. ${pt.pertemuanKe}\n(${pt.jpAlokasi} JP)`,
              pt.fokusMateri,
              pt.pendahuluan,
              `Memahami: ${pt.intiMemahami}\nMengaplikasi: ${pt.intiMengaplikasi}\nMerefleksi: ${pt.intiMerefleksi}`,
              pt.penutup,
            ]),
          },
          {
            id: `modul-${b.id}-lkpd`,
            kind: 'table',
            title: `LKPD & Rubrik Asesmen Berbobot — ${b.babLabel}`,
            columns: ['Komponen LKPD / Penilaian', 'Indikator Kinerja', 'Kriteria Skor Maksimal', 'Keterangan Bobot'],
            columnWidths: ['24%', '30%', '22%', '24%'],
            rows: [
              ['Pemahaman Konsep & Sub-Materi', `Menguraikan ${b.subMateri}`, 'Skor 4 (Sangat Tepat)', b.rubrikAsesmen],
              ['Aplikasi & Pemecahan Masalah', `Menyelesaikan studi kasus kontekstual: ${b.bahanBacaan.contohPenerapan}`, 'Skor 4 (Analitis & Kritis)', 'Asesmen Formatif Proses (35%)'],
              ['Kolaborasi & Presentasi', 'Menyajikan hasil diskusi kelompok dengan argumentasi jelas', 'Skor 4 (Aktif & Komunikatif)', 'Observasi Kinerja (25%)'],
            ],
          },
          {
            id: `modul-${b.id}-bacaan`,
            kind: 'prose',
            title: `RINGKASAN MATERI AJAR / BAHAN BACAAN PESERTA DIDIK — ${b.babLabel.toUpperCase()}`,
            paragraphs: [
              `KONSEP INTI: ${b.bahanBacaan.konsepInti}`,
              ...b.bahanBacaan.uraianMendalam,
              `CONTOH PENERAPAN NYATA: ${b.bahanBacaan.contohPenerapan}`,
              `LANGKAH KERJA PRAKTIS SISWA: ${b.bahanBacaan.langkahKerja.map((lk, i) => `${i + 1}) ${lk}`).join(' ')}`,
            ],
          },
          {
            id: `modul-${b.id}-glosarium`,
            kind: 'table',
            title: `Glosarium Istilah Penting — ${b.babLabel}`,
            columns: ['Istilah Kunci', 'Definisi Operasional & Kontekstual'],
            columnWidths: ['28%', '72%'],
            rows: b.bahanBacaan.glosarium.map((g) => [g.istilah, g.definisi]),
          },
        ]),
      ];

    case 'gr-kktp':
      return [
        {
          id: 'kktp-meta',
          kind: 'keyvalue',
          title: 'Identitas Kriteria Ketercapaian Tujuan Pembelajaran (KKTP)',
          rows: [
            { label: satuanFieldLabel, value: schoolName },
            { label: 'NPSN', value: npsn },
            { label: 'Tahun Pelajaran', value: `${tahunAjaran} (Semester ${ctx.semester})` },
            { label: 'Mata Pelajaran / Kelas', value: `${mapel} · ${kelas}` },
            { label: 'Guru Pengampu', value: `${teacherName} (NIK/NIP: ${teacherNip})` },
          ],
        },
        {
          id: 'kktp-bab-tbl',
          kind: 'table',
          title: `Kriteria Ketercapaian per Bab — ${mapel} (${kelas})`,
          columns: ['Bab / TP', 'Tujuan Pembelajaran', 'Indikator Bukti Ketercapaian', 'Bobot Rubrik'],
          rows: babUnits.map((b) => [
            b.babLabel,
            b.tujuanPembelajaran,
            `Menunjukkan penguasaan ${b.subMateri} melalui asesmen formatif & sumatif`,
            b.rubrikAsesmen,
          ]),
        },
        {
          id: 'kktp-interval-tbl',
          kind: 'table',
          title: 'Skala Interval Nilai & Tindak Lanjut Ketuntasan',
          columns: ['Interval Nilai', 'Predikat', 'Deskripsi Ketercapaian Kompetensi', 'Tindak Lanjut'],
          rows: [
            ['0 – 60', 'Perlu Bimbingan', 'Belum menguasai konsep inti dan membutuhkan bimbingan ulang menyeluruh.', 'Remedial terbimbing pada indikator belum tuntas'],
            ['61 – 74', 'Cukup', 'Memahami sebagian konsep dasar namun masih memerlukan latihan aplikasi.', 'Pendampingan tugas terstruktur'],
            ['75 – 87', 'Baik (Tuntas)', 'Menguasai seluruh konsep dan mampu menerapkannya sesuai Target TP.', 'Tuntas, lanjut ke Bab berikutnya'],
            ['88 – 100', 'Sangat Baik', 'Menunjukkan penguasaan analitis, kreatif, dan mandiri melampaui standar TP.', 'Pengayaan proyek tingkat lanjut'],
          ],
        },
      ];

    case 'gr-jadwal-mengajar': {
      const rows = ctx.teacherDocs.teacherSchedules;
      return [
        {
          id: 'jadwal-meta',
          kind: 'keyvalue',
          title: 'Identitas Jadwal Mengajar Tatap Muka Guru',
          rows: [
            { label: satuanFieldLabel, value: schoolName },
            { label: 'NPSN', value: npsn },
            { label: 'Tahun Pelajaran', value: `${tahunAjaran} (Semester ${ctx.semester})` },
            { label: 'Nama Guru / NIK-NIP', value: `${teacherName} / ${teacherNip}` },
            { label: 'Mata Pelajaran Utama', value: mapel },
          ],
        },
        {
          id: 'jadwal-guru-tbl',
          kind: 'table',
          title: 'Daftar Jadwal Mengajar per Kelas / Rombel',
          columns: ['No', 'Hari', 'Jam Ke-', 'Waktu', 'Mata Pelajaran', 'Kelas / Rombel'],
          rows:
            rows.length > 0
              ? rows.map((r, idx) => [
                  String(idx + 1),
                  blankOr(r.hari),
                  blankOr(r.jamKe),
                  blankOr(r.waktu),
                  blankOr(r.mataPelajaran, mapel),
                  blankOr(r.kelasRombel, kelas),
                ])
              : [['1', DOTS, '-', '-', mapel, blankOr(kelas, 'Isi jadwal via Editor Jadwal Mengajar di atas')]],
        },
      ];
    }

    case 'gr-jurnal-harian':
      return [
        {
          id: 'jurnal-meta',
          kind: 'keyvalue',
          title: 'Identitas Jurnal Harian Mengajar Guru',
          rows: [
            { label: satuanFieldLabel, value: schoolName },
            { label: 'NPSN', value: npsn },
            { label: 'Tahun Pelajaran', value: `${tahunAjaran} (Semester ${ctx.semester})` },
            { label: 'Mata Pelajaran / Kelas', value: `${mapel} · ${kelas}` },
            { label: 'Guru Pengampu', value: `${teacherName} (NIK/NIP: ${teacherNip})` },
          ],
        },
        {
          id: 'jurnal-tbl',
          kind: 'table',
          title: `Jurnal Harian Mengajar Semester ${ctx.semester} — ${mapel} (${kelas})`,
          columns: ['Pertemuan / Tanggal', 'Kelas/Rombel', 'Bab & Sub-Materi Pokok', 'Tujuan Pembelajaran', 'Kehadiran', 'Refleksi & Tindak Lanjut'],
          rows: babUnits.map((b, idx) => [
            `Pertemuan ${idx + 1} (${DOTS})`,
            kelas,
            `${b.babLabel}: ${b.judulBab} (${b.subMateri})`,
            b.tujuanPembelajaran,
            classStudents.length > 0 ? `..../${classStudents.length} hadir` : DOTS,
            'Dicatat sesuai ketercapaian pembelajaran di kelas',
          ]),
        },
      ];

    case 'gr-absensi-nilai':
      return [
        {
          id: 'absensi-meta',
          kind: 'keyvalue',
          title: 'Identitas Presensi & Daftar Nilai Peserta Didik',
          rows: [
            { label: satuanFieldLabel, value: schoolName },
            { label: 'NPSN', value: npsn },
            { label: 'Tahun Pelajaran', value: `${tahunAjaran} (Semester ${ctx.semester})` },
            { label: 'Mata Pelajaran / Kelas', value: `${mapel} · ${kelas}` },
            { label: 'Guru Pengampu', value: `${teacherName} (NIK/NIP: ${teacherNip})` },
          ],
        },
        {
          id: 'nilai-absen-tbl',
          kind: 'table',
          title: `Format Presensi & Daftar Nilai ${mapel} — ${kelas}`,
          columns: ['No', 'NISN', 'Nama Peserta Didik', 'L/P', 'H', 'S', 'I', 'A', 'Formatif', 'Sumatif LM', 'SAS', 'Nilai Rapor'],
          rows:
            classStudents.length > 0
              ? classStudents.map((siswa, idx) => [
                  String(idx + 1),
                  siswa.nisn,
                  siswa.namaSiswa,
                  siswa.jenisKelamin,
                  '',
                  '',
                  '',
                  '',
                  '',
                  '',
                  '',
                  '',
                ])
              : Array.from({ length: 10 }, (_, idx) => [
                  String(idx + 1),
                  DOTS,
                  `Impor Excel ${term.sistemDataLabel} untuk mengisi daftar siswa otomatis`,
                  '-',
                  '',
                  '',
                  '',
                  '',
                  '',
                  '',
                  '',
                  '',
                ]),
        },
      ];

    case 'gr-paket-soal': {
      const qs = ctx.teacherDocs.examQuestions;
      const coveredStoredBabs = new Set(
        qs.map((q) => (q.babTp || '').split(':')[0]?.trim().toLowerCase()).filter(Boolean)
      );
      const isAutoStale =
        qs.length === 0 ||
        (qs.every((q) => q.id.startsWith('q-auto-')) && coveredStoredBabs.size !== babUnits.length);
      const defaultQs = isAutoStale
        ? buildProportionalExamQuestions(babUnits, mapel, kelas)
        : qs;
      const pgCount = defaultQs.filter((q) => q.bentukSoal === 'Pilihan Ganda').length;
      const uraianCount = defaultQs.filter((q) => q.bentukSoal === 'Uraian').length;

      return [
        {
          id: 'soal-meta',
          kind: 'keyvalue',
          title: 'Identitas Kisi-Kisi & Paket Soal Ujian',
          rows: [
            { label: satuanFieldLabel, value: schoolName },
            { label: 'NPSN', value: npsn },
            { label: 'Tahun Pelajaran', value: `${tahunAjaran} (Semester ${ctx.semester})` },
            { label: 'Mata Pelajaran / Kelas', value: `${mapel} · ${kelas}` },
            {
              label: 'Cakupan Bab / Jumlah Butir',
              value: `${babUnits.length} Bab/Materi (${defaultQs.length} Butir: ${pgCount} PG & ${uraianCount} Uraian)`,
            },
            { label: 'Penyusun Soal', value: `${teacherName} (NIK/NIP: ${teacherNip})` },
          ],
        },
        {
          id: 'soal-kisi-tbl',
          kind: 'table',
          title: `1. Tabel Kisi-Kisi Soal Ujian — ${mapel} (${kelas})`,
          columns: ['No Soal', 'Bab / Tujuan Pembelajaran', 'Indikator Soal', 'Level Kognitif', 'Bentuk Soal', 'Skor Maks'],
          rows: defaultQs.map((q) => [
            q.nomor,
            q.babTp,
            q.indikatorSoal,
            q.levelKognitif,
            q.bentukSoal,
            String(q.skorMaksimal),
          ]),
        },
        {
          id: 'soal-naskah-prose',
          kind: 'prose',
          title: '2. Naskah Soal Siap Cetak (Pilihan Ganda & Uraian)',
          paragraphs: defaultQs.map(
            (q) => `Soal No. ${q.nomor} [${q.bentukSoal} · ${q.levelKognitif}]: ${q.naskahSoal}`
          ),
        },
        {
          id: 'soal-kunci-tbl',
          kind: 'table',
          title: '3. Kunci Jawaban & Pedoman Penskoran',
          columns: ['No Soal', 'Bentuk', 'Kunci Jawaban / Rubrik Penskoran', 'Skor Maksimal'],
          rows: defaultQs.map((q) => [q.nomor, q.bentukSoal, q.kunciJawaban, String(q.skorMaksimal)]),
        },
        {
          id: 'soal-analisis-fmt-tbl',
          kind: 'table',
          title: '4. Format Analisis Hasil Ulangan & Program Remedial / Pengayaan',
          columns: ['No', 'Nama Peserta Didik', 'Skor PG', 'Skor Uraian', 'Nilai Akhir', 'Status Tuntas (>=75)', 'Tindak Lanjut (Remedial/Pengayaan)'],
          rows:
            classStudents.length > 0
              ? classStudents.slice(0, 12).map((s, idx) => [
                  String(idx + 1),
                  s.namaSiswa,
                  '',
                  '',
                  '',
                  'Tuntas / Belum',
                  'Remedial / Pengayaan',
                ])
              : Array.from({ length: 5 }, (_, idx) => [
                  String(idx + 1),
                  DOTS,
                  '',
                  '',
                  '',
                  'Tuntas / Belum',
                  'Remedial / Pengayaan',
                ]),
        },
      ];
    }

    case 'gr-analisis-remedial':
      return [
        {
          id: 'analis-meta',
          kind: 'keyvalue',
          title: 'Identitas Analisis Hasil Ulangan, Remedial & Pengayaan',
          rows: [
            { label: satuanFieldLabel, value: schoolName },
            { label: 'NPSN', value: npsn },
            { label: 'Tahun Pelajaran', value: `${tahunAjaran} (Semester ${ctx.semester})` },
            { label: 'Mata Pelajaran / Kelas', value: `${mapel} · ${kelas}` },
            { label: 'Guru Pengampu', value: `${teacherName} (NIK/NIP: ${teacherNip})` },
          ],
        },
        {
          id: 'analis-rekap-tbl',
          kind: 'table',
          title: `Rekapitulasi Analisis Hasil Ulangan — ${mapel} (${kelas})`,
          columns: ['No', 'NISN', 'Nama Peserta Didik', 'Nilai Awal', 'Ketuntasan (KKTP 75)', 'Nilai Remedial/Pengayaan', 'Nilai Akhir'],
          rows:
            classStudents.length > 0
              ? classStudents.map((s, idx) => [
                  String(idx + 1),
                  s.nisn,
                  s.namaSiswa,
                  '',
                  'Tuntas / Remedial',
                  '',
                  '',
                ])
              : Array.from({ length: 8 }, (_, idx) => [
                  String(idx + 1),
                  DOTS,
                  `Impor Excel ${term.sistemDataLabel} untuk mengisi daftar nama kelas otomatis`,
                  '',
                  'Tuntas / Remedial',
                  '',
                  '',
                ]),
        },
        {
          id: 'analis-program-tbl',
          kind: 'table',
          title: 'Program Pelaksanaan Remedial & Pengayaan per Bab',
          columns: ['Bab / Indikator Esensial', 'Bentuk Kegiatan Remedial (<75)', 'Bentuk Kegiatan Pengayaan (>=88)', 'Jadwal Pelaksanaan'],
          rows: babUnits.map((b) => [
            `${b.babLabel}: ${b.judulBab}`,
            `Pembelajaran ulang terbimbing & latihan soal ${b.subMateri}`,
            `Penugasan analisis lanjutan / proyek mini berbasis ${b.elemenCp}`,
            DOTS,
          ]),
        },
      ];

    case 'gr-walikelas-bk':
    default: {
      const rowsCount = Math.max(1, Math.min(8, ctx.teacherDocs.seatingRows || 3));
      const colsCount = Math.max(2, Math.min(6, ctx.teacherDocs.seatingCols || 4));
      const seats = ctx.teacherDocs.seatingSeats;
      const seatLabel = (idx: number) => {
        const manual = (seats[idx] || '').trim();
        if (manual) return manual;
        return classStudents[idx]?.namaSiswa || DOTS;
      };
      const invRows = ctx.teacherDocs.inventoryItems;
      const bkRows = ctx.teacherDocs.bkRecords;

      const colHeaders = [
        'Baris',
        ...Array.from({ length: colsCount }, (_, c) => `Meja Kolom ${c + 1}`),
      ];
      const seatingRows = Array.from({ length: rowsCount }, (_, rIdx) => {
        const positionLabel =
          rIdx === 0 ? ' (Depan)' : rIdx === rowsCount - 1 ? ' (Belakang)' : '';
        return {
          baris: `Baris ${rIdx + 1}${positionLabel}`,
          cells: Array.from({ length: colsCount }, (_, cIdx) =>
            seatLabel(rIdx * colsCount + cIdx)
          ),
        };
      });

      return [
        {
          id: 'walikelas-meta',
          kind: 'keyvalue',
          title: 'Identitas Administrasi Wali Kelas & Bimbingan Konseling',
          rows: [
            { label: satuanFieldLabel, value: schoolName },
            { label: 'NPSN', value: npsn },
            { label: 'Tahun Pelajaran', value: `${tahunAjaran} (Semester ${ctx.semester})` },
            { label: 'Kelas / Rombel', value: kelas },
            { label: 'Wali Kelas / Guru BK', value: `${teacherName} (NIK/NIP: ${teacherNip})` },
          ],
        },
        {
          id: 'denah-seating',
          kind: 'seating',
          title: `1. Denah Tempat Duduk Peserta Didik (${kelas} · ${rowsCount} Baris × ${colsCount} Kolom)`,
          colHeaders,
          rows: seatingRows,
        },
        {
          id: 'inv-kelas-tbl',
          kind: 'table',
          title: `2. Buku Inventaris Ruang Kelas (${kelas})`,
          columns: ['No', 'Nama Barang / Perlengkapan', 'Jumlah', 'Kondisi', 'Keterangan'],
          rows:
            invRows.length > 0
              ? invRows.map((it, idx) => [
                  String(idx + 1),
                  blankOr(it.namaBarang),
                  String(it.jumlah),
                  it.kondisi,
                  blankOr(it.keterangan, '-'),
                ])
              : [['1', DOTS, '0', 'Baik', 'Tambahkan daftar barang kelas pada Editor Wali Kelas & BK di atas']],
        },
        {
          id: 'bk-catatan-tbl',
          kind: 'table',
          title: '3. Catatan Bimbingan Konseling (BK) / Kasus Siswa',
          columns: ['No', 'Tanggal', 'Nama Siswa', 'Permasalahan / Catatan Perilaku', 'Tindak Lanjut Pembinaan'],
          rows:
            bkRows.length > 0
              ? bkRows.map((bk, idx) => [
                  String(idx + 1),
                  blankOr(bk.tanggal),
                  blankOr(bk.namaSiswa),
                  blankOr(bk.permasalahan),
                  blankOr(bk.tindakLanjut),
                ])
              : [['1', DOTS, DOTS, 'Belum ada catatan kasus — input melalui Editor Wali Kelas & BK', DOTS]],
        },
      ];
    }
  }
}

export function hydrateAllDocuments(
  role: UserRole,
  ctx: ActiveSchoolPrintContext
): HydratedAdminDocument[] {
  const visibleTemplates =
    role === 'operator' || role === 'siapbos'
      ? []
      : role === 'principal'
        ? DOCUMENT_TEMPLATES.filter((t) => t.ownerScope === 'principal')
        : DOCUMENT_TEMPLATES.filter((t) => t.ownerScope === 'teacher');

  const regLabel = ctx.kopSurat.includeRegulationRef
    ? ctx.kopSurat.customRegulationLabel.trim() ||
      getRegulationShortLabel(role === 'teacher' ? ctx.activeTeacher.jenjang : ctx.jenjang)
    : '';
  const formattedDate = formatIndonesianDate(ctx.tanggalCetak);
  const schoolLocationLine = buildSchoolLocationLine(ctx);
  const hasCoreSchool = Boolean(ctx.schoolName.trim() && ctx.npsn.trim());

  return visibleTemplates.map((tpl) => {
    const scopedDocumentId = computeScopedDocumentId(tpl.id, tpl.ownerScope, ctx);
    const activeTeacher = ctx.activeTeacher;
    const docJenjang = tpl.ownerScope === 'teacher' ? activeTeacher.jenjang : ctx.jenjang;
    const term = getInstitutionalTerminology(docJenjang);
    const nomorSurat = ctx.kopSurat.nomorSurat.trim() || '........................................';
    const effectiveLogos = resolveEffectiveLogos(ctx.kopSurat, ctx.kotaCetak, docJenjang);
    const resolvedKopSurat = {
      ...ctx.kopSurat,
      logoKiriDataUrl: effectiveLogos.kabupatenLogoUrl,
    };

    return {
      ...tpl,
      scopedDocumentId,
      documentNumber: nomorSurat,
      statusLabel: hasCoreSchool ? 'Siap Cetak' : 'Lengkapi Data Sekolah',
      regulationLabel: regLabel,
      includeRegulationRef: ctx.kopSurat.includeRegulationRef,
      kotaCetak: blankOr(ctx.kotaCetak, DOTS),
      tanggalCetakFormatted: formattedDate,
      kopSurat: resolvedKopSurat,
      signerSchoolName: blankOr(ctx.schoolName, DOTS),
      signerSchoolNpsn: blankOr(ctx.npsn, DOTS),
      signerSchoolAddress: blankOr(ctx.alamatSekolah, DOTS),
      signerSchoolLocationLine: schoolLocationLine,
      signerKepalaSekolah: blankOr(ctx.namaKepalaSekolah, DOTS),
      signerNipKepalaSekolah: blankOr(ctx.nipKepalaSekolah, DOTS),
      signerKepalaLabel: term.kepalaLabel,
      signerPengawasJabatan: ctx.principalDocs.pengawasJabatan.trim() || term.pengawasLabel,
      signerPengawasNama: ctx.principalDocs.pengawasNama.trim(),
      signerPengawasNip: ctx.principalDocs.pengawasNip.trim(),
      signerGuruName: blankOr(activeTeacher.namaGuru, DOTS),
      signerGuruNikNip: blankOr(activeTeacher.nikNip, DOTS),
      tahunAjaran: blankOr(ctx.tahunAjaran, DOTS),
      semester: ctx.semester,
      jenjang: docJenjang,
      fase: tpl.ownerScope === 'teacher' ? blankOr(activeTeacher.fase, DOTS) : undefined,
      kelas: tpl.ownerScope === 'teacher' ? blankOr(activeTeacher.kelas, DOTS) : undefined,
      mataPelajaran:
        tpl.ownerScope === 'teacher' ? blankOr(activeTeacher.mataPelajaran, DOTS) : undefined,
      alokasiWaktuJp: ctx.alokasiWaktuJp,
      blocks: buildBlocksForTemplate(tpl, ctx, regLabel),
    };
  });
}
