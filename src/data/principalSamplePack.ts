export interface PrincipalSampleTable {
  title?: string;
  caption?: string;
  headers: string[];
  rows: Array<{
    cells: string[];
    isTotal?: boolean;
    isSection?: boolean;
  }>;
  colWidths?: string[];
  numericCols?: number[];
  centerCols?: number[];
  compact?: boolean;
}

export interface PrincipalSampleSwot {
  strengths: string[];
  weaknesses: string[];
  opportunities: string[];
  threats: string[];
}

export interface PrincipalSampleOrgChart {
  note: string;
}

export interface PrincipalSampleSignatures {
  items: Array<{
    roleTop?: string;
    role: string;
    placeDate?: string;
    nameLine?: string;
    showNip?: boolean;
    nipLine?: string;
  }>;
  columns: 1 | 2 | 3;
}

export interface PrincipalSampleSection {
  heading?: string;
  paragraphs?: string[];
  numbered?: string[];
  bullets?: string[];
  table?: PrincipalSampleTable;
  swot?: PrincipalSampleSwot;
  orgChart?: PrincipalSampleOrgChart;
  signatures?: PrincipalSampleSignatures;
  note?: string;
}

export interface PrincipalSamplePage {
  id: string;
  label: string;
  orientation?: 'portrait' | 'landscape';
  showKop?: boolean;
  kind?: 'cover' | 'content';
  coverMeta?: {
    docCategory: string;
    title: string;
    subtitle: string;
    period: string;
    metaRows: Array<[string, string]>;
  };
  pageTitle?: string;
  pageSubtitle?: string;
  docNumber?: string;
  sections?: PrincipalSampleSection[];
}

export interface PrincipalSampleDoc {
  templateId:
    | 'ks-rkjm'
    | 'ks-rkt'
    | 'ks-rkas-bos'
    | 'ks-kosp'
    | 'ks-sk-struktur'
    | 'ks-kehadiran-mutasi'
    | 'ks-kaldik-jadwal'
    | 'ks-supervisi-pkg'
    | 'ks-eds-rapor';
  code: string;
  shortTitle: string;
  fullTitle: string;
  period: string;
  footerLabel: string;
  hasLandscapePages?: boolean;
  pages: PrincipalSamplePage[];
}

export interface PrincipalOfficialIdentity {
  pemdaUpper: string;
  pemdaTitle: string;
  dinas: string;
  schoolName: string;
  schoolNameUpper: string;
  npsn: string;
  status: string;
  akreditasi: string;
  addressShort: string;
  addressFull: string;
  city: string;
  provinceUpper: string;
  province: string;
  kepalaSekolah?: string;
  nipKepalaSekolah?: string;
}

export const NEUTRAL_SCHOOL_IDENTITY: PrincipalOfficialIdentity = {
  pemdaUpper: 'PEMERINTAH KABUPATEN NUSANTARA',
  pemdaTitle: 'Pemerintah Kabupaten Nusantara',
  dinas: 'DINAS PENDIDIKAN',
  schoolName: 'SD Negeri Nusantara',
  schoolNameUpper: 'SD NEGERI NUSANTARA',
  npsn: '1020XXXX',
  status: 'Sekolah Negeri',
  akreditasi: 'B',
  addressShort: 'Desa Nusantara, Kec. Nusantara, Kab. Nusantara, Provinsi Nusantara',
  addressFull: 'Desa Nusantara, Kecamatan Nusantara, Kabupaten Nusantara, Provinsi Nusantara',
  city: 'Nusantara',
  provinceUpper: 'PROVINSI NUSANTARA',
  province: 'Provinsi Nusantara',
};

const ID = NEUTRAL_SCHOOL_IDENTITY;

export const PRINCIPAL_SAMPLE_PACK: PrincipalSampleDoc[] = [
  // =========================================================================
  // KS-01: RKJM 2026/2027 - 2029/2030 (14 Halaman Lengkap Narasi)
  // =========================================================================
  {
    templateId: 'ks-rkjm',
    code: 'KS-01',
    shortTitle: 'RKJM 4 Tahunan',
    fullTitle: 'Rencana Kerja Jangka Menengah (RKJM) 2026/2027–2029/2030',
    period: 'TP 2026/2027 – 2029/2030',
    footerLabel: 'RKJM 2026–2030 — SD Negeri Nusantara',
    pages: [
      {
        id: 'rkjm-1',
        label: 'Cover',
        kind: 'cover',
        coverMeta: {
          docCategory: 'DOKUMEN PERENCANAAN STRATEGIS EMPAT TAHUNAN SATUAN PENDIDIKAN',
          title: 'RENCANA KERJA JANGKA MENENGAH (RKJM)',
          subtitle: 'Dokumen Lengkap Narasi, Analisis SWOT, Peta Jalan & Proyeksi Pendanaan',
          period: 'PERIODE TAHUN PELAJARAN 2026/2027 – 2029/2030',
          metaRows: [
            ['Jenis Dokumen', 'Rencana Kerja Jangka Menengah (RKJM) 4 Tahun'],
            ['Pendekatan Penyusunan', 'Perencanaan Berbasis Data (PBD) — Rapor Pendidikan'],
            ['Periode Berlaku', 'Tahun Pelajaran 2026/2027 s.d. 2029/2030'],
            ['Turunan Operasional', 'Rencana Kerja Tahunan (RKT) dan RKAS Tahunan'],
            ['Alamat Satuan Pendidikan', ID.addressFull],
          ],
        },
      },
      {
        id: 'rkjm-2',
        label: 'Lembar Pengesahan',
        pageTitle: 'LEMBAR PENGESAHAN',
        sections: [
          {
            paragraphs: [
              `Dokumen Rencana Kerja Jangka Menengah (RKJM) ${ID.schoolName} (NPSN: ${ID.npsn}), Kecamatan Nusantara, Kabupaten Nusantara, ${ID.province} untuk periode Tahun Pelajaran 2026/2027 sampai dengan 2029/2030 telah disusun melalui rapat musyawarah Tim Pengembang Sekolah bersama Dewan Guru, tenaga kependidikan, serta pengurus Komite Sekolah berdasarkan hasil evaluasi capaian Rapor Pendidikan dan Evaluasi Diri Sekolah (EDS).`,
              `Dokumen RKJM ini ditetapkan sebagai pedoman strategis dan acuan resmi dalam penyusunan Rencana Kerja Tahunan (RKT), Rencana Kegiatan dan Anggaran Sekolah (RKAS) Dana BOSP, penguatan mutu pembelajaran literasi dan numerasi, peningkatan kompetensi pendidik, serta penataan sarana dan prasarana sekolah selama empat tahun pelajaran ke depan.`,
            ],
            signatures: {
              columns: 2,
              items: [
                { roleTop: 'Menyetujui,', role: 'Ketua Komite Sekolah', showNip: false },
                { roleTop: 'Disusun oleh,', role: 'Ketua Tim Pengembang Sekolah', placeDate: `${ID.city}, 15 Juli 2026`, showNip: true },
                { roleTop: 'Menetapkan,', role: `Kepala ${ID.schoolName}`, showNip: true },
                { roleTop: 'Memverifikasi,', role: 'Kabid Pembinaan SD / Pengawas Pembina', showNip: true },
              ],
            },
          },
          {
            signatures: {
              columns: 1,
              items: [
                { roleTop: 'Mengesahkan,', role: 'a.n. Kepala Dinas Pendidikan Kabupaten Nusantara', showNip: true },
              ],
            },
          },
        ],
      },
      {
        id: 'rkjm-3',
        label: 'Kata Pengantar',
        pageTitle: 'KATA PENGANTAR',
        sections: [
          {
            paragraphs: [
              `Puji syukur senantiasa kami panjatkan ke hadirat Tuhan Yang Maha Esa atas limpahan rahmat, taufik, dan karunia-Nya sehingga dokumen Rencana Kerja Jangka Menengah (RKJM) ${ID.schoolName} periode Tahun Pelajaran 2026/2027 sampai dengan 2029/2030 dapat diselesaikan secara utuh, sistematis, dan berorientasi pada kebutuhan nyata peserta didik.`,
              'Dokumen RKJM merupakan arah kebijakan strategis satuan pendidikan dalam rentang empat tahun pelajaran. Berbeda dengan Rencana Kegiatan dan Anggaran Sekolah (RKAS) yang memfokuskan diri pada rincian belanja operasional satu tahun anggaran, RKJM menyajikan analisis menyeluruh mengenai posisi sekolah saat ini, memetakan kekuatan sekaligus akar persoalan mutu yang terekam pada Rapor Pendidikan, merumuskan visi serta target perubahan yang terukur tiap tahun, dan menjaga kesinambungan program agar tidak terputus di tengah jalan.',
              'Penyusunan dokumen ini dilaksanakan melalui rangkaian diskusi reflektif yang melibatkan Kepala Sekolah, seluruh guru kelas dan guru mata pelajaran, tenaga kependidikan, serta pengurus Komite Sekolah. Aspirasi orang tua peserta didik, hasil supervisi pembelajaran, dan pembinaan dari Pengawas Sekolah serta Dinas Pendidikan Kabupaten Nusantara menjadi landasan penting dalam memastikan setiap program yang dirumuskan bersifat realistis, dapat dilaksanakan, serta berdampak langsung bagi peningkatan mutu belajar di ruang kelas.',
              'Kami menyampaikan ucapan terima kasih dan penghargaan yang setinggi-tingginya kepada Kepala Dinas Pendidikan Kabupaten Nusantara, Kepala Bidang Pembinaan Sekolah Dasar, Pengawas Pembina, Komite Sekolah, dan seluruh warga SD Negeri Nusantara atas kerja sama serta kontribusi pemikiran yang telah diberikan. Semoga dokumen ini menjadi kompas kerja bersama dalam memajukan layanan pendidikan dasar yang berkualitas, inklusif, dan berdaya saing.',
            ],
            signatures: {
              columns: 1,
              items: [{ role: `Kepala ${ID.schoolName},`, placeDate: `${ID.city}, 15 Juli 2026`, showNip: true }],
            },
          },
        ],
      },
      {
        id: 'rkjm-4',
        label: 'Daftar Isi',
        pageTitle: 'DAFTAR ISI',
        sections: [
          {
            paragraphs: [`Susunan lengkap dokumen Rencana Kerja Jangka Menengah (RKJM) ${ID.schoolName} periode Tahun Pelajaran 2026/2027–2029/2030 disajikan sebagai berikut:`],
            table: {
              headers: ['Bagian / Bab Dokumen', 'Halaman'],
              colWidths: ['82%', '18%'],
              centerCols: [1],
              compact: true,
              rows: [
                { cells: ['Halaman Sampul (Cover)', 'Hlm. 1'], isTotal: false },
                { cells: ['Lembar Pengesahan', 'Hlm. 2'] },
                { cells: ['Kata Pengantar', 'Hlm. 3'] },
                { cells: ['Daftar Isi', 'Hlm. 4'] },
                { cells: ['BAB I — Pendahuluan', 'Hlm. 5–7'], isSection: true },
                { cells: ['  1.1 Latar Belakang Strategis Perencanaan Empat Tahunan', 'Hlm. 5'] },
                { cells: ['  1.2 Landasan Hukum dan Kebijakan Pendidikan Nasional', 'Hlm. 5'] },
                { cells: ['  1.3 Tujuan, Manfaat, dan Keterkaitan RKJM–RKT–RKAS', 'Hlm. 6'] },
                { cells: ['  1.4 Metodologi Penyusunan Berbasis Rapor Pendidikan (IRB)', 'Hlm. 7'] },
                { cells: ['BAB II — Profil Sekolah, Visi, Misi & Analisis Kondisi Nyata', 'Hlm. 8–10'], isSection: true },
                { cells: ['  2.1 Gambaran Umum Satuan Pendidikan dan Karakteristik Lingkungan', 'Hlm. 8'] },
                { cells: ['  2.2 Visi, Misi, dan Tujuan Jangka Menengah 2026–2030', 'Hlm. 8'] },
                { cells: ['  2.3 Analisis SWOT (Kekuatan, Kelemahan, Peluang, dan Tantangan)', 'Hlm. 9'] },
                { cells: ['  2.4 Analisis Kesenjangan Mutu Delapan Standar (2026 vs. 2030)', 'Hlm. 10'] },
                { cells: ['BAB III — Program Strategis & Peta Jalan 2026–2030', 'Hlm. 11–12'], isSection: true },
                { cells: ['  3.1 Kebijakan Pembenahan Akar Masalah Lintas Tahun', 'Hlm. 11'] },
                { cells: ['  3.2 Uraian Lima Pilar Program Unggulan Empat Tahun', 'Hlm. 11'] },
                { cells: ['  3.3 Matriks Target, Indikator Kinerja, dan Jadwal Program 2026–2030', 'Hlm. 12'] },
                { cells: ['BAB IV — Rencana Pendanaan, Pemantauan & Penutup', 'Hlm. 13–14'], isSection: true },
                { cells: ['  4.1 Proyeksi Kebutuhan Pendanaan dan Sumber Pembiayaan 4 Tahun', 'Hlm. 13'] },
                { cells: ['  4.2 Skala Prioritas Anggaran dan Kepatuhan Juknis BOSP', 'Hlm. 13'] },
                { cells: ['  4.3 Sistem Pemantauan, Evaluasi Tahunan, dan Manajemen Risiko', 'Hlm. 14'] },
                { cells: ['  4.4 Penutup', 'Hlm. 14'] },
              ],
            },
          },
        ],
      },
      {
        id: 'rkjm-5',
        label: 'BAB I (1)',
        pageTitle: 'BAB I — PENDAHULUAN',
        sections: [
          {
            heading: '1.1 Latar Belakang Strategis Perencanaan Empat Tahunan',
            paragraphs: [
              'Pendidikan dasar merupakan fondasi utama pembentukan karakter, kemampuan bernalar, dan kecakapan belajar sepanjang hayat bagi setiap warga negara. Kualitas layanan yang dialami peserta didik selama enam tahun di bangku Sekolah Dasar sangat menentukan kesiapan mereka dalam menempuh jenjang pendidikan berikutnya maupun menghadapi perubahan sosial dan teknologi yang berlangsung cepat. Oleh karena itu, pengelolaan satuan pendidikan tidak dapat dilakukan secara reaktif dari bulan ke bulan, melainkan menuntut perencanaan jangka menengah yang matang, konsisten, dan berbasis bukti nyata kebutuhan belajar siswa.',
              'Dalam praktik pengelolaan sekolah sehari-hari, tantangan paling umum yang sering muncul adalah terputusnya arah program ketika tahun anggaran atau tahun pelajaran berganti. Sebagian satuan pendidikan terjebak pada rutinitas penyusunan daftar belanja tahunan semata tanpa mengaitkannya secara tegas dengan persoalan mutu inti di ruang kelas. Akibatnya, kegiatan pelatihan guru, pengadaan buku bacaan, maupun perbaikan fasilitas sekolah berjalan secara terpisah-pisah dan sulit diukur dampaknya terhadap peningkatan hasil belajar peserta didik.',
              `Menyadari hal tersebut, ${ID.schoolName} menyusun Rencana Kerja Jangka Menengah (RKJM) periode Tahun Pelajaran 2026/2027 sampai dengan 2029/2030 sebagai dokumen induk arah pengembangan sekolah selama empat tahun ke depan. Melalui dokumen ini, seluruh komponen warga sekolah menyatukan cara pandang mengenai masalah prioritas yang sedang dihadapi, menetapkan ukuran keberhasilan yang jelas pada setiap akhir tahun pelajaran, serta menyepakati pembagian tahapan kerja yang realistis sesuai kapasitas sumber daya manusia dan dukungan pendanaan sekolah.`,
              `Kondisi nyata di lingkungan ${ID.schoolName} menunjukkan bahwa peserta didik berasal dari latar belakang sosial ekonomi keluarga yang beragam, dengan sebagian besar orang tua bekerja di sektor pertanian, perdagangan kecil, dan jasa harian. Keterbatasan pendampingan belajar di rumah bagi sebagian siswa membuat peran sekolah menjadi sangat menentukan dalam menumbuhkan kebiasaan membaca pemahaman, ketekunan memecahkan soal numerasi kontekstual, serta kedisiplinan positif. Situasi ini menuntut sekolah memiliki strategi pembenahan yang terstruktur lintas empat tahun agar ketimpangan kemampuan dasar antarsiswa dapat dipersempit secara bertahap.`,
            ],
          },
          {
            heading: '1.2 Landasan Hukum dan Kebijakan Pendidikan Nasional',
            paragraphs: [
              `Penyusunan Rencana Kerja Jangka Menengah (RKJM) ${ID.schoolName} periode 2026/2027–2029/2030 berpijak pada ketentuan peraturan perundang-undangan serta kebijakan pendidikan yang berlaku secara nasional maupun di tingkat daerah Kabupaten Nusantara, meliputi:`,
            ],
            numbered: [
              'Undang-Undang Nomor 20 Tahun 2003 tentang Sistem Pendidikan Nasional yang mengamanatkan pengelolaan satuan pendidikan berdasarkan prinsip otonomi, akuntabilitas, jaminan mutu, dan evaluasi yang transparan.',
              'Peraturan Pemerintah Nomor 57 Tahun 2021 tentang Standar Nasional Pendidikan sebagaimana telah diubah dengan Peraturan Pemerintah Nomor 4 Tahun 2022, khususnya mengenai Standar Pengelolaan Satuan Pendidikan.',
              'Peraturan Menteri Pendidikan, Kebudayaan, Riset, dan Teknologi Nomor 9 Tahun 2022 tentang Evaluasi Sistem Pendidikan oleh Pemerintah Pusat dan Pemerintah Daerah terhadap Pendidikan Anak Usia Dini, Pendidikan Dasar, dan Pendidikan Menengah.',
              'Peraturan Menteri Pendidikan Dasar dan Menengah (Permendikdasmen) tentang Petunjuk Teknis Pengelolaan Dana Bantuan Operasional Satuan Pendidikan (BOSP) serta panduan Perencanaan Berbasis Data (PBD) Tahun 2026.',
              `Keputusan rapat musyawarah Tim Pengembang Sekolah bersama Dewan Guru dan pengurus Komite Sekolah ${ID.schoolName} tertanggal 15 Juli 2026 mengenai penetapan arah kebijakan mutu empat tahunan.`,
            ],
          },
        ],
      },
      {
        id: 'rkjm-6',
        label: 'BAB I (2)',
        pageTitle: '1.3 Tujuan, Manfaat, dan Keterkaitan RKJM–RKT–RKAS',
        sections: [
          {
            paragraphs: [
              'Secara strategis maupun operasional, dokumen RKJM ini disusun untuk memberikan kepastian arah bagi seluruh pemangku kepentingan di tingkat satuan pendidikan. Tujuan utama penyusunan RKJM periode 2026/2027–2029/2030 adalah menjamin agar seluruh sumber daya yang dimiliki sekolah—baik tenaga pendidik, sarana prasarana, waktu belajar, maupun anggaran—dikerahkan secara terpadu untuk menjawab persoalan mutu yang paling mendesak.',
              'Bagi Kepala Sekolah, RKJM berfungsi sebagai instrumen kepemimpinan instruksional untuk mengarahkan pembinaan guru, menetapkan skala prioritas kegiatan setiap semester, dan menjaga konsistensi kebijakan sekolah. Bagi guru dan tenaga kependidikan, dokumen ini memberikan kejelasan mengenai target pembelajaran bersama sehingga setiap guru memahami kontribusi kelasnya terhadap pencapaian visi sekolah. Sementara itu, bagi Komite Sekolah, orang tua, dan Dinas Pendidikan Kabupaten Nusantara, RKJM menjadi dasar objektif dalam melaksanakan pendampingan, pengawasan, serta evaluasi akuntabilitas kinerja sekolah.',
              'Di dalam sistem manajemen berbasis sekolah, RKJM menempati posisi puncak dalam siklus perencanaan dan terhubung secara langsung dengan dua dokumen operasional turunannya, yaitu Rencana Kerja Tahunan (RKT) dan Rencana Kegiatan dan Anggaran Sekolah (RKAS). Keterkaitan ketiganya dapat dijelaskan sebagai berikut:',
            ],
            bullets: [
              'Rencana Kerja Jangka Menengah (RKJM — Horizon 4 Tahun): menetapkan visi, misi, sasaran perubahan mutu, indikator keberhasilan tahunan, dan peta jalan program strategis dari Tahun Pelajaran 2026/2027 hingga 2029/2030.',
              'Rencana Kerja Tahunan (RKT — Horizon 1 Tahun Pelajaran): menurunkan target tahun berjalan dari RKJM ke dalam daftar kegiatan konkret beserta jadwal pelaksanaan, sasaran peserta, dan penanggung jawab pada Semester I maupun Semester II.',
              'Rencana Kegiatan dan Anggaran Sekolah (RKAS — Horizon 1 Tahun Anggaran): menerjemahkan kegiatan RKT yang membutuhkan dukungan pembiayaan ke dalam rincian volume, harga satuan, sumber dana, dan kode rekening resmi pada aplikasi ARKAS 4.',
            ],
            note: 'Melalui keterhubungan yang ketat tersebut, sekolah memastikan bahwa tidak ada kegiatan berbiaya di dalam RKAS yang berdiri tanpa dasar kebutuhan mutu pada RKT dan RKJM, serta tidak ada program strategis di dalam RKJM yang berhenti sebatas dokumen administratif karena seluruh tahapannya telah diterjemahkan ke dalam kalender kerja tahunan sekolah.',
          },
        ],
      },
      {
        id: 'rkjm-7',
        label: 'BAB I (3)',
        pageTitle: '1.4 Metodologi Penyusunan Berbasis Rapor Pendidikan (IRB)',
        sections: [
          {
            paragraphs: [
              `Penyusunan dokumen RKJM ${ID.schoolName} tidak dilakukan sekadar menyalin format tahun sebelumnya, melainkan melalui proses Perencanaan Berbasis Data (PBD) dengan menggunakan alur Identifikasi, Refleksi, dan Benahi (IRB). Pendekatan ini memastikan bahwa setiap keputusan program didasarkan pada bukti empiris capaian mutu sekolah yang terekam secara objektif dalam profil Rapor Pendidikan maupun catatan Evaluasi Diri Sekolah (EDS).`,
              `Pada tahap pertama, yaitu Identifikasi, Tim Pengembang Sekolah mengunduh dan menelaah seluruh indikator prioritas pada Rapor Pendidikan ${ID.schoolName}. Indikator yang dicermati meliputi kemampuan literasi peserta didik, kemampuan numerasi, indeks karakter, kualitas pembelajaran di kelas, iklim keamanan satuan pendidikan, serta iklim kebinekaan. Setiap indikator dipetakan berdasarkan kategori capaian, kecenderungan perubahan dibandingkan tahun sebelumnya, serta perbandingan terhadap rata-rata satuan pendidikan di Kabupaten Nusantara maupun nasional.`,
              'Pada tahap kedua, yaitu Refleksi, Kepala Sekolah memfasilitasi diskusi kelompok terpumpun bersama guru kelas rendah (Fase A), guru kelas menengah (Fase B), guru kelas tinggi (Fase C), dan perwakilan Komite Sekolah untuk menelusuri akar masalah di balik indikator yang masih memerlukan penguatan. Sebagai contoh, belum optimalnya capaian literasi pemahaman dianalisis bukan hanya sebagai masalah kemampuan siswa membaca cepat, melainkan ditelusuri hingga ke ketersediaan buku bacaan berjenjang di ruang kelas, rutinitas diskusi isi bacaan, serta variasi strategi guru dalam mengajarkan pemahaman teks informasi maupun teks sastra.',
              'Pada tahap ketiga, yaitu Benahi, seluruh akar masalah yang telah disepakati dirumuskan menjadi paket intervensi program dan kegiatan pembenahan. Agar pelaksanaannya selaras dengan kemampuan sumber daya sekolah, paket program Benahi tersebut dibagi secara bertahap dan proporsional ke dalam empat tahun pelaksanaan: penguatan fondasi pada Tahun I (2026/2027), perluasan praktik baik pada Tahun II (2027/2028), pendalaman kualitas dan digitalisasi pembelajaran pada Tahun III (2028/2029), serta pemantapan budaya mutu mandiri pada Tahun IV (2029/2030).',
            ],
          },
        ],
      },
      {
        id: 'rkjm-8',
        label: 'BAB II (1)',
        pageTitle: 'BAB II — PROFIL SEKOLAH, VISI, MISI & ANALISIS KONDISI NYATA',
        sections: [
          {
            heading: '2.1 Gambaran Umum Satuan Pendidikan dan Karakteristik Lingkungan',
            paragraphs: [
              `${ID.schoolName} merupakan satuan pendidikan dasar negeri yang berlokasi di ${ID.addressFull} dengan Nomor Pokok Sekolah Nasional (NPSN) ${ID.npsn} dan peringkat akreditasi ${ID.akreditasi}. Sekolah menyelenggarakan layanan pendidikan enam tingkat mulai kelas I sampai dengan kelas VI dengan jumlah peserta didik aktif sebanyak 100 siswa yang terbagi ke dalam enam rombongan belajar.`,
              `Dari sisi ketenagaan, ${ID.schoolName} didukung oleh Kepala Sekolah, guru kelas, guru mata pelajaran Pendidikan Agama dan Pendidikan Jasmani Olahraga dan Kesehatan (PJOK), serta tenaga kependidikan dan penjaga sekolah yang berkomitmen tinggi terhadap kemajuan peserta didik. Hubungan kemitraan antara sekolah dengan orang tua siswa, pengurus Komite Sekolah, pemerintah desa, serta puskesmas setempat terjalin dengan baik dan menjadi modal sosial yang kuat dalam mendukung program pembiasaan hidup bersih, sehat, dan gemar membaca.`,
              'Dari aspek sarana dan prasarana, sekolah menempati lahan yang cukup memadai dengan enam ruang kelas utama, satu ruang guru dan kepala sekolah, satu ruang perpustakaan, fasilitas sanitasi siswa dan guru, serta halaman upacara dan olahraga. Meskipun demikian, sebagian bangunan ruang kelas memerlukan pengecatan ulang serta perbaikan ringan pada saluran air, sementara koleksi buku bacaan pengayaan dan perangkat multimedia pembelajaran perlu ditambah secara bertahap agar mampu melayani kebutuhan belajar enam rombongan belajar secara merata.',
            ],
          },
          {
            heading: '2.2 Visi, Misi, dan Tujuan Jangka Menengah 2026–2030',
            paragraphs: [
              `Visi ${ID.schoolName} untuk periode Tahun Pelajaran 2026/2027 sampai dengan 2029/2030 dirumuskan sebagai berikut: "Terwujudnya peserta didik yang beriman, berakhlak mulia, cakap literasi dan numerasi, bernalar kritis, serta tumbuh di lingkungan belajar yang aman, bersih, dan inklusif."`,
              'Visi tersebut mengandung empat cita-cita utama: pembentukan karakter religius dan akhlak mulia dalam pergaulan sehari-hari, penguasaan fondasi literasi membaca dan numerasi yang kuat sebagai bekal belajar lanjut, pengembangan daya nalar kritis serta rasa ingin tahu peserta didik, dan penciptaan ekosistem sekolah yang bebas dari segala bentuk perundungan. Untuk mewujudkan visi tersebut, ditetapkan empat misi strategis sekolah:',
            ],
            numbered: [
              'Menyelenggarakan proses pembelajaran yang aktif, menyenangkan, dan terdiferensiasi sesuai tahap perkembangan serta kesiapan belajar peserta didik pada Fase A, Fase B, dan Fase C.',
              'Membangun budaya literasi dan numerasi di seluruh warga sekolah melalui pembiasaan membaca harian, pemanfaatan pojok baca kelas, dan pembelajaran pemecahan masalah berbasis konteks kehidupan nyata.',
              'Meningkatkan kompetensi pedagogik, penguasaan asesmen formatif, dan kecakapan pemanfaatan teknologi digital bagi seluruh pendidik melalui komunitas belajar sekolah yang aktif dan reflektif.',
              'Mewujudkan tata kelola satuan pendidikan yang transparan, partisipatif, aman, sehat, serta didukung oleh pemeliharaan sarana dan prasarana pendidikan secara terencana.',
            ],
          },
        ],
      },
      {
        id: 'rkjm-9',
        label: 'BAB II (2)',
        pageTitle: '2.3 Analisis SWOT & Sasaran Jangka Menengah',
        sections: [
          {
            paragraphs: [
              `Berdasarkan visi dan misi, tujuan jangka menengah yang hendak dicapai ${ID.schoolName} pada akhir Tahun Pelajaran 2029/2030 dijabarkan ke dalam sasaran terukur sebagai berikut:`,
            ],
            bullets: [
              'Tercapainya proporsi peserta didik yang mencapai kompetensi minimum kemampuan literasi di atas 85% dan kemampuan numerasi di atas 85% pada Asesmen Nasional maupun asesmen akhir jenjang.',
              'Terbentuknya pembiasaan membaca 15 menit sebelum pembelajaran dimulai di seluruh kelas I–VI yang didukung pojok baca aktif dan jurnal baca peserta didik.',
              'Terlaksananya komunitas belajar internal guru secara rutin minimal dua kali setiap bulan untuk merancang pembelajaran berdiferensiasi dan menganalisis hasil asesmen formatif.',
              'Terwujudnya iklim keamanan dan kebinekaan sekolah pada kategori baik hingga sangat baik tanpa kasus perundungan, serta tersedianya fasilitas sanitasi dan ruang kelas yang layak pakai.',
            ],
          },
          {
            heading: '2.3 Analisis SWOT (Kekuatan, Kelemahan, Peluang, dan Tantangan)',
            swot: {
              strengths: [
                'Semangat kolaborasi dewan guru dan kepala sekolah tinggi.',
                'Dukungan Komite Sekolah dan orang tua sangat kooperatif.',
                'Pengelolaan BOSP melalui ARKAS 4 sudah berjalan tertib.',
                'Lingkungan sekolah asri dan kondusif untuk belajar.',
              ],
              weaknesses: [
                'Kemampuan membaca pemahaman dan numerasi belum merata.',
                'Koleksi buku bacaan berjenjang di kelas masih terbatas.',
                'Perangkat proyektor/media digital belum tersedia di semua kelas.',
                'Beberapa bagian ruang kelas dan saluran air perlu perbaikan.',
              ],
              opportunities: [
                'Kebijakan Perencanaan Berbasis Data dan Merdeka Belajar.',
                'Tersedia platform belajar guru dan sumber ajar digital gratis.',
                'Dukungan pembinaan rutin dari Pengawas Sekolah dan Dinas.',
                'Potensi kerja sama literasi dengan perpustakaan daerah & desa.',
              ],
              threats: [
                'Sebagian orang tua sibuk bekerja sehingga pendampingan belajar di rumah terbatas.',
                'Paparan gawai tanpa pendampingan mengurangi minat baca anak.',
                'Kebutuhan pemeliharaan gedung terus meningkat seiring usia bangunan.',
              ],
            },
          },
        ],
      },
      {
        id: 'rkjm-10',
        label: 'BAB II (3)',
        pageTitle: '2.4 Analisis Kesenjangan Mutu Delapan Standar (2026 vs. 2030)',
        sections: [
          {
            paragraphs: [
              `Berdasarkan hasil refleksi Rapor Pendidikan dan Evaluasi Diri Sekolah, tabel berikut membandingkan kondisi nyata ${ID.schoolName} pada tahun 2026 dengan kondisi ideal yang ditargetkan pada tahun 2030 beserta arah tindak lanjutnya selama empat tahun ke depan:`,
            ],
            table: {
              headers: ['Komponen Standar', 'Kondisi Awal (2026)', 'Target Ideal (2030)', 'Arah Tindak Lanjut'],
              colWidths: ['24%', '24%', '24%', '28%'],
              rows: [
                { cells: ['Standar Kompetensi Lulusan (Literasi & Numerasi)', 'Literasi 72%, Numerasi 65%, Karakter kategori Baik', 'Literasi >85%, Numerasi >85%, Karakter Sangat Baik', 'Gerakan Literasi Sekolah harian, buku berjenjang, dan klinik numerasi kelas tinggi'] },
                { cells: ['Standar Isi & Proses Pembelajaran', 'Perangkat ajar berjalan; pemanfaatan media digital 70%', 'Pembelajaran terdiferensiasi & media digital terintegrasi 100%', 'Komunitas belajar guru bulanan, supervisi akademik, dan bank asesmen formatif'] },
                { cells: ['Standar Penilaian Pendidikan', 'Asesmen sumatif berjalan; asesmen diagnostik belum merata', 'Asesmen diagnostik, formatif, dan sumatif terpadu semua kelas', 'Pelatihan penyusunan kisi-kisi HOTS dan tindak lanjut hasil asesmen siswa'] },
                { cells: ['Standar Pendidik & Tenaga Kependidikan', 'Guru berkualifikasi S1 90%; sertifikasi pendidik 60%', 'Guru S1/S2 100%; sertifikasi pendidik 85%', 'Pendampingan PPG, workshop kurikulum dan asesmen, serta berbagi praktik baik'] },
                { cells: ['Standar Sarana & Prasarana', 'Perpustakaan aktif; media proyektor baru tersedia di 50% kelas', 'Seluruh kelas memiliki media ajar memadai dan sanitasi sehat', 'Pengadaan perangkat IT bertahap, peremajaan buku, dan pemeliharaan kelas rutin'] },
                { cells: ['Standar Pengelolaan & Pembiayaan', 'PBD dan ARKAS berjalan; publikasi anggaran masih terbatas', 'Tata kelola PBD–RKT–RKAS terpadu dan terbuka setiap tahap', 'Rapat evaluasi semesteran bersama Komite Sekolah dan papan informasi realisasi'] },
              ],
            },
          },
        ],
      },
      {
        id: 'rkjm-11',
        label: 'BAB III (1)',
        pageTitle: 'BAB III — PROGRAM STRATEGIS & PETA JALAN 2026–2030',
        sections: [
          {
            heading: '3.1 Kebijakan Pembenahan Akar Masalah Lintas Tahun',
            paragraphs: [
              `Menjawab kesenjangan mutu yang telah dipetakan pada Bab II, ${ID.schoolName} menetapkan kebijakan pentahapan program agar beban kerja pendidik tetap proporsional dan kapasitas anggaran sekolah mampu menopang setiap kegiatan secara berkelanjutan. Prinsip utama dalam pentahapan ini adalah mendahulukan pembenahan fondasi belajar dan keselamatan lingkungan sekolah pada tahun pertama sebelum memperluas inovasi pada tahun-tahun berikutnya.`,
              'Pada Tahun I (2026/2027), fokus utama diarahkan pada pemenuhan buku teks utama dan buku bacaan pengayaan untuk pojok baca seluruh kelas, pemetaan kemampuan awal literasi dan numerasi peserta didik, pelatihan inti penyusunan asesmen formatif bagi guru, serta perbaikan ringan ruang kelas dan saluran sanitasi yang paling mendesak. Pada Tahun II (2027/2028) dan Tahun III (2028/2029), fokus bergerak pada pendalaman praktik pembelajaran terdiferensiasi, supervisi klinis yang bersifat membina, serta penambahan perangkat proyektor kelas secara bertahap. Selanjutnya pada Tahun IV (2029/2030), sekolah memantapkan kemandirian budaya mutu dan melakukan evaluasi menyeluruh capaian empat tahunan.',
            ],
          },
          {
            heading: '3.2 Uraian Lima Pilar Program Unggulan Empat Tahun',
            numbered: [
              'Pilar 1 — Gerakan Literasi Sekolah dan Pojok Baca Kelas: setiap hari sebelum jam pelajaran pertama dimulai, seluruh peserta didik kelas I–VI mengikuti kegiatan membaca senyap maupun membaca nyaring selama 15 menit. Sekolah menyediakan rak pojok baca di setiap ruang kelas, melakukan rotasi buku bacaan berjenjang antar-kelas setiap bulan, membimbing siswa mengisi jurnal baca sederhana, serta menyelenggarakan festival literasi sekolah pada setiap akhir tahun pelajaran.',
              'Pilar 2 — Klinik Numerasi Kontekstual dan Pemecahan Masalah: untuk mengatasi rendahnya capaian penalaran matematika, guru mengintegrasikan soal cerita berbasis konteks kehidupan sehari-hari di lingkungan sekitar siswa. Bagi peserta didik kelas IV–VI yang masih mengalami kesulitan pada operasi hitung dasar dan pecahan, sekolah menyelenggarakan pendampingan kelompok kecil dua kali seminggu setelah jam pelajaran inti dengan menggunakan alat peraga konkret dan lembar kerja bertingkat.',
              'Pilar 3 — Penguatan Komunitas Belajar dan Profesionalisme Guru: sekolah mengaktifkan wadah komunitas belajar internal setiap dua pekan sekali sebagai ruang bagi guru untuk berbagi praktik baik, menyusun modul ajar berdiferensiasi, mereviu instrumen asesmen formatif, serta berlatih memanfaatkan perangkat presentasi dan sumber belajar digital. Setiap semester, sekolah juga mengadakan lokakarya peningkatan kompetensi dengan menghadirkan narasumber praktisi maupun pengawas pembina.',
              'Pilar 4 — Ekosistem Sekolah Aman, Sehat, dan Ramah Anak: sekolah memperkuat peran Tim Pencegahan dan Penanganan Kekerasan (TPPK) di satuan pendidikan, menyusun kesepakatan kelas yang menjunjung disiplin positif tanpa kekerasan, melaksanakan kampanye antiperundungan bersama orang tua siswa, serta menanamkan pembiasaan hidup bersih dan peduli lingkungan melalui kegiatan Jumat Bersih dan pengelolaan sampah terpilah di lingkungan sekolah.',
              'Pilar 5 — Pemeliharaan Sarana Prasarana dan Digitalisasi Layanan: sekolah menjalankan jadwal perawatan berkala terhadap bangunan ruang kelas, atap, mebeler siswa, perpustakaan, serta fasilitas toilet dan saluran air agar selalu dalam kondisi bersih dan layak pakai. Di samping itu, sekolah mengalokasikan pengadaan perangkat teknologi informasi secara bertahap mulai dari komputer jinjing operasional pada tahun pertama hingga proyektor pembelajaran di setiap ruang kelas pada tahun kedua dan ketiga.',
            ],
          },
        ],
      },
      {
        id: 'rkjm-12',
        label: 'BAB III (2)',
        pageTitle: '3.3 Matriks Target, Indikator Kinerja, dan Jadwal Program 2026–2030',
        sections: [
          {
            paragraphs: [
              'Matriks peta jalan di bawah ini merangkum target tahunan dan indikator keberhasilan setiap program unggulan sebagai acuan langsung dalam penyusunan Rencana Kerja Tahunan (RKT) mulai Tahun Pelajaran 2026/2027 sampai dengan 2029/2030:',
            ],
            table: {
              headers: ['No', 'Program Strategis', 'Thn I (26/27)', 'Thn II (27/28)', 'Thn III (28/29)', 'Thn IV (29/30)'],
              colWidths: ['5%', '23%', '18%', '18%', '18%', '18%'],
              centerCols: [0],
              compact: true,
              rows: [
                { cells: ['1', 'Gerakan Literasi & Pojok Baca Kelas', 'Pengadaan buku & pojok baca 6 kelas', 'Rotasi koleksi & jurnal baca siswa', 'Penguatan membaca pemahaman', 'Evaluasi & pembaruan koleksi'] },
                { cells: ['2', 'Klinik Numerasi Kontekstual', 'Pemetaan awal kelas IV–VI', 'Modul latihan soal cerita', 'Pendampingan sebaya & proyek', 'Target numerasi >85% tercapai'] },
                { cells: ['3', 'Komunitas Belajar & Workshop Guru', '3 workshop asesmen & kurikulum', 'Supervisi klinis semester I–II', 'Integrasi media digital kelas', 'Diseminasi praktik baik antarguru'] },
                { cells: ['4', 'Iklim Keamanan & Sekolah Ramah Anak', 'Penguatan TPPK & tata tertib', 'Kampanye antiperundungan', 'Pelibatan aktif orang tua', 'Budaya sekolah aman mapan'] },
                { cells: ['5', 'Pemeliharaan Ruang Kelas & Sanitasi', 'Pengecatan & perbaikan saluran air', 'Perawatan meja, kursi, & atap', 'Penataan perpustakaan sekolah', 'Audit kelayakan sarpras 4 tahun'] },
                { cells: ['6', 'Penguatan Perangkat IT Operasional', '1 unit laptop operasional sekolah', 'Proyektor untuk 2 ruang kelas', 'Proyektor untuk 2 ruang kelas', 'Pemeliharaan & pembaruan aset'] },
              ],
            },
            note: 'Catatan pelaksanaan: setiap akhir semester, Kepala Sekolah dan Tim Pengembang Sekolah menilai ketercapaian target pada kolom tahun berjalan menggunakan indikator kuantitatif (persentase siswa tuntas literasi/numerasi, jumlah buku terbaca, frekuensi pertemuan kombel) maupun kualitatif (hasil observasi kelas dan survei lingkungan belajar).',
          },
        ],
      },
      {
        id: 'rkjm-13',
        label: 'BAB IV (1)',
        pageTitle: 'BAB IV — RENCANA PENDANAAN, PEMANTAUAN & PENUTUP',
        sections: [
          {
            heading: '4.1 Proyeksi Kebutuhan Pendanaan dan Sumber Pembiayaan 4 Tahun',
            paragraphs: [
              `Dengan menggunakan asumsi dasar jumlah peserta didik sebanyak 100 siswa dan satuan biaya BOSP Reguler jenjang Sekolah Dasar sebesar Rp900.000 per siswa per tahun, proyeksi indikatif penerimaan Dana BOSP Reguler ${ID.schoolName} diperkirakan sebesar Rp90.000.000 setiap tahun anggaran atau mencapai Rp360.000.000 selama empat tahun pelaksanaan RKJM (2026–2030).`,
            ],
            table: {
              headers: ['No', 'Kelompok Program', '2026', '2027', '2028', '2029', 'Total 4 Thn'],
              colWidths: ['5%', '29%', '13%', '13%', '13%', '13%', '14%'],
              centerCols: [0],
              numericCols: [2, 3, 4, 5, 6],
              compact: true,
              rows: [
                { cells: ['1', 'Pengembangan Perpustakaan & Buku Literasi', 'Rp16.500.000', 'Rp14.000.000', 'Rp14.000.000', 'Rp15.000.000', 'Rp59.500.000'] },
                { cells: ['2', 'Pembelajaran, Asesmen & Ekstrakurikuler', 'Rp12.000.000', 'Rp13.500.000', 'Rp14.500.000', 'Rp15.500.000', 'Rp55.500.000'] },
                { cells: ['3', 'Peningkatan Kompetensi Guru & Kombel', 'Rp6.000.000', 'Rp7.000.000', 'Rp7.500.000', 'Rp8.000.000', 'Rp28.500.000'] },
                { cells: ['4', 'Operasional Rutin, Daya & Jasa (Listrik/Internet)', 'Rp16.200.000', 'Rp16.500.000', 'Rp17.000.000', 'Rp17.500.000', 'Rp67.200.000'] },
                { cells: ['5', 'Pembayaran Honor Guru/Tendik (Maks. 20%)', 'Rp18.000.000', 'Rp18.000.000', 'Rp18.000.000', 'Rp18.000.000', 'Rp72.000.000'] },
                { cells: ['6', 'Pemeliharaan Sarpras & Perangkat IT', 'Rp21.300.000', 'Rp21.000.000', 'Rp19.000.000', 'Rp16.000.000', 'Rp77.300.000'] },
                { cells: ['', 'PROYEKSI TOTAL INDIKATIF', 'Rp90.000.000', 'Rp90.000.000', 'Rp90.000.000', 'Rp90.000.000', 'Rp360.000.000'], isTotal: true },
              ],
            },
          },
          {
            heading: '4.2 Skala Prioritas Anggaran dan Kepatuhan Juknis BOSP',
            numbered: [
              'Prioritas Pertama — Belanja Wajib Mutu Pembelajaran dan Perpustakaan: pemenuhan pengadaan buku teks utama dan buku bacaan pengayaan minimal 10% dari total pagu, penggandaan soal asesmen, bahan habis pakai pembelajaran kelas, serta kegiatan ekstrakurikuler peserta didik.',
              'Prioritas Kedua — Belanja Operasional Inti dan Pengembangan SDM: pembayaran langganan daya dan jasa (listrik serta koneksi internet sekolah), peningkatan kompetensi guru melalui workshop dan komunitas belajar, serta pembayaran honor guru/tenaga kependidikan non-ASN sesuai batas maksimal sekolah negeri (20%).',
              'Prioritas Ketiga — Pemeliharaan Sarana Prasarana dan Belanja Modal Terukur: perawatan ringan ruang kelas dan sanitasi dengan menjaga proporsi di bawah batas maksimal juknis (20%), serta pengadaan perangkat teknologi informasi sekolah sesuai kebutuhan mendesak dan standar harga daerah.',
            ],
          },
        ],
      },
      {
        id: 'rkjm-14',
        label: 'BAB IV (2)',
        pageTitle: '4.3 Sistem Pemantauan, Evaluasi Tahunan, Manajemen Risiko & Penutup',
        sections: [
          {
            paragraphs: [
              'Pemantauan rutin dilaksanakan setiap akhir bulan untuk memeriksa kesesuaian serapan anggaran dan kelengkapan bukti pertanggungjawaban pada Buku Kas Umum (BKU), kemudian dilanjutkan dengan evaluasi program setiap akhir semester. Pada setiap akhir tahun pelajaran, sekolah menggelar rapat evaluasi tahunan bersama Komite Sekolah untuk membandingkan capaian nyata di kelas dengan target pada RKJM sekaligus menelaah pembaruan data Rapor Pendidikan terbaru.',
            ],
            numbered: [
              'Risiko fluktuasi jumlah peserta didik dan pagu anggaran: apabila terjadi perubahan jumlah siswa pada cut-off Dapodik yang berdampak pada besaran pagu BOSP, sekolah melakukan penyesuaian skala kegiatan pendukung terlebih dahulu tanpa mengurangi porsi belanja buku dan pembelajaran inti.',
              'Risiko mutasi atau rotasi guru: untuk menjaga kesinambungan program literasi, klinik numerasi, dan komunitas belajar apabila terjadi mutasi pendidik, seluruh perangkat ajar, bank soal, dan panduan kegiatan didokumentasikan secara digital di arsip sekolah.',
              'Risiko kerusakan sarana prasarana mendadak akibat cuaca: sekolah menyiapkan mekanisme pergeseran anggaran RKAS sesuai ketentuan ARKAS 4 dengan persetujuan Komite Sekolah dan Dinas Pendidikan Kabupaten Nusantara.',
            ],
          },
          {
            heading: '4.4 Penutup',
            paragraphs: [
              `Demikian dokumen Rencana Kerja Jangka Menengah (RKJM) ${ID.schoolName} periode Tahun Pelajaran 2026/2027 sampai dengan 2029/2030 ini disusun dengan penuh tanggung jawab dan semangat kebersamaan. Dokumen ini diharapkan menjadi pedoman kerja yang hidup, dinamis, dan mampu menggerakkan seluruh potensi warga sekolah dalam menghadirkan layanan pendidikan dasar yang semakin bermutu.`,
              'Keberhasilan pencapaian seluruh target dalam dokumen ini sangat bergantung pada komitmen bersama antara Kepala Sekolah, pendidik, tenaga kependidikan, peserta didik, Komite Sekolah, serta dukungan pembinaan dari Dinas Pendidikan Kabupaten Nusantara. Semoga Tuhan Yang Maha Esa senantiasa memberikan kemudahan dan keberkahan bagi setiap ikhtiar memajukan pendidikan.',
            ],
          },
        ],
      },
    ],
  },

  // =========================================================================
  // KS-02: RKT 2026/2027 (12 Halaman Lengkap)
  // =========================================================================
  {
    templateId: 'ks-rkt',
    code: 'KS-02',
    shortTitle: 'RKT Tahunan',
    fullTitle: 'Rencana Kerja Tahunan (RKT) Tahun Pelajaran 2026/2027',
    period: 'TP 2026/2027 (Tahun I RKJM)',
    footerLabel: 'RKT 2026/2027 — SD Negeri Nusantara',
    pages: [
      {
        id: 'rkt-1',
        label: 'Cover',
        kind: 'cover',
        coverMeta: {
          docCategory: 'DOKUMEN PERENCANAAN OPERASIONAL TAHUNAN SATUAN PENDIDIKAN',
          title: 'RENCANA KERJA TAHUNAN (RKT)',
          subtitle: '(Pelaksanaan Tahun I RKJM Periode 2026/2027–2029/2030)',
          period: 'TAHUN PELAJARAN 2026/2027',
          metaRows: [
            ['Satuan Pendidikan', `${ID.schoolName} (NPSN: ${ID.npsn})`],
            ['Status / Akreditasi', `${ID.status} / ${ID.akreditasi}`],
            ['Pendekatan Penyusunan', 'Perencanaan Berbasis Data (PBD) — Rapor Pendidikan'],
            ['Acuan Induk', 'RKJM Periode 2026/2027–2029/2030'],
            ['Turunan Anggaran', 'RKAS Dana BOSP Reguler TA 2026 (Pagu Rp90.000.000)'],
            ['Alamat Sekolah', ID.addressFull],
          ],
        },
      },
      {
        id: 'rkt-2',
        label: 'Pengesahan',
        pageTitle: 'LEMBAR PENGESAHAN',
        sections: [
          {
            paragraphs: [
              `Dokumen Rencana Kerja Tahunan (RKT) Tahun Pelajaran 2026/2027 pada ${ID.schoolName} (NPSN: ${ID.npsn}), Kecamatan Nusantara, Kabupaten Nusantara, ${ID.province} disusun sebagai penjabaran operasional Tahun I dari Rencana Kerja Jangka Menengah (RKJM) periode 2026/2027–2029/2030. Penyusunan dokumen dilakukan oleh Tim Pengembang Sekolah bersama Dewan Guru dan pengurus Komite Sekolah berdasarkan hasil refleksi Rapor Pendidikan serta Evaluasi Diri Sekolah (EDS).`,
              'Dokumen ini menjadi dasar resmi pelaksanaan kegiatan pembelajaran, pembinaan pendidik dan tenaga kependidikan, penataan iklim keamanan sekolah, pemeliharaan sarana prasarana, serta penganggaran pada Rencana Kegiatan dan Anggaran Sekolah (RKAS) Tahun Pelajaran 2026/2027.',
            ],
            signatures: {
              columns: 2,
              items: [
                { roleTop: 'Menyetujui,', role: 'Ketua Komite Sekolah', showNip: false },
                { roleTop: 'Disusun oleh,', role: 'Ketua Tim Pengembang Sekolah', placeDate: `${ID.city}, 20 Juli 2026`, showNip: true },
                { roleTop: 'Menetapkan,', role: `Kepala ${ID.schoolName}`, showNip: true },
                { roleTop: 'Memverifikasi,', role: 'Kabid Pembinaan SD / Pengawas Pembina', showNip: true },
              ],
            },
          },
          {
            signatures: {
              columns: 1,
              items: [{ roleTop: 'Mengesahkan,', role: 'a.n. Kepala Dinas Pendidikan Kabupaten Nusantara', showNip: true }],
            },
          },
        ],
      },
      {
        id: 'rkt-3',
        label: 'Kata Pengantar',
        pageTitle: 'KATA PENGANTAR',
        sections: [
          {
            paragraphs: [
              `Puji syukur kami panjatkan ke hadirat Tuhan Yang Maha Esa atas rahmat dan karunia-Nya sehingga dokumen Rencana Kerja Tahunan (RKT) ${ID.schoolName} Tahun Pelajaran 2026/2027 dapat disusun secara utuh, realistis, dan siap dijalankan oleh seluruh warga sekolah.`,
              'Jika RKJM berfungsi sebagai peta arah selama empat tahun, maka RKT adalah jadwal kerja nyata selama dua semester ke depan. Banyak rencana sekolah yang sebenarnya baik di atas kertas tetapi berhenti di tengah jalan karena tidak diterjemahkan menjadi kegiatan bulanan, tidak memiliki penanggung jawab yang jelas, serta tidak disinkronkan dengan kemampuan anggaran. Melalui RKT ini, setiap sasaran Tahun I pada RKJM dipecah menjadi langkah kerja yang dapat dipantau bersama dari bulan Juli hingga Juni tahun berikutnya.',
              'Penyusunan RKT Tahun Pelajaran 2026/2027 dilakukan melalui musyawarah terbuka bersama guru kelas rendah, guru kelas tinggi, guru mata pelajaran, tenaga kependidikan, serta pengurus Komite Sekolah. Kami menyampaikan terima kasih kepada Kepala Dinas Pendidikan Kabupaten Nusantara, Kepala Bidang Pembinaan SD, Pengawas Pembina, pengurus Komite Sekolah, dan seluruh warga SD Negeri Nusantara atas dukungan serta kerja samanya.',
            ],
            signatures: {
              columns: 1,
              items: [{ role: `Kepala ${ID.schoolName},`, placeDate: `${ID.city}, 20 Juli 2026`, showNip: true }],
            },
          },
        ],
      },
      {
        id: 'rkt-4',
        label: 'Daftar Isi',
        pageTitle: 'DAFTAR ISI',
        sections: [
          {
            table: {
              headers: ['Struktur Dokumen RKT TP 2026/2027', 'Halaman'],
              colWidths: ['82%', '18%'],
              centerCols: [1],
              compact: true,
              rows: [
                { cells: ['Halaman Sampul (Cover)', 'Hlm. 1'] },
                { cells: ['Lembar Pengesahan', 'Hlm. 2'] },
                { cells: ['Kata Pengantar', 'Hlm. 3'] },
                { cells: ['Daftar Isi', 'Hlm. 4'] },
                { cells: ['BAB I — Pendahuluan', 'Hlm. 5–6'], isSection: true },
                { cells: ['  1.1 Latar Belakang Operasional Tahun Pelajaran 2026/2027', 'Hlm. 5'] },
                { cells: ['  1.2 Landasan Hukum & 1.3 Kedudukan RKT di Antara RKJM dan RKAS', 'Hlm. 5–6'] },
                { cells: ['  1.4 Prinsip dan Etos Pelaksanaan Program Tahunan', 'Hlm. 6'] },
                { cells: ['BAB II — Evaluasi Awal & Sasaran Prioritas Tahun 2026/2027', 'Hlm. 7–8'], isSection: true },
                { cells: ['  2.1 Potret Awal Peserta Didik, Pendidik, dan Lingkungan Sekolah', 'Hlm. 7'] },
                { cells: ['  2.2 Analisis Akar Masalah dan Fokus Pembenahan Rapor Pendidikan', 'Hlm. 7'] },
                { cells: ['  2.3 Target Terukur Akhir Tahun Pelajaran 2026/2027', 'Hlm. 8'] },
                { cells: ['BAB III — Rencana Program, Jadwal Semester & Penanggung Jawab', 'Hlm. 9–10'], isSection: true },
                { cells: ['  3.1 Uraian Operasional Program Kerja 1–6', 'Hlm. 9'] },
                { cells: ['  3.2 Matriks Jadwal Pelaksanaan Semester I dan Semester II', 'Hlm. 10'] },
                { cells: ['BAB IV — Dukungan Anggaran, Pemantauan & Penutup', 'Hlm. 11–12'], isSection: true },
                { cells: ['  4.1 Keterpaduan RKT dengan RKAS Dana BOSP Reguler TA 2026', 'Hlm. 11'] },
                { cells: ['  4.2 Mekanisme Pemantauan Bulanan, Supervisi, dan Mitigasi Kendala', 'Hlm. 11'] },
                { cells: ['  4.3 Evaluasi Akhir Tahun dan Penutup', 'Hlm. 12'] },
              ],
            },
          },
        ],
      },
      {
        id: 'rkt-5',
        label: 'BAB I (1)',
        pageTitle: 'BAB I — PENDAHULUAN',
        sections: [
          {
            heading: '1.1 Latar Belakang Operasional Tahun Pelajaran 2026/2027',
            paragraphs: [
              `Memasuki Tahun Pelajaran 2026/2027, ${ID.schoolName} berada pada tahun pertama pelaksanaan Rencana Kerja Jangka Menengah (RKJM) periode 2026/2027–2029/2030. Tahun pertama memegang peranan paling menentukan dalam keseluruhan siklus empat tahunan karena seluruh kebiasaan kerja baru—baik dalam perencanaan pembelajaran, pelaksanaan asesmen diagnostik, pengelolaan perpustakaan dan pojok baca, maupun penegakan tata tertib lingkungan sekolah—mulai ditanamkan pada tahap ini.`,
              'Atas dasar kondisi nyata tersebut, RKT Tahun Pelajaran 2026/2027 disusun sebagai rencana kerja operasional yang langsung menyentuh kegiatan harian di ruang kelas, ruang perpustakaan, halaman sekolah, dan ruang guru. Setiap kegiatan dirancang untuk menjawab satu pertanyaan inti: perubahan belajar dan kenyamanan apa yang benar-benar dirasakan peserta didik setelah kegiatan tuntas dilaksanakan?',
            ],
          },
          {
            heading: '1.2 Landasan Hukum Penyusunan RKT',
            numbered: [
              'Peraturan Pemerintah Nomor 57 Tahun 2021 tentang Standar Nasional Pendidikan beserta ketentuan perubahannya yang menegaskan kewajiban satuan pendidikan menyusun rencana kerja tahunan berdasarkan evaluasi diri sekolah secara transparan dan akuntabel.',
              'Permendikbudristek Nomor 9 Tahun 2022 tentang Evaluasi Sistem Pendidikan oleh Pemerintah Pusat dan Pemerintah Daerah terhadap Pendidikan Anak Usia Dini, Pendidikan Dasar, dan Pendidikan Menengah.',
              'Ketentuan teknis pengelolaan Dana BOSP dan Perencanaan Berbasis Data (PBD) yang berlaku pada Kementerian Pendidikan Dasar dan Menengah Tahun 2026, termasuk tata cara penuangan kegiatan prioritas ke dalam aplikasi ARKAS 4.',
              `Dokumen RKJM ${ID.schoolName} periode Tahun Pelajaran 2026/2027–2029/2030 serta berita acara kesepakatan rapat kerja awal tahun pelajaran bersama Dewan Guru dan pengurus Komite Sekolah.`,
            ],
          },
        ],
      },
      {
        id: 'rkt-6',
        label: 'BAB I (2)',
        pageTitle: '1.3 Kedudukan RKT & 1.4 Prinsip Pelaksanaan',
        sections: [
          {
            heading: '1.3 Kedudukan RKT di Antara RKJM dan RKAS',
            paragraphs: [
              'Dalam siklus perencanaan satuan pendidikan, RKT berfungsi sebagai jembatan operasional di antara rencana strategis jangka menengah (RKJM) dan rencana anggaran tahunan (RKAS). Dengan menempatkan RKT sebagai acuan tengah, setiap rupiah pengeluaran pada RKAS memiliki alasan mutu yang jelas, dapat ditelusuri kembali ke akar masalah Rapor Pendidikan, dan lebih mudah dipertanggungjawabkan pada saat verifikasi Dinas Pendidikan Kabupaten Nusantara.',
            ],
          },
          {
            heading: '1.4 Prinsip dan Etos Pelaksanaan Program Tahunan',
            numbered: [
              'Realistis terhadap beban kerja guru: jadwal kegiatan disusun menyesuaikan kalender pendidikan dan jam mengajar efektif tanpa mengurangi hak belajar peserta didik.',
              'Terukur hasilnya dan berbasis bukti: setiap program memiliki keluaran fisik dan perubahan belajar yang dapat diperiksa pada pertengahan maupun akhir semester.',
              'Transparan dan partisipatif: seluruh rencana kegiatan, jadwal pemeliharaan sarana prasarana, serta garis besar anggaran disampaikan terbuka kepada Dewan Guru dan Komite Sekolah.',
              'Berkelanjutan antarsiklus semester: hasil evaluasi Semester I langsung dipakai untuk memperbaiki metode pendampingan siswa pada Semester II serta menjadi bahan awal RKT 2027/2028.',
            ],
          },
        ],
      },
      {
        id: 'rkt-7',
        label: 'BAB II (1)',
        pageTitle: 'BAB II — EVALUASI AWAL & SASARAN PRIORITAS TAHUN 2026/2027',
        sections: [
          {
            heading: '2.1 Potret Awal Peserta Didik, Pendidik, dan Lingkungan Sekolah',
            paragraphs: [
              `Pada awal Tahun Pelajaran 2026/2027, ${ID.schoolName} melayani 100 peserta didik yang tersebar secara proporsional pada enam rombongan belajar mulai dari kelas I hingga kelas VI. Dari sisi ketenagaan, sebagian besar pendidik telah berkualifikasi sarjana (90%) dengan pemerataan sertifikasi pendidik (60%) dan pemanfaatan media ajar digital sederhana (70%).`,
            ],
          },
          {
            heading: '2.2 Analisis Akar Masalah dan Fokus Pembenahan Rapor Pendidikan',
            paragraphs: [
              'Berdasarkan hasil refleksi bersama terhadap Rapor Pendidikan dengan capaian awal literasi sebesar 72% dan numerasi sebesar 65%, pembenahan dipusatkan pada empat akar masalah utama:',
            ],
            numbered: [
              'Ketersediaan buku teks utama dan buku pengayaan literasi untuk seluruh pojok baca kelas I–VI.',
              'Konsistensi pemetaan awal kemampuan numerasi kelas IV–VI dan pendampingan kelompok kecil.',
              'Keterampilan guru menyusun asesmen formatif singkat di tengah proses belajar dan tindak lanjutnya.',
              'Kelayakan ruang kelas, saluran air sanitasi, dan satu unit laptop operasional sekolah untuk ARKAS 4 dan Dapodik.',
            ],
          },
        ],
      },
      {
        id: 'rkt-8',
        label: 'BAB II (2)',
        pageTitle: '2.3 Target Terukur Akhir Tahun Pelajaran 2026/2027',
        sections: [
          {
            paragraphs: [
              `Sebagai ukuran keberhasilan pelaksanaan Tahun I RKJM, ${ID.schoolName} menetapkan lima target terukur yang harus dicapai pada akhir Juni 2027:`,
            ],
            numbered: [
              'Enam ruang kelas (kelas I sampai VI) memiliki pojok baca aktif yang tertata rapi, dilengkapi daftar bacaan sederhana, serta rotasi koleksi buku pengayaan setiap bulan.',
              'Seluruh peserta didik kelas IV–VI telah mengikuti pemetaan awal numerasi pada awal semester, dan siswa yang membutuhkan penguatan dasar memperoleh pendampingan kelompok kecil secara rutin hingga akhir tahun pelajaran.',
              'Komunitas belajar internal terlaksana minimal empat kali dalam setahun (dua kali per semester) dan diperkuat dengan tiga kegiatan workshop peningkatan kompetensi guru.',
              'Tim Pencegahan dan Penanganan Kekerasan (TPPK) sekolah aktif, menjalankan kesepakatan kelas ramah anak, serta melaksanakan sosialisasi pencegahan perundungan bersama orang tua.',
              'Pekerjaan pengecatan serta perbaikan ringan ruang kelas, perbaikan saluran air sanitasi, dan pengadaan satu unit laptop operasional sekolah tuntas tepat waktu tanpa mengganggu jam belajar efektif.',
            ],
          },
        ],
      },
      {
        id: 'rkt-9',
        label: 'BAB III (1)',
        pageTitle: 'BAB III — RENCANA PROGRAM, JADWAL SEMESTER & PENANGGUNG JAWAB',
        sections: [
          {
            heading: '3.1 Uraian Operasional Program Kerja 1 sampai 6',
            numbered: [
              'Gerakan Literasi Sekolah dan Pojok Baca Kelas: pembiasaan membaca terpandu 15 menit setiap pagi sebelum pelajaran pertama, pengadaan buku teks utama dan buku pengayaan literasi untuk mengganti koleksi rusak.',
              'Klinik Numerasi Kontekstual Kelas IV–VI: asesmen diagnostik awal semester dan pendampingan kelompok kecil 30 menit dua kali seminggu menggunakan soal cerita kehidupan sehari-hari.',
              'Komunitas Belajar dan Workshop Peningkatan Kompetensi Guru: pertemuan berkala membahas pertanyaan pemantik, rubrik asesmen formatif ringkas, serta media ajar digital, diperkuat tiga kali workshop terstruktur.',
              'Penguatan Iklim Keamanan dan Sekolah Ramah Anak: kesepakatan kelas berbahasa positif, pengaktifan TPPK sekolah, dan sosialisasi pencegahan perundungan dirangkaikan dengan pembagian rapor.',
              'Pemeliharaan Ruang Kelas dan Perbaikan Sanitasi: pengecatan ulang dinding ruang kelas pada masa jeda libur sekolah serta perbaikan saluran air sebelum musim hujan.',
              'Penguatan Perangkat IT Operasional Sekolah: pengadaan 1 unit laptop operasional untuk Dapodik, ARKAS 4, BKU, penyusunan modul ajar, dan pengolahan rapor siswa.',
            ],
          },
        ],
      },
      {
        id: 'rkt-10',
        label: 'BAB III (2)',
        pageTitle: '3.2 Matriks Jadwal Pelaksanaan Semester I dan Semester II',
        sections: [
          {
            table: {
              headers: ['No', 'Program Kerja Tahun 2026/2027', 'Semester I (Jul–Des 2026)', 'Semester II (Jan–Jun 2027)', 'Penanggung Jawab', 'Indikator Bukti'],
              colWidths: ['5%', '21%', '20%', '20%', '16%', '18%'],
              centerCols: [0],
              compact: true,
              rows: [
                { cells: ['1', 'Gerakan Literasi & Pojok Baca 6 Kelas', 'Penataan pojok baca & pengadaan buku pengayaan', 'Pembiasaan baca 15 menit & rotasi koleksi bulanan', 'Koordinator Perpustakaan & Wali Kelas', 'Pojok baca aktif di 6 kelas & catatan baca siswa'] },
                { cells: ['2', 'Klinik Numerasi Kontekstual (Kls IV–VI)', 'Asesmen awal & pengelompokan belajar siswa', 'Pendampingan soal cerita & evaluasi akhir tahun', 'Guru Kelas IV, V, dan VI', 'Daftar hadir sesi & peningkatan skor latihan'] },
                { cells: ['3', 'Komunitas Belajar & Workshop Guru', '2 workshop kurikulum/asesmen & 2 sesi kombel', '1 workshop media ajar & 2 sesi kombel lanjutan', 'Kepala Sekolah & Ketua Kombel', 'Daftar hadir, notulen, & contoh perangkat ajar'] },
                { cells: ['4', 'Iklim Keamanan & Sekolah Ramah Anak', 'Pengaktifan TPPK & kesepakatan kelas positif', 'Sosialisasi orang tua & evaluasi iklim sekolah', 'Tim TPPK Sekolah', 'SK TPPK, tata tertib kelas, & berita acara'] },
                { cells: ['5', 'Pemeliharaan Ruang Kelas & Sanitasi', 'Penyelesaian pengecatan ruang kelas tahap lanjut', 'Perbaikan saluran air & perawatan rutin sarpras', 'Bendahara & Petugas Sarpras', 'Dokumentasi sebelum–sesudah & daftar cek fisik'] },
                { cells: ['6', 'Penguatan Perangkat IT Operasional', 'Pengadaan 1 unit laptop operasional (Agustus)', 'Pemanfaatan layanan & pencatatan inventaris aset', 'Operator Sekolah & Bendahara', 'Berita acara serah terima & buku inventaris'] },
              ],
            },
            note: 'Catatan pelaksanaan: Apabila terdapat agenda resmi Dinas Pendidikan Kabupaten Nusantara atau kondisi cuaca yang memengaruhi jadwal kegiatan di atas, penanggung jawab program melapor kepada Kepala Sekolah untuk menetapkan jadwal pengganti tanpa mengurangi sasaran mutu.',
          },
        ],
      },
      {
        id: 'rkt-11',
        label: 'BAB IV (1)',
        pageTitle: 'BAB IV — DUKUNGAN ANGGARAN, PEMANTAUAN & PENUTUP',
        sections: [
          {
            heading: '4.1 Keterpaduan RKT dengan RKAS Dana BOSP Reguler TA 2026',
            paragraphs: [
              'Seluruh kegiatan berbiaya yang tercantum di dalam RKT Tahun Pelajaran 2026/2027 diselaraskan secara langsung dengan pagu indikatif Dana BOSP Reguler sebesar Rp90.000.000 per tahun (100 peserta didik × Rp900.000/siswa/tahun) dalam dua tahap penyaluran. Penyelarasan memperhatikan batas proporsi komponen belanja sesuai petunjuk teknis, yaitu belanja perpustakaan minimal 10%, honorarium sekolah negeri maksimal 20%, dan pemeliharaan sarana prasarana maksimal 20%.',
            ],
          },
          {
            heading: '4.2 Mekanisme Pemantauan Bulanan, Supervisi, dan Mitigasi Kendala',
            bullets: [
              'Pemantauan rutin akhir bulan: pemeriksaan keterlaksanaan jadwal bulanan bersama koordinator perpustakaan, guru kelas, operator sekolah, dan petugas sarpras selama ±30 menit setelah jam mengajar selesai.',
              'Supervisi akademik yang membina: kunjungan kelas satu kali per guru setiap semester diikuti umpan balik santun dan praktis.',
              'Mitigasi kendala lapangan: penyesuaian urutan kegiatan antarbulan jika terjadi keterlambatan pengiriman buku atau cuaca buruk, tercatat rapi pada notulen rapat bulanan.',
            ],
          },
        ],
      },
      {
        id: 'rkt-12',
        label: 'BAB IV (2)',
        pageTitle: '4.3 Evaluasi Akhir Tahun dan Penutup',
        sections: [
          {
            paragraphs: [
              `Pada akhir Semester I (Desember 2026) dan akhir Semester II (Juni 2027), ${ID.schoolName} menyelenggarakan rapat evaluasi bersama seluruh Dewan Guru, tenaga kependidikan, dan pengurus Komite Sekolah untuk meninjau daftar kegiatan yang telah tuntas beserta buktinya, perkembangan literasi dan numerasi peserta didik, serta rekomendasi prioritas untuk RKT Tahun Pelajaran 2027/2028.`,
              `Demikian dokumen Rencana Kerja Tahunan (RKT) ${ID.schoolName} Tahun Pelajaran 2026/2027 ini disusun sebagai komitmen kerja bersama dalam menghadirkan layanan pendidikan dasar yang terarah, terbuka, aman, dan berpihak pada kebutuhan belajar setiap peserta didik di bawah pembinaan Dinas Pendidikan Kabupaten Nusantara.`,
            ],
            signatures: {
              columns: 1,
              items: [{ role: `Kepala ${ID.schoolName},`, placeDate: `${ID.city}, 20 Juli 2026`, showNip: true }],
            },
          },
        ],
      },
    ],
  },

  // =========================================================================
  // KS-03: RKAS Dana BOSP Reguler TA 2026 (Nominal Penuh Rupiah, Landscape Kas)
  // =========================================================================
  {
    templateId: 'ks-rkas-bos',
    code: 'KS-03',
    shortTitle: 'RKAS Dana BOSP',
    fullTitle: 'Rencana Kegiatan dan Anggaran Sekolah (RKAS) Dana BOSP Reguler TA 2026',
    period: 'TA 2026 (Pagu Rp90.000.000)',
    footerLabel: 'RKAS Dana BOSP Reguler TA 2026 — SD Negeri Nusantara',
    hasLandscapePages: true,
    pages: [
      {
        id: 'rkas-1',
        label: 'Cover',
        kind: 'cover',
        coverMeta: {
          docCategory: 'DOKUMEN PERENCANAAN, PENGANGGARAN, DAN PENGENDALIAN MUTU SEKOLAH',
          title: 'RENCANA KEGIATAN DAN ANGGARAN SEKOLAH (RKAS)',
          subtitle: 'DANA BOSP REGULER — TAHUN ANGGARAN 2026',
          period: '1 JANUARI – 31 DESEMBER 2026',
          metaRows: [
            ['Sumber Pendanaan', 'Bantuan Operasional Satuan Pendidikan (BOSP) Reguler'],
            ['Tahun Anggaran', '2026 (1 Januari sampai dengan 31 Desember 2026)'],
            ['Jumlah Peserta Didik', '100 Siswa (Cut-off Dapodik)'],
            ['Satuan Biaya per Siswa', 'Rp900.000 / siswa / tahun'],
            ['Total Pagu Anggaran', 'Rp90.000.000 (Tahap 1: Rp45.000.000 | Tahap 2: Rp45.000.000)'],
            ['Alamat Satuan Pendidikan', ID.addressFull],
          ],
        },
      },
      {
        id: 'rkas-2',
        label: 'Pengesahan',
        pageTitle: 'LEMBAR PENGESAHAN',
        sections: [
          {
            paragraphs: [
              `Dokumen Rencana Kegiatan dan Anggaran Sekolah (RKAS) Dana Bantuan Operasional Satuan Pendidikan (BOSP) Reguler Tahun Anggaran 2026 pada ${ID.schoolName} (NPSN: ${ID.npsn}), Kecamatan Nusantara, Kabupaten Nusantara, ${ID.province}, dengan struktur anggaran sebagai berikut:`,
            ],
            bullets: [
              'Sisa Lebih Pembiayaan Anggaran (SiLPA) TA 2025: Rp0.',
              'Penerimaan Dana BOSP Reguler TA 2026 Tahap 1 (Januari–Juni 2026): Rp45.000.000.',
              'Penerimaan Dana BOSP Reguler TA 2026 Tahap 2 (Juli–Desember 2026): Rp45.000.000.',
              'Total Penerimaan dan Total Rencana Belanja TA 2026: Rp90.000.000 (selisih anggaran Rp0).',
            ],
            signatures: {
              columns: 2,
              items: [
                { roleTop: 'Menyetujui,', role: 'Ketua Komite Sekolah', showNip: false },
                { roleTop: 'Disusun oleh,', role: 'Bendahara BOSP', placeDate: `${ID.city}, 15 Januari 2026`, showNip: true },
                { roleTop: 'Mengetahui,', role: `Kepala ${ID.schoolName}`, showNip: true },
                { roleTop: 'Memverifikasi,', role: 'Kabid Pembinaan SD / Tim Manajemen BOSP', showNip: true },
              ],
            },
          },
          {
            signatures: {
              columns: 1,
              items: [{ roleTop: 'Mengesahkan,', role: 'a.n. Kepala Dinas Pendidikan Kabupaten Nusantara', showNip: true }],
            },
          },
        ],
      },
      {
        id: 'rkas-3',
        label: 'Kata Pengantar',
        pageTitle: 'KATA PENGANTAR',
        sections: [
          {
            paragraphs: [
              `Puji dan syukur kami panjatkan ke hadirat Tuhan Yang Maha Esa atas limpahan rahmat, taufik, dan hidayah-Nya sehingga dokumen Rencana Kegiatan dan Anggaran Sekolah (RKAS) Dana Bantuan Operasional Satuan Pendidikan (BOSP) Reguler Tahun Anggaran 2026 pada ${ID.schoolName} dapat diselesaikan secara utuh, sistematis, dan tepat waktu.`,
              'RKAS bukan sekadar daftar angka atau tabel belanja tahunan, melainkan dokumen arah kebijakan operasional sekolah selama satu tahun penuh. Seluruh komponen kegiatan dan kode rekening belanja telah diselaraskan dengan Permendikdasmen Nomor 8 Tahun 2025 tentang Petunjuk Teknis Pengelolaan Dana BOSP serta struktur penganggaran pada aplikasi ARKAS 4 agar memudahkan verifikasi Dinas Pendidikan, pelaksanaan transaksi nontunai, pelaporan Buku Kas Umum (BKU), dan pemeriksaan akuntabilitas.',
              `Kami menyampaikan penghargaan dan terima kasih kepada Kepala Dinas Pendidikan Kabupaten Nusantara, Kepala Bidang Pembinaan SD beserta Tim Manajemen BOSP Kabupaten, Pengawas Sekolah, Komite Sekolah, dan seluruh warga ${ID.schoolName} atas arahan, pendampingan, serta dukungan yang diberikan.`,
            ],
            signatures: {
              columns: 1,
              items: [{ role: `Kepala ${ID.schoolName},`, placeDate: `${ID.city}, 15 Januari 2026`, showNip: true }],
            },
          },
        ],
      },
      {
        id: 'rkas-4',
        label: 'Daftar Isi',
        pageTitle: 'DAFTAR ISI',
        sections: [
          {
            table: {
              headers: ['Susunan Lengkap Dokumen RKAS TA 2026', 'Halaman'],
              colWidths: ['82%', '18%'],
              centerCols: [1],
              compact: true,
              rows: [
                { cells: ['Halaman Sampul (Cover)', 'Hlm. 1'] },
                { cells: ['Lembar Pengesahan', 'Hlm. 2'] },
                { cells: ['Kata Pengantar', 'Hlm. 3'] },
                { cells: ['Daftar Isi', 'Hlm. 4'] },
                { cells: ['BAB I — Pendahuluan & Dasar Hukum BOSP TA 2026', 'Hlm. 5'], isSection: true },
                { cells: ['BAB II — Profil Satuan Pendidikan & Analisis Kebutuhan Anggaran', 'Hlm. 6'], isSection: true },
                { cells: ['BAB III — Ringkasan APBS & Kertas Kerja RKAS (Format ARKAS 4)', 'Hlm. 7–8'], isSection: true },
                { cells: ['BAB IV — Jadwal Anggaran Kas Bulanan Sem I & II (Landscape, Nominal Penuh)', 'Hlm. 9–10'], isSection: true },
                { cells: ['BAB V — Verifikasi Juknis, Pengendalian Internal & Penutup', 'Hlm. 11'], isSection: true },
                { cells: ['Lampiran — Berita Acara Rapat Penyusunan RKAS TA 2026', 'Hlm. 12'], isSection: true },
              ],
            },
          },
        ],
      },
      {
        id: 'rkas-5',
        label: 'BAB I',
        pageTitle: 'BAB I — PENDAHULUAN',
        sections: [
          {
            heading: '1.1 Latar Belakang dan Urgensi Perencanaan Berbasis Data (PBD)',
            paragraphs: [
              `Berangkat dari kesadaran bahwa efektivitas Dana BOSP ditentukan oleh kualitas perencanaan awal tahun, ${ID.schoolName} menyusun RKAS Tahun Anggaran 2026 dengan menerapkan pendekatan Perencanaan Berbasis Data (PBD) melalui siklus Identifikasi–Refleksi–Benahi. Setiap rincian belanja diawali penelaahan mendalam terhadap indikator capaian Rapor Pendidikan, hasil supervisi akademik, kondisi faktual ruang belajar dan sanitasi, serta rasio buku teks dan bacaan literasi.`,
            ],
          },
          {
            heading: '1.2 Dasar Hukum Pengelolaan Dana BOSP TA 2026',
            numbered: [
              'Undang-Undang Nomor 20 Tahun 2003 tentang Sistem Pendidikan Nasional.',
              'Peraturan Pemerintah Nomor 57 Tahun 2021 tentang Standar Nasional Pendidikan sebagaimana telah diubah dengan Peraturan Pemerintah Nomor 4 Tahun 2022.',
              'Peraturan Menteri Pendidikan Dasar dan Menengah (Permendikdasmen) Nomor 8 Tahun 2025 tentang Petunjuk Teknis Pengelolaan Dana Bantuan Operasional Satuan Pendidikan (BOSP).',
              'Ketentuan pengelolaan keuangan daerah serta standar harga satuan barang dan jasa Pemerintah Kabupaten Nusantara Tahun Anggaran 2026.',
              `Dokumen Profil dan hasil evaluasi Rapor Pendidikan ${ID.schoolName} serta keputusan rapat musyawarah penyusunan RKAS bersama Dewan Guru dan Komite Sekolah tertanggal 15 Januari 2026.`,
            ],
          },
          {
            heading: '1.3 Prinsip Pengelolaan Anggaran',
            bullets: [
              'Fleksibilitas, Efektivitas, Efisiensi, Akuntabilitas, dan Transparansi dalam seluruh siklus perencanaan, penatausahaan, dan pelaporan BKU.',
            ],
          },
        ],
      },
      {
        id: 'rkas-6',
        label: 'BAB II',
        pageTitle: 'BAB II — PROFIL SATUAN PENDIDIKAN & ANALISIS KEBUTUHAN',
        sections: [
          {
            heading: '2.1 Identitas Satuan Pendidikan dan Tim Pengelola BOSP',
            table: {
              headers: ['Uraian Identitas', 'Keterangan'],
              colWidths: ['36%', '64%'],
              compact: true,
              rows: [
                { cells: ['Nama Satuan Pendidikan', ID.schoolName] },
                { cells: ['NPSN / Status / Akreditasi', `${ID.npsn} / ${ID.status} / ${ID.akreditasi}`] },
                { cells: ['Alamat Lengkap', ID.addressFull] },
                { cells: ['Penanggung Jawab (Kepala Sekolah)', 'Nama Kepala Sekolah, S.Pd. (NIP. ................................)'] },
                { cells: ['Bendahara BOSP', 'Nama Bendahara, S.Pd. (NIP. ................................)'] },
                { cells: ['Mitra Pengawasan (Komite Sekolah)', 'Nama Ketua Komite Sekolah'] },
              ],
            },
          },
          {
            heading: '2.2 Dasar Perhitungan Pagu & 2.3 Pemetaan Kebutuhan',
            paragraphs: [
              'Jumlah peserta didik cut-off Dapodik sebanyak 100 siswa × Rp900.000/siswa/tahun menghasilkan pagu Rp90.000.000 (SiLPA TA 2025: Rp0), dicairkan dalam Tahap 1 sebesar Rp45.000.000 (50%) dan Tahap 2 sebesar Rp45.000.000 (50%).',
            ],
            bullets: [
              'Penguatan Literasi dan Perpustakaan: Rp16.500.000 (18,33%).',
              'Pembelajaran, Asesmen, dan Pengembangan Kompetensi Guru: Rp18.000.000 (20,00%).',
              'Operasional Rutin dan Dukungan Layanan Pendidikan: Rp42.000.000 (46,67%).',
              'Pemeliharaan Sarana dan Prasarana Sekolah: Rp13.500.000 (15,00%).',
            ],
          },
        ],
      },
      {
        id: 'rkas-7',
        label: 'BAB III (1)',
        pageTitle: 'BAB III — RINGKASAN APBS & KERTAS KERJA RKAS 2026',
        sections: [
          {
            heading: '3.1 Ringkasan Penerimaan dan Belanja (APBS)',
            table: {
              headers: ['Uraian', 'Tahap 1 (Jan–Jun)', 'Tahap 2 (Jul–Des)', 'Jumlah Setahun'],
              colWidths: ['46%', '18%', '18%', '18%'],
              numericCols: [1, 2, 3],
              compact: true,
              rows: [
                { cells: ['A. PENERIMAAN', '', '', ''], isSection: true },
                { cells: ['SiLPA BOSP Reguler TA 2025', 'Rp0', 'Rp0', 'Rp0'] },
                { cells: ['Salur Dana BOSP Reguler TA 2026', 'Rp45.000.000', 'Rp45.000.000', 'Rp90.000.000'] },
                { cells: ['Total Penerimaan', 'Rp45.000.000', 'Rp45.000.000', 'Rp90.000.000'], isTotal: true },
                { cells: ['B. BELANJA MENURUT JENIS REKENING', '', '', ''], isSection: true },
                { cells: ['Belanja Operasi (Kode 5.1.02)', 'Rp33.000.000', 'Rp32.700.000', 'Rp65.700.000'] },
                { cells: ['Belanja Modal Peralatan & Mesin (Kode 5.2.02)', 'Rp0', 'Rp7.800.000', 'Rp7.800.000'] },
                { cells: ['Belanja Modal Aset Tetap Lainnya (Kode 5.2.05)', 'Rp12.000.000', 'Rp4.500.000', 'Rp16.500.000'] },
                { cells: ['Total Belanja', 'Rp45.000.000', 'Rp45.000.000', 'Rp90.000.000'], isTotal: true },
                { cells: ['Selisih (Penerimaan – Belanja)', 'Rp0', 'Rp0', 'Rp0'], isTotal: true },
              ],
            },
          },
        ],
      },
      {
        id: 'rkas-8',
        label: 'BAB III (2)',
        pageTitle: '3.2 Rincian Kertas Kerja RKAS (Format Input ARKAS 4)',
        sections: [
          {
            table: {
              headers: ['No', 'Kode', 'Uraian Kegiatan & Belanja', 'Volume', 'Harga Satuan', 'Tahap 1', 'Tahap 2', 'Jumlah'],
              colWidths: ['4%', '8%', '28%', '9%', '13%', '12%', '12%', '14%'],
              centerCols: [0, 1, 3],
              numericCols: [4, 5, 6, 7],
              compact: true,
              rows: [
                { cells: ['1', '5.2.05', 'Buku teks utama (perpustakaan)', '120 eks', 'Rp100.000', 'Rp12.000.000', 'Rp0', 'Rp12.000.000'] },
                { cells: ['2', '5.2.05', 'Buku pengayaan & bacaan literasi', '25 eks', 'Rp180.000', 'Rp0', 'Rp4.500.000', 'Rp4.500.000'] },
                { cells: ['3', '5.1.02', 'Penggandaan soal asesmen & evaluasi', '120 pkt', 'Rp50.000', 'Rp3.000.000', 'Rp3.000.000', 'Rp6.000.000'] },
                { cells: ['4', '5.1.02', 'ATK pembelajaran & administrasi kelas', '12 pkt', 'Rp500.000', 'Rp3.000.000', 'Rp3.000.000', 'Rp6.000.000'] },
                { cells: ['5', '5.1.02', 'Langganan listrik sekolah', '12 bln', 'Rp450.000', 'Rp2.700.000', 'Rp2.700.000', 'Rp5.400.000'] },
                { cells: ['6', '5.1.02', 'Langganan internet sekolah', '12 bln', 'Rp400.000', 'Rp2.400.000', 'Rp2.400.000', 'Rp4.800.000'] },
                { cells: ['7', '5.1.02', 'Kegiatan pembelajaran & ekstrakurikuler', '4 keg', 'Rp1.500.000', 'Rp3.000.000', 'Rp3.000.000', 'Rp6.000.000'] },
                { cells: ['8', '5.1.02', 'Pembayaran honor guru/tendik', '12 bln', 'Rp1.500.000', 'Rp9.000.000', 'Rp9.000.000', 'Rp18.000.000'] },
                { cells: ['9', '5.1.02', 'Pengecatan & perbaikan ringan kelas', '8 titik', 'Rp1.200.000', 'Rp6.000.000', 'Rp3.600.000', 'Rp9.600.000'] },
                { cells: ['10', '5.1.02', 'Perbaikan sanitasi & saluran air', '1 pkt', 'Rp3.900.000', 'Rp3.900.000', 'Rp0', 'Rp3.900.000'] },
                { cells: ['11', '5.1.02', 'Pelatihan/workshop kompetensi guru', '3 keg', 'Rp2.000.000', 'Rp0', 'Rp6.000.000', 'Rp6.000.000'] },
                { cells: ['12', '5.2.02', 'Laptop operasional sekolah', '1 unit', 'Rp7.800.000', 'Rp0', 'Rp7.800.000', 'Rp7.800.000'] },
                { cells: ['', '', 'TOTAL BELANJA', '', '', 'Rp45.000.000', 'Rp45.000.000', 'Rp90.000.000'], isTotal: true },
              ],
            },
          },
        ],
      },
      {
        id: 'rkas-9',
        label: 'BAB IV Sem I (L)',
        orientation: 'landscape',
        pageTitle: 'BAB IV — JADWAL ANGGARAN KAS BULANAN (JANUARI–DESEMBER 2026)',
        pageSubtitle: '4.1 Rencana Penarikan Kas Semester I (Januari–Juni 2026 — Nominal Penuh Rupiah)',
        sections: [
          {
            paragraphs: [
              'Distribusi anggaran kas bulanan disusun mengikuti kalender pendidikan agar likuiditas kas sekolah terjaga sepanjang tahun. Seluruh angka disajikan dalam nominal penuh Rupiah (tanpa disingkat) agar mudah dibaca dan diverifikasi.',
            ],
            table: {
              headers: ['No', 'Uraian Kegiatan', 'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jumlah T1'],
              colWidths: ['4%', '24%', '10%', '10%', '10%', '10%', '10%', '10%', '12%'],
              centerCols: [0],
              numericCols: [2, 3, 4, 5, 6, 7, 8],
              compact: true,
              rows: [
                { cells: ['1', 'Buku teks utama', 'Rp0', 'Rp6.000.000', 'Rp6.000.000', 'Rp0', 'Rp0', 'Rp0', 'Rp12.000.000'] },
                { cells: ['2', 'Buku pengayaan & literasi', 'Rp0', 'Rp0', 'Rp0', 'Rp0', 'Rp0', 'Rp0', 'Rp0'] },
                { cells: ['3', 'Penggandaan soal asesmen', 'Rp0', 'Rp0', 'Rp1.500.000', 'Rp0', 'Rp0', 'Rp1.500.000', 'Rp3.000.000'] },
                { cells: ['4', 'ATK pembelajaran & kelas', 'Rp500.000', 'Rp500.000', 'Rp500.000', 'Rp500.000', 'Rp500.000', 'Rp500.000', 'Rp3.000.000'] },
                { cells: ['5', 'Langganan listrik sekolah', 'Rp450.000', 'Rp450.000', 'Rp450.000', 'Rp450.000', 'Rp450.000', 'Rp450.000', 'Rp2.700.000'] },
                { cells: ['6', 'Langganan internet sekolah', 'Rp400.000', 'Rp400.000', 'Rp400.000', 'Rp400.000', 'Rp400.000', 'Rp400.000', 'Rp2.400.000'] },
                { cells: ['7', 'Pembelajaran & ekstrakurikuler', 'Rp0', 'Rp1.500.000', 'Rp0', 'Rp0', 'Rp1.500.000', 'Rp0', 'Rp3.000.000'] },
                { cells: ['8', 'Honor guru/tendik', 'Rp1.500.000', 'Rp1.500.000', 'Rp1.500.000', 'Rp1.500.000', 'Rp1.500.000', 'Rp1.500.000', 'Rp9.000.000'] },
                { cells: ['9', 'Pengecatan & perbaikan kelas', 'Rp0', 'Rp0', 'Rp0', 'Rp0', 'Rp0', 'Rp6.000.000', 'Rp6.000.000'] },
                { cells: ['10', 'Perbaikan sanitasi & saluran air', 'Rp0', 'Rp0', 'Rp0', 'Rp3.900.000', 'Rp0', 'Rp0', 'Rp3.900.000'] },
                { cells: ['11', 'Pelatihan/workshop guru', 'Rp0', 'Rp0', 'Rp0', 'Rp0', 'Rp0', 'Rp0', 'Rp0'] },
                { cells: ['12', 'Laptop operasional sekolah', 'Rp0', 'Rp0', 'Rp0', 'Rp0', 'Rp0', 'Rp0', 'Rp0'] },
                { cells: ['', 'TOTAL TAHAP 1', 'Rp2.850.000', 'Rp10.350.000', 'Rp10.350.000', 'Rp6.750.000', 'Rp4.350.000', 'Rp10.350.000', 'Rp45.000.000'], isTotal: true },
              ],
            },
          },
        ],
      },
      {
        id: 'rkas-10',
        label: 'BAB IV Sem II (L)',
        orientation: 'landscape',
        pageTitle: '4.2 Rencana Penarikan Kas Semester II (Juli–Desember 2026 — Nominal Penuh Rupiah)',
        sections: [
          {
            table: {
              headers: ['No', 'Uraian Kegiatan', 'Jul', 'Agt', 'Sep', 'Okt', 'Nov', 'Des', 'Jumlah T2'],
              colWidths: ['4%', '24%', '10%', '10%', '10%', '10%', '10%', '10%', '12%'],
              centerCols: [0],
              numericCols: [2, 3, 4, 5, 6, 7, 8],
              compact: true,
              rows: [
                { cells: ['1', 'Buku teks utama', 'Rp0', 'Rp0', 'Rp0', 'Rp0', 'Rp0', 'Rp0', 'Rp0'] },
                { cells: ['2', 'Buku pengayaan & literasi', 'Rp4.500.000', 'Rp0', 'Rp0', 'Rp0', 'Rp0', 'Rp0', 'Rp4.500.000'] },
                { cells: ['3', 'Penggandaan soal asesmen', 'Rp0', 'Rp0', 'Rp1.500.000', 'Rp0', 'Rp0', 'Rp1.500.000', 'Rp3.000.000'] },
                { cells: ['4', 'ATK pembelajaran & kelas', 'Rp500.000', 'Rp500.000', 'Rp500.000', 'Rp500.000', 'Rp500.000', 'Rp500.000', 'Rp3.000.000'] },
                { cells: ['5', 'Langganan listrik sekolah', 'Rp450.000', 'Rp450.000', 'Rp450.000', 'Rp450.000', 'Rp450.000', 'Rp450.000', 'Rp2.700.000'] },
                { cells: ['6', 'Langganan internet sekolah', 'Rp400.000', 'Rp400.000', 'Rp400.000', 'Rp400.000', 'Rp400.000', 'Rp400.000', 'Rp2.400.000'] },
                { cells: ['7', 'Pembelajaran & ekstrakurikuler', 'Rp0', 'Rp1.500.000', 'Rp0', 'Rp0', 'Rp1.500.000', 'Rp0', 'Rp3.000.000'] },
                { cells: ['8', 'Honor guru/tendik', 'Rp1.500.000', 'Rp1.500.000', 'Rp1.500.000', 'Rp1.500.000', 'Rp1.500.000', 'Rp1.500.000', 'Rp9.000.000'] },
                { cells: ['9', 'Pengecatan & perbaikan kelas', 'Rp3.600.000', 'Rp0', 'Rp0', 'Rp0', 'Rp0', 'Rp0', 'Rp3.600.000'] },
                { cells: ['10', 'Perbaikan sanitasi & saluran air', 'Rp0', 'Rp0', 'Rp0', 'Rp0', 'Rp0', 'Rp0', 'Rp0'] },
                { cells: ['11', 'Pelatihan/workshop guru', 'Rp2.000.000', 'Rp0', 'Rp0', 'Rp4.000.000', 'Rp0', 'Rp0', 'Rp6.000.000'] },
                { cells: ['12', 'Laptop operasional sekolah', 'Rp0', 'Rp7.800.000', 'Rp0', 'Rp0', 'Rp0', 'Rp0', 'Rp7.800.000'] },
                { cells: ['', 'TOTAL TAHAP 2', 'Rp12.950.000', 'Rp12.150.000', 'Rp4.350.000', 'Rp6.850.000', 'Rp4.350.000', 'Rp4.350.000', 'Rp45.000.000'], isTotal: true },
              ],
            },
          },
        ],
      },
      {
        id: 'rkas-11',
        label: 'BAB V',
        pageTitle: 'BAB V — VERIFIKASI JUKNIS, PENGENDALIAN & PENUTUP',
        sections: [
          {
            heading: '5.1 Uji Kepatuhan Proporsi Belanja Juknis BOSP Reguler 2026',
            table: {
              headers: ['Komponen yang Dibatasi', 'Ketentuan Juknis', 'Nominal RKAS', 'Persentase', 'Status'],
              colWidths: ['32%', '20%', '20%', '14%', '14%'],
              numericCols: [2, 3],
              centerCols: [1, 4],
              compact: true,
              rows: [
                { cells: ['Pengembangan perpustakaan (buku)', 'Minimal 10%', 'Rp16.500.000', '18,33%', 'Memenuhi'] },
                { cells: ['Pembayaran honor (sekolah negeri)', 'Maksimal 20%', 'Rp18.000.000', '20,00%', 'Memenuhi'] },
                { cells: ['Pemeliharaan sarana & prasarana', 'Maksimal 20%', 'Rp13.500.000', '15,00%', 'Memenuhi'] },
              ],
            },
          },
          {
            heading: '5.2 Mekanisme Pengawasan, Pelaporan BKU, dan Pergeseran RKAS',
            numbered: [
              'Kelengkapan Bukti Transaksi: nota/faktur resmi, kuitansi pembayaran, bukti transfer nontunai, bukti potong/setor pajak (PPN/PPh), dokumentasi kegiatan, atau BAST barang/jasa.',
              'Ketertiban Pencatatan dan Tutup Buku: BKU, Buku Pembantu Kas, Bank, dan Pajak di ARKAS 4 paling lambat setiap akhir bulan berjalan.',
              'Monitoring dan Transparansi Publik: pemeriksaan berkala oleh Kepala Sekolah bersama Komite Sekolah serta publikasi ringkasan realisasi pada papan informasi sekolah.',
              'Mekanisme Pergeseran RKAS: hanya dilakukan melalui aplikasi ARKAS 4 setelah dibahas bersama Dewan Guru & Komite Sekolah serta disahkan Dinas Pendidikan Kabupaten Nusantara.',
            ],
          },
          {
            heading: '5.3 Penutup',
            paragraphs: [
              `Dokumen RKAS Dana BOSP Reguler Tahun Anggaran 2026 ini menjadi wujud komitmen nyata ${ID.schoolName} dalam menyelenggarakan tata kelola keuangan pendidikan yang tertib, transparan, akuntabel, dan sepenuhnya berorientasi pada peningkatan kualitas belajar peserta didik di bawah pembinaan Dinas Pendidikan Kabupaten Nusantara.`,
            ],
          },
        ],
      },
      {
        id: 'rkas-12',
        label: 'Lampiran BA',
        showKop: true,
        pageTitle: 'LAMPIRAN — BERITA ACARA RAPAT PENYUSUNAN RKAS TA 2026',
        docNumber: 'Nomor: 421.2 / 004 / SDN-NS / I / 2026',
        sections: [
          {
            paragraphs: [
              `Pada hari ini, Kamis tanggal lima belas bulan Januari tahun dua ribu dua puluh enam (15-01-2026), bertempat di ruang guru ${ID.schoolName}, telah dilaksanakan rapat penyusunan dan pembahasan Rencana Kegiatan dan Anggaran Sekolah (RKAS) Dana BOSP Reguler Tahun Anggaran 2026 yang dihadiri oleh Kepala Sekolah, Bendahara BOSP, Dewan Guru, dan Pengurus Komite Sekolah.`,
              'Hasil kesepakatan rapat menetapkan hal-hal sebagai berikut:',
            ],
            numbered: [
              'Menyetujui pagu anggaran Dana BOSP Reguler Tahun Anggaran 2026 sebesar Rp90.000.000 untuk 100 peserta didik (Tahap 1 Rp45.000.000 dan Tahap 2 Rp45.000.000).',
              'Menyetujui rincian kegiatan, kode rekening belanja (5.1.02, 5.2.02, dan 5.2.05), serta jadwal anggaran kas bulanan Januari–Desember 2026 dengan selisih akhir Rp0.',
              'Menugaskan Bendahara BOSP menginput kertas kerja yang telah disepakati ke dalam aplikasi ARKAS 4 dan mengajukan verifikasi serta pengesahan kepada Dinas Pendidikan Kabupaten Nusantara.',
            ],
            note: 'Demikian Berita Acara ini dibuat dengan sebenarnya untuk dipergunakan sebagai lampiran resmi dokumen RKAS Tahun Anggaran 2026.',
            signatures: {
              columns: 2,
              items: [
                { role: 'Ketua Komite Sekolah', showNip: false },
                { role: `Kepala ${ID.schoolName}`, showNip: true },
              ],
            },
          },
        ],
      },
    ],
  },

  // =========================================================================
  // KS-04: Dokumen 1 KSP / KOM 2026/2027 (12 Halaman)
  // =========================================================================
  {
    templateId: 'ks-kosp',
    code: 'KS-04',
    shortTitle: 'Dokumen 1 KSP/KOM',
    fullTitle: 'Kurikulum Satuan Pendidikan (KSP / KOM) Dokumen 1 TP 2026/2027',
    period: 'TP 2026/2027 (Fase A, B, C)',
    footerLabel: 'Dokumen 1 KSP 2026/2027 — SD Negeri Nusantara',
    pages: [
      {
        id: 'ksp-1',
        label: 'Cover',
        kind: 'cover',
        coverMeta: {
          docCategory: 'DOKUMEN 1 — PERENCANAAN KURIKULUM TINGKAT SATUAN PENDIDIKAN',
          title: 'KURIKULUM SATUAN PENDIDIKAN (KSP / KOM)',
          subtitle: 'Fase A (Kelas I–II), Fase B (Kelas III–IV), dan Fase C (Kelas V–VI)',
          period: 'TAHUN PELAJARAN 2026/2027',
          metaRows: [
            ['Jenis Dokumen', 'Dokumen 1 Kurikulum Satuan Pendidikan (KSP / KOM)'],
            ['Jenjang / Fase', 'Sekolah Dasar (SD) — Fase A, Fase B, dan Fase C'],
            ['Jumlah Peserta Didik', '100 Siswa (6 Rombongan Belajar: Kelas I–VI)'],
            ['Tahun Pelajaran', '2026/2027'],
            ['Acuan Perencanaan', 'RKJM 2026/2027–2029/2030, RKT 2026/2027 & Rapor Pendidikan'],
            ['Alamat Sekolah', ID.addressFull],
          ],
        },
      },
      {
        id: 'ksp-2',
        label: 'Pengesahan',
        pageTitle: 'LEMBAR PENGESAHAN',
        sections: [
          {
            paragraphs: [
              `Dokumen 1 Kurikulum Satuan Pendidikan (KSP / KOM) ${ID.schoolName} (NPSN: ${ID.npsn}), Kecamatan Nusantara, Kabupaten Nusantara, ${ID.province} Tahun Pelajaran 2026/2027 telah dirumuskan, ditelaah, dan disepakati oleh Tim Pengembang Kurikulum bersama seluruh Dewan Guru serta pengurus Komite Sekolah berdasarkan analisis karakteristik satuan pendidikan dan refleksi capaian Rapor Pendidikan.`,
              'Dokumen ini ditetapkan sebagai acuan resmi penyelenggaraan pembelajaran intrakurikuler, kegiatan kokurikuler penguatan karakter dan dimensi profil lulusan, ekstrakurikuler, pembiasaan budaya sekolah, sistem asesmen, serta pendampingan dan pengembangan profesional pendidik sepanjang Tahun Pelajaran 2026/2027.',
            ],
            signatures: {
              columns: 2,
              items: [
                { roleTop: 'Menyetujui,', role: 'Ketua Komite Sekolah', showNip: false },
                { roleTop: 'Disusun oleh,', role: 'Ketua Tim Pengembang Kurikulum', placeDate: `${ID.city}, 20 Juli 2026`, showNip: true },
                { roleTop: 'Menetapkan,', role: `Kepala ${ID.schoolName}`, showNip: true },
                { roleTop: 'Memverifikasi,', role: 'Kabid Pembinaan SD / Pengawas Pembina', showNip: true },
              ],
            },
          },
          {
            signatures: {
              columns: 1,
              items: [{ roleTop: 'Mengesahkan,', role: 'a.n. Kepala Dinas Pendidikan Kabupaten Nusantara', showNip: true }],
            },
          },
        ],
      },
      {
        id: 'ksp-3',
        label: 'Kata Pengantar',
        pageTitle: 'KATA PENGANTAR',
        sections: [
          {
            paragraphs: [
              `Puji syukur ke hadirat Tuhan Yang Maha Esa atas segala rahmat dan karunia-Nya sehingga Dokumen 1 Kurikulum Satuan Pendidikan (KSP / KOM) ${ID.schoolName} Tahun Pelajaran 2026/2027 dapat disusun dan disempurnakan sebagai pedoman kerja akademik bagi seluruh warga sekolah.`,
              'Kurikulum pada tingkat satuan pendidikan dirancang sebagai dokumen hidup yang memandu keputusan belajar sehari-hari, bukan sekadar arsip administratif pada saat visitasi atau supervisi. Penyusunan KSP Tahun Pelajaran 2026/2027 diselaraskan secara konsisten dengan RKJM 2026/2027–2029/2030 dan RKT 2026/2027.',
              `Kami menyampaikan penghargaan dan terima kasih kepada Kepala Dinas Pendidikan Kabupaten Nusantara, Kepala Bidang Pembinaan SD, Pengawas Pembina, pengurus Komite Sekolah, dan seluruh Dewan Guru ${ID.schoolName} atas kontribusi pemikiran dan dedikasinya.`,
            ],
            signatures: {
              columns: 1,
              items: [{ role: `Kepala ${ID.schoolName},`, placeDate: `${ID.city}, 20 Juli 2026`, showNip: true }],
            },
          },
        ],
      },
      {
        id: 'ksp-4',
        label: 'Daftar Isi',
        pageTitle: 'DAFTAR ISI',
        sections: [
          {
            table: {
              headers: ['Struktur Dokumen 1 KSP / KOM TP 2026/2027', 'Halaman'],
              colWidths: ['82%', '18%'],
              centerCols: [1],
              compact: true,
              rows: [
                { cells: ['Halaman Sampul (Cover)', 'Hlm. 1'] },
                { cells: ['Lembar Pengesahan', 'Hlm. 2'] },
                { cells: ['Kata Pengantar', 'Hlm. 3'] },
                { cells: ['Daftar Isi', 'Hlm. 4'] },
                { cells: ['BAB I — Analisis Karakteristik Satuan Pendidikan', 'Hlm. 5–6'], isSection: true },
                { cells: ['BAB II — Visi, Misi, dan Tujuan Satuan Pendidikan', 'Hlm. 7–8'], isSection: true },
                { cells: ['BAB III — Pengorganisasian Pembelajaran & Struktur JP', 'Hlm. 9–10'], isSection: true },
                { cells: ['BAB IV — Perencanaan Pembelajaran, Evaluasi & Pendampingan', 'Hlm. 11–12'], isSection: true },
              ],
            },
          },
        ],
      },
      {
        id: 'ksp-5',
        label: 'BAB I (1)',
        pageTitle: 'BAB I — ANALISIS KARAKTERISTIK SATUAN PENDIDIKAN',
        sections: [
          {
            heading: '1.1 Profil Peserta Didik, Tahapan Fase, dan Konteks Sosial Budaya',
            paragraphs: [
              `${ID.schoolName} menyelenggarakan layanan pendidikan dasar bagi 100 peserta didik pada enam rombongan belajar (kelas I–VI) yang dikelompokkan dalam Fase A (kelas I–II), Fase B (kelas III–IV), dan Fase C (kelas V–VI). Secara sosial ekonomi, mayoritas orang tua peserta didik di wilayah Kecamatan Nusantara, Kabupaten Nusantara bermata pencaharian pada sektor pertanian, perdagangan skala kecil, dan jasa harian.`,
            ],
          },
          {
            heading: '1.2 Kapasitas Pendidik, Tenaga Kependidikan, dan Daya Dukung Sarana',
            paragraphs: [
              'Tim pendidik dan tenaga kependidikan terdiri atas guru kelas I–VI, guru Pendidikan Agama, guru PJOK, Kepala Sekolah, serta tenaga administrasi/operator sekolah. Sebanyak 90% pendidik berkualifikasi S1, 60% bersertifikat pendidik, dan pemanfaatan media pembelajaran digital di kelas berada pada kisaran 70%.',
            ],
          },
        ],
      },
      {
        id: 'ksp-6',
        label: 'BAB I (2)',
        pageTitle: '1.3 Refleksi Data Rapor Pendidikan dan Arah Kebijakan Kurikulum',
        sections: [
          {
            paragraphs: [
              'Dua indikator hasil belajar prioritas adalah kemampuan literasi (72%) dan kemampuan numerasi (65%), sedangkan indikator karakter dan iklim keamanan sekolah berada pada kategori baik. Atas dasar tersebut, ditetapkan tiga arah kebijakan kurikulum:',
            ],
            numbered: [
              'Kebijakan penguatan literasi lintas mata pelajaran melalui pembiasaan membaca terpandu 15 menit setiap pagi sebelum pelajaran pertama.',
              'Kebijakan penguatan numerasi berbasis penalaran melalui benda konkret, sketsa visual, soal cerita kontekstual, dan klinik numerasi kelas IV–VI.',
              'Kebijakan perlindungan iklim belajar aman dan inklusif melalui kesepakatan kelas berbahasa positif dan kinerja aktif TPPK sekolah.',
            ],
          },
        ],
      },
      {
        id: 'ksp-7',
        label: 'BAB II (1)',
        pageTitle: 'BAB II — VISI, MISI, DAN TUJUAN SATUAN PENDIDIKAN',
        sections: [
          {
            heading: '2.1 Rumusan Visi & 2.2 Misi Satuan Pendidikan',
            paragraphs: [
              `Visi ${ID.schoolName} periode 2026–2030 adalah: "Terwujudnya peserta didik yang beriman, berakhlak mulia, cakap literasi dan numerasi, bernalar kritis, serta tumbuh di lingkungan belajar yang aman, bersih, dan inklusif."`,
            ],
            numbered: [
              'Menyelenggarakan pembelajaran aktif, mendalam, dan terdiferensiasi pada Fase A, Fase B, dan Fase C.',
              'Membangun ekosistem literasi dan numerasi terstruktur dengan pojok baca aktif di enam rombongan belajar.',
              'Mengembangkan profesionalisme pendidik secara berkelanjutan melalui komunitas belajar internal dan workshop.',
              'Mewujudkan tata kelola sekolah yang transparan, sehat, dan ramah anak bersama Komite Sekolah dan TPPK.',
            ],
          },
        ],
      },
      {
        id: 'ksp-8',
        label: 'BAB II (2)',
        pageTitle: '2.3 Tujuan Bertahap & Delapan Dimensi Profil Lulusan',
        sections: [
          {
            paragraphs: [
              'Pada jangka pendek (akhir TP 2026/2027), seluruh kelas memiliki pojok baca aktif, seluruh siswa kelas IV–VI mengikuti pemetaan awal dan klinik numerasi, serta komunitas belajar berjalan minimal empat kali setahun ditambah tiga workshop. Pada jangka menengah (akhir TP 2029/2030), proporsi siswa tuntas literasi dan numerasi masing-masing melampaui 85%.',
              'Keseluruhan tujuan mengintegrasikan delapan dimensi profil lulusan pendidikan dasar: keimanan dan ketakwaan kepada Tuhan Yang Maha Esa, kewargaan, penalaran kritis, kreativitas, kolaborasi, kemandirian, kesehatan, serta komunikasi.',
            ],
          },
        ],
      },
      {
        id: 'ksp-9',
        label: 'BAB III (1)',
        pageTitle: 'BAB III — PENGORGANISASIAN PEMBELAJARAN',
        sections: [
          {
            heading: '3.1 Struktur Muatan Intrakurikuler Fase A, Fase B, dan Fase C',
            paragraphs: [
              `Durasi 1 jam pelajaran (JP) adalah 35 menit. Berikut alokasi struktur muatan intrakurikuler di ${ID.schoolName}:`,
            ],
            table: {
              headers: ['Mata Pelajaran', 'Fase A', 'Fase B', 'Fase C', 'Penekanan di SD Negeri Nusantara'],
              colWidths: ['28%', '10%', '10%', '10%', '42%'],
              centerCols: [1, 2, 3],
              compact: true,
              rows: [
                { cells: ['Pendidikan Agama & Budi Pekerti', '3 JP', '3 JP', '3 JP', 'Pembiasaan ibadah, kejujuran, & akhlak harian'] },
                { cells: ['Pendidikan Pancasila', '4 JP', '4 JP', '4 JP', 'Aturan kelas, musyawarah, & hidup rukun'] },
                { cells: ['Bahasa Indonesia', '6–7 JP', '6 JP', '6 JP', 'Membaca pemahaman, menyimak, & menulis terarah'] },
                { cells: ['Matematika', '4–5 JP', '5 JP', '5 JP', 'Konsep bilangan, pengukuran, & soal cerita nyata'] },
                { cells: ['IPAS (Mulai Kelas III / Fase B)', '—', '5 JP', '5 JP', 'Pengamatan alam sekitar & kehidupan masyarakat'] },
                { cells: ['PJOK', '3 JP', '3 JP', '3 JP', 'Kebugaran jasmani, permainan sehat, & sportivitas'] },
                { cells: ['Seni dan Budaya (Pilihan Sekolah)', '3 JP', '3 JP', '3 JP', 'Seni rupa & seni musik sederhana ramah anak'] },
                { cells: ['Muatan Lokal / Bahasa Daerah', '2 JP', '2 JP', '2 JP', 'Kearifan lokal & tata krama masyarakat setempat'] },
              ],
            },
          },
        ],
      },
      {
        id: 'ksp-10',
        label: 'BAB III (2)',
        pageTitle: '3.2 Kokurikuler, Ekstrakurikuler & 3.3 Kalender Minggu Efektif',
        sections: [
          {
            numbered: [
              'Ekstrakurikuler wajib — Kepramukaan (kelas III–VI) dilaksanakan terjadwal setiap minggu.',
              'Ekstrakurikuler pilihan — Olahraga permainan serta seni tari dan suara daerah.',
              'Pembiasaan budaya sekolah harian dan mingguan: penyambutan pagi, membaca 15 menit, senam kebugaran akhir pekan, kerja bakti, dan doa bersama.',
            ],
          },
          {
            table: {
              headers: ['Semester', 'Rentang Bulan', 'Minggu Efektif', 'Agenda Kurikulum Utama'],
              colWidths: ['20%', '22%', '18%', '40%'],
              centerCols: [2],
              compact: true,
              rows: [
                { cells: ['Semester I (Ganjil)', 'Juli – Desember 2026', '18 – 20 minggu', 'MPLS awal tahun, asesmen diagnostik, kokurikuler tema 1, & rapor Semester I'] },
                { cells: ['Semester II (Genap)', 'Januari – Juni 2027', '17 – 19 minggu', 'Klinik numerasi lanjutan, kokurikuler tema 2, evaluasi akhir, & rapor kenaikan kelas'] },
              ],
            },
            note: 'Seluruh agenda pemeliharaan fisik ruang kelas, pengecatan ringan, dan perbaikan sarana yang berpotensi menimbulkan kebisingan atau debu ditempatkan pada masa jeda libur antarsemester.',
          },
        ],
      },
      {
        id: 'ksp-11',
        label: 'BAB IV (1)',
        pageTitle: 'BAB IV — PERENCANAAN PEMBELAJARAN, EVALUASI & PENDAMPINGAN',
        sections: [
          {
            heading: '4.1 Perencanaan Pembelajaran Mendalam dan Siklus Asesmen Kelas',
            numbered: [
              'Asesmen awal (diagnostik) pada awal semester untuk memetakan kesiapan membaca dan berhitung tanpa memberi label negatif.',
              'Asesmen formatif selama proses belajar melalui tanya jawab lisan, lembar pengamatan guru, dan latihan singkat 2–3 soal.',
              'Asesmen sumatif akhir lingkup materi dan akhir semester untuk verifikasi ketercapaian tujuan pembelajaran dan deskripsi rapor.',
            ],
          },
          {
            heading: '4.2 Mekanisme Evaluasi Kurikulum Jangka Pendek dan Jangka Panjang',
            numbered: [
              'Evaluasi jangka pendek (per semester): rapat reflektif Dewan Guru setiap Desember 2026 dan Juni 2027.',
              'Evaluasi jangka panjang (tahunan & 4 tahunan): peninjauan bersama Kepala Sekolah, Dewan Guru, Komite Sekolah, dan Pengawas Pembina.',
            ],
          },
        ],
      },
      {
        id: 'ksp-12',
        label: 'BAB IV (2)',
        pageTitle: '4.3 Pendampingan Profesional Guru, Kemitraan Orang Tua & Penutup',
        sections: [
          {
            paragraphs: [
              'Kepala Sekolah melaksanakan supervisi akademik yang bersifat membina minimal satu kali bagi setiap guru pada tiap semester. Penguatan ditopang oleh komunitas belajar internal yang bertemu minimal empat kali setahun serta tiga kegiatan workshop peningkatan kompetensi guru sesuai RKT Tahun Pelajaran 2026/2027.',
              `Demikian Dokumen 1 Kurikulum Satuan Pendidikan (KSP / KOM) ${ID.schoolName} Tahun Pelajaran 2026/2027 ini ditetapkan sebagai pedoman penyelenggaraan layanan pendidikan di satuan pendidikan dengan pembinaan Dinas Pendidikan Kabupaten Nusantara.`,
            ],
          },
        ],
      },
    ],
  },

  // =========================================================================
  // KS-05: SK Pembagian Tugas Guru & Struktur Organisasi (5 Halaman)
  // =========================================================================
  {
    templateId: 'ks-sk-struktur',
    code: 'KS-05',
    shortTitle: 'SK Tugas & Struktur',
    fullTitle: 'SK Pembagian Tugas Guru & Struktur Organisasi TP 2026/2027',
    period: 'Nomor: 421.2/014/SDN-NS/VII/2026',
    footerLabel: 'SK Pembagian Tugas & Struktur Organisasi 2026/2027 — SD Negeri Nusantara',
    pages: [
      {
        id: 'sk-1',
        label: 'Cover',
        kind: 'cover',
        coverMeta: {
          docCategory: 'DOKUMEN TATA KELOLA & PENUGASAN PENDIDIK DAN TENAGA KEPENDIDIKAN',
          title: 'SK PEMBAGIAN TUGAS GURU & STRUKTUR ORGANISASI',
          subtitle: 'Nomor: 421.2/014/SDN-NS/VII/2026',
          period: 'TAHUN PELAJARAN 2026/2027',
          metaRows: [
            ['Jenis Dokumen', 'Keputusan Kepala Sekolah & Lampiran Penugasan'],
            ['Jumlah Rombel / Siswa', '6 Rombongan Belajar (Kelas I–VI) / 100 Peserta Didik'],
            ['Jumlah PTK', '10 Orang (1 Kepala Sekolah, 6 Guru Kelas, 2 Guru Mapel, 1 Operator/TU)'],
            ['Acuan Perencanaan', 'KSP / KOM, RKT Tahun Pelajaran 2026/2027 & Dapodik'],
            ['Alamat Sekolah', ID.addressFull],
          ],
        },
      },
      {
        id: 'sk-2',
        label: 'Naskah SK',
        showKop: true,
        pageTitle: `KEPUTUSAN KEPALA ${ID.schoolNameUpper}`,
        docNumber: 'Nomor: 421.2/014/SDN-NS/VII/2026',
        pageSubtitle: 'TENTANG PEMBAGIAN TUGAS PENDIDIK DAN TENAGA KEPENDIDIKAN DALAM KEGIATAN INTRAKURIKULER, KOKURIKULER, EKSTRAKURIKULER, DAN TUGAS TAMBAHAN SERTA STRUKTUR ORGANISASI TAHUN PELAJARAN 2026/2027',
        sections: [
          {
            heading: 'Menimbang:',
            bullets: [
              `a. bahwa untuk menjamin kelancaran, pemerataan beban kerja, dan akuntabilitas penyelenggaraan pembelajaran pada Tahun Pelajaran 2026/2027 di ${ID.schoolName}, perlu ditetapkan pembagian tugas pendidik dan tenaga kependidikan secara tertulis;`,
              'b. bahwa agar koordinasi pelaksanaan program pada KSP/KOM dan RKT Tahun Pelajaran 2026/2027 berjalan tertib, perlu ditetapkan struktur organisasi satuan pendidikan beserta uraian tugas pokok masing-masing jabatan.',
            ],
          },
          {
            heading: 'Mengingat:',
            numbered: [
              'Undang-Undang Nomor 20 Tahun 2003 tentang Sistem Pendidikan Nasional;',
              'Undang-Undang Nomor 14 Tahun 2005 tentang Guru dan Dosen;',
              'Peraturan Pemerintah Nomor 57 Tahun 2021 tentang Standar Nasional Pendidikan beserta perubahannya;',
              'Ketentuan kurikulum nasional pendidikan dasar dan pemenuhan beban kerja guru pada Kementerian Pendidikan Dasar dan Menengah Tahun 2026;',
              `Hasil rapat dewan guru ${ID.schoolName} tanggal 13 Juli 2026.`,
            ],
          },
          {
            heading: 'MEMUTUSKAN:',
            table: {
              headers: ['Diktum', 'Ketentuan Keputusan'],
              colWidths: ['16%', '84%'],
              compact: true,
              rows: [
                { cells: ['KESATU', `Menetapkan pembagian tugas mengajar intrakurikuler, pendampingan kokurikuler, pembinaan ekstrakurikuler, dan tugas tambahan pendidik serta tenaga kependidikan ${ID.schoolName} Tahun Pelajaran 2026/2027 sebagaimana tercantum pada Lampiran I keputusan ini.`] },
                { cells: ['KEDUA', `Menetapkan bagan dan susunan Struktur Organisasi ${ID.schoolName} Tahun Pelajaran 2026/2027 sebagaimana tercantum pada Lampiran II keputusan ini.`] },
                { cells: ['KETIGA', 'Menetapkan uraian tugas pokok dan tanggung jawab setiap unsur organisasi sekolah sebagaimana tercantum pada Lampiran III keputusan ini sebagai pedoman kerja dan dasar evaluasi kinerja semesteran.'] },
                { cells: ['KEEMPAT', 'Segala biaya yang timbul akibat pelaksanaan keputusan ini dibebankan pada anggaran sekolah yang sah sesuai RKAS Tahun Anggaran berjalan.'] },
                { cells: ['KELIMA', 'Keputusan ini berlaku sejak tanggal ditetapkan dan apabila di kemudian hari terdapat kekeliruan atau perubahan mutasi PTK akan diperbaiki sebagaimana mestinya.'] },
              ],
            },
            signatures: {
              columns: 1,
              items: [{ roleTop: `Ditetapkan di: ${ID.city}`, role: `Kepala ${ID.schoolName},`, placeDate: 'Pada tanggal: 15 Juli 2026', showNip: true }],
            },
          },
        ],
      },
      {
        id: 'sk-3',
        label: 'Lampiran I',
        pageTitle: 'LAMPIRAN I — PEMBAGIAN TUGAS GURU & PTK TAHUN PELAJARAN 2026/2027',
        docNumber: 'Lampiran Nomor: 421.2/014/SDN-NS/VII/2026 | Tanggal: 15 Juli 2026',
        sections: [
          {
            table: {
              headers: ['No', 'Nama / NIP', 'Status / Gol.', 'Tugas Utama / Rombel', 'JP Inti', 'Tugas Tambahan & Kokurikuler', 'Total'],
              colWidths: ['4%', '23%', '13%', '17%', '7%', '26%', '10%'],
              centerCols: [0, 4, 6],
              compact: true,
              rows: [
                { cells: ['1', 'Kepala Sekolah (Contoh)\nNIP. 197405XX XXXXXX X XXX', 'PNS / Pembina (IV/a)', 'Manajerial, Supervisi & Kewirausahaan', '—', 'Penanggung Jawab Utama, Ketua TPPK & Kombel', '24 JP (ek.)'] },
                { cells: ['2', 'Guru Kelas I (Contoh)\nNIP. 198304XX XXXXXX X XXX', 'PNS / Penata Tk. I (III/d)', 'Guru Kelas I (Fase A)', '24 JP', 'Koordinator Pojok Baca Fase A & Literasi Pagi', '24 JP'] },
                { cells: ['3', 'Guru Kelas II (Contoh)\nNIP. 198607XX XXXXXX X XXX', 'PNS / Penata (III/c)', 'Guru Kelas II (Fase A)', '24 JP', 'Sekretaris Tim Pengembang Kurikulum', '24 JP'] },
                { cells: ['4', 'Guru Kelas III (Contoh)\nNIP. 198811XX XXXXXX X XXX', 'PNS / Penata Muda Tk. I (III/b)', 'Guru Kelas III (Fase B)', '24 JP', 'Koordinator Perpustakaan & Rotasi Buku', '24 JP'] },
                { cells: ['5', 'Guru Kelas IV (Contoh)\nNIP. 199002XX XXXXXX X XXX', 'PPPK / Ahli Pertama (IX)', 'Guru Kelas IV (Fase B)', '24 JP', 'Bendahara BOSP & Tim Klinik Numerasi', '24 JP'] },
                { cells: ['6', 'Guru Kelas V (Contoh)\nNIP. 199109XX XXXXXX X XXX', 'PPPK / Ahli Pertama (IX)', 'Guru Kelas V (Fase C)', '24 JP', 'Ketua Tim Pengembang Sekolah / Kurikulum', '24 JP'] },
                { cells: ['7', 'Guru Kelas VI (Contoh)\nNIP. 198103XX XXXXXX X XXX', 'PNS / Penata Tk. I (III/d)', 'Guru Kelas VI (Fase C)', '24 JP', 'Koordinator Klinik Numerasi & Ujian Akhir', '24 JP'] },
                { cells: ['8', 'Guru PAI & Budi Pekerti\nNIP. 198706XX XXXXXX X XXX', 'PNS / Penata (III/c)', 'PAI Kelas I–VI (6 rombel × 3 JP)', '18 JP', 'Pembina Pembiasaan Ibadah & Karakter (+6 JP)', '24 JP'] },
                { cells: ['9', 'Guru PJOK\nNIP. 199301XX XXXXXX X XXX', 'PPPK / Ahli Pertama (IX)', 'PJOK Kelas I–VI (6 rombel × 3 JP)', '18 JP', 'Pembina Pramuka & Olahraga Permainan (+6 JP)', '24 JP'] },
                { cells: ['10', 'Tenaga Administrasi / Operator\nNIP. —', 'Honorer Sekolah', 'Layanan TU & Operator Dapodik/ARKAS', '—', 'Pengelola Inventaris Aset & Surat-Menyurat', 'Sesuai SK'] },
              ],
            },
            note: `Catatan: Muatan Seni dan Budaya serta Muatan Lokal/Bahasa Daerah pada setiap kelas diampu oleh guru kelas masing-masing sesuai struktur KSP ${ID.schoolName}.`,
          },
        ],
      },
      {
        id: 'sk-4',
        label: 'Lampiran II',
        pageTitle: `LAMPIRAN II — BAGAN STRUKTUR ORGANISASI ${ID.schoolNameUpper}`,
        sections: [
          {
            paragraphs: [
              'Struktur organisasi berikut menggambarkan garis komando manajerial (garis vertikal) dan garis koordinasi kemitraan bersama Komite Sekolah serta tim kerja internal sekolah pada Tahun Pelajaran 2026/2027:',
            ],
            orgChart: {
              note: 'Bagan disusun sesuai standar sekolah dasar negeri (6 rombongan belajar, tanpa Wakasek).',
            },
          },
        ],
      },
      {
        id: 'sk-5',
        label: 'Lampiran III',
        pageTitle: 'LAMPIRAN III — URAIAN TUGAS POKOK & TANGGUNG JAWAB',
        sections: [
          {
            table: {
              headers: ['Jabatan / Unsur', 'Uraian Tugas Pokok & Tanggung Jawab Utama'],
              colWidths: ['28%', '72%'],
              compact: true,
              rows: [
                { cells: ['Kepala Sekolah', 'Memimpin penyusunan dan pelaksanaan KSP/KOM, RKJM, RKT, serta RKAS; melaksanakan supervisi akademik yang membina minimal satu kali per guru tiap semester; membina komunitas belajar internal; serta mempertanggungjawabkan mutu layanan dan tata kelola sekolah.'] },
                { cells: ['Guru Kelas (Kelas I–VI)', 'Menyusun perangkat ajar dan melaksanakan pembelajaran mendalam sesuai fase; memfasilitasi membaca terpandu 15 menit setiap pagi dan merawat pojok baca kelas; melaksanakan asesmen awal, formatif, dan sumatif; serta menjalin komunikasi santun dengan orang tua siswa.'] },
                { cells: ['Guru PAI & PJOK', 'Mengampu pembelajaran Pendidikan Agama dan Budi Pekerti atau PJOK pada kelas I–VI (masing-masing 18 JP); membina pembiasaan ibadah, akhlak harian, senam kebugaran, olahraga permainan, dan kepramukaan sebagai pemenuhan beban kerja.'] },
                { cells: ['Bendahara BOSP', 'Membantu kepala sekolah menyusun kertas kerja RKAS di ARKAS 4 sesuai batas proporsi juknis; menatausahakan penerimaan dan pengeluaran pada Buku Kas Umum (BKU); serta mengarsipkan seluruh bukti transaksi secara lengkap dan tepat waktu.'] },
                { cells: ['Operator / Tata Usaha', 'Memutakhirkan data peserta didik, rombongan belajar, dan PTK pada Dapodik secara berkala; membantu teknis pelaporan ARKAS 4; mengelola surat masuk/keluar; serta mencatat penambahan dan kondisi barang pada buku inventaris sekolah.'] },
                { cells: ['Koordinator Perpustakaan & TPPK', 'Mengatur jadwal rotasi buku pengayaan ke enam pojok baca kelas setiap bulan; serta menjalankan pencegahan perundungan, kesepakatan kelas ramah anak, dan penanganan awal aduan peserta didik bersama kepala sekolah dan orang tua.'] },
              ],
            },
            signatures: {
              columns: 1,
              items: [{ role: `Kepala ${ID.schoolName},`, placeDate: `${ID.city}, 15 Juli 2026`, showNip: true }],
            },
          },
        ],
      },
    ],
  },

  // =========================================================================
  // KS-06: Rekapitulasi Kehadiran Guru & Mutasi Siswa (FIXED: 98,6% & Netral!)
  // =========================================================================
  {
    templateId: 'ks-kehadiran-mutasi',
    code: 'KS-06',
    shortTitle: 'Kehadiran & Mutasi',
    fullTitle: 'Rekapitulasi Kehadiran Guru & Mutasi Peserta Didik Sem I 2026/2027',
    period: 'Semester I (Jul–Des 2026)',
    footerLabel: 'Rekap Kehadiran Guru & Mutasi Siswa Sem. I 2026/2027 — SD Negeri Nusantara',
    pages: [
      {
        id: 'km-1',
        label: 'Cover',
        kind: 'cover',
        coverMeta: {
          docCategory: 'DOKUMEN ADMINISTRASI KEPEGAWAIAN & KESISWAAN SEMESTER I',
          title: 'REKAPITULASI KEHADIRAN GURU & MUTASI PESERTA DIDIK',
          subtitle: 'TAHUN PELAJARAN 2026/2027',
          period: 'SEMESTER I (JULI – DESEMBER 2026)',
          metaRows: [
            ['Periode Laporan', 'Semester I — Juli sampai dengan Desember 2026 (126 Hari Kerja Efektif)'],
            ['Jumlah PTK Tercatat', '10 Orang (1 Kepala Sekolah, 6 Guru Kelas, 2 Guru Mapel, 1 Operator/TU)'],
            ['Jumlah Siswa Awal / Akhir', '100 Siswa (Awal Juli 2026) → 100 Siswa (Akhir Desember 2026)'],
            ['Rincian Mutasi Semester I', 'Masuk: 2 Siswa | Keluar: 2 Siswa | Putus Sekolah: 0 Siswa'],
            ['Alamat Sekolah', ID.addressFull],
          ],
        },
      },
      {
        id: 'km-2',
        label: 'Pengantar & Pengesahan',
        showKop: true,
        pageTitle: 'PENGANTAR LAPORAN & LEMBAR PENGESAHAN',
        sections: [
          {
            paragraphs: [
              `Laporan Rekapitulasi Kehadiran Guru dan Tenaga Kependidikan (PTK) serta Mutasi Peserta Didik Semester I (Juli sampai dengan Desember 2026) ini disusun sebagai bentuk pertanggungjawaban administrasi bulanan dan semesteran ${ID.schoolName}, Kecamatan Nusantara, Kabupaten Nusantara. Data pada dokumen ini dihimpun dari daftar hadir harian PTK, surat izin dan surat tugas kedinasan, buku induk peserta didik, buku klaper, serta sinkronisasi data Dapodik semester berjalan.`,
              'Selama 126 hari kerja efektif pada Semester I Tahun Pelajaran 2026/2027, rata-rata tingkat kehadiran PTK mencapai 98,6% (termasuk penugasan dinas/pelatihan sebagai kehadiran resmi), dan seluruh jam belajar peserta didik tetap terlayani melalui mekanisme guru pengganti internal apabila terdapat pendidik yang sakit, izin, atau mengikuti kegiatan dinas. Pada aspek kesiswaan, tercatat 2 siswa mutasi masuk dan 2 siswa mutasi keluar karena perpindahan domisili orang tua sehingga jumlah akhir peserta didik tetap 100 siswa.',
            ],
            signatures: {
              columns: 2,
              items: [
                { roleTop: 'Disusun oleh,', role: 'Operator Sekolah / Tata Usaha', showNip: false },
                { roleTop: `${ID.city}, 21 Desember 2026`, role: `Kepala ${ID.schoolName}`, showNip: true },
                { roleTop: 'Diketahui,', role: 'Ketua Komite Sekolah', showNip: false },
                { roleTop: 'Diterima / Diverifikasi,', role: 'Pengawas Pembina Dinas Pendidikan', showNip: true },
              ],
            },
          },
        ],
      },
      {
        id: 'km-3',
        label: 'Bagian I (PTK)',
        pageTitle: 'BAGIAN I — REKAPITULASI KEHADIRAN GURU & PTK (SEMESTER I 2026/2027)',
        sections: [
          {
            paragraphs: [
              'Periode: Juli – Desember 2026 | Total Hari Kerja Efektif (HKE): 126 hari (Jul: 16, Agt: 21, Sep: 22, Okt: 22, Nov: 21, Des: 24). Kolom DL mencatat dinas luar/workshop/pelatihan resmi yang tetap dihitung sebagai pelaksanaan tugas kedinasan.',
            ],
            table: {
              headers: ['No', 'Nama / NIP', 'Jabatan', 'HKE', 'Hadir', 'DL', 'S', 'I', 'TK', '% Tugas'],
              colWidths: ['4%', '28%', '14%', '7%', '8%', '7%', '6%', '6%', '6%', '14%'],
              centerCols: [0, 3, 4, 5, 6, 7, 8, 9],
              compact: true,
              rows: [
                { cells: ['1', 'Kepala Sekolah (Contoh)\nNIP. 197405XX XXXXXX X XXX', 'Kepsek', '126', '120', '6', '0', '0', '0', '100,0%'] },
                { cells: ['2', 'Guru Kelas I (Contoh)\nNIP. 198304XX XXXXXX X XXX', 'Guru Kls I', '126', '123', '1', '2', '0', '0', '98,4%'] },
                { cells: ['3', 'Guru Kelas II (Contoh)\nNIP. 198607XX XXXXXX X XXX', 'Guru Kls II', '126', '124', '1', '0', '1', '0', '99,2%'] },
                { cells: ['4', 'Guru Kelas III (Contoh)\nNIP. 198811XX XXXXXX X XXX', 'Guru Kls III', '126', '121', '2', '2', '1', '0', '97,6%'] },
                { cells: ['5', 'Guru Kelas IV (Contoh)\nNIP. 199002XX XXXXXX X XXX', 'Guru Kls IV', '126', '120', '4', '1', '1', '0', '98,4%'] },
                { cells: ['6', 'Guru Kelas V (Contoh)\nNIP. 199109XX XXXXXX X XXX', 'Guru Kls V', '126', '121', '3', '1', '1', '0', '98,4%'] },
                { cells: ['7', 'Guru Kelas VI (Contoh)\nNIP. 198103XX XXXXXX X XXX', 'Guru Kls VI', '126', '122', '2', '2', '0', '0', '98,4%'] },
                { cells: ['8', 'Guru PAI & Budi Pekerti\nNIP. 198706XX XXXXXX X XXX', 'Guru PAI', '126', '123', '1', '1', '1', '0', '98,4%'] },
                { cells: ['9', 'Guru PJOK\nNIP. 199301XX XXXXXX X XXX', 'Guru PJOK', '126', '122', '2', '1', '1', '0', '98,4%'] },
                { cells: ['10', 'Tenaga Administrasi / Operator\nNIP. —', 'Operator/TU', '126', '123', '1', '1', '1', '0', '98,4%'] },
                { cells: ['', 'JUMLAH TOTAL SEMESTER I', '', '1.260', '1.219', '23', '11', '7', '0', '98,6%'], isTotal: true },
              ],
            },
            note: 'Keterangan: HKE = Hari Kerja Efektif; Hadir = hadir fisik di sekolah; DL = dinas luar/rapat koordinasi/workshop resmi; S = sakit (dilampiri surat keterangan); I = izin keperluan keluarga resmi; TK = tanpa keterangan (0 hari). Rumus % Tugas = (Hadir + DL) / HKE × 100% = (1.219 + 23) / 1.260 × 100% = 98,6%.',
          },
          {
            heading: 'Catatan Pengelolaan Kehadiran & Penggantian Kelas',
            paragraphs: [
              'Keterangan singkatan: HKE = Hari Kerja Efektif; Hadir = hadir fisik di sekolah; DL = dinas luar/rapat koordinasi/workshop resmi; S = sakit (dilampiri surat keterangan); I = izin keperluan keluarga resmi; TK = tanpa keterangan (0 hari). Setiap ketidakhadiran guru kelas ditangani melalui jadwal piket pendampingan lintas kelas serta lembar latihan literasi dan numerasi yang telah disiapkan sebelumnya sehingga tidak ada rombongan belajar yang ditinggalkan tanpa pengawasan.',
            ],
          },
        ],
      },
      {
        id: 'km-4',
        label: 'Bagian II (Mutasi)',
        pageTitle: 'BAGIAN II — REKAPITULASI JUMLAH & MUTASI SISWA PER ROMBEL',
        sections: [
          {
            table: {
              headers: ['Kelas / Fase', 'Awal L', 'Awal P', 'Awal Jml', 'Msk L', 'Msk P', 'Klr L', 'Klr P', 'Akhir L', 'Akhir P', 'Akhir Jml'],
              colWidths: ['16%', '8%', '8%', '9%', '8%', '8%', '8%', '8%', '9%', '9%', '9%'],
              centerCols: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
              compact: true,
              rows: [
                { cells: ['I (Fase A)', '8', '8', '16', '0', '0', '0', '0', '8', '8', '16'] },
                { cells: ['II (Fase A)', '9', '8', '17', '1', '0', '0', '0', '10', '8', '18'] },
                { cells: ['III (Fase B)', '8', '9', '17', '0', '0', '0', '1', '8', '8', '16'] },
                { cells: ['IV (Fase B)', '9', '8', '17', '0', '0', '1', '0', '8', '8', '16'] },
                { cells: ['V (Fase C)', '8', '9', '17', '0', '1', '0', '0', '8', '10', '18'] },
                { cells: ['VI (Fase C)', '8', '8', '16', '0', '0', '0', '0', '8', '8', '16'] },
                { cells: ['JUMLAH', '50', '50', '100', '1', '1', '1', '1', '50', '50', '100'], isTotal: true },
              ],
            },
          },
          {
            heading: 'Register Rincian Mutasi Masuk dan Mutasi Keluar (Semester I 2026/2027)',
            table: {
              headers: ['No', 'Jenis', 'Tanggal', 'Nama Siswa / NISN', 'Kls', 'Sekolah Asal / Tujuan', 'Alasan Mutasi', 'Status Berkas'],
              colWidths: ['4%', '9%', '12%', '18%', '6%', '19%', '16%', '16%'],
              centerCols: [0, 1, 4],
              compact: true,
              rows: [
                { cells: ['1', 'Masuk', '10 Agt 2026', 'Siswa Contoh A (L)\nNISN: 017XXXX001', 'II', 'SD Negeri 02 Contoh\nKab. Maju', 'Orang tua pindah tugas kerja', 'Surat pindah & Dapodik selesai'] },
                { cells: ['2', 'Masuk', '14 Sep 2026', 'Siswa Contoh B (P)\nNISN: 015XXXX002', 'V', 'SD Negeri 05 Contoh\nKota Karya', 'Mengikuti domisili orang tua', 'Surat pindah & Dapodik selesai'] },
                { cells: ['3', 'Keluar', '28 Agt 2026', 'Siswa Contoh C (P)\nNISN: 016XXXX003', 'III', 'SD Negeri 01 Contoh\nKab. Sejahtera', 'Keluarga pindah tempat tinggal', 'Surat pindah terbit & tarik data'] },
                { cells: ['4', 'Keluar', '19 Okt 2026', 'Siswa Contoh D (L)\nNISN: 015XXXX004', 'IV', 'SD Negeri 04 Contoh\nKab. Sentosa', 'Orang tua pindah pekerjaan', 'Surat pindah terbit & tarik data'] },
              ],
            },
            note: 'Catatan berkas mutasi: surat permohonan orang tua, surat keterangan pindah dari sekolah asal/tujuan, fotokopi kartu keluarga, dan tangkapan layar pembaruan Dapodik telah diarsipkan pada map khusus kesiswaan.',
          },
          {
            heading: 'Ringkasan Verifikasi Data & Tindak Lanjut Semester II',
            paragraphs: [
              `Seluruh berkas pendukung mutasi (surat permohonan orang tua, surat keterangan pindah dari sekolah asal/tujuan, fotokopi kartu keluarga, dan tangkapan layar pembaruan Dapodik) telah diarsipkan pada map khusus kesiswaan ${ID.schoolName}. Tidak terdapat kasus putus sekolah maupun peserta didik tanpa keterangan berkepanjangan pada Semester I Tahun Pelajaran 2026/2027. Total peserta didik akhir Desember 2026 sebanyak 100 siswa tetap selaras dengan basis data perencanaan KSP, RKT, dan RKAS sekolah.`,
            ],
          },
        ],
      },
    ],
  },

  // =========================================================================
  // KS-07: Kalender Pendidikan & Jadwal Pelajaran Induk (4 Halaman)
  // =========================================================================
  {
    templateId: 'ks-kaldik-jadwal',
    code: 'KS-07',
    shortTitle: 'Kaldik & Jadwal Induk',
    fullTitle: 'Kalender Pendidikan & Jadwal Pelajaran Induk TP 2026/2027',
    period: '13 Juli 2026 – 19 Juni 2027',
    footerLabel: 'Kalender Pendidikan & Jadwal Pelajaran Induk 2026/2027 — SD Negeri Nusantara',
    pages: [
      {
        id: 'kaldik-1',
        label: 'Cover',
        kind: 'cover',
        coverMeta: {
          docCategory: 'DOKUMEN PENGATURAN WAKTU BELAJAR & OPERASIONAL KURIKULUM',
          title: 'KALENDER PENDIDIKAN & JADWAL PELAJARAN INDUK',
          subtitle: 'Fase A (Kelas I–II), Fase B (Kelas III–IV), dan Fase C (Kelas V–VI)',
          period: 'TAHUN PELAJARAN 2026/2027',
          metaRows: [
            ['Periode Berlaku', '13 Juli 2026 sampai dengan 19 Juni 2027 (Semester I & Semester II)'],
            ['Durasi 1 Jam Pelajaran', '35 Menit (Pembiasaan Literasi Pagi 15 Menit Setiap Hari)'],
            ['Jumlah Rombel / Siswa', '6 Rombongan Belajar (Kelas I–VI) / 100 Peserta Didik'],
            ['Acuan Dokumen', 'Dokumen 1 KSP/KOM, RKT 2026/2027 & SK Pembagian Tugas Guru'],
            ['Alamat Sekolah', ID.addressFull],
          ],
        },
      },
      {
        id: 'kaldik-2',
        label: 'Pengantar & Penetapan',
        showKop: true,
        pageTitle: 'PENGANTAR & LEMBAR PENETAPAN',
        sections: [
          {
            paragraphs: [
              `Dokumen Kalender Pendidikan dan Jadwal Pelajaran Induk Tahun Pelajaran 2026/2027 ini menjabarkan pengaturan waktu belajar efektif selama dua semester beserta distribusi jam pelajaran mingguan untuk enam rombongan belajar (Kelas I sampai VI) di ${ID.schoolName}, Kecamatan Nusantara, Kabupaten Nusantara. Penyusunan jadwal menyelaraskan struktur intrakurikuler Dokumen 1 KSP/KOM dengan beban mengajar pada SK Pembagian Tugas Guru Nomor 421.2/014/SDN-NS/VII/2026 agar tidak terjadi benturan jadwal bagi guru PAI maupun guru PJOK.`,
              'Setiap hari belajar diawali dengan penyambutan pagi dan pembiasaan membaca terpandu selama 15 menit (07.15–07.30 WIB) sebelum jam pelajaran pertama dimulai. Pekerjaan pemeliharaan fisik ruang kelas dan pengecatan ringan ditempatkan pada masa jeda libur antarsemester agar seluruh minggu efektif belajar terlindungi sepenuhnya.',
            ],
            signatures: {
              columns: 2,
              items: [
                { roleTop: 'Disusun oleh,', role: 'Ketua Tim Pengembang Kurikulum', showNip: true },
                { roleTop: `${ID.city}, 15 Juli 2026`, role: `Kepala ${ID.schoolName}`, showNip: true },
                { roleTop: 'Mengetahui,', role: 'Ketua Komite Sekolah', showNip: false },
                { roleTop: 'Memverifikasi,', role: 'Pengawas Pembina Dinas Pendidikan', showNip: true },
              ],
            },
          },
        ],
      },
      {
        id: 'kaldik-3',
        label: 'Bagian I (Kaldik)',
        pageTitle: 'BAGIAN I — KALENDER PENDIDIKAN SEKOLAH (TP 2026/2027)',
        sections: [
          {
            table: {
              headers: ['No', 'Bulan / Tahun', 'Sem.', 'Mgg Ef.', 'Agenda Akademik & Kegiatan Utama Sekolah'],
              colWidths: ['5%', '18%', '10%', '10%', '57%'],
              centerCols: [0, 2, 3],
              compact: true,
              rows: [
                { cells: ['1', 'Juli 2026', 'Sem. I', '3', 'Hari pertama masuk (13 Jul), MPLS, kesepakatan kelas & asesmen awal'] },
                { cells: ['2', 'Agustus 2026', 'Sem. I', '4', 'Efektif belajar, HUT RI ke-81, klinik numerasi & pengadaan laptop sekolah'] },
                { cells: ['3', 'September 2026', 'Sem. I', '4', 'Efektif belajar, komunitas belajar guru & asesmen sumatif tengah semester'] },
                { cells: ['4', 'Oktober 2026', 'Sem. I', '4', 'Efektif belajar, pekan kokurikuler Tema 1 (kebersihan & pengelolaan sampah)'] },
                { cells: ['5', 'November 2026', 'Sem. I', '3', 'Efektif belajar, workshop asesmen formatif & supervisi akademik guru'] },
                { cells: ['6', 'Desember 2026', 'Sem. I', '1', 'Asesmen sumatif Sem. I, pengolahan nilai, rapor (19 Des) & libur Sem. I'] },
                { cells: ['7', 'Januari 2027', 'Sem. II', '4', 'Awal Sem. II (4 Jan), pemetaan ulang literasi–numerasi & rotasi pojok baca'] },
                { cells: ['8', 'Februari 2027', 'Sem. II', '4', 'Efektif belajar, komunitas belajar guru & pendampingan soal cerita Kls IV–VI'] },
                { cells: ['9', 'Maret 2027', 'Sem. II', '3', 'Efektif belajar, asesmen tengah semester & penyesuaian libur hari raya'] },
                { cells: ['10', 'April 2027', 'Sem. II', '4', 'Efektif belajar, pekan kokurikuler Tema 2 (hidup sehat & gemar membaca)'] },
                { cells: ['11', 'Mei 2027', 'Sem. II', '2', 'Efektif belajar, evaluasi akhir Kelas VI & workshop media ajar sederhana'] },
                { cells: ['12', 'Juni 2027', 'Sem. II', '1', 'Asesmen sumatif Sem. II, rapat kenaikan kelas, rapor (19 Jun) & libur akhir'] },
                { cells: ['', 'TOTAL SETAHUN', '', '37', 'Semester I: 19 Minggu Efektif | Semester II: 18 Minggu Efektif'], isTotal: true },
              ],
            },
          },
          {
            heading: 'Ketentuan Jeda Semester & Hari Libur Resmi',
            paragraphs: [
              'Hari libur nasional, cuti bersama, serta penyesuaian kegiatan belajar pada bulan Ramadan dan hari raya keagamaan mengikuti surat edaran resmi Pemerintah dan Dinas Pendidikan Kabupaten Nusantara. Masa jeda libur akhir Semester I (21 Desember 2026–2 Januari 2027) dan akhir tahun pelajaran (mulai 21 Juni 2027) dimanfaatkan untuk pengecatan ringan ruang kelas, perawatan saluran sanitasi, serta inventarisasi buku perpustakaan.',
            ],
          },
        ],
      },
      {
        id: 'kaldik-4',
        label: 'Bagian II (Jadwal)',
        pageTitle: 'BAGIAN II — STRUKTUR JAM BELAJAR & JADWAL PELAJARAN INDUK',
        sections: [
          {
            paragraphs: [
              'Durasi 1 JP = 35 menit. Pembiasaan pagi (07.15–07.30 WIB): Upacara Bendera pada hari Senin, Membaca Terpandu 15 Menit pada Selasa–Kamis, Senam Kebugaran pada Jumat, serta Kerja Bakti Kebersihan pada Sabtu. Istirahat I: 09.15–09.30 WIB; Istirahat II: 10.40–10.55 WIB. Jadwal induk berikut memastikan guru PAI (18 JP) dan guru PJOK (18 JP) tidak bertabrakan antarkelas (masing-masing 3 JP per rombel).',
            ],
            table: {
              headers: ['Hari', 'JP', 'Kelas I', 'Kelas II', 'Kelas III', 'Kelas IV', 'Kelas V', 'Kelas VI'],
              colWidths: ['10%', '8%', '13.6%', '13.6%', '13.6%', '13.6%', '13.6%', '13.6%'],
              centerCols: [0, 1],
              compact: true,
              rows: [
                { cells: ['Senin', '1–2', 'B. Indonesia', 'B. Indonesia', 'Matematika', 'PJOK (2 JP)', 'B. Indonesia', 'Matematika'] },
                { cells: ['Senin', '3–4', 'Matematika', 'Matematika', 'PJOK (2 JP)', 'Matematika', 'IPAS', 'B. Indonesia'] },
                { cells: ['Senin', '5', 'Pancasila', 'Pancasila', 'B. Indonesia', 'B. Indonesia', 'Pancasila', 'IPAS'] },
                { cells: ['Selasa', '1–2', 'PJOK (2 JP)', 'B. Indonesia', 'B. Indonesia', 'PAI (2 JP)', 'Matematika', 'PJOK (2 JP)'] },
                { cells: ['Selasa', '3–4', 'B. Indonesia', 'PJOK (2 JP)', 'PAI (2 JP)', 'B. Indonesia', 'B. Indonesia', 'Matematika'] },
                { cells: ['Selasa', '5', 'Matematika', 'Seni Budaya', 'Matematika', 'IPAS', 'Seni Budaya', 'Pancasila'] },
                { cells: ['Rabu', '1–2', 'PAI (2 JP)', 'Matematika', 'Matematika', 'B. Indonesia', 'PJOK (2 JP)', 'B. Indonesia'] },
                { cells: ['Rabu', '3–4', 'B. Indonesia', 'PAI (2 JP)', 'IPAS', 'Matematika', 'Matematika', 'IPAS'] },
                { cells: ['Rabu', '5', 'Seni Budaya', 'B. Indonesia', 'Pancasila', 'Pancasila', 'B. Indonesia', 'Seni Budaya'] },
                { cells: ['Kamis', '1–2', 'Matematika', 'B. Indonesia', 'B. Indonesia', 'IPAS', 'PAI (2 JP)', 'B. Indonesia'] },
                { cells: ['Kamis', '3–4', 'Pancasila', 'Matematika', 'IPAS', 'Pancasila', 'B. Indonesia', 'PAI (2 JP)'] },
                { cells: ['Kamis', '5', 'Seni Budaya', 'Seni Budaya', 'Seni Budaya', 'Seni Budaya', 'IPAS', 'Matematika'] },
                { cells: ['Jumat', '1', 'PJOK (1 JP)', 'PAI (1 JP)', 'PJOK (1 JP)', 'PAI (1 JP)', 'PAI (1 JP)', 'PJOK (1 JP)'] },
                { cells: ['Jumat', '2', 'PAI (1 JP)', 'PJOK (1 JP)', 'PAI (1 JP)', 'PJOK (1 JP)', 'PJOK (1 JP)', 'PAI (1 JP)'] },
                { cells: ['Jumat', '3–4', 'B. Indonesia', 'Pancasila', 'Pancasila', 'Seni Budaya', 'Pancasila', 'Pancasila'] },
                { cells: ['Sabtu', '1–2', 'Mulok (2 JP)', 'Mulok (2 JP)', 'Mulok (2 JP)', 'Mulok (2 JP)', 'Mulok (2 JP)', 'Mulok (2 JP)'] },
                { cells: ['Sabtu', '3–4', 'Kokurikuler / Seni Budaya', 'Kokurikuler / B. Indonesia', 'Seni Budaya / Kokurikuler', 'IPAS / Kokurikuler', 'Seni Budaya / IPAS', 'Seni Budaya / IPAS'] },
              ],
            },
            note: 'Jadwal Tambahan Sore (di luar jam intrakurikuler): Klinik Numerasi Kontekstual Kelas IV–VI (Selasa & Kamis 13.00–13.30 WIB); Ekstrakurikuler Wajib Kepramukaan (Jumat 14.00–15.30 WIB); Ekstrakurikuler Pilihan Olahraga & Seni Daerah (Sabtu 13.30–15.00 WIB).',
          },
        ],
      },
    ],
  },

  // =========================================================================
  // KS-08: Instrumen & Hasil Supervisi Akademik / PKG (4 Halaman)
  // =========================================================================
  {
    templateId: 'ks-supervisi-pkg',
    code: 'KS-08',
    shortTitle: 'Supervisi & PKG',
    fullTitle: 'Instrumen & Hasil Supervisi Akademik / PKG Kepala Sekolah 2026/2027',
    period: 'Semester I (November 2026)',
    footerLabel: 'Instrumen & Hasil Supervisi / PKG 2026/2027 — SD Negeri Nusantara',
    pages: [
      {
        id: 'sup-1',
        label: 'Cover',
        kind: 'cover',
        coverMeta: {
          docCategory: 'DOKUMEN PENJAMINAN MUTU PEMBELAJARAN & PEMBINAAN PENDIDIK',
          title: 'INSTRUMEN & HASIL SUPERVISI AKADEMIK / PKG KEPALA SEKOLAH',
          subtitle: 'SEMESTER I (NOVEMBER 2026)',
          period: 'TAHUN PELAJARAN 2026/2027',
          metaRows: [
            ['Periode Pelaksanaan', 'November 2026 (Semester I Tahun Pelajaran 2026/2027)'],
            ['Supervisor / Penilai', `Kepala ${ID.schoolName} (NIP. 197405XX XXXXXX X XXX)`],
            ['Sasaran Pendidik', '8 Guru (6 Guru Kelas I–VI, 1 Guru PAI, 1 Guru PJOK)'],
            ['Pendekatan Pembinaan', 'Pra-Observasi, Observasi Kelas & Umpan Balik Pasca-Observasi'],
            ['Alamat Sekolah', ID.addressFull],
          ],
        },
      },
      {
        id: 'sup-2',
        label: 'Pengantar & Pengesahan',
        showKop: true,
        pageTitle: 'PENGANTAR SUPERVISI AKADEMIK & LEMBAR PENGESAHAN',
        sections: [
          {
            paragraphs: [
              `Supervisi akademik dan Penilaian Kinerja Guru (PKG) oleh Kepala ${ID.schoolName} pada Semester I Tahun Pelajaran 2026/2027 dilaksanakan secara bersahabat, terbuka, dan bersifat membina. Kegiatan ini menjalankan amanat RKT 2026/2027 serta Dokumen 1 KSP/KOM agar setiap guru memperoleh pendampingan nyata dalam memperkuat pembiasaan literasi 15 menit pagi, pembelajaran numerasi kontekstual, asesmen formatif di tengah pelajaran, serta suasana kelas yang aman dan bebas perundungan.`,
              'Pelaksanaan supervisi menempuh tiga tahap berurutan: percakapan pra-observasi selama 10–15 menit untuk menyepakati fokus pengamatan, observasi proses belajar di ruang kelas selama 1 sampai 2 jam pelajaran (35–70 menit), serta percakapan umpan balik pasca-observasi untuk merumuskan langkah perbaikan praktis.',
            ],
            signatures: {
              columns: 2,
              items: [
                { roleTop: 'Perwakilan Guru Disupervisi,', role: 'Ketua Komunitas Belajar Sekolah', showNip: true },
                { roleTop: `${ID.city}, 30 November 2026`, role: `Kepala ${ID.schoolName}`, showNip: true },
                { roleTop: 'Mengetahui,', role: 'Ketua Komite Sekolah', showNip: false },
                { roleTop: 'Memverifikasi,', role: 'Pengawas Pembina Dinas Pendidikan', showNip: true },
              ],
            },
          },
        ],
      },
      {
        id: 'sup-3',
        label: 'Bagian I (Instrumen)',
        pageTitle: 'BAGIAN I — INSTRUMEN OBSERVASI KELAS & PKG (FORMAT SIAP PAKAI)',
        sections: [
          {
            heading: 'A. Identitas Pengamatan',
            table: {
              headers: ['Data Guru', 'Isian', 'Data Pelaksanaan', 'Isian'],
              colWidths: ['20%', '30%', '22%', '28%'],
              compact: true,
              rows: [
                { cells: ['Nama Guru', ':', 'Kelas / Mata Pelajaran', ':'] },
                { cells: ['NIP', ':', 'Hari / Tanggal', ':'] },
                { cells: ['Pangkat / Golongan', ':', 'Jam Ke- / Alokasi Waktu', ':'] },
                { cells: ['Fokus Tujuan Belajar', ':', 'Supervisor / Penilai', `: Kepala ${ID.schoolName}`] },
              ],
            },
          },
          {
            heading: 'B. Keterangan Kriteria Skor & Rumus Penilaian',
            table: {
              headers: ['Skor 4 — Sangat Baik', 'Skor 3 — Baik', 'Skor 2 — Cukup', 'Skor 1 — Kurang'],
              colWidths: ['25%', '25%', '25%', '25%'],
              centerCols: [0, 1, 2, 3],
              compact: true,
              rows: [
                {
                  cells: [
                    'Terlaksana konsisten dan berdampak nyata bagi siswa.',
                    'Terlaksana sesuai rencana pembelajaran dengan baik.',
                    'Muncul sebagian dan masih perlu pendampingan.',
                    'Belum terlihat selama proses observasi kelas.',
                  ],
                },
              ],
            },
            note: 'Rumus Nilai Akhir = (Total Skor ÷ 40) × 100  |  Predikat: 91–100 (Amat Baik), 76–90 (Baik), 61–75 (Cukup), ≤60 (Perlu Pembinaan).',
          },
          {
            heading: 'C. Daftar Indikator Pengamatan Praktik Mengajar',
            table: {
              headers: ['No', 'Aspek', 'Indikator Pengamatan Praktik Mengajar', 'Skor', 'Catatan Bukti Nyata'],
              colWidths: ['5%', '16%', '47%', '12%', '20%'],
              centerCols: [0, 3],
              compact: true,
              rows: [
                { cells: ['1', 'Perencanaan Ajar', 'Tujuan belajar selaras dengan CP/ATP pada fase serta memuat langkah bantuan bagi siswa yang tertinggal', '1 | 2 | 3 | 4', ''] },
                { cells: ['2', 'Perencanaan Ajar', 'Bahan bacaan, soal cerita, atau alat peraga sederhana disiapkan sesuai konteks keseharian siswa', '1 | 2 | 3 | 4', ''] },
                { cells: ['3', 'Pembukaan Kelas', 'Menyambut siswa hangat, berdoa tertib, dan menjalankan pembiasaan membaca 15 menit pagi (sesuai jadwal)', '1 | 2 | 3 | 4', ''] },
                { cells: ['4', 'Pembukaan Kelas', 'Menyampaikan tujuan belajar dengan bahasa sederhana dan mengaitkannya dengan pengalaman anak', '1 | 2 | 3 | 4', ''] },
                { cells: ['5', 'Kegiatan Inti', 'Memberi kesempatan siswa mengamati, berdiskusi, mencoba langsung, dan bertanya tanpa rasa takut', '1 | 2 | 3 | 4', ''] },
                { cells: ['6', 'Kegiatan Inti', 'Mendampingi kelompok kecil siswa yang masih kesulitan membaca pemahaman atau konsep hitung dasar', '1 | 2 | 3 | 4', ''] },
                { cells: ['7', 'Asesmen Formatif', 'Mengecek pemahaman di tengah pelajaran lewat tanya jawab lisan atau 2–3 soal latihan singkat', '1 | 2 | 3 | 4', ''] },
                { cells: ['8', 'Asesmen Formatif', 'Memberi umpan balik santun yang menjelaskan bagian mana yang sudah tepat dan cara memperbaiki kekeliruan', '1 | 2 | 3 | 4', ''] },
                { cells: ['9', 'Iklim Aman', 'Menjalankan kesepakatan kelas positif, bebas ejekan/perundungan, serta menjaga kerapian pojok baca', '1 | 2 | 3 | 4', ''] },
                { cells: ['10', 'Penutup Kelas', 'Mengajak siswa menyimpulkan pelajaran hari itu dan merefleksikan hal baru yang dipelajari', '1 | 2 | 3 | 4', ''] },
                { cells: ['', 'TOTAL SKOR / NILAI', 'Lingkari satu angka skor (1–4) pada tiap indikator di atas', '..... / 40', 'Nilai: .........'], isTotal: true },
              ],
            },
          },
          {
            heading: 'D. Catatan Umpan Balik Pasca-Observasi',
            table: {
              headers: ['Aspek Umpan Balik', 'Catatan Kesepakatan Supervisor & Guru'],
              colWidths: ['34%', '66%'],
              compact: true,
              rows: [
                { cells: ['Kekuatan utama yang dipertahankan', ' '] },
                { cells: ['Satu fokus perbaikan untuk bulan depan', ' '] },
                { cells: ['Dukungan dari Kepala Sekolah / Kombel', ' '] },
              ],
            },
            signatures: {
              columns: 2,
              items: [
                { role: 'Guru yang Diobservasi,', showNip: true },
                { role: `Supervisor / Kepala ${ID.schoolName},`, showNip: true },
              ],
            },
          },
        ],
      },
      {
        id: 'sup-4',
        label: 'Bagian II (Rekap PKG)',
        pageTitle: 'BAGIAN II — REKAPITULASI HASIL SUPERVISI & PKG SEMESTER I',
        sections: [
          {
            table: {
              headers: ['No', 'Nama Guru / NIP', 'Kelas', 'Tanggal', 'Skor', 'Nilai', 'Predikat', 'Tindak Lanjut Pembinaan'],
              colWidths: ['4%', '25%', '9%', '11%', '7%', '7%', '11%', '26%'],
              centerCols: [0, 2, 3, 4, 5, 6],
              compact: true,
              rows: [
                { cells: ['1', 'Guru Kelas I (Contoh)\nNIP. 198304XX XXXXXX X XXX', 'Kelas I', '09 Nov 2026', '36', '90,0', 'Baik', 'Variasi kartu kata untuk siswa yang masih mengeja'] },
                { cells: ['2', 'Guru Kelas II (Contoh)\nNIP. 198607XX XXXXXX X XXX', 'Kelas II', '10 Nov 2026', '37', '92,5', 'Amat Baik', 'Berbagi contoh jurnal baca pendek di sesi kombel'] },
                { cells: ['3', 'Guru Kelas III (Contoh)\nNIP. 198811XX XXXXXX X XXX', 'Kelas III', '12 Nov 2026', '35', '87,5', 'Baik', 'Penguatan pertanyaan pemahaman tersirat bacaan'] },
                { cells: ['4', 'Guru Kelas IV (Contoh)\nNIP. 199002XX XXXXXX X XXX', 'Kelas IV', '14 Nov 2026', '34', '85,0', 'Baik', 'Sketsa visual soal cerita pecahan di klinik numerasi'] },
                { cells: ['5', 'Guru Kelas V (Contoh)\nNIP. 199109XX XXXXXX X XXX', 'Kelas V', '17 Nov 2026', '36', '90,0', 'Baik', 'Pemanfaatan tayangan ringkas pada materi IPAS'] },
                { cells: ['6', 'Guru Kelas VI (Contoh)\nNIP. 198103XX XXXXXX X XXX', 'Kelas VI', '19 Nov 2026', '37', '92,5', 'Amat Baik', 'Pendampingan sebaya soal cerita multilangkah'] },
                { cells: ['7', 'Guru PAI & Budi Pekerti\nNIP. 198706XX XXXXXX X XXX', 'PAI I–VI', '21 Nov 2026', '35', '87,5', 'Baik', 'Rubrik pengamatan praktik ibadah yang lebih ringkas'] },
                { cells: ['8', 'Guru PJOK\nNIP. 199301XX XXXXXX X XXX', 'PJOK I–VI', '24 Nov 2026', '34', '85,0', 'Baik', 'Refleksi sportivitas 3 menit di akhir jam olahraga'] },
                { cells: ['', 'RATA-RATA SEKOLAH', '8 Guru', '', '35,5', '88,8', 'Baik', 'Seluruh guru tuntas disupervisi Semester I'], isTotal: true },
              ],
            },
            note: 'Rencana Tindak Lanjut pada Komunitas Belajar (Semester II): (1) penggunaan gambar sketsa dan benda konkret untuk soal cerita pecahan dan bilangan di kelas IV–VI, serta (2) penyusunan rubrik asesmen formatif singkat yang mudah diisi guru saat jam pelajaran berlangsung.',
          },
        ],
      },
    ],
  },

  // =========================================================================
  // KS-09: Laporan EDS / Rapor Pendidikan & KIB Sarpras 2026 (4 Halaman)
  // =========================================================================
  {
    templateId: 'ks-eds-rapor',
    code: 'KS-09',
    shortTitle: 'EDS, Rapor & KIB',
    fullTitle: 'Laporan EDS / Rapor Pendidikan & Kartu Inventaris Barang (KIB) 2026',
    period: 'Tahun 2026 (Posisi Aset Des 2026)',
    footerLabel: 'Laporan EDS / Rapor Pendidikan & KIB Sarpras 2026 — SD Negeri Nusantara',
    pages: [
      {
        id: 'eds-1',
        label: 'Cover',
        kind: 'cover',
        coverMeta: {
          docCategory: 'DOKUMEN PERENCANAAN BERBASIS DATA (PBD) & INVENTARIS BARANG MILIK DAERAH',
          title: 'LAPORAN EDS / RAPOR PENDIDIKAN & KARTU INVENTARIS BARANG (KIB)',
          subtitle: '(KIB A Tanah, KIB B Peralatan & Mesin, KIB C Gedung, KIB E Aset Tetap Lainnya)',
          period: 'TAHUN 2026 / TAHUN PELAJARAN 2026/2027',
          metaRows: [
            ['Periode Pelaporan', 'Tahun 2026 (Posisi Aset per Desember 2026)'],
            ['Capaian Utama Rapor', 'Literasi 72% | Numerasi 65% | Karakter & Iklim Keamanan: Baik'],
            ['Keterkaitan Anggaran', 'RKAS Dana BOSP Reguler TA 2026 (Belanja Modal 5.2.02 & 5.2.05)'],
            ['Acuan Induk', 'RKJM 2026/2027–2029/2030 & RKT Tahun Pelajaran 2026/2027'],
            ['Alamat Sekolah', ID.addressFull],
          ],
        },
      },
      {
        id: 'eds-2',
        label: 'Pengantar & Pengesahan',
        showKop: true,
        pageTitle: 'PENGANTAR LAPORAN & LEMBAR PENGESAHAN',
        sections: [
          {
            paragraphs: [
              `Laporan Evaluasi Diri Sekolah (EDS) berbasis Rapor Pendidikan serta rekapitulasi Kartu Inventaris Barang (KIB) Sarana dan Prasarana ${ID.schoolName} Tahun 2026 ini disusun sebagai pijakan faktual bagi perencanaan mutu dan pengelolaan aset sekolah melalui tahapan Identifikasi, Refleksi, dan Benahi (IRB).`,
              'Pada bagian inventaris sarana dan prasarana, pencatatan KIB A (tanah), KIB B (peralatan dan mesin), KIB C (gedung dan bangunan), serta KIB E (aset tetap lainnya berupa buku perpustakaan) telah diselaraskan dengan realisasi belanja modal Tahun Anggaran 2026, meliputi penambahan 1 unit laptop operasional sekolah sebesar Rp7.800.000 (kode rekening 5.2.02) serta 145 eksemplar buku teks dan pengayaan literasi sebesar Rp16.500.000 (kode rekening 5.2.05).',
            ],
            signatures: {
              columns: 2,
              items: [
                { roleTop: 'Pengurus / Operator Barang Sekolah,', role: `Tata Usaha ${ID.schoolName}`, showNip: false },
                { roleTop: `${ID.city}, 22 Desember 2026`, role: `Kepala ${ID.schoolName}`, showNip: true },
                { roleTop: 'Mengetahui,', role: 'Ketua Komite Sekolah', showNip: false },
                { roleTop: 'Memverifikasi,', role: 'Pengawas Pembina / Tim Aset Dinas', showNip: true },
              ],
            },
          },
        ],
      },
      {
        id: 'eds-3',
        label: 'Bagian I (EDS/IRB)',
        pageTitle: 'BAGIAN I — LAPORAN EDS & ANALISIS RAPOR PENDIDIKAN (ALUR IRB)',
        sections: [
          {
            table: {
              headers: ['No', 'Indikator Prioritas', 'Capaian', 'Refleksi Akar Masalah (EDS)', 'Program Benahi (RKT & RKAS 2026)', 'Target'],
              colWidths: ['4%', '18%', '11%', '25%', '30%', '12%'],
              centerCols: [0, 2, 5],
              compact: true,
              rows: [
                { cells: ['1', 'A.1 Kemampuan Literasi', '72% (Sedang)', 'Buku bacaan berjenjang di pojok baca kelas masih terbatas', 'Pengadaan 145 eks buku teks & pengayaan (Rp16.500.000) serta baca pagi 15 menit', '>85% (2030)'] },
                { cells: ['2', 'A.2 Kemampuan Numerasi', '65% (Sedang)', 'Pemetaan awal bilangan & latihan soal cerita kelas IV–VI belum rutin', 'Klinik numerasi kontekstual 2× seminggu & bank soal asesmen terstruktur', '>85% (2030)'] },
                { cells: ['3', 'A.3 Karakter', 'Baik', 'Pembiasaan disiplin positif & jurnal baca perlu diseragamkan antarkelas', 'Kesepakatan kelas positif, pembiasaan ibadah & kokurikuler 2 tema/tahun', 'Sangat Baik'] },
                { cells: ['4', 'D.1 Kualitas Pembelajaran', 'Baik (70% digital)', 'Pemanfaatan media tayang & asesmen formatif singkat belum merata', '4 pertemuan komunitas belajar internal, 3 workshop guru & supervisi kelas', '100% merata'] },
                { cells: ['5', 'D.4 Iklim Keamanan Sekolah', 'Baik', 'Perlu sosialisasi pencegahan perundungan bersama orang tua siswa', 'Pengaktifan TPPK sekolah, tata tertib ramah anak & sesi orang tua tiap rapor', 'Sangat Baik'] },
                { cells: ['6', 'E.5 Sarpras & Pengelolaan', 'Cukup', 'Cat dinding ruang kelas kusam, saluran air tergenang & laptop terbatas', 'Pengecatan 8 titik kelas, perbaikan sanitasi & pengadaan 1 laptop operasional', 'Layak & terbuka'] },
              ],
            },
          },
          {
            heading: 'Kesimpulan Prioritas Perencanaan Berbasis Data (PBD)',
            paragraphs: [
              'Dua indikator dengan ruang peningkatan terbesar adalah kemampuan numerasi (65%) dan kemampuan literasi (72%). Oleh sebab itu, porsi belanja pengembangan perpustakaan dan buku pada RKAS TA 2026 ditetapkan sebesar Rp16.500.000 (18,33% dari pagu Rp90.000.000), melampaui batas minimal juknis 10%, sedangkan pemeliharaan ruang kelas dan sanitasi dijaga pada Rp13.500.000 (15,00%, di bawah batas maksimal 20%).',
            ],
          },
        ],
      },
      {
        id: 'eds-4',
        label: 'Bagian II (KIB)',
        pageTitle: 'BAGIAN II — KARTU INVENTARIS BARANG (KIB) SARANA & PRASARANA',
        sections: [
          {
            table: {
              title: 'A. Ringkasan Rekapitulasi Aset Sekolah per Golongan KIB (Posisi Desember 2026)',
              headers: ['Gol.', 'Jenis Barang / Aset', 'Volume', 'Tahun', 'Asal Usul / Sumber', 'Kondisi', 'Nilai Perolehan'],
              colWidths: ['7%', '24%', '15%', '10%', '16%', '13%', '15%'],
              centerCols: [0, 3],
              numericCols: [6],
              compact: true,
              rows: [
                { cells: ['KIB A', 'Tanah', '1 bidang (2.400 m²)', '2008', 'Hak Pakai / Pemkab', 'Baik', 'Rp240.000.000'] },
                { cells: ['KIB B', 'Peralatan & Mesin (meja/kursi, laptop, proyektor)', '118 unit / set (+1 laptop TA 2026)', '2019–2026', 'APBD & BOSP Reguler (Rek. 5.2.02)', '106 Baik, 12 RB Ringan', 'Rp94.800.000'] },
                { cells: ['KIB C', 'Gedung & Bangunan (6 kelas, perpus, guru, WC)', '4 bangunan (560 m²)', '2008–2018', 'APBD / DAK Fisik', 'Baik (dicat TA 2026)', 'Rp680.000.000'] },
                { cells: ['KIB E', 'Aset Tetap Lainnya (buku teks & bacaan literasi)', '865 eksemplar (+145 eks TA 2026)', '2020–2026', 'BOSP Reguler (Rek. 5.2.05)', '820 Baik, 45 Rusak Ringan', 'Rp72.500.000'] },
                { cells: ['', 'TOTAL NILAI TERCATAT', '', '', 'Nilai perolehan historis', '', 'Rp1.087.300.000'], isTotal: true },
              ],
            },
          },
          {
            table: {
              title: 'B. Rincian Penambahan Aset dari Belanja Modal BOSP Reguler TA 2026',
              headers: ['No', 'KIB', 'Kode Rek.', 'Uraian Barang', 'Volume', 'Waktu', 'Kondisi', 'Harga Perolehan'],
              colWidths: ['5%', '8%', '10%', '31%', '10%', '12%', '9%', '15%'],
              centerCols: [0, 1, 2, 4, 6],
              numericCols: [7],
              compact: true,
              rows: [
                { cells: ['1', 'KIB E', '5.2.05', 'Buku teks utama (pengembangan perpustakaan)', '120 eks', 'Feb–Mar 2026', 'Baik', 'Rp12.000.000'] },
                { cells: ['2', 'KIB E', '5.2.05', 'Buku pengayaan & bacaan literasi berjenjang', '25 eks', 'Jul 2026', 'Baik', 'Rp4.500.000'] },
                { cells: ['3', 'KIB B', '5.2.02', 'Laptop operasional sekolah (Dapodik & ARKAS 4)', '1 unit', 'Agt 2026', 'Baik', 'Rp7.800.000'] },
                { cells: ['', '', '', 'TOTAL PENAMBAHAN BELANJA MODAL TA 2026', '146 item', '', '', 'Rp24.300.000'], isTotal: true },
              ],
            },
          },
          {
            heading: 'C. Catatan Pemeliharaan & Pengamanan Aset',
            paragraphs: [
              'Belanja pemeliharaan ringan berupa pengecatan 8 titik ruang kelas (Rp9.600.000) dan perbaikan saluran sanitasi (Rp3.900.000) dicatat sebagai belanja operasi (kode rekening 5.1.02) sehingga tidak menambah nilai perolehan aset KIB C, tetapi dicatat pada riwayat pemeliharaan gedung. Seluruh barang baru telah diberi label kode lokasi sekolah dan berita acara serah terima.',
            ],
          },
        ],
      },
    ],
  },
];

export function getPrincipalSampleDocByTemplateId(
  templateId: string
): PrincipalSampleDoc | undefined {
  return PRINCIPAL_SAMPLE_PACK.find((doc) => doc.templateId === templateId);
}

function replaceIdentityText(text: string, identity: PrincipalOfficialIdentity): string {
  if (!text) return text;
  let out = text;
  out = out.replaceAll(NEUTRAL_SCHOOL_IDENTITY.pemdaUpper, identity.pemdaUpper);
  out = out.replaceAll(NEUTRAL_SCHOOL_IDENTITY.pemdaTitle, identity.pemdaTitle);
  out = out.replaceAll(NEUTRAL_SCHOOL_IDENTITY.schoolNameUpper, identity.schoolNameUpper);
  out = out.replaceAll(NEUTRAL_SCHOOL_IDENTITY.schoolName, identity.schoolName);
  out = out.replaceAll(NEUTRAL_SCHOOL_IDENTITY.addressFull, identity.addressFull);
  out = out.replaceAll(NEUTRAL_SCHOOL_IDENTITY.addressShort, identity.addressShort);
  out = out.replaceAll(NEUTRAL_SCHOOL_IDENTITY.provinceUpper, identity.provinceUpper);
  out = out.replaceAll(NEUTRAL_SCHOOL_IDENTITY.province, identity.province);
  out = out.replaceAll(NEUTRAL_SCHOOL_IDENTITY.npsn, identity.npsn);
  if (identity.city && identity.city !== NEUTRAL_SCHOOL_IDENTITY.city) {
    out = out.replaceAll('Kabupaten Nusantara', identity.pemdaTitle.replace(/^Pemerintah\s+/i, ''));
    out = out.replaceAll('KABUPATEN NUSANTARA', identity.pemdaUpper.replace(/^PEMERINTAH\s+/i, ''));
    out = out.replaceAll('Nusantara,', `${identity.city},`);
    out = out.replaceAll('Ditetapkan di: Nusantara', `Ditetapkan di: ${identity.city}`);
  }
  return out;
}

export function buildPrincipalOfficialDoc(
  templateId: string,
  customIdentity?: Partial<PrincipalOfficialIdentity> | null
): PrincipalSampleDoc | undefined {
  const base = getPrincipalSampleDocByTemplateId(templateId);
  if (!base) return undefined;

  const isLegacyText = (v?: string) =>
    Boolean(v && /101929|perbaungan|serdang\s*bedagai|sergai|sumatera\s*utara|harapan/i.test(v));

  const clean = (v: string | undefined, fallback: string) => {
    const trimmed = v?.trim();
    if (!trimmed || isLegacyText(trimmed)) return fallback;
    return trimmed;
  };

  const rawSchool = clean(customIdentity?.schoolName, NEUTRAL_SCHOOL_IDENTITY.schoolName);
  const rawCity = clean(customIdentity?.city, NEUTRAL_SCHOOL_IDENTITY.city);
  const rawProvince = clean(customIdentity?.province, NEUTRAL_SCHOOL_IDENTITY.province);
  const rawPemdaTitle = clean(
    customIdentity?.pemdaTitle,
    rawCity === NEUTRAL_SCHOOL_IDENTITY.city
      ? NEUTRAL_SCHOOL_IDENTITY.pemdaTitle
      : `Pemerintah ${/^(kab\.|kabupaten|kota)\b/i.test(rawCity) ? rawCity : `Kabupaten ${rawCity}`}`
  );

  const identity: PrincipalOfficialIdentity = {
    pemdaUpper: clean(customIdentity?.pemdaUpper, rawPemdaTitle.toUpperCase()),
    pemdaTitle: rawPemdaTitle,
    dinas: clean(customIdentity?.dinas, NEUTRAL_SCHOOL_IDENTITY.dinas),
    schoolName: rawSchool,
    schoolNameUpper: clean(customIdentity?.schoolNameUpper, rawSchool.toUpperCase()),
    npsn: clean(customIdentity?.npsn, NEUTRAL_SCHOOL_IDENTITY.npsn),
    status: clean(customIdentity?.status, NEUTRAL_SCHOOL_IDENTITY.status),
    akreditasi: clean(customIdentity?.akreditasi, NEUTRAL_SCHOOL_IDENTITY.akreditasi),
    addressShort: clean(customIdentity?.addressShort, NEUTRAL_SCHOOL_IDENTITY.addressShort),
    addressFull: clean(customIdentity?.addressFull, NEUTRAL_SCHOOL_IDENTITY.addressFull),
    city: rawCity.replace(/^(kab\.|kabupaten|kota)\s+/i, '').trim() || NEUTRAL_SCHOOL_IDENTITY.city,
    provinceUpper: clean(customIdentity?.provinceUpper, rawProvince.toUpperCase()),
    province: rawProvince,
    kepalaSekolah: customIdentity?.kepalaSekolah?.trim() || undefined,
    nipKepalaSekolah: customIdentity?.nipKepalaSekolah?.trim() || undefined,
  };

  const mapText = (s: string) => replaceIdentityText(s, identity);

  return {
    ...base,
    fullTitle: mapText(base.fullTitle),
    footerLabel: mapText(base.footerLabel),
    pages: base.pages.map((page) => ({
      ...page,
      pageTitle: page.pageTitle ? mapText(page.pageTitle) : undefined,
      pageSubtitle: page.pageSubtitle ? mapText(page.pageSubtitle) : undefined,
      docNumber: page.docNumber ? mapText(page.docNumber) : undefined,
      coverMeta: page.coverMeta
        ? {
            ...page.coverMeta,
            docCategory: mapText(page.coverMeta.docCategory),
            title: mapText(page.coverMeta.title),
            subtitle: mapText(page.coverMeta.subtitle),
            period: mapText(page.coverMeta.period),
            metaRows: page.coverMeta.metaRows.map(([k, v]) => [k, mapText(v)]),
          }
        : undefined,
      sections: page.sections?.map((sec) => ({
        ...sec,
        heading: sec.heading ? mapText(sec.heading) : undefined,
        paragraphs: sec.paragraphs?.map(mapText),
        numbered: sec.numbered?.map(mapText),
        bullets: sec.bullets?.map(mapText),
        note: sec.note ? mapText(sec.note) : undefined,
        orgChart: sec.orgChart ? { note: mapText(sec.orgChart.note) } : undefined,
        table: sec.table
          ? {
              ...sec.table,
              title: sec.table.title ? mapText(sec.table.title) : undefined,
              caption: sec.table.caption ? mapText(sec.table.caption) : undefined,
              headers: sec.table.headers.map(mapText),
              rows: sec.table.rows.map((r) => ({ ...r, cells: r.cells.map(mapText) })),
            }
          : undefined,
        signatures: sec.signatures
          ? {
              ...sec.signatures,
              items: sec.signatures.items.map((sig) => {
                const roleMapped = mapText(sig.role);
                const isKepsek = /Kepala\s+/i.test(roleMapped) && !/Dinas Pendidikan/i.test(roleMapped);
                return {
                  ...sig,
                  roleTop: sig.roleTop ? mapText(sig.roleTop) : undefined,
                  role: roleMapped,
                  placeDate: sig.placeDate ? mapText(sig.placeDate) : undefined,
                  nameLine:
                    isKepsek && identity.kepalaSekolah
                      ? identity.kepalaSekolah
                      : sig.nameLine
                        ? mapText(sig.nameLine)
                        : undefined,
                  nipLine:
                    isKepsek && identity.nipKepalaSekolah
                      ? `NIP. ${identity.nipKepalaSekolah}`
                      : sig.nipLine,
                };
              }),
            }
          : undefined,
      })),
    })),
  };
}
