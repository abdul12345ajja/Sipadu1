import React, { useMemo, useState } from 'react';
import { BookOpen, CheckCircle2, FileText, Lock, X } from 'lucide-react';
import {
  NEUTRAL_SCHOOL_IDENTITY,
  PRINCIPAL_SAMPLE_PACK,
} from '../data/principalSamplePack.ts';
import { PrincipalOfficialDocSheets } from './PrincipalOfficialSheetRenderer.tsx';
import { ProtectedSamplePreview } from './ProtectedSamplePreview.tsx';

interface PrincipalSamplePackModalProps {
  open: boolean;
  initialTemplateId?: string | null;
  onClose: () => void;
  onGoToPackages?: () => void;
  onNotice?: (msg: string | null) => void;
}

export const PrincipalSamplePackModal: React.FC<PrincipalSamplePackModalProps> = ({
  open,
  initialTemplateId,
  onClose,
  onGoToPackages,
}) => {
  const [activeId, setActiveId] = useState<string>(
    () => initialTemplateId || PRINCIPAL_SAMPLE_PACK[0].templateId
  );

  React.useEffect(() => {
    if (open && initialTemplateId) {
      const exists = PRINCIPAL_SAMPLE_PACK.some((d) => d.templateId === initialTemplateId);
      if (exists) setActiveId(initialTemplateId);
    }
  }, [open, initialTemplateId]);

  const activeDoc = useMemo(
    () =>
      PRINCIPAL_SAMPLE_PACK.find((d) => d.templateId === activeId) || PRINCIPAL_SAMPLE_PACK[0],
    [activeId]
  );

  // Only expose early pages (Cover, Pengesahan/Daftar Isi) to rasterized watermark preview
  const previewOnlyDoc = useMemo(
    () => ({
      ...activeDoc,
      pages: activeDoc.pages.slice(0, 2),
    }),
    [activeDoc]
  );

  if (!open) return null;

  const handleGoPackages = () => {
    onClose();
    if (onGoToPackages) {
      onGoToPackages();
    } else if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('sipadu:navigate', { detail: { path: '/paket' } }));
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-[2px] p-2 sm:p-4 print:hidden"
      role="dialog"
      aria-modal="true"
      aria-label="Contoh Lengkap 9 Dokumen Administrasi Kepala Sekolah"
    >
      <div className="bg-slate-100 rounded-2xl shadow-2xl border border-slate-300 w-full max-w-[1280px] h-[94vh] flex flex-col overflow-hidden">
        {/* Top Bar — ZERO free download/print buttons */}
        <header className="bg-[#0F294A] text-white px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-amber-400 text-[#0F294A] flex items-center justify-center shrink-0">
              <BookOpen className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-bold truncate">
                {activeDoc.code} · {activeDoc.fullTitle}
              </h2>
              <p className="text-[11px] text-slate-200 truncate">
                Pratinjau Terproteksi: {NEUTRAL_SCHOOL_IDENTITY.schoolName} (NPSN {NEUTRAL_SCHOOL_IDENTITY.npsn}) · Menampilkan 2 dari {activeDoc.pages.length} Halaman
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleGoPackages}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold bg-amber-400 hover:bg-amber-300 text-[#0F294A] rounded-lg transition-colors whitespace-nowrap"
            >
              <Lock className="w-3.5 h-3.5 shrink-0" />
              <span>Beli Paket Lengkap</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup pratinjau contoh lengkap"
              className="p-2 rounded-lg text-slate-200 hover:text-white hover:bg-white/10 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </header>

        {/* Body: Left Nav + Right Protected Preview */}
        <div className="flex-1 flex flex-col lg:flex-row min-h-0">
          {/* Document List */}
          <aside className="bg-white border-b lg:border-b-0 lg:border-r border-slate-200 lg:w-72 shrink-0 overflow-x-auto lg:overflow-y-auto p-2.5 sm:p-3">
            <div className="hidden lg:flex items-center gap-1.5 px-2 pb-2 mb-2 border-b border-slate-100 text-[11px] font-bold uppercase tracking-wider text-slate-500">
              <FileText className="w-3.5 h-3.5 text-emerald-700" />
              <span>9 Dokumen Lengkap (KS-01 – KS-09)</span>
            </div>
            <nav className="flex lg:flex-col gap-1.5 min-w-max lg:min-w-0">
              {PRINCIPAL_SAMPLE_PACK.map((item) => {
                const isSelected = item.templateId === activeDoc.templateId;
                return (
                  <button
                    key={item.templateId}
                    type="button"
                    onClick={() => setActiveId(item.templateId)}
                    className={`text-left px-3 py-2 rounded-lg border transition-colors shrink-0 lg:shrink flex items-start justify-between gap-2 ${
                      isSelected
                        ? 'bg-emerald-50 border-emerald-600 text-emerald-950'
                        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-[11px] font-mono font-bold text-[#0F294A]">
                        {item.code}
                      </p>
                      <p className="text-xs font-semibold leading-snug lg:whitespace-normal whitespace-nowrap">
                        {item.shortTitle}
                      </p>
                      <p className="hidden lg:block text-[10.5px] text-slate-500 mt-0.5 truncate">
                        {item.period}
                      </p>
                    </div>
                    <span
                      className={`text-[10px] font-bold px-1.5 py-0.5 rounded shrink-0 ${
                        isSelected
                          ? 'bg-emerald-700 text-white'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {item.pages.length} hlm
                    </span>
                  </button>
                );
              })}
            </nav>
            <div className="hidden lg:flex items-start gap-2 mt-4 p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-[10.5px] text-emerald-900">
              <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
              <p>
                Seluruh contoh memakai identitas netral <strong>SD Negeri Nusantara</strong> (NPSN <strong>1020XXXX</strong>) dengan proteksi anti-salin &amp; watermark.
              </p>
            </div>
          </aside>

          {/* Protected Preview Area */}
          <main className="flex-1 overflow-y-auto p-3 sm:p-6">
            <ProtectedSamplePreview
              sampleKey={`ks-${activeDoc.templateId}`}
              visiblePages={
                <PrincipalOfficialDocSheets
                  doc={previewOnlyDoc}
                  identity={NEUTRAL_SCHOOL_IDENTITY}
                />
              }
              lockedSectionCount={Math.max(2, activeDoc.pages.length - 2)}
              lockedLabel={`${Math.max(1, activeDoc.pages.length - 2)} halaman inti (${activeDoc.fullTitle}), tabel penuh, dan file editable tanpa watermark`}
              onGoToPackages={handleGoPackages}
            />
          </main>
        </div>
      </div>
    </div>
  );
};
