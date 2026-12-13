import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildQuoteExcerpt,
  combineEmpireMembers,
  filterForumTopics,
  resolveAuthorAffiliation,
  type EmpireRecord,
  type ForumTopicRecord,
  type UserProfile,
} from './portalLogic';

const sampleTopics: ForumTopicRecord[] = [
  {
    id: 't1',
    section: 'general',
    title: 'Обычная старая тема',
    content: 'Обсуждение ресурсов',
    authorId: 'u1',
    authorName: 'Кай',
    authorEmpire: 'Железный Бастион',
    authorIsCouncil: false,
    isPinned: false,
    repliesCount: 2,
    likesCount: 4,
    createdAtMs: 1000,
    updatedAtMs: 1000,
  },
  {
    id: 't2',
    section: 'announcements',
    title: 'Важный указ Совета',
    content: 'Новые границы сектора',
    authorId: 'u2',
    authorName: 'Омега',
    authorEmpire: 'Синдикат Токсин',
    authorIsCouncil: true,
    isPinned: true,
    repliesCount: 5,
    likesCount: 12,
    createdAtMs: 500,
    updatedAtMs: 500,
  },
  {
    id: 't3',
    section: 'general',
    title: 'Новая тема в общем чате',
    content: 'Сбор на рейд',
    authorId: 'u3',
    authorName: 'Нова',
    authorEmpire: '',
    authorIsCouncil: false,
    isPinned: false,
    repliesCount: 0,
    likesCount: 1,
    createdAtMs: 2000,
    updatedAtMs: 2000,
  },
];

test('filterForumTopics puts pinned topics first, then sorts newest first', () => {
  const allSorted = filterForumTopics(sampleTopics, 'all', '');
  assert.deepEqual(
    allSorted.map((t) => t.id),
    ['t2', 't3', 't1']
  );

  const generalOnly = filterForumTopics(sampleTopics, 'general', '');
  assert.deepEqual(
    generalOnly.map((t) => t.id),
    ['t3', 't1']
  );

  const searched = filterForumTopics(sampleTopics, 'all', 'рейд');
  assert.deepEqual(
    searched.map((t) => t.id),
    ['t3']
  );
});

test('resolveAuthorAffiliation labels Council O7 and Empire affiliations cleanly', () => {
  assert.deepEqual(
    resolveAuthorAffiliation({ authorIsCouncil: true, authorEmpire: 'Синдикат Токсин' }),
    { label: 'Совет О7 · Синдикат Токсин', isCouncil: true }
  );
  assert.deepEqual(
    resolveAuthorAffiliation({ authorIsCouncil: true, authorEmpire: '' }),
    { label: 'Совет О7', isCouncil: true }
  );
  assert.deepEqual(
    resolveAuthorAffiliation({ authorIsCouncil: false, authorEmpire: 'Железный Бастион' }),
    { label: 'Железный Бастион', isCouncil: false }
  );
  assert.deepEqual(
    resolveAuthorAffiliation({ authorIsCouncil: false, authorEmpire: '' }),
    { label: 'Вне Империи', isCouncil: false }
  );
});

test('combineEmpireMembers merges leader, registered profiles, and manual list without duplicates', () => {
  const empire: EmpireRecord = {
    id: 'iron-bastion',
    name: 'Железный Бастион',
    crestUrl: '',
    leaderName: 'Кай',
    description: 'Стальная цитадель',
    rules: '',
    features: '',
    membersList: ['Кай', 'Вектор', 'Зет'],
    createdBy: 'admin',
    createdAtMs: 1,
    updatedAtMs: 1,
  };

  const profiles: UserProfile[] = [
    {
      uid: 'u10',
      nickname: 'вектор',
      avatarUrl: '',
      bio: '',
      empireId: 'iron-bastion',
      empireName: 'Железный Бастион',
      role: 'member',
      status: 'approved',
      joinedAtMs: 1,
      updatedAtMs: 1,
    },
    {
      uid: 'u11',
      nickname: 'Лира',
      avatarUrl: '',
      bio: '',
      empireId: 'iron-bastion',
      empireName: 'Железный Бастион',
      role: 'member',
      status: 'approved',
      joinedAtMs: 1,
      updatedAtMs: 1,
    },
  ];

  assert.deepEqual(combineEmpireMembers(empire, profiles), ['Кай', 'вектор', 'Лира', 'Зет']);
});

test('buildQuoteExcerpt normalizes whitespace and truncates cleanly', () => {
  assert.equal(buildQuoteExcerpt('  Первая   строка \n вторая  ', 20), 'Первая строка вторая');
  assert.equal(buildQuoteExcerpt('Очень длинный текст сообщения', 10), 'Очень дли…');
});
