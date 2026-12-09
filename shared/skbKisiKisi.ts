export type SkbJenjang =
  | 'Pemula'
  | 'Terampil'
  | 'Mahir'
  | 'Penyelia'
  | 'Ahli Pertama'
  | 'Ahli Muda';

export interface SkbJabatanKisiKisi {
  id: string;
  namaJabatan: string;
  jenjang: SkbJenjang;
  rumpun: string;
  referensiMenpan: string;
  proporsiHitunganPersen: number;
  kemampuanUmum: string[];
  kemampuanKhusus: string[];
  regulasiTerbaruOverride: string[];
}

export const SKB_DEFAULT_TARGET_SOAL = 100 as const;

export const SKB_KISI_KISI_CATALOG: SkbJabatanKisiKisi[] = [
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
    id: 'GURU_AHLI_PERTAMA',
    namaJabatan: 'Guru Ahli Pertama',
    jenjang: 'Ahli Pertama',
    rumpun: 'Pendidikan & Keguruan',
    referensiMenpan: 'Surat MenPANRB No. B/5457/M.SM.01.00/2024 — Jabatan Fungsional Guru',
    proporsiHitunganPersen: 25,
    kemampuanUmum: [
      'UU No. 20 Tahun 2003 tentang Sisdiknas, UU No. 14 Tahun 2005 tentang Guru dan Dosen',
      'Permendikbudristek No. 12 Tahun 2024 tentang Kurikulum pada PAUD, Dikdas, dan Dikmen (Kurikulum Merdeka)',
      'UU No. 20 Tahun 2023 tentang ASN & Etika Profesi Guru dalam perlindungan peserta didik',
    ],
    kemampuanKhusus: [
      'Perancangan pembelajaran mendalam (Deep Learning / Understanding by Design) dan pembelajaran berdiferensiasi',
      'Asesmen formatif dan sumatif, KKTP (Kriteria Ketercapaian Tujuan Pembelajaran), & analisis butir soal (tingkat kesukaran, daya pembeda)',
      'Penerapan Projek Penguatan Profil Pelajar Pancasila (P5) dan manajemen kelas inklusif',
      'Refleksi pedagogik, PTK (Penelitian Tindakan Kelas), & integrasi teknologi ajar secara etis',
    ],
    regulasiTerbaruOverride: [
      'Gunakan Permendikbudristek No. 12 Tahun 2024 tentang Kurikulum Merdeka dan UU No. 20 Tahun 2023 tentang ASN.',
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
    rumpun: 'Jabatan Fungsional / Pelaksana ASN',
    referensiMenpan: `Surat MenPANRB No. B/5457/M.SM.01.00/2024 — Materi Pokok SKB ${clean}`,
    proporsiHitunganPersen: proporsi,
    kemampuanUmum: [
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
