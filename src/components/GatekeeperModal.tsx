import React, { useState } from 'react';
import { ShieldCheck, UserCheck } from 'lucide-react';
import { EXPECTED_AUTHOR_NAME, validateGatekeeperInput } from '../utils/security.ts';

interface GatekeeperModalProps {
  open: boolean;
  isSubmitting: boolean;
  onSubmit: (form: { namaLengkap: string; asalSekolah: string; kontak: string }) => void;
}

export const GatekeeperModal: React.FC<GatekeeperModalProps> = ({
  open,
  isSubmitting,
  onSubmit,
}) => {
  const [namaLengkap, setNamaLengkap] = useState('');
  const [asalSekolah, setAsalSekolah] = useState('');
  const [kontak, setKontak] = useState('');
  const [errors, setErrors] = useState<{
    namaLengkap?: string;
    asalSekolah?: string;
    kontak?: string;
  }>({});

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const check = validateGatekeeperInput({ namaLengkap, asalSekolah, kontak });
    if (!check.valid) {
      setErrors(check.errors);
      return;
    }
    setErrors({});
    onSubmit({
      namaLengkap: namaLengkap.trim(),
      asalSekolah: asalSekolah.trim(),
      kontak: kontak.trim(),
    });
  };

  const inputClass =
    'w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="gatekeeper-title"
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4"
    >
      <div className="w-full max-w-md rounded-lg bg-white border border-slate-200 shadow-xl overflow-hidden">
        <div className="px-6 py-5 border-b border-slate-200 bg-slate-50">
          <div className="flex items-center gap-2 text-blue-900 mb-1">
            <UserCheck className="w-4 h-4 shrink-0" />
            <span className="text-xs font-bold uppercase tracking-wider">
              Registrasi Pengguna Baru
            </span>
          </div>
          <h2 id="gatekeeper-title" className="text-lg font-bold text-slate-900">
            Selamat Datang di SIPADU
          </h2>
          <p className="text-xs text-slate-600 mt-1">
            Silakan isi identitas singkat Anda satu kali untuk mengakses seluruh fitur penyusunan 9
            dokumen Kurikulum Merdeka.
          </p>
        </div>

        <form onSubmit={handleSubmit} noValidate className="p-6 space-y-4">
          <div>
            <label htmlFor="gk-nama" className="block text-xs font-semibold text-slate-700 mb-1">
              Nama Lengkap & Gelar <span className="text-red-600">*</span>
            </label>
            <input
              id="gk-nama"
              type="text"
              value={namaLengkap}
              onChange={(e) => setNamaLengkap(e.target.value)}
              placeholder="Contoh: Dra. Siti Aminah, M.Pd."
              className={inputClass}
              disabled={isSubmitting}
            />
            {errors.namaLengkap && (
              <p role="alert" className="mt-1 text-xs text-red-600">
                {errors.namaLengkap}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="gk-sekolah" className="block text-xs font-semibold text-slate-700 mb-1">
              Asal Sekolah / Instansi <span className="text-red-600">*</span>
            </label>
            <input
              id="gk-sekolah"
              type="text"
              value={asalSekolah}
              onChange={(e) => setAsalSekolah(e.target.value)}
              placeholder="Contoh: SMA Negeri 4 Nusantara"
              className={inputClass}
              disabled={isSubmitting}
            />
            {errors.asalSekolah && (
              <p role="alert" className="mt-1 text-xs text-red-600">
                {errors.asalSekolah}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="gk-kontak" className="block text-xs font-semibold text-slate-700 mb-1">
              Nomor WhatsApp / Email <span className="text-red-600">*</span>
            </label>
            <input
              id="gk-kontak"
              type="text"
              value={kontak}
              onChange={(e) => setKontak(e.target.value)}
              placeholder="Contoh: 081234567890 atau guru@sekolah.sch.id"
              className={inputClass}
              disabled={isSubmitting}
            />
            {errors.kontak && (
              <p role="alert" className="mt-1 text-xs text-red-600">
                {errors.kontak}
              </p>
            )}
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-blue-800 hover:bg-blue-900 rounded-md transition-colors disabled:opacity-60"
            >
              {isSubmitting ? 'Menyimpan Identitas...' : 'Masuk ke Aplikasi'}
            </button>
          </div>

          <div className="flex items-center justify-center gap-1.5 pt-2 text-[11px] text-slate-500 border-t border-slate-100">
            <ShieldCheck className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span>Dikembangkan oleh {EXPECTED_AUTHOR_NAME}</span>
          </div>
        </form>
      </div>
    </div>
  );
};
