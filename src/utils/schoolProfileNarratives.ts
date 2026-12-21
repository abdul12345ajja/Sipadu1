import type { SchoolLocationType } from '../types/schoolAdmin.ts';

export interface SchoolLocationOption {
  value: Exclude<SchoolLocationType, ''>;
  label: string;
  shortDesc: string;
  kokurikulerTheme1: string;
  kokurikulerTheme2: string;
  swotOpportunity: string;
  swotThreat: string;
}

export const SCHOOL_LOCATION_OPTIONS: readonly SchoolLocationOption[] = [
  {
    value: 'perkotaan',
    label: 'Tengah Kota / Perkotaan',
    shortDesc:
      'Akses transportasi & internet sangat baik, orang tua beragam (ASN/karyawan/wiraswasta), fokus penguatan literasi digital & tantangan gawai.',
    kokurikulerTheme1: 'Literasi Digital Sehat, Etika Bermedia Sosial & Kewargaan Kota',
    kokurikulerTheme2: 'Gaya Hidup Berkelanjutan & Inovasi Pengelolaan Sampah Perkotaan',
    swotOpportunity:
      'Akses jaringan internet dan fasilitas pendidikan kota yang sangat memadai, dukungan orang tua berlatar belakang ASN, karyawan, dan wiraswasta yang melek informasi, serta kemudahan bermitra dengan perpustakaan daerah, kampus, dan dunia usaha setempat.',
    swotThreat:
      'Tingginya paparan gawai, permainan daring, dan konten media sosial tanpa pendampingan ketat di rumah, risiko gaya hidup konsumtif, serta keterbatasan ruang bermain terbuka alami di lingkungan perkotaan.',
  },
  {
    value: 'semi_perkotaan',
    label: 'Pinggir Kota / Semi-Perkotaan',
    shortDesc:
      'Akses cukup mudah, orang tua pekerja harian/pedagang/swasta, fokus pendampingan belajar merata & pojok baca.',
    kokurikulerTheme1: 'Kewirausahaan Sederhana & Literasi Finansial Anak',
    kokurikulerTheme2: 'Gerakan Pojok Baca, Kebersihan Lingkungan & Gotong Royong',
    swotOpportunity:
      'Akses jalan dan transportasi menuju satuan pendidikan relatif lancar, kedekatan dengan pusat ekonomi lokal yang mendukung proyek kontekstual, serta partisipasi aktif warga dan komite dalam penguatan pojok baca serta pendampingan belajar siswa.',
    swotThreat:
      'Kesibukan jam kerja orang tua sebagai pekerja harian, pedagang, atau karyawan swasta yang membatasi waktu pendampingan belajar di rumah serta kesenjangan ketersediaan buku bacaan dan perangkat belajar antarkeluarga.',
  },
  {
    value: 'pedesaan',
    label: 'Pedesaan / Pertanian–Perkebunan',
    shortDesc:
      'Lingkungan asri gotong royong tinggi, orang tua petani/pekebun, akses buku bacaan di rumah terbatas sehingga bertumpu pada sekolah.',
    kokurikulerTheme1: 'Pertanian Ramah Lingkungan, Ketahanan Pangan & Kearifan Lokal',
    kokurikulerTheme2: 'Gaya Hidup Berkelanjutan & Penguatan Pojok Baca Pedesaan',
    swotOpportunity:
      'Lingkungan satuan pendidikan yang asri, tenang, dan kondusif, tradisi gotong royong masyarakat pedesaan yang kuat, serta kekayaan sumber belajar alam di sektor pertanian dan perkebunan sekitar.',
    swotThreat:
      'Terbatasnya akses buku bacaan dan variasi bahan literasi di rumah sehingga peserta didik sangat bertumpu pada perpustakaan sekolah, fluktuasi kualitas jaringan internet, serta keterlibatan siswa membantu orang tua pada musim panen.',
  },
  {
    value: 'jalan_raya',
    label: 'Pinggir Jalan Raya Utama',
    shortDesc:
      'Akses mudah namun perlu perhatian ekstra pada keselamatan gerbang, penataan kebisingan, dan kedisiplinan lalu lintas siswa.',
    kokurikulerTheme1: 'Budaya Keselamatan Berlalu Lintas & Peduli Sesama di Ruang Publik',
    kokurikulerTheme2: 'Sekolah Sehat, Peredaman Kebisingan & Penghijauan Lingkungan',
    swotOpportunity:
      'Lokasi strategis di tepi jalur utama sehingga memudahkan akses transportasi peserta didik, pendidik, dan layanan distribusi buku/logistik pendidikan, serta meningkatkan keterhubungan dengan fasilitas layanan publik dan kepolisian/dishub untuk edukasi lalu lintas.',
    swotThreat:
      'Tingginya potensi bahaya kecelakaan lalu lintas saat jam datang dan pulang sekolah, paparan kebisingan serta debu kendaraan yang memengaruhi konsentrasi belajar, dan tuntutan kedisiplinan pengawasan gerbang yang lebih ketat.',
  },
  {
    value: 'pesisir_terpencil',
    label: 'Daerah Pesisir / Terpencil / Kepulauan',
    shortDesc:
      'Akses terbatas, butuh konteks kemaritiman/lingkungan lokal, serta penguatan sarana fisik dan literasi dasar.',
    kokurikulerTheme1: 'Wawasan Kemaritiman, Konservasi Pesisir & Kearifan Bahari',
    kokurikulerTheme2: 'Tangguh Bencana Lokal & Penguatan Literasi–Numerasi Dasar',
    swotOpportunity:
      'Kekayaan ekosistem pesisir, bahari, atau alam lokal yang autentik sebagai laboratorium belajar kontekstual, solidaritas masyarakat setempat yang erat, serta peluang afirmasi sarana prasarana dan program literasi dasar dari pemerintah.',
    swotThreat:
      'Keterbatasan akses transportasi dan konektivitas internet, tantangan cuaca musiman yang memengaruhi kehadiran siswa, kerentanan kondisi sarana fisik akibat korosi/cuaca, serta minimnya sumber bacaan tambahan di luar sekolah.',
  },
] as const;

export function getSchoolLocationOption(
  value: SchoolLocationType | undefined
): SchoolLocationOption | undefined {
  if (!value) return undefined;
  return SCHOOL_LOCATION_OPTIONS.find((opt) => opt.value === value);
}

export interface SchoolContextNarrativeParams {
  lokasiSekolah?: SchoolLocationType;
  catatanLokasiSekolah?: string;
  schoolName: string;
  satuanLabel: string;
  komiteLabel: string;
  locationLine: string;
  jumlahSiswa: number;
  jumlahRombel: number;
  teacherCountDisplay: string;
  tahunAjaran: string;
}

export interface SchoolContextNarratives {
  locationLabel: string;
  hasCustomLocation: boolean;
  scalePhrase: string;
  kspKarakteristik: string;
  kspRaporCatatan: string;
  swotOpportunity: string;
  swotThreat: string;
  kspKokurikulerIntro: string;
  kokurikulerThemes: {
    theme1: string;
    theme2: string;
    focus1: string;
    focus2: string;
  };
  rkjmLatarBelakang: string;
  rkjmGambaranUmum: string;
  rktPotretAwal: string;
  rktPrioritasLingkungan: string;
  edsAkarMasalahBullets: string[];
  edsCatatanLingkungan: string;
  edsTableAkarMasalah: {
    literasi: string;
    literasiTl: string;
    numerasi: string;
    numerasiTl: string;
    karakter: string;
    karakterTl: string;
    pembelajaran: string;
    pembelajaranTl: string;
  };
}

export function buildSchoolContextNarratives(
  params: SchoolContextNarrativeParams
): SchoolContextNarratives {
  const {
    lokasiSekolah,
    catatanLokasiSekolah,
    schoolName,
    satuanLabel,
    komiteLabel,
    locationLine,
    jumlahSiswa,
    jumlahRombel,
    teacherCountDisplay,
    tahunAjaran,
  } = params;

  const satuanLower = satuanLabel.toLowerCase();
  const noteClean = (catatanLokasiSekolah || '').trim();
  const noteSentence = noteClean ? ` Catatan kondisi setempat: ${noteClean.replace(/\.+$/, '')}.` : '';
  const siswaPhrase = jumlahSiswa > 0 ? `${jumlahSiswa} peserta didik` : 'seluruh peserta didik';
  const rombelPhrase =
    jumlahRombel > 0 ? `yang tersebar pada ${jumlahRombel} rombongan belajar` : 'di seluruh rombongan belajar';
  const scalePhrase =
    jumlahSiswa > 0 && jumlahRombel > 0
      ? `${jumlahSiswa} peserta didik dalam ${jumlahRombel} rombongan belajar`
      : jumlahSiswa > 0
        ? `${jumlahSiswa} peserta didik`
        : jumlahRombel > 0
          ? `${jumlahRombel} rombongan belajar`
          : `seluruh warga ${satuanLower}`;

  const opt = getSchoolLocationOption(lokasiSekolah);
  if (!opt) {
    return {
      locationLabel: 'Umum / Belum Dipilih',
      hasCustomLocation: false,
      scalePhrase,
      kspKarakteristik: `${schoolName} yang berlokasi di ${locationLine} melayani ${siswaPhrase} ${rombelPhrase} dengan dukungan lingkungan sosial, budaya, dan geografis yang kondusif untuk pengembangan potensi akademik maupun nonakademik. Keragaman latar belakang keluarga dikelola secara inklusif melalui pembelajaran berdiferensiasi serta kemitraan aktif bersama orang tua dan ${komiteLabel}.${noteSentence}`,
      kspRaporCatatan: `Berdasarkan hasil evaluasi Rapor Pendidikan dan Perencanaan Berbasis Data (PBD), ${schoolName} memprioritaskan program peningkatan mutu pada tiga pilar utama, yaitu penguatan kemampuan literasi membaca teks informasi dan sastra, penguatan numerasi pemecahan masalah kontekstual, serta pemeliharaan iklim keamanan, kebinekaan, dan karakter peserta didik.${noteSentence}`,
      swotOpportunity: `Dukungan penuh kebijakan Kurikulum Merdeka, aktivasi Komunitas Belajar, kemitraan orang tua, dunia usaha/masyarakat, dan pembinaan intensif dari pengawas pembina.${noteSentence}`,
      swotThreat: `Kesenjangan literasi digital di lingkungan keluarga, paparan gawai yang kurang terkontrol, serta dinamika perubahan sosial-budaya peserta didik di luar jam belajar.`,
      kspKokurikulerIntro: `Kegiatan kokurikuler dilaksanakan secara lintas disiplin ilmu untuk menguatkan delapan dimensi profil lulusan serta nilai karakter kebangsaan dan keagamaan. Pelaksanaannya dijadwalkan secara terstruktur melalui sistem blok atau reguler terpadu disertai pameran/gelar karya pada akhir projek.`,
      kokurikulerThemes: {
        theme1: 'Gaya Hidup Berkelanjutan & Peduli Lingkungan',
        theme2: 'Kearifan Lokal & Kebinekaan Indonesia',
        focus1: 'Beriman, Gotong Royong, Kreatif',
        focus2: 'Berkebinekaan Global, Bernalar Kritis',
      },
      rkjmLatarBelakang: `Perubahan kebijakan pendidikan nasional, dinamika kebutuhan ${siswaPhrase} ${rombelPhrase}, serta tuntutan peningkatan capaian literasi, numerasi, dan karakter menuntut ${schoolName} memiliki peta jalan pembangunan yang terukur dalam rentang empat tahun. Perencanaan jangka menengah berbasis data Rapor Pendidikan memastikan setiap program dan penganggaran selaras dengan akar masalah yang paling berdampak terhadap kualitas belajar peserta didik.${noteSentence}`,
      rkjmGambaranUmum: `Berdasarkan hasil refleksi dan analisis kebutuhan ${schoolName} (${scalePhrase}), fokus pembangunan empat tahunan diarahkan pada penguatan pembelajaran mendalam, transformasi kepemimpinan instruksional, revitalisasi budaya baca-tulis-hitung, serta digitalisasi tata kelola administrasi dan pelaporan keuangan.`,
      rktPotretAwal: `Pelaksanaan program kerja ${schoolName} pada Tahun Pelajaran ${tahunAjaran} melayani ${scalePhrase} dan berfokus pada lima pilar utama: (1) Kurikulum & Pembelajaran Mendalam, (2) Penguatan Karakter & Kesiswaan, (3) Supervisi Klinis & Penilaian Kinerja Guru (PKG), (4) Asesmen Mutu Satuan Pendidikan, serta (5) Tata Kelola Sarana Prasarana & Keuangan BOS yang transparan.${noteSentence}`,
      rktPrioritasLingkungan: `Menerapkan pencatatan kas, pajak, dan arsip surat dinas secara digital agar pelaporan semester maupun tahunan selalu siap diperiksa.`,
      edsAkarMasalahBullets: [
        'Sebagian peserta didik membutuhkan pendampingan lebih intensif pada pemahaman bacaan inferensial dan soal pemecahan masalah numerasi.',
        'Variasi pemanfaatan hasil asesmen diagnostik awal dalam merancang kelompok belajar diferensiasi.',
        'Sebagian sarana pendukung ruang kelas dan perangkat TIK memerlukan jadwal pemeliharaan preventif yang teratur.',
      ],
      edsCatatanLingkungan: `Pemetaan awal Rapor Pendidikan dan tinjauan lapangan pada ${scalePhrase} di ${schoolName} menetapkan Literasi (A.1), Numerasi (A.2), Indeks Karakter (A.3), serta Kualitas Pembelajaran (D.1) sebagai prioritas perbaikan berkelanjutan.${noteSentence}`,
      edsTableAkarMasalah: {
        literasi: 'Perlu pemetaan kecakapan membaca pemahaman',
        literasiTl: 'Penguatan pojok baca & literasi lintas mapel',
        numerasi: 'Pembiasaan soal pemecahan masalah kontekstual',
        numerasiTl: 'Klinik numerasi terstruktur setiap pekan',
        karakter: 'Pembiasaan nilai profil lulusan di kelas',
        karakterTl: 'Integrasi pembiasaan positif & kokurikuler',
        pembelajaran: 'Optimalisasi asesmen formatif & diferensiasi',
        pembelajaranTl: 'Supervisi klinis dan penguatan komunitas belajar',
      },
    };
  }

  switch (opt.value) {
    case 'perkotaan':
      return {
        locationLabel: opt.label,
        hasCustomLocation: true,
        scalePhrase,
        kspKarakteristik: `${schoolName} terletak di kawasan tengah kota/perkotaan (${locationLine}) dengan akses transportasi serta jaringan internet yang sangat baik. Saat ini satuan pendidikan melayani ${siswaPhrase} ${rombelPhrase} dengan latar belakang sosial ekonomi orang tua yang beragam, meliputi ASN, karyawan swasta, dan wiraswasta. Kondisi ini mendorong implikasi pedagogis yang berfokus pada penguatan literasi digital sehat, etika bermedia, pemikiran kritis atas arus informasi, serta pembatasan dampak negatif penggunaan gawai melalui pembelajaran aktif, kolaboratif, dan bermakna bersama ${komiteLabel}.${noteSentence}`,
        kspRaporCatatan: `Berdasarkan evaluasi Rapor Pendidikan pada ekosistem perkotaan, ${schoolName} (${scalePhrase}) memprioritaskan literasi bacaan digital-cetak yang kritis, numerasi berbasis data kehidupan sehari-hari, serta penguatan karakter disiplin dan kesehatan digital guna mengimbangi tingginya paparan gawai di luar jam belajar.${noteSentence}`,
        swotOpportunity: `${opt.swotOpportunity}${noteSentence}`,
        swotThreat: opt.swotThreat,
        kspKokurikulerIntro: `Selaras dengan konteks tengah kota/perkotaan, kegiatan kokurikuler ${schoolName} diarahkan pada penguatan literasi digital yang sehat, etika bermedia, kepedulian terhadap lingkungan perkotaan, serta kolaborasi sosial. Pelaksanaannya mengintegrasikan sumber belajar digital dan mitra komunitas kota secara terjadwal.`,
        kokurikulerThemes: {
          theme1: opt.kokurikulerTheme1,
          theme2: opt.kokurikulerTheme2,
          focus1: 'Bernalar Kritis, Mandiri, Etika Digital',
          focus2: 'Gotong Royong, Kreatif, Peduli Lingkungan',
        },
        rkjmLatarBelakang: `Berada di wilayah tengah kota/perkotaan dengan mobilitas dan akses informasi yang cepat, ${schoolName} yang melayani ${siswaPhrase} ${rombelPhrase} menghadapi kebutuhan transformasi pembelajaran digital sekaligus pengendalian tantangan gawai. Oleh sebab itu, RKJM 4 tahun ini dirancang berbasis Rapor Pendidikan agar inovasi pedagogis, sarana TIK, dan pembinaan karakter tumbuh selaras.${noteSentence}`,
        rkjmGambaranUmum: `Gambaran umum ${schoolName} (${scalePhrase}) di kawasan perkotaan menunjukkan potensi besar pada konektivitas digital dan keterlibatan orang tua dari berbagai profesi (ASN, karyawan, dan wiraswasta). Strategi 4 tahunan difokuskan pada literasi digital bertanggung jawab, pembelajaran kolaboratif berbasis teknologi, serta penataan ruang belajar yang aktif dan ramah anak.`,
        rktPotretAwal: `Pada Tahun Pelajaran ${tahunAjaran}, ${schoolName} (${scalePhrase}) berada di lingkungan tengah kota dengan akses internet lancar dan keberagaman profesi orang tua. Fokus tahunan diarahkan pada penguatan literasi digital, pembiasaan etika penggunaan gawai bersama orang tua, serta pemanfaatan media ajar interaktif oleh ${teacherCountDisplay}.${noteSentence}`,
        rktPrioritasLingkungan:
          'Menyelenggarakan kelas literasi digital sehat, kesepakatan bebas gawai tak terkendali di sekolah, dan seminar parenting berkala bagi orang tua.',
        edsAkarMasalahBullets: [
          'Sebagian peserta didik terbiasa membaca teks singkat digital sehingga memerlukan penguatan ketekunan memahami bacaan panjang dan inferensial.',
          'Paparan gawai dan hiburan daring di luar jam belajar berpotensi menurunkan konsentrasi serta interaksi sosial tatap muka.',
          'Pemanfaatan platform digital pembelajaran oleh pendidik perlu diseragamkan agar tidak sekadar memindahkan tugas cetak ke layar.',
        ],
        edsCatatanLingkungan: `Konteks lingkungan tengah kota/perkotaan pada ${scalePhrase} di ${schoolName} ditandai oleh akses internet sangat baik dan orang tua beragam, sehingga analisis akar masalah menekankan keseimbangan literasi digital, kedisiplinan karakter, dan pendampingan gawai.${noteSentence}`,
        edsTableAkarMasalah: {
          literasi: 'Dominasi konsumsi konten singkat digital mengurangi daya baca mendalam',
          literasiTl: 'Program membaca buku cetak 15 menit & telaah teks informasi kritis',
          numerasi: 'Pemahaman soal cerita kontekstual masih kalah dari hitung prosedural',
          numerasiTl: 'Klinik numerasi berbasis data nyata perkotaan dan grafis sederhana',
          karakter: 'Risiko ketergantungan gawai dan penurunan interaksi sosial sebaya',
          karakterTl: 'Penguatan literasi digital sehat, projek tim & komunikasi orang tua',
          pembelajaran: 'Variasi pemanfaatan perangkat TIK interaktif belum merata antarkelas',
          pembelajaranTl: 'Komunitas belajar TIK pedagogis & supervisi pembelajaran digital',
        },
      };

    case 'semi_perkotaan':
      return {
        locationLabel: opt.label,
        hasCustomLocation: true,
        scalePhrase,
        kspKarakteristik: `${schoolName} berada di wilayah pinggir kota/semi-perkotaan (${locationLine}) dengan akses jalan dan transportasi yang cukup mudah. Satuan pendidikan membina ${siswaPhrase} ${rombelPhrase}, dengan mayoritas orang tua bekerja sebagai pekerja harian, pedagang, dan karyawan swasta. Implikasi pedagogis dari kondisi tersebut adalah perlunya pendampingan belajar yang merata di jam sekolah, pengaktifan pojok baca di setiap kelas, serta pemberian tugas terukur yang tidak membebani keluarga di rumah, disertai komunikasi terbuka bersama ${komiteLabel}.${noteSentence}`,
        kspRaporCatatan: `Refleksi Rapor Pendidikan di lingkungan semi-perkotaan (${scalePhrase}) menyoroti pentingnya pemerataan pendampingan belajar bagi peserta didik dengan waktu belajar di rumah terbatas, melalui penguatan pojok baca aktif, klinik numerasi terpandu, dan pembelajaran berdiferensiasi.${noteSentence}`,
        swotOpportunity: `${opt.swotOpportunity}${noteSentence}`,
        swotThreat: opt.swotThreat,
        kspKokurikulerIntro: `Dengan latar pinggir kota/semi-perkotaan, kegiatan kokurikuler ${schoolName} memadukan semangat kewirausahaan sederhana, literasi finansial dasar, penguatan pojok baca, serta budaya gotong royong menjaga kebersihan lingkungan sekitar.`,
        kokurikulerThemes: {
          theme1: opt.kokurikulerTheme1,
          theme2: opt.kokurikulerTheme2,
          focus1: 'Kemandirian, Kreativitas, Literasi Finansial',
          focus2: 'Gotong Royong, Gemar Membaca, Peduli Lingkungan',
        },
        rkjmLatarBelakang: `Terletak di zona transisi pinggir kota/semi-perkotaan, ${schoolName} (${scalePhrase}) memiliki akses yang cukup baik namun menghadapi variasi dukungan belajar di rumah karena kesibukan kerja orang tua. RKJM 4 tahun ini dirancang untuk menjamin layanan belajar yang merata, tuntas di sekolah, dan berkelanjutan melalui penguatan pojok baca serta komunitas belajar guru.${noteSentence}`,
        rkjmGambaranUmum: `Profil ${schoolName} (${scalePhrase}) di kawasan semi-perkotaan menunjukkan peluang kolaborasi masyarakat pedagang/swasta serta akses mobilitas yang memadai. Prioritas empat tahun diarahkan pada penuntasan literasi-numerasi di jam sekolah, penyediaan pojok baca menarik pada setiap rombel, serta peningkatan efektivitas pendampingan peserta didik secara merata.`,
        rktPotretAwal: `Pada Tahun Pelajaran ${tahunAjaran}, ${schoolName} (${scalePhrase}) beroperasi di kawasan pinggir kota dengan mayoritas orang tua pekerja harian, pedagang, dan swasta. Program tahunan diprioritaskan pada pendampingan belajar merata selama jam sekolah, pengayaan pojok baca kelas, serta komunikasi praktis wali kelas dengan orang tua.${noteSentence}`,
        rktPrioritasLingkungan:
          'Mengaktifkan pojok baca di seluruh rombel dan jadwal pendampingan belajar terarah bagi peserta didik yang memerlukan penguatan tambahan.',
        edsAkarMasalahBullets: [
          'Keterbatasan waktu pendampingan belajar di rumah karena jam kerja orang tua sebagai pekerja harian, pedagang, atau karyawan swasta.',
          'Variasi ketersediaan buku bacaan pengayaan dan ruang belajar kondusif antarkeluarga peserta didik.',
          'Perlunya pemetaan diagnostik rutin agar peserta didik yang tertinggal segera memperoleh pendampingan merata di kelas.',
        ],
        edsCatatanLingkungan: `Konteks pinggir kota/semi-perkotaan pada ${scalePhrase} di ${schoolName} menekankan pentingnya pemerataan pendampingan di sekolah dan ketersediaan pojok baca yang mudah diakses seluruh peserta didik.${noteSentence}`,
        edsTableAkarMasalah: {
          literasi: 'Variasi kebiasaan membaca di rumah karena kesibukan orang tua',
          literasiTl: 'Optimalisasi pojok baca tiap kelas & rotasi buku perpustakaan bulanan',
          numerasi: 'Belum meratanya ketuntasan konsep dasar hitung antarkelompok siswa',
          numerasiTl: 'Klinik numerasi kelompok kecil & latihan kontekstual di jam sekolah',
          karakter: 'Disiplin tugas mandiri rumah perlu penyesuaian agar lebih realistis',
          karakterTl: 'Penugasan terukur, pembiasaan tanggung jawab & laporan berkala orang tua',
          pembelajaran: 'Pendampingan diferensiasi belum seragam pada semua rombel',
          pembelajaranTl: 'Berbagi praktik baik asesmen diagnostik pada komunitas belajar',
        },
      };

    case 'pedesaan':
      return {
        locationLabel: opt.label,
        hasCustomLocation: true,
        scalePhrase,
        kspKarakteristik: `${schoolName} berlokasi di lingkungan pedesaan dengan corak pertanian dan perkebunan (${locationLine}) yang asri serta menjunjung tinggi tradisi gotong royong. Satuan pendidikan melayani ${siswaPhrase} ${rombelPhrase}, dengan sebagian besar orang tua bermata pencaharian sebagai petani dan pekebun. Karena akses buku bacaan dan variasi bahan literasi di rumah masih terbatas, pembelajaran sangat bertumpu pada layanan di sekolah sehingga implikasi pedagogis difokuskan pada penguatan perpustakaan, pojok baca aktif, penggunaan media konkret berbasis alam sekitar, serta kemitraan erat bersama ${komiteLabel}.${noteSentence}`,
        kspRaporCatatan: `Hasil refleksi Rapor Pendidikan di lingkungan pedesaan (${scalePhrase}) menegaskan perlunya pemenuhan koleksi buku bacaan bermutu di sekolah, pembelajaran kontekstual berbasis kehidupan pertanian-perkebunan lokal, serta pendampingan literasi-numerasi dasar yang intensif di jam sekolah.${noteSentence}`,
        swotOpportunity: `${opt.swotOpportunity}${noteSentence}`,
        swotThreat: opt.swotThreat,
        kspKokurikulerIntro: `Memanfaatkan kekayaan alam dan tradisi gotong royong pedesaan, kegiatan kokurikuler ${schoolName} mengangkat tema pertanian ramah lingkungan, ketahanan pangan sederhana, kearifan lokal, dan penguatan budaya membaca di sekolah.`,
        kokurikulerThemes: {
          theme1: opt.kokurikulerTheme1,
          theme2: opt.kokurikulerTheme2,
          focus1: 'Gotong Royong, Kemandirian, Cinta Tanah Air',
          focus2: 'Kreatif, Gemar Membaca, Peduli Alam',
        },
        rkjmLatarBelakang: `Tumbuh di lingkungan pedesaan berbasis pertanian dan perkebunan yang sarat semangat gotong royong, ${schoolName} (${scalePhrase}) memegang peran sentral sebagai pusat sumber belajar dan buku bacaan bagi peserta didik. Oleh karena itu, RKJM 4 tahun ini memprioritaskan perluasan akses literasi, peningkatan mutu pembelajaran berbasis konteks lokal, dan pemerataan sarana pendidikan.${noteSentence}`,
        rkjmGambaranUmum: `Gambaran umum ${schoolName} (${scalePhrase}) di kawasan pedesaan memperlihatkan kekuatan sosial gotong royong serta suasana belajar yang tenang dan asri. Strategi 4 tahunan diarahkan pada penguatan perpustakaan dan pojok baca, pemanfaatan lingkungan pertanian/perkebunan sebagai sumber belajar kontekstual, serta stabilisasi layanan internet operasional.`,
        rktPotretAwal: `Pada Tahun Pelajaran ${tahunAjaran}, ${schoolName} (${scalePhrase}) melayani masyarakat pedesaan dengan mata pencaharian utama petani dan pekebun. Mengingat keterbatasan buku bacaan di rumah, prioritas tahunan diarahkan pada gerakan literasi pagi, pemenuhan koleksi buku teks dan pengayaan melalui RKAS BOS, serta menjaga kehadiran belajar peserta didik pada setiap musim.${noteSentence}`,
        rktPrioritasLingkungan:
          'Memperkuat koleksi perpustakaan, memutar buku bacaan berjenjang di pojok baca tiap kelas, dan mengoptimalkan lingkungan alam desa sebagai media ajar konkret.',
        edsAkarMasalahBullets: [
          'Keterbatasan koleksi buku bacaan dan pendampingan literasi di rumah menyebabkan peserta didik sangat bertumpu pada perpustakaan sekolah.',
          'Fluktuasi kualitas koneksi internet dan jarak distribusi memengaruhi pemanfaatan media ajar berbasis daring.',
          'Potensi penurunan kehadiran sementara sebagian siswa yang membantu aktivitas keluarga pada musim panen.',
        ],
        edsCatatanLingkungan: `Kondisi pedesaan/pertanian–perkebunan pada ${scalePhrase} di ${schoolName} memiliki modal gotong royong tinggi, namun akses bacaan di rumah masih terbatas sehingga penguatan layanan sekolah menjadi kunci utama perbaikan Rapor Pendidikan.${noteSentence}`,
        edsTableAkarMasalah: {
          literasi: 'Akses buku bacaan di rumah terbatas sehingga sangat bertumpu pada sekolah',
          literasiTl: 'Penambahan buku pengayaan berjenjang (min. 10% BOSP) & pojok baca aktif',
          numerasi: 'Pemahaman soal cerita abstrak perlu dijembatani dengan konteks nyata desa',
          numerasiTl: 'Soal cerita kontekstual berbasis pertanian/perkebunan & benda konkret',
          karakter: 'Tradisi gotong royong kuat namun perlu penguatan disiplin hadir sepanjang musim',
          karakterTl: 'Kolaborasi Komite & orang tua menjaga kesinambungan belajar saat musim panen',
          pembelajaran: 'Keterbatasan konektivitas menuntut kesiapan media ajar luring yang kreatif',
          pembelajaranTl: 'Pengembangan alat peraga sederhana & modul luring melalui komunitas belajar',
        },
      };

    case 'jalan_raya':
      return {
        locationLabel: opt.label,
        hasCustomLocation: true,
        scalePhrase,
        kspKarakteristik: `${schoolName} terletak di tepi jalan raya utama (${locationLine}) dengan kemudahan akses transportasi yang tinggi, namun menuntut perhatian ekstra terhadap keselamatan gerbang, penataan kebisingan ruang belajar, dan kedisiplinan lalu lintas siswa. Satuan pendidikan melayani ${siswaPhrase} ${rombelPhrase}, sehingga implikasi pedagogis mencakup pengelolaan akustik/tata ruang kelas yang kondusif, penjadwalan piket penyambutan dan penyeberangan aman, serta pembiasaan karakter tertib berlalu lintas yang didukung bersama ${komiteLabel}.${noteSentence}`,
        kspRaporCatatan: `Evaluasi Rapor Pendidikan dan iklim keamanan di lingkungan tepi jalan raya utama (${scalePhrase}) menekankan penguatan rasa aman fisik dan kenyamanan belajar melalui mitigasi kebisingan, pengawasan gerbang sekolah, serta pendampingan fokus literasi-numerasi di dalam kelas.${noteSentence}`,
        swotOpportunity: `${opt.swotOpportunity}${noteSentence}`,
        swotThreat: opt.swotThreat,
        kspKokurikulerIntro: `Berangkat dari realitas lokasi di pinggir jalan raya utama, kegiatan kokurikuler ${schoolName} menekankan budaya keselamatan berlalu lintas, kepedulian di ruang publik, penghijauan peredam kebisingan, serta penataan lingkungan sekolah yang sehat dan tertib.`,
        kokurikulerThemes: {
          theme1: opt.kokurikulerTheme1,
          theme2: opt.kokurikulerTheme2,
          focus1: 'Disiplin, Keselamatan Diri, Tanggung Jawab',
          focus2: 'Peduli Lingkungan, Gotong Royong, Sehat',
        },
        rkjmLatarBelakang: `Posisi strategis ${schoolName} (${scalePhrase}) di pinggir jalan raya utama memberi kemudahan mobilitas warga sekolah, namun sekaligus menghadirkan tantangan keselamatan lalu lintas serta paparan kebisingan dan debu jalan raya. RKJM 4 tahun ini mengintegrasikan peningkatan mutu akademik dengan penguatan standar keselamatan gerbang, penghijauan, dan kenyamanan akustik ruang belajar.${noteSentence}`,
        rkjmGambaranUmum: `Analisis lingkungan ${schoolName} (${scalePhrase}) di tepi jalan raya utama menuntut keseimbangan antara keterbukaan akses publik dan perlindungan peserta didik. Arah strategis 4 tahunan difokuskan pada sistem pengamanan jam datang–pulang, penataan taman penyangga debu/suara, edukasi tertib lalu lintas, dan metode belajar aktif yang menjaga konsentrasi siswa.`,
        rktPotretAwal: `Pada Tahun Pelajaran ${tahunAjaran}, ${schoolName} (${scalePhrase}) berada di jalur jalan raya utama dengan arus kendaraan padat pada jam masuk dan pulang sekolah. Oleh karena itu, selain peningkatan literasi dan numerasi, prioritas tahunan mencakup jadwal piket gerbang, edukasi keselamatan lalu lintas bersama mitra terkait, serta penataan lingkungan belajar agar bebas gangguan kebisingan berlebih.${noteSentence}`,
        rktPrioritasLingkungan:
          'Menjalankan protokol keselamatan gerbang dan penyeberangan saat jam masuk–pulang, penanaman vegetasi peredam debu/suara, serta pembiasaan disiplin lalu lintas.',
        edsAkarMasalahBullets: [
          'Paparan kebisingan dan debu kendaraan dari jalan raya utama berpotensi mengganggu konsentrasi membaca dan menyimak di ruang kelas depan.',
          'Tingginya risiko keselamatan lalu lintas pada jam kedatangan dan kepulangan peserta didik tanpa pengaturan piket gerbang yang ketat.',
          'Perlunya penataan area tunggu penjemputan dan rambu zona selamat sekolah (ZoSS) yang jelas.',
        ],
        edsCatatanLingkungan: `Lokasi ${schoolName} (${scalePhrase}) di pinggir jalan raya utama menuntut perhatian khusus pada indikator iklim keamanan (D.4) dan kenyamanan ruang belajar guna mendukung capaian literasi-numerasi secara optimal.${noteSentence}`,
        edsTableAkarMasalah: {
          literasi: 'Gangguan kebisingan jalan raya menurunkan fokus menyimak & membaca intensif',
          literasiTl: 'Penataan posisi kelas literasi, ventilasi & peredam hijau di sisi depan',
          numerasi: 'Konsentrasi pengerjaan latihan pemecahan masalah terpengaruh suara lingkungan',
          numerasiTl: 'Pembelajaran aktif terstruktur & pengelolaan akustik ruang belajar',
          karakter: 'Perlunya penguatan kedisiplinan tertib gerbang dan etika berlalu lintas',
          karakterTl: 'Piket penyambutan pagi, edukasi ZoSS & kokurikuler keselamatan lalu lintas',
          pembelajaran: 'Alokasi ruang dan aktivitas kelompok harus mempertimbangkan kenyamanan suara',
          pembelajaranTl: 'Penyesuaian metode visual/diskusi kelompok & pemeliharaan jendela/taman',
        },
      };

    case 'pesisir_terpencil':
      return {
        locationLabel: opt.label,
        hasCustomLocation: true,
        scalePhrase,
        kspKarakteristik: `${schoolName} beroperasi di daerah pesisir/terpencil/kepulauan (${locationLine}) dengan tantangan akses transportasi, konektivitas jaringan, dan pengaruh cuaca musiman. Satuan pendidikan melayani ${siswaPhrase} ${rombelPhrase}, sehingga implikasi pedagogis diarahkan pada penguatan literasi dan numerasi dasar yang kokoh, pemanfaatan konteks kemaritiman serta lingkungan lokal sebagai bahan ajar autentik, kesiapan media belajar luring yang tangguh, serta penguatan sarana fisik yang tahan terhadap kondisi lingkungan setempat bersama ${komiteLabel}.${noteSentence}`,
        kspRaporCatatan: `Refleksi Rapor Pendidikan pada konteks pesisir/terpencil/kepulauan (${scalePhrase}) memprioritaskan ketuntasan literasi dan numerasi dasar, penyediaan sarana belajar yang tahan kondisi cuaca/korosi, serta adaptasi jadwal dan strategi pembelajaran yang tangguh menghadapi tantangan geografis.${noteSentence}`,
        swotOpportunity: `${opt.swotOpportunity}${noteSentence}`,
        swotThreat: opt.swotThreat,
        kspKokurikulerIntro: `Dengan kekayaan ekosistem pesisir, bahari, atau alam lokal, kegiatan kokurikuler ${schoolName} berfokus pada wawasan kemaritiman, pelestarian lingkungan pesisir, kesiapsiagaan bencana lokal, serta penguatan literasi–numerasi dasar yang membumi.`,
        kokurikulerThemes: {
          theme1: opt.kokurikulerTheme1,
          theme2: opt.kokurikulerTheme2,
          focus1: 'Cinta Tanah Air, Peduli Ekosistem, Mandiri',
          focus2: 'Tangguh, Gotong Royong, Kecakapan Dasar',
        },
        rkjmLatarBelakang: `Berada di daerah pesisir/terpencil/kepulauan dengan keterbatasan akses dan tantangan geografis, ${schoolName} (${scalePhrase}) memikul tanggung jawab strategis memastikan setiap anak memperoleh layanan pendidikan dasar yang setara. RKJM 4 tahun ini menekankan ketuntasan literasi-numerasi dasar, ketahanan sarana fisik, dan pengayaan pembelajaran berbasis konteks kemaritiman/lokal.${noteSentence}`,
        rkjmGambaranUmum: `Gambaran umum ${schoolName} (${scalePhrase}) di kawasan pesisir/terpencil/kepulauan menuntut perencanaan sarana yang cermat terhadap faktor cuaca serta pemanfaatan kearifan bahari sebagai sumber belajar utama. Prioritas 4 tahunan mencakup afirmasi fasilitas ruang belajar, koleksi buku cetak luring, dan peningkatan kompetensi pendidik dalam pembelajaran kontekstual.`,
        rktPotretAwal: `Pada Tahun Pelajaran ${tahunAjaran}, ${schoolName} (${scalePhrase}) beroperasi di kawasan pesisir/terpencil/kepulauan dengan akses terbatas dan kebutuhan penguatan sarana fisik. Program tahunan difokuskan pada pemantapan literasi–numerasi dasar, perawatan rutin fasilitas terhadap dampak cuaca/kelembapan, serta pembelajaran kontekstual kemaritiman dan lingkungan lokal.${noteSentence}`,
        rktPrioritasLingkungan:
          'Memperkuat bahan bacaan cetak luring, menyusun prosedur penyesuaian belajar saat cuaca ekstrem, dan memprioritaskan perawatan fisik ruang kelas yang rentan korosi/lembap.',
        edsAkarMasalahBullets: [
          'Keterbatasan akses transportasi dan konektivitas internet menghambat variasi sumber belajar digital dan distribusi logistik pendidikan.',
          'Kondisi cuaca musiman serta kelembapan/udara pesisir mempercepat keausan sarana fisik ruang kelas dan perangkat belajar.',
          'Sebagian peserta didik masih memerlukan penguatan fondasi literasi membaca permulaan dan numerasi dasar secara berkelanjutan.',
        ],
        edsCatatanLingkungan: `Konteks pesisir/terpencil/kepulauan pada ${scalePhrase} di ${schoolName} mengharuskan strategi Perencanaan Berbasis Data yang memadukan penguatan sarana fisik tangguh, literasi dasar, dan pembelajaran kontekstual bahari/lokal.${noteSentence}`,
        edsTableAkarMasalah: {
          literasi: 'Terbatasnya variasi buku bacaan dan akses informasi di luar sekolah',
          literasiTl: 'Pemenuhan koleksi buku cetak kontekstual & jam baca harian terpandu',
          numerasi: 'Fondasi numerasi dasar memerlukan alat peraga konkret yang dekat lingkungan',
          numerasiTl: 'Pembelajaran hitung berbasis konteks kemaritiman/lokal & benda nyata',
          karakter: 'Perlunya pembiasaan tangguh bencana, disiplin hadir & cinta lingkungan bahari',
          karakterTl: 'Kokurikuler konservasi pesisir & edukasi kesiapsiagaan cuaca/bencana',
          pembelajaran: 'Ketergantungan pada internet berisiko mengganggu kesinambungan belajar',
          pembelajaranTl: 'Pengembangan bahan ajar luring tahan cuaca & penguatan komunitas belajar',
        },
      };
  }
}
