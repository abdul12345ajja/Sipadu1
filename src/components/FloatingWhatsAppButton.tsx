import React from 'react';
import { MessageCircle } from 'lucide-react';
import { getWhatsAppSupportPath } from '../utils/schoolGovernance.ts';

interface FloatingWhatsAppButtonProps {
  message?: string;
}

export const FloatingWhatsAppButton: React.FC<FloatingWhatsAppButtonProps> = ({
  message = 'Halo Admin SIPADU, saya ingin berkonsultasi atau meminta bantuan aktivasi paket administrasi sekolah di sipadu.my.id.',
}) => {
  return (
    <a
      href={getWhatsAppSupportPath(message)}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Bantuan atau Pesan via WhatsApp"
      className="no-print fixed bottom-5 right-5 z-50 inline-flex items-center gap-2 rounded-full bg-[#059669] hover:bg-emerald-700 px-4 py-2.5 text-xs font-bold text-white shadow-lg border border-emerald-400/40 transition-transform hover:scale-105"
    >
      <MessageCircle className="w-4 h-4 shrink-0" />
      <span>Bantuan / Pesan via WA</span>
    </a>
  );
};
