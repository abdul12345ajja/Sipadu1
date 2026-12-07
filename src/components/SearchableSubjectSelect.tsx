import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, PenLine, Search, X } from 'lucide-react';
import type { Jenjang } from '../types/perangkatAjar.ts';
import {
  OTHER_SUBJECT_OPTION_LABEL,
  getFlatSubjectOptions,
  getSubjectOptionsByJenjangAndFase,
} from '../utils/kepka046.ts';

interface SearchableSubjectSelectProps {
  id?: string;
  jenjang: Jenjang;
  fase: string;
  value: string;
  disabled?: boolean;
  hasError?: boolean;
  onChange: (nextSubject: string) => void;
}

export const SearchableSubjectSelect: React.FC<SearchableSubjectSelectProps> = ({
  id = 'mataPelajaran',
  jenjang,
  fase,
  value,
  disabled = false,
  hasError = false,
  onChange,
}) => {
  const groups = useMemo(
    () => getSubjectOptionsByJenjangAndFase(jenjang, fase),
    [jenjang, fase]
  );
  const flatOptions = useMemo(
    () => getFlatSubjectOptions(jenjang, fase),
    [jenjang, fase]
  );

  const isKnownOption = flatOptions.includes(value);
  const isInitialCustom = value.trim().length > 0 && !isKnownOption;

  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [manualMode, setManualMode] = useState(isInitialCustom);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const manualInputRef = useRef<HTMLInputElement | null>(null);

  // Sinkronkan mode manual saat jenjang/fase berubah atau contoh/riwayat dimuat
  useEffect(() => {
    if (value.trim().length > 0) {
      setManualMode(!flatOptions.includes(value));
    } else {
      setManualMode(false);
    }
    setSearchQuery('');
    setIsOpen(false);
  }, [jenjang, fase]);

  useEffect(() => {
    if (value.trim().length > 0) {
      setManualMode(!flatOptions.includes(value));
    }
  }, [value, flatOptions]);

  useEffect(() => {
    if (!isOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  useEffect(() => {
    if (isOpen) {
      requestAnimationFrame(() => {
        searchInputRef.current?.focus();
      });
    }
  }, [isOpen]);

  const filteredGroups = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return groups;
    return groups
      .map((g) => ({
        ...g,
        options: g.options.filter((opt) => opt.toLowerCase().includes(q)),
      }))
      .filter((g) => g.options.length > 0);
  }, [groups, searchQuery]);

  const totalMatches = filteredGroups.reduce((sum, g) => sum + g.options.length, 0);

  const handleSelectOfficial = (option: string) => {
    setManualMode(false);
    setSearchQuery('');
    setIsOpen(false);
    onChange(option);
  };

  const handleSelectOtherManual = () => {
    setManualMode(true);
    setSearchQuery('');
    setIsOpen(false);
    if (isKnownOption) {
      onChange('');
    }
    requestAnimationFrame(() => {
      manualInputRef.current?.focus();
    });
  };

  const displayTriggerText = manualMode
    ? OTHER_SUBJECT_OPTION_LABEL
    : value.trim() || 'Pilih atau cari mata pelajaran...';

  return (
    <div ref={containerRef} className="relative space-y-2">
      <button
        id={id}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-invalid={hasError}
        onClick={() => setIsOpen((prev) => !prev)}
        className={`w-full rounded-md border bg-white px-3 py-2 text-left text-sm flex items-center justify-between gap-2 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-700/20 disabled:bg-slate-50 disabled:text-slate-500 ${
          isOpen
            ? 'border-blue-700 ring-2 ring-blue-700/20'
            : hasError
              ? 'border-red-500'
              : 'border-slate-300 hover:border-slate-400'
        }`}
      >
        <span
          className={`min-w-0 flex-1 leading-snug ${
            value.trim() || manualMode ? 'text-slate-900 font-medium' : 'text-slate-400'
          }`}
        >
          {displayTriggerText}
        </span>
        <ChevronDown
          className={`w-4 h-4 text-slate-500 shrink-0 transition-transform ${
            isOpen ? 'rotate-180 text-blue-700' : ''
          }`}
        />
      </button>

      {isOpen && (
        <div
          role="listbox"
          aria-label={`Daftar Mata Pelajaran ${jenjang} ${fase}`}
          className="absolute left-0 right-0 z-30 mt-1 rounded-md border border-slate-300 bg-white shadow-lg overflow-hidden"
        >
          {/* Search Input */}
          <div className="p-2 border-b border-slate-200 bg-slate-50">
            <div className="relative flex items-center">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 pointer-events-none" />
              <input
                ref={searchInputRef}
                type="text"
                role="searchbox"
                aria-label="Cari mata pelajaran"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    e.preventDefault();
                    setIsOpen(false);
                  } else if (e.key === 'Enter') {
                    e.preventDefault();
                    const firstOpt = filteredGroups[0]?.options[0];
                    if (firstOpt) {
                      handleSelectOfficial(firstOpt);
                    } else {
                      handleSelectOtherManual();
                    }
                  }
                }}
                placeholder="Ketik untuk mencari (misal: Mate, IPAS, Biologi)..."
                className="w-full rounded border border-slate-300 bg-white pl-8 pr-7 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    searchInputRef.current?.focus();
                  }}
                  aria-label="Bersihkan pencarian mata pelajaran"
                  className="absolute right-2 text-slate-400 hover:text-slate-700"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Options List */}
          <div className="max-h-60 overflow-y-auto divide-y divide-slate-100">
            {totalMatches === 0 ? (
              <div className="px-3 py-3 text-xs text-slate-500">
                Tidak ada mata pelajaran yang cocok dengan "{searchQuery}". Pilih{' '}
                <strong className="text-slate-800">{OTHER_SUBJECT_OPTION_LABEL}</strong> di bawah
                untuk mengetik manual.
              </div>
            ) : (
              filteredGroups.map((group, gIdx) => (
                <div key={group.groupLabel ?? `group-${gIdx}`} className="py-1">
                  {group.groupLabel && (
                    <div className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-500 bg-slate-50/80">
                      {group.groupLabel}
                    </div>
                  )}
                  {group.options.map((opt, optIdx) => {
                    const selected = !manualMode && value === opt;
                    return (
                      <button
                        key={`${opt}-${optIdx}`}
                        type="button"
                        role="option"
                        aria-selected={selected}
                        onClick={() => handleSelectOfficial(opt)}
                        className={`w-full px-3 py-2 text-left text-xs flex items-start justify-between gap-2 transition-colors ${
                          selected
                            ? 'bg-blue-50 text-blue-900 font-semibold'
                            : 'text-slate-800 hover:bg-slate-100'
                        }`}
                      >
                        <span className="leading-snug">{opt}</span>
                        {selected && <Check className="w-3.5 h-3.5 text-blue-800 shrink-0 mt-0.5" />}
                      </button>
                    );
                  })}
                </div>
              ))
            )}
          </div>

          {/* Always visible "Lainnya (Tulis Manual...)" at bottom */}
          <div className="border-t border-slate-200 bg-slate-50/70 p-1">
            <button
              type="button"
              role="option"
              aria-selected={manualMode}
              onClick={handleSelectOtherManual}
              className={`w-full px-2.5 py-2 text-left text-xs rounded flex items-center justify-between gap-2 transition-colors ${
                manualMode
                  ? 'bg-blue-50 text-blue-900 font-semibold'
                  : 'text-blue-800 hover:bg-blue-50 font-medium'
              }`}
            >
              <span className="inline-flex items-center gap-1.5">
                <PenLine className="w-3.5 h-3.5 shrink-0" />
                <span>{OTHER_SUBJECT_OPTION_LABEL}</span>
              </span>
              {manualMode && <Check className="w-3.5 h-3.5 text-blue-800 shrink-0" />}
            </button>
          </div>
        </div>
      )}

      {/* Manual input shown ONLY when "Lainnya (Tulis Manual...)" is active */}
      {manualMode && (
        <div className="space-y-1">
          <label htmlFor={`${id}-manual`} className="block text-[11px] font-medium text-slate-600">
            Tulis Nama Mata Pelajaran Khusus / Madrasah / Kejuruan:
          </label>
          <input
            ref={manualInputRef}
            id={`${id}-manual`}
            type="text"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            disabled={disabled}
            placeholder="Contoh: Al-Qur'an Hadis, Akidah Akhlak, Fikih, SKI, Bahasa Arab, Teknik Kendaraan Ringan..."
            aria-invalid={hasError}
            className="w-full rounded-md border border-blue-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20 disabled:bg-slate-50"
          />
        </div>
      )}
    </div>
  );
};
