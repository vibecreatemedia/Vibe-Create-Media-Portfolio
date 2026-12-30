import { PROJECT_CATEGORIES, type ProjectCategory } from './types.ts';

export function validateAndNormalizeUrl(rawUrl: string): {
  valid: boolean;
  url?: string;
  normalizedUrl?: string;
  error?: string;
} {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return { valid: false, error: 'Website URL is required.' };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { valid: false, error: 'Please enter a valid URL including https:// or http://' };
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return { valid: false, error: 'URL must start with https:// or http://' };
  }

  const host = parsed.hostname.toLowerCase();
  if (!host || (!host.includes('.') && host !== 'localhost')) {
    return { valid: false, error: 'Please enter a valid domain name.' };
  }

  const cleanHref = parsed.toString();
  const normalizedPathname = parsed.pathname.replace(/\/+$/, '') || '';
  const normalizedUrl = `${parsed.protocol}//${host}${parsed.port ? `:${parsed.port}` : ''}${normalizedPathname}${parsed.search}`;

  return {
    valid: true,
    url: cleanHref,
    normalizedUrl,
  };
}

export function parseStringList(input: unknown): string[] {
  if (Array.isArray(input)) {
    return Array.from(
      new Set(input.map((item) => String(item).trim()).filter((item) => item.length > 0))
    );
  }
  if (typeof input === 'string') {
    return Array.from(
      new Set(
        input
          .split(/[\n,]+/)
          .map((item) => item.trim())
          .filter((item) => item.length > 0)
      )
    );
  }
  return [];
}

export function normalizeCategory(category: unknown): ProjectCategory {
  const value = String(category || '').trim();
  if (PROJECT_CATEGORIES.includes(value as ProjectCategory)) {
    return value as ProjectCategory;
  }
  return 'Other Projects';
}
