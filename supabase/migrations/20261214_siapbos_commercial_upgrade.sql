-- ============================================================================
-- SIPADU.MY.ID - COMMERCIAL UPGRADE SCHEMA (SIAPBOS & RUANG OPERATOR SEKOLAH)
-- Unifies: school_profiles, employees, vendors, bosp_budgets,
--          bosp_transactions, bosp_transaction_items, and mail_letters (letter_id FK)
-- Tanggal: 2026-12-14
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. PERLUAS PROFIL SEKOLAH DENGAN NO. SK PEMERIKSA BARANG
ALTER TABLE IF EXISTS public.school_profiles
  ADD COLUMN IF NOT EXISTS no_sk_pemeriksa VARCHAR(120) NOT NULL DEFAULT '';

-- 2. EMPLOYEES (MASTER PEGAWAI / GURU / PENERIMA HONOR & SPPD)
CREATE TABLE IF NOT EXISTS public.employees (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_key TEXT NOT NULL REFERENCES public.school_profiles(school_key) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  nip_nuptk VARCHAR(32) NOT NULL DEFAULT '',
  position_title TEXT NOT NULL DEFAULT 'Guru',
  rank_group VARCHAR(24) NOT NULL DEFAULT 'III/a',
  employment_status VARCHAR(16) NOT NULL DEFAULT 'ASN' CHECK (employment_status IN ('ASN', 'NON_ASN')),
  npwp VARCHAR(32) NOT NULL DEFAULT '',
  bank_name VARCHAR(64) NOT NULL DEFAULT 'Bank BRI',
  bank_account_no VARCHAR(48) NOT NULL DEFAULT '',
  default_honorarium BIGINT NOT NULL DEFAULT 0 CHECK (default_honorarium >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_employees_school_key ON public.employees (school_key);

-- 3. VENDORS (MASTER REKANAN / TOKO PENYEDIA BARANG & JASA)
CREATE TABLE IF NOT EXISTS public.vendors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_key TEXT NOT NULL REFERENCES public.school_profiles(school_key) ON DELETE CASCADE,
  store_name TEXT NOT NULL,
  owner_name TEXT NOT NULL DEFAULT '',
  address TEXT NOT NULL DEFAULT '',
  npwp VARCHAR(32) NOT NULL DEFAULT '',
  owner_ktp VARCHAR(32) NOT NULL DEFAULT '',
  bank_name VARCHAR(64) NOT NULL DEFAULT '',
  bank_account_no VARCHAR(48) NOT NULL DEFAULT '',
  phone VARCHAR(32) NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_vendors_school_key ON public.vendors (school_key);

-- 4. BOSP_BUDGETS (RKAS & HASIL IMPOR ARKAS / e-RKAM)
CREATE TABLE IF NOT EXISTS public.bosp_budgets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_key TEXT NOT NULL REFERENCES public.school_profiles(school_key) ON DELETE CASCADE,
  fiscal_year INTEGER NOT NULL DEFAULT 2026,
  bosp_stage VARCHAR(16) NOT NULL DEFAULT 'Tahap 1' CHECK (bosp_stage IN ('Tahap 1', 'Tahap 2')),
  snp_program_code VARCHAR(32) NOT NULL DEFAULT '',
  bosp_component TEXT NOT NULL,
  account_code VARCHAR(48) NOT NULL,
  activity_description TEXT NOT NULL,
  volume NUMERIC(12,2) NOT NULL DEFAULT 1 CHECK (volume >= 0),
  unit VARCHAR(32) NOT NULL DEFAULT 'Paket',
  unit_price BIGINT NOT NULL DEFAULT 0 CHECK (unit_price >= 0),
  total_budget BIGINT GENERATED ALWAYS AS (ROUND(volume * unit_price)::BIGINT) STORED,
  import_source VARCHAR(24) NOT NULL DEFAULT 'MANUAL' CHECK (import_source IN ('MANUAL', 'ARKAS_EXCEL', 'ERKAM_EXCEL')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_bosp_budgets_school_year ON public.bosp_budgets (school_key, fiscal_year);

-- 5. MAIL_LETTERS (SURAT MASUK & SURAT KELUAR OPERATOR SEKOLAH)
CREATE TABLE IF NOT EXISTS public.mail_letters (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_key TEXT NOT NULL REFERENCES public.school_profiles(school_key) ON DELETE CASCADE,
  letter_type VARCHAR(16) NOT NULL CHECK (letter_type IN ('MASUK', 'KELUAR')),
  letter_year INTEGER NOT NULL DEFAULT 2026,
  agenda_number INTEGER NOT NULL CHECK (agenda_number > 0),
  classification_code VARCHAR(24) NOT NULL DEFAULT '421',
  letter_number VARCHAR(120) NOT NULL,
  letter_date DATE NOT NULL,
  agenda_date DATE NOT NULL,
  sender_or_recipient TEXT NOT NULL,
  subject TEXT NOT NULL,
  priority VARCHAR(24) NOT NULL DEFAULT 'Biasa' CHECK (priority IN ('Biasa', 'Penting', 'Segera', 'Rahasia')),
  disposition_or_signer TEXT NOT NULL DEFAULT '',
  summary_text TEXT NOT NULL DEFAULT '',
  formal_body_text TEXT NOT NULL DEFAULT '',
  source_module VARCHAR(16) NOT NULL DEFAULT 'OPERATOR' CHECK (source_module IN ('OPERATOR', 'SIAPBOS')),
  siapbos_doc_type VARCHAR(32) NULL CHECK (
    siapbos_doc_type IS NULL OR siapbos_doc_type IN ('SURAT_TUGAS', 'SPPD', 'SPK', 'PENGANTAR_SPJ')
  ),
  attachment_name TEXT NOT NULL DEFAULT '',
  archive_url TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_mail_letters_seq UNIQUE (school_key, letter_type, letter_year, agenda_number)
);

CREATE INDEX IF NOT EXISTS idx_mail_letters_lookup ON public.mail_letters (school_key, letter_type, letter_date DESC);

-- 6. RELASI letter_id & tanggal_kirim PADA bosp_transactions
ALTER TABLE IF EXISTS public.bosp_transactions
  ADD COLUMN IF NOT EXISTS letter_id UUID NULL REFERENCES public.mail_letters(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS tanggal_kirim DATE NULL;

CREATE INDEX IF NOT EXISTS idx_bosp_transactions_letter_id ON public.bosp_transactions (letter_id);

-- 7. BOSP_TRANSACTION_ITEMS (RINCIAN ITEM BELANJA UNTUK SPK, FAKTUR, BAPB & BAST)
CREATE TABLE IF NOT EXISTS public.bosp_transaction_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  transaction_id UUID NOT NULL REFERENCES public.bosp_transactions(id) ON DELETE CASCADE,
  line_no INTEGER NOT NULL DEFAULT 1,
  item_name TEXT NOT NULL,
  specification TEXT NOT NULL DEFAULT '',
  quantity NUMERIC(12,2) NOT NULL DEFAULT 1 CHECK (quantity >= 0),
  unit VARCHAR(32) NOT NULL DEFAULT 'Unit',
  unit_price BIGINT NOT NULL DEFAULT 0 CHECK (unit_price >= 0),
  subtotal BIGINT GENERATED ALWAYS AS (ROUND(quantity * unit_price)::BIGINT) STORED,
  inspection_status VARCHAR(32) NOT NULL DEFAULT 'BAIK_LENGKAP',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_bosp_tx_items_tx_id ON public.bosp_transaction_items (transaction_id);

DROP TRIGGER IF EXISTS trg_employees_updated ON public.employees;
CREATE TRIGGER trg_employees_updated BEFORE UPDATE ON public.employees FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_vendors_updated ON public.vendors;
CREATE TRIGGER trg_vendors_updated BEFORE UPDATE ON public.vendors FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_bosp_budgets_updated ON public.bosp_budgets;
CREATE TRIGGER trg_bosp_budgets_updated BEFORE UPDATE ON public.bosp_budgets FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_mail_letters_updated ON public.mail_letters;
CREATE TRIGGER trg_mail_letters_updated BEFORE UPDATE ON public.mail_letters FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
