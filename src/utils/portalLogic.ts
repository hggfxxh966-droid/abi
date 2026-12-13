export type UserRole = 'member' | 'council_o7';
export type ApprovalStatus = 'pending' | 'approved' | 'rejected';
export type ForumSection = 'announcements' | 'diplomacy' | 'general' | 'proposals';

export interface UserProfile {
  uid: string;
  nickname: string;
  avatarUrl: string;
  bio: string;
  empireId: string;
  empireName: string;
  role: UserRole;
  status: ApprovalStatus;
  joinedAtMs: number;
  updatedAtMs: number;
  email?: string;
}

export interface EmpireRecord {
  id: string;
  name: string;
  crestUrl: string;
  leaderName: string;
  description: string;
  rules: string;
  features: string;
  membersList: string[];
  createdBy: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface ForumTopicRecord {
  id: string;
  section: ForumSection;
  title: string;
  content: string;
  authorId: string;
  authorName: string;
  authorEmpire: string;
  authorIsCouncil: boolean;
  isPinned: boolean;
  repliesCount: number;
  likesCount: number;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface ForumReplyRecord {
  id: string;
  topicId: string;
  content: string;
  quoteAuthor: string;
  quoteExcerpt: string;
  authorId: string;
  authorName: string;
  authorEmpire: string;
  authorIsCouncil: boolean;
  likesCount: number;
  createdAtMs: number;
  updatedAtMs: number;
}

export const FORUM_SECTIONS: ReadonlyArray<{
  id: ForumSection;
  label: string;
  description: string;
  councilOnlyCreate?: boolean;
}> = [
  {
    id: 'announcements',
    label: 'Объявления Совета О7',
    description: 'Официальные директивы, изменения регламента и решения руководства Альянса.',
    councilOnlyCreate: true,
  },
  {
    id: 'diplomacy',
    label: 'Дипломатия Империй',
    description: 'Договоры, союзы, территориальные соглашения и переговоры глав Империй.',
  },
  {
    id: 'general',
    label: 'Общий чат',
    description: 'Свободное общение участников Альянса, обсуждение событий и совместных вылазок.',
  },
  {
    id: 'proposals',
    label: 'Предложения',
    description: 'Инициативы по улучшению портала, сервера и внутреннего порядка А.В.И.',
  },
];

export function sortForumTopics(topics: ForumTopicRecord[]): ForumTopicRecord[] {
  return [...topics].sort((a, b) => {
    if (a.isPinned !== b.isPinned) {
      return a.isPinned ? -1 : 1;
    }
    return b.createdAtMs - a.createdAtMs;
  });
}

export function filterForumTopics(
  topics: ForumTopicRecord[],
  section: ForumSection | 'all',
  searchQuery: string
): ForumTopicRecord[] {
  const q = searchQuery.trim().toLowerCase();
  const filtered = topics.filter((topic) => {
    if (section !== 'all' && topic.section !== section) return false;
    if (!q) return true;
    return (
      topic.title.toLowerCase().includes(q) ||
      topic.content.toLowerCase().includes(q) ||
      topic.authorName.toLowerCase().includes(q) ||
      topic.authorEmpire.toLowerCase().includes(q)
    );
  });
  return sortForumTopics(filtered);
}

export function resolveAuthorAffiliation(params: {
  authorIsCouncil: boolean;
  authorEmpire: string;
}): { label: string; isCouncil: boolean } {
  if (params.authorIsCouncil) {
    return {
      label: params.authorEmpire ? `Совет О7 · ${params.authorEmpire}` : 'Совет О7',
      isCouncil: true,
    };
  }
  return {
    label: params.authorEmpire || 'Вне Империи',
    isCouncil: false,
  };
}

export function combineEmpireMembers(
  empire: EmpireRecord,
  approvedProfiles: UserProfile[]
): string[] {
  const result: string[] = [];
  const seen = new Set<string>();

  const pushUnique = (name: string) => {
    const clean = name.trim();
    if (!clean) return;
    const key = clean.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      result.push(clean);
    }
  };

  pushUnique(empire.leaderName);

  for (const profile of approvedProfiles) {
    if (profile.empireId === empire.id) {
      pushUnique(profile.nickname);
    }
  }

  for (const listed of empire.membersList) {
    pushUnique(listed);
  }

  return result;
}

export function buildQuoteExcerpt(content: string, maxLength = 220): string {
  const singleLine = content.replace(/\s+/g, ' ').trim();
  if (singleLine.length <= maxLength) return singleLine;
  return `${singleLine.slice(0, maxLength - 1).trimEnd()}…`;
}

export function formatRuDate(timestampMs: number): string {
  if (!timestampMs || Number.isNaN(timestampMs)) return '—';
  return new Intl.DateTimeFormat('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(new Date(timestampMs));
}

export function formatRuDateTime(timestampMs: number): string {
  if (!timestampMs || Number.isNaN(timestampMs)) return '—';
  return new Intl.DateTimeFormat('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(timestampMs));
}
