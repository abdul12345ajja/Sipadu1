import React from 'react';
import {
  Clock,
  ExternalLink,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  ShieldCheck,
} from 'lucide-react';
import {
  APP_BUSINESS_ADDRESS,
  APP_COPYRIGHT_FULL,
  APP_DOMAIN_URL,
  APP_MERCHANT_NAME,
  APP_MERCHANT_SUPPORT_EMAIL,
  APP_OFFICIAL_NAME,
  APP_SUPPORT_HOURS,
  getWhatsAppSupportPath,
} from '../utils/schoolGovernance.ts';

export type FooterTargetPath =
  | '/'
  | '/paket'
  | '/checkout'
  | '/privacy-policy'
  | '/terms'
  | '/contact';

interface SiteFooterProps {
  onNavigatePath?: (path: FooterTargetPath, hash?: string) => void;
  onOpenTokenValidation?: () => void;
  onOpenAbout?: () => void;
  variant?: 'dark' | 'light';
}

export function dispatchSipaduNavigate(path: string, hash?: string): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(
    new CustomEvent('sipadu:navigate', {
      detail: { path, hash },
    })
  );
}

export const SiteFooter: React.FC<SiteFooterProps> = ({
  onNavigatePath,
  onOpenTokenValidation,
  onOpenAbout,
  variant = 'dark',
}) => {
  const supportPhoneDisplay =
    typeof import.meta !== 'undefined' &&
    typeof import.meta.env?.VITE_SUPPORT_PHONE === 'string' &&
    import.meta.env.VITE_SUPPORT_PHONE.trim()
      ? import.meta.env.VITE_SUPPORT_PHONE.trim()
      : '';

  const handleGo = (path: FooterTargetPath, hash?: string) => {
    if (onNavigatePath) {
      onNavigatePath(path, hash);
      return;
    }
    dispatchSipaduNavigate(path, hash);
  };

  const isDark = variant === 'dark';

  return (
    <footer
      id="kontak"
      className={`no-print border-t ${
        isDark
          ? 'bg-[#0B192C] text-slate-200 border-[#1E3352]'
          : 'bg-white text-slate-700 border-slate-200'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-10 space-y-8">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
          {/* Merchant Identity */}
          <div className="md:col-span-5 space-y-2.5">
            <div className="flex items-center gap-2">
              <span
                className={`text-base font-extrabold tracking-tight ${
                  isDark ? 'text-white' : 'text-[#0B192C]'
                }`}
              >
                {APP_MERCHANT_NAME}
              </span>
              <span
                aria-hidden="true"
                className={isDark ? 'text-slate-500' : 'text-slate-300'}
              >
                ·
              </span>
              <span
                className={`text-xs font-semibold ${
                  isDark ? 'text-[#D4AF37]' : 'text-[#059669]'
                }`}
              >
                sipadu.my.id
              </span>
            </div>
            <p
              className={`text-xs leading-relaxed ${
                isDark ? 'text-slate-300' : 'text-slate-600'
              }`}
            >
              {APP_OFFICIAL_NAME}
            </p>
            <p
              className={`text-xs font-medium ${
                isDark ? 'text-[#D4AF37]' : 'text-[#0B192C]'
              }`}
            >
              {APP_COPYRIGHT_FULL}
            </p>
          </div>

          {/* Navigation & Legal Links */}
          <div className="md:col-span-3 space-y-2.5">
            <h3
              className={`text-xs font-bold tracking-wide uppercase ${
                isDark ? 'text-white' : 'text-[#0B192C]'
              }`}
            >
              Layanan &amp; Kebijakan Resmi
            </h3>
            <ul className="space-y-1.5 text-xs">
              <li>
                <button
                  type="button"
                  onClick={() => handleGo('/paket')}
                  className={`text-left hover:underline transition-colors ${
                    isDark
                      ? 'text-slate-300 hover:text-[#D4AF37]'
                      : 'text-slate-600 hover:text-[#0B192C]'
                  }`}
                >
                  Katalog Paket &amp; Promo
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => handleGo('/paket', 'cara-pembayaran')}
                  className={`text-left hover:underline transition-colors ${
                    isDark
                      ? 'text-slate-300 hover:text-[#D4AF37]'
                      : 'text-slate-600 hover:text-[#0B192C]'
                  }`}
                >
                  Cara Pembayaran &amp; Aktivasi
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => handleGo('/', 'faq')}
                  className={`text-left hover:underline transition-colors ${
                    isDark
                      ? 'text-slate-300 hover:text-[#D4AF37]'
                      : 'text-slate-600 hover:text-[#0B192C]'
                  }`}
                >
                  Tanya Jawab (FAQ)
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => handleGo('/privacy-policy')}
                  className={`text-left hover:underline transition-colors ${
                    isDark
                      ? 'text-slate-300 hover:text-[#D4AF37]'
                      : 'text-slate-600 hover:text-[#0B192C]'
                  }`}
                >
                  Kebijakan Privasi (Privacy Policy)
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => handleGo('/terms')}
                  className={`text-left hover:underline transition-colors ${
                    isDark
                      ? 'text-slate-300 hover:text-[#D4AF37]'
                      : 'text-slate-600 hover:text-[#0B192C]'
                  }`}
                >
                  Syarat, Ketentuan &amp; Refund
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => handleGo('/contact')}
                  className={`text-left hover:underline transition-colors ${
                    isDark
                      ? 'text-slate-300 hover:text-[#D4AF37]'
                      : 'text-slate-600 hover:text-[#0B192C]'
                  }`}
                >
                  Hubungi Kami (Contact Us)
                </button>
              </li>
              {onOpenTokenValidation && (
                <li>
                  <button
                    type="button"
                    onClick={onOpenTokenValidation}
                    className={`text-left hover:underline transition-colors ${
                      isDark
                        ? 'text-slate-300 hover:text-[#D4AF37]'
                        : 'text-slate-600 hover:text-[#0B192C]'
                    }`}
                  >
                    Validasi Token Transaksi
                  </button>
                </li>
              )}
              {onOpenAbout && (
                <li>
                  <button
                    type="button"
                    onClick={onOpenAbout}
                    className={`text-left hover:underline transition-colors ${
                      isDark
                        ? 'text-slate-300 hover:text-[#D4AF37]'
                        : 'text-slate-600 hover:text-[#0B192C]'
                    }`}
                  >
                    Info Pengembang &amp; Lisensi
                  </button>
                </li>
              )}
            </ul>
          </div>

          {/* Merchant Contact & Verified Address */}
          <div className="md:col-span-4 space-y-2.5">
            <h3
              className={`text-xs font-bold tracking-wide uppercase ${
                isDark ? 'text-white' : 'text-[#0B192C]'
              }`}
            >
              Kontak &amp; Alamat Operasional
            </h3>
            <ul
              className={`space-y-1.5 text-xs ${
                isDark ? 'text-slate-300' : 'text-slate-600'
              }`}
            >
              <li className="flex items-start gap-2">
                <Mail
                  className={`w-3.5 h-3.5 shrink-0 mt-0.5 ${
                    isDark ? 'text-[#D4AF37]' : 'text-[#0B192C]'
                  }`}
                />
                <a
                  href={`mailto:${APP_MERCHANT_SUPPORT_EMAIL}`}
                  className={`hover:underline break-all ${
                    isDark ? 'hover:text-[#D4AF37]' : 'hover:text-[#0B192C]'
                  }`}
                >
                  {APP_MERCHANT_SUPPORT_EMAIL}
                </a>
              </li>
              <li className="flex items-start gap-2">
                <Phone className="w-3.5 h-3.5 text-[#059669] shrink-0 mt-0.5" />
                <span>
                  {supportPhoneDisplay
                    ? `WhatsApp / Telepon Dukungan: ${supportPhoneDisplay}`
                    : 'Layanan Pelanggan WhatsApp Resmi SIPADU (Portal Bantuan)'}
                </span>
              </li>
              <li className="flex items-start gap-2">
                <Clock
                  className={`w-3.5 h-3.5 shrink-0 mt-0.5 ${
                    isDark ? 'text-[#D4AF37]' : 'text-[#0B192C]'
                  }`}
                />
                <span>{APP_SUPPORT_HOURS}</span>
              </li>
              <li className="flex items-start gap-2">
                <MapPin
                  className={`w-3.5 h-3.5 shrink-0 mt-0.5 ${
                    isDark ? 'text-[#D4AF37]' : 'text-[#0B192C]'
                  }`}
                />
                <span>{APP_BUSINESS_ADDRESS}</span>
              </li>
            </ul>

            <div className="pt-1 flex flex-wrap items-center gap-2">
              <a
                href={getWhatsAppSupportPath(
                  'Halo Admin SIPADU Digital Pendidikan, saya membutuhkan bantuan terkait paket atau transaksi di sipadu.my.id.'
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#059669] hover:bg-emerald-700 text-white text-xs font-semibold transition-colors whitespace-nowrap"
              >
                <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                <span>WhatsApp Support Resmi</span>
                <ExternalLink className="w-3 h-3 shrink-0" />
              </a>
              <button
                type="button"
                onClick={() => handleGo('/contact')}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap ${
                  isDark
                    ? 'border-white/20 text-slate-200 hover:bg-white/10'
                    : 'border-slate-300 text-[#0B192C] hover:bg-slate-50'
                }`}
              >
                <span>Kirim Tiket Bantuan</span>
              </button>
            </div>
          </div>
        </div>

        <div
          className={`pt-5 border-t flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-[11px] ${
            isDark
              ? 'border-white/10 text-slate-300'
              : 'border-slate-200 text-slate-500'
          }`}
        >
          <span>{APP_COPYRIGHT_FULL}</span>
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-[#059669]" />
            <span>
              Pengelola Resmi: {APP_MERCHANT_NAME} · {APP_DOMAIN_URL}
            </span>
          </span>
        </div>
      </div>
    </footer>
  );
};
