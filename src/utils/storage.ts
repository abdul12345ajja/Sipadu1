import type { DeviceSecurityState, UserIdentity } from '../types/monitoring.ts';
import type {
  CompleteEkstrakurikulerPackage,
  CompleteKokurikulerPackage,
  CompletePerangkatAjar,
  CurriculumPillarMode,
  EkstrakurikulerInput,
  KokurikulerInput,
  TeacherInput,
} from '../types/perangkatAjar.ts';

const STORAGE_HISTORY_KEY = 'kurikulum_merdeka_history_v1';
const STORAGE_DRAFT_KEY = 'kurikulum_merdeka_draft_input_v1';
const STORAGE_ACTIVE_MODE_KEY = 'kurikulum_merdeka_active_mode_v1';
const STORAGE_KOKURIKULER_HISTORY_KEY = 'kurikulum_merdeka_kokurikuler_history_v1';
const STORAGE_KOKURIKULER_DRAFT_KEY = 'kurikulum_merdeka_kokurikuler_draft_v1';
const STORAGE_EKSTRA_HISTORY_KEY = 'kurikulum_merdeka_ekstra_history_v1';
const STORAGE_EKSTRA_DRAFT_KEY = 'kurikulum_merdeka_ekstra_draft_v1';
const STORAGE_DEVICE_ID_KEY = 'kurikulum_merdeka_device_id_v1';
const STORAGE_USER_IDENTITY_KEY = 'kurikulum_merdeka_user_identity_v1';
const STORAGE_DEVICE_SECURITY_KEY = 'kurikulum_merdeka_device_security_v1';
const MAX_HISTORY_ITEMS = 6;

export function loadActiveMode(): CurriculumPillarMode {
  try {
    const raw = window.localStorage.getItem(STORAGE_ACTIVE_MODE_KEY);
    if (raw === 'kokurikuler' || raw === 'ekstrakurikuler' || raw === 'intrakurikuler') {
      return raw;
    }
    return 'intrakurikuler';
  } catch {
    return 'intrakurikuler';
  }
}

export function saveActiveMode(mode: CurriculumPillarMode): void {
  try {
    window.localStorage.setItem(STORAGE_ACTIVE_MODE_KEY, mode);
  } catch {
    // Ignore storage errors
  }
}

export function loadHistory(): CompletePerangkatAjar[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as CompletePerangkatAjar[]) : [];
  } catch {
    return [];
  }
}

export function saveToHistory(item: CompletePerangkatAjar): CompletePerangkatAjar[] {
  const existing = loadHistory().filter((entry) => entry.id !== item.id);
  const updated = [item, ...existing].slice(0, MAX_HISTORY_ITEMS);
  try {
    window.localStorage.setItem(STORAGE_HISTORY_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage quota errors gracefully
  }
  return updated;
}

export function deleteFromHistory(id: string): CompletePerangkatAjar[] {
  const updated = loadHistory().filter((entry) => entry.id !== id);
  try {
    window.localStorage.setItem(STORAGE_HISTORY_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage errors
  }
  return updated;
}

export function loadDraftInput(): TeacherInput | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_DRAFT_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as TeacherInput;
  } catch {
    return null;
  }
}

export function saveDraftInput(input: TeacherInput): void {
  try {
    window.localStorage.setItem(STORAGE_DRAFT_KEY, JSON.stringify(input));
  } catch {
    // Ignore storage errors
  }
}

export function loadKokurikulerHistory(): CompleteKokurikulerPackage[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KOKURIKULER_HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as CompleteKokurikulerPackage[]) : [];
  } catch {
    return [];
  }
}

export function saveKokurikulerToHistory(
  item: CompleteKokurikulerPackage
): CompleteKokurikulerPackage[] {
  const existing = loadKokurikulerHistory().filter((entry) => entry.id !== item.id);
  const updated = [item, ...existing].slice(0, MAX_HISTORY_ITEMS);
  try {
    window.localStorage.setItem(STORAGE_KOKURIKULER_HISTORY_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage quota errors
  }
  return updated;
}

export function deleteKokurikulerFromHistory(id: string): CompleteKokurikulerPackage[] {
  const updated = loadKokurikulerHistory().filter((entry) => entry.id !== id);
  try {
    window.localStorage.setItem(STORAGE_KOKURIKULER_HISTORY_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage errors
  }
  return updated;
}

export function loadKokurikulerDraftInput(): KokurikulerInput | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KOKURIKULER_DRAFT_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as KokurikulerInput;
  } catch {
    return null;
  }
}

export function saveKokurikulerDraftInput(input: KokurikulerInput): void {
  try {
    window.localStorage.setItem(STORAGE_KOKURIKULER_DRAFT_KEY, JSON.stringify(input));
  } catch {
    // Ignore storage errors
  }
}

export function loadEkstrakurikulerHistory(): CompleteEkstrakurikulerPackage[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_EKSTRA_HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as CompleteEkstrakurikulerPackage[]) : [];
  } catch {
    return [];
  }
}

export function saveEkstrakurikulerToHistory(
  item: CompleteEkstrakurikulerPackage
): CompleteEkstrakurikulerPackage[] {
  const existing = loadEkstrakurikulerHistory().filter((entry) => entry.id !== item.id);
  const updated = [item, ...existing].slice(0, MAX_HISTORY_ITEMS);
  try {
    window.localStorage.setItem(STORAGE_EKSTRA_HISTORY_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage quota errors
  }
  return updated;
}

export function deleteEkstrakurikulerFromHistory(id: string): CompleteEkstrakurikulerPackage[] {
  const updated = loadEkstrakurikulerHistory().filter((entry) => entry.id !== id);
  try {
    window.localStorage.setItem(STORAGE_EKSTRA_HISTORY_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage errors
  }
  return updated;
}

export function loadEkstrakurikulerDraftInput(): EkstrakurikulerInput | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_EKSTRA_DRAFT_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as EkstrakurikulerInput;
  } catch {
    return null;
  }
}

export function saveEkstrakurikulerDraftInput(input: EkstrakurikulerInput): void {
  try {
    window.localStorage.setItem(STORAGE_EKSTRA_DRAFT_KEY, JSON.stringify(input));
  } catch {
    // Ignore storage errors
  }
}

export function getOrCreateDeviceId(): string {
  try {
    const existing = window.localStorage.getItem(STORAGE_DEVICE_ID_KEY);
    if (existing && existing.trim()) return existing;
    const generated =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? `DEV-${crypto.randomUUID().slice(0, 12).toUpperCase()}`
        : `DEV-${Date.now().toString(36).toUpperCase()}`;
    window.localStorage.setItem(STORAGE_DEVICE_ID_KEY, generated);
    return generated;
  } catch {
    return `DEV-${Date.now().toString(36).toUpperCase()}`;
  }
}

export function loadUserIdentity(): UserIdentity | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_USER_IDENTITY_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as UserIdentity;
  } catch {
    return null;
  }
}

export function saveUserIdentity(identity: UserIdentity): void {
  try {
    window.localStorage.setItem(STORAGE_USER_IDENTITY_KEY, JSON.stringify(identity));
  } catch {
    // Ignore storage errors
  }
}

export function loadDeviceSecurityState(deviceId: string): DeviceSecurityState {
  try {
    const raw = window.localStorage.getItem(STORAGE_DEVICE_SECURITY_KEY);
    if (!raw) return { deviceId, violationCount: 0, isBanned: false };
    const parsed = JSON.parse(raw) as DeviceSecurityState;
    return {
      deviceId: parsed.deviceId || deviceId,
      violationCount: Number(parsed.violationCount) || 0,
      isBanned: Boolean(parsed.isBanned),
      banReason: parsed.banReason,
      bannedAt: parsed.bannedAt,
    };
  } catch {
    return { deviceId, violationCount: 0, isBanned: false };
  }
}

export function saveDeviceSecurityState(state: DeviceSecurityState): void {
  try {
    window.localStorage.setItem(STORAGE_DEVICE_SECURITY_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage errors
  }
}

