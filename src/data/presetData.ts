import type { EmpireRecord, ForumReplyRecord, ForumTopicRecord, UserProfile } from '../utils/portalLogic';

export const PORTAL_ASSETS = {
  citadelHero: '/src/assets/images/avi_hero_citadel_1797159770041.jpg',
  biohazardEmblem: '/src/assets/images/avi_biohazard_emblem_1797159769907.jpg',
  crestIron: '/src/assets/images/empire_crest_iron_1797159771590.jpg',
  crestToxin: '/src/assets/images/empire_crest_toxin_1797159770777.jpg',
} as const;

export const PRESET_MEDIA_GALLERY = [
  { label: 'Эмблема А.В.И.', url: PORTAL_ASSETS.biohazardEmblem },
  { label: 'Герб «Железный Бастион»', url: PORTAL_ASSETS.crestIron },
  { label: 'Герб «Синдикат Токсин»', url: PORTAL_ASSETS.crestToxin },
  { label: 'Цитадель Альянса', url: PORTAL_ASSETS.citadelHero },
] as const;

export const BOOTSTRAP_ADMIN_EMAIL = 'hggfxxh966@gmail.com';

export const STARTER_EMPIRES_SEED: Array<{
  id: string;
  name: string;
  crestUrl: string;
  leaderName: string;
  description: string;
  rules: string;
  features: string;
  membersList: string[];
}> = [
  {
    id: 'iron-bastion',
    name: 'Железный Бастион',
    crestUrl: PORTAL_ASSETS.crestIron,
    leaderName: 'Командор Архонт',
    description:
      'Тяжёлый промышленный оплот Альянса Великих Империй, основанный в эпоху первых бункеров. Империя специализируется на фортификации рубежей, поддержке логистических магистралей и охране периметра.',
    rules:
      '1. Строгое соблюдение субординации при общих вылазках.\n2. Запрет на несогласованные конфликты с союзными Империями А.В.И.\n3. Обязательная регистрация новичков через единый устав Альянса.',
    features:
      'Закрытая цитадель в северном секторе, развитая система караванных путей и единый совет стражей.',
    membersList: ['Командор Архонт', 'Велес', 'Гром', 'Кайра', 'Дорн'],
  },
  {
    id: 'toxin-syndicate',
    name: 'Синдикат Токсин',
    crestUrl: PORTAL_ASSETS.crestToxin,
    leaderName: 'Куратор Омега',
    description:
      'Исследовательская и биохимическая держава в составе А.В.И., контролирующая карантинные секторы и лаборатории очистки. Хранители протоколов биологической защиты Альянса.',
    rules:
      '1. Исполнение директив Совета О7 без промедления.\n2. Запрет на распространение закрытых архивов сектора за пределы Альянса.\n3. Взаимопомощь участникам при зачистке зон заражения.',
    features:
      'Модульные био-купола, архив токсикологических карт и сеть автономных наблюдательных станций.',
    membersList: ['Куратор Омега', 'Синтия', 'Нокс', 'Спектр'],
  },
];

export const PREVIEW_EMPIRES: EmpireRecord[] = STARTER_EMPIRES_SEED.map((e, idx) => ({
  ...e,
  createdBy: 'preview-council',
  createdAtMs: Date.now() - (idx + 1) * 86_400_000 * 14,
  updatedAtMs: Date.now() - 86_400_000,
}));

export const PREVIEW_USERS: UserProfile[] = [
  {
    uid: 'preview-council',
    nickname: 'Архонт О7',
    avatarUrl: PORTAL_ASSETS.biohazardEmblem,
    bio: 'Представитель Совета О7. Координация Великих Империй и поддержание единого устава А.В.И.',
    empireId: 'iron-bastion',
    empireName: 'Железный Бастион',
    role: 'council_o7',
    status: 'approved',
    joinedAtMs: Date.now() - 86_400_000 * 120,
    updatedAtMs: Date.now() - 3600_000,
    email: 'council@avi-alliance.local',
  },
  {
    uid: 'preview-user-2',
    nickname: 'Синтия',
    avatarUrl: PORTAL_ASSETS.crestToxin,
    bio: 'Аналитик Синдиката Токсин, веду протоколы карантинных зон.',
    empireId: 'toxin-syndicate',
    empireName: 'Синдикат Токсин',
    role: 'member',
    status: 'approved',
    joinedAtMs: Date.now() - 86_400_000 * 45,
    updatedAtMs: Date.now() - 7200_000,
    email: 'cynthia@avi-alliance.local',
  },
  {
    uid: 'preview-pending-1',
    nickname: 'Сталкер_77',
    avatarUrl: '',
    bio: 'Подаю заявку на вступление в Железный Бастион. Готов соблюдать устав А.В.И.',
    empireId: '',
    empireName: '',
    role: 'member',
    status: 'pending',
    joinedAtMs: Date.now() - 1800_000,
    updatedAtMs: Date.now() - 1800_000,
    email: 'stalker77@example.com',
  },
];

export const PREVIEW_TOPICS: ForumTopicRecord[] = [
  {
    id: 'topic-charter',
    section: 'announcements',
    title: 'Единый регламент взаимодействия Империй А.В.И.',
    content:
      'Совет О7 утвердил обновлённый порядок дипломатических соглашений между Империями Альянса.\nВсе новые участники проходят проверку заявки, после чего получают полный доступ к форуму и каталогу Империй.',
    authorId: 'preview-council',
    authorName: 'Архонт О7',
    authorEmpire: 'Железный Бастион',
    authorIsCouncil: true,
    isPinned: true,
    repliesCount: 1,
    likesCount: 9,
    createdAtMs: Date.now() - 86_400_000 * 5,
    updatedAtMs: Date.now() - 86_400_000 * 2,
  },
  {
    id: 'topic-corridor',
    section: 'diplomacy',
    title: 'Транзитный коридор между Железным Бастионом и Синдикатом Токсин',
    content:
      'Предлагаем закрепить совместное патрулирование южной ветки тоннелей по пятницам и воскресеньям. Прошу представителей обеих Империй подтвердить график.',
    authorId: 'preview-user-2',
    authorName: 'Синтия',
    authorEmpire: 'Синдикат Токсин',
    authorIsCouncil: false,
    isPinned: false,
    repliesCount: 1,
    likesCount: 4,
    createdAtMs: Date.now() - 86_400_000 * 2,
    updatedAtMs: Date.now() - 86_400_000,
  },
  {
    id: 'topic-ai-guide',
    section: 'general',
    title: 'Знакомство с бортовым компьютером ИИшка А.В.И.',
    content:
      'Новые участники могут задавать вопросы встроенному помощнику «ИИшка А.В.И.» в верхней панели — он подскажет состав Империй и правила разделов.',
    authorId: 'preview-council',
    authorName: 'Архонт О7',
    authorEmpire: 'Железный Бастион',
    authorIsCouncil: true,
    isPinned: false,
    repliesCount: 0,
    likesCount: 6,
    createdAtMs: Date.now() - 36_000_000,
    updatedAtMs: Date.now() - 36_000_000,
  },
];

export const PREVIEW_REPLIES: Record<string, ForumReplyRecord[]> = {
  'topic-charter': [
    {
      id: 'reply-1',
      topicId: 'topic-charter',
      content: 'Протокол принят к сведению. Синдикат Токсин подтверждает участие в патрулировании.',
      quoteAuthor: '',
      quoteExcerpt: '',
      authorId: 'preview-user-2',
      authorName: 'Синтия',
      authorEmpire: 'Синдикат Токсин',
      authorIsCouncil: false,
      likesCount: 3,
      createdAtMs: Date.now() - 86_400_000 * 3,
      updatedAtMs: Date.now() - 86_400_000 * 3,
    },
  ],
  'topic-corridor': [
    {
      id: 'reply-2',
      topicId: 'topic-corridor',
      content: 'Воскресенье с 19:00 МСК подходит идеально, выставим два расчёта.',
      quoteAuthor: 'Синтия',
      quoteExcerpt: 'Предлагаем закрепить совместное патрулирование южной ветки тоннелей по пятницам и воскресеньям.',
      authorId: 'preview-council',
      authorName: 'Архонт О7',
      authorEmpire: 'Железный Бастион',
      authorIsCouncil: true,
      likesCount: 2,
      createdAtMs: Date.now() - 86_400_000,
      updatedAtMs: Date.now() - 86_400_000,
    },
  ],
};
