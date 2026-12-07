import type {
  EkstrakurikulerInput,
  EkstrakurikulerOutput,
  KokurikulerInput,
  KokurikulerOutput,
} from '../types/perangkatAjar.ts';
import { isMadrasahJenjang, supportsWakasek } from '../utils/schoolGovernance.ts';

function splitMapelList(raw: string): string[] {
  const parsed = raw
    .split(/[,;·\n]+/)
    .map((item) => item.trim())
    .filter(Boolean);
  return parsed.length > 0 ? parsed : ['Pendidikan Pancasila', 'Bahasa Indonesia', 'IPAS / IPA'];
}

function distributeProjectJp(totalJp: number): [number, number, number, number, number] {
  const safeTotal = Math.max(10, Math.min(400, Math.round(Number(totalJp) || 90)));
  const s1 = Math.max(2, Math.round(safeTotal * 0.15));
  const s2 = Math.max(2, Math.round(safeTotal * 0.2));
  const s3 = Math.max(3, Math.round(safeTotal * 0.4));
  const s4 = Math.max(2, Math.round(safeTotal * 0.15));
  const s5 = Math.max(1, safeTotal - (s1 + s2 + s3 + s4));
  return [s1, s2, s3, s4, s5];
}

export function buildKokurikulerOutput(input: KokurikulerInput): KokurikulerOutput {
  const isMadrasah = isMadrasahJenjang(input.jenjang);
  const schoolName = input.satuanPendidikan.trim() || 'Satuan Pendidikan';
  const tema = input.temaProjek.trim() || 'Gaya Hidup Berkelanjutan';
  const topik = input.topikProjek.trim() || `Aksi Nyata ${tema} Berbasis Lingkungan Sekolah`;
  const mapelList = splitMapelList(input.mapelKolaborasi);
  const kondisi =
    input.kondisiSekolah.trim() ||
    `Lingkungan ${schoolName} mendukung kolaborasi lintas mata pelajaran serta keterlibatan aktif peserta didik dan orang tua.`;
  const [jp1, jp2, jp3, jp4, jp5] = distributeProjectJp(input.totalJPProjek);
  const programLabel = isMadrasah ? 'P5RA' : 'P5';

  return {
    informasiUmum: {
      judulModulProjek: `Modul Projek Kokurikuler ${programLabel}: ${topik}`,
      identitas: {
        penyusun: input.namaKoordinator.trim() || 'Koordinator Projek Kokurikuler',
        timFasilitator:
          input.timFasilitator.trim() ||
          `Tim Fasilitator Lintas Mapel (${mapelList.join(', ')})`,
        satuanPendidikan: schoolName,
        tahunAjaran: input.tahunAjaran,
        jenjangFaseKelas: `${input.jenjang} / ${input.fase} / ${input.kelas}`,
        totalAlokasiJP: `${input.totalJPProjek} JP (Semester ${input.semester})`,
        mapelTerintegrasi: mapelList,
      },
      temaUtama: tema,
      topikSpesifik: topik,
      saranaPrasarana: [
        `Ruang kelas kolaboratif, aula/halaman ${schoolName}, dan papan display hasil karya peserta didik.`,
        `Perangkat observasi lapangan (lembar wawancara, alat ukur sederhana, kamera/gawai dokumentasi), serta alat dan bahan daur ulang/prototipe sesuai topik "${topik}".`,
        `Akses bahan bacaan cetak/digital, jurnal refleksi peserta didik, serta instrumen rubrik asesmen ${programLabel}.`,
      ],
      targetPesertaDidik: `Seluruh peserta didik reguler, peserta didik berkesulitan belajar (dengan pendampingan terstruktur), dan peserta didik berpencapaian tinggi pada ${input.jenjang} ${input.kelas} (${input.fase}).`,
      relevansiTemaUntukSekolah: `Tema "${tema}" dengan topik spesifik "${topik}" dipilih berdasarkan pemetaan konteks nyata ${schoolName}: ${kondisi} Melalui integrasi ${mapelList.join(', ')}, peserta didik diajak tidak hanya memahami konsep secara teoretis, melainkan mengalami langsung proses investigasi masalah, perancangan solusi, eksekusi aksi nyata, hingga pameran panen karya yang berdampak bagi warga ${isMadrasah ? 'madrasah' : 'sekolah'} dan masyarakat sekitar.`,
    },
    komponenInti: {
      deskripsiSingkatProjek: `Projek Kokurikuler ${programLabel} bertajuk "${topik}" dilaksanakan selama ${input.totalJPProjek} JP pada Semester ${input.semester} Tahun Pelajaran ${input.tahunAjaran}. Peserta didik ${input.kelas} (${input.fase}) bekerja dalam kelompok heterogen melalui lima tahapan berkesinambungan—mulai dari pengenalan isu, kontekstualisasi di lingkungan ${schoolName}, perancangan dan pelaksanaan aksi nyata, refleksi kritis, hingga diseminasi dalam Panen Karya dan rencana tindak lanjut berkelanjutan.`,
      pemetaanDimensi: [
        {
          dimensi: 'Beriman, Bertakwa kepada Tuhan YME, dan Berakhlak Mulia',
          elemen: 'Akhlak kepada Alam dan Sesama Manusia',
          subElemen: 'Menjaga lingkungan alam sekitar serta mengutamakan kemaslahatan bersama',
          nilaiRahmatanLilAlamin: isMadrasah
            ? 'Qudwah (Keteladanan) & Tasamuh (Toleransi)'
            : undefined,
          targetAkhirFase: `Menunjukkan kepedulian nyata dan tanggung jawab moral dalam merawat lingkungan ${schoolName} melalui pelaksanaan topik "${topik}".`,
        },
        {
          dimensi: 'Bergotong Royong',
          elemen: 'Kolaborasi',
          subElemen: 'Kerja sama, komunikasi untuk mencapai tujuan bersama, dan koordinasi sosial',
          nilaiRahmatanLilAlamin: isMadrasah
            ? "Syura (Musyawarah) & Ta'awun (Saling Menolong)"
            : undefined,
          targetAkhirFase:
            'Mampu menyelaraskan pembagian peran dalam tim lintas karakter, mengelola konflik secara konstruktif, dan menuntaskan target aksi bersama tepat waktu.',
        },
        {
          dimensi: 'Bernalar Kritis',
          elemen: 'Memperoleh dan Memproses Informasi serta Gagasan',
          subElemen: 'Mengidentifikasi, mengklarifikasi, dan mengolah informasi lapangan',
          nilaiRahmatanLilAlamin: isMadrasah
            ? 'Tawazun (Seimbang) & I’tidal (Adil/Objektif)'
            : undefined,
          targetAkhirFase:
            'Menganalisis data hasil observasi lapangan secara objektif dan merumuskan rekomendasi solusi berbasis bukti yang relevan dengan kondisi sekolah.',
        },
        {
          dimensi: 'Kreatif',
          elemen: 'Menghasilkan Karya dan Tindakan yang Orisinal',
          subElemen: 'Mengeksplorasi ide inovatif dan mengevaluasi dampak karya',
          nilaiRahmatanLilAlamin: isMadrasah
            ? 'Tathawwur wa Ibtikar (Dinamis dan Inovatif)'
            : undefined,
          targetAkhirFase:
            'Merancang prototipe, kampanye, atau produk aksi nyata yang bermanfaat, estetik, dan siap dipamerkan pada Panen Karya.',
        },
      ],
      pertanyaanPemantik: [
        `Mengapa isu yang diangkat dalam topik "${topik}" menjadi tantangan nyata yang perlu segera kita jawab di lingkungan ${schoolName}?`,
        `Bagaimana kontribusi pengetahuan dari mata pelajaran ${mapelList.slice(0, 3).join(', ')} membantu kelompok merancang solusi yang terukur dan realistis?`,
        `Perubahan perilaku dan kebiasaan positif apa yang dapat dimulai oleh siswa ${input.kelas} sejak minggu pertama projek berjalan?`,
        'Bagaimana cara memastikan karya dan aksi nyata kelompok kita tetap memberi manfaat jangka panjang setelah Panen Karya berakhir?',
      ],
      alurKegiatanProjek: [
        {
          tahap: '1. Pengenalan',
          pertemuanKe: 'Pertemuan 1–2',
          judulKegiatan: `Eksplorasi Awal Tema "${tema}" dan Pemahaman Isu`,
          alokasiJP: jp1,
          tujuanTahap:
            'Membangun kesadaran awal, rasa ingin tahu, dan pemahaman konseptual peserta didik mengenai urgensi topik projek.',
          rincianAktivitas: [
            'Asesmen diagnostik awal untuk memetakan minat, kesiapan belajar, dan pengalaman awal siswa.',
            `Observasi pemantik melalui tayangan visual/studi kasus mengenai "${topik}".`,
            'Diskusi terpandu dan perumusan pertanyaan kunci kelompok di atas LKPD Tahap 1.',
          ],
          peranFasilitator:
            'Memfasilitasi stimulus pemantik, membagi kelompok heterogen, dan memastikan setiap siswa memahami alur projek.',
        },
        {
          tahap: '2. Kontekstualisasi',
          pertemuanKe: 'Pertemuan 3–4',
          judulKegiatan: `Audit & Investigasi Lapangan di Lingkungan ${schoolName}`,
          alokasiJP: jp2,
          tujuanTahap:
            'Mengumpulkan data empiris di sekitar sekolah/komunitas sebagai dasar perancangan aksi yang tepat sasaran.',
          rincianAktivitas: [
            `Melakukan pengamatan langsung dan wawancara singkat dengan warga ${schoolName} (guru, tenaga kependidikan, pengelola kantin/lingkungan, atau teman sebaya).`,
            'Mengolah data hasil temuan menjadi infografis masalah dan peta akar penyebab.',
            'Menyusun draf proposal aksi nyata sederhana dengan pembagian tugas yang adil.',
          ],
          peranFasilitator:
            'Mendampingi proses pengumpulan data lapangan, membimbing validasi sumber, dan memberi umpan balik formatif pada draf rencana aksi.',
        },
        {
          tahap: '3. Aksi',
          pertemuanKe: 'Pertemuan 5–8',
          judulKegiatan: `Eksekusi Aksi Nyata & Pembuatan Produk "${topik}"`,
          alokasiJP: jp3,
          tujuanTahap:
            'Mengimplementasikan rancangan solusi menjadi karya nyata, prototipe, atau gerakan pembiasaan di sekolah.',
          rincianAktivitas: [
            'Menyiapkan alat, bahan, dan jadwal kerja produksi sesuai target tiap pertemuan.',
            'Melaksanakan uji coba produk/gerakan aksi nyata serta mendokumentasikan setiap progres.',
            'Melakukan revisi penyempurnaan berdasarkan catatan pendampingan fasilitator dan uji kelayakan teman sebaya.',
          ],
          peranFasilitator:
            'Melakukan observasi proses kolaborasi menggunakan lembar formatif, menjaga keamanan kerja, dan mengarahkan kualitas produk.',
        },
        {
          tahap: '4. Refleksi',
          pertemuanKe: 'Pertemuan 9–10',
          judulKegiatan: 'Panen Karya, Presentasi Terbuka & Evaluasi Dampak',
          alokasiJP: jp4,
          tujuanTahap:
            'Mengomunikasikan hasil karya kepada warga sekolah dan merefleksikan perkembangan karakter serta proses belajar.',
          rincianAktivitas: [
            'Menata stan pameran Panen Karya dan menyampaikan presentasi proses serta hasil projek.',
            'Melaksanakan asesmen sumatif berbasis rubrik 4 level capaian (MB, SB, BSH, SAB).',
            'Mengisi lembar refleksi diri dan umpan balik antar-kelompok secara santun dan objektif.',
          ],
          peranFasilitator:
            'Mengorganisasikan forum Panen Karya, mengundang kepala sekolah/orang tua, dan menilai capaian dimensi menggunakan rubrik sumatif.',
        },
        {
          tahap: '5. Tindak Lanjut',
          pertemuanKe: 'Pertemuan 11–12',
          judulKegiatan: 'Komitmen Pembiasaan Berkelanjutan & Diseminasi',
          alokasiJP: jp5,
          tujuanTahap:
            'Menjaga keberlanjutan dampak positif projek agar membudaya dalam keseharian warga sekolah.',
          rincianAktivitas: [
            `Menyusun piagam komitmen atau SOP pembiasaan kelas yang selaras dengan "${topik}".`,
            'Menyusun portofolio akhir projek (foto proses, produk, catatan evaluasi) untuk dokumentasi rapor projek.',
            'Merumuskan rekomendasi pengembangan lanjutan untuk semester berikutnya.',
          ],
          peranFasilitator:
            'Mengonsolidasikan portofolio, menuntaskan pengolahan nilai rapor projek, dan menyusun laporan koordinator.',
        },
      ],
      asesmen: {
        diagnostik: {
          tujuan:
            'Memetakan kesiapan belajar, pemahaman awal isu, gaya kerja kolaboratif, serta minat peran tiap peserta didik sebelum projek dimulai.',
          instrumenPertanyaan: [
            `Apa hal pertama yang terpikirkan ketika mendengar tema "${tema}" dan topik "${topik}"?`,
            `Pernahkah kamu mengamati persoalan terkait "${topik}" di sekitar rumah atau ${schoolName}? Ceritakan singkat.`,
            'Peran apa yang paling kamu kuasai saat bekerja dalam tim (pencari data, penulis, perancang visual, presenter, atau pelaksana teknis)?',
          ],
          pemetaanKesiapan:
            'Hasil diagnostik digunakan tim fasilitator untuk menyusun kelompok heterogen seimbang dan menentukan intensitas pendampingan pada tahap Pengenalan dan Kontekstualisasi.',
        },
        formatif: {
          jurnalPendidikTemplate: [
            {
              kolomTanggal: 'Tahap 1–2 (Awal)',
              aspekDiamati: 'Partisipasi diskusi awal, ketajaman pertanyaan, dan kepatuhan pengumpulan data lapangan.',
              catatanTindakLanjut: 'Kelompok yang masih pasif diberi panduan pertanyaan wawancara terstruktur.',
            },
            {
              kolomTanggal: 'Tahap 3 (Aksi)',
              aspekDiamati: 'Kemandirian kerja tim, pembagian tanggung jawab yang adil, dan kreativitas pemecahan kendala.',
              catatanTindakLanjut: 'Dilakukan coaching 10 menit bagi kelompok yang mengalami hambatan teknis pembuatan karya.',
            },
            {
              kolomTanggal: 'Tahap 4–5 (Refleksi)',
              aspekDiamati: 'Kejujuran refleksi diri, kemampuan menerima masukan, dan konsistensi komitmen tindak lanjut.',
              catatanTindakLanjut: 'Catatan perkembangan direkap menjadi bahan deskripsi kualitatif rapor projek.',
            },
          ],
          lembarObservasiProses: [
            {
              indikatorProses: 'Kontribusi aktif setiap anggota dalam pembagian tugas kelompok',
              kriteriaTercapai: 'Semua anggota menjalankan peran spesifik tanpa ada anggota yang mendominasi atau pasif.',
            },
            {
              indikatorProses: 'Ketepatan proses investigasi masalah dan pengolahan data lapangan',
              kriteriaTercapai: 'Kelompok mampu menyajikan bukti observasi/wawancara nyata dari lingkungan sekolah.',
            },
            {
              indikatorProses: 'Kedisiplinan waktu, kerapian dokumentasi, dan keselamatan kerja selama aksi',
              kriteriaTercapai: 'Produk/aksi diselesaikan sesuai linimasa dan dilengkapi catatan logbook pertemuan.',
            },
          ],
        },
        sumatif: {
          bentukAksiNyataPanenKarya: `Pameran Panen Karya & Presentasi Aksi Nyata "${topik}" oleh seluruh kelompok ${input.kelas} dilengkapi portofolio proses, produk/prototipe fungsional, media kampanye, dan sesi tanya jawab bersama fasilitator serta warga ${schoolName}.`,
          rubrikPenilaian: [
            {
              kriteriaDimensi: 'Kepedulian & Akhlak terhadap Lingkungan / Sosial',
              mulaiBerkembang: 'Memerlukan arahan terus-menerus untuk menjaga kebersihan, ketertiban, dan kepedulian selama kegiatan projek.',
              sedangBerkembang: 'Mulai menunjukkan kebiasaan peduli lingkungan dan sopan santun saat diingatkan oleh fasilitator atau teman.',
              berkembangSesuaiHarapan: 'Secara konsisten menerapkan kepedulian lingkungan dan etika kerja kolaboratif selama seluruh tahapan projek.',
              sangatBerkembang: 'Menjadi teladan dan menginisiasi ajakan positif kepada warga sekolah untuk menjaga keberlanjutan aksi.',
            },
            {
              kriteriaDimensi: 'Gotong Royong & Kolaborasi Tim',
              mulaiBerkembang: 'Masih bekerja secara individual dan kesulitan menyelaraskan pendapat dalam kelompok.',
              sedangBerkembang: 'Bersedia menjalankan tugas yang diberikan kelompok namun komunikasi antar-anggota masih terbatas.',
              berkembangSesuaiHarapan: 'Aktif berkolaborasi, mendengarkan pendapat teman, dan menuntaskan bagian tugas dengan tanggung jawab.',
              sangatBerkembang: 'Mampu mengoordinasikan tim secara harmonis, memfasilitasi solusi saat terjadi perbedaan pendapat, dan membantu anggota lain.',
            },
            {
              kriteriaDimensi: 'Bernalar Kritis (Analisis Masalah & Data)',
              mulaiBerkembang: 'Menyampaikan gagasan secara umum tanpa menyertakan bukti atau hasil pengamatan lapangan.',
              sedangBerkembang: 'Mampu mencatat hasil pengamatan dasar namun belum sepenuhnya mengaitkannya dengan solusi.',
              berkembangSesuaiHarapan: 'Mengolah data observasi secara runtut dan memakainya sebagai dasar perancangan solusi projek.',
              sangatBerkembang: 'Mengevaluasi alternatif solusi secara tajam, membandingkan dampak, serta menyusun argumen berbasis bukti yang meyakinkan.',
            },
            {
              kriteriaDimensi: 'Kreativitas Produk & Kualitas Panen Karya',
              mulaiBerkembang: 'Menghasilkan karya sederhana yang meniru contoh persis tanpa modifikasi konteks.',
              sedangBerkembang: 'Menghasilkan karya fungsional sesuai panduan minimal dengan sentuhan penataan dasar.',
              berkembangSesuaiHarapan: 'Menghasilkan karya/aksi nyata yang rapi, relevan dengan kebutuhan sekolah, dan komunikatif saat dipresentasikan.',
              sangatBerkembang: 'Menciptakan karya orisinal berdaya guna tinggi dengan penyajian kreatif yang menginspirasi pengunjung Panen Karya.',
            },
          ],
        },
      },
      refleksi: {
        refleksiPesertaDidik: [
          `Pengetahuan dan keterampilan baru apa yang paling bermakna bagi saya selama mengerjakan topik "${topik}"?`,
          'Tantangan apa yang paling sulit dihadapi dalam kerja kelompok, dan bagaimana kami berhasil menyelesaikannya?',
          'Sikap atau kebiasaan baik apa yang akan terus saya pertahankan setelah projek selesai?',
        ],
        refleksiPendidik: [
          'Apakah alokasi waktu 5 tahapan projek sudah proporsional dengan kebutuhan belajar peserta didik di kelas?',
          'Sejauh mana diferensiasi pendampingan membantu siswa yang awalnya kesulitan terlibat aktif?',
          'Perbaikan teknis dan kemitraan apa yang perlu disiapkan untuk pelaksanaan projek pada periode berikutnya?',
        ],
      },
    },
    lampiranProjek: {
      lkpdPerTahap: [
        {
          tahapTerkait: 'Tahap 1 — Pengenalan',
          judulLKPD: `LKPD 1: Peta Pemahaman Awal "${topik}"`,
          petunjukKerja: [
            'Bentuk kelompok beranggotakan 4–5 peserta didik sesuai arahan fasilitator.',
            'Cermati studi kasus pemantik dan diskusikan pertanyaan panduan selama 25 menit.',
          ],
          tugasPertanyaanPanduan: [
            `Tuliskan 3 fakta penting yang kelompokmu temukan terkait isu "${tema}".`,
            `Rumuskan 2 pertanyaan besar yang ingin kalian buktikan di lingkungan ${schoolName}.`,
          ],
          produkOutputTahap: 'Peta Pikiran (Mind Map) Isu Projek & Daftar Pertanyaan Investigasi',
        },
        {
          tahapTerkait: 'Tahap 2 — Kontekstualisasi',
          judulLKPD: 'LKPD 2: Lembar Audit & Observasi Lapangan Sekolah',
          petunjukKerja: [
            'Lakukan pengamatan terarah pada area sekolah yang ditentukan sambil menjaga ketertiban.',
            'Catat temuan secara faktual disertai wawancara singkat minimal 2 narasumber warga sekolah.',
          ],
          tugasPertanyaanPanduan: [
            'Apa kondisi nyata yang paling mendesak untuk diperbaiki berdasarkan pengamatan kalian?',
            'Siapa saja pihak sekolah yang dapat diajak berkolaborasi pada tahap aksi?',
          ],
          produkOutputTahap: 'Laporan Data Observasi Lapangan & Draf Rencana Aksi Kelompok',
        },
        {
          tahapTerkait: 'Tahap 3 — Aksi',
          judulLKPD: 'LKPD 3: Logbook Eksekusi Karya & Uji Kelayakan',
          petunjukKerja: [
            'Catat setiap tahapan pengerjaan karya, alat/bahan yang dipakai, dan pembagian peran harian.',
            'Lakukan uji coba terbatas dan catat saran perbaikan dari teman sejawat atau fasilitator.',
          ],
          tugasPertanyaanPanduan: [
            'Kendala teknis apa yang muncul saat mewujudkan karya, dan solusi kreatif apa yang kalian terapkan?',
            'Bagian mana yang disempurnakan setelah menerima masukan uji kelayakan?',
          ],
          produkOutputTahap: 'Karya / Prototipe Aksi Nyata & Logbook Produksi Terisi Lengkap',
        },
        {
          tahapTerkait: 'Tahap 4 — Refleksi',
          judulLKPD: 'LKPD 4: Lembar Persiapan Panen Karya & Refleksi Diri',
          petunjukKerja: [
            'Siapkan alur presentasi 5 menit dan media informasi ringkas di stan kelompok.',
            'Isi refleksi jujur mengenai capaian pribadi dan kontribusi rekan satu tim.',
          ],
          tugasPertanyaanPanduan: [
            'Apa respon pengunjung Panen Karya terhadap produk/gerakan kelompok kalian?',
            'Jika projek diulang, bagian mana yang akan kalian tingkatkan kualitasnya?',
          ],
          produkOutputTahap: 'Stan Panen Karya & Lembar Refleksi Peserta Didik',
        },
        {
          tahapTerkait: 'Tahap 5 — Tindak Lanjut',
          judulLKPD: 'LKPD 5: Piagam Komitmen & Rencana Pembiasaan Berkelanjutan',
          petunjukKerja: [
            'Susun jadwal piket/pemeliharaan atau aturan pembiasaan kelas pasca-projek.',
            'Kumpulkan seluruh berkas LKPD 1–5 menjadi portofolio kelompok.',
          ],
          tugasPertanyaanPanduan: [
            'Kebiasaan konkret mingguan apa yang disepakati kelompok agar dampak projek tetap hidup?',
            'Siapa penanggung jawab pemantauan keberlanjutan di kelas?',
          ],
          produkOutputTahap: 'Portofolio Utuh Projek & Piagam Komitmen Kelas',
        },
      ],
      bahanBacaanPendukung: [
        {
          judul: `Panduan Ringkas Implementasi ${programLabel}: Tema ${tema}`,
          ringkasan: `Pembelajaran kokurikuler ${programLabel} dirancang untuk memberi ruang kontekstual bagi peserta didik menerapkan pengetahuan lintas disiplin (${mapelList.join(', ')}) dalam memecahkan persoalan nyata di lingkungan ${schoolName} dan membangun karakter unggul.`,
        },
        {
          judul: `Strategi Kolaborasi dan Dokumentasi Karya pada Topik "${topik}"`,
          ringkasan:
            'Setiap tahapan projek menekankan keseimbangan antara proses berpikir kritis, gotong royong, dan produk nyata. Dokumentasi berupa catatan logbook, data pengukuran lapangan, dan foto proses menjadi bukti autentik asesmen formatif dan sumatif.',
        },
      ],
      glosarium: [
        {
          istilah: isMadrasah ? 'P5RA' : 'P5 / Kokurikuler',
          definisi: isMadrasah
            ? "Projek Penguatan Profil Pelajar Pancasila dan Rahmatan lil 'Alamin pada madrasah."
            : 'Projek Penguatan Profil Pelajar Pancasila / penguatan dimensi profil lulusan melalui pembelajaran lintas disiplin.',
        },
        {
          istilah: 'Asesmen Diagnostik',
          definisi:
            'Pemetaan kesiapan, minat, dan pengetahuan awal peserta didik sebelum memulai rangkaian kegiatan projek.',
        },
        {
          istilah: 'Panen Karya',
          definisi:
            'Forum pameran, presentasi, dan perayaan hasil belajar peserta didik di hadapan warga sekolah dan orang tua.',
        },
        {
          istilah: 'MB / SB / BSH / SAB',
          definisi:
            'Empat tingkatan capaian rapor projek: Mulai Berkembang, Sedang Berkembang, Berkembang Sesuai Harapan, dan Sangat Berkembang.',
        },
      ],
      daftarPustaka: [
        'Kementerian Pendidikan, Kebudayaan, Riset, dan Teknologi. (2024). Permendikbudristek Nomor 12 Tahun 2024 tentang Kurikulum pada PAUD, Jenjang Pendidikan Dasar, dan Jenjang Pendidikan Menengah.',
        isMadrasah
          ? "Kementerian Agama Republik Indonesia. (2024). Panduan Implementasi Kurikulum Merdeka dan P5RA pada Madrasah (KMA 450/2024)."
          : 'Badan Standar, Kurikulum, dan Asesmen Pendidikan (BSKAP). (2024). Panduan Pengembangan Projek Penguatan Profil Pelajar Pancasila.',
        `Tim Pengembang Kurikulum ${schoolName}. (${input.tahunAjaran.slice(0, 4)}). Dokumen Kurikulum Satuan Pendidikan & Program Kokurikuler ${schoolName}.`,
      ],
    },
  };
}

export function buildEkstrakurikulerOutput(
  input: EkstrakurikulerInput
): EkstrakurikulerOutput {
  const isMadrasah = isMadrasahJenjang(input.jenjang);
  const hasWakasek = supportsWakasek(input.jenjang);
  const schoolName = input.satuanPendidikan.trim() || 'Satuan Pendidikan';
  const ekskulName = input.namaEkstrakurikuler.trim() || input.jenisEkstrakurikuler || 'Ekstrakurikuler';
  const pembinaName = input.namaPembina.trim() || 'Pembina Ekstrakurikuler';
  const kepalaTerm = isMadrasah ? 'Kepala Madrasah' : 'Kepala Sekolah';
  const satuanTerm = isMadrasah ? 'madrasah' : 'sekolah';
  const wakaTerm = isMadrasah ? 'Waka Bidang Kesiswaan' : 'Wakasek Bidang Kesiswaan';

  return {
    halamanDepan: {
      judulProgram: `PROGRAM KERJA TAHUNAN EKSTRAKURIKULER ${ekskulName.toUpperCase()}`,
      subjudulSekolah: `${schoolName} · Tahun Pelajaran ${input.tahunAjaran}`,
      kataPengantar: `Puji syukur ke hadirat Tuhan Yang Maha Esa atas tersusunnya Program Kerja Tahunan Ekstrakurikuler ${ekskulName} di ${schoolName} untuk Tahun Pelajaran ${input.tahunAjaran}. Dokumen ini disusun sebagai pedoman operasional pembinaan minat, bakat, karakter, kepemimpinan, serta prestasi peserta didik agar selaras dengan visi misi ${satuanTerm} dan ketentuan kurikulum yang berlaku. Ucapan terima kasih disampaikan kepada ${kepalaTerm}, ${hasWakasek ? `${wakaTerm}, ` : ''}dewan guru, komite, serta orang tua peserta didik yang senantiasa mendukung pengembangan diri siswa secara berkesinambungan.`,
      daftarIsi: [
        { bagian: 'Halaman Depan', judulBab: 'Sampul Resmi, Lembar Pengesahan, Kata Pengantar & Daftar Isi' },
        { bagian: 'BAB I', judulBab: 'Pendahuluan (Latar Belakang, Landasan Hukum, Tujuan & Sasaran)' },
        { bagian: 'BAB II', judulBab: 'Struktur Kepengurusan, Silabus Materi Berjenjang & Metode Pelaksanaan' },
        { bagian: 'BAB III', judulBab: 'Program Kerja (Jangka Pendek, Menengah, Panjang) & Matriks Jadwal Juli–Juni' },
        { bagian: 'BAB IV', judulBab: 'Inventaris Sarpras, Rencana Anggaran Biaya (RAB) & Rubrik Evaluasi Rapor' },
        { bagian: 'Penutup & Lampiran', judulBab: 'Kesimpulan, Daftar Hadir Anggota, Jurnal Harian & Tata Tertib' },
      ],
    },
    bab1Pendahuluan: {
      latarBelakang: [
        `Pendidikan nasional bertujuan mengembangkan potensi peserta didik agar menjadi manusia yang beriman dan bertakwa, berakhlak mulia, sehat, berilmu, cakap, kreatif, mandiri, serta bertanggung jawab. Kegiatan intrakurikuler di kelas perlu diperkuat melalui pembinaan ekstrakurikuler yang terstruktur agar kecerdasan intelektual, emosional, sosial, dan kinestetik siswa berkembang seimbang.`,
        `Ekstrakurikuler ${ekskulName} (${input.jenisEkstrakurikuler}) di ${schoolName} hadir sebagai wadah strategis menyalurkan minat dan bakat ${input.targetPeserta || 'peserta didik'} dengan proyeksi ${input.estimasiAnggota || 30} anggota aktif pada Tahun Pelajaran ${input.tahunAjaran}. Agar pelaksanaan latihan rutin ${input.jadwalLatihan} berjalan terarah dan terukur, disusunlah program kerja tahunan yang mencakup silabus, kalender kerja, rencana anggaran, hingga instrumen evaluasi rapor.`,
      ],
      landasanHukum: [
        'Undang-Undang Nomor 20 Tahun 2003 tentang Sistem Pendidikan Nasional;',
        'Peraturan Menteri Pendidikan dan Kebudayaan Nomor 62 Tahun 2014 tentang Kegiatan Ekstrakurikuler pada Pendidikan Dasar dan Menengah;',
        'Permendikbudristek Nomor 12 Tahun 2024 tentang Kurikulum pada PAUD, Jenjang Pendidikan Dasar, dan Jenjang Pendidikan Menengah;',
        isMadrasah
          ? 'Keputusan Menteri Agama (KMA) Nomor 450 Tahun 2024 / KMA Nomor 1503 Tahun 2025 tentang Pedoman Implementasi Kurikulum pada Madrasah;'
          : 'Keputusan Kepala BSKAP Nomor 046/H/KR/2025 tentang Capaian Pembelajaran Kurikulum Merdeka;',
        `Rencana Kerja Tahunan (RKT) dan Kalender Pendidikan ${schoolName} Tahun Pelajaran ${input.tahunAjaran}.`,
      ],
      tujuanUmum: `Membina dan mengembangkan potensi, bakat, karakter disiplin, kerja sama, serta prestasi peserta didik ${schoolName} melalui kegiatan ekstrakurikuler ${ekskulName} secara terencana, aman, dan berkelanjutan sepanjang Tahun Pelajaran ${input.tahunAjaran}.`,
      tujuanKhusus: [
        `Menumbuhkan kedisiplinan, kemandirian, kepemimpinan, dan sportivitas peserta didik melalui latihan rutin ${input.jadwalLatihan}.`,
        `Membekali anggota dengan penguasaan materi dasar, menengah, hingga lanjutan/prestasi pada bidang ${ekskulName}.`,
        'Menyiapkan kader peserta didik berprestasi yang siap mewakili satuan pendidikan pada ajang festival, lomba, atau kejuaraan tingkat kecamatan hingga nasional.',
        'Menghasilkan data capaian peserta didik yang objektif sebagai dasar pengisian nilai deskriptif Ekstrakurikuler pada rapor semester Ganjil dan Genap.',
      ],
      sasaranPeserta: `${input.targetPeserta || `Peserta didik ${schoolName}`} dengan estimasi keanggotaan sebanyak ${input.estimasiAnggota || 30} peserta didik aktif pada Tahun Pelajaran ${input.tahunAjaran}.`,
    },
    bab2StrukturDanMateri: {
      strukturKepengurusan: {
        penanggungJawab: `${input.namaKepalaSekolah?.trim() || kepalaTerm} (${kepalaTerm})`,
        koordinatorKesiswaan: hasWakasek
          ? `${input.namaWakaKesiswaan.trim() || wakaTerm} (${wakaTerm})`
          : `Koordinator Kesiswaan / Pembina ${ekskulName} (Pengesahan Langsung ${kepalaTerm})`,
        pembina: pembinaName,
        pelatihPendamping: `Tim Pelatih / Pendamping Teknis ${ekskulName} ${schoolName}`,
        pengurusSiswa: [
          {
            jabatan: 'Ketua Ekstrakurikuler',
            tugasPokok: 'Mengoordinasikan anggota, memimpin barisan/rapat kecil, dan menjadi penghubung dengan Pembina.',
          },
          {
            jabatan: 'Wakil Ketua',
            tugasPokok: 'Membantu Ketua mengatur kelancaran latihan rutin dan menggantikan peran saat Ketua berhalangan.',
          },
          {
            jabatan: 'Sekretaris',
            tugasPokok: 'Mengelola buku daftar hadir anggota, notulensi rapat, dan pengarsipan surat/jurnal kegiatan.',
          },
          {
            jabatan: 'Bendahara & Seksi Perlengkapan',
            tugasPokok: 'Membantu pencatatan iuran/kas sukarela (jika ada), inventaris alat, dan kesiapan ruang/lapangan latihan.',
          },
        ],
      },
      silabusMateri: [
        {
          no: 1,
          tingkat: 'Dasar',
          materiPokok: `Pengenalan Visi, Etika, dan Teknik Dasar ${ekskulName}`,
          kompetensiTarget: 'Anggota memahami tata tertib, keselamatan latihan, serta menguasai keterampilan fondasi.',
          metodePelaksanaan: 'Ceramah interaktif, demonstrasi langsung, dan praktik terbimbing.',
          alokasiPertemuan: 'Pertemuan 1–4',
        },
        {
          no: 2,
          tingkat: 'Dasar',
          materiPokok: 'Pembentukan Disiplin, Kerja Sama Tim & Latihan Fundamental',
          kompetensiTarget: 'Anggota mampu berkoordinasi dalam kelompok kecil dan menerapkan prosedur dasar secara tepat.',
          metodePelaksanaan: 'Drill terstruktur dan permainan kolaboratif.',
          alokasiPertemuan: 'Pertemuan 5–8',
        },
        {
          no: 3,
          tingkat: 'Menengah',
          materiPokok: `Pengembangan Teknik Terapan & Variasi Strategi ${ekskulName}`,
          kompetensiTarget: 'Anggota mampu mempraktikkan variasi teknik tingkat menengah secara konsisten dan mandiri.',
          metodePelaksanaan: 'Simulasi studi kasus, latihan berpasangan, dan umpan balik sejawat.',
          alokasiPertemuan: 'Pertemuan 9–16',
        },
        {
          no: 4,
          tingkat: 'Menengah',
          materiPokok: 'Kepemimpinan Lapangan, Manajemen Kegiatan & Uji Kemahiran',
          kompetensiTarget: 'Anggota menunjukkan kesiapan tampil, memimpin sesi pemanasan/persiapan, dan lulus uji tengah tahun.',
          metodePelaksanaan: 'Praktik memimpin kelompok dan penilaian kinerja formatif.',
          alokasiPertemuan: 'Pertemuan 17–22',
        },
        {
          no: 5,
          tingkat: 'Lanjutan / Prestasi',
          materiPokok: `Pemantapan Prestasi, Simulasi Lomba & Gelar Karya ${ekskulName}`,
          kompetensiTarget: 'Tim inti siap berkompetisi di ajang resmi/ekshibisi serta mewariskan tradisi baik kepada adik kelas.',
          metodePelaksanaan: 'Latih tanding (sparring/showcase), evaluasi rekaman, dan pembinaan intensif.',
          alokasiPertemuan: 'Pertemuan 23–32',
        },
      ],
      metodePelaksanaan: [
        `Latihan rutin terjadwal (${input.jadwalLatihan}) dengan pembagian 15% teori penguatan konsep, 70% praktik langsung, dan 15% refleksi penutup.`,
        'Pendekatan diferensiasi sesuai tingkat kemahiran (Dasar, Menengah, dan Lanjutan/Prestasi) sehingga anggota baru maupun senior berkembang optimal.',
        'Pembinaan karakter positif, budaya antre, tanggung jawab merawat perlengkapan, serta pelibatan aktif pengurus siswa.',
        'Evaluasi berkala akhir semester melalui uji praktik, kehadiran minimal 75%, dan observasi sikap untuk penulisan deskripsi rapor.',
      ],
    },
    bab3ProgramDanJadwal: {
      programKerjaList: [
        {
          jangkaWaktu: 'Jangka Pendek (Mingguan)',
          namaProgram: `Latihan Rutin Mingguan ${ekskulName}`,
          tujuanProgram: 'Menjaga konsistensi penguasaan materi berjenjang dan kedisiplinan kehadiran anggota.',
          sasaran: 'Seluruh anggota aktif',
          waktuPelaksanaan: input.jadwalLatihan,
          indikatorKeberhasilan: 'Minimal 85% pertemuan terlaksana dengan presensi anggota ≥ 80%.',
        },
        {
          jangkaWaktu: 'Jangka Menengah (Bulanan / Semester)',
          namaProgram: 'Rekrutmen Anggota Baru & Masa Orientasi',
          tujuanProgram: 'Menjaring bakat peserta didik baru serta mengenalkan tata tertib dan silabus kegiatan.',
          sasaran: 'Peserta didik baru / peminat',
          waktuPelaksanaan: 'Juli – Agustus',
          indikatorKeberhasilan: `Tercapainya target keanggotaan (±${input.estimasiAnggota || 30} siswa) dan struktur pengurus siswa terbentuk.`,
        },
        {
          jangkaWaktu: 'Jangka Menengah (Bulanan / Semester)',
          namaProgram: 'Uji Kemahiran & Penilaian Rapor Semester',
          tujuanProgram: 'Mengukur ketercapaian kompetensi anggota untuk bahan laporan hasil belajar semester.',
          sasaran: 'Seluruh anggota aktif',
          waktuPelaksanaan: 'November & Mei',
          indikatorKeberhasilan: '100% anggota memiliki nilai dan deskripsi capaian pada rapor semester Ganjil & Genap.',
        },
        {
          jangkaWaktu: 'Jangka Panjang (Tahunan / Prestasi)',
          namaProgram: `Partisipasi Lomba / Festival / Gelar Karya ${ekskulName}`,
          tujuanProgram: `Mengukur daya saing tim binaan dan mengharumkan nama ${schoolName} di tingkat daerah/nasional.`,
          sasaran: 'Tim Inti / Kelas Lanjutan',
          waktuPelaksanaan: 'Februari – April',
          indikatorKeberhasilan: 'Keikutsertaan aktif pada minimal 1 ajang resmi/showcase dan laporan dokumentasi lengkap.',
        },
      ],
      matriksJadwalTahunan: [
        {
          no: 1,
          kegiatanUtama: 'Sosialisasi, Rekrutmen & Pembentukan Pengurus',
          penanggungJawab: 'Pembina',
          bulanAktif: { jul: true, agu: true, sep: false, okt: false, nov: false, des: false, jan: false, feb: false, mar: false, apr: false, mei: false, jun: false },
        },
        {
          no: 2,
          kegiatanUtama: 'Latihan Rutin Tingkat Dasar (Pondasi Materi)',
          penanggungJawab: 'Pembina & Pelatih',
          bulanAktif: { jul: false, agu: true, sep: true, okt: true, nov: false, des: false, jan: false, feb: false, mar: false, apr: false, mei: false, jun: false },
        },
        {
          no: 3,
          kegiatanUtama: 'Latihan Rutin Tingkat Menengah & Pengembangan Tim',
          penanggungJawab: 'Pembina & Ketua',
          bulanAktif: { jul: false, agu: false, sep: false, okt: true, nov: true, des: false, jan: true, feb: true, mar: false, apr: false, mei: false, jun: false },
        },
        {
          no: 4,
          kegiatanUtama: 'Evaluasi Semester Ganjil & Input Nilai Rapor',
          penanggungJawab: 'Pembina',
          bulanAktif: { jul: false, agu: false, sep: false, okt: false, nov: true, des: true, jan: false, feb: false, mar: false, apr: false, mei: false, jun: false },
        },
        {
          no: 5,
          kegiatanUtama: 'Pembinaan Tim Lanjutan / Persiapan Ajang Prestasi',
          penanggungJawab: 'Pembina & Pelatih',
          bulanAktif: { jul: false, agu: false, sep: false, okt: false, nov: false, des: false, jan: true, feb: true, mar: true, apr: true, mei: false, jun: false },
        },
        {
          no: 6,
          kegiatanUtama: 'Gelar Karya, Evaluasi Semester Genap & Laporan Tahunan',
          penanggungJawab: 'Pembina & Pengurus',
          bulanAktif: { jul: false, agu: false, sep: false, okt: false, nov: false, des: false, jan: false, feb: false, mar: false, apr: false, mei: true, jun: true },
        },
      ],
    },
    bab4SarprasRabEvaluasi: {
      inventarisSarpras: [
        {
          no: 1,
          namaAlatBahan: `Perlengkapan Utama Latihan ${ekskulName}`,
          jumlahTersedia: '1 Set Standar',
          kondisiSaatIni: 'Baik',
          kebutuhanBaru: 'Penambahan 2 unit cadangan untuk kelas dasar',
        },
        {
          no: 2,
          namaAlatBahan: 'Buku Panduan / Modul Latihan & Papan Instruksi',
          jumlahTersedia: '2 Eksemplar',
          kondisiSaatIni: 'Baik',
          kebutuhanBaru: 'Cetak modul saku pengurus dan lembar absensi semester',
        },
        {
          no: 3,
          namaAlatBahan: 'Kotak P3K & Perlengkapan Keselamatan Latihan',
          jumlahTersedia: '1 Kotak',
          kondisiSaatIni: 'Rusak Ringan',
          kebutuhanBaru: 'Pengisian ulang isi P3K (antiseptik, perban, kompres)',
        },
        {
          no: 4,
          namaAlatBahan: 'Atribut Identitas / Seragam / Banner Kegiatan',
          jumlahTersedia: 'Belum Lengkap',
          kondisiSaatIni: 'Perlu Pengadaan',
          kebutuhanBaru: 'Pengadaan atribut kontingen dan spanduk panen prestasi',
        },
      ],
      rencanaAnggaranBiaya: [
        {
          no: 1,
          uraianKebutuhan: `Pengadaan perlengkapan & bahan habis pakai latihan ${ekskulName}`,
          kategori: 'Pengadaan Alat',
          volumeSatuan: '2 Paket',
          hargaSatuan: 450000,
          jumlahBiaya: 900000,
        },
        {
          no: 2,
          uraianKebutuhan: 'Penggandaan modul latihan, daftar hadir & sertifikat anggota',
          kategori: 'Operasional Latihan',
          volumeSatuan: '1 Paket/Tahun',
          hargaSatuan: 300000,
          jumlahBiaya: 300000,
        },
        {
          no: 3,
          uraianKebutuhan: 'Honor pelatih teknis / narasumber tamu (pembinaan intensif)',
          kategori: 'Honor Pelatih / Narasumber',
          volumeSatuan: '8 Pertemuan',
          hargaSatuan: 150000,
          jumlahBiaya: 1200000,
        },
        {
          no: 4,
          uraianKebutuhan: 'Pendaftaran, transportasi, dan konsumsi tim saat lomba/ekshibisi',
          kategori: 'Konsumsi & Lomba',
          volumeSatuan: '2 Kegiatan',
          hargaSatuan: 500000,
          jumlahBiaya: 1000000,
        },
      ],
      sistemEvaluasiDeskripsi: `Evaluasi keberhasilan ekstrakurikuler ${ekskulName} dilaksanakan secara berkelanjutan melalui rekap presensi latihan rutin (bobot 30%), sikap disiplin dan kerja sama tim (bobot 30%), serta unjuk keterampilan atau portofolio proyek/prestasi (bobot 40%). Hasil akhir dikonversi menjadi predikat dan deskripsi kualitatif pada rapor semester peserta didik.`,
      rubrikPenilaianRapor: [
        {
          predikat: 'Sangat Baik',
          rentangNilai: '86 – 100',
          indikatorCapaian: 'Kehadiran ≥ 90%, menguasai keterampilan dasar hingga lanjutan/prestasi, proaktif, dan menjadi teladan disiplin.',
          contohDeskripsiRapor: `Menunjukkan penguasaan sangat baik pada kegiatan ${ekskulName}, selalu hadir aktif, disiplin tinggi, dan mampu membimbing rekan dalam latihan kelompok.`,
        },
        {
          predikat: 'Baik',
          rentangNilai: '75 – 85',
          indikatorCapaian: 'Kehadiran 75%–89%, menguasai materi dasar–menengah sesuai target, serta berpartisipasi kooperatif dalam tim.',
          contohDeskripsiRapor: `Menunjukkan partisipasi baik dan konsisten dalam kegiatan ${ekskulName}, mampu mempraktikkan materi latihan sesuai target serta bekerja sama dengan baik.`,
        },
        {
          predikat: 'Cukup',
          rentangNilai: '< 75',
          indikatorCapaian: 'Kehadiran di bawah 75% atau masih membutuhkan pendampingan intensif pada penguasaan materi dasar.',
          contohDeskripsiRapor: `Cukup baik mengikuti kegiatan ${ekskulName}, perlu meningkatkan konsistensi kehadiran dan ketekunan latihan mandiri agar penguasaan keterampilan lebih optimal.`,
        },
      ],
    },
    penutupDanLampiran: {
      kesimpulan: `Program Kerja Tahunan Ekstrakurikuler ${ekskulName} Tahun Pelajaran ${input.tahunAjaran} ini diharapkan menjadi acuan resmi bagi Pembina, pengurus siswa, serta pimpinan ${schoolName} dalam menyelenggarakan pembinaan peserta didik yang terukur, aman, dan berorientasi pada pembentukan karakter serta prestasi.`,
      saran: [
        'Dukungan sarana prasarana dan alokasi dana BOS/RKAS yang tepat waktu akan meningkatkan efektivitas pencapaian target prestasi.',
        'Kolaborasi komunikasi dengan orang tua/wali murid terkait jadwal latihan dan pendampingan ajang lomba perlu terus dijaga secara berkala.',
        'Evaluasi program dilakukan di akhir setiap semester sebagai dasar penyempurnaan silabus pada tahun pelajaran berikutnya.',
      ],
      tataTertibAnggota: [
        `Hadir tepat waktu sesuai jadwal (${input.jadwalLatihan}) dengan seragam/perlengkapan yang telah ditetapkan.`,
        'Wajib mengisi daftar hadir dan menyampaikan izin tertulis/resmi kepada Pembina apabila berhalangan hadir.',
        'Menjaga keselamatan diri, rekan latihan, serta merawat seluruh sarana prasarana milik satuan pendidikan.',
        'Menjunjung tinggi sportivitas, sopan santun kepada Pembina dan sesama anggota, serta menjaga nama baik sekolah/madrasah.',
      ],
      formatJurnalPembinaContoh: [
        {
          tanggal: 'Minggu ke-1 (Juli)',
          materiKegiatan: `Orientasi program kerja, tata tertib, dan asesmen minat awal anggota ${ekskulName}`,
          jumlahHadir: `${input.estimasiAnggota || 30} / ${input.estimasiAnggota || 30}`,
          kendalaDanSolusi: 'Antusiasme tinggi; pembagian kelompok dasar segera difinalkan.',
        },
        {
          tanggal: 'Minggu ke-2 (Agustus)',
          materiKegiatan: 'Latihan teknik dasar sesi 1 dan pembentukan kedisiplinan kerja tim',
          jumlahHadir: `${Math.max(1, (input.estimasiAnggota || 30) - 2)} / ${input.estimasiAnggota || 30}`,
          kendalaDanSolusi: 'Dua siswa izin sakit; diberi ringkasan materi untuk latihan mandiri.',
        },
      ],
      panduanDokumentasiKegiatan: [
        'Dokumentasikan foto latihan rutin minimal 2 kali setiap bulan (posisi lanskap, memperlihatkan aktivitas pembinaan).',
        'Simpan daftar hadir bertanda tangan Pembina dan piagam/berita acara apabila mengikuti kejuaraan atau gelar karya.',
        'Lampirkan rekap laporan akhir semester bersama daftar nilai rapor ekstrakurikuler kepada pihak kurikulum.',
      ],
    },
  };
}
