import React, { useMemo } from 'react';
import type { Stage1Output, Stage3Output, TeacherInput } from '../../types/perangkatAjar.ts';
import { buildJurnalMengajarFromPromes } from '../../utils/curriculum.ts';
import { DocumentHeader } from '../DocumentHeader.tsx';
import { SignatureBlock } from '../SignatureBlock.tsx';

interface Tab11Props {
  input: TeacherInput;
  stage1: Stage1Output;
  stage3: Stage3Output;
}

export const Tab11JurnalMengajar: React.FC<Tab11Props> = ({ input, stage1, stage3 }) => {
  const jurnalRows = useMemo(() => {
    const saved = stage3.administrasiPelengkap?.jurnalMengajarList;
    if (saved && saved.length > 0) return saved;
    return buildJurnalMengajarFromPromes(stage1, input.semester);
  }, [stage3.administrasiPelengkap?.jurnalMengajarList, stage1, input.semester]);

  const totalPertemuan = jurnalRows.length;
  const jumlahTPUnik = useMemo(() => {
    const codes = new Set(jurnalRows.map((r) => r.kodeTPLingkupMateri));
    return codes.size;
  }, [jurnalRows]);

  return (
    <article className="a4-sheet space-y-6">
      <DocumentHeader
        kodeDokumen="DOKUMEN 11 / JURNAL MENGAJAR"
        judulDokumen={`Jurnal Mengajar & Agenda Harian Guru — Semester ${input.semester}`}
        input={input}
      />

      <section className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
        <div className="border border-slate-200 bg-slate-50/70 rounded-md p-3">
          <p className="text-slate-500 font-medium">Total Realisasi Tatap Muka</p>
          <p className="text-base font-bold font-mono text-slate-900 tabular-nums mt-0.5">
            {totalPertemuan} Pertemuan
          </p>
        </div>
        <div className="border border-slate-200 bg-slate-50/70 rounded-md p-3">
          <p className="text-slate-500 font-medium">Cakupan TP / Lingkup Materi</p>
          <p className="text-base font-bold font-mono text-blue-900 tabular-nums mt-0.5">
            {jumlahTPUnik} Unit Materi
          </p>
        </div>
        <div className="border border-slate-200 bg-slate-50/70 rounded-md p-3">
          <p className="text-slate-500 font-medium">Alokasi Semester Aktif</p>
          <p className="text-base font-bold font-mono text-slate-900 tabular-nums mt-0.5">
            {input.totalJP} JP ({input.menitPerJP} mnt/JP)
          </p>
        </div>
      </section>

      <section>
        <h2 className="text-sm font-bold text-slate-900 mb-2">
          A. Buku Agenda &amp; Realisasi Pembelajaran Tatap Muka (Terhubung dengan Promes)
        </h2>
        <div className="overflow-x-auto">
          <table className="doc-table text-[11px]">
            <thead>
              <tr>
                <th className="w-[4%] text-center">No</th>
                <th className="w-[12%]">Hari / Tanggal</th>
                <th className="w-[7%] text-center">Jam Ke-</th>
                <th className="w-[7%] text-center">Pert. Ke-</th>
                <th className="w-[18%]">Kode TP / Lingkup Materi</th>
                <th className="w-[24%]">Ringkasan Kegiatan Pembelajaran</th>
                <th className="w-[12%] text-center">Absensi Siswa (H/S/I/A)</th>
                <th className="w-[16%]">Catatan Kejadian / Refleksi Kelas</th>
              </tr>
            </thead>
            <tbody>
              {jurnalRows.map((row, idx) => (
                <tr key={`${row.no}-${row.pertemuanKe}-${idx}`}>
                  <td className="text-center font-mono tabular-nums">{row.no}</td>
                  <td className="text-slate-800">{row.hariTanggal}</td>
                  <td className="text-center font-mono tabular-nums">{row.jamKe}</td>
                  <td className="text-center font-mono font-semibold text-blue-900 tabular-nums">
                    {row.pertemuanKe}
                  </td>
                  <td className="font-semibold text-slate-900">{row.kodeTPLingkupMateri}</td>
                  <td className="text-slate-800">{row.ringkasanKegiatan}</td>
                  <td className="text-center font-mono text-[10px] text-slate-600">
                    {row.absensiRingkas}
                  </td>
                  <td className="text-slate-700">{row.catatanRefleksiKelas}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-[11px] text-slate-500 mt-2">
          * Kolom Hari/Tanggal dan Absensi Siswa (H/S/I/A) dapat dilengkapi sesuai kalender harian
          kehadiran kelas di satuan pendidikan.
        </p>
      </section>

      <SignatureBlock input={input} />
    </article>
  );
};
