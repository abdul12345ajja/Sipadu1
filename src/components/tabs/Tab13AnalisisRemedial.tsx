import React, { useMemo } from 'react';
import type {
  RemedialPengayaanRow,
  Stage1Output,
  Stage3Output,
  TeacherInput,
} from '../../types/perangkatAjar.ts';
import { buildAnalisisButirFromSiswaAndKKTP } from '../../utils/curriculum.ts';
import { DocumentHeader } from '../DocumentHeader.tsx';
import { SignatureBlock } from '../SignatureBlock.tsx';

interface Tab13Props {
  input: TeacherInput;
  stage1: Stage1Output;
  stage3: Stage3Output;
}

export const Tab13AnalisisRemedial: React.FC<Tab13Props> = ({ input, stage1, stage3 }) => {
  const batasKKTP = stage3.administrasiPelengkap?.analisisEvaluasi?.batasKKTPPersen ?? 76;

  const analisisCalc = useMemo(
    () =>
      buildAnalisisButirFromSiswaAndKKTP(
        input.daftarSiswa,
        stage3.penilaianRapor?.contohRekapSiswa ?? [],
        10,
        batasKKTP
      ),
    [input.daftarSiswa, stage3.penilaianRapor?.contohRekapSiswa, batasKKTP]
  );

  const remedialRows: RemedialPengayaanRow[] = useMemo(() => {
    const saved = stage3.administrasiPelengkap?.programRemedialPengayaan;
    if (saved && saved.length > 0) return saved;
    const firstTp = stage1.atp?.[0]?.kodeTP || 'TP.1';
    const secondTp = stage1.atp?.[1]?.kodeTP || firstTp;
    return [
      {
        no: 1,
        kodeTP: firstTp,
        jenisProgram: 'Remedial',
        sasaranSiswa: 'Peserta didik dengan capaian < 76%',
        bentukPelaksanaan:
          'Pembelajaran ulang konsep inti secara terbimbing dan latihan soal bertahap.',
        jadwalKeterangan: 'Dilaksanakan di luar jam reguler / pekan pasca-STS',
        hasilTarget: 'Mencapai ketuntasan minimal KKTP 76%.',
      },
      {
        no: 2,
        kodeTP: secondTp,
        jenisProgram: 'Pengayaan',
        sasaranSiswa: 'Peserta didik dengan capaian >= 89%',
        bentukPelaksanaan:
          'Proyek mini investigasi kontekstual & tantangan soal HOTS tingkat lanjut.',
        jadwalKeterangan: 'Pendampingan mandiri terstruktur',
        hasilTarget: 'Kedalaman penalaran kritis & produk karya.',
      },
    ];
  }, [stage3.administrasiPelengkap?.programRemedialPengayaan, stage1.atp]);

  const butirPerluPerbaikan =
    stage3.administrasiPelengkap?.analisisEvaluasi?.butirPerluPerbaikan ||
    'Butir soal berkategori penalaran tingkat tinggi (HOTS / C4–C6) perlu penguatan strategi pemecahan masalah berbasis konteks.';

  const hasCustomRoster = Boolean(input.daftarSiswa && input.daftarSiswa.length > 0);
  const soalColumns = Array.from({ length: 10 }, (_, i) => i + 1);
  const remedialOnly = remedialRows.filter((r) => r.jenisProgram === 'Remedial');
  const pengayaanOnly = remedialRows.filter((r) => r.jenisProgram === 'Pengayaan');

  return (
    <article className="a4-sheet space-y-7">
      <DocumentHeader
        kodeDokumen="DOKUMEN 13 / ANALISIS & TINDAK LANJUT"
        judulDokumen={`Analisis Evaluasi Hasil Belajar, Program Remedial & Pengayaan (${input.mataPelajaran})`}
        input={input}
      />

      {/* Ringkasan Daya Serap */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
        <div className="border border-slate-200 bg-slate-50/70 rounded-md p-3">
          <p className="text-slate-500 font-medium">Ketuntasan Klasikal (KKTP ≥ {batasKKTP}%)</p>
          <p className="text-base font-bold font-mono text-blue-900 tabular-nums mt-0.5">
            {analisisCalc.ketuntasanKlasikalPersen}%
          </p>
        </div>
        <div className="border border-slate-200 bg-slate-50/70 rounded-md p-3">
          <p className="text-slate-500 font-medium">Daya Serap Rata-Rata Kelas</p>
          <p className="text-base font-bold font-mono text-slate-900 tabular-nums mt-0.5">
            {analisisCalc.dayaSerapRataRataPersen}%
          </p>
        </div>
        <div className="border border-slate-200 bg-slate-50/70 rounded-md p-3">
          <p className="text-slate-500 font-medium">Jumlah Peserta Didik Dianalisis</p>
          <p className="text-base font-bold font-mono text-slate-900 tabular-nums mt-0.5">
            {analisisCalc.rekapSiswa.length} Siswa
          </p>
        </div>
      </section>

      {/* Bagian A: Analisis Butir Soal & Daya Serap */}
      <section>
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-2">
          <h2 className="text-sm font-bold text-slate-900">
            A. Format Analisis Butir Soal &amp; Daya Serap Peserta Didik (Skor Maksimal 100)
          </h2>
          {hasCustomRoster && (
            <span className="text-[11px] font-medium text-blue-900">
              Disinkronkan dari Daftar Siswa ({analisisCalc.rekapSiswa.length} siswa)
            </span>
          )}
        </div>
        <div className="overflow-x-auto">
          <table className="doc-table text-[10px]">
            <thead>
              <tr>
                <th rowSpan={2} className="w-[4%] text-center align-middle px-1">
                  No
                </th>
                <th rowSpan={2} className="w-[22%] align-middle px-2">
                  Nama Peserta Didik
                </th>
                <th colSpan={10} className="text-center px-1">
                  Skor Butir Soal Evaluasi (Bobot Maks. 10 / Butir)
                </th>
                <th rowSpan={2} className="w-[8%] text-center align-middle px-1">
                  Skor
                </th>
                <th rowSpan={2} className="w-[8%] text-center align-middle px-1">
                  % Capai
                </th>
                <th rowSpan={2} className="w-[14%] text-center align-middle px-1.5">
                  Status Ketuntasan
                </th>
              </tr>
              <tr>
                {soalColumns.map((q) => (
                  <th key={q} className="text-center font-mono px-0.5">
                    S{q}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {analisisCalc.rekapSiswa.map((row, idx) => {
                const isTuntas = row.statusKetuntasan === 'Tuntas';
                return (
                  <tr key={`${row.no}-${row.namaSiswa}-${idx}`}>
                    <td className="text-center font-mono tabular-nums px-1">{row.no}</td>
                    <td className="font-medium text-slate-900 px-2">{row.namaSiswa}</td>
                    {row.skorPerSoal.map((val, qIdx) => (
                      <td
                        key={qIdx}
                        className={`text-center font-mono tabular-nums px-0.5 ${
                          val < 6 ? 'text-amber-800 bg-amber-50/40 font-semibold' : 'text-slate-700'
                        }`}
                      >
                        {val}
                      </td>
                    ))}
                    <td className="text-center font-mono font-semibold tabular-nums px-1">
                      {row.skorPerolehan}
                    </td>
                    <td className="text-center font-mono font-bold tabular-nums text-blue-900 px-1">
                      {row.persentaseTercapai}%
                    </td>
                    <td
                      className={`text-center font-semibold px-1.5 ${
                        isTuntas ? 'text-emerald-800 bg-emerald-50/40' : 'text-amber-800 bg-amber-50/40'
                      }`}
                    >
                      {row.statusKetuntasan}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="mt-2.5 border border-slate-200 bg-slate-50 rounded-md p-3 text-xs text-slate-800">
          <span className="font-bold text-slate-900">Catatan Evaluasi Butir Soal: </span>
          {butirPerluPerbaikan}
        </div>
      </section>

      {/* Bagian B: Program Remedial & Pengayaan */}
      <section className="space-y-4 print-avoid-break">
        <div>
          <h2 className="text-sm font-bold text-slate-900 mb-2">
            B. Program Pelaksanaan Remedial &amp; Pengayaan
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3 text-xs">
            <div className="border border-slate-200 rounded-md p-3 bg-amber-50/30">
              <p className="font-bold text-slate-900 mb-1">
                Strategi Program Remedial ({remedialOnly.length} Rencana)
              </p>
              <p className="text-slate-700 leading-relaxed">
                Dilaksanakan bagi peserta didik yang belum tuntas KKTP (&lt; {batasKKTP}%) melalui
                pembelajaran ulang terbimbing, bimbingan perorangan, atau tutor sebaya hingga tuntas.
              </p>
            </div>
            <div className="border border-slate-200 rounded-md p-3 bg-emerald-50/30">
              <p className="font-bold text-slate-900 mb-1">
                Strategi Program Pengayaan ({pengayaanOnly.length} Rencana)
              </p>
              <p className="text-slate-700 leading-relaxed">
                Dilaksanakan bagi peserta didik melampaui ketuntasan (≥ 89%) melalui proyek mandiri,
                eksplorasi literatur terapan, atau tantangan soal HOTS.
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="doc-table text-[11px]">
              <thead>
                <tr>
                  <th className="w-[4%] text-center">No</th>
                  <th className="w-[10%]">Kode TP</th>
                  <th className="w-[12%]">Program</th>
                  <th className="w-[18%]">Sasaran Siswa</th>
                  <th className="w-[26%]">Bentuk Pelaksanaan</th>
                  <th className="w-[15%]">Jadwal / Ket.</th>
                  <th className="w-[15%]">Target Hasil</th>
                </tr>
              </thead>
              <tbody>
                {remedialRows.map((row, idx) => {
                  const isRemedial = row.jenisProgram === 'Remedial';
                  return (
                    <tr key={`${row.no}-${row.kodeTP}-${idx}`}>
                      <td className="text-center font-mono tabular-nums">{row.no}</td>
                      <td className="font-mono font-semibold text-blue-900 tabular-nums">
                        {row.kodeTP}
                      </td>
                      <td
                        className={`font-semibold ${
                          isRemedial ? 'text-amber-800' : 'text-emerald-800'
                        }`}
                      >
                        {row.jenisProgram}
                      </td>
                      <td className="text-slate-800">{row.sasaranSiswa}</td>
                      <td className="text-slate-800">{row.bentukPelaksanaan}</td>
                      <td className="text-slate-700">{row.jadwalKeterangan}</td>
                      <td className="text-slate-700">{row.hasilTarget}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <SignatureBlock input={input} />
    </article>
  );
};
