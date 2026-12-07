import assert from 'node:assert/strict';
import test from 'node:test';
import {
  cleanAndParseJson,
  getCandidateModelList,
  resetGeminiModelPreferenceForTest,
  toClientFriendlyError,
} from '../services/geminiService.ts';
import { FriendlyApiError, postJsonWithRetry, safeFetchJson } from './apiClient.ts';
import { JsonParseDiagnosticError, repairAndParseJson } from './jsonRepair.ts';

test('cleanAndParseJson strips markdown json code fences and BOM', () => {
  const fenced = '\uFEFF```json\n{"ok":true,"items":[1,2,3]}\n```';
  const parsed = cleanAndParseJson<{ ok: boolean; items: number[] }>(fenced);
  assert.equal(parsed.ok, true);
  assert.deepEqual(parsed.items, [1, 2, 3]);
});

test('cleanAndParseJson extracts embedded JSON object from wrapper text', () => {
  const noisy = 'Berikut hasilnya:\n```json\n{"judul":"Modul Ajar","jp":4}\n```\nSemoga membantu.';
  const parsed = cleanAndParseJson<{ judul: string; jp: number }>(noisy);
  assert.equal(parsed.judul, 'Modul Ajar');
  assert.equal(parsed.jp, 4);
});

test('repairAndParseJson escapes raw newlines inside strings and removes trailing commas', () => {
  const malformed = `{
    "judul": "Baris 1
Baris 2\tTab",
    "items": ["A", "B",],
  }`;
  const res = repairAndParseJson<{ judul: string; items: string[] }>(malformed);
  assert.equal(res.repaired, true);
  assert.equal(res.value.judul, 'Baris 1\nBaris 2\tTab');
  assert.deepEqual(res.value.items, ['A', 'B']);
});

test('repairAndParseJson recovers truncated JSON with unterminated string and unclosed braces', () => {
  const truncated =
    '```json\n{"modulAjar":{"judul":"Bab 1","soal":[{"no":1,"tanya":"Apa itu sel?"},{"no":2,"tanya":"Mengapa sel membelah';
  const res = repairAndParseJson<{
    modulAjar: { judul: string; soal: Array<{ no: number; tanya: string }> };
  }>(truncated);
  assert.equal(res.repaired, true);
  assert.equal(res.value.modulAjar.judul, 'Bab 1');
  assert.equal(res.value.modulAjar.soal.length, 2);
  assert.equal(res.value.modulAjar.soal[1].tanya, 'Mengapa sel membelah');
});

test('repairAndParseJson throws JsonParseDiagnosticError on non-JSON plain text', () => {
  assert.throws(
    () => repairAndParseJson('Maaf saya tidak bisa menjawab permintaan ini.'),
    (err: unknown) =>
      err instanceof JsonParseDiagnosticError && err.message.includes('[JSON_PARSE_ERROR]')
  );
});

test('safeFetchJson returns friendly retryable error instead of crashing on HTML doctype', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () =>
    new Response('<!doctype html><html><body>502 Bad Gateway</body></html>', {
      status: 502,
      headers: { 'Content-Type': 'text/html' },
    });

  try {
    const res = await safeFetchJson('/api/generate/stage1');
    assert.equal(res.ok, false);
    assert.equal(res.retryable, true);
    assert.equal(res.errorType, 'GATEWAY_HTML_ERROR');
    assert.ok(res.error && !res.error.toLowerCase().includes('<!doctype'));
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('safeFetchJson preserves specific errorType and technicalDetail from backend', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () =>
    new Response(
      JSON.stringify({
        error: 'API Key Gemini belum diisi (kosong).',
        errorType: 'API_KEY_EMPTY',
        technicalDetail: '[API_KEY_EMPTY] Missing GEMINI_API_KEY and API_KEY env vars.',
      }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );

  try {
    const res = await safeFetchJson('/api/generate/stage1');
    assert.equal(res.ok, false);
    assert.equal(res.retryable, false);
    assert.equal(res.errorType, 'API_KEY_EMPTY');
    assert.ok(res.technicalDetail?.includes('Missing GEMINI_API_KEY'));
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('safeFetchJson strips markdown fences if server or proxy wraps JSON in code block', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () =>
    new Response('```json\n{"data":{"hello":"world"}}\n```', {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });

  try {
    const res = await safeFetchJson<{ hello: string }>('/api/health');
    assert.equal(res.ok, true);
    assert.equal(res.data?.hello, 'world');
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('postJsonWithRetry skips retries for non-retryable API_KEY_EMPTY error', async () => {
  const originalFetch = globalThis.fetch;
  let calls = 0;
  globalThis.fetch = async () => {
    calls += 1;
    return new Response(
      JSON.stringify({
        error: 'API Key Gemini kosong.',
        errorType: 'API_KEY_EMPTY',
        technicalDetail: '[API_KEY_EMPTY] process.env.GEMINI_API_KEY is empty',
      }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  };

  try {
    await assert.rejects(
      () => postJsonWithRetry('/api/generate/stage1', { test: true }, { maxRetries: 3 }),
      (err: unknown) =>
        err instanceof FriendlyApiError &&
        err.errorType === 'API_KEY_EMPTY' &&
        err.technicalDetail.includes('GEMINI_API_KEY')
    );
    assert.equal(calls, 1);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('postJsonWithRetry retries on HTML/429 failures before succeeding', async () => {
  const originalFetch = globalThis.fetch;
  const originalSetTimeout = globalThis.setTimeout;
  let calls = 0;
  let retryCount = 0;

  globalThis.setTimeout = ((fn: () => void) => {
    fn();
    return 0 as unknown as ReturnType<typeof setTimeout>;
  }) as typeof setTimeout;

  globalThis.fetch = async () => {
    calls += 1;
    if (calls === 1) {
      return new Response('<!doctype html><html><body>504 Gateway Timeout</body></html>', {
        status: 504,
      });
    }
    if (calls === 2) {
      return new Response(JSON.stringify({ error: '429 RESOURCE_EXHAUSTED' }), { status: 429 });
    }
    return new Response(JSON.stringify({ data: { result: 'sukses' } }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  };

  try {
    const out = await postJsonWithRetry<{ result: string }>(
      '/api/generate/unit-modul',
      { test: true },
      {
        maxRetries: 3,
        onRetry: () => {
          retryCount += 1;
        },
      }
    );
    assert.equal(calls, 3);
    assert.equal(retryCount, 2);
    assert.equal(out.result, 'sukses');
  } finally {
    globalThis.fetch = originalFetch;
    globalThis.setTimeout = originalSetTimeout;
  }
});

test('getCandidateModelList prioritizes verified active models and supports reset', () => {
  resetGeminiModelPreferenceForTest();
  const models = getCandidateModelList();
  assert.ok(models.length >= 4);
  assert.equal(models[0], 'gemini-3.5-flash-lite');
  assert.ok(models.includes('gemini-3-flash-preview'));
  assert.ok(models.includes('gemini-2.5-flash'));
});

test('toClientFriendlyError classifies 404, 503, 429, empty key, and JSON errors cleanly', () => {
  const err404 = toClientFriendlyError(new Error('404 NOT_FOUND models/gemini-2.5-flash is no longer available'));
  assert.equal(err404.errorType, 'MODEL_404');
  assert.equal(err404.isRetryable, true);

  const err503 = toClientFriendlyError(new Error('503 UNAVAILABLE: high demand'));
  assert.equal(err503.errorType, 'MODEL_503');
  assert.equal(err503.isRetryable, true);

  const err429 = toClientFriendlyError(new Error('429 RESOURCE_EXHAUSTED quota exceeded'));
  assert.equal(err429.errorType, 'QUOTA_429');
  assert.equal(err429.isRetryable, true);

  const errKey = toClientFriendlyError(new Error('API_KEY_EMPTY: missing key'));
  assert.equal(errKey.errorType, 'API_KEY_EMPTY');
  assert.equal(errKey.isRetryable, false);

  const errJson = toClientFriendlyError(new Error('[JSON_PARSE_ERROR] Unterminated string in JSON'));
  assert.equal(errJson.errorType, 'JSON_PARSE_ERROR');
  assert.equal(errJson.isRetryable, true);
});

