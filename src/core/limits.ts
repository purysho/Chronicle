import type { Id } from './types.ts';

/**
 * Declared capacity limits (CH-N05).
 * Enforced on imports and packs before committing state.
 */
export const CHRONICLE_LIMITS = {
  maxPackBytes: 20 * 1024 * 1024,
  maxResponseBytes: 5 * 1024 * 1024,
  maxEvents: 200,
  maxEntities: 200,
  maxPlaces: 200,
  maxSources: 100,
  maxFragments: 1000,
  maxEdges: 2000,
  maxEnquiries: 50,
  maxActivitiesPerEnquiry: 100,
  maxTextChars: 20_000,
  maxResponseBatch: 50,
  maxDefaultProbes: 2,
  maxDefaultGuidedAttempts: 2,
} as const;

export const COMPILER_VERSION = 'chronicle-compiler/0.1.0';

const DANGEROUS_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

export function hasDangerousKey(value: unknown, depth = 0): boolean {
  if (depth > 25) return true;
  if (value === null || typeof value !== 'object') return false;
  if (Array.isArray(value)) {
    return value.some((item) => hasDangerousKey(item, depth + 1));
  }
  const obj = value as Record<string, unknown>;
  for (const key of Object.keys(obj)) {
    if (DANGEROUS_KEYS.has(key)) return true;
    if (hasDangerousKey(obj[key], depth + 1)) return true;
  }
  return false;
}

export function isValidId(id: string): boolean {
  return typeof id === 'string' && /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,127}$/.test(id);
}

export function sanitizeExternalUrl(url: string | undefined): string | null {
  if (!url || typeof url !== 'string') return null;
  try {
    const parsed = new URL(url.trim());
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Neutralise CSV formula injection (CH-F29 / §10.1) and quote safely.
 */
export function escapeCsvCell(raw: string | number | boolean | null | undefined): string {
  const str = String(raw ?? '');
  const trimmedStart = str.replace(/^[\s]+/, '');
  const neutralized =
    trimmedStart.startsWith('=') ||
    trimmedStart.startsWith('+') ||
    trimmedStart.startsWith('-') ||
    trimmedStart.startsWith('@') ||
    trimmedStart.startsWith('\t') ||
    trimmedStart.startsWith('\r')
      ? `'${str}`
      : str;
  const escaped = neutralized.replace(/"/g, '""');
  return `"${escaped}"`;
}

/**
 * Escape JSON safely for embedding inside an HTML <script type="application/json"> tag.
 * Prevents script-closing breakout, line separators, and HTML comment injection (§9.3 / §10.1).
 */
export function safeJsonForScriptTag(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48) || 'chronicle-item';
}

export function makeUniqueId(prefix: string): Id {
  const rand = Math.random().toString(36).slice(2, 8);
  const stamp = Date.now().toString(36);
  return `${prefix}.${stamp}.${rand}`;
}
