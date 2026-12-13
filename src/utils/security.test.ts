import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BLUEPRINT_LIMITS,
  isSafeMediaUrl,
  normalizeMembersList,
  sanitizeId,
  sanitizePlainText,
} from './security';
import { SlidingWindowRateLimiter } from './rateLimiter';

test('sanitizePlainText removes control chars and enforces length limit', () => {
  const dirty = '  Привет\x00\x07 Мир\u202E!\n\n\n\n\nТекст  ';
  const clean = sanitizePlainText(dirty, 50);
  assert.equal(clean, 'Привет Мир!\n\n\nТекст');

  const truncated = sanitizePlainText('ABCDEFGHIJ', 5);
  assert.equal(truncated, 'ABCDE');
});

test('isSafeMediaUrl blocks javascript/data/vbscript URIs and allows safe URLs', () => {
  assert.equal(isSafeMediaUrl(''), true);
  assert.equal(isSafeMediaUrl('https://example.com/avatar.png'), true);
  assert.equal(isSafeMediaUrl('http://localhost:3000/img.png'), true);
  assert.equal(isSafeMediaUrl('/src/assets/images/empire_crest_iron_1797159771590.jpg'), true);

  assert.equal(isSafeMediaUrl('javascript:alert(1)'), false);
  assert.equal(isSafeMediaUrl('DATA:text/html,<script>alert(1)</script>'), false);
  assert.equal(isSafeMediaUrl('vbscript:msgbox(1)'), false);
  assert.equal(isSafeMediaUrl('/src/assets/images/../secret.txt'), false);
});

test('sanitizeId creates valid Firestore IDs', () => {
  assert.equal(sanitizeId('Iron Empire #1!'), 'Iron-Empire-1');
  assert.ok(BLUEPRINT_LIMITS.id.pattern.test(sanitizeId('Тест_123')));
});

test('normalizeMembersList deduplicates and caps at 100 entries', () => {
  const list = normalizeMembersList('Арес, Вега; арес\nОрион');
  assert.deepEqual(list, ['Арес', 'Вега', 'Орион']);

  const huge = Array.from({ length: 130 }, (_, i) => `Участник_${i}`).join('\n');
  assert.equal(normalizeMembersList(huge).length, 100);
});

test('SlidingWindowRateLimiter enforces per-key quota and recovers after window', () => {
  const limiter = new SlidingWindowRateLimiter(3, 60_000);
  assert.equal(limiter.check('user-1', 1_000).allowed, true);
  assert.equal(limiter.check('user-1', 2_000).allowed, true);
  assert.equal(limiter.check('user-1', 3_000).allowed, true);

  const blocked = limiter.check('user-1', 4_000);
  assert.equal(blocked.allowed, false);
  assert.equal(blocked.remaining, 0);
  assert.ok(blocked.retryAfterSec >= 57);

  // Different key unaffected
  assert.equal(limiter.check('user-2', 4_000).allowed, true);

  // Window expires
  assert.equal(limiter.check('user-1', 62_000).allowed, true);
});
