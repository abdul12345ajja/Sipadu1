import { FriendlyApiError } from './apiClient.ts';
import { repairAndParseJson } from './jsonRepair.ts';

export type RetryObserver = (attempt: number, maxRetries: number, reason: string) => void;

export const DEFAULT_FALLBACK_MODELS = [
  'gemini-3.5-flash-lite',
  'gemini-3-flash-preview',
  'gemini-3.1-flash-lite',
  'gemini-4-hydrogen',
  'gemini-2.5-flash',
] as const;

let preferredActiveModel: string | null = null;
const unavailable404Models = new Set<string>();

export function resetGeminiModelPreferenceForTest(): void {
  preferredActiveModel = null;
  unavailable404Models.clear();
}

export function getCandidateModelList(): string[] {
  const ordered = preferredActiveModel
    ? [preferredActiveModel, ...DEFAULT_FALLBACK_MODELS.filter((m) => m !== preferredActiveModel)]
    : [...DEFAULT_FALLBACK_MODELS];
  const filtered = ordered.filter((m) => !unavailable404Models.has(m));
  return filtered.length > 0 ? filtered : [...DEFAULT_FALLBACK_MODELS];
}

export function markPreferredModel(modelName: string): void {
  preferredActiveModel = modelName;
}

export function markModel404(modelName: string): void {
  unavailable404Models.add(modelName);
  if (preferredActiveModel === modelName) {
    preferredActiveModel = null;
  }
}

export function cleanAndParseJson<T>(rawText: string): T {
  const { value, repaired } = repairAndParseJson<T>(rawText);
  if (repaired) {
    console.warn('[Gemini JSON Repair] Respons JSON berhasil diperbaiki secara otomatis.');
  }
  return value;
}

export function toClientFriendlyError(err: unknown): FriendlyApiError {
  if (err instanceof FriendlyApiError) {
    return err;
  }
  const rawMessage = err instanceof Error ? err.message : String(err);
  const lower = rawMessage.toLowerCase();
  const detail = rawMessage.slice(0, 600);

  if (lower.includes('api_key_empty') || lower.includes('api key gemini kosong')) {
    return new FriendlyApiError(
      'API Key Gemini belum diisi (kosong). Pastikan GEMINI_API_KEY atau API_KEY sudah diatur pada Secrets di AI Studio.',
      401,
      false,
      'API_KEY_EMPTY',
      detail
    );
  }
  if (
    lower.includes('api_key_invalid') ||
    lower.includes('permission_denied') ||
    lower.includes('api key not valid') ||
    lower.includes('403')
  ) {
    return new FriendlyApiError(
      'API Key Gemini tidak valid atau ditolak (403). Periksa kebenaran GEMINI_API_KEY / API_KEY di Settings > Secrets.',
      403,
      false,
      'API_KEY_INVALID',
      detail
    );
  }
  if (lower.includes('resource_exhausted') || lower.includes('429') || lower.includes('quota')) {
    return new FriendlyApiError(
      'Quota / Rate Limit Gemini API tercapai (429). Tunggu beberapa detik lalu coba kembali.',
      429,
      true,
      'QUOTA_429',
      detail
    );
  }
  if (lower.includes('503') || lower.includes('unavailable') || lower.includes('high demand')) {
    return new FriendlyApiError(
      'Model Gemini sedang mengalami lonjakan trafik sementara (503 UNAVAILABLE).',
      503,
      true,
      'MODEL_503',
      detail
    );
  }
  if (lower.includes('404') || lower.includes('not_found') || lower.includes('no longer available')) {
    return new FriendlyApiError(
      'Model Gemini yang dipilih tidak tersedia (404). Sistem otomatis beralih ke model cadangan.',
      404,
      true,
      'MODEL_404',
      detail
    );
  }
  if (lower.includes('[timeout]') || lower.includes('timeout')) {
    return new FriendlyApiError(
      'Permintaan ke Gemini AI melebihi batas waktu tunggu (Timeout).',
      504,
      true,
      'TIMEOUT',
      detail
    );
  }
  if (
    lower.includes('[json_parse_error]') ||
    lower.includes('json') ||
    lower.includes('unterminated string') ||
    lower.includes('kosong')
  ) {
    return new FriendlyApiError(
      'JSON Parse Error: Respons AI terpotong atau belum berbentuk JSON yang valid.',
      502,
      true,
      'JSON_PARSE_ERROR',
      detail
    );
  }
  if (
    lower.includes('failed to fetch') ||
    lower.includes('networkerror') ||
    lower.includes('load failed') ||
    lower.includes('network')
  ) {
    return new FriendlyApiError(
      'Koneksi jaringan ke server Gemini terputus sementara. Periksa koneksi internet Anda.',
      0,
      true,
      'NETWORK_ERROR',
      detail
    );
  }

  return new FriendlyApiError(
    `Terjadi kendala saat menghubungi Gemini AI: ${rawMessage}`,
    500,
    true,
    'GEMINI_CALL_ERROR',
    detail
  );
}
