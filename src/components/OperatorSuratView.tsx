import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Cloud,
  Download,
  Edit3,
  Eye,
  FileCheck,
  FileSpreadsheet,
  FileText,
  GraduationCap,
  Inbox,
  Landmark,
  Lock,
  MailCheck,
  Paperclip,
  Plus,
  Printer,
  RotateCcw,
  Search,
  Send,
  Sparkles,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import {
  buildOfficialLetterNumber,
  SURAT_KLASIFIKASI_OPTIONS,
  type SuratAgendaEntry,
  type SuratJenis,
  type SuratSifat,
} from '../../shared/siapbosTypes.ts';
import { useSchoolContext } from '../context/SchoolContext.tsx';
import {
  buildLetterMasterContext,
  getCatalogItemById,
  LETTER_CATEGORIES,
  OPERATOR_LETTER_CATALOG,
  type LetterCategoryId,
  type OperatorLetterCatalogItem,
} from '../data/operatorLetterCatalog.ts';
import { blankOr, formatIndonesianDate } from '../data/schoolTemplates.ts';
import { exportBukuAgendaExcel } from '../utils/arkasImport.ts';
import { downloadOperatorLetterDocx } from '../utils/operatorLetterExport.ts';
import { downloadSchoolDocumentPdf, printSchoolDocument } from '../utils/schoolExport.ts';
import {
  deleteSuratAgendaFromCloud,
  saveSuratAgendaToCloud,
} from '../utils/siapbosClient.ts';
import { formatStudentGenderLabel, formatStudentTtl } from '../utils/masterDataExcel.ts';
import { MasterDataUploadPanel } from './MasterDataUploadPanel.tsx';
import { OperatorLetterLiveSheet } from './OperatorLetterLiveSheet.tsx';
import {
  OperatorSamplePackView,
  type OperatorSampleSubTab,
} from './OperatorSamplePackView.tsx';
import { ThreeStepWorkflowBar } from './ThreeStepWorkflowBar.tsx';

const SAMPLE_SUBTAB_TO_CATALOG: Partial<Record<OperatorSampleSubTab, string>> = {
  dispensasi: 'dispensasi_siswa',
  skl: 'skl_lulus',
  pindah: 'pindah_keluar',
  tugas_guru: 'surat_tugas',
  ket_sekolah: 'ket_aktif_siswa',
  spt_tu: 'spt_tu',
  undangan_rapor: 'undangan_rapat',
};

const BULAN_OPTIONS = [
  { value: 'ALL', label: 'Semua Bulan' },
  { value: '01', label: 'Januari' },
  { value: '02', label: 'Februari' },
  { value: '03', label: 'Maret' },
  { value: '04', label: 'April' },
  { value: '05', label: 'Mei' },
  { value: '06', label: 'Juni' },
  { value: '07', label: 'Juli' },
  { value: '08', label: 'Agustus' },
  { value: '09', label: 'September' },
  { value: '10', label: 'Oktober' },
  { value: '11', label: 'November' },
  { value: '12', label: 'Desember' },
];

interface OperatorSuratViewProps {
  schoolKey: string;
  suratAgenda: SuratAgendaEntry[];
  kodeSingkatSurat: string;
  cloudSynced: boolean;
  onAgendaUpdated: (nextAgenda: SuratAgendaEntry[], synced: boolean) => void;
  onOpenSiapbos?: () => void;
  onNotice?: (msg: string | null) => void;
}

export const OperatorSuratView: React.FC<OperatorSuratViewProps> = ({
  schoolKey,
  suratAgenda,
  kodeSingkatSurat,
  cloudSynced,
  onAgendaUpdated,
  onOpenSiapbos,
  onNotice,
}) => {
  const {
    schoolSettings,
    kopSurat,
    masterTeachers,
    masterStudents,
    paperSize,
    updatePaperSize,
  } = useSchoolContext();
  const todayIso = new Date().toISOString().slice(0, 10);
  const currentYear = String(new Date().getFullYear());
  const masterCtx = useMemo(() => buildLetterMasterContext(schoolSettings), [schoolSettings]);

  // Default to the clear categorized Letter Catalog so buyers immediately see all available letters!
  const [activeTab, setActiveTab] = useState<
    'katalog' | 'keluar' | 'masuk' | 'agenda' | 'contoh' | 'master'
  >('katalog');
  const [studentPickerQuery, setStudentPickerQuery] = useState('');
  const [teacherPickerQuery, setTeacherPickerQuery] = useState('');
  const [marginMode, setMarginMode] = useState<'normal' | 'narrow'>('narrow');
  const [mobileBuilderPane, setMobileBuilderPane] = useState<'form' | 'preview'>('form');
  const [sampleFocusTab, setSampleFocusTab] = useState<OperatorSampleSubTab>('dispensasi');

  // Catalog search & category filter
  const [catalogSearch, setCatalogSearch] = useState('');
  const [catalogCategory, setCatalogCategory] = useState<'ALL' | LetterCategoryId>('ALL');

  // Active selected letter from catalog
  const [selectedCatalogId, setSelectedCatalogId] = useState<string>('surat_tugas');
  const activeCatalogItem = useMemo(
    () => getCatalogItemById(selectedCatalogId) || OPERATOR_LETTER_CATALOG[0],
    [selectedCatalogId]
  );
  const [dynamicValues, setDynamicValues] = useState<Record<string, string>>(
    () => ({ ...OPERATOR_LETTER_CATALOG[0].sampleValues })
  );
  const [showManualBody, setShowManualBody] = useState(false);
  const [manualBodyOverride, setManualBodyOverride] = useState<string | null>(null);

  // Shared Form State (Header + Surat Masuk + Editing)
  const [editingId, setEditingId] = useState<string | null>(null);
  const [kodeKlasifikasi, setKodeKlasifikasi] = useState(OPERATOR_LETTER_CATALOG[0].kodeKlasifikasi);
  const [nomorSurat, setNomorSurat] = useState('');
  const [tanggalSurat, setTanggalSurat] = useState(todayIso);
  const [tanggalAgenda, setTanggalAgenda] = useState(todayIso);
  const [asalAtauTujuan, setAsalAtauTujuan] = useState(OPERATOR_LETTER_CATALOG[0].tujuanDefault);
  const [perihal, setPerihal] = useState(OPERATOR_LETTER_CATALOG[0].perihalDefault);
  const [sifatSurat, setSifatSurat] = useState<SuratSifat>(OPERATOR_LETTER_CATALOG[0].sifatDefault);
  const [lampiranNama, setLampiranNama] = useState(OPERATOR_LETTER_CATALOG[0].lampiranDefault);
  const [ringkasanIsi, setRingkasanIsi] = useState('');
  const [arsipUrl, setArsipUrl] = useState('');
  const [saving, setSaving] = useState(false);
  const [exportingDocx, setExportingDocx] = useState(false);
  const [formFeedback, setFormFeedback] = useState<{
    tone: 'success' | 'error';
    text: string;
  } | null>(null);

  // Buku Agenda Filters
  const [filterJenis, setFilterJenis] = useState<'ALL' | SuratJenis>('ALL');
  const [filterSumber, setFilterSumber] = useState<'ALL' | 'OPERATOR' | 'SIAPBOS'>('ALL');
  const [filterKlasifikasi, setFilterKlasifikasi] = useState<string>('ALL');
  const [filterBulan, setFilterBulan] = useState<string>('ALL');
  const [filterTahun, setFilterTahun] = useState<string>(currentYear);
  const [searchQuery, setSearchQuery] = useState('');

  // Saved Letter Preview Modal
  const [previewEntry, setPreviewEntry] = useState<SuratAgendaEntry | null>(null);

  const liveSheetRef = useRef<HTMLDivElement | null>(null);
  const modalSheetRef = useRef<HTMLDivElement | null>(null);
  const agendaPrintRef = useRef<HTMLDivElement | null>(null);
  const agendaSheetRef = useRef<HTMLDivElement | null>(null);
  const arsipFileInputRef = useRef<HTMLInputElement | null>(null);

  const availableYears = useMemo(() => {
    const yrs = new Set<string>([currentYear]);
    suratAgenda.forEach((s) => yrs.add(String(s.tahunSurat || s.tanggalSurat.slice(0, 4))));
    return Array.from(yrs).sort((a, b) => b.localeCompare(a));
  }, [currentYear, suratAgenda]);

  const nextAgendaNoMasuk = useMemo(() => {
    const yr = Number(tanggalSurat.slice(0, 4)) || Number(currentYear);
    return (
      suratAgenda
        .filter((s) => s.jenisSurat === 'MASUK' && Number(s.tahunSurat) === yr)
        .reduce((max, s) => Math.max(max, s.nomorAgenda), 0) + 1
    );
  }, [currentYear, suratAgenda, tanggalSurat]);

  const nextAgendaNoKeluar = useMemo(() => {
    const yr = Number(tanggalSurat.slice(0, 4)) || Number(currentYear);
    return (
      suratAgenda
        .filter((s) => s.jenisSurat === 'KELUAR' && Number(s.tahunSurat) === yr)
        .reduce((max, s) => Math.max(max, s.nomorAgenda), 0) + 1
    );
  }, [currentYear, suratAgenda, tanggalSurat]);

  const generatedAutoNumber = useMemo(
    () =>
      buildOfficialLetterNumber({
        kodeKlasifikasi,
        nomorAgenda: nextAgendaNoKeluar,
        kodeSingkatSekolah: kodeSingkatSurat || 'SKL',
        tanggalSurat,
      }),
    [kodeKlasifikasi, kodeSingkatSurat, nextAgendaNoKeluar, tanggalSurat]
  );

  const effectiveIsiSurat = useMemo(() => {
    if (manualBodyOverride !== null) return manualBodyOverride;
    return activeCatalogItem.buildBody(dynamicValues, masterCtx);
  }, [activeCatalogItem, dynamicValues, manualBodyOverride, masterCtx]);

  const liveDraftEntry: SuratAgendaEntry = useMemo(
    () => ({
      id: editingId || 'DRAFT-LIVE',
      schoolKey,
      jenisSurat: 'KELUAR',
      nomorAgenda: nextAgendaNoKeluar,
      tahunSurat: Number(tanggalSurat.slice(0, 4)) || Number(currentYear),
      kodeKlasifikasi,
      nomorSurat: nomorSurat.trim() || generatedAutoNumber,
      tanggalSurat,
      tanggalAgenda,
      asalAtauTujuan: asalAtauTujuan.trim() || activeCatalogItem.tujuanDefault,
      perihal: perihal.trim() || activeCatalogItem.perihalDefault,
      sifatSurat,
      disposisiAtauPenandatangan: masterCtx.namaKepsek,
      ringkasanIsi: ringkasanIsi.trim() || activeCatalogItem.shortDesc,
      isiSuratResmi: effectiveIsiSurat,
      lampiranNama: lampiranNama.trim() || undefined,
      arsipUrl: arsipUrl.trim() || undefined,
      sumberModul: 'OPERATOR',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }),
    [
      schoolKey,
      activeCatalogItem,
      arsipUrl,
      asalAtauTujuan,
      currentYear,
      editingId,
      effectiveIsiSurat,
      generatedAutoNumber,
      kodeKlasifikasi,
      lampiranNama,
      masterCtx.namaKepsek,
      nextAgendaNoKeluar,
      nomorSurat,
      perihal,
      ringkasanIsi,
      sifatSurat,
      tanggalAgenda,
      tanggalSurat,
    ]
  );

  const filteredCatalogByCategory = useMemo(() => {
    const q = catalogSearch.trim().toLowerCase();
    return LETTER_CATEGORIES.filter((cat) => catalogCategory === 'ALL' || cat.id === catalogCategory)
      .map((cat) => ({
        category: cat,
        items: OPERATOR_LETTER_CATALOG.filter((item) => {
          if (item.category !== cat.id) return false;
          if (!q) return true;
          return (
            item.title.toLowerCase().includes(q) ||
            item.shortDesc.toLowerCase().includes(q) ||
            item.perihalDefault.toLowerCase().includes(q) ||
            item.kodeKlasifikasi.toLowerCase().includes(q)
          );
        }),
      }))
      .filter((group) => group.items.length > 0);
  }, [catalogCategory, catalogSearch]);

  const filteredAgenda = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return suratAgenda.filter((item) => {
      if (filterJenis !== 'ALL' && item.jenisSurat !== filterJenis) return false;
      if (filterSumber !== 'ALL' && item.sumberModul !== filterSumber) return false;
      if (filterKlasifikasi !== 'ALL' && item.kodeKlasifikasi !== filterKlasifikasi) return false;
      if (filterTahun !== 'ALL' && String(item.tahunSurat) !== filterTahun) return false;
      if (filterBulan !== 'ALL' && item.tanggalSurat.slice(5, 7) !== filterBulan) return false;
      if (q) {
        const hay = `${item.nomorSurat} ${item.perihal} ${item.asalAtauTujuan} ${item.ringkasanIsi}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [
    filterBulan,
    filterJenis,
    filterKlasifikasi,
    filterSumber,
    filterTahun,
    searchQuery,
    suratAgenda,
  ]);

  const openCatalogLetter = (item: OperatorLetterCatalogItem, mode: 'sample' | 'blank') => {
    setEditingId(null);
    setSelectedCatalogId(item.id);
    setKodeKlasifikasi(item.kodeKlasifikasi);
    setSifatSurat(item.sifatDefault);
    setLampiranNama(item.lampiranDefault);
    setPerihal(item.perihalDefault);
    setAsalAtauTujuan(item.tujuanDefault);
    setRingkasanIsi(item.shortDesc);
    setNomorSurat(
      buildOfficialLetterNumber({
        kodeKlasifikasi: item.kodeKlasifikasi,
        nomorAgenda: nextAgendaNoKeluar,
        kodeSingkatSekolah: kodeSingkatSurat || 'SKL',
        tanggalSurat,
      })
    );
    setDynamicValues(mode === 'sample' ? { ...item.sampleValues } : {});
    setManualBodyOverride(null);
    setShowManualBody(false);
    setFormFeedback(null);
    setActiveTab('keluar');
    setMobileBuilderPane(mode === 'sample' ? 'preview' : 'form');
  };

  const filteredPickerStudents = useMemo(() => {
    const q = studentPickerQuery.trim().toLowerCase();
    if (!q) return masterStudents.slice(0, 80);
    return masterStudents
      .filter((s) =>
        `${s.namaSiswa} ${s.nisn} ${s.nis || ''} ${s.kelasRombel}`.toLowerCase().includes(q)
      )
      .slice(0, 80);
  }, [masterStudents, studentPickerQuery]);

  const filteredPickerTeachers = useMemo(() => {
    const q = teacherPickerQuery.trim().toLowerCase();
    if (!q) return masterTeachers.slice(0, 80);
    return masterTeachers
      .filter((t) =>
        `${t.namaGuru} ${t.nikNip} ${t.mataPelajaran} ${t.pangkatGolongan || ''}`
          .toLowerCase()
          .includes(q)
      )
      .slice(0, 80);
  }, [masterTeachers, teacherPickerQuery]);

  const handleSelectStudentFromMaster = (studentId: string) => {
    const student = masterStudents.find((s) => s.id === studentId);
    if (!student) return;
    setManualBodyOverride(null);
    const ttl = formatStudentTtl(student);
    const genderLabel = formatStudentGenderLabel(student.jenisKelamin);
    const nisNisnCombined = [student.nis, student.nisn].filter(Boolean).join(' / ');

    setDynamicValues((prev) => {
      if (activeCatalogItem.id === 'dispensasi_siswa') {
        const line = `${student.namaSiswa} | ${student.nisn || '-'} | ${student.kelasRombel || '-'} | [Cabang Lomba]`;
        if (!prev.siswa1?.trim()) {
          return { ...prev, siswa1: line };
        }
        return { ...prev, siswa2: line };
      }

      return {
        ...prev,
        namaSiswa: student.namaSiswa || prev.namaSiswa || '',
        nisn: student.nisn || prev.nisn || '',
        nis: student.nis || prev.nis || '',
        nisNisn: nisNisnCombined || prev.nisNisn || '',
        kelas: student.kelasRombel || prev.kelas || '',
        kelasTujuan: student.kelasRombel || prev.kelasTujuan || '',
        ttl: ttl || prev.ttl || '',
        jenisKelamin: genderLabel || prev.jenisKelamin || 'Laki-laki',
        namaOrtu: student.namaOrangTua || prev.namaOrtu || '',
        alamat: student.alamat || prev.alamat || '',
      };
    });
    setFormFeedback({
      tone: 'success',
      text: `Data siswa "${student.namaSiswa}" berhasil diisi otomatis.`,
    });
  };

  const handleSelectTeacherFromMaster = (teacherId: string) => {
    const teacher = masterTeachers.find((t) => t.id === teacherId);
    if (!teacher) return;
    setManualBodyOverride(null);
    const pangkatStatus = [
      teacher.pangkatGolongan,
      teacher.statusKepegawaian ? `(${teacher.statusKepegawaian})` : '',
    ]
      .filter(Boolean)
      .join(' ');
    setDynamicValues((prev) => ({
      ...prev,
      namaPegawai: teacher.namaGuru || prev.namaPegawai || '',
      nipPegawai: teacher.nikNip || prev.nipPegawai || '',
      pangkatPegawai: teacher.pangkatGolongan || pangkatStatus || prev.pangkatPegawai || '',
      pangkatGol: pangkatStatus || teacher.pangkatGolongan || prev.pangkatGol || '',
      jabatanPegawai: teacher.mataPelajaran || prev.jabatanPegawai || 'Guru',
      jabatan: teacher.mataPelajaran || prev.jabatan || 'Guru',
      ...(activeCatalogItem.id === 'spt_tu' && !prev.koordinatorTu?.trim()
        ? { koordinatorTu: teacher.namaGuru }
        : {}),
    }));
    setFormFeedback({
      tone: 'success',
      text: `Data guru/PTK "${teacher.namaGuru}" berhasil diisi otomatis.`,
    });
  };

  const handleEditEntry = (entry: SuratAgendaEntry) => {
    setEditingId(entry.id);
    setKodeKlasifikasi(entry.kodeKlasifikasi || '421');
    setNomorSurat(entry.nomorSurat);
    setTanggalSurat(entry.tanggalSurat);
    setTanggalAgenda(entry.tanggalAgenda);
    setAsalAtauTujuan(entry.asalAtauTujuan);
    setPerihal(entry.perihal);
    setSifatSurat(entry.sifatSurat);
    setLampiranNama(entry.lampiranNama || '');
    setRingkasanIsi(entry.ringkasanIsi || '');
    setArsipUrl(entry.arsipUrl || '');
    setFormFeedback(null);

    if (entry.jenisSurat === 'KELUAR') {
      setManualBodyOverride(entry.isiSuratResmi || entry.ringkasanIsi || '');
      setShowManualBody(true);
      setActiveTab('keluar');
    } else {
      setActiveTab('masuk');
    }
  };

  const handleUploadArsipFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1_500_000) {
      setFormFeedback({
        tone: 'error',
        text: 'Ukuran file scan maksimal 1,5 MB. Untuk file lebih besar, tempel tautan Google Drive.',
      });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setArsipUrl(reader.result);
        setLampiranNama(file.name);
        setFormFeedback({ tone: 'success', text: `Scan "${file.name}" berhasil dilampirkan.` });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveSurat = async (jenis: SuratJenis) => {
    if (!asalAtauTujuan.trim() || !perihal.trim()) {
      setFormFeedback({
        tone: 'error',
        text: 'Lengkapi kolom Tujuan / Asal Surat dan Perihal terlebih dahulu.',
      });
      return;
    }

    const finalNoSurat =
      nomorSurat.trim() ||
      (jenis === 'KELUAR' ? generatedAutoNumber : `AGD-M/${nextAgendaNoMasuk}/${currentYear}`);

    setSaving(true);
    setFormFeedback(null);
    try {
      const existing = editingId ? suratAgenda.find((s) => s.id === editingId) : undefined;
      const result = await saveSuratAgendaToCloud(schoolKey, {
        id: editingId || undefined,
        jenisSurat: jenis,
        nomorAgenda:
          existing?.nomorAgenda ??
          (jenis === 'MASUK' ? nextAgendaNoMasuk : nextAgendaNoKeluar),
        tahunSurat: Number(tanggalSurat.slice(0, 4)) || Number(currentYear),
        kodeKlasifikasi,
        nomorSurat: finalNoSurat,
        tanggalSurat,
        tanggalAgenda,
        asalAtauTujuan: asalAtauTujuan.trim(),
        perihal: perihal.trim(),
        sifatSurat,
        disposisiAtauPenandatangan: masterCtx.namaKepsek,
        ringkasanIsi: ringkasanIsi.trim() || (jenis === 'KELUAR' ? activeCatalogItem.shortDesc : ''),
        isiSuratResmi: jenis === 'KELUAR' ? effectiveIsiSurat : undefined,
        lampiranNama: lampiranNama.trim() || undefined,
        arsipUrl: arsipUrl.trim() || undefined,
        sumberModul: existing?.sumberModul || 'OPERATOR',
      });

      onAgendaUpdated(result.suratAgenda, result.synced);
      const msg = editingId
        ? `Perubahan surat "${finalNoSurat}" berhasil disimpan ke Buku Agenda.`
        : `Surat ${jenis === 'MASUK' ? 'Masuk' : 'Keluar'} "${finalNoSurat}" berhasil disimpan ke Buku Agenda${result.synced ? ' Cloud' : ' lokal'}.`;
      setFormFeedback({ tone: 'success', text: msg });
      onNotice?.(msg);
      setEditingId(null);
    } catch (err) {
      setFormFeedback({
        tone: 'error',
        text: err instanceof Error ? err.message : 'Gagal menyimpan surat ke agenda.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteSurat = async (id: string) => {
    try {
      const result = await deleteSuratAgendaFromCloud(schoolKey, id);
      onAgendaUpdated(result.suratAgenda, result.synced);
      onNotice?.('Catatan surat dihapus dari Buku Agenda.');
    } catch (err) {
      onNotice?.(err instanceof Error ? err.message : 'Gagal menghapus catatan surat.');
    }
  };

  const handleDownloadWord = async (entry: SuratAgendaEntry) => {
    setExportingDocx(true);
    try {
      await downloadOperatorLetterDocx({
        entry,
        schoolSettings,
        kopSurat,
        paperSize,
        marginMode,
      });
      onNotice?.(`Berhasil mengunduh surat format Word (.docx) ukuran ${paperSize}.`);
    } catch (err) {
      onNotice?.(err instanceof Error ? err.message : 'Gagal mengekspor Word (.docx).');
    } finally {
      setExportingDocx(false);
    }
  };

  const selectedMonthLabel =
    BULAN_OPTIONS.find((b) => b.value === filterBulan)?.label || 'Semua Bulan';

  const stats = useMemo(() => {
    const masuk = suratAgenda.filter((s) => s.jenisSurat === 'MASUK').length;
    const keluar = suratAgenda.filter((s) => s.jenisSurat === 'KELUAR').length;
    const siapbos = suratAgenda.filter((s) => s.sumberModul === 'SIAPBOS').length;
    return { total: suratAgenda.length, masuk, keluar, siapbos };
  }, [suratAgenda]);

  return (
    <div className="space-y-5">
      {/* Header Banner */}
      <div className="no-print bg-white border border-slate-200 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-0.5 rounded bg-[#0F294A] text-white">
              <MailCheck className="w-3.5 h-3.5 text-amber-300" />
              Modul Surat-Menyurat Resmi
            </span>
            <span
              className={`inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded border ${
                cloudSynced
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                  : 'bg-amber-50 text-amber-800 border-amber-200'
              }`}
            >
              <Cloud className="w-3 h-3" />
              {cloudSynced ? 'Cloud Online Terhubung' : 'Mode Offline Lokal'}
            </span>
          </div>
          <h2 className="text-lg sm:text-xl font-bold text-[#0F294A]">
            Katalog Surat Resmi, Formulir Dinamis &amp; Buku Agenda
          </h2>
          <p className="text-xs text-slate-600">
            Pilih jenis surat sesuai kebutuhan, lihat contoh jadinya langsung, isi data seperlunya,
            lalu cetak rapi 1 halaman penuh ({paperSize} / Margin{' '}
            {marginMode === 'narrow' ? 'Sempit' : 'Normal'}) atau unduh Word (.docx) &amp; PDF.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg">
              <p className="text-[10px] font-medium text-slate-500">Katalog</p>
              <p className="text-sm font-bold font-mono tabular-nums text-[#0F294A]">
                {OPERATOR_LETTER_CATALOG.length}
              </p>
            </div>
            <div className="px-3 py-1.5 bg-emerald-50 border border-emerald-200 rounded-lg">
              <p className="text-[10px] font-medium text-emerald-700">Masuk</p>
              <p className="text-sm font-bold font-mono tabular-nums text-emerald-900">
                {stats.masuk}
              </p>
            </div>
            <div className="px-3 py-1.5 bg-blue-50 border border-blue-200 rounded-lg">
              <p className="text-[10px] font-medium text-blue-700">Keluar</p>
              <p className="text-sm font-bold font-mono tabular-nums text-blue-900">
                {stats.keluar}
              </p>
            </div>
          </div>

          {onOpenSiapbos && (
            <button
              type="button"
              onClick={onOpenSiapbos}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-amber-100 text-[#0F294A] border border-amber-300 hover:bg-amber-200 rounded-lg transition-colors"
            >
              <Landmark className="w-3.5 h-3.5" />
              <span>Buka SIAPBOS</span>
            </button>
          )}
        </div>
      </div>

      {/* Simple 3-Step Workflow Bar */}
      <ThreeStepWorkflowBar
        currentStep={
          activeTab === 'katalog'
            ? 1
            : activeTab === 'master' || activeTab === 'keluar'
              ? 2
              : 3
        }
        onStepClick={(step) => {
          if (step === 1) setActiveTab('katalog');
          else if (step === 2) setActiveTab('keluar');
          else {
            setActiveTab('keluar');
            setMobileBuilderPane('preview');
          }
        }}
      />

      {/* Navigation Tabs */}
      <div className="no-print flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        <button
          type="button"
          onClick={() => setActiveTab('katalog')}
          className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg transition-colors ${
            activeTab === 'katalog'
              ? 'bg-[#0F294A] text-white'
              : 'bg-white border border-slate-300 text-slate-700 hover:bg-slate-50'
          }`}
        >
          <FileText className="w-3.5 h-3.5" />
          <span>1. Katalog Jenis Surat ({OPERATOR_LETTER_CATALOG.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('master')}
          className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg transition-colors ${
            activeTab === 'master'
              ? 'bg-[#0F294A] text-white'
              : 'bg-white border border-slate-300 text-slate-700 hover:bg-slate-50'
          }`}
        >
          <Upload className="w-3.5 h-3.5" />
          <span>
            Upload Data Master ({masterStudents.length} Siswa · {masterTeachers.length} Guru)
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('keluar')}
          className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg transition-colors ${
            activeTab === 'keluar'
              ? 'bg-[#0F294A] text-white'
              : 'bg-white border border-slate-300 text-slate-700 hover:bg-slate-50'
          }`}
        >
          <Send className="w-3.5 h-3.5" />
          <span>2. Buat Surat Keluar</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('agenda')}
          className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg transition-colors ${
            activeTab === 'agenda'
              ? 'bg-[#0F294A] text-white'
              : 'bg-white border border-slate-300 text-slate-700 hover:bg-slate-50'
          }`}
        >
          <FileCheck className="w-3.5 h-3.5" />
          <span>Buku Agenda ({stats.total})</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setEditingId(null);
            setFormFeedback(null);
            setActiveTab('masuk');
          }}
          className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg transition-colors ${
            activeTab === 'masuk'
              ? 'bg-[#0F294A] text-white'
              : 'bg-white border border-slate-300 text-slate-700 hover:bg-slate-50'
          }`}
        >
          <Inbox className="w-3.5 h-3.5" />
          <span>Catat Surat Masuk</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('contoh')}
          className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg transition-colors ${
            activeTab === 'contoh'
              ? 'bg-emerald-700 text-white'
              : 'bg-emerald-50 border border-emerald-200 text-emerald-900 hover:bg-emerald-100'
          }`}
        >
          <Eye className="w-3.5 h-3.5" />
          <span>Bundel Contoh (9 Lembar)</span>
        </button>
      </div>

      {/* ==================== TAB 1: KATALOG JENIS SURAT (4 KATEGORI) ==================== */}
      {activeTab === 'katalog' && (
        <div className="space-y-5">
          {/* Search & Category Filter */}
          <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
            <div className="flex flex-col md:flex-row gap-3 md:items-center justify-between">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={catalogSearch}
                  onChange={(e) => setCatalogSearch(e.target.value)}
                  placeholder="Cari jenis surat (mis. SKL, pindah, tugas, undangan, SK...)"
                  className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F294A]/20"
                />
              </div>
              <p className="text-[11px] text-slate-600 flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                <span>
                  Data Kop Sekolah, NPSN &amp; Kepala Sekolah otomatis diambil &amp; terkunci dari
                  pengaturan master.
                </span>
              </p>
            </div>

            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setCatalogCategory('ALL')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  catalogCategory === 'ALL'
                    ? 'bg-[#0F294A] text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                Semua Kategori ({OPERATOR_LETTER_CATALOG.length})
              </button>
              {LETTER_CATEGORIES.map((cat) => {
                const count = OPERATOR_LETTER_CATALOG.filter((i) => i.category === cat.id).length;
                const active = catalogCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCatalogCategory(cat.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                      active
                        ? 'bg-[#0F294A] text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {cat.shortTitle} ({count})
                  </button>
                );
              })}
            </div>
          </div>

          {/* Categorized Letter Cards */}
          {filteredCatalogByCategory.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-2">
              <p className="text-sm font-semibold text-slate-700">
                Tidak ada jenis surat yang cocok dengan pencarian &ldquo;{catalogSearch}&rdquo;.
              </p>
              <button
                type="button"
                onClick={() => {
                  setCatalogSearch('');
                  setCatalogCategory('ALL');
                }}
                className="text-xs font-semibold text-[#2563EB] hover:underline"
              >
                Reset Pencarian
              </button>
            </div>
          ) : (
            filteredCatalogByCategory.map(({ category, items }) => (
              <section key={category.id} className="space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-1 border-b border-slate-200 pb-2">
                  <div>
                    <h3 className="text-sm sm:text-base font-bold text-[#0F294A]">
                      {category.title}
                    </h3>
                    <p className="text-xs text-slate-600">{category.description}</p>
                  </div>
                  <span className="text-[11px] font-semibold text-slate-500">
                    {items.length} jenis surat tersedia
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                  {items.map((item) => (
                    <article
                      key={item.id}
                      className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col justify-between gap-3 hover:border-[#0F294A]/50 hover:shadow-sm transition-all"
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded border ${category.accentBg} ${category.accentText} ${category.accentBorder}`}
                          >
                            Kode {item.kodeKlasifikasi}
                          </span>
                          <span className="text-[10px] font-medium text-slate-500">
                            {item.layoutKind === 'centered_title' ? 'Judul Tengah' : 'Format Memo'}
                            {item.hasPasfoto3x4 ? ' · Foto 3×4' : ''}
                          </span>
                        </div>
                        <h4 className="text-sm font-bold text-slate-900 leading-snug">
                          {item.title}
                        </h4>
                        <p className="text-xs text-slate-600 leading-relaxed">{item.shortDesc}</p>
                      </div>

                      <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                        <button
                          type="button"
                          onClick={() => openCatalogLetter(item, 'sample')}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Lihat Pratinjau / Contoh Hasil</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => openCatalogLetter(item, 'blank')}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-[#059669] hover:bg-emerald-700 rounded-lg transition-colors"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>Buat Surat →</span>
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            ))
          )}
        </div>
      )}

      {/* ==================== TAB 2: FORMULIR DINAMIS + PRATINJAU LANGSUNG ==================== */}
      {activeTab === 'keluar' && (
        <div className="space-y-4">
          {/* Active letter toolbar */}
          <div className="no-print bg-white border border-slate-200 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => setActiveTab('katalog')}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Ganti Jenis Surat</span>
              </button>
              <div>
                <p className="text-xs font-bold text-[#0F294A]">{activeCatalogItem.title}</p>
                <p className="text-[11px] text-slate-500">
                  Isi kolom di kiri — pratinjau resmi di kanan berubah otomatis secara langsung.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setDynamicValues({ ...activeCatalogItem.sampleValues });
                  setManualBodyOverride(null);
                  setShowManualBody(false);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 rounded-lg"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Isi Contoh Simulasi</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setDynamicValues({});
                  setManualBodyOverride(null);
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Kosongkan</span>
              </button>
            </div>
          </div>

          {/* Mobile pane toggle */}
          <div className="no-print flex lg:hidden rounded-lg border border-slate-200 bg-white p-1 gap-1">
            <button
              type="button"
              onClick={() => setMobileBuilderPane('form')}
              className={`flex-1 py-2 text-xs font-semibold rounded-md ${
                mobileBuilderPane === 'form' ? 'bg-[#0F294A] text-white' : 'text-slate-700'
              }`}
            >
              Isi Formulir Surat
            </button>
            <button
              type="button"
              onClick={() => setMobileBuilderPane('preview')}
              className={`flex-1 py-2 text-xs font-semibold rounded-md ${
                mobileBuilderPane === 'preview' ? 'bg-[#0F294A] text-white' : 'text-slate-700'
              }`}
            >
              Lihat Pratinjau ({paperSize})
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* LEFT: DYNAMIC FORM */}
            <div
              className={`no-print lg:col-span-5 bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-4 ${
                mobileBuilderPane === 'preview' ? 'hidden lg:block' : 'block'
              }`}
            >
              {formFeedback && (
                <div
                  className={`px-3 py-2 rounded-lg text-xs font-medium flex items-center gap-2 border ${
                    formFeedback.tone === 'success'
                      ? 'bg-emerald-50 text-emerald-900 border-emerald-200'
                      : 'bg-rose-50 text-rose-900 border-rose-200'
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{formFeedback.text}</span>
                </div>
              )}

              {/* Locked Master School Info */}
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#0F294A]">
                    <Lock className="w-3.5 h-3.5 text-emerald-700" />
                    <span>Identitas Master (Terkunci Otomatis)</span>
                  </span>
                  <span className="text-[10px] text-slate-500">Hanya ubah via Admin</span>
                </div>
                <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-[11px]">
                  <div className="col-span-2">
                    <span className="text-slate-500">Sekolah/Madrasah: </span>
                    <strong className="text-slate-900">{masterCtx.namaSekolah}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500">NPSN: </span>
                    <strong className="font-mono text-slate-900">{masterCtx.npsn}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500">NIP Kepsek: </span>
                    <strong className="font-mono text-slate-900">{masterCtx.nipKepsek}</strong>
                  </div>
                  <div className="col-span-2">
                    <span className="text-slate-500">Kepala Sekolah: </span>
                    <strong className="text-slate-900">{masterCtx.namaKepsek}</strong>
                  </div>
                </div>
              </div>

              {/* 1-Click Searchable Student Picker from Master Data */}
              {activeCatalogItem.usesStudentPicker && (
                <div className="rounded-lg border border-emerald-200 bg-emerald-50/60 p-3 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <label className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-950">
                      <GraduationCap className="w-4 h-4 text-emerald-700" />
                      <span>Pilih Nama Siswa (Isi Otomatis 1 Klik)</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => setActiveTab('master')}
                      className="text-[11px] font-semibold text-emerald-800 hover:underline"
                    >
                      Upload Excel Siswa
                    </button>
                  </div>
                  {masterStudents.length === 0 ? (
                    <p className="text-[11px] text-slate-600">
                      Belum ada data master siswa. Klik <strong>Upload Excel Siswa</strong> untuk
                      mengunggah sekali saja lalu pilih nama siswa otomatis.
                    </p>
                  ) : (
                    <>
                      <div className="relative">
                        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="search"
                          value={studentPickerQuery}
                          onChange={(e) => setStudentPickerQuery(e.target.value)}
                          placeholder="Ketik nama siswa, NISN, atau kelas..."
                          className="w-full pl-8 pr-2.5 py-1.5 text-xs border border-emerald-300 rounded-lg bg-white"
                        />
                      </div>
                      <select
                        value=""
                        onChange={(e) => {
                          handleSelectStudentFromMaster(e.target.value);
                        }}
                        className="w-full px-3 py-2 text-xs border border-emerald-300 rounded-lg bg-white font-medium text-slate-800"
                      >
                        <option value="">
                          -- Pilih dari {filteredPickerStudents.length} siswa untuk isi otomatis --
                        </option>
                        {filteredPickerStudents.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.namaSiswa} — {s.kelasRombel}
                            {s.nisn ? ` (NISN ${s.nisn})` : ''}
                          </option>
                        ))}
                      </select>
                    </>
                  )}
                </div>
              )}

              {/* 1-Click Searchable Teacher Picker from Master Data */}
              {activeCatalogItem.usesTeacherPicker && (
                <div className="rounded-lg border border-blue-200 bg-blue-50/60 p-3 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <label className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0F294A]">
                      <Users className="w-4 h-4 text-blue-700" />
                      <span>Pilih Nama Guru / PTK (Isi Otomatis 1 Klik)</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => setActiveTab('master')}
                      className="text-[11px] font-semibold text-blue-800 hover:underline"
                    >
                      Upload Excel Guru
                    </button>
                  </div>
                  {masterTeachers.length === 0 ? (
                    <p className="text-[11px] text-slate-600">
                      Belum ada data master guru/PTK. Klik <strong>Upload Excel Guru</strong> untuk
                      mengunggah sekali saja lalu pilih nama guru otomatis.
                    </p>
                  ) : (
                    <>
                      <div className="relative">
                        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="search"
                          value={teacherPickerQuery}
                          onChange={(e) => setTeacherPickerQuery(e.target.value)}
                          placeholder="Ketik nama guru, NIP/NUPTK, atau mapel..."
                          className="w-full pl-8 pr-2.5 py-1.5 text-xs border border-blue-300 rounded-lg bg-white"
                        />
                      </div>
                      <select
                        value=""
                        onChange={(e) => handleSelectTeacherFromMaster(e.target.value)}
                        className="w-full px-3 py-2 text-xs border border-blue-300 rounded-lg bg-white font-medium text-slate-800"
                      >
                        <option value="">
                          -- Pilih dari {filteredPickerTeachers.length} guru/PTK untuk isi otomatis --
                        </option>
                        {filteredPickerTeachers.map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.namaGuru}
                            {t.nikNip ? ` (${t.nikNip})` : ''}
                            {t.mataPelajaran ? ` — ${t.mataPelajaran}` : ''}
                          </option>
                        ))}
                      </select>
                    </>
                  )}
                </div>
              )}

              {/* Standard Header Fields */}
              <div className="grid grid-cols-2 gap-3 pt-1 border-t border-slate-100">
                <div className="col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Nomor Surat Resmi
                  </label>
                  <input
                    type="text"
                    value={nomorSurat}
                    onChange={(e) => setNomorSurat(e.target.value)}
                    placeholder={generatedAutoNumber}
                    className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Tanggal Surat
                  </label>
                  <input
                    type="date"
                    value={tanggalSurat}
                    onChange={(e) => setTanggalSurat(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Sifat</label>
                  <select
                    value={sifatSurat}
                    onChange={(e) => setSifatSurat(e.target.value as SuratSifat)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="Biasa">Biasa</option>
                    <option value="Penting">Penting</option>
                    <option value="Segera">Segera</option>
                    <option value="Rahasia">Rahasia</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Lampiran
                  </label>
                  <input
                    type="text"
                    value={lampiranNama}
                    onChange={(e) => setLampiranNama(e.target.value)}
                    placeholder="-"
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Kode Klasifikasi
                  </label>
                  <select
                    value={kodeKlasifikasi}
                    onChange={(e) => setKodeKlasifikasi(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                  >
                    {SURAT_KLASIFIKASI_OPTIONS.map((opt) => (
                      <option key={opt.code} value={opt.code}>
                        {opt.code}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Tujuan / Penerima Surat
                  </label>
                  <input
                    type="text"
                    value={asalAtauTujuan}
                    onChange={(e) => setAsalAtauTujuan(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                  />
                </div>
                <div className="col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Perihal / Hal
                  </label>
                  <input
                    type="text"
                    value={perihal}
                    onChange={(e) => setPerihal(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              {/* Dynamic Specific Fields for Selected Letter Type */}
              <div className="grid grid-cols-2 gap-3 pt-3 border-t border-slate-200">
                <p className="col-span-2 text-xs font-bold text-[#0F294A]">
                  Detail Khusus: {activeCatalogItem.title}
                </p>
                {activeCatalogItem.fields.map((field) => (
                  <div
                    key={field.key}
                    className={field.colSpan === 2 ? 'col-span-2' : 'col-span-2 sm:col-span-1'}
                  >
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      {field.label}
                    </label>
                    {field.type === 'textarea' ? (
                      <textarea
                        rows={field.rows || 2}
                        value={dynamicValues[field.key] ?? ''}
                        onChange={(e) => {
                          setManualBodyOverride(null);
                          setDynamicValues((prev) => ({ ...prev, [field.key]: e.target.value }));
                        }}
                        placeholder={field.placeholder}
                        className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                      />
                    ) : field.type === 'select' ? (
                      <select
                        value={dynamicValues[field.key] ?? field.options?.[0] ?? ''}
                        onChange={(e) => {
                          setManualBodyOverride(null);
                          setDynamicValues((prev) => ({ ...prev, [field.key]: e.target.value }));
                        }}
                        className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                      >
                        {(field.options || []).map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        type={field.type === 'date' ? 'date' : 'text'}
                        value={dynamicValues[field.key] ?? ''}
                        onChange={(e) => {
                          setManualBodyOverride(null);
                          setDynamicValues((prev) => ({ ...prev, [field.key]: e.target.value }));
                        }}
                        placeholder={field.placeholder}
                        className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                      />
                    )}
                    {field.helper && (
                      <p className="mt-0.5 text-[10px] text-slate-500">{field.helper}</p>
                    )}
                  </div>
                ))}
              </div>

              {/* Optional Collapsible Manual Redaksi Override */}
              <div className="pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowManualBody((v) => !v)}
                  className="text-xs font-semibold text-slate-600 hover:text-[#0F294A] hover:underline"
                >
                  {showManualBody
                    ? '▾ Sembunyikan Edit Redaksi Manual'
                    : '▸ Ubah Redaksi Manual (Opsional / Lanjutan)'}
                </button>
                {showManualBody && (
                  <div className="mt-2 space-y-1.5">
                    <textarea
                      rows={8}
                      value={effectiveIsiSurat}
                      onChange={(e) => setManualBodyOverride(e.target.value)}
                      className="w-full px-3 py-2 text-[11px] font-mono border border-slate-300 rounded-lg leading-relaxed"
                    />
                    {manualBodyOverride !== null && (
                      <button
                        type="button"
                        onClick={() => setManualBodyOverride(null)}
                        className="text-[11px] font-semibold text-blue-700 hover:underline"
                      >
                        Kembalikan sinkronisasi otomatis ke formulir di atas
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* Save to Cloud */}
              <div className="pt-3 border-t border-slate-200 flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void handleSaveSurat('KELUAR')}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-bold text-white bg-[#0F294A] hover:bg-[#173B69] rounded-lg disabled:opacity-60"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{saving ? 'Menyimpan...' : 'Simpan ke Buku Agenda Cloud'}</span>
                </button>
              </div>
              <p className="text-[10.5px] text-slate-500">
                Data hanya dipakai untuk mencetak surat sekolah Anda &amp; tersimpan aman di akun
                Anda — tidak dibagikan ke pihak lain.
              </p>
            </div>

            {/* RIGHT: STICKY LIVE OFFICIAL PREVIEW + PENGATURAN PRINT */}
            <div
              className={`lg:col-span-7 space-y-3 lg:sticky lg:top-20 ${
                mobileBuilderPane === 'form' ? 'hidden lg:block' : 'block'
              }`}
            >
              {/* Pengaturan Print Bar */}
              <div className="no-print bg-white border border-slate-200 rounded-xl p-3 flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-bold text-[#0F294A]">Pengaturan Print:</span>
                  <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-[11px]">
                    <button
                      type="button"
                      onClick={() => updatePaperSize('A4')}
                      className={`px-2.5 py-1 rounded-md font-semibold ${
                        paperSize === 'A4'
                          ? 'bg-[#0F294A] text-white'
                          : 'text-slate-700 hover:bg-slate-200/70'
                      }`}
                    >
                      A4
                    </button>
                    <button
                      type="button"
                      onClick={() => updatePaperSize('F4')}
                      className={`px-2.5 py-1 rounded-md font-semibold ${
                        paperSize === 'F4'
                          ? 'bg-[#0F294A] text-white'
                          : 'text-slate-700 hover:bg-slate-200/70'
                      }`}
                    >
                      F4 Folio
                    </button>
                  </div>
                  <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-[11px]">
                    <button
                      type="button"
                      onClick={() => setMarginMode('normal')}
                      className={`px-2.5 py-1 rounded-md font-semibold ${
                        marginMode === 'normal'
                          ? 'bg-emerald-700 text-white'
                          : 'text-slate-700 hover:bg-slate-200/70'
                      }`}
                    >
                      Margin Normal
                    </button>
                    <button
                      type="button"
                      onClick={() => setMarginMode('narrow')}
                      className={`px-2.5 py-1 rounded-md font-semibold ${
                        marginMode === 'narrow'
                          ? 'bg-emerald-700 text-white'
                          : 'text-slate-700 hover:bg-slate-200/70'
                      }`}
                    >
                      Sempit (Pas 1 Hal.)
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      printSchoolDocument(
                        liveSheetRef.current,
                        `Surat_${activeCatalogItem.id}_${paperSize}`,
                        paperSize,
                        onNotice,
                        marginMode
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[#0F294A] text-white rounded-lg hover:bg-[#173B69]"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Cetak {paperSize}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (liveSheetRef.current) {
                        void downloadSchoolDocumentPdf(
                          liveSheetRef.current,
                          `Surat_${activeCatalogItem.id}_${paperSize}`,
                          paperSize,
                          { marginMode }
                        );
                      }
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-amber-400 text-[#0F294A] rounded-lg hover:bg-amber-300"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>PDF</span>
                  </button>
                  <button
                    type="button"
                    disabled={exportingDocx}
                    onClick={() => void handleDownloadWord(liveDraftEntry)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-60"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>{exportingDocx ? 'Menyusun...' : 'Word (.docx)'}</span>
                  </button>
                </div>
              </div>

              {/* Live Rendered Official Paper Sheet */}
              <div className="bg-slate-200/70 border border-slate-300 rounded-xl p-3 sm:p-5 overflow-x-auto">
                <div ref={liveSheetRef} className="print-container">
                  <OperatorLetterLiveSheet
                    entry={liveDraftEntry}
                    schoolSettings={schoolSettings}
                    kopSurat={kopSurat}
                    paperSize={paperSize}
                    marginMode={marginMode}
                    compactPreview
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================== TAB 3: CATAT SURAT MASUK ==================== */}
      {activeTab === 'masuk' && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void handleSaveSurat('MASUK');
          }}
          className="no-print bg-white border border-slate-200 rounded-xl p-5 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div>
              <h3 className="text-sm font-bold text-[#0F294A]">
                {editingId ? 'Edit Catatan Surat Masuk' : 'Pencatatan Surat Masuk Baru'}
              </h3>
              <p className="text-xs text-slate-600">
                Nomor Urut Agenda Berikutnya:{' '}
                <strong className="font-mono text-[#0F294A]">
                  {String(nextAgendaNoMasuk).padStart(3, '0')}
                </strong>
              </p>
            </div>
          </div>

          {formFeedback && (
            <div
              className={`px-3.5 py-2.5 rounded-lg text-xs font-medium flex items-center gap-2 border ${
                formFeedback.tone === 'success'
                  ? 'bg-emerald-50 text-emerald-900 border-emerald-200'
                  : 'bg-rose-50 text-rose-900 border-rose-200'
              }`}
            >
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{formFeedback.text}</span>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Klasifikasi Arsip
              </label>
              <select
                value={kodeKlasifikasi}
                onChange={(e) => setKodeKlasifikasi(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
              >
                {SURAT_KLASIFIKASI_OPTIONS.map((opt) => (
                  <option key={opt.code} value={opt.code}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Nomor Surat Masuk
              </label>
              <input
                type="text"
                value={nomorSurat}
                onChange={(e) => setNomorSurat(e.target.value)}
                placeholder="Contoh: 421/102/Disdik/2026"
                className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Tanggal Surat
              </label>
              <input
                type="date"
                value={tanggalSurat}
                onChange={(e) => setTanggalSurat(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Asal / Pengirim Surat
              </label>
              <input
                type="text"
                value={asalAtauTujuan}
                onChange={(e) => setAsalAtauTujuan(e.target.value)}
                placeholder="Dinas Pendidikan / Kemenag / Instansi"
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Tanggal Diterima
              </label>
              <input
                type="date"
                value={tanggalAgenda}
                onChange={(e) => setTanggalAgenda(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Sifat</label>
              <select
                value={sifatSurat}
                onChange={(e) => setSifatSurat(e.target.value as SuratSifat)}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
              >
                <option value="Biasa">Biasa</option>
                <option value="Penting">Penting</option>
                <option value="Segera">Segera</option>
                <option value="Rahasia">Rahasia</option>
              </select>
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">Perihal</label>
              <input
                type="text"
                value={perihal}
                onChange={(e) => setPerihal(e.target.value)}
                placeholder="Contoh: Undangan Rapat Koordinasi Pengelolaan Dana BOSP"
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Lampiran (Opsional)
              </label>
              <input
                type="text"
                value={lampiranNama}
                onChange={(e) => setLampiranNama(e.target.value)}
                placeholder="1 Berkas Undangan.pdf"
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
            </div>
            <div className="md:col-span-3">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Ringkasan Isi / Disposisi
              </label>
              <textarea
                rows={2}
                value={ringkasanIsi}
                onChange={(e) => setRingkasanIsi(e.target.value)}
                placeholder="Catatan singkat isi surat atau instruksi disposisi..."
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
            </div>
            <div className="md:col-span-3 bg-slate-50 border border-slate-200 rounded-lg p-3 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                  <Paperclip className="w-3.5 h-3.5 text-[#0F294A]" />
                  <span>Arsip Scan PDF / Tautan Digital (Opsional)</span>
                </label>
                <div>
                  <input
                    ref={arsipFileInputRef}
                    type="file"
                    accept=".pdf,image/*"
                    onChange={handleUploadArsipFile}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => arsipFileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold text-[#0F294A] bg-white border border-slate-300 hover:bg-slate-100 rounded"
                  >
                    <Upload className="w-3 h-3" />
                    <span>Unggah Scan PDF/Foto</span>
                  </button>
                </div>
              </div>
              <input
                type="text"
                value={arsipUrl}
                onChange={(e) => setArsipUrl(e.target.value)}
                placeholder="Tempel tautan Google Drive / Cloud..."
                className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded bg-white font-mono"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setActiveTab('agenda')}
              className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
            >
              Lihat Buku Agenda
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-semibold text-white bg-[#0F294A] hover:bg-[#173B69] rounded-lg disabled:opacity-60"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{saving ? 'Menyimpan...' : 'Simpan Surat Masuk'}</span>
            </button>
          </div>
        </form>
      )}

      {/* ==================== TAB 4: BUKU AGENDA ==================== */}
      {activeTab === 'agenda' && (
        <div className="space-y-4">
          <div className="no-print bg-white border border-slate-200 rounded-xl p-4 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
              <div className="lg:col-span-2 relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari nomor surat, perihal, atau instansi..."
                  className="w-full pl-8 pr-3 py-2 text-xs border border-slate-300 rounded-lg"
                />
              </div>
              <select
                value={filterJenis}
                onChange={(e) => setFilterJenis(e.target.value as 'ALL' | SuratJenis)}
                className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
              >
                <option value="ALL">Semua (Masuk &amp; Keluar)</option>
                <option value="MASUK">Surat Masuk Saja</option>
                <option value="KELUAR">Surat Keluar Saja</option>
              </select>
              <select
                value={filterKlasifikasi}
                onChange={(e) => setFilterKlasifikasi(e.target.value)}
                className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
              >
                <option value="ALL">Semua Klasifikasi</option>
                {SURAT_KLASIFIKASI_OPTIONS.map((opt) => (
                  <option key={opt.code} value={opt.code}>
                    {opt.label}
                  </option>
                ))}
              </select>
              <select
                value={filterBulan}
                onChange={(e) => setFilterBulan(e.target.value)}
                className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
              >
                {BULAN_OPTIONS.map((b) => (
                  <option key={b.value} value={b.value}>
                    {b.label}
                  </option>
                ))}
              </select>
              <div className="flex gap-2">
                <select
                  value={filterTahun}
                  onChange={(e) => setFilterTahun(e.target.value)}
                  className="flex-1 px-2.5 py-2 text-xs border border-slate-300 rounded-lg bg-white font-mono"
                >
                  <option value="ALL">Semua Thn</option>
                  {availableYears.map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </select>
                <select
                  value={filterSumber}
                  onChange={(e) =>
                    setFilterSumber(e.target.value as 'ALL' | 'OPERATOR' | 'SIAPBOS')
                  }
                  className="flex-1 px-2.5 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                >
                  <option value="ALL">Semua</option>
                  <option value="OPERATOR">Operator</option>
                  <option value="SIAPBOS">SIAPBOS</option>
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
              <p className="text-xs text-slate-600">
                Menampilkan <strong className="font-mono">{filteredAgenda.length}</strong> surat (
                {selectedMonthLabel} {filterTahun === 'ALL' ? '' : filterTahun}).
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => exportBukuAgendaExcel(filteredAgenda, schoolSettings.namaSekolah)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 rounded-lg"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  <span>Excel (.xlsx)</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    printSchoolDocument(
                      agendaPrintRef.current,
                      `Buku_Agenda_Surat_${filterTahun}`,
                      paperSize,
                      onNotice,
                      marginMode
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0F294A] bg-white border border-slate-300 hover:bg-slate-50 rounded-lg"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Cetak {paperSize}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (agendaSheetRef.current) {
                      void downloadSchoolDocumentPdf(
                        agendaSheetRef.current,
                        `Buku_Agenda_Surat_${filterTahun}`,
                        paperSize,
                        { marginMode }
                      );
                    }
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#0F294A] hover:bg-[#173B69] rounded-lg"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Unduh PDF</span>
                </button>
              </div>
            </div>
          </div>

          <div className="no-print bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-700">
                    <th className="py-2.5 px-3 text-left font-semibold w-16">Agenda</th>
                    <th className="py-2.5 px-3 text-left font-semibold w-24">Jenis</th>
                    <th className="py-2.5 px-3 text-left font-semibold">Nomor &amp; Tanggal</th>
                    <th className="py-2.5 px-3 text-left font-semibold">Asal / Tujuan</th>
                    <th className="py-2.5 px-3 text-left font-semibold">Perihal &amp; Sumber</th>
                    <th className="py-2.5 px-3 text-right font-semibold w-28">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredAgenda.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-10 px-4 text-center text-slate-500">
                        <p className="font-semibold text-slate-700">
                          Belum ada arsip surat pada periode ini.
                        </p>
                        <button
                          type="button"
                          onClick={() => setActiveTab('katalog')}
                          className="mt-2 inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-[#059669] hover:bg-emerald-700 rounded-lg"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          <span>Pilih Jenis Surat di Katalog →</span>
                        </button>
                      </td>
                    </tr>
                  ) : (
                    filteredAgenda.map((item) => (
                      <tr
                        key={item.id}
                        className="border-b border-slate-100 hover:bg-slate-50/70 align-top"
                      >
                        <td className="py-2.5 px-3 font-mono font-bold text-[#0F294A]">
                          #{String(item.nomorAgenda).padStart(3, '0')}
                        </td>
                        <td className="py-2.5 px-3">
                          <span
                            className={`inline-block text-[10px] font-semibold px-2 py-0.5 rounded ${
                              item.jenisSurat === 'MASUK'
                                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                : 'bg-blue-50 text-blue-800 border border-blue-200'
                            }`}
                          >
                            {item.jenisSurat === 'MASUK' ? 'Masuk' : 'Keluar'}
                          </span>
                        </td>
                        <td className="py-2.5 px-3">
                          <div className="font-mono font-semibold text-slate-900">
                            {item.nomorSurat}
                          </div>
                          <div className="text-[11px] text-slate-500">{item.tanggalSurat}</div>
                        </td>
                        <td className="py-2.5 px-3 text-slate-800">{item.asalAtauTujuan}</td>
                        <td className="py-2.5 px-3">
                          <div className="font-semibold text-slate-900">{item.perihal}</div>
                          <div className="text-[11px] text-slate-500">{item.ringkasanIsi}</div>
                        </td>
                        <td className="py-2.5 px-3 text-right whitespace-nowrap space-x-1">
                          {item.jenisSurat === 'KELUAR' && (
                            <>
                              <button
                                type="button"
                                onClick={() => setPreviewEntry(item)}
                                title="Pratinjau & Cetak"
                                className="p-1 text-blue-700 hover:bg-blue-50 rounded"
                              >
                                <Eye className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleDownloadWord(item)}
                                title="Unduh Word (.docx)"
                                className="p-1 text-indigo-700 hover:bg-indigo-50 rounded"
                              >
                                <FileText className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}
                          <button
                            type="button"
                            onClick={() => handleEditEntry(item)}
                            title="Edit Surat"
                            className="p-1 text-slate-700 hover:bg-slate-100 rounded"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDeleteSurat(item.id)}
                            title="Hapus"
                            className="p-1 text-rose-600 hover:bg-rose-50 rounded"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Printable Agenda Sheet */}
          <div ref={agendaPrintRef} className="hidden print:block">
            <div ref={agendaSheetRef} className="a4-sheet bg-white p-8 space-y-4">
              <div className="text-center border-b-2 border-slate-900 pb-2">
                <p className="text-sm font-bold uppercase">{masterCtx.namaSekolah}</p>
                <h3 className="text-xs font-bold uppercase mt-1">
                  BUKU AGENDA SURAT {filterJenis === 'ALL' ? 'MASUK DAN KELUAR' : filterJenis}
                </h3>
                <p className="text-[11px] text-slate-600">
                  Periode: {selectedMonthLabel} {filterTahun === 'ALL' ? '' : filterTahun}
                </p>
              </div>
              <table className="doc-table w-full border-collapse border border-slate-800 text-[10px]">
                <thead>
                  <tr className="bg-slate-100">
                    <th className="border border-slate-800 p-1">No</th>
                    <th className="border border-slate-800 p-1">Jenis</th>
                    <th className="border border-slate-800 p-1">Nomor &amp; Tanggal</th>
                    <th className="border border-slate-800 p-1">Asal / Tujuan</th>
                    <th className="border border-slate-800 p-1">Perihal</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredAgenda.map((item) => (
                    <tr key={`p-${item.id}`}>
                      <td className="border border-slate-800 p-1 text-center font-mono">
                        {String(item.nomorAgenda).padStart(3, '0')}
                      </td>
                      <td className="border border-slate-800 p-1">{item.jenisSurat}</td>
                      <td className="border border-slate-800 p-1">
                        {item.nomorSurat} ({item.tanggalSurat})
                      </td>
                      <td className="border border-slate-800 p-1">{item.asalAtauTujuan}</td>
                      <td className="border border-slate-800 p-1">{item.perihal}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <footer className="print-avoid-break break-inside-avoid pt-6 flex justify-end text-xs">
                <div className="w-56">
                  <p>
                    {blankOr(schoolSettings.kotaTempatCetak, 'Tempat')},{' '}
                    {formatIndonesianDate(todayIso)}
                  </p>
                  <p className="font-semibold">{masterCtx.kepalaLabel},</p>
                  <div className="h-12" />
                  <p className="font-bold underline">{masterCtx.namaKepsek}</p>
                  <p className="font-mono text-[10px]">NIP. {masterCtx.nipKepsek}</p>
                </div>
              </footer>
            </div>
          </div>
        </div>
      )}

      {/* ==================== TAB 5: BUNDEL CONTOH 9 LEMBAR ==================== */}
      {activeTab === 'contoh' && (
        <OperatorSamplePackView
          key={sampleFocusTab}
          defaultSubTab={sampleFocusTab}
          onUseTemplate={(subTab) => {
            const catId = SAMPLE_SUBTAB_TO_CATALOG[subTab] || 'surat_tugas';
            const found = getCatalogItemById(catId) || OPERATOR_LETTER_CATALOG[0];
            setSampleFocusTab(subTab);
            openCatalogLetter(found, 'sample');
          }}
        />
      )}

      {/* ==================== TAB 6: UPLOAD DATA MASTER SISWA & GURU ==================== */}
      {activeTab === 'master' && (
        <MasterDataUploadPanel
          onGoToLetters={() => setActiveTab('katalog')}
          onNotice={onNotice}
        />
      )}

      {/* ==================== MODAL PREVIEW SURAT TERSIMPAN ==================== */}
      {previewEntry && (
        <div className="fixed inset-0 z-50 bg-slate-900/75 flex flex-col overflow-hidden">
          <div className="no-print bg-[#0F294A] text-white px-5 py-3 flex flex-wrap items-center justify-between gap-3 shrink-0 border-b border-white/10">
            <div>
              <h4 className="text-sm font-bold">
                Pratinjau Surat Resmi — {previewEntry.nomorSurat}
              </h4>
              <p className="text-[11px] text-slate-300">
                {previewEntry.perihal} · {previewEntry.asalAtauTujuan}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded bg-white/10 p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => updatePaperSize('A4')}
                  className={`px-2 py-1 rounded font-semibold ${
                    paperSize === 'A4' ? 'bg-amber-400 text-[#0F294A]' : 'text-white'
                  }`}
                >
                  A4
                </button>
                <button
                  type="button"
                  onClick={() => updatePaperSize('F4')}
                  className={`px-2 py-1 rounded font-semibold ${
                    paperSize === 'F4' ? 'bg-amber-400 text-[#0F294A]' : 'text-white'
                  }`}
                >
                  F4
                </button>
              </div>
              <div className="inline-flex rounded bg-white/10 p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setMarginMode('normal')}
                  className={`px-2 py-1 rounded font-semibold ${
                    marginMode === 'normal' ? 'bg-emerald-400 text-[#0F294A]' : 'text-white'
                  }`}
                >
                  Normal
                </button>
                <button
                  type="button"
                  onClick={() => setMarginMode('narrow')}
                  className={`px-2 py-1 rounded font-semibold ${
                    marginMode === 'narrow' ? 'bg-emerald-400 text-[#0F294A]' : 'text-white'
                  }`}
                >
                  Sempit
                </button>
              </div>
              <button
                type="button"
                onClick={() =>
                  printSchoolDocument(
                    modalSheetRef.current,
                    `Surat_${previewEntry.nomorAgenda}_${previewEntry.tahunSurat}`,
                    paperSize,
                    onNotice,
                    marginMode
                  )
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-white text-[#0F294A] rounded-lg hover:bg-slate-100"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Cetak</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  if (modalSheetRef.current) {
                    void downloadSchoolDocumentPdf(
                      modalSheetRef.current,
                      `Surat_${previewEntry.nomorAgenda}_${previewEntry.tahunSurat}`,
                      paperSize,
                      { marginMode }
                    );
                  }
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-amber-400 text-[#0F294A] rounded-lg hover:bg-amber-300"
              >
                <Download className="w-3.5 h-3.5" />
                <span>PDF</span>
              </button>
              <button
                type="button"
                disabled={exportingDocx}
                onClick={() => void handleDownloadWord(previewEntry)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-blue-500 text-white rounded-lg hover:bg-blue-400"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Word (.docx)</span>
              </button>
              <button
                type="button"
                onClick={() => setPreviewEntry(null)}
                className="p-1.5 text-slate-300 hover:text-white rounded-lg hover:bg-white/10"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-6 bg-slate-100">
            <div ref={modalSheetRef} className="print-container max-w-[760px] mx-auto">
              <OperatorLetterLiveSheet
                entry={previewEntry}
                schoolSettings={schoolSettings}
                kopSurat={kopSurat}
                paperSize={paperSize}
                marginMode={marginMode}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
