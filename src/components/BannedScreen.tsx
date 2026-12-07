import React from 'react';
import { ShieldAlert } from 'lucide-react';
import { EXPECTED_AUTHOR_NAME } from '../utils/security.ts';

interface BannedScreenProps {
  deviceId: string;
  banReason?: string;
  onAuthorSecretClick: () => void;
}

export const BannedScreen: React.FC<BannedScreenProps> = ({
  deviceId,
  banReason,
  onAuthorSecretClick,
}) => {
  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="ban-title"
      className="fixed inset-0 z-[100] bg-red-950 text-white flex items-center justify-center p-6 select-none"
    >
      <div className="max-w-xl w-full rounded-lg border border-red-700 bg-red-900/90 p-6 sm:p-8 text-center space-y-5 shadow-2xl">
        <div className="mx-auto w-14 h-14 rounded-full bg-red-800 border border-red-600 flex items-center justify-center">
          <ShieldAlert className="w-8 h-8 text-red-100" />
        </div>

        <div className="space-y-2">
          <h1 id="ban-title" className="text-xl sm:text-2xl font-bold tracking-tight text-white">
            AKSES DIBLOKIR — Sistem mendeteksi aktivitas kloning atau inspeksi kode ilegal pada
            aplikasi milik{' '}
            <button
              type="button"
              onClick={onAuthorSecretClick}
              className="underline decoration-red-400/60 hover:decoration-white focus:outline-none cursor-default"
            >
              {EXPECTED_AUTHOR_NAME}
            </button>
          </h1>
          <p className="text-sm text-red-100 leading-relaxed">
            Seluruh fungsi pembuatan perangkat ajar, pratinjau dokumen, cetak, dan ekspor Word
            (.docx) telah dinonaktifkan secara permanen pada perangkat ini.
          </p>
        </div>

        <div className="border border-red-700/80 bg-red-950/60 rounded-md p-4 text-xs text-red-100 space-y-1">
          <p>
            <span className="text-red-300">ID Perangkat:</span>{' '}
            <span className="font-mono font-semibold">{deviceId}</span>
          </p>
          <p>
            <span className="text-red-300">Keterangan Pelanggaran:</span>{' '}
            <span className="font-semibold">{banReason || 'PERCOBAAN KLONING / INSPECT'}</span>
          </p>
        </div>

        <p className="text-xs text-red-200">
          Jika Anda adalah pengguna resmi yang mengalami kendala teknis, hubungi pemilik hak cipta
          untuk pembukaan blokir melalui Dashboard Admin.
        </p>
      </div>
    </div>
  );
};
