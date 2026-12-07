import React from 'react';
import type { KokurikulerInput, KokurikulerOutput } from '../../types/perangkatAjar.ts';
import type { PaperSize } from '../../types/schoolAdmin.ts';
import {
  formatKepalaSekolahDisplay,
  formatNipLine,
  formatTempatTanggal,
} from '../../utils/curriculum.ts';
import { getRegulationShortLabel, isMadrasahJenjang } from '../../utils/kepka046.ts';

export const KOKURIKULER_TABS = [
  {
    id: 0,
    shortLabel: '1. Informasi Umum & Dimensi',
    fullTitle: 'Informasi Umum & Pemetaan Dimensi P5/P5RA',
  },
  {
    id: 1,
    shortLabel: '2. Deskripsi & Alur 5 Tahap',
    fullTitle: 'Deskripsi Projek & Alur Kegiatan 5 Tahap',
  },
  {
    id: 2,
    shortLabel: '3. Asesmen & Refleksi',
    fullTitle: 'Asesmen Diagnostik, Formatif, Sumatif & Refleksi',
  },
  {
    id: 3,
    shortLabel: '4. LKPD Projek & Pustaka',
    fullTitle: 'LKPD Projek 5 Tahap, Bahan Bacaan, Glosarium & Pustaka',
  },
];

interface KokurikulerViewProps {
  input: KokurikulerInput;
  output: KokurikulerOutput;
  activeTab: number;
  forceShowAll?: boolean;
  paperSize?: PaperSize;
}

const KokurikulerWatermark: React.FC<{ schoolName: string }> = ({ schoolName }) => (
  <div className="sipadu-security-watermark" aria-hidden="true">
    {Array.from({ length: 12 }).map((_, idx) => (
      <span key={idx}>
        SIPADU • Abdul Patah Haris, S.Pd.I, Gr. • {schoolName || 'Dokumen Resmi Sekolah'}
      </span>
    ))}
  </div>
);

const KokurikulerDocHeader: React.FC<{
  kode: string;
  judul: string;
  input: KokurikulerInput;
  output: KokurikulerOutput;
}> = ({ kode, judul, input, output }) => {
  const isMadrasah = isMadrasahJenjang(input.jenjang);
  return (
    <header className="border-b-2 border-slate-900 pb-4 mb-6">
      <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1 mb-1.5">
        <p className="text-[11px] font-semibold tracking-wider uppercase text-slate-600">
          Modul Projek Kokurikuler {isMadrasah ? 'P5RA (Moderasi Beragama)' : 'P5'} ·{' '}
          {getRegulationShortLabel(input.jenjang)}
        </p>
        <p className="text-xs font-mono text-slate-500 tabular-nums">{kode}</p>
      </div>
      <h1 className="doc-title-font text-xl sm:text-2xl font-bold text-slate-900 leading-snug mb-3.5">
        {judul}
      </h1>
      <div className="overflow-x-auto">
        <table className="doc-table w-full border-collapse text-xs border border-slate-300 bg-slate-50/70">
          <tbody>
            <tr>
              <th className="w-[22%] border border-slate-300 bg-slate-100/80 px-2.5 py-1.5 text-left font-semibold text-slate-700">
                Tema Utama Projek
              </th>
              <td className="w-[30%] border border-slate-300 px-2.5 py-1.5 font-semibold text-slate-900">
                {output.informasiUmum.temaUtama}
              </td>
              <th className="w-[20%] border border-slate-300 bg-slate-100/80 px-2.5 py-1.5 text-left font-semibold text-slate-700">
                Satuan Pendidikan
              </th>
              <td className="w-[28%] border border-slate-300 px-2.5 py-1.5 font-semibold text-slate-900">
                {input.satuanPendidikan}
              </td>
            </tr>
            <tr>
              <th className="border border-slate-300 bg-slate-100/80 px-2.5 py-1.5 text-left font-semibold text-slate-700">
                Koordinator Projek
              </th>
              <td className="border border-slate-300 px-2.5 py-1.5 font-semibold text-slate-900">
                {input.namaKoordinator}
              </td>
              <th className="border border-slate-300 bg-slate-100/80 px-2.5 py-1.5 text-left font-semibold text-slate-700">
                Jenjang / Fase / Kelas
              </th>
              <td className="border border-slate-300 px-2.5 py-1.5 font-semibold text-slate-900">
                {input.jenjang} / {input.fase} / {input.kelas}
              </td>
            </tr>
            <tr>
              <th className="border border-slate-300 bg-slate-100/80 px-2.5 py-1.5 text-left font-semibold text-slate-700">
                Tahun Ajaran / Smt
              </th>
              <td className="border border-slate-300 px-2.5 py-1.5 font-semibold text-slate-900">
                {input.tahunAjaran} / Semester {input.semester}
              </td>
              <th className="border border-slate-300 bg-slate-100/80 px-2.5 py-1.5 text-left font-semibold text-slate-700">
                Total Alokasi Projek
              </th>
              <td className="border border-slate-300 px-2.5 py-1.5 font-mono font-semibold text-blue-900 tabular-nums">
                {input.totalJPProjek} JP
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </header>
  );
};

const KokurikulerSignature: React.FC<{ input: KokurikulerInput }> = ({ input }) => (
  <footer className="print-avoid-break grid grid-cols-2 gap-8 pt-8 mt-8 border-t border-slate-200 text-xs text-slate-800">
    <div>
      <p>Mengetahui,</p>
      <p className="font-semibold mb-14">Kepala {input.satuanPendidikan}</p>
      <p className="font-bold underline">{formatKepalaSekolahDisplay(input.namaKepalaSekolah)}</p>
      <p className="font-mono text-[11px] text-slate-700 mt-0.5">
        {formatNipLine(input.nipKepalaSekolah)}
      </p>
    </div>

    <div className="text-right">
      <p>{formatTempatTanggal(input.kotaPembuatan, input.tanggalPembuatan)}</p>
      <p className="font-semibold mb-14">Koordinator Projek Kokurikuler</p>
      <p className="font-bold underline">{input.namaKoordinator}</p>
      <p className="font-mono text-[11px] text-slate-700 mt-0.5">
        {formatNipLine(input.nipKoordinator)}
      </p>
    </div>
  </footer>
);

export const KokurikulerView: React.FC<KokurikulerViewProps> = ({
  input,
  output,
  activeTab,
  forceShowAll = false,
  paperSize = 'F4',
}) => {
  const isMadrasah = isMadrasahJenjang(input.jenjang);
  const { informasiUmum, komponenInti, lampiranProjek } = output;
  const totalAlurJP = (komponenInti.alurKegiatanProjek ?? []).reduce(
    (sum, item) => sum + (item.alokasiJP || 0),
    0
  );
  const sheetClass = `a4-sheet doc-body-font ${paperSize === 'F4' ? 'paper-f4' : 'paper-a4'} text-slate-900`;

  const showSheet0 = forceShowAll || activeTab === 0;
  const showSheet1 = forceShowAll || activeTab === 1;
  const showSheet2 = forceShowAll || activeTab === 2;
  const showSheet3 = forceShowAll || activeTab === 3;

  return (
    <div className="space-y-8">
      {/* SHEET 1: A. INFORMASI UMUM & PEMETAAN DIMENSI */}
      {showSheet0 && (
        <article className={sheetClass}>
          <KokurikulerWatermark schoolName={input.satuanPendidikan} />
          <div className="doc-sheet-content space-y-6">
          <KokurikulerDocHeader
            kode="PROJEK 01 / INFORMASI UMUM"
            judul={informasiUmum.judulModulProjek}
            input={input}
            output={output}
          />

          <section>
            <h2 className="text-sm font-bold text-slate-900 mb-2">
              A. Identitas Modul Projek &amp; Kolaborasi Lintas Mata Pelajaran
            </h2>
            <table className="doc-table text-xs">
              <tbody>
                <tr>
                  <th className="w-[28%] bg-slate-100/80 text-left">Topik Spesifik Projek</th>
                  <td className="font-semibold text-slate-900">{informasiUmum.topikSpesifik}</td>
                </tr>
                <tr>
                  <th className="bg-slate-100/80 text-left">Mata Pelajaran Terintegrasi</th>
                  <td className="text-slate-800">
                    {(informasiUmum.identitas.mapelTerintegrasi ?? []).join(' · ')}
                  </td>
                </tr>
                <tr>
                  <th className="bg-slate-100/80 text-left">Tim Fasilitator Projek</th>
                  <td className="text-slate-800">{informasiUmum.identitas.timFasilitator}</td>
                </tr>
                <tr>
                  <th className="bg-slate-100/80 text-left">Target Peserta Didik</th>
                  <td className="text-slate-800">{informasiUmum.targetPesertaDidik}</td>
                </tr>
                <tr>
                  <th className="bg-slate-100/80 text-left">Sarana &amp; Prasarana Pendukung</th>
                  <td>
                    <ul className="list-disc pl-4 space-y-1 text-slate-800">
                      {(informasiUmum.saranaPrasarana ?? []).map((item, idx) => (
                        <li key={idx}>{item}</li>
                      ))}
                    </ul>
                  </td>
                </tr>
              </tbody>
            </table>
          </section>

          <section>
            <h2 className="text-sm font-bold text-slate-900 mb-2">
              B. Relevansi Tema &amp; Topik bagi Satuan Pendidikan
            </h2>
            <div className="border border-slate-200 bg-slate-50 rounded-md p-4 text-sm leading-relaxed text-slate-800 font-serif">
              {informasiUmum.relevansiTemaUntukSekolah}
            </div>
          </section>

          <section>
            <h2 className="text-sm font-bold text-slate-900 mb-2">
              C. Pemetaan Dimensi, Elemen, Sub-Elemen{' '}
              {isMadrasah ? 'P5RA & Nilai Rahmatan lil ’Alamin' : 'Profil Lulusan / P5'} serta
              Target Akhir Fase
            </h2>
            <div className="overflow-x-auto">
              <table className="doc-table text-xs">
                <thead>
                  <tr>
                    <th className="w-[18%]">Dimensi</th>
                    <th className="w-[18%]">Elemen</th>
                    <th className="w-[22%]">Sub-Elemen</th>
                    {isMadrasah && (
                      <th className="w-[16%]">Nilai Rahmatan lil ’Alamin</th>
                    )}
                    <th className={isMadrasah ? 'w-[26%]' : 'w-[42%]'}>
                      Target Pencapaian di Akhir {input.fase}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {(komponenInti.pemetaanDimensi ?? []).map((row, idx) => (
                    <tr key={idx}>
                      <td className="font-semibold text-blue-950">{row.dimensi}</td>
                      <td className="text-slate-800">{row.elemen}</td>
                      <td className="text-slate-800">{row.subElemen}</td>
                      {isMadrasah && (
                        <td className="font-medium text-emerald-900 bg-emerald-50/30">
                          {row.nilaiRahmatanLilAlamin || 'Tasamuh / Qudwah / Dinamis'}
                        </td>
                      )}
                      <td className="text-slate-700">{row.targetAkhirFase}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <KokurikulerSignature input={input} />
          </div>
        </article>
      )}

      {/* SHEET 2: B1. DESKRIPSI PROJEK & ALUR 5 TAHAP */}
      {showSheet1 && (
        <article className={sheetClass}>
          <KokurikulerWatermark schoolName={input.satuanPendidikan} />
          <div className="doc-sheet-content space-y-6">
          <KokurikulerDocHeader
            kode="PROJEK 02 / ALUR KEGIATAN"
            judul={`Komponen Inti: Deskripsi & Alur Kegiatan Projek (${informasiUmum.topikSpesifik})`}
            input={input}
            output={output}
          />

          <section>
            <h2 className="text-sm font-bold text-slate-900 mb-2">
              A. Deskripsi Singkat Projek hingga Aksi Nyata / Panen Karya
            </h2>
            <div className="border border-slate-200 bg-slate-50 rounded-md p-4 text-sm leading-relaxed text-slate-800 font-serif">
              {komponenInti.deskripsiSingkatProjek}
            </div>
          </section>

          <section>
            <h2 className="text-sm font-bold text-slate-900 mb-2">B. Pertanyaan Pemantik Projek</h2>
            <ol className="list-decimal pl-5 space-y-1.5 text-xs text-slate-800 bg-blue-50/40 border border-slate-200 rounded-md p-4">
              {(komponenInti.pertanyaanPemantik ?? []).map((q, idx) => (
                <li key={idx} className="leading-relaxed">
                  {q}
                </li>
              ))}
            </ol>
          </section>

          <section>
            <h2 className="text-sm font-bold text-slate-900 mb-2">
              C. Alur Tahapan Kegiatan Projek 5 Fase Berurutan (Total {totalAlurJP} JP)
            </h2>
            <div className="overflow-x-auto">
              <table className="doc-table text-[11px]">
                <thead>
                  <tr>
                    <th className="w-[15%]">Tahap &amp; Pertemuan</th>
                    <th className="w-[18%]">Judul &amp; Tujuan Tahap</th>
                    <th className="w-[7%] text-center">JP</th>
                    <th className="w-[40%]">Rincian Aktivitas Operasional Siswa</th>
                    <th className="w-[20%]">Peran Tim Fasilitator</th>
                  </tr>
                </thead>
                <tbody>
                  {(komponenInti.alurKegiatanProjek ?? []).map((step, idx) => (
                    <tr key={idx}>
                      <td className="align-top">
                        <p className="font-bold text-blue-950">{step.tahap}</p>
                        <p className="text-[10px] font-mono text-slate-600 mt-1">
                          {step.pertemuanKe}
                        </p>
                      </td>
                      <td className="align-top">
                        <p className="font-semibold text-slate-900 mb-1">{step.judulKegiatan}</p>
                        <p className="text-slate-600">{step.tujuanTahap}</p>
                      </td>
                      <td className="text-center font-mono font-bold tabular-nums text-blue-900 align-top">
                        {step.alokasiJP} JP
                      </td>
                      <td className="align-top">
                        <ul className="list-disc pl-4 space-y-1 text-slate-800">
                          {(step.rincianAktivitas ?? []).map((act, aIdx) => (
                            <li key={aIdx}>{act}</li>
                          ))}
                        </ul>
                      </td>
                      <td className="text-slate-700 align-top">{step.peranFasilitator}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="bg-slate-100 font-bold text-slate-900 text-xs">
                    <td colSpan={2} className="text-right">
                      Total Alokasi Waktu 5 Tahap Projek
                    </td>
                    <td className="text-center font-mono tabular-nums text-blue-900">
                      {totalAlurJP} JP
                    </td>
                    <td colSpan={2} className="font-normal text-slate-600">
                      Target input projek: {input.totalJPProjek} JP (Semester {input.semester})
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </section>

          <KokurikulerSignature input={input} />
          </div>
        </article>
      )}

      {/* SHEET 3: B2. ASESMEN LENGKAP & REFLEKSI */}
      {showSheet2 && (
        <article className={sheetClass}>
          <KokurikulerWatermark schoolName={input.satuanPendidikan} />
          <div className="doc-sheet-content space-y-6">
          <KokurikulerDocHeader
            kode="PROJEK 03 / ASESMEN & REFLEKSI"
            judul="Instrumen Asesmen Projek (Diagnostik, Formatif, Sumatif) & Refleksi"
            input={input}
            output={output}
          />

          <section>
            <h2 className="text-sm font-bold text-slate-900 mb-2">A. Asesmen Diagnostik Awal Projek</h2>
            <div className="border border-slate-200 rounded-md p-4 bg-slate-50/70 space-y-2 text-xs">
              <p className="text-slate-800">
                <span className="font-bold text-slate-900">Tujuan Diagnostik: </span>
                {komponenInti.asesmen.diagnostik.tujuan}
              </p>
              <div>
                <p className="font-bold text-slate-900 mb-1">Instrumen Pertanyaan Pemetaan:</p>
                <ol className="list-decimal pl-5 space-y-1 text-slate-800">
                  {(komponenInti.asesmen.diagnostik.instrumenPertanyaan ?? []).map((q, i) => (
                    <li key={i}>{q}</li>
                  ))}
                </ol>
              </div>
              <p className="text-slate-700">
                <span className="font-bold text-slate-900">Tindak Lanjut Kesiapan Belajar: </span>
                {komponenInti.asesmen.diagnostik.pemetaanKesiapan}
              </p>
            </div>
          </section>

          <section className="space-y-4">
            <h2 className="text-sm font-bold text-slate-900">
              B. Asesmen Formatif (Jurnal Pendidik &amp; Lembar Observasi Proses)
            </h2>
            <div className="overflow-x-auto">
              <table className="doc-table text-xs">
                <thead>
                  <tr>
                    <th className="w-[18%]">Waktu / Tahap</th>
                    <th className="w-[44%]">Aspek Sikap &amp; Keterampilan Diamati</th>
                    <th className="w-[38%]">Catatan Pendidik &amp; Tindak Lanjut</th>
                  </tr>
                </thead>
                <tbody>
                  {(komponenInti.asesmen.formatif.jurnalPendidikTemplate ?? []).map((row, idx) => (
                    <tr key={idx}>
                      <td className="font-semibold text-slate-800">{row.kolomTanggal}</td>
                      <td className="text-slate-800">{row.aspekDiamati}</td>
                      <td className="text-slate-700">{row.catatanTindakLanjut}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="overflow-x-auto">
              <table className="doc-table text-xs">
                <thead>
                  <tr>
                    <th className="w-[6%] text-center">No</th>
                    <th className="w-[46%]">Indikator Observasi Proses Kolaborasi</th>
                    <th className="w-[48%]">Kriteria Ketercapaian Terlihat</th>
                  </tr>
                </thead>
                <tbody>
                  {(komponenInti.asesmen.formatif.lembarObservasiProses ?? []).map((obs, idx) => (
                    <tr key={idx}>
                      <td className="text-center font-mono tabular-nums">{idx + 1}</td>
                      <td className="font-medium text-slate-900">{obs.indikatorProses}</td>
                      <td className="text-slate-700">{obs.kriteriaTercapai}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="print-avoid-break">
            <h2 className="text-sm font-bold text-slate-900 mb-2">
              C. Asesmen Sumatif (Panen Karya) &amp; Rubrik Penilaian 4 Level Capaian
            </h2>
            <p className="text-xs text-slate-800 bg-blue-50/60 border border-slate-200 rounded-md p-3 mb-3">
              <strong className="text-slate-900">Bentuk Aksi Nyata / Panen Karya: </strong>
              {komponenInti.asesmen.sumatif.bentukAksiNyataPanenKarya}
            </p>
            <div className="overflow-x-auto">
              <table className="doc-table text-[11px]">
                <thead>
                  <tr>
                    <th className="w-[20%]">Dimensi / Kriteria</th>
                    <th className="w-[20%] text-center">
                      Mulai Berkembang (MB)
                    </th>
                    <th className="w-[20%] text-center">
                      Sedang Berkembang (SB)
                    </th>
                    <th className="w-[20%] text-center">
                      Berkembang Sesuai Harapan (BSH)
                    </th>
                    <th className="w-[20%] text-center">
                      Sangat Berkembang (SAB)
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {(komponenInti.asesmen.sumatif.rubrikPenilaian ?? []).map((r, idx) => (
                    <tr key={idx}>
                      <td className="font-semibold text-slate-900">{r.kriteriaDimensi}</td>
                      <td className="text-slate-700 bg-red-50/20">{r.mulaiBerkembang}</td>
                      <td className="text-slate-700 bg-amber-50/20">{r.sedangBerkembang}</td>
                      <td className="text-slate-800 bg-blue-50/20">{r.berkembangSesuaiHarapan}</td>
                      <td className="text-slate-800 bg-emerald-50/20">{r.sangatBerkembang}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {input.daftarSiswa && input.daftarSiswa.length > 0 && (
            <section className="print-avoid-break">
              <h2 className="text-sm font-bold text-slate-900 mb-2">
                D. Format Lembar Rekap Penilaian Rapor Projek ({input.daftarSiswa.length} Peserta
                Didik)
              </h2>
              <div className="overflow-x-auto">
                <table className="doc-table text-[11px]">
                  <thead>
                    <tr>
                      <th className="w-[5%] text-center">No</th>
                      <th className="w-[16%]">NISN</th>
                      <th className="w-[34%]">Nama Peserta Didik</th>
                      <th className="w-[15%] text-center">Tahap 1–3</th>
                      <th className="w-[15%] text-center">Panen Karya</th>
                      <th className="w-[15%] text-center">Capaian (MB/SB/BSH/SAB)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {input.daftarSiswa.map((s, idx) => (
                      <tr key={`${s.no}-${s.namaSiswa}-${idx}`}>
                        <td className="text-center font-mono tabular-nums">{s.no}</td>
                        <td className="font-mono text-slate-600">{s.nisn || '-'}</td>
                        <td className="font-medium text-slate-900">{s.namaSiswa}</td>
                        <td className="text-center text-slate-400">......</td>
                        <td className="text-center text-slate-400">......</td>
                        <td className="text-center text-slate-400">......</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          <section className="grid grid-cols-1 sm:grid-cols-2 gap-4 print-avoid-break">
            <div className="border border-slate-200 rounded-md p-4 bg-slate-50/70">
              <h3 className="text-xs font-bold text-slate-900 mb-2">
                Refleksi Peserta Didik
              </h3>
              <ul className="list-disc pl-4 space-y-1.5 text-xs text-slate-800">
                {(komponenInti.refleksi.refleksiPesertaDidik ?? []).map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            </div>
            <div className="border border-slate-200 rounded-md p-4 bg-slate-50/70">
              <h3 className="text-xs font-bold text-slate-900 mb-2">
                Refleksi Pendidik / Tim Fasilitator
              </h3>
              <ul className="list-disc pl-4 space-y-1.5 text-xs text-slate-800">
                {(komponenInti.refleksi.refleksiPendidik ?? []).map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            </div>
          </section>

          <KokurikulerSignature input={input} />
          </div>
        </article>
      )}

      {/* SHEET 4: C. LAMPIRAN PROJEK (LKPD 5 TAHAP, BAHAN BACAAN, GLOSARIUM, PUSTAKA) */}
      {showSheet3 && (
        <article className={sheetClass}>
          <KokurikulerWatermark schoolName={input.satuanPendidikan} />
          <div className="doc-sheet-content space-y-6">
          <KokurikulerDocHeader
            kode="PROJEK 04 / LAMPIRAN & LKPD"
            judul="Lampiran Projek: LKPD 5 Tahap, Bahan Bacaan, Glosarium & Daftar Pustaka"
            input={input}
            output={output}
          />

          <section className="space-y-4">
            <h2 className="text-sm font-bold text-slate-900">
              A. Lembar Kerja Peserta Didik (LKPD) Projek per Tahapan
            </h2>
            {(lampiranProjek.lkpdPerTahap ?? []).map((lkpd, idx) => (
              <div
                key={idx}
                className="print-avoid-break border border-slate-300 rounded-md p-4 space-y-2.5 bg-white"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-200 pb-2">
                  <div>
                    <span className="text-[11px] font-mono font-bold text-blue-900 uppercase">
                      {lkpd.tahapTerkait}
                    </span>
                    <h3 className="text-sm font-bold text-slate-900">{lkpd.judulLKPD}</h3>
                  </div>
                  <span className="text-[11px] font-medium text-slate-600">
                    Output: {lkpd.produkOutputTahap}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div>
                    <p className="font-bold text-slate-800 mb-1">Petunjuk Kerja Kelompok:</p>
                    <ul className="list-disc pl-4 space-y-1 text-slate-700">
                      {(lkpd.petunjukKerja ?? []).map((p, i) => (
                        <li key={i}>{p}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <p className="font-bold text-slate-800 mb-1">Tugas &amp; Pertanyaan Panduan:</p>
                    <ol className="list-decimal pl-4 space-y-1 text-slate-800">
                      {(lkpd.tugasPertanyaanPanduan ?? []).map((t, i) => (
                        <li key={i}>{t}</li>
                      ))}
                    </ol>
                  </div>
                </div>
              </div>
            ))}
          </section>

          <section className="print-avoid-break">
            <h2 className="text-sm font-bold text-slate-900 mb-2">
              B. Bahan Bacaan &amp; Referensi Pendukung Projek
            </h2>
            <div className="space-y-2.5">
              {(lampiranProjek.bahanBacaanPendukung ?? []).map((bacaan, idx) => (
                <div
                  key={idx}
                  className="border border-slate-200 bg-slate-50/70 rounded-md p-3.5 text-xs"
                >
                  <p className="font-bold text-slate-900 mb-1">{bacaan.judul}</p>
                  <p className="text-slate-700 leading-relaxed">{bacaan.ringkasan}</p>
                </div>
              ))}
            </div>
          </section>

          <section className="grid grid-cols-1 sm:grid-cols-2 gap-4 print-avoid-break">
            <div>
              <h2 className="text-sm font-bold text-slate-900 mb-2">C. Glosarium</h2>
              <table className="doc-table text-xs">
                <thead>
                  <tr>
                    <th className="w-[36%]">Istilah</th>
                    <th className="w-[64%]">Definisi Operasional</th>
                  </tr>
                </thead>
                <tbody>
                  {(lampiranProjek.glosarium ?? []).map((g, idx) => (
                    <tr key={idx}>
                      <td className="font-semibold text-slate-900">{g.istilah}</td>
                      <td className="text-slate-700">{g.definisi}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div>
              <h2 className="text-sm font-bold text-slate-900 mb-2">D. Daftar Pustaka</h2>
              <div className="border border-slate-200 bg-slate-50/60 rounded-md p-3.5">
                <ol className="list-decimal pl-4 space-y-1.5 text-xs text-slate-800">
                  {(lampiranProjek.daftarPustaka ?? []).map((refItem, idx) => (
                    <li key={idx} className="leading-relaxed">
                      {refItem}
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          </section>

          <KokurikulerSignature input={input} />
          </div>
        </article>
      )}
    </div>
  );
};
