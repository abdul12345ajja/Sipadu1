-- ============================================================================
-- SIPADU.MY.ID - RELATIONAL SCHEMA & CLOUD MIGRATION (PostgreSQL / Supabase)
-- Modul: Operator Sekolah (Surat Masuk & Surat Keluar) + SIAPBOS (Dana BOSP)
-- Tanggal: 2026-12-14
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. MASTER PROFIL SEKOLAH & PENGATURAN BOSP
CREATE TABLE IF NOT EXISTS public.school_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_key TEXT NOT NULL UNIQUE, -- Format: 'npsn:12345678' atau 'acct:<userId>'
  npsn VARCHAR(16) NOT NULL DEFAULT '',
  nama_sekolah TEXT NOT NULL DEFAULT '',
  jenjang VARCHAR(16) NOT NULL DEFAULT 'SD',
  alamat_sekolah TEXT NOT NULL DEFAULT '',
  desa_kelurahan TEXT NOT NULL DEFAULT '',
  kecamatan TEXT NOT NULL DEFAULT '',
  kota_kabupaten TEXT NOT NULL DEFAULT '',
  provinsi TEXT NOT NULL DEFAULT '',
  tahun_anggaran INTEGER NOT NULL DEFAULT 2026,
  tahap_bosp VARCHAR(16) NOT NULL DEFAULT 'Tahap 1' CHECK (tahap_bosp IN ('Tahap 1', 'Tahap 2')),
  pagu_bosp_tahunan BIGINT NOT NULL DEFAULT 0 CHECK (pagu_bosp_tahunan >= 0),
  penerimaan_tahap_1 BIGINT NOT NULL DEFAULT 0 CHECK (penerimaan_tahap_1 >= 0),
  penerimaan_tahap_2 BIGINT NOT NULL DEFAULT 0 CHECK (penerimaan_tahap_2 >= 0),
  saldo_awal_tunai BIGINT NOT NULL DEFAULT 0,
  saldo_awal_bank BIGINT NOT NULL DEFAULT 0,
  kepala_sekolah_nama TEXT NOT NULL DEFAULT '',
  kepala_sekolah_nip VARCHAR(32) NOT NULL DEFAULT '',
  bendahara_bos_nama TEXT NOT NULL DEFAULT '',
  bendahara_bos_nip VARCHAR(32) NOT NULL DEFAULT '',
  pengurus_barang_nama TEXT NOT NULL DEFAULT '',
  pengurus_barang_nip VARCHAR(32) NOT NULL DEFAULT '',
  komite_sekolah_nama TEXT NOT NULL DEFAULT '',
  kode_singkat_surat VARCHAR(32) NOT NULL DEFAULT 'SEK',
  kop_surat_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_school_profiles_npsn ON public.school_profiles (npsn);

-- 2. MASTER PEGAWAI / GURU / PENERIMA HONOR & SPPD
CREATE TABLE IF NOT EXISTS public.pegawai_guru (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_key TEXT NOT NULL REFERENCES public.school_profiles(school_key) ON DELETE CASCADE,
  nama TEXT NOT NULL,
  nip_nuptk VARCHAR(32) NOT NULL DEFAULT '',
  jabatan TEXT NOT NULL DEFAULT 'Guru',
  golongan VARCHAR(24) NOT NULL DEFAULT 'III/a',
  status_asn VARCHAR(16) NOT NULL DEFAULT 'ASN' CHECK (status_asn IN ('ASN', 'NON_ASN')),
  npwp VARCHAR(32) NOT NULL DEFAULT '',
  bank_name VARCHAR(64) NOT NULL DEFAULT 'Bank BPD / BRI',
  no_rekening VARCHAR(48) NOT NULL DEFAULT '',
  honor_default BIGINT NOT NULL DEFAULT 0 CHECK (honor_default >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_pegawai_guru_school ON public.pegawai_guru (school_key);

-- 3. MASTER REKANAN / VENDOR PENYEDIA BARANG & JASA
CREATE TABLE IF NOT EXISTS public.rekanan_vendor (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_key TEXT NOT NULL REFERENCES public.school_profiles(school_key) ON DELETE CASCADE,
  nama_toko TEXT NOT NULL,
  nama_pemilik TEXT NOT NULL DEFAULT '',
  alamat TEXT NOT NULL DEFAULT '',
  npwp VARCHAR(32) NOT NULL DEFAULT '',
  no_ktp VARCHAR(32) NOT NULL DEFAULT '',
  bank_name VARCHAR(64) NOT NULL DEFAULT '',
  no_rekening VARCHAR(48) NOT NULL DEFAULT '',
  no_telepon VARCHAR(32) NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_rekanan_vendor_school ON public.rekanan_vendor (school_key);

-- 4. RKAS & HASIL IMPOR ARKAS / e-RKAM
CREATE TABLE IF NOT EXISTS public.arkas_rkas_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_key TEXT NOT NULL REFERENCES public.school_profiles(school_key) ON DELETE CASCADE,
  tahun_anggaran INTEGER NOT NULL DEFAULT 2026,
  tahap_bosp VARCHAR(16) NOT NULL DEFAULT 'Tahap 1',
  kode_program_snp VARCHAR(32) NOT NULL DEFAULT '',
  komponen_bosp TEXT NOT NULL,
  kode_rekening VARCHAR(48) NOT NULL,
  uraian_kegiatan TEXT NOT NULL,
  volume NUMERIC(12,2) NOT NULL DEFAULT 1 CHECK (volume >= 0),
  satuan VARCHAR(32) NOT NULL DEFAULT 'Paket',
  harga_satuan BIGINT NOT NULL DEFAULT 0 CHECK (harga_satuan >= 0),
  total_anggaran BIGINT GENERATED ALWAYS AS (ROUND(volume * harga_satuan)::BIGINT) STORED,
  sumber_impor VARCHAR(24) NOT NULL DEFAULT 'MANUAL' CHECK (sumber_impor IN ('MANUAL', 'ARKAS_EXCEL', 'ERKAM_EXCEL')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_arkas_rkas_school_tahun ON public.arkas_rkas_items (school_key, tahun_anggaran);

-- 5. TRANSAKSI TUNGGAL SIAPBOS (SINGLE-INPUT MULTI-OUTPUT ENGINE)
CREATE TABLE IF NOT EXISTS public.bosp_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_key TEXT NOT NULL REFERENCES public.school_profiles(school_key) ON DELETE CASCADE,
  nomor_bukti VARCHAR(64) NOT NULL,
  tanggal_transaksi DATE NOT NULL,
  tahun_anggaran INTEGER NOT NULL DEFAULT 2026,
  tahap_bosp VARCHAR(16) NOT NULL DEFAULT 'Tahap 1' CHECK (tahap_bosp IN ('Tahap 1', 'Tahap 2')),
  jenis_transaksi VARCHAR(32) NOT NULL CHECK (
    jenis_transaksi IN ('BELANJA_BARANG', 'JASA_PEMELIHARAAN', 'HONORARIUM', 'PERJALANAN_DINAS', 'KEGIATAN_RAPAT')
  ),
  komponen_bosp TEXT NOT NULL,
  kode_rekening VARCHAR(48) NOT NULL DEFAULT '',
  rkas_item_id UUID NULL REFERENCES public.arkas_rkas_items(id) ON DELETE SET NULL,
  rekanan_id UUID NULL REFERENCES public.rekanan_vendor(id) ON DELETE SET NULL,
  pegawai_id UUID NULL REFERENCES public.pegawai_guru(id) ON DELETE SET NULL,
  uraian_kegiatan TEXT NOT NULL,
  metode_pembayaran VARCHAR(16) NOT NULL DEFAULT 'TUNAI' CHECK (metode_pembayaran IN ('TUNAI', 'BANK')),
  nominal_bruto BIGINT NOT NULL DEFAULT 0 CHECK (nominal_bruto >= 0),
  mode_ppn VARCHAR(16) NOT NULL DEFAULT 'INCLUSIVE' CHECK (mode_ppn IN ('INCLUSIVE', 'EXCLUSIVE', 'BEBAS')),
  ppn_rate SMALLINT NOT NULL DEFAULT 11 CHECK (ppn_rate IN (0, 11, 12)),
  nominal_dpp BIGINT NOT NULL DEFAULT 0,
  nominal_ppn BIGINT NOT NULL DEFAULT 0,
  nominal_pph21 BIGINT NOT NULL DEFAULT 0,
  nominal_pph22 BIGINT NOT NULL DEFAULT 0,
  nominal_pph23 BIGINT NOT NULL DEFAULT 0,
  nominal_netto BIGINT NOT NULL DEFAULT 0,
  rekanan_ber_npwp BOOLEAN NOT NULL DEFAULT TRUE,
  rincian_items_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  honorarium_list_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  sppd_detail_json JSONB NULL,
  kegiatan_rapat_json JSONB NULL,
  dokumentasi_photos_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  checklist_spj_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  surat_tugas_no VARCHAR(80) NOT NULL DEFAULT '',
  sppd_no VARCHAR(80) NOT NULL DEFAULT '',
  spk_no VARCHAR(80) NOT NULL DEFAULT '',
  surat_pengantar_no VARCHAR(80) NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_bosp_tx_school_date ON public.bosp_transactions (school_key, tanggal_transaksi DESC);

-- 6. BUKU AGENDA SURAT MASUK & SURAT KELUAR (OPERATOR SEKOLAH + AUTO-SYNC SIAPBOS)
CREATE TABLE IF NOT EXISTS public.surat_agenda (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_key TEXT NOT NULL REFERENCES public.school_profiles(school_key) ON DELETE CASCADE,
  jenis_surat VARCHAR(16) NOT NULL CHECK (jenis_surat IN ('MASUK', 'KELUAR')),
  tahun_surat INTEGER NOT NULL DEFAULT 2026,
  nomor_agenda INTEGER NOT NULL CHECK (nomor_agenda > 0),
  kode_klasifikasi VARCHAR(24) NOT NULL DEFAULT '421',
  nomor_surat VARCHAR(120) NOT NULL,
  tanggal_surat DATE NOT NULL,
  tanggal_agenda DATE NOT NULL,
  asal_atau_tujuan TEXT NOT NULL,
  perihal TEXT NOT NULL,
  sifat_surat VARCHAR(24) NOT NULL DEFAULT 'Biasa' CHECK (sifat_surat IN ('Biasa', 'Penting', 'Segera', 'Rahasia')),
  disposisi_atau_penandatangan TEXT NOT NULL DEFAULT '',
  ringkasan_isi TEXT NOT NULL DEFAULT '',
  sumber_modul VARCHAR(16) NOT NULL DEFAULT 'OPERATOR' CHECK (sumber_modul IN ('OPERATOR', 'SIAPBOS')),
  jenis_dokumen_siapbos VARCHAR(32) NULL CHECK (
    jenis_dokumen_siapbos IS NULL OR jenis_dokumen_siapbos IN ('SURAT_TUGAS', 'SPPD', 'SPK', 'PENGANTAR_SPJ')
  ),
  siapbos_tx_id UUID NULL REFERENCES public.bosp_transactions(id) ON DELETE SET NULL,
  lampiran_nama TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_surat_agenda_seq UNIQUE (school_key, jenis_surat, tahun_surat, nomor_agenda)
);

CREATE INDEX IF NOT EXISTS idx_surat_agenda_lookup ON public.surat_agenda (school_key, jenis_surat, tanggal_surat DESC);
CREATE INDEX IF NOT EXISTS idx_surat_agenda_siapbos_tx ON public.surat_agenda (siapbos_tx_id);

-- 7. REGISTER PENUTUPAN KAS & BERITA ACARA PEMERIKSAAN KAS
CREATE TABLE IF NOT EXISTS public.bosp_kas_closings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_key TEXT NOT NULL REFERENCES public.school_profiles(school_key) ON DELETE CASCADE,
  tahun_anggaran INTEGER NOT NULL DEFAULT 2026,
  periode_bulan SMALLINT NOT NULL CHECK (periode_bulan BETWEEN 1 AND 12),
  tanggal_penutupan DATE NOT NULL,
  saldo_awal_tunai BIGINT NOT NULL DEFAULT 0,
  saldo_awal_bank BIGINT NOT NULL DEFAULT 0,
  total_penerimaan BIGINT NOT NULL DEFAULT 0,
  total_pengeluaran BIGINT NOT NULL DEFAULT 0,
  saldo_akhir_tunai BIGINT NOT NULL DEFAULT 0,
  saldo_akhir_bank BIGINT NOT NULL DEFAULT 0,
  pecahan_uang_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  catatan TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_kas_closing_period UNIQUE (school_key, tahun_anggaran, periode_bulan)
);

-- Trigger Helper updated_at otomatis
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_school_profiles_updated ON public.school_profiles;
CREATE TRIGGER trg_school_profiles_updated BEFORE UPDATE ON public.school_profiles FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_pegawai_guru_updated ON public.pegawai_guru;
CREATE TRIGGER trg_pegawai_guru_updated BEFORE UPDATE ON public.pegawai_guru FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_rekanan_vendor_updated ON public.rekanan_vendor;
CREATE TRIGGER trg_rekanan_vendor_updated BEFORE UPDATE ON public.rekanan_vendor FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_arkas_rkas_updated ON public.arkas_rkas_items;
CREATE TRIGGER trg_arkas_rkas_updated BEFORE UPDATE ON public.arkas_rkas_items FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_bosp_tx_updated ON public.bosp_transactions;
CREATE TRIGGER trg_bosp_tx_updated BEFORE UPDATE ON public.bosp_transactions FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_surat_agenda_updated ON public.surat_agenda;
CREATE TRIGGER trg_surat_agenda_updated BEFORE UPDATE ON public.surat_agenda FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
