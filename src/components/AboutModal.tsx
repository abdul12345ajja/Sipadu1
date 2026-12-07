import React from 'react';
import { ArrowLeft, Award, ShieldCheck, X } from 'lucide-react';
import { APP_COPYRIGHT_FULL, APP_DEVELOPER_NAME, APP_OFFICIAL_NAME } from '../utils/schoolGovernance.ts';

interface AboutModalProps {
  open: boolean;
  onClose: () => void;
}

export const AboutModal: React.FC<AboutModalProps> = ({ open, onClose }) => {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="about-modal-title"
      className="no-print fixed inset-0 z-[80] flex items-center justify-center bg-[#0B192C]/65 p-4"
    >
      <div className="w-full max-w-lg rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden">
        <div className="sticky top-0 z-10 px-5 py-4 bg-[#0B192C] text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-white bg-white/10 hover:bg-white/20 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
              <span>Kembali</span>
            </button>
            <div className="flex items-center gap-2 min-w-0">
              <Award className="w-4 h-4 text-[#D4AF37] shrink-0" />
              <h2 id="about-modal-title" className="text-sm font-bold truncate">
                Tentang Pengembang &amp; Hak Cipta SIPADU
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup jendela tentang pengembang"
            className="p-1.5 rounded-md text-slate-300 hover:bg-white/10 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 text-sm text-slate-700 leading-relaxed">
          <div className="border border-slate-200 bg-slate-50 rounded-lg p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
              Pengembang &amp; Pemegang Hak Cipta Resmi
            </p>
            <p className="text-lg font-bold text-[#0F294A] font-serif">{APP_DEVELOPER_NAME}</p>
            <p className="text-xs text-slate-600 mt-1">
              Inovator Pendidikan · Penyusun Sistem {APP_OFFICIAL_NAME}
            </p>
          </div>

          <p className="text-xs sm:text-sm text-slate-700">
            Aplikasi <strong>{APP_OFFICIAL_NAME}</strong> dirancang untuk membantu satuan pendidikan
            Kemendikdasmen (PAUD, SD, SMP, SMA, SMK) maupun Madrasah Kementerian Agama RI (MI, MTs,
            MA) menyusun 9 dokumen manajerial Kepala Sekolah/Madrasah (termasuk Dokumen 1 KSP/KOM 7
            Bab + 6 Lampiran) serta 13 perangkat ajar Guru sesuai Keputusan Kepala BSKAP Nomor
            046/H/KR/2025, Permendikbudristek 12/2024, dan KMA 450/2024 &amp; 1503/2025.
          </p>

          <div className="border border-amber-200 bg-amber-50/70 rounded-lg p-3.5 text-xs text-slate-700 flex items-start gap-2.5">
            <ShieldCheck className="w-4 h-4 text-[#0F294A] shrink-0 mt-0.5" />
            <p>
              <strong>Perlindungan Hak Cipta Permanen:</strong> {APP_COPYRIGHT_FULL}. Dilarang
              mengubah kepemilikan aplikasi, mengkloning antarmuka, atau mendistribusikan ulang kode
              sumber dan template tanpa izin tertulis dari pengembang.
            </p>
          </div>
        </div>

        <div className="px-5 py-3 border-t border-slate-200 bg-slate-50 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-white bg-[#0F294A] hover:bg-[#173B69] rounded-lg transition-colors"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
};
