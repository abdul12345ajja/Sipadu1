import type { CpnsQuestion } from './types.ts';

export const TKP_QUESTIONS: CpnsQuestion[] = [
  {
    id: 'tkp-01',
    category: 'TKP',
    topic: 'Pelayanan Publik · Berorientasi Pelayanan (HOTS)',
    question:
      'Anda bertugas sebagai koordinator loket layanan administrasi terpadu sekolah di kantor dinas. Pada pukul 15.55 WIB—lima menit sebelum loket resmi ditutup—seorang warga lanjut usia datang tergesa-gesa membawa berkas legalisir ijazah anaknya yang hilang guna melamar kerja keesokan pagi di luar kota. Namun saat diperiksa, satu lembar fotokopi surat keterangan kepolisian tertinggal di map anaknya yang sedang menunggu di halte dekat kantor, sementara warga tersebut tampak kebingungan karena tidak terbiasa menggunakan ponsel pintar. Tindakan paling mencerminkan nilai Berorientasi Pelayanan adalah...',
    options: [
      { key: 'A', text: 'Menyegerakan verifikasi berkas yang sudah lengkap terlebih dahulu, membantu lansia tersebut menghubungi anaknya dengan jelas, dan tetap menyelesaikan layanan hari itu dengan ramah sesuai prosedur', score: 5 },
      { key: 'B', text: 'Meminta warga tersebut bersabar menunggu di kursi tunggu hingga anaknya datang membawa kekurangan berkas sebelum pukul 16.30 WIB', score: 4 },
      { key: 'C', text: 'Mencatat nomor telepon anaknya di kertas dan menjadwalkan pengambilan legalisir pada pagi hari berikutnya tanpa antre', score: 3 },
      { key: 'D', text: 'Menyarankan dengan sopan agar berkas dibawa kembali esok pagi karena loket tutup pukul 16.00 WIB tepat', score: 2 },
      { key: 'E', text: 'Menolak menerima berkas karena sudah mendekati jam pulang dan meminta datang lagi minggu depan', score: 1 },
    ],
    bestOption: 'A',
    explanation:
      'Pelayanan publik prima (BerAKHLAK - Berorientasi Pelayanan) menuntut sikap cekatan, solutif, ramah terhadap kelompok rentan/lansia, namun tetap menjaga ketertiban kelengkapan prosedur administrasi.',
  },
  {
    id: 'tkp-02',
    category: 'TKP',
    topic: 'Jejaring Kerja · Kolaborasi Lintas Unit (HOTS)',
    question:
      'Unit kerja Anda ditunjuk memimpin program digitalisasi data dapodik dan arsip kurikulum 40 sekolah binaan dalam waktu tiga minggu. Namun dua minggu menjelang tenggat, tim IT unit sebelah mengalami pergantian penanggung jawab sehingga integrasi data tersendat, sementara di grup koordinasi mulai muncul saling menyalahkan antardivisi. Sebagai ketua tim pelaksana, langkah paling efektif yang Anda ambil untuk menyelamatkan target program adalah...',
    options: [
      { key: 'A', text: 'Menghentikan saling menyalahkan dengan segera menginisiasi rapat sinkronisasi teknis lintas unit, memetakan hambatan spesifik, serta membagi ulang peran pendampingan agar target 40 sekolah tercapai bersama', score: 5 },
      { key: 'B', text: 'Menghubungi koordinator IT yang baru secara personal untuk memahami kendala mereka sebelum mengambil keputusan penyesuaian jadwal', score: 4 },
      { key: 'C', text: 'Fokus menyelesaikan bagian unit sendiri terlebih dahulu sambil menunggu tim IT memperbaiki integrasi mereka', score: 3 },
      { key: 'D', text: 'Melaporkan keterlambatan tim IT secara tertulis kepada pimpinan agar unit Anda tidak ikut disalahkan', score: 2 },
      { key: 'E', text: 'Menunda peluncuran program tanpa berkoordinasi dengan unit lain sampai kondisi internal kondusif', score: 1 },
    ],
    bestOption: 'A',
    explanation:
      'Nilai Kolaboratif menekankan kesediaan membangun sinergi lintas unit demi hasil bersama, mencari akar masalah secara konstruktif, bukan saling menyalahkan atau bekerja secara silo.',
  },
  {
    id: 'tkp-03',
    category: 'TKP',
    topic: 'Sosial Budaya · Keragaman di Wilayah Penempatan (HOTS)',
    question:
      'Anda ditempatkan sebagai ASN baru di sebuah kecamatan kepulauan yang memiliki kebiasaan musyawarah adat cukup panjang sebelum masyarakat menyepakati pembangunan fasilitas sekolah baru, padahal Anda terbiasa dengan gaya kerja urban yang serba cepat dan efisien. Beberapa tokoh adat mulai menjaga jarak karena merasa program Anda mengabaikan kearifan lokal. Sikap paling tepat yang mencerminkan kompetensi Sosial Budaya adalah...',
    options: [
      { key: 'A', text: 'Menghadiri forum adat dengan rendah hati, mendengarkan aspirasi tokoh masyarakat, serta menyelaraskan jadwal kerja teknis dinas dengan kearifan lokal tanpa mengorbankan akuntabilitas program', score: 5 },
      { key: 'B', text: 'Menjelaskan manfaat proyek secara persuasif melalui kepala desa terdekat agar tokoh adat bersedia mendukung', score: 4 },
      { key: 'C', text: 'Tetap bersikap sopan dalam sapaan sehari-hari namun tetap menjalankan jadwal kerja kantor sesuai standar awal', score: 3 },
      { key: 'D', text: 'Meminta mutasi kembali ke kota asal karena merasa budaya kerja masyarakat setempat sulit diajak maju', score: 2 },
      { key: 'E', text: 'Menjalankan pembangunan secara sepihak tanpa melibatkan tokoh masyarakat setempat karena sudah mengantongi SK dinas', score: 1 },
    ],
    bestOption: 'A',
    explanation:
      'ASN sebagai perekat pemersatu bangsa wajib peka terhadap keberagaman adat istiadat, mampu beradaptasi secara kultural, dan membangun komunikasi inklusif agar kebijakan publik diterima masyarakat.',
  },
  {
    id: 'tkp-04',
    category: 'TKP',
    topic: 'Teknologi Informasi & Komunikasi · Transformasi Digital (HOTS)',
    question:
      'Dinas meluncurkan sistem pelaporan kehadiran dan perangkat ajar berbasis cloud guna menggantikan buku manual. Namun sebagian guru senior di sekolah binaan Anda merasa cemas, menganggap aplikasi baru tersebut rumit, dan berencana tetap mengumpulkan berkas kertas saja. Sebagai ASN yang melek teknologi dan dipercaya membina sekolah tersebut, pendekatan paling tepat adalah...',
    options: [
      { key: 'A', text: 'Menyusun panduan visual langkah demi langkah yang sederhana, menggelar pendampingan praktik langsung bersama guru senior secara sabar, serta menyiapkan klinik bantuan saat masa transisi', score: 5 },
      { key: 'B', text: 'Mengadakan satu kali sesi sosialisasi daring dan membagikan tautan video tutorial di grup WhatsApp sekolah', score: 4 },
      { key: 'C', text: 'Meminta operator sekolah membantu menginputkan data seluruh guru senior tersebut secara terus-menerus', score: 3 },
      { key: 'D', text: 'Menegaskan bahwa siapa pun yang tidak memakai aplikasi baru tidak akan diproses berkas tunjangannya', score: 2 },
      { key: 'E', text: 'Membiarkan guru senior tetap memakai buku manual selamanya tanpa upaya pendampingan adaptasi', score: 1 },
    ],
    bestOption: 'A',
    explanation:
      'Kompetensi Adaptif dan TIK menuntut ASN tidak hanya cakap teknologi untuk dirinya sendiri, tetapi juga memfasilitasi transfer pengetahuan secara empatik agar seluruh tim ikut bertransformasi.',
  },
  {
    id: 'tkp-05',
    category: 'TKP',
    topic: 'Profesionalisme · Integritas di Tengah Tekanan Tenggat (HOTS)',
    question:
      'Saat menyusun rekapitulasi nilai seleksi beasiswa daerah yang pengumumannya tinggal dua jam lagi, Anda menemukan ketidakcocokan rumus spreadsheet pada data 12 pendaftar dari keluarga prasejahtera sehingga peringkat mereka bergeser turun secara keliru. Rekan kerja Anda menyarankan agar kesalahan dibiarkan dulu karena sistem sudah siap rilis dan revisi dikhawatirkan memicu teguran keterlambatan dari atasan. Langkah paling profesional yang Anda lakukan adalah...',
    options: [
      { key: 'A', text: 'Segera memperbaiki rumus spreadsheet secara cermat, memverifikasi ulang seluruh baris data terdampak, dan melaporkan secara jujur kepada atasan sebelum pengumuman resmi dipublikasikan', score: 5 },
      { key: 'B', text: 'Melaporkan temuan kejanggalan tersebut kepada atasan dan menunggu instruksi apakah pengumuman ditunda atau dirilis', score: 4 },
      { key: 'C', text: 'Memperbaiki sebagian data yang paling mencolok saja agar waktu rilis tetap sesuai jadwal awal', score: 3 },
      { key: 'D', text: 'Merilis pengumuman sesuai hasil keliru terlebih dahulu baru melakukan ralat apabila ada peserta yang memprotes', score: 2 },
      { key: 'E', text: 'Mengikuti saran rekan untuk mendiamkan kekeliruan rumus demi menghindari teguran pribadi dari atasan', score: 1 },
    ],
    bestOption: 'A',
    explanation:
      'Profesionalisme dan Akuntabilitas ASN menuntut ketepatan, keadilan bagi penerima manfaat, serta keberanian bertanggung jawab melakukan koreksi sebelum dampak merugikan publik terjadi.',
  },
  {
    id: 'tkp-06',
    category: 'TKP',
    topic: 'Anti-Radikalisme · Sikap Terhadap Ekstremisme di Grup Kerja (HOTS)',
    question:
      'Di grup komunikasi internal pegawai instansi, seorang rekan kerja berulang kali menyebarkan narasi yang merendahkan kelompok warga dengan latar belakang keyakinan berbeda sekaligus menganggap dasar negara Pancasila tidak relevan lagi diterapkan dalam pelayanan birokrasi. Sebagian anggota grup memilih diam karena segan. Sikap Anda yang paling tegas dan bijaksana adalah...',
    options: [
      { key: 'A', text: 'Menyampaikan koreksi secara lugas namun santun berlandaskan etika ASN dan nilai Pancasila di forum yang tepat, berdialog pribadi dengan rekan tersebut, serta melapor ke atasan/tim pembinaan jika perilaku berlanjut', score: 5 },
      { key: 'B', text: 'Mengajak rekan tersebut berdiskusi secara pribadi di luar grup agar tidak mempermalukannya sambil mengingatkan aturan netralitas dan ideologi ASN', score: 4 },
      { key: 'C', text: 'Mengirimkan tautan aturan kode etik ASN di grup tanpa menanggapi langsung isi pesan yang disebarkannya', score: 3 },
      { key: 'D', text: 'Keluar dari grup komunikasi internal instansi agar tidak terbawa polemik atau dianggap setuju', score: 2 },
      { key: 'E', text: 'Ikut menyebarkan pesan tandingan bernada emosional atau membiarkan hal tersebut karena menganggapnya kebebasan berpendapat pribadi', score: 1 },
    ],
    bestOption: 'A',
    explanation:
      'Pencegahan paham anti-Pancasila dan intoleransi di lingkungan ASN membutuhkan ketegasan prinsip, komunikasi etis yang menenangkan, serta eskalasi pembinaan struktural apabila pelanggaran terus berulang.',
  },
  {
    id: 'tkp-07',
    category: 'TKP',
    topic: 'Adaptif · Perubahan Kebijakan Kurikulum Mendadak (HOTS)',
    question:
      'Di tengah semester berjalan, kementerian menerbitkan penyesuaian format capaian pembelajaran terbaru yang mengharuskan perangkat ajar 20 guru binaan di sekolah Anda diperbarui dalam waktu satu pekan, padahal perangkat versi sebelumnya baru saja selesai dicetak rapi. Sebagai wakil koordinator kurikulum, respons paling konstruktif yang Anda tunjukkan adalah...',
    options: [
      { key: 'A', text: 'Langsung memetakan pasal penyesuaian yang berubah saja, menyiapkan templat digital otomatis agar guru cukup memperbarui bagian relevan tanpa mengulang dari nol, dan memandu sesi penyelarasan bersama', score: 5 },
      { key: 'B', text: 'Mengadakan rapat guru secepatnya untuk membaca bersama surat edaran baru lalu membagi tugas penyesuaian per rumpun mapel', score: 4 },
      { key: 'C', text: 'Menyesuaikan dokumen milik sendiri terlebih dahulu sambil menunggu petunjuk teknis lanjutan dari pengawas pembina', score: 3 },
      { key: 'D', text: 'Mengeluhkan kebijakan yang sering berubah di rapat guru namun tetap meminta guru mengetik ulang semuanya secara manual', score: 2 },
      { key: 'E', text: 'Menolak melakukan pembaruan hingga semester depan dengan alasan perangkat lama sudah telanjur dicetak', score: 1 },
    ],
    bestOption: 'A',
    explanation:
      'Nilai Adaptif menuntut ASN cepat menyesuaikan diri terhadap perubahan regulasi dan berinovasi mencari cara kerja paling efisien (memetakan delta perubahan & templat) agar tim tidak kewalahan.',
  },
  {
    id: 'tkp-08',
    category: 'TKP',
    topic: 'Pelayanan Publik · Keluhan Warga di Media Sosial',
    question:
      'Seorang wali murid mengunggah keluhan bernada kecewa di kolom komentar akun resmi instansi Anda karena merasa proses pengajuan surat pindah sekolah anaknya lambat. Sebagai admin pengelola layanan informasi publik, tindakan Anda adalah...',
    options: [
      { key: 'A', text: 'Menanggapi komentar dengan bahasa empatik dan sopan, mengarahkan ke saluran pengaduan resmi/kontak verifikasi nomor berkas, lalu menindaklanjuti penyelesaiannya ke unit terkait hingga tuntas', score: 5 },
      { key: 'B', text: 'Membalas komentar secara sopan dengan menjelaskan alur standar waktu pelayanan yang berlaku', score: 4 },
      { key: 'C', text: 'Menghubungi wali murid secara tertutup saja tanpa memberi kejelasan respons publik di kolom komentar', score: 3 },
      { key: 'D', text: 'Membiarkan komentar tersebut karena menganggapnya hanya luapan emosi sesaat', score: 2 },
      { key: 'E', text: 'Menghapus komentar warga dan memblokir akun pengunggah agar citra instansi tetap bersih', score: 1 },
    ],
    bestOption: 'A',
    explanation:
      'Transparansi, empati, dan tindak lanjut penyelesaian nyata terhadap aduan publik mencerminkan orientasi pelayanan yang bertanggung jawab.',
  },
  {
    id: 'tkp-09',
    category: 'TKP',
    topic: 'Profesionalisme · Manajemen Waktu & Prioritas',
    question:
      'Pada pagi hari Anda menerima tiga tugas sekaligus: (1) Laporan keuangan BOS yang tenggatnya pukul 13.00 WIB hari ini, (2) Rancangan agenda rapat minggu depan, dan (3) Permintaan rekan kerja membantu mendesain spanduk acara bulan depan. Langkah Anda adalah...',
    options: [
      { key: 'A', text: 'Menyusun skala prioritas dengan menuntaskan laporan BOS secara akurat sebelum pukul 13.00 WIB, menyicil rancangan agenda rapat, lalu membantu rekan pada jeda waktu setelah tugas mendesak beres', score: 5 },
      { key: 'B', text: 'Menyelesaikan laporan BOS terlebih dahulu dan meminta rekan menunggu konfirmasi ketersediaan waktu Anda sore nanti', score: 4 },
      { key: 'C', text: 'Mengerjakan ketiga tugas secara bergantian setiap setengah jam agar semuanya berjalan bersamaan', score: 3 },
      { key: 'D', text: 'Membantu rekan mendesain spanduk lebih dulu karena dianggap paling cepat selesai', score: 2 },
      { key: 'E', text: 'Menyerahkan laporan BOS kepada pegawai magang agar Anda bisa fokus mengerjakan tugas lainnya', score: 1 },
    ],
    bestOption: 'A',
    explanation:
      'Penentuan prioritas berdasarkan tingkat urgensi dan dampak (kuadran penting-mendesak) menjaga akuntabilitas kinerja tanpa mengabaikan kerja sama tim.',
  },
  {
    id: 'tkp-10',
    category: 'TKP',
    topic: 'Jejaring Kerja · Rekan Baru Berbeda Latar Belakang',
    question:
      'Tim Anda kedatangan pegawai pindahan dari daerah lain yang masih kesulitan memahami alur koordinasi serta istilah lokal di tempat kerja baru. Sikap Anda adalah...',
    options: [
      { key: 'A', text: 'Menyambut ramah, memperkenalkannya kepada rekan lintas subbagian, dan membimbing alur kerja tim secara terbuka agar ia cepat beradaptasi', score: 5 },
      { key: 'B', text: 'Memberikan dokumen SOP tertulis dan memintanya bertanya kapan pun menemui kesulitan', score: 4 },
      { key: 'C', text: 'Menjawab pertanyaannya dengan sopan apabila ia menghampiri meja kerja Anda terlebih dahulu', score: 3 },
      { key: 'D', text: 'Membiarkannya belajar mandiri dari pengalaman agar terbiasa dengan ritme kantor', score: 2 },
      { key: 'E', text: 'Menghindari bekerja satu kelompok dengannya karena dikhawatirkan memperlambat target Anda', score: 1 },
    ],
    bestOption: 'A',
    explanation:
      'Sikap inklusif, kolaboratif, dan proaktif membimbing rekan baru mempercepat kekompakan serta produktivitas organisasi.',
  },
  {
    id: 'tkp-11',
    category: 'TKP',
    topic: 'Teknologi Informasi · Keamanan Akun & Data',
    question:
      'Saat terburu-buru menghadiri rapat, rekan kerja meminta kata sandi akun admin sistem kepegawaian Anda melalui pesan singkat agar ia bisa mencetak satu surat. Sikap Anda yang paling aman dan sesuai prosedur TIK adalah...',
    options: [
      { key: 'A', text: 'Menolak memberikan kata sandi secara sopan dan segera memproses cetak surat atau memberikan akses delegasi resmi sesuai kewenangannya', score: 5 },
      { key: 'B', text: 'Memintanya menunggu hingga rapat selesai agar Anda sendiri yang mencetakkan dokumen dari akun resmi', score: 4 },
      { key: 'C', text: 'Mengarahkan rekan tersebut menghubungi atasan untuk mendapatkan izin tertulis penggunaan akun bersama', score: 3 },
      { key: 'D', text: 'Memberikan kata sandi sementara asalkan ia berjanji tidak memberitahu orang lain lalu menggantinya sore nanti', score: 2 },
      { key: 'E', text: 'Langsung mengirimkan kata sandi pribadi Anda agar urusan surat cepat selesai', score: 1 },
    ],
    bestOption: 'A',
    explanation:
      'Kredensial akun kerja bersifat personal dan terikat jejak audit. Menolak berbagi sandi sambil tetap memberi solusi layanan aman adalah standar keamanan informasi ASN.',
  },
  {
    id: 'tkp-12',
    category: 'TKP',
    topic: 'Harmonis · Mengatasi Konflik Pendapat Tim',
    question:
      'Dua rekan satu tim bersitegang hebat dalam rapat penyusunan program kerja tahunan karena masing-masing bersikeras bahwa idenya paling layak didanai. Sebagai anggota tim, sikap Anda adalah...',
    options: [
      { key: 'A', text: 'Menjadi penengah yang objektif, merangkum keunggulan kedua gagasan, dan mengusulkan perpaduan solusi yang paling selaras dengan indikator kinerja instansi', score: 5 },
      { key: 'B', text: 'Mengusulkan jeda sejenak agar suasana mereda lalu melanjutkan pemungutan suara secara tertib', score: 4 },
      { key: 'C', text: 'Mendukung salah satu gagasan yang paling masuk akal secara diam-diam saat pimpinan meminta pendapat', score: 3 },
      { key: 'D', text: 'Tetap diam sepanjang rapat agar tidak memperpanjang perdebatan dengan salah satu pihak', score: 2 },
      { key: 'E', text: 'Membela rekan yang paling dekat secara personal meskipun usulannya kurang tepat sasaran', score: 1 },
    ],
    bestOption: 'A',
    explanation:
      'Nilai Harmonis menghargai setiap gagasan dan berorientasi mencari titik temu konstruktif yang mengutamakan kepentingan organisasi.',
  },
  {
    id: 'tkp-13',
    category: 'TKP',
    topic: 'Pelayanan Publik · Keterbukaan Informasi Biaya',
    question:
      'Seorang pemohon layanan bertanya apakah ada biaya tambahan untuk mempercepat proses penerbitan surat keterangan yang seharusnya gratis. Sikap Anda adalah...',
    options: [
      { key: 'A', text: 'Menjelaskan dengan tegas dan ramah bahwa seluruh proses gratis tanpa pungutan apa pun serta memproses antrean secara transparan sesuai urutan resmi', score: 5 },
      { key: 'B', text: 'Menolak segala pemberian uang dengan sopan dan menunjukkan papan informasi standar pelayanan', score: 4 },
      { key: 'C', text: 'Menyarankannya mengikuti alur antrean biasa tanpa menjelaskan rincian ketentuan biaya', score: 3 },
      { key: 'D', text: 'Meminta ia menunggu di luar ruangan terlebih dahulu sebelum membahas kelengkapan berkasnya', score: 2 },
      { key: 'E', text: 'Menerima uang imbalan tersebut dengan alasan tanda terima kasih sukarela di luar jam kerja', score: 1 },
    ],
    bestOption: 'A',
    explanation:
      'Transparansi tarif layanan dan penolakan terhadap pungli/gratifikasi membangun kepercayaan publik terhadap birokrasi bersih.',
  },
  {
    id: 'tkp-14',
    category: 'TKP',
    topic: 'Kompeten · Pengembangan Diri Berkelanjutan',
    question:
      'Instansi Anda akan mulai menerapkan analisis data pendidikan berbasis dasbor interaktif, namun Anda belum pernah menggunakan perangkat lunak tersebut sebelumnya. Tindakan Anda adalah...',
    options: [
      { key: 'A', text: 'Proaktif mempelajari modul pelatihan mandiri, berlatih mengolah data sampel setelah jam tugas utama, dan berdiskusi dengan rekan yang sudah mahir', score: 5 },
      { key: 'B', text: 'Mendaftar dan mengikuti pelatihan resmi yang dijadwalkan oleh bagian kepegawaian bulan depan', score: 4 },
      { key: 'C', text: 'Meminta catatan ringkas cara penggunaan dari rekan satu ruangan saat aplikasi mulai diwajibkan', score: 3 },
      { key: 'D', text: 'Mengandalkan staf junior untuk mengerjakan seluruh bagian analisis dasbor milik Anda', score: 2 },
      { key: 'E', text: 'Menghindari penugasan apa pun yang berkaitan dengan dasbor digital karena merasa sudah mendekati masa senior', score: 1 },
    ],
    bestOption: 'A',
    explanation:
      'Nilai Kompeten mendorong ASN terus belajar dan mengembangkan kapabilitas diri secara proaktif untuk menghadapi tantangan tugas yang terus berkembang.',
  },
  {
    id: 'tkp-15',
    category: 'TKP',
    topic: 'Anti-Radikalisme · Sikap Terhadap Berita Hoaks Kebijakan',
    question:
      'Anda menerima pesan berantai di grup alumni kampus yang menuduh instansi tempat Anda bekerja melakukan diskriminasi rekrutmen tanpa dasar data yang valid. Tindakan Anda adalah...',
    options: [
      { key: 'A', text: 'Memverifikasi fakta melalui data resmi instansi terlebih dahulu, lalu meluruskan informasi secara tenang disertai tautan sumber resmi agar tidak menimbulkan keresahan publik', score: 5 },
      { key: 'B', text: 'Menghubungi pengirim pesan secara pribadi untuk menanyakan sumber kebenaran informasi dan mengingatkannya agar berhati-hati', score: 4 },
      { key: 'C', text: 'Meneruskan tangkapan layar pesan tersebut ke bagian humas tanpa ikut berkomentar di grup', score: 3 },
      { key: 'D', text: 'Mengabaikan sepenuhnya pesan berantai tersebut karena merasa bukan tugas Anda menjawab opini luar', score: 2 },
      { key: 'E', text: 'Langsung meneruskan pesan tersebut ke grup lain demi menanyakan kebenarannya ke lebih banyak orang', score: 1 },
    ],
    bestOption: 'A',
    explanation:
      'Literasi anti-hoaks menuntut verifikasi fakta sebelum bertindak dan klarifikasi konstruktif menggunakan rujukan resmi instansi.',
  },
  {
    id: 'tkp-16',
    category: 'TKP',
    topic: 'Sosial Budaya · Pelayanan Bagi Penyandang Disabilitas',
    question:
      'Seorang peserta ujian tunarungu kesulitan memahami instruksi pengumuman pengeras suara di ruang tunggu pendaftaran ulang. Sebagai petugas panitia, tindakan terbaik Anda adalah...',
    options: [
      { key: 'A', text: 'Menghampirinya dengan ramah, berkomunikasi menggunakan catatan tertulis atau bahasa tubuh yang jelas secara sejajar, serta mendampinginya hingga memahami alur ruang ujian', score: 5 },
      { key: 'B', text: 'Memberikan brosur panduan tertulis lengkap dan menunjuk arah ruang ujian secara jelas', score: 4 },
      { key: 'C', text: 'Meminta petugas keamanan mengantarkannya langsung ke meja panitia di lantai atas', score: 3 },
      { key: 'D', text: 'Menunggunya bertanya terlebih dahulu kepada petugas lain apabila ia memang membutuhkan bantuan', score: 2 },
      { key: 'E', text: 'Memintanya membawa pendamping keluarga sendiri jika ingin memahami pengumuman ruangan', score: 1 },
    ],
    bestOption: 'A',
    explanation:
      'Layanan publik inklusif memastikan setiap warga negara termasuk penyandang disabilitas memperoleh akses informasi yang setara dan bermartabat.',
  },
  {
    id: 'tkp-17',
    category: 'TKP',
    topic: 'Loyal · Menjaga Rahasia Jabatan',
    question:
      'Saat berkumpul di warung kopi, seorang kenalan lama yang berprofesi sebagai pemasok barang menanyakan bocoran nilai Harga Perkiraan Sendiri (HPS) proyek pengadaan yang akan dilelang kantor Anda minggu depan. Sikap Anda adalah...',
    options: [
      { key: 'A', text: 'Menjaga kerahasiaan data jabatan secara mutlak dengan menolak membocorkan informasi tersebut secara sopan serta mengarahkannya memantau pengumuman resmi pada portal pengadaan', score: 5 },
      { key: 'B', text: 'Mengalihkan pembicaraan ke topik lain dan menegaskan bahwa seluruh informasi lelang hanya tersedia di portal resmi', score: 4 },
      { key: 'C', text: 'Mengatakan bahwa Anda belum mengetahui angkanya meskipun sebenarnya berkas ada di meja kerja Anda', score: 3 },
      { key: 'D', text: 'Memberikan kisaran angka secara kasar agar hubungan pertemanan tetap terjaga baik', score: 2 },
      { key: 'E', text: 'Membocorkan angka HPS dengan syarat kenalan tersebut tidak menyebut nama Anda', score: 1 },
    ],
    bestOption: 'A',
    explanation:
      'Nilai Loyal dan Akuntabel mewajibkan ASN menjaga rahasia jabatan dan mencegah praktik persekongkolan lelang barang/jasa pemerintah.',
  },
  {
    id: 'tkp-18',
    category: 'TKP',
    topic: 'Profesionalisme · Menghadapi Kritik Atasan',
    question:
      'Atasan Anda mengembalikan naskah telaahan staf yang Anda susun karena dinilai kurang mendalam pada bagian analisis risiko. Reaksi yang paling tepat adalah...',
    options: [
      { key: 'A', text: 'Menerima masukan dengan terbuka, mencatat poin perbaikan yang diperlukan, segera melengkapi analisis risiko dengan data pendukung, dan menyerahkan kembali tepat waktu', score: 5 },
      { key: 'B', text: 'Menanyakan contoh format analisis risiko yang diharapkan atasan lalu memperbaikinya sesuai arahan', score: 4 },
      { key: 'C', text: 'Memperbaiki bagian analisis risiko seperlunya saja agar cepat selesai dalam hari yang sama', score: 3 },
      { key: 'D', text: 'Merasa kecewa dan menjelaskan bahwa waktu penyusunan kemarin sangat terbatas', score: 2 },
      { key: 'E', text: 'Menganggap atasan terlalu perfeksionis dan menunda perbaikan sampai ditagih kembali', score: 1 },
    ],
    bestOption: 'A',
    explanation:
      'Profesionalisme berorientasi pada perbaikan kualitas kerja secara objektif dan responsif terhadap umpan balik konstruktif.',
  },
  {
    id: 'tkp-19',
    category: 'TKP',
    topic: 'Teknologi Informasi · Digitalisasi Arsip Kantor',
    question:
      'Anda melihat tumpukan surat masuk tiga tahun terakhir di gudang arsip mulai rusak karena lembap sehingga pencarian dokumen lama selalu memakan waktu berjam-jam. Inisiatif terbaik Anda adalah...',
    options: [
      { key: 'A', text: 'Mengusulkan program digitalisasi arsip terindeks kepada pimpinan, membuat standar penamaan berkas digital, serta mengajak tim memilah dan memindai dokumen prioritas secara bertahap', score: 5 },
      { key: 'B', text: 'Merapikan kembali tumpukan arsip fisik ke dalam map ordner baru dan memberi label tahun di rak gudang', score: 4 },
      { key: 'C', text: 'Memindai surat-surat penting milik bagian Anda sendiri terlebih dahulu ke komputer kantor', score: 3 },
      { key: 'D', text: 'Menunggu hingga pihak arsip pusat turun memeriksa kondisi gudang sekolah/kantor', score: 2 },
      { key: 'E', text: 'Membiarkannya saja karena menganggap tugas tersebut menjadi tanggung jawab petugas kebersihan', score: 1 },
    ],
    bestOption: 'A',
    explanation:
      'Inovasi berbasis teknologi informasi untuk menyelesaikan masalah nyata penumpukan dan kerentanan arsip fisik menunjukkan karakter ASN adaptif dan solutif.',
  },
  {
    id: 'tkp-20',
    category: 'TKP',
    topic: 'Jejaring Kerja · Koordinasi Dengan Mitra Sekolah',
    question:
      'Dalam penyelenggaraan asesmen bersama antar-5 sekolah di gugus, terdapat ketidaksepakatan mengenai jadwal pelaksanaan karena dua sekolah masih memiliki agenda rapat komite. Sebagai koordinator gugus, Anda akan...',
    options: [
      { key: 'A', text: 'Mengadakan musyawarah daring singkat bersama seluruh perwakilan kepala sekolah untuk menyepakati jadwal alternatif yang tidak berbenturan dan menguntungkan semua siswa', score: 5 },
      { key: 'B', text: 'Meminta dua sekolah tersebut menyesuaikan agenda komite mereka atau mengikuti jadwal susulan di minggu berikutnya', score: 4 },
      { key: 'C', text: 'Menjalankan asesmen untuk tiga sekolah terlebih dahulu sambil menunggu dua sekolah lain siap', score: 3 },
      { key: 'D', text: 'Menetapkan satu jadwal sepihak melalui surat tanpa menanyakan kesanggupan tiap sekolah', score: 2 },
      { key: 'E', text: 'Membatalkan agenda asesmen bersama gugus tahun ini karena sulit menyamakan jadwal', score: 1 },
    ],
    bestOption: 'A',
    explanation:
      'Koordinasi partisipatif menghasilkan keputusan bersama yang tetap menjaga kualitas pelaksanaan program tanpa mengorbankan mitra.',
  },
  {
    id: 'tkp-21',
    category: 'TKP',
    topic: 'Pelayanan Publik · Antrean Panjang Gangguan Jaringan',
    question:
      'Jaringan internet kantor tiba-tiba terputus selama 30 menit saat puluhan warga sedang mengantre untuk verifikasi berkas secara daring. Langkah Anda adalah...',
    options: [
      { key: 'A', text: 'Segera menginformasikan kendala secara jujur dengan ramah kepada pemohon, melakukan verifikasi kelengkapan fisik berkas sambil berkoordinasi dengan tim IT/hotspot cadangan, sehingga saat jaringan pulih berkas langsung diproses cepat', score: 5 },
      { key: 'B', text: 'Meminta warga tetap menunggu dengan tertib sambil terus menghubungi tim IT agar perbaikan dipercepat', score: 4 },
      { key: 'C', text: 'Mencatat nomor antrean warga dan menyarankan mereka kembali setelah jam istirahat siang', score: 3 },
      { key: 'D', text: 'Menutup loket sementara tanpa memberi pengumuman jelas sampai internet menyala normal kembali', score: 2 },
      { key: 'E', text: 'Menyalahkan penyedia layanan internet di hadapan warga dan meminta mereka pulang saja', score: 1 },
    ],
    bestOption: 'A',
    explanation:
      'Pemecahan masalah cepat (melakukan pra-verifikasi fisik saat jaringan terganggu + komunikasi transparan) mencegah penumpukan waktu tunggu warga.',
  },
  {
    id: 'tkp-22',
    category: 'TKP',
    topic: 'Anti-Radikalisme · Sikap Menghadapi Ujaran Kebencian',
    question:
      'Seorang rekan kerja menolak bekerja satu tim dengan pegawai baru hanya karena perbedaan daerah asal dan logat bicara yang dianggapnya tidak sejalan dengan mayoritas kantor. Tindakan Anda adalah...',
    options: [
      { key: 'A', text: 'Menolak pandangan diskriminatif tersebut secara tegas namun santun, mengajak rekan baru berkolaborasi aktif, serta mengingatkan pentingnya profesionalisme dalam keberagaman NKRI', score: 5 },
      { key: 'B', text: 'Menyambut rekan baru tersebut di tim Anda agar ia merasa diterima dan tetap produktif', score: 4 },
      { key: 'C', text: 'Menyarankan rekan yang menolak tersebut berbicara langsung dengan kepala bagian mengenai pembagian tim', score: 3 },
      { key: 'D', text: 'Memilih netral tanpa menegur perilaku diskriminatif agar hubungan dengan rekan lama tetap aman', score: 2 },
      { key: 'E', text: 'Mendukung penolakan tersebut agar tim hanya diisi pegawai dari satu latar belakang daerah saja', score: 1 },
    ],
    bestOption: 'A',
    explanation:
      'ASN berperan sebagai perekat bangsa dan penolak segala bentuk diskriminasi berbasis suku, agama, ras, dan antargolongan.',
  },
  {
    id: 'tkp-23',
    category: 'TKP',
    topic: 'Akuntabel · Penggunaan Fasilitas Dinas',
    question:
      'Anda melihat rekan sekantor rutin menggunakan printer warna dan kertas dinas dalam jumlah besar setiap akhir pekan untuk mencetak modul bimbingan belajar komersial pribadinya. Sikap Anda adalah...',
    options: [
      { key: 'A', text: 'Mengingatkannya secara pribadi dengan etis bahwa fasilitas kantor hanya boleh dipakai untuk keperluan dinas sesuai aturan akuntabilitas aset negara', score: 5 },
      { key: 'B', text: 'Melaporkan kebiasaan penyalahgunaan barang milik negara tersebut ke bagian perlengkapan agar ditindak sesuai tata tertib', score: 4 },
      { key: 'C', text: 'Memberi sindiran halus di ruang kerja agar ia sadar bahwa rekan lain memperhatikan tindakannya', score: 3 },
      { key: 'D', text: 'Mengunci lemari kertas di luar jam kerja tanpa menyampaikan teguran langsung', score: 2 },
      { key: 'E', text: 'Membiarkannya atau bahkan ikut memakai fasilitas kantor untuk keperluan usaha pribadi', score: 1 },
    ],
    bestOption: 'A',
    explanation:
      'Menjaga integritas aset negara dimulai dari komunikasi korektif yang berani namun santun, serta pelaporan berjenjang bila terus diabaikan.',
  },
  {
    id: 'tkp-24',
    category: 'TKP',
    topic: 'Adaptif · Perubahan Penugasan Lintas Bidang',
    question:
      'Karena kebutuhan organisasi yang mendadak, pimpinan memindahkan Anda dari bidang perencanaan ke bidang pelayanan pengaduan masyarakat yang belum pernah Anda tangani. Respons Anda adalah...',
    options: [
      { key: 'A', text: 'Menerima penugasan sebagai amanah pengembangan kompetensi, segera mempelajari SOP layanan pengaduan, serta membangun koordinasi aktif dengan tim baru', score: 5 },
      { key: 'B', text: 'Menerima tugas dengan baik dan meminta masa orientasi singkat dari pejabat bidang pengaduan', score: 4 },
      { key: 'C', text: 'Menjalankan tugas semampunya terlebih dahulu sambil tetap lebih banyak membantu pekerjaan bidang lama', score: 3 },
      { key: 'D', text: 'Mengajukan keberatan tertulis karena merasa latar belakang Anda hanya cocok di bidang perencanaan', score: 2 },
      { key: 'E', text: 'Bekerja setengah hati dan sering absen agar pimpinan mempertimbangkan memindahkan kembali', score: 1 },
    ],
    bestOption: 'A',
    explanation:
      'ASN harus siap ditempatkan dan ditugaskan sesuai kebutuhan organisasi dengan semangat belajar cepat serta menjaga kualitas pelayanan.',
  },
  {
    id: 'tkp-25',
    category: 'TKP',
    topic: 'Sosial Budaya · Menghormati Ibadah Rekan Kerja',
    question:
      'Saat menyusun jadwal rapat evaluasi bulanan yang melibatkan tim lintas agama, waktu rapat awal ternyata bertepatan dengan jam ibadah utama sebagian anggota tim pada hari Jumat atau Minggu. Langkah Anda adalah...',
    options: [
      { key: 'A', text: 'Mengatur ulang jadwal rapat ke slot waktu netral agar seluruh anggota dapat mengikuti ibadah dengan tenang sekaligus berpartisipasi penuh dalam rapat', score: 5 },
      { key: 'B', text: 'Tetap mengadakan rapat di waktu berbeda dan memastikan peserta yang beribadah mendapat notulen lengkap', score: 4 },
      { key: 'C', text: 'Mempersilakan mereka keluar lebih awal di tengah rapat saat jam ibadah tiba', score: 3 },
      { key: 'D', text: 'Melaksanakan rapat tetap sesuai jam tersebut tanpa penyesuaian karena dianggap urusan mendesak', score: 2 },
      { key: 'E', text: 'Meminta rekan yang beribadah meninggalkan ibadahnya demi kehadiran penuh di rapat kantor', score: 1 },
    ],
    bestOption: 'A',
    explanation:
      'Penghormatan nyata terhadap kebebasan beribadah menciptakan iklim kerja harmonis, inklusif, dan produktif.',
  },
  {
    id: 'tkp-26',
    category: 'TKP',
    topic: 'Profesionalisme · Kesalahan Input Data Publik',
    question:
      'Setelah laporan tahunan instansi diunggah ke situs web, Anda baru menyadari terdapat kekeliruan penulisan satu angka persentase serapan anggaran pada halaman lampiran. Sikap Anda adalah...',
    options: [
      { key: 'A', text: 'Segera melaporkan temuan tersebut ke pimpinan dan tim TI, memperbaiki berkas lampiran dengan catatan revisi yang transparan, dan mengecek ulang seluruh tabel lainnya', score: 5 },
      { key: 'B', text: 'Memperbaiki angka tersebut secara diam-diam di dokumen sumber lalu mengunggah ulang berkasnya', score: 4 },
      { key: 'C', text: 'Mencatat kekeliruan tersebut untuk diperbaiki baru pada laporan tahun anggaran berikutnya', score: 3 },
      { key: 'D', text: 'Membiarkannya saja karena letaknya hanya di lampiran belakang yang jarang dibaca orang', score: 2 },
      { key: 'E', text: 'Menghapus seluruh dokumen laporan tahunan dari situs web tanpa penjelasan apa pun', score: 1 },
    ],
    bestOption: 'A',
    explanation:
      'Akuntabilitas publik menuntut keterbukaan koreksi dan pengendalian mutu menyeluruh agar tidak menyesatkan pengambil kebijakan maupun masyarakat.',
  },
  {
    id: 'tkp-27',
    category: 'TKP',
    topic: 'Teknologi Informasi · Otomasi Tugas Rutin',
    question:
      'Anda mendapati staf tata usaha menghabiskan 3 hari setiap bulan hanya untuk menyalin manual daftar hadir ke format rekapitulasi laporan bulanan. Sebagai ASN yang memahami pemanfaatan TIK, tindakan Anda adalah...',
    options: [
      { key: 'A', text: 'Membuat rumus otomatis/skrip templat rekap yang tervalidasi, menguji akurasinya bersama staf TU, dan melatih cara penggunaannya agar pekerjaan tuntas dalam hitungan menit', score: 5 },
      { key: 'B', text: 'Mengusulkan pembelian aplikasi berbayar baru kepada kepala bagian tanpa mencoba mengoptimalkan alat yang ada', score: 4 },
      { key: 'C', text: 'Membantu staf TU menyalin data tersebut secara manual bersama-sama agar lebih cepat selesai', score: 3 },
      { key: 'D', text: 'Membiarkan cara manual terus berjalan karena sudah menjadi kebiasaan kantor sejak lama', score: 2 },
      { key: 'E', text: 'Menyalahkan staf TU karena dinilai lambat bekerja dibanding kantor lain', score: 1 },
    ],
    bestOption: 'A',
    explanation:
      'Pemanfaatan teknologi tepat guna serta transfer keterampilan kepada rekan kerja meningkatkan efisiensi kerja seluruh organisasi secara berkelanjutan.',
  },
  {
    id: 'tkp-28',
    category: 'TKP',
    topic: 'Pelayanan Publik · Menjaga Sikap Saat Dimarahi Pemohon',
    question:
      'Seorang pemohon layanan berbicara dengan nada tinggi dan memarahi Anda di loket karena berkas pengajuannya ditolak sistem pusat akibat data NIK belum padan di Dukcapil. Sikap Anda adalah...',
    options: [
      { key: 'A', text: 'Tetap tenang, mendengarkan keluhannya dengan empati tanpa memotong, menjelaskan penyebab kendala sistem secara jelas dengan nada rendah, serta memandu langkah pemadanan NIK di Dukcapil agar berkas bisa segera diproses', score: 5 },
      { key: 'B', text: 'Mempersilakannya duduk tenang sambil menunjukkan bukti keterangan error NIK dari layar monitor dengan sopan', score: 4 },
      { key: 'C', text: 'Diam saja hingga ia selesai marah lalu menyuruhnya mengurus sendiri ke kantor catatan sipil', score: 3 },
      { key: 'D', text: 'Memanggil petugas keamanan untuk segera mengeluarkan pemohon dari area loket sebelum dijelaskan', score: 2 },
      { key: 'E', text: 'Membalas membentak pemohon karena merasa kesalahan berasal dari datanya sendiri, bukan dari petugas', score: 1 },
    ],
    bestOption: 'A',
    explanation:
      'Kematangan emosional dan kemampuan memberi solusi langkah lanjut di tengah tekanan layanan merupakan ciri utama pelayanan publik prima.',
  },
  {
    id: 'tkp-29',
    category: 'TKP',
    topic: 'Jejaring Kerja · Membagi Kredit Keberhasilan Tim',
    question:
      'Proyek inovasi kurikulum yang Anda gagas bersama tiga rekan lain memperoleh penghargaan terbaik tingkat kabupaten, dan pimpinan memuji nama Anda di depan forum dinas. Sikap Anda adalah...',
    options: [
      { key: 'A', text: 'Mengucapkan terima kasih sambil menyebutkan kontribusi spesifik ketiga rekan tim di hadapan forum agar seluruh anggota mendapat pengakuan yang setara', score: 5 },
      { key: 'B', text: 'Menerima penghargaan tersebut lalu mentraktir ketiga rekan tim setelah acara selesai', score: 4 },
      { key: 'C', text: 'Mengucapkan terima kasih singkat dan menyebut keberhasilan merupakan hasil kerja bagian secara umum', score: 3 },
      { key: 'D', text: 'Menganggap wajar pujian hanya tertuju kepada Anda sebagai penggagas ide awal', score: 2 },
      { key: 'E', text: 'Mengklaim seluruh rancangan proyek dibuat sendiri agar peluang promosi jabatan lebih besar', score: 1 },
    ],
    bestOption: 'A',
    explanation:
      'Pemimpin kolaboratif yang berintegritas selalu mengakui dan mengapresiasi kontribusi setiap anggota tim secara terbuka.',
  },
  {
    id: 'tkp-30',
    category: 'TKP',
    topic: 'Anti-Radikalisme · Sikap Terhadap Konten Intoleran Siswa',
    question:
      'Seorang guru melaporkan bahwa terdapat poster bermuatan ujaran kebencian terhadap suku tertentu ditempel secara diam-diam di papan mading sekolah. Langkah cepat dan edukatif Anda sebagai pejabat pembina adalah...',
    options: [
      { key: 'A', text: 'Segera mengamankan poster tersebut secara tertib, berkoordinasi dengan kepala sekolah dan guru BK untuk melakukan pembinaan empatik-ideologis kepada siswa, serta menggiatkan program literasi kebangsaan inklusif', score: 5 },
      { key: 'B', text: 'Menurunkan poster segera dan memerintahkan sekolah memasang pengumuman larangan ujaran kebencian di mading', score: 4 },
      { key: 'C', text: 'Meminta wali kelas menyelidiki siapa pelakunya tanpa memberikan materi edukasi lanjutan', score: 3 },
      { key: 'D', text: 'Menutup permanen seluruh papan mading sekolah agar tidak ada lagi siswa yang menempel poster', score: 2 },
      { key: 'E', text: 'Mengabaikannya karena menganggap hal itu sekadar kenakalan remaja biasa', score: 1 },
    ],
    bestOption: 'A',
    explanation:
      'Penanganan dini yang tegas terhadap konten intoleran disertai pembinaan karakter dan penguatan wawasan kebangsaan menjaga lingkungan pendidikan tetap aman dan toleran.',
  },
  {
    id: 'tkp-31',
    category: 'TKP',
    topic: 'Kompeten · Membimbing Pegawai Magang',
    question:
      'Unit Anda menerima mahasiswa magang yang diberi tugas membantu pengarsipan, namun pada hari ketiga ia masih sering salah mengelompokkan kode surat. Tindakan Anda adalah...',
    options: [
      { key: 'A', text: 'Meluangkan waktu sejenak menjelaskan logika pengkodean surat disertai daftar panduan singkat, lalu mengecek beberapa sampel pertama bersamanya', score: 5 },
      { key: 'B', text: 'Memberikan buku pedoman tata naskah dinas dan memintanya membaca ulang bagian pengkodean', score: 4 },
      { key: 'C', text: 'Memperbaiki sendiri seluruh berkas yang salah susun tanpa memberitahunya', score: 3 },
      { key: 'D', text: 'Mengalihkan tugasnya ke pekerjaan fotokopi saja agar tidak merepotkan pegawai lain', score: 2 },
      { key: 'E', text: 'Memarahinya di depan ruangan karena dianggap tidak teliti', score: 1 },
    ],
    bestOption: 'A',
    explanation:
      'Kompetensi ASN mencakup membantu orang lain belajar ("helping others learn") secara sistematis dan sabar.',
  },
  {
    id: 'tkp-32',
    category: 'TKP',
    topic: 'Profesionalisme · Kepatuhan Jam Kerja & Disiplin',
    question:
      'Setelah menyelesaikan pekerjaan utama lebih awal pada pukul 15.00 WIB—sedangkan jam pulang resmi adalah pukul 16.00 WIB—beberapa rekan mengajak Anda keluar meninggalkan kantor lebih dulu untuk menghindari macet. Sikap Anda adalah...',
    options: [
      { key: 'A', text: 'Menolak ajakan tersebut secara santun, tetap berada di kantor hingga pukul 16.00 WIB sesuai disiplin ASN, dan memanfaatkan sisa waktu untuk merapikan rencana kerja besok atau membantu rekan yang masih sibuk', score: 5 },
      { key: 'B', text: 'Tetap berada di ruang kerja hingga pukul 16.00 WIB sambil membaca peraturan terbaru', score: 4 },
      { key: 'C', text: 'Menunggu hingga pukul 15.45 WIB di kantor baru berkemas ke area parkir', score: 3 },
      { key: 'D', text: 'Ikut pulang pukul 15.00 WIB asalkan sudah menuntaskan pekerjaan harian sendiri', score: 2 },
      { key: 'E', text: 'Menitipkan absensi kepulangan kepada petugas keamanan agar bisa pulang lebih awal setiap hari', score: 1 },
    ],
    bestOption: 'A',
    explanation:
      'Kepatuhan pada jam kerja resmi dan pemanfaatan sisa waktu kerja untuk mendukung produktivitas tim merupakan wujud disiplin dan akuntabilitas ASN.',
  },
  {
    id: 'tkp-33',
    category: 'TKP',
    topic: 'Pelayanan Publik · Kejelasan Informasi Persyaratan',
    question:
      'Banyak pemohon izin operasional lembaga kursus sering bolak-balik ke kantor karena kelengkapan dokumennya kurang. Sebagai petugas layanan, terobosan terbaik yang Anda lakukan adalah...',
    options: [
      { key: 'A', text: 'Menyusun daftar periksa (checklist) persyaratan yang ringkas dalam format poster loket dan tautan QR daring sehingga pemohon dapat mengecek kelengkapan sebelum berangkat ke kantor', score: 5 },
      { key: 'B', text: 'Menjelaskan secara lisan seluruh persyaratan secara lengkap apabila ada pemohon yang menelepon', score: 4 },
      { key: 'C', text: 'Mencatat kekurangan berkas di secarik kertas saat pemohon sudah tiba di loket', score: 3 },
      { key: 'D', text: 'Mengembalikan langsung berkas yang kurang tanpa menjelaskan letak kekurangannya secara rinci', score: 2 },
      { key: 'E', text: 'Menganggap hal tersebut sepenuhnya kesalahan pemohon karena tidak teliti mencari info sendiri', score: 1 },
    ],
    bestOption: 'A',
    explanation:
      'Inovasi pencegahan (checklist cetak dan QR digital) memangkas waktu dan biaya masyarakat serta meningkatkan mutu pelayanan publik secara sistematis.',
  },
  {
    id: 'tkp-34',
    category: 'TKP',
    topic: 'Sosial Budaya · Musyawarah Antarperwakilan Masyarakat',
    question:
      'Dalam forum konsultasi publik rencana penataan zonasi penerimaan peserta didik baru (PPDB), warga dari dua kelurahan berbeda pendapat keras mengenai batas jarak radius. Sikap Anda sebagai moderator adalah...',
    options: [
      { key: 'A', text: 'Menghargai seluruh aspirasi warga, memaparkan data peta kepadatan siswa secara objektif, serta memfasilitasi musyawarah untuk merumuskan opsi zonasi yang paling adil dan sesuai aturan', score: 5 },
      { key: 'B', text: 'Mencatat semua usulan kedua kelurahan untuk dibahas secara tertutup di tingkat pimpinan dinas', score: 4 },
      { key: 'C', text: 'Membacakan peraturan menteri terkait zonasi tanpa memberi ruang diskusi tambahan', score: 3 },
      { key: 'D', text: 'Menghentikan forum lebih cepat karena perdebatan dinilai memanas', score: 2 },
      { key: 'E', text: 'Memenangkan usulan kelurahan yang jumlah pendukungnya hadir lebih banyak di ruangan', score: 1 },
    ],
    bestOption: 'A',
    explanation:
      'Moderasi berbasis data objektif dan musyawarah adil menjembatani kepentingan publik sekaligus menjaga kepatuhan terhadap regulasi.',
  },
  {
    id: 'tkp-35',
    category: 'TKP',
    topic: 'Teknologi Informasi · Etika Komunikasi Daring Resmi',
    question:
      'Anda tergabung dalam grup WhatsApp resmi koordinasi pengawas dan kepala sekolah se-kabupaten. Seseorang mengirim tautan promo belanja daring dan lelucon tidak pantas yang memicu kegaduhan. Tindakan Anda adalah...',
    options: [
      { key: 'A', text: 'Tidak ikut menanggapi lelucon, mengingatkan secara santun bersama admin agar grup tetap difokuskan pada komunikasi kedinasan resmi, serta menghapus/melaporkan pesan spam sesuai tata tertib grup', score: 5 },
      { key: 'B', text: 'Menghubungi pengirim tautan secara pribadi agar menarik kembali pesannya demi etika forum dinas', score: 4 },
      { key: 'C', text: 'Langsung mengirim dokumen undangan rapat resmi agar pesan di grup kembali ke topik kerja', score: 3 },
      { key: 'D', text: 'Ikut tertawa singkat di grup untuk menjaga keakraban bersama rekan lain', score: 2 },
      { key: 'E', text: 'Menimpali dengan mengirim iklan produk sampingan pribadi di grup dinas tersebut', score: 1 },
    ],
    bestOption: 'A',
    explanation:
      'Menjaga netiket dan fokus profesionalisme pada saluran komunikasi kedinasan menunjukkan kematangan budaya digital ASN.',
  },
  {
    id: 'tkp-36',
    category: 'TKP',
    topic: 'Loyal · Menjalankan Keputusan Rapat Meski Ide Tidak Terpilih',
    question:
      'Usulan Anda mengenai sistem penjadwalan piket mingguan tidak disetujui dalam rapat karena mayoritas tim memilih skema lain yang diajukan rekan kerja. Sikap Anda selanjutnya adalah...',
    options: [
      { key: 'A', text: 'Menerima hasil musyawarah secara lapang dada, mendukung penuh pelaksanaan skema terpilih, dan berkontribusi optimal menyukseskannya', score: 5 },
      { key: 'B', text: 'Menjalankan bagian tugas sesuai skema terpilih secara tertib sesuai kesepakatan rapat', score: 4 },
      { key: 'C', text: 'Melaksanakan skema terpilih sambil tetap mencatat bila suatu saat muncul kekurangannya', score: 3 },
      { key: 'D', text: 'Enggan hadir pada evaluasi pelaksanaan piket berikutnya karena kecewa ide ditolak', score: 2 },
      { key: 'E', text: 'Mengajak beberapa rekan mengabaikan jadwal baru dan tetap memakai usulan pribadi Anda', score: 1 },
    ],
    bestOption: 'A',
    explanation:
      'Integritas organisasi menuntut komitmen menjalankan keputusan kolektif dengan profesional meskipun berbeda dengan preferensi pribadi awal.',
  },
  {
    id: 'tkp-37',
    category: 'TKP',
    topic: 'Adaptif · Pemanfaatan AI & Otomasi Secara Etis',
    question:
      'Rekan Anda menggunakan perangkat lunak pembuat draf dokumen otomatis untuk menyusun naskah kebijakan, namun langsung mencetaknya tanpa membaca ulang sehingga banyak istilah hukum yang keliru. Sebagai anggota tim penelaah, sikap Anda adalah...',
    options: [
      { key: 'A', text: 'Memanfaatkan teknologi otomatisasi sebagai alat bantu awal, melakukan verifikasi menyeluruh atas akurasi regulasi dan tata naskah dinas, serta mengedukasi rekan pentingnya kendali mutu manusia', score: 5 },
      { key: 'B', text: 'Memeriksa dan menyunting seluruh kekeliruan istilah hukum pada draf tersebut sebelum diajukan ke pimpinan', score: 4 },
      { key: 'C', text: 'Mengembalikan draf kepada rekan tersebut untuk diperbaiki ulang secara manual seluruhnya', score: 3 },
      { key: 'D', text: 'Melarang sama sekali penggunaan alat bantu digital di lingkungan kantor', score: 2 },
      { key: 'E', text: 'Meloloskan naskah ke meja pimpinan tanpa koreksi karena merasa bukan Anda yang mengetiknya', score: 1 },
    ],
    bestOption: 'A',
    explanation:
      'Adaptif dan bertanggung jawab berarti memadukan kecepatan teknologi dengan ketelitian verifikasi substantif oleh ASN.',
  },
  {
    id: 'tkp-38',
    category: 'TKP',
    topic: 'Jejaring Kerja · Keterbukaan Berbagi Sumber Belajar',
    question:
      'Anda baru saja menyusun templat analisis butir soal yang sangat memudahkan kerja guru, dan guru dari sekolah lain yang bukan binaan Anda meminta izin memakainya. Sikap Anda adalah...',
    options: [
      { key: 'A', text: 'Dengan senang hati membagikan templat tersebut disertai panduan singkat penggunaan selama bukan dokumen rahasia negara demi kemajuan mutu pendidikan bersama', score: 5 },
      { key: 'B', text: 'Mengirimkan file templatnya lewat email apabila Anda sudah selesai menggunakan untuk sekolah binaan', score: 4 },
      { key: 'C', text: 'Memintanya mengajukan surat permohonan resmi terlebih dahulu ke kepala dinas sebelum berbagi file', score: 3 },
      { key: 'D', text: 'Hanya membagikan tangkapan layar tampilannya saja agar metode kerja Anda tidak ditiru persis', score: 2 },
      { key: 'E', text: 'Menolak berbagi atau menawarkannya dengan syarat imbalan uang pribadi', score: 1 },
    ],
    bestOption: 'A',
    explanation:
      'Semangat kolaboratif dan berbagi praktik baik (knowledge sharing) sesama pendidik dan ASN mempercepat peningkatan kualitas pelayanan publik.',
  },
  {
    id: 'tkp-39',
    category: 'TKP',
    topic: 'Pelayanan Publik · Tindak Lanjut Berkas Tertunda',
    question:
      'Sehari sebelum libur panjang akhir pekan, Anda menyadari terdapat satu berkas permohonan rekomendasi siswa berprestasi yang belum sempat Anda tanda tangankan ke pimpinan karena meja pimpinan sedang penuh. Langkah Anda adalah...',
    options: [
      { key: 'A', text: 'Berkoordinasi cepat dengan sekretaris pimpinan agar berkas mendesak tersebut diprioritaskan ditandatangani hari itu juga supaya siswa tidak dirugikan libur panjang', score: 5 },
      { key: 'B', text: 'Menghubungi pemohon untuk mengabarkan status berkas secara jujur serta memastikan proses tuntas tepat pada hari kerja pertama', score: 4 },
      { key: 'C', text: 'Menaruh berkas tersebut di urutan paling atas meja pimpinan agar langsung terlihat setelah liburan', score: 3 },
      { key: 'D', text: 'Membiarkannya di tumpukan reguler karena memang hari sudah sore menjelang libur', score: 2 },
      { key: 'E', text: 'Menunda pengecekan berkas tanpa memberi kabar kepada pemohon maupun pimpinan', score: 1 },
    ],
    bestOption: 'A',
    explanation:
      'Rasa tanggung jawab terhadap dampak nyata layanan bagi masyarakat mendorong upaya proaktif menuntaskan berkas mendesak sebelum jeda hari libur.',
  },
  {
    id: 'tkp-40',
    category: 'TKP',
    topic: 'Anti-Radikalisme · Netralitas Layanan Bagi Semua Golongan',
    question:
      'Sebuah organisasi kemasyarakatan yang memiliki pandangan berbeda dengan keyakinan pribadi Anda mengajukan izin peminjaman aula serbaguna dinas untuk seminar literasi keluarga yang telah memenuhi seluruh syarat hukum resmi. Sikap Anda adalah...',
    options: [
      { key: 'A', text: 'Memproses permohonan secara objektif, profesional, dan setara sesuai regulasi yang berlaku tanpa mencampuradukkan sentimen pribadi', score: 5 },
      { key: 'B', text: 'Meneruskan berkas sesuai prosedur sambil memastikan panitia menandatangani pakta ketertiban fasilitas umum', score: 4 },
      { key: 'C', text: 'Meminta rekan lain yang menangani berkas tersebut agar Anda tidak berinteraksi langsung', score: 3 },
      { key: 'D', text: 'Menunda-nunda persetujuan dengan mencari alasan teknis jadwal pemeliharaan gedung', score: 2 },
      { key: 'E', text: 'Menolak permohonan secara sepihak semata-mata karena perbedaan keyakinan pribadi', score: 1 },
    ],
    bestOption: 'A',
    explanation:
      'ASN wajib melayani seluruh warga negara dan organisasi sah secara adil, objektif, dan bebas diskriminasi.',
  },
  {
    id: 'tkp-41',
    category: 'TKP',
    topic: 'Profesionalisme · Akurasi Perjalanan Dinas',
    question:
      'Setelah menyelesaikan tugas perjalanan dinas luar kota selama dua hari, sisa uang harian resmi tidak seluruhnya habis terpakai menurut kebutuhan wajar Anda, sementara hotel tempat menginap menawarkan kuitansi yang bisa disesuaikan nilainya ke batas maksimal pagu. Sikap Anda adalah...',
    options: [
      { key: 'A', text: 'Menolak penawaran manipulasi kuitansi secara tegas dan mempertanggungjawabkan biaya penginapan secara jujur sesuai bukti transaksi riil (at cost)', score: 5 },
      { key: 'B', text: 'Meminta kuitansi asli sesuai nominal pembayaran sebenarnya agar laporan pertanggungjawaban sah', score: 4 },
      { key: 'C', text: 'Menyerahkan seluruh nota riil kepada bendahara untuk disesuaikan dengan aturan batas maksimal', score: 3 },
      { key: 'D', text: 'Menyetujui penawaran kuitansi lebih tinggi untuk menutup biaya oleh-oleh rekan kantor', score: 2 },
      { key: 'E', text: 'Menerima kuitansi fiktif tersebut untuk keuntungan pribadi selama tidak melampaui pagu', score: 1 },
    ],
    bestOption: 'A',
    explanation:
      'Pertanggungjawaban keuangan negara yang jujur (at cost) dan menolak mark-up kuitansi merupakan inti integritas dan akuntabilitas ASN.',
  },
  {
    id: 'tkp-42',
    category: 'TKP',
    topic: 'Sosial Budaya · Menghargai Bahasa & Adat Tamu Daerah',
    question:
      'Seorang orang tua murid dari desa pedalaman datang ke kantor dinas untuk berkonsultasi namun hanya fasih berbahasa daerah setempat dan tampak canggung berbicara bahasa Indonesia. Tindakan Anda adalah...',
    options: [
      { key: 'A', text: 'Menyambutnya dengan hangat, mengajak rekan yang memahami bahasa daerah tersebut membantu menerjemahkan dengan ramah, dan melayani kebutuhannya hingga tuntas', score: 5 },
      { key: 'B', text: 'Berbicara pelan menggunakan bahasa Indonesia sederhana dan isyarat yang ramah agar tetap saling mengerti', score: 4 },
      { key: 'C', text: 'Memintanya menuliskan maksud kedatangannya di kertas dengan bantuan pendamping yang ikut bersamanya', score: 3 },
      { key: 'D', text: 'Menyarankannya pulang terlebih dahulu dan membawa penerjemah dari desanya besok', score: 2 },
      { key: 'E', text: 'Menunjukkan sikap kesal karena menganggap setiap tamu kantor wajib lancar berbahasa resmi', score: 1 },
    ],
    bestOption: 'A',
    explanation:
      'Empati sosial budaya dan kolaborasi tim untuk menjembatani kendala bahasa memastikan akses layanan publik tidak terhambat latar belakang sosial warga.',
  },
  {
    id: 'tkp-43',
    category: 'TKP',
    topic: 'Kompeten · Evaluasi Diri Pasca-Kegiatan',
    question:
      'Sebuah kegiatan bimbingan teknis yang Anda pimpin berjalan lancar, namun kuesioner peserta menunjukkan nilai terendah pada manajemen waktu sesi tanya jawab yang terlalu singkat. Sikap Anda untuk perbaikan kegiatan berikutnya adalah...',
    options: [
      { key: 'A', text: 'Menjadikan hasil kuesioner sebagai bahan evaluasi utama tim, merancang alokasi waktu tanya jawab lebih proporsional serta menyediakan kanal pertanyaan tertulis daring pada bimtek selanjutnya', score: 5 },
      { key: 'B', text: 'Mencatat masukan peserta tersebut dan mengurangi durasi sambutan pembukaan di acara berikutnya', score: 4 },
      { key: 'C', text: 'Menyimpan hasil evaluasi di arsip laporan kegiatan sebagai kelengkapan administrasi', score: 3 },
      { key: 'D', text: 'Menganggap wajar waktu tanya jawab singkat karena materi narasumber sangat padat', score: 2 },
      { key: 'E', text: 'Menghapus butir penilaian manajemen waktu pada kuesioner acara selanjutnya', score: 1 },
    ],
    bestOption: 'A',
    explanation:
      'Perbaikan berkelanjutan berbasis umpan balik pengguna (continuous improvement) mencerminkan kinerja profesional dan kompeten.',
  },
  {
    id: 'tkp-44',
    category: 'TKP',
    topic: 'Teknologi Informasi · Verifikasi Keamanan Tautan Resmi',
    question:
      'Anda menerima email yang mengatasnamakan admin kepegawaian berisi tautan singkat mencurigakan untuk "pembaruan data gaji dalam 1 jam ke depan atau tunjangan diblokir". Langkah pertama yang Anda ambil adalah...',
    options: [
      { key: 'A', text: 'Tidak mengeklik tautan tersebut, memeriksa alamat domain pengirim dan keaslian kabar melalui saluran resmi tim IT/kepegawaian, serta memperingatkan rekan kerja agar waspada phishing', score: 5 },
      { key: 'B', text: 'Bertanya langsung kepada bagian kepegawaian kantor sebelum membuka lampiran atau tautan apa pun', score: 4 },
      { key: 'C', text: 'Menghapus email tersebut langsung dari kotak masuk tanpa mengecek apakah rekan lain menerima hal serupa', score: 3 },
      { key: 'D', text: 'Mengeklik tautan untuk melihat tampilannya tanpa memasukkan kata sandi dulu', score: 2 },
      { key: 'E', text: 'Langsung memasukkan NIP dan kata sandi akun ASN di halaman tautan tersebut karena takut tunjangan terblokir', score: 1 },
    ],
    bestOption: 'A',
    explanation:
      'Kesadaran keamanan siber (anti-phishing) menjaga kredensial individu dan integritas jaringan sistem kepegawaian instansi.',
  },
  {
    id: 'tkp-45',
    category: 'TKP',
    topic: 'Jejaring Kerja · Menyelaraskan Visi Organisasi',
    question:
      'Di akhir tahun anggaran, setiap subbagian diminta menyusun program kerja tahun depan agar tidak tumpang tindih seperti tahun sebelumnya. Kontribusi aktif Anda dalam rapat penyelarasan adalah...',
    options: [
      { key: 'A', text: 'Memaparkan rencana kerja subbagian secara transparan, mengidentifikasi irisan sasaran dengan subbagian lain, dan mengusulkan mekanisme program terpadu agar anggaran lebih efektif berdampak', score: 5 },
      { key: 'B', text: 'Menanyakan rencana kerja subbagian lain sebelum memfinalisasi jadwal kegiatan tim sendiri', score: 4 },
      { key: 'C', text: 'Mengikuti arahan pimpinan dan menyerahkan daftar kegiatan standar tahun lalu tanpa penyesuaian', score: 3 },
      { key: 'D', text: 'Mempertahankan seluruh program subbagian sendiri agar anggaran unit tidak berkurang', score: 2 },
      { key: 'E', text: 'Tidak memaparkan detail jadwal tim Anda agar tidak ditiru subbagian lain', score: 1 },
    ],
    bestOption: 'A',
    explanation:
      'Sinergi perencanaan antarunit menghindari duplikasi anggaran dan memaksimalkan dampak program bagi masyarakat.',
  },
];
