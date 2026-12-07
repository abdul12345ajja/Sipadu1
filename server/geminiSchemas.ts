import { Type, type Schema } from '@google/genai';

export const stage1ResponseSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    cpUtuh: { type: Type.STRING, description: 'Teks utuh Capaian Pembelajaran sesuai fase.' },
    pemetaanCP: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          elemen: { type: Type.STRING },
          capaianPembelajaran: { type: Type.STRING },
          kompetensi: { type: Type.ARRAY, items: { type: Type.STRING } },
          lingkupMateri: { type: Type.ARRAY, items: { type: Type.STRING } },
        },
        required: ['elemen', 'capaianPembelajaran', 'kompetensi', 'lingkupMateri'],
      },
    },
    atp: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          kodeTP: { type: Type.STRING },
          rumusanTP: { type: Type.STRING },
          iktp: { type: Type.ARRAY, items: { type: Type.STRING } },
          lingkupMateri: { type: Type.STRING },
          alokasiJP: { type: Type.INTEGER },
          dimensiProfilLulusan: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: 'Dipilih dari 8 Dimensi Profil Lulusan resmi Kepka BSKAP 046/H/KR/2025.',
          },
          semester: { type: Type.STRING, enum: ['Ganjil', 'Genap'] },
        },
        required: [
          'kodeTP',
          'rumusanTP',
          'iktp',
          'lingkupMateri',
          'alokasiJP',
          'dimensiProfilLulusan',
          'semester',
        ],
      },
    },
    protaRingkasan: {
      type: Type.OBJECT,
      properties: {
        semesterGanjilMinggu: { type: Type.INTEGER },
        semesterGenapMinggu: { type: Type.INTEGER },
        totalMingguEfektif: { type: Type.INTEGER },
        jamPerMinggu: { type: Type.INTEGER },
        catatanKalender: { type: Type.STRING },
      },
      required: [
        'semesterGanjilMinggu',
        'semesterGenapMinggu',
        'totalMingguEfektif',
        'jamPerMinggu',
        'catatanKalender',
      ],
    },
  },
  required: ['cpUtuh', 'pemetaanCP', 'atp', 'protaRingkasan'],
};

export const stage2ModulAjarSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    modulAjar: {
      type: Type.OBJECT,
      properties: {
        informasiUmum: {
          type: Type.OBJECT,
          properties: {
            identitasModul: {
              type: Type.OBJECT,
              properties: {
                judulModul: { type: Type.STRING },
                unitTPKode: { type: Type.STRING },
                penyusun: { type: Type.STRING },
                institusi: { type: Type.STRING },
                tahunPenyusunan: { type: Type.STRING },
                jenjangSekolah: { type: Type.STRING },
                faseKelas: { type: Type.STRING },
                mataPelajaran: { type: Type.STRING },
                alokasiWaktu: { type: Type.STRING },
              },
              required: [
                'judulModul',
                'unitTPKode',
                'penyusun',
                'institusi',
                'tahunPenyusunan',
                'jenjangSekolah',
                'faseKelas',
                'mataPelajaran',
                'alokasiWaktu',
              ],
            },
            kompetensiAwal: { type: Type.STRING },
            dimensiProfilLulusan: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: 'Dipilih dari 8 Dimensi Profil Lulusan resmi Kepka BSKAP 046/H/KR/2025.',
            },
            saranaPrasarana: { type: Type.ARRAY, items: { type: Type.STRING } },
            targetPesertaDidik: {
              type: Type.OBJECT,
              properties: {
                reguler: { type: Type.STRING },
                kesulitanBelajar: { type: Type.STRING },
                pencapaianTinggi: { type: Type.STRING },
              },
              required: ['reguler', 'kesulitanBelajar', 'pencapaianTinggi'],
            },
            modelPembelajaran: { type: Type.STRING },
          },
          required: [
            'identitasModul',
            'kompetensiAwal',
            'dimensiProfilLulusan',
            'saranaPrasarana',
            'targetPesertaDidik',
            'modelPembelajaran',
          ],
        },
        komponenInti: {
          type: Type.OBJECT,
          properties: {
            tujuanPembelajaran: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  kodeTP: { type: Type.STRING },
                  rumusan: { type: Type.STRING },
                  iktp: { type: Type.ARRAY, items: { type: Type.STRING } },
                },
                required: ['kodeTP', 'rumusan', 'iktp'],
              },
            },
            pemahamanBermakna: { type: Type.STRING },
            pertanyaanPemantik: { type: Type.ARRAY, items: { type: Type.STRING } },
            persiapanPembelajaran: { type: Type.ARRAY, items: { type: Type.STRING } },
            kegiatanPembelajaran: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  pertemuanKe: { type: Type.INTEGER },
                  kodeTPTerkait: { type: Type.STRING },
                  topikPertemuan: { type: Type.STRING },
                  alokasiJP: { type: Type.INTEGER },
                  durasiMenit: { type: Type.INTEGER },
                  pendahuluan: {
                    type: Type.OBJECT,
                    properties: {
                      durasiMenit: { type: Type.INTEGER },
                      langkah: { type: Type.ARRAY, items: { type: Type.STRING } },
                    },
                    required: ['durasiMenit', 'langkah'],
                  },
                  inti: {
                    type: Type.OBJECT,
                    properties: {
                      durasiMenit: { type: Type.INTEGER },
                      sintaksModel: { type: Type.STRING },
                      langkah: {
                        type: Type.ARRAY,
                        items: {
                          type: Type.OBJECT,
                          properties: {
                            faseSintaks: { type: Type.STRING },
                            aktivitasGuruSiswa: { type: Type.STRING },
                            diferensiasi: { type: Type.STRING },
                          },
                          required: ['faseSintaks', 'aktivitasGuruSiswa', 'diferensiasi'],
                        },
                      },
                    },
                    required: ['durasiMenit', 'sintaksModel', 'langkah'],
                  },
                  penutup: {
                    type: Type.OBJECT,
                    properties: {
                      durasiMenit: { type: Type.INTEGER },
                      langkah: { type: Type.ARRAY, items: { type: Type.STRING } },
                    },
                    required: ['durasiMenit', 'langkah'],
                  },
                },
                required: [
                  'pertemuanKe',
                  'kodeTPTerkait',
                  'topikPertemuan',
                  'alokasiJP',
                  'durasiMenit',
                  'pendahuluan',
                  'inti',
                  'penutup',
                ],
              },
            },
            asesmen: {
              type: Type.OBJECT,
              properties: {
                diagnostik: { type: Type.STRING },
                formatif: { type: Type.STRING },
                sumatif: { type: Type.STRING },
                rubrik: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      kriteria: { type: Type.STRING },
                      perluBimbingan: { type: Type.STRING },
                      cukup: { type: Type.STRING },
                      baik: { type: Type.STRING },
                      sangatBaik: { type: Type.STRING },
                    },
                    required: ['kriteria', 'perluBimbingan', 'cukup', 'baik', 'sangatBaik'],
                  },
                },
              },
              required: ['diagnostik', 'formatif', 'sumatif', 'rubrik'],
            },
            pengayaanDanRemedial: {
              type: Type.OBJECT,
              properties: {
                pengayaan: { type: Type.STRING },
                remedial: { type: Type.STRING },
                modulPengayaan: {
                  type: Type.OBJECT,
                  properties: {
                    sasaran: { type: Type.STRING },
                    tujuan: { type: Type.STRING },
                    aktivitas: { type: Type.ARRAY, items: { type: Type.STRING } },
                    asesmenPengayaan: { type: Type.STRING },
                  },
                  required: ['sasaran', 'tujuan', 'aktivitas', 'asesmenPengayaan'],
                },
                modulRemedial: {
                  type: Type.OBJECT,
                  properties: {
                    sasaran: { type: Type.STRING },
                    strategiPendampingan: { type: Type.STRING },
                    aktivitasLangkah: { type: Type.ARRAY, items: { type: Type.STRING } },
                    asesmenUlang: { type: Type.STRING },
                  },
                  required: ['sasaran', 'strategiPendampingan', 'aktivitasLangkah', 'asesmenUlang'],
                },
                catatanFleksibilitasSekolah: { type: Type.STRING },
              },
              required: [
                'pengayaan',
                'remedial',
                'modulPengayaan',
                'modulRemedial',
                'catatanFleksibilitasSekolah',
              ],
            },
            refleksi: {
              type: Type.OBJECT,
              properties: {
                refleksiSiswa: { type: Type.ARRAY, items: { type: Type.STRING } },
                refleksiGuru: { type: Type.ARRAY, items: { type: Type.STRING } },
              },
              required: ['refleksiSiswa', 'refleksiGuru'],
            },
          },
          required: [
            'tujuanPembelajaran',
            'pemahamanBermakna',
            'pertanyaanPemantik',
            'persiapanPembelajaran',
            'kegiatanPembelajaran',
            'asesmen',
            'pengayaanDanRemedial',
            'refleksi',
          ],
        },
        lampiran: {
          type: Type.OBJECT,
          properties: {
            ringkasanLKPD: { type: Type.STRING },
            bahanBacaanRingkas: { type: Type.STRING },
            glosarium: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  istilah: { type: Type.STRING },
                  definisi: { type: Type.STRING },
                },
                required: ['istilah', 'definisi'],
              },
            },
            daftarPustaka: { type: Type.ARRAY, items: { type: Type.STRING } },
          },
          required: ['ringkasanLKPD', 'bahanBacaanRingkas', 'glosarium', 'daftarPustaka'],
        },
      },
      required: ['informasiUmum', 'komponenInti', 'lampiran'],
    },
  },
  required: ['modulAjar'],
};

export const stage2MateriAjarSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    materiAjar: {
      type: Type.OBJECT,
      properties: {
        judulBahanAjar: { type: Type.STRING },
        pengantarGuruDanSiswa: { type: Type.STRING },
        petaKonsepTeks: { type: Type.ARRAY, items: { type: Type.STRING } },
        babMateri: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              kodeTPTerkait: { type: Type.STRING },
              judulSubbab: { type: Type.STRING },
              ringkasanKonsep: { type: Type.STRING },
              uraianMendalam: { type: Type.ARRAY, items: { type: Type.STRING } },
              contohKontekstual: {
                type: Type.OBJECT,
                properties: {
                  judul: { type: Type.STRING },
                  narasi: { type: Type.STRING },
                  aplikasiNyata: { type: Type.STRING },
                },
                required: ['judul', 'narasi', 'aplikasiNyata'],
              },
              poinPentingSiswa: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
            required: [
              'kodeTPTerkait',
              'judulSubbab',
              'ringkasanKonsep',
              'uraianMendalam',
              'contohKontekstual',
              'poinPentingSiswa',
            ],
          },
        },
        glosarium: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              istilah: { type: Type.STRING },
              definisi: { type: Type.STRING },
            },
            required: ['istilah', 'definisi'],
          },
        },
        daftarPustaka: { type: Type.ARRAY, items: { type: Type.STRING } },
      },
      required: [
        'judulBahanAjar',
        'pengantarGuruDanSiswa',
        'petaKonsepTeks',
        'babMateri',
        'glosarium',
        'daftarPustaka',
      ],
    },
  },
  required: ['materiAjar'],
};

const soalPGItemSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    no: { type: Type.INTEGER },
    kodeTP: { type: Type.STRING },
    levelKognitif: { type: Type.STRING },
    pertanyaan: { type: Type.STRING },
    opsiA: { type: Type.STRING },
    opsiB: { type: Type.STRING },
    opsiC: { type: Type.STRING },
    opsiD: { type: Type.STRING },
    opsiE: { type: Type.STRING },
    kunciJawaban: { type: Type.STRING, enum: ['A', 'B', 'C', 'D', 'E'] },
    pembahasan: { type: Type.STRING },
  },
  required: [
    'no',
    'kodeTP',
    'levelKognitif',
    'pertanyaan',
    'opsiA',
    'opsiB',
    'opsiC',
    'opsiD',
    'kunciJawaban',
    'pembahasan',
  ],
};

const soalUraianItemSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    no: { type: Type.INTEGER },
    kodeTP: { type: Type.STRING },
    levelKognitif: { type: Type.STRING },
    pertanyaan: { type: Type.STRING },
    kunciJawabanRingkas: { type: Type.STRING },
    pedomanPenskoran: { type: Type.STRING },
    skorMaksimal: { type: Type.INTEGER },
  },
  required: [
    'no',
    'kodeTP',
    'levelKognitif',
    'pertanyaan',
    'kunciJawabanRingkas',
    'pedomanPenskoran',
    'skorMaksimal',
  ],
};

const kisiKisiItemSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    no: { type: Type.INTEGER },
    kodeTP: { type: Type.STRING },
    materi: { type: Type.STRING },
    indikatorSoal: { type: Type.STRING },
    levelKognitif: {
      type: Type.STRING,
      enum: ['LOTS (C1-C2)', 'MOTS (C3)', 'HOTS (C4-C6)'],
    },
    bentukSoal: {
      type: Type.STRING,
      enum: ['Pilihan Ganda', 'Isian Singkat', 'Uraian'],
    },
    noSoal: { type: Type.STRING },
  },
  required: ['no', 'kodeTP', 'materi', 'indikatorSoal', 'levelKognitif', 'bentukSoal', 'noSoal'],
};

export const stage3LkpdResponseSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    lkpd: {
      type: Type.OBJECT,
      properties: {
        identitasKelompokTemplate: {
          type: Type.OBJECT,
          properties: {
            namaKelompok: { type: Type.STRING },
            anggota: { type: Type.ARRAY, items: { type: Type.STRING } },
            kelas: { type: Type.STRING },
            tanggal: { type: Type.STRING },
          },
          required: ['namaKelompok', 'anggota', 'kelas', 'tanggal'],
        },
        lembarKerjaList: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              kodeTPTerkait: { type: Type.STRING },
              judulLKPD: { type: Type.STRING },
              tujuanKegiatan: { type: Type.STRING },
              petunjukKerja: { type: Type.ARRAY, items: { type: Type.STRING } },
              studiKasusPemantik: {
                type: Type.OBJECT,
                properties: {
                  judulKasus: { type: Type.STRING },
                  deskripsiKasus: { type: Type.STRING },
                  pertanyaanInvestigasi: { type: Type.ARRAY, items: { type: Type.STRING } },
                },
                required: ['judulKasus', 'deskripsiKasus', 'pertanyaanInvestigasi'],
              },
              langkahKegiatan: { type: Type.ARRAY, items: { type: Type.STRING } },
              tabelPengamatan: {
                type: Type.OBJECT,
                properties: {
                  kolomHeader: { type: Type.ARRAY, items: { type: Type.STRING } },
                  barisContoh: {
                    type: Type.ARRAY,
                    items: { type: Type.ARRAY, items: { type: Type.STRING } },
                  },
                },
                required: ['kolomHeader', 'barisContoh'],
              },
              pertanyaanAnalisis: { type: Type.ARRAY, items: { type: Type.STRING } },
              kesimpulanPrompt: { type: Type.STRING },
            },
            required: [
              'kodeTPTerkait',
              'judulLKPD',
              'tujuanKegiatan',
              'petunjukKerja',
              'studiKasusPemantik',
              'langkahKegiatan',
              'tabelPengamatan',
              'pertanyaanAnalisis',
              'kesimpulanPrompt',
            ],
          },
        },
        rubrikDiskusiKelompok: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              aspek: { type: Type.STRING },
              skor1: { type: Type.STRING },
              skor2: { type: Type.STRING },
              skor3: { type: Type.STRING },
              skor4: { type: Type.STRING },
            },
            required: ['aspek', 'skor1', 'skor2', 'skor3', 'skor4'],
          },
        },
        evaluasiMandiri: {
          type: Type.OBJECT,
          properties: {
            petunjukPengerjaan: { type: Type.STRING },
            soalPilihanGanda: {
              type: Type.ARRAY,
              items: soalPGItemSchema,
            },
            soalUraian: {
              type: Type.ARRAY,
              items: soalUraianItemSchema,
            },
          },
          required: ['petunjukPengerjaan', 'soalPilihanGanda', 'soalUraian'],
        },
      },
      required: [
        'identitasKelompokTemplate',
        'lembarKerjaList',
        'rubrikDiskusiKelompok',
        'evaluasiMandiri',
      ],
    },
  },
  required: ['lkpd'],
};

export const stage3BankSoalPgSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    judulEvaluasi: { type: Type.STRING },
    petunjukUmum: { type: Type.STRING },
    kisiKisiPG: {
      type: Type.ARRAY,
      items: kisiKisiItemSchema,
    },
    soalPilihanGanda: {
      type: Type.ARRAY,
      items: soalPGItemSchema,
    },
  },
  required: ['judulEvaluasi', 'petunjukUmum', 'kisiKisiPG', 'soalPilihanGanda'],
};

export const stage3BankSoalIsianUraianSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    kisiKisiIsianUraian: {
      type: Type.ARRAY,
      items: kisiKisiItemSchema,
    },
    soalIsianSingkat: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          no: { type: Type.INTEGER },
          kodeTP: { type: Type.STRING },
          levelKognitif: { type: Type.STRING },
          pertanyaan: { type: Type.STRING },
          kunciJawaban: { type: Type.STRING },
          pedomanPenskoran: { type: Type.STRING },
          skorMaksimal: { type: Type.INTEGER },
        },
        required: [
          'no',
          'kodeTP',
          'levelKognitif',
          'pertanyaan',
          'kunciJawaban',
          'pedomanPenskoran',
          'skorMaksimal',
        ],
      },
    },
    soalUraian: {
      type: Type.ARRAY,
      items: soalUraianItemSchema,
    },
    pedomanPenskoranAkhir: {
      type: Type.OBJECT,
      properties: {
        bobotPG: { type: Type.INTEGER },
        bobotIsianSingkat: { type: Type.INTEGER },
        bobotUraian: { type: Type.INTEGER },
        rumusNilaiAkhir: { type: Type.STRING },
      },
      required: ['bobotPG', 'bobotIsianSingkat', 'bobotUraian', 'rumusNilaiAkhir'],
    },
  },
  required: ['kisiKisiIsianUraian', 'soalIsianSingkat', 'soalUraian', 'pedomanPenskoranAkhir'],
};

export const stage3RaporDanRefleksiSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    penilaianRapor: {
      type: Type.OBJECT,
      properties: {
        kktpInfo: {
          type: Type.OBJECT,
          properties: {
            batasTuntasMinimal: { type: Type.INTEGER },
            skalaInterval: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  rentang: { type: Type.STRING },
                  predikat: { type: Type.STRING },
                  tindakLanjut: { type: Type.STRING },
                },
                required: ['rentang', 'predikat', 'tindakLanjut'],
              },
            },
          },
          required: ['batasTuntasMinimal', 'skalaInterval'],
        },
        contohRekapSiswa: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              no: { type: Type.INTEGER },
              namaSiswa: { type: Type.STRING },
              nilaiFormatifList: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    kodeTP: { type: Type.STRING },
                    nilai: { type: Type.INTEGER },
                  },
                  required: ['kodeTP', 'nilai'],
                },
              },
              sumatifLingkupMateri: { type: Type.INTEGER },
              sumatifAkhirSemester: { type: Type.INTEGER },
            },
            required: [
              'no',
              'namaSiswa',
              'nilaiFormatifList',
              'sumatifLingkupMateri',
              'sumatifAkhirSemester',
            ],
          },
        },
        bankDeskripsiRapor: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              kodeTP: { type: Type.STRING },
              rumusanTP: { type: Type.STRING },
              deskripsiCapaianTertinggi: { type: Type.STRING },
              deskripsiPerluBimbingan: { type: Type.STRING },
            },
            required: [
              'kodeTP',
              'rumusanTP',
              'deskripsiCapaianTertinggi',
              'deskripsiPerluBimbingan',
            ],
          },
        },
      },
      required: ['kktpInfo', 'contohRekapSiswa', 'bankDeskripsiRapor'],
    },
    raporPendidikan: {
      type: Type.OBJECT,
      properties: {
        ringkasanKontribusi: { type: Type.STRING },
        pemetaanIndikator: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              indikatorPrioritas: { type: Type.STRING },
              kodeTPTerkait: { type: Type.ARRAY, items: { type: Type.STRING } },
              strategiDukunganPembelajaran: { type: Type.STRING },
              targetDampakSiswa: { type: Type.STRING },
            },
            required: [
              'indikatorPrioritas',
              'kodeTPTerkait',
              'strategiDukunganPembelajaran',
              'targetDampakSiswa',
            ],
          },
        },
        rencanaIRB: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              indikatorRaporPendidikan: { type: Type.STRING },
              akarMasalah: { type: Type.STRING },
              inspirasiBenahi: { type: Type.STRING },
              implementasiDiKelas: { type: Type.STRING },
            },
            required: [
              'indikatorRaporPendidikan',
              'akarMasalah',
              'inspirasiBenahi',
              'implementasiDiKelas',
            ],
          },
        },
      },
      required: ['ringkasanKontribusi', 'pemetaanIndikator', 'rencanaIRB'],
    },
  },
  required: ['penilaianRapor', 'raporPendidikan'],
};

export const stage23UnitMateriLkpdSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    babMateri: {
      type: Type.OBJECT,
      properties: {
        kodeTPTerkait: { type: Type.STRING },
        judulSubbab: { type: Type.STRING },
        ringkasanKonsep: { type: Type.STRING },
        uraianMendalam: { type: Type.ARRAY, items: { type: Type.STRING } },
        contohKontekstual: {
          type: Type.OBJECT,
          properties: {
            judul: { type: Type.STRING },
            narasi: { type: Type.STRING },
            aplikasiNyata: { type: Type.STRING },
          },
          required: ['judul', 'narasi', 'aplikasiNyata'],
        },
        poinPentingSiswa: { type: Type.ARRAY, items: { type: Type.STRING } },
      },
      required: [
        'kodeTPTerkait',
        'judulSubbab',
        'ringkasanKonsep',
        'uraianMendalam',
        'contohKontekstual',
        'poinPentingSiswa',
      ],
    },
    glosariumBab: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          istilah: { type: Type.STRING },
          definisi: { type: Type.STRING },
        },
        required: ['istilah', 'definisi'],
      },
    },
    daftarPustakaBab: { type: Type.ARRAY, items: { type: Type.STRING } },
    lkpdSection: {
      type: Type.OBJECT,
      properties: {
        kodeTPTerkait: { type: Type.STRING },
        judulLKPD: { type: Type.STRING },
        tujuanKegiatan: { type: Type.STRING },
        petunjukKerja: { type: Type.ARRAY, items: { type: Type.STRING } },
        studiKasusPemantik: {
          type: Type.OBJECT,
          properties: {
            judulKasus: { type: Type.STRING },
            deskripsiKasus: { type: Type.STRING },
            pertanyaanInvestigasi: { type: Type.ARRAY, items: { type: Type.STRING } },
          },
          required: ['judulKasus', 'deskripsiKasus', 'pertanyaanInvestigasi'],
        },
        langkahKegiatan: { type: Type.ARRAY, items: { type: Type.STRING } },
        tabelPengamatan: {
          type: Type.OBJECT,
          properties: {
            kolomHeader: { type: Type.ARRAY, items: { type: Type.STRING } },
            barisContoh: {
              type: Type.ARRAY,
              items: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
          },
          required: ['kolomHeader', 'barisContoh'],
        },
        pertanyaanAnalisis: { type: Type.ARRAY, items: { type: Type.STRING } },
        kesimpulanPrompt: { type: Type.STRING },
        evaluasiMandiri: {
          type: Type.OBJECT,
          properties: {
            petunjukPengerjaan: { type: Type.STRING },
            soalPilihanGanda: {
              type: Type.ARRAY,
              items: soalPGItemSchema,
            },
            soalUraian: {
              type: Type.ARRAY,
              items: soalUraianItemSchema,
            },
          },
          required: ['petunjukPengerjaan', 'soalPilihanGanda', 'soalUraian'],
        },
      },
      required: [
        'kodeTPTerkait',
        'judulLKPD',
        'tujuanKegiatan',
        'petunjukKerja',
        'studiKasusPemantik',
        'langkahKegiatan',
        'tabelPengamatan',
        'pertanyaanAnalisis',
        'kesimpulanPrompt',
        'evaluasiMandiri',
      ],
    },
  },
  required: ['babMateri', 'glosariumBab', 'daftarPustakaBab', 'lkpdSection'],
};

export const stage3PackageMetaSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    materiAjarMeta: {
      type: Type.OBJECT,
      properties: {
        judulBahanAjar: { type: Type.STRING },
        pengantarGuruDanSiswa: { type: Type.STRING },
        petaKonsepTeks: { type: Type.ARRAY, items: { type: Type.STRING } },
      },
      required: ['judulBahanAjar', 'pengantarGuruDanSiswa', 'petaKonsepTeks'],
    },
    lkpdMeta: {
      type: Type.OBJECT,
      properties: {
        identitasKelompokTemplate: {
          type: Type.OBJECT,
          properties: {
            namaKelompok: { type: Type.STRING },
            anggota: { type: Type.ARRAY, items: { type: Type.STRING } },
            kelas: { type: Type.STRING },
            tanggal: { type: Type.STRING },
          },
          required: ['namaKelompok', 'anggota', 'kelas', 'tanggal'],
        },
        rubrikDiskusiKelompok: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              aspek: { type: Type.STRING },
              skor1: { type: Type.STRING },
              skor2: { type: Type.STRING },
              skor3: { type: Type.STRING },
              skor4: { type: Type.STRING },
            },
            required: ['aspek', 'skor1', 'skor2', 'skor3', 'skor4'],
          },
        },
      },
      required: ['identitasKelompokTemplate', 'rubrikDiskusiKelompok'],
    },
  },
  required: ['materiAjarMeta', 'lkpdMeta'],
};

export const stage23UnitMateriLkpdCoreSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    babMateri: stage23UnitMateriLkpdSchema.properties!.babMateri,
    glosariumBab: stage23UnitMateriLkpdSchema.properties!.glosariumBab,
    daftarPustakaBab: stage23UnitMateriLkpdSchema.properties!.daftarPustakaBab,
    lkpdSection: {
      type: Type.OBJECT,
      properties: {
        kodeTPTerkait: { type: Type.STRING },
        judulLKPD: { type: Type.STRING },
        tujuanKegiatan: { type: Type.STRING },
        petunjukKerja: { type: Type.ARRAY, items: { type: Type.STRING } },
        studiKasusPemantik: {
          type: Type.OBJECT,
          properties: {
            judulKasus: { type: Type.STRING },
            deskripsiKasus: { type: Type.STRING },
            pertanyaanInvestigasi: { type: Type.ARRAY, items: { type: Type.STRING } },
          },
          required: ['judulKasus', 'deskripsiKasus', 'pertanyaanInvestigasi'],
        },
        langkahKegiatan: { type: Type.ARRAY, items: { type: Type.STRING } },
        tabelPengamatan: {
          type: Type.OBJECT,
          properties: {
            kolomHeader: { type: Type.ARRAY, items: { type: Type.STRING } },
            barisContoh: {
              type: Type.ARRAY,
              items: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
          },
          required: ['kolomHeader', 'barisContoh'],
        },
        pertanyaanAnalisis: { type: Type.ARRAY, items: { type: Type.STRING } },
        kesimpulanPrompt: { type: Type.STRING },
      },
      required: [
        'kodeTPTerkait',
        'judulLKPD',
        'tujuanKegiatan',
        'petunjukKerja',
        'studiKasusPemantik',
        'langkahKegiatan',
        'tabelPengamatan',
        'pertanyaanAnalisis',
        'kesimpulanPrompt',
      ],
    },
  },
  required: ['babMateri', 'glosariumBab', 'daftarPustakaBab', 'lkpdSection'],
};

export const stage23UnitEvaluasiSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    petunjukPengerjaan: { type: Type.STRING },
    soalPilihanGanda: {
      type: Type.ARRAY,
      items: soalPGItemSchema,
    },
    soalUraian: {
      type: Type.ARRAY,
      items: soalUraianItemSchema,
    },
  },
  required: ['petunjukPengerjaan', 'soalPilihanGanda', 'soalUraian'],
};

export const stage4AdministrasiSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    kktpDetailList: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          kodeTP: { type: Type.STRING },
          indikatorKetercapaian: { type: Type.STRING },
          interval0_60: { type: Type.STRING },
          interval61_75: { type: Type.STRING },
          interval76_88: { type: Type.STRING },
          interval89_100: { type: Type.STRING },
        },
        required: [
          'kodeTP',
          'indikatorKetercapaian',
          'interval0_60',
          'interval61_75',
          'interval76_88',
          'interval89_100',
        ],
      },
    },
    jurnalSummariesPerTP: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          kodeTP: { type: Type.STRING },
          ringkasanKegiatan: { type: Type.STRING },
          catatanRefleksiKelas: { type: Type.STRING },
        },
        required: ['kodeTP', 'ringkasanKegiatan', 'catatanRefleksiKelas'],
      },
    },
    jurnalSikapList: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          no: { type: Type.INTEGER },
          tanggal: { type: Type.STRING },
          namaSiswa: { type: Type.STRING },
          dimensiProfilAtauP5RA: { type: Type.STRING },
          catatanPerilaku: { type: Type.STRING },
          kategori: { type: Type.STRING, enum: ['Positif', 'Perlu Pembinaan'] },
          tindakLanjut: { type: Type.STRING },
        },
        required: [
          'no',
          'tanggal',
          'namaSiswa',
          'dimensiProfilAtauP5RA',
          'catatanPerilaku',
          'kategori',
          'tindakLanjut',
        ],
      },
    },
    butirPerluPerbaikan: { type: Type.STRING },
    programRemedialPengayaan: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          no: { type: Type.INTEGER },
          kodeTP: { type: Type.STRING },
          jenisProgram: { type: Type.STRING, enum: ['Remedial', 'Pengayaan'] },
          sasaranSiswa: { type: Type.STRING },
          bentukPelaksanaan: { type: Type.STRING },
          jadwalKeterangan: { type: Type.STRING },
          hasilTarget: { type: Type.STRING },
        },
        required: [
          'no',
          'kodeTP',
          'jenisProgram',
          'sasaranSiswa',
          'bentukPelaksanaan',
          'jadwalKeterangan',
          'hasilTarget',
        ],
      },
    },
  },
  required: [
    'kktpDetailList',
    'jurnalSummariesPerTP',
    'jurnalSikapList',
    'butirPerluPerbaikan',
    'programRemedialPengayaan',
  ],
};

// ==========================================
// MODE 2: KOKURIKULER P5 / P5RA SCHEMAS
// ==========================================

export const kokurikulerStage1Schema: Schema = {
  type: Type.OBJECT,
  properties: {
    judulModulProjek: { type: Type.STRING },
    saranaPrasarana: { type: Type.ARRAY, items: { type: Type.STRING } },
    targetPesertaDidik: { type: Type.STRING },
    relevansiTemaUntukSekolah: { type: Type.STRING },
    deskripsiSingkatProjek: { type: Type.STRING },
    pemetaanDimensi: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          dimensi: { type: Type.STRING },
          elemen: { type: Type.STRING },
          subElemen: { type: Type.STRING },
          targetAkhirFase: { type: Type.STRING },
          nilaiRahmatanLilAlamin: { type: Type.STRING },
        },
        required: ['dimensi', 'elemen', 'subElemen', 'targetAkhirFase'],
      },
    },
    pertanyaanPemantik: { type: Type.ARRAY, items: { type: Type.STRING } },
    alurKegiatanProjek: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          tahap: {
            type: Type.STRING,
            enum: [
              '1. Pengenalan',
              '2. Kontekstualisasi',
              '3. Aksi',
              '4. Refleksi',
              '5. Tindak Lanjut',
            ],
          },
          pertemuanKe: { type: Type.STRING },
          judulKegiatan: { type: Type.STRING },
          alokasiJP: { type: Type.INTEGER },
          tujuanTahap: { type: Type.STRING },
          rincianAktivitas: { type: Type.ARRAY, items: { type: Type.STRING } },
          peranFasilitator: { type: Type.STRING },
        },
        required: [
          'tahap',
          'pertemuanKe',
          'judulKegiatan',
          'alokasiJP',
          'tujuanTahap',
          'rincianAktivitas',
          'peranFasilitator',
        ],
      },
    },
  },
  required: [
    'judulModulProjek',
    'saranaPrasarana',
    'targetPesertaDidik',
    'relevansiTemaUntukSekolah',
    'deskripsiSingkatProjek',
    'pemetaanDimensi',
    'pertanyaanPemantik',
    'alurKegiatanProjek',
  ],
};

export const kokurikulerStage2Schema: Schema = {
  type: Type.OBJECT,
  properties: {
    asesmen: {
      type: Type.OBJECT,
      properties: {
        diagnostik: {
          type: Type.OBJECT,
          properties: {
            tujuan: { type: Type.STRING },
            instrumenPertanyaan: { type: Type.ARRAY, items: { type: Type.STRING } },
            pemetaanKesiapan: { type: Type.STRING },
          },
          required: ['tujuan', 'instrumenPertanyaan', 'pemetaanKesiapan'],
        },
        formatif: {
          type: Type.OBJECT,
          properties: {
            jurnalPendidikTemplate: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  kolomTanggal: { type: Type.STRING },
                  aspekDiamati: { type: Type.STRING },
                  catatanTindakLanjut: { type: Type.STRING },
                },
                required: ['kolomTanggal', 'aspekDiamati', 'catatanTindakLanjut'],
              },
            },
            lembarObservasiProses: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  indikatorProses: { type: Type.STRING },
                  kriteriaTercapai: { type: Type.STRING },
                },
                required: ['indikatorProses', 'kriteriaTercapai'],
              },
            },
          },
          required: ['jurnalPendidikTemplate', 'lembarObservasiProses'],
        },
        sumatif: {
          type: Type.OBJECT,
          properties: {
            bentukAksiNyataPanenKarya: { type: Type.STRING },
            rubrikPenilaian: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  kriteriaDimensi: { type: Type.STRING },
                  mulaiBerkembang: { type: Type.STRING },
                  sedangBerkembang: { type: Type.STRING },
                  berkembangSesuaiHarapan: { type: Type.STRING },
                  sangatBerkembang: { type: Type.STRING },
                },
                required: [
                  'kriteriaDimensi',
                  'mulaiBerkembang',
                  'sedangBerkembang',
                  'berkembangSesuaiHarapan',
                  'sangatBerkembang',
                ],
              },
            },
          },
          required: ['bentukAksiNyataPanenKarya', 'rubrikPenilaian'],
        },
      },
      required: ['diagnostik', 'formatif', 'sumatif'],
    },
    refleksi: {
      type: Type.OBJECT,
      properties: {
        refleksiPesertaDidik: { type: Type.ARRAY, items: { type: Type.STRING } },
        refleksiPendidik: { type: Type.ARRAY, items: { type: Type.STRING } },
      },
      required: ['refleksiPesertaDidik', 'refleksiPendidik'],
    },
    lampiranProjek: {
      type: Type.OBJECT,
      properties: {
        lkpdPerTahap: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              tahapTerkait: { type: Type.STRING },
              judulLKPD: { type: Type.STRING },
              petunjukKerja: { type: Type.ARRAY, items: { type: Type.STRING } },
              tugasPertanyaanPanduan: { type: Type.ARRAY, items: { type: Type.STRING } },
              produkOutputTahap: { type: Type.STRING },
            },
            required: [
              'tahapTerkait',
              'judulLKPD',
              'petunjukKerja',
              'tugasPertanyaanPanduan',
              'produkOutputTahap',
            ],
          },
        },
        bahanBacaanPendukung: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              judul: { type: Type.STRING },
              ringkasan: { type: Type.STRING },
            },
            required: ['judul', 'ringkasan'],
          },
        },
        glosarium: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              istilah: { type: Type.STRING },
              definisi: { type: Type.STRING },
            },
            required: ['istilah', 'definisi'],
          },
        },
        daftarPustaka: { type: Type.ARRAY, items: { type: Type.STRING } },
      },
      required: ['lkpdPerTahap', 'bahanBacaanPendukung', 'glosarium', 'daftarPustaka'],
    },
  },
  required: ['asesmen', 'refleksi', 'lampiranProjek'],
};

// ==========================================
// MODE 3: PROGRAM TAHUNAN EKSTRAKURIKULER SCHEMAS
// ==========================================

export const ekstrakurikulerStage1Schema: Schema = {
  type: Type.OBJECT,
  properties: {
    kataPengantar: { type: Type.STRING },
    bab1Pendahuluan: {
      type: Type.OBJECT,
      properties: {
        latarBelakang: { type: Type.ARRAY, items: { type: Type.STRING } },
        landasanHukum: { type: Type.ARRAY, items: { type: Type.STRING } },
        tujuanUmum: { type: Type.STRING },
        tujuanKhusus: { type: Type.ARRAY, items: { type: Type.STRING } },
        sasaranPeserta: { type: Type.STRING },
      },
      required: ['latarBelakang', 'landasanHukum', 'tujuanUmum', 'tujuanKhusus', 'sasaranPeserta'],
    },
    bab2StrukturDanMateri: {
      type: Type.OBJECT,
      properties: {
        pelatihPendamping: { type: Type.STRING },
        pengurusSiswa: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              jabatan: { type: Type.STRING },
              tugasPokok: { type: Type.STRING },
            },
            required: ['jabatan', 'tugasPokok'],
          },
        },
        silabusMateri: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              no: { type: Type.INTEGER },
              tingkat: {
                type: Type.STRING,
                enum: ['Dasar', 'Menengah', 'Lanjutan / Prestasi'],
              },
              materiPokok: { type: Type.STRING },
              kompetensiTarget: { type: Type.STRING },
              metodePelaksanaan: { type: Type.STRING },
              alokasiPertemuan: { type: Type.STRING },
            },
            required: [
              'no',
              'tingkat',
              'materiPokok',
              'kompetensiTarget',
              'metodePelaksanaan',
              'alokasiPertemuan',
            ],
          },
        },
        metodePelaksanaan: { type: Type.ARRAY, items: { type: Type.STRING } },
      },
      required: ['pelatihPendamping', 'pengurusSiswa', 'silabusMateri', 'metodePelaksanaan'],
    },
  },
  required: ['kataPengantar', 'bab1Pendahuluan', 'bab2StrukturDanMateri'],
};

export const ekstrakurikulerStage2Schema: Schema = {
  type: Type.OBJECT,
  properties: {
    programKerjaList: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          jangkaWaktu: {
            type: Type.STRING,
            enum: [
              'Jangka Pendek (Mingguan)',
              'Jangka Menengah (Bulanan / Semester)',
              'Jangka Panjang (Tahunan / Prestasi)',
            ],
          },
          namaProgram: { type: Type.STRING },
          tujuanProgram: { type: Type.STRING },
          sasaran: { type: Type.STRING },
          waktuPelaksanaan: { type: Type.STRING },
          indikatorKeberhasilan: { type: Type.STRING },
        },
        required: [
          'jangkaWaktu',
          'namaProgram',
          'tujuanProgram',
          'sasaran',
          'waktuPelaksanaan',
          'indikatorKeberhasilan',
        ],
      },
    },
    matriksJadwalTahunan: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          no: { type: Type.INTEGER },
          kegiatanUtama: { type: Type.STRING },
          penanggungJawab: { type: Type.STRING },
          bulanAktif: {
            type: Type.OBJECT,
            properties: {
              jul: { type: Type.BOOLEAN },
              agu: { type: Type.BOOLEAN },
              sep: { type: Type.BOOLEAN },
              okt: { type: Type.BOOLEAN },
              nov: { type: Type.BOOLEAN },
              des: { type: Type.BOOLEAN },
              jan: { type: Type.BOOLEAN },
              feb: { type: Type.BOOLEAN },
              mar: { type: Type.BOOLEAN },
              apr: { type: Type.BOOLEAN },
              mei: { type: Type.BOOLEAN },
              jun: { type: Type.BOOLEAN },
            },
            required: [
              'jul',
              'agu',
              'sep',
              'okt',
              'nov',
              'des',
              'jan',
              'feb',
              'mar',
              'apr',
              'mei',
              'jun',
            ],
          },
        },
        required: ['no', 'kegiatanUtama', 'penanggungJawab', 'bulanAktif'],
      },
    },
    inventarisSarpras: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          no: { type: Type.INTEGER },
          namaAlatBahan: { type: Type.STRING },
          jumlahTersedia: { type: Type.STRING },
          kondisiSaatIni: {
            type: Type.STRING,
            enum: ['Baik', 'Rusak Ringan', 'Perlu Pengadaan'],
          },
          kebutuhanBaru: { type: Type.STRING },
        },
        required: ['no', 'namaAlatBahan', 'jumlahTersedia', 'kondisiSaatIni', 'kebutuhanBaru'],
      },
    },
    rencanaAnggaranBiaya: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          no: { type: Type.INTEGER },
          uraianKebutuhan: { type: Type.STRING },
          kategori: {
            type: Type.STRING,
            enum: [
              'Operasional Latihan',
              'Konsumsi & Lomba',
              'Pengadaan Alat',
              'Honor Pelatih / Narasumber',
            ],
          },
          volumeSatuan: { type: Type.STRING },
          hargaSatuan: { type: Type.INTEGER },
          jumlahBiaya: { type: Type.INTEGER },
        },
        required: ['no', 'uraianKebutuhan', 'kategori', 'volumeSatuan', 'hargaSatuan', 'jumlahBiaya'],
      },
    },
    sistemEvaluasiDeskripsi: { type: Type.STRING },
    rubrikPenilaianRapor: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          predikat: { type: Type.STRING, enum: ['Sangat Baik', 'Baik', 'Cukup'] },
          rentangNilai: { type: Type.STRING },
          indikatorCapaian: { type: Type.STRING },
          contohDeskripsiRapor: { type: Type.STRING },
        },
        required: ['predikat', 'rentangNilai', 'indikatorCapaian', 'contohDeskripsiRapor'],
      },
    },
    penutupDanLampiran: {
      type: Type.OBJECT,
      properties: {
        kesimpulan: { type: Type.STRING },
        saran: { type: Type.ARRAY, items: { type: Type.STRING } },
        tataTertibAnggota: { type: Type.ARRAY, items: { type: Type.STRING } },
        formatJurnalPembinaContoh: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              tanggal: { type: Type.STRING },
              materiKegiatan: { type: Type.STRING },
              jumlahHadir: { type: Type.STRING },
              kendalaDanSolusi: { type: Type.STRING },
            },
            required: ['tanggal', 'materiKegiatan', 'jumlahHadir', 'kendalaDanSolusi'],
          },
        },
        panduanDokumentasiKegiatan: { type: Type.ARRAY, items: { type: Type.STRING } },
      },
      required: [
        'kesimpulan',
        'saran',
        'tataTertibAnggota',
        'formatJurnalPembinaContoh',
        'panduanDokumentasiKegiatan',
      ],
    },
  },
  required: [
    'programKerjaList',
    'matriksJadwalTahunan',
    'inventarisSarpras',
    'rencanaAnggaranBiaya',
    'sistemEvaluasiDeskripsi',
    'rubrikPenilaianRapor',
    'penutupDanLampiran',
  ],
};

