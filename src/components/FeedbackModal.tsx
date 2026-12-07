import React, { useEffect, useState } from 'react';
import { CheckCircle2, Loader2, MessageSquarePlus, Send, X } from 'lucide-react';
import { recordFeedbackReportLocal } from '../services/localMonitoringStore.ts';
import type { FeedbackCategory } from '../types/monitoring.ts';

interface FeedbackModalProps {
  open: boolean;
  deviceId: string;
  defaultName: string;
  defaultSchool: string;
  onClose: () => void;
}

const CATEGORIES: FeedbackCategory[] = ['Saran Fitur', 'Lapor Bug-Error', 'Pertanyaan'];

export const FeedbackModal: React.FC<FeedbackModalProps> = ({
  open,
  deviceId,
  defaultName,
  defaultSchool,
  onClose,
}) => {
  const [namaLengkap, setNamaLengkap] = useState(defaultName);
  const [asalSekolah, setAsalSekolah] = useState(defaultSchool);
  const [kategori, setKategori] = useState<FeedbackCategory>('Saran Fitur');
  const [pesan, setPesan] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setNamaLengkap((prev) => prev || defaultName);
      setAsalSekolah((prev) => prev || defaultSchool);
      setError(null);
    }
  }, [open, defaultName, defaultSchool]);

  if (!open) return null;

  const handleClose = () => {
    setSubmitted(false);
    setError(null);
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (namaLengkap.trim().length < 2 || asalSekolah.trim().length < 2 || pesan.trim().length < 5) {
      setError('Mohon lengkapi nama, asal sekolah, dan pesan minimal 5 karakter.');
      return;
    }

    setSubmitting(true);
    try {
      recordFeedbackReportLocal({
        deviceId,
        namaLengkap: namaLengkap.trim(),
        asalSekolah: asalSekolah.trim(),
        kategori,
        pesan: pesan.trim(),
      });
      setSubmitted(true);
      setPesan('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Terjadi kesalahan saat mengirim masukan.');
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass =
    'w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="feedback-modal-title"
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-4"
    >
      <div className="w-full max-w-lg rounded-lg bg-white border border-slate-200 shadow-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <MessageSquarePlus className="w-4 h-4 text-blue-800" />
            <h2 id="feedback-modal-title" className="text-sm font-bold text-slate-900">
              Beri Masukan / Lapor Bug
            </h2>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Tutup jendela masukan"
            className="p-1.5 rounded-md text-slate-500 hover:bg-slate-200 hover:text-slate-900"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {submitted ? (
          <div className="p-6 text-center space-y-4">
            <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-700 mx-auto flex items-center justify-center">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Terima Kasih atas Masukan Anda!
              </h3>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                Laporan atau saran Anda telah berhasil tersimpan dan diteruskan ke pengembang untuk
                peningkatan kualitas aplikasi SIPADU.
              </p>
            </div>
            <button
              type="button"
              onClick={handleClose}
              className="px-5 py-2 text-xs font-semibold text-white bg-blue-800 hover:bg-blue-900 rounded-md"
            >
              Tutup
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="p-5 space-y-4">
            {error && (
              <div role="alert" className="border border-red-200 bg-red-50 text-red-900 rounded-md p-3 text-xs">
                {error}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="fb-nama" className="block text-xs font-semibold text-slate-700 mb-1">
                  Nama Lengkap <span className="text-red-600">*</span>
                </label>
                <input
                  id="fb-nama"
                  type="text"
                  value={namaLengkap}
                  onChange={(e) => setNamaLengkap(e.target.value)}
                  placeholder="Nama guru / pengguna"
                  className={inputClass}
                  disabled={submitting}
                />
              </div>

              <div>
                <label htmlFor="fb-sekolah" className="block text-xs font-semibold text-slate-700 mb-1">
                  Asal Sekolah <span className="text-red-600">*</span>
                </label>
                <input
                  id="fb-sekolah"
                  type="text"
                  value={asalSekolah}
                  onChange={(e) => setAsalSekolah(e.target.value)}
                  placeholder="Nama satuan pendidikan"
                  className={inputClass}
                  disabled={submitting}
                />
              </div>
            </div>

            <div>
              <label htmlFor="fb-kategori" className="block text-xs font-semibold text-slate-700 mb-1">
                Kategori Masukan
              </label>
              <select
                id="fb-kategori"
                value={kategori}
                onChange={(e) => setKategori(e.target.value as FeedbackCategory)}
                className={inputClass}
                disabled={submitting}
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="fb-pesan" className="block text-xs font-semibold text-slate-700 mb-1">
                Isi Pesan / Kendala <span className="text-red-600">*</span>
              </label>
              <textarea
                id="fb-pesan"
                rows={4}
                value={pesan}
                onChange={(e) => setPesan(e.target.value)}
                placeholder="Tuliskan saran fitur baru, bug yang Anda temui, atau pertanyaan seputar penggunaan perangkat ajar..."
                className={inputClass}
                disabled={submitting}
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={handleClose}
                disabled={submitting}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-800 hover:bg-blue-900 rounded-md disabled:opacity-60"
              >
                {submitting ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Send className="w-3.5 h-3.5" />
                )}
                <span>Kirim Masukan</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
