import type { CpnsQuestion } from './types.ts';

export const TIU_QUESTIONS: CpnsQuestion[] = [
  {
    id: 'tiu-01',
    category: 'TIU',
    topic: 'Verbal · Analogi Hubungan Konsep (HOTS)',
    question:
      'Sebuah tim perumus kebijakan harus memahami hubungan padanan fungsi antara alat kendali mutu dan objek pelaksanaannya sebagaimana pasangan kata berikut: AKREDITASI : MUTU SEKOLAH = AUDIT FORENSIK : ...',
    options: [
      { key: 'A', text: 'Keabsahan Laporan Keuangan', score: 5 },
      { key: 'B', text: 'Gedung Perkantoran', score: 0 },
      { key: 'C', text: 'Kalkulator Kantor', score: 0 },
      { key: 'D', text: 'Jadwal Cuti Pegawai', score: 0 },
      { key: 'E', text: 'Meja Rapat Pimpinan', score: 0 },
    ],
    bestOption: 'A',
    explanation:
      'Akreditasi adalah proses evaluasi resmi untuk menilai serta menjamin mutu sekolah; secara sejajar, audit forensik adalah proses pemeriksaan mendalam untuk menilai dan membuktikan keabsahan laporan keuangan.',
  },
  {
    id: 'tiu-02',
    category: 'TIU',
    topic: 'Verbal · Silogisme Bersyarat (HOTS)',
    question:
      'Seluruh peserta seleksi CPNS yang lolos verifikasi administrasi berhak mengikuti ujian SKD berbasis CAT. Peserta yang mengikuti ujian SKD berbasis CAT diwajibkan membawa Kartu Ujian dan KTP asli. Sebagian pelamar formasi guru di Kabupaten Serdang Bedagai belum melengkapi unggahan transkrip nilai asli sehingga tidak lolos verifikasi administrasi. Berdasarkan premis-premis tersebut, simpulan logis yang pasti benar adalah...',
    options: [
      { key: 'A', text: 'Seluruh pelamar formasi guru di Kabupaten Serdang Bedagai tidak dapat mengikuti ujian SKD berbasis CAT', score: 0 },
      { key: 'B', text: 'Sebagian pelamar formasi guru di Kabupaten Serdang Bedagai tidak berhak mengikuti ujian SKD berbasis CAT', score: 5 },
      { key: 'C', text: 'Pelamar yang membawa Kartu Ujian dan KTP asli pasti diterima menjadi ASN', score: 0 },
      { key: 'D', text: 'Semua pelamar yang gagal verifikasi administrasi tetap diperbolehkan ikut ujian CAT asalkan membawa KTP asli', score: 0 },
      { key: 'E', text: 'Tidak ada satu pun pelamar formasi guru di Kabupaten Serdang Bedagai yang lolos verifikasi administrasi', score: 0 },
    ],
    bestOption: 'B',
    explanation:
      'Karena sebagian pelamar formasi guru di Serdang Bedagai tidak lolos verifikasi administrasi, maka kelompok "sebagian pelamar" tersebut tidak memenuhi syarat untuk berhak mengikuti ujian SKD berbasis CAT.',
  },
  {
    id: 'tiu-03',
    category: 'TIU',
    topic: 'Penalaran Analitis · Jadwal Pengawasan Kompleks (HOTS)',
    question:
      'Lima orang pengawas ruang CAT BKN—yaitu Andi, Budi, Citra, Dedi, dan Eka—ditugaskan menjaga Sesi 1 hingga Sesi 5 secara berurutan pada hari yang sama (satu pengawas tepat satu sesi). Ketentuan penjadwalan adalah sebagai berikut: (1) Citra harus bertugas tepat sebelum Eka; (2) Andi tidak boleh bertugas pada Sesi 1 maupun Sesi 5; (3) Dedi harus bertugas setelah Budi, dengan tepat satu pengawas di antara mereka berdua; (4) Budi bertugas lebih awal daripada Citra. Urutan pengawas dari Sesi 1 sampai Sesi 5 yang memenuhi seluruh ketentuan adalah...',
    options: [
      { key: 'A', text: 'Budi – Citra – Dedi – Eka – Andi', score: 0 },
      { key: 'B', text: 'Budi – Andi – Dedi – Citra – Eka', score: 5 },
      { key: 'C', text: 'Andi – Budi – Citra – Dedi – Eka', score: 0 },
      { key: 'D', text: 'Citra – Eka – Budi – Andi – Dedi', score: 0 },
      { key: 'E', text: 'Budi – Dedi – Andi – Citra – Eka', score: 0 },
    ],
    bestOption: 'B',
    explanation:
      'Uji opsi B (Budi, Andi, Dedi, Citra, Eka): (1) Citra (4) tepat sebelum Eka (5) [Benar]; (2) Andi di Sesi 2 (bukan 1 atau 5) [Benar]; (3) Dedi (3) setelah Budi (1) dengan tepat satu orang (Andi) di antara mereka [Benar]; (4) Budi (1) lebih awal dari Citra (4) [Benar]. Opsi lain melanggar minimal satu syarat.',
  },
  {
    id: 'tiu-04',
    category: 'TIU',
    topic: 'Numerik · Soal Cerita Produktivitas Gabungan (HOTS)',
    question:
      'Sebuah percetakan daerah mendapat pesanan mendesak 1.800 buku kurikulum sekolah. Mesin cetak tipe X seorang diri mampu mencetak seluruh pesanan itu dalam waktu 12 hari, sedangkan mesin cetak tipe Y seorang diri mampu menyelesaikannya dalam waktu 15 hari. Jika mesin X dan mesin Y dijalankan bersamaan selama 4 hari pertama lalu mesin Y mengalami gangguan sehingga mulai hari ke-5 hanya mesin X dibantu mesin cadangan tipe Z (berkecepatan 210 buku per hari), berapakah total waktu sejak awal hingga seluruh 1.800 buku selesai dicetak?',
    options: [
      { key: 'A', text: '5,0 hari', score: 0 },
      { key: 'B', text: '5,5 hari', score: 0 },
      { key: 'C', text: '6,0 hari', score: 5 },
      { key: 'D', text: '6,5 hari', score: 0 },
      { key: 'E', text: '7,0 hari', score: 0 },
    ],
    bestOption: 'C',
    explanation:
      'Kecepatan X = 1.800 / 12 = 150 buku/hari. Kecepatan Y = 1.800 / 15 = 120 buku/hari. Selama 4 hari pertama, X + Y mencetak = 4 × (150 + 120) = 1.080 buku. Sisa buku = 1.800 - 1.080 = 720 buku. Mulai hari ke-5, kecepatan X + Z = 150 + 210 = 360 buku/hari, sehingga sisa diselesaikan dalam 720 / 360 = 2 hari. Total waktu = 4 + 2 = 6,0 hari.',
  },
  {
    id: 'tiu-05',
    category: 'TIU',
    topic: 'Numerik · Aritmetika Sosial & Efisiensi Anggaran (HOTS)',
    question:
      'Dalam perencanaan pengadaan perangkat tablet asesmen di sebuah dinas pendidikan, harga katalog awal satu unit tablet adalah Rp 2.500.000. Karena membeli sebanyak 40 unit secara langsung, penyedia memberikan diskon bertingkat sebesar 20% + 10% dari harga katalog, namun transaksi pengadaan tersebut dikenakan PPN sebesar 11% dari harga setelah diskon. Berapakah total anggaran neto yang harus dibayarkan dinas untuk 40 unit tablet tersebut?',
    options: [
      { key: 'A', text: 'Rp 77.700.000', score: 0 },
      { key: 'B', text: 'Rp 79.920.000', score: 5 },
      { key: 'C', text: 'Rp 81.000.000', score: 0 },
      { key: 'D', text: 'Rp 84.360.000', score: 0 },
      { key: 'E', text: 'Rp 88.800.000', score: 0 },
    ],
    bestOption: 'B',
    explanation:
      'Harga awal 40 unit = 40 × Rp 2.500.000 = Rp 100.000.000. Diskon pertama 20% = Rp 80.000.000. Diskon kedua 10% dari Rp 80.000.000 = Rp 72.000.000. Ditambah PPN 11% × Rp 72.000.000 = Rp 7.920.000, sehingga total anggaran neto = Rp 72.000.000 + Rp 7.920.000 = Rp 79.920.000.',
  },
  {
    id: 'tiu-06',
    category: 'TIU',
    topic: 'Figural · Deret Rotasi & Pergeseran Pola (SVG)',
    question:
      'Perhatikan urutan transformasi 3 gambar bangun datar berikut secara cermat, kemudian tentukan gambar ke-4 yang paling tepat melanjutkan pola rotasi dan perubahan isian bangun tersebut.',
    figural: {
      mode: 'sequence',
      caption: 'Deret Figural 1 → 2 → 3 → ?',
      panels: [
        { label: '1', glyphs: [{ shape: 'triangle', fill: 'outline', rotation: 0 }, { shape: 'dot', cx: 50, cy: 52 }] },
        { label: '2', glyphs: [{ shape: 'triangle', fill: 'striped', rotation: 90 }, { shape: 'dot', cx: 48, cy: 50 }] },
        { label: '3', glyphs: [{ shape: 'triangle', fill: 'solid', rotation: 180 }, { shape: 'dot', cx: 50, cy: 48 }] },
        { label: '4', glyphs: [], borderDashed: true, isTargetSlot: true },
      ],
      optionPanels: {
        A: [{ shape: 'triangle', fill: 'outline', rotation: 270 }],
        B: [{ shape: 'triangle', fill: 'striped', rotation: 270 }],
        C: [{ shape: 'triangle', fill: 'outline', rotation: 180 }],
        D: [{ shape: 'square', fill: 'outline', rotation: 270 }],
        E: [{ shape: 'triangle', fill: 'solid', rotation: 270 }],
      },
    },
    options: [
      { key: 'A', text: 'Segitiga berongga (outline) mengarah ke kiri (rotasi 270° searah jarum jam)', score: 5 },
      { key: 'B', text: 'Segitiga bergaris arsir mengarah ke kiri (rotasi 270°)', score: 0 },
      { key: 'C', text: 'Segitiga berongga mengarah ke bawah (rotasi 180°)', score: 0 },
      { key: 'D', text: 'Persegi berongga rotasi 270°', score: 0 },
      { key: 'E', text: 'Segitiga hitam pekat mengarah ke kiri (rotasi 270°)', score: 0 },
    ],
    bestOption: 'A',
    explanation:
      'Pola rotasi segitiga berputar 90° searah jarum jam setiap langkah: 0° (atas) → 90° (kanan) → 180° (bawah) → 270° (kiri). Sementara pola isiannya bersiklus 3 tahap: outline (1) → arsir (2) → solid (3) → kembali outline (4). Jadi gambar ke-4 adalah segitiga outline menghadap kiri (270°).',
  },
  {
    id: 'tiu-07',
    category: 'TIU',
    topic: 'Figural · Analogi Pasangan Bangun (SVG)',
    question:
      'Amati hubungan perubahan bentuk, jumlah sisi, dan isian pada pasangan gambar pertama, lalu terapkan hukum transformasi yang identik pada pasangan kedua untuk mengisi kotak bertanda tanya.',
    figural: {
      mode: 'analogy',
      caption: 'Analogi Figural: [1] → [2]  ::  [3] → [?]',
      panels: [
        { label: '1', glyphs: [{ shape: 'triangle', fill: 'outline', scale: 1 }] },
        { label: '2', glyphs: [{ shape: 'square', fill: 'solid', scale: 0.95 }] },
        { label: '3', glyphs: [{ shape: 'pentagon', fill: 'outline', scale: 1 }] },
        { label: '?', glyphs: [], borderDashed: true, isTargetSlot: true },
      ],
      optionPanels: {
        A: [{ shape: 'triangle', fill: 'solid', scale: 1 }],
        B: [{ shape: 'hexagon', fill: 'outline', scale: 1 }],
        C: [{ shape: 'hexagon', fill: 'solid', scale: 1 }],
        D: [{ shape: 'circle', fill: 'solid', scale: 1 }],
        E: [{ shape: 'pentagon', fill: 'striped', scale: 1 }],
      },
    },
    options: [
      { key: 'A', text: 'Segitiga hitam pekat (solid)', score: 0 },
      { key: 'B', text: 'Segi enam (heksagon) garis tepi berongga (outline)', score: 0 },
      { key: 'C', text: 'Segi enam (heksagon) hitam pekat (solid)', score: 5 },
      { key: 'D', text: 'Lingkaran hitam pekat (solid)', score: 0 },
      { key: 'E', text: 'Segi lima (pentagon) bergaris arsir', score: 0 },
    ],
    bestOption: 'C',
    explanation:
      'Dari [1] ke [2]: jumlah sisi poligon bertambah 1 (segitiga 3 sisi → persegi 4 sisi) DAN pola isian berubah dari outline (berongga) menjadi solid (pekat). Menerapkan pola yang sama dari [3] (pentagon 5 sisi, outline): hasilnya adalah heksagon (6 sisi) berwarna hitam pekat (solid).',
  },
  {
    id: 'tiu-08',
    category: 'TIU',
    topic: 'Figural · Matriks 3×3 Penalaran Spasial (SVG)',
    question:
      'Perhatikan pola baris dan kolom pada matriks figural 3×3 berikut. Setiap baris mengandung tepat tiga jenis bangun dasar dan tiga jenis pola isian yang tidak berulang. Tentukan simbol yang tepat untuk melengkapi sel kanan bawah.',
    figural: {
      mode: 'matrix3x3',
      caption: 'Matriks Figural 3 × 3',
      panels: [
        { glyphs: [{ shape: 'circle', fill: 'outline' }] },
        { glyphs: [{ shape: 'square', fill: 'striped' }] },
        { glyphs: [{ shape: 'diamond', fill: 'solid' }] },
        { glyphs: [{ shape: 'diamond', fill: 'striped' }] },
        { glyphs: [{ shape: 'circle', fill: 'solid' }] },
        { glyphs: [{ shape: 'square', fill: 'outline' }] },
        { glyphs: [{ shape: 'square', fill: 'solid' }] },
        { glyphs: [{ shape: 'diamond', fill: 'outline' }] },
        { glyphs: [], borderDashed: true, isTargetSlot: true },
      ],
      optionPanels: {
        A: [{ shape: 'circle', fill: 'outline' }],
        B: [{ shape: 'circle', fill: 'striped' }],
        C: [{ shape: 'diamond', fill: 'striped' }],
        D: [{ shape: 'square', fill: 'striped' }],
        E: [{ shape: 'circle', fill: 'solid' }],
      },
    },
    options: [
      { key: 'A', text: 'Lingkaran berongga (outline)', score: 0 },
      { key: 'B', text: 'Lingkaran bergaris arsir (striped)', score: 5 },
      { key: 'C', text: 'Belah ketupat bergaris arsir', score: 0 },
      { key: 'D', text: 'Persegi bergaris arsir', score: 0 },
      { key: 'E', text: 'Lingkaran hitam pekat (solid)', score: 0 },
    ],
    bestOption: 'B',
    explanation:
      'Pada baris ke-3 sudah terdapat Persegi (solid) dan Belah Ketupat (outline). Satu-satunya bangun yang belum muncul di baris ke-3 adalah Lingkaran, dan satu-satunya pola isian yang belum muncul adalah Bergaris Arsir (striped). Pola ini juga konsisten secara vertikal pada kolom ke-3 (belum ada lingkaran dan belum ada arsir).',
  },
  {
    id: 'tiu-09',
    category: 'TIU',
    topic: 'Figural · Ketidaksamaan Bangun (Odd One Out SVG)',
    question:
      'Amati lima simbol geometris pada panel berikut. Empat di antaranya mengikuti aturan jumlah sisi dan arah panah yang konsisten, sedangkan satu gambar menyimpang. Gambar manakah yang berbeda?',
    figural: {
      mode: 'odd_one_out',
      caption: 'Temukan 1 gambar yang tidak mengikuti aturan kelompok',
      panels: [
        { label: 'A', glyphs: [{ shape: 'triangle', fill: 'outline' }, { shape: 'arrow', scale: 0.45, rotation: 0 }] },
        { label: 'B', glyphs: [{ shape: 'square', fill: 'outline' }, { shape: 'arrow', scale: 0.45, rotation: 0 }] },
        { label: 'C', glyphs: [{ shape: 'pentagon', fill: 'outline' }, { shape: 'arrow', scale: 0.45, rotation: 0 }] },
        { label: 'D', glyphs: [{ shape: 'hexagon', fill: 'outline' }, { shape: 'arrow', scale: 0.45, rotation: 180 }] },
        { label: 'E', glyphs: [{ shape: 'diamond', fill: 'outline' }, { shape: 'arrow', scale: 0.45, rotation: 0 }] },
      ],
    },
    options: [
      { key: 'A', text: 'Gambar A (Segitiga dengan panah ke atas)', score: 0 },
      { key: 'B', text: 'Gambar B (Persegi dengan panah ke atas)', score: 0 },
      { key: 'C', text: 'Gambar C (Pentagon dengan panah ke atas)', score: 0 },
      { key: 'D', text: 'Gambar D (Heksagon dengan panah ke bawah)', score: 5 },
      { key: 'E', text: 'Gambar E (Belah ketupat dengan panah ke atas)', score: 0 },
    ],
    bestOption: 'D',
    explanation:
      'Semua gambar terdiri atas poligon tertutup berongga dengan anak panah di dalamnya. Gambar A, B, C, dan E memiliki arah panah menghadap ke atas (0°), sedangkan hanya Gambar D yang anak panahnya berbalik arah ke bawah (180°).',
  },
  {
    id: 'tiu-10',
    category: 'TIU',
    topic: 'Figural · Kombinasi Elemen & Rotasi Simetris (SVG)',
    question:
      'Tentukan gambar ke-4 yang melanjutkan pergeseran posisi titik hitam dan perubahan jumlah bangun bintang pada deret berikut.',
    figural: {
      mode: 'sequence',
      caption: 'Deret Pergeseran Bintang & Titik: 1 → 2 → 3 → ?',
      panels: [
        { label: '1', glyphs: [{ shape: 'star', fill: 'outline', cx: 50, cy: 50, scale: 0.85 }, { shape: 'dot', cx: 22, cy: 22 }] },
        { label: '2', glyphs: [{ shape: 'star', fill: 'outline', cx: 50, cy: 50, scale: 0.85 }, { shape: 'dot', cx: 78, cy: 22 }] },
        { label: '3', glyphs: [{ shape: 'star', fill: 'outline', cx: 50, cy: 50, scale: 0.85 }, { shape: 'dot', cx: 78, cy: 78 }] },
        { label: '4', glyphs: [], borderDashed: true, isTargetSlot: true },
      ],
      optionPanels: {
        A: [{ shape: 'star', fill: 'outline', cx: 50, cy: 50, scale: 0.85 }, { shape: 'dot', cx: 22, cy: 78 }],
        B: [{ shape: 'star', fill: 'outline', cx: 50, cy: 50, scale: 0.85 }, { shape: 'dot', cx: 22, cy: 22 }],
        C: [{ shape: 'star', fill: 'solid', cx: 50, cy: 50, scale: 0.85 }, { shape: 'dot', cx: 78, cy: 78 }],
        D: [{ shape: 'cross', fill: 'outline', cx: 50, cy: 50, scale: 0.9 }, { shape: 'dot', cx: 22, cy: 78 }],
        E: [{ shape: 'star', fill: 'outline', cx: 50, cy: 50, scale: 0.85 }, { shape: 'dot', cx: 50, cy: 78 }],
      },
    },
    options: [
      { key: 'A', text: 'Bintang berongga di tengah dengan titik berada di sudut kiri bawah', score: 5 },
      { key: 'B', text: 'Bintang berongga di tengah dengan titik berada di sudut kiri atas', score: 0 },
      { key: 'C', text: 'Bintang pekat di tengah dengan titik di sudut kanan bawah', score: 0 },
      { key: 'D', text: 'Tanda silang dengan titik di sudut kiri bawah', score: 0 },
      { key: 'E', text: 'Bintang berongga dengan titik di tengah bawah', score: 0 },
    ],
    bestOption: 'A',
    explanation:
      'Bintang berongga di pusat tetap tidak berubah, sedangkan titik hitam bergerak mengelilingi sudut searah jarum jam: kiri atas (1) → kanan atas (2) → kanan bawah (3) → kiri bawah (4).',
  },
  {
    id: 'tiu-11',
    category: 'TIU',
    topic: 'Numerik · Deret Angka Bertingkat',
    question: 'Tentukan bilangan selanjutnya pada deret: 4, 7, 13, 25, 49, ...',
    options: [
      { key: 'A', text: '85', score: 0 },
      { key: 'B', text: '93', score: 0 },
      { key: 'C', text: '97', score: 5 },
      { key: 'D', text: '99', score: 0 },
      { key: 'E', text: '101', score: 0 },
    ],
    bestOption: 'C',
    explanation:
      'Selisih antarbilangan membentuk barisan geometri ×2: +3, +6, +12, +24, sehingga selisih berikutnya adalah +48. Nilai selanjutnya = 49 + 48 = 97 (atau rumus 2n - 1: 2(49) - 1 = 97).',
  },
  {
    id: 'tiu-12',
    category: 'TIU',
    topic: 'Numerik · Perbandingan Kuantitatif',
    question:
      'Diketahui x = 3/4 dari 240 dan y = 45% dari 400. Hubungan yang paling tepat antara x dan y adalah...',
    options: [
      { key: 'A', text: 'x > y', score: 0 },
      { key: 'B', text: 'x < y', score: 0 },
      { key: 'C', text: 'x = y', score: 5 },
      { key: 'D', text: '2x = y', score: 0 },
      { key: 'E', text: 'Hubungan x dan y tidak dapat ditentukan', score: 0 },
    ],
    bestOption: 'C',
    explanation:
      'x = (3/4) × 240 = 180. y = (45/100) × 400 = 180. Dengan demikian x = y.',
  },
  {
    id: 'tiu-13',
    category: 'TIU',
    topic: 'Numerik · Kecepatan, Jarak & Waktu Susul',
    question:
      'Sebuah mobil dinas pengantar berkas ujian berangkat dari Medan pukul 07.00 WIB menuju Tebing Tinggi dengan kecepatan rata-rata 60 km/jam. Pukul 07.30 WIB, kurir kedua menyusul dari rute yang sama dengan kecepatan rata-rata 75 km/jam. Pada pukul berapakah kurir kedua tepat menyusul mobil pertama?',
    options: [
      { key: 'A', text: '09.00 WIB', score: 0 },
      { key: 'B', text: '09.30 WIB', score: 5 },
      { key: 'C', text: '10.00 WIB', score: 0 },
      { key: 'D', text: '10.30 WIB', score: 0 },
      { key: 'E', text: '11.00 WIB', score: 0 },
    ],
    bestOption: 'B',
    explanation:
      'Selisih waktu = 0,5 jam → jarak awal mobil pertama saat 07.30 = 0,5 × 60 = 30 km. Waktu susul = Jarak / Selisih kecepatan = 30 / (75 - 60) = 30 / 15 = 2 jam. Jadi kurir kedua menyusul pukul 07.30 + 2 jam = 09.30 WIB.',
  },
  {
    id: 'tiu-14',
    category: 'TIU',
    topic: 'Numerik · Persentase Campuran & Rasio (HOTS)',
    question:
      'Sebanyak 40 peserta pelatihan berasal dari jenjang SD dan SMP dengan perbandingan jumlah peserta SD terhadap SMP adalah 3 : 2. Pada evaluasi akhir, 75% peserta SD lulus dengan predikat sangat baik, sedangkan 62,5% peserta SMP memperoleh predikat sangat baik. Berapa persenkah total seluruh peserta pelatihan yang meraih predikat sangat baik?',
    options: [
      { key: 'A', text: '68%', score: 0 },
      { key: 'B', text: '70%', score: 5 },
      { key: 'C', text: '72%', score: 0 },
      { key: 'D', text: '74%', score: 0 },
      { key: 'E', text: '75%', score: 0 },
    ],
    bestOption: 'B',
    explanation:
      'Peserta SD = (3/5) × 40 = 24 orang; sangat baik = 75% × 24 = 18 orang. Peserta SMP = (2/5) × 40 = 16 orang; sangat baik = 62,5% × 16 = (5/8) × 16 = 10 orang. Total sangat baik = 18 + 10 = 28 orang dari 40 peserta = (28/40) × 100% = 70%.',
  },
  {
    id: 'tiu-15',
    category: 'TIU',
    topic: 'Verbal · Analogi Profesi & Produk',
    question: 'KARTU UJIAN : PESERTA = ... : ...',
    options: [
      { key: 'A', text: 'Surat Tugas : Kurir', score: 5 },
      { key: 'B', text: 'Meja : Kursi', score: 0 },
      { key: 'C', text: 'Pensil : Penghapus', score: 0 },
      { key: 'D', text: 'Hujan : Payung', score: 0 },
      { key: 'E', text: 'Kertas : Tinta', score: 0 },
    ],
    bestOption: 'A',
    explanation:
      'Kartu ujian adalah dokumen legalitas/otorisasi identitas yang harus dibawa peserta agar berhak mengikuti kegiatan; surat tugas adalah dokumen otorisasi resmi yang dibawa kurir dalam menjalankan tugas.',
  },
  {
    id: 'tiu-16',
    category: 'TIU',
    topic: 'Verbal · Ingkaran Pernyataan Berkuantor',
    question:
      'Negasi (ingkaran) yang paling tepat dari pernyataan: "Semua kepala sekolah telah menginput jadwal pengajaran dan sebagian guru telah mengunggah modul ajar" adalah...',
    options: [
      { key: 'A', text: 'Tidak ada kepala sekolah yang menginput jadwal pengajaran dan semua guru tidak mengunggah modul ajar', score: 0 },
      { key: 'B', text: 'Ada kepala sekolah yang belum menginput jadwal pengajaran atau tidak ada guru yang mengunggah modul ajar', score: 5 },
      { key: 'C', text: 'Semua kepala sekolah belum menginput jadwal pengajaran atau semua guru telah mengunggah modul ajar', score: 0 },
      { key: 'D', text: 'Ada kepala sekolah yang belum menginput jadwal pengajaran dan semua guru sudah mengunggah modul ajar', score: 0 },
      { key: 'E', text: 'Tidak semua kepala sekolah menginput jadwal pengajaran dan seluruh guru belum mengunggah modul', score: 0 },
    ],
    bestOption: 'B',
    explanation:
      'Hukum De Morgan: ~(p ∧ q) ≡ ~p ∨ ~q. Ingkaran dari "Semua A..." adalah "Ada A yang tidak...", dan ingkaran dari "Sebagian B..." adalah "Tidak ada B..." / "Semua B tidak...". Penghubung "dan" berubah menjadi "atau".',
  },
  {
    id: 'tiu-17',
    category: 'TIU',
    topic: 'Numerik · Deret Pecahan & Desimal',
    question:
      'Tentukan nilai yang paling tepat untuk melengkapi barisan berikut: 0,25 ; 0,5 ; 1 ; 1,75 ; 2,75 ; ...',
    options: [
      { key: 'A', text: '3,75', score: 0 },
      { key: 'B', text: '4,00', score: 5 },
      { key: 'C', text: '4,25', score: 0 },
      { key: 'D', text: '4,50', score: 0 },
      { key: 'E', text: '4,75', score: 0 },
    ],
    bestOption: 'B',
    explanation:
      'Pola pertambahan antarsuku naik +0,25 setiap langkah: +0,25; +0,50; +0,75; +1,00; maka berikutnya +1,25 → 2,75 + 1,25 = 4,00.',
  },
  {
    id: 'tiu-18',
    category: 'TIU',
    topic: 'Numerik · Berhitung Cepat Aljabar',
    question: 'Hasil dari 225² - 175² dibagi 800 adalah...',
    options: [
      { key: 'A', text: '20', score: 0 },
      { key: 'B', text: '25', score: 5 },
      { key: 'C', text: '30', score: 0 },
      { key: 'D', text: '40', score: 0 },
      { key: 'E', text: '50', score: 0 },
    ],
    bestOption: 'B',
    explanation:
      'Gunakan identitas selisih kuadrat a² - b² = (a + b)(a - b). (225 + 175)(225 - 175) = 400 × 50 = 20.000. Lalu 20.000 / 800 = 25.',
  },
  {
    id: 'tiu-19',
    category: 'TIU',
    topic: 'Penalaran Analitis · Posisi Duduk Meja Bundar',
    question:
      'Enam orang peserta rapat—P, Q, R, S, T, dan U—duduk mengelilingi meja bundar dengan jarak sama dan semua menghadap ke pusat meja. Diketahui: (1) P duduk tepat berhadapan dengan S; (2) Q duduk tepat di sebelah kanan P; (3) T duduk tepat di sebelah kiri S; dan (4) R tidak duduk bersebelahan dengan S. Siapakah yang duduk tepat di sebelah kiri P?',
    options: [
      { key: 'A', text: 'Q', score: 0 },
      { key: 'B', text: 'R', score: 5 },
      { key: 'C', text: 'S', score: 0 },
      { key: 'D', text: 'U', score: 0 },
      { key: 'E', text: 'T', score: 0 },
    ],
    bestOption: 'B',
    explanation:
      'Jika posisi kursi diberi nomor 1 sampai 6 searah jarum jam dan semua menghadap ke pusat meja: tempatkan P di kursi 1, maka S di kursi 4 (berhadapan). Menghadap ke pusat dari kursi 1, sebelah kanan P adalah kursi 6 (Q) dan sebelah kiri P adalah kursi 2. Menghadap ke pusat dari kursi 4, sebelah kiri S adalah kursi 5 (T). Dua kursi yang tersisa adalah kursi 2 dan kursi 3. Karena R tidak bersebelahan dengan S (kursi 4), maka R tidak boleh di kursi 3, sehingga R wajib menempati kursi 2 (tepat di sebelah kiri P), dan U menempati kursi 3.',
  },
  {
    id: 'tiu-20',
    category: 'TIU',
    topic: 'Numerik · Perbandingan Senilai & Berbalik Nilai (HOTS)',
    question:
      'Untuk menyelesaikan pendataan aset sekolah di suatu kecamatan dalam 18 hari, diperlukan 12 orang tenaga enumerator dengan jam kerja sama. Setelah bekerja selama 6 hari, 4 orang enumerator harus dipindahtugaskan ke kecamatan lain karena kebutuhan mendesak. Berapa hari tambahan waktu yang dibutuhkan oleh sisa enumerator agar seluruh pendataan selesai tepat tuntas?',
    options: [
      { key: 'A', text: '4 hari', score: 0 },
      { key: 'B', text: '6 hari', score: 5 },
      { key: 'C', text: '8 hari', score: 0 },
      { key: 'D', text: '12 hari', score: 0 },
      { key: 'E', text: '18 hari', score: 0 },
    ],
    bestOption: 'B',
    explanation:
      'Total beban kerja = 18 × 12 = 216 orang-hari. Setelah 6 hari bekerja dengan 12 orang, pekerjaan selesai = 6 × 12 = 72 orang-hari. Sisa pekerjaan = 216 - 72 = 144 orang-hari (setara 12 orang × 12 hari). Sisa pekerja = 12 - 4 = 8 orang, sehingga sisa hari = 144 / 8 = 18 hari. Karena sisa rencana awal 12 hari, tambahan waktu yang dibutuhkan = 18 - 12 = 6 hari.',
  },
  {
    id: 'tiu-21',
    category: 'TIU',
    topic: 'Verbal · Hubungan Kata (Sinonim Kontekstual)',
    question:
      'Dalam naskah evaluasi kurikulum tercantum kalimat: "Kepala sekolah melakukan diseminasi praktik baik asesmen formatif kepada seluruh gugus." Makna paling tepat dari kata "diseminasi" adalah...',
    options: [
      { key: 'A', text: 'Penyebarluasan inovasi atau gagasan secara terencana kepada khalayak sasaran', score: 5 },
      { key: 'B', text: 'Penghapusan arsip lama yang sudah tidak terpakai lagi', score: 0 },
      { key: 'C', text: 'Pengurangan jam pelajaran wajib pada akhir semester', score: 0 },
      { key: 'D', text: 'Pemisahan kelas unggulan dari kelas reguler', score: 0 },
      { key: 'E', text: 'Penundaan pelaporan hasil belajar ke dinas terkait', score: 0 },
    ],
    bestOption: 'A',
    explanation:
      'Menurut KBBI, diseminasi adalah penyebarluasan ide, gagasan, pengetahuan, atau inovasi secara terstruktur kepada kelompok sasaran atau masyarakat.',
  },
  {
    id: 'tiu-22',
    category: 'TIU',
    topic: 'Numerik · Statistika Rata-Rata Gabungan',
    question:
      'Nilai rata-rata ujian 20 siswa kelas A adalah 78. Ketika nilai 5 siswa susulan digabungkan, rata-rata kelas menjadi 80. Berapakah nilai rata-rata dari 5 siswa susulan tersebut?',
    options: [
      { key: 'A', text: '84', score: 0 },
      { key: 'B', text: '86', score: 0 },
      { key: 'C', text: '88', score: 5 },
      { key: 'D', text: '90', score: 0 },
      { key: 'E', text: '92', score: 0 },
    ],
    bestOption: 'C',
    explanation:
      'Jumlah nilai 20 siswa = 20 × 78 = 1.560. Jumlah nilai 25 siswa = 25 × 80 = 2.000. Selisih nilai 5 siswa susulan = 2.000 - 1.560 = 440. Rata-rata 5 siswa = 440 / 5 = 88.',
  },
  {
    id: 'tiu-23',
    category: 'TIU',
    topic: 'Numerik · Peluang Kejadian Sederhana',
    question:
      'Dalam sebuah kotak terdapat 6 map berkas berwarna biru dan 4 map berkas berwarna merah. Jika diambil 2 map sekaligus secara acak, berapakah peluang terambilnya kedua map berwarna biru?',
    options: [
      { key: 'A', text: '1/3', score: 5 },
      { key: 'B', text: '2/5', score: 0 },
      { key: 'C', text: '3/10', score: 0 },
      { key: 'D', text: '9/25', score: 0 },
      { key: 'E', text: '1/2', score: 0 },
    ],
    bestOption: 'A',
    explanation:
      'C(6,2) = (6 × 5)/2 = 15 cara memilih 2 map biru. C(10,2) = (10 × 9)/2 = 45 cara total. Peluang = 15/45 = 1/3.',
  },
  {
    id: 'tiu-24',
    category: 'TIU',
    topic: 'Verbal · Analogi Bertingkat',
    question: 'KULMINASI : PUNCAK = NADIR : ...',
    options: [
      { key: 'A', text: 'Titik Terendah', score: 5 },
      { key: 'B', text: 'Bintang Utara', score: 0 },
      { key: 'C', text: 'Garis Khatulistiwa', score: 0 },
      { key: 'D', text: 'Gelombang Tinggi', score: 0 },
      { key: 'E', text: 'Cahaya Pagi', score: 0 },
    ],
    bestOption: 'A',
    explanation:
      'Kulminasi bersinonim dengan titik puncak atau tertinggi; nadir bersinonim dengan titik terendah atau titik terdalam.',
  },
  {
    id: 'tiu-25',
    category: 'TIU',
    topic: 'Numerik · Sistem Persamaan Linear',
    question:
      'Harga 3 rim kertas F4 dan 2 botol tinta printer adalah Rp 370.000. Sedangkan harga 2 rim kertas F4 dan 3 botol tinta printer adalah Rp 380.000. Berapakah harga 1 rim kertas F4 dan 1 botol tinta printer?',
    options: [
      { key: 'A', text: 'Rp 140.000', score: 0 },
      { key: 'B', text: 'Rp 150.000', score: 5 },
      { key: 'C', text: 'Rp 160.000', score: 0 },
      { key: 'D', text: 'Rp 175.000', score: 0 },
      { key: 'E', text: 'Rp 185.000', score: 0 },
    ],
    bestOption: 'B',
    explanation:
      'Jumlahkan kedua persamaan: (3x + 2y) + (2x + 3y) = 370.000 + 380.000 → 5x + 5y = 750.000 → bagi 5 → x + y = Rp 150.000.',
  },
  {
    id: 'tiu-26',
    category: 'TIU',
    topic: 'Penalaran Analitis · Urutan Skor Lomba',
    question:
      'Dalam seleksi lomba guru inovatif tingkat provinsi: Skor Ardi lebih tinggi daripada Bima, tetapi lebih rendah daripada Cinta. Skor Dita lebih tinggi daripada Ardi namun masih lebih rendah daripada Cinta. Skor Eka lebih rendah daripada Bima. Peserta yang menempati peringkat kedua tertinggi adalah...',
    options: [
      { key: 'A', text: 'Ardi', score: 0 },
      { key: 'B', text: 'Bima', score: 0 },
      { key: 'C', text: 'Cinta', score: 0 },
      { key: 'D', text: 'Dita', score: 5 },
      { key: 'E', text: 'Eka', score: 0 },
    ],
    bestOption: 'D',
    explanation:
      'Urutan dari tertinggi ke terendah: Cinta > Dita > Ardi > Bima > Eka. Jadi peringkat kedua tertinggi adalah Dita.',
  },
  {
    id: 'tiu-27',
    category: 'TIU',
    topic: 'Numerik · Deret Dua Pola Berselang',
    question: 'Tentukan dua angka berikutnya pada deret: 100, 12, 95, 24, 85, 36, 70, 48, ... , ...',
    options: [
      { key: 'A', text: '50, 60', score: 5 },
      { key: 'B', text: '55, 60', score: 0 },
      { key: 'C', text: '50, 56', score: 0 },
      { key: 'D', text: '60, 54', score: 0 },
      { key: 'E', text: '45, 60', score: 0 },
    ],
    bestOption: 'A',
    explanation:
      'Pola ganjil: 100 (-5) → 95 (-10) → 85 (-15) → 70 (-20) → 50. Pola genap: 12 (+12) → 24 (+12) → 36 (+12) → 48 (+12) → 60.',
  },
  {
    id: 'tiu-28',
    category: 'TIU',
    topic: 'Verbal · Silogisme Disjungtif',
    question:
      'Jika siswa tidak hadir tanpa keterangan, wali kelas mengirimkan surat peringatan pertama atau menghubungi orang tua melalui telepon. Hari ini wali kelas tidak menghubungi orang tua melalui telepon, padahal Andi tidak hadir tanpa keterangan. Simpulan yang tepat adalah...',
    options: [
      { key: 'A', text: 'Andi hadir mengikuti pelajaran di kelas', score: 0 },
      { key: 'B', text: 'Wali kelas mengirimkan surat peringatan pertama', score: 5 },
      { key: 'C', text: 'Orang tua Andi datang ke sekolah tanpa dipanggil', score: 0 },
      { key: 'D', text: 'Wali kelas tidak melakukan tindakan apa pun', score: 0 },
      { key: 'E', text: 'Andi telah mengundurkan diri dari sekolah', score: 0 },
    ],
    bestOption: 'B',
    explanation:
      'Karena kondisi "Andi tidak hadir tanpa keterangan" terpenuhi, maka salah satu dari dua tindakan wajib terjadi (A ∨ B). Karena B tidak dilakukan, menurut silogisme disjungtif, tindakan A ("mengirimkan surat peringatan pertama") pasti dilakukan.',
  },
  {
    id: 'tiu-29',
    category: 'TIU',
    topic: 'Numerik · Aritmetika Luas & Skala Peta',
    question:
      'Denah aula ujian berbentuk persegi panjang digambar dengan skala 1 : 200. Pada denah, panjang aula 12 cm dan lebarnya 8 cm. Berapakah luas aula ujian tersebut yang sebenarnya dalam meter persegi?',
    options: [
      { key: 'A', text: '192 m²', score: 0 },
      { key: 'B', text: '384 m²', score: 5 },
      { key: 'C', text: '480 m²', score: 0 },
      { key: 'D', text: '768 m²', score: 0 },
      { key: 'E', text: '960 m²', score: 0 },
    ],
    bestOption: 'B',
    explanation:
      'Panjang sebenarnya = 12 × 200 cm = 2.400 cm = 24 m. Lebar sebenarnya = 8 × 200 cm = 1.600 cm = 16 m. Luas = 24 × 16 = 384 m².',
  },
  {
    id: 'tiu-30',
    category: 'TIU',
    topic: 'Numerik · Bunga Tunggal & Tabungan',
    question:
      'Koperasi guru menyimpan dana sebesar Rp 12.000.000 dengan bunga tunggal sebesar 6% per tahun. Berapakah total dana beserta bunganya setelah tepat 8 bulan?',
    options: [
      { key: 'A', text: 'Rp 12.360.000', score: 0 },
      { key: 'B', text: 'Rp 12.480.000', score: 5 },
      { key: 'C', text: 'Rp 12.560.000', score: 0 },
      { key: 'D', text: 'Rp 12.600.000', score: 0 },
      { key: 'E', text: 'Rp 12.720.000', score: 0 },
    ],
    bestOption: 'B',
    explanation:
      'Bunga 8 bulan = (8/12) × 6% × Rp 12.000.000 = 4% × Rp 12.000.000 = Rp 480.000. Total dana = Rp 12.000.000 + Rp 480.000 = Rp 12.480.000.',
  },
  {
    id: 'tiu-31',
    category: 'TIU',
    topic: 'Verbal · Silogisme Rantai (Modus Barbara)',
    question:
      'Semua modul ajar Kurikulum Nasional memuat tujuan pembelajaran yang terukur. Semua dokumen yang memuat tujuan pembelajaran terukur memudahkan asesmen formatif guru. Sebagian dokumen yang diunduh dari SIPADU adalah modul ajar Kurikulum Nasional. Kesimpulan yang paling valid adalah...',
    options: [
      { key: 'A', text: 'Semua dokumen yang memudahkan asesmen formatif pasti berupa modul ajar', score: 0 },
      { key: 'B', text: 'Sebagian dokumen yang diunduh dari SIPADU memudahkan asesmen formatif guru', score: 5 },
      { key: 'C', text: 'Semua dokumen SIPADU hanya berisi tujuan pembelajaran', score: 0 },
      { key: 'D', text: 'Tidak ada dokumen SIPADU yang berkaitan dengan asesmen formatif', score: 0 },
      { key: 'E', text: 'Hanya modul ajar yang memiliki tujuan pembelajaran terukur', score: 0 },
    ],
    bestOption: 'B',
    explanation:
      'Sebagian dokumen SIPADU ∈ Modul Ajar ∈ Memuat TP Terukur ∈ Memudahkan Asesmen Formatif. Oleh karena itu, sebagian dokumen yang diunduh dari SIPADU memudahkan asesmen formatif guru.',
  },
  {
    id: 'tiu-32',
    category: 'TIU',
    topic: 'Numerik · Kombinasi Pemilihan Tim',
    question:
      'Sebuah sekolah akan memilih 3 orang perwakilan tim pengembang kurikulum dari 7 orang guru senior yang memenuhi syarat. Berapa banyak cara berbeda pemilihan 3 orang tim tersebut tanpa memperhatikan urutan jabatan?',
    options: [
      { key: 'A', text: '21 cara', score: 0 },
      { key: 'B', text: '35 cara', score: 5 },
      { key: 'C', text: '42 cara', score: 0 },
      { key: 'D', text: '105 cara', score: 0 },
      { key: 'E', text: '210 cara', score: 0 },
    ],
    bestOption: 'B',
    explanation:
      'Kombinasi C(7,3) = (7 × 6 × 5) / (3 × 2 × 1) = 35 cara.',
  },
  {
    id: 'tiu-33',
    category: 'TIU',
    topic: 'Numerik · Operasi Akar & Pangkat',
    question: 'Nilai dari √(225 + 400) + ³√(216) adalah...',
    options: [
      { key: 'A', text: '29', score: 0 },
      { key: 'B', text: '31', score: 5 },
      { key: 'C', text: '33', score: 0 },
      { key: 'D', text: '35', score: 0 },
      { key: 'E', text: '41', score: 0 },
    ],
    bestOption: 'B',
    explanation:
      '√(225 + 400) = √625 = 25. ³√216 = 6. Maka 25 + 6 = 31.',
  },
  {
    id: 'tiu-34',
    category: 'TIU',
    topic: 'Verbal · Antonim Kontekstual',
    question:
      'Lawan kata (antonim) yang paling tepat bagi kata "ANOMALI" dalam kalimat "Hasil pemeriksaan laboratorium menunjukkan adanya anomali pada sampel air" adalah...',
    options: [
      { key: 'A', text: 'Keteraturan / Normalitas', score: 5 },
      { key: 'B', text: 'Penyimpangan', score: 0 },
      { key: 'C', text: 'Keganjilan', score: 0 },
      { key: 'D', text: 'Kerusakan', score: 0 },
      { key: 'E', text: 'Ketidaksamaan', score: 0 },
    ],
    bestOption: 'A',
    explanation:
      'Anomali berarti penyimpangan atau kelainan dari keadaan normal/biasa; antonimnya adalah keteraturan atau normalitas.',
  },
  {
    id: 'tiu-35',
    category: 'TIU',
    topic: 'Numerik · Pembagian Beban Kerja',
    question:
      'Jika 4 orang operator dapat memverifikasi 480 berkas peserta didik dalam waktu 3 jam, berapa berkas yang mampu diverifikasi oleh 6 orang operator dengan kecepatan sama dalam waktu 5 jam?',
    options: [
      { key: 'A', text: '900 berkas', score: 0 },
      { key: 'B', text: '1.080 berkas', score: 0 },
      { key: 'C', text: '1.200 berkas', score: 5 },
      { key: 'D', text: '1.440 berkas', score: 0 },
      { key: 'E', text: '1.600 berkas', score: 0 },
    ],
    bestOption: 'C',
    explanation:
      'Kecepatan per operator = 480 / (4 × 3) = 40 berkas/jam. Maka 6 operator dalam 5 jam memverifikasi = 6 × 5 × 40 = 1.200 berkas.',
  },
];
