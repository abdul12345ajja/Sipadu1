import React from 'react';
import {
  CheckCircle2,
  Crown,
  Download,
  Eye,
  FileText,
  Lock,
  Printer,
  Search,
  Unlock,
} from 'lucide-react';
import type {
  DocumentCategory,
  HydratedAdminDocument,
  UserRole,
} from '../types/schoolAdmin.ts';
import { getPrincipalSampleDocByTemplateId } from '../data/principalSamplePack.ts';
import { formatPriceIdr, SHARED_SKU_AMOUNTS } from '../config/pricing.ts';
import { TIER_INFO } from '../utils/schoolPricing.ts';
import { ThreeStepWorkflowBar } from './ThreeStepWorkflowBar.tsx';

interface DocumentCatalogViewProps {
  role: UserRole;
  documents: HydratedAdminDocument[];
  categories: Array<{ id: DocumentCategory; label: string }>;
  activeCategory: DocumentCategory;
  searchQuery: string;
  isDocUnlocked: (scopedDocumentId: string) => boolean;
  hasActiveSubscription: boolean;
  subjectRestriction?: { restricted: boolean; reason?: string };
  onCategoryChange: (catId: DocumentCategory) => void;
  onSearchChange: (q: string) => void;
  onOpenPreview: (doc: HydratedAdminDocument) => void;
  onRequestPrint: (doc: HydratedAdminDocument) => void;
  onRequestPdf: (doc: HydratedAdminDocument) => void;
  onOpenSubscriptionModal: () => void;
  onOpenPrincipalSample?: (templateId: string) => void;
}

export const DocumentCatalogView: React.FC<DocumentCatalogViewProps> = ({
  role,
  documents,
  categories,
  activeCategory,
  searchQuery,
  isDocUnlocked,
  hasActiveSubscription,
  subjectRestriction,
  onCategoryChange,
  onSearchChange,
  onOpenPreview,
  onRequestPrint,
  onRequestPdf,
  onOpenSubscriptionModal,
  onOpenPrincipalSample,
}) => {
  const normalizedQuery = searchQuery.trim().toLowerCase();
  const isSubjectBlocked = role === 'teacher' && Boolean(subjectRestriction?.restricted);

  const filteredDocs = documents.filter((doc) => {
    const matchCategory = activeCategory === 'all' || doc.category === activeCategory;
    if (!matchCategory) return false;
    if (!normalizedQuery) return true;
    return (
      doc.title.toLowerCase().includes(normalizedQuery) ||
      doc.summary.toLowerCase().includes(normalizedQuery) ||
      doc.categoryLabel.toLowerCase().includes(normalizedQuery) ||
      doc.code.toLowerCase().includes(normalizedQuery)
    );
  });

  return (
    <section className="space-y-5">
      <ThreeStepWorkflowBar
        currentStep={1}
        step1Label="Pilih Dokumen"
        step2Label="Pilih Data / Sampel"
        step3Label="Cetak / Unduh"
      />

      {/* Filter & Search Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0">
          {categories.map((cat) => {
            const isActive = activeCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => onCategoryChange(cat.id)}
                className={`px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'bg-[#0F294A] text-white border-[#0F294A]'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>

        <div className="relative w-full lg:w-72 shrink-0">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Cari dokumen administrasi..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-slate-300 rounded-lg text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-[#0F294A]"
          />
        </div>
      </div>

      {/* Wali Kelas Subject Restriction Lock Notice */}
      {isSubjectBlocked && (
        <div className="bg-red-50 border border-red-200 rounded-xl px-5 py-4 flex items-start gap-3 text-xs text-red-900">
          <Lock className="w-4 h-4 text-red-700 shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <p className="font-bold">
              Akses Pratinjau, Cetak &amp; PDF Terkunci untuk Tipe Guru Kelas (Wali Kelas)
            </p>
            <p>{subjectRestriction?.reason}</p>
          </div>
        </div>
      )}

      {/* Koleksi 9 Contoh Lengkap Administrasi Kepala Sekolah (SD Negeri Nusantara) */}
      {role === 'principal' && onOpenPrincipalSample && (
        <div className="bg-emerald-50 border border-emerald-300 rounded-xl px-5 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-emerald-700 text-white flex items-center justify-center shrink-0">
              <FileText className="w-4 h-4" />
            </div>
            <div className="min-w-0 text-xs space-y-0.5">
              <p className="font-bold text-emerald-950">
                Koleksi 9 Contoh Dokumen Lengkap Kepala Sekolah — Siap Cetak A4 (SD Negeri Nusantara)
              </p>
              <p className="text-emerald-900/85">
                RKJM (14 hlm), RKT (12 hlm), RKAS Dana BOSP nominal penuh (12 hlm), KSP/KOM (12 hlm), SK Pembagian Tugas &amp; Struktur (5 hlm), Rekap Kehadiran 98,6% &amp; Mutasi (4 hlm), Kaldik &amp; Jadwal Induk (4 hlm), Supervisi/PKG (4 hlm), serta EDS/Rapor &amp; KIB (4 hlm).
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onOpenPrincipalSample('ks-rkjm')}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <Eye className="w-3.5 h-3.5 shrink-0" />
            <span>Buka 9 Contoh Lengkap</span>
          </button>
        </div>
      )}

      {/* Role-Specific Official License Promotion Banner */}
      {!hasActiveSubscription && (
        <div className="bg-amber-50 border border-amber-300 rounded-xl px-5 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-amber-500 text-[#0F294A] flex items-center justify-center shrink-0">
              <Crown className="w-4 h-4" />
            </div>
            <div className="min-w-0 text-xs space-y-0.5">
              <p className="font-bold text-[#0F294A]">
                {role === 'principal'
                  ? `Paket Bundling Kepala Sekolah / Madrasah — ${formatPriceIdr(SHARED_SKU_AMOUNTS.BUNDLE_KEPSEK)} / Tahun (9 Dokumen Lengkap)`
                  : `Paket Guru 1 Mapel ${formatPriceIdr(SHARED_SKU_AMOUNTS.BUNDLE_MAPEL_TEACHER)} (13 Dokumen) · Guru Tahunan ${formatPriceIdr(SHARED_SKU_AMOUNTS.TEACHER_YEARLY)}/thn · Jadwal Mengajar GRATIS`}
              </p>
              <p className="text-slate-700">
                {role === 'principal'
                  ? `Buka sekaligus seluruh dokumen RKJM, RKT, RKAS BOS, Dokumen 1 KSP/KOM (7 Bab + 6 Lampiran), SK Tugas, Mutasi, Kaldik, Supervisi/PKG & EDS — atau pilih Paket All-in-One ${formatPriceIdr(SHARED_SKU_AMOUNTS.SCHOOL_ALL_IN_ONE)}/thn (+ Word .docx).`
                  : `Cetak gratis Jadwal Mengajar (Rp 0), beli eceran mulai ${formatPriceIdr(SHARED_SKU_AMOUNTS.TIER_2K)}–${formatPriceIdr(SHARED_SKU_AMOUNTS.TIER_15K)}, atau hemat dengan Paket 1 Mapel ${formatPriceIdr(SHARED_SKU_AMOUNTS.BUNDLE_MAPEL_TEACHER)} / Paket Guru Tahunan ${formatPriceIdr(SHARED_SKU_AMOUNTS.TEACHER_YEARLY)}/thn (kunci identitas anti-transfer).`}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenSubscriptionModal}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-bold text-[#0F294A] bg-amber-400 hover:bg-amber-300 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <Crown className="w-3.5 h-3.5 shrink-0" />
            <span>
              {role === 'principal' ? 'Aktifkan Bundling KS' : 'Pilih Paket Guru'}
            </span>
          </button>
        </div>
      )}

      {/* Document Cards Grid */}
      {filteredDocs.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
          <FileText className="w-8 h-8 text-slate-400 mx-auto" />
          <p className="text-sm font-semibold text-slate-800">
            Tidak ada dokumen yang cocok dengan pencarian Anda.
          </p>
          <button
            type="button"
            onClick={() => {
              onCategoryChange('all');
              onSearchChange('');
            }}
            className="px-4 py-2 text-xs font-semibold text-white bg-[#0F294A] hover:bg-[#173B69] rounded-lg transition-colors"
          >
            Tampilkan Semua Dokumen
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredDocs.map((doc) => {
            const tierMeta = TIER_INFO[doc.tier];
            const isFreeDoc = doc.tier === 'FREE';
            const unlocked = !isSubjectBlocked && (isFreeDoc || isDocUnlocked(doc.scopedDocumentId));
            const sampleDoc =
              role === 'principal' ? getPrincipalSampleDocByTemplateId(doc.id) : undefined;

            return (
              <article
                key={doc.id}
                className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4 transition-colors duration-150 hover:border-[#0F294A]"
              >
                <div className="space-y-3">
                  {/* Top Metadata + Status */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-xs text-slate-500 min-w-0">
                      <span className="font-mono font-bold text-[#0F294A] shrink-0">
                        {doc.code}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="truncate">{doc.categoryLabel}</span>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[11px] font-semibold whitespace-nowrap shrink-0 ${
                        doc.statusLabel === 'Siap Cetak'
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                          : 'bg-amber-50 border-amber-200 text-amber-900'
                      }`}
                    >
                      <CheckCircle2
                        className={`w-3 h-3 shrink-0 ${
                          doc.statusLabel === 'Siap Cetak' ? 'text-emerald-600' : 'text-amber-600'
                        }`}
                      />
                      <span>{doc.statusLabel}</span>
                    </span>
                  </div>

                  {/* Title & Summary */}
                  <div className="space-y-1.5">
                    <h2 className="text-base font-bold text-[#0F294A] leading-snug">{doc.title}</h2>
                    <p className="text-xs text-slate-600 leading-relaxed line-clamp-2">
                      {doc.summary}
                    </p>
                  </div>

                  {/* Tier Price & Lock Status Row */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px]">
                    <span className="font-mono font-semibold text-slate-700">
                      {tierMeta.badgeLabel} · {tierMeta.shortPrice}
                    </span>

                    {isSubjectBlocked ? (
                      <span className="inline-flex items-center gap-1 font-semibold text-red-700">
                        <Lock className="w-3 h-3 shrink-0" />
                        <span>Terkunci Tipe Guru</span>
                      </span>
                    ) : unlocked ? (
                      <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                        <Unlock className="w-3 h-3 shrink-0" />
                        <span>
                          {isFreeDoc
                            ? 'Gratis · Siap Cetak'
                            : hasActiveSubscription
                              ? 'Lisensi Aktif'
                              : 'Terbayar / Terbuka'}
                        </span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 font-semibold text-amber-800">
                        <Lock className="w-3 h-3 shrink-0" />
                        <span>Cetak/PDF Terkunci</span>
                      </span>
                    )}
                  </div>
                </div>

                {/* Actions: Buka Dokumen Lengkap (KS), Galeri Contoh, Cetak, Download PDF */}
                <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={isSubjectBlocked}
                    onClick={() => onOpenPreview(doc)}
                    className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-bold text-white bg-[#0F294A] hover:bg-[#173B69] rounded-lg transition-colors whitespace-nowrap disabled:opacity-45 disabled:cursor-not-allowed"
                  >
                    <Eye className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      {isSubjectBlocked
                        ? 'Pratinjau Terkunci'
                        : sampleDoc
                          ? `Buka Dokumen Lengkap (${sampleDoc.pages.length} Halaman)`
                          : 'Lihat Pratinjau / Contoh Hasil'}
                    </span>
                  </button>

                  {sampleDoc && onOpenPrincipalSample && (
                    <button
                      type="button"
                      onClick={() => onOpenPrincipalSample(doc.id)}
                      className="flex-1 min-w-[140px] inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-emerald-900 bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 rounded-lg transition-colors whitespace-nowrap"
                    >
                      <FileText className="w-3.5 h-3.5 shrink-0 text-emerald-700" />
                      <span>Contoh Netral</span>
                    </button>
                  )}

                  <button
                    type="button"
                    disabled={isSubjectBlocked}
                    onClick={() => onRequestPrint(doc)}
                    className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap disabled:opacity-45 disabled:cursor-not-allowed ${
                      unlocked
                        ? 'text-[#0F294A] bg-white border-slate-300 hover:bg-slate-50'
                        : 'text-amber-900 bg-amber-50 border-amber-300 hover:bg-amber-100'
                    }`}
                  >
                    {unlocked ? (
                      <Printer className="w-3.5 h-3.5 shrink-0" />
                    ) : (
                      <Lock className="w-3.5 h-3.5 shrink-0" />
                    )}
                    <span>Cetak</span>
                  </button>

                  <button
                    type="button"
                    disabled={isSubjectBlocked}
                    onClick={() => onRequestPdf(doc)}
                    className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap disabled:opacity-45 disabled:cursor-not-allowed ${
                      unlocked
                        ? 'text-emerald-800 bg-emerald-50 border-emerald-200 hover:bg-emerald-100'
                        : 'text-amber-900 bg-amber-50 border-amber-300 hover:bg-amber-100'
                    }`}
                  >
                    {unlocked ? (
                      <Download className="w-3.5 h-3.5 shrink-0" />
                    ) : (
                      <Lock className="w-3.5 h-3.5 shrink-0" />
                    )}
                    <span>PDF</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
};
