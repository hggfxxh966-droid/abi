export const BLUEPRINT_LIMITS = {
  id: { min: 1, max: 128, pattern: /^[a-zA-Z0-9_-]+$/ },
  nickname: { min: 2, max: 40 },
  avatarUrl: { max: 500 },
  bio: { max: 500 },
  empireName: { min: 2, max: 80 },
  leaderName: { min: 2, max: 60 },
  empireDescription: { min: 10, max: 3000 },
  empireRules: { max: 2000 },
  empireFeatures: { max: 1000 },
  empireMembersMax: 100,
  empireMemberNameMax: 60,
  topicTitle: { min: 3, max: 140 },
  topicContent: { min: 5, max: 5000 },
  replyContent: { min: 1, max: 3000 },
  quoteAuthorMax: 40,
  quoteExcerptMax: 240,
  aiMessageMax: 1500,
} as const;

/**
 * Strips dangerous control characters, zero-width spoofing chars, and enforces max length.
 * React renders all user strings as text nodes, preventing HTML/script injection.
 */
export function sanitizePlainText(input: string, maxLength: number): string {
  if (typeof input !== 'string') return '';
  const cleaned = input
    // Strip ASCII control chars except \n (0x0A) and \t (0x09)
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '')
    // Strip bidirectional override characters that can spoof text direction
    .replace(/[\u202A-\u202E\u2066-\u2069]/g, '')
    .replace(/\r\n/g, '\n')
    .replace(/\n{4,}/g, '\n\n\n')
    .trim();

  if (cleaned.length <= maxLength) return cleaned;
  return cleaned.slice(0, maxLength).trimEnd();
}

/**
 * Validates URLs for avatars and empire crests.
 * Allows empty strings, local generated asset paths (/src/assets/images/...), or http(s) URLs.
 * Explicitly blocks javascript:, data:, vbscript:, blob:, and file: URIs.
 */
export function isSafeMediaUrl(rawUrl: string): boolean {
  const trimmed = rawUrl.trim();
  if (!trimmed) return true;
  if (trimmed.length > BLUEPRINT_LIMITS.avatarUrl.max) return false;

  if (trimmed.startsWith('/src/assets/images/') && !trimmed.includes('..')) {
    return /^\/src\/assets\/images\/[a-zA-Z0-9_.-]+$/.test(trimmed);
  }

  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '');
  return cleaned.slice(0, BLUEPRINT_LIMITS.id.max) || `item-${Date.now()}`;
}

export function normalizeMembersList(rawInput: string): string[] {
  const items = rawInput
    .split(/[\n,;]+/)
    .map((item) => sanitizePlainText(item, BLUEPRINT_LIMITS.empireMemberNameMax))
    .filter(Boolean);

  const unique: string[] = [];
  const seen = new Set<string>();
  for (const name of items) {
    const lower = name.toLowerCase();
    if (!seen.has(lower)) {
      seen.add(lower);
      unique.push(name);
    }
    if (unique.length >= BLUEPRINT_LIMITS.empireMembersMax) break;
  }
  return unique;
}
