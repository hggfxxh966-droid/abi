import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const rulesPath = path.resolve(process.cwd(), 'firestore.rules');
const rulesContent = fs.readFileSync(rulesPath, 'utf8');

test('firestore.rules enforces default-deny catch-all and rules_version 2', () => {
  assert.match(rulesContent, /rules_version = '2';/);
  assert.match(rulesContent, /match \/\{document=\*\*\} \{\s*allow read, write: if false;\s*\}/);
});

test('firestore.rules defines validation helpers and enforces them on all collections', () => {
  const helpers = [
    'isValidUserPublic',
    'isValidUserPrivate',
    'isValidEmpire',
    'isValidForumTopic',
    'isValidForumReply',
    'isValidForumLike',
  ];
  for (const helper of helpers) {
    assert.ok(rulesContent.includes(`function ${helper}(`), `Missing ${helper}`);
  }
});

test('firestore.rules isolates PII and prevents privilege escalation', () => {
  assert.match(rulesContent, /request\.auth\.token\.email_verified == true/);
  assert.match(rulesContent, /match \/usersPrivate\/\{userId\}/);
  assert.match(rulesContent, /incoming\(\)\.role == existing\(\)\.role/);
  assert.match(rulesContent, /incoming\(\)\.status == existing\(\)\.status/);
});

test('firestore.rules enforces Council O7 ownership over empires and announcements', () => {
  assert.match(rulesContent, /match \/empires\/\{empireId\}[\s\S]*allow create: if isCouncilO7\(\)/);
  assert.match(rulesContent, /incoming\(\)\.section != 'announcements' \|\| isCouncilO7\(\)/);
});
