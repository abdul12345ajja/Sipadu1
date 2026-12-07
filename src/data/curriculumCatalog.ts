import type { Jenjang, Semester } from '../types/perangkatAjar.ts';
import type { BabUnitEntry, ExamQuestionItem, ProtaMonthConfig } from '../types/schoolAdmin.ts';
import { resolveKepka046SubjectProfile } from '../utils/kepka046.ts';
import { EFFECTIVE_WEEKS_PER_SEMESTER, resolveCurriculumAllocation } from './curriculumStructure.ts';

export interface RichReadingMaterial {
  konsepInti: string;
  uraianMendalam: string[];
  contohPenerapan: string;
  langkahKerja: string[];
  glosarium: Array<{ istilah: string; definisi: string }>;
}

export interface RichPertemuanPlan {
  pertemuanKe: number;
  jpAlokasi: number;
  fokusMateri: string;
  pendahuluan: string;
  intiMemahami: string;
  intiMengaplikasi: string;
  intiMerefleksi: string;
  penutup: string;
}

export interface RichBabUnit extends BabUnitEntry {
  semester: Semester;
  bahanBacaan: RichReadingMaterial;
  pertemuanList: RichPertemuanPlan[];
}

interface RawTopicBlueprint {
  judulBab: string;
  elemenIdx: number;
  subMateri: string;
  konsepInti: string;
  uraian: [string, string, string];
  contoh: string;
  langkahKerja: [string, string, string];
  glosarium: Array<{ istilah: string; definisi: string }>;
}

function distributeJpEvenly(count: number, totalJp: number): number[] {
  if (count <= 0) return [];
  const safeTotal = Math.max(count * 2, totalJp);
  const base = Math.floor(safeTotal / count);
  let remainder = safeTotal - base * count;
  return Array.from({ length: count }, () => {
    const extra = remainder > 0 ? 1 : 0;
    if (remainder > 0) remainder -= 1;
    return base + extra;
  });
}

function buildGenericBlueprints(mapel: string, elements: string[], fase: string, kelas: string): RawTopicBlueprint[] {
  const el = (i: number) => elements[i % Math.max(1, elements.length)] || 'Pemahaman Konsep';
  const topics: Array<{ judul: string; focus: string; elIdx: number }> = [
    { judul: `Pengenalan Ruang Lingkup & Konsep Dasar ${mapel}`, focus: `Hakikat, istilah kunci, dan prinsip dasar ${mapel}`, elIdx: 0 },
    { judul: `Klasifikasi, Struktur & Pola Utama ${el(0)}`, focus: `Pengelompokan komponen serta keterkaitan antar konsep pada ${el(0)}`, elIdx: 0 },
    { judul: `Penalaran & Analisis Kontekstual ${el(1)}`, focus: `Identifikasi masalah nyata dan pengolahan informasi berbasis ${el(1)}`, elIdx: 1 },
    { judul: `Penerapan Prosedural & Praktik ${el(1)}`, focus: `Prosedur kerja sistematis, eksperimen/simulasi, dan penyusunan argumen`, elIdx: 1 },
    { judul: `Strategi Eksplorasi & Pendalaman Materi ${mapel}`, focus: `Studi mendalam kasus terapan dan latihan berjenjang pada ${el(0)}`, elIdx: 0 },
    { judul: `Pengembangan Gagasan & Pemecahan Masalah ${el(2)}`, focus: `Perancangan alternatif solusi atas permasalahan kontekstual ${kelas}`, elIdx: 2 },
    { judul: `Karya Terapan & Kolaborasi Proyek ${el(2)}`, focus: `Pembuatan produk pembelajaran bermakna sesuai karakter ${fase}`, elIdx: 2 },
    { judul: `Evaluasi Kritis & Komunikasi Ilmiah ${el(3)}`, focus: `Presentasi, telaah bukti, dan verifikasi kesahihan temuan`, elIdx: 3 },
    { judul: `Aplikasi Kontekstual & Inovasi ${el(1)}`, focus: `Penerapan prinsip ${mapel} dalam tantangan kehidupan modern`, elIdx: 1 },
    { judul: `Integrasi Lintas Materi & Refleksi Akhir Tahun`, focus: `Sintesis kompetensi esensial dan penerapan dalam kehidupan nyata`, elIdx: 3 },
  ];

  return topics.map((t, idx) => ({
    judulBab: t.judul,
    elemenIdx: t.elIdx,
    subMateri: `1) ${t.focus}; 2) Konsep & prinsip inti ${el(t.elIdx)}; 3) Studi kasus & praktik ${kelas}`,
    konsepInti: `Bab ${idx + 1} memfokuskan penguasaan kompetensi ${el(t.elIdx)} pada mata pelajaran ${mapel} (${fase} · ${kelas}) melalui alur memahami konsep, menerapkan dalam konteks nyata, dan merefleksikan dampaknya.`,
    uraian: [
      `Pada tahap awal pembahasan ${t.judul}, peserta didik diajak membangun pemahaman konseptual yang kokoh mengenai ${t.focus}. Penguasaan fondasi istilah dan definisi operasional sangat penting agar peserta didik tidak sekadar menghafal, melainkan memahami hubungan sebab-akibat antar konsep dalam lingkup ${el(t.elIdx)}.`,
      `Selanjutnya, konsep tersebut diperdalam melalui analisis data, teks, maupun fenomena autentik yang dekat dengan keseharian peserta didik ${kelas}. Guru memfasilitasi penyelidikan terstruktur menggunakan lembar kerja berdiferensiasi sehingga setiap murid mampu menguji kebenaran informasi dan menyusun penalaran logis.`,
      `Pada fase pendalaman akhir, peserta didik mengomunikasikan hasil analisis maupun produk karyanya di hadapan kelas sekaligus merefleksikan manfaat kompetensi ${mapel} bagi pengambilan keputusan yang bertanggung jawab dalam kehidupan bermasyarakat.`,
    ],
    contoh: `Studi kasus terpadu ${kelas}: peserta didik mengamati fenomena nyata terkait ${t.focus} di lingkungan sekolah/keluarga, mencatat temuan terstruktur, lalu mempresentasikan rekomendasi solusi berbasis prinsip ${mapel}.`,
    langkahKerja: [
      `Mengamati stimulus dan mengidentifikasi pertanyaan kunci terkait ${t.judul}.`,
      `Mengumpulkan, mengolah, dan memverifikasi data atau sumber belajar secara kolaboratif.`,
      `Menyusun kesimpulan, menyajikan hasil kerja, serta melakukan refleksi perbaikan diri.`,
    ],
    glosarium: [
      { istilah: el(t.elIdx), definisi: `Elemen capaian pembelajaran inti dalam struktur Kurikulum ${mapel} pada ${fase}.` },
      { istilah: 'Pemahaman Bermakna', definisi: `Keterkaitan konsep ${t.judul} yang dapat diterapkan langsung dalam situasi kehidupan nyata.` },
      { istilah: 'Asesmen Autentik', definisi: `Penilaian proses dan produk yang mengukur kemampuan analisis dan praktik nyata peserta didik.` },
    ],
  }));
}

function getDomainSpecificBlueprints(
  mapel: string,
  jenjang: Jenjang,
  fase: string,
  kelas: string,
  elements: string[]
): RawTopicBlueprint[] {
  const norm = mapel.trim().toLowerCase().replace(/['’`]/g, '');
  const mk = (
    judulBab: string,
    elemenIdx: number,
    subMateri: string,
    konsepInti: string,
    uraian: [string, string, string],
    contoh: string,
    langkahKerja: [string, string, string],
    glosarium: Array<{ istilah: string; definisi: string }>
  ): RawTopicBlueprint => ({
    judulBab,
    elemenIdx,
    subMateri,
    konsepInti,
    uraian,
    contoh,
    langkahKerja,
    glosarium,
  });

  if (norm.includes('matematika')) {
    const isSd = jenjang === 'SD' || jenjang === 'MI';
    const isSmp = jenjang === 'SMP' || jenjang === 'MTs';
    const baseTitles = isSd
      ? [
          ['Bilangan Cacah & Nilai Tempat', '1) Membaca & menulis bilangan; 2) Membandingkan & mengurutkan; 3) Komposisi & dekomposisi nilai tempat'],
          ['Operasi Penjumlahan & Pengurangan Kontekstual', '1) Strategi bersusun & mental; 2) Sifat komutatif/asosiatif; 3) Soal cerita transaksi sehari-hari'],
          ['Perkalian, Pembagian & Kelipatan Bilangan', '1) Konsep penjumlahan berulang & pembagian adil; 2) Faktor & kelipatan; 3) Penerapan dalam masalah nyata'],
          ['Pecahan Sederhana, Desimal & Persentase', '1) Pecahan senilai & garis bilangan; 2) Operasi pecahan berpenyebut sama/berbeda; 3) Hubungan pecahan-desimal'],
          ['Pengukuran Panjang, Berat, Waktu & Sudut', '1) Alat ukur baku & tidak baku; 2) Konversi satuan ukur; 3) Pengukuran sudut & durasi waktu'],
          ['Bangun Datar, Keliling & Luas Daerah', '1) Sifat segitiga, persegi, dan segi banyak; 2) Strategi menghitung keliling; 3) Konsep luas satuan persegi'],
          ['Bangun Ruang & Jaring-Jaring Geometri', '1) Unsur sisi, rusuk, dan titik sudut; 2) Kubus, balok, prisma, dan limas; 3) Volume satuan kubus'],
          ['Analisis Data, Piktogram & Diagram Batang', '1) Pengumpulan data kelas; 2) Tabel frekuensi & piktogram; 3) Membaca serta menafsirkan diagram batang'],
        ]
      : isSmp
        ? [
            ['Bilangan Bulat, Rasional & Operasi Aljabar', '1) Garis bilangan bulat & pecahan; 2) Faktor prima, FPB, KPK; 3) Sifat operasi hitung bilangan rasional'],
            ['Bentuk Aljabar & Pemodelan Matematis', '1) Variabel, koefisien, konstanta; 2) Penyederhanaan suku sejenis; 3) Translasi masalah kontekstual ke kalimat aljabar'],
            ['Persamaan & Pertidaksamaan Linear Satu Variabel', '1) Konsep kesetaraan & himpunan selesaian; 2) Grafik garis bilangan; 3) Aplikasi anggaran dan jarak-waktu'],
            ['Perbandingan Senilai, Berbalik Nilai & Aritmetika Sosial', '1) Rasio, skala peta, dan laju perubahan; 2) Diskon, pajak, bruto-netto-tara; 3) Perencanaan keuangan sederhana'],
            ['Garis, Sudut & Kesebangunan Bangun Datar', '1) Hubungan sudut berpelurus & sejajar; 2) Teorema Pythagoras; 3) Kekongruenan dan kesebangunan'],
            ['Relasi, Fungsi Linear & Gradien Garis', '1) Domain, kodomain, range; 2) Persamaan garis lurus; 3) Interpretasi gradien dalam masalah nyata'],
            ['Bangun Ruang Sisi Datar & Sisi Lengkung', '1) Luas permukaan prisma, limas, tabung, kerucut, bola; 2) Volume bangun ruang gabungan; 3) Desain kemasan'],
            ['Statistika Deskriptif & Peluang Empiris', '1) Mean, median, modus & kuartil; 2) Ruang sampel & titik sampel; 3) Peluang teoretis dan frekuensi harapan'],
          ]
        : [
            ['Eksponen, Bentuk Akar & Logaritma', '1) Sifat pangkat bulat & rasional; 2) Pertumbuhan dan peluruhan eksponensial; 3) Hukum logaritma terapan'],
            ['Barisan, Deret Aritmetika & Geometri', '1) Pola bilangan dan suku ke-n; 2) Jumlah deret hingga & tak hingga; 3) Aplikasi bunga majemuk dan anuitas'],
            ['Sistem Persamaan & Pertidaksamaan Linear (SPLTV / Program Linear)', '1) Metode eliminasi-substitusi; 2) Daerah himpunan penyelesaian; 3) Optimasi nilai fungsi objektif'],
            ['Fungsi Kuadrat, Komposisi & Invers Fungsi', '1) Karakteristik parabola & diskriminan; 2) Operasi komposisi fungsi; 3) Menentukan fungsi invers'],
            ['Trigonometri Dasar & Hukum Sinus-Cosinus', '1) Perbandingan trigonometri sudut istimewa; 2) Identitas dasar; 3) Pengukuran tinggi dan jarak tak langsung'],
            ['Matriks, Vektor & Transformasi Geometri', '1) Operasi dan determinan matriks; 2) Translasi, refleksi, rotasi, dilatasi; 3) Aplikasi grafis koordinat'],
            ['Lingkaran, Polinomial & Limit/Turunan Fungsi', '1) Persamaan garis singgung lingkaran; 2) Teorema sisa & faktor; 3) Laju perubahan sesaat dan nilai stasioner'],
            ['Statistika Inferensial, Kombinatorika & Peluang', '1) Permutasi, kombinasi & aturan pencacahan; 2) Distribusi data berkelompok; 3) Peluang kejadian majemuk'],
          ];

    return baseTitles.map(([judul, sub], idx) =>
      mk(
        judul,
        idx % Math.max(1, elements.length),
        sub,
        `Unit ${judul} membekali peserta didik ${kelas} kemampuan bernalar logis, memodelkan situasi nyata ke dalam simbol matematis, serta memeriksa kebenaran hasil perhitungan.`,
        [
          `Konsep ${judul} dibangun mulai dari pengamatan objek konkret atau representasi visual menuju abstraksi simbolik. Pemahaman makna di balik prosedur hitung mencegah kesalahan mekanis saat menghadapi variasi soal baru.`,
          `Pada tahap aplikasi, peserta didik diterjunkan ke persoalan kontekstual seperti perhitungan belanja, penjadwalan, pengukuran ruang, atau interpretasi grafik data sehingga matematika terasa fungsional dan relevan.`,
          `Refleksi pembelajaran mendorong siswa membandingkan beragam strategi penyelesaian (cara paling cepat vs paling teliti) serta mengomunikasikan alasan matematis di balik setiap langkah jawabannya.`,
        ],
        `Proyek mini ${kelas}: menyelesaikan studi kasus ${judul} menggunakan data riil lingkungan sekolah, membuat tabel perhitungan, dan mempresentasikan verifikasi hasilnya.`,
        [
          `Identifikasi besaran yang diketahui dan ditanyakan dari masalah ${judul}.`,
          `Pilih model matematis atau rumus yang sesuai lalu lakukan operasi hitung secara cermat.`,
          `Periksa kembali kewajaran jawaban terhadap konteks masalah sebelum menyimpulkan.`,
        ],
        [
          { istilah: 'Pemodelan Matematis', definisi: 'Proses menerjemahkan situasi kehidupan nyata ke dalam persamaan, tabel, atau grafik matematika.' },
          { istilah: 'Representasi Visual', definisi: 'Penyajian konsep matematika melalui gambar, garis bilangan, diagram, atau bangun geometri.' },
          { istilah: 'Verifikasi Hasil', definisi: 'Langkah memeriksa kembali kesesuaian nilai numerik dengan syarat awal permasalahan.' },
        ]
      )
    );
  }

  if (norm.includes('bahasa indonesia')) {
    const baseTitles = [
      ['Memahami Teks Deskripsi & Pengamatan Lingkungan', '1) Struktur identifikasi-deskripsi bagian; 2) Diksi pancaindra & majas; 3) Menyunting ejaan PUEBI/EYD V'],
      ['Teks Narasi, Cerita Imajinasi & Apresiasi Sastra', '1) Unsur intrinsik alur, tokoh, latar; 2) Sudut pandang penceritaan; 3) Menulis cerita kreatif terstruktur'],
      ['Teks Prosedur & Komunikasi Instruksional', '1) Kalimat imperatif, konjungsi temporal; 2) Struktur tujuan-alat-langkah; 3) Infografis prosedur visual'],
      ['Teks Laporan Hasil Observasi & Fakta Ilmiah', '1) Membedakan fakta dan opini; 2) Klasifikasi objektif berbasis data; 3) Penyajian laporan observasi'],
      ['Teks Berita, Eksplanasi & Literasi Informasi', '1) Unsur ADIKSIMBA (5W+1H); 2) Hubungan kausalitas sebab-akibat; 3) Verifikasi kredibilitas sumber'],
      ['Teks Persuasi, Iklan & Kampanye Sosial', '1) Teknik argumentasi logis & emosional; 2) Struktur ajakan & bukti; 3) Merancang poster/iklan layanan'],
      ['Teks Tanggapan Kritis, Resensi & Diskusi', '1) Etika menyampaikan kritik santun; 2) Struktur evaluasi-deskripsi-penegasan; 3) Debat konstruktif'],
      ['Karya Tulis Ilmiah Sederhana, Puisi & Presentasi Lisan', '1) Menyusun gagasan utama paragraf; 2) Membaca nyaring & ekspresi puitik; 3) Presentasi efektif'],
    ];
    return baseTitles.map(([judul, sub], idx) =>
      mk(
        judul,
        idx % Math.max(1, elements.length),
        sub,
        `Pembelajaran ${judul} mengembangkan keterampilan menyimak, membaca-memirsa, berbicara-mempresentasikan, dan menulis secara terpadu melalui pendekatan pedagogi genre.`,
        [
          `Penguasaan ${judul} dimulai dengan membangun konteks (BKoF) melalui pemaparan contoh teks autentik yang relevan dengan minat dan usia peserta didik ${kelas}. Siswa diajak mengenali tujuan sosial dari teks tersebut.`,
          `Pada tahap pemodelan dan konstruksi terbimbing, peserta didik membedah struktur teks, kaidah kebahasaan (kalimat efektif, konjungsi, pilihan kata), serta membedakan informasi tersurat dan tersirat.`,
          `Pada tahap konstruksi mandiri, setiap murid memproduksi karya tulis atau presentasi lisan orisinal sesuai rubrik EYD Edisi V, diikuti saling koreksi (peer review) yang membangun.`,
        ],
        `Praktik terapan ${kelas}: menyusun dan menyunting ${judul} bertema kehidupan sekolah/daerah setempat lalu mempublikasikannya di majalah dinding atau portofolio kelas.`,
        [
          `Tentukan topik, tujuan komunikasi, dan target pembaca teks.`,
          `Susun kerangka struktur teks dan kembangkan paragraf dengan ejaan EYD V yang baku.`,
          `Lakukan penyuntingan mandiri dan sajikan hasil akhir secara lisan/visual.`,
        ],
        [
          { istilah: 'Pedagogi Genre', definisi: 'Pendekatan pembelajaran bahasa berbasis jenis teks melalui tahap konteks, model, terbimbing, dan mandiri.' },
          { istilah: 'Kohesi dan Koherensi', definisi: 'Kepaduan bentuk antar kalimat dan keterkaitan makna logis dalam satu paragraf utuh.' },
          { istilah: 'EYD Edisi V', definisi: 'Pedoman resmi ejaan bahasa Indonesia yang berlaku untuk huruf kapital, tanda baca, dan penulisan kata.' },
        ]
      )
    );
  }

  if (norm.includes('pendidikan pancasila')) {
    const baseTitles = [
      ['Sejarah Kelahiran & Nilai Luhur Pancasila', '1) Kronologi perumusan Pancasila; 2) Makna sila ke-1 sampai ke-5; 3) Keteladanan tokoh perumus bangsa'],
      ['Penerapan Nilai Pancasila di Keluarga, Sekolah & Masyarakat', '1) Sikap religius, adil, dan gotong royong; 2) Musyawarah mufakat di kelas; 3) Pencegahan perundungan'],
      ['Norma, Aturan & Tata Tertib Kehidupan Bersama', '1) Norma agama, kesusilaan, kesopanan, hukum; 2) Hak dan kewajiban sebagai warga sekolah; 3) Sanksi & kesadaran hukum'],
      ['Konstitusi & Undang-Undang Dasar NRI Tahun 1945', '1) Kedudukan Pembukaan & Batang Tubuh UUD 1945; 2) Tata urutan peraturan perundang-undangan; 3) Demokrasi konstitusional'],
      ['Keberagaman Suku, Agama, Budaya & Bhinneka Tunggal Ika', '1) Kekayaan budaya Nusantara; 2) Sikap toleransi dan anti-diskriminasi; 3) Harmoni dalam keberagaman'],
      ['Gotong Royong & Kerja Sama dalam Masyarakat Multikultural', '1) Tradisi gotong royong Indonesia; 2) Aksi sosial bersama di lingkungan; 3) Kolaborasi lintas perbedaan'],
      ['Wilayah Negara Kesatuan Republik Indonesia (NKRI)', '1) Karakteristik wilayah darat, laut, udara; 2) Identitas nasional & simbol negara; 3) Menjaga keutuhan NKRI'],
      ['Peran Warga Negara Muda, Bela Negara & Etika Digital', '1) Partisipasi aktif membangun lingkungan; 2) Literasi kewargaan di media sosial; 3) Komitmen kebangsaan'],
    ];
    return baseTitles.map(([judul, sub], idx) =>
      mk(
        judul,
        idx % Math.max(1, elements.length),
        sub,
        `Unit ${judul} menanamkan kesadaran konstitusional, karakter Pancasila, penghormatan terhadap kebinekaan, dan komitmen menjaga keutuhan NKRI dalam tindakan nyata.`,
        [
          `Pendidikan Pancasila pada materi ${judul} tidak berhenti pada hafalan pasal atau sila, melainkan membongkar makna filosofis dan relevansinya terhadap persoalan keseharian peserta didik ${kelas}.`,
          `Melalui metode studi kasus dilema moral, simulasi musyawarah kelas, dan analisis berita aktual, peserta didik berlatih menimbang hak dan kewajiban secara adil serta menghargai pendapat yang berbeda.`,
          `Pada akhir unit, murid menyusun komitmen aksi nyata kewargaan di sekolah atau rumah sebagai wujud internalisasi nilai Pancasila dalam perilaku sehari-hari.`,
        ],
        `Simulasi ${kelas}: melaksanakan forum musyawarah mufakat untuk menyusun kesepakatan kelas yang adil, inklusif, dan menghormati keberagaman latar belakang siswa.`,
        [
          `Kaji peristiwa atau kasus pelanggaran norma/hak di lingkungan sekitar.`,
          `Diskusikan solusi berdasarkan nilai Pancasila dan aturan UUD NRI 1945.`,
          `Rumuskan kesepakatan sikap nyata yang dapat dijalankan secara konsisten.`,
        ],
        [
          { istilah: 'Bhinneka Tunggal Ika', definisi: 'Semboyan bangsa Indonesia yang bermakna berbeda-beda suku, budaya, dan agama namun tetap satu jua.' },
          { istilah: 'Musyawarah Mufakat', definisi: 'Pengambilan keputusan bersama secara demokratis dengan mengutamakan dialog dan kepentingan umum.' },
          { istilah: 'Norma Hukum', definisi: 'Aturan tertulis yang dibuat lembaga berwenang dan memiliki sanksi tegas demi ketertiban bersama.' },
        ]
      )
    );
  }

  if (norm.includes('ipas') || norm === 'ipa' || norm.includes('ilmu pengetahuan alam') || norm.includes('biologi') || norm.includes('fisika') || norm.includes('kimia')) {
    const baseTitles = [
      ['Hakikat Sains, Pengamatan Ilmiah & Makhluk Hidup', '1) Metode ilmiah & keselamatan observasi; 2) Ciri & klasifikasi makhluk hidup; 3) Keterkaitan struktur dan fungsi'],
      ['Siklus Hidup, Ekosistem & Keseimbangan Alam', '1) Rantai makanan & jaring kehidupan; 2) Simbiosis & adaptasi organisme; 3) Upaya pelestarian keanekaragaman hayati'],
      ['Wujud Zat, Perubahan Sifat & Energi di Sekitar Kita', '1) Sifat padat, cair, gas; 2) Perubahan fisika vs kimia; 3) Transformasi energi panas, listrik, cahaya & bunyi'],
      ['Gaya, Gerak, Pesawat Sederhana & Mekanika', '1) Gaya otot, gravitasi, gesek, magnet; 2) Pengaruh gaya terhadap gerak; 3) Prinsip tuas, katrol, dan bidang miring'],
      ['Sistem Organ Tubuh & Kesehatan Diri', '1) Organ pernapasan, pencernaan, dan peredaran darah; 2) Mekanisme kerja & gangguan; 3) Pola hidup sehat'],
      ['Bumi, Cuaca, Iklim & Tata Surya', '1) Lapisan bumi & siklus air; 2) Rotasi, revolusi, gerhana & musim; 3) Mitigasi bencana alam'],
      ['Interaksi Manusia, Sumber Daya Alam & Ekonomi Lokal', '1) Kekayaan alam hayati dan nonhayati; 2) Kegiatan produksi-distribusi-konsumsi; 3) Pembangunan berkelanjutan'],
      ['Inovasi Teknologi Ramah Lingkungan & Projek Inkuiri Terpadu', '1) Identifikasi masalah lingkungan lokal; 2) Purwarupa solusi sederhana; 3) Uji coba dan laporan ilmiah'],
    ];
    return baseTitles.map(([judul, sub], idx) =>
      mk(
        judul,
        idx % Math.max(1, elements.length),
        sub,
        `Unit ${judul} mengintegrasikan Pemahaman Konsep Sains dengan Keterampilan Proses (mengamati, mempertanyakan, menyelidiki, menganalisis data, dan mengomunikasikan hasil) sebagai satu kesatuan utuh.`,
        [
          `Pembelajaran sains pada ${judul} bertumpu pada rasa ingin tahu peserta didik terhadap fenomena alam dan sosial yang dapat diamati langsung. Guru membimbing siswa merumuskan hipotesis awal sebelum melakukan percobaan.`,
          `Selama penyelidikan, keterampilan proses dilatihkan secara terpadu: mencatat hasil pengukuran secara jujur dalam tabel pengamatan, mengenali pola atau anomali data, dan menguji hubungan sebab-akibat.`,
          `Di akhir investigasi, peserta didik menghubungkan temuan ilmiah dengan isu lingkungan dan sosial di sekitarnya sehingga lahir kesadaran menjaga kelestarian bumi.`,
        ],
        `Praktikum inkuiri ${kelas}: melakukan pengamatan atau percobaan sederhana tentang ${judul}, mencatat tabel hasil pengamatan, lalu menyajikan laporan kesimpulan berbasis bukti.`,
        [
          `Ajukan pertanyaan penyelidikan dan rumuskan dugaan awal (hipotesis).`,
          `Lakukan pengamatan atau percobaan terkontrol dan catat seluruh data.`,
          `Analisis pola data untuk menarik kesimpulan yang menjawab pertanyaan awal.`,
        ],
        [
          { istilah: 'Keterampilan Proses Sains', definisi: 'Rangkaian kecakapan inkuiri mulai dari mengamati, memprediksi, menyelidiki, menganalisis, hingga merefleksikan.' },
          { istilah: 'Variabel Pengamatan', definisi: 'Faktor atau kondisi yang diubah, diukur, atau dijaga tetap selama penyelidikan ilmiah berlangsung.' },
          { istilah: 'Ekosistem', definisi: 'Sistem timbal balik antara komponen makhluk hidup (biotik) dan lingkungan tak hidup (abiotik).' },
        ]
      )
    );
  }

  if (norm.includes('ips') || norm.includes('sejarah') || norm.includes('geografi') || norm.includes('ekonomi') || norm.includes('sosiologi')) {
    const baseTitles = [
      ['Manusia, Ruang, Letak Geografis & Konektivitas Wilayah', '1) Pemahaman lokasi absolut-relatif & peta; 2) Kondisi alam Indonesia; 3) Pengaruh ruang terhadap kehidupan'],
      ['Interaksi Sosial, Lembaga Sosial & Dinamika Masyarakat', '1) Syarat interaksi sosial & sosialisasi; 2) Peran keluarga, sekolah, dan lembaga; 3) Pengendalian konflik'],
      ['Sejarah Peradaban Awal, Kerajaan Nusantara & Kolonialisme', '1) Sumber dan kronologi sejarah; 2) Perkembangan kerajaan Hindu-Buddha-Islam; 3) Perjuangan pergerakan nasional'],
      ['Kebutuhan Manusia, Kelangkaan & Kegiatan Ekonomi', '1) Skala prioritas & literasi finansial; 2) Produksi, distribusi, konsumsi; 3) Permintaan, penawaran, dan harga'],
      ['Pemberdayaan Masyarakat, UMKM & Ekonomi Kreatif', '1) Potensi ekonomi daerah; 2) Peran koperasi dan wirausaha muda; 3) Pemasaran digital yang beretika'],
      ['Kerja Sama Ekonomi Internasional & Globalisasi', '1) Ekspor-impor & keunggulan komparatif; 2) Dampak globalisasi budaya & teknologi; 3) Ketahanan jati diri bangsa'],
      ['Perubahan Sosial, Modernisasi & Tantangan Lingkungan', '1) Faktor pendorong perubahan masyarakat; 2) Urbanisasi dan isu sosial perkotaan; 3) Pembangunan berkelanjutan'],
      ['Riset Sosial Kontekstual & Proyek Solusi Kemasyarakatan', '1) Wawancara & pengumpulan data lapangan; 2) Analisis sumber primer/sekunder; 3) Laporan & presentasi publik'],
    ];
    return baseTitles.map(([judul, sub], idx) =>
      mk(
        judul,
        idx % Math.max(1, elements.length),
        sub,
        `Unit ${judul} mengintegrasikan pemahaman konsep spasial, historis, sosiologis, dan ekonomis bersama keterampilan proses inkuiri sosial untuk membentuk warga negara yang kritis dan peduli.`,
        [
          `Melalui ${judul}, peserta didik memahami bahwa fenomena kemasyarakatan tidak pernah berdiri sendiri, melainkan dipengaruhi oleh kondisi geografis, jejak sejarah, struktur sosial, serta motif ekonomi masyarakat.`,
          `Peserta didik dilatih membaca peta, menelaah grafik ekonomi, dan memverifikasi sumber sejarah secara kritis agar mampu membedakan fakta historis maupun data sosial dari opini sepihak.`,
          `Kegiatan diakhiri dengan diskusi perumusan rekomendasi solusi bagi masalah sosial-ekonomi di komunitas sekitar sekolah secara realistis dan berempati.`,
        ],
        `Studi lapangan ${kelas}: memetakan aktivitas ekonomi atau sejarah lokal di sekitar kecamatan sekolah dan menganalisis dampaknya terhadap kesejahteraan warga.`,
        [
          `Identifikasi fenomena ruang, waktu, atau ekonomi yang terjadi di masyarakat.`,
          `Kumpulkan data dari peta, dokumen statistik, atau wawancara narasumber.`,
          `Analisis keterkaitan faktor penyebab serta susun laporan rekomendasi.`,
        ],
        [
          { istilah: 'Konektivitas Antarruang', definisi: 'Hubungan saling ketergantungan antar wilayah akibat perbedaan potensi sumber daya dan kebutuhan.' },
          { istilah: 'Kelangkaan Ekonomi', definisi: 'Kesenjangan antara kebutuhan manusia yang tidak terbatas dengan ketersediaan sumber daya yang terbatas.' },
          { istilah: 'Sumber Primer Sejarah', definisi: 'Bukti atau kesaksian langsung yang berasal dari pelaku atau saksi mata pada kurun waktu peristiwa terjadi.' },
        ]
      )
    );
  }

  if (norm.includes('bahasa inggris')) {
    const baseTitles = [
      ['Greetings, Self-Introduction & Daily Expressions', '1) Greeting & leave-taking expressions; 2) Introducing self and others; 3) Pronouns & simple present to be'],
      ['Describing People, Animals & Favorite Places (Descriptive Text)', '1) Identification & description structure; 2) Adjectives & sensory details; 3) Simple present tense verbs'],
      ['Daily Routines, Schedules & Telling Time', '1) Days, months, and clock expressions; 2) Adverbs of frequency; 3) Describing school & home routines'],
      ['Recounting Past Experiences & Holidays (Recount Text)', '1) Orientation-events-reorientation; 2) Regular & irregular past verbs; 3) Time connectives in stories'],
      ['Giving Instructions & Recipes (Procedure Text)', '1) Goal-ingredients/materials-steps; 2) Imperative verbs & sequence words; 3) Creating visual how-to guides'],
      ['Stories, Fables & Moral Lessons (Narrative Text)', '1) Orientation, complication, resolution; 2) Past continuous & action verbs; 3) Retelling moral values'],
      ['Announcements, Short Messages & Public Notices', '1) Purpose and target audience; 2) Reading comprehension of notices; 3) Writing clear concise announcements'],
      ['Expressing Opinions, Persuasive Posters & Mini Presentation', '1) Asking and giving opinions politely; 2) Designing multimodal posters; 3) Oral presentation fluency'],
    ];
    return baseTitles.map(([judul, sub], idx) =>
      mk(
        judul,
        idx % Math.max(1, elements.length),
        sub,
        `Unit ${judul} melatih keterampilan Listening–Speaking, Reading–Viewing, dan Writing–Presenting secara komunikatif menggunakan Genre-Based Approach.`,
        [
          `Pada tahap Building Knowledge of the Field (BKoF) dan Modelling of the Text (MoT), peserta didik menyimak dialog atau teks model berbahasa Inggris sesuai konteks kehidupan remaja/anak Indonesia serta mengenali fungsi sosialnya.`,
          `Selanjutnya, peserta didik menganalisis pola kalimat (grammar in context) dan kosakata kunci secara bermakna—bukan hafalan terpisah—lalu berlatih menyusun teks secara berpasangan (Joint Construction).`,
          `Pada tahap Independent Construction, setiap murid memproduksi teks lisan maupun tulisan singkat serta mempresentasikannya dengan pelafalan dan intonasi yang percaya diri.`,
        ],
        `Praktik komunikatif ${kelas}: membuat dialog berpasangan atau teks multimodal (poster/kartu) tentang ${judul} dan mempresentasikannya dalam bahasa Inggris sederhana yang santun.`,
        [
          `Listen and identify key expressions, social function, and text structure.`,
          `Practice vocabulary and sentence patterns through guided pair dialogues.`,
          `Compose and present an original short text or poster accurately.`,
        ],
        [
          { istilah: 'Social Function', definisi: 'Tujuan komunikasi utama mengapa sebuah jenis teks dibuat (menginformasikan, menghibur, atau memberi petunjuk).' },
          { istilah: 'Generic Structure', definisi: 'Urutan bagian baku yang membangun suatu jenis teks agar mudah dipahami pembaca.' },
          { istilah: 'Multimodal Text', definisi: 'Teks yang memadukan tulisan, gambar, ikon, atau audio untuk menyampaikan pesan secara efektif.' },
        ]
      )
    );
  }

  if (
    norm.includes('agama') ||
    norm.includes('quran') ||
    norm.includes('hadis') ||
    norm.includes('akidah') ||
    norm.includes('fikih') ||
    norm.includes('ski') ||
    norm.includes('sejarah kebudayaan islam') ||
    norm.includes('bahasa arab')
  ) {
    const baseTitles = [
      [`Pemahaman Teks Suci / Dalil Dasar & Kaidah ${mapel}`, `1) Membaca teks/dalil dengan tartil & kaidah tepat; 2) Kandungan makna pokok; 3) Adab mempelajari ilmu`],
      [`Penguatan Akidah, Tauhid & Nilai Keimanan dalam ${mapel}`, `1) Landasan keimanan kepada Tuhan YME; 2) Penghayatan sifat-sifat mulia; 3) Keteguhan prinsip hidup`],
      [`Pembiasaan Akhlak Terpuji & Etika Pergaulan Mulia`, `1) Kejujuran, amanah, hormat kepada orang tua & guru; 2) Menghindari perilaku tercela; 3) Empati sosial`],
      [`Tata Cara Ibadah Praktis & Pengamalan Harian`, `1) Syarat, rukun, dan hikmah ibadah; 2) Praktik langsung tata cara yang sahih; 3) Konsistensi pembiasaan`],
      [`Kajian Muamalah, Kepedulian Sosial & Keadilan`, `1) Prinsip kejujuran dalam transaksi & kerja sama; 2) Kepedulian terhadap sesama & fakir miskin; 3) Tanggung jawab sosial`],
      [`Keteladanan Sejarah Peradaban & Tokoh Inspiratif`, `1) Kronologi peristiwa sejarah penting; 2) Peran ulama/tokoh teladan; 3) Ibrah bagi generasi masa kini`],
      [`Moderasi Beragama, Toleransi (Tasamuh) & Kebangsaan`, `1) Hidup rukun di tengah masyarakat majemuk; 2) Menghargai perbedaan pendapat; 3) Cinta tanah air (Muwathanah)`],
      [`Proyek Amaliah Terpadu & Evaluasi Kompetensi ${mapel}`, `1) Praktik ibadah/akhlak terbimbing; 2) Portofolio hafalan/karya moderasi; 3) Refleksi spiritual & evaluasi`]
    ];
    return baseTitles.map(([judul, sub], idx) =>
      mk(
        judul,
        idx % Math.max(1, elements.length),
        sub,
        `Unit ${judul} memadukan penguasaan dalil/pengetahuan keagamaan yang sahih, praktik ibadah yang benar, pembiasaan akhlak mulia, serta pengamalan sikap moderat dan toleran.`,
        [
          `Pembelajaran ${judul} dimulai dengan mengenalkan sumber rujukan autentik serta pemahaman makna kontekstual agar peserta didik ${kelas} mengerti alasan dan hikmah di balik setiap ajaran, tidak sekadar meniru secara mekanis.`,
          `Pada tahap aplikasi, guru memandu demonstrasi praktik, simulasi adab pergaulan, serta telaah kasus kehidupan nyata remaja/anak di era digital agar ajaran agama menjadi pedoman moral yang hidup.`,
          `Refleksi diarahkan pada internalisasi nilai ketakwaan, keluhuran budi pekerti, kesantunan berbahasa, serta semangat toleransi (tasamuh) dan kebersamaan dalam bingkai NKRI.`,
        ],
        `Praktik terapan ${kelas}: demonstrasi tata cara praktik atau studi kasus penerapan ${judul} di lingkungan sekolah dan keluarga yang didokumentasikan dalam lembar observasi guru.`,
        [
          `Pelajari teks, dalil, atau ketentuan pokok secara runtut dan teliti.`,
          `Praktikkan langkah-langkah amaliah atau analisis contoh kasus perilaku mulia.`,
          `Catat refleksi pembiasaan harian yang akan ditingkatkan di rumah dan sekolah.`,
        ],
        [
          { istilah: 'Tasamuh (Toleransi)', definisi: 'Sikap saling menghormati dan lapang dada terhadap perbedaan keyakinan, budaya, maupun pendapat.' },
          { istilah: 'Qudwah (Keteladanan)', definisi: 'Menjadikan perilaku baik dan berakhlak mulia sebagai contoh nyata bagi lingkungan sekitar.' },
          { istilah: 'Hikmah Pembelajaran', definisi: 'Makna kebijaksanaan dan manfaat mendalam di balik suatu perintah ibadah atau kaidah moral.' },
        ]
      )
    );
  }

  return buildGenericBlueprints(mapel, elements, fase, kelas);
}

function buildPertemuanListForBab(
  judulBab: string,
  subMateri: string,
  jp: number,
  jpPerMinggu: number
): RichPertemuanPlan[] {
  const safeJpPerWeek = Math.max(1, jpPerMinggu);
  const numMeetings = Math.max(1, Math.min(6, Math.round(jp / safeJpPerWeek)));
  const subParts = subMateri
    .split(/;\s*/)
    .map((s) => s.replace(/^\d+\)\s*/, '').trim())
    .filter(Boolean);
  const jpPerMeeting = distributeJpEvenly(numMeetings, jp);

  return jpPerMeeting.map((meetingJp, idx) => {
    const fokus = subParts[idx % Math.max(1, subParts.length)] || judulBab;
    const isFirst = idx === 0;
    const isLast = idx === numMeetings - 1;
    return {
      pertemuanKe: idx + 1,
      jpAlokasi: meetingJp,
      fokusMateri: fokus,
      pendahuluan: isFirst
        ? `Orientasi kelas, doa, cek kesiapan, apersepsi pengantar ${judulBab}, dan pertanyaan pemantik awal.`
        : `Review cepat temuan Pertemuan ${idx}, pengaitan konsep menuju fokus "${fokus}", dan penyampaian target pertemuan.`,
      intiMemahami: `Peserta didik membaca bahan ajar ${fokus}, mengamati contoh model/fenomena, dan merumuskan poin konsep inti secara aktif.`,
      intiMengaplikasi: `Kerja kelompok/individu pada LKPD untuk menerapkan ${fokus} dalam latihan berjenjang atau pemecahan studi kasus.`,
      intiMerefleksi: `Presentasi singkat hasil kerja, klarifikasi miskonsepsi oleh guru, serta pencatatan poin refleksi belajar siswa.`,
      penutup: isLast
        ? `Sintesis menyeluruh seluruh sub-materi ${judulBab}, asesmen formatif/sumatif akhir bab, dan penyampaian materi bab berikutnya.`
        : `Simpulan pertemuan, kuis cek pemahaman singkat (exit ticket), dan penguatan tugas lanjutan.`,
    };
  });
}

export function getCurriculumBabCatalog(
  jenjang: Jenjang,
  fase: string,
  kelas: string,
  mataPelajaran: string,
  jpPerMingguOverride?: number,
  semesterTotalJpOverride?: number
): RichBabUnit[] {
  const safeMapel = mataPelajaran.trim() || 'Mata Pelajaran Kurikulum Merdeka';
  const profile = resolveKepka046SubjectProfile(safeMapel, jenjang, fase);
  const alloc = resolveCurriculumAllocation(jenjang, fase, kelas, safeMapel);
  const jpPerMinggu = jpPerMingguOverride && jpPerMingguOverride > 0 ? jpPerMingguOverride : alloc.jpPerMinggu;
  const targetSemesterJp =
    semesterTotalJpOverride && semesterTotalJpOverride > 0
      ? semesterTotalJpOverride
      : jpPerMinggu * EFFECTIVE_WEEKS_PER_SEMESTER;

  const blueprints = getDomainSpecificBlueprints(
    safeMapel,
    jenjang,
    fase,
    kelas,
    profile.elemenResmi
  );

  // Split evenly into Semester Ganjil (first half) & Semester Genap (second half)
  const splitIdx = Math.ceil(blueprints.length / 2);
  const ganjilCount = splitIdx;
  const genapCount = blueprints.length - splitIdx;

  const ganjilJps = distributeJpEvenly(ganjilCount, targetSemesterJp);
  const genapJps = distributeJpEvenly(genapCount, targetSemesterJp);

  return blueprints.map((bp, idx) => {
    const semester: Semester = idx < splitIdx ? 'Ganjil' : 'Genap';
    const jp = semester === 'Ganjil' ? ganjilJps[idx] : genapJps[idx - splitIdx];
    const elemenCp =
      profile.elemenResmi[bp.elemenIdx % Math.max(1, profile.elemenResmi.length)] ||
      'Pemahaman Konsep';
    const pertemuanList = buildPertemuanListForBab(bp.judulBab, bp.subMateri, jp, jpPerMinggu);
    const prosesSuffix = profile.integrasiKeterampilanProses
      ? ' secara terpadu dengan Keterampilan Proses inkuiri ilmiah'
      : '';

    return {
      id: `bab-cat-${idx + 1}`,
      babLabel: `Bab ${idx + 1}`,
      judulBab: bp.judulBab,
      semester,
      elemenCp,
      subMateri: bp.subMateri,
      tujuanPembelajaran: `Peserta didik ${kelas} mampu memahami, menganalisis, dan menerapkan ${bp.judulBab.toLowerCase()} (${bp.subMateri})${prosesSuffix} secara kritis dan bertanggung jawab.`,
      jp,
      kegiatanPendahuluan: pertemuanList[0]?.pendahuluan || 'Salam, doa, apersepsi bermakna, dan pertanyaan pemantik.',
      kegiatanInti: `${pertemuanList.map((p) => `Pertemuan ${p.pertemuanKe} (${p.jpAlokasi} JP — ${p.fokusMateri}): ${p.intiMemahami} ${p.intiMengaplikasi} ${p.intiMerefleksi}`).join(' | ')}`,
      kegiatanPenutup: pertemuanList[pertemuanList.length - 1]?.penutup || 'Refleksi bersama, asesmen formatif, dan rencana tindak lanjut.',
      diferensiasi: `Konten: penyediaan bahan bacaan visual/teks bertingkat pada ${bp.judulBab}; Proses: pendampingan terbimbing bagi murid butuh bimbingan dan eksplorasi HOTS bagi murid mahir; Produk: kebebasan memilih laporan tertulis, infografis, atau presentasi praktik.`,
      rubrikAsesmen: 'Ketepatan Penguasaan Konsep (40%), Ketajaman Analisis & Aplikasi LKPD (35%), Kolaborasi, Sikap & Komunikasi Presentasi (25%).',
      bahanBacaan: {
        konsepInti: bp.konsepInti,
        uraianMendalam: bp.uraian,
        contohPenerapan: bp.contoh,
        langkahKerja: bp.langkahKerja,
        glosarium: bp.glosarium,
      },
      pertemuanList,
    };
  });
}

export function reconcileBabJpsToTotal<T extends { jp: number }>(
  babs: T[],
  targetTotalJp: number
): T[] {
  if (babs.length === 0) return babs;
  const safeTarget = Math.max(babs.length, Math.round(targetTotalJp));
  const currentTotal = babs.reduce((s, b) => s + Math.max(1, b.jp), 0);
  if (currentTotal === safeTarget) {
    return babs.map((b) => ({ ...b, jp: Math.max(1, b.jp) }));
  }

  const exactJps = babs.map((b) =>
    Math.max(1, Math.round((Math.max(1, b.jp) / Math.max(1, currentTotal)) * safeTarget))
  );
  let diff = safeTarget - exactJps.reduce((s, v) => s + v, 0);
  let cursor = exactJps.length - 1;
  while (diff !== 0 && exactJps.length > 0) {
    if (diff > 0) {
      exactJps[cursor] += 1;
      diff -= 1;
    } else if (exactJps[cursor] > 1) {
      exactJps[cursor] -= 1;
      diff += 1;
    }
    cursor = cursor > 0 ? cursor - 1 : exactJps.length - 1;
    if (diff < 0 && exactJps.every((v) => v <= 1)) break;
  }

  return babs.map((b, idx) => ({
    ...b,
    jp: exactJps[idx],
  }));
}

export function synthesizeRichReadingMaterial(
  judulBab: string,
  subMateri: string,
  elemenCp: string,
  mapel: string,
  fase: string,
  kelas: string,
  tujuanPembelajaran?: string
): RichReadingMaterial {
  const cleanJudul = judulBab.trim() || `Materi Pokok ${mapel}`;
  const cleanSub = subMateri.trim() || `Konsep inti, prinsip penerapan, dan studi kasus ${cleanJudul}`;
  const cleanEl = elemenCp.trim() || `Pemahaman Konsep ${mapel}`;
  const subParts = cleanSub
    .split(/;\s*/)
    .map((s) => s.replace(/^\d+\)\s*/, '').trim())
    .filter(Boolean);
  const point1 = subParts[0] || `Konsep dasar ${cleanJudul}`;
  const point2 = subParts[1] || `Analisis dan penerapan ${cleanJudul}`;
  const point3 = subParts[2] || `Pemecahan masalah dan refleksi ${cleanJudul}`;

  return {
    konsepInti: `Pembahasan "${cleanJudul}" pada mata pelajaran ${mapel} (${fase} · ${kelas}) berfokus pada penguasaan elemen ${cleanEl} melalui penguatan konsep (${point1}), pendalaman aplikasi (${point2}), serta pembiasaan berpikir kritis dalam konteks nyata (${point3}).${tujuanPembelajaran ? ` Target kompetensi: ${tujuanPembelajaran}` : ''}`,
    uraianMendalam: [
      `1. Landasan Konseptual (${point1}): Pada tahap awal mempelajari ${cleanJudul}, peserta didik ${kelas} membangun pemahaman utuh mengenai istilah kunci, definisi operasional, dan struktur materi dalam lingkup elemen ${cleanEl}. Penguasaan konsep awal ini memastikan peserta didik mampu menghubungkan pengetahuan sebelumnya dengan materi baru secara bermakna.`,
      `2. Pendalaman Analisis & Prosedur (${point2}): Setelah memahami fondasi teori, pembelajaran diarahkan pada penelaahan hubungan sebab-akibat, pola, serta prosedur kerja yang berlaku pada ${cleanJudul}. Melalui diskusi kelompok terbimbing dan pengerjaan LKPD berdiferensiasi, peserta didik dilatih menguji pemahaman melalui contoh kasus nyata di lingkungan sekolah dan masyarakat.`,
      `3. Penerapan & Refleksi Bermakna (${point3}): Pada tahap penguatan akhir, peserta didik mengaplikasikan kompetensi ${cleanJudul} untuk merumuskan solusi atau menyajikan karya terapan secara mandiri maupun kolaboratif, kemudian merefleksikan manfaat penguasaan materi tersebut bagi kehidupan sehari-hari.`,
    ],
    contohPenerapan: `Studi kasus kontekstual ${kelas} pada materi ${cleanJudul}: peserta didik mengamati situasi nyata yang berkaitan dengan ${point1} dan ${point2}, mendiskusikan alternatif penyelesaian menggunakan langkah kerja ${mapel}, serta mempresentasikan kesimpulan berbasis bukti.`,
    langkahKerja: [
      `Amati stimulus atau permasalahan nyata yang berkaitan dengan ${cleanJudul} (${point1}).`,
      `Lakukan penyelidikan atau latihan terstruktur pada sub-materi ${point2} bersama kelompok.`,
      `Susun simpulan dan sajikan hasil pemahaman mengenai ${point3} untuk mendapatkan umpan balik.`,
    ],
    glosarium: [
      {
        istilah: cleanJudul,
        definisi: `Topik utama pembelajaran ${mapel} pada ${kelas} yang menguatkan kompetensi ${cleanEl}.`,
      },
      {
        istilah: cleanEl,
        definisi: `Elemen resmi Capaian Pembelajaran ${mapel} (${fase}) yang menjadi payung kompetensi materi ini.`,
      },
      {
        istilah: point1,
        definisi: `Komponen sub-materi kunci yang harus dikuasai peserta didik sebelum melangkah ke tahap analisis lanjutan.`,
      },
    ],
  };
}

export function buildSemesterBabSet(
  jenjang: Jenjang,
  fase: string,
  kelas: string,
  mataPelajaran: string,
  semester: Semester,
  targetCount: number,
  jpPerMingguOverride?: number,
  semesterTotalJpOverride?: number
): RichBabUnit[] {
  const safeCount = Math.max(1, Math.min(16, Math.round(targetCount)));
  const safeMapel = mataPelajaran.trim() || 'Mata Pelajaran Kurikulum Merdeka';
  const profile = resolveKepka046SubjectProfile(safeMapel, jenjang, fase);
  const alloc = resolveCurriculumAllocation(jenjang, fase, kelas, safeMapel, semester);
  const jpPerMinggu =
    jpPerMingguOverride && jpPerMingguOverride > 0 ? jpPerMingguOverride : alloc.jpPerMinggu;
  const targetSemesterJp =
    semesterTotalJpOverride && semesterTotalJpOverride > 0
      ? semesterTotalJpOverride
      : jpPerMinggu * EFFECTIVE_WEEKS_PER_SEMESTER;

  const fullCatalog = getCurriculumBabCatalog(
    jenjang,
    fase,
    kelas,
    safeMapel,
    jpPerMinggu,
    targetSemesterJp
  );
  const semPreferred = fullCatalog.filter((b) => b.semester === semester);
  const otherSem = fullCatalog.filter((b) => b.semester !== semester);
  const combinedPool = [...semPreferred, ...otherSem];

  const jps = distributeJpEvenly(safeCount, targetSemesterJp);
  const prosesSuffix = profile.integrasiKeterampilanProses
    ? ' secara terpadu dengan Keterampilan Proses inkuiri ilmiah'
    : '';

  return Array.from({ length: safeCount }, (_, idx) => {
    const jp = jps[idx];
    const babLabel = `Bab ${idx + 1}`;
    if (idx < combinedPool.length) {
      const base = combinedPool[idx];
      const pertemuanList = buildPertemuanListForBab(
        base.judulBab,
        base.subMateri,
        jp,
        jpPerMinggu
      );
      return {
        ...base,
        id: `bab-gen-${semester.toLowerCase()}-${idx + 1}`,
        babLabel,
        semester,
        jp,
        kegiatanPendahuluan: pertemuanList[0]?.pendahuluan || base.kegiatanPendahuluan,
        kegiatanInti: `${pertemuanList
          .map(
            (p) =>
              `Pertemuan ${p.pertemuanKe} (${p.jpAlokasi} JP — ${p.fokusMateri}): ${p.intiMemahami} ${p.intiMengaplikasi} ${p.intiMerefleksi}`
          )
          .join(' | ')}`,
        kegiatanPenutup:
          pertemuanList[pertemuanList.length - 1]?.penutup || base.kegiatanPenutup,
        pertemuanList,
      };
    }

    const elemenCp =
      profile.elemenResmi[idx % Math.max(1, profile.elemenResmi.length)] ||
      'Pemahaman Konsep';
    const judulBab = `Pendalaman & Proyek Terapan ${elemenCp} (Unit ${idx + 1})`;
    const subMateri = `1) Penguatan konsep inti ${elemenCp}; 2) Analisis masalah kontekstual ${safeMapel}; 3) Proyek aplikasi & presentasi karya ${kelas}`;
    const tujuanPembelajaran = `Peserta didik ${kelas} mampu memahami, menganalisis, dan menerapkan ${judulBab.toLowerCase()} (${subMateri})${prosesSuffix} secara kritis dan bertanggung jawab.`;
    const pertemuanList = buildPertemuanListForBab(judulBab, subMateri, jp, jpPerMinggu);
    const bahanBacaan = synthesizeRichReadingMaterial(
      judulBab,
      subMateri,
      elemenCp,
      safeMapel,
      fase,
      kelas,
      tujuanPembelajaran
    );

    return {
      id: `bab-gen-${semester.toLowerCase()}-${idx + 1}`,
      babLabel,
      judulBab,
      semester,
      elemenCp,
      subMateri,
      tujuanPembelajaran,
      jp,
      kegiatanPendahuluan:
        pertemuanList[0]?.pendahuluan || 'Salam, doa, apersepsi bermakna, dan pertanyaan pemantik.',
      kegiatanInti: `${pertemuanList
        .map(
          (p) =>
            `Pertemuan ${p.pertemuanKe} (${p.jpAlokasi} JP — ${p.fokusMateri}): ${p.intiMemahami} ${p.intiMengaplikasi} ${p.intiMerefleksi}`
        )
        .join(' | ')}`,
      kegiatanPenutup:
        pertemuanList[pertemuanList.length - 1]?.penutup ||
        'Refleksi bersama, asesmen formatif, dan rencana tindak lanjut.',
      diferensiasi: `Konten: penyediaan bahan bacaan bertingkat pada ${judulBab}; Proses: pendampingan bertahap & eksplorasi HOTS; Produk: laporan tertulis, infografis, atau presentasi praktik.`,
      rubrikAsesmen:
        'Ketepatan Penguasaan Konsep (40%), Ketajaman Analisis & Aplikasi LKPD (35%), Kolaborasi, Sikap & Komunikasi Presentasi (25%).',
      bahanBacaan,
      pertemuanList,
    };
  });
}

export function getActiveSemesterRichBabs(
  jenjang: Jenjang,
  fase: string,
  kelas: string,
  mataPelajaran: string,
  semester: Semester,
  jpPerMingguOverride?: number,
  semesterTotalJpOverride?: number,
  userCustomBabs?: BabUnitEntry[]
): RichBabUnit[] {
  const catalog = getCurriculumBabCatalog(
    jenjang,
    fase,
    kelas,
    mataPelajaran,
    jpPerMingguOverride,
    semesterTotalJpOverride
  );
  const semesterCatalog = catalog.filter((b) => b.semester === semester);

  if (!userCustomBabs || userCustomBabs.length === 0) {
    return semesterCatalog;
  }

  const safeMapel = mataPelajaran.trim() || 'Mata Pelajaran Kurikulum Merdeka';
  const safeJpPerWeek = jpPerMingguOverride && jpPerMingguOverride > 0 ? jpPerMingguOverride : 3;
  const extendedPool = [...semesterCatalog, ...catalog.filter((b) => b.semester !== semester)];

  return userCustomBabs.map((u, idx) => {
    const template = extendedPool[idx];
    const resolvedJudul =
      (u.judulBab || '').trim() ||
      template?.judulBab ||
      `Materi Pokok ${u.babLabel || `Bab ${idx + 1}`} (${safeMapel})`;
    const resolvedSub =
      (u.subMateri || '').trim() ||
      template?.subMateri ||
      `1) Konsep inti ${resolvedJudul}; 2) Analisis & latihan terstruktur; 3) Aplikasi kontekstual ${kelas}`;
    const resolvedElemen =
      (u.elemenCp || '').trim() ||
      template?.elemenCp ||
      catalog[idx % Math.max(1, catalog.length)]?.elemenCp ||
      'Pemahaman Konsep';
    const resolvedTp =
      (u.tujuanPembelajaran || '').trim() ||
      template?.tujuanPembelajaran ||
      `Peserta didik ${kelas} mampu memahami, menganalisis, dan menerapkan ${resolvedJudul.toLowerCase()} secara kritis dan bertanggung jawab.`;
    const jp = Math.max(1, u.jp || template?.jp || safeJpPerWeek * 2);

    const matchesTemplateTopic =
      Boolean(template) &&
      resolvedJudul === template.judulBab &&
      resolvedSub === template.subMateri;

    const bahanBacaan = matchesTemplateTopic && template
      ? template.bahanBacaan
      : synthesizeRichReadingMaterial(
          resolvedJudul,
          resolvedSub,
          resolvedElemen,
          safeMapel,
          fase,
          kelas,
          resolvedTp
        );

    const pertemuanList = buildPertemuanListForBab(resolvedJudul, resolvedSub, jp, safeJpPerWeek);

    return {
      id: u.id || `bab-custom-${idx + 1}`,
      babLabel: (u.babLabel || '').trim() || `Bab ${idx + 1}`,
      judulBab: resolvedJudul,
      semester,
      elemenCp: resolvedElemen,
      subMateri: resolvedSub,
      tujuanPembelajaran: resolvedTp,
      jp,
      kegiatanPendahuluan:
        (u.kegiatanPendahuluan || '').trim() ||
        pertemuanList[0]?.pendahuluan ||
        'Salam, doa, apersepsi bermakna, dan pertanyaan pemantik.',
      kegiatanInti:
        (u.kegiatanInti || '').trim() ||
        `${pertemuanList
          .map(
            (p) =>
              `Pertemuan ${p.pertemuanKe} (${p.jpAlokasi} JP — ${p.fokusMateri}): ${p.intiMemahami} ${p.intiMengaplikasi} ${p.intiMerefleksi}`
          )
          .join(' | ')}`,
      kegiatanPenutup:
        (u.kegiatanPenutup || '').trim() ||
        pertemuanList[pertemuanList.length - 1]?.penutup ||
        'Refleksi bersama, asesmen formatif, dan rencana tindak lanjut.',
      diferensiasi:
        (u.diferensiasi || '').trim() ||
        `Konten: variasi teks dan media visual ${resolvedJudul}; Proses: pendampingan bertahap sesuai kesiapan murid; Produk: laporan, infografis, atau presentasi praktik.`,
      rubrikAsesmen:
        (u.rubrikAsesmen || '').trim() ||
        'Ketepatan Penguasaan Konsep (40%), Analisis & Aplikasi LKPD (35%), Kolaborasi & Presentasi (25%).',
      bahanBacaan,
      pertemuanList,
    };
  });
}

export function buildSyncedPromesRows(
  babs: RichBabUnit[] | BabUnitEntry[],
  monthsConfig: ProtaMonthConfig[],
  jpPerMinggu: number
): Array<{ no: string; uraian: string; jp: string; jpNumber: number; cells: string[] }> {
  const safeMonths = monthsConfig.slice(0, 6);
  // Build 30 calendar week slots: 6 months x 5 weeks
  // Mark unusable / blocked slots per month:
  // - Weeks beyond month.jumlahMinggu (e.g. week 5 in a 4-week month) => '' (inactive)
  // - mingguTidakEfektif slots => 'STS', 'SAS', or 'LIBUR' based on keteranganTidakEfektif
  const blockedLabels = new Array<string>(30).fill('');
  const effectiveSlots: number[] = [];

  safeMonths.forEach((m, mIdx) => {
    const totalWeeks = Math.max(1, Math.min(5, m.jumlahMinggu || 4));
    const nonEff = Math.max(0, Math.min(totalWeeks, m.mingguTidakEfektif || 0));
    const ket = (m.keteranganTidakEfektif || '').toLowerCase();
    const isStsMonth = ket.includes('sts') || ket.includes('tengah semester');
    const isSasMonth = ket.includes('sas') || ket.includes('sat') || ket.includes('akhir semester');

    // Determine which week indices (0..totalWeeks-1) in this month are blocked
    const blockedInMonth = new Set<number>();
    if (nonEff > 0) {
      if (mIdx === 0 && ket.includes('mpls')) {
        // Awal semester: block first N weeks
        for (let w = 0; w < nonEff; w += 1) blockedInMonth.add(w);
      } else if (isStsMonth && nonEff === 1) {
        // Tengah semester: block middle week (week 3 -> idx 2)
        blockedInMonth.add(Math.min(2, totalWeeks - 1));
      } else if (isSasMonth) {
        // Akhir semester: first blocked week is SAS, remaining blocked are LIBUR
        for (let w = totalWeeks - nonEff; w < totalWeeks; w += 1) blockedInMonth.add(w);
      } else {
        // Middle/end non-effective weeks
        const start = Math.max(0, totalWeeks - nonEff);
        for (let w = start; w < totalWeeks; w += 1) blockedInMonth.add(w);
      }
    }

    let markedSasOnce = false;
    for (let w = 0; w < 5; w += 1) {
      const slotIdx = mIdx * 5 + w;
      if (w >= totalWeeks) {
        blockedLabels[slotIdx] = '';
      } else if (blockedInMonth.has(w)) {
        if (isStsMonth) {
          blockedLabels[slotIdx] = 'STS';
        } else if (isSasMonth && !markedSasOnce) {
          blockedLabels[slotIdx] = 'SAS';
          markedSasOnce = true;
        } else {
          blockedLabels[slotIdx] = 'LIBUR';
        }
      } else {
        effectiveSlots.push(slotIdx);
      }
    }
  });

  const safeJpPerWeek = Math.max(1, jpPerMinggu);
  const totalEffWeeks = effectiveSlots.length;
  const targetTotalJp = totalEffWeeks * safeJpPerWeek;
  const rawBabSum = babs.reduce((s, b) => s + Math.max(1, b.jp), 0) || 1;

  // Ensure exact parity: distribute targetTotalJp proportionally across active babs
  const exactJps = babs.map((b) => Math.max(1, Math.round((Math.max(1, b.jp) / rawBabSum) * targetTotalJp)));
  const currentSum = exactJps.reduce((s, v) => s + v, 0);
  if (exactJps.length > 0 && currentSum !== targetTotalJp) {
    exactJps[exactJps.length - 1] = Math.max(1, exactJps[exactJps.length - 1] + (targetTotalJp - currentSum));
  }

  // Partition effectiveSlots across the babs sequentially without leaving effective weeks empty
  let cursor = 0;
  let remainingEff = totalEffWeeks;
  let remainingJp = targetTotalJp;

  return babs.map((b, idx) => {
    const babJp = exactJps[idx] ?? b.jp;
    const isLast = idx === babs.length - 1;
    const idealWeeks = isLast
      ? remainingEff
      : Math.max(
          1,
          Math.min(
            remainingEff - (babs.length - 1 - idx),
            Math.round((babJp / Math.max(1, remainingJp)) * remainingEff)
          )
        );
    const cells = blockedLabels.map((lbl) => lbl);
    for (let k = 0; k < idealWeeks && cursor < effectiveSlots.length; k += 1) {
      cells[effectiveSlots[cursor]] = 'JP';
      cursor += 1;
    }
    remainingEff = Math.max(0, remainingEff - idealWeeks);
    remainingJp = Math.max(0, remainingJp - babJp);

    return {
      no: String(idx + 1),
      uraian: `${b.babLabel}: ${b.judulBab} — ${b.tujuanPembelajaran}`,
      jp: `${babJp} JP`,
      jpNumber: babJp,
      cells,
    };
  });
}

export function buildProportionalExamQuestions(
  babs: Array<BabUnitEntry | RichBabUnit>,
  mapel: string,
  kelas: string
): ExamQuestionItem[] {
  const levels: Array<'C1' | 'C2' | 'C3' | 'C4' | 'C5' | 'C6'> = ['C1', 'C2', 'C3', 'C4', 'C5', 'C6'];
  const letters = ['A', 'B', 'C', 'D'] as const;
  const questions: ExamQuestionItem[] = [];
  let qNo = 1;

  const formatOptionsWithCorrect = (
    correctIndex: number,
    correctText: string,
    distractors: [string, string, string]
  ): { formatted: string; keyLetter: string } => {
    const slots = [...distractors];
    slots.splice(correctIndex % 4, 0, correctText);
    return {
      formatted: slots.map((txt, idx) => `${letters[idx]}. ${txt}`).join('\n'),
      keyLetter: letters[correctIndex % 4],
    };
  };

  // 2 Pilihan Ganda + 1 Uraian per Bab => covers EVERY active Bab proportionally!
  babs.forEach((b, bIdx) => {
    const subParts = b.subMateri
      .split(/;\s*/)
      .map((s) => s.replace(/^\d+\)\s*/, '').trim())
      .filter(Boolean);
    const focusA = subParts[0] || b.judulBab;
    const focusB = subParts[1] || b.elemenCp || b.judulBab;
    const focusC = subParts[2] || `penerapan ${b.judulBab}`;

    // PG 1 (Pemahaman / Penerapan) — rotated key across A/B/C/D
    const pg1 = formatOptionsWithCorrect(
      bIdx % 4,
      `Memahami dan menerapkan prinsip ${focusA} yang selaras dengan elemen ${b.elemenCp} pada konteks ${b.judulBab}.`,
      [
        `Menghafal istilah ${b.judulBab} secara terpisah tanpa memahami keterkaitan konsep dan contoh penerapannya.`,
        `Mengabaikan prosedur ${focusA} karena dianggap tidak berhubungan dengan capaian ${mapel}.`,
        `Menggunakan asumsi pribadi tanpa verifikasi konsep dasar ${b.elemenCp}.`,
      ]
    );
    questions.push({
      id: `q-auto-pg1-${bIdx}`,
      nomor: String(qNo),
      babTp: `${b.babLabel}: ${b.judulBab}`,
      indikatorSoal: `Disajikan konteks ${mapel} (${kelas}), peserta didik dapat mengidentifikasi konsep inti ${focusA}.`,
      levelKognitif: levels[(bIdx * 2) % 3], // C1/C2/C3
      bentukSoal: 'Pilihan Ganda',
      naskahSoal: `Pada pembelajaran ${b.babLabel} (${b.judulBab}), pernyataan manakah yang paling tepat menggambarkan penguasaan ${focusA}?\n${pg1.formatted}`,
      kunciJawaban: `${pg1.keyLetter} (Skor 1 — Pemahaman ${focusA})`,
      skorMaksimal: 1,
    });
    qNo += 1;

    // PG 2 (Analisis / Evaluasi) — rotated key shifted from PG 1
    const pg2 = formatOptionsWithCorrect(
      (bIdx + 1) % 4,
      `Menganalisis keterkaitan bukti dan prinsip ${b.elemenCp} dalam ${focusB}, lalu merumuskan kesimpulan logis sesuai fakta.`,
      [
        `Langsung menyimpulkan hasil tanpa meninjau kembali kesesuaian data terhadap konsep ${focusB}.`,
        `Menyalin jawaban kelompok lain tanpa melakukan pemeriksaan langkah kerja ${b.judulBab}.`,
        `Mengabaikan ketidaksesuaian temuan di lapangan terhadap tujuan pembelajaran ${b.babLabel}.`,
      ]
    );
    questions.push({
      id: `q-auto-pg2-${bIdx}`,
      nomor: String(qNo),
      babTp: `${b.babLabel}: ${b.judulBab}`,
      indikatorSoal: `Disajikan studi kasus terkait ${b.judulBab}, peserta didik mampu menganalisis hubungan konsep ${focusB}.`,
      levelKognitif: levels[2 + (bIdx % 3)], // C3/C4/C5
      bentukSoal: 'Pilihan Ganda',
      naskahSoal: `Seorang peserta didik ${kelas} menelaah kasus ${focusB} pada materi ${b.judulBab}. Langkah analisis yang paling tepat agar simpulan valid adalah...\n${pg2.formatted}`,
      kunciJawaban: `${pg2.keyLetter} (Skor 1 — Analisis ${focusB})`,
      skorMaksimal: 1,
    });
    qNo += 1;
  });

  // Uraian covering every active Bab
  babs.forEach((b, bIdx) => {
    const subParts = b.subMateri
      .split(/;\s*/)
      .map((s) => s.replace(/^\d+\)\s*/, '').trim())
      .filter(Boolean);
    const focusC = subParts[2] || subParts[0] || b.judulBab;
    questions.push({
      id: `q-auto-uraian-${bIdx}`,
      nomor: String(qNo),
      babTp: `${b.babLabel}: ${b.judulBab}`,
      indikatorSoal: `Peserta didik mampu menguraikan analisis pemecahan masalah berbasis ${b.judulBab} (${focusC}) secara runtut.`,
      levelKognitif: bIdx % 2 === 0 ? 'C4' : 'C5',
      bentukSoal: 'Uraian',
      naskahSoal: `Jelaskan konsep inti dari ${b.babLabel} (${b.judulBab}) khususnya pada aspek ${focusC}, lalu berikan satu contoh penerapan nyata dalam kehidupan sehari-hari beserta alasan logisnya!`,
      kunciJawaban: `Skor 4: Konsep ${b.judulBab} (${focusC}) dijelaskan akurat, contoh nyata relevan, dan argumentasi logis lengkap; Skor 3: Konsep tepat namun contoh/alasan kurang rinci; Skor 2: Konsep dasar benar namun contoh belum tepat; Skor 1: Jawaban sangat terbatas.`,
      skorMaksimal: 4,
    });
    qNo += 1;
  });

  return questions;
}
