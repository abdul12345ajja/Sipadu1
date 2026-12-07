import React, { useEffect, useState } from 'react';
import { KeyRound, Loader2, Lock, X } from 'lucide-react';
import {
  claimInitialAdminPinLocal,
  getAdminAuthStatusLocal,
  verifyAdminLoginLocal,
} from '../services/localMonitoringStore.ts';

interface AdminLoginModalProps {
  open: boolean;
  onClose: () => void;
  onAuthenticated: (token: string) => void;
}

export const AdminLoginModal: React.FC<AdminLoginModalProps> = ({
  open,
  onClose,
  onAuthenticated,
}) => {
  const [pin, setPin] = useState('');
  const [statusLoading, setStatusLoading] = useState(false);
  const [authSource, setAuthSource] = useState<'env' | 'claimed' | 'unclaimed'>('claimed');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setPin('');
    setError(null);
    setStatusLoading(false);
    const status = getAdminAuthStatusLocal();
    setAuthSource(status.source);
  }, [open]);

  if (!open) return null;

  const isFirstSetup = authSource === 'unclaimed';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pin.trim() || pin.trim().length < 4) {
      setError('Masukkan PIN Admin minimal 4 karakter.');
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      if (isFirstSetup) {
        const token = claimInitialAdminPinLocal(pin.trim());
        onAuthenticated(token);
      } else {
        const token = verifyAdminLoginLocal(pin.trim());
        if (!token) {
          throw new Error('PIN Admin salah. Akses ditolak.');
        }
        onAuthenticated(token);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Terjadi kesalahan verifikasi.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-login-title"
      className="no-print fixed inset-0 z-[110] flex items-center justify-center bg-slate-900/60 p-4"
    >
      <div className="w-full max-w-sm rounded-lg bg-white border border-slate-200 shadow-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Lock className="w-4 h-4 text-blue-800" />
            <h2 id="admin-login-title" className="text-sm font-bold text-slate-900">
              {isFirstSetup ? 'Aktivasi PIN Admin Pemilik' : 'Login Panel Admin'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal login admin"
            className="p-1.5 rounded-md text-slate-500 hover:bg-slate-100 hover:text-slate-900"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {statusLoading ? (
            <div className="flex items-center gap-2 text-xs text-slate-600 py-2">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Memeriksa status keamanan Admin...</span>
            </div>
          ) : (
            <>
              <p className="text-xs text-slate-600 leading-relaxed">
                {isFirstSetup
                  ? 'Belum ada PIN Admin yang tersimpan. Tetapkan PIN rahasia Anda sekarang (misalnya 123456) untuk mengunci Dashboard Monitoring.'
                  : 'Masukkan PIN rahasia pemilik aplikasi untuk membuka Dashboard Monitoring Pengguna & Keamanan.'}
              </p>

              <div>
                <label
                  htmlFor="admin-pin-input"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  {isFirstSetup ? 'Buat PIN Admin Baru' : 'PIN Rahasia Admin'}
                </label>
                <div className="relative">
                  <input
                    id="admin-pin-input"
                    type="password"
                    value={pin}
                    onChange={(e) => setPin(e.target.value)}
                    placeholder={isFirstSetup ? 'Contoh: 123456' : 'Masukkan PIN...'}
                    autoFocus
                    className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-mono text-slate-900 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20"
                  />
                  <KeyRound className="w-4 h-4 text-slate-400 absolute right-3 top-2.5 pointer-events-none" />
                </div>
              </div>

              {error && (
                <p role="alert" className="text-xs text-red-600">
                  {error}
                </p>
              )}

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded-md"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 text-xs font-semibold text-white bg-blue-800 hover:bg-blue-900 rounded-md disabled:opacity-60"
                >
                  {submitting
                    ? 'Memverifikasi...'
                    : isFirstSetup
                    ? 'Simpan PIN & Masuk'
                    : 'Masuk Dashboard'}
                </button>
              </div>
            </>
          )}
        </form>
      </div>
    </div>
  );
};
