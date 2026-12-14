-- ============================================================================
-- SIPADU.MY.ID - SCHOOL LICENSE & COMMERCIAL SUBSCRIPTION SCHEMA
-- Model: Lisensi Satu Sekolah (Bukan Patungan Per Guru)
-- Tiers:
--   - TRIAL_FREE (Rp 0)
--   - SCHOOL_REGULER_750K (Rp 750.000/Tahun)
--   - SCHOOL_PRO_SIAPBOS_1250K (Rp 1.250.000/Tahun - Terlaris)
-- Tanggal: 2026-12-14
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Pastikan fungsi trigger updated_at tersedia meskipun file dijalankan mandiri
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 1. SCHOOL_LICENSES (LISENSI RESMI SATUAN PENDIDIKAN)
CREATE TABLE IF NOT EXISTS public.school_licenses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_key TEXT NOT NULL REFERENCES public.school_profiles(school_key) ON DELETE CASCADE,
  npsn VARCHAR(16) NOT NULL DEFAULT '',
  plan_tier VARCHAR(40) NOT NULL DEFAULT 'TRIAL_FREE' CHECK (
    plan_tier IN ('TRIAL_FREE', 'SCHOOL_REGULER_750K', 'SCHOOL_PRO_SIAPBOS_1250K')
  ),
  annual_price_idr BIGINT NOT NULL DEFAULT 0 CHECK (annual_price_idr >= 0),
  unlimited_users BOOLEAN NOT NULL DEFAULT TRUE,
  siapbos_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  operator_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  status VARCHAR(24) NOT NULL DEFAULT 'ACTIVE' CHECK (
    status IN ('TRIAL', 'PENDING_PAYMENT', 'ACTIVE', 'EXPIRED', 'SUSPENDED')
  ),
  invoice_number VARCHAR(80) NOT NULL DEFAULT '',
  valid_from DATE NOT NULL DEFAULT CURRENT_DATE,
  valid_until DATE NOT NULL DEFAULT (CURRENT_DATE + INTERVAL '1 year')::DATE,
  activated_by_email TEXT NOT NULL DEFAULT '',
  notes TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_school_licenses_school_key UNIQUE (school_key)
);

CREATE INDEX IF NOT EXISTS idx_school_licenses_npsn ON public.school_licenses (npsn);
CREATE INDEX IF NOT EXISTS idx_school_licenses_status ON public.school_licenses (status, valid_until);

-- 2. SCHOOL_LICENSE_REQUESTS (PERMINTAAN SURAT PENAWARAN / INVOICE RESMI SEKOLAH)
CREATE TABLE IF NOT EXISTS public.school_license_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_key TEXT NULL REFERENCES public.school_profiles(school_key) ON DELETE SET NULL,
  npsn VARCHAR(16) NOT NULL DEFAULT '',
  school_name TEXT NOT NULL,
  requester_name TEXT NOT NULL,
  requester_role VARCHAR(48) NOT NULL DEFAULT 'Kepala Sekolah',
  whatsapp_number VARCHAR(32) NOT NULL DEFAULT '',
  teacher_count INTEGER NOT NULL DEFAULT 25 CHECK (teacher_count >= 1),
  requested_tier VARCHAR(40) NOT NULL DEFAULT 'SCHOOL_PRO_SIAPBOS_1250K' CHECK (
    requested_tier IN ('SCHOOL_REGULER_750K', 'SCHOOL_PRO_SIAPBOS_1250K')
  ),
  quoted_price_idr BIGINT NOT NULL DEFAULT 1250000 CHECK (quoted_price_idr >= 0),
  request_status VARCHAR(24) NOT NULL DEFAULT 'SUBMITTED' CHECK (
    request_status IN ('SUBMITTED', 'INVOICE_SENT', 'PAID', 'CANCELLED')
  ),
  offer_letter_no VARCHAR(80) NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_school_license_req_status ON public.school_license_requests (request_status, created_at DESC);

DROP TRIGGER IF EXISTS trg_school_licenses_updated ON public.school_licenses;
CREATE TRIGGER trg_school_licenses_updated
  BEFORE UPDATE ON public.school_licenses
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_school_license_requests_updated ON public.school_license_requests;
CREATE TRIGGER trg_school_license_requests_updated
  BEFORE UPDATE ON public.school_license_requests
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
