export interface JsonRepairResult<T> {
  value: T;
  repaired: boolean;
}

export class JsonParseDiagnosticError extends Error {
  readonly rawLength: number;
  readonly tailSnippet: string;
  readonly causeDetail: string;

  constructor(message: string, causeDetail: string, rawLength: number, tailSnippet: string) {
    super(message);
    this.name = 'JsonParseDiagnosticError';
    this.causeDetail = causeDetail;
    this.rawLength = rawLength;
    this.tailSnippet = tailSnippet;
  }
}

export function stripMarkdownCodeFences(rawText: string): string {
  const withoutBom = rawText.replace(/^\uFEFF/, '').trim();
  // Match ```json ... ``` or ``` ... ``` anywhere around the payload
  const fullFence = /^```(?:json)?\s*\n?([\s\S]*?)\n?```$/i.exec(withoutBom);
  if (fullFence) {
    return fullFence[1].trim();
  }
  // Handle unclosed opening ```json fence (truncated response)
  const openFenceOnly = withoutBom.replace(/^```(?:json)?\s*\n?/i, '');
  const trailingFenceRemoved = openFenceOnly.replace(/\n?```\s*$/i, '');
  return trailingFenceRemoved.trim();
}

/**
 * Extracts the JSON substring starting at the first '{' or '['.
 */
function extractJsonStart(text: string): string {
  const firstObj = text.indexOf('{');
  const firstArr = text.indexOf('[');
  if (firstObj === -1 && firstArr === -1) return text;
  if (firstObj !== -1 && (firstArr === -1 || firstObj < firstArr)) {
    return text.slice(firstObj);
  }
  return text.slice(firstArr);
}

/**
 * Sanitizes raw JSON text:
 * - Escapes raw control characters (\n, \r, \t, etc.) inside string literals
 * - Fixes unescaped double quotes heuristics only when safe, and removes trailing commas before } or ]
 * - If truncated before closing } / ], closes open strings/brackets cleanly so partial valid data can parse
 */
export function sanitizeAndRepairJsonText(input: string): { text: string; wasRepaired: boolean } {
  const trimmed = extractJsonStart(stripMarkdownCodeFences(input));
  if (!trimmed) {
    return { text: '', wasRepaired: false };
  }

  let out = '';
  let inString = false;
  let escaped = false;
  let wasRepaired = false;
  const stack: Array<'{' | '['> = [];

  for (let i = 0; i < trimmed.length; i += 1) {
    const ch = trimmed[i];
    const code = ch.charCodeAt(0);

    if (inString) {
      if (escaped) {
        // Validate standard JSON escape characters
        if ('"\\/bfnrtu'.includes(ch)) {
          out += ch;
        } else {
          // Invalid escape sequence like \a or \' -> escape backslash or drop backslash
          out = out.slice(0, -1) + ch;
          wasRepaired = true;
        }
        escaped = false;
        continue;
      }

      if (ch === '\\') {
        out += ch;
        escaped = true;
        continue;
      }

      if (ch === '"') {
        out += ch;
        inString = false;
        continue;
      }

      // Raw control characters inside string literal break JSON.parse
      if (code < 0x20) {
        wasRepaired = true;
        if (ch === '\n') out += '\\n';
        else if (ch === '\r') out += '\\r';
        else if (ch === '\t') out += '\\t';
        else out += ' ';
        continue;
      }

      out += ch;
      continue;
    }

    // Outside string
    if (ch === '"') {
      out += ch;
      inString = true;
      continue;
    }

    if (ch === '{' || ch === '[') {
      stack.push(ch);
      out += ch;
      continue;
    }

    if (ch === '}' || ch === ']') {
      // Remove any trailing comma right before closing bracket/brace
      const withoutTrailingWs = out.replace(/[ \t\r\n]+$/, '');
      if (withoutTrailingWs.endsWith(',')) {
        out = withoutTrailingWs.slice(0, -1);
        wasRepaired = true;
      }
      const expectedOpen = ch === '}' ? '{' : '[';
      if (stack.length > 0 && stack[stack.length - 1] === expectedOpen) {
        stack.pop();
      }
      out += ch;
      // Stop once the root object/array is closed so trailing commentary is ignored
      if (stack.length === 0) {
        break;
      }
      continue;
    }

    out += ch;
  }

  // Handle truncated response (e.g., maxOutputTokens reached mid-string or mid-object)
  if (inString) {
    wasRepaired = true;
    if (escaped) {
      // Drop dangling trailing backslash before closing quote
      out = out.slice(0, -1);
    }
    out += '"';
  }

  if (stack.length > 0) {
    wasRepaired = true;
    // Strip dangling partial property/colon/comma at end before closing brackets
    let tailClean = out.trimEnd();
    // If truncated right after `"someKey":` without a value, append null
    if (/:\s*$/.test(tailClean)) {
      tailClean += 'null';
    } else if (/,\s*$/.test(tailClean)) {
      tailClean = tailClean.replace(/,\s*$/, '');
    } else if (stack[stack.length - 1] === '{') {
      // If truncated right after an orphaned key string inside an object (e.g. `{"a":1,"b"`), drop the orphaned key
      const orphanKeyMatch = /,\s*"(?:[^"\\]|\\.)*"\s*$/.exec(tailClean);
      if (orphanKeyMatch) {
        tailClean = tailClean.slice(0, orphanKeyMatch.index);
      } else if (/^\{\s*"(?:[^"\\]|\\.)*"\s*$/.test(tailClean)) {
        tailClean = '{';
      }
    }

    out = tailClean;
    while (stack.length > 0) {
      const open = stack.pop();
      out = out.replace(/,\s*$/, '');
      out += open === '{' ? '}' : ']';
    }
  }

  return { text: out, wasRepaired };
}

export function repairAndParseJson<T>(rawText: string): JsonRepairResult<T> {
  const cleaned = stripMarkdownCodeFences(rawText);
  if (!cleaned) {
    throw new JsonParseDiagnosticError(
      '[JSON_PARSE_ERROR] Respons model kosong.',
      'Empty response body',
      0,
      ''
    );
  }

  // Fast path: direct valid JSON
  try {
    const parsed = JSON.parse(cleaned) as T;
    if (parsed !== null && typeof parsed === 'object') {
      return { value: parsed, repaired: false };
    }
  } catch {
    // Fall through to extraction & repair
  }

  // Second attempt: extract outermost balanced slice if trailing prose existed
  const extracted = extractJsonStart(cleaned);
  try {
    const parsed = JSON.parse(extracted) as T;
    if (parsed !== null && typeof parsed === 'object') {
      return { value: parsed, repaired: false };
    }
  } catch {
    // Fall through to full state-machine repair
  }

  // Third attempt: sanitize control chars, trailing commas, and unclosed brackets/strings
  const { text: repairedText } = sanitizeAndRepairJsonText(cleaned);
  try {
    const parsed = JSON.parse(repairedText) as T;
    if (parsed !== null && typeof parsed === 'object') {
      return { value: parsed, repaired: true };
    }
    throw new Error('Hasil parse JSON bukan objek atau array.');
  } catch (err) {
    const causeDetail = err instanceof Error ? err.message : String(err);
    const tailSnippet = cleaned.slice(-140).replace(/\s+/g, ' ');
    throw new JsonParseDiagnosticError(
      `[JSON_PARSE_ERROR] Respons JSON tidak valid atau terpotong (${causeDetail}).`,
      causeDetail,
      cleaned.length,
      tailSnippet
    );
  }
}
