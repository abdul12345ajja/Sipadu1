import React from 'react';
import type { TeacherInput } from '../types/perangkatAjar.ts';
import {
  formatKepalaSekolahDisplay,
  formatNipLine,
  formatTempatTanggal,
} from '../utils/curriculum.ts';

interface SignatureBlockProps {
  input: TeacherInput;
}

export const SignatureBlock: React.FC<SignatureBlockProps> = ({ input }) => {
  return (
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
        <p className="font-semibold mb-14">Guru Mata Pelajaran</p>
        <p className="font-bold underline">{input.namaGuru}</p>
        <p className="font-mono text-[11px] text-slate-700 mt-0.5">
          {formatNipLine(input.nipGuru)}
        </p>
      </div>
    </footer>
  );
};
