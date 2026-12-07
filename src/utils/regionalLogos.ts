import type { Jenjang } from '../types/perangkatAjar.ts';
import type { KopSuratConfig } from '../types/schoolAdmin.ts';

/**
 * Built-in SVG emblem representing Kabupaten Serdang Bedagai ("Tanah Bertuah Negeri Beradat").
 * Encoded as a self-contained SVG data URI so it works offline in browser preview, print, PDF, and DOCX export.
 */
const SERDANG_BEDAGAI_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 270" width="240" height="270" role="img" aria-label="Logo Resmi Kabupaten Serdang Bedagai">
  <defs>
    <linearGradient id="sb-sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#0C4A6E"/>
      <stop offset="55%" stop-color="#0284C7"/>
      <stop offset="100%" stop-color="#0369A1"/>
    </linearGradient>
    <linearGradient id="sb-gold" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#FDE047"/>
      <stop offset="50%" stop-color="#EAB308"/>
      <stop offset="100%" stop-color="#CA8A04"/>
    </linearGradient>
    <linearGradient id="sb-green" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#15803D"/>
      <stop offset="100%" stop-color="#14532D"/>
    </linearGradient>
    <clipPath id="sb-shield-clip">
      <path d="M34 38 L206 38 L206 138 C206 188 164 222 120 242 C76 222 34 188 34 138 Z"/>
    </clipPath>
  </defs>

  <!-- Outer Golden Shield Frame -->
  <path d="M26 30 L214 30 L214 140 C214 195 168 232 120 253 C72 232 26 195 26 140 Z" fill="#0F172A" stroke="url(#sb-gold)" stroke-width="5"/>
  <path d="M34 38 L206 38 L206 138 C206 188 164 222 120 242 C76 222 34 188 34 138 Z" fill="url(#sb-sky)"/>

  <!-- Inner Scenery clipped to Shield -->
  <g clip-path="url(#sb-shield-clip)">
    <!-- Top Header Band inside Shield -->
    <rect x="34" y="38" width="172" height="28" fill="#0F294A"/>
    <text x="120" y="57" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="13.5" font-weight="bold" letter-spacing="0.8" fill="#FDE047">SERDANG BEDAGAI</text>

    <!-- 5-Pointed Pancasila Star -->
    <polygon points="120,72 124.5,84 137,84 127,91.5 130.8,103.5 120,96 109.2,103.5 113,91.5 103,84 115.5,84" fill="url(#sb-gold)" stroke="#854D0E" stroke-width="1"/>

    <!-- Sun Rays / Horizon -->
    <circle cx="120" cy="144" r="32" fill="#FEF08A" opacity="0.28"/>

    <!-- Green Fertile Land & Bukit Barisan Silhouette -->
    <path d="M34 150 Q78 134 120 144 Q162 134 206 150 L206 184 L34 184 Z" fill="url(#sb-green)"/>

    <!-- Traditional Malay / Deli-Serdang Roof Crest -->
    <path d="M88 148 L120 124 L152 148 Z" fill="#B91C1C" stroke="#FDE047" stroke-width="1.5"/>
    <rect x="96" y="148" width="48" height="22" fill="#FEF3C7" stroke="#92400E" stroke-width="1.2"/>
    <rect x="113" y="154" width="14" height="16" fill="#78350F"/>

    <!-- Palm & Rubber Plantation Trees -->
    <path d="M62 162 L62 140 M62 142 Q50 135 44 141 M62 142 Q53 130 48 132 M62 142 Q72 130 78 134 M62 142 Q74 136 80 142" stroke="#166534" stroke-width="2.5" fill="none" stroke-linecap="round"/>
    <path d="M178 162 L178 140 M178 142 Q166 135 160 141 M178 142 Q169 130 164 132 M178 142 Q188 130 194 134 M178 142 Q190 136 196 142" stroke="#166534" stroke-width="2.5" fill="none" stroke-linecap="round"/>

    <!-- Strait of Malacca Sea Waves -->
    <path d="M34 184 L206 184 L206 245 L34 245 Z" fill="#0369A1"/>
    <path d="M34 190 Q58 183 82 190 T130 190 T178 190 T206 190" fill="none" stroke="#BAE6FD" stroke-width="2.2"/>
    <path d="M34 202 Q58 195 82 202 T130 202 T178 202 T206 202" fill="none" stroke="#E0F2FE" stroke-width="2"/>
    <path d="M34 214 Q58 207 82 214 T130 214 T178 214 T206 214" fill="none" stroke="#BAE6FD" stroke-width="1.8"/>

    <!-- Open Book & Torch of Education / Progress -->
    <path d="M98 202 C108 197 116 199 120 203 C124 199 132 197 142 202 L142 219 C132 214 124 216 120 220 C116 216 108 214 98 219 Z" fill="#FFFFFF" stroke="#0F294A" stroke-width="1.5"/>
    <line x1="120" y1="203" x2="120" y2="220" stroke="#0F294A" stroke-width="1.2"/>
  </g>

  <!-- Padi (Left) & Kapas (Right) Flanking Wreath -->
  <g stroke="#CA8A04" stroke-width="2" fill="#FDE047">
    <path d="M50 184 Q38 148 48 108" fill="none" stroke="#FACC15" stroke-width="2.5"/>
    <ellipse cx="45" cy="116" rx="4" ry="2.3" transform="rotate(-35 45 116)"/>
    <ellipse cx="42" cy="128" rx="4" ry="2.3" transform="rotate(-30 42 128)"/>
    <ellipse cx="41" cy="140" rx="4" ry="2.3" transform="rotate(-25 41 140)"/>
    <ellipse cx="42" cy="152" rx="4" ry="2.3" transform="rotate(-20 42 152)"/>
    <ellipse cx="45" cy="164" rx="4" ry="2.3" transform="rotate(-15 45 164)"/>
  </g>
  <g>
    <path d="M190 184 Q202 148 192 108" fill="none" stroke="#22C55E" stroke-width="2.5"/>
    <circle cx="194" cy="116" r="4.2" fill="#FFFFFF" stroke="#15803D" stroke-width="1.2"/>
    <circle cx="197" cy="130" r="4.2" fill="#FFFFFF" stroke="#15803D" stroke-width="1.2"/>
    <circle cx="198" cy="144" r="4.2" fill="#FFFFFF" stroke="#15803D" stroke-width="1.2"/>
    <circle cx="196" cy="158" r="4.2" fill="#FFFFFF" stroke="#15803D" stroke-width="1.2"/>
    <circle cx="193" cy="171" r="4.2" fill="#FFFFFF" stroke="#15803D" stroke-width="1.2"/>
  </g>

  <!-- Bottom Motto Scroll -->
  <path d="M22 224 Q120 246 218 224 L212 246 Q120 266 28 246 Z" fill="url(#sb-gold)" stroke="#78350F" stroke-width="1.5"/>
  <text x="120" y="246" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="8.6" font-weight="bold" letter-spacing="0.4" fill="#0F172A">TANAH BERTUAH NEGERI BERADAT</text>
</svg>`;

export const SERDANG_BEDAGAI_LOGO_DATA_URL = `data:image/svg+xml;utf8,${encodeURIComponent(SERDANG_BEDAGAI_SVG)}`;

export function isSerdangBedagaiDistrict(kotaKabupaten: string | undefined): boolean {
  const norm = (kotaKabupaten ?? '').trim().toLowerCase();
  return norm.includes('serdang bedagai');
}

export function shouldAutoUseSerdangBedagaiLogo(
  kotaKabupaten: string | undefined,
  jenjang: Jenjang | string | undefined
): boolean {
  if (!isSerdangBedagaiDistrict(kotaKabupaten)) return false;
  return jenjang === 'SD' || jenjang === 'SMP';
}

export interface EffectiveLogoResult {
  kabupatenLogoUrl: string;
  sekolahLogoUrl: string;
  isAutoSerdangBedagai: boolean;
}

export function resolveEffectiveLogos(
  kopSurat: KopSuratConfig,
  kotaKabupaten: string | undefined,
  jenjang: Jenjang | string | undefined
): EffectiveLogoResult {
  const customLeft = (kopSurat.logoKiriDataUrl ?? '').trim();
  const autoSergai = !customLeft && shouldAutoUseSerdangBedagaiLogo(kotaKabupaten, jenjang);

  return {
    kabupatenLogoUrl: customLeft || (autoSergai ? SERDANG_BEDAGAI_LOGO_DATA_URL : ''),
    sekolahLogoUrl: (kopSurat.logoKananDataUrl ?? '').trim(),
    isAutoSerdangBedagai: autoSergai,
  };
}
