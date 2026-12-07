import type { Jenjang } from '../src/types/perangkatAjar.ts';
import { FriendlyApiError } from '../src/utils/apiClient.ts';

export interface NpsnSchoolProfileResult {
  found: boolean;
  npsn: string;
  source: 'kemendikdasmen-referensi' | 'api-sekolah-indonesia' | 'manual-fallback';
  message?: string;
  namaSekolah?: string;
  jenjang?: Jenjang;
  alamatSekolah?: string;
  desaKelurahan?: string;
  kecamatan?: string;
  kotaKabupaten?: string;
  provinsi?: string;
  statusSekolah?: string;
  statusAkreditasi?: string;
  namaKepalaSekolah?: string;
}

const VALID_NPSN_REGEX = /^\d{8}$/;

export function normalizeNpsnInput(raw: unknown): string {
  return String(raw ?? '').replace(/\D+/g, '').slice(0, 8);
}

export function isValidNpsn(npsn: string): boolean {
  return VALID_NPSN_REGEX.test(npsn);
}

export function mapBentukToJenjang(bentukRaw: unknown, namaRaw?: unknown): Jenjang {
  const combined = `${String(bentukRaw ?? '')} ${String(namaRaw ?? '')}`.toUpperCase();
  if (/\b(PAUD|TK|KB|TPA|SPS|RA)\b/.test(combined)) return 'PAUD';
  if (/\bMTS\b/.test(combined) || combined.includes('TSANAWIYAH')) return 'MTs';
  if (/\bMI\b/.test(combined) || combined.includes('IBTIDAIYAH')) return 'MI';
  if (/\bMA\b/.test(combined) || /\bMAK\b/.test(combined) || combined.includes('ALIYAH')) return 'MA';
  if (/\bSMK\b/.test(combined)) return 'SMK';
  if (/\bSMA\b/.test(combined)) return 'SMA';
  if (/\bSMP\b/.test(combined)) return 'SMP';
  if (/\bSD\b/.test(combined)) return 'SD';
  return 'SD';
}

function cleanPlainText(raw: unknown, maxLen = 140): string {
  if (typeof raw !== 'string') return '';
  return raw
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

function extractTdValueFromReferensiHtml(html: string, labelPattern: RegExp): string {
  const rowRegex = /<tr[^>]*>([\s\S]*?)<\/tr>/gi;
  let match: RegExpExecArray | null = null;
  while ((match = rowRegex.exec(html)) !== null) {
    const rowHtml = match[1];
    const cells = Array.from(rowHtml.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi)).map((m) =>
      cleanPlainText(m[1], 180)
    );
    if (cells.length >= 2) {
      const labelCell = cells[0] || '';
      const valCell =
        cells.length >= 3 && cells[1] === ':' ? cells[2] : cells[cells.length - 1];
      if (labelPattern.test(labelCell) && valCell && valCell !== ':' && valCell !== '-') {
        return valCell;
      }
    }
  }
  return '';
}

export function parseReferensiKemendikbudHtml(
  html: string,
  npsn: string
): NpsnSchoolProfileResult | null {
  const namaSekolah = extractTdValueFromReferensiHtml(html, /^nama$/i);
  if (!namaSekolah) return null;

  const alamatSekolah = extractTdValueFromReferensiHtml(html, /^alamat$/i);
  const desaKelurahan = extractTdValueFromReferensiHtml(html, /desa|kelurahan/i);
  const kecamatan = extractTdValueFromReferensiHtml(html, /kecamatan/i);
  const kotaKabupaten = extractTdValueFromReferensiHtml(html, /kab\.?-?kota|kabupaten|kota/i);
  const provinsi = extractTdValueFromReferensiHtml(html, /provinsi|propinsi/i);
  const bentuk = extractTdValueFromReferensiHtml(html, /bentuk pendidikan/i);
  const statusSekolah = extractTdValueFromReferensiHtml(html, /status sekolah/i);
  const statusAkreditasi = extractTdValueFromReferensiHtml(html, /akreditasi/i);
  const namaKepalaSekolah = extractTdValueFromReferensiHtml(
    html,
    /kepala sekolah|kepala madrasah|kepsek|kamad/i
  );

  return {
    found: true,
    npsn,
    source: 'kemendikdasmen-referensi',
    namaSekolah,
    jenjang: mapBentukToJenjang(bentuk, namaSekolah),
    alamatSekolah: alamatSekolah || undefined,
    desaKelurahan: desaKelurahan || undefined,
    kecamatan: kecamatan || undefined,
    kotaKabupaten: kotaKabupaten || undefined,
    provinsi: provinsi || undefined,
    statusSekolah: statusSekolah || undefined,
    statusAkreditasi: statusAkreditasi || undefined,
    namaKepalaSekolah: namaKepalaSekolah || undefined,
  };
}

export async function lookupSchoolByNpsn(rawNpsn: string): Promise<NpsnSchoolProfileResult> {
  const npsn = normalizeNpsnInput(rawNpsn);
  if (!isValidNpsn(npsn)) {
    throw new FriendlyApiError(
      'NPSN wajib terdiri dari tepat 8 digit angka.',
      400,
      false,
      'VALIDATION_400'
    );
  }

  let primaryResult: NpsnSchoolProfileResult | null = null;

  // 1. Try public Indonesian School JSON API (fixed allowlisted HTTPS endpoint, strict 8-digit NPSN)
  try {
    const apiRes = await fetch(
      `https://api-sekolah-indonesia.vercel.app/sekolah?npsn=${encodeURIComponent(npsn)}`,
      {
        method: 'GET',
        headers: { Accept: 'application/json' },
        signal: AbortSignal.timeout(4500),
      }
    );
    if (apiRes.ok) {
      const payload = (await apiRes.json().catch(() => null)) as {
        status?: string;
        dataSekolah?: Array<{
          sekolah?: string;
          bentuk?: string;
          alamat_jalan?: string;
          kecamatan?: string;
          kabupaten_kota?: string;
          propinsi?: string;
          status?: string;
          akreditasi?: string;
          kepala_sekolah?: string;
        }>;
      } | null;
      const item = payload?.dataSekolah?.[0];
      const namaSekolah = cleanPlainText(item?.sekolah);
      if (namaSekolah) {
        primaryResult = {
          found: true,
          npsn,
          source: 'api-sekolah-indonesia',
          namaSekolah,
          jenjang: mapBentukToJenjang(item?.bentuk, namaSekolah),
          alamatSekolah: cleanPlainText(item?.alamat_jalan) || undefined,
          kecamatan: cleanPlainText(item?.kecamatan) || undefined,
          kotaKabupaten: cleanPlainText(item?.kabupaten_kota) || undefined,
          provinsi: cleanPlainText(item?.propinsi) || undefined,
          statusSekolah: cleanPlainText(item?.status) || undefined,
          statusAkreditasi: cleanPlainText(item?.akreditasi) || undefined,
          namaKepalaSekolah: cleanPlainText(item?.kepala_sekolah) || undefined,
        };
      }
    }
  } catch {
    // Fall through to Referensi Kemendikdasmen
  }

  // 2. Try official Kemendikdasmen Referensi NPSN page to either fill or enrich Desa/Akreditasi/Kepala Sekolah
  if (
    !primaryResult ||
    !primaryResult.desaKelurahan ||
    !primaryResult.statusAkreditasi ||
    !primaryResult.namaKepalaSekolah
  ) {
    try {
      const refRes = await fetch(
        `https://referensi.data.kemdikbud.go.id/pendidikan/npsn/${encodeURIComponent(npsn)}`,
        {
          method: 'GET',
          headers: { Accept: 'text/html' },
          signal: AbortSignal.timeout(4500),
        }
      );
      if (refRes.ok) {
        const html = await refRes.text();
        const parsed = parseReferensiKemendikbudHtml(html, npsn);
        if (parsed) {
          if (!primaryResult) {
            return parsed;
          }
          return {
            ...primaryResult,
            desaKelurahan: primaryResult.desaKelurahan || parsed.desaKelurahan,
            kecamatan: primaryResult.kecamatan || parsed.kecamatan,
            kotaKabupaten: primaryResult.kotaKabupaten || parsed.kotaKabupaten,
            provinsi: primaryResult.provinsi || parsed.provinsi,
            alamatSekolah: primaryResult.alamatSekolah || parsed.alamatSekolah,
            statusAkreditasi: primaryResult.statusAkreditasi || parsed.statusAkreditasi,
            namaKepalaSekolah: primaryResult.namaKepalaSekolah || parsed.namaKepalaSekolah,
          };
        }
      }
    } catch {
      // Ignore secondary lookup timeout
    }
  }

  if (primaryResult) {
    return primaryResult;
  }

  return {
    found: false,
    npsn,
    source: 'manual-fallback',
    message:
      'Data sekolah untuk NPSN ini belum dapat ditarik otomatis dari server referensi saat ini. Silakan lengkapi atau sesuaikan profil sekolah secara manual di formulir.',
  };
}
