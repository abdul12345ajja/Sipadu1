import type { Jenjang } from '../types/perangkatAjar.ts';
import type { TeacherType } from '../types/schoolAdmin.ts';

export const APP_DEVELOPER_NAME = 'Abdul Patah Haris, S.Pd.I, Gr.';
export const APP_MERCHANT_NAME = 'SIPADU Digital Pendidikan';
export const APP_OFFICIAL_NAME =
  'SIPADU (Sistem Perangkat Ajar & Administrasi Sekolah/Madrasah Digital untuk jenjang SD/MI, SMP/MTs, SMA/SMK/MA sesuai Kurikulum Nasional)';
export const APP_COPYRIGHT_SHORT = `Dikembangkan oleh ${APP_DEVELOPER_NAME} • Hak Cipta © 2026 ${APP_MERCHANT_NAME}`;
export const APP_COPYRIGHT_FULL = `Dikembangkan oleh ${APP_DEVELOPER_NAME} • Hak Cipta © 2026 ${APP_MERCHANT_NAME}`;
export const CPNS_OFFICIAL_DISCLAIMER =
  'Seluruh soal dalam aplikasi ini merupakan soal latihan/prediksi orisinal yang disusun berdasarkan kisi-kisi resmi PermenPANRB terbaru (PermenPANRB No. 6 Tahun 2024 & penyesuaian tahun anggaran berjalan), bukan soal bocoran BKN.';
export const CPNS_OFFICIAL_PURPOSE =
  'Simulasi Try Out CAT SKD CPNS 2026 ini dirancang secara khusus untuk mengukur sejauh mana kesiapan dan kemampuan Anda dalam menembus nilai ambang batas (Passing Grade) resmi pemerintah dengan atmosfer ujian yang menyerupai kondisi CAT BKN sesungguhnya.';
export const APP_DOMAIN_URL = 'https://www.sipadu.my.id';
export const APP_MERCHANT_SUPPORT_EMAIL = 'support@sipadu.my.id';
export const APP_SUPPORT_EMAIL = 'abdul12345ajja@gmail.com';
export function getWhatsAppSupportPath(message?: string): string {
  const clean = (message ?? '').trim();
  if (!clean) return '/api/wa';
  return `/api/wa?text=${encodeURIComponent(clean)}`;
}
export const APP_SUPPORT_HOURS = 'Senin – Sabtu, 08.00 – 17.00 WIB (Minggu & Hari Libur Nasional: Layanan Tiket Email)';
export const APP_BUSINESS_ADDRESS =
  'Jl. Nusantara Komplek Pendidikan, Kec. Perbaungan, Kabupaten Serdang Bedagai, Provinsi Sumatera Utara 20986, Indonesia';

export const TAHUN_PELAJARAN_OPTIONS = [
  '2024/2025',
  '2025/2026',
  '2026/2027',
  '2027/2028',
  '2028/2029',
] as const;

export const SEMESTER_DROPDOWN_OPTIONS: ReadonlyArray<{
  value: 'Ganjil' | 'Genap';
  label: string;
}> = [
  { value: 'Ganjil', label: 'Semester Ganjil' },
  { value: 'Genap', label: 'Semester Genap' },
];

export function isMadrasahJenjang(jenjang: Jenjang | string | undefined): boolean {
  return jenjang === 'MI' || jenjang === 'MTs' || jenjang === 'MA';
}

export function supportsWakasek(jenjang: Jenjang | string | undefined): boolean {
  return (
    jenjang === 'SMP' ||
    jenjang === 'MTs' ||
    jenjang === 'SMA' ||
    jenjang === 'MA' ||
    jenjang === 'SMK'
  );
}

export interface InstitutionalTerminology {
  isMadrasah: boolean;
  satuanLabel: string;
  kepalaLabel: string;
  komiteLabel: string;
  pengawasLabel: string;
  sistemDataLabel: string;
  instansiInduk: string;
  dinasPengesahJabatan: string;
  kabidPengesahJabatan: string;
  kurikulumDocTitle: string;
  kokurikulerLabel: string;
  landasanHukumList: string[];
}

export function getInstitutionalTerminology(jenjang: Jenjang): InstitutionalTerminology {
  const isMadrasah = isMadrasahJenjang(jenjang);
  const wakaPrefix = isMadrasah ? 'Wakamad' : 'Wakasek';

  if (isMadrasah) {
    return {
      isMadrasah: true,
      satuanLabel: 'Madrasah',
      kepalaLabel: 'Kepala Madrasah',
      komiteLabel: 'Komite Madrasah',
      pengawasLabel: 'Pengawas Madrasah',
      sistemDataLabel: 'EMIS',
      instansiInduk:
        'Kementerian Agama Republik Indonesia / Kantor Kementerian Agama Kabupaten/Kota',
      dinasPengesahJabatan: 'Kepala Kantor Kementerian Agama Kab./Kota',
      kabidPengesahJabatan: 'Kasi Pendidikan Madrasah (Pendmad)',
      kurikulumDocTitle: 'DOKUMEN 1: KURIKULUM OPERASIONAL MADRASAH (KOM)',
      kokurikulerLabel:
        "P5RA (Projek Penguatan Profil Pelajar Pancasila dan Rahmatan lil 'Alamin)",
      landasanHukumList: [
        'Undang-Undang Nomor 20 Tahun 2003 tentang Sistem Pendidikan Nasional;',
        'Peraturan Pemerintah Nomor 4 Tahun 2022 tentang Perubahan atas PP Nomor 57 Tahun 2021 tentang Standar Nasional Pendidikan;',
        'Permendikbudristek Nomor 5 Tahun 2022 (SKL), Nomor 7 Tahun 2022 (Standar Isi), Nomor 16 Tahun 2022 (Standar Proses), dan Nomor 21 Tahun 2022 (Standar Penilaian);',
        'Permendikbudristek Nomor 12 Tahun 2024 tentang Kurikulum pada PAUD, Jenjang Pendidikan Dasar, dan Jenjang Pendidikan Menengah;',
        'Keputusan Menteri Agama (KMA) Nomor 450 Tahun 2024 dan KMA Nomor 1503 Tahun 2025 tentang Pedoman Implementasi Kurikulum pada Madrasah;',
        `Keputusan Kepala BSKAP Nomor 046/H/KR/2025 tentang Capaian Pembelajaran serta ketentuan ${supportsWakasek(jenjang) ? `${wakaPrefix}/Tim Kurikulum Madrasah` : 'Tim Pengembang Kurikulum Madrasah'}.`,
      ],
    };
  }

  return {
    isMadrasah: false,
    satuanLabel: 'Sekolah',
    kepalaLabel: 'Kepala Sekolah',
    komiteLabel: 'Komite Sekolah',
    pengawasLabel: 'Pengawas Pembina',
    sistemDataLabel: 'Dapodik',
    instansiInduk:
      jenjang === 'SMA' || jenjang === 'SMK'
        ? 'Dinas Pendidikan Provinsi'
        : 'Dinas Pendidikan Kabupaten/Kota',
    dinasPengesahJabatan:
      jenjang === 'SMA' || jenjang === 'SMK'
        ? 'Kepala Dinas Pendidikan Provinsi / Cabang Dinas'
        : 'Kepala Dinas Pendidikan Kab./Kota',
    kabidPengesahJabatan:
      jenjang === 'SD' || jenjang === 'PAUD'
        ? 'Kabid Pembinaan Sekolah Dasar'
        : jenjang === 'SMP'
          ? 'Kabid Pembinaan SMP'
          : 'Kabid Pembinaan SMA/SMK',
    kurikulumDocTitle: 'DOKUMEN 1: KURIKULUM SATUAN PENDIDIKAN (KSP)',
    kokurikulerLabel: 'Kokurikuler P5 / Projek Penguatan Profil Lulusan',
    landasanHukumList: [
      'Undang-Undang Nomor 20 Tahun 2003 tentang Sistem Pendidikan Nasional;',
      'Peraturan Pemerintah Nomor 4 Tahun 2022 tentang Perubahan atas PP Nomor 57 Tahun 2021 tentang Standar Nasional Pendidikan;',
      'Permendikbudristek Nomor 5 Tahun 2022 (Standar Kompetensi Lulusan);',
      'Permendikbudristek Nomor 7 Tahun 2022 (Standar Isi);',
      'Permendikbudristek Nomor 16 Tahun 2022 (Standar Proses);',
      'Permendikbudristek Nomor 21 Tahun 2022 (Standar Penilaian Pendidikan);',
      'Permendikbudristek Nomor 12 Tahun 2024 tentang Kurikulum pada PAUD, Jenjang Pendidikan Dasar, dan Jenjang Pendidikan Menengah;',
      'Keputusan Kepala BSKAP Nomor 046/H/KR/2025 tentang Capaian Pembelajaran Kurikulum Merdeka.',
    ],
  };
}

export function getAllowedJobTitlesForJenjang(jenjang: Jenjang): string[] {
  const isMadrasah = isMadrasahJenjang(jenjang);
  if (!supportsWakasek(jenjang)) {
    return [
      'Guru Kelas I',
      'Guru Kelas II',
      'Guru Kelas III',
      'Guru Kelas IV',
      'Guru Kelas V',
      'Guru Kelas VI',
      isMadrasah ? 'Guru Rumpun PAI / Bahasa Arab' : 'Guru Mapel PAI',
      'Guru Mapel PJOK',
      'Guru Mapel Bahasa Inggris',
      'Koordinator / Tim Pengembang Kurikulum',
      'Bendahara BOS',
      `Operator ${isMadrasah ? 'EMIS' : 'Dapodik / Sekolah'}`,
      'Tenaga Kependidikan / Perpustakaan',
      'Pembina Ekstrakurikuler',
    ];
  }

  const waka = isMadrasah ? 'Wakamad' : 'Wakasek';
  return [
    `${waka} Kurikulum`,
    `${waka} Kesiswaan`,
    `${waka} Sarana & Prasarana`,
    `${waka} Hubungan Masyarakat`,
    'Koordinator Tim Pengembang Kurikulum',
    'Guru Mata Pelajaran',
    'Wali Kelas',
    'Guru Bimbingan & Konseling (BK)',
    'Kepala Perpustakaan / Laboratorium',
    'Bendahara BOS',
    `Operator ${isMadrasah ? 'EMIS' : 'Dapodik / Sekolah'}`,
    'Pembina Ekstrakurikuler',
  ];
}

export function sanitizeTugasTambahanForJenjang(
  rawTugas: string | undefined,
  jenjang: Jenjang
): string {
  const trimmed = (rawTugas ?? '').trim();
  if (!trimmed) return '';
  if (!supportsWakasek(jenjang)) {
    const isWakasekLike =
      /waka(sek|mad)?\s*(kurikulum|kesiswaan|sarpras|humas|bidang)?|wakil\s+kepala/i.test(
        trimmed
      );
    if (isWakasekLike) {
      return 'Koordinator Tim Pengembang Kurikulum';
    }
  }
  return trimmed;
}

export function getPermittedTeacherTypes(jenjang: Jenjang): TeacherType[] {
  if (jenjang === 'SD' || jenjang === 'MI' || jenjang === 'PAUD') {
    return ['wali_kelas', 'bidang_studi'];
  }
  return ['bidang_studi'];
}

export function getPermittedClassesForTeacher(jenjang: Jenjang): string[] {
  if (jenjang === 'PAUD') {
    return ['TK A', 'TK B', 'Kelompok Bermain'];
  }
  if (jenjang === 'SD' || jenjang === 'MI') {
    return ['Kelas 1', 'Kelas 2', 'Kelas 3', 'Kelas 4', 'Kelas 5', 'Kelas 6'];
  }
  if (jenjang === 'SMP' || jenjang === 'MTs') {
    return ['Kelas 7', 'Kelas 8', 'Kelas 9'];
  }
  return ['Kelas 10', 'Kelas 11', 'Kelas 12'];
}

export function isTeacherSubjectRestricted(
  jenjang: Jenjang,
  teacherType: TeacherType,
  subjectName: string
): { restricted: boolean; reason?: string } {
  if (teacherType !== 'wali_kelas') {
    return { restricted: false };
  }
  if (jenjang !== 'SD' && jenjang !== 'MI' && jenjang !== 'PAUD') {
    return { restricted: false };
  }

  const lower = subjectName.trim().toLowerCase();
  if (!lower) return { restricted: false };

  const isReligion =
    lower.includes('pendidikan agama') ||
    lower.includes('agama islam') ||
    lower.includes('agama kristen') ||
    lower.includes('agama katolik') ||
    lower.includes('agama hindu') ||
    lower.includes('agama buddha') ||
    lower.includes('agama khonghucu') ||
    lower.includes("al-qur'an hadis") ||
    lower.includes('al-quran hadis') ||
    lower.includes('akidah akhlak') ||
    lower.includes('fikih') ||
    lower.includes('sejarah kebudayaan islam') ||
    lower === 'ski' ||
    lower.includes('bahasa arab');

  const isPjok =
    lower === 'pjok' ||
    lower.includes('pendidikan jasmani') ||
    lower.includes('olahraga dan kesehatan');

  const isEnglish = lower === 'bahasa inggris' || lower.startsWith('bahasa inggris ');

  if (isReligion || isPjok || isEnglish) {
    return {
      restricted: true,
      reason:
        'Akses Terkunci untuk Guru Kelas (Wali Kelas): Mata pelajaran Pendidikan Agama / Rumpun PAI, PJOK, dan Bahasa Inggris hanya dapat diakses oleh Guru Bidang Studi / Mapel Khusus. Ubah Tipe Guru ke Guru Bidang Studi jika Anda mengampu mapel tersebut.',
    };
  }

  return { restricted: false };
}

export function getGuruKelasSubjectsForClass(jenjang: Jenjang, _kelas: string): string[] {
  if (jenjang === 'PAUD') {
    return [
      'Pembelajaran Intrakurikuler PAUD Terpadu (Nilai Agama & Budi Pekerti, Jati Diri, Dasar-dasar Literasi, Matematika, Sains, Teknologi, Rekayasa, dan Seni)',
    ];
  }
  return [
    'Pendidikan Pancasila',
    'Bahasa Indonesia',
    'Matematika',
    'Ilmu Pengetahuan Alam dan Sosial (IPAS)',
    'Seni Budaya',
  ];
}
