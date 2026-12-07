import type { Jenjang } from '../types/perangkatAjar.ts';

export const KEPKA_046_REGULATION =
  'Keputusan Kepala BSKAP Kemendikdasmen Nomor 046/H/KR/2025 tentang Capaian Pembelajaran pada PAUD, Jenjang Pendidikan Dasar, dan Jenjang Pendidikan Menengah (mencabut Kepka 32/H/KR/2024)';

export const KMA_1503_REGULATION =
  'Keputusan Menteri Agama (KMA) Nomor 1503 Tahun 2025 (perubahan atas KMA Nomor 450 Tahun 2024) tentang Pedoman Implementasi Kurikulum pada Madrasah';

export const NILAI_MODERASI_RAHMATAN_LIL_ALAMIN = [
  'Berkeadaban (Ta’addub)',
  'Keteladanan (Qudwah)',
  'Kewarganegaraan dan Kebangsaan (Muwathanah)',
  'Mengambil Jalan Tengah (Tawassuth)',
  'Berimbang (Tawazun)',
  'Lurus dan Tegas (I’tidal)',
  'Kesetaraan (Musawah)',
  'Musyawarah (Syura)',
  'Toleransi (Tasamuh)',
  'Dinamis dan Inovatif (Tathawwur wa Ibtikar)',
] as const;

export function isMadrasahJenjang(jenjang: Jenjang): boolean {
  return jenjang === 'MI' || jenjang === 'MTs' || jenjang === 'MA';
}

export function getRegulationShortLabel(jenjang: Jenjang): string {
  return isMadrasahJenjang(jenjang)
    ? 'KMA No. 1503 Tahun 2025'
    : 'Kepka BSKAP No. 046/H/KR/2025';
}

export function getRegulationFullLabel(jenjang: Jenjang): string {
  return isMadrasahJenjang(jenjang) ? KMA_1503_REGULATION : KEPKA_046_REGULATION;
}

export const DELAPAN_DIMENSI_PROFIL_LULUSAN = [
  'Keimanan dan Ketakwaan terhadap Tuhan YME',
  'Kewargaan',
  'Penalaran Kritis',
  'Kreativitas',
  'Kolaborasi',
  'Kemandirian',
  'Kesehatan',
  'Komunikasi',
] as const;

export const DEEP_LEARNING_STAGES = [
  'Memahami',
  'Mengaplikasi',
  'Merefleksi',
] as const;

export interface Kepka046SubjectProfile {
  mapelResmi: string;
  rujukanRegulasi: string;
  elemenResmi: string[];
  integrasiKeterampilanProses: boolean;
  pendekatanKhusus: string;
  catatanKhusus: string;
  isMadrasah?: boolean;
}

export interface SubjectOptionGroup {
  groupLabel?: string;
  options: string[];
}

export const OTHER_SUBJECT_OPTION_LABEL = 'Lainnya (Tulis Manual...)';

export const PENDIDIKAN_AGAMA_SUBJECTS: readonly string[] = [
  'Pendidikan Agama Islam dan Budi Pekerti',
  'Pendidikan Agama Kristen dan Budi Pekerti',
  'Pendidikan Agama Katolik dan Budi Pekerti',
  'Pendidikan Agama Hindu dan Budi Pekerti',
  'Pendidikan Agama Buddha dan Budi Pekerti',
  'Pendidikan Agama Khonghucu dan Budi Pekerti',
];

const SD_FASE_A_SUBJECTS: string[] = [
  ...PENDIDIKAN_AGAMA_SUBJECTS,
  'Pendidikan Pancasila',
  'Bahasa Indonesia',
  'Matematika',
  'Pendidikan Jasmani, Olahraga, dan Kesehatan (PJOK)',
  'Seni Musik',
  'Seni Rupa',
  'Seni Tari',
  'Seni Teater',
  'Muatan Lokal / Bahasa Daerah',
];

const MADRASAH_KHAS_SUBJECTS: string[] = [
  "Al-Qur'an Hadis",
  'Akidah Akhlak',
  'Fikih',
  'Sejarah Kebudayaan Islam (SKI)',
  'Bahasa Arab',
];

const MI_UMUM_FASE_A_SUBJECTS: string[] = [
  'Pendidikan Pancasila',
  'Bahasa Indonesia',
  'Matematika',
  'Pendidikan Jasmani, Olahraga, dan Kesehatan (PJOK)',
  'Seni Musik',
  'Seni Rupa',
  'Seni Tari',
  'Seni Teater',
  'Muatan Lokal / Bahasa Daerah',
];

export function getSubjectOptionsByJenjangAndFase(
  jenjang: Jenjang,
  fase: string
): SubjectOptionGroup[] {
  const faseNorm = fase.toLowerCase();

  if (jenjang === 'PAUD' || faseNorm.includes('fondasi')) {
    return [
      {
        options: [
          'Pembelajaran Intrakurikuler PAUD Terpadu (Nilai Agama & Budi Pekerti, Jati Diri, Dasar-dasar Literasi, Matematika, Sains, Teknologi, Rekayasa, dan Seni)',
        ],
      },
    ];
  }

  if (jenjang === 'MI') {
    const umum =
      faseNorm.includes('fase b') || faseNorm.includes('fase c')
        ? [
            ...MI_UMUM_FASE_A_SUBJECTS,
            'Ilmu Pengetahuan Alam dan Sosial (IPAS)',
            'Bahasa Inggris',
            'Koding dan Kecerdasan Artifisial (Pilihan)',
          ]
        : [...MI_UMUM_FASE_A_SUBJECTS];
    return [
      {
        groupLabel: 'Kelompok PAI & Bahasa Arab (KMA 1503/2025)',
        options: [...MADRASAH_KHAS_SUBJECTS],
      },
      {
        groupLabel: 'Kelompok Mata Pelajaran Umum MI',
        options: umum,
      },
    ];
  }

  if (jenjang === 'SD') {
    if (faseNorm.includes('fase b') || faseNorm.includes('fase c')) {
      return [
        {
          options: [
            ...SD_FASE_A_SUBJECTS,
            'Ilmu Pengetahuan Alam dan Sosial (IPAS)',
            'Bahasa Inggris',
            'Koding dan Kecerdasan Artifisial (Pilihan)',
          ],
        },
      ];
    }
    return [{ options: [...SD_FASE_A_SUBJECTS] }];
  }

  if (jenjang === 'MTs') {
    return [
      {
        groupLabel: 'Kelompok PAI & Bahasa Arab (KMA 1503/2025)',
        options: [...MADRASAH_KHAS_SUBJECTS],
      },
      {
        groupLabel: 'Kelompok Mata Pelajaran Umum MTs',
        options: [
          'Pendidikan Pancasila',
          'Bahasa Indonesia',
          'Matematika',
          'Ilmu Pengetahuan Alam (IPA)',
          'Ilmu Pengetahuan Sosial (IPS)',
          'Bahasa Inggris',
          'Pendidikan Jasmani, Olahraga, dan Kesehatan (PJOK)',
          'Informatika',
          'Seni Budaya (Seni Musik / Seni Rupa / Seni Tari / Seni Teater)',
          'Prakarya (Budidaya / Kerajinan / Pengolahan / Rekayasa)',
          'Koding dan Kecerdasan Artifisial (Pilihan)',
          'Muatan Lokal / Bahasa Daerah',
        ],
      },
    ];
  }

  if (jenjang === 'SMP') {
    return [
      {
        options: [
          ...PENDIDIKAN_AGAMA_SUBJECTS,
          'Pendidikan Pancasila',
          'Bahasa Indonesia',
          'Matematika',
          'Ilmu Pengetahuan Alam (IPA)',
          'Ilmu Pengetahuan Sosial (IPS)',
          'Bahasa Inggris',
          'Pendidikan Jasmani, Olahraga, dan Kesehatan (PJOK)',
          'Informatika',
          'Seni Budaya (Seni Musik / Seni Rupa / Seni Tari / Seni Teater)',
          'Prakarya (Budidaya / Kerajinan / Pengolahan / Rekayasa)',
          'Koding dan Kecerdasan Artifisial (Pilihan)',
          'Muatan Lokal / Bahasa Daerah',
        ],
      },
    ];
  }

  if (jenjang === 'MA') {
    if (faseNorm.includes('fase f')) {
      return [
        {
          groupLabel: 'Kelompok PAI & Bahasa Arab (KMA 1503/2025)',
          options: [...MADRASAH_KHAS_SUBJECTS],
        },
        {
          groupLabel: 'Kelompok Wajib MA',
          options: [
            'Pendidikan Pancasila',
            'Bahasa Indonesia',
            'Matematika',
            'Bahasa Inggris',
            'Pendidikan Jasmani, Olahraga, dan Kesehatan (PJOK)',
            'Sejarah',
            'Seni Budaya (Musik / Rupa / Tari / Teater)',
            'Prakarya dan Kewirausahaan',
          ],
        },
        {
          groupLabel: 'Kelompok Pilihan MA',
          options: [
            'Biologi',
            'Fisika',
            'Kimia',
            'Informatika',
            'Matematika Tingkat Lanjut',
            'Sosiologi',
            'Ekonomi',
            'Geografi',
            'Antropologi',
            'Bahasa Indonesia Tingkat Lanjut',
            'Bahasa Inggris Tingkat Lanjut',
            'Ilmu Tafsir',
            'Ilmu Hadis',
            'Ushul Fikih',
            'Koding dan Kecerdasan Artifisial',
          ],
        },
      ];
    }

    return [
      {
        groupLabel: 'Kelompok PAI & Bahasa Arab (KMA 1503/2025)',
        options: [...MADRASAH_KHAS_SUBJECTS],
      },
      {
        groupLabel: 'Kelompok Mata Pelajaran Umum MA',
        options: [
          'Pendidikan Pancasila',
          'Bahasa Indonesia',
          'Matematika',
          'Ilmu Pengetahuan Alam (IPA Terpadu: Fisika, Kimia, Biologi)',
          'Ilmu Pengetahuan Sosial (IPS Terpadu: Sejarah, Geografi, Ekonomi, Sosiologi)',
          'Bahasa Inggris',
          'Pendidikan Jasmani, Olahraga, dan Kesehatan (PJOK)',
          'Informatika',
          'Seni Budaya (Seni Musik / Seni Rupa / Seni Tari / Seni Teater)',
          'Prakarya dan Kewirausahaan',
          'Muatan Lokal / Bahasa Daerah',
        ],
      },
    ];
  }

  if (jenjang === 'SMA') {
    if (faseNorm.includes('fase f')) {
      return [
        {
          groupLabel: 'Kelompok Wajib',
          options: [
            ...PENDIDIKAN_AGAMA_SUBJECTS,
            'Pendidikan Pancasila',
            'Bahasa Indonesia',
            'Matematika',
            'Bahasa Inggris',
            'Pendidikan Jasmani, Olahraga, dan Kesehatan (PJOK)',
            'Sejarah',
            'Seni Budaya (Musik / Rupa / Tari / Teater)',
            'Prakarya dan Kewirausahaan',
          ],
        },
        {
          groupLabel: 'Kelompok Pilihan',
          options: [
            'Biologi',
            'Fisika',
            'Kimia',
            'Informatika',
            'Matematika Tingkat Lanjut',
            'Sosiologi',
            'Ekonomi',
            'Geografi',
            'Antropologi',
            'Bahasa Indonesia Tingkat Lanjut',
            'Bahasa Inggris Tingkat Lanjut',
            'Bahasa Arab',
            'Bahasa Jepang',
            'Bahasa Korea',
            'Bahasa Mandarin',
            'Bahasa Prancis',
            'Bahasa Jerman',
            'Koding dan Kecerdasan Artifisial',
          ],
        },
      ];
    }

    return [
      {
        options: [
          ...PENDIDIKAN_AGAMA_SUBJECTS,
          'Pendidikan Pancasila',
          'Bahasa Indonesia',
          'Matematika',
          'Ilmu Pengetahuan Alam (IPA Terpadu: Fisika, Kimia, Biologi)',
          'Ilmu Pengetahuan Sosial (IPS Terpadu: Sejarah, Geografi, Ekonomi, Sosiologi)',
          'Bahasa Inggris',
          'Pendidikan Jasmani, Olahraga, dan Kesehatan (PJOK)',
          'Informatika',
          'Seni Budaya (Seni Musik / Seni Rupa / Seni Tari / Seni Teater)',
          'Prakarya dan Kewirausahaan',
          'Muatan Lokal / Bahasa Daerah',
        ],
      },
    ];
  }

  // SMK / MAK (Fase E & Fase F)
  return [
    {
      groupLabel: 'Kelompok Umum',
      options: [
        ...PENDIDIKAN_AGAMA_SUBJECTS,
        'Pendidikan Pancasila',
        'Bahasa Indonesia',
        'Pendidikan Jasmani, Olahraga, dan Kesehatan (PJOK)',
        'Sejarah',
        'Seni Budaya',
        'Muatan Lokal',
      ],
    },
    {
      groupLabel: 'Kelompok Kejuruan',
      options: [
        'Matematika',
        'Bahasa Inggris',
        'Informatika',
        'Projek Ilmu Pengetahuan Alam dan Sosial (Projek IPAS)',
        'Dasar-dasar Program Keahlian',
        'Konsentrasi Keahlian',
        'Projek Kreatif dan Kewirausahaan',
      ],
    },
  ];
}

export function getFlatSubjectOptions(jenjang: Jenjang, fase: string): string[] {
  return getSubjectOptionsByJenjangAndFase(jenjang, fase).flatMap((g) => g.options);
}

function normalizeMapel(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/['’`]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function getDimensiProfilList(item?: {
  dimensiProfilLulusan?: string[];
  profilPelajarPancasila?: string[];
}): string[] {
  if (!item) return [];
  if (Array.isArray(item.dimensiProfilLulusan) && item.dimensiProfilLulusan.length > 0) {
    return item.dimensiProfilLulusan;
  }
  if (Array.isArray(item.profilPelajarPancasila) && item.profilPelajarPancasila.length > 0) {
    return item.profilPelajarPancasila;
  }
  return [];
}

function applyMadrasahOverlay(
  profile: Kepka046SubjectProfile,
  jenjang: Jenjang
): Kepka046SubjectProfile {
  if (!isMadrasahJenjang(jenjang)) {
    return { ...profile, isMadrasah: false };
  }
  return {
    ...profile,
    isMadrasah: true,
    rujukanRegulasi: KMA_1503_REGULATION,
    catatanKhusus: `${profile.catatanKhusus} Integrasikan nilai Moderasi Beragama / Rahmatan lil 'Alamin (P5RA) serta 8 Dimensi Profil Lulusan sesuai KMA Nomor 1503 Tahun 2025.`,
  };
}

export function resolveKepka046SubjectProfile(
  mataPelajaran: string,
  jenjang: Jenjang,
  fase: string
): Kepka046SubjectProfile {
  return applyMadrasahOverlay(resolveBaseSubjectProfile(mataPelajaran, jenjang, fase), jenjang);
}

function resolveBaseSubjectProfile(
  mataPelajaran: string,
  jenjang: Jenjang,
  fase: string
): Kepka046SubjectProfile {
  const norm = normalizeMapel(mataPelajaran);
  const faseNorm = fase.toLowerCase();
  const activeRegulation = getRegulationFullLabel(jenjang);

  if (jenjang === 'PAUD' || faseNorm.includes('fondasi')) {
    return {
      mapelResmi: mataPelajaran.trim() || 'Pembelajaran PAUD (Fase Fondasi)',
      rujukanRegulasi: activeRegulation,
      elemenResmi: [
        'Nilai Agama dan Budi Pekerti',
        'Jati Diri',
        'Dasar-dasar Literasi, Matematika, Sains, Teknologi, Rekayasa, dan Seni',
      ],
      integrasiKeterampilanProses: false,
      pendekatanKhusus:
        'Pembelajaran berbasis bermain bermakna yang terintegrasi dengan Pembelajaran Mendalam (Memahami, Mengaplikasi, Merefleksi).',
      catatanKhusus:
        'Stimulasi holistik integratif anak usia dini yang selaras dengan 8 Dimensi Profil Lulusan.',
    };
  }

  // Sejarah Kebudayaan Islam (SKI - Madrasah)
  if (norm === 'ski' || norm.includes('sejarah kebudayaan islam')) {
    return {
      mapelResmi: 'Sejarah Kebudayaan Islam (SKI)',
      rujukanRegulasi: activeRegulation,
      elemenResmi: [
        'Periode Rasulullah saw. (Mekah & Madinah)',
        'Periode Khulafaurasyidin & Dinasti Klasik',
        'Perkembangan Islam Pertengahan, Modern & Nusantara',
      ],
      integrasiKeterampilanProses: false,
      pendekatanKhusus:
        'Pembelajaran Mendalam (Memahami peristiwa historis, Mengaplikasi nilai keteladanan dalam konteks kekinian, Merefleksi ibrah/hikmah sejarah Islam) dengan penguatan Moderasi Beragama (Rahmatan lil ’Alamin / P5RA).',
      catatanKhusus:
        'Susun kronologi sejarah peradaban Islam secara akurat serta tekankan nilai keteladanan, toleransi (tasamuh), dan kebangsaan (muwathanah).',
    };
  }

  // Al-Qur'an Hadis (Madrasah)
  if (norm.includes('quran') || norm.includes('hadis')) {
    return {
      mapelResmi: "Al-Qur'an Hadis",
      rujukanRegulasi: activeRegulation,
      elemenResmi: [
        'Ilmu Tajwid',
        'Al-Qur’an (Ayat Pilihan & Pemahaman Makna)',
        'Hadis (Matan, Sanad & Pengamalan)',
      ],
      integrasiKeterampilanProses: false,
      pendekatanKhusus:
        'Pembelajaran Mendalam berbasis tilawah, tahfidz, tadabbur makna ayat/hadis, dan pengamalan moderat dalam kehidupan sehari-hari.',
      catatanKhusus:
        'Wajib memadukan kemampuan membaca/menulis sesuai kaidah tajwid, memahami kandungan ayat dan hadis sahih, serta mengamalkan nilai Rahmatan lil ’Alamin.',
    };
  }

  // Akidah Akhlak (Madrasah)
  if (norm.includes('akidah') || norm.includes('akhlak')) {
    return {
      mapelResmi: 'Akidah Akhlak',
      rujukanRegulasi: activeRegulation,
      elemenResmi: [
        'Akidah (Keimanan & Tauhid)',
        'Akhlak Terpuji dan Menghindari Akhlak Tercela',
        'Adab Islami',
        'Kisah Keteladanan',
      ],
      integrasiKeterampilanProses: false,
      pendekatanKhusus:
        'Pembelajaran Mendalam melalui pemahaman dalil akidah yang lurus, pembiasaan akhlakul karimah, refleksi adab sosial, dan teladan kisah nabi/ulama.',
      catatanKhusus:
        'Kuatkan nilai keimanan, tasawuf/akhlak moderat (tawassuth, ta’addub, qudwah), dan pencegahan perilaku tercela di lingkungan madrasah maupun digital.',
    };
  }

  // Fikih / Ushul Fikih (Madrasah)
  if (norm.includes('fikih') || norm.includes('fiqih')) {
    return {
      mapelResmi: norm.includes('ushul') ? 'Ushul Fikih' : 'Fikih',
      rujukanRegulasi: activeRegulation,
      elemenResmi: [
        'Fikih Ibadah',
        'Fikih Muamalah',
        'Fikih Jinayah / Siyasah / Kontemporer',
      ],
      integrasiKeterampilanProses: false,
      pendekatanKhusus:
        'Pembelajaran Mendalam berbasis dalil syar’i, praktik ibadah langsung (demonstrasi/simulasi), studi kasus muamalah kontemporer, dan moderasi beragama dalam perbedaan mazhab.',
      catatanKhusus:
        'Tekankan tata cara ibadah yang sahih, muamalah yang jujur dan adil, serta sikap toleran (tasamuh) terhadap keragaman pendapat fikih.',
    };
  }

  // Ilmu Tafsir / Ilmu Hadis (MA Pilihan)
  if (norm.includes('ilmu tafsir') || norm.includes('ilmu hadis')) {
    return {
      mapelResmi: mataPelajaran.trim(),
      rujukanRegulasi: activeRegulation,
      elemenResmi: [
        'Konsep Dasar & Sejarah Kodifikasi',
        'Kaidah & Metodologi Penilaian / Penafsiran',
        'Analisis Teks Kontekstual & Moderasi Beragama',
      ],
      integrasiKeterampilanProses: false,
      pendekatanKhusus:
        'Pembelajaran Mendalam berbasis analisis kitab turats dan kontemporer, metodologi ilmiah keislaman, serta pengamalan moderat.',
      catatanKhusus:
        'Sajikan kaidah keilmuan tafsir/hadis secara runtut sesuai KMA Nomor 1503 Tahun 2025 Fase F Madrasah Aliyah.',
    };
  }

  // Pendidikan Agama & Budi Pekerti (Umum SD/SMP/SMA/SMK)
  if (
    norm.includes('agama') ||
    norm === 'pai' ||
    norm.startsWith('pai ')
  ) {
    if (norm.includes('kristen')) {
      return {
        mapelResmi: 'Pendidikan Agama Kristen dan Budi Pekerti',
        rujukanRegulasi: activeRegulation,
        elemenResmi: [
          'Allah Berkarya',
          'Manusia dan Nilai-nilai Kristiani',
          'Gereja dan Masyarakat Majemuk',
          'Alam dan Lingkungan Hidup',
        ],
        integrasiKeterampilanProses: false,
        pendekatanKhusus:
          'Pembelajaran Mendalam (Memahami, Mengaplikasi, Merefleksi) berbasis nilai kasih, refleksi iman, dan praksis sosial.',
        catatanKhusus:
          'Kaitkan nilai ajaran Kristiani dengan kehidupan nyata peserta didik dan sikap toleransi.',
      };
    }
    if (norm.includes('katolik')) {
      return {
        mapelResmi: 'Pendidikan Agama Katolik dan Budi Pekerti',
        rujukanRegulasi: activeRegulation,
        elemenResmi: ['Pribadi Peserta Didik', 'Yesus Kristus', 'Gereja', 'Masyarakat'],
        integrasiKeterampilanProses: false,
        pendekatanKhusus:
          'Pembelajaran Mendalam (Memahami, Mengaplikasi, Merefleksi) melalui refleksi pengalaman hidup dan Kitab Suci.',
        catatanKhusus:
          'Menumbuhkan iman yang diwujudkan dalam tindakan kasih dan kepedulian sosial.',
      };
    }
    if (norm.includes('hindu')) {
      return {
        mapelResmi: 'Pendidikan Agama Hindu dan Budi Pekerti',
        rujukanRegulasi: activeRegulation,
        elemenResmi: [
          'Kitab Suci Weda',
          'Sraddha dan Bhakti',
          'Susila',
          'Acara',
          'Sejarah Agama Hindu',
        ],
        integrasiKeterampilanProses: false,
        pendekatanKhusus:
          'Pembelajaran Mendalam (Memahami, Mengaplikasi, Merefleksi) berbasis Tri Kaya Parisudha dan Dharma.',
        catatanKhusus: 'Integrasikan pemahaman teks suci dengan praktik susila dan upacara sehari-hari.',
      };
    }
    if (norm.includes('buddha') || norm.includes('budha')) {
      return {
        mapelResmi: 'Pendidikan Agama Buddha dan Budi Pekerti',
        rujukanRegulasi: activeRegulation,
        elemenResmi: [
          'Sejarah Agama Buddha',
          'Ritual dan Puja',
          'Etika / Sila',
          'Kitab Suci / Dharma',
        ],
        integrasiKeterampilanProses: false,
        pendekatanKhusus:
          'Pembelajaran Mendalam (Memahami, Mengaplikasi, Merefleksi) berbasis kesadaran penuh (mindfulness) dan welas asih.',
        catatanKhusus: 'Latih praktik sila, samadhi, dan panna dalam konteks kehidupan pelajar.',
      };
    }
    if (norm.includes('khonghucu') || norm.includes('konghucu')) {
      return {
        mapelResmi: 'Pendidikan Agama Khonghucu dan Budi Pekerti',
        rujukanRegulasi: activeRegulation,
        elemenResmi: [
          'Sejarah Suci',
          'Kitab Suci',
          'Keimanan',
          'Tata Ibadah',
          'Perilaku Junzi',
        ],
        integrasiKeterampilanProses: false,
        pendekatanKhusus:
          'Pembelajaran Mendalam (Memahami, Mengaplikasi, Merefleksi) berlandaskan Delapan Kebajikan (Ba De) dan laku Junzi.',
        catatanKhusus: 'Hubungkan keteladanan Nabi Kongzi dengan karakter keseharian siswa.',
      };
    }
    return {
      mapelResmi: 'Pendidikan Agama Islam dan Budi Pekerti',
      rujukanRegulasi: activeRegulation,
      elemenResmi: [
        'Al-Qur’an dan Hadis',
        'Akidah',
        'Akhlak',
        'Fikih',
        'Sejarah Peradaban Islam',
      ],
      integrasiKeterampilanProses: false,
      pendekatanKhusus:
        'Pembelajaran Mendalam (Memahami, Mengaplikasi, Merefleksi) dengan pemahaman dalil, pembiasaan akhlak mulia, dan praktik ibadah.',
      catatanKhusus:
        'Pastikan cakupan 5 elemen PAI (Al-Qur’an dan Hadis, Akidah, Akhlak, Fikih, Sejarah Peradaban Islam) terpetakan proporsional.',
    };
  }

  // Pendidikan Pancasila
  if (norm.includes('pancasila') || norm.includes('ppkn') || norm === 'pkn') {
    return {
      mapelResmi: 'Pendidikan Pancasila',
      rujukanRegulasi: activeRegulation,
      elemenResmi: [
        'Pancasila',
        'Undang-Undang Dasar Negara Republik Indonesia Tahun 1945',
        'Bhinneka Tunggal Ika',
        'Negara Kesatuan Republik Indonesia',
      ],
      integrasiKeterampilanProses: false,
      pendekatanKhusus:
        'Pembelajaran Mendalam (Memahami, Mengaplikasi, Merefleksi) berbasis studi kasus kewargaan, musyawarah, dan praktik demokrasi sekolah.',
      catatanKhusus:
        'Gunakan istilah resmi "Pendidikan Pancasila" dan 4 elemen utamanya sesuai regulasi kurikulum berlaku.',
    };
  }

  // Bahasa Indonesia (Umum & Tingkat Lanjut)
  if (norm.includes('bahasa indonesia') || norm === 'b. indonesia' || norm === 'bindo') {
    const isLanjut = norm.includes('lanjut');
    return {
      mapelResmi: isLanjut ? 'Bahasa Indonesia Tingkat Lanjut' : 'Bahasa Indonesia',
      rujukanRegulasi: activeRegulation,
      elemenResmi: [
        'Menyimak',
        'Membaca dan Memirsa',
        'Berbicara dan Mempresentasikan',
        'Menulis',
      ],
      integrasiKeterampilanProses: false,
      pendekatanKhusus:
        'Pedagogi Genre (Membangun Konteks, Pemodelan Teks, Konstruksi Terbimbing, Konstruksi Mandiri) yang dipadukan dengan Pembelajaran Mendalam (Memahami, Mengaplikasi, Merefleksi).',
      catatanKhusus: isLanjut
        ? 'Berfokus pada analisis wacana kritis, apresiasi sastra, dan produksi teks akademik/sastra tingkat lanjut Fase F.'
        : 'Kembangkan kemampuan literasi reseptif dan produktif melalui beragam teks multimodal.',
    };
  }

  // Matematika (Umum & Tingkat Lanjut)
  if (norm.includes('matematika') || norm === 'mtk') {
    const isLanjut = norm.includes('lanjut');
    return {
      mapelResmi: isLanjut ? 'Matematika Tingkat Lanjut' : 'Matematika',
      rujukanRegulasi: activeRegulation,
      elemenResmi: isLanjut
        ? ['Aljabar dan Fungsi', 'Geometri', 'Analisis Data dan Peluang', 'Kalkulus']
        : ['Bilangan', 'Aljabar dan Fungsi', 'Pengukuran', 'Geometri', 'Analisis Data dan Peluang'],
      integrasiKeterampilanProses: false,
      pendekatanKhusus:
        'Pembelajaran Mendalam (Memahami konsep matematis, Mengaplikasi pemecahan masalah non-rutin/kontekstual, Merefleksi strategi penalaran matematis).',
      catatanKhusus: isLanjut
        ? 'Sertakan elemen Kalkulus (limit, turunan, integral/aplikasinya) bersama Aljabar dan Fungsi, Geometri, serta Analisis Data dan Peluang sesuai Fase F Tingkat Lanjut.'
        : 'Tekankan penalaran matematis, pemodelan, representasi, dan numerasi lintas konteks.',
    };
  }

  // Bahasa Inggris (Umum & Tingkat Lanjut)
  if (norm.includes('bahasa inggris') || norm.includes('english') || norm === 'bing') {
    const isLanjut = norm.includes('lanjut');
    return {
      mapelResmi: isLanjut ? 'Bahasa Inggris Tingkat Lanjut' : 'Bahasa Inggris',
      rujukanRegulasi: activeRegulation,
      elemenResmi: [
        'Menyimak - Berbicara (Listening - Speaking)',
        'Membaca - Memirsa (Reading - Viewing)',
        'Menulis - Mempresentasikan (Writing - Presenting)',
      ],
      integrasiKeterampilanProses: false,
      pendekatanKhusus:
        'Pendekatan Berbasis Teks (Genre-Based Approach: BKoF — Building Knowledge of the Field, MoT — Modelling of the Text, JCoT — Joint Construction of the Text, ICoT — Independent Construction of the Text) terintegrasi Pembelajaran Mendalam.',
      catatanKhusus: isLanjut
        ? 'Kembangkan kecakapan wacana akademik, argumentasi kompleks, dan teks multimodal tingkat lanjut (CEFR B2).'
        : 'Fokus pada fungsi komunikasi bermakna sesuai jenis teks dan tingkat fase siswa.',
    };
  }

  // Bahasa Asing Pilihan (Arab, Jepang, Korea, Mandarin, Prancis, Jerman)
  if (
    norm.includes('bahasa arab') ||
    norm.includes('bahasa jepang') ||
    norm.includes('bahasa korea') ||
    norm.includes('bahasa mandarin') ||
    norm.includes('bahasa prancis') ||
    norm.includes('bahasa jerman')
  ) {
    return {
      mapelResmi: mataPelajaran.trim(),
      rujukanRegulasi: activeRegulation,
      elemenResmi: ['Menyimak', 'Berbicara', 'Membaca', 'Menulis'],
      integrasiKeterampilanProses: false,
      pendekatanKhusus:
        'Pendekatan Komunikatif Berbasis Teks dan Lintas Budaya (Memahami ungkapan & struktur bahasa, Mengaplikasi komunikasi lisan/tulis kontekstual, Merefleksi pemahaman lintas budaya).',
      catatanKhusus:
        'Latih empat keterampilan berbahasa (reseptif dan produktif) beserta pemahaman budaya penutur asli secara bertahap.',
    };
  }

  // IPAS / Projek IPAS (SD/MI Fase B & C, SMK Fase E)
  if (norm.includes('ipas') || norm.includes('ilmu pengetahuan alam dan sosial')) {
    return {
      mapelResmi: norm.includes('projek')
        ? 'Projek Ilmu Pengetahuan Alam dan Sosial (Projek IPAS)'
        : 'Ilmu Pengetahuan Alam dan Sosial (IPAS)',
      rujukanRegulasi: activeRegulation,
      elemenResmi: ['Pemahaman IPAS', 'Keterampilan Proses'],
      integrasiKeterampilanProses: true,
      pendekatanKhusus:
        'Inkuiri ilmiah terpadu dan Pembelajaran Mendalam (Memahami, Mengaplikasi melalui penyelidikan/projek fenomena alam & sosial sekitar, Merefleksi dampak).',
      catatanKhusus:
        'WAJIB menyatukan Pemahaman IPAS dengan Keterampilan Proses (mengamati, mempertanyakan dan memprediksi, merencanakan dan melakukan penyelidikan, memproses dan menganalisis data, mengevaluasi dan refleksi, mengomunikasikan hasil) sebagai SATU KESATUAN UTUH dalam setiap rumusan TP — DILARANG memisahkannya menjadi TP tersendiri.',
    };
  }

  // IPA / IPA Terpadu (SMP/MTs Fase D / SMA/MA Fase E)
  if (
    norm === 'ipa' ||
    norm.includes('ipa terpadu') ||
    norm.includes('ilmu pengetahuan alam (ipa)') ||
    norm === 'ilmu pengetahuan alam'
  ) {
    return {
      mapelResmi: norm.includes('terpadu')
        ? 'Ilmu Pengetahuan Alam (IPA Terpadu: Fisika, Kimia, Biologi)'
        : 'Ilmu Pengetahuan Alam (IPA)',
      rujukanRegulasi: activeRegulation,
      elemenResmi: ['Pemahaman IPA', 'Keterampilan Proses'],
      integrasiKeterampilanProses: true,
      pendekatanKhusus:
        'Pembelajaran Inkuiri Ilmiah & Pembelajaran Mendalam (Memahami, Mengaplikasi penyelidikan empiris, Merefleksi bukti ilmiah).',
      catatanKhusus:
        'WAJIB memadukan Pemahaman IPA dengan Keterampilan Proses secara terintegrasi dalam setiap TP — jangan pernah memisahkan Keterampilan Proses ke TP terpisah.',
    };
  }

  // Fisika, Kimia, Biologi (SMA/MA Fase F atau cabang IPA)
  if (norm.includes('fisika') || norm.includes('kimia') || norm.includes('biologi')) {
    const cabang = norm.includes('fisika')
      ? 'Fisika'
      : norm.includes('kimia')
        ? 'Kimia'
        : 'Biologi';
    return {
      mapelResmi: cabang,
      rujukanRegulasi: activeRegulation,
      elemenResmi: [`Pemahaman ${cabang}`, 'Keterampilan Proses'],
      integrasiKeterampilanProses: true,
      pendekatanKhusus:
        'Inkuiri saintifik eksperimental & Pembelajaran Mendalam (Memahami konsep sains, Mengaplikasi melalui eksperimen/investigasi ilmiah, Merefleksi implikasi saintifik).',
      catatanKhusus: `WAJIB mengintegrasikan Pemahaman ${cabang} dan Keterampilan Proses (mengamati, mempertanyakan & memprediksi, merencanakan & melakukan penyelidikan, memproses & menganalisis data, mengevaluasi & refleksi, mengomunikasikan hasil) secara utuh dalam setiap rumusan TP.`,
    };
  }

  // Koding dan Kecerdasan Artifisial (Pilihan)
  if (norm.includes('koding') || norm.includes('kecerdasan artifisial')) {
    return {
      mapelResmi: 'Koding dan Kecerdasan Artifisial',
      rujukanRegulasi: activeRegulation,
      elemenResmi: [
        'Berpikir Komputasional',
        'Literasi Digital',
        'Literasi dan Etika Kecerdasan Artifisial',
        'Pemanfaatan dan Pengembangan Kecerdasan Artifisial',
      ],
      integrasiKeterampilanProses: false,
      pendekatanKhusus:
        'Computational Thinking, eksplorasi unplugged/plugged pemrograman, dan Pembelajaran Mendalam (Memahami logika algoritma & AI, Mengaplikasi solusi kreatif berbasis kode/AI, Merefleksi etika & keamanan digital).',
      catatanKhusus:
        'Selaraskan tingkat kompleksitas pemrograman dan literasi Kecerdasan Artifisial dengan usia/fase peserta didik.',
    };
  }

  // Informatika
  if (norm.includes('informatika')) {
    return {
      mapelResmi: 'Informatika',
      rujukanRegulasi: activeRegulation,
      elemenResmi: [
        'Berpikir Komputasional',
        'Literasi Digital',
        'Analisis Data',
        'Algoritma dan Pemrograman',
      ],
      integrasiKeterampilanProses: false,
      pendekatanKhusus:
        'Computational Thinking, desain proyek digital/unplugged, dan Pembelajaran Mendalam (Memahami konsep sistem, Mengaplikasi solusi komputasional, Merefleksi etika & keamanan digital).',
      catatanKhusus:
        'Gunakan 4 elemen Informatika: Berpikir Komputasional, Literasi Digital, Analisis Data, serta Algoritma dan Pemrograman.',
    };
  }

  // IPS (SMP/MTs Fase D / SMA/MA Fase E)
  if (
    norm === 'ips' ||
    norm.includes('ips terpadu') ||
    norm.includes('ilmu pengetahuan sosial (ips)') ||
    norm === 'ilmu pengetahuan sosial'
  ) {
    return {
      mapelResmi: norm.includes('terpadu')
        ? 'Ilmu Pengetahuan Sosial (IPS Terpadu: Sejarah, Geografi, Ekonomi, Sosiologi)'
        : 'Ilmu Pengetahuan Sosial (IPS)',
      rujukanRegulasi: activeRegulation,
      elemenResmi: ['Pemahaman Konsep', 'Keterampilan Proses'],
      integrasiKeterampilanProses: true,
      pendekatanKhusus:
        'Inkuiri Sosial Terpadu (multidisiplin sejarah, geografi, ekonomi, sosiologi) dan Pembelajaran Mendalam (Memahami, Mengaplikasi, Merefleksi).',
      catatanKhusus:
        'WAJIB menyatukan Pemahaman Konsep dengan Keterampilan Proses IPS di dalam setiap TP secara terintegrasi — jangan dipisah menjadi TP berdiri sendiri.',
    };
  }

  // Cabang IPS Fase F: Sejarah, Geografi, Ekonomi, Sosiologi, Antropologi
  if (
    norm.includes('sejarah') ||
    norm.includes('geografi') ||
    norm.includes('ekonomi') ||
    norm.includes('sosiologi') ||
    norm.includes('antropologi')
  ) {
    const cabangIps = norm.includes('sejarah')
      ? 'Sejarah'
      : norm.includes('geografi')
        ? 'Geografi'
        : norm.includes('ekonomi')
          ? 'Ekonomi'
          : norm.includes('sosiologi')
            ? 'Sosiologi'
            : 'Antropologi';
    return {
      mapelResmi: cabangIps,
      rujukanRegulasi: activeRegulation,
      elemenResmi: [`Pemahaman Konsep ${cabangIps}`, 'Keterampilan Proses'],
      integrasiKeterampilanProses: true,
      pendekatanKhusus:
        'Inkuiri sosial/historis/spasial berbasis fenomena nyata dan Pembelajaran Mendalam (Memahami, Mengaplikasi, Merefleksi).',
      catatanKhusus: `WAJIB mengintegrasikan Pemahaman Konsep ${cabangIps} dan Keterampilan Proses (mengamati, menanya, mengumpulkan & menganalisis informasi/sumber, menyimpulkan, mengomunikasikan, merefleksikan) secara utuh dalam setiap TP.`,
    };
  }

  // Prakarya / Kewirausahaan / PKK SMK
  if (norm.includes('prakarya') || norm.includes('kewirausahaan')) {
    return {
      mapelResmi: mataPelajaran.trim(),
      rujukanRegulasi: activeRegulation,
      elemenResmi: [
        'Observasi dan Eksplorasi',
        'Desain / Perencanaan',
        'Produksi',
        'Refleksi dan Evaluasi',
      ],
      integrasiKeterampilanProses: false,
      pendekatanKhusus:
        'Pembelajaran Berbasis Proyek & Kewirausahaan (Memahami peluang & prinsip karya/usaha, Mengaplikasi desain & produksi karya/produk nyata, Merefleksi nilai guna, estetika, dan keberlanjutan).',
      catatanKhusus:
        'Padukan 4 elemen Prakarya/Kewirausahaan (Observasi & Eksplorasi, Desain, Produksi, Refleksi & Evaluasi) dalam kegiatan praktik.',
    };
  }

  // Seni Budaya (Musik, Rupa, Tari, Teater)
  if (
    norm.includes('seni') ||
    norm.includes('musik') ||
    norm.includes('tari') ||
    norm.includes('teater') ||
    norm.includes('rupa')
  ) {
    const cabangSeni = norm.includes('musik')
      ? 'Seni Musik'
      : norm.includes('rupa')
        ? 'Seni Rupa'
        : norm.includes('tari')
          ? 'Seni Tari'
          : norm.includes('teater')
            ? 'Seni Teater'
            : 'Seni Budaya';
    return {
      mapelResmi: cabangSeni,
      rujukanRegulasi: activeRegulation,
      elemenResmi: [
        'Mengalami (Experiencing)',
        'Merefleksikan (Reflecting)',
        'Berpikir dan Bekerja Artistik (Thinking and Working Artistically)',
        'Menciptakan (Creating)',
        'Berdampak (Impacting)',
      ],
      integrasiKeterampilanProses: false,
      pendekatanKhusus:
        'Eksplorasi estetis & kreasi artistik melalui Pembelajaran Mendalam (Memahami unsur/teknik seni, Mengaplikasi dalam karya nyata, Merefleksi makna & dampak karya).',
      catatanKhusus:
        'Libatkan lima elemen utama Seni (Mengalami, Merefleksikan, Berpikir & Bekerja Artistik, Menciptakan, Berdampak) secara terpadu.',
    };
  }

  // PJOK
  if (
    norm.includes('pjok') ||
    norm.includes('jasmani') ||
    norm.includes('olahraga') ||
    norm.includes('penjas')
  ) {
    return {
      mapelResmi: 'Pendidikan Jasmani, Olahraga, dan Kesehatan (PJOK)',
      rujukanRegulasi: activeRegulation,
      elemenResmi: [
        'Terampil Bergerak',
        'Belajar Melalui Gerak',
        'Bergaya Hidup Aktif',
        'Memilih Hidup yang Menyehatkan',
      ],
      integrasiKeterampilanProses: false,
      pendekatanKhusus:
        'Pendekatan berbasis aktivitas gerak bermakna, sportivitas, kebugaran, dan Pembelajaran Mendalam (Memahami prinsip gerak/kesehatan, Mengaplikasi praktik fisik aman, Merefleksi kebugaran & kebiasaan hidup sehat).',
      catatanKhusus:
        'Integrasikan ke-4 elemen PJOK dengan memperhatikan keselamatan fisik siswa.',
    };
  }

  // Fallback untuk mapel kejuruan SMK / Mulok / lainnya
  return {
    mapelResmi: mataPelajaran.trim() || 'Mata Pelajaran Kurikulum Merdeka',
    rujukanRegulasi: activeRegulation,
    elemenResmi: [
      `Pemahaman Konsep & Prinsip ${mataPelajaran.trim() || 'Bidang Studi'}`,
      'Keterampilan Proses / Praktik Aplikasi Kontekstual',
    ],
    integrasiKeterampilanProses: jenjang === 'SMK',
    pendekatanKhusus:
      'Pembelajaran Mendalam (Deep Learning) dengan alur Memahami, Mengaplikasi, dan Merefleksi yang relevan dengan konteks nyata dan dunia kerja/kehidupan.',
    catatanKhusus: isMadrasahJenjang(jenjang)
      ? 'Gunakan rumusan Capaian Pembelajaran resmi KMA Nomor 1503 Tahun 2025 sesuai jenjang dan fase.'
      : 'Gunakan rumusan Capaian Pembelajaran resmi terbaru Keputusan Kepala BSKAP Nomor 046/H/KR/2025 sesuai jenjang dan fase.',
  };
}
