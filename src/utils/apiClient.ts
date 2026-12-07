import { repairAndParseJson } from './jsonRepair.ts';

export class FriendlyApiError extends Error {
  readonly status: number;
  readonly isRetryable: boolean;
  readonly errorType: string;
  readonly technicalDetail: string;

  constructor(
    message: string,
    status = 0,
    isRetryable = false,
    errorType = 'UNKNOWN_ERROR',
    technicalDetail = ''
  ) {
    super(message);
    this.name = 'FriendlyApiError';
    this.status = status;
    this.isRetryable = isRetryable;
    this.errorType = errorType;
    this.technicalDetail = technicalDetail || message;
  }
}

export const INTER_CALL_DELAY_MS = 1800;

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => globalThis.setTimeout(resolve, ms));
}

function isLikelyHtml(text: string): boolean {
  const head = text.trimStart().slice(0, 100).toLowerCase();
  return head.startsWith('<!doctype') || head.startsWith('<html') || head.startsWith('<');
}

function classifyErrorDetails(
  rawMessage: string,
  status: number,
  explicitType?: string,
  explicitDetail?: string
): {
  message: string;
  retryable: boolean;
  errorType: string;
  technicalDetail: string;
} {
  const lower = rawMessage.toLowerCase();
  const detail = explicitDetail || rawMessage;

  if (
    explicitType === 'API_KEY_EMPTY' ||
    lower.includes('api_key_empty') ||
    lower.includes('api key gemini kosong') ||
    lower.includes('api key gemini belum diisi')
  ) {
    return {
      message:
        'API Key Gemini belum diisi (kosong). Pastikan GEMINI_API_KEY atau API_KEY sudah diatur di Settings > Secrets AI Studio.',
      retryable: false,
      errorType: 'API_KEY_EMPTY',
      technicalDetail: detail,
    };
  }

  if (
    explicitType === 'API_KEY_INVALID' ||
    lower.includes('api_key_invalid') ||
    lower.includes('permission_denied') ||
    lower.includes('api key gemini tidak valid')
  ) {
    return {
      message:
        'API Key Gemini tidak valid atau ditolak (403). Periksa kebenaran GEMINI_API_KEY / API_KEY di Settings > Secrets.',
      retryable: false,
      errorType: 'API_KEY_INVALID',
      technicalDetail: detail,
    };
  }

  if (explicitType === 'BLOCKED_403' || (status === 403 && lower.includes('diblokir'))) {
    return {
      message: rawMessage,
      retryable: false,
      errorType: 'BLOCKED_403',
      technicalDetail: detail,
    };
  }

  if (status === 400) {
    return {
      message: rawMessage || 'Data formulir yang dikirim belum lengkap atau tidak valid.',
      retryable: false,
      errorType: 'VALIDATION_400',
      technicalDetail: detail,
    };
  }

  if (explicitType === 'MODEL_404' || status === 404) {
    return {
      message: rawMessage || 'Endpoint atau model AI yang diminta tidak ditemukan (404).',
      retryable: false,
      errorType: explicitType || 'NOT_FOUND_404',
      technicalDetail: detail,
    };
  }

  if (
    explicitType === 'QUOTA_429' ||
    status === 429 ||
    lower.includes('429') ||
    lower.includes('resource_exhausted') ||
    lower.includes('rate limit')
  ) {
    return {
      message:
        'Batas kecepatan / kuota Gemini API tercapai (Rate Limit 429). Tunggu beberapa detik lalu coba Generate kembali.',
      retryable: true,
      errorType: 'QUOTA_429',
      technicalDetail: detail,
    };
  }

  if (
    explicitType === 'MODEL_503' ||
    status === 503 ||
    lower.includes('503') ||
    lower.includes('unavailable') ||
    lower.includes('high demand')
  ) {
    return {
      message:
        'Server model Gemini AI sedang mengalami lonjakan trafik sementara (503 UNAVAILABLE). Silakan tunggu beberapa detik lalu coba kembali.',
      retryable: true,
      errorType: 'MODEL_503',
      technicalDetail: detail,
    };
  }

  if (explicitType === 'TIMEOUT' || status === 504 || lower.includes('timeout')) {
    return {
      message:
        'Permintaan ke Gemini AI melebihi batas waktu tunggu (Timeout). Silakan coba Generate kembali.',
      retryable: true,
      errorType: 'TIMEOUT',
      technicalDetail: detail,
    };
  }

  if (
    explicitType === 'JSON_PARSE_ERROR' ||
    lower.includes('json_parse_error') ||
    lower.includes('json parse error') ||
    lower.includes('unterminated string') ||
    lower.includes('unexpected token') ||
    lower.includes('not valid json') ||
    lower.includes('bukan json')
  ) {
    return {
      message:
        'JSON Parse Error: Respons AI belum berbentuk JSON yang lengkap atau sempat terpotong.',
      retryable: true,
      errorType: 'JSON_PARSE_ERROR',
      technicalDetail: detail,
    };
  }

  if (lower.includes('doctype') || status === 502) {
    return {
      message:
        'Server atau gateway mengembalikan respons HTML/error sementara (502). Silakan coba kembali.',
      retryable: true,
      errorType: 'GATEWAY_HTML_ERROR',
      technicalDetail: detail,
    };
  }

  if (
    lower.includes('failed to fetch') ||
    lower.includes('networkerror') ||
    lower.includes('load failed') ||
    lower.includes('network')
  ) {
    return {
      message:
        'Koneksi jaringan ke server terputus sementara. Periksa koneksi internet Anda lalu coba kembali.',
      retryable: true,
      errorType: 'NETWORK_ERROR',
      technicalDetail: detail,
    };
  }

  if (status >= 500) {
    return {
      message: rawMessage || 'Terjadi gangguan sementara pada server API.',
      retryable: true,
      errorType: explicitType || `HTTP_${status}`,
      technicalDetail: detail,
    };
  }

  return {
    message: rawMessage || 'Terjadi kendala saat memproses permintaan.',
    retryable: false,
    errorType: explicitType || 'UNKNOWN_ERROR',
    technicalDetail: detail,
  };
}

export async function safeFetchJson<T>(
  url: string,
  init?: RequestInit
): Promise<{
  ok: boolean;
  status: number;
  data?: T;
  error?: string;
  errorType?: string;
  technicalDetail?: string;
  retryable?: boolean;
}> {
  let res: Response;
  try {
    res = await fetch(url, init);
  } catch (err) {
    const raw = err instanceof Error ? err.message : String(err);
    const classified = classifyErrorDetails(raw, 0, 'NETWORK_ERROR', raw);
    return {
      ok: false,
      status: 0,
      error: classified.message,
      errorType: classified.errorType,
      technicalDetail: classified.technicalDetail,
      retryable: classified.retryable,
    };
  }

  let rawText = '';
  try {
    rawText = await res.text();
  } catch (err) {
    const raw = err instanceof Error ? err.message : String(err);
    return {
      ok: false,
      status: res.status,
      error: 'Gagal membaca body respons dari server.',
      errorType: 'RESPONSE_READ_ERROR',
      technicalDetail: raw,
      retryable: true,
    };
  }

  if (!rawText.trim()) {
    const classified = classifyErrorDetails('Respons server kosong.', res.status, 'EMPTY_RESPONSE');
    return {
      ok: false,
      status: res.status,
      error: classified.message,
      errorType: classified.errorType,
      technicalDetail: classified.technicalDetail,
      retryable: true,
    };
  }

  if (isLikelyHtml(rawText)) {
    const htmlSummary = `Server ${url} mengembalikan HTML (HTTP ${res.status || 502}) alih-alih JSON.`;
    const classified = classifyErrorDetails('<!doctype html>', res.status || 502, 'GATEWAY_HTML_ERROR', htmlSummary);
    return {
      ok: false,
      status: res.status,
      error: classified.message,
      errorType: classified.errorType,
      technicalDetail: classified.technicalDetail,
      retryable: true,
    };
  }

  let parsed: {
    data?: T;
    error?: string;
    errorType?: string;
    technicalDetail?: string;
    ok?: boolean;
  } | null = null;
  try {
    parsed = repairAndParseJson<{
      data?: T;
      error?: string;
      errorType?: string;
      technicalDetail?: string;
      ok?: boolean;
    }>(rawText).value;
  } catch (err) {
    const rawDetail = err instanceof Error ? err.message : String(err);
    const classified = classifyErrorDetails(
      'Respons server bukan JSON yang valid.',
      res.status,
      'JSON_PARSE_ERROR',
      rawDetail
    );
    return {
      ok: false,
      status: res.status,
      error: classified.message,
      errorType: classified.errorType,
      technicalDetail: classified.technicalDetail,
      retryable: true,
    };
  }

  if (res.ok && parsed && parsed.data !== undefined) {
    return { ok: true, status: res.status, data: parsed.data };
  }

  if (res.ok && parsed && parsed.data === undefined && parsed.ok) {
    return { ok: true, status: res.status, data: parsed as unknown as T };
  }

  const serverError = parsed?.error || `Permintaan gagal (HTTP ${res.status}).`;
  const classified = classifyErrorDetails(
    serverError,
    res.status,
    parsed?.errorType,
    parsed?.technicalDetail || serverError
  );
  return {
    ok: false,
    status: res.status,
    error: classified.message,
    errorType: classified.errorType,
    technicalDetail: classified.technicalDetail,
    retryable: classified.retryable,
  };
}

export async function postJsonWithRetry<T>(
  url: string,
  payload: unknown,
  options?: {
    maxRetries?: number;
    onRetry?: (attempt: number, maxRetries: number, reason: string) => void;
  }
): Promise<T> {
  const maxRetries = options?.maxRetries ?? 3;
  let lastError: FriendlyApiError | null = null;

  for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
    const result = await safeFetchJson<T>(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    if (result.ok && result.data !== undefined) {
      return result.data;
    }

    const msg = result.error || 'Terjadi kendala saat menyusun perangkat ajar.';
    const retryable = Boolean(result.retryable);
    const errorType = result.errorType || 'UNKNOWN_ERROR';
    const technicalDetail = result.technicalDetail || msg;
    lastError = new FriendlyApiError(msg, result.status, retryable, errorType, technicalDetail);

    if (!retryable || attempt >= maxRetries) {
      console.error('[SIPADU Error]', {
        endpoint: url,
        status: result.status,
        errorType,
        technicalDetail,
      });
      throw lastError;
    }

    const retryNumber = attempt + 1;
    console.warn(`[Generator Auto-Retry ${retryNumber}/${maxRetries}]`, {
      endpoint: url,
      errorType,
      technicalDetail,
    });
    options?.onRetry?.(retryNumber, maxRetries, `${errorType}: ${msg}`);
    const backoffMs = 2000 + attempt * 2000;
    await sleep(backoffMs);
  }

  throw (
    lastError ??
    new FriendlyApiError(
      'Gagal memproses permintaan setelah beberapa kali percobaan. Silakan coba lagi.',
      500,
      false,
      'RETRY_EXHAUSTED'
    )
  );
}
