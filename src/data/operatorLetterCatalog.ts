import type { SuratSifat } from '../../shared/siapbosTypes.ts';
import type { SchoolSettings } from '../types/schoolAdmin.ts';

export type LetterCategoryId =
  | 'keputusan_penugasan'
  | 'kesiswaan'
  | 'undangan_pemberitahuan'
  | 'pengantar_dinas';

export interface LetterCategoryMeta {
  id: LetterCategoryId;
  title: string;
  shortTitle: string;
  description: string;
  accentBg: string;
  accentText: string;
  accentBorder: string;
}

export const LETTER_CATEGORIES: LetterCategoryMeta[] = [
  {
    id: 'keputusan_penugasan',
    title: 'Surat Keputusan & Penugasan',
    shortTitle: 'Keputusan & Tugas',
    description: 'Penugasan perjalanan dinas, SK Kepala Sekolah/Madrasah, aktif mengajar, dan SPT staf TU.',
    accentBg: 'bg-blue-50',
    accentText: 'text-[#1E3A8A]',
    accentBorder: 'border-blue-200',
  },
  {
    id: 'kesiswaan',
    title: 'Surat Kesiswaan',
    shortTitle: 'Kesiswaan',
    description: 'Keterangan aktif siswa, mutasi keluar/masuk, panggilan orang tua, rekomendasi, dispensasi & SKL.',
    accentBg: 'bg-emerald-50',
    accentText: 'text-[#059669]',
    accentBorder: 'border-emerald-200',
  },
  {
    id: 'undangan_pemberitahuan',
    title: 'Surat Undangan & Pemberitahuan',
    shortTitle: 'Undangan & Edaran',
    description: 'Undangan rapat resmi, surat edaran/pemberitahuan sekolah, serta permohonan izin/peminjaman tempat.',
    accentBg: 'bg-amber-50',
    accentText: 'text-amber-800',
    accentBorder: 'border-amber-200',
  },
  {
    id: 'pengantar_dinas',
    title: 'Surat Pengantar & Dinas',
    shortTitle: 'Pengantar & Dinas',
    description: 'Pengantar berkas/dokumen, permohonan rekomendasi/bantuan ke Dinas/Kemenag, dan surat balasan resmi.',
    accentBg: 'bg-slate-100',
    accentText: 'text-slate-800',
    accentBorder: 'border-slate-300',
  },
];

export type LetterFieldType = 'text' | 'textarea' | 'date' | 'select';

export interface LetterFieldDef {
  key: string;
  label: string;
  type: LetterFieldType;
  placeholder?: string;
  options?: string[];
  colSpan?: 1 | 2;
  rows?: number;
  helper?: string;
}

export interface LetterMasterContext {
  namaSekolah: string;
  npsn: string;
  namaKepsek: string;
  nipKepsek: string;
  kepalaLabel: string;
  satuanLabel: string;
  jenjang: string;
  isMadrasah: boolean;
  kota: string;
  kecamatan: string;
  provinsi: string;
  tahunAjaran: string;
  semester: string;
  instansiInduk: string;
  bidangDinas: string;
  sistemData: string;
  jenjangLanjut: string;
  kelasRange: string;
}

export function buildLetterMasterContext(settings: Partial<SchoolSettings>): LetterMasterContext {
  const jenjang = settings.jenjang?.trim() || 'SD';
  const isMadrasah = jenjang === 'MI' || jenjang === 'MTs' || jenjang === 'MA';
  const kepalaLabel = isMadrasah ? 'Kepala Madrasah' : 'Kepala Sekolah';
  const satuanLabel = isMadrasah ? 'Madrasah' : 'Sekolah';
  const kota = settings.kotaTempatCetak?.trim() || 'Kota Pendidikan';
  const kecamatan = settings.kecamatan?.trim() || 'Pendidikan Digital';
  const provinsi = settings.provinsi?.trim() || 'Provinsi Nusantara';
  const instansiInduk = isMadrasah
    ? `Kantor Kementerian Agama ${kota}`
    : `Dinas Pendidikan ${kota}`;
  const bidangDinas = isMadrasah
    ? 'Kasi Pendidikan Madrasah'
    : jenjang === 'SD' || jenjang === 'PAUD'
      ? 'Bidang Pembinaan SD'
      : jenjang === 'SMP'
        ? 'Bidang Pembinaan SMP'
        : 'Bidang Pembinaan SMA/SMK';

  return {
    namaSekolah: settings.namaSekolah?.trim() || 'SD/MI PERCONTOHAN SIPADU',
    npsn: settings.npsn?.trim() || '00000000',
    namaKepsek: settings.namaKepalaSekolah?.trim() || 'Abdul Patah Haris, S.Pd.I, Gr.',
    nipKepsek: settings.nipKepalaSekolah?.trim() || '19820711 201001 1 012',
    kepalaLabel,
    satuanLabel,
    jenjang,
    isMadrasah,
    kota,
    kecamatan,
    provinsi,
    tahunAjaran: settings.tahunAjaran?.trim() || '2026/2027',
    semester: settings.semester?.trim() || 'Ganjil',
    instansiInduk,
    bidangDinas,
    sistemData: isMadrasah ? 'EMIS' : 'Dapodik',
    jenjangLanjut:
      jenjang === 'SD' || jenjang === 'MI'
        ? 'SMP/MTs atau sederajat'
        : jenjang === 'SMP' || jenjang === 'MTs'
          ? 'SMA/SMK/MA atau sederajat'
          : 'Perguruan Tinggi / Dunia Kerja',
    kelasRange:
      jenjang === 'SD' || jenjang === 'MI'
        ? 'kelas I (satu) sampai dengan VI (enam)'
        : jenjang === 'SMP' || jenjang === 'MTs'
          ? 'kelas VII (tujuh) sampai dengan IX (sembilan)'
          : 'kelas X (sepuluh) sampai dengan XII (dua belas)',
  };
}

export interface OperatorLetterCatalogItem {
  id: string;
  category: LetterCategoryId;
  title: string;
  shortDesc: string;
  docTitle?: string;
  layoutKind: 'centered_title' | 'side_memo';
  kodeKlasifikasi: string;
  sifatDefault: SuratSifat;
  lampiranDefault: string;
  perihalDefault: string;
  tujuanDefault: string;
  hasPasfoto3x4?: boolean;
  usesTeacherPicker?: boolean;
  usesStudentPicker?: boolean;
  fields: LetterFieldDef[];
  sampleValues: Record<string, string>;
  buildBody: (values: Record<string, string>, master: LetterMasterContext) => string;
}

const val = (values: Record<string, string>, key: string, fallback = '....................') => {
  const v = values[key]?.trim();
  return v ? v : fallback;
};

export const OPERATOR_LETTER_CATALOG: OperatorLetterCatalogItem[] = [
  // ==================== KATEGORI 1: SURAT KEPUTUSAN & PENUGASAN ====================
  {
    id: 'surat_tugas',
    category: 'keputusan_penugasan',
    title: 'Surat Tugas (Perjalanan Dinas / Pelatihan / Kegiatan)',
    shortDesc: 'Menugaskan guru/pegawai menghadiri KKG, MGMP, pelatihan, workshop, atau perjalanan dinas.',
    docTitle: 'SURAT TUGAS',
    layoutKind: 'centered_title',
    kodeKlasifikasi: '094',
    sifatDefault: 'Biasa',
    lampiranDefault: '-',
    perihalDefault: 'Surat Tugas Mengikuti Kegiatan / Perjalanan Dinas',
    tujuanDefault: 'Guru / Tenaga Kependidikan yang Ditugaskan',
    usesTeacherPicker: true,
    fields: [
      { key: 'pangkatKepsek', label: 'Pangkat / Gol. Kepala Sekolah', type: 'text', placeholder: 'Pembina / IV.a' },
      { key: 'namaPegawai', label: 'Nama Guru / Pegawai Ditugaskan', type: 'text', placeholder: 'Rina Kartika, S.Pd.' },
      { key: 'nipPegawai', label: 'NIP / NI PPPK / NUPTK', type: 'text', placeholder: '19900321 202012 2 007' },
      { key: 'pangkatPegawai', label: 'Pangkat / Gol. Pegawai', type: 'text', placeholder: 'Penata Muda / III.a atau Golongan IX' },
      { key: 'jabatanPegawai', label: 'Jabatan / Mapel', type: 'text', placeholder: 'Guru Kelas V' },
      { key: 'namaKegiatan', label: 'Nama Kegiatan / Keperluan', type: 'text', placeholder: 'Workshop Kurikulum & KKG Gugus II', colSpan: 2 },
      { key: 'hariTanggal', label: 'Hari / Tanggal', type: 'text', placeholder: 'Sabtu, 26 Desember 2026' },
      { key: 'waktu', label: 'Waktu Pelaksanaan', type: 'text', placeholder: 'Pukul 08.00 WIB s.d. selesai' },
      { key: 'tempat', label: 'Tempat Pelaksanaan', type: 'text', placeholder: 'Aula Gedung Pendidikan / Ruang Pertemuan', colSpan: 2 },
      { key: 'agenda', label: 'Agenda / Output Kegiatan', type: 'text', placeholder: 'Penyusunan perangkat ajar & evaluasi semester', colSpan: 2 },
    ],
    sampleValues: {
      pangkatKepsek: 'Pembina / IV.a',
      namaPegawai: 'Rina Kartika, S.Pd.',
      nipPegawai: '19900321 202012 2 007',
      pangkatPegawai: 'Penata Muda / III.a',
      jabatanPegawai: 'Guru Kelas V',
      namaKegiatan: 'Rapat Kerja & Pelatihan Penyusunan Modul Ajar Gugus II',
      hariTanggal: 'Sabtu, 26 Desember 2026',
      waktu: 'Pukul 08.00 WIB sampai dengan selesai',
      tempat: 'Aula Gedung Pendidikan Digital — Wilayah Percontohan',
      agenda: 'Finalisasi perangkat ajar semester genap dan instrumen asesmen',
    },
    buildBody: (v, m) =>
      [
        `Yang bertanda tangan di bawah ini:`,
        `1. Nama          : ${m.namaKepsek}`,
        `2. NIP           : ${m.nipKepsek}`,
        `3. Pangkat / Gol : ${val(v, 'pangkatKepsek', 'Pembina / IV.a')}`,
        `4. Jabatan       : ${m.kepalaLabel}`,
        `5. Unit Kerja    : ${m.namaSekolah}`,
        '',
        `Dengan ini menugaskan kepada:`,
        `1. Nama          : ${val(v, 'namaPegawai')}`,
        `2. NIP / NI PPPK : ${val(v, 'nipPegawai')}`,
        `3. Pangkat / Gol : ${val(v, 'pangkatPegawai')}`,
        `4. Jabatan       : ${val(v, 'jabatanPegawai')}`,
        '',
        `Untuk melaksanakan tugas menghadiri kegiatan ${val(v, 'namaKegiatan', 'rapat dinas / pelatihan')}, yang dilaksanakan pada:`,
        `1. Hari / Tanggal : ${val(v, 'hariTanggal')}`,
        `2. Waktu          : ${val(v, 'waktu')}`,
        `3. Tempat         : ${val(v, 'tempat')}`,
        `4. Agenda         : ${val(v, 'agenda')}`,
        '',
        `Demikian surat tugas ini dibuat untuk dilaksanakan dengan penuh tanggung jawab serta menyampaikan laporan hasil kegiatan secara tertulis kepada ${m.kepalaLabel}.`,
      ].join('\n'),
  },
  {
    id: 'sk_kepala',
    category: 'keputusan_penugasan',
    title: 'Surat Keputusan (SK) Kepala Sekolah / Madrasah',
    shortDesc: 'SK penetapan panitia kegiatan, pembagian tugas, tim pengembang, atau keputusan resmi satuan pendidikan.',
    docTitle: 'KEPUTUSAN KEPALA SEKOLAH',
    layoutKind: 'centered_title',
    kodeKlasifikasi: '421',
    sifatDefault: 'Biasa',
    lampiranDefault: '1 (Satu) Berkas',
    perihalDefault: 'Keputusan Kepala Sekolah tentang Penetapan Tim / Panitia Kegiatan',
    tujuanDefault: 'Yang Bersangkutan / Arsip Sekolah',
    fields: [
      { key: 'tentangSk', label: 'Tentang (Judul SK)', type: 'text', placeholder: 'Pembentukan Panitia Asesmen Sumatif Semester Ganjil', colSpan: 2 },
      { key: 'menimbang', label: 'Menimbang (Alasan Diterbitkan)', type: 'textarea', rows: 2, placeholder: 'Bahwa untuk kelancaran pelaksanaan asesmen sumatif, dipandang perlu membentuk panitia pelaksana.', colSpan: 2 },
      { key: 'mengingat', label: 'Mengingat (Dasar Hukum Utama)', type: 'textarea', rows: 3, placeholder: '1. UU No. 20 Tahun 2003 tentang Sisdiknas\n2. PP No. 57 Tahun 2021 jo. PP No. 4 Tahun 2022', colSpan: 2 },
      { key: 'diktumPertama', label: 'KESATU (Isi Penetapan Utama)', type: 'textarea', rows: 2, placeholder: 'Menetapkan nama-nama yang tercantum dalam lampiran keputusan ini sebagai Panitia Pelaksana.', colSpan: 2 },
      { key: 'diktumKedua', label: 'KEDUA (Tugas & Tanggung Jawab)', type: 'textarea', rows: 2, placeholder: 'Panitia bertugas merencanakan, melaksanakan, dan melaporkan seluruh rangkaian kegiatan kepada Kepala Sekolah.', colSpan: 2 },
      { key: 'diktumKetiga', label: 'KETIGA (Pembiayaan)', type: 'text', placeholder: 'Segala biaya yang timbul dibebankan pada anggaran BOS Tahun 2026.', colSpan: 2 },
    ],
    sampleValues: {
      tentangSk: 'Pembentukan Panitia Asesmen Sumatif Semester Ganjil Tahun Ajaran 2026/2027',
      menimbang:
        'Bahwa dalam rangka menjamin tertib, objektif, dan lancarnya pelaksanaan Asesmen Sumatif Semester Ganjil Tahun Ajaran 2026/2027, dipandang perlu menetapkan susunan panitia melalui Keputusan Kepala Sekolah.',
      mengingat:
        '1. Undang-Undang Nomor 20 Tahun 2003 tentang Sistem Pendidikan Nasional;\n2. Peraturan Pemerintah Nomor 57 Tahun 2021 jo. PP Nomor 4 Tahun 2022 tentang Standar Nasional Pendidikan;\n3. Kalender Pendidikan Tahun Ajaran 2026/2027.',
      diktumPertama:
        'Menetapkan susunan Panitia Pelaksana Asesmen Sumatif Semester Ganjil Tahun Ajaran 2026/2027 sebagaimana tercantum dalam lampiran keputusan ini.',
      diktumKedua:
        'Panitia bertanggung jawab menyiapkan administrasi, jadwal, pengawasan, serta melaporkan hasil kegiatan secara tertulis kepada Kepala Sekolah.',
      diktumKetiga:
        'Segala biaya yang timbul akibat pelaksanaan keputusan ini dibebankan pada anggaran BOSP sesuai ketentuan yang berlaku.',
    },
    buildBody: (v, m) =>
      [
        `CENTER_BOLD:TENTANG ${val(v, 'tentangSk', 'PENETAPAN KEGIATAN').toUpperCase()}`,
        '',
        `Menimbang : ${val(v, 'menimbang')}`,
        `Mengingat : ${val(v, 'mengingat').replace(/\n/g, ' ')}`,
        '',
        'CENTER_BOLD:MEMUTUSKAN:',
        '',
        `KESATU : ${val(v, 'diktumPertama')}`,
        `KEDUA  : ${val(v, 'diktumKedua')}`,
        `KETIGA : ${val(v, 'diktumKetiga')}`,
        `KEEMPAT: Keputusan ini mulai berlaku sejak tanggal ditetapkan dan akan diperbaiki apabila terdapat kekeliruan di kemudian hari.`,
        '',
        'Tembusan:',
        `1. Kepala ${m.instansiInduk}`,
        '2. Yang bersangkutan untuk dilaksanakan',
        '3. Arsip sekolah',
      ].join('\n'),
  },
  {
    id: 'ket_aktif_guru',
    category: 'keputusan_penugasan',
    title: 'Surat Keterangan Aktif Mengajar / Bekerja (Guru/PTK)',
    shortDesc: 'Bukti resmi guru/tenaga kependidikan aktif melaksanakan tugas (tunjangan, PPG, bank, dinas).',
    docTitle: 'SURAT KETERANGAN AKTIF MENGAJAR',
    layoutKind: 'centered_title',
    kodeKlasifikasi: '800',
    sifatDefault: 'Biasa',
    lampiranDefault: '-',
    perihalDefault: 'Surat Keterangan Aktif Mengajar / Bekerja',
    tujuanDefault: 'Instansi Terkait / Yang Bersangkutan',
    usesTeacherPicker: true,
    fields: [
      { key: 'namaPegawai', label: 'Nama Lengkap Guru / PTK', type: 'text', placeholder: 'Ahmad Fauzi, S.Pd.' },
      { key: 'nipPegawai', label: 'NIP / NI PPPK / NUPTK', type: 'text', placeholder: '19870512 201903 1 006' },
      { key: 'pangkatGol', label: 'Pangkat / Golongan / Status', type: 'text', placeholder: 'Penata Muda Tk. I / III.b (PNS)' },
      { key: 'jabatan', label: 'Jabatan / Mata Pelajaran', type: 'text', placeholder: 'Guru Kelas VI / Wali Kelas' },
      { key: 'tmtTugas', label: 'Terhitung Mulai Tanggal (TMT)', type: 'text', placeholder: '02 Januari 2020' },
      { key: 'bebanJam', label: 'Beban Jam Mengajar / Minggu', type: 'text', placeholder: '24 JP per minggu' },
      { key: 'keperluan', label: 'Keperluan Surat', type: 'text', placeholder: 'Persyaratan administrasi tunjangan profesi / PPG / berkas dinas', colSpan: 2 },
    ],
    sampleValues: {
      namaPegawai: 'Ahmad Fauzi, S.Pd.',
      nipPegawai: '19870512 201903 1 006',
      pangkatGol: 'Penata Muda Tk. I / III.b (PNS)',
      jabatan: 'Guru Kelas VI',
      tmtTugas: '02 Januari 2020',
      bebanJam: '24 JP per minggu',
      keperluan: 'Kelengkapan administrasi pemutakhiran data dan tunjangan profesi guru',
    },
    buildBody: (v, m) =>
      [
        `Yang bertanda tangan di bawah ini, ${m.kepalaLabel} ${m.namaSekolah} (NPSN ${m.npsn}), menerangkan dengan sebenarnya bahwa:`,
        '',
        `1. Nama                  : ${val(v, 'namaPegawai')}`,
        `2. NIP / NI PPPK / NUPTK : ${val(v, 'nipPegawai')}`,
        `3. Pangkat / Golongan    : ${val(v, 'pangkatGol')}`,
        `4. Jabatan / Tugas       : ${val(v, 'jabatan')}`,
        `5. Unit Kerja            : ${m.namaSekolah}`,
        `6. Mulai Tugas (TMT)     : ${val(v, 'tmtTugas')}`,
        `7. Beban Kerja           : ${val(v, 'bebanJam')}`,
        '',
        `Adalah benar-benar pendidik/tenaga kependidikan yang masih aktif melaksanakan tugas mengajar/bekerja pada ${m.namaSekolah} Tahun Ajaran ${m.tahunAjaran} dengan berkelakuan baik dan penuh tanggung jawab.`,
        '',
        `Demikian surat keterangan ini dibuat dengan sebenarnya untuk dipergunakan sebagai ${val(v, 'keperluan', 'keperluan administrasi yang sah')}.`,
      ].join('\n'),
  },
  {
    id: 'spt_tu',
    category: 'keputusan_penugasan',
    title: 'Surat Perintah Tugas (SPT) Staf / TU (2 Halaman)',
    shortDesc: 'Penugasan Tenaga Administrasi, Keamanan, & Kebersihan lengkap lampiran 3 tabel resmi.',
    docTitle: 'SURAT PERINTAH TUGAS',
    layoutKind: 'centered_title',
    kodeKlasifikasi: '800',
    sifatDefault: 'Biasa',
    lampiranDefault: '1 (Satu) Lembar',
    perihalDefault: 'Surat Perintah Tugas Tenaga Kependidikan / Staf TU',
    tujuanDefault: 'Tenaga Administrasi, Keamanan & Kebersihan Sekolah',
    usesTeacherPicker: true,
    fields: [
      { key: 'koordinatorTu', label: 'Koordinator Tenaga Administrasi (TU)', type: 'text', placeholder: 'Siti Rahmawati, S.Pd.' },
      { key: 'anggotaTu', label: 'Anggota TU', type: 'text', placeholder: 'Budi Santoso' },
      { key: 'koordinatorKeamanan', label: 'Koordinator Keamanan', type: 'text', placeholder: 'Hendra Gunawan' },
      { key: 'anggotaKeamanan', label: 'Anggota Keamanan', type: 'text', placeholder: 'Darmawan' },
      { key: 'koordinatorKebersihan', label: 'Koordinator Kebersihan', type: 'text', placeholder: 'Suryadi' },
      { key: 'anggotaKebersihan', label: 'Anggota Kebersihan', type: 'text', placeholder: 'Wahyudi' },
    ],
    sampleValues: {
      koordinatorTu: 'Siti Rahmawati, S.Pd.',
      anggotaTu: 'Budi Santoso',
      koordinatorKeamanan: 'Hendra Gunawan',
      anggotaKeamanan: 'Darmawan',
      koordinatorKebersihan: 'Suryadi',
      anggotaKebersihan: 'Wahyudi',
    },
    buildBody: (v, m) =>
      [
        `Dasar : 1. Undang-Undang Nomor 20 Tahun 2003 tentang Sistem Pendidikan Nasional.`,
        `        2. Peraturan Pemerintah Nomor 57 Tahun 2021 jo. PP Nomor 4 Tahun 2022 tentang Standar Nasional Pendidikan.`,
        `        3. Permendiknas RI Nomor 24 Tahun 2008 tentang Standar Tenaga Administrasi Sekolah/Madrasah.`,
        '',
        'CENTER_BOLD:MENUGASKAN:',
        '',
        'Kepada : Nama / NIP / Jabatan  : (terlampir / lebih dari 1 orang)',
        `Untuk  : 1. Melaksanakan tugas sebagai tenaga administrasi, keamanan, dan kebersihan pada ${m.namaSekolah};`,
        `         2. Melaksanakan Surat Perintah Tugas ini dengan saksama dan penuh tanggung jawab;`,
        `         3. Surat Perintah Tugas ini berlaku sejak tanggal ditetapkan.`,
        '',
        'PAGE_BREAK:',
        `LAMPIRAN: Lampiran Surat Perintah Tugas`,
        `SUBTITLE: ${m.namaSekolah}`,
        '',
        'SECTION_BOLD:Tenaga Administrasi',
        'TABEL:',
        'NO | NAMA | NIP / STATUS | JABATAN STAF',
        `1 | ${val(v, 'koordinatorTu')} | Non-ASN / NUPTK | Koordinator Tenaga Administrasi`,
        `2 | ${val(v, 'anggotaTu')} | Non-ASN | Anggota Tenaga Administrasi`,
        '',
        'SECTION_BOLD:Tenaga Keamanan',
        'TABEL:',
        'NO | NAMA | NIP / STATUS | JABATAN STAF',
        `1 | ${val(v, 'koordinatorKeamanan')} | Non-ASN | Koordinator Tenaga Keamanan`,
        `2 | ${val(v, 'anggotaKeamanan')} | Non-ASN | Anggota Tenaga Keamanan`,
        '',
        'SECTION_BOLD:Tenaga Kebersihan',
        'TABEL:',
        'NO | NAMA | NIP / STATUS | JABATAN STAF',
        `1 | ${val(v, 'koordinatorKebersihan')} | Non-ASN | Koordinator Tenaga Kebersihan`,
        `2 | ${val(v, 'anggotaKebersihan')} | Non-ASN | Anggota Tenaga Kebersihan`,
      ].join('\n'),
  },

  // ==================== KATEGORI 2: SURAT KESISWAAN ====================
  {
    id: 'ket_aktif_siswa',
    category: 'kesiswaan',
    title: 'Surat Keterangan Aktif Belajar (Siswa)',
    shortDesc: 'Menyatakan siswa benar aktif belajar untuk syarat PIP, KIP, BPJS, tunjangan orang tua, atau SPMB.',
    docTitle: 'SURAT KETERANGAN AKTIF BELAJAR',
    layoutKind: 'centered_title',
    kodeKlasifikasi: '422',
    sifatDefault: 'Biasa',
    lampiranDefault: '-',
    perihalDefault: 'Surat Keterangan Aktif Belajar Peserta Didik',
    tujuanDefault: 'Orang Tua / Wali Murid / Instansi Terkait',
    usesStudentPicker: true,
    fields: [
      { key: 'namaSiswa', label: 'Nama Lengkap Siswa', type: 'text', placeholder: 'Muhammad Rizky Pratama' },
      { key: 'nisn', label: 'NISN', type: 'text', placeholder: '0154829371' },
      { key: 'ttl', label: 'Tempat, Tanggal Lahir', type: 'text', placeholder: 'Kota Pendidikan, 14 Mei 2015' },
      { key: 'kelas', label: 'Kelas', type: 'text', placeholder: 'V (Lima)' },
      { key: 'namaOrtu', label: 'Nama Orang Tua / Wali', type: 'text', placeholder: 'H. Syahrial Pratama' },
      { key: 'alamat', label: 'Alamat Tempat Tinggal (Sesuai KK)', type: 'text', placeholder: 'Jl. Pendidikan Digital No. 01' },
      { key: 'keperluan', label: 'Keperluan Surat', type: 'text', placeholder: 'Persyaratan pengurusan Beasiswa PIP / Tunjangan Orang Tua / SPMB', colSpan: 2 },
    ],
    sampleValues: {
      namaSiswa: 'Muhammad Rizky Pratama',
      nisn: '0000000001',
      ttl: 'Kota Pendidikan, 14 Mei 2015',
      kelas: 'V (Lima)',
      namaOrtu: 'H. Syahrial Pratama',
      alamat: 'Jl. Pendidikan Digital No. 01 — Portal sipadu.my.id',
      keperluan: 'Persyaratan administrasi pengusulan bantuan pendidikan (PIP)',
    },
    buildBody: (v, m) =>
      [
        `Yang bertanda tangan di bawah ini, ${m.kepalaLabel} ${m.namaSekolah} (NPSN ${m.npsn}), menerangkan dengan sebenarnya bahwa peserta didik:`,
        '',
        `1. Nama Lengkap          : ${val(v, 'namaSiswa')}`,
        `2. NISN                  : ${val(v, 'nisn')}`,
        `3. Tempat, Tanggal Lahir : ${val(v, 'ttl')}`,
        `4. Kelas                 : ${val(v, 'kelas')}`,
        `5. Nama Orang Tua / Wali : ${val(v, 'namaOrtu')}`,
        `6. Alamat                : ${val(v, 'alamat')}`,
        '',
        `Adalah benar-benar peserta didik aktif pada ${m.namaSekolah} pada Semester ${m.semester} Tahun Ajaran ${m.tahunAjaran} dan tercatat aktif dalam basis data ${m.sistemData}.`,
        '',
        `Demikian surat keterangan ini dibuat dengan sebenarnya untuk dipergunakan sebagai ${val(v, 'keperluan')}.`,
      ].join('\n'),
  },
  {
    id: 'pindah_keluar',
    category: 'kesiswaan',
    title: 'Surat Keterangan Pindah Sekolah (Mutasi Keluar)',
    shortDesc: 'Dokumen resmi mutasi keluar siswa lengkap data Dapodik/EMIS, sekolah tujuan, dan 4 tembusan.',
    docTitle: 'SURAT KETERANGAN PINDAH SEKOLAH',
    layoutKind: 'centered_title',
    kodeKlasifikasi: '422',
    sifatDefault: 'Biasa',
    lampiranDefault: '1 (Satu) Berkas Rapor',
    perihalDefault: 'Surat Keterangan Pindah Sekolah (Mutasi Keluar)',
    tujuanDefault: 'Kepala Sekolah Tujuan & Dinas Pendidikan',
    usesStudentPicker: true,
    fields: [
      { key: 'namaSiswa', label: 'Nama Lengkap Siswa', type: 'text', placeholder: 'Raka Aditya Pratama' },
      { key: 'nisNisn', label: 'NIS / NISN', type: 'text', placeholder: '2418 / 0000000002' },
      { key: 'ttl', label: 'Tempat, Tanggal Lahir', type: 'text', placeholder: 'Kota Pendidikan, 18 April 2015' },
      { key: 'jenisKelamin', label: 'Jenis Kelamin', type: 'select', options: ['Laki-laki', 'Perempuan'] },
      { key: 'kelas', label: 'Kelas', type: 'text', placeholder: 'V (Lima)' },
      { key: 'namaOrtu', label: 'Nama Orang Tua / Wali', type: 'text', placeholder: 'Hendra Pratama' },
      { key: 'pekerjaanOrtu', label: 'Pekerjaan Orang Tua', type: 'text', placeholder: 'Karyawan Swasta' },
      { key: 'sekolahTujuan', label: 'Nama Sekolah Tujuan', type: 'text', placeholder: 'SD/MI Tujuan Percontohan' },
      { key: 'npsnTujuan', label: 'NPSN Sekolah Tujuan', type: 'text', placeholder: '00000001' },
      { key: 'alasanPindah', label: 'Alasan Pindah', type: 'text', placeholder: 'Mengikuti kepindahan tugas atau domisili orang tua' },
      { key: 'nomorSuratTerima', label: 'No. Surat Bersedia Menerima dari Sekolah Tujuan', type: 'text', placeholder: '421.2/108/SD/XII/2026', colSpan: 2 },
    ],
    sampleValues: {
      namaSiswa: 'Raka Aditya Pratama',
      nisNisn: '2418 / 0000000002',
      ttl: 'Kota Pendidikan, 18 April 2015',
      jenisKelamin: 'Laki-laki',
      kelas: 'V (Lima)',
      namaOrtu: 'Hendra Pratama',
      pekerjaanOrtu: 'Karyawan Swasta',
      sekolahTujuan: 'SD/MI Tujuan Percontohan',
      npsnTujuan: '00000001',
      alasanPindah: 'Mengikuti kepindahan tugas orang tua',
      nomorSuratTerima: '421.2/108/SD/XII/2026',
    },
    buildBody: (v, m) =>
      [
        `Yang bertanda tangan di bawah ini, ${m.kepalaLabel} ${m.namaSekolah}, menerangkan bahwa:`,
        `1. Nama                  : ${val(v, 'namaSiswa')}`,
        `2. Tempat / Tgl Lahir    : ${val(v, 'ttl')}`,
        `3. Jenis Kelamin         : ${val(v, 'jenisKelamin', 'Laki-laki')}`,
        `4. NIS / NISN            : ${val(v, 'nisNisn')}`,
        `5. Kelas                 : ${val(v, 'kelas')} / Semester ${m.semester} TA ${m.tahunAjaran}`,
        `6. Nama Orang Tua        : ${val(v, 'namaOrtu')}`,
        `7. Pekerjaan Orang Tua   : ${val(v, 'pekerjaanOrtu')}`,
        '',
        `Berdasarkan surat permohonan pindah sekolah dari orang tua/wali serta surat keterangan bersedia menerima Nomor ${val(v, 'nomorSuratTerima')}, peserta didik tersebut di atas pindah sekolah (mutasi keluar) ke:`,
        `1. Sekolah Tujuan        : ${val(v, 'sekolahTujuan')}`,
        `2. NPSN Sekolah Tujuan   : ${val(v, 'npsnTujuan')}`,
        `3. Alasan Pindah         : ${val(v, 'alasanPindah')}`,
        '',
        `Bersama surat ini kami sertakan Buku Laporan Hasil Belajar (Rapor) asli peserta didik yang bersangkutan. Setelah tanggal surat ini diterbitkan, data mutasinya akan diproses pada aplikasi ${m.sistemData}.`,
        '',
        `Demikian surat keterangan pindah sekolah ini dibuat dengan sebenarnya untuk dapat dipergunakan sebagaimana mestinya.`,
        '',
        'Tembusan:',
        `1. Kepala ${m.instansiInduk} (u.p. ${m.bidangDinas})`,
        `2. Koordinator Wilayah Bidang Pendidikan Kecamatan ${m.kecamatan}`,
        '3. Orang tua/wali peserta didik yang bersangkutan',
        '4. Arsip sekolah',
      ].join('\n'),
  },
  {
    id: 'pindah_masuk',
    category: 'kesiswaan',
    title: 'Surat Penerimaan Pindah Sekolah (Mutasi Masuk)',
    shortDesc: 'Surat keterangan bersedia menerima siswa pindahan dari sekolah asal lengkap daya tampung kelas.',
    docTitle: 'SURAT KETERANGAN BERSEDIA MENERIMA SISWA PINDAHAN',
    layoutKind: 'centered_title',
    kodeKlasifikasi: '422',
    sifatDefault: 'Biasa',
    lampiranDefault: '-',
    perihalDefault: 'Surat Penerimaan Pindah Sekolah (Mutasi Masuk)',
    tujuanDefault: 'Kepala Sekolah Asal / Orang Tua Wali Murid',
    usesStudentPicker: true,
    fields: [
      { key: 'namaSiswa', label: 'Nama Lengkap Siswa', type: 'text', placeholder: 'Dina Safitri Lubis' },
      { key: 'nisn', label: 'NISN', type: 'text', placeholder: '0000000003' },
      { key: 'ttl', label: 'Tempat, Tanggal Lahir', type: 'text', placeholder: 'Kota Pendidikan, 22 Agustus 2015' },
      { key: 'jenisKelamin', label: 'Jenis Kelamin', type: 'select', options: ['Perempuan', 'Laki-laki'] },
      { key: 'kelasTujuan', label: 'Diterima di Kelas', type: 'text', placeholder: 'IV (Empat)' },
      { key: 'sekolahAsal', label: 'Sekolah Asal', type: 'text', placeholder: 'SD/MI Asal Percontohan' },
      { key: 'namaOrtu', label: 'Nama Orang Tua / Wali', type: 'text', placeholder: 'Zulfikar Lubis' },
      { key: 'syaratDokumen', label: 'Berkas Persyaratan Tambahan', type: 'text', placeholder: 'Rapor asli, Surat Pindah dari sekolah asal, Fotokopi KK & Akta', colSpan: 2 },
    ],
    sampleValues: {
      namaSiswa: 'Dina Safitri Lubis',
      nisn: '0000000003',
      ttl: 'Kota Pendidikan, 22 Agustus 2015',
      jenisKelamin: 'Perempuan',
      kelasTujuan: 'IV (Empat)',
      sekolahAsal: 'SD/MI Asal Percontohan',
      namaOrtu: 'Zulfikar Lubis',
      syaratDokumen: 'Buku Rapor asli, Surat Keterangan Pindah sekolah asal, Fotokopi KK & Akta Lahir',
    },
    buildBody: (v, m) =>
      [
        `Yang bertanda tangan di bawah ini, ${m.kepalaLabel} ${m.namaSekolah} (NPSN ${m.npsn}), berdasarkan permohonan orang tua/wali serta ketersediaan daya tampung rombongan belajar, menerangkan bahwa kami BERSEDIA MENERIMA mutasi masuk peserta didik berikut:`,
        '',
        `1. Nama Lengkap          : ${val(v, 'namaSiswa')}`,
        `2. NISN                  : ${val(v, 'nisn')}`,
        `3. Tempat, Tanggal Lahir : ${val(v, 'ttl')}`,
        `4. Jenis Kelamin         : ${val(v, 'jenisKelamin', 'Perempuan')}`,
        `5. Asal Sekolah          : ${val(v, 'sekolahAsal')}`,
        `6. Diterima pada Kelas   : ${val(v, 'kelasTujuan')} / TA ${m.tahunAjaran}`,
        `7. Nama Orang Tua / Wali : ${val(v, 'namaOrtu')}`,
        '',
        `Sebagai kelengkapan administrasi penerimaan dan pemrosesan tarik data pada aplikasi ${m.sistemData}, orang tua/wali dimohon menyerahkan: ${val(v, 'syaratDokumen')}.`,
        '',
        `Demikian surat keterangan penerimaan pindah sekolah ini dibuat agar dapat dipergunakan sebagaimana mestinya.`,
      ].join('\n'),
  },
  {
    id: 'panggilan_ortu',
    category: 'kesiswaan',
    title: 'Surat Panggilan Orang Tua / Wali Murid',
    shortDesc: 'Undangan pertemuan resmi wali murid terkait pembinaan kedisiplinan, kehadiran, atau prestasi siswa.',
    layoutKind: 'side_memo',
    kodeKlasifikasi: '422',
    sifatDefault: 'Penting',
    lampiranDefault: '-',
    perihalDefault: 'Panggilan Orang Tua / Wali Murid',
    tujuanDefault: 'Bapak/Ibu Orang Tua/Wali Murid',
    usesStudentPicker: true,
    fields: [
      { key: 'namaSiswa', label: 'Nama Siswa', type: 'text', placeholder: 'Bagus Saputra' },
      { key: 'kelas', label: 'Kelas', type: 'text', placeholder: 'VI A' },
      { key: 'hariTanggal', label: 'Hari / Tanggal Pertemuan', type: 'text', placeholder: 'Selasa, 22 Desember 2026' },
      { key: 'waktu', label: 'Waktu', type: 'text', placeholder: 'Pukul 09.00 WIB' },
      { key: 'tempat', label: 'Tempat / Ruangan', type: 'text', placeholder: 'Ruang Kepala Sekolah / Ruang Guru' },
      { key: 'menemui', label: 'Menemui', type: 'text', placeholder: 'Wali Kelas VI A & Guru BK' },
      { key: 'keperluan', label: 'Hal / Keperluan Pembinaan', type: 'textarea', rows: 2, placeholder: 'Koordinasi pembinaan kehadiran dan pendampingan belajar peserta didik.', colSpan: 2 },
    ],
    sampleValues: {
      namaSiswa: 'Bagus Saputra',
      kelas: 'VI A',
      hariTanggal: 'Selasa, 22 Desember 2026',
      waktu: 'Pukul 09.00 WIB',
      tempat: 'Ruang Guru / Ruang BK',
      menemui: 'Wali Kelas VI A',
      keperluan: 'Koordinasi dan silaturahmi pembinaan kehadiran serta perkembangan belajar peserta didik.',
    },
    buildBody: (v, m) =>
      [
        `Dengan hormat,`,
        `Sehubungan dengan upaya peningkatan pembinaan dan pendampingan perkembangan belajar peserta didik atas nama ${val(v, 'namaSiswa')} (Kelas ${val(v, 'kelas')}), kami mengharapkan kehadiran Bapak/Ibu Orang Tua/Wali Murid pada:`,
        '',
        `1. Hari / Tanggal : ${val(v, 'hariTanggal')}`,
        `2. Waktu          : ${val(v, 'waktu')}`,
        `3. Tempat         : ${val(v, 'tempat')} ${m.namaSekolah}`,
        `4. Menemui        : ${val(v, 'menemui')}`,
        `5. Keperluan      : ${val(v, 'keperluan')}`,
        '',
        `Mengingat pentingnya hal tersebut demi kebaikan pendidikan putra/putri Bapak/Ibu, kami sangat mengharapkan kehadiran Bapak/Ibu tepat pada waktunya. Atas perhatian dan kerja sama yang baik, kami ucapkan terima kasih.`,
      ].join('\n'),
  },
  {
    id: 'rekomendasi_siswa',
    category: 'kesiswaan',
    title: 'Surat Rekomendasi Siswa (Beasiswa / Lomba)',
    shortDesc: 'Rekomendasi resmi sekolah bagi siswa berprestasi untuk beasiswa, seleksi lomba, atau SPMB prestasi.',
    docTitle: 'SURAT REKOMENDASI',
    layoutKind: 'centered_title',
    kodeKlasifikasi: '422',
    sifatDefault: 'Biasa',
    lampiranDefault: '-',
    perihalDefault: 'Rekomendasi Peserta Didik (Beasiswa / Lomba)',
    tujuanDefault: 'Panitia Seleksi / Instansi Pemberi Beasiswa',
    usesStudentPicker: true,
    fields: [
      { key: 'namaSiswa', label: 'Nama Lengkap Siswa', type: 'text', placeholder: 'Nadia Khairunnisa Lubis' },
      { key: 'nisn', label: 'NISN', type: 'text', placeholder: '0147382915' },
      { key: 'kelas', label: 'Kelas', type: 'text', placeholder: 'VI A' },
      { key: 'ttl', label: 'Tempat, Tanggal Lahir', type: 'text', placeholder: 'Kota Pendidikan, 08 Februari 2014' },
      { key: 'prestasi', label: 'Prestasi / Keunggulan Siswa', type: 'textarea', rows: 2, placeholder: 'Peringkat 1 Kelas VI, Juara II OSN Matematika Tingkat Kecamatan.', colSpan: 2 },
      { key: 'tujuanRekomendasi', label: 'Direkomendasikan Untuk', type: 'text', placeholder: 'Seleksi Beasiswa Prestasi / Lomba Tingkat Kabupaten Tahun 2026', colSpan: 2 },
    ],
    sampleValues: {
      namaSiswa: 'Nadia Khairunnisa Lubis',
      nisn: '0147382915',
      kelas: 'VI A',
      ttl: 'Kota Pendidikan, 08 Februari 2014',
      prestasi: 'Peringkat 1 paralel kelas VI serta Juara II OSN Matematika tingkat kecamatan.',
      tujuanRekomendasi: 'Penerima Beasiswa Prestasi & Delegasi Lomba Akademik Tingkat Kabupaten 2026',
    },
    buildBody: (v, m) =>
      [
        `Yang bertanda tangan di bawah ini, ${m.kepalaLabel} ${m.namaSekolah} (NPSN ${m.npsn}), dengan ini memberikan rekomendasi kepada peserta didik:`,
        '',
        `1. Nama Lengkap          : ${val(v, 'namaSiswa')}`,
        `2. NISN                  : ${val(v, 'nisn')}`,
        `3. Tempat, Tanggal Lahir : ${val(v, 'ttl')}`,
        `4. Kelas                 : ${val(v, 'kelas')} Tahun Ajaran ${m.tahunAjaran}`,
        '',
        `Untuk mengikuti / diajukan sebagai: ${val(v, 'tujuanRekomendasi')}.`,
        '',
        `Berdasarkan catatan sekolah, peserta didik tersebut berkelakuan baik, disiplin, jujur, serta memiliki capaian prestasi sebagai berikut: ${val(v, 'prestasi')}`,
        '',
        `Demikian surat rekomendasi ini dibuat dengan sebenarnya untuk dapat dipergunakan sebagaimana mestinya.`,
      ].join('\n'),
  },
  {
    id: 'dispensasi_siswa',
    category: 'kesiswaan',
    title: 'Surat Dispensasi Siswa (Lomba / OSN / O2SN)',
    shortDesc: 'Izin meninggalkan jam pelajaran untuk siswa peserta lomba lengkap tabel siswa & guru pendamping.',
    docTitle: 'SURAT DISPENSASI',
    layoutKind: 'centered_title',
    kodeKlasifikasi: '422',
    sifatDefault: 'Penting',
    lampiranDefault: '-',
    perihalDefault: 'Surat Dispensasi Peserta Didik Mengikuti Kegiatan / Lomba',
    tujuanDefault: 'Guru Kelas / Guru Mata Pelajaran & Panitia',
    usesStudentPicker: true,
    fields: [
      { key: 'siswa1', label: 'Siswa 1 (Nama | NISN | Kelas | Cabang)', type: 'text', placeholder: 'Nadia Khairunnisa | 0000000004 | VI A | OSN Matematika', colSpan: 2 },
      { key: 'siswa2', label: 'Siswa 2 (opsional, format sama)', type: 'text', placeholder: 'Rizky Pratama | 0000000005 | V B | O2SN Atletik', colSpan: 2 },
      { key: 'hariTanggal', label: 'Hari / Tanggal', type: 'text', placeholder: 'Senin–Selasa, 12–13 Mei 2026' },
      { key: 'waktu', label: 'Waktu', type: 'text', placeholder: 'Pukul 07.30 WIB sampai dengan selesai' },
      { key: 'tempat', label: 'Tempat Pelaksanaan', type: 'text', placeholder: 'Aula Dinas Pendidikan Kabupaten', colSpan: 2 },
      { key: 'pendamping', label: 'Guru Pendamping', type: 'text', placeholder: 'Rahmawati Siregar, S.Pd.', colSpan: 2 },
    ],
    sampleValues: {
      siswa1: 'Nadia Khairunnisa | 0000000004 | VI A | OSN Matematika',
      siswa2: 'Muhammad Rizky Pratama | 0000000005 | V B | O2SN Atletik',
      hariTanggal: 'Senin, 28 Desember 2026',
      waktu: 'Pukul 07.30 WIB sampai dengan selesai',
      tempat: 'Gedung Serbaguna Dinas Pendidikan Kabupaten',
      pendamping: 'Rahmawati Siregar, S.Pd.',
    },
    buildBody: (v, m) => {
      const rows = [v.siswa1, v.siswa2].filter((x) => x && x.trim()).map((line, idx) => {
        const parts = line.split('|').map((p) => p.trim());
        return `${idx + 1} | ${parts[0] || '-'} | ${parts[1] || '-'} | ${parts[2] || '-'} | ${parts[3] || '-'}`;
      });
      if (rows.length === 0) {
        rows.push('1 | [Nama Siswa] | [NISN] | [Kelas] | [Cabang Lomba]');
      }
      return [
        `Yang bertanda tangan di bawah ini, ${m.kepalaLabel} ${m.namaSekolah}, dengan ini memberikan dispensasi (izin meninggalkan kegiatan belajar mengajar) kepada peserta didik berikut:`,
        '',
        'TABEL:',
        'No | Nama Siswa | NISN | Kelas | Kegiatan / Cabang',
        ...rows,
        '',
        'Untuk tidak mengikuti pelajaran di kelas pada:',
        `1. Hari / Tanggal  : ${val(v, 'hariTanggal')}`,
        `2. Waktu           : ${val(v, 'waktu')}`,
        `3. Tempat          : ${val(v, 'tempat')}`,
        `4. Guru Pendamping : ${val(v, 'pendamping')}`,
        '',
        'Sehubungan dengan hal tersebut, Bapak/Ibu Guru dimohon mencatat kehadiran siswa sebagai dispensasi (bukan alpa) serta memberikan kesempatan susulan apabila terdapat tugas atau penilaian harian.',
        'Demikian surat dispensasi ini dibuat untuk dipergunakan sebagaimana mestinya.',
        '',
        'Tembusan:',
        '1. Guru Kelas / Guru Mata Pelajaran terkait',
        '2. Arsip sekolah',
      ].join('\n');
    },
  },
  {
    id: 'skl_lulus',
    category: 'kesiswaan',
    title: 'Surat Keterangan Lulus (SKL + Nilai & Foto 3×4)',
    shortDesc: 'SKL sementara resmi untuk pendaftaran SPMB lengkap tabel 9 nilai, rata-rata, & kotak pasfoto 3×4 cm.',
    docTitle: 'SURAT KETERANGAN LULUS',
    layoutKind: 'centered_title',
    kodeKlasifikasi: '422',
    sifatDefault: 'Biasa',
    lampiranDefault: '-',
    perihalDefault: 'Surat Keterangan Lulus (SKL) Peserta Didik',
    tujuanDefault: 'Peserta Didik / Keperluan SPMB',
    hasPasfoto3x4: true,
    usesStudentPicker: true,
    fields: [
      { key: 'namaSiswa', label: 'Nama Lengkap Peserta Didik', type: 'text', placeholder: 'Nadia Khairunnisa Lubis' },
      { key: 'nisn', label: 'NISN', type: 'text', placeholder: '0147382915' },
      { key: 'nis', label: 'NIS (Nomor Induk)', type: 'text', placeholder: '2204' },
      { key: 'ttl', label: 'Tempat, Tanggal Lahir', type: 'text', placeholder: 'Kota Pendidikan, 08 Februari 2014' },
      { key: 'namaOrtu', label: 'Nama Orang Tua / Wali', type: 'text', placeholder: 'H. Rahmad Lubis' },
      { key: 'nomorSkLulus', label: 'No. SK Penetapan Kelulusan', type: 'text', placeholder: '422/040/SK-LULUS/VI/2026' },
      { key: 'nilaiAgama', label: 'Nilai Pend. Agama', type: 'text', placeholder: '88' },
      { key: 'nilaiPancasila', label: 'Nilai Pend. Pancasila', type: 'text', placeholder: '90' },
      { key: 'nilaiBind', label: 'Nilai Bahasa Indonesia', type: 'text', placeholder: '89' },
      { key: 'nilaiMtk', label: 'Nilai Matematika', type: 'text', placeholder: '85' },
      { key: 'nilaiIpas', label: 'Nilai IPAS', type: 'text', placeholder: '87' },
      { key: 'nilaiPjok', label: 'Nilai PJOK', type: 'text', placeholder: '91' },
      { key: 'nilaiSeni', label: 'Nilai Seni Budaya', type: 'text', placeholder: '88' },
      { key: 'nilaiBing', label: 'Nilai Bahasa Inggris', type: 'text', placeholder: '84' },
      { key: 'nilaiMulok', label: 'Nilai Muatan Lokal', type: 'text', placeholder: '86' },
    ],
    sampleValues: {
      namaSiswa: 'Nadia Khairunnisa Lubis',
      nisn: '0147382915',
      nis: '2204',
      ttl: 'Kota Pendidikan, 08 Februari 2014',
      namaOrtu: 'H. Rahmad Lubis',
      nomorSkLulus: '422/040/SK-LULUS/VI/2026',
      nilaiAgama: '88',
      nilaiPancasila: '90',
      nilaiBind: '89',
      nilaiMtk: '85',
      nilaiIpas: '87',
      nilaiPjok: '91',
      nilaiSeni: '88',
      nilaiBing: '84',
      nilaiMulok: '86',
    },
    buildBody: (v, m) => {
      const nums = [
        v.nilaiAgama,
        v.nilaiPancasila,
        v.nilaiBind,
        v.nilaiMtk,
        v.nilaiIpas,
        v.nilaiPjok,
        v.nilaiSeni,
        v.nilaiBing,
        v.nilaiMulok,
      ].map((x) => Number(String(x || '').replace(',', '.')) || 0);
      const valid = nums.filter((n) => n > 0);
      const avg = valid.length ? (nums.reduce((a, b) => a + b, 0) / valid.length).toFixed(2).replace('.', ',') : '0,00';
      return [
        `Yang bertanda tangan di bawah ini, ${m.kepalaLabel} ${m.namaSekolah}, menerangkan bahwa:`,
        `1. Nama Lengkap          : ${val(v, 'namaSiswa')}`,
        `2. Tempat, Tanggal Lahir : ${val(v, 'ttl')}`,
        `3. Nama Orang Tua / Wali : ${val(v, 'namaOrtu')}`,
        `4. Nomor Induk Siswa     : ${val(v, 'nis')}`,
        `5. NISN                  : ${val(v, 'nisn')}`,
        `Berdasarkan Keputusan ${m.kepalaLabel} Nomor ${val(v, 'nomorSkLulus')}, peserta didik tersebut di atas dinyatakan:`,
        'CENTER_BOLD:L U L U S',
        'dengan daftar nilai hasil belajar sebagai berikut:',
        'TABEL:',
        'No | Mata Pelajaran | Nilai',
        `1 | Pendidikan Agama dan Budi Pekerti | ${val(v, 'nilaiAgama', '0')}`,
        `2 | Pendidikan Pancasila | ${val(v, 'nilaiPancasila', '0')}`,
        `3 | Bahasa Indonesia | ${val(v, 'nilaiBind', '0')}`,
        `4 | Matematika | ${val(v, 'nilaiMtk', '0')}`,
        `5 | Ilmu Pengetahuan Alam dan Sosial (IPAS) | ${val(v, 'nilaiIpas', '0')}`,
        `6 | Pendidikan Jasmani, Olahraga, dan Kesehatan (PJOK) | ${val(v, 'nilaiPjok', '0')}`,
        `7 | Seni dan Budaya | ${val(v, 'nilaiSeni', '0')}`,
        `8 | Bahasa Inggris | ${val(v, 'nilaiBing', '0')}`,
        `9 | Muatan Lokal | ${val(v, 'nilaiMulok', '0')}`,
        ` | Rata-rata | ${avg}`,
        `Surat keterangan lulus ini bersifat sementara sampai diterbitkannya ijazah asli dan diberikan untuk keperluan pendaftaran SPMB ke jenjang ${m.jenjangLanjut}.`,
      ].join('\n');
    },
  },

  // ==================== KATEGORI 3: SURAT UNDANGAN & PEMBERITAHUAN ====================
  {
    id: 'undangan_rapat',
    category: 'undangan_pemberitahuan',
    title: 'Surat Undangan Rapat (Guru / Komite / Wali Murid)',
    shortDesc: 'Undangan resmi pembagian rapor, rapat komite sekolah, rapat dewan guru, atau evaluasi semester.',
    layoutKind: 'side_memo',
    kodeKlasifikasi: '005',
    sifatDefault: 'Biasa',
    lampiranDefault: '-',
    perihalDefault: 'Undangan Rapat Pembagian Rapor Semester Ganjil',
    tujuanDefault: 'Bapak/Ibu Orang Tua/Wali Murid',
    fields: [
      { key: 'peserta', label: 'Sasaran / Peserta Undangan', type: 'text', placeholder: 'Bapak/Ibu Orang Tua/Wali Murid Kelas I s.d. VI', colSpan: 2 },
      { key: 'hariTanggal', label: 'Hari / Tanggal', type: 'text', placeholder: 'Sabtu, 26 Desember 2026' },
      { key: 'waktu', label: 'Waktu', type: 'text', placeholder: 'Pukul 08.30 – 11.00 WIB' },
      { key: 'tempat', label: 'Tempat', type: 'text', placeholder: 'Ruang Kelas masing-masing / Aula Sekolah', colSpan: 2 },
      { key: 'agenda', label: 'Agenda Rapat', type: 'text', placeholder: 'Evaluasi pembelajaran & pembagian rapor semester ganjil', colSpan: 2 },
      { key: 'catatan', label: 'Catatan Kehadiran (opsional)', type: 'text', placeholder: 'Apabila berhalangan hadir, mohon diwakilkan oleh wali yang ditunjuk.', colSpan: 2 },
    ],
    sampleValues: {
      peserta: 'Bapak/Ibu Orang Tua/Wali Murid Kelas I s.d. VI',
      hariTanggal: 'Sabtu, 26 Desember 2026',
      waktu: 'Pukul 08.30 – 11.00 WIB',
      tempat: 'Ruang Kelas masing-masing',
      agenda: 'Evaluasi pembelajaran dan pengambilan rapor semester ganjil',
      catatan: 'Apabila berhalangan hadir, mohon diwakilkan oleh wali yang ditunjuk dengan membawa surat pemberitahuan.',
    },
    buildBody: (v, m) =>
      [
        `Dengan hormat,`,
        `Sehubungan dengan agenda kegiatan ${m.satuanLabel} pada Semester ${m.semester} Tahun Ajaran ${m.tahunAjaran}, kami mengundang ${val(v, 'peserta', 'Bapak/Ibu')} untuk hadir pada:`,
        '',
        `1. Hari, tanggal : ${val(v, 'hariTanggal')}`,
        `2. Waktu         : ${val(v, 'waktu')}`,
        `3. Tempat        : ${val(v, 'tempat')} ${m.namaSekolah}`,
        `4. Agenda        : ${val(v, 'agenda')}`,
        '',
        `Mengingat pentingnya acara tersebut, kami mengharapkan kehadiran Bapak/Ibu tepat waktu. ${val(v, 'catatan', '')}`,
        `Demikian surat undangan ini kami sampaikan. Atas perhatian dan kerja sama Bapak/Ibu, kami ucapkan terima kasih.`,
      ].join('\n'),
  },
  {
    id: 'surat_edaran',
    category: 'undangan_pemberitahuan',
    title: 'Surat Edaran / Pemberitahuan Resmi Sekolah',
    shortDesc: 'Edaran libur semester, jadwal masuk awal tahun ajaran, seragam, atau imbauan resmi kepada warga sekolah.',
    docTitle: 'SURAT EDARAN',
    layoutKind: 'centered_title',
    kodeKlasifikasi: '421',
    sifatDefault: 'Biasa',
    lampiranDefault: '-',
    perihalDefault: 'Pemberitahuan Libur Semester & Jadwal Masuk Kembali',
    tujuanDefault: 'Seluruh Guru, Staf, & Orang Tua/Wali Murid',
    fields: [
      { key: 'tentang', label: 'Perihal / Judul Edaran', type: 'text', placeholder: 'Jadwal Libur Semester Ganjil & Awal Masuk Semester Genap', colSpan: 2 },
      { key: 'sasaran', label: 'Ditujukan Kepada', type: 'text', placeholder: 'Seluruh Guru, Tenaga Kependidikan, dan Orang Tua/Wali Murid', colSpan: 2 },
      { key: 'poin1', label: 'Poin Pengumuman 1', type: 'text', placeholder: 'Libur semester berlangsung mulai 28 Desember 2026 s.d. 03 Januari 2027.', colSpan: 2 },
      { key: 'poin2', label: 'Poin Pengumuman 2', type: 'text', placeholder: 'Seluruh peserta didik masuk kembali hari Senin, 04 Januari 2027 pukul 07.15 WIB.', colSpan: 2 },
      { key: 'poin3', label: 'Poin Pengumuman 3 (opsional)', type: 'text', placeholder: 'Orang tua dimohon mengawasi aktivitas belajar dan kesehatan anak selama libur.', colSpan: 2 },
    ],
    sampleValues: {
      tentang: 'Jadwal Libur Semester Ganjil dan Awal Masuk Semester Genap TA 2026/2027',
      sasaran: 'Seluruh Guru, Tenaga Kependidikan, dan Orang Tua/Wali Murid',
      poin1: 'Libur akhir Semester Ganjil dilaksanakan mulai 28 Desember 2026 sampai dengan 03 Januari 2027.',
      poin2: 'Kegiatan belajar mengajar Semester Genap dimulai kembali pada Senin, 04 Januari 2027 pukul 07.15 WIB.',
      poin3: 'Selama masa libur, orang tua/wali diharapkan memantau keamanan, kesehatan, dan kebiasaan membaca peserta didik di rumah.',
    },
    buildBody: (v, m) =>
      [
        `Yth. ${val(v, 'sasaran')}`,
        `di Lingkungan ${m.namaSekolah}`,
        '',
        `Menindaklanjuti Kalender Pendidikan Tahun Ajaran ${m.tahunAjaran} mengenai ${val(v, 'tentang')}, bersama ini kami sampaikan hal-hal sebagai berikut:`,
        '',
        `1. Pemberitahuan I   : ${val(v, 'poin1')}`,
        `2. Pemberitahuan II  : ${val(v, 'poin2')}`,
        ...(v.poin3?.trim() ? [`3. Imbauan Tambahan  : ${v.poin3.trim()}`] : []),
        '',
        `Demikian surat edaran ini disampaikan untuk diketahui dan dilaksanakan bersama. Atas perhatian serta kerja sama Bapak/Ibu, kami ucapkan terima kasih.`,
      ].join('\n'),
  },
  {
    id: 'permohonan_izin_tempat',
    category: 'undangan_pemberitahuan',
    title: 'Surat Permohonan Izin / Peminjaman Tempat',
    shortDesc: 'Memohon izin penggunaan aula, lapangan, gedung, atau fasilitas instansi lain untuk acara sekolah.',
    layoutKind: 'side_memo',
    kodeKlasifikasi: '005',
    sifatDefault: 'Biasa',
    lampiranDefault: '-',
    perihalDefault: 'Permohonan Izin Peminjaman Tempat / Fasilitas',
    tujuanDefault: 'Kepala Pengelola / Pimpinan Instansi',
    fields: [
      { key: 'namaFasilitas', label: 'Nama Tempat / Fasilitas Dipinjam', type: 'text', placeholder: 'Aula Serbaguna Pendidikan', colSpan: 2 },
      { key: 'namaAcara', label: 'Nama Acara / Kegiatan', type: 'text', placeholder: 'Pelepasan Siswa Kelas VI & Pentas Seni', colSpan: 2 },
      { key: 'hariTanggal', label: 'Hari / Tanggal', type: 'text', placeholder: 'Sabtu, 20 Juni 2026' },
      { key: 'waktu', label: 'Waktu', type: 'text', placeholder: 'Pukul 08.00 – 13.00 WIB' },
      { key: 'jumlahPeserta', label: 'Perkiraan Jumlah Peserta', type: 'text', placeholder: '± 200 orang (siswa, guru & wali murid)' },
      { key: 'penanggungJawab', label: 'No. HP / Penanggung Jawab', type: 'text', placeholder: 'Siti Rahmawati (0813-xxxx-xxxx)' },
    ],
    sampleValues: {
      namaFasilitas: 'Aula Serbaguna Gedung Pendidikan',
      namaAcara: 'Acara Pelepasan Siswa & Pentas Seni Akhir Tahun',
      hariTanggal: 'Sabtu, 20 Juni 2026',
      waktu: 'Pukul 08.00 – 13.00 WIB',
      jumlahPeserta: '± 180 orang (peserta didik, guru, dan orang tua/wali)',
      penanggungJawab: 'Siti Rahmawati, S.Pd. (Operator Sekolah)',
    },
    buildBody: (v, m) =>
      [
        `Dengan hormat,`,
        `Sehubungan dengan akan dilaksanakannya ${val(v, 'namaAcara')} oleh ${m.namaSekolah}, kami bermaksud memohon izin untuk meminjam/menggunakan fasilitas ${val(v, 'namaFasilitas')} pada:`,
        '',
        `1. Hari / Tanggal   : ${val(v, 'hariTanggal')}`,
        `2. Waktu            : ${val(v, 'waktu')}`,
        `3. Jumlah Peserta   : ${val(v, 'jumlahPeserta')}`,
        `4. Penanggung Jawab : ${val(v, 'penanggungJawab')}`,
        '',
        `Kami berkomitmen menjaga kebersihan, ketertiban, serta keutuhan seluruh sarana selama kegiatan berlangsung. Demikian permohonan ini kami sampaikan. Atas izin dan dukungan Bapak/Ibu, kami ucapkan terima kasih.`,
      ].join('\n'),
  },

  // ==================== KATEGORI 4: SURAT PENGANTAR & DINAS ====================
  {
    id: 'pengantar_berkas',
    category: 'pengantar_dinas',
    title: 'Surat Pengantar Berkas / Dokumen',
    shortDesc: 'Mengantar berkas laporan BOS, KSP, usulan SK, data guru, atau dokumen resmi ke Dinas/Kemenag.',
    layoutKind: 'side_memo',
    kodeKlasifikasi: '421',
    sifatDefault: 'Biasa',
    lampiranDefault: '1 (Satu) Bundel',
    perihalDefault: 'Pengantar Pengiriman Berkas Administrasi Sekolah',
    tujuanDefault: 'Kepala Dinas Pendidikan / Kemenag Kabupaten',
    fields: [
      { key: 'berkas1', label: 'Berkas 1 (Nama Berkas | Jumlah | Ket.)', type: 'text', placeholder: 'Laporan Pertanggungjawaban BOSP Tahap II | 1 Bundel | Asli', colSpan: 2 },
      { key: 'berkas2', label: 'Berkas 2 (opsional, format sama)', type: 'text', placeholder: 'Rekap Kehadiran Guru & Staf | 1 Rangkap | Asli', colSpan: 2 },
      { key: 'berkas3', label: 'Berkas 3 (opsional, format sama)', type: 'text', placeholder: 'Salinan SPTJM Bermeterai | 1 Lembar | Fotokopi Legal', colSpan: 2 },
    ],
    sampleValues: {
      berkas1: 'Laporan Pertanggungjawaban (SPJ) Dana BOSP Tahap II | 1 Bundel | Dikirim dengan hormat untuk diverifikasi',
      berkas2: 'Rekapitulasi Kehadiran Guru dan Tendik Bulan Desember | 1 Rangkap | Asli bertanda tangan',
      berkas3: 'SPTJM Bermeterai Resmi Kepala Sekolah | 1 Lembar | Asli',
    },
    buildBody: (v) => {
      const rows = [v.berkas1, v.berkas2, v.berkas3].filter((x) => x && x.trim()).map((line, idx) => {
        const parts = line.split('|').map((p) => p.trim());
        return `${idx + 1} | ${parts[0] || '-'} | ${parts[1] || '-'} | ${parts[2] || 'Untuk diketahui / diproses'}`;
      });
      if (rows.length === 0) {
        rows.push('1 | [Uraian Berkas / Dokumen] | 1 Berkas | Dikirim dengan hormat');
      }
      return [
        `Dengan hormat,`,
        `Bersama ini kami kirimkan berkas/dokumen administrasi satuan pendidikan dengan rincian sebagai berikut:`,
        '',
        'TABEL:',
        'No | Jenis Berkas / Dokumen yang Dikirim | Banyaknya | Keterangan',
        ...rows,
        '',
        `Demikian surat pengantar ini disampaikan agar dapat diterima dan dipergunakan sebagaimana mestinya. Atas perhatian Bapak/Ibu, kami ucapkan terima kasih.`,
      ].join('\n');
    },
  },
  {
    id: 'permohonan_dinas',
    category: 'pengantar_dinas',
    title: 'Surat Permohonan Rekomendasi / Bantuan ke Dinas/Kemenag',
    shortDesc: 'Pengajuan rekomendasi kegiatan, bantuan sarpras, pelatihan, atau dukungan program ke instansi induk.',
    layoutKind: 'side_memo',
    kodeKlasifikasi: '421',
    sifatDefault: 'Biasa',
    lampiranDefault: '1 (Satu) Berkas Proposal',
    perihalDefault: 'Permohonan Rekomendasi / Bantuan Program Sekolah',
    tujuanDefault: 'Kepala Dinas Pendidikan / Kemenag Kabupaten',
    fields: [
      { key: 'jenisPermohonan', label: 'Jenis Permohonan', type: 'select', options: ['Rekomendasi Kegiatan / Program', 'Bantuan Sarana & Prasarana', 'Narasumber / Pembinaan', 'Persetujuan Administrasi'] },
      { key: 'namaProgram', label: 'Nama Program / Usulan', type: 'text', placeholder: 'Rehabilitasi Ruang Kelas / Pengadaan Perangkat TIK' },
      { key: 'uraian', label: 'Alasan & Tujuan Permohonan', type: 'textarea', rows: 3, placeholder: 'Guna menunjang kualitas pembelajaran dan pemenuhan standar sarana pendidikan...', colSpan: 2 },
      { key: 'lampiranPendukung', label: 'Dokumen Pendukung Terlampir', type: 'text', placeholder: 'Proposal kegiatan, foto kondisi ruang, & RAB singkat', colSpan: 2 },
    ],
    sampleValues: {
      jenisPermohonan: 'Bantuan Sarana & Prasarana',
      namaProgram: 'Pengadaan Pojok Baca Digital & Perbaikan Pintu Ruang Kelas',
      uraian:
        'Dalam rangka meningkatkan mutu literasi peserta didik serta menciptakan lingkungan belajar yang aman dan nyaman, kami mengajukan permohonan dukungan dan rekomendasi pelaksanaan program tersebut.',
      lampiranPendukung: 'Profil sekolah, dokumentasi kondisi eksisting, dan estimasi kebutuhan anggaran',
    },
    buildBody: (v, m) =>
      [
        `Dengan hormat,`,
        `Sehubungan dengan upaya peningkatan mutu layanan pendidikan di ${m.namaSekolah} (NPSN ${m.npsn}), bersama ini kami mengajukan permohonan ${val(v, 'jenisPermohonan')} untuk: ${val(v, 'namaProgram')}.`,
        '',
        `${val(v, 'uraian')}`,
        '',
        `Sebagai bahan pertimbangan Bapak/Ibu, bersama surat ini kami lampirkan: ${val(v, 'lampiranPendukung')}.`,
        `Demikian permohonan ini kami sampaikan. Besar harapan kami atas berkenannya Bapak/Ibu memberikan rekomendasi dan dukungan. Atas perhatiannya, kami ucapkan terima kasih.`,
      ].join('\n'),
  },
  {
    id: 'surat_balasan',
    category: 'pengantar_dinas',
    title: 'Surat Balasan Resmi',
    shortDesc: 'Menjawab surat masuk dari Dinas, sekolah lain, universitas (magang/penelitian), atau instansi mitra.',
    layoutKind: 'side_memo',
    kodeKlasifikasi: '421',
    sifatDefault: 'Biasa',
    lampiranDefault: '-',
    perihalDefault: 'Balasan Surat Permohonan / Konfirmasi Resmi',
    tujuanDefault: 'Pimpinan Instansi / Pengirim Surat',
    fields: [
      { key: 'nomorSuratMasuk', label: 'Nomor Surat Masuk yang Dibalas', type: 'text', placeholder: '104/UN33/KM/2026' },
      { key: 'tanggalSuratMasuk', label: 'Tanggal Surat Masuk', type: 'text', placeholder: '10 Desember 2026' },
      { key: 'perihalSuratMasuk', label: 'Perihal Surat Masuk', type: 'text', placeholder: 'Permohonan Izin Observasi / Penelitian Mahasiswa', colSpan: 2 },
      { key: 'keputusan', label: 'Keputusan / Tanggapan Sekolah', type: 'select', options: ['Menyetujui / Bersedia Menerima', 'Menyetujui dengan Catatan', 'Belum Dapat Memenuhi Saat Ini'] },
      { key: 'catatanBalasan', label: 'Penjelasan & Tindak Lanjut', type: 'textarea', rows: 3, placeholder: 'Kami menyambut baik dan mempersilakan pelaksanaan kegiatan pada jam efektif sekolah...', colSpan: 2 },
    ],
    sampleValues: {
      nomorSuratMasuk: '104/UN33/KM/2026',
      tanggalSuratMasuk: '10 Desember 2026',
      perihalSuratMasuk: 'Permohonan Izin Observasi & Penelitian Mahasiswa',
      keputusan: 'Menyetujui / Bersedia Menerima',
      catatanBalasan:
        'Kami menyetujui pelaksanaan observasi dimaksud pada hari kerja pukul 08.00–12.00 WIB dengan tetap berkoordinasi bersama guru mata pelajaran terkait serta mematuhi tata tertib sekolah.',
    },
    buildBody: (v, m) =>
      [
        `Dengan hormat,`,
        `Menindaklanjuti surat Bapak/Ibu Nomor ${val(v, 'nomorSuratMasuk')} tanggal ${val(v, 'tanggalSuratMasuk')} perihal ${val(v, 'perihalSuratMasuk')}, dengan ini kami sampaikan tanggapan resmi bahwa ${m.namaSekolah} menyatakan: ${val(v, 'keputusan')}.`,
        '',
        `${val(v, 'catatanBalasan')}`,
        '',
        `Demikian surat balasan ini kami sampaikan agar dapat dijadikan pedoman pelaksanaan lebih lanjut. Atas perhatian dan kerja sama yang baik, kami ucapkan terima kasih.`,
      ].join('\n'),
  },
];

export function getCatalogItemById(id: string | null | undefined): OperatorLetterCatalogItem | undefined {
  return OPERATOR_LETTER_CATALOG.find((item) => item.id === id);
}
