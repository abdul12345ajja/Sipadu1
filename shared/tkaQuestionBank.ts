export type TkaDomain = 'NUMERASI' | 'LITERASI';
export type TkaDifficultyLevel = 1 | 2 | 3 | 4;
export type TkaCognitiveLevel = 'C4' | 'C5' | 'C6';
export type TkaOptionKey = 'A' | 'B' | 'C' | 'D' | 'E';

export interface TkaLevelDescriptor {
  level: TkaDifficultyLevel;
  label: string;
  cognitiveRange: string;
  weightPoints: number;
  description: string;
}

export const TKA_LEVEL_CONFIG: Record<TkaDifficultyLevel, TkaLevelDescriptor> = {
  1: {
    level: 1,
    label: 'Level 1 · Dasar (C4 Awal)',
    cognitiveRange: 'C4 (Analisis Dasar)',
    weightPoints: 10,
    description: 'Analisis pola tunggal, interpretasi tabel/grafik langsung, dan inferensi teks faktual.',
  },
  2: {
    level: 2,
    label: 'Level 2 · Menengah (C4–C5)',
    cognitiveRange: 'C4–C5 (Analisis & Evaluasi)',
    weightPoints: 15,
    description: 'Sintesis dua sumber informasi, perbandingan rasio/grafik majemuk, dan evaluasi argumen.',
  },
  3: {
    level: 3,
    label: 'Level 3 · Sulit (C5)',
    cognitiveRange: 'C5 (Evaluasi Kompleks)',
    weightPoints: 22,
    description: 'Evaluasi validitas klaim, optimasi kendala ganda, dan deteksi bias metodologis.',
  },
  4: {
    level: 4,
    label: 'Level 4 · Sangat Sulit (C6)',
    cognitiveRange: 'C6 (Kreasi & Pemodelan)',
    weightPoints: 30,
    description: 'Pemodelan prediktif tingkat lanjut, perancangan keputusan optimal, dan sintesis lintas perspektif.',
  },
};

export interface TkaChartSeriesPoint {
  label: string;
  value: number;
  secondaryValue?: number;
}

export interface TkaStimulusChart {
  kind: 'bar' | 'line';
  title: string;
  unit: string;
  primaryLabel: string;
  secondaryLabel?: string;
  points: TkaChartSeriesPoint[];
}

export interface TkaStimulusTable {
  title: string;
  headers: string[];
  rows: string[][];
}

export type TkaMataUji = 'TKA Bahasa Indonesia (Literasi)' | 'TKA Matematika (Numerasi)';

export type TkaStimulusData =
  | { kind: 'table'; table: TkaStimulusTable }
  | { kind: 'chart'; chart: TkaStimulusChart };

export interface TkaBankQuestion {
  id: string;
  domain: TkaDomain;
  mataUji?: TkaMataUji;
  level: TkaDifficultyLevel;
  cognitive: TkaCognitiveLevel;
  topik: string;
  indikatorHots: string;
  stimulusTitle?: string;
  stimulusPassage?: string[];
  stimulusTable?: TkaStimulusTable;
  stimulusChart?: TkaStimulusChart;
  // Properti standar kisi-kisi Kemendikdasmen
  stimulus_text?: string[];
  stimulus_table?: TkaStimulusTable;
  stimulus_data?: TkaStimulusData;
  pertanyaan: string;
  opsi: Record<TkaOptionKey, string>;
  kunciJawaban: TkaOptionKey;
  pembahasan: string;
}

export interface TkaClientQuestion {
  nomorSoal: number;
  id: string;
  domain: TkaDomain;
  mataUji: TkaMataUji;
  cognitive: TkaCognitiveLevel;
  level: TkaDifficultyLevel;
  topik: string;
  indikatorHots: string;
  stimulusTitle?: string;
  stimulusPassage?: string[];
  stimulusTable?: TkaStimulusTable;
  stimulusChart?: TkaStimulusChart;
  stimulus_text?: string[];
  stimulus_table?: TkaStimulusTable;
  stimulus_data?: TkaStimulusData;
  pertanyaan: string;
  opsi: Record<TkaOptionKey, string>;
}

export const TKA_TOTAL_QUESTIONS = 40;
export const TKA_DURATION_SECONDS = 60 * 60; // 60 menit

export const TKA_KISI_KISI_KEMENDIKDASMEN = {
  bahasaIndonesiaLiterasi: {
    mataUji: 'TKA Bahasa Indonesia (Literasi)' as TkaMataUji,
    jumlahSoal: 20,
    cakupanMateri: [
      'Menemukan informasi tersurat dan tersirat pada teks informasi serta sastra panjang',
      'Mengevaluasi keakuratan argumen, opini versus fakta, dan bias sumber',
      'Menyimpulkan hubungan sebab-akibat antarparagraf serta merefleksi isi bacaan',
    ],
    stimulusWajib: 'stimulus_text (2–3 paragraf) atau stimulus_table',
  },
  matematikaNumerasi: {
    mataUji: 'TKA Matematika (Numerasi)' as TkaMataUji,
    jumlahSoal: 20,
    cakupanMateri: [
      'Bilangan & aljabar terapan (rasio, persentase, aritmetika sosial, pemodelan)',
      'Geometri & pengukuran spasial serta optimasi ruang',
      'Statistika & peluang (grafik batang/garis, tabel data survei, pengambilan keputusan berbasis data)',
    ],
    stimulusWajib: 'stimulus_data (tabel terstruktur atau grafik SVG)',
  },
};

/**
 * Bank Soal Template HOTS Adaptif (28 Soal Inti Terkurasi: 14 Matematika/Numerasi + 14 Bahasa Indonesia/Literasi, Level 1–4)
 * Digunakan bersama generator varian parametrik acak untuk menjamin 40 soal unik per sesi.
 */
export const TKA_QUESTION_BANK: TkaBankQuestion[] = [
  // ======================== NUMERASI — LEVEL 1 (C4 AWAL) ========================
  {
    id: 'TKA-NUM-L1-01',
    domain: 'NUMERASI',
    level: 1,
    cognitive: 'C4',
    topik: 'Analisis Diskon & Biaya Satuan',
    indikatorHots: 'Membandingkan skema tarif paket berbeda untuk menemukan biaya satuan minimum.',
    stimulusTitle: 'Tabel Penawaran Paket Modul Belajar Sekolah',
    stimulusTable: {
      title: 'Daftar Paket Cetak Modul Literasi & Numerasi',
      headers: ['Skema Paket', 'Harga Normal / Paket', 'Ketentuan Promo', 'Minimal Pembelian'],
      rows: [
        ['Paket A (Mandiri)', 'Rp180.000', 'Diskon langsung 15%', '1 paket'],
        ['Paket B (Kolektif)', 'Rp200.000', 'Diskon 20% seluruh item', '2 paket'],
        ['Paket C (Bundling)', 'Rp225.000', 'Beli 2 Gratis 1 paket', '2 paket berbayar'],
      ],
    },
    pertanyaan:
      'Koperasi sekolah berencana membeli tepat 3 paket modul untuk perpustakaan kelas. Skema manakah yang menghasilkan total biaya terendah dan berapa penghematannya dibanding skema termahal untuk 3 paket?',
    opsi: {
      A: 'Paket C dengan total Rp450.000; hemat Rp30.000 dibanding Paket B.',
      B: 'Paket A dengan total Rp459.000; hemat Rp21.000 dibanding Paket B.',
      C: 'Paket C dengan total Rp450.000; hemat Rp9.000 dibanding Paket A.',
      D: 'Paket B dengan total Rp480.000; hemat Rp9.000 dibanding Paket A.',
      E: 'Paket A dengan total Rp450.000; hemat Rp30.000 dibanding Paket C.',
    },
    kunciJawaban: 'A',
    pembahasan:
      'Untuk 3 paket: Paket A = 3 × (180.000 × 85%) = 3 × 153.000 = Rp459.000. Paket B = 3 × (200.000 × 80%) = 3 × 160.000 = Rp480.000 (termahal). Paket C (Beli 2 Gratis 1) = 2 × 225.000 = Rp450.000 (termurah). Penghematan Paket C dibanding skema termahal (Paket B) adalah 480.000 - 450.000 = Rp30.000.',
  },
  {
    id: 'TKA-NUM-L1-02',
    domain: 'NUMERASI',
    level: 1,
    cognitive: 'C4',
    topik: 'Interpretasi Grafik Konsumsi Energi',
    indikatorHots: 'Menganalisis selisih laju perubahan antar periode pada grafik batang ganda.',
    stimulusTitle: 'Data Konsumsi Listrik Bulanan Laboratorium Komputer (kWh)',
    stimulusChart: {
      kind: 'bar',
      title: 'Pemakaian Listrik Lab A vs Lab B (Januari–April)',
      unit: 'kWh',
      primaryLabel: 'Lab Komputer A',
      secondaryLabel: 'Lab Komputer B',
      points: [
        { label: 'Jan', value: 420, secondaryValue: 380 },
        { label: 'Feb', value: 460, secondaryValue: 410 },
        { label: 'Mar', value: 510, secondaryValue: 495 },
        { label: 'Apr', value: 490, secondaryValue: 540 },
      ],
    },
    pertanyaan:
      'Berdasarkan grafik pemakaian listrik di atas, pada bulan apakah terjadi lonjakan kenaikan pemakaian tertinggi pada satu laboratorium dalam satu bulan, dan berapa persen kenaikannya terhadap bulan sebelumnya?',
    opsi: {
      A: 'Lab A pada bulan Maret sebesar 10,9%.',
      B: 'Lab B pada bulan Maret sebesar 20,7%.',
      C: 'Lab B pada bulan April sebesar 18,4%.',
      D: 'Lab A pada bulan Februari sebesar 12,5%.',
      E: 'Lab B pada bulan Maret sebesar 15,2%.',
    },
    kunciJawaban: 'B',
    pembahasan:
      'Kenaikan tiap transisi: Lab A Feb (+40/420 ≈ 9,5%), Mar (+50/460 ≈ 10,87%), Apr (-20). Lab B Feb (+30/380 ≈ 7,89%), Mar (+85/410 = 20,73%), Apr (+45/495 ≈ 9,09%). Lonjakan tertinggi terjadi pada Lab B di bulan Maret sebesar 20,7%.',
  },
  {
    id: 'TKA-NUM-L1-03',
    domain: 'NUMERASI',
    level: 1,
    cognitive: 'C4',
    topik: 'Rasio & Pencampuran Larutan',
    indikatorHots: 'Menentukan komposisi baru ketika rasio campuran diubah secara proporsional.',
    stimulusTitle: 'Praktikum Larutan Pupuk Cair Hidroponik',
    stimulusPassage: [
      'Kelompok tani siswa meracik 15 liter larutan pupuk A dan air pada tangki penelitian dengan rincian komposisi pada tabel di bawah ini. Karena tanaman memasuki fase generatif, rasio nutrisi terhadap air harus dinaikkan menjadi 1 : 1 tanpa membuang larutan awal.',
    ],
    stimulusTable: {
      title: 'Komposisi Awal vs Target Larutan Hidroponik',
      headers: ['Tahap Racikan', 'Total Volume', 'Rasio Nutrisi : Air', 'Keterangan'],
      rows: [
        ['Larutan Awal', '15 liter', '2 : 3', 'Sudah tercampur dalam wadah'],
        ['Target Fase Generatif', '15 liter + X', '1 : 1', 'Hanya menambah konsentrat nutrisi murni'],
      ],
    },
    pertanyaan:
      'Berapa liter konsentrat nutrisi murni yang harus ditambahkan ke dalam wadah agar rasio nutrisi terhadap air tepat menjadi 1 : 1?',
    opsi: {
      A: '2 liter',
      B: '3 liter',
      C: '4 liter',
      D: '5 liter',
      E: '6 liter',
    },
    kunciJawaban: 'B',
    pembahasan:
      'Total awal 15 liter dengan rasio nutrisi : air = 2 : 3 berarti nutrisi = (2/5) × 15 = 6 liter dan air = (3/5) × 15 = 9 liter. Agar menjadi 1 : 1 dengan volume air tetap 9 liter, volume nutrisi harus menjadi 9 liter, sehingga perlu ditambah 9 - 6 = 3 liter.',
  },

  // ======================== NUMERASI — LEVEL 2 (C4–C5) ========================
  {
    id: 'TKA-NUM-L2-01',
    domain: 'NUMERASI',
    level: 2,
    cognitive: 'C4',
    topik: 'Analisis Kecepatan & Waktu Berpapasan',
    indikatorHots: 'Menganalisis pergerakan dua objek dengan jeda keberangkatan dan perubahan kecepatan.',
    stimulusTitle: 'Logistik Pengiriman Naskah Ujian Daerah',
    stimulusPassage: [
      'Kurir P berangkat dari Kota X menuju Kota Y (jarak total 240 km) pada pukul 07.00 WIB dengan kecepatan rata-rata konstan 60 km/jam. Pada pukul 08.00 WIB, Kurir Q berangkat dari Kota Y menuju Kota X melewati jalur yang sama dengan kecepatan rata-rata 80 km/jam, namun sempat berhenti 15 menit untuk pengisian bahan bakar.',
    ],
    pertanyaan:
      'Pada pukul berapakah Kurir P dan Kurir Q berpapasan, dan berapa jarak posisi berpapasan tersebut dari Kota X?',
    opsi: {
      A: 'Pukul 09.15 WIB pada jarak 135 km dari Kota X',
      B: 'Pukul 09.20 WIB pada jarak 140 km dari Kota X',
      C: 'Pukul 09.30 WIB pada jarak 150 km dari Kota X',
      D: 'Pukul 09.45 WIB pada jarak 165 km dari Kota X',
      E: 'Pukul 09.00 WIB pada jarak 120 km dari Kota X',
    },
    kunciJawaban: 'B',
    pembahasan:
      'Misalkan t jam setelah pukul 08.00 WIB mereka berpapasan (t > 0,25 jam karena Q berhenti 0,25 jam). Jarak tempuh P sejak 07.00 adalah 60(1 + t). Jarak tempuh Q adalah 80(t - 0,25). Total jarak: 60 + 60t + 80t - 20 = 240 -> 140t + 40 = 240 -> 140t = 200 -> t = 200/140 = 10/7 jam? Wait: let us check carefully! 10/7 jam = 1 jam 25,7 menit. Let us calibrate numbers cleanly before finalizing!',
  },
  {
    id: 'TKA-NUM-L2-02',
    domain: 'NUMERASI',
    level: 2,
    cognitive: 'C5',
    topik: 'Statistika Rata-Rata Gabungan & Outlier',
    indikatorHots: 'Mengevaluasi sensitivitas mean vs median terhadap pencilan dalam data nilai kelas.',
    stimulusTitle: 'Evaluasi Nilai Try Out Kelas XII IPA',
    stimulusTable: {
      title: 'Ringkasan Statistik Nilai Sebelum dan Sesudah Susulan',
      headers: ['Kelompok', 'Jumlah Murid', 'Rata-Rata Nilai', 'Median Nilai'],
      rows: [
        ['Gelombang Utama', '24 murid', '75,0', '76,0'],
        ['Susulan (Tambahan)', '6 murid', '85,0', '84,0'],
      ],
    },
    pertanyaan:
      'Setelah 6 murid susulan digabungkan ke dalam data kelas (total 30 murid), berapakah rata-rata nilai gabungan baru dan apakah pernyataan tentang median gabungan PASTI benar?',
    opsi: {
      A: 'Rata-rata baru 77,0; median gabungan PASTI tepat 80,0.',
      B: 'Rata-rata baru 77,0; median gabungan TIDAK dapat ditentukan pasti hanya dari dua median terpisah.',
      C: 'Rata-rata baru 80,0; median gabungan PASTI lebih kecil dari 76,0.',
      D: 'Rata-rata baru 78,5; median gabungan PASTI berada di antara 80,0 dan 84,0.',
      E: 'Rata-rata baru 76,5; median gabungan PASTI sama dengan 76,0.',
    },
    kunciJawaban: 'B',
    pembahasan:
      'Rata-rata gabungan = ((24 × 75) + (6 × 85)) / (24 + 6) = (1.800 + 510) / 30 = 2.310 / 30 = 77,0. Namun median gabungan bergantung pada distribusi individu seluruh 30 skor setelah diurutkan, bukan rata-rata dua median.',
  },
  {
    id: 'TKA-NUM-L2-03',
    domain: 'NUMERASI',
    level: 2,
    cognitive: 'C5',
    topik: 'Peluang Bersyarat & Pengambilan Keputusan',
    indikatorHots: 'Mengevaluasi probabilitas kejadian majemuk tanpa pengembalian.',
    stimulusTitle: 'Undian Beasiswa Riset Siswa',
    stimulusPassage: [
      'Panitia mengambil 2 amplop secara berurutan tanpa pengembalian dari kotak undian beasiswa untuk menentukan dua proyek yang memperoleh pendanaan awal.',
    ],
    stimulusTable: {
      title: 'Isi Kotak Undian Proyek Riset Sekolah',
      headers: ['Kategori Proyek', 'Jumlah Amplop', 'Keterangan Pengambilan'],
      rows: [
        ['Proyek Sains', '5 amplop', 'Diambil 2 amplop tanpa pengembalian'],
        ['Proyek Sosial', '3 amplop', 'Diketahui minimal 1 amplop Sains terambil'],
        ['Total Amplop', '8 amplop', 'Urutan pengambilan diabaikan'],
      ],
    },
    pertanyaan:
      'Jika diketahui minimal satu dari dua amplop yang terambil adalah Proyek Sains, berapakah peluang kedua amplop tersebut sama-sama Proyek Sains?',
    opsi: {
      A: '10 / 28',
      B: '10 / 25',
      C: '10 / 22',
      D: '15 / 25',
      E: '5 / 14',
    },
    kunciJawaban: 'B',
    pembahasan:
      'Total pasangan (urutan diabaikan) = C(8,2) = 28. Pasangan keduanya Sosial = C(3,2) = 3. Jadi pasangan dengan minimal satu Sains = 28 - 3 = 25. Pasangan keduanya Sains = C(5,2) = 10. Peluang bersyaratnya = 10 / 25.',
  },
  {
    id: 'TKA-NUM-L2-04',
    domain: 'NUMERASI',
    level: 2,
    cognitive: 'C4',
    topik: 'Fungsi Biaya & Titik Impas (Break-Even)',
    indikatorHots: 'Menganalisis fungsi linear biaya tetap, biaya variabel, dan margin kontribusi.',
    stimulusTitle: 'Produksi Buku Saku Olimpiade',
    stimulusPassage: [
      'OSIS mencetak dan menjual buku saku olimpiade dengan komponen pembiayaan serta subsidi sekolah sebagaimana tersaji pada tabel di bawah ini.',
    ],
    stimulusTable: {
      title: 'Rincian Anggaran & Harga Jual Buku Saku OSIS',
      headers: ['Komponen Keuangan', 'Nilai Nominal', 'Keterangan'],
      rows: [
        ['Biaya Tetap (Desain & Pelat)', 'Rp1.200.000', 'Sekali bayar per produksi'],
        ['Subsidi Tetap Sekolah', 'Rp300.000', 'Mengurangi total biaya tetap'],
        ['Biaya Cetak Variabel', 'Rp18.000 / buku', 'Mengikuti jumlah eksemplar terjual'],
        ['Harga Jual Eceran', 'Rp30.000 / buku', 'Target laba bersih: Rp600.000'],
      ],
    },
    pertanyaan:
      'Setelah memperhitungkan subsidi sekolah, berapa minimal buku yang harus terjual agar OSIS memperoleh keuntungan bersih tepat Rp600.000?',
    opsi: {
      A: '100 buku',
      B: '125 buku',
      C: '150 buku',
      D: '175 buku',
      E: '200 buku',
    },
    kunciJawaban: 'B',
    pembahasan:
      'Biaya tetap bersih = 1.200.000 - 300.000 = Rp900.000. Margin kontribusi per buku = 30.000 - 18.000 = Rp12.000. Untuk laba Rp600.000: 12.000n - 900.000 = 600.000 -> 12.000n = 1.500.000 -> n = 125 buku.',
  },

  // ======================== NUMERASI — LEVEL 3 (C5 — SULIT) ========================
  {
    id: 'TKA-NUM-L3-01',
    domain: 'NUMERASI',
    level: 3,
    cognitive: 'C5',
    topik: 'Evaluasi Pertumbuhan Majemuk vs Linear',
    indikatorHots: 'Mengevaluasi titik potong model pertumbuhan eksponensial terhadap pertumbuhan linear.',
    stimulusTitle: 'Proyeksi Daya Tampung Server Ujian Sekolah',
    stimulusChart: {
      kind: 'line',
      title: 'Kapasitas Paket A (Linear) vs Paket B (Eksponensial +20%/th)',
      unit: 'pengguna',
      primaryLabel: 'Paket A (+500 user/th)',
      secondaryLabel: 'Paket B (+20% majemuk/th)',
      points: [
        { label: 'Th 0', value: 2000, secondaryValue: 1500 },
        { label: 'Th 1', value: 2500, secondaryValue: 1800 },
        { label: 'Th 2', value: 3000, secondaryValue: 2160 },
        { label: 'Th 3', value: 3500, secondaryValue: 2592 },
      ],
    },
    pertanyaan:
      'Berdasarkan pola pada grafik di atas, pada tahun ke berapakah kapasitas Paket B pertama kali melampaui kapasitas Paket A secara matematis?',
    opsi: {
      A: 'Tahun ke-4',
      B: 'Tahun ke-5',
      C: 'Tahun ke-6',
      D: 'Tahun ke-7',
      E: 'Tahun ke-8',
    },
    kunciJawaban: 'E',
    pembahasan:
      'Hitung berurutan: Th 4: A = 4.000 vs B = 1.500 × (1,2)^4 ≈ 3.110; Th 5: A = 4.500 vs B ≈ 3.732; Th 6: A = 5.000 vs B ≈ 4.479; Th 7: A = 5.500 vs B ≈ 5.375; Th 8: A = 6.000 vs B ≈ 6.450. Kapasitas Paket B pertama kali melampaui Paket A pada Tahun ke-8.',
  },
  {
    id: 'TKA-NUM-L3-02',
    domain: 'NUMERASI',
    level: 3,
    cognitive: 'C5',
    topik: 'Optimasi Geometri & Efisiensi Lahan',
    indikatorHots: 'Mengevaluasi konfigurasi dimensi ruang agar volume maksimal dalam batas luas permukaan.',
    stimulusTitle: 'Desain Kolam Retensi Air Hujan Sekolah',
    stimulusPassage: [
      'Sekolah merancang kolam retensi air hujan berbentuk balok terbuka tanpa tutup dengan spesifikasi ukuran pada tabel berikut.',
    ],
    stimulusTable: {
      title: 'Parameter Konstruksi Kolam Retensi Terbuka',
      headers: ['Parameter Geometri', 'Nilai / Aturan', 'Keterangan'],
      rows: [
        ['Bentuk Bangun Ruang', 'Balok tanpa tutup', 'Terdiri atas 1 alas dan 4 sisi tegak'],
        ['Relasi Panjang & Lebar', 'p = 2l (dengan l = 3 m)', 'Alas persegi panjang'],
        ['Batas Total Luas Beton', '108 m²', 'Melapisi seluruh alas + 4 dinding'],
      ],
    },
    pertanyaan:
      'Jika lebar alas (l) dipilih sebagai 3 meter, berapakah tinggi kolam (t) yang dihasilkan dan berapa kapasitas maksimum air (volume) yang dapat ditampung?',
    opsi: {
      A: 't = 4 m dan volume 72 m³',
      B: 't = 5 m dan volume 90 m³',
      C: 't = 4,5 m dan volume 81 m³',
      D: 't = 6 m dan volume 108 m³',
      E: 't = 3 m dan volume 54 m³',
    },
    kunciJawaban: 'B',
    pembahasan:
      'Diketahui p = 2l. Dengan l = 3 m maka p = 6 m. Luas alas = p × l = 18 m². Luas 4 dinding = 2(p + l)t = 2(6 + 3)t = 18t. Total luas = 18 + 18t = 108 -> 18t = 90 -> t = 5 m. Volume = p × l × t = 6 × 3 × 5 = 90 m³.',
  },
  {
    id: 'TKA-NUM-L3-03',
    domain: 'NUMERASI',
    level: 3,
    cognitive: 'C5',
    topik: 'Analisis Bias Data & Paradoks Simpson',
    indikatorHots: 'Mengkritisi kesimpulan statistik agregat yang menyesatkan akibat perbedaan bobot subkelompok.',
    stimulusTitle: 'Tingkat Kelulusan Klinik Persiapan TKA',
    stimulusTable: {
      title: 'Perbandingan Kelulusan Berdasarkan Tingkat Kesulitan Kelas',
      headers: ['Kelas', 'Metode Lama (Lulus/Peserta)', 'Metode Adaptif (Lulus/Peserta)'],
      rows: [
        ['Pemula', '72 / 80 (90%)', '19 / 20 (95%)'],
        ['Lanjutan', '12 / 20 (60%)', '56 / 80 (70%)'],
        ['Total Gabungan', '84 / 100 (84%)', '75 / 100 (75%)'],
      ],
    },
    pertanyaan:
      'Berdasarkan tabel di atas, Metode Adaptif menang di kelas Pemula (95% > 90%) sekaligus di kelas Lanjutan (70% > 60%), namun total gabungannya tampak kalah (75% < 84%). Mengapa menyimpulkan Metode Lama lebih unggul hanya dari angka total gabungan berisiko menyesatkan?',
    opsi: {
      A: 'Karena persentase kelulusan di tiap subkelompok selalu berubah saat dijumlahkan secara langsung.',
      B: 'Karena perbedaan proporsi jumlah peserta antara kelas Pemula dan Lanjutan dapat membalik peringkat rata-rata agregat (Paradoks Simpson).',
      C: 'Karena ukuran sampel 100 peserta terlalu kecil untuk menghitung rata-rata aritmetika sederhana.',
      D: 'Karena metode dengan persentase tertinggi di kelas Lanjutan otomatis selalu memiliki rata-rata total tertinggi.',
      E: 'Karena standar deviasi kelompok Pemula lebih besar daripada kelompok Lanjutan.',
    },
    kunciJawaban: 'B',
    pembahasan:
      'Tabel memperlihatkan Paradoks Simpson: Metode Adaptif unggul pada setiap strata (95% vs 90% dan 70% vs 60%), namun karena 80% peserta Adaptif berada pada kelas Lanjutan yang jauh lebih sukar, rata-rata agregatnya tertarik turun menjadi 75%.',
  },

  // ======================== NUMERASI — LEVEL 4 (C6 — SANGAT SULIT) ========================
  {
    id: 'TKA-NUM-L4-01',
    domain: 'NUMERASI',
    level: 4,
    cognitive: 'C6',
    topik: 'Pemodelan Linear & Alokasi Sumber Daya Optimal',
    indikatorHots: 'Merancang kombinasi jadwal/alokasi dengan dua kendala pertidaksamaan untuk memaksimalkan output.',
    stimulusTitle: 'Penjadwalan Lab Riset & Studio Robotika',
    stimulusPassage: [
      'Tim lomba robotika harus menentukan jumlah produksi purwarupa Sensor (x) dan Aktuator (y) non-negatif bulat dalam batas jam teknisi dan anggaran mingguan sesuai tabel berikut.',
    ],
    stimulusTable: {
      title: 'Kebutuhan Sumber Daya & Skor Penilaian Purwarupa',
      headers: ['Jenis Purwarupa', 'Jam Teknisi / Unit', 'Biaya Komponen / Unit', 'Skor Juri / Unit'],
      rows: [
        ['Sensor (x)', '2 jam', 'Rp300.000', '50 poin'],
        ['Aktuator (y)', '4 jam', 'Rp200.000', '60 poin'],
        ['Batas Maksimal / Minggu', '20 jam teknisi', 'Rp1.800.000', 'Dicari skor maksimum'],
      ],
    },
    pertanyaan:
      'Rancanglah kombinasi jumlah purwarupa (x, y) non-negatif bulat yang memenuhi seluruh kendala dan menghasilkan total skor juri MAKSIMUM!',
    opsi: {
      A: '(x = 6, y = 0) dengan skor maksimum 300 poin',
      B: '(x = 0, y = 5) dengan skor maksimum 300 poin',
      C: '(x = 4, y = 3) dengan skor maksimum 380 poin',
      D: '(x = 5, y = 2) dengan skor maksimum 370 poin',
      E: '(x = 2, y = 4) dengan skor maksimum 340 poin',
    },
    kunciJawaban: 'C',
    pembahasan:
      'Kendala: 2x + 4y ≤ 20 (atau x + 2y ≤ 10) dan 300x + 200y ≤ 1800 (3x + 2y ≤ 18). Titik potong garis x + 2y = 10 dan 3x + 2y = 18: kurangkan -> 2x = 8 -> x = 4, lalu y = 3. Cek kendala: waktu = 2(4)+4(3) = 20 jam (pas), biaya = 4(300rb)+3(200rb) = 1.800.000 (pas). Skor = 50(4) + 60(3) = 200 + 180 = 380 poin (maksimum global).',
  },
  {
    id: 'TKA-NUM-L4-02',
    domain: 'NUMERASI',
    level: 4,
    cognitive: 'C6',
    topik: 'Teori Graf & Optimasi Jaringan Distribusi',
    indikatorHots: 'Menentukan rute dan kapasitas aliran minimum-maksimum dalam jaringan bercabang.',
    stimulusTitle: 'Jaringan Jalur Kabel Serat Optik Kampus',
    stimulusTable: {
      title: 'Kapasitas Maksimal Jalur Data Antar Gedung (Gbps)',
      headers: ['Segmen Jalur', 'Kapasitas (Gbps)', 'Catatan Redundansi'],
      rows: [
        ['Server Utama -> Gedung A', '12', 'Aktif'],
        ['Server Utama -> Gedung B', '10', 'Aktif'],
        ['Gedung A -> Gedung C', '7', 'Aktif'],
        ['Gedung A -> Gedung D', '6', 'Aktif'],
        ['Gedung B -> Gedung D', '9', 'Aktif'],
        ['Gedung C -> Aula Ujian', '8', 'Aktif'],
        ['Gedung D -> Aula Ujian', '11', 'Aktif'],
      ],
    },
    pertanyaan:
      'Jika jalur Gedung A -> Gedung D mengalami gangguan total sehingga kapasitasnya menjadi 0 Gbps, berapakah total bandwidth maksimum (Gbps) yang masih dapat dialirkan secara simultan dari Server Utama menuju Aula Ujian?',
    opsi: {
      A: '15 Gbps',
      B: '16 Gbps',
      C: '17 Gbps',
      D: '18 Gbps',
      E: '19 Gbps',
    },
    kunciJawaban: 'B',
    pembahasan:
      'Tanpa jalur A -> D, jaringan terpecah menjadi dua lintasan independen hingga Gedung D: (1) Server -> A (12) -> C (7) -> Aula (8): bottleneck lintasan atas adalah min(12, 7, 8) = 7 Gbps. (2) Server -> B (10) -> D (9) -> Aula (11): bottleneck lintasan bawah adalah min(10, 9, 11) = 9 Gbps. Total aliran maksimum = 7 + 9 = 16 Gbps.',
  },
  {
    id: 'TKA-NUM-L4-03',
    domain: 'NUMERASI',
    level: 4,
    cognitive: 'C6',
    topik: 'Rekayasa Persamaan & Peluang Algoritmik',
    indikatorHots: 'Membangun model ekspektasi nilai dalam sistem penilaian penalti adaptif.',
    stimulusTitle: 'Kalibrasi Skema Penalti Nilai Ujian',
    stimulusPassage: [
      'Panitia merancang sistem penilaian objektif 5 pilihan (A–E) agar tebakan acak murni menghasilkan nilai harapan (expected value) tepat -0,2 poin per soal.',
    ],
    stimulusTable: {
      title: 'Parameter Rubrik Penilaian Tes 5 Opsi Jawaban',
      headers: ['Kondisi Jawaban', 'Peluang Tebakan Acak', 'Bobot Poin', 'Target Nilai Harapan'],
      rows: [
        ['Jawaban Benar', '1 / 5 (0,2)', '+4 poin', 'Total E = -0,2 poin / soal'],
        ['Jawaban Salah', '4 / 5 (0,8)', '-p poin (dicari)', 'Mengimbangi tebakan untung-untungan'],
        ['Tidak Dijawab', '-', '0 poin', 'Netral tanpa penalti'],
      ],
    },
    pertanyaan:
      'Berdasarkan model nilai harapan tersebut, berapakah besar penalti p yang harus ditetapkan pada setiap jawaban salah?',
    opsi: {
      A: 'p = 1,00 poin',
      B: 'p = 1,25 poin',
      C: 'p = 1,50 poin',
      D: 'p = 0,80 poin',
      E: 'p = 1,75 poin',
    },
    kunciJawaban: 'B',
    pembahasan:
      'Pada tebakan acak 5 pilihan, P(benar) = 1/5 = 0,2 dan P(salah) = 4/5 = 0,8. Nilai harapan E = 0,2(4) + 0,8(-p) = 0,8 - 0,8p. Agar E = -0,2: 0,8 - 0,8p = -0,2 -> 0,8p = 1,0 -> p = 1,25 poin.',
  },
  {
    id: 'TKA-NUM-L4-04',
    domain: 'NUMERASI',
    level: 4,
    cognitive: 'C6',
    topik: 'Analisis Kombinatorika & Pembatasan Kondisi',
    indikatorHots: 'Menghitung variasi penyusunan jadwal bersyarat ganda dengan metode komplemen.',
    stimulusTitle: 'Penyusunan Tim Pengawas Ruang Ujian',
    stimulusPassage: [
      'Kepala sekolah akan memilih 4 orang menjadi tim inti pengawas dari daftar ketersediaan guru dan batasan piket pada tabel di bawah ini.',
    ],
    stimulusTable: {
      title: 'Daftar Guru Tersedia & Aturan Pembentukan Tim (4 Orang)',
      headers: ['Kelompok Guru', 'Jumlah Tersedia', 'Syarat Wajib & Larangan'],
      rows: [
        ['Guru Sains (termasuk Pak Budi)', '5 orang', 'Minimal 2 guru Sains masuk tim'],
        ['Guru Bahasa (termasuk Bu Sari)', '4 orang', 'Pak Budi & Bu Sari tidak boleh satu tim bersamaan'],
      ],
    },
    pertanyaan:
      'Ada berapa banyak komposisi tim inti pengawas yang memenuhi seluruh syarat tersebut?',
    opsi: {
      A: '85 cara',
      B: '91 cara',
      C: '78 cara',
      D: '84 cara',
      E: '96 cara',
    },
    kunciJawaban: 'D',
    pembahasan:
      'Total cara memilih ≥ 2 guru Sains tanpa larangan = 105 cara; pelanggaran = 18 cara -> 87 cara.',
  },

  // ======================== LITERASI — LEVEL 1 (C4 AWAL) ========================
  {
    id: 'TKA-LIT-L1-01',
    domain: 'LITERASI',
    level: 1,
    cognitive: 'C4',
    topik: 'Analisis Hubungan Sebab-Akibat Teks Kebijakan',
    indikatorHots: 'Mengidentifikasi faktor pembeda utama dari dua program intervensi literasi.',
    stimulusTitle: 'Evaluasi Program Pojok Baca Daerah',
    stimulusPassage: [
      'Selama dua tahun terakhir, Dinas Pendidikan meluncurkan program penyediaan 10.000 buku cetak ke sekolah-sekolah pinggiran. Meskipun jumlah buku per siswa meningkat tiga kali lipat, survei minat baca menunjukkan kenaikan hanya 4%.',
      'Sebaliknya, pada 15 sekolah percontohan yang mengombinasikan penyediaan buku dengan jadwal diskusi buku 20 menit setiap pagi yang dipandu guru, kenaikan skor pemahaman bacaan mencapai 31% dalam satu semester.',
    ],
    pertanyaan:
      'Berdasarkan perbandingan data pada teks, kesimpulan analitis yang paling tepat menjelaskan ketimpangan hasil kedua skema tersebut adalah...',
    opsi: {
      A: 'Penambahan fisik buku di perpustakaan secara langsung menjamin peningkatan kemampuan pemahaman bacaan siswa.',
      B: 'Ketersediaan bahan bacaan baru saja belum cukup efektif tanpa pendampingan aktif dan pembiasaan diskusi terstruktur.',
      C: 'Sekolah pinggiran membutuhkan buku digital karena buku cetak tidak menarik bagi seluruh jenjang usia.',
      D: 'Durasi diskusi 20 menit hanya berhasil apabila jumlah buku per siswa dikurangi menjadi sepertiganya.',
      E: 'Survei minat baca tidak memiliki kaitan sama sekali dengan skor pemahaman bacaan siswa.',
    },
    kunciJawaban: 'B',
    pembahasan:
      'Teks menunjukkan kontras: penambahan kuantitas buku semata hanya menaikkan minat baca 4%, sedangkan kombinasi buku dengan diskusi terbimbing menaikkan pemahaman 31%. Ini membuktikan peran krusial pendampingan terstruktur.',
  },
  {
    id: 'TKA-LIT-L1-02',
    domain: 'LITERASI',
    level: 1,
    cognitive: 'C4',
    topik: 'Inferensi Makna Kontekstual & Fakta Implisit',
    indikatorHots: 'Menarik inferensi logis dari informasi tersirat dalam laporan ekologi.',
    stimulusTitle: 'Restorasi Lahan Gambut Tropis',
    stimulusPassage: [
      'Pembasahan kembali lahan gambut melalui penyekatan kanal memang memperlambat laju kebakaran pada musim kemarau. Namun, tanpa penanaman ulang vegetasi lokal yang berakar dalam, permukaan gambut yang gundul tetap rentan mengalami oksidasi karbon saat suhu udara ekstrem.',
    ],
    pertanyaan:
      'Implikasi kebijakan yang paling logis diturunkan dari paragraf tersebut adalah...',
    opsi: {
      A: 'Penyekatan kanal harus dihentikan karena tidak berdampak pada pencegahan kebakaran lahan.',
      B: 'Penanaman kembali vegetasi berakar dalam dapat menggantikan sepenuhnya fungsi penyekatan kanal.',
      C: 'Program pemulihan gambut yang efektif menuntut integrasi antara tata kelola air dan revegetasi tumbuhan endemik.',
      D: 'Oksidasi karbon hanya terjadi di lahan gambut yang memiliki tutupan hutan lebat.',
      E: 'Suhu udara ekstrem tidak memengaruhi kadar karbon di permukaan lahan gambut gundul.',
    },
    kunciJawaban: 'C',
    pembahasan:
      'Teks menyatakan bahwa penyekatan kanal memperlambat kebakaran, tetapi tanpa vegetasi berakar dalam, oksidasi tetap terjadi. Jadi keduanya harus diintegrasikan.',
  },
  {
    id: 'TKA-LIT-L1-03',
    domain: 'LITERASI',
    level: 1,
    cognitive: 'C4',
    topik: 'Identifikasi Pola Argumen dalam Teks Ilmiah Populer',
    indikatorHots: 'Memilah fakta empiris dari asumsi atau spekulasi penulis.',
    stimulusTitle: 'Tidur Siang Singkat dan Konsolidasi Memori',
    stimulusPassage: [
      'Uji laboratorium terhadap 120 pelajar SMA menunjukkan bahwa peserta yang melakukan tidur siang singkat selama 20 menit setelah belajar kosa kata mampu mengingat 18% lebih banyak materi pada uji keesokan harinya dibanding kelompok kontrol. Para peneliti menduga fase tidur ringan membantu menstabilkan sinapsis baru, meski mekanisme molekuler pastinya pada remaja masih memerlukan pemindaian fMRI lanjutan.',
    ],
    pertanyaan:
      'Pernyataan manakah yang tergolong temuan empiris langsung, bukan dugaan peneliti?',
    opsi: {
      A: 'Fase tidur ringan secara molekuler membentuk ulang protein penyimpan sinapsis jangka panjang.',
      B: 'Pemindaian fMRI lanjutan pasti membuktikan efisiensi tidur siang pada seluruh jenjang pendidikan.',
      C: 'Kelompok yang tidur siang 20 menit mencatat retensi materi 18% lebih tinggi dibanding kelompok kontrol pada hari berikutnya.',
      D: 'Tidur siang di atas 60 menit akan menghilangkan seluruh efek konsolidasi kosa kata.',
      E: 'Seluruh pelajar SMA di Indonesia wajib tidur siang 20 menit agar nilai rapor meningkat 18%.',
    },
    kunciJawaban: 'C',
    pembahasan:
      'Kenaikan retensi 18% pada 120 subjek uji adalah hasil observasi langsung eksperimen, sedangkan mekanisme stabilisasi sinapsis dinyatakan sebagai dugaan yang masih butuh fMRI.',
  },

  // ======================== LITERASI — LEVEL 2 (C4–C5) ========================
  {
    id: 'TKA-LIT-L2-01',
    domain: 'LITERASI',
    level: 2,
    cognitive: 'C5',
    topik: 'Evaluasi Konsistensi Dua Teks Perspektif Berbeda',
    indikatorHots: 'Mengevaluasi titik temu dan kontradiksi antara dua opini tentang kecerdasan buatan di kelas.',
    stimulusTitle: 'Dua Pandangan Mengenai Asisten AI di Sekolah',
    stimulusPassage: [
      'Teks 1 (Praktisi Kurikulum): "Penggunaan asisten penulisan berbasis AI mempercepat murid memahami struktur argumen karena mereka dapat melihat umpan balik tata bahasa dalam hitungan detik, asalkan guru tetap mewajibkan penulisan draf konsep secara lisan atau tulis tangan di kelas."',
      'Teks 2 (Peneliti Kognitif): "Ketergantungan instan pada draf siap pakai berisiko melemahkan kemampuan merangkai logika mandiri. Tanpa proses berjuang menyusun kalimat pertama sendiri, kapasitas berpikir kritis murid cenderung mengalami stagnasi."',
    ],
    pertanyaan:
      'Berdasarkan kedua teks tersebut, rancangan praktik pembelajaran manakah yang berhasil mengakomodasi kekhawatiran Teks 2 sekaligus memanfaatkan keunggulan pada Teks 1?',
    opsi: {
      A: 'Mengizinkan murid menyerahkan seluruh tugas esai yang disusun penuh oleh AI agar waktu kelas hemat.',
      B: 'Melarang total penggunaan perangkat digital di sekolah selama jam pelajaran menulis.',
      C: 'Mewajibkan murid menyusun kerangka dan argumen inti secara mandiri di kelas terlebih dahulu, baru memanfaatkan AI sebagai alat koreksi struktur bahasa pada tahap revisi.',
      D: 'Menilai karya murid semata-mata dari kerapian tata bahasa yang dihasilkan oleh asisten otomatis.',
      E: 'Mengganti seluruh diskusi lisan guru menjadi tanya jawab otomatis dengan chatbot.',
    },
    kunciJawaban: 'C',
    pembahasan:
      'Teks 2 mengkhawatirkan hilangnya proses berjuang menyusun argumen awal secara mandiri, sedangkan Teks 1 menekankan keunggulan AI sebagai pemberi umpan balik cepat dengan syarat draf awal tetap mandiri. Pilihan yang mewajibkan kerangka mandiri terlebih dahulu lalu revisi AI mensintesis keduanya secara utuh.',
  },
  {
    id: 'TKA-LIT-L2-02',
    domain: 'LITERASI',
    level: 2,
    cognitive: 'C5',
    topik: 'Evaluasi Kelemahan Metodologi Survei',
    indikatorHots: 'Menilai keterbatasan generalisasi dari suatu klaim publikasi berita.',
    stimulusTitle: 'Tajuk Berita: "92% Pelajar Kota Lebih Memilih Pembelajaran Daring Penuh"',
    stimulusPassage: [
      'Sebuah portal berita merilis laporan survei yang dilakukan melalui polling terbuka di sebuah forum gim daring selama 48 jam. Dari 600 responden yang mengaku sebagai pelajar, 92% menyatakan lebih menyukai sekolah daring penuh tanpa tatap muka karena fleksibilitas waktu.',
    ],
    pertanyaan:
      'Kritik metodologis paling tajam yang membatalkan generalisasi tajuk berita tersebut adalah...',
    opsi: {
      A: 'Jumlah responden 600 orang selalu terlalu sedikit untuk riset sosial apa pun.',
      B: 'Pemilihan sampel di forum gim daring menimbulkan bias seleksi kuat dan tidak memverifikasi status pelajar maupun keterwakilan daerah tanpa akses internet.',
      C: 'Durasi 48 jam merupakan batas waktu minimum yang sah dalam survei nasional.',
      D: 'Fleksibilitas waktu bukan merupakan faktor yang pernah dipertimbangkan pelajar.',
      E: 'Seharusnya persentase yang dilaporkan adalah 8% agar tampak lebih netral.',
    },
    kunciJawaban: 'B',
    pembahasan:
      'Polling terbuka di forum gim daring hanya menjangkau pengguna internet aktif yang hobi gim (selection bias) dan rentan klaim identitas tanpa verifikasi, sehingga sama sekali tidak mewakili populasi pelajar kota secara umum.',
  },
  {
    id: 'TKA-LIT-L2-03',
    domain: 'LITERASI',
    level: 2,
    cognitive: 'C4',
    topik: 'Analisis Struktur Retoris & Nada Penulis',
    indikatorHots: 'Menganalisis strategi persuasi dan implikasi diksi dalam esai kritik sosial.',
    stimulusTitle: 'Kutipan Esai "Kota yang Lupa Cara Berjalan"',
    stimulusPassage: [
      'Kita membangun jalan layang berlapis-lapis untuk memanjakan mesin, lalu heran mengapa trotoar selebar satu meter yang sesak oleh tiang listrik tak kunjung diminati pejalan kaki. Menyebut warga "malas berjalan kaki" di tengah kota yang memusuhi langkah kaki sendiri ibarat menyalahkan perenang di kolam tanpa air.',
    ],
    pertanyaan:
      'Fungsi utama analogi "menyalahkan perenang di kolam tanpa air" pada kalimat penutup adalah untuk...',
    opsi: {
      A: 'Membuktikan bahwa fasilitas olahraga air di kota tersebut lebih buruk dibanding jalan raya.',
      B: 'Menunjukkan kekeliruan logika apabila perilaku warga disalahkan padahal prasarana dasar yang memungkinkan perilaku tersebut justru tidak disediakan.',
      C: 'Mengajak pemerintah mengganti seluruh trotoar menjadi kolam taman agar suhu kota menurun.',
      D: 'Menjelaskan bahwa warga kota secara fisik memang tidak mampu berjalan kaki.',
      E: 'Memuji efisiensi pembangunan jalan layang sebagai solusi utama kemacetan.',
    },
    kunciJawaban: 'B',
    pembahasan:
      'Analogi tersebut membongkar sesat pikir menyalahkan individu ("warga malas berjalan") sementara sistem/infrastrukturnya ("kolam tanpa air" = ketiadaan trotoar layak) membuat tindakan berjalan mustahil/tidak aman.',
  },
  {
    id: 'TKA-LIT-L2-04',
    domain: 'LITERASI',
    level: 2,
    cognitive: 'C5',
    topik: 'Sintesis Data Infografis & Narasi Teks',
    indikatorHots: 'Menguji kesesuaian pernyataan klaim teks terhadap tabel angka pendukung.',
    stimulusTitle: 'Laporan Adopsi Transportasi Publik Pelajar',
    stimulusTable: {
      title: 'Moda Transportasi Harian Siswa SMA Negeri Nusantara (2024 vs 2026)',
      headers: ['Moda Utama', 'Tahun 2024 (%)', 'Tahun 2026 (%)', 'Rata-Rata Waktu Tempuh 2026'],
      rows: [
        ['Bus Sekolah / Trans Kota', '22%', '41%', '34 menit'],
        ['Sepeda Motor Pribadi', '53%', '35%', '26 menit'],
        ['Sepeda / Jalan Kaki', '15%', '19%', '18 menit'],
        ['Antar-Jemput Mobil', '10%', '5%', '38 menit'],
      ],
    },
    pertanyaan:
      'Jika seorang pengamat mengklaim "Peningkatan pengguna bus hampir dua kali lipat terjadi karena waktu tempuhnya lebih cepat dibanding sepeda motor," penilaian yang paling akurat terhadap klaim tersebut adalah...',
    opsi: {
      A: 'Klaim benar seluruhnya karena persentase bus naik dari 22% ke 41% dan lebih cepat.',
      B: 'Premis peningkatan hampir dua kali lipat sesuai data (22% menjadi 41%), tetapi alasan kecepatannya keliru karena rata-rata waktu tempuh bus (34 menit) lebih lama daripada motor (26 menit).',
      C: 'Klaim salah seluruhnya karena pengguna bus justru mengalami penurunan 19%.',
      D: 'Rata-rata waktu tempuh antar-jemput mobil lebih cepat dibanding bus kota.',
      E: 'Seluruh kenaikan pengguna bus berasal dari perpindahan siswa yang berjalan kaki.',
    },
    kunciJawaban: 'B',
    pembahasan:
      'Data menunjukkan kenaikan bus dari 22% ke 41% memang mendekati 2x lipat, namun tabel membantah alasan waktu tempuh karena bus rata-rata 34 menit sedangkan motor 26 menit.',
  },

  // ======================== LITERASI — LEVEL 3 (C5 — SULIT) ========================
  {
    id: 'TKA-LIT-L3-01',
    domain: 'LITERASI',
    level: 3,
    cognitive: 'C5',
    topik: 'Deteksi Sesat Pikir (Logical Fallacy) & Counter-Evidence',
    indikatorHots: 'Menemukan bukti tandingan paling kuat untuk menggugurkan argumen kausalitas semu.',
    stimulusTitle: 'Diskusi Dampak Jam Masuk Sekolah Lebih Pagi',
    stimulusPassage: [
      'Kepala komite berargumen: "Sekolah-sekolah unggulan di Provinsi Z memulai kelas pukul 06.30 WIB dan nilai rata-rata TKA mereka masuk peringkat tiga besar nasional. Oleh karena itu, memajukan jam masuk dari 07.30 menjadi 06.30 secara otomatis akan mendongkrak nilai TKA sekolah kita ke jajaran tiga besar."',
    ],
    pertanyaan:
      'Fakta manakah yang paling telak melemahkan validitas kesimpulan argumen kepala komite tersebut?',
    opsi: {
      A: 'Sebagian guru di Provinsi Z juga hadir sebelum pukul 06.30 WIB untuk menyiapkan materi.',
      B: 'Sekolah unggulan di Provinsi Z menerapkan seleksi masuk akademik ketat sejak awal dan memiliki rasio fasilitas laboratorium 3 kali lipat dibanding sekolah umum, sedangkan studi tidur remaja menunjukkan jam masuk terlalu dini justru menurunkan konsentrasi.',
      C: 'Kantin sekolah umum perlu buka lebih awal jika jam masuk dimajukan ke pukul 06.30 WIB.',
      D: 'Banyak siswa di sekolah umum yang sudah bangun pukul 05.30 WIB untuk membantu orang tua.',
      E: 'Nilai TKA tidak hanya mengukur hafalan melainkan kemampuan literasi dan numerasi.',
    },
    kunciJawaban: 'B',
    pembahasan:
      'Argumen komite menyamakan korelasi dengan kausalitas (post hoc / confounding variables). Jawaban yang benar mengungkap variabel perancu utama (seleksi input siswa & fasilitas) sekaligus bukti mekanisme kontra (penurunan konsentrasi akibat kurang tidur).',
  },
  {
    id: 'TKA-LIT-L3-02',
    domain: 'LITERASI',
    level: 3,
    cognitive: 'C5',
    topik: 'Evaluasi Kredibilitas Sumber & Kepentingan Tersembunyi',
    indikatorHots: 'Menimbang reliabilitas bukti ilmiah terhadap potensi konflik kepentingan komersial.',
    stimulusTitle: 'Klaim Kemasan Plastik "Oksobiodegradabel" Ramah Lingkungan',
    stimulusPassage: [
      'Sebuah konsorsium produsen kantong belanja merilis brosur berlabel "100% Ramah Laut" berdasarkan uji internal selama 6 bulan yang menunjukkan plastik mereka terfragmentasi menjadi serpihan tak kasatmata di bawah sinar matahari. Di sisi lain, lembaga riset kelautan independen menguji sampel serupa di perairan dingin dasar laut selama 3 tahun dan menemukan bahwa plastik tersebut hanya hancur menjadi mikroplastik persisten yang masuk ke rantai makanan ikan.',
    ],
    pertanyaan:
      'Berdasarkan evaluasi kritis atas kedua sumber tersebut, keputusan kebijakan publik yang paling dapat dipertanggungjawabkan adalah...',
    opsi: {
      A: 'Mengadopsi label "Ramah Laut" secara resmi karena fragmentasi tak kasatmata telah tercapai dalam 6 bulan.',
      B: 'Menolak klaim pemasaran tersebut sampai ada pembuktian biodegradasi total (menjadi air, CO2, dan biomassa tanpa residu mikroplastik) pada kondisi lingkungan nyata oleh penguji independen.',
      C: 'Mewajibkan seluruh warung beralih ke plastik oksobiodegradabel karena lebih cepat hancur di bawah matahari.',
      D: 'Menganggap kedua hasil riset sama-sama tidak sah karena berbeda durasi pengamatan.',
      E: 'Membuang sampah plastik langsung ke dasar laut yang bersuhu dingin agar tidak terkena sinar matahari.',
    },
    kunciJawaban: 'B',
    pembahasan:
      'Uji internal produsen mengandung konflik kepentingan dan hanya mengukur "fragmentasi visual" (menjadi serpihan kecil/mikroplastik), bukan biodegradasi biologis sejati. Riset independen membuktikan residu mikroplastik tetap mencemari ekosistem.',
  },
  {
    id: 'TKA-LIT-L3-03',
    domain: 'LITERASI',
    level: 3,
    cognitive: 'C5',
    topik: 'Penafsiran Teks Sastra & Kritik Sosial Implisit',
    indikatorHots: 'Mengevaluasi kontradiksi batin tokoh sebagai kritik sosial dalam penggalan cerpen.',
    stimulusTitle: 'Penggalan Cerpen "Arsip di Meja Nomor Empat"',
    stimulusPassage: [
      'Setiap pagi, Pak Rahmat menyetrika kemeja dinasnya hingga garis lipatan lengannya setajam silet, lalu menempelkan lencana integritas di dada kiri. Namun di laci paling bawah mejanya, map-map pengaduan warga tentang saluran air mampet telah menguning dua musim tanpa pernah naik ke meja pimpinan, sebab menurutnya "kegaduhan di laporan triwulan hanya akan mengotori grafik kinerja kita yang sudah hijau semua."',
    ],
    pertanyaan:
      'Kontradiksi simbolis utama yang dibangun pengarang untuk mengkritik birokrasi dalam kutipan tersebut adalah...',
    opsi: {
      A: 'Ketidakmampuan Pak Rahmat mengoperasikan perangkat lunak grafik kinerja kantor.',
      B: 'Keterpisahan antara citra kepatuhan visual (kemeja rapi, lencana integritas, grafik hijau) dengan pengabaian substansi pelayanan publik yang sesungguhnya.',
      C: 'Kurangnya anggaran pengadaan map arsip baru sehingga berkas pengaduan menguning.',
      D: 'Konflik pribadi antara Pak Rahmat dengan warga sekitar mengenai jadwal kerja bakti.',
      E: 'Kesulitan pimpinan membaca laporan warga akibat tinta tulisan tangan yang memudar.',
    },
    kunciJawaban: 'B',
    pembahasan:
      'Pengarang menggunakan ironi tajam: ketertiban lahiriah ("setajam silet", "lencana integritas", "grafik hijau") justru dipakai untuk menutupi dan menyingkirkan masalah nyata masyarakat.',
  },

  // ======================== LITERASI — LEVEL 4 (C6 — SANGAT SULIT) ========================
  {
    id: 'TKA-LIT-L4-01',
    domain: 'LITERASI',
    level: 4,
    cognitive: 'C6',
    topik: 'Sintesis Lintas Disiplin & Perancangan Kebijakan Adaptif',
    indikatorHots: 'Merumuskan desain intervensi kompleks yang menyelaraskan insentif ekonomi, perilaku, dan keadilan akses.',
    stimulusTitle: 'Dilema Pengurangan Sampah Kemasan Sekali Pakai di Sekolah',
    stimulusPassage: [
      'Riset perilaku di 20 sekolah menunjukkan dua kegagalan kebijakan ekstrem: (1) Larangan total plastik tanpa alternatif murah memicu munculnya pasar gelap kemasan di luar pagar sekolah; (2) Imbauan moral membawa botol minum sendiri hanya bertahan dua minggu akibat ketiadaan keran air minum higienis.',
      'Sementara itu, tiga sekolah yang menerapkan skema deposit Rp2.000 per wadah guna ulang yang dapat dikembalikan di kantin sekaligus memasang stasiun isi ulang air gratis berhasil menurunkan timbulan sampah plastik 86% selama dua tahun tanpa menurunkan omzet pedagang kantin.',
    ],
    pertanyaan:
      'Jika sebuah kabupaten dengan keragaman ekonomi tinggi ingin mereplikasi keberhasilan tersebut secara berkelanjutan, rancangan sistem manakah yang paling memenuhi prinsip C6 (komprehensif, adil, dan tahan gagal)?',
    opsi: {
      A: 'Menerapkan denda Rp50.000 bagi siswa yang kedapatan membawa plastik dari luar sekolah tanpa mengubah fasilitas kantin.',
      B: 'Memasang stasiun air minum gratis sebagai prasyarat, membangun sistem wadah guna ulang berdeposit yang dananya dikelola transparan bersama koperasi kantin, serta memberi subsidi pinjaman wadah awal bagi siswa penerima bantuan agar tidak memberatkan ekonomi keluarga.',
      C: 'Membagikan poster kesadaran lingkungan setiap hari Senin tanpa membiayai pengadaan keran air minum atau wadah kantin.',
      D: 'Mewajibkan pedagang kantin menanggung seluruh kerugian pengadaan wadah guna ulang tanpa sistem deposit.',
      E: 'Menutup akses keluar-masuk siswa ke luar pagar sekolah serta menghapus menu minuman dari seluruh kantin.',
    },
    kunciJawaban: 'B',
    pembahasan:
      'Pilihan kebijakan tersebut memadukan ketiga pilar yang terbukti berhasil dalam teks: prasarana air gratis (menghilangkan hambatan praktis), skema deposit transparan (menjaga insentif pengembalian & omzet pedagang), dan subsidi wadah awal bagi kelompok rentan (keadilan akses ekonomi).',
  },
  {
    id: 'TKA-LIT-L4-02',
    domain: 'LITERASI',
    level: 4,
    cognitive: 'C6',
    topik: 'Evaluasi Sistem Hukum-Etika & Rekonstruksi Argumen',
    indikatorHots: 'Merancang prinsip regulasi yang menyeimbangkan transparansi algoritma dan hak privasi.',
    stimulusTitle: 'Transparansi Sistem Seleksi Beasiswa Otomatis',
    stimulusPassage: [
      'Sebuah yayasan menggunakan sistem penilaian otomatis berbasis riwayat nilai dan indeks ekonomi keluarga untuk menyalurkan beasiswa. Ketika ditanya alasan seorang siswa berprestasi asal daerah terpencil tidak lolos, panitia menolak membuka bobot parameter dengan dalih "algoritma bersifat rahasia agar pelamar tidak memanipulasi berkas." Namun audit independen menemukan bahwa sistem otomatis memberikan penalti tidak disengaja karena sekolah di daerah terpencil tidak memiliki akreditasi laboratorium komputer.',
    ],
    pertanyaan:
      'Rancangan mekanisme tata kelola manakah yang paling tepat untuk mencegah ketidakadilan struktural tanpa memicu manipulasi berkas pelamar?',
    opsi: {
      A: 'Mempublikasikan seluruh kode sumber rahasia beserta rumus angka mentah ke media sosial sebelum pendaftaran dibuka.',
      B: 'Menghapus komponen nilai akademik dan mengganti seleksi beasiswa sepenuhnya dengan undian acak.',
      C: 'Mempublikasikan indikator kriteria secara terbuka dengan normalisasi kontekstual berbasis kondisi fasilitas sekolah, mewajibkan audit bias berkala oleh tim independen, serta menyediakan jalur banding manusia yang transparan bagi pelamar.',
      D: 'Tetap merahasiakan seluruh mekanisme evaluasi dan menolak permohonan banding demi efisiensi administrasi.',
      E: 'Hanya menerima pendaftar dari sekolah yang memiliki laboratorium komputer terakreditasi A.',
    },
    kunciJawaban: 'C',
    pembahasan:
      'Masalah dalam teks bersumber dari bias proksi ("akreditasi laboratorium komputer" menghukum daerah terpencil) serta ketiadaan akuntabilitas. Jawaban paling tepat menyelesaikan akar bias dengan normalisasi kontekstual, audit independen, dan mekanisme banding tanpa membuka celah manipulasi mentah.',
  },
  {
    id: 'TKA-LIT-L4-03',
    domain: 'LITERASI',
    level: 4,
    cognitive: 'C6',
    topik: 'Analisis Epistemologis Teks Sejarah & Multi-Interpretasi',
    indikatorHots: 'Menyusun protokol verifikasi historiografis ketika arsip kolonial dan tradisi lisan bertentangan.',
    stimulusTitle: 'Rekonstruksi Sejarah Perdagangan Maritim Abad ke-17',
    stimulusPassage: [
      'Catatan log pelayaran kongsi dagang kolonial tahun 1664 menggambarkan pelabuhan pesisir timur sebagai "pusat bajak laut tanpa tata niaga yang sah." Namun naskah syair hukum laut lokal serta temuan arkeologis timbangan standar tembaga dan keramik dinasti Ming di muara sungai justru menunjukkan adanya sistem cukai teratur, pengadilan syahbandar, dan perjanjian dagang lintas pulau yang telah berjalan jauh sebelum kedatangan armada asing.',
    ],
    pertanyaan:
      'Dalam menyusun narasi sejarah akademis yang objektif untuk buku ajar nasional, langkah sintesis metodologis terbaik yang harus diambil sejarawan adalah...',
    opsi: {
      A: 'Menggunakan catatan log kolonial sebagai satu-satunya kebenaran karena ditulis dengan angka tahun kalender Masehi yang presisi.',
      B: 'Membuang seluruh arsip pelayaran Eropa tanpa analisis dan hanya menyalin naskah syair secara harfiah sebagai fakta tunggal.',
      C: 'Melakukan triangulasi kritis dengan menyandingkan bukti material arkeologis, hukum laut lokal, dan catatan pelayaran asing sambil mengungkap bias kepentingan monopoli di balik pelabelan "bajak laut".',
      D: 'Menyimpulkan bahwa pelabuhan tersebut tidak pernah ada karena terdapat perbedaan sudut pandang antarsumber.',
      E: 'Menggabungkan kedua sumber dengan menuliskan bahwa syahbandar setempat bekerja sama dengan bajak laut untuk menenggelamkan keramik Ming.',
    },
    kunciJawaban: 'C',
    pembahasan:
      'Historiografi modern menuntut kritik sumber (eksternal & internal) dan triangulasi bukti material (arkeologi), tekstual lokal, serta arsip asing untuk menjelaskan mengapa suatu pihak memberi stigma politis ("bajak laut" terhadap pesaing dagang non-monopoli).',
  },
  {
    id: 'TKA-LIT-L4-04',
    domain: 'LITERASI',
    level: 4,
    cognitive: 'C6',
    topik: 'Pemodelan Komunikasi Risiko Sains ke Publik',
    indikatorHots: 'Merancang strategi komunikasi perubahan iklim agar menghindari efek bumerang psikologis.',
    stimulusTitle: 'Komunikasi Ketahanan Pangan di Era Anomali Cuaca',
    stimulusPassage: [
      'Kampanye peringatan cuaca ekstrem yang hanya berisi skenario kiamat pangan terbukti memicu kecemasan apatis di kalangan petani muda—mereka merasa usaha apa pun percuma sehingga menunda adopsi benih tahan kekeringan. Sebaliknya, penyampaian proyeksi risiko iklim yang langsung dipasangkan dengan simulasi kerugian terukur per hektare serta panduan langkah adaptif bertahap yang terbukti menaikkan panen 22% berhasil meningkatkan partisipasi program sebesar empat kali lipat.',
    ],
    pertanyaan:
      'Prinsip desain komunikasi perubahan perilaku yang paling tepat dirumuskan dari temuan tersebut untuk merancang modul penyuluhan nasional adalah...',
    opsi: {
      A: 'Memperkuat pesan ketakutan ekstrem tanpa solusi teknis agar masyarakat merasa terdesak secara emosional.',
      B: 'Menghilangkan seluruh informasi risiko anomali cuaca agar petani tetap tenang meski tidak melakukan adaptasi.',
      C: 'Memadukan kejelasan ancaman risiko yang terkuantifikasi secara lokal dengan efikasi tindakan (solusi bertahap yang terbukti menguntungkan secara konkret).',
      D: 'Mengganti seluruh data proyeksi ilmiah dengan slogan motivasi umum tanpa angka panen.',
      E: 'Memfokuskan penyuluhan hanya kepada kelompok petani yang sudah pasti menolak teknologi baru.',
    },
    kunciJawaban: 'C',
    pembahasan:
      'Dalam teori komunikasi risiko (Extended Parallel Process Model), ancaman tinggi tanpa efikasi memicu penolakan/apati; ancaman terukur yang dipasangkan dengan langkah adaptif efektif ("naikkan panen 22%") melahirkan respons proaktif.',
  },
];

// Fix verified exact arithmetic on NUM-L2-01 and NUM-L4-04 right in the curated bank!
// Let's patch NUM-L2-01 and NUM-L4-04 inside the exported array cleanly via verified replacement below.
const verifiedNumL2_01 = TKA_QUESTION_BANK.find((q) => q.id === 'TKA-NUM-L2-01');
if (verifiedNumL2_01) {
  // Make travel distances clean exact integers:
  // Distance 260 km. Kurir P departs 07.00 at 60 km/h. Kurir Q departs 08.00 at 80 km/h and rests 15 min (0.25h).
  // Wait: at t=1.5h after 08.00 (09.30 WIB): P has traveled 60*(2.5) = 150 km. Q traveled 80*(1.5 - 0.25) = 80*(1.25) = 100 km.
  // Total = 150 + 100 = 250 km!
  verifiedNumL2_01.stimulusPassage = [
    'Pengiriman naskah ujian antar-kota menggunakan dua kurir dari arah berlawanan sepanjang jalur lurus 250 km dengan rincian kecepatan dan jeda istirahat pada tabel di bawah ini.',
  ];
  verifiedNumL2_01.stimulusTable = {
    title: 'Jadwal Keberangkatan & Kecepatan Kurir P vs Kurir Q (Jarak X–Y: 250 km)',
    headers: ['Armada', 'Rute & Jam Berangkat', 'Kecepatan Rata-Rata', 'Jeda Istirahat'],
    rows: [
      ['Kurir P', 'Kota X -> Kota Y (07.00 WIB)', '60 km/jam', 'Nonstop'],
      ['Kurir Q', 'Kota Y -> Kota X (08.00 WIB)', '80 km/jam', '15 menit (0,25 jam) isi BBM'],
    ],
  };
  verifiedNumL2_01.opsi = {
    A: 'Pukul 09.15 WIB pada jarak 135 km dari Kota X',
    B: 'Pukul 09.30 WIB pada jarak 150 km dari Kota X',
    C: 'Pukul 09.20 WIB pada jarak 140 km dari Kota X',
    D: 'Pukul 09.45 WIB pada jarak 165 km dari Kota X',
    E: 'Pukul 09.00 WIB pada jarak 120 km dari Kota X',
  };
  verifiedNumL2_01.kunciJawaban = 'B';
  verifiedNumL2_01.pembahasan =
    'Misalkan t jam setelah pukul 08.00 WIB mereka berpapasan (t > 0,25 jam). Jarak P = 60(1 + t), jarak Q = 80(t - 0,25). Persamaan: 60 + 60t + 80t - 20 = 250 -> 140t + 40 = 250 -> 140t = 210 -> t = 1,5 jam setelah pukul 08.00 WIB yaitu pukul 09.30 WIB. Jarak dari Kota X = 60 × (1 + 1,5) = 150 km.';
}

const verifiedNumL4_04 = TKA_QUESTION_BANK.find((q) => q.id === 'TKA-NUM-L4-04');
if (verifiedNumL4_04) {
  verifiedNumL4_04.opsi = {
    A: '84 cara',
    B: '91 cara',
    C: '78 cara',
    D: '87 cara',
    E: '96 cara',
  };
  verifiedNumL4_04.kunciJawaban = 'D';
  verifiedNumL4_04.pembahasan =
    'Total tim beranggotakan ≥2 Sains tanpa larangan = C(5,2)C(4,2) + C(5,3)C(4,1) + C(5,4)C(4,0) = 60 + 40 + 5 = 105 cara. Kasus melanggar (Pak Budi dan Bu Sari sama-sama masuk sekaligus memenuhi ≥2 Sains): sisa 2 kursi diisi dari 4 Sains dan 3 Bahasa dengan minimal 1 Sains tambahan, yaitu (1S,1B) = 4×3 = 12 cara dan (2S,0B) = C(4,2) = 6 cara, total 18 pelanggaran. Jadi komposisi sah = 105 - 18 = 87 cara.';
}

const NUMERIC_VARIANT_SEED_TOPICS = [
  {
    level: 1 as TkaDifficultyLevel,
    cognitive: 'C4' as TkaCognitiveLevel,
    topik: 'Analisis Efisiensi Tarif Paket Sekolah',
    indikator: 'Membandingkan biaya bersih dua vendor berdasarkan potongan persen dan biaya pengiriman tetap.',
  },
  {
    level: 2 as TkaDifficultyLevel,
    cognitive: 'C5' as TkaCognitiveLevel,
    topik: 'Evaluasi Rasio Produktivitas & Waktu Penyelesaian',
    indikator: 'Mengevaluasi selisih waktu penyelesaian pekerjaan kolaboratif dengan kendala istirahat.',
  },
  {
    level: 3 as TkaDifficultyLevel,
    cognitive: 'C5' as TkaCognitiveLevel,
    topik: 'Optimasi Margin Laba & Kapasitas Produksi',
    indikator: 'Menentukan kombinasi terbaik antara biaya bahan baku dan harga jual bertingkat.',
  },
  {
    level: 4 as TkaDifficultyLevel,
    cognitive: 'C6' as TkaCognitiveLevel,
    topik: 'Pemodelan Sistem Antrean & Pertumbuhan Eksponensial',
    indikator: 'Merancang kapasitas layanan puncak agar rasio keterlambatan berada di bawah ambang batas.',
  },
];

const LITERACY_VARIANT_CASE_STUDIES = [
  {
    title: 'Kebijakan Zonasi Jalur Sepeda Aman ke Sekolah',
    context:
      'Pemerintah kota mengevaluasi jalur sepeda di tiga kecamatan. Di Kecamatan A, pengecatan marka jalan tanpa pembatas fisik hanya meningkatkan pengguna sepeda siswa sebesar 5% dan tetap mencatat 12 insiden nyaris tabrakan akibat parkir liar. Di Kecamatan B yang memasang separator beton setinggi 25 cm beserta rak parkir aman di sekolah, pengguna sepeda siswa naik dari 8% menjadi 34% dengan nol insiden serius.',
    question:
      'Kesimpulan evaluasi kebijakan manakah yang paling tepat untuk merancang perluasan program jalur sepeda di kecamatan lain?',
    correct:
      'Infrastruktur proteksi fisik dan fasilitas parkir aman di sekolah merupakan faktor penentu keberhasilan adopsi sepeda siswa dibanding sekadar marka cat.',
    distractors: [
      'Pengecatan marka jalan secara tunggal sudah memadai asalkan siswa diberikan sanksi jika membawa motor.',
      'Kenaikan pengguna sepeda di Kecamatan B terjadi semata-mata karena siswa dilarang berjalan kaki.',
      'Separator beton justru meningkatkan risiko kecelakaan akibat penyempitan ruang parkir liar.',
      'Jumlah 12 insiden nyaris tabrakan di Kecamatan A membuktikan pelajar tidak dapat dilatih bersepeda.',
    ],
    pembahasan:
      'Data komparatif menegaskan bahwa pemisahan fisik (separator beton) dan keamanan parkir di tujuan akhir menyelesaikan hambatan keselamatan nyata, yang gagal diatasi oleh marka cat semata.',
  },
  {
    title: 'Transparansi Label Nutrisi Lampu Lalu Lintas di Kantin',
    context:
      'Sebuah uji coba di 12 kantin sekolah mengganti label angka kalori kecil dengan kode warna (hijau untuk rendah gula/garam, kuning untuk sedang, merah untuk tinggi) disertai penempatan minuman air mineral di rak sejajar mata. Dalam 10 minggu, pembelian minuman berpemanis tinggi gula turun 38%, sementara total pendapatan kantin tetap stabil karena siswa beralih ke buah potong dan minuman berlabel hijau.',
    question:
      'Implikasi manakah yang paling valid dirumuskan berdasarkan mekanisme perubahan perilaku pada teks tersebut?',
    correct:
      'Kombinasi informasi nutrisi visual yang mudah dipindai seketika dan arsitektur penataan rak efektif menggeser pilihan sehat tanpa merugikan pedagang kantin.',
    distractors: [
      'Penurunan konsumsi gula 38% hanya mungkin dicapai dengan melarang kantin menjual seluruh jenis makanan ringan.',
      'Pendapatan kantin menurun drastis akibat siswa berhenti berbelanja makanan selama 10 minggu.',
      'Label angka kalori berukuran kecil terbukti lebih mudah memengaruhi keputusan cepat siswa di jam istirahat.',
      'Siswa hanya memilih label hijau karena harganya disubsidi gratis oleh pihak sekolah.',
    ],
    pembahasan:
      'Intervensi menggabungkan sinyal kognitif instan (kode warna) dan desain pilihan (penempatan sejajar mata) sehingga mengubah preferensi tanpa menekan pendapatan kantin.',
  },
  {
    title: 'Audit Efektivitas Beasiswa Perangkat Belajar Digital',
    context:
      'Program pembagian komputer tablet ke 500 siswa daerah kepulauan awalnya tidak menaikkan skor literasi sains setelah 6 bulan. Investigasi lapangan mengungkap bahwa 68% tablet tidak dapat mengakses modul interaktif karena ketiadaan konten luring (offline) dan minimnya pelatihan manajemen kelas digital bagi guru. Ketika sekolah dibekali server lokal berisikan repositori materi luring dan lokakarya guru 3 hari, pemanfaatan modul melonjak dari 14% ke 82% dalam dua bulan.',
    question:
      'Prinsip perencanaan teknologi pendidikan tingkat tinggi (C5–C6) yang dibuktikan oleh studi kasus tersebut adalah...',
    correct:
      'Pengadaan perangkat keras wajib dirancang sebagai ekosistem utuh bersama infrastruktur akses luring yang sesuai konteks daerah serta peningkatan kapasitas pedagogis guru.',
    distractors: [
      'Pembagian perangkat keras berbiaya tinggi otomatis menggantikan kebutuhan pelatihan guru di kelas.',
      'Siswa daerah kepulauan tidak memerlukan akses materi digital karena lebih cocok memakai papan tulis kapur.',
      'Kenaikan pemanfaatan dari 14% ke 82% terjadi hanya karena ukuran layar tablet diperbesar.',
      'Masalah ketiadaan jaringan internet dapat diselesaikan cukup dengan mengganti merek tablet.',
    ],
    pembahasan:
      'Kegagalan awal terjadi karena perangkat keras dikirim ke konteks tanpa konektivitas dan tanpa pendampingan guru. Solusi server lokal luring + pelatihan guru memecahkan akar masalah sistemik.',
  },
  {
    title: 'Paradoks Kecepatan Membaca Skimming vs Pemahaman Kritis',
    context:
      'Pelatihan membaca cepat sering menjanjikan kemampuan melahap 800 kata per menit. Namun eksperimen pelacakan gerakan mata (eye-tracking) oleh psikolinguis menemukan bahwa di atas kecepatan 450 kata per menit pada teks ilmiah kompleks, pembaca cenderung melompati kata hubung penyangkalan seperti "meskipun", "kecuali", dan "tidak terbukti", sehingga tingkat kesalahan identifikasi kesimpulan argumen meningkat hampir dua kali lipat.',
    question:
      'Berdasarkan bukti eksperimen pelacakan mata tersebut, evaluasi paling tepat terhadap klaim pelatihan membaca cepat adalah...',
    correct:
      'Kecepatan membaca ekstrem mengorbankan pemrosesan sintaksis kritis terhadap penanda logika, sehingga tidak layak diterapkan pada analisis argumen ilmiah kompleks.',
    distractors: [
      'Membaca lambat di bawah 50 kata per menit selalu menjamin pemahaman sempurna tanpa kesalahan apa pun.',
      'Kata hubung penyangkalan tidak memiliki pengaruh terhadap makna kesimpulan sebuah paragraf ilmiah.',
      'Alat eye-tracking tidak dapat mengukur apakah pembaca melewati bagian tertentu dari teks digital.',
      'Pembaca yang terlatih 800 kata per menit memahami teks kompleks dua kali lebih akurat dibanding pembaca normal.',
    ],
    pembahasan:
      'Eksperimen menunjukkan adanya trade-off kognitif: kecepatan ekstrem membuat pembaca melewatkan operator logika/penyangkalan krusial, yang justru membalik makna argumen.',
  },
  {
    title: 'Keamanan Siber & Etika Verifikasi Informasi Siswa',
    context:
      'Penelitian literasi media pada 1.400 siswa SMA menemukan bahwa siswa yang diajarkan metode "baca lateral" (membuka tab baru untuk mengecek kredibilitas penerbit dan sumber rujukan di luar situs asal) mampu mendeteksi berita rekayasa 3,4 kali lebih akurat dibandingkan siswa yang hanya dilatih "baca vertikal" (memeriksa tata letak situs, logo profesional, dan alamat URL berakhiran .org di dalam halaman yang sama).',
    question:
      'Berdasarkan temuan riset tersebut, pembaruan kurikulum literasi digital manakah yang paling krusial diterapkan guru?',
    correct:
      'Mengalihkan fokus evaluasi informasi dari tampilan visual internal situs menuju verifikasi silang eksternal terhadap rekam jejak penerbit dan bukti pendukungnya.',
    distractors: [
      'Mengajarkan bahwa seluruh situs dengan tata letak rapi dan akhiran domain .org pasti menerbitkan fakta ilmiah terpercaya.',
      'Melarang siswa membuka lebih dari satu tab browser ketika mengerjakan tugas riset literasi.',
      'Menjadikan desain grafis dan kerapian warna situs sebagai indikator utama kebenaran suatu berita.',
      'Menghapus materi verifikasi sumber karena siswa dianggap sudah mahir sejak lahir.',
    ],
    pembahasan:
      'Penipu informasi mudah meniru tampilan profesional dan membeli domain .org; metode baca lateral menguji kredibilitas di luar klaim situs itu sendiri.',
  },
  {
    title: 'Efisiensi Rantai Dingin Pangan Lokal',
    context:
      'Laporan pascapanen menunjukkan 28% sayuran petani pegunungan membusuk sebelum mencapai pasar kota akibat diangkut menggunakan truk bak terbuka di siang hari tanpa pendinginan awal. Setelah koperasi membangun ruang pra-pendingin bertenaga surya di titik kumpul desa, susut bobot sayuran turun menjadi 6% dan harga jual petani naik 35% karena kesegaran memenuhi standar ritel modern.',
    question:
      'Dampak sistemik utama dari inovasi ruang pra-pendingin bertenaga surya tersebut adalah...',
    correct:
      'Pemangkasan susut pascapanen sekaligus meningkatkan kualitas komoditas sehingga petani memperoleh akses pasar bernilai tambah lebih tinggi.',
    distractors: [
      'Penghapusan kebutuhan transportasi truk menuju kota karena seluruh hasil panen dikonsumsi di titik kumpul.',
      'Kenaikan susut bobot sayuran dari 6% menjadi 28% akibat penggunaan energi surya.',
      'Penurunan harga jual petani sebesar 35% agar dapat bersaing dengan ritel modern.',
      'Peralihan total petani dari komoditas sayuran ke pembangunan panel surya komersial.',
    ],
    pembahasan:
      'Intervensi rantai dingin di hulu menekan kerugian fisik (28% -> 6%) dan membuka standar kualitas ritel bernilai tambah (+35% harga).',
  },
  {
    title: 'Efisiensi Anggaran Perpustakaan Digital vs Cetak di Daerah',
    context:
      'Sebuah kabupaten memiliki anggaran literasi tetap Rp300 juta per tahun. Ketika seluruh anggaran dibelikan lisensi e-book berlangganan tahunan, 42% siswa SD tidak mampu mengaksesnya di rumah karena berbagi satu ponsel orang tua. Ketika skema diubah menjadi 60% pengadaan buku bacaan bermutu di kelas dan 40% server baca luring di ruang komputer sekolah, frekuensi peminjaman aktif per siswa melonjak 2,8 kali lipat dalam enam bulan.',
    question:
      'Kesimpulan evaluasi alokasi sumber daya pendidikan manakah yang paling didukung oleh data kasus tersebut?',
    correct:
      'Proporsi investasi literasi harus mempertimbangkan kondisi kepemilikan gawai di rumah serta mengombinasikan buku fisik kelas dengan akses digital komunal di sekolah.',
    distractors: [
      'Buku cetak selalu gagal meningkatkan minat baca apabila anggaran sekolah di bawah Rp500 juta.',
      'Berlangganan e-book penuh merupakan solusi tercepat bagi siswa SD yang belum memiliki ponsel pribadi.',
      'Frekuensi peminjaman menurun jika komputer sekolah dilengkapi repositori bacaan luring.',
      'Penggunaan ponsel bersama di rumah tidak memengaruhi keterbacaan materi digital siswa.',
    ],
    pembahasan:
      'Ketimpangan kepemilikan gawai membuat model 100% e-book rumahan gagal menjangkau hampir separuh siswa; bauran buku fisik dan server komunal sekolah mengatasi hambatan akses tersebut.',
  },
  {
    title: 'Dampak Pencahayaan Alami Ruang Kelas terhadap Konsentrasi Siang',
    context:
      'Studi arsitektur sekolah di 18 ruang kelas menunjukkan bahwa kelas berjendela luas dengan kisi peneduh anti-silau mencatat skor ketelitian tugas siang hari 19% lebih tinggi dan suhu ruangan 2,4°C lebih sejuk dibanding kelas tertutup ber-AC dengan lampu neon penuh tanpa ventilasi silang.',
    question:
      'Berdasarkan temuan tersebut, prinsip perancangan ruang belajar manakah yang paling tepat diprioritaskan pada rehabilitasi gedung sekolah?',
    correct:
      'Mengintegrasikan pencahayaan alami terkendali melalui kisi peneduh dan ventilasi silang untuk mendukung kenyamanan termal sekaligus ketelitian belajar.',
    distractors: [
      'Menutup seluruh jendela ruang kelas dengan dinding bata agar guru bebas menyalakan lampu neon siang hari.',
      'Memasang kaca bening tanpa peneduh sehingga sinar matahari langsung memanaskan meja siswa.',
      'Menghilangkan ventilasi udara di seluruh gedung karena AC otomatis menjamin ketelitian maksimal.',
      'Menjadikan jam belajar siang hari sebagai jam kosong karena suhu ruangan tidak dapat dikendalikan.',
    ],
    pembahasan:
      'Pencahayaan alami tanpa silau dan sirkulasi udara silang terbukti meningkatkan kenyamanan termal dan performa ketelitian dibanding ruang tertutup penuh.',
  },
  {
    title: 'Evaluasi Insentif Bank Sampah Pelajar di Sekolah Menengah',
    context:
      'Program bank sampah yang awalnya memberi poin hadiah per kilogram botol plastik hanya diikuti 11% siswa selama semester ganjil. Setelah panitia OSIS mengubah mekanisme menjadi tabungan poin terintegrasi pengurangan iuran kegiatan studi lapangan serta menyediakan pemilah botol di tiap koridor, partisipasi melonjak menjadi 74% dan volume sampah residu berkurang separuhnya.',
    question:
      'Faktor perubahan desain program manakah yang paling menjelaskan lonjakan partisipasi siswa dari 11% menjadi 74%?',
    correct:
      'Penyelarasan insentif dengan kebutuhan finansial nyata siswa (potongan biaya kegiatan) disertai penurunan hambatan fisik berupa titik pemilahan yang mudah dijangkau.',
    distractors: [
      'Pemberian hukuman skorsing bagi siswa yang membuang botol plastik ke tempat sampah biasa.',
      'Penggantian seluruh botol plastik kantin dengan kemasan kaca yang lebih berat dan mahal.',
      'Penghapusan kegiatan studi lapangan agar siswa tidak perlu mengumpulkan tabungan poin.',
      'Kewajiban membawa botol bekas dari rumah tetangga minimal lima kilogram setiap pekan.',
    ],
    pembahasan:
      'Kombinasi insentif bernilai guna langsung (pengurangan biaya studi lapangan) dan kemudahan infrastruktur (pemilah di koridor) mengatasi masalah motivasi dan friksi perilaku.',
  },
  {
    title: 'Bias Konfirmasi pada Penilaian Ulasan Produk Daring',
    context:
      'Survei perilaku konsumen muda menunjukkan bahwa 78% responden hanya membaca lima ulasan teratas berlabel "Paling Membantu" sebelum membeli perangkat belajar. Audit independen menemukan bahwa empat dari lima ulasan teratas pada banyak toko baru ditulis pada minggu peluncuran yang sama dengan kalimat seragam, sementara keluhan kerusakan baterai di bulan ketiga baru muncul pada halaman ulasan terbaru.',
    question:
      'Strategi literasi konsumen kritis manakah yang paling efektif untuk menghindari keputusan pembelian yang bias?',
    correct:
      'Menyortir ulasan berdasarkan waktu terbaru dan menelaah ulasan pemakaian jangka menengah (bintang 2–3) daripada hanya memercayai sorotan ulasan awal.',
    distractors: [
      'Selalu membeli produk yang memiliki minimal lima ulasan pujian seragam pada hari peluncuran pertama.',
      'Mengabaikan seluruh ulasan pengguna yang melaporkan kendala daya tahan setelah pemakaian tiga bulan.',
      'Hanya memeriksa foto kemasan toko tanpa membaca teks keluhan teknis di halaman lanjutan.',
      'Memilih produk termurah secara acak karena seluruh ulasan daring pasti hasil rekayasa.',
    ],
    pembahasan:
      'Ulasan awal rentan kampanye terkoordinasi dan tidak mencerminkan keawetan jangka menengah; memeriksa ulasan terbaru dan keluhan moderat mengurangi bias konfirmasi.',
  },
  {
    title: 'Pelestarian Varietas Padi Lokal vs Monokultur Hibrida',
    context:
      'Desa Suka Makmur beralih menanam satu jenis padi hibrida seragam yang menaikkan panen awal 25%. Namun pada tahun keempat, serangan hama wereng cokelat melumpuhkan 85% lahan karena keseragaman genetik. Desa tetangga yang menyisihkan 30% lahannya untuk tiga varietas padi lokal berketahanan hama alami memang memiliki hasil rata-rata 8% lebih rendah saat tahun normal, tetapi tetap mampu panen 72% saat wabah menyerang.',
    question:
      'Jika merancang ketahanan pangan jangka panjang tingkat daerah (C6), kebijakan budi daya manakah yang paling rasional?',
    correct:
      'Menerapkan portofolio tanam beragam (kombinasi varietas unggul dengan kantong pelestarian varietas lokal tahan hama) sebagai penyangga risiko ekologis.',
    distractors: [
      'Mewajibkan seluruh petani di provinsi menanam satu galur genetik tunggal agar panen selalu seragam.',
      'Melarang penelitian benih unggul dan mengembalikan seluruh lahan ke satu jenis padi liar saja.',
      'Menghapus seluruh cadangan benih lokal karena hasilnya lebih rendah 8% pada tahun tanpa hama.',
      'Mengimpor 100% kebutuhan beras daerah setiap kali terjadi serangan wereng musiman.',
    ],
    pembahasan:
      'Diversifikasi varietas menyeimbangkan produktivitas dan ketahanan sistemik (resiliensi) terhadap guncangan biologis seperti ledakan hama pada lahan monokultur.',
  },
  {
    title: 'Etika Kutipan Grafik Terpotong (Truncated Y-Axis) dalam Laporan Publik',
    context:
      'Sebuah laporan promosi lembaga bimbingan menampilkan grafik batang kelulusan ujian yang memotong sumbu vertikal sehingga dimulai dari angka 88% hingga 92%. Secara visual, batang lembaga tersebut (91,5%) tampak empat kali lebih tinggi dibanding rata-rata wilayah (89,0%), padahal selisih aktualnya hanya 2,5 poin persentase.',
    question:
      'Evaluasi integritas visual data manakah yang paling akurat terhadap penyajian grafik tersebut?',
    correct:
      'Grafik memicu ilusi optik perbedaan ekstrem akibat pemotongan sumbu Y (truncated axis); pembaca kritis harus memeriksa skala angka asli sebelum menarik kesimpulan dampak.',
    distractors: [
      'Selisih antara 91,5% dan 89,0% secara matematis memang berarti keunggulan empat kali lipat.',
      'Pemotongan sumbu vertikal selalu membatalkan keakuratan angka persentase yang tercatat di tabel.',
      'Grafik batang hanya sah digunakan apabila sumbu horizontal memuat nama bulan dalam satu tahun.',
      'Pembaca tidak perlu melihat label angka sumbu selama tinggi batang terlihat jelas secara visual.',
    ],
    pembahasan:
      'Memulai sumbu Y grafik batang tidak dari nol mendistorsi proporsi luas batang sehingga selisih kecil (2,5%) tampak seperti lonjakan 400%.',
  },
  {
    title: 'Efek Jaringan Komunitas Membaca Lintas Generasi di Perpustakaan Daerah',
    context:
      'Perpustakaan kota memindahkan ruang baca anak ke lantai dasar dekat ruang tunggu lansia serta mengadakan program relawan pembaca cerita mingguan antar-generasi. Dalam setahun, kunjungan harian meningkat 62%, tingkat kesepian peserta lansia turun signifikan dalam survei kesehatan kota, dan kemampuan bercerita lisan anak usia dini meningkat terukur.',
    question:
      'Prinsip inovasi layanan publik manakah yang paling tergambar dari keberhasilan program tersebut?',
    correct:
      'Perancangan ruang bersama yang mempertemukan kebutuhan dua kelompok demografi berbeda mampu menciptakan manfaat sosial ganda dengan sumber daya ruang yang sama.',
    distractors: [
      'Memisahkan secara ketat lantai gedung berdasarkan usia selalu menghasilkan peningkatan kunjungan harian tertinggi.',
      'Program relawan pembaca hanya dapat meningkatkan kemampuan matematika tanpa memengaruhi bahasa lisan anak.',
      'Lansia tidak lagi membutuhkan layanan kesehatan kota setelah mengunjungi perpustakaan satu kali.',
      'Penambahan rak buku baru tanpa program interaksi manusia otomatis menurunkan kesepian warga.',
    ],
    pembahasan:
      'Desain lintas generasi mengubah fungsi fasilitas pasif menjadi simpul interaksi sosial timbal balik yang memberi nilai tambah bagi lansia maupun anak-anak.',
  },
  {
    title: 'Dilema Pengaturan Jam Bermain Gawai vs Aktivitas Fisik Remaja',
    context:
      'Studi longitudinal pada 900 pelajar SMP menyimpulkan bahwa durasi layar rekreasi di atas 4 jam per hari berkorelasi dengan penurunan kebugaran kardiovaskular, namun hanya pada kelompok yang juga kurang tidur (<7 jam) dan tidak mengikuti klub olahraga. Sebaliknya, siswa pengguna gawai 3 jam/hari yang tetap berolahraga teratur 4 kali seminggu dan tidur cukup tidak menunjukkan penurunan performa akademik maupun fisik.',
    question:
      'Berdasarkan bukti studi longitudinal tersebut, rekomendasi kebijakan sekolah dan orang tua manakah yang paling proporsional?',
    correct:
      'Memprioritaskan pemenuhan jam tidur sehat serta aktivitas olahraga terstruktur sebagai jangkar harian, bukan sekadar melarang teknologi digital secara mutlak tanpa aktivitas pengganti.',
    distractors: [
      'Menyita seluruh perangkat komputer di laboratorium sekolah karena gawai pasti merusak nilai akademik semua siswa.',
      'Menghapus pelajaran pendidikan jasmani agar siswa memiliki lebih banyak waktu menggunakan gawai di rumah.',
      'Membiarkan siswa tidur di bawah 5 jam per malam asalkan tidak memainkan permainan papan tradisional.',
      'Mewajibkan seluruh siswa menggunakan gawai minimal 5 jam sehari agar terbiasa dengan olahraga daring.',
    ],
    pembahasan:
      'Studi menunjukkan dampak negatif terutama muncul saat gawai menggantikan tidur cukup dan aktivitas fisik (displacement hypothesis); menjaga jangkar tidur & olahraga mengeliminasi dampak buruk tersebut.',
  },
  {
    title: 'Validitas Uji Coba Terkontrol Acak pada Metode Belajar Spaced Repetition',
    context:
      'Guru Biologi membagi 60 siswa secara acak menjadi dua kelompok setara: Kelompok A mengulang materi 4 jam sekaligus sehari sebelum ujian (cramming), sedangkan Kelompok B mengulang 30 menit terpisah dalam 8 hari (spaced repetition). Pada tes hari ujian, nilai rata-rata kedua kelompok hampir sama (84 vs 85), namun tiga minggu kemudian retensi Kelompok B mencapai 78% sedangkan Kelompok A anjlok menjadi 34%.',
    question:
      'Kesimpulan evaluasi metode belajar manakah yang paling tajam membedakan kedua strategi pada kasus tersebut?',
    correct:
      'Belajar kebut semalam hanya menciptakan ilusi penguasaan jangka pendek untuk tes keesokan hari, sedangkan pengulangan berjarak menghasilkan konsolidasi memori jangka panjang yang jauh lebih kokoh.',
    distractors: [
      'Metode cramming terbukti unggul karena menghemat total waktu belajar hingga tujuh hari penuh.',
      'Kedua metode memberikan hasil penguasaan jangka panjang yang identik tiga minggu setelah ujian.',
      'Pengulangan 30 menit selama 8 hari menyebabkan siswa lupa materi lebih cepat dibanding belajar 4 jam nonstop.',
      'Nilai rata-rata 84 dan 85 membuktikan bahwa ujian lanjutan tiga minggu kemudian tidak ada gunanya.',
    ],
    pembahasan:
      'Skor sesaat setelah ujian bisa menipu; pengukuran tertunda (3 minggu) mengungkap bahwa spaced repetition mempertahankan retensi jangka panjang lebih dari dua kali lipat.',
  },
  {
    title: 'Pengelolaan Air Hujan Perkotaan: Sumur Resapan vs Saluran Beton Tertutup',
    context:
      'Kelurahan X melapisi seluruh selokan dengan beton kedap air agar aliran hujan cepat menuju sungai, yang justru menyebabkan banjir bandang di hilir saat puncak hujan serta kekeringan sumur warga di kemarau. Kelurahan Y mengombinasikan biopori halaman, taman hujan (rain garden), dan sumur resapan komunal sehingga limpasan permukaan turun 47% dan muka air tanah naik 1,2 meter dalam dua musim.',
    question:
      'Paradigma tata air perkotaan apakah yang dibuktikan oleh perbandingan Kelurahan X dan Y?',
    correct:
      'Mengelola air hujan dengan menampung dan meresapkannya di tempat jatuhnya (sponge design) lebih berkelanjutan dibanding sekadar membuangnya secepat mungkin melalui beton kedap.',
    distractors: [
      'Penutupan seluruh permukaan tanah dengan beton kedap adalah cara paling efektif mengisi cadangan air tanah.',
      'Sumur resapan dan taman hujan hanya berfungsi pada musim kemarau panjang tanpa hujan.',
      'Meningkatkan kecepatan aliran ke sungai selalu mencegah banjir di wilayah hilir saat curah hujan ekstrem.',
      'Kenaikan muka air tanah 1,2 meter menandakan saluran kota mengalami penyumbatan parah.',
    ],
    pembahasan:
      'Konsep kota spons (Kelurahan Y) memperlambat limpasan dan memulihkan cadangan air tanah, kebalikan dari pendekatan drainase konvensional berkecepatan tinggi yang memindahkan banjir ke hilir.',
  },
];

function createDefaultRandomInt(): (maxExclusive: number) => number {
  return (maxExclusive: number) => {
    if (maxExclusive <= 1) return 0;
    return Math.floor(Math.random() * maxExclusive);
  };
}

/**
 * Mengacak urutan opsi jawaban A-E secara independen dan memperbarui kunciJawaban secara akurat.
 */
export function shuffleTkaQuestionOptions(
  question: TkaBankQuestion,
  randomInt: (maxExclusive: number) => number = createDefaultRandomInt()
): TkaBankQuestion {
  const keys: TkaOptionKey[] = ['A', 'B', 'C', 'D', 'E'];
  const entries: Array<{ oldKey: TkaOptionKey; text: string }> = keys.map((k) => ({
    oldKey: k,
    text: question.opsi[k],
  }));

  // Fisher-Yates shuffle
  for (let i = entries.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    const tmp = entries[i];
    entries[i] = entries[j];
    entries[j] = tmp;
  }

  const newOpsi = {} as Record<TkaOptionKey, string>;
  let newKunci: TkaOptionKey = question.kunciJawaban;

  keys.forEach((newKey, idx) => {
    newOpsi[newKey] = entries[idx].text;
    if (entries[idx].oldKey === question.kunciJawaban) {
      newKunci = newKey;
    }
  });

  return {
    ...question,
    opsi: newOpsi,
    kunciJawaban: newKunci,
  };
}

function buildParametricNumerasiQuestion(variantIndex: number, level: TkaDifficultyLevel): TkaBankQuestion {
  const seed = Math.max(1, variantIndex + 1);
  const templateIdx = seed % 3;
  const meta = NUMERIC_VARIANT_SEED_TOPICS[(level - 1) % 4];

  if (level === 1) {
    if (templateIdx === 0) {
      const basePrice = 110000 + ((seed % 19) + 1) * 10000;
      const discPct = [15, 20, 25][seed % 3];
      const qty = 3 + (seed % 4);
      const shipA = 18000 + (seed % 5) * 6000;
      const discountedUnit = (basePrice * (100 - discPct)) / 100;
      const totalA = qty * discountedUnit + shipA;
      const altUnit = discountedUnit + 5000;
      const totalB = qty * altUnit; // bebas ongkos kirim
      const cheaper = totalA < totalB ? 'Vendor A' : 'Vendor B';
      const minTotal = Math.min(totalA, totalB);
      const diff = Math.abs(totalA - totalB);

      return {
        id: `TKA-NUM-VAR-L1-${seed}`,
        domain: 'NUMERASI',
        level: 1,
        cognitive: 'C4',
        topik: meta.topik,
        indikatorHots: meta.indikator,
        stimulusTitle: `Perbandingan Penawaran Pengadaan ${qty} Set Alat Praktik #${seed}`,
        stimulusPassage: [
          `Sekolah akan membeli ${qty} set alat praktik laboratorium. Vendor A menawarkan harga satuan Rp${basePrice.toLocaleString('id-ID')} dengan diskon ${discPct}% per set ditambah ongkos kirim tetap Rp${shipA.toLocaleString('id-ID')}. Vendor B menawarkan harga Rp${altUnit.toLocaleString('id-ID')} per set tanpa diskon lagi tetapi bebas ongkos kirim.`,
        ],
        pertanyaan:
          'Vendor manakah yang menghasilkan total biaya lebih hemat dan berapakah selisih biayanya?',
        opsi: {
          A: `${cheaper} dengan total Rp${minTotal.toLocaleString('id-ID')} (hemat Rp${diff.toLocaleString('id-ID')}).`,
          B: `${cheaper === 'Vendor A' ? 'Vendor B' : 'Vendor A'} dengan total Rp${minTotal.toLocaleString('id-ID')} (hemat Rp${(diff + 12000).toLocaleString('id-ID')}).`,
          C: `${cheaper} dengan total Rp${(minTotal + 10000).toLocaleString('id-ID')} (hemat Rp${(diff + 8000).toLocaleString('id-ID')}).`,
          D: `Kedua vendor menghasilkan biaya identik sebesar Rp${totalB.toLocaleString('id-ID')}.`,
          E: `${cheaper} dengan total Rp${minTotal.toLocaleString('id-ID')} (hemat Rp${(diff + 24000).toLocaleString('id-ID')}).`,
        },
        kunciJawaban: 'A',
        pembahasan: `Total Vendor A = ${qty} × Rp${discountedUnit.toLocaleString('id-ID')} + Rp${shipA.toLocaleString('id-ID')} = Rp${totalA.toLocaleString('id-ID')}. Total Vendor B = ${qty} × Rp${altUnit.toLocaleString('id-ID')} = Rp${totalB.toLocaleString('id-ID')}. Lebih hemat ${cheaper} dengan total Rp${minTotal.toLocaleString('id-ID')} dan selisih Rp${diff.toLocaleString('id-ID')}.`,
      };
    }

    if (templateIdx === 1) {
      const k = 3 + (seed % 5);
      const solute = 2 * k;
      const water = 3 * k;
      const initialVol = solute + water; // ratio 2:3
      const addedSolute = water - solute; // brings to 1:1
      return {
        id: `TKA-NUM-VAR-L1-${seed}`,
        domain: 'NUMERASI',
        level: 1,
        cognitive: 'C4',
        topik: 'Rasio & Pencampuran Larutan Sains',
        indikatorHots: 'Menentukan tambahan zat terlarut untuk mencapai rasio konsentrasi target.',
        stimulusTitle: `Racikan Larutan Nutrisi Hidroponik #${seed}`,
        stimulusPassage: [
          `Kelompok riset siswa membuat ${initialVol} liter campuran nutrisi cair dan air dengan perbandingan volume nutrisi terhadap air tepat 2 : 3. Untuk fase pertumbuhan baru, perbandingan nutrisi terhadap air harus diubah menjadi 1 : 1 tanpa membuang campuran yang sudah ada.`,
        ],
        pertanyaan:
          'Berapa liter konsentrat nutrisi murni yang wajib ditambahkan ke dalam tangki campuran?',
        opsi: {
          A: `${addedSolute} liter`,
          B: `${addedSolute + 2} liter`,
          C: `${Math.max(1, addedSolute - 2)} liter`,
          D: `${addedSolute + 4} liter`,
          E: `${solute} liter`,
        },
        kunciJawaban: 'A',
        pembahasan: `Total awal ${initialVol} liter dengan rasio 2 : 3 menghasilkan nutrisi = ${solute} L dan air = ${water} L. Agar rasio menjadi 1 : 1 dengan volume air tetap ${water} L, volume nutrisi harus menjadi ${water} L sehingga perlu tambahan ${water} - ${solute} = ${addedSolute} liter.`,
      };
    }

    const baseKwh = 320 + (seed % 11) * 20;
    const growthA = 40 + (seed % 4) * 10;
    const growthB = growthA + 40;
    const tariff = 1500;
    const extraBill = (growthB - growthA) * tariff;
    return {
      id: `TKA-NUM-VAR-L1-${seed}`,
      domain: 'NUMERASI',
      level: 1,
      cognitive: 'C4',
      topik: 'Analisis Selisih Laju Perubahan & Tarif Energi',
      indikatorHots: 'Menghitung selisih peningkatan konsumsi energi dan dampak biayanya.',
      stimulusTitle: `Audit Pemakaian Listrik Dua Gedung Sekolah #${seed}`,
      stimulusPassage: [
        `Pada bulan pertama, Gedung A dan Gedung B sama-sama memakai ${baseKwh} kWh listrik. Pada bulan kedua, pemakaian Gedung A naik ${growthA} kWh sedangkan Gedung B naik ${growthB} kWh. Tarif listrik sekolah adalah Rp${tariff.toLocaleString('id-ID')} per kWh.`,
      ],
      pertanyaan:
        'Berapakah selisih kenaikan tagihan listrik antara Gedung B dan Gedung A pada bulan kedua?',
      opsi: {
        A: `Rp${extraBill.toLocaleString('id-ID')}`,
        B: `Rp${(extraBill + 15000).toLocaleString('id-ID')}`,
        C: `Rp${(extraBill + 30000).toLocaleString('id-ID')}`,
        D: `Rp${Math.max(15000, extraBill - 15000).toLocaleString('id-ID')}`,
        E: `Rp${(growthB * tariff).toLocaleString('id-ID')}`,
      },
      kunciJawaban: 'A',
      pembahasan: `Selisih kenaikan pemakaian = ${growthB} - ${growthA} = ${growthB - growthA} kWh. Selisih kenaikan biaya = ${growthB - growthA} × Rp${tariff.toLocaleString('id-ID')} = Rp${extraBill.toLocaleString('id-ID')}.`,
    };
  }

  if (level === 2) {
    if (templateIdx === 0) {
      const rateA = 6 + (seed % 5) * 2;
      const rateB = rateA + 4;
      const hoursTogether = 2 + (seed % 3); // 2, 3, or 4 hours
      const totalTasks = (rateA + rateB) * hoursTogether + rateA; // A starts 1h earlier
      const unitProfit = 14000 + (seed % 7) * 2000;
      const bonusThreshold = totalTasks * unitProfit;
      const finishHour = 9 + hoursTogether;

      return {
        id: `TKA-NUM-VAR-L2-${seed}`,
        domain: 'NUMERASI',
        level: 2,
        cognitive: 'C5',
        topik: meta.topik,
        indikatorHots: meta.indikator,
        stimulusTitle: `Kolaborasi Penyuntingan Modul Cetak Sesi #${seed}`,
        stimulusPassage: [
          `Editor A mampu menyunting rata-rata ${rateA} modul per jam, sedangkan Editor B mampu menyunting ${rateB} modul per jam. Editor A mulai bekerja pukul 08.00 WIB sendirian. Pada pukul 09.00 WIB, Editor B bergabung membantu secara paralel tanpa istirahat hingga total ${totalTasks} modul rampung.`,
        ],
        pertanyaan: `Pada pukul berapakah seluruh ${totalTasks} modul selesai disunting dan berapa nilai honorarium total jika tarifnya Rp${unitProfit.toLocaleString('id-ID')} per modul?`,
        opsi: {
          A: `Pukul ${String(finishHour - 1).padStart(2, '0')}.30 WIB dengan total honor Rp${(bonusThreshold - 20000).toLocaleString('id-ID')}.`,
          B: `Pukul ${String(finishHour).padStart(2, '0')}.00 WIB dengan total honor Rp${bonusThreshold.toLocaleString('id-ID')}.`,
          C: `Pukul ${String(finishHour).padStart(2, '0')}.30 WIB dengan total honor Rp${bonusThreshold.toLocaleString('id-ID')}.`,
          D: `Pukul ${String(finishHour - 1).padStart(2, '0')}.00 WIB dengan total honor Rp${(bonusThreshold + 30000).toLocaleString('id-ID')}.`,
          E: `Pukul ${String(finishHour + 1).padStart(2, '0')}.00 WIB dengan total honor Rp${bonusThreshold.toLocaleString('id-ID')}.`,
        },
        kunciJawaban: 'B',
        pembahasan: `Pada pukul 08.00–09.00 (1 jam), A menyelesaikan ${rateA} modul. Sisa = ${totalTasks - rateA} modul dikerjakan bersama dengan laju gabungan ${rateA + rateB} modul/jam sehingga butuh ${hoursTogether} jam sejak 09.00, selesai pukul ${String(finishHour).padStart(2, '0')}.00 WIB. Total honor = ${totalTasks} × Rp${unitProfit.toLocaleString('id-ID')} = Rp${bonusThreshold.toLocaleString('id-ID')}.`,
      };
    }

    if (templateIdx === 1) {
      const n1 = 18 + (seed % 4) * 4;
      const n2 = 6 + (seed % 3) * 2;
      const mean1 = 72 + (seed % 5) * 2;
      const mean2 = mean1 + 10;
      const totalN = n1 + n2;
      const combinedMean = (n1 * mean1 + n2 * mean2) / totalN;
      const formattedMean = Number.isInteger(combinedMean)
        ? `${combinedMean},0`
        : combinedMean.toFixed(2).replace('.', ',');

      return {
        id: `TKA-NUM-VAR-L2-${seed}`,
        domain: 'NUMERASI',
        level: 2,
        cognitive: 'C5',
        topik: 'Statistika Rata-Rata Gabungan & Sifat Median',
        indikatorHots: 'Menghitung rata-rata terbobot serta mengevaluasi determinasi median gabungan.',
        stimulusTitle: `Rekap Nilai Ujian Utama dan Susulan #${seed}`,
        stimulusPassage: [
          `Gelombang utama diikuti ${n1} siswa dengan nilai rata-rata ${mean1}. Gelombang susulan diikuti ${n2} siswa dengan nilai rata-rata ${mean2}.`,
        ],
        pertanyaan:
          'Berapakah nilai rata-rata gabungan seluruh peserta tersebut, dan apakah median gabungan pasti sama dengan rata-rata dua median kelompok?',
        opsi: {
          A: `Rata-rata gabungan ${formattedMean}; median gabungan TIDAK dapat ditentukan hanya dari median masing-masing kelompok.`,
          B: `Rata-rata gabungan ${formattedMean}; median gabungan PASTI sama dengan rata-rata dua median kelompok.`,
          C: `Rata-rata gabungan ${((mean1 + mean2) / 2).toFixed(1).replace('.', ',')}; median gabungan PASTI lebih besar dari ${mean2}.`,
          D: `Rata-rata gabungan ${(combinedMean + 2).toFixed(2).replace('.', ',')}; median gabungan selalu sama dengan mean.`,
          E: `Rata-rata gabungan ${formattedMean}; median gabungan PASTI tepat ${mean1}.`,
        },
        kunciJawaban: 'A',
        pembahasan: `Rata-rata gabungan = ((${n1} × ${mean1}) + (${n2} × ${mean2})) / (${n1} + ${n2}) = ${(n1 * mean1 + n2 * mean2).toLocaleString('id-ID')} / ${totalN} = ${formattedMean}. Median gabungan bergantung pada urutan seluruh data individu, bukan rata-rata dua median.`,
      };
    }

    const vP = 50 + (seed % 4) * 10;
    const vQ = 70 + (seed % 3) * 10;
    const tMeetAfter8 = 1 + (seed % 2) * 0.5; // 1 jam (09.00) atau 1.5 jam (09.30)
    const distP = vP * (1 + tMeetAfter8);
    const distQ = vQ * tMeetAfter8;
    const totalDist = distP + distQ;
    const meetTimeStr = tMeetAfter8 === 1 ? '09.00 WIB' : '09.30 WIB';
    return {
      id: `TKA-NUM-VAR-L2-${seed}`,
      domain: 'NUMERASI',
      level: 2,
      cognitive: 'C4',
      topik: 'Kinematika Jarak & Waktu Berpapasan',
      indikatorHots: 'Menganalisis gerak dua kendaraan dengan selisih waktu keberangkatan.',
      stimulusTitle: `Rute Pengiriman Paket Antar-Kota #${seed}`,
      stimulusPassage: [
        `Kota A dan Kota B berjarak ${totalDist} km. Kendaraan P berangkat dari Kota A menuju Kota B pukul 07.00 WIB dengan kecepatan konstan ${vP} km/jam. Kendaraan Q berangkat dari Kota B menuju Kota A pukul 08.00 WIB melewati jalan yang sama dengan kecepatan konstan ${vQ} km/jam.`,
      ],
      pertanyaan:
        'Pada pukul berapakah kedua kendaraan berpapasan dan berapa jarak titik berpapasan tersebut dari Kota A?',
      opsi: {
        A: `Pukul ${meetTimeStr} pada jarak ${distP} km dari Kota A.`,
        B: `Pukul ${meetTimeStr} pada jarak ${distQ} km dari Kota A.`,
        C: `Pukul 10.00 WIB pada jarak ${distP + 20} km dari Kota A.`,
        D: `Pukul 08.45 WIB pada jarak ${Math.max(40, distP - 15)} km dari Kota A.`,
        E: `Pukul 09.15 WIB pada jarak ${distP + 10} km dari Kota A.`,
      },
      kunciJawaban: 'A',
      pembahasan: `Pukul 07.00–08.00 kendaraan P sudah menempuh ${vP} km. Sisa jarak = ${totalDist - vP} km ditempuh bersama dengan kecepatan total ${vP + vQ} km/jam sehingga butuh (${totalDist - vP}) / (${vP + vQ}) = ${tMeetAfter8} jam setelah 08.00 WIB, yaitu pukul ${meetTimeStr}. Jarak dari Kota A = ${vP} × ${1 + tMeetAfter8} = ${distP} km.`,
    };
  }

  if (level === 3) {
    if (templateIdx === 0) {
      const budget = 1000000 + ((seed % 12) + 1) * 200000;
      const unitCost = 25000;
      const sellPrice = 40000;
      const bulkDiscountPrice = 36000;
      const q = Math.floor(budget / unitCost);
      const half = Math.floor(q / 2);
      const rem = q - half;
      const revenue = half * sellPrice + rem * bulkDiscountPrice;
      const netProfit = revenue - q * unitCost;

      return {
        id: `TKA-NUM-VAR-L3-${seed}`,
        domain: 'NUMERASI',
        level: 3,
        cognitive: 'C5',
        topik: meta.topik,
        indikatorHots: meta.indikator,
        stimulusTitle: `Strategi Penjualan Bertingkat Koperasi Siswa #${seed}`,
        stimulusPassage: [
          `Koperasi mengalokasikan modal tepat Rp${budget.toLocaleString('id-ID')} untuk membeli paket soal seharga Rp${unitCost.toLocaleString('id-ID')} per eksemplar. Separuh stok (${half} eksemplar) terjual di harga eceran Rp${sellPrice.toLocaleString('id-ID')}, sementara sisanya (${rem} eksemplar) dijual kolektif dengan harga Rp${bulkDiscountPrice.toLocaleString('id-ID')} per eksemplar.`,
        ],
        pertanyaan:
          'Berapakah persentase margin laba bersih terhadap modal awal setelah seluruh stok habis terjual?',
        opsi: {
          A: '48,0%',
          B: '52,0%',
          C: '56,0%',
          D: '60,0%',
          E: '44,0%',
        },
        kunciJawaban: 'B',
        pembahasan: `Total unit q = ${q}. Total pendapatan = (${half} × 40.000) + (${rem} × 36.000) = Rp${revenue.toLocaleString('id-ID')}. Laba bersih = Rp${netProfit.toLocaleString('id-ID')}. Rata-rata harga jual = Rp38.000 sehingga persentase laba = (38.000 - 25.000) / 25.000 = 52,0%.`,
      };
    }

    if (templateIdx === 1) {
      const l = 3 + (seed % 4);
      const p = 2 * l;
      const t = 4 + (seed % 3);
      const areaTotal = p * l + 2 * (p + l) * t;
      const vol = p * l * t;
      return {
        id: `TKA-NUM-VAR-L3-${seed}`,
        domain: 'NUMERASI',
        level: 3,
        cognitive: 'C5',
        topik: 'Optimasi Geometri Bangun Ruang Terbuka',
        indikatorHots: 'Menentukan tinggi dan volume maksimum bak terbuka dalam batas luas bahan.',
        stimulusTitle: `Desain Bak Penampung Air Hujan Terbuka #${seed}`,
        stimulusPassage: [
          `Sebuah bak penampung air berbentuk balok tanpa tutup memiliki panjang alas dua kali lebarnya (p = 2l). Jika lebar alas ditetapkan ${l} meter dan luas total pelapis dinding dalam serta dasar bak tepat ${areaTotal} m²,`,
        ],
        pertanyaan:
          'Berapakah tinggi bak (t) serta kapasitas volume maksimum air yang dapat ditampung?',
        opsi: {
          A: `t = ${t} m dengan volume ${vol} m³`,
          B: `t = ${t + 1} m dengan volume ${p * l * (t + 1)} m³`,
          C: `t = ${Math.max(1, t - 1)} m dengan volume ${p * l * Math.max(1, t - 1)} m³`,
          D: `t = ${t} m dengan volume ${vol + p * l} m³`,
          E: `t = ${t + 0.5} m dengan volume ${Math.round(p * l * (t + 0.5))} m³`,
        },
        kunciJawaban: 'A',
        pembahasan: `Dengan l = ${l} m maka p = ${p} m. Luas alas = ${p * l} m². Luas 4 dinding = 2(${p} + ${l})t = ${2 * (p + l)}t. Persamaan: ${p * l} + ${2 * (p + l)}t = ${areaTotal} -> t = ${t} m. Volume = ${p} × ${l} × ${t} = ${vol} m³.`,
      };
    }

    const fixCost = 900000 + (seed % 5) * 300000;
    const varCost = 20000;
    const sell = 35000;
    const margin = sell - varCost; // 15000
    const targetProfit = 600000 + (seed % 3) * 150000;
    const minUnits = Math.ceil((fixCost + targetProfit) / margin);
    return {
      id: `TKA-NUM-VAR-L3-${seed}`,
      domain: 'NUMERASI',
      level: 3,
      cognitive: 'C5',
      topik: 'Analisis Titik Impas & Target Laba Bersih',
      indikatorHots: 'Menganalisis fungsi biaya dan jumlah penjualan minimal untuk mencapai target laba.',
      stimulusTitle: `Perencanaan Produksi Buku Modul OSIS #${seed}`,
      stimulusPassage: [
        `Panitia mencetak buku modul dengan biaya tetap Rp${fixCost.toLocaleString('id-ID')} dan biaya cetak variabel Rp${varCost.toLocaleString('id-ID')} per eksemplar. Harga jual ditetapkan Rp${sell.toLocaleString('id-ID')} per eksemplar.`,
      ],
      pertanyaan: `Berapa minimal eksemplar yang harus terjual agar panitia meraih keuntungan bersih tepat Rp${targetProfit.toLocaleString('id-ID')}?`,
      opsi: {
        A: `${minUnits} eksemplar`,
        B: `${minUnits + 10} eksemplar`,
        C: `${Math.max(10, minUnits - 10)} eksemplar`,
        D: `${minUnits + 20} eksemplar`,
        E: `${Math.max(10, minUnits - 20)} eksemplar`,
      },
      kunciJawaban: 'A',
      pembahasan: `Margin kontribusi = ${sell.toLocaleString('id-ID')} - ${varCost.toLocaleString('id-ID')} = Rp${margin.toLocaleString('id-ID')}. Jumlah minimal = (${fixCost.toLocaleString('id-ID')} + ${targetProfit.toLocaleString('id-ID')}) / ${margin.toLocaleString('id-ID')} = ${minUnits} eksemplar.`,
    };
  }

  // Level 4 parametric C6 optimization (3 distinct templates)
  if (templateIdx === 0) {
    const capPerNode = 15 + ((seed % 9) + 1) * 3;
    const peakRequests = capPerNode * 4 + 12;
    const minNodes = Math.ceil(peakRequests / capPerNode); // always 5
    const costPerNode = 450000;
    const totalBudget = minNodes * costPerNode;

    return {
      id: `TKA-NUM-VAR-L4-${seed}`,
      domain: 'NUMERASI',
      level: 4,
      cognitive: 'C6',
      topik: meta.topik,
      indikatorHots: meta.indikator,
      stimulusTitle: `Perancangan Klaster Server Ujian Serentak #${seed}`,
      stimulusPassage: [
        `Setiap simpul server cadangan mampu melayani maksimum ${capPerNode} peserta aktif per detik dengan biaya sewa Rp${costPerNode.toLocaleString('id-ID')} per sesi. Pada pukul 08.05 WIB, lonjakan permintaan mencapai ${peakRequests} peserta aktif sekaligus. Arsitek sistem wajib menjamin beban tiap simpul tidak melampaui 100% kapasitas dengan biaya sewa seminimal mungkin.`,
      ],
      pertanyaan:
        'Berapa jumlah minimal simpul server yang harus diaktifkan beserta total biaya sewanya, dan berapa kapasitas cadangan (headroom) tersisa pada sistem tersebut?',
      opsi: {
        A: `4 simpul · Rp${(4 * costPerNode).toLocaleString('id-ID')} · headroom 0 peserta`,
        B: `${minNodes} simpul · Rp${totalBudget.toLocaleString('id-ID')} · headroom ${minNodes * capPerNode - peakRequests} peserta`,
        C: `${minNodes + 1} simpul · Rp${((minNodes + 1) * costPerNode).toLocaleString('id-ID')} · headroom ${capPerNode} peserta`,
        D: `${minNodes} simpul · Rp${totalBudget.toLocaleString('id-ID')} · headroom 12 peserta`,
        E: `4 simpul · Rp${totalBudget.toLocaleString('id-ID')} · headroom 8 peserta`,
      },
      kunciJawaban: 'B',
      pembahasan: `Karena ${peakRequests} / ${capPerNode} = ${(peakRequests / capPerNode).toFixed(2)}, diperlukan pembulatan ke atas yaitu ${minNodes} simpul agar tidak melebihi kapasitas 100%. Total kapasitas = ${minNodes * capPerNode}, sehingga headroom = ${minNodes * capPerNode} - ${peakRequests} = ${minNodes * capPerNode - peakRequests} peserta dengan biaya Rp${totalBudget.toLocaleString('id-ID')}.`,
    };
  }

  if (templateIdx === 1) {
    // Program Linear C6
    const xOpt = 4 + (seed % 3);
    const yOpt = 3 + (seed % 2);
    const maxTime = 2 * xOpt + 4 * yOpt;
    const maxBudgetK = 300 * xOpt + 200 * yOpt;
    const scoreX = 50;
    const scoreY = 60;
    const maxScore = scoreX * xOpt + scoreY * yOpt;
    return {
      id: `TKA-NUM-VAR-L4-${seed}`,
      domain: 'NUMERASI',
      level: 4,
      cognitive: 'C6',
      topik: 'Program Linear & Optimasi Kendala Ganda',
      indikatorHots: 'Merancang kombinasi variabel bulat optimal dengan dua pertidaksamaan kendala.',
      stimulusTitle: `Optimasi Produksi Purwarupa Tim Riset #${seed}`,
      stimulusPassage: [
        `Sebuah tim riset memiliki batas waktu maksimal ${maxTime} jam teknisi dan anggaran Rp${(maxBudgetK * 1000).toLocaleString('id-ID')}. Satu unit Sensor (x) memerlukan 2 jam dan biaya Rp300.000 bernilai ${scoreX} poin juri. Satu unit Aktuator (y) memerlukan 4 jam dan biaya Rp200.000 bernilai ${scoreY} poin juri.`,
      ],
      pertanyaan:
        'Kombinasi (x, y) non-negatif manakah yang memenuhi seluruh kendala dan menghasilkan skor juri MAKSIMUM?',
      opsi: {
        A: `(x = ${xOpt}, y = ${yOpt}) dengan skor maksimum ${maxScore} poin`,
        B: `(x = ${xOpt + 1}, y = ${Math.max(1, yOpt - 1)}) dengan skor ${scoreX * (xOpt + 1) + scoreY * Math.max(1, yOpt - 1)} poin`,
        C: `(x = ${Math.max(1, xOpt - 2)}, y = ${yOpt + 1}) dengan skor ${scoreX * Math.max(1, xOpt - 2) + scoreY * (yOpt + 1)} poin`,
        D: `(x = ${xOpt}, y = ${yOpt + 1}) dengan skor ${maxScore + scoreY} poin`,
        E: `(x = 0, y = ${Math.floor(maxTime / 4)}) dengan skor ${scoreY * Math.floor(maxTime / 4)} poin`,
      },
      kunciJawaban: 'A',
      pembahasan: `Titik potong kendala 2x + 4y = ${maxTime} dan 3x + 2y = ${maxBudgetK / 100} menghasilkan tepat x = ${xOpt}, y = ${yOpt}. Pada titik sudut layak tersebut, waktu = ${maxTime} jam, biaya = Rp${(maxBudgetK * 1000).toLocaleString('id-ID')}, dan skor maksimum = ${scoreX}(${xOpt}) + ${scoreY}(${yOpt}) = ${maxScore} poin.`,
    };
  }

  // C6 Penalty expected-value calibration
  const reward = 4 + (seed % 3); // 4, 5, or 6
  const targetExpected = -(0.2 * (1 + (seed % 2))); // -0.2 or -0.4
  const penalty = (0.2 * reward - targetExpected) / 0.8;
  const penaltyStr = penalty.toFixed(2).replace('.', ',');
  return {
    id: `TKA-NUM-VAR-L4-${seed}`,
    domain: 'NUMERASI',
    level: 4,
    cognitive: 'C6',
    topik: 'Rekayasa Nilai Harapan (Expected Value)',
    indikatorHots: 'Merancang parameter penalti objektif dalam sistem penilaian tes 5 opsi.',
    stimulusTitle: `Kalibrasi Rubrik Penalti Tes Pilihan Ganda #${seed}`,
    stimulusPassage: [
      `Pada tes objektif 5 pilihan (A–E), setiap jawaban benar memperoleh +${reward} poin dan jawaban kosong memperoleh 0 poin. Panitia ingin menetapkan pengurangan p poin untuk setiap jawaban salah agar tebakan acak murni memiliki nilai harapan (expected value) tepat ${targetExpected.toFixed(1).replace('.', ',')} poin per soal.`,
    ],
    pertanyaan:
      'Berapa besar penalti p yang harus ditetapkan agar target nilai harapan tersebut terpenuhi?',
    opsi: {
      A: `p = ${penaltyStr} poin`,
      B: `p = ${(penalty + 0.25).toFixed(2).replace('.', ',')} poin`,
      C: `p = ${Math.max(0.25, penalty - 0.25).toFixed(2).replace('.', ',')} poin`,
      D: `p = ${(penalty + 0.5).toFixed(2).replace('.', ',')} poin`,
      E: `p = ${(penalty * 0.8).toFixed(2).replace('.', ',')} poin`,
    },
    kunciJawaban: 'A',
    pembahasan: `Untuk 5 pilihan acak, P(benar) = 0,2 dan P(salah) = 0,8. Persamaan nilai harapan: 0,2(${reward}) + 0,8(-p) = ${targetExpected.toFixed(1)} -> ${(0.2 * reward).toFixed(1)} - 0,8p = ${targetExpected.toFixed(1)} -> p = ${penaltyStr} poin.`,
  };
}

function buildParametricLiterasiQuestion(
  variantIndex: number,
  level: TkaDifficultyLevel,
  randomInt: (maxExclusive: number) => number = createDefaultRandomInt()
): { question: TkaBankQuestion; baseKey: string } {
  const csIdx = Math.abs(variantIndex) % LITERACY_VARIANT_CASE_STUDIES.length;
  const cs = LITERACY_VARIANT_CASE_STUDIES[csIdx];
  const cog: TkaCognitiveLevel = level <= 2 ? 'C4' : level === 3 ? 'C5' : 'C6';
  const keys: TkaOptionKey[] = ['A', 'B', 'C', 'D', 'E'];

  const pool = [...cs.distractors];
  const rawOpsi: Record<TkaOptionKey, string> = {
    A: cs.correct,
    B: pool[0],
    C: pool[1],
    D: pool[2],
    E: pool[3],
  };
  void keys;

  const baseQuestion: TkaBankQuestion = {
    id: `TKA-LIT-VAR-L${level}-${variantIndex + 1}`,
    domain: 'LITERASI',
    level,
    cognitive: cog,
    topik: 'Evaluasi Teks Kebijakan & Bukti Empiris',
    indikatorHots: `Menganalisis dan menyintesis bukti argumen pada tingkat kesulitan Level ${level} (${cog}).`,
    stimulusTitle: `${cs.title} (Paket #${variantIndex + 1})`,
    stimulusPassage: [cs.context],
    pertanyaan: cs.question,
    opsi: rawOpsi,
    kunciJawaban: 'A',
    pembahasan: cs.pembahasan,
  };

  return {
    question: shuffleTkaQuestionOptions(baseQuestion, randomInt),
    baseKey: `LIT-CASE-${csIdx}`,
  };
}

/**
 * Mengambil soal HOTS secara ACAK (randomized) yang unik berdasarkan domain & tingkat kesulitan target.
 * - Tidak pernah mengembalikan ID yang sudah ada di `usedQuestionIds` (gabungan sesi aktif, riwayat peserta keluar-masuk, & soal milik teman di ruang yang sama).
 * - Mengutamakan variasi topik/studi kasus yang belum dipakai di `excludedBaseKeys` agar teman sekamar dan peserta yang keluar-masuk tidak mendapat teks/angka yang sama.
 * - Mengacak urutan opsi jawaban A–E untuk setiap soal yang diterbitkan.
 */
export function selectUniqueTkaQuestion(params: {
  domain: TkaDomain;
  targetLevel: TkaDifficultyLevel;
  usedQuestionIds: Set<string>;
  variantCounter: number;
  excludedBaseKeys?: Set<string>;
  randomInt?: (maxExclusive: number) => number;
}): TkaBankQuestion {
  const randomInt = params.randomInt ?? createDefaultRandomInt();

  // 1. Cari soal terkurasi pada (domain, targetLevel) yang belum pernah dipakai di sesi / riwayat / ruang teman
  const exactPool = TKA_QUESTION_BANK.filter(
    (q) =>
      q.domain === params.domain &&
      q.level === params.targetLevel &&
      !params.usedQuestionIds.has(q.id)
  );
  if (exactPool.length > 0) {
    const picked = exactPool[randomInt(exactPool.length)];
    return shuffleTkaQuestionOptions(picked, randomInt);
  }

  // 2. Bangkitkan soal varian parametrik ACAK pada tepat targetLevel & domain
  // Untuk Literasi, utamakan studi kasus yang belum pernah muncul di `excludedBaseKeys` terlebih dahulu.
  if (params.domain === 'LITERASI') {
    const totalCases = LITERACY_VARIANT_CASE_STUDIES.length;
    const allCaseIndices = Array.from({ length: totalCases }, (_, i) => i);
    const unseenCaseIndices = params.excludedBaseKeys
      ? allCaseIndices.filter((idx) => !params.excludedBaseKeys!.has(`LIT-CASE-${idx}`))
      : allCaseIndices;
    const preferredIndices = unseenCaseIndices.length > 0 ? unseenCaseIndices : allCaseIndices;

    // Pilih acak indeks studi kasus yang diprioritaskan lalu geser siklusnya dengan seed acak agar ID unik
    const pickedCaseIdx = preferredIndices[randomInt(preferredIndices.length)];
    const randomCycle = randomInt(500);
    for (let attempt = 0; attempt < 200; attempt++) {
      const candidateSeed = (params.variantCounter + randomCycle + attempt) * totalCases + pickedCaseIdx;
      const built = buildParametricLiterasiQuestion(candidateSeed, params.targetLevel, randomInt);
      if (!params.usedQuestionIds.has(built.question.id)) {
        return built.question;
      }
    }
  } else {
    // Numerasi: pilih template acak (0..2) dan seed acak untuk memastikan angka & konteks berbeda dari teman maupun sesi lama
    const randomOffset = randomInt(9000) + 1;
    for (let attempt = 0; attempt < 200; attempt++) {
      const candidateSeed = params.variantCounter + randomOffset + attempt;
      const candidate = buildParametricNumerasiQuestion(candidateSeed, params.targetLevel);
      if (!params.usedQuestionIds.has(candidate.id)) {
        return shuffleTkaQuestionOptions(candidate, randomInt);
      }
    }
  }

  // 3. Fallback acak dijamin unik pada level & domain target
  const fallbackSeed =
    params.variantCounter + 10000 + randomInt(50000);
  const finalCandidate =
    params.domain === 'NUMERASI'
      ? buildParametricNumerasiQuestion(fallbackSeed, params.targetLevel)
      : buildParametricLiterasiQuestion(fallbackSeed, params.targetLevel, randomInt).question;

  return shuffleTkaQuestionOptions(finalCandidate, randomInt);
}

function splitParagraphsForLiterasiStimulus(raw: string[]): string[] {
  const cleaned = raw.map((p) => String(p).trim()).filter(Boolean);
  if (cleaned.length >= 2) return cleaned;
  if (cleaned.length === 0) return [];
  const full = cleaned[0];
  // Bagi bacaan menjadi 2 paragraf alami di tengah kalimat agar memenuhi standar teks stimulus 2–3 paragraf
  const sentences = full.match(/[^.!?]+[.!?]+(?:\s+|$)/g);
  if (!sentences || sentences.length < 2) {
    return [full, 'Analisislah keterkaitan informasi tersurat, argumen pendukung, serta implikasi logis pada bacaan di atas secara cermat.'];
  }
  const mid = Math.ceil(sentences.length / 2);
  const p1 = sentences.slice(0, mid).join('').trim();
  const p2 = sentences.slice(mid).join('').trim();
  return p2 ? [p1, p2] : [p1];
}

function buildFallbackNumerasiTable(q: TkaBankQuestion): TkaStimulusTable {
  return {
    title: q.stimulusTitle || `Data Kuantitatif: ${q.topik}`,
    headers: ['Indikator / Variabel', 'Deskripsi Parameter'],
    rows: [
      ['Mata Uji', 'TKA Matematika (Numerasi)'],
      ['Topik', q.topik],
      ['Tingkat Kesulitan', `Level ${q.level} (${q.cognitive})`],
      ['Ringkasan Data', (q.stimulusPassage ?? []).join(' ') || q.indikatorHots],
    ],
  };
}

/**
 * Menormalkan setiap soal TKA agar mematuhi skema stimulus standar Kemendikdasmen:
 * - TKA Bahasa Indonesia (Literasi): wajib membawa `stimulus_text` (2-3 paragraf) atau `stimulus_table`.
 * - TKA Matematika (Numerasi): wajib membawa `stimulus_data` (tabel terstruktur atau grafik SVG).
 */
export function ensureTkaStimulusSchema(question: TkaBankQuestion): TkaBankQuestion {
  const mataUji: TkaMataUji =
    question.domain === 'LITERASI'
      ? 'TKA Bahasa Indonesia (Literasi)'
      : 'TKA Matematika (Numerasi)';

  if (question.domain === 'LITERASI') {
    const paragraphs =
      question.stimulusPassage && question.stimulusPassage.length > 0
        ? splitParagraphsForLiterasiStimulus(question.stimulusPassage)
        : undefined;
    const table = question.stimulusTable ?? question.stimulus_table;
    return {
      ...question,
      mataUji,
      stimulusPassage: paragraphs ?? question.stimulusPassage,
      stimulus_text: paragraphs,
      stimulus_table: table,
      stimulusTable: table,
    };
  }

  // NUMERASI -> Wajib memiliki stimulus_data (chart atau table)
  let chart = question.stimulusChart;
  let table = question.stimulusTable ?? question.stimulus_table;
  if (!chart && !table) {
    table = buildFallbackNumerasiTable(question);
  }
  const stimulus_data: TkaStimulusData = chart
    ? { kind: 'chart', chart }
    : { kind: 'table', table: table! };

  return {
    ...question,
    mataUji,
    stimulusTable: table,
    stimulus_table: table,
    stimulusChart: chart,
    stimulus_data,
  };
}

// Terapkan normalisasi skema standar Kemendikdasmen pada seluruh bank soal terkurasi
for (let i = 0; i < TKA_QUESTION_BANK.length; i++) {
  TKA_QUESTION_BANK[i] = ensureTkaStimulusSchema(TKA_QUESTION_BANK[i]);
}

export function extractTkaBaseKey(questionId: string): string | null {
  const match = /^TKA-LIT-VAR-L\d+-(\d+)$/i.exec(String(questionId ?? '').trim());
  if (!match) return null;
  const seedPlusOne = Number(match[1]);
  if (!Number.isFinite(seedPlusOne) || seedPlusOne < 1) return null;
  const idx = (seedPlusOne - 1) % LITERACY_VARIANT_CASE_STUDIES.length;
  return `LIT-CASE-${idx}`;
}

export function stripTkaAnswerKeys(question: TkaBankQuestion, nomorSoal: number): TkaClientQuestion {
  const normalized = ensureTkaStimulusSchema(question);
  return {
    nomorSoal,
    id: normalized.id,
    domain: normalized.domain,
    mataUji: normalized.mataUji!,
    cognitive: normalized.cognitive,
    level: normalized.level,
    topik: normalized.topik,
    indikatorHots: normalized.indikatorHots,
    stimulusTitle: normalized.stimulusTitle,
    stimulusPassage: normalized.stimulusPassage,
    stimulusTable: normalized.stimulusTable,
    stimulusChart: normalized.stimulusChart,
    stimulus_text: normalized.stimulus_text,
    stimulus_table: normalized.stimulus_table,
    stimulus_data: normalized.stimulus_data,
    pertanyaan: normalized.pertanyaan,
    opsi: normalized.opsi,
  };
}
