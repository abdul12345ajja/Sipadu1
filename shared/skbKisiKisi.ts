export type SkbAsnJenjang =
  | 'Pemula'
  | 'Terampil'
  | 'Mahir'
  | 'Penyelia'
  | 'Ahli Pertama'
  | 'Ahli Muda';

export type SkbGuruJenjang = 'SD' | 'SMP' | 'SMA/SMK';

export type SkbJenjang = SkbAsnJenjang | SkbGuruJenjang;

export const SKB_ASN_JENJANG_OPTIONS: readonly SkbAsnJenjang[] = [
  'Pemula',
  'Terampil',
  'Mahir',
  'Penyelia',
  'Ahli Pertama',
  'Ahli Muda',
];

export const SKB_GURU_JENJANG_OPTIONS: readonly SkbGuruJenjang[] = [
  'SD',
  'SMP',
  'SMA/SMK',
];

export interface SkbBidangStudiOption {
  id: string;
  label: string;
  komposisiUmumLabel: string;
  komposisiKhususLabel: string;
  fokusUmum: string[];
  fokusKhusus: string[];
  ringkasanCakupan: string;
  requiresEnglishKhusus?: boolean;
  lintasMapel?: string[];
}

export interface SkbJabatanKisiKisi {
  id: string;
  namaJabatan: string;
  jenjang: SkbJenjang;
  bidangStudi?: string;
  rumpun: string;
  referensiMenpan: string;
  proporsiHitunganPersen: number;
  kemampuanUmum: string[];
  kemampuanKhusus: string[];
  regulasiTerbaruOverride: string[];
  requiresEnglishKhusus?: boolean;
  komposisiUmumLabel?: string;
  komposisiKhususLabel?: string;
  ringkasanCakupan?: string;
}

export const SKB_DEFAULT_TARGET_SOAL = 100 as const;

export const SKB_KISI_KISI_CATALOG: SkbJabatanKisiKisi[] = [
  {
    id: 'GURU_AHLI_PERTAMA',
    namaJabatan: 'Guru Ahli Pertama',
    jenjang: 'Ahli Pertama',
    rumpun: 'Pendidikan & Keguruan',
    referensiMenpan: 'Surat MenPANRB No. B/5457/M.SM.01.00/2024 — Jabatan Fungsional Guru',
    proporsiHitunganPersen: 25,
    kemampuanUmum: [
      'UU No. 20 Tahun 2003 tentang Sisdiknas, UU No. 14 Tahun 2005 tentang Guru dan Dosen',
      'Permendikbudristek No. 12 Tahun 2024 tentang Kurikulum pada PAUD, Dikdas, dan Dikmen (Kurikulum Merdeka)',
      'Perancangan pembelajaran mendalam (Deep Learning / UbD), pembelajaran berdiferensiasi, & asesmen formatif/sumatif (KKTP)',
      'UU No. 20 Tahun 2023 tentang ASN, P5, manajemen kelas inklusif, & etika profesi guru dalam perlindungan peserta didik',
    ],
    kemampuanKhusus: [
      'Penguasaan substansi keilmuan dan struktur materi mata pelajaran sesuai bidang studi & jenjang ajar',
      'Penerapan pedagogi konten spesifik (PCK) dan literasi-numerasi kontekstual pada bidang studi',
      'Pemecahan masalah pembelajaran HOTS (C4–C6) serta analisis miskonsepsi peserta didik sesuai bidang studi',
      'Perancangan asesmen autentik, analisis butir soal, dan tindak lanjut remedial/pengayaan berbasis capaian belajar',
    ],
    regulasiTerbaruOverride: [
      'Gunakan Permendikbudristek No. 12 Tahun 2024 tentang Kurikulum Merdeka dan UU No. 20 Tahun 2023 tentang ASN.',
    ],
  },
  {
    id: 'ANALIS_KEBIJAKAN_AHLI_PERTAMA',
    namaJabatan: 'Analis Kebijakan Ahli Pertama',
    jenjang: 'Ahli Pertama',
    rumpun: 'Kebijakan Publik & Pemerintahan',
    referensiMenpan: 'Surat MenPANRB No. B/5457/M.SM.01.00/2024 — Rumpun Kebijakan & Tata Kelola',
    proporsiHitunganPersen: 35,
    kemampuanUmum: [
      'UU No. 20 Tahun 2023 tentang ASN (Manajemen ASN, Core Values BerAKHLAK, Sistem Merit)',
      'UU No. 30 Tahun 2014 tentang Administrasi Pemerintahan & Diskresi Pejabat',
      'UU No. 25 Tahun 2009 tentang Pelayanan Publik & Standar Pelayanan Minimal',
      'UU No. 12 Tahun 2011 jo. UU No. 13 Tahun 2022 tentang Pembentukan Peraturan Perundang-undangan',
      'Perpres No. 95 Tahun 2018 tentang Sistem Pemerintahan Berbasis Elektronik (SPBE)',
    ],
    kemampuanKhusus: [
      'Agenda setting dan identifikasi akar masalah kebijakan publik lintas sektor (problem structuring)',
      'Analisis biaya-manfaat (Cost-Benefit Analysis) dan efektivitas anggaran intervensi kebijakan',
      'Perbandingan alternatif kebijakan berbasis bukti empiris (Evidence-Based Policy) dan dampak sosial',
      'Penyusunan Naskah Akademik, Policy Brief, dan Regulatory Impact Assessment (RIA)',
      'Strategi advokasi kebijakan, komunikasi pemangku kepentingan, dan mitigasi risiko implementasi',
      'Monitoring dan evaluasi eks-post efektivitas program pemerintah menggunakan indikator kinerja utama',
    ],
    regulasiTerbaruOverride: [
      'Gunakan UU No. 20 Tahun 2023 tentang ASN sebagai pengganti UU No. 5 Tahun 2014.',
      'Gunakan UU No. 13 Tahun 2022 atas perubahan kedua UU No. 12 Tahun 2011.',
      'Gunakan PermenPANRB No. 1 Tahun 2023 tentang Jabatan Fungsional.',
    ],
  },
  {
    id: 'PRANATA_KOMPUTER_AHLI_PERTAMA',
    namaJabatan: 'Pranata Komputer Ahli Pertama',
    jenjang: 'Ahli Pertama',
    rumpun: 'Teknologi Informasi & SPBE',
    referensiMenpan: 'Surat MenPANRB No. B/5457/M.SM.01.00/2024 — Bidang Pranata Komputer',
    proporsiHitunganPersen: 50,
    kemampuanUmum: [
      'Arsitektur dan Peta Rencana SPBE Nasional (Perpres No. 95 Tahun 2018 & Perpres No. 132 Tahun 2022)',
      'UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi (UU PDP) dalam layanan publik',
      'UU No. 1 Tahun 2024 (Perubahan Kedua UU ITE) terkait keamanan transaksi & sistem elektronik',
      'UU No. 20 Tahun 2023 tentang ASN & Transformasi Digital Manajemen ASN',
      'Standar Manajemen Keamanan Informasi (SMKI / ISO 27001 & Peraturan BSSN tentang CSIRT)',
    ],
    kemampuanKhusus: [
      'Perancangan basis data relasional (normalisasi 3NF/BCNF, indexing, isolasi transaksi ACID)',
      'Analisis kapasitas server, throughput, latensi jaringan, subnetting CIDR, dan kalkulasi SLA/MTTR',
      'Audit keamanan aplikasi web (OWASP Top 10, pencegahan SQLi/XSS/SSRF, manajemen kunci & RBAC)',
      'Integrasi interoperabilitas layanan API pemerintah (SPLP) dan orkestrasi microservices/cloud',
      'Tata kelola data pemerintah (Satu Data Indonesia: metadata, standar data, interoperabilitas)',
      'Pengujian sistem (load testing, UAT, regresi) dan manajemen insiden siber tingkat instansi',
    ],
    regulasiTerbaruOverride: [
      'Gunakan UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi untuk isu privasi data warga.',
      'Gunakan UU No. 1 Tahun 2024 tentang perubahan kedua UU ITE dan Perpres No. 132 Tahun 2022 tentang Arsitektur SPBE Nasional.',
      'Gunakan UU No. 20 Tahun 2023 tentang ASN (menggantikan UU No. 5 Tahun 2014).',
    ],
  },
  {
    id: 'PRANATA_KOMPUTER_TERAMPIL',
    namaJabatan: 'Pranata Komputer Terampil',
    jenjang: 'Terampil',
    rumpun: 'Teknologi Informasi & Operasional TI',
    referensiMenpan: 'Surat MenPANRB No. B/5457/M.SM.01.00/2024 — Pranata Komputer Jenjang Terampil',
    proporsiHitunganPersen: 45,
    kemampuanUmum: [
      'SOP operasional layanan TI instansi dan pengamanan data elektronik (UU No. 27/2022 UU PDP)',
      'Implementasi dasar SPBE dan etika digital ASN berdasarkan UU No. 20 Tahun 2023',
      'Dasar sistem informasi manajemen, dokumentasi teknis, dan backup berkala',
    ],
    kemampuanKhusus: [
      'Instalasi, konfigurasi, dan troubleshooting perangkat keras, OS server/klien, serta jaringan LAN/VLAN',
      'Perhitungan kapasitas penyimpanan (RAID, estimasi pertumbuhan log/backup) & bandwidth jaringan',
      'Pemeliharaan rutin basis data, query SQL dasar-menengah (JOIN, agregasi), dan verifikasi integritas backup',
      'Penanganan tiket gangguan pengguna (helpdesk L1/L2) sesuai SOP eskalasi insiden',
      'Validasi input data dan konversi format pertukaran data terstruktur (JSON, CSV, XML)',
    ],
    regulasiTerbaruOverride: [
      'Gunakan UU No. 20 Tahun 2023 tentang ASN dan UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi.',
    ],
  },
  {
    id: 'PERAWAT_TERAMPIL',
    namaJabatan: 'Perawat Terampil',
    jenjang: 'Terampil',
    rumpun: 'Kesehatan & Keperawatan',
    referensiMenpan: 'Surat MenPANRB No. B/5457/M.SM.01.00/2024 — Bidang Kesehatan / Keperawatan',
    proporsiHitunganPersen: 45,
    kemampuanUmum: [
      'UU No. 17 Tahun 2023 tentang Kesehatan (menggantikan UU Kesehatan & UU Keperawatan terdahulu)',
      'UU No. 20 Tahun 2023 tentang ASN & Keselamatan Pasien Rumah Sakit (6 Sasaran Keselamatan Pasien)',
      'Pencegahan dan Pengendalian Infeksi (PPI), kewaspadaan standar, dan pengelolaan limbah medis B3',
      'Etikolegal keperawatan, informed consent, dan kerahasiaan rekam medis elektronik',
    ],
    kemampuanKhusus: [
      'Pengkajian keperawatan dasar, pemantauan tanda vital, dan deteksi dini kegawatdaruratan (EWS)',
      'Perhitungan dosis obat parenteral/oral, kecepatan tetesan infus (tpm mikro/makro), & balance cairan',
      'SOP tindakan keperawatan invasif aman (pemasangan kateter, NGT, perawatan luka steril)',
      'Triase IGD, bantuan hidup dasar (BHD/RJP), serta komunikasi efektif SBAR saat timbang terima',
      'Pendokumentasian asuhan keperawatan terstandar (SDKI, SLKI, SIKI) di unit rawat jalan & inap',
    ],
    regulasiTerbaruOverride: [
      'Gunakan UU No. 17 Tahun 2023 tentang Kesehatan sebagai pengganti UU No. 36 Tahun 2009 dan UU No. 38 Tahun 2014 tentang Keperawatan.',
      'Gunakan PP No. 28 Tahun 2024 sebagai peraturan pelaksana UU Kesehatan No. 17 Tahun 2023.',
    ],
  },
  {
    id: 'PERAWAT_AHLI_PERTAMA',
    namaJabatan: 'Perawat Ahli Pertama',
    jenjang: 'Ahli Pertama',
    rumpun: 'Kesehatan & Keperawatan',
    referensiMenpan: 'Surat MenPANRB No. B/5457/M.SM.01.00/2024 — Perawat Ahli Pertama',
    proporsiHitunganPersen: 40,
    kemampuanUmum: [
      'UU No. 17 Tahun 2023 tentang Kesehatan & PP No. 28 Tahun 2024 tentang Peraturan Pelaksanaannya',
      'UU No. 20 Tahun 2023 tentang ASN dan tata kelola mutu keselamatan pasien',
      'Standar akreditasi fasyankes, sistem rujukan terintegrasi, & JKN/BPJS Kesehatan',
    ],
    kemampuanKhusus: [
      'Analisis klinis kompleks & penegakan diagnosis keperawatan prioritas berdasarkan SDKI-SLKI-SIKI',
      'Perhitungan terapi cairan kritis, koreksi elektrolit, titrasi dosis obat gawat darurat (mcg/kgBB/menit)',
      'Evaluasi efektivitas intervensi keperawatan multidisiplin dan perencanaan pulang (discharge planning)',
      'Audit mutu asuhan keperawatan, investigasi insiden keselamatan pasien (RCA / FMEA sederhana)',
      'Promosi kesehatan, edukasi keluarga pada penyakit kronis, & manajemen kasus komunitas',
    ],
    regulasiTerbaruOverride: [
      'Gunakan UU No. 17 Tahun 2023 tentang Kesehatan & PP No. 28 Tahun 2024.',
      'Gunakan UU No. 20 Tahun 2023 tentang ASN.',
    ],
  },
  {
    id: 'DOKTER_AHLI_PERTAMA',
    namaJabatan: 'Dokter Ahli Pertama',
    jenjang: 'Ahli Pertama',
    rumpun: 'Kesehatan & Medis Klinis',
    referensiMenpan: 'Surat MenPANRB No. B/5457/M.SM.01.00/2024 — Jabatan Fungsional Dokter',
    proporsiHitunganPersen: 35,
    kemampuanUmum: [
      'UU No. 17 Tahun 2023 tentang Kesehatan & PP No. 28 Tahun 2024 (STR seumur hidup & SIP berbasis SKP)',
      'UU No. 20 Tahun 2023 tentang ASN, Kode Etik Kedokteran Indonesia (KODEKI), & medikolegal',
      'Program prioritas kesehatan nasional (penurunan AKI/AKB, stunting, TB, PTM, surveilans KLB)',
    ],
    kemampuanKhusus: [
      'Penalaran diagnostik klinis, penatalaksanaan kegawatdaruratan primer & stabilisasi pra-rujukan',
      'Kalkulasi farmakokinetik/dosis pediatrik, indeks massa tubuh, laju filtrasi glomerulus, & defisit cairan',
      'Pemilihan pemeriksaan penunjang yang cost-effective dan interpretasi hasil laboratorium/EKG klinis',
      'Pengambilan keputusan etis klinis (otonomi pasien, beneficence, non-maleficence, justice)',
      'Manajemen penanggulangan wabah/KLB di wilayah kerja puskesmas/RS berbasis data epidemiologi',
    ],
    regulasiTerbaruOverride: [
      'Gunakan UU No. 17 Tahun 2023 tentang Kesehatan (mencabut UU No. 29/2004 tentang Praktik Kedokteran & UU No. 36/2009) serta PP No. 28 Tahun 2024.',
    ],
  },
  {
    id: 'BIDAN_TERAMPIL',
    namaJabatan: 'Bidan Terampil',
    jenjang: 'Terampil',
    rumpun: 'Kesehatan & Kebidanan',
    referensiMenpan: 'Surat MenPANRB No. B/5457/M.SM.01.00/2024 — Jabatan Fungsional Bidan',
    proporsiHitunganPersen: 40,
    kemampuanUmum: [
      'UU No. 17 Tahun 2023 tentang Kesehatan & PP No. 28 Tahun 2024',
      'UU No. 20 Tahun 2023 tentang ASN & Standar Pelayanan Kebidanan',
      'Pencegahan infeksi, rujukan maternal-neonatal berjenjang, dan pencatatan KIA/Kohort',
    ],
    kemampuanKhusus: [
      'Asuhan antenatal terpadu (ANC), interpretasi partograf WHO, & deteksi dini preeklampsia/perdarahan',
      'Perhitungan usia kehamilan, taksiran berat janin, jadwal imunisasi dasar, & dosis MgSO4/oksitosin',
      'Penatalaksanaan awal komplikasi obstetri-neonatal sesuai kewenangan sebelum rujukan aman',
      'Asuhan persalinan normal (60 langkah APN), IMD, dan resusitasi awal bayi baru lahir',
      'Konseling KB, nifas, ASI eksklusif, serta pemantauan tumbuh kembang balita dan pencegahan stunting',
    ],
    regulasiTerbaruOverride: [
      'Gunakan UU No. 17 Tahun 2023 tentang Kesehatan menggantikan UU No. 4 Tahun 2019 tentang Kebidanan (ketentuan yang dicabut) beserta PP No. 28 Tahun 2024.',
    ],
  },
  {
    id: 'AUDITOR_AHLI_PERTAMA',
    namaJabatan: 'Auditor Ahli Pertama',
    jenjang: 'Ahli Pertama',
    rumpun: 'Pengawasan Intern & Keuangan Negara',
    referensiMenpan: 'Surat MenPANRB No. B/5457/M.SM.01.00/2024 — Rumpun Pengawasan / APIP',
    proporsiHitunganPersen: 60,
    kemampuanUmum: [
      'PP No. 60 Tahun 2008 tentang Sistem Pengendalian Intern Pemerintah (SPIP)',
      'UU No. 20 Tahun 2023 tentang ASN & Kode Etik Auditor Intern Pemerintah Indonesia (AAIPI)',
      'UU No. 17 Tahun 2003 Keuangan Negara & UU No. 15 Tahun 2004 Pemeriksaan Pengelolaan Keuangan Negara',
      'UU Tipikor & tata kelola pencegahan kecurangan (fraud prevention / whistleblower system)',
    ],
    kemampuanKhusus: [
      'Penilaian risiko audit (Audit Risk = Inherent × Control × Detection) dan penentuan materialitas',
      'Audit kinerja (3E: Ekonomis, Efisien, Efektif), sampling statistik audit, & pengujian substantif angka',
      'Investigasi indikasi kerugian negara, selisih pajak/kas bendahara, dan rekonsiliasi aset tetap',
      'Penyusunan Kertas Kerja Audit (KKA) berbasis 5 atribut temuan (Kondisi, Kriteria, Sebab, Akibat, Rekomendasi)',
      'Review laporan keuangan instansi pemerintah (SAP berbasis akrual) dan reviu RKA-KL/RKA-SKPD',
    ],
    regulasiTerbaruOverride: [
      'Gunakan Standar Audit Intern Pemerintah Indonesia terbaru (Peraturan BPKP/AAIPI) dan UU No. 20 Tahun 2023 tentang ASN.',
    ],
  },
  {
    id: 'PENGELOLA_PENGADAAN_BARANG_JASA',
    namaJabatan: 'Pengelola Pengadaan Barang/Jasa Ahli Pertama',
    jenjang: 'Ahli Pertama',
    rumpun: 'Pengadaan Pemerintah & Keuangan',
    referensiMenpan: 'Surat MenPANRB No. B/5457/M.SM.01.00/2024 — Pengadaan Barang/Jasa',
    proporsiHitunganPersen: 55,
    kemampuanUmum: [
      'Perpres No. 16 Tahun 2018 jo. Perpres No. 12 Tahun 2021 tentang Pengadaan Barang/Jasa Pemerintah',
      'Prinsip, etika pengadaan, konflik kepentingan, & TKDN/PDN (Peningkatan Penggunaan Produk Dalam Negeri)',
      'UU No. 20 Tahun 2023 tentang ASN dan pencegahan penyalahgunaan wewenang PBJP',
    ],
    kemampuanKhusus: [
      'Perencanaan pengadaan: identifikasi kebutuhan, penetapan jenis kontrak, & konsolidasi paket',
      'Penyusunan dan evaluasi Harga Perkiraan Sendiri (HPS), TKDN, bea masuk, dan analisis kewajaran harga',
      'Pemilihan penyedia melalui E-Purchasing/E-Katalog v6, Tender/Seleksi, Penunjukan Langsung, & Pengadaan Langsung',
      'Evaluasi penawaran administrasi, teknis (sistem gugur/nilai), biaya, serta perhitungan denda keterlambatan',
      'Pengendalian pelaksanaan kontrak, adendum pekerjaan tambah-kurang (maks. 10%), & serah terima (PHO/FHO)',
    ],
    regulasiTerbaruOverride: [
      'Gunakan Perpres No. 12 Tahun 2021 sebagai perubahan atas Perpres No. 16 Tahun 2018 serta ketentuan PDN/UMK terbaru LKPP.',
    ],
  },
  {
    id: 'ANALIS_SDM_APARATUR_AHLI_PERTAMA',
    namaJabatan: 'Analis SDM Aparatur Ahli Pertama',
    jenjang: 'Ahli Pertama',
    rumpun: 'Manajemen Kepegawaian & ASN',
    referensiMenpan: 'Surat MenPANRB No. B/5457/M.SM.01.00/2024 — Manajemen SDM Aparatur',
    proporsiHitunganPersen: 35,
    kemampuanUmum: [
      'UU No. 20 Tahun 2023 tentang ASN (Penataan Non-ASN, Kesetaraan PNS/PPPK, Digitalisasi SIASN)',
      'PP No. 11 Tahun 2017 jo. PP No. 17 Tahun 2020 tentang Manajemen PNS & PP No. 49/2018 Manajemen PPPK',
      'PP No. 94 Tahun 2021 tentang Disiplin Pegawai Negeri Sipil',
    ],
    kemampuanKhusus: [
      'Analisis Jabatan (Anjab), Analisis Beban Kerja (ABK), dan perhitungan formasi kebutuhan ASN berbasis jam kerja efektif',
      'Manajemen Talenta ASN (9-Box Talent Matrix), perencanaan suksesi, & penerapan Sistem Merit',
      'Evaluasi Kinerja Pegawai sesuai PermenPANRB No. 6 Tahun 2022 (SKP berorientasi hasil & dialog kinerja)',
      'Pengelolaan Jabatan Fungsional & konversi angka kredit sesuai PermenPANRB No. 1 Tahun 2023',
      'Penanganan pelanggaran disiplin ASN (ringan, sedang, berat) sesuai PP No. 94 Tahun 2021',
    ],
    regulasiTerbaruOverride: [
      'WAJIB mengacu UU No. 20 Tahun 2023 tentang ASN (menggantikan UU No. 5/2014), PermenPANRB No. 6 Tahun 2022, dan PermenPANRB No. 1 Tahun 2023.',
    ],
  },
  {
    id: 'PENYULUH_HUKUM_AHLI_PERTAMA',
    namaJabatan: 'Penyuluh Hukum / Analis Hukum Ahli Pertama',
    jenjang: 'Ahli Pertama',
    rumpun: 'Hukum & Perundang-undangan',
    referensiMenpan: 'Surat MenPANRB No. B/5457/M.SM.01.00/2024 — Bidang Hukum',
    proporsiHitunganPersen: 20,
    kemampuanUmum: [
      'UU No. 1 Tahun 2023 tentang Kitab Undang-Undang Hukum Pidana (KUHP Baru Nasional)',
      'UU No. 20 Tahun 2023 tentang ASN & UU No. 16 Tahun 2011 tentang Bantuan Hukum',
      'UU No. 30 Tahun 2014 tentang Administrasi Pemerintahan & Peradilan Tata Usaha Negara',
    ],
    kemampuanKhusus: [
      'Metode penyuluhan hukum partisipatif, identifikasi kebutuhan hukum masyarakat, & pembentukan Desa/Kelurahan Sadar Hukum',
      'Analisis harmonisasi, sinkronisasi vertikal-horizontal peraturan perundang-undangan (UU No. 13/2022)',
      'Penyelesaian sengketa non-litigasi, mediasi komunitas, dan pendampingan hukum warga kurang mampu',
      'Evaluasi kepatuhan hukum lembaga dan analisis dampak regulasi (legal drafting & legal opinion)',
    ],
    regulasiTerbaruOverride: [
      'WAJIB perhatikan pembaruan hukum: UU No. 1 Tahun 2023 (KUHP Nasional), UU No. 1 Tahun 2024 (ITE), UU No. 13 Tahun 2022 (P3), dan UU No. 20 Tahun 2023 (ASN).',
    ],
  },
  {
    id: 'STATISTISI_AHLI_PERTAMA',
    namaJabatan: 'Statistisi Ahli Pertama',
    jenjang: 'Ahli Pertama',
    rumpun: 'Statistik & Satu Data',
    referensiMenpan: 'Surat MenPANRB No. B/5457/M.SM.01.00/2024 — Rumpun Statistisi',
    proporsiHitunganPersen: 65,
    kemampuanUmum: [
      'UU No. 16 Tahun 1997 tentang Statistik & Perpres No. 39 Tahun 2019 tentang Satu Data Indonesia',
      'UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi & kerahasiaan data responden (microdata anonymization)',
      'UU No. 20 Tahun 2023 tentang ASN & Manajemen Data Sektoral',
    ],
    kemampuanKhusus: [
      'Desain survei probabilitas (stratified, cluster, PPS), perhitungan ukuran sampel, margin of error, & bobot sampling',
      'Analisis inferensial: uji hipotesis, ANOVA, regresi linear/logistik, & evaluasi asumsi klasik',
      'Indeks komposit pembangunan (IPM, gini rasio, inflasi IHK Laspeyres, pertumbuhan PDB/PDRB)',
      'Quality assurance data statistik: deteksi outlier, imputasi data hilang, dan penyesuaian musiman (time series)',
    ],
    regulasiTerbaruOverride: [
      'Gunakan Perpres No. 39 Tahun 2019 tentang Satu Data Indonesia, UU No. 27 Tahun 2022 (UU PDP), dan UU No. 20 Tahun 2023 tentang ASN.',
    ],
  },
  {
    id: 'ARSIPARIS_TERAMPIL',
    namaJabatan: 'Arsiparis Terampil',
    jenjang: 'Terampil',
    rumpun: 'Kearsipan & Tata Naskah Dinas',
    referensiMenpan: 'Surat MenPANRB No. B/5457/M.SM.01.00/2024 — Jabatan Fungsional Arsiparis',
    proporsiHitunganPersen: 25,
    kemampuanUmum: [
      'UU No. 43 Tahun 2009 tentang Kearsipan & PP No. 28 Tahun 2012',
      'Peraturan ANRI tentang Tata Naskah Dinas Elektronik (SRIKANDI / SPBE)',
      'UU No. 14 Tahun 2008 tentang Keterbukaan Informasi Publik (klasifikasi informasi terbuka vs dikecualikan)',
    ],
    kemampuanKhusus: [
      'Pemberkasan arsip aktif (filing system, klasifikasi keamanan dan akses arsip dinamis)',
      'Pemindahan arsip inaktif dari unit pengolah ke unit kearsipan berdasarkan Jadwal Retensi Arsip (JRA)',
      'Prosedur penyusutan dan pemusnahan arsip yang telah habis masa retensi serta penyerahan arsip statis',
      'Perhitungan kapasitas ruang simpan boks arsip, rasio penyusutan, dan digitalisasi alih media arsip',
      'Restorasi fisik dasar dan mitigasi bencana arsip vital instansi',
    ],
    regulasiTerbaruOverride: [
      'Gunakan regulasi kearsipan digital nasional terkini (aplikasi umum SRIKANDI / Perpres No. 95/2018 SPBE) dan UU No. 20 Tahun 2023 tentang ASN.',
    ],
  },
];

const GURU_PEDAGOGIK_UMUM_30: string[] = [
  'Kompetensi Pedagogik (30%): Teori belajar (konstruktivisme, kognitivisme, humanistik, behaviorisme) dan karakteristik perkembangan peserta didik',
  'Perencanaan Kurikulum Merdeka (Permendikbudristek No. 12 Tahun 2024): CP, TP, ATP, Modul Ajar, Pembelajaran Mendalam (Deep Learning / UbD), & berdiferensiasi',
  'Asesmen formatif & sumatif, penetapan KKTP, analisis butir soal, umpan balik konstruktif, serta program remedial & pengayaan',
  'Manajemen kelas inklusif, Projek Penguatan Profil Pelajar Pancasila (P5), pencegahan perundungan (TPPK), & etika profesi guru ASN (UU No. 20/2023)',
];

const GURU_SD_BIDANG_STUDI: SkbBidangStudiOption[] = [
  {
    id: 'GURU_SD_PGSD',
    label: 'Guru Kelas SD (PGSD - Lintas 5 Mapel: B. Indonesia, Matematika, IPA, IPS, PPKn)',
    komposisiUmumLabel: '30% Kompetensi Pedagogik (Umum)',
    komposisiKhususLabel: '70% Kompetensi Profesional PGSD (Lintas 5 Mapel SD)',
    fokusUmum: GURU_PEDAGOGIK_UMUM_30,
    lintasMapel: ['Bahasa Indonesia SD', 'Matematika SD', 'IPA SD', 'IPS SD', 'PPKn SD'],
    fokusKhusus: [
      'Bahasa Indonesia SD: Literasi membaca teks fiksi/nonfiksi, ide pokok, kalimat efektif, EYD V, & keterampilan menyimak-berbicara-menulis anak SD',
      'Matematika SD: Bilangan cacah, pecahan, desimal, persen, KPK/FPB, perbandingan/skala, keliling-luas-volume bangun datar/ruang, & penyajian data/rata-rata',
      'IPA SD: Ciri makhluk hidup & ekosistem, sistem organ manusia (pernapasan, pencernaan, peredaran darah), wujud & perubahan benda, gaya/energi/listrik/cahaya, & tata surya',
      'IPS SD: Kenampakan alam & peta Indonesia, keragaman sosial budaya, kegiatan ekonomi produksi-distribusi-konsumsi, & sejarah perjuangan kemerdekaan RI',
      'PPKn SD: Pengamalan sila Pancasila dalam kehidupan sehari-hari, hak dan kewajiban di rumah/sekolah, UUD NRI 1945 dasar, & persatuan dalam Bhinneka Tunggal Ika',
    ],
    ringkasanCakupan:
      '30% Pedagogik & Kurikulum Merdeka SD + 70% Profesional PGSD Lintas 5 Mapel Utama (Bahasa Indonesia, Matematika, IPA, IPS, dan PPKn tingkat SD).',
  },
  {
    id: 'GURU_SD_PAI',
    label: 'Pendidikan Agama Islam (PAI)',
    komposisiUmumLabel: '30% Kompetensi Pedagogik (Umum)',
    komposisiKhususLabel: '70% Kompetensi Profesional PAI SD',
    fokusUmum: GURU_PEDAGOGIK_UMUM_30,
    fokusKhusus: [
      'Al-Qur’an & Hadis SD: Hukum tajwid dasar (nun sukun/tanwin, mim sukun, mad, qalqalah), hafalan & pemahaman surah pendek pilihan, serta hadis akhlak mulia',
      'Akidah Akhlak SD: Rukun Iman, Asmaul Husna, teladan nabi dan rasul, serta pembiasaan akhlak terpuji (jujur, amanah, hormat kepada orang tua/guru)',
      'Fikih Ibadah SD: Ketentuan thaharah (wudhu, tayamum, mandi wajib), tata cara shalat wajib & sunnah, puasa Ramadan, zakat fitrah, serta ibadah haji dasar',
      'Sejarah Kebudayaan Islam (SKI) SD: Sirah Nabi Muhammad SAW periode Makkah-Madinah, kisah teladan Khulafaur Rasyidin, & penguatan moderasi beragama di sekolah dasar',
    ],
    ringkasanCakupan:
      '30% Pedagogik PAI & Kurikulum Merdeka + 70% Profesional PAI SD (Al-Qur’an Hadis/Tajwid, Akidah Akhlak, Fikih Ibadah, SKI, dan Moderasi Beragama).',
  },
  {
    id: 'GURU_SD_KRISTEN',
    label: 'Pendidikan Agama Kristen',
    komposisiUmumLabel: '30% Kompetensi Pedagogik (Umum)',
    komposisiKhususLabel: '70% Kompetensi Profesional PAK SD',
    fokusUmum: GURU_PEDAGOGIK_UMUM_30,
    fokusKhusus: [
      'Pengetahuan Alkitab Perjanjian Lama & Perjanjian Baru (kisah penciptaan, tokoh iman, ajaran dan mukjizat Yesus Kristus untuk konteks anak SD)',
      'Teologi & Dogma Dasar Kristen: Allah Pencipta, Penyelamat, dan Pemelihara (Tritunggal), doa Bapa Kami, serta makna Pengakuan Iman Rasuli',
      'Etika Kristen & Karakter Anak SD: Kasih terhadap Tuhan dan sesama, pengampunan, kejujuran, kerendahan hati, & tanggung jawab menjaga ciptaan Tuhan',
      'Peribadahan & Sejarah Gereja Dasar: Makna sakramen baptisan/perjamuan, hari raya gerejawi, & sikap toleransi di lingkungan sekolah majemuk',
    ],
    ringkasanCakupan:
      '30% Pedagogik PAK & Kurikulum Merdeka + 70% Profesional Pendidikan Agama Kristen SD (Alkitab PL/PB, Dogma Dasar, Etika Kasih Kristiani, dan Ibadah/Toleransi).',
  },
  {
    id: 'GURU_SD_KATOLIK',
    label: 'Pendidikan Agama Katolik',
    komposisiUmumLabel: '30% Kompetensi Pedagogik (Umum)',
    komposisiKhususLabel: '70% Kompetensi Profesional PAKat SD',
    fokusUmum: GURU_PEDAGOGIK_UMUM_30,
    fokusKhusus: [
      'Kitab Suci & Tradisi Suci Gereja Katolik: Kisah keselamatan PL-PB, sabda dan karya Yesus Kristus, serta teladan Bunda Maria dan orang kudus',
      'Liturgi & Tujuh Sakramen Gereja Katolik (khususnya Sakramen Inisiasi: Baptis, Ekaristi, Krisma, serta Sakramen Tobat bagi siswa SD)',
      'Ajaran Moral Katolik: Sepuluh Perintah Allah, Sabda Bahagia, suara hati, pertobatan, & pelayanan kasih dalam hidup bermasyarakat',
      'Hidup Menggereja & Dialog Kebangsaan: Peran anak Katolik sebagai warga Gereja dan warga negara Indonesia berlandaskan kasih dan toleransi',
    ],
    ringkasanCakupan:
      '30% Pedagogik Katolik & Kurikulum Merdeka + 70% Profesional Pendidikan Agama Katolik SD (Kitab Suci, Liturgi & Sakramen, Moral Katolik, dan Hidup Menggereja).',
  },
  {
    id: 'GURU_SD_HINDU',
    label: 'Pendidikan Agama Hindu',
    komposisiUmumLabel: '30% Kompetensi Pedagogik (Umum)',
    komposisiKhususLabel: '70% Kompetensi Profesional PAH SD',
    fokusUmum: GURU_PEDAGOGIK_UMUM_30,
    fokusKhusus: [
      'Sraddha (Panca Sraddha): Keimanan terhadap Ida Sang Hyang Widhi Wasa, Atman, Karmaphala, Samsara, dan Moksa dalam bahasa konkret anak SD',
      'Susila (Etika Hindu): Tri Kaya Parisudha, Tat Twam Asi, Catur Paramita, Tri Hita Karana, dan Sad Ripu dalam pergaulan siswa SD',
      'Acara & Kitab Suci Weda: Makna hari suci keagamaan Hindu (Galungan, Kuningan, Nyepi, Saraswati), Tri Sandhya, Panca Yajna, serta kisah Itihasa (Ramayana & Mahabharata)',
      'Sejarah Perkembangan Agama Hindu di Nusantara & pengamalan kerukunan umat beragama di sekolah dasar',
    ],
    ringkasanCakupan:
      '30% Pedagogik Hindu & Kurikulum Merdeka + 70% Profesional Pendidikan Agama Hindu SD (Panca Sraddha, Tri Kaya Parisudha, Tri Hita Karana, Hari Suci & Itihasa).',
  },
  {
    id: 'GURU_SD_BUDDHA',
    label: 'Pendidikan Agama Buddha',
    komposisiUmumLabel: '30% Kompetensi Pedagogik (Umum)',
    komposisiKhususLabel: '70% Kompetensi Profesional PAB SD',
    fokusUmum: GURU_PEDAGOGIK_UMUM_30,
    fokusKhusus: [
      'Riwayat Hidup Buddha Gautama (Siddhattha Gotama), Tiratana (Buddha, Dhamma, Sangha), dan makna hari raya Waisak, Asadha, Kathina, serta Magha Puja',
      'Ajaran Dasar Dhamma SD: Empat Kebenaran Mulia (Cattari Ariya Saccani), Jalan Mulia Berunsur Delapan, hukum Karma, dan kisah Jataka teladan moral',
      'Sila & Brahmavihara: Pengamalan Pancasila Buddhis, Metta (cinta kasih), Karuna (welas asih), Mudita, dan Upekkha di sekolah dan keluarga',
      'Tata cara Puja Bakti dasar, sikap Anjali/Namaskara, meditasi kesadaran napas sederhana (Anapanasati) untuk konsentrasi siswa SD',
    ],
    ringkasanCakupan:
      '30% Pedagogik Buddhis & Kurikulum Merdeka + 70% Profesional Pendidikan Agama Buddha SD (Riwayat Buddha, Tiratana, Dhamma, Pancasila Buddhis & Brahmavihara).',
  },
  {
    id: 'GURU_SD_PJOK',
    label: 'Pendidikan Jasmani, Olahraga, dan Kesehatan (PJOK)',
    komposisiUmumLabel: '30% Kompetensi Pedagogik (Umum)',
    komposisiKhususLabel: '70% Kompetensi Profesional PJOK SD',
    fokusUmum: GURU_PEDAGOGIK_UMUM_30,
    fokusKhusus: [
      'Pengembangan gerak dasar fundamental anak SD: pola gerak lokomotor, non-lokomotor, & manipulatif serta literasi fisik',
      'Pembelajaran cabang olahraga adaptif SD: permainan bola besar & bola kecil, atletik dasar (lari, lompat, lempar), senam lantai/ketangkasan, gerak berirama, & pengenalan aktivitas air',
      'Anatomi-fisiologi olahraga anak SD, pengukuran komponen kebugaran jasmani siswa, dan prinsip beban latihan aman sesuai usia',
      'Pendidikan kesehatan sekolah dasar: gizi seimbang anak usia sekolah, PHBS, keselamatan diri, pencegahan cedera olahraga, & pertolongan pertama (P3K/RICE)',
    ],
    ringkasanCakupan:
      '30% Pedagogik PJOK & Keamanan Gerak + 70% Profesional PJOK SD (Gerak Dasar Lokomotor/Manipulatif, Permainan/Atletik/Senam/Renang SD, Kebugaran Jasmani, Gizi & P3K).',
  },
  {
    id: 'GURU_SD_BAHASA_INGGRIS',
    label: 'Bahasa Inggris SD',
    komposisiUmumLabel: '30% Pedagogik (TEYL & Kurikulum Merdeka)',
    komposisiKhususLabel: '70% Profesional Bahasa Inggris SD (Soal Profesional dalam Bahasa Inggris)',
    requiresEnglishKhusus: true,
    fokusUmum: [
      ...GURU_PEDAGOGIK_UMUM_30,
      'Pedagogi Teaching English to Young Learners (TEYL): Total Physical Response (TPR), phonics, storytelling, songs, & game-based learning untuk siswa SD',
    ],
    fokusKhusus: [
      'Elementary English Grammar & Usage in Context: Simple Present, Present Continuous, Simple Past, countable/uncountable nouns, prepositions of place/time, & degrees of comparison',
      'Vocabulary & Daily Classroom Expressions: Greetings, classroom instructions, family, animals, hobbies, time, weather, & functional dialogues for primary students',
      'Reading Comprehension & Text Genres (Primary Level): Short descriptive texts, simple procedural instructions, notices, invitations, & picture-cued stories',
      'Phonetics, Phonics, & Primary Assessment Design: Minimal pairs, pronunciation teaching, diagnostic listening/speaking tasks, & error analysis in young learner writing',
    ],
    ringkasanCakupan:
      '30% Pedagogik TEYL (Bahasa Indonesia) + 70% Profesional Bahasa Inggris SD (Soal & opsi segmen Profesional dalam Bahasa Inggris: Grammar, Vocabulary, Reading, & TEYL Instruction).',
  },
  {
    id: 'GURU_SD_SBDP',
    label: 'Seni Budaya dan Prakarya (SBdP)',
    komposisiUmumLabel: '30% Kompetensi Pedagogik (Umum)',
    komposisiKhususLabel: '70% Kompetensi Profesional SBdP SD',
    fokusUmum: GURU_PEDAGOGIK_UMUM_30,
    fokusKhusus: [
      'Seni Rupa SD: Unsur & prinsip seni rupa (garis, warna primer/sekunder, tekstur, komposisi), gambar ekspresi/ilustrasi, kolase, montase, mozaik, & karya 3 dimensi',
      'Seni Musik SD: Unsur musik (tempo, dinamika, birama, tinggi rendah nada), notasi angka/balok dasar, lagu wajib/daerah, serta alat musik ritmis dan melodis',
      'Seni Tari SD: Gerak tari kreasi daerah, wiraga-wirama-wirasa dasar, properti tari anak, & penguasaan pola lantai tari kelompok',
      'Prakarya & Kerajinan SD: Pengolahan bahan alam, bahan buatan, & barang bekas ramah lingkungan (anyaman, teknik lipat/gunting/tempel) untuk melatih motorik halus',
    ],
    ringkasanCakupan:
      '30% Pedagogik Seni & Ekspresi Kreatif + 70% Profesional SBdP SD (Seni Rupa 2D/3D, Seni Musik & Notasi, Seni Tari & Pola Lantai, dan Prakarya Bahan Alam/Buatan).',
  },
];

const GURU_SMP_BIDANG_STUDI: SkbBidangStudiOption[] = [
  {
    id: 'GURU_SMP_MATEMATIKA',
    label: 'Matematika SMP',
    komposisiUmumLabel: '30% Kompetensi Pedagogik (Umum)',
    komposisiKhususLabel: '70% Kompetensi Profesional Matematika SMP',
    fokusUmum: GURU_PEDAGOGIK_UMUM_30,
    fokusKhusus: [
      'Bilangan & Aljabar SMP: Bilangan berpangkat & bentuk akar, SPLDV, persamaan/fungsi kuadrat, pola barisan, & aritmetika sosial',
      'Geometri & Pengukuran: Teorema Pythagoras, kesebangunan & kekongruenan, garis & sudut, lingkaran, serta bangun ruang sisi datar dan lengkung',
      'Statistika & Peluang SMP: Ukuran pemusatan/penyebaran data, interpretasi grafik, serta peluang teoretik dan empirik',
      'Penalaran matematis HOTS, pemodelan masalah kontekstual, dan remediasi miskonsepsi aljabar siswa Fase D',
    ],
    ringkasanCakupan:
      '30% Pedagogik Fase D + 70% Profesional Matematika SMP (Aljabar/SPLDV/Kuadrat, Geometri & Pythagoras, Kesebangunan, Statistika & Peluang).',
  },
  {
    id: 'GURU_SMP_BAHASA_INDONESIA',
    label: 'Bahasa Indonesia SMP',
    komposisiUmumLabel: '30% Kompetensi Pedagogik (Umum)',
    komposisiKhususLabel: '70% Kompetensi Profesional Bahasa Indonesia SMP',
    fokusUmum: GURU_PEDAGOGIK_UMUM_30,
    fokusKhusus: [
      'Analisis Genre Teks Fase D: Teks deskripsi, narasi/fantasi, prosedur, laporan hasil observasi, berita, iklan/slogan/poster, teks eksposisi, persuasi, & tanggapan',
      'Apresiasi Sastra SMP: Unsur intrinsik/ekstrinsik puisi, cerpen, fabel, drama, dan majas/citraan',
      'Kebahasaan & Penyuntingan: Morfologi, sintaksis kalimat majemuk, kohesi-koherensi paragraf, & kaidah EYD V / PUEBI',
    ],
    ringkasanCakupan:
      '30% Pedagogik Fase D + 70% Profesional Bahasa Indonesia SMP (Genre Teks Kurikulum Merdeka, Sastra, Kaidah Kebahasaan & EYD V).',
  },
  {
    id: 'GURU_SMP_BAHASA_INGGRIS',
    label: 'Bahasa Inggris SMP',
    komposisiUmumLabel: '30% Pedagogik (Bahasa Indonesia)',
    komposisiKhususLabel: '70% Profesional Bahasa Inggris SMP (Soal Profesional dalam Bahasa Inggris)',
    requiresEnglishKhusus: true,
    fokusUmum: GURU_PEDAGOGIK_UMUM_30,
    fokusKhusus: [
      'Phase D Text Genres: Descriptive, Recount, Narrative, Procedure, Report, Notice/Announcement, & Short Functional Texts',
      'Applied English Grammar: Tenses (Present/Past/Perfect/Future), Passive Voice, Modal Verbs, Conditional Type 1, Reported Speech, & Connectors',
      'Reading Comprehension & Discourse Analysis: Main idea, implicit meaning, reference, communicative purpose, & lexical inference',
      'Communicative Language Teaching (CLT), Genre-Based Approach (BKOF, MOT, JCOT, ICOT), & authentic assessment rubrics',
    ],
    ringkasanCakupan:
      '30% Pedagogik Bahasa Inggris Fase D + 70% Profesional Bahasa Inggris SMP (Soal & opsi segmen Profesional ditulis dalam Bahasa Inggris).',
  },
  {
    id: 'GURU_SMP_IPA',
    label: 'IPA Terpadu SMP',
    komposisiUmumLabel: '30% Kompetensi Pedagogik (Umum)',
    komposisiKhususLabel: '70% Kompetensi Profesional IPA Terpadu SMP',
    fokusUmum: GURU_PEDAGOGIK_UMUM_30,
    fokusKhusus: [
      'Fisika SMP: Besaran & pengukuran, kalor & pemuaian, gerak & Hukum Newton, usaha-energi-pesawat sederhana, getaran-gelombang-optik, listrik dinamis & kemagnetan',
      'Kimia SMP: Zat & perubahannya, unsur-senyawa-campuran, pemisahan campuran, asam-basa-garam, atom/ion/molekul, & zat aditif',
      'Biologi SMP: Klasifikasi makhluk hidup, sel-jaringan, sistem organ manusia, pewarisan sifat (Mendel), bioteknologi dasar, & ekologi lingkungan',
      'Metode ilmiah, keselamatan laboratorium IPA SMP, dan analisis data eksperimen berbasis tabel/grafik',
    ],
    ringkasanCakupan:
      '30% Pedagogik Inkuiri IPA Fase D + 70% Profesional IPA Terpadu SMP (Fisika, Kimia, Biologi, & Eksperimen Ilmiah).',
  },
  {
    id: 'GURU_SMP_IPS',
    label: 'IPS Terpadu SMP',
    komposisiUmumLabel: '30% Kompetensi Pedagogik (Umum)',
    komposisiKhususLabel: '70% Kompetensi Profesional IPS Terpadu SMP',
    fokusUmum: GURU_PEDAGOGIK_UMUM_30,
    fokusKhusus: [
      'Geografi SMP: Interaksi keruangan, kondisi geografis Indonesia & ASEAN, peta & skala, serta dinamika kependudukan dan mitigasi bencana',
      'Ekonomi SMP: Kelangkaan & kebutuhan, permintaan-penawaran-harga pasar, lembaga keuangan, perdagangan internasional, & ekonomi kreatif',
      'Sosiologi & Antropologi SMP: Interaksi sosial, mobilitas sosial, pluralitas budaya, konflik & integrasi sosial',
      'Sejarah SMP: Masa praaksara, kerajaan Hindu-Buddha-Islam, kolonialisme, pergerakan nasional, hingga kemerdekaan dan reformasi',
    ],
    ringkasanCakupan:
      '30% Pedagogik IPS Fase D + 70% Profesional IPS Terpadu SMP (Geografi, Ekonomi, Sosiologi, dan Sejarah Indonesia).',
  },
  {
    id: 'GURU_SMP_PPKN',
    label: 'Pendidikan Pancasila / PPKn SMP',
    komposisiUmumLabel: '30% Kompetensi Pedagogik (Umum)',
    komposisiKhususLabel: '70% Kompetensi Profesional PPKn SMP',
    fokusUmum: GURU_PEDAGOGIK_UMUM_30,
    fokusKhusus: [
      'Pancasila sebagai dasar negara, pandangan hidup, dan ideologi terbuka dalam kehidupan bermasyarakat',
      'UUD NRI Tahun 1945: Sejarah perumusan, makna Pembukaan, hierarki peraturan perundang-undangan (UU No. 13/2022), & kelembagaan negara',
      'Bhinneka Tunggal Ika, kesadaran bela negara, hak dan kewajiban warga negara, serta penyelesaian konflik keberagaman secara konstitusional',
    ],
    ringkasanCakupan:
      '30% Pedagogik Kewarganegaraan + 70% Profesional PPKn SMP (Pancasila, UUD 1945, Tata Hukum Nasional, & Bhinneka Tunggal Ika).',
  },
  {
    id: 'GURU_SMP_PJOK',
    label: 'Pendidikan Jasmani, Olahraga, dan Kesehatan (PJOK) SMP',
    komposisiUmumLabel: '30% Kompetensi Pedagogik (Umum)',
    komposisiKhususLabel: '70% Kompetensi Profesional PJOK SMP',
    fokusUmum: GURU_PEDAGOGIK_UMUM_30,
    fokusKhusus: [
      'Keterampilan gerak spesifik permainan bola besar (sepak bola, basket, voli) dan bola kecil (bulu tangkis, tenis meja)',
      'Atletik remaja (sprint, lari jarak menengah, lompat jauh, tolak peluru), bela diri pencak silat, senam lantai/irama, & renang gaya bebas/dada',
      'Program latihan kebugaran jasmani remaja (VO2Max, kelenturan, kekuatan), pencegahan cedera, NAPZA, & pendidikan kesehatan reproduksi remaja',
    ],
    ringkasanCakupan:
      '30% Pedagogik PJOK Fase D + 70% Profesional PJOK SMP (Teknik & Taktik Olahraga, Atletik, Kebugaran Jasmani, & Kesehatan Remaja).',
  },
  {
    id: 'GURU_SMP_AGAMA',
    label: 'Pendidikan Agama (PAI / Kristen / Katolik / Hindu / Buddha) SMP',
    komposisiUmumLabel: '30% Kompetensi Pedagogik (Umum)',
    komposisiKhususLabel: '70% Kompetensi Profesional Pendidikan Agama SMP',
    fokusUmum: GURU_PEDAGOGIK_UMUM_30,
    fokusKhusus: [
      'Pendalaman kitab suci dan kaidah keagamaan sesuai konteks kehidupan remaja Fase D',
      'Pembentukan karakter etis-spiritual remaja, etika bermedia sosial, dan pencegahan perilaku menyimpang',
      'Ibadah/liturgi dan moderasi beragama dalam masyarakat multikultural Indonesia',
    ],
    ringkasanCakupan:
      '30% Pedagogik Agama Fase D + 70% Profesional Pendidikan Agama SMP (Pendalaman Kitab Suci, Akhlak/Moral Remaja, Ibadah, & Moderasi Beragama).',
  },
  {
    id: 'GURU_SMP_BK',
    label: 'Bimbingan dan Konseling (BK) SMP',
    komposisiUmumLabel: '30% Kompetensi Pedagogik (Umum)',
    komposisiKhususLabel: '70% Kompetensi Profesional BK SMP',
    fokusUmum: GURU_PEDAGOGIK_UMUM_30,
    fokusKhusus: [
      'Asesmen kebutuhan peserta didik SMP (AKPD, sosiometri, inventori tugas perkembangan remaja)',
      'Layanan 4 bidang BK (Pribadi, Sosial, Belajar, Karier) sesuai POP BK & Permendikbud No. 111/2014',
      'Pendekatan konseling individual/kelompok (CBT, SFBC, Person-Centered), penanganan perundungan, & konferensi kasus',
    ],
    ringkasanCakupan:
      '30% Pedagogik & Perlindungan Remaja + 70% Profesional Bimbingan & Konseling SMP (Asesmen BK, Layanan Responsif/Klasikal, Teknik Konseling, & Etika BK).',
  },
  {
    id: 'GURU_SMP_INFORMATIKA_SENI',
    label: 'Informatika / Seni Budaya / Prakarya SMP',
    komposisiUmumLabel: '30% Kompetensi Pedagogik (Umum)',
    komposisiKhususLabel: '70% Kompetensi Profesional Informatika & Seni Budaya SMP',
    fokusUmum: GURU_PEDAGOGIK_UMUM_30,
    fokusKhusus: [
      'Berpikir komputasional (dekomposisi, pengenalan pola, abstraksi, algoritma), sistem komputer, jaringan internet, & literasi/etika keamanan digital (UU PDP/ITE)',
      'Analisis data terstruktur, pemrograman visual/blok dasar (Scratch/Blockly) hingga logika pemrograman prosedural',
      'Konsep berkarya seni rupa/musik/tari/teater & rekayasa/pengolahan prakarya berbasis kearifan lokal',
    ],
    ringkasanCakupan:
      '30% Pedagogik Fase D + 70% Profesional Informatika, Berpikir Komputasional, Literasi Digital, & Seni/Prakarya SMP.',
  },
];

const GURU_SMA_SMK_BIDANG_STUDI: SkbBidangStudiOption[] = [
  {
    id: 'GURU_SMA_MATEMATIKA',
    label: 'Matematika SMA/SMK',
    komposisiUmumLabel: '30% Kompetensi Pedagogik (Umum)',
    komposisiKhususLabel: '70% Kompetensi Profesional Matematika SMA/SMK',
    fokusUmum: GURU_PEDAGOGIK_UMUM_30,
    fokusKhusus: [
      'Aljabar Lanjut & Fungsi: Matriks, determinan/invers, program linear, barisan-deret tak hingga, fungsi komposisi-invers, & polinomial',
      'Trigonometri, Geometri Analitik & Transformasi: Identitas/persamaan trigonometri, lingkaran/irisan kerucut, vektor, & dimensi tiga',
      'Kalkulus & Peluang: Limit, turunan (optimasi/gradien), integral tak tentu-tentu, kaidah pencacahan, distribusi binomial/normal, & statistika inferensial dasar',
    ],
    ringkasanCakupan:
      '30% Pedagogik Fase E–F + 70% Profesional Matematika SMA/SMK (Matriks, Program Linear, Trigonometri, Dimensi Tiga, Kalkulus Limit-Turunan-Integral, & Peluang).',
  },
  {
    id: 'GURU_SMA_BAHASA_INDONESIA',
    label: 'Bahasa Indonesia SMA/SMK',
    komposisiUmumLabel: '30% Kompetensi Pedagogik (Umum)',
    komposisiKhususLabel: '70% Kompetensi Profesional Bahasa Indonesia SMA/SMK',
    fokusUmum: GURU_PEDAGOGIK_UMUM_30,
    fokusKhusus: [
      'Teks Kompleks Fase E–F: Laporan hasil observasi, eksposisi, anekdot, negosiasi, teks editorial, karya tulis ilmiah, resensi, & surat lamaran kerja',
      'Kajian Sastra & Kritik Esai: Hikayat, puisi modern, novel, naskah drama, dan penyusunan esai/kritik sastra',
      'Linguistik Terapan & Penulisan Akademik: Penalaran logis kalimat, paragraf argumentatif, sitasi ilmiah, dan penyuntingan EYD V',
    ],
    ringkasanCakupan:
      '30% Pedagogik Fase E–F + 70% Profesional Bahasa Indonesia SMA/SMK (Teks Akademik/Editorial/Negosiasi, Sastra & Kritik, Linguistik & EYD V).',
  },
  {
    id: 'GURU_SMA_BAHASA_INGGRIS',
    label: 'Bahasa Inggris SMA/SMK',
    komposisiUmumLabel: '30% Pedagogik (Bahasa Indonesia)',
    komposisiKhususLabel: '70% Profesional Bahasa Inggris SMA/SMK (Soal Profesional dalam Bahasa Inggris)',
    requiresEnglishKhusus: true,
    fokusUmum: GURU_PEDAGOGIK_UMUM_30,
    fokusKhusus: [
      'Advanced Text Genres (Phase E–F): Analytical Exposition, Hortatory Exposition, Discussion, Explanation, News Item, Review, & Business/ESP Correspondence for SMK',
      'Advanced Grammar & Syntax: Subjunctive, Inversion, Complex Clauses, Participle Clauses, Conditionals Type 2 & 3, and Academic Vocabulary',
      'Critical Reading & Literary Appreciation: Author’s tone/bias, rhetorical devices, inference, summarizing complex passages, & pragmatics',
      'Curriculum Design & HOTS Assessment: Task-Based Language Teaching (TBLT), CEFR B1–B2 benchmarking, and rubric construction',
    ],
    ringkasanCakupan:
      '30% Pedagogik Fase E–F + 70% Profesional Bahasa Inggris SMA/SMK (Soal & opsi segmen Profesional ditulis dalam Bahasa Inggris tingkat lanjut/CEFR B1–B2).',
  },
  {
    id: 'GURU_SMA_FISIKA',
    label: 'Fisika SMA/SMK',
    komposisiUmumLabel: '30% Kompetensi Pedagogik (Umum)',
    komposisiKhususLabel: '70% Kompetensi Profesional Fisika SMA/SMK',
    fokusUmum: GURU_PEDAGOGIK_UMUM_30,
    fokusKhusus: [
      'Mekanika & Termodinamika: Kinematika/dinamika rotasi, kesetimbangan benda tegar, fluida statis-dinamis, teori kinetik gas, & hukum termodinamika (mesin Carnot)',
      'Gelombang, Optik, Listrik & Magnet: Efek Doppler, interferensi-difraksi cahaya, elektrostatika, rangkaian RLC AC/DC, & induksi elektromagnetik Faraday-Lenz',
      'Fisika Modern & Kuantum Dasar: Relativitas khusus, efek fotolistrik, spektrum atom hidrogen, & peluruhan radioaktif',
    ],
    ringkasanCakupan:
      '30% Pedagogik Laboratorium Fisika + 70% Profesional Fisika SMA/SMK (Mekanika, Fluida, Termodinamika, Listrik-Magnet-RLC, Optik, & Fisika Modern).',
  },
  {
    id: 'GURU_SMA_KIMIA',
    label: 'Kimia SMA/SMK',
    komposisiUmumLabel: '30% Kompetensi Pedagogik (Umum)',
    komposisiKhususLabel: '70% Kompetensi Profesional Kimia SMA/SMK',
    fokusUmum: GURU_PEDAGOGIK_UMUM_30,
    fokusKhusus: [
      'Struktur Atom, Ikatan Kimia, & Stoikiometri: Konfigurasi elektron, bentuk molekul VSEPR, hukum dasar kimia, pereaksi pembatas, & sifat koligatif larutan',
      'Termokimia, Laju Reaksi & Kesetimbangan: Entalpi (Hess), orde reaksi, Kc/Kp & asas Le Chatelier, pH asam-basa, penyangga, hidrolisis, & Ksp',
      'Elektrokimia & Kimia Organik: Penyetaraan redoks, sel Volta/elektrolisis (Faraday), tata nama senyawa karbon, isomer, makromolekul, & kimia hijau (green chemistry)',
    ],
    ringkasanCakupan:
      '30% Pedagogik Eksperimen Kimia + 70% Profesional Kimia SMA/SMK (Stoikiometri, Termokimia, Kesetimbangan, Asam-Basa/Penyangga, Redoks-Elektrokimia, & Kimia Organik).',
  },
  {
    id: 'GURU_SMA_BIOLOGI',
    label: 'Biologi SMA/SMK',
    komposisiUmumLabel: '30% Kompetensi Pedagogik (Umum)',
    komposisiKhususLabel: '70% Kompetensi Profesional Biologi SMA/SMK',
    fokusUmum: GURU_PEDAGOGIK_UMUM_30,
    fokusKhusus: [
      'Biologi Sel & Metabolisme: Transpor membran, struktur organel, enzim, respirasi aerob-anaerob, dan fotosintesis reaksi terang-gelap (Calvin)',
      'Genetika Molekuler & Hereditas: DNA-RNA, sintesis protein, pembelahan mitosis-meiosis, hukum Mendel & penyimpangan semu, mutasi, serta bioteknologi modern',
      'Fisiologi Sistem Organ, Evolusi & Ekologi: Homeostasis manusia, sistem imun, mekanisme evolusi (Hardy-Weinberg), dan konservasi keanekaragaman hayati',
    ],
    ringkasanCakupan:
      '30% Pedagogik Inkuiri Biologi + 70% Profesional Biologi SMA/SMK (Sel & Enzim, Metabolisme, Genetika Molekuler & Mendel, Fisiologi, Evolusi & Ekologi).',
  },
  {
    id: 'GURU_SMA_SEJARAH',
    label: 'Sejarah SMA/SMK',
    komposisiUmumLabel: '30% Kompetensi Pedagogik (Umum)',
    komposisiKhususLabel: '70% Kompetensi Profesional Sejarah SMA/SMK',
    fokusUmum: GURU_PEDAGOGIK_UMUM_30,
    fokusKhusus: [
      'Konsep & Metode Sejarah: Diakronik-sinkronik, heuristik, verifikasi/kritik sumber, interpretasi, dan historiografi Indonesia',
      'Sejarah Indonesia: Nusantara masa kerajaan maritim-agraris, perlawanan terhadap kolonialisme, pergerakan nasional, Proklamasi, Demokrasi Liberal-Terpimpin, Orde Baru, hingga Reformasi',
      'Sejarah Dunia & Keterkaitannya dengan Indonesia: Peradaban kuno, Revolusi Industri, PD I/II, Perang Dingin, & peran Indonesia dalam GNB/ASEAN/PBB',
    ],
    ringkasanCakupan:
      '30% Pedagogik Sejarah Kritis + 70% Profesional Sejarah SMA/SMK (Metodologi Historiografi, Sejarah Nusantara–Reformasi, & Sejarah Dunia Kontemporer).',
  },
  {
    id: 'GURU_SMA_GEOGRAFI',
    label: 'Geografi SMA',
    komposisiUmumLabel: '30% Kompetensi Pedagogik (Umum)',
    komposisiKhususLabel: '70% Kompetensi Profesional Geografi SMA',
    fokusUmum: GURU_PEDAGOGIK_UMUM_30,
    fokusKhusus: [
      'Geografi Fisik: Dinamika litosfer, atmosfer/iklim (Koppen, Schmidt-Ferguson), hidrosfer, & biosfer flora-fauna Indonesia',
      'Geografi Manusia & Wilayah: Dinamika kependudukan, pola keruangan desa-kota, teori pusat pertumbuhan, & negara maju-berkembang',
      'Penginderaan Jauh, SIG & Mitigasi Bencana: Interpretasi citra/peta topografi (kontur, skala), analisis spasial SIG, & manajemen risiko bencana',
    ],
    ringkasanCakupan:
      '30% Pedagogik Spasial + 70% Profesional Geografi SMA (Litosfer-Atmosfer-Hidrosfer, Kependudukan & Wilayah, Penginderaan Jauh/SIG, & Mitigasi Bencana).',
  },
  {
    id: 'GURU_SMA_EKONOMI',
    label: 'Ekonomi & Akuntansi SMA/SMK',
    komposisiUmumLabel: '30% Kompetensi Pedagogik (Umum)',
    komposisiKhususLabel: '70% Kompetensi Profesional Ekonomi & Akuntansi SMA/SMK',
    fokusUmum: GURU_PEDAGOGIK_UMUM_30,
    fokusKhusus: [
      'Ekonomi Mikro & Makro: Elastisitas, struktur pasar, pendapatan nasional (PDB/GNP), inflasi, indeks harga, pengangguran, & kebijakan moneter-fiskal APBN',
      'Ekonomi Internasional & Lembaga Keuangan: Kurs valuta asing, neraca pembayaran, bank sentral/OJK, pasar modal, & manajemen koperasi/BUMN',
      'Akuntansi Perusahaan Jasa & Dagang: Persamaan dasar akuntansi, jurnal umum/khusus, buku besar, jurnal penyesuaian, HPP, & laporan keuangan',
    ],
    ringkasanCakupan:
      '30% Pedagogik Ekonomi + 70% Profesional Ekonomi & Akuntansi SMA/SMK (Mikro/Makro, Kebijakan Fiskal-Moneter, Perdagangan Internasional, & Siklus Akuntansi).',
  },
  {
    id: 'GURU_SMA_SOSIOLOGI',
    label: 'Sosiologi SMA',
    komposisiUmumLabel: '30% Kompetensi Pedagogik (Umum)',
    komposisiKhususLabel: '70% Kompetensi Profesional Sosiologi SMA',
    fokusUmum: GURU_PEDAGOGIK_UMUM_30,
    fokusKhusus: [
      'Teori Sosiologi Klasik-Modern, nilai-norma, sosialisasi, & dinamika kelompok sosial dalam masyarakat digital',
      'Struktur Sosial, Stratifikasi, Diferensiasi, Konflik Sosial, Integrasi, & Perubahan Sosial akibat globalisasi',
      'Metodologi Penelitian Sosial: Perumusan masalah, teknik sampling, instrumen wawancara/angket, & pemberdayaan komunitas berbasis kearifan lokal',
    ],
    ringkasanCakupan:
      '30% Pedagogik Sosial Kritis + 70% Profesional Sosiologi SMA (Teori Sosiologi, Stratifikasi & Perubahan Sosial, Resolusi Konflik, & Penelitian Sosial).',
  },
  {
    id: 'GURU_SMA_PPKN',
    label: 'Pendidikan Pancasila / PPKn SMA/SMK',
    komposisiUmumLabel: '30% Kompetensi Pedagogik (Umum)',
    komposisiKhususLabel: '70% Kompetensi Profesional PPKn SMA/SMK',
    fokusUmum: GURU_PEDAGOGIK_UMUM_30,
    fokusKhusus: [
      'Sistem ketatanegaraan Indonesia pasca amandemen UUD 1945, check and balances, otonomi daerah, dan good governance',
      'Perlindungan HAM, sistem hukum & peradilan di Indonesia, anti-korupsi, serta kewenangan MK/MA/KPK',
      'Wawasan Nusantara, ketahanan nasional, politik luar negeri bebas aktif, & dampak kemajuan IPTEK terhadap NKRI',
    ],
    ringkasanCakupan:
      '30% Pedagogik Kewarganegaraan + 70% Profesional PPKn SMA/SMK (Sistem Ketatanegaraan, HAM & Hukum Nasional, Otonomi Daerah, & Geopolitik NKRI).',
  },
  {
    id: 'GURU_SMA_PJOK',
    label: 'Pendidikan Jasmani, Olahraga, dan Kesehatan (PJOK) SMA/SMK',
    komposisiUmumLabel: '30% Kompetensi Pedagogik (Umum)',
    komposisiKhususLabel: '70% Kompetensi Profesional PJOK SMA/SMK',
    fokusUmum: GURU_PEDAGOGIK_UMUM_30,
    fokusKhusus: [
      'Analisis biomekanika gerak, taktik-strategi permainan beregu & individual, sistem pertandingan (gugur/setengah kompetisi)',
      'Desain program kebugaran jasmani terukur (FITT principle, tes Balke/Cooper/TKJI), fisiologi latihan aerobik-anaerobik',
      'Manajemen risiko olahraga, pertolongan cedera akut, kesehatan mental remaja, & pencegahan PMS/HIV-AIDS dan NAPZA',
    ],
    ringkasanCakupan:
      '30% Pedagogik PJOK Fase E–F + 70% Profesional PJOK SMA/SMK (Biomekanika & Taktik Olahraga, Prinsip Latihan FITT, Sistem Pertandingan, & Kesehatan Remaja).',
  },
  {
    id: 'GURU_SMA_AGAMA',
    label: 'Pendidikan Agama (PAI / Kristen / Katolik / Hindu / Buddha) SMA/SMK',
    komposisiUmumLabel: '30% Kompetensi Pedagogik (Umum)',
    komposisiKhususLabel: '70% Kompetensi Profesional Pendidikan Agama SMA/SMK',
    fokusUmum: GURU_PEDAGOGIK_UMUM_30,
    fokusKhusus: [
      'Kajian kritis teks kitab suci dan relevansinya dengan tantangan etika modern, IPTEK, serta demokrasi',
      'Hukum/aturan keagamaan lanjutan (muamalah/etika profesi/bioetika) dan pengembangan karakter berintegritas',
      'Penguatan moderasi beragama, toleransi lintas iman, & kontribusi keagamaan bagi persatuan bangsa',
    ],
    ringkasanCakupan:
      '30% Pedagogik Agama Fase E–F + 70% Profesional Pendidikan Agama SMA/SMK (Kajian Kitab Suci Kritis, Etika Modern/Muamalah, & Moderasi Beragama).',
  },
  {
    id: 'GURU_SMA_BK',
    label: 'Bimbingan dan Konseling (BK) SMA/SMK',
    komposisiUmumLabel: '30% Kompetensi Pedagogik (Umum)',
    komposisiKhususLabel: '70% Kompetensi Profesional BK SMA/SMK',
    fokusUmum: GURU_PEDAGOGIK_UMUM_30,
    fokusKhusus: [
      'Perencanaan karier SMA/SMK (Teori Holland, Super, peminatan studi lanjut SNBP/SNBT, & kesiapan dunia kerja/wirausaha)',
      'Asesmen psikopedagogis non-tes & interpretasi tes bakat/minat untuk pendampingan siswa Fase E–F',
      'Manajemen layanan responsif, konseling lintas budaya, kolaborasi orang tua/wali, & penanganan krisis psikologis remaja',
    ],
    ringkasanCakupan:
      '30% Pedagogik Konseling + 70% Profesional BK SMA/SMK (Bimbingan Karier/Studi/Kerja, Asesmen Psikopedagogis, Konseling Individual-Kelompok, & Manajemen Kasus).',
  },
  {
    id: 'GURU_SMK_KEJURUAN',
    label: 'Kejuruan / Produktif SMK (TEFA, Vokasi, & Link-and-Match Industri)',
    komposisiUmumLabel: '30% Kompetensi Pedagogik Vokasi',
    komposisiKhususLabel: '70% Kompetensi Profesional Kejuruan / Produktif SMK',
    fokusUmum: [
      ...GURU_PEDAGOGIK_UMUM_30,
      'Pedagogi Pendidikan Vokasi SMK: Teaching Factory (TEFA), Project-Based Learning (PjBL) industri, PKL 6 bulan, & Uji Kompetensi Keahlian (UKK)',
    ],
    fokusKhusus: [
      'Keselamatan dan Kesehatan Kerja (K3), standar operasional prosedur (SOP) bengkel/lab kerja, & manajemen kualitas mutu (ISO/5R)',
      'Penyusunan skema sertifikasi berbasis SKKNI (Standar Kompetensi Kerja Nasional Indonesia) & KKNI Level II/III',
      'Perencanaan projek produk/jasa TEFA, perhitungan Harga Pokok Produksi (HPP), jadwal kerja, dan kendali mutu produk kejuruan',
      'Transformasi digital industri 4.0/5.0, kewirausahaan kreatif (PKK), dan penyelarasan kurikulum bersama DUDIKA',
    ],
    ringkasanCakupan:
      '30% Pedagogik Vokasi SMK + 70% Profesional Produktif/Kejuruan SMK (SKKNI/KKNI, K3 & 5R, Teaching Factory/TEFA, Kalkulasi HPP/Produksi, & Penyelarasan Industri).',
  },
];

const NON_GURU_BIDANG_STUDI: Record<string, SkbBidangStudiOption[]> = {
  PERAWAT: [
    {
      id: 'PERAWAT_MEDIKAL_IGD',
      label: 'Keperawatan Medikal Bedah, Gawat Darurat & Keselamatan Pasien',
      komposisiUmumLabel: '30% Kemampuan Umum (UU Kesehatan 17/2023 & PPI)',
      komposisiKhususLabel: '70% Kompetensi Khusus Keperawatan Kritis & Medikal Bedah',
      fokusUmum: [
        'UU No. 17 Tahun 2023 tentang Kesehatan, PP No. 28 Tahun 2024, & UU No. 20 Tahun 2023 tentang ASN',
        '6 Sasaran Keselamatan Pasien (SKP), Pencegahan & Pengendalian Infeksi (PPI), serta etikolegal informed consent',
      ],
      fokusKhusus: [
        'Triase IGD, BHD/ACLS dasar, EWS (Early Warning Score), & penatalaksanaan syok/kegawatdaruratan jalan napas',
        'Kalkulasi dosis obat kritis (mcg/kgBB/menit), kecepatan tetesan infus mikro/makro, koreksi elektrolit, & balance cairan',
        'Penegakan diagnosis & intervensi keperawatan terstandar (SDKI, SLKI, SIKI) pada kasus penyakit dalam dan bedah',
      ],
      ringkasanCakupan:
        '30% Regulasi Kesehatan (UU 17/2023) & Keselamatan Pasien + 70% Keperawatan Medikal Bedah, Triase IGD, Titrasi Dosis/Infus, & SDKI-SLKI-SIKI.',
    },
    {
      id: 'PERAWAT_KOMUNITAS_MATERNITAS',
      label: 'Keperawatan Komunitas, Keluarga, Anak & Maternitas',
      komposisiUmumLabel: '30% Kemampuan Umum (UU Kesehatan 17/2023 & JKN)',
      komposisiKhususLabel: '70% Kompetensi Khusus Keperawatan Komunitas, Anak & Maternitas',
      fokusUmum: [
        'UU No. 17 Tahun 2023 tentang Kesehatan, PP No. 28/2024, & program prioritas Puskesmas (PIS-PK/ILP)',
      ],
      fokusKhusus: [
        'Asuhan keperawatan keluarga, gerontik, penyakit kronis (Hipertensi, DM, TB), & discharge planning',
        'Keperawatan anak & imunisasi: penghitungan dosis pediatrik, MTBS, dehidrasi anak, & deteksi stunting',
        'Audit mutu asuhan keperawatan dan edukasi promosi kesehatan berbasis pemberdayaan masyarakat',
      ],
      ringkasanCakupan:
        '30% Regulasi Kesehatan & ILP Puskesmas + 70% Keperawatan Komunitas, Keluarga, Gerontik, MTBS Anak, & Manajemen Kasus Kronis.',
    },
  ],
  BIDAN: [
    {
      id: 'BIDAN_KLINIS_APN',
      label: 'Asuhan Kebidanan Klinis (ANC, APN 60 Langkah, Nifas & BBL)',
      komposisiUmumLabel: '30% Kemampuan Umum (UU Kesehatan 17/2023 & Rujukan)',
      komposisiKhususLabel: '70% Kompetensi Khusus Asuhan Persalinan & Kegawatdaruratan Maternal-Neonatal',
      fokusUmum: [
        'UU No. 17 Tahun 2023 tentang Kesehatan & PP No. 28 Tahun 2024 tentang Layanan KIA',
      ],
      fokusKhusus: [
        'Asuhan Antenatal Terpadu (10T), interpretasi partograf WHO, & 60 langkah Asuhan Persalinan Normal (APN)',
        'Penanganan awal preeklampsia/eklampsia (dosis MgSO4), perdarahan pascasalin (ATONIA UTERI/oksitosin), & resusitasi BBL',
        'Kalkulasi usia kehamilan, taksiran berat janin (Johnson-Toshack), & stabilisasi pra-rujukan aman',
      ],
      ringkasanCakupan:
        '30% Regulasi KIA & Sistem Rujukan + 70% Asuhan Antenatal, Partograf, APN, Kegawatdaruratan Obstetri-Neonatal, & Kalkulasi Klinis.',
    },
    {
      id: 'BIDAN_KOMUNITAS_KB',
      label: 'Kebidanan Komunitas, Kesehatan Reproduksi, KB & Pencegahan Stunting',
      komposisiUmumLabel: '30% Kemampuan Umum (UU Kesehatan 17/2023 & Kohort)',
      komposisiKhususLabel: '70% Kompetensi Khusus KB, KIA Komunitas & Gizi 1000 HPK',
      fokusUmum: [
        'UU No. 17 Tahun 2023 tentang Kesehatan, pencatatan kohort KIA, & PPI di fasilitas pelayanan primer',
      ],
      fokusKhusus: [
        'Konseling dan kelayakan medis kontrasepsi (MKJP: IUD, Implan, MOW/MOP, serta pil/suntik), penanganan efek samping',
        'Pemantauan tumbuh kembang balita (KMS/Z-score antropometri), jadwal imunisasi dasar lengkap, & intervensi 1000 HPK anti-stunting',
        'Edukasi Inisiasi Menyusu Dini (IMD), ASI eksklusif, & deteksi dini komplikasi masa nifas/neonatus di komunitas',
      ],
      ringkasanCakupan:
        '30% Regulasi Kesehatan & Pencatatan Kohort + 70% Konseling KB/MKJP, Antropometri Balita, Imunisasi, & Pencegahan Stunting.',
    },
  ],
  DOKTER: [
    {
      id: 'DOKTER_KLINIS_PRIMER',
      label: 'Kedokteran Klinis Layanan Primer & Kegawatdaruratan Medik',
      komposisiUmumLabel: '30% Kemampuan Umum (UU Kesehatan 17/2023 & KODEKI)',
      komposisiKhususLabel: '70% Kompetensi Khusus Klinis, Farmakoterapi & Kegawatdaruratan',
      fokusUmum: [
        'UU No. 17 Tahun 2023 tentang Kesehatan (STR/SIP berbasis SKP), PP No. 28/2024, & KODEKI / medikolegal',
      ],
      fokusKhusus: [
        'Penalaran diagnostik klinis berbasis SKDI kompetensi dokter umum & tata laksana kegawatdaruratan pra-rujukan (anafilaksis, ACS, stroke, KAD, sepsis)',
        'Kalkulasi dosis pediatrik, eGFR, koreksi defisit cairan/elektrolit, serta pemilihan penunjang EKG/lab cost-effective',
        'Pengambilan keputusan etis klinis (autonomy, beneficence, non-maleficence, justice)',
      ],
      ringkasanCakupan:
        '30% UU Kesehatan 17/2023 & Etikomedikolegal + 70% Diagnosis Klinis Primer, Kegawatdaruratan, Farmakokinetik & Kalkulasi Dosis Medis.',
    },
    {
      id: 'DOKTER_EPIDEMIOLOGI_KESMAS',
      label: 'Kesehatan Masyarakat, Surveilans Epidemiologi & Pengendalian Wabah/KLB',
      komposisiUmumLabel: '30% Kemampuan Umum (UU Kesehatan 17/2023 & JKN)',
      komposisiKhususLabel: '70% Kompetensi Khusus Epidemiologi, Stunting, TB & Manajemen KLB',
      fokusUmum: [
        'UU No. 17 Tahun 2023 tentang Kesehatan & sistem surveilans penyakit nasional',
      ],
      fokusKhusus: [
        'Penghitungan Attack Rate, CFR, Odds Ratio, Relative Risk, & sensitivitas/spesifisitas uji skrining',
        'Strategi penanggulangan KLB/wabah di wilayah Puskesmas/RS serta eliminasi TB, DBD, malaria, & PTM',
        'Audit kematian maternal-perinatal (AMP) & intervensi gizi terintegrasi',
      ],
      ringkasanCakupan:
        '30% Regulasi Kesehatan & JKN + 70% Epidemiologi Analitik, Investigasi KLB, Audit Maternal-Perinatal, & Pengendalian Penyakit.',
    },
  ],
  PRANATA_KOMPUTER: [
    {
      id: 'PRAKOM_RPL_SECURITY',
      label: 'Rekayasa Perangkat Lunak, Basis Data & Keamanan Aplikasi (OWASP/SPBE)',
      komposisiUmumLabel: '30% Kemampuan Umum (SPBE, UU PDP 27/2022, UU ITE 1/2024)',
      komposisiKhususLabel: '70% Kompetensi Khusus Basis Data, API & Keamanan Aplikasi',
      fokusUmum: [
        'Perpres No. 95/2018 & Perpres No. 132/2022 tentang Arsitektur SPBE Nasional, UU PDP No. 27/2022, & UU ITE No. 1/2024',
      ],
      fokusKhusus: [
        'Perancangan RDBMS (normalisasi 3NF/BCNF, indexing, ACID, query SQL kompleks/JOIN/agregasi)',
        'Audit keamanan aplikasi web OWASP Top 10 (mitigasi SQLi, XSS, CSRF, SSRF, broken access control/RBAC)',
        'Integrasi interoperabilitas API pemerintah (SPLP), pengujian beban/regresi, & manajemen konfigurasi CI/CD',
      ],
      ringkasanCakupan:
        '30% SPBE, UU PDP & UU ITE + 70% Basis Data Relasional, Optimasi Query, Keamanan OWASP Top 10, & Integrasi API Pemerintah.',
    },
    {
      id: 'PRAKOM_INFRA_JARINGAN',
      label: 'Infrastruktur Jaringan, Cloud Server, Troubleshooting & Keamanan Siber',
      komposisiUmumLabel: '30% Kemampuan Umum (SMKI ISO 27001, BSSN CSIRT & SPBE)',
      komposisiKhususLabel: '70% Kompetensi Khusus Jaringan CIDR, Server, Kapasitas & CSIRT',
      fokusUmum: [
        'Manajemen Keamanan Informasi (ISO 27001 / Peraturan BSSN CSIRT), UU PDP No. 27/2022, & UU ASN No. 20/2023',
      ],
      fokusKhusus: [
        'Perhitungan subnetting IP/CIDR, VLAN routing, bandwidth, latency, SLA/MTTR, & estimasi kapasitas RAID/storage',
        'Arsitektur high availability server/cloud, containerization, & strategi backup/disaster recovery (RPO/RTO)',
        'Penanganan insiden siber tingkat instansi (CSIRT), firewall/WAF, & forensik log sistem',
      ],
      ringkasanCakupan:
        '30% SMKI & Regulasi SPBE + 70% Subnetting/Jaringan, Kalkulasi Kapasitas Server/SLA, Disaster Recovery, & Keamanan Siber CSIRT.',
    },
  ],
  ANALIS_KEBIJAKAN: [
    {
      id: 'AK_FORMULASI_RIA',
      label: 'Formulasi Kebijakan Publik, Regulatory Impact Assessment (RIA) & Policy Brief',
      komposisiUmumLabel: '30% Kemampuan Umum (UU ASN 20/2023, UU 30/2014, UU 13/2022)',
      komposisiKhususLabel: '70% Kompetensi Khusus Formulasi Kebijakan & RIA',
      fokusUmum: [
        'UU No. 20/2023 ASN, UU No. 30/2014 Administrasi Pemerintahan, UU No. 25/2009 Pelayanan Publik, & UU No. 13/2022 (P3)',
      ],
      fokusKhusus: [
        'Problem structuring, agenda setting, dan analisis pemangku kepentingan lintas sektor',
        'Penyusunan Regulatory Impact Assessment (RIA), Naskah Akademik, dan Policy Brief berbasis bukti empiris',
        'Desain alternatif kebijakan publik dan mitigasi risiko resistensi implementasi regulasi',
      ],
      ringkasanCakupan:
        '30% Regulasi Pemerintahan & Pelayanan Publik + 70% Problem Structuring, RIA, Naskah Akademik, Policy Brief & Advokasi.',
    },
    {
      id: 'AK_EVALUASI_CBA',
      label: 'Evaluasi Kebijakan, Analisis Biaya-Manfaat (CBA) & Efektivitas Program',
      komposisiUmumLabel: '30% Kemampuan Umum (UU ASN 20/2023 & Tata Kelola SPBE)',
      komposisiKhususLabel: '70% Kompetensi Khusus Evaluasi Dampak & Cost-Benefit Analysis',
      fokusUmum: [
        'UU No. 20/2023 ASN, Perpres No. 95/2018 SPBE, & standar akuntabilitas kinerja instansi pemerintah (SAKIP)',
      ],
      fokusKhusus: [
        'Kalkulasi Cost-Benefit Analysis (NPV, BCR, IRR) dan Cost-Effectiveness Analysis anggaran program publik',
        'Monitoring dan evaluasi eks-post kebijakan menggunakan indikator kinerja utama (IKU) & teori perubahan',
        'Perumusan rekomendasi revisi/terminasi kebijakan berdasarkan temuan evaluasi empiris',
      ],
      ringkasanCakupan:
        '30% Manajemen ASN & SPBE + 70% Cost-Benefit Analysis (BCR/NPV), Evaluasi Eks-Post Kebijakan, & Pengukuran IKU Program.',
    },
  ],
  AUDITOR: [
    {
      id: 'AUDITOR_KINERJA_SPIP',
      label: 'Audit Kinerja (3E), SPIP, & Pengendalian Risiko Pemerintah',
      komposisiUmumLabel: '30% Kemampuan Umum (PP 60/2008 SPIP, Kode Etik AAIPI, UU ASN)',
      komposisiKhususLabel: '70% Kompetensi Khusus Audit Kinerja 3E & Manajemen Risiko',
      fokusUmum: [
        'PP No. 60/2008 tentang SPIP, Kode Etik Auditor Intern (AAIPI), & UU No. 20/2023 tentang ASN',
      ],
      fokusKhusus: [
        'Model Risiko Audit (Audit Risk = Inherent × Control × Detection), penentuan materialitas, & sampling statistik',
        'Audit Kinerja berbasis 3E (Ekonomis, Efisien, Efektif) dan penyusunan KKA 5 atribut temuan',
        'Evaluasi efektivitas pengendalian intern dan tindak lanjut rekomendasi hasil pengawasan',
      ],
      ringkasanCakupan:
        '30% SPIP & Kode Etik AAIPI + 70% Audit Kinerja 3E, Penilaian Risiko Audit, Sampling Statistik, & Penyusunan Temuan 5 Atribut.',
    },
    {
      id: 'AUDITOR_KEUANGAN_INVESTIGASI',
      label: 'Audit Keuangan Negara (SAP Akrual) & Audit Investigatif Anti-Fraud',
      komposisiUmumLabel: '30% Kemampuan Umum (UU Keuangan Negara & Anti-Korupsi)',
      komposisiKhususLabel: '70% Kompetensi Khusus Review LK, Rekonsiliasi Aset & Kerugian Negara',
      fokusUmum: [
        'UU No. 17/2003 Keuangan Negara, UU No. 15/2004 Pemeriksaan Pengelolaan Keuangan, & pencegahan fraud',
      ],
      fokusKhusus: [
        'Pengujian substantif angka laporan keuangan pemerintah berbasis SAP Akrual & reviu RKA-KL/SKPD',
        'Audit investigatif: pembuktian kecurangan pengadaan/kas bendahara, selisih pajak, & penghitungan kerugian negara',
        'Rekonsiliasi aset tetap BMN/BMD dan verifikasi kelengkapan bukti pertanggungjawaban belanja',
      ],
      ringkasanCakupan:
        '30% Hukum Keuangan Negara & Tipikor + 70% Review SAP Akrual, Pengujian Substantif, & Audit Investigatif Kerugian Negara.',
    },
  ],
  PENGADAAN: [
    {
      id: 'PBJP_PERENCANAAN_PEMILIHAN',
      label: 'Perencanaan PBJP, Penyusunan HPS, TKDN & Pemilihan Penyedia (E-Katalog v6)',
      komposisiUmumLabel: '30% Kemampuan Umum (Perpres 16/2018 jo. 12/2021 & Etika PBJP)',
      komposisiKhususLabel: '70% Kompetensi Khusus HPS, TKDN, & Metode Pemilihan Penyedia',
      fokusUmum: [
        'Perpres No. 16 Tahun 2018 jo. Perpres No. 12 Tahun 2021, prinsip/etika PBJP, & kewajiban PDN/UMK',
      ],
      fokusKhusus: [
        'Identifikasi kebutuhan, pemaketan, jenis kontrak, & penghitungan Harga Perkiraan Sendiri (HPS) dan TKDN/BMP',
        'Mekanisme E-Purchasing/E-Katalog v6, Tender/Seleksi, Penunjukan Langsung, & Pengadaan Langsung',
        'Evaluasi penawaran administrasi, teknis (sistem gugur/nilai), biaya, serta preferensi harga PDN',
      ],
      ringkasanCakupan:
        '30% Regulasi Perpres 12/2021 & Etika PBJP + 70% Kalkulasi HPS/TKDN, Metode Pemilihan Penyedia, & Evaluasi Penawaran.',
    },
    {
      id: 'PBJP_KONTRAK_SERAH_TERIMA',
      label: 'Pengendalian Kontrak, Adendum (Maks. 10%), Denda & Serah Terima (PHO/FHO)',
      komposisiUmumLabel: '30% Kemampuan Umum (Perpres 12/2021 & Mitigasi Risiko Hukum)',
      komposisiKhususLabel: '70% Kompetensi Khusus Manajemen Kontrak, Denda & PHO/FHO',
      fokusUmum: [
        'Perpres No. 12 Tahun 2021 tentang PBJP & pencegahan tindak pidana korupsi pengadaan',
      ],
      fokusKhusus: [
        'Pengendalian pelaksanaan kontrak, jaminan pelaksanaan/uang muka/pemeliharaan, & pemberian kesempatan',
        'Kalkulasi denda keterlambatan (1/1000 per hari), perubahan volume adendum (maks. 10%), & eskalasi harga',
        'Pemeriksaan hasil pekerjaan, serah terima sementara (PHO), serah terima akhir (FHO), & sanksi daftar hitam',
      ],
      ringkasanCakupan:
        '30% Regulasi PBJP & Tata Kelola ASN + 70% Pengendalian Kontrak, Adendum <=10%, Kalkulasi Denda Keterlambatan, & PHO/FHO.',
    },
  ],
  SDM_APARATUR: [
    {
      id: 'SDMA_ANJAB_ABK_TALENTA',
      label: 'Perencanaan Formasi (Anjab/ABK), Manajemen Talenta & Sistem Merit',
      komposisiUmumLabel: '30% Kemampuan Umum (UU ASN No. 20/2023 & PP Manajemen PNS/PPPK)',
      komposisiKhususLabel: '70% Kompetensi Khusus Anjab, ABK & 9-Box Manajemen Talenta',
      fokusUmum: [
        'UU No. 20 Tahun 2023 tentang ASN, PP No. 11/2017 jo. PP No. 17/2020, & digitalisasi SIASN',
      ],
      fokusKhusus: [
        'Penyusunan Analisis Jabatan (Anjab), Analisis Beban Kerja (ABK), & perhitungan formasi ASN berdasarkan jam kerja efektif (1250 jam/tahun)',
        'Pemetaan 9-Box Talent Matrix, kelompok rencana suksesi, & audit penerapan Sistem Merit instansi',
      ],
      ringkasanCakupan:
        '30% UU ASN 20/2023 & PP Manajemen ASN + 70% Kalkulasi Formasi Anjab/ABK, 9-Box Talent Matrix, & Sistem Merit.',
    },
    {
      id: 'SDMA_KINERJA_JF_DISIPLIN',
      label: 'Evaluasi Kinerja (PermenPANRB 6/2022), Jabatan Fungsional & Disiplin (PP 94/2021)',
      komposisiUmumLabel: '30% Kemampuan Umum (UU ASN 20/2023 & Nilai BerAKHLAK)',
      komposisiKhususLabel: '70% Kompetensi Khusus SKP, Konversi Angka Kredit & Disiplin PNS',
      fokusUmum: [
        'UU No. 20 Tahun 2023 tentang ASN, Nilai Dasar BerAKHLAK, & penataan status kepegawaian ASN',
      ],
      fokusKhusus: [
        'Pengelolaan kinerja ASN sesuai PermenPANRB No. 6 Tahun 2022 (matriks peran hasil, ekspektasi kinerja, kuadran predikat)',
        'Pengangkatan, uji kompetensi, & konversi angka kredit Jabatan Fungsional sesuai PermenPANRB No. 1 Tahun 2023',
        'Pemeriksaan & penjatuhan hukuman disiplin ringan, sedang, dan berat berdasarkan PP No. 94 Tahun 2021',
      ],
      ringkasanCakupan:
        '30% UU ASN 20/2023 & BerAKHLAK + 70% SKP PermenPANRB 6/2022, Angka Kredit JF PermenPANRB 1/2023, & Disiplin PP 94/2021.',
    },
  ],
  HUKUM: [
    {
      id: 'HUKUM_LEGISLASI_OPINION',
      label: 'Harmonisasi Regulasi (UU 13/2022), Legal Drafting & Legal Opinion Instansi',
      komposisiUmumLabel: '30% Kemampuan Umum (KUHP Baru UU 1/2023, UU ASN, UU 30/2014)',
      komposisiKhususLabel: '70% Kompetensi Khusus Perancangan & Harmonisasi Peraturan',
      fokusUmum: [
        'UU No. 1 Tahun 2023 (KUHP Baru Nasional), UU No. 1 Tahun 2024 (ITE), & UU No. 30 Tahun 2014 Administrasi Pemerintahan',
      ],
      fokusKhusus: [
        'Teknik penyusunan Naskah Akademik, sinkronisasi vertikal-horizontal peraturan (UU No. 12/2011 jo. UU No. 13/2022)',
        'Penyusunan Legal Opinion, telaah diskresi pejabat pemerintahan, & penanganan sengketa PTUN',
      ],
      ringkasanCakupan:
        '30% Pembaruan Hukum Nasional (KUHP Baru/ITE/HAN) + 70% Legal Drafting, Harmonisasi Peraturan (UU 13/2022), & Legal Opinion.',
    },
    {
      id: 'HUKUM_PENYULUHAN_BANTUAN',
      label: 'Penyuluhan Hukum Masyarakat, Desa Sadar Hukum & Bantuan Hukum (UU 16/2011)',
      komposisiUmumLabel: '30% Kemampuan Umum (KUHP Baru, UU 16/2011, UU ASN 20/2023)',
      komposisiKhususLabel: '70% Kompetensi Khusus Penyuluhan Partisipatif & Mediasi',
      fokusUmum: [
        'UU No. 16 Tahun 2011 tentang Bantuan Hukum, UU No. 1 Tahun 2023 (KUHP Nasional), & UU No. 20 Tahun 2023 (ASN)',
      ],
      fokusKhusus: [
        'Analisis kebutuhan hukum masyarakat, strategi penyuluhan langsung/tidak langsung, & pembinaan Keluarga/Desa Sadar Hukum',
        'Alternatif penyelesaian sengketa (APS/mediasi komunitas) dan verifikasi Organisasi Bantuan Hukum (OBH) bagi masyarakat miskin',
      ],
      ringkasanCakupan:
        '30% Regulasi Bantuan Hukum & KUHP Baru + 70% Metode Penyuluhan Hukum, Desa Sadar Hukum, & Mediasi Non-Litigasi.',
    },
  ],
  STATISTISI: [
    {
      id: 'STAT_SURVEI_INFERENSIAL',
      label: 'Desain Survei Probabilitas, Sampling & Analisis Statistika Inferensial',
      komposisiUmumLabel: '30% Kemampuan Umum (UU Statistik 16/1997, Satu Data, UU PDP)',
      komposisiKhususLabel: '70% Kompetensi Khusus Sampling, Uji Hipotesis & Regresi',
      fokusUmum: [
        'UU No. 16 Tahun 1997 tentang Statistik, Perpres No. 39 Tahun 2019 Satu Data Indonesia, & UU PDP No. 27/2022',
      ],
      fokusKhusus: [
        'Desain survei (SRS, Stratified, Cluster, PPS), penghitungan sample size, margin of error, & pembobotan',
        'Uji hipotesis (t/z/chi-square), ANOVA, regresi linear/logistik, & penanganan data hilang/outlier',
      ],
      ringkasanCakupan:
        '30% UU Statistik, Satu Data & UU PDP + 70% Desain Survei/Sampling, Uji Hipotesis, ANOVA, & Pemodelan Regresi.',
    },
    {
      id: 'STAT_INDEKS_MAKRO',
      label: 'Statistika Resmi Pembangunan (IPM, Inflasi/IHK, Kemiskinan & PDRB)',
      komposisiUmumLabel: '30% Kemampuan Umum (Satu Data Indonesia & Manajemen Data Sektoral)',
      komposisiKhususLabel: '70% Kompetensi Khusus Indeks Komposit, Time Series & Kualitas Data',
      fokusUmum: [
        'Perpres No. 39 Tahun 2019 tentang Satu Data Indonesia (metadata, standar data, wali data) & kerahasiaan mikrodata',
      ],
      fokusKhusus: [
        'Metodologi penghitungan IPM, Rasio Gini, garis kemiskinan, inflasi IHK (Laspeyres), & pertumbuhan ekonomi PDB/PDRB',
        'Penyesuaian musiman data deret waktu (time series), validasi silang statistik sektoral, & diseminasi indikator resmi',
      ],
      ringkasanCakupan:
        '30% Tata Kelola Satu Data & Anonimisasi + 70% Indeks Komposit (IPM/Gini/IHK/PDRB) & Quality Assurance Data Sektoral.',
    },
  ],
  ARSIPARIS: [
    {
      id: 'ARSIP_DINAMIS_SRIKANDI',
      label: 'Pengelolaan Arsip Dinamis, Klasifikasi JRA & Aplikasi SRIKANDI (SPBE)',
      komposisiUmumLabel: '30% Kemampuan Umum (UU Kearsipan 43/2009, KIP 14/2008, SPBE)',
      komposisiKhususLabel: '70% Kompetensi Khusus Pemberkasan, JRA & SRIKANDI',
      fokusUmum: [
        'UU No. 43 Tahun 2009 tentang Kearsipan, PP No. 28/2012, UU KIP No. 14/2008, & Perpres SPBE',
      ],
      fokusKhusus: [
        'Tata naskah dinas elektronik (SRIKANDI), sistem pemberkasan arsip aktif, & klasifikasi keamanan/akses arsip dinamis',
        'Penggunaan Jadwal Retensi Arsip (JRA) untuk pemindahan arsip inaktif dan penentuan nasib akhir (musnah/permanen)',
      ],
      ringkasanCakupan:
        '30% UU Kearsipan, UU KIP & SPBE + 70% Pemberkasan Aktif, Aplikasi SRIKANDI, Klasifikasi Keamanan, & Implementasi JRA.',
    },
    {
      id: 'ARSIP_PENYUSUTAN_STATIS',
      label: 'Penyusutan, Akuisisi Arsip Statis, Alih Media Digital & Arsip Vital',
      komposisiUmumLabel: '30% Kemampuan Umum (UU Kearsipan 43/2009 & UU ASN 20/2023)',
      komposisiKhususLabel: '70% Kompetensi Khusus Penyusutan, Alih Media & Preservasi',
      fokusUmum: [
        'UU No. 43 Tahun 2009 tentang Kearsipan, PP No. 28/2012, & Peraturan ANRI tentang Penyusutan dan Preservasi',
      ],
      fokusKhusus: [
        'Prosedur pemusnahan arsip habis retensi (panitia penilai, daftar arsip usul musnah, berita acara) & penyerahan arsip statis',
        'Kalkulasi kapasitas ruang simpan boks arsip, rasio penyusutan, digitalisasi alih media, & mitigasi bencana arsip vital',
      ],
      ringkasanCakupan:
        '30% Regulasi ANRI & Kearsipan + 70% Prosedur Pemusnahan/Akuisisi Arsip Statis, Kalkulasi Boks/Alih Media, & Proteksi Arsip Vital.',
    },
  ],
};

export function isGuruFormasi(jabatan: string): boolean {
  return jabatan.toLowerCase().includes('guru');
}

export function getJenjangOptionsForJabatan(jabatan: string): readonly string[] {
  return isGuruFormasi(jabatan) ? SKB_GURU_JENJANG_OPTIONS : SKB_ASN_JENJANG_OPTIONS;
}

export function resolveSkbBidangStudiOptions(
  jabatanRaw: string,
  jenjangRaw?: string
): SkbBidangStudiOption[] {
  const jabatan = jabatanRaw.trim() || 'Analis Kebijakan Ahli Pertama';
  const lowerJab = jabatan.toLowerCase();
  const jenjangNorm = String(jenjangRaw ?? '').trim().toUpperCase();

  if (lowerJab.includes('guru')) {
    if (jenjangNorm === 'SMP') return GURU_SMP_BIDANG_STUDI;
    if (jenjangNorm === 'SMA/SMK' || jenjangNorm === 'SMA' || jenjangNorm === 'SMK') {
      return GURU_SMA_SMK_BIDANG_STUDI;
    }
    return GURU_SD_BIDANG_STUDI;
  }

  if (lowerJab.includes('perawat')) return NON_GURU_BIDANG_STUDI.PERAWAT;
  if (lowerJab.includes('bidan')) return NON_GURU_BIDANG_STUDI.BIDAN;
  if (lowerJab.includes('dokter')) return NON_GURU_BIDANG_STUDI.DOKTER;
  if (lowerJab.includes('komputer') || lowerJab.includes('pranata komputer')) {
    return NON_GURU_BIDANG_STUDI.PRANATA_KOMPUTER;
  }
  if (lowerJab.includes('kebijakan')) return NON_GURU_BIDANG_STUDI.ANALIS_KEBIJAKAN;
  if (lowerJab.includes('auditor') || lowerJab.includes('inspektorat')) {
    return NON_GURU_BIDANG_STUDI.AUDITOR;
  }
  if (lowerJab.includes('pengadaan') || lowerJab.includes('pbj')) {
    return NON_GURU_BIDANG_STUDI.PENGADAAN;
  }
  if (lowerJab.includes('sdm') || lowerJab.includes('kepegawaian')) {
    return NON_GURU_BIDANG_STUDI.SDM_APARATUR;
  }
  if (lowerJab.includes('hukum')) return NON_GURU_BIDANG_STUDI.HUKUM;
  if (lowerJab.includes('statistik')) return NON_GURU_BIDANG_STUDI.STATISTISI;
  if (lowerJab.includes('arsip')) return NON_GURU_BIDANG_STUDI.ARSIPARIS;

  if (lowerJab.includes('apoteker') || lowerJab.includes('farmasi')) {
    return [
      {
        id: 'CUSTOM_FARMASI_KLINIS',
        label: 'Farmasi Klinis, Pelayanan Resep & Perhitungan Dosis/Racikan',
        komposisiUmumLabel: '30% Kemampuan Umum (UU Kesehatan 17/2023 & PPI)',
        komposisiKhususLabel: '70% Kompetensi Khusus Farmasi Klinis & CPOTB/CPOB',
        fokusUmum: [
          'UU No. 17 Tahun 2023 tentang Kesehatan, PP No. 28/2024, & regulasi penggolongan obat BPOM',
        ],
        fokusKhusus: [
          'Skrining resep administrasi-farmasetis-klinis, interaksi obat, & perhitungan dosis/pengenceran/isotonis',
          'Pengelolaan sediaan farmasi & BMHP (perencanaan ABC-VEN, penyimpanan LASA/High Alert, FEFO/FIFO)',
        ],
        ringkasanCakupan:
          '30% Regulasi Kesehatan (UU 17/2023) & Etika Profesi + 70% Farmasi Klinis, Kalkulasi Dosis/Pengenceran, Interaksi Obat, & Manajemen Logistik ABC-VEN.',
      },
      {
        id: 'CUSTOM_FARMASI_MUTU',
        label: 'Pengawasan Mutu Sediaan Farmasi, KIE Pasien & Farmakovigilans',
        komposisiUmumLabel: '30% Kemampuan Umum (UU Kesehatan 17/2023 & Keselamatan Pasien)',
        komposisiKhususLabel: '70% Kompetensi Khusus Mutu Obat & Konseling Kefarmasian',
        fokusUmum: [
          'UU No. 17 Tahun 2023 tentang Kesehatan & 6 Sasaran Keselamatan Pasien terkait High Alert Medications',
        ],
        fokusKhusus: [
          'Monitoring Efek Samping Obat (MESO/farmakovigilans), stabilitas sediaan, & audit mutu pelayanan kefarmasian',
          'Komunikasi, Informasi, dan Edukasi (KIE) penggunaan antibiotik rasional dan terapi kronis',
        ],
        ringkasanCakupan:
          '30% Keselamatan Pasien & Regulasi Farmasi + 70% Farmakovigilans (MESO), KIE Penggunaan Obat Rasional, & Audit Mutu.',
      },
    ];
  }

  return [
    {
      id: 'CUSTOM_TEKNIS_UTAMA',
      label: `Kompetensi Inti Teknis & Studi Kasus Operasional (${jabatan})`,
      komposisiUmumLabel: '30% Kemampuan Umum (UU ASN 20/2023, Pelayanan Publik, SPBE)',
      komposisiKhususLabel: `70% Kompetensi Khusus Profesional ${jabatan}`,
      fokusUmum: [
        'UU No. 20 Tahun 2023 tentang ASN, Nilai Dasar BerAKHLAK, UU Pelayanan Publik, & Administrasi Pemerintahan',
      ],
      fokusKhusus: [
        `Implementasi SOP teknis, pemecahan studi kasus operasional lapangan, dan analisis kinerja pada jabatan ${jabatan}`,
        `Perencanaan kebutuhan sumber daya/anggaran dan mitigasi risiko pelayanan untuk ${jabatan}`,
      ],
      ringkasanCakupan: `30% Regulasi ASN & Tata Kelola Pemerintahan + 70% Kompetensi Teknis Profesional & Studi Kasus HOTS Jabatan ${jabatan}.`,
    },
    {
      id: 'CUSTOM_ANALISIS_EVALUASI',
      label: `Analisis Data Kinerja, Regulasi Sektoral & Evaluasi Mutu (${jabatan})`,
      komposisiUmumLabel: '30% Kemampuan Umum (Regulasi Nasional & SPBE)',
      komposisiKhususLabel: `70% Kompetensi Khusus Evaluasi & Pengawasan ${jabatan}`,
      fokusUmum: [
        'UU No. 20 Tahun 2023 tentang ASN, Perpres SPBE, & akuntabilitas kinerja instansi pemerintah',
      ],
      fokusKhusus: [
        `Pengukuran indikator kinerja utama (IKU), audit kepatuhan SOP, dan penyusunan rekomendasi perbaikan layanan ${jabatan}`,
      ],
      ringkasanCakupan: `30% Regulasi ASN & SPBE + 70% Evaluasi Kinerja, Kepatuhan SOP, & Pemecahan Masalah Kompleks ${jabatan}.`,
    },
  ];
}

export function inferCustomJabatanKisiKisi(jabatanRaw: string): SkbJabatanKisiKisi {
  const clean = jabatanRaw.trim() || 'Analis Kebijakan Ahli Pertama';
  const lower = clean.toLowerCase();

  // Exact or substring match from official catalog
  const matched = SKB_KISI_KISI_CATALOG.find(
    (item) =>
      item.id.toLowerCase() === lower ||
      item.namaJabatan.toLowerCase() === lower ||
      item.namaJabatan.toLowerCase().includes(lower)
  );
  if (matched) {
    return matched;
  }

  let jenjang: SkbJenjang = 'Ahli Pertama';
  if (lower.includes('pemula')) jenjang = 'Pemula';
  else if (lower.includes('terampil')) jenjang = 'Terampil';
  else if (lower.includes('mahir')) jenjang = 'Mahir';
  else if (lower.includes('penyelia')) jenjang = 'Penyelia';
  else if (lower.includes('ahli muda') || lower.includes('muda')) jenjang = 'Ahli Muda';
  else if (lower.includes('guru')) {
    if (/\bsma\b|\bsmk\b/.test(lower)) jenjang = 'SMA/SMK';
    else if (/\bsmp\b/.test(lower)) jenjang = 'SMP';
    else if (/\bsd\b|pgsd/.test(lower)) jenjang = 'SD';
  }

  const isQuantHeavy =
    lower.includes('keuangan') ||
    lower.includes('akuntan') ||
    lower.includes('audit') ||
    lower.includes('statistik') ||
    lower.includes('komputer') ||
    lower.includes('teknik') ||
    lower.includes('anggaran') ||
    lower.includes('pengadaan') ||
    lower.includes('farmasi') ||
    lower.includes('perawat') ||
    lower.includes('dokter');

  const isLegalOrSocial =
    lower.includes('hukum') ||
    lower.includes('arsip') ||
    lower.includes('guru') ||
    lower.includes('penyuluh') ||
    lower.includes('komunikasi') ||
    lower.includes('humas');

  const proporsi = isQuantHeavy ? 50 : isLegalOrSocial ? 25 : 35;

  return {
    id: `CUSTOM_${clean.toUpperCase().replace(/[^A-Z0-9]+/g, '_').slice(0, 36)}`,
    namaJabatan: clean,
    jenjang,
    rumpun: lower.includes('guru') ? 'Pendidikan & Keguruan' : 'Jabatan Fungsional / Pelaksana ASN',
    referensiMenpan: `Surat MenPANRB No. B/5457/M.SM.01.00/2024 — Materi Pokok SKB ${clean}`,
    proporsiHitunganPersen: proporsi,
    kemampuanUmum: lower.includes('guru')
      ? GURU_PEDAGOGIK_UMUM_30
      : [
          'UU No. 20 Tahun 2023 tentang ASN (Sistem Merit, Manajemen Kinerja, & Nilai Dasar BerAKHLAK)',
          'UU No. 25 Tahun 2009 tentang Pelayanan Publik & UU No. 30 Tahun 2014 tentang Administrasi Pemerintahan',
          `Regulasi dasar nasional dan tata kelola SPBE pada tugas jabatan ${clean}`,
        ],
    kemampuanKhusus: [
      `Implementasi teknis, SOP pelayanan, dan penyelesaian studi kasus lapangan pada jabatan ${clean}`,
      `Analisis data kinerja, perencanaan anggaran/sumber daya, serta evaluasi mutu tugas ${clean}`,
      `Penanganan kendala operasional, manajemen risiko, dan kepatuhan regulasi terbaru untuk ${clean}`,
    ],
    regulasiTerbaruOverride: [
      'Selalu gunakan UU No. 20 Tahun 2023 tentang ASN (menggantikan UU No. 5/2014), PermenPANRB No. 1/2023 tentang Jabatan Fungsional, dan UU sektoral terbaru yang berlaku.',
    ],
  };
}

export function buildSkbKisiKisiWithBidangStudi(params: {
  jabatan: string;
  jenjang?: string | null;
  bidangStudi?: string | null;
}): SkbJabatanKisiKisi {
  const base = inferCustomJabatanKisiKisi(params.jabatan);
  const guru = isGuruFormasi(base.namaJabatan);
  const rawJenjang = String(params.jenjang ?? '').trim();

  let effectiveJenjang: SkbJenjang = base.jenjang;
  if (guru) {
    const upperJ = rawJenjang.toUpperCase();
    if (upperJ === 'SD' || upperJ === 'SMP' || upperJ === 'SMA/SMK') {
      effectiveJenjang = upperJ;
    } else if (upperJ === 'SMA' || upperJ === 'SMK') {
      effectiveJenjang = 'SMA/SMK';
    } else if (
      base.jenjang === 'SD' ||
      base.jenjang === 'SMP' ||
      base.jenjang === 'SMA/SMK'
    ) {
      effectiveJenjang = base.jenjang;
    } else {
      effectiveJenjang = 'SD';
    }
  } else {
    const matchedAsn = SKB_ASN_JENJANG_OPTIONS.find(
      (j) => j.toLowerCase() === rawJenjang.toLowerCase()
    );
    if (matchedAsn) {
      effectiveJenjang = matchedAsn;
    }
  }

  const options = resolveSkbBidangStudiOptions(base.namaJabatan, effectiveJenjang);
  const rawBidang = String(params.bidangStudi ?? '').trim();
  const matchedSpec = rawBidang
    ? options.find(
        (opt) =>
          opt.id.toLowerCase() === rawBidang.toLowerCase() ||
          opt.label.toLowerCase() === rawBidang.toLowerCase() ||
          opt.label.toLowerCase().includes(rawBidang.toLowerCase()) ||
          rawBidang.toLowerCase().includes(opt.label.toLowerCase())
      )
    : options[0];

  const selectedSpec = matchedSpec ?? options[0];
  const resolvedBidangLabel = rawBidang
    ? matchedSpec?.label ?? rawBidang
    : selectedSpec?.label ?? base.namaJabatan;

  const isEnglish =
    Boolean(selectedSpec?.requiresEnglishKhusus) ||
    resolvedBidangLabel.toLowerCase().includes('bahasa inggris') ||
    resolvedBidangLabel.toLowerCase().includes('english');

  const isMatematikaOrIpaOrPgSd =
    resolvedBidangLabel.toLowerCase().includes('matematika') ||
    resolvedBidangLabel.toLowerCase().includes('fisika') ||
    resolvedBidangLabel.toLowerCase().includes('kimia') ||
    resolvedBidangLabel.toLowerCase().includes('pgsd');

  return {
    ...base,
    jenjang: effectiveJenjang,
    bidangStudi: resolvedBidangLabel,
    proporsiHitunganPersen: guru
      ? resolvedBidangLabel.toLowerCase().includes('matematika') ||
        resolvedBidangLabel.toLowerCase().includes('fisika')
        ? 55
        : isMatematikaOrIpaOrPgSd
          ? 35
          : 20
      : base.proporsiHitunganPersen,
    kemampuanUmum: selectedSpec?.fokusUmum?.length
      ? selectedSpec.fokusUmum
      : base.kemampuanUmum,
    kemampuanKhusus: selectedSpec?.fokusKhusus?.length
      ? selectedSpec.fokusKhusus
      : [
          `Kompetensi profesional spesifik bidang studi ${resolvedBidangLabel} pada jenjang ${effectiveJenjang}`,
          ...base.kemampuanKhusus,
        ],
    requiresEnglishKhusus: isEnglish,
    komposisiUmumLabel:
      selectedSpec?.komposisiUmumLabel ||
      (guru ? '30% Kompetensi Pedagogik (Umum)' : '30% Kemampuan Umum Jabatan'),
    komposisiKhususLabel:
      selectedSpec?.komposisiKhususLabel ||
      (guru
        ? `70% Kompetensi Profesional (${resolvedBidangLabel})`
        : `70% Kompetensi Khusus (${resolvedBidangLabel})`),
    ringkasanCakupan:
      selectedSpec?.ringkasanCakupan ||
      `30% ${guru ? 'Kompetensi Pedagogik' : 'Kemampuan Umum'} + 70% ${
        guru ? 'Kompetensi Profesional' : 'Kompetensi Khusus'
      } (${resolvedBidangLabel} · Jenjang ${effectiveJenjang}).`,
  };
}
