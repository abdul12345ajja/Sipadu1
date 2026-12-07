export type Jenjang = 'PAUD' | 'SD' | 'MI' | 'SMP' | 'MTs' | 'SMA' | 'MA' | 'SMK';
export type Semester = 'Ganjil' | 'Genap';

export type ModelPembelajaran =
  | 'Problem Based Learning (PBL)'
  | 'Project Based Learning (PjBL)'
  | 'Discovery Learning'
  | 'Inquiry Learning'
  | 'Cooperative Learning';

export interface SiswaEntry {
  no: number;
  nisn?: string;
  namaSiswa: string;
  jenisKelamin?: string;
}

export interface TeacherInput {
  namaGuru: string;
  nipGuru?: string;
  namaKepalaSekolah?: string;
  nipKepalaSekolah?: string;
  kotaPembuatan?: string;
  tanggalPembuatan?: string;
  satuanPendidikan: string;
  tahunAjaran: string;
  semester: Semester;
  jenjang: Jenjang;
  fase: string;
  kelas: string;
  mataPelajaran: string;
  cpUtama?: string;
  cpFileName?: string;
  tpOpsional?: string;
  totalJP: number;
  menitPerJP: number;
  modelPembelajaran: ModelPembelajaran;
  kondisiKelas: string;
  daftarSiswa?: SiswaEntry[];
}

export interface PemetaanCPRow {
  elemen: string;
  capaianPembelajaran: string;
  kompetensi: string[];
  lingkupMateri: string[];
}

export interface ATPRow {
  kodeTP: string;
  rumusanTP: string;
  iktp: string[];
  lingkupMateri: string;
  alokasiJP: number;
  dimensiProfilLulusan?: string[];
  profilPelajarPancasila?: string[];
  semester: Semester;
}

export interface ProtaRow {
  semester: Semester;
  no: number;
  kodeTP: string;
  tujuanPembelajaran: string;
  materiPokok: string;
  alokasiJP: number;
  keterangan: string;
}

export interface ProtaData {
  ringkasanMingguEfektif: {
    semesterGanjilMinggu: number;
    semesterGenapMinggu: number;
    totalMingguEfektif: number;
    jamPerMinggu: number;
    catatanKalender: string;
  };
  rows: ProtaRow[];
  totalJPGanjil: number;
  totalJPGenap: number;
  totalJPTahunan: number;
}

export interface PromesBulanDistribusi {
  bulan: string;
  minggu1: number;
  minggu2: number;
  minggu3: number;
  minggu4: number;
  minggu5: number;
}

export interface PromesRow {
  kodeTP: string;
  tpDanMateri: string;
  alokasiJP: number;
  uhMinggu?: {
    bulan: string;
    mingguKe: number;
  };
  distribusiBulan: PromesBulanDistribusi[];
}

export interface PromesNonEffectiveItem {
  kegiatan: string;
  jumlahMinggu: number;
  bulanMinggu: string;
}

export interface PromesBlockedWeek {
  bulan: string;
  mingguKe: number;
  kodeLabel: string;
  keterangan: string;
}

export interface PromesData {
  semesterAktif: Semester;
  bulanList: string[];
  perhitunganMinggu: {
    jumlahMingguKalender: number;
    mingguTidakEfektif: number;
    rincianTidakEfektif: string;
    mingguEfektif: number;
    jpPerMinggu: number;
    totalJPEfektif: number;
  };
  rincianWaktuTidakEfektif?: PromesNonEffectiveItem[];
  mingguTerblokir?: PromesBlockedWeek[];
  rows: PromesRow[];
}

export interface Stage1Output {
  cpUtuh: string;
  pemetaanCP: PemetaanCPRow[];
  atp: ATPRow[];
  prota: ProtaData;
  promes: PromesData;
}

export interface PertemuanDetail {
  pertemuanKe: number;
  kodeTPTerkait: string;
  topikPertemuan: string;
  alokasiJP: number;
  durasiMenit: number;
  pendahuluan: {
    durasiMenit: number;
    langkah: string[];
  };
  inti: {
    durasiMenit: number;
    sintaksModel: string;
    langkah: {
      faseSintaks: string;
      aktivitasGuruSiswa: string;
      diferensiasi: string;
    }[];
  };
  penutup: {
    durasiMenit: number;
    langkah: string[];
  };
}

export interface RubrikPenilaianRow {
  kriteria: string;
  perluBimbingan: string;
  cukup: string;
  baik: string;
  sangatBaik: string;
}

export interface ModulAjarData {
  informasiUmum: {
    identitasModul: {
      judulModul?: string;
      unitTPKode?: string;
      modulNumber?: number;
      totalModul?: number;
      penyusun: string;
      institusi: string;
      tahunPenyusunan: string;
      jenjangSekolah: string;
      faseKelas: string;
      mataPelajaran: string;
      alokasiWaktu: string;
    };
    kompetensiAwal: string;
    dimensiProfilLulusan?: string[];
    profilPelajarPancasila?: string[];
    saranaPrasarana: string[];
    targetPesertaDidik: {
      reguler: string;
      kesulitanBelajar: string;
      pencapaianTinggi: string;
    };
    modelPembelajaran: string;
  };
  komponenInti: {
    tujuanPembelajaran: { kodeTP: string; rumusan: string; iktp: string[] }[];
    pemahamanBermakna: string;
    pertanyaanPemantik: string[];
    persiapanPembelajaran: string[];
    kegiatanPembelajaran: PertemuanDetail[];
    asesmen: {
      diagnostik: string;
      formatif: string;
      sumatif: string;
      rubrik: RubrikPenilaianRow[];
    };
    pengayaanDanRemedial: {
      pengayaan: string;
      remedial: string;
      modulPengayaan?: {
        sasaran: string;
        tujuan: string;
        aktivitas: string[];
        asesmenPengayaan: string;
      };
      modulRemedial?: {
        sasaran: string;
        strategiPendampingan: string;
        aktivitasLangkah: string[];
        asesmenUlang: string;
      };
      catatanFleksibilitasSekolah?: string;
    };
    refleksi: {
      refleksiSiswa: string[];
      refleksiGuru: string[];
    };
  };
  lampiran: {
    ringkasanLKPD: string;
    bahanBacaanRingkas: string;
    glosarium: { istilah: string; definisi: string }[];
    daftarPustaka: string[];
  };
}

export interface MateriBab {
  kodeTPTerkait: string;
  judulSubbab: string;
  ringkasanKonsep: string;
  uraianMendalam: string[];
  contohKontekstual: {
    judul: string;
    narasi: string;
    aplikasiNyata: string;
  };
  poinPentingSiswa: string[];
}

export interface MateriAjarData {
  judulBahanAjar: string;
  pengantarGuruDanSiswa: string;
  petaKonsepTeks: string[];
  babMateri: MateriBab[];
  glosarium: { istilah: string; definisi: string }[];
  daftarPustaka: string[];
}

export interface Stage2Output {
  modulAjar: ModulAjarData;
  modulAjarList?: ModulAjarData[];
  materiAjar: MateriAjarData;
}

export interface LKPDSection {
  kodeTPTerkait: string;
  judulLKPD: string;
  tujuanKegiatan: string;
  petunjukKerja: string[];
  studiKasusPemantik: {
    judulKasus: string;
    deskripsiKasus: string;
    pertanyaanInvestigasi: string[];
  };
  langkahKegiatan: string[];
  tabelPengamatan: {
    kolomHeader: string[];
    barisContoh: string[][];
  };
  pertanyaanAnalisis: string[];
  kesimpulanPrompt: string;
  evaluasiMandiri?: EvaluasiMandiriLKPD;
}

export interface RubrikDiskusiRow {
  aspek: string;
  skor1: string;
  skor2: string;
  skor3: string;
  skor4: string;
}

export interface EvaluasiMandiriLKPD {
  petunjukPengerjaan: string;
  soalPilihanGanda: SoalPG[];
  soalUraian: SoalUraian[];
}

export interface LKPDData {
  identitasKelompokTemplate: {
    namaKelompok: string;
    anggota: string[];
    kelas: string;
    tanggal: string;
  };
  lembarKerjaList: LKPDSection[];
  rubrikDiskusiKelompok: RubrikDiskusiRow[];
  evaluasiMandiri?: EvaluasiMandiriLKPD;
}

export interface KisiKisiRow {
  no: number;
  kodeTP: string;
  materi: string;
  indikatorSoal: string;
  levelKognitif: 'LOTS (C1-C2)' | 'MOTS (C3)' | 'HOTS (C4-C6)';
  bentukSoal: 'Pilihan Ganda' | 'Isian Singkat' | 'Uraian';
  noSoal: string;
}

export interface SoalPG {
  no: number;
  kodeTP: string;
  levelKognitif: string;
  pertanyaan: string;
  opsiA: string;
  opsiB: string;
  opsiC: string;
  opsiD: string;
  opsiE?: string;
  kunciJawaban: 'A' | 'B' | 'C' | 'D' | 'E';
  pembahasan: string;
}

export interface SoalIsianSingkat {
  no: number;
  kodeTP: string;
  levelKognitif: string;
  pertanyaan: string;
  kunciJawaban: string;
  pedomanPenskoran: string;
  skorMaksimal: number;
}

export interface SoalUraian {
  no: number;
  kodeTP: string;
  levelKognitif: string;
  pertanyaan: string;
  kunciJawabanRingkas: string;
  pedomanPenskoran: string;
  skorMaksimal: number;
}

export interface BankSoalData {
  judulEvaluasi: string;
  petunjukUmum: string;
  kisiKisi: KisiKisiRow[];
  soalPilihanGanda: SoalPG[];
  soalIsianSingkat?: SoalIsianSingkat[];
  soalUraian: SoalUraian[];
  pedomanPenskoranAkhir: {
    bobotPG: number;
    bobotIsianSingkat?: number;
    bobotUraian: number;
    rumusNilaiAkhir: string;
  };
}

export interface RekapSiswaRow {
  no: number;
  nisn?: string;
  namaSiswa: string;
  jenisKelamin?: string;
  nilaiFormatifPerTP: Record<string, number>;
  sumatifLingkupMateri: number;
  sumatifAkhirSemester: number;
  nilaiRapor: number;
  predikatKKTP: string;
}

export interface DeskripsiRaporItem {
  kodeTP: string;
  rumusanTP: string;
  deskripsiCapaianTertinggi: string;
  deskripsiPerluBimbingan: string;
}

export interface PenilaianRaporData {
  kktpInfo: {
    batasTuntasMinimal: number;
    skalaInterval: { rentang: string; predikat: string; tindakLanjut: string }[];
  };
  kodeTPHeaders: string[];
  contohRekapSiswa: RekapSiswaRow[];
  bankDeskripsiRapor: DeskripsiRaporItem[];
}

export interface PemetaanIndikatorRaporItem {
  indikatorPrioritas: string;
  kodeTPTerkait: string[];
  strategiDukunganPembelajaran: string;
  targetDampakSiswa: string;
}

export interface RencanaIRBItem {
  indikatorRaporPendidikan: string;
  akarMasalah: string;
  inspirasiBenahi: string;
  implementasiDiKelas: string;
}

export interface RaporPendidikanData {
  ringkasanKontribusi: string;
  pemetaanIndikator: PemetaanIndikatorRaporItem[];
  rencanaIRB: RencanaIRBItem[];
}

export type CurriculumPillarMode = 'intrakurikuler' | 'kokurikuler' | 'ekstrakurikuler';

export interface KKTPTPRow {
  kodeTP: string;
  rumusanTP: string;
  lingkupMateri: string;
  semester: Semester;
  indikatorKetercapaian: string;
  interval0_60: string;
  interval61_75: string;
  interval76_88: string;
  interval89_100: string;
}

export interface JurnalMengajarRow {
  no: number;
  hariTanggal: string;
  jamKe: string;
  pertemuanKe: number;
  kodeTPLingkupMateri: string;
  ringkasanKegiatan: string;
  absensiRingkas: string;
  catatanRefleksiKelas: string;
}

export interface PresensiSiswaRow {
  no: number;
  nisn?: string;
  namaSiswa: string;
  jenisKelamin?: string;
  hadirCount: number;
  sakitCount: number;
  izinCount: number;
  alpaCount: number;
  persentaseKehadiran: number;
}

export interface JurnalSikapRow {
  no: number;
  tanggal: string;
  namaSiswa: string;
  dimensiProfilAtauP5RA: string;
  catatanPerilaku: string;
  kategori: 'Positif' | 'Perlu Pembinaan';
  tindakLanjut: string;
}

export interface AnalisisButirSiswaRow {
  no: number;
  nisn?: string;
  namaSiswa: string;
  skorPerSoal: number[];
  skorPerolehan: number;
  skorMaksimal: number;
  persentaseTercapai: number;
  statusKetuntasan: 'Tuntas' | 'Belum Tuntas';
}

export interface RemedialPengayaanRow {
  no: number;
  kodeTP: string;
  jenisProgram: 'Remedial' | 'Pengayaan';
  sasaranSiswa: string;
  bentukPelaksanaan: string;
  jadwalKeterangan: string;
  hasilTarget: string;
}

export interface AdministrasiPelengkapData {
  kktpDetailList: KKTPTPRow[];
  jurnalMengajarList: JurnalMengajarRow[];
  presensiSemester: {
    jumlahPertemuan: number;
    daftarPresensiSiswa: PresensiSiswaRow[];
  };
  jurnalSikapList: JurnalSikapRow[];
  analisisEvaluasi: {
    judulPenilaian: string;
    jumlahSoal: number;
    skorMaksimalTotal: number;
    batasKKTPPersen: number;
    rekapSiswa: AnalisisButirSiswaRow[];
    ketuntasanKlasikalPersen: number;
    dayaSerapRataRataPersen: number;
    butirPerluPerbaikan: string;
  };
  programRemedialPengayaan: RemedialPengayaanRow[];
}

export interface Stage3Output {
  lkpd: LKPDData;
  bankSoal: BankSoalData;
  penilaianRapor: PenilaianRaporData;
  raporPendidikan?: RaporPendidikanData;
  administrasiPelengkap?: AdministrasiPelengkapData;
}

export interface CompletePerangkatAjar {
  id: string;
  createdAt: string;
  input: TeacherInput;
  stage1: Stage1Output;
  stage2: Stage2Output;
  stage3: Stage3Output;
}

// ==========================================
// MODE 2: KOKURIKULER (MODUL PROJEK P5 / P5RA)
// ==========================================

export interface KokurikulerInput {
  namaKoordinator: string;
  nipKoordinator?: string;
  timFasilitator: string;
  namaKepalaSekolah?: string;
  nipKepalaSekolah?: string;
  kotaPembuatan?: string;
  tanggalPembuatan?: string;
  satuanPendidikan: string;
  tahunAjaran: string;
  semester: Semester;
  jenjang: Jenjang;
  fase: string;
  kelas: string;
  temaProjek: string;
  topikProjek: string;
  totalJPProjek: number;
  mapelKolaborasi: string;
  kondisiSekolah: string;
  daftarSiswa?: SiswaEntry[];
}

export interface DimensiP5MappingRow {
  dimensi: string;
  elemen: string;
  subElemen: string;
  targetAkhirFase: string;
  nilaiRahmatanLilAlamin?: string;
}

export interface AlurTahapProjekItem {
  tahap: '1. Pengenalan' | '2. Kontekstualisasi' | '3. Aksi' | '4. Refleksi' | '5. Tindak Lanjut';
  pertemuanKe: string;
  judulKegiatan: string;
  alokasiJP: number;
  tujuanTahap: string;
  rincianAktivitas: string[];
  peranFasilitator: string;
}

export interface RubrikSumatifProjekRow {
  kriteriaDimensi: string;
  mulaiBerkembang: string;
  sedangBerkembang: string;
  berkembangSesuaiHarapan: string;
  sangatBerkembang: string;
}

export interface LkpdProjekTahapItem {
  tahapTerkait: string;
  judulLKPD: string;
  petunjukKerja: string[];
  tugasPertanyaanPanduan: string[];
  produkOutputTahap: string;
}

export interface KokurikulerOutput {
  informasiUmum: {
    judulModulProjek: string;
    identitas: {
      penyusun: string;
      timFasilitator: string;
      satuanPendidikan: string;
      tahunAjaran: string;
      jenjangFaseKelas: string;
      totalAlokasiJP: string;
      mapelTerintegrasi: string[];
    };
    temaUtama: string;
    topikSpesifik: string;
    saranaPrasarana: string[];
    targetPesertaDidik: string;
    relevansiTemaUntukSekolah: string;
  };
  komponenInti: {
    deskripsiSingkatProjek: string;
    pemetaanDimensi: DimensiP5MappingRow[];
    pertanyaanPemantik: string[];
    alurKegiatanProjek: AlurTahapProjekItem[];
    asesmen: {
      diagnostik: {
        tujuan: string;
        instrumenPertanyaan: string[];
        pemetaanKesiapan: string;
      };
      formatif: {
        jurnalPendidikTemplate: { kolomTanggal: string; aspekDiamati: string; catatanTindakLanjut: string }[];
        lembarObservasiProses: { indikatorProses: string; kriteriaTercapai: string }[];
      };
      sumatif: {
        bentukAksiNyataPanenKarya: string;
        rubrikPenilaian: RubrikSumatifProjekRow[];
      };
    };
    refleksi: {
      refleksiPesertaDidik: string[];
      refleksiPendidik: string[];
    };
  };
  lampiranProjek: {
    lkpdPerTahap: LkpdProjekTahapItem[];
    bahanBacaanPendukung: { judul: string; ringkasan: string }[];
    glosarium: { istilah: string; definisi: string }[];
    daftarPustaka: string[];
  };
}

export interface CompleteKokurikulerPackage {
  id: string;
  createdAt: string;
  input: KokurikulerInput;
  output: KokurikulerOutput;
}

// ==========================================
// MODE 3: PROGRAM TAHUNAN EKSTRAKURIKULER
// ==========================================

export interface EkstrakurikulerInput {
  jenisEkstrakurikuler: string;
  namaEkstrakurikuler: string;
  namaPembina: string;
  nipPembina?: string;
  namaWakaKesiswaan: string;
  nipWakaKesiswaan?: string;
  namaKepalaSekolah?: string;
  nipKepalaSekolah?: string;
  satuanPendidikan: string;
  tahunAjaran: string;
  jenjang: Jenjang;
  kotaPembuatan?: string;
  tanggalPembuatan?: string;
  jadwalLatihan: string;
  targetPeserta: string;
  estimasiAnggota: number;
  daftarSiswa?: SiswaEntry[];
}

export interface SilabusLatihanRow {
  no: number;
  tingkat: 'Dasar' | 'Menengah' | 'Lanjutan / Prestasi';
  materiPokok: string;
  kompetensiTarget: string;
  metodePelaksanaan: string;
  alokasiPertemuan: string;
}

export interface ProgramKerjaItem {
  jangkaWaktu: 'Jangka Pendek (Mingguan)' | 'Jangka Menengah (Bulanan / Semester)' | 'Jangka Panjang (Tahunan / Prestasi)';
  namaProgram: string;
  tujuanProgram: string;
  sasaran: string;
  waktuPelaksanaan: string;
  indikatorKeberhasilan: string;
}

export interface MatriksJadwalBulanRow {
  no: number;
  kegiatanUtama: string;
  penanggungJawab: string;
  bulanAktif: {
    jul: boolean;
    agu: boolean;
    sep: boolean;
    okt: boolean;
    nov: boolean;
    des: boolean;
    jan: boolean;
    feb: boolean;
    mar: boolean;
    apr: boolean;
    mei: boolean;
    jun: boolean;
  };
}

export interface SarprasEkskulRow {
  no: number;
  namaAlatBahan: string;
  jumlahTersedia: string;
  kondisiSaatIni: 'Baik' | 'Rusak Ringan' | 'Perlu Pengadaan';
  kebutuhanBaru: string;
}

export interface RabEkskulRow {
  no: number;
  uraianKebutuhan: string;
  kategori: 'Operasional Latihan' | 'Konsumsi & Lomba' | 'Pengadaan Alat' | 'Honor Pelatih / Narasumber';
  volumeSatuan: string;
  hargaSatuan: number;
  jumlahBiaya: number;
}

export interface EkstrakurikulerOutput {
  halamanDepan: {
    judulProgram: string;
    subjudulSekolah: string;
    kataPengantar: string;
    daftarIsi: { bagian: string; judulBab: string }[];
  };
  bab1Pendahuluan: {
    latarBelakang: string[];
    landasanHukum: string[];
    tujuanUmum: string;
    tujuanKhusus: string[];
    sasaranPeserta: string;
  };
  bab2StrukturDanMateri: {
    strukturKepengurusan: {
      penanggungJawab: string;
      koordinatorKesiswaan: string;
      pembina: string;
      pelatihPendamping: string;
      pengurusSiswa: { jabatan: string; tugasPokok: string }[];
    };
    silabusMateri: SilabusLatihanRow[];
    metodePelaksanaan: string[];
  };
  bab3ProgramDanJadwal: {
    programKerjaList: ProgramKerjaItem[];
    matriksJadwalTahunan: MatriksJadwalBulanRow[];
  };
  bab4SarprasRabEvaluasi: {
    inventarisSarpras: SarprasEkskulRow[];
    rencanaAnggaranBiaya: RabEkskulRow[];
    sistemEvaluasiDeskripsi: string;
    rubrikPenilaianRapor: {
      predikat: 'Sangat Baik' | 'Baik' | 'Cukup';
      rentangNilai: string;
      indikatorCapaian: string;
      contohDeskripsiRapor: string;
    }[];
  };
  penutupDanLampiran: {
    kesimpulan: string;
    saran: string[];
    tataTertibAnggota: string[];
    formatJurnalPembinaContoh: {
      tanggal: string;
      materiKegiatan: string;
      jumlahHadir: string;
      kendalaDanSolusi: string;
    }[];
    panduanDokumentasiKegiatan: string[];
  };
}

export interface CompleteEkstrakurikulerPackage {
  id: string;
  createdAt: string;
  input: EkstrakurikulerInput;
  output: EkstrakurikulerOutput;
}

export type GenerationStage = 'idle' | 'stage1' | 'stage2' | 'stage3' | 'stage4' | 'done' | 'error';
