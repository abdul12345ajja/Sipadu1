import React, { useRef, useState } from 'react';
import { Image as ImageIcon, Stamp, Trash2, Upload } from 'lucide-react';
import { useSchoolContext } from '../context/SchoolContext.tsx';
import { resolveEffectiveLogos } from '../utils/regionalLogos.ts';
import { isMadrasahJenjang } from '../utils/schoolGovernance.ts';

const SAFE_IMAGE_DATA_URL_RE = /^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/;
const MAX_IMAGE_BYTES = 1_500_000;

async function readSafeImageFile(file: File): Promise<string> {
  if (file.size > MAX_IMAGE_BYTES) {
    throw new Error('Ukuran gambar melebihi batas 1,5 MB. Silakan kompres gambar terlebih dahulu.');
  }
  const lowerName = file.name.toLowerCase();
  if (!/\.(png|jpe?g|webp)$/.test(lowerName) && !/^image\/(png|jpeg|webp)$/.test(file.type)) {
    throw new Error('Format gambar harus PNG, JPG, JPEG, atau WEBP.');
  }
  return await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      if (!SAFE_IMAGE_DATA_URL_RE.test(result)) {
        reject(new Error('File gambar tidak valid atau format tidak didukung.'));
        return;
      }
      resolve(result);
    };
    reader.onerror = () => reject(new Error('Gagal membaca berkas gambar.'));
    reader.readAsDataURL(file);
  });
}

export const KopSuratEditorSection: React.FC = () => {
  const { kopSurat, schoolSettings, updateKopSurat } = useSchoolContext();
  const [uploadError, setUploadError] = useState<string | null>(null);
  const isMadrasah = isMadrasahJenjang(schoolSettings.jenjang);
  const effectiveLogos = resolveEffectiveLogos(
    kopSurat,
    schoolSettings.kotaTempatCetak,
    schoolSettings.jenjang
  );

  const logoKiriRef = useRef<HTMLInputElement | null>(null);
  const logoKananRef = useRef<HTMLInputElement | null>(null);
  const bannerRef = useRef<HTMLInputElement | null>(null);

  const handleUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    field: 'logoKiriDataUrl' | 'logoKananDataUrl' | 'bannerImageDataUrl'
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadError(null);
    try {
      const dataUrl = await readSafeImageFile(file);
      updateKopSurat({
        ...kopSurat,
        ...(field === 'bannerImageDataUrl' ? { mode: 'image' as const } : {}),
        [field]: dataUrl,
      });
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Gagal mengunggah gambar Kop Surat.');
    }
  };

  return (
    <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Stamp className="w-4 h-4 text-[#0F294A] shrink-0" />
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#0F294A]">
              Kustomisasi Kop Surat Resmi, Nomor Surat &amp; Rujukan Regulasi
            </h3>
            <p className="text-[11px] text-slate-600">
              Atur Kop Surat sekolah (Teks + 2 Logo atau Upload Gambar Kop Utuh), Nomor Surat manual, dan opsi rujukan regulasi.
            </p>
          </div>
        </div>

        <div className="inline-flex rounded-lg border border-slate-300 bg-white p-0.5 text-[11px] font-semibold">
          <button
            type="button"
            onClick={() => updateKopSurat({ ...kopSurat, mode: 'text' })}
            className={`px-3 py-1.5 rounded-md transition-colors ${
              kopSurat.mode === 'text'
                ? 'bg-[#0F294A] text-white'
                : 'text-slate-700 hover:text-[#0F294A]'
            }`}
          >
            Kop Teks + Logo
          </button>
          <button
            type="button"
            onClick={() => updateKopSurat({ ...kopSurat, mode: 'image' })}
            className={`px-3 py-1.5 rounded-md transition-colors ${
              kopSurat.mode === 'image'
                ? 'bg-[#0F294A] text-white'
                : 'text-slate-700 hover:text-[#0F294A]'
            }`}
          >
            Upload Kop Gambar Utuh
          </button>
        </div>
      </div>

      {uploadError && (
        <p className="text-xs text-red-800 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
          {uploadError}
        </p>
      )}

      {kopSurat.mode === 'image' ? (
        <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs">
              <p className="font-semibold text-[#0F294A]">Gambar Kop Surat Resmi Sekolah</p>
              <p className="text-[11px] text-slate-500">
                Rekomendasi rasio lebar horizontal (misal 1600×280 px, PNG/JPG maks 1,5 MB).
              </p>
            </div>
            <div className="flex items-center gap-2">
              <input
                ref={bannerRef}
                type="file"
                accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp"
                onChange={(e) => void handleUpload(e, 'bannerImageDataUrl')}
                className="sr-only"
              />
              <button
                type="button"
                onClick={() => bannerRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#0F294A] hover:bg-[#173B69] rounded-lg"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>{kopSurat.bannerImageDataUrl ? 'Ganti Gambar Kop' : 'Unggah Gambar Kop'}</span>
              </button>
              {kopSurat.bannerImageDataUrl && (
                <button
                  type="button"
                  onClick={() => updateKopSurat({ ...kopSurat, bannerImageDataUrl: '' })}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-lg hover:bg-red-100"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Hapus</span>
                </button>
              )}
            </div>
          </div>
          {kopSurat.bannerImageDataUrl && (
            <div className="border border-slate-200 rounded-lg p-2 bg-slate-50">
              <img
                src={kopSurat.bannerImageDataUrl}
                alt="Pratinjau Banner Kop Surat Sekolah"
                className="max-h-28 w-full object-contain mx-auto"
              />
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {isMadrasah && (
            <div className="flex flex-wrap items-center justify-between gap-2 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2 text-[11px] text-emerald-900">
              <span>
                Mode <strong>Madrasah ({schoolSettings.jenjang})</strong> aktif — Gunakan Kop Surat
                resmi Kementerian Agama RI / Kantor Kemenag Kabupaten/Kota.
              </span>
              <button
                type="button"
                onClick={() =>
                  updateKopSurat({
                    ...kopSurat,
                    headerLine1: 'KEMENTERIAN AGAMA REPUBLIK INDONESIA',
                    headerLine2: schoolSettings.kotaTempatCetak
                      ? `KANTOR KEMENTERIAN AGAMA ${schoolSettings.kotaTempatCetak.toUpperCase()}`
                      : 'KANTOR KEMENTERIAN AGAMA KABUPATEN/KOTA',
                  })
                }
                className="px-2.5 py-1 rounded bg-emerald-700 hover:bg-emerald-800 text-white font-semibold whitespace-nowrap"
              >
                Terapkan Format Kemenag RI
              </button>
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            <label className="space-y-1">
              <span className="font-semibold text-slate-700">
                {isMadrasah ? 'Baris 1 (Kementerian / Yayasan)' : 'Baris 1 (Pemda / Yayasan)'}
              </span>
              <input
                type="text"
                placeholder={
                  isMadrasah
                    ? 'Misal: KEMENTERIAN AGAMA REPUBLIK INDONESIA'
                    : 'Misal: PEMERINTAH KABUPATEN GARUT'
                }
                value={kopSurat.headerLine1}
                onChange={(e) => updateKopSurat({ ...kopSurat, headerLine1: e.target.value })}
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md focus:outline-none focus:border-[#0F294A]"
              />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-slate-700">
                {isMadrasah ? 'Baris 2 (Kantor Kemenag Kab/Kota)' : 'Baris 2 (Dinas / Kemenag)'}
              </span>
              <input
                type="text"
                placeholder={
                  isMadrasah
                    ? 'Misal: KANTOR KEMENTERIAN AGAMA KAB. GARUT'
                    : 'Misal: DINAS PENDIDIKAN'
                }
                value={kopSurat.headerLine2}
                onChange={(e) => updateKopSurat({ ...kopSurat, headerLine2: e.target.value })}
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md focus:outline-none focus:border-[#0F294A]"
              />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-slate-700">Baris 3 (Kode Pos / Wilayah)</span>
              <input
                type="text"
                placeholder="Misal: Kode Pos 44151"
                value={kopSurat.headerLine3}
                onChange={(e) => updateKopSurat({ ...kopSurat, headerLine3: e.target.value })}
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md focus:outline-none focus:border-[#0F294A]"
              />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-slate-700">Telp / Email / Website</span>
              <input
                type="text"
                placeholder="Misal: email@sekolah.sch.id · www.sekolah.sch.id"
                value={kopSurat.emailWebsite}
                onChange={(e) => updateKopSurat({ ...kopSurat, emailWebsite: e.target.value })}
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md focus:outline-none focus:border-[#0F294A]"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            {/* Logo Kabupaten / Pemda (Kiri) */}
            <div className="bg-white border border-slate-200 rounded-lg p-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-10 h-10 rounded border border-slate-200 bg-slate-50 flex items-center justify-center shrink-0 overflow-hidden">
                  {effectiveLogos.kabupatenLogoUrl ? (
                    <img
                      src={effectiveLogos.kabupatenLogoUrl}
                      alt="Logo Kabupaten / Pemda"
                      className="w-full h-full object-contain"
                    />
                  ) : (
                    <ImageIcon className="w-4 h-4 text-slate-400" />
                  )}
                </div>
                <div className="min-w-0">
                  <p className="font-semibold text-slate-800 truncate">
                    Logo Kabupaten / Pemda (Kiri)
                  </p>
                  <p className="text-[11px] text-slate-500 truncate">
                    {effectiveLogos.isAutoSerdangBedagai
                      ? `Logo wilayah terdeteksi otomatis (${schoolSettings.jenjang})`
                      : 'PNG/JPG transparan · Otomatis sesuai wilayah sekolah (bila tersedia)'}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <input
                  ref={logoKiriRef}
                  type="file"
                  accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp"
                  onChange={(e) => void handleUpload(e, 'logoKiriDataUrl')}
                  className="sr-only"
                />
                <button
                  type="button"
                  onClick={() => logoKiriRef.current?.click()}
                  className="px-2.5 py-1.5 text-[11px] font-semibold text-[#0F294A] bg-slate-100 hover:bg-slate-200 rounded-md"
                >
                  {kopSurat.logoKiriDataUrl ? 'Ganti' : 'Unggah'}
                </button>
                {kopSurat.logoKiriDataUrl && (
                  <button
                    type="button"
                    aria-label="Hapus logo kiri"
                    onClick={() => updateKopSurat({ ...kopSurat, logoKiriDataUrl: '' })}
                    className="p-1.5 text-red-600 hover:bg-red-50 rounded-md"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Logo Kanan */}
            <div className="bg-white border border-slate-200 rounded-lg p-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-10 h-10 rounded border border-slate-200 bg-slate-50 flex items-center justify-center shrink-0 overflow-hidden">
                  {kopSurat.logoKananDataUrl ? (
                    <img
                      src={kopSurat.logoKananDataUrl}
                      alt="Logo Sekolah"
                      className="w-full h-full object-contain"
                    />
                  ) : (
                    <ImageIcon className="w-4 h-4 text-slate-400" />
                  )}
                </div>
                <div className="min-w-0">
                  <p className="font-semibold text-slate-800 truncate">Logo Sekolah (Kanan)</p>
                  <p className="text-[11px] text-slate-500">PNG/JPG transparan</p>
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <input
                  ref={logoKananRef}
                  type="file"
                  accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp"
                  onChange={(e) => void handleUpload(e, 'logoKananDataUrl')}
                  className="sr-only"
                />
                <button
                  type="button"
                  onClick={() => logoKananRef.current?.click()}
                  className="px-2.5 py-1.5 text-[11px] font-semibold text-[#0F294A] bg-slate-100 hover:bg-slate-200 rounded-md"
                >
                  {kopSurat.logoKananDataUrl ? 'Ganti' : 'Unggah'}
                </button>
                {kopSurat.logoKananDataUrl && (
                  <button
                    type="button"
                    aria-label="Hapus logo kanan"
                    onClick={() => updateKopSurat({ ...kopSurat, logoKananDataUrl: '' })}
                    className="p-1.5 text-red-600 hover:bg-red-50 rounded-md"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Nomor Surat & Optional Regulation Reference */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 text-xs pt-2 border-t border-slate-200 items-end">
        <label className="lg:col-span-4 space-y-1">
          <span className="font-semibold text-slate-700">Nomor Surat Resmi (Manual)</span>
          <input
            type="text"
            placeholder="Misal: 421.3/045/SDN1/2025 (kosongkan jika titik-titik)"
            value={kopSurat.nomorSurat}
            onChange={(e) => updateKopSurat({ ...kopSurat, nomorSurat: e.target.value })}
            className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md font-mono focus:outline-none focus:border-[#0F294A]"
          />
        </label>

        <div className="lg:col-span-4 flex items-center h-[36px]">
          <label className="inline-flex items-center gap-2 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={kopSurat.includeRegulationRef}
              onChange={(e) =>
                updateKopSurat({ ...kopSurat, includeRegulationRef: e.target.checked })
              }
              className="w-4 h-4 rounded border-slate-300 text-[#0F294A]"
            />
            <span className="font-semibold text-slate-700">
              Tampilkan Rujukan Regulasi di Header Dokumen
            </span>
          </label>
        </div>

        {kopSurat.includeRegulationRef && (
          <label className="lg:col-span-4 space-y-1">
            <span className="font-semibold text-slate-700">Teks Rujukan Regulasi (Opsional)</span>
            <input
              type="text"
              placeholder="Otomatis sesuai jenjang jika dikosongkan"
              value={kopSurat.customRegulationLabel}
              onChange={(e) =>
                updateKopSurat({ ...kopSurat, customRegulationLabel: e.target.value })
              }
              className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md focus:outline-none focus:border-[#0F294A]"
            />
          </label>
        )}
      </div>
    </div>
  );
};
