import React, { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import type { Stage3Output, TeacherInput } from '../../types/perangkatAjar.ts';
import { DocumentHeader } from '../DocumentHeader.tsx';
import { SignatureBlock } from '../SignatureBlock.tsx';

interface Tab7Props {
  input: TeacherInput;
  stage3: Stage3Output;
}

export const Tab7BankSoal: React.FC<Tab7Props> = ({ input, stage3 }) => {
  const { bankSoal } = stage3;
  const [showKunci, setShowKunci] = useState(true);
  const soalIsian = bankSoal.soalIsianSingkat ?? [];
  const totalButir =
    bankSoal.soalPilihanGanda.length + soalIsian.length + bankSoal.soalUraian.length;

  return (
    <article className="a4-sheet space-y-7">
      <DocumentHeader
        kodeDokumen="DOKUMEN 07 / BANK SOAL & STS"
        judulDokumen={bankSoal.judulEvaluasi}
        input={input}
      />

      <div className="no-print flex flex-wrap items-center justify-between gap-3 bg-slate-50 border border-slate-200 rounded-md px-4 py-2.5">
        <p className="text-xs text-slate-600">
          Paket lengkap{' '}
          <strong className="text-slate-900">{totalButir} butir soal</strong> (
          {bankSoal.soalPilihanGanda.length} PG + {soalIsian.length} Isian Singkat +{' '}
          {bankSoal.soalUraian.length} Uraian HOTS). Atur kunci sebelum mencetak untuk siswa.
        </p>
        <button
          type="button"
          onClick={() => setShowKunci((prev) => !prev)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md border border-slate-300 bg-white hover:bg-slate-100 text-slate-800 transition-colors whitespace-nowrap shrink-0"
        >
          {showKunci ? (
            <>
              <EyeOff className="w-3.5 h-3.5" />
              <span>Sembunyikan Kunci</span>
            </>
          ) : (
            <>
              <Eye className="w-3.5 h-3.5" />
              <span>Tampilkan Kunci</span>
            </>
          )}
        </button>
      </div>

      {/* Kisi-Kisi */}
      <section>
        <h2 className="text-sm font-bold text-slate-900 mb-2">
          A. Kisi-Kisi Penulisan Soal Evaluasi &amp; Sumatif Tengah Semester ({bankSoal.kisiKisi.length}{' '}
          Butir)
        </h2>
        <div className="overflow-x-auto">
          <table className="doc-table">
            <thead>
              <tr>
                <th className="w-[5%] text-center">No</th>
                <th className="w-[11%]">Kode TP</th>
                <th className="w-[18%]">Materi Pokok</th>
                <th className="w-[34%]">Indikator Soal</th>
                <th className="w-[14%]">Level Kognitif</th>
                <th className="w-[11%]">Bentuk</th>
                <th className="w-[7%] text-center">No Soal</th>
              </tr>
            </thead>
            <tbody>
              {(bankSoal.kisiKisi ?? []).map((row, idx) => (
                <tr key={`${row.no}-${row.noSoal}-${idx}`}>
                  <td className="text-center font-mono tabular-nums">{row.no}</td>
                  <td className="font-mono font-semibold text-blue-900 tabular-nums">
                    {row.kodeTP}
                  </td>
                  <td>{row.materi}</td>
                  <td>{row.indikatorSoal}</td>
                  <td className="font-mono text-xs">{row.levelKognitif}</td>
                  <td>{row.bentukSoal}</td>
                  <td className="text-center font-mono tabular-nums">{row.noSoal}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Bagian I: 20 Soal Pilihan Ganda */}
      <section className="space-y-4">
        <div className="border-b border-slate-200 pb-2">
          <h2 className="text-sm font-bold text-slate-900">
            B. Bagian I: Naskah Soal Pilihan Ganda ({bankSoal.soalPilihanGanda.length} Butir)
          </h2>
          <p className="text-xs text-slate-600 mt-0.5">{bankSoal.petunjukUmum}</p>
        </div>

        <ol className="space-y-4 text-sm text-slate-900">
          {(bankSoal.soalPilihanGanda ?? []).map((soal, idx) => (
            <li key={`pg-${soal.no}-${idx}`} className="print-avoid-break space-y-1.5">
              <div className="flex items-start gap-2">
                <span className="font-mono font-bold tabular-nums shrink-0">{soal.no}.</span>
                <div className="flex-1">
                  <p className="leading-relaxed">
                    {soal.pertanyaan}{' '}
                    <span className="text-[11px] font-mono text-slate-500">
                      [{soal.kodeTP} · {soal.levelKognitif}]
                    </span>
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1 mt-2 text-xs text-slate-800">
                    <p>A. {soal.opsiA}</p>
                    <p>B. {soal.opsiB}</p>
                    <p>C. {soal.opsiC}</p>
                    <p>D. {soal.opsiD}</p>
                    {soal.opsiE && <p>E. {soal.opsiE}</p>}
                  </div>
                  {showKunci && (
                    <div className="mt-2 bg-slate-50 border border-slate-200 rounded px-3 py-1.5 text-xs text-slate-700">
                      <span className="font-bold text-emerald-800">
                        Kunci: {soal.kunciJawaban}
                      </span>{' '}
                      · {soal.pembahasan}
                    </div>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* Bagian II: 10 Soal Isian Singkat */}
      {soalIsian.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-sm font-bold text-slate-900 border-b border-slate-200 pb-2">
            C. Bagian II: Naskah Soal Isian Singkat ({soalIsian.length} Butir)
          </h2>

          <ol className="space-y-3.5 text-sm text-slate-900">
            {soalIsian.map((soal, idx) => (
              <li key={`isian-${soal.no}-${idx}`} className="print-avoid-break flex items-start gap-2">
                <span className="font-mono font-bold tabular-nums shrink-0">{soal.no}.</span>
                <div className="flex-1 space-y-1.5">
                  <p className="leading-relaxed">
                    {soal.pertanyaan}{' '}
                    <span className="text-[11px] font-mono text-slate-500">
                      [{soal.kodeTP} · {soal.levelKognitif} · Skor Maks: {soal.skorMaksimal}]
                    </span>
                  </p>
                  {showKunci ? (
                    <div className="bg-slate-50 border border-slate-200 rounded p-2.5 text-xs text-slate-700 space-y-0.5">
                      <p>
                        <span className="font-bold text-emerald-800">Kunci Jawaban:</span>{' '}
                        {soal.kunciJawaban}
                      </p>
                      <p>
                        <span className="font-bold text-slate-900">Pedoman Penskoran:</span>{' '}
                        {soal.pedomanPenskoran}
                      </p>
                    </div>
                  ) : (
                    <div className="border-b border-dashed border-slate-400 h-6 max-w-md" />
                  )}
                </div>
              </li>
            ))}
          </ol>
        </section>
      )}

      {/* Bagian III: 5 Soal Uraian HOTS */}
      <section className="space-y-4">
        <h2 className="text-sm font-bold text-slate-900 border-b border-slate-200 pb-2">
          D. Bagian III: Naskah Soal Uraian HOTS ({bankSoal.soalUraian.length} Butir)
        </h2>

        <ol className="space-y-4 text-sm text-slate-900">
          {(bankSoal.soalUraian ?? []).map((soal, idx) => (
            <li key={`uraian-${soal.no}-${idx}`} className="print-avoid-break flex items-start gap-2">
              <span className="font-mono font-bold tabular-nums shrink-0">{soal.no}.</span>
              <div className="flex-1 space-y-1.5">
                <p className="leading-relaxed">
                  {soal.pertanyaan}{' '}
                  <span className="text-[11px] font-mono text-slate-500">
                    [{soal.kodeTP} · {soal.levelKognitif} · Skor Maks: {soal.skorMaksimal}]
                  </span>
                </p>
                {showKunci && (
                  <div className="bg-slate-50 border border-slate-200 rounded p-3 text-xs text-slate-700 space-y-1">
                    <p>
                      <span className="font-bold text-slate-900">Kunci Jawaban:</span>{' '}
                      {soal.kunciJawabanRingkas}
                    </p>
                    <p>
                      <span className="font-bold text-slate-900">Pedoman Penskoran:</span>{' '}
                      {soal.pedomanPenskoran}
                    </p>
                  </div>
                )}
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* Ringkasan Kunci Jawaban & Pedoman Penskoran 35 Soal */}
      {showKunci && (
        <section className="print-avoid-break space-y-4 border-t-2 border-slate-800 pt-5">
          <h2 className="text-sm font-bold text-slate-900">
            E. Rekap Kunci Jawaban Lengkap &amp; Pedoman Penskoran ({totalButir} Butir Soal)
          </h2>

          <div className="overflow-x-auto">
            <table className="doc-table text-xs">
              <thead>
                <tr>
                  <th className="w-[18%]">Bagian</th>
                  <th>Ringkasan Kunci Jawaban</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="font-semibold text-slate-900">
                    Bagian I: Pilihan Ganda ({bankSoal.soalPilihanGanda.length})
                  </td>
                  <td className="font-mono leading-relaxed">
                    {bankSoal.soalPilihanGanda.map((s) => `${s.no}.${s.kunciJawaban}`).join('   ')}
                  </td>
                </tr>
                {soalIsian.length > 0 && (
                  <tr>
                    <td className="font-semibold text-slate-900">
                      Bagian II: Isian Singkat ({soalIsian.length})
                    </td>
                    <td className="space-y-0.5">
                      {soalIsian.map((s, idx) => (
                        <div key={`recap-isian-${s.no}-${idx}`}>
                          <span className="font-mono font-semibold">{s.no}.</span> {s.kunciJawaban}{' '}
                          <span className="text-slate-500">(Skor: {s.skorMaksimal})</span>
                        </div>
                      ))}
                    </td>
                  </tr>
                )}
                <tr>
                  <td className="font-semibold text-slate-900">
                    Bagian III: Uraian HOTS ({bankSoal.soalUraian.length})
                  </td>
                  <td className="space-y-1">
                    {(bankSoal.soalUraian ?? []).map((s, idx) => (
                      <div key={`recap-uraian-${s.no}-${idx}`}>
                        <span className="font-mono font-semibold">{s.no}.</span>{' '}
                        {s.kunciJawabanRingkas}{' '}
                        <span className="text-slate-500">(Skor Maks: {s.skorMaksimal})</span>
                      </div>
                    ))}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="border border-slate-200 bg-slate-50 rounded-md p-4 text-xs">
            <p className="font-bold text-slate-900 mb-1">Rumus Nilai Akhir</p>
            <p className="text-slate-700">
              Bobot Pilihan Ganda:{' '}
              <strong className="font-mono">{bankSoal.pedomanPenskoranAkhir.bobotPG}%</strong>
              {typeof bankSoal.pedomanPenskoranAkhir.bobotIsianSingkat === 'number' && (
                <>
                  {' '}
                  · Bobot Isian Singkat:{' '}
                  <strong className="font-mono">
                    {bankSoal.pedomanPenskoranAkhir.bobotIsianSingkat}%
                  </strong>
                </>
              )}{' '}
              · Bobot Uraian:{' '}
              <strong className="font-mono">{bankSoal.pedomanPenskoranAkhir.bobotUraian}%</strong>
            </p>
            <p className="text-slate-800 font-mono mt-1">
              {bankSoal.pedomanPenskoranAkhir.rumusNilaiAkhir}
            </p>
          </div>
        </section>
      )}

      <SignatureBlock input={input} />
    </article>
  );
};
