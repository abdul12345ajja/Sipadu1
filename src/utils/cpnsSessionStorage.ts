export const CPNS_PARTICIPANT_SESSION_KEY = 'cpns_participant_session_v1';

export interface StoredCpnsParticipantSession {
  namaPeserta: string;
  email?: string;
  whatsapp?: string;
  jabatan: string;
  jenjang: string;
  bidangStudi?: string;
  targetSoal: 80 | 100;
  skdCompleted?: boolean;
  skdPassed?: boolean;
  skdSessionId?: string;
  skbToken?: string;
  skbTokenProof?: string;
  skbGraduationToken?: string;
  isAdminBypass?: boolean;
  updatedAt: string;
}

export function loadCpnsParticipantSession(): StoredCpnsParticipantSession | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(CPNS_PARTICIPANT_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredCpnsParticipantSession>;
    if (!parsed || typeof parsed !== 'object' || !parsed.jabatan || !parsed.jenjang) {
      return null;
    }
    return {
      namaPeserta: String(parsed.namaPeserta || '').trim() || 'Peserta CPNS',
      email: parsed.email ? String(parsed.email).trim() : undefined,
      whatsapp: parsed.whatsapp ? String(parsed.whatsapp).trim() : undefined,
      jabatan: String(parsed.jabatan).trim(),
      jenjang: String(parsed.jenjang).trim(),
      bidangStudi: parsed.bidangStudi ? String(parsed.bidangStudi).trim() : undefined,
      targetSoal: parsed.targetSoal === 80 ? 80 : 100,
      skdCompleted: Boolean(parsed.skdCompleted),
      skdPassed: Boolean(parsed.skdPassed),
      skdSessionId: parsed.skdSessionId ? String(parsed.skdSessionId) : undefined,
      skbToken: parsed.skbToken ? String(parsed.skbToken).trim().toUpperCase() : undefined,
      skbTokenProof: parsed.skbTokenProof ? String(parsed.skbTokenProof) : undefined,
      skbGraduationToken: parsed.skbGraduationToken
        ? String(parsed.skbGraduationToken)
        : undefined,
      isAdminBypass: Boolean(parsed.isAdminBypass),
      updatedAt: String(parsed.updatedAt || new Date().toISOString()),
    };
  } catch {
    return null;
  }
}

export function saveCpnsParticipantSession(
  partial: Partial<StoredCpnsParticipantSession> & { jabatan: string; jenjang: string }
): StoredCpnsParticipantSession {
  const existing = loadCpnsParticipantSession();
  const next: StoredCpnsParticipantSession = {
    namaPeserta: (partial.namaPeserta ?? existing?.namaPeserta ?? 'Peserta CPNS').trim(),
    email: partial.email ?? existing?.email,
    whatsapp: partial.whatsapp ?? existing?.whatsapp,
    jabatan: partial.jabatan.trim(),
    jenjang: partial.jenjang.trim(),
    bidangStudi:
      partial.bidangStudi !== undefined
        ? partial.bidangStudi.trim() || undefined
        : existing?.bidangStudi,
    targetSoal: partial.targetSoal === 80 ? 80 : existing?.targetSoal === 80 ? 80 : 100,
    skdCompleted: partial.skdCompleted ?? existing?.skdCompleted ?? false,
    skdPassed: partial.skdPassed ?? existing?.skdPassed ?? false,
    skdSessionId: partial.skdSessionId ?? existing?.skdSessionId,
    skbToken: partial.skbToken
      ? partial.skbToken.trim().toUpperCase()
      : existing?.skbToken,
    skbTokenProof: partial.skbTokenProof ?? existing?.skbTokenProof,
    skbGraduationToken: partial.skbGraduationToken ?? existing?.skbGraduationToken,
    isAdminBypass: partial.isAdminBypass ?? existing?.isAdminBypass ?? false,
    updatedAt: new Date().toISOString(),
  };

  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(CPNS_PARTICIPANT_SESSION_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  }
  return next;
}
