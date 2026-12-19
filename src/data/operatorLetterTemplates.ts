import type { SuratSifat } from '../../shared/siapbosTypes.ts';
import type { SchoolSettings } from '../types/schoolAdmin.ts';

export type OperatorLetterLayoutKind = 'centered_title' | 'side_memo';

export type OperatorLetterTemplateId =
  | 'dispensasi_siswa'
  | 'skl_lulus'
  | 'pindah_sekolah'
  | 'ket_sekolah'
  | 'surat_tugas_guru'
  | 'spt_tu'
  | 'undangan_rapor'
  | 'permohonan_rekomendasi';

export interface SuratKeluarQuickTemplate {
  id: OperatorLetterTemplateId;
  label: string;
  shortDesc: string;
  docTitle?: string; // Centered uppercase heading for centered_title layout
  layoutKind: OperatorLetterLayoutKind;
  kodeKlasifikasi: string;
  sifatSurat: SuratSifat;
  asalAtauTujuan: string;
  perihal: string;
  ringkasanIsi: string;
  lampiranDefault?: string;
  hasPasfoto3x4?: boolean;
  buildIsiSurat: (settings: Partial<SchoolSettings>) => string;
}

function getSchoolCtx(settings: Partial<SchoolSettings>) {
  const namaSekolah = settings.namaSekolah?.trim() || '[Nama Sekolah]';
  const jenjang = settings.jenjang?.trim() || 'SD';
  const isMadrasah = jenjang === 'MI' || jenjang === 'MTs' || jenjang === 'MA';
  const kepalaLabel = isMadrasah ? 'Kepala Madrasah' : 'Kepala Sekolah';
  const satuanLabel = isMadrasah ? 'Madrasah' : 'Sekolah';
  const namaKepsek = settings.namaKepalaSekolah?.trim() || '[Nama Lengkap Kepala Sekolah]';
  const nipKepsek = settings.nipKepalaSekolah?.trim() || '[NIP Kepala Sekolah]';
  const kecamatan = settings.kecamatan?.trim() || '[Kecamatan]';
  const kota = settings.kotaTempatCetak?.trim() || '[Kabupaten/Kota]';
  const provinsi = settings.provinsi?.trim() || '[Provinsi]';
  const tahunAjaran = settings.tahunAjaran?.trim() || '2026/2027';
  const semester = settings.semester?.trim() || 'Ganjil';
  const wilayah =
    settings.kecamatan?.trim() || settings.kotaTempatCetak?.trim()
      ? `Kecamatan ${kecamatan}, ${kota}, Provinsi ${provinsi}`
      : '[Kecamatan, Kabupaten/Kota, Provinsi]';
  const jenjangLanjut =
    jenjang === 'SD' || jenjang === 'MI'
      ? 'SMP/MTs atau sederajat'
      : jenjang === 'SMP' || jenjang === 'MTs'
        ? 'SMA/SMK/MA atau sederajat'
        : 'Perguruan Tinggi / Dunia Kerja';
  const kelasRange =
    jenjang === 'SD' || jenjang === 'MI'
      ? 'kelas I (satu) sampai dengan VI (enam)'
      : jenjang === 'SMP' || jenjang === 'MTs'
        ? 'kelas VII (tujuh) sampai dengan IX (sembilan)'
        : 'kelas X (sepuluh) sampai dengan XII (dua belas)';
  const bidangDinas = isMadrasah
    ? 'Kasi Pendidikan Madrasah'
    : jenjang === 'SD' || jenjang === 'PAUD'
      ? 'Bidang Pembinaan SD'
      : jenjang === 'SMP'
        ? 'Bidang Pembinaan SMP'
        : 'Bidang Pembinaan SMA/SMK';
  const instansiInduk = isMadrasah
    ? `Kantor Kementerian Agama ${kota}`
    : `Dinas Pendidikan ${kota}`;
  const sistemData = isMadrasah ? 'EMIS' : 'Dapodik';

  return {
    namaSekolah,
    jenjang,
    isMadrasah,
    kepalaLabel,
    satuanLabel,
    namaKepsek,
    nipKepsek,
    kecamatan,
    kota,
    provinsi,
    tahunAjaran,
    semester,
    wilayah,
    jenjangLanjut,
    kelasRange,
    bidangDinas,
    instansiInduk,
    sistemData,
  };
}

export const SURAT_KELUAR_TEMPLATES: SuratKeluarQuickTemplate[] = [
  {
    id: 'dispensasi_siswa',
    label: 'Surat Dispensasi Siswa',
    shortDesc: 'Izin lomba OSN, O2SN, FLS2N, Pramuka, atau olahraga + tabel siswa.',
    docTitle: 'SURAT DISPENSASI',
    layoutKind: 'centered_title',
    kodeKlasifikasi: '422',
    sifatSurat: 'Penting',
    asalAtauTujuan: 'Guru Kelas / Guru Mata Pelajaran & Panitia Kegiatan',
    perihal: 'Surat Dispensasi Peserta Didik Mengikuti Kegiatan / Lomba',
    ringkasanIsi: 'Pemberian izin dispensasi peserta didik mengikuti lomba / kegiatan resmi sekolah.',
    buildIsiSurat: (settings) => {
      const s = getSchoolCtx(settings);
      return [
        `Yang bertanda tangan di bawah ini, ${s.kepalaLabel} ${s.namaSekolah}, dengan ini memberikan dispensasi (izin meninggalkan kegiatan belajar mengajar) kepada peserta didik berikut:`,
        '',
        'TABEL:',
        'No | Nama Siswa | NISN | Kelas | Kegiatan / Cabang',
        '1 | [Nama Lengkap Siswa 1] | [01XXXXXXXX] | [Kelas] | [OSN Matematika / FLS2N Menyanyi Solo]',
        '2 | [Nama Lengkap Siswa 2] | [01XXXXXXXX] | [Kelas] | [O2SN Atletik / Pramuka Penggalang]',
        '3 | [Nama Lengkap Siswa 3] | [01XXXXXXXX] | [Kelas] | [Pertandingan Futsal Antarsekolah]',
        '',
        'Untuk tidak mengikuti pelajaran di kelas pada:',
        '1. Hari / Tanggal  : [Hari, Tanggal Pelaksanaan s.d. Selesai]',
        '2. Waktu           : Pukul [07.30 WIB s.d. selesai]',
        '3. Tempat          : [Lokasi Pelaksanaan Lomba / Lapangan / Bumi Perkemahan]',
        '4. Guru Pendamping : [Nama Lengkap Guru Pendamping, S.Pd.]',
        '',
        'Sehubungan dengan hal tersebut, Bapak/Ibu Guru mata pelajaran maupun guru kelas dimohon mencatat kehadiran siswa yang bersangkutan sebagai dispensasi (bukan alpa) serta memberikan kesempatan susulan apabila terdapat tugas atau penilaian harian pada jam pelajaran tersebut.',
        '',
        'Demikian surat dispensasi ini dibuat untuk dipergunakan sebagaimana mestinya.',
        '',
        'Tembusan:',
        '1. Guru Kelas / Guru Mata Pelajaran terkait',
        `2. Arsip ${s.satuanLabel.toLowerCase()}`,
      ].join('\n');
    },
  },
  {
    id: 'skl_lulus',
    label: 'Surat Keterangan Lulus (SKL)',
    shortDesc: 'Identitas siswa, status LULUS, tabel nilai 9 mapel & kotak foto 3×4 cm.',
    docTitle: 'SURAT KETERANGAN LULUS',
    layoutKind: 'centered_title',
    kodeKlasifikasi: '422',
    sifatSurat: 'Penting',
    asalAtauTujuan: 'Peserta Didik / Orang Tua / Panitia SPMB',
    perihal: 'Surat Keterangan Lulus (SKL) Sementara Peserta Didik',
    ringkasanIsi: 'Keterangan kelulusan sementara beserta daftar nilai rata-rata untuk pendaftaran SPMB.',
    hasPasfoto3x4: true,
    buildIsiSurat: (settings) => {
      const s = getSchoolCtx(settings);
      return [
        `Yang bertanda tangan di bawah ini, ${s.kepalaLabel} ${s.namaSekolah}, ${s.wilayah}, menerangkan bahwa:`,
        '',
        '1. Nama Lengkap          : [Nama Lengkap Peserta Didik]',
        '2. Tempat, Tanggal Lahir : [Tempat Lahir, DD MMMM YYYY]',
        '3. Nama Orang Tua / Wali : [Nama Lengkap Ayah / Ibu / Wali]',
        '4. Nomor Induk Siswa     : [Nomor Induk Siswa]',
        '5. NISN                  : [01XXXXXXXX]',
        '',
        `Berdasarkan Keputusan ${s.kepalaLabel} ${s.namaSekolah} Nomor [Nomor SK Kelulusan] tanggal [DD MMMM YYYY] tentang Penetapan Kelulusan Peserta Didik Tahun Ajaran ${s.tahunAjaran}, peserta didik tersebut di atas dinyatakan:`,
        '',
        'CENTER_BOLD:L U L U S',
        '',
        'dengan daftar nilai hasil belajar sebagai berikut:',
        '',
        'TABEL:',
        'No | Mata Pelajaran | Nilai',
        '1 | Pendidikan Agama dan Budi Pekerti | [00,00]',
        '2 | Pendidikan Pancasila | [00,00]',
        '3 | Bahasa Indonesia | [00,00]',
        '4 | Matematika | [00,00]',
        '5 | Ilmu Pengetahuan Alam dan Sosial (IPAS) | [00,00]',
        '6 | Pendidikan Jasmani, Olahraga, dan Kesehatan (PJOK) | [00,00]',
        '7 | Seni dan Budaya | [00,00]',
        '8 | Bahasa Inggris | [00,00]',
        '9 | Muatan Lokal ([Nama Muatan Lokal]) | [00,00]',
        ' | Rata-rata | [00,00]',
        '',
        `Surat keterangan lulus ini bersifat sementara sampai diterbitkannya ijazah asli dan diberikan untuk keperluan pendaftaran Sistem Penerimaan Murid Baru (SPMB) ke jenjang ${s.jenjangLanjut}.`,
      ].join('\n');
    },
  },
  {
    id: 'pindah_sekolah',
    label: 'Surat Pindah Sekolah (Mutasi)',
    shortDesc: 'Mutasi keluar Dapodik/EMIS, rincian sekolah tujuan & 4 tembusan.',
    docTitle: 'SURAT KETERANGAN PINDAH SEKOLAH',
    layoutKind: 'centered_title',
    kodeKlasifikasi: '422',
    sifatSurat: 'Biasa',
    asalAtauTujuan: 'Orang Tua / Wali Murid & Kepala Sekolah Tujuan',
    perihal: 'Surat Keterangan Pindah Sekolah (Mutasi Keluar)',
    ringkasanIsi: 'Keterangan mutasi keluar peserta didik disertai rapor asli dan pemrosesan Dapodik/EMIS.',
    buildIsiSurat: (settings) => {
      const s = getSchoolCtx(settings);
      return [
        `Yang bertanda tangan di bawah ini, ${s.kepalaLabel} ${s.namaSekolah}, ${s.wilayah}, menerangkan bahwa:`,
        '',
        '1. Nama                  : [Nama Lengkap Peserta Didik]',
        '2. Tempat / Tgl Lahir    : [Tempat Lahir, DD MMMM YYYY]',
        '3. Jenis Kelamin         : [Laki-laki / Perempuan]',
        '4. NIS / NISN            : [Nomor Induk Siswa] / [01XXXXXXXX]',
        `5. Kelas                 : [Kelas / Semester ${s.semester} Tahun Ajaran ${s.tahunAjaran}]`,
        '6. Nama Orang Tua        : [Nama Lengkap Ayah / Ibu / Wali]',
        '7. Pekerjaan Orang Tua   : [Pekerjaan Orang Tua / Wali]',
        '8. Alamat Orang Tua      : [Alamat Lengkap Sesuai KK / Domisili]',
        '',
        `Berdasarkan surat permohonan pindah sekolah dari orang tua/wali tertanggal [Tanggal Permohonan] serta surat keterangan bersedia menerima dari sekolah tujuan Nomor [Nomor Surat Sekolah Tujuan] tanggal [Tanggal Surat], peserta didik tersebut di atas pindah sekolah (mutasi keluar) dengan rincian berikut:`,
        '',
        '1. Sekolah Tujuan        : [Nama Sekolah Tujuan]',
        '2. NPSN Sekolah Tujuan   : [Nomor NPSN Tujuan]',
        '3. Alamat Sekolah Tujuan : [Jalan, Desa/Kelurahan, Kecamatan, Kab./Kota, Provinsi]',
        '4. Alasan Pindah         : [Mengikuti kepindahan tugas / domisili orang tua]',
        '',
        `Bersama surat ini kami sertakan Buku Laporan Hasil Belajar (Rapor) asli peserta didik yang bersangkutan. Setelah tanggal surat ini diterbitkan, peserta didik tersebut tidak lagi terdaftar sebagai peserta didik aktif pada ${s.namaSekolah} dan data mutasinya akan diproses pada aplikasi ${s.sistemData}.`,
        '',
        'Demikian surat keterangan pindah sekolah ini dibuat dengan sebenarnya untuk dapat dipergunakan sebagaimana mestinya.',
        '',
        'Tembusan:',
        `1. Kepala ${s.instansiInduk} (u.p. ${s.bidangDinas})`,
        `2. Koordinator Wilayah / Pengawas Pembina Kecamatan ${s.kecamatan}`,
        '3. Orang tua/wali peserta didik yang bersangkutan',
        `4. Arsip ${s.satuanLabel.toLowerCase()}`,
      ].join('\n');
    },
  },
  {
    id: 'ket_sekolah',
    label: 'Surat Keterangan Sekolah',
    shortDesc: 'Bukti siswa aktif belajar, alamat KK/domisili, untuk SPMB/beasiswa.',
    docTitle: 'SURAT KETERANGAN SEKOLAH',
    layoutKind: 'centered_title',
    kodeKlasifikasi: '422',
    sifatSurat: 'Biasa',
    asalAtauTujuan: 'Orang Tua / Wali Murid / Instansi Penerima',
    perihal: 'Surat Keterangan Peserta Didik Aktif Sekolah',
    ringkasanIsi: 'Keterangan resmi bahwa peserta didik benar bersekolah aktif beserta alamat KK & domisili.',
    buildIsiSurat: (settings) => {
      const s = getSchoolCtx(settings);
      return [
        'Yang bertanda tangan di bawah ini, saya:',
        '',
        `Nama    : ${s.namaKepsek}`,
        `NIP     : ${s.nipKepsek}`,
        `Jabatan : ${s.kepalaLabel} ${s.namaSekolah}`,
        '',
        'Menerangkan dengan sebenarnya bahwa peserta didik:',
        '',
        'Nama                  : [Nama Lengkap Peserta Didik]',
        'NISN                  : [01XXXXXXXX]',
        'Tempat, Tanggal Lahir : [Tempat Lahir, DD MMMM YYYY]',
        'Alamat (sesuai KK)    : [Alamat Lengkap Sesuai Kartu Keluarga]',
        'Alamat Tempat Tinggal : [Alamat Domisili Saat Ini]',
        '',
        `adalah siswa yang benar-benar bersekolah dan terdaftar aktif di ${s.namaSekolah} mulai ${s.kelasRange}.`,
        '',
        `Demikian surat keterangan ini saya buat dengan sebenarnya untuk digunakan sebagai syarat pendaftaran ${s.jenjangLanjut === 'Perguruan Tinggi / Dunia Kerja' ? 'administrasi pendidikan / beasiswa' : `SPMB ${s.jenjangLanjut}`} Tahun Ajaran ${s.tahunAjaran} atau keperluan lain yang sah.`,
      ].join('\n');
    },
  },
  {
    id: 'surat_tugas_guru',
    label: 'Surat Tugas Guru (KKG / Gugus)',
    shortDesc: 'Blok pemberi tugas, guru ditugaskan, agenda KKG & wajib laporan.',
    docTitle: 'SURAT TUGAS',
    layoutKind: 'centered_title',
    kodeKlasifikasi: '094',
    sifatSurat: 'Penting',
    asalAtauTujuan: 'Guru / Tenaga Pendidik yang Ditugaskan',
    perihal: 'Surat Tugas Menghadiri Kegiatan KKG / Rapat Gugus / Dinas',
    ringkasanIsi: 'Penugasan resmi guru menghadiri kegiatan KKG, rapat gugus, bimtek, atau dinas luar.',
    buildIsiSurat: (settings) => {
      const s = getSchoolCtx(settings);
      return [
        'Yang bertanda tangan di bawah ini:',
        '',
        `1. Nama          : ${s.namaKepsek}`,
        `2. NIP           : ${s.nipKepsek}`,
        '3. Pangkat / Gol : [Pembina / IV.a]',
        `4. Jabatan       : ${s.kepalaLabel}`,
        `5. Unit Kerja    : ${s.namaSekolah}`,
        '',
        'Dengan ini menugaskan kepada:',
        '',
        '1. Nama          : [Nama Lengkap Guru, S.Pd.]',
        '2. NIP / NI PPPK : [19XXXXXXXXXXXXXXXX]',
        '3. Pangkat / Gol : [Penata Muda / III.a atau Golongan IX]',
        '4. Jabatan       : [Guru Kelas / Guru Mata Pelajaran]',
        '',
        'Untuk melaksanakan tugas menghadiri kegiatan Rapat Gugus / Kelompok Kerja Guru (KKG) [Nama/Nomor Gugus], yang dilaksanakan pada:',
        '',
        '1. Hari / Tanggal : [Hari, DD MMMM YYYY]',
        '2. Waktu          : Pukul [08.00 WIB s.d. selesai]',
        '3. Tempat         : [SD/SMP Inti / Aula Gugus, Alamat Lengkap]',
        '4. Agenda         : [Penyusunan Perangkat Ajar / Evaluasi Pembelajaran Semester]',
        '',
        `Demikian surat tugas ini dibuat untuk dilaksanakan dengan penuh tanggung jawab serta menyampaikan laporan hasil kegiatan secara tertulis kepada ${s.kepalaLabel}.`,
      ].join('\n');
    },
  },
  {
    id: 'spt_tu',
    label: 'SPT Staf / TU (2 Hal. + Lampiran)',
    shortDesc: 'Surat Perintah Tugas tendik + lampiran tabel Administrasi, Keamanan, Kebersihan.',
    docTitle: 'SURAT PERINTAH TUGAS',
    layoutKind: 'centered_title',
    kodeKlasifikasi: '800',
    sifatSurat: 'Penting',
    asalAtauTujuan: 'Tenaga Administrasi, Keamanan & Kebersihan Sekolah',
    perihal: 'Surat Perintah Tugas Tenaga Kependidikan / Staf TU',
    ringkasanIsi: 'Penugasan staf administrasi, keamanan, dan kebersihan sekolah beserta lampiran 3 tabel.',
    lampiranDefault: '1 (satu) lembar daftar nama',
    buildIsiSurat: (settings) => {
      const s = getSchoolCtx(settings);
      return [
        'Dasar :',
        '1. Undang-Undang Nomor 20 Tahun 2003 tentang Sistem Pendidikan Nasional;',
        '2. Peraturan Pemerintah Nomor 57 Tahun 2021 jo. PP Nomor 4 Tahun 2022 tentang Standar Nasional Pendidikan;',
        '3. Peraturan Menteri Pendidikan Nasional RI Nomor 24 Tahun 2008 tentang Standar Tenaga Administrasi Sekolah/Madrasah.',
        '',
        'CENTER_BOLD:MENUGASKAN',
        '',
        'Kepada :',
        'Nama             : (terlampir / lebih dari 1 orang)',
        'Pangkat / Gol.   : (terlampir / lebih dari 1 orang)',
        'NIP / NUPTK      : (terlampir / lebih dari 1 orang)',
        'Jabatan          : (terlampir / lebih dari 1 orang)',
        '',
        'Untuk :',
        `1. Melaksanakan tugas sebagai Tenaga Administrasi / Tenaga Keamanan / Tenaga Kebersihan *) di ${s.namaSekolah}, ${s.instansiInduk};`,
        '2. Melaksanakan Surat Perintah Tugas ini dengan saksama dan penuh tanggung jawab;',
        '3. Surat Perintah Tugas ini berlaku mulai sejak tanggal dikeluarkan.',
        '',
        'Catatan *) Pilihan pengisian jabatan staf pada lampiran: Tenaga Administrasi (Koordinator/Anggota), Tenaga Keamanan (Koordinator/Anggota), dan Tenaga Kebersihan (Koordinator/Anggota).',
        '',
        'PAGE_BREAK:',
        'LAMPIRAN:Lampiran Surat Perintah Tugas',
        `SUBTITLE:${s.namaSekolah} · Tahun Pelajaran ${s.tahunAjaran}`,
        '',
        'SECTION_BOLD:A. Tenaga Administrasi',
        'TABEL:',
        'No | Nama Lengkap | NIP / Pangkat / NUPTK | Jabatan Staf',
        '1 | [Nama Koordinator TU] | [NIP / Golongan] | Koordinator Tenaga Administrasi',
        '2 | [Nama Staf TU] | [NUPTK / Non-ASN] | Anggota Tenaga Administrasi',
        '',
        'SECTION_BOLD:B. Tenaga Keamanan',
        'TABEL:',
        'No | Nama Lengkap | NIP / Pangkat / NUPTK | Jabatan Staf',
        '1 | [Nama Koordinator Keamanan] | [NIP / Non-ASN] | Koordinator Tenaga Keamanan',
        '2 | [Nama Petugas Keamanan] | [NUPTK / Non-ASN] | Anggota Tenaga Keamanan',
        '',
        'SECTION_BOLD:C. Tenaga Kebersihan',
        'TABEL:',
        'No | Nama Lengkap | NIP / Pangkat / NUPTK | Jabatan Staf',
        '1 | [Nama Koordinator Kebersihan] | [NIP / Non-ASN] | Koordinator Tenaga Kebersihan',
        '2 | [Nama Petugas Kebersihan] | [NUPTK / Non-ASN] | Anggota Tenaga Kebersihan',
      ].join('\n');
    },
  },
  {
    id: 'undangan_rapor',
    label: 'Undangan Pembagian Rapor',
    shortDesc: 'Surat resmi orang tua/wali murid, jadwal, agenda & klausul perwakilan.',
    layoutKind: 'side_memo',
    kodeKlasifikasi: '005',
    sifatSurat: 'Penting',
    asalAtauTujuan: 'Bapak/Ibu Orang Tua/Wali Murid',
    perihal: 'Undangan Rapat Pembagian Rapor Semester Ganjil',
    ringkasanIsi: 'Undangan evaluasi pembelajaran dan pengambilan rapor semester kepada orang tua/wali murid.',
    buildIsiSurat: (settings) => {
      const s = getSchoolCtx(settings);
      return [
        'Dengan hormat,',
        '',
        `Sehubungan dengan berakhirnya kegiatan pembelajaran Semester ${s.semester} Tahun Ajaran ${s.tahunAjaran}, kami mengundang Bapak/Ibu untuk hadir pada rapat sekaligus pengambilan laporan hasil belajar peserta didik yang akan dilaksanakan pada:`,
        '',
        '1. Hari, tanggal : [Sabtu, 26 Desember 2026]',
        '2. Waktu         : Pukul [08.30 – 11.00 WIB]',
        '3. Tempat        : Ruang Kelas masing-masing',
        `4. Agenda        : Evaluasi pembelajaran dan pembagian rapor semester ${s.semester.toLowerCase()}`,
        '',
        'Mengingat pentingnya acara tersebut, kami mengharapkan kehadiran Bapak/Ibu tepat waktu. Apabila berhalangan hadir, mohon diwakilkan oleh wali yang ditunjuk dengan membawa surat pemberitahuan.',
        '',
        'Demikian surat undangan ini kami sampaikan. Atas perhatian dan kerja sama Bapak/Ibu, kami ucapkan terima kasih.',
      ].join('\n');
    },
  },
  {
    id: 'permohonan_rekomendasi',
    label: 'Surat Permohonan / Rekomendasi',
    shortDesc: 'Permohonan bantuan, izin kegiatan, atau rekomendasi kedinasan.',
    layoutKind: 'side_memo',
    kodeKlasifikasi: '421',
    sifatSurat: 'Penting',
    asalAtauTujuan: 'Kepala Dinas Pendidikan / Instansi Terkait',
    perihal: 'Permohonan Rekomendasi / Dukungan Pelaksanaan Kegiatan Sekolah',
    ringkasanIsi: 'Permohonan rekomendasi dan dukungan pelaksanaan program satuan pendidikan.',
    buildIsiSurat: (settings) => {
      const s = getSchoolCtx(settings);
      return [
        'Dengan hormat,',
        '',
        `Sehubungan dengan akan dilaksanakannya [Nama Program / Kegiatan] di lingkungan ${s.namaSekolah}, bersama ini kami mengajukan permohonan rekomendasi dan dukungan pelaksanaan kegiatan dimaksud guna kelancaran administrasi serta peningkatan mutu pembelajaran di satuan pendidikan kami.`,
        '',
        'Sebagai bahan pertimbangan, bersama surat ini kami lampirkan rincian rencana kegiatan dan data pendukung yang diperlukan.',
        '',
        'Demikian permohonan ini kami sampaikan. Atas perhatian, arahan, dan perkenan Bapak/Ibu, kami ucapkan terima kasih.',
      ].join('\n');
    },
  },
];

export type DetectedOperatorLayout = {
  layoutKind: OperatorLetterLayoutKind;
  docTitle?: string;
  hasPasfoto3x4?: boolean;
};

/**
 * Determines the appropriate official print layout (centered title vs side-header memo)
 * based on letter subject/classification or content cues.
 */
export function detectOperatorLetterLayout(
  perihal: string,
  isiSurat: string
): DetectedOperatorLayout {
  const upper = `${perihal}`.toUpperCase();
  if (upper.includes('DISPENSASI')) {
    return { layoutKind: 'centered_title', docTitle: 'SURAT DISPENSASI' };
  }
  if (upper.includes('KETERANGAN LULUS') || upper.includes('(SKL)')) {
    return { layoutKind: 'centered_title', docTitle: 'SURAT KETERANGAN LULUS', hasPasfoto3x4: true };
  }
  if (upper.includes('PINDAH SEKOLAH') || upper.includes('MUTASI')) {
    return { layoutKind: 'centered_title', docTitle: 'SURAT KETERANGAN PINDAH SEKOLAH' };
  }
  if (upper.includes('PERINTAH TUGAS') || upper.includes('SPT ')) {
    return { layoutKind: 'centered_title', docTitle: 'SURAT PERINTAH TUGAS' };
  }
  if (upper.includes('SURAT TUGAS')) {
    return { layoutKind: 'centered_title', docTitle: 'SURAT TUGAS' };
  }
  if (upper.includes('KETERANGAN SEKOLAH') || upper.includes('AKTIF')) {
    return { layoutKind: 'centered_title', docTitle: 'SURAT KETERANGAN SEKOLAH' };
  }
  if (isiSurat.includes('CENTER_BOLD:L U L U S')) {
    return { layoutKind: 'centered_title', docTitle: 'SURAT KETERANGAN LULUS', hasPasfoto3x4: true };
  }
  if (isiSurat.includes('CENTER_BOLD:MENUGASKAN')) {
    return { layoutKind: 'centered_title', docTitle: 'SURAT PERINTAH TUGAS' };
  }
  return { layoutKind: 'side_memo' };
}

export interface ParsedLetterBlock {
  type: 'paragraph' | 'center_bold' | 'section_bold' | 'table' | 'kv_list' | 'tembusan' | 'lampiran_header';
  text?: string;
  subtitle?: string;
  headers?: string[];
  rows?: string[][];
  items?: Array<{ label: string; value: string }>;
  lines?: string[];
}

export function splitLetterPages(rawText: string): string[] {
  return rawText
    .split(/\n?PAGE_BREAK:\s*\n?/g)
    .map((p) => p.trim())
    .filter(Boolean);
}

/**
 * Parses clean editable textarea syntax (including TABEL:, CENTER_BOLD:,
 * SECTION_BOLD:, LAMPIRAN:, SUBTITLE:, Tembusan:, and aligned colon lists)
 * into structured blocks ready for crisp official F4/A4 rendering.
 */
export function parseOperatorLetterPage(pageText: string): ParsedLetterBlock[] {
  const lines = pageText.replace(/\r\n?/g, '\n').split('\n');
  const blocks: ParsedLetterBlock[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i].trim();
    if (!line) {
      i += 1;
      continue;
    }

    if (line.startsWith('LAMPIRAN:')) {
      const title = line.slice('LAMPIRAN:'.length).trim();
      let subtitle: string | undefined;
      if (i + 1 < lines.length && lines[i + 1].trim().startsWith('SUBTITLE:')) {
        subtitle = lines[i + 1].trim().slice('SUBTITLE:'.length).trim();
        i += 1;
      }
      blocks.push({ type: 'lampiran_header', text: title, subtitle });
      i += 1;
      continue;
    }

    if (line.startsWith('CENTER_BOLD:')) {
      blocks.push({ type: 'center_bold', text: line.slice('CENTER_BOLD:'.length).trim() });
      i += 1;
      continue;
    }

    if (line.startsWith('SECTION_BOLD:')) {
      blocks.push({ type: 'section_bold', text: line.slice('SECTION_BOLD:'.length).trim() });
      i += 1;
      continue;
    }

    if (line === 'TABEL:') {
      i += 1;
      const tableLines: string[] = [];
      while (i < lines.length && lines[i].trim().includes('|')) {
        tableLines.push(lines[i].trim());
        i += 1;
      }
      if (tableLines.length > 0) {
        const parseRow = (rowStr: string) => rowStr.split('|').map((c) => c.trim());
        const headers = parseRow(tableLines[0]);
        const rows = tableLines.slice(1).map(parseRow);
        blocks.push({ type: 'table', headers, rows });
      }
      continue;
    }

    if (/^tembusan\s*:?\s*$/i.test(line)) {
      i += 1;
      const tembusanLines: string[] = [];
      while (i < lines.length && lines[i].trim()) {
        tembusanLines.push(lines[i].trim());
        i += 1;
      }
      blocks.push({ type: 'tembusan', lines: tembusanLines });
      continue;
    }

    // Group consecutive "Label : Value" lines into aligned table-free key-value list
    const kvMatch = (l: string) => {
      const m = l.match(/^((?:\d+\.\s+)?[^:|]{2,32}?)\s+:\s+(.*)$/);
      return m ? { label: m[1].trim(), value: m[2].trim() } : null;
    };

    if (kvMatch(line)) {
      const items: Array<{ label: string; value: string }> = [];
      while (i < lines.length) {
        const cur = lines[i].trim();
        const m = kvMatch(cur);
        if (!m) break;
        items.push(m);
        i += 1;
      }
      blocks.push({ type: 'kv_list', items });
      continue;
    }

    // Plain paragraph (collect contiguous non-marker lines)
    const paraLines: string[] = [lines[i].trim()];
    i += 1;
    while (i < lines.length) {
      const next = lines[i].trim();
      if (
        !next ||
        next === 'TABEL:' ||
        next.startsWith('CENTER_BOLD:') ||
        next.startsWith('SECTION_BOLD:') ||
        next.startsWith('LAMPIRAN:') ||
        /^tembusan\s*:?\s*$/i.test(next) ||
        kvMatch(next)
      ) {
        break;
      }
      paraLines.push(next);
      i += 1;
    }
    blocks.push({ type: 'paragraph', text: paraLines.join('\n') });
  }

  return blocks;
}
