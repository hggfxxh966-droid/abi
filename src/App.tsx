import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import {
  createUserWithEmailAndPassword,
  getRedirectResult,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  updateProfile,
} from 'firebase/auth';
import {
  collection,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  Timestamp,
  type DocumentData,
} from 'firebase/firestore';
import { RefreshCw } from 'lucide-react';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from './firebase';
import {
  createForumReply,
  createForumTopic,
  deleteForumReply,
  deleteForumTopic,
  ensureUserProfile,
  fetchAllUsersForCouncil,
  fetchApprovedMembers,
  fetchEmpires,
  fetchForumTopics,
  fetchTopicReplies,
  fetchUserLikes,
  moderateUserAccount,
  refreshOwnProfile,
  removeEmpire,
  saveEmpire,
  seedStarterEmpires,
  toggleForumLike,
  togglePinTopic,
  updateOwnProfile,
  uploadPortalImage,
} from './services/portalService';
import {
  type ApprovalStatus,
  type EmpireRecord,
  type ForumReplyRecord,
  type ForumSection,
  type ForumTopicRecord,
  type UserProfile,
  type UserRole,
} from './utils/portalLogic';
import { BLUEPRINT_LIMITS, sanitizeId, sanitizePlainText } from './utils/security';
import {
  PREVIEW_EMPIRES,
  PREVIEW_REPLIES,
  PREVIEW_TOPICS,
  PREVIEW_USERS,
} from './data/presetData';
import { AuthScreen } from './components/AuthScreen';
import { PendingScreen } from './components/PendingScreen';
import { PortalShell, type PortalTab } from './components/PortalShell';
import { AllianceOverviewView } from './components/AllianceOverviewView';
import { EmpiresView } from './components/EmpiresView';
import { ForumView } from './components/ForumView';
import { ProfileView } from './components/ProfileView';
import { CouncilAdminView } from './components/CouncilAdminView';
import { AiAssistantDrawer } from './components/AiAssistantDrawer';
import { BiohazardMark } from './components/BiohazardLogo';

function tsToMs(val: unknown): number {
  if (val instanceof Timestamp) return val.toMillis();
  if (typeof val === 'number') return val;
  return Date.now();
}

function mapSnapshotProfile(data: DocumentData): UserProfile {
  return {
    uid: String(data.uid ?? ''),
    nickname: String(data.nickname ?? 'Участник'),
    avatarUrl: String(data.avatarUrl ?? ''),
    bio: String(data.bio ?? ''),
    empireId: String(data.empireId ?? ''),
    empireName: String(data.empireName ?? ''),
    role: data.role === 'council_o7' ? 'council_o7' : 'member',
    status:
      data.status === 'approved' || data.status === 'rejected' || data.status === 'pending'
        ? data.status
        : 'pending',
    joinedAtMs: tsToMs(data.joinedAt),
    updatedAtMs: tsToMs(data.updatedAt),
  };
}

function mapSnapshotEmpire(data: DocumentData): EmpireRecord {
  return {
    id: String(data.id ?? ''),
    name: String(data.name ?? ''),
    crestUrl: String(data.crestUrl ?? ''),
    leaderName: String(data.leaderName ?? ''),
    description: String(data.description ?? ''),
    rules: String(data.rules ?? ''),
    features: String(data.features ?? ''),
    membersList: Array.isArray(data.membersList)
      ? data.membersList.map((m) => String(m)).slice(0, BLUEPRINT_LIMITS.empireMembersMax)
      : [],
    createdBy: String(data.createdBy ?? ''),
    createdAtMs: tsToMs(data.createdAt),
    updatedAtMs: tsToMs(data.updatedAt),
  };
}

function mapSnapshotTopic(data: DocumentData): ForumTopicRecord {
  const sec = data.section;
  const section: ForumSection =
    sec === 'announcements' || sec === 'diplomacy' || sec === 'general' || sec === 'proposals'
      ? sec
      : 'general';
  return {
    id: String(data.id ?? ''),
    section,
    title: String(data.title ?? ''),
    content: String(data.content ?? ''),
    authorId: String(data.authorId ?? ''),
    authorName: String(data.authorName ?? ''),
    authorEmpire: String(data.authorEmpire ?? ''),
    authorIsCouncil: Boolean(data.authorIsCouncil),
    isPinned: Boolean(data.isPinned),
    repliesCount: typeof data.repliesCount === 'number' ? data.repliesCount : 0,
    likesCount: typeof data.likesCount === 'number' ? data.likesCount : 0,
    createdAtMs: tsToMs(data.createdAt),
    updatedAtMs: tsToMs(data.updatedAt),
  };
}

function formatUserFacingError(err: unknown): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: string }).code)
      : '';
  switch (code) {
    case 'auth/operation-not-allowed':
      return 'Вход по Email и паролю ещё не включён в Firebase Console (Authentication → Sign-in method → Email/Password). Воспользуйтесь входом через Google.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Неверный email или пароль.';
    case 'auth/invalid-email':
      return 'Укажите корректный адрес электронной почты.';
    case 'auth/email-already-in-use':
      return 'Этот email уже зарегистрирован. Переключитесь на вкладку «Вход».';
    case 'auth/weak-password':
      return 'Пароль слишком короткий. Используйте минимум 6 символов.';
    case 'auth/popup-closed-by-user':
      return 'Окно авторизации Google было закрыто до завершения входа.';
    case 'auth/popup-blocked':
      return 'Браузер заблокировал всплывающее окно Google. Разрешите всплывающие окна или повторите вход.';
    case 'auth/unauthorized-domain':
      return 'Текущий домен ещё не добавлен в список авторизованных доменов Firebase Authentication.';
    case 'auth/network-request-failed':
      return 'Сбой сети при подключении к сервису авторизации. Проверьте интернет-соединение.';
    case 'auth/too-many-requests':
      return 'Слишком много попыток входа. Подождите несколько минут и повторите.';
    default:
      break;
  }

  if (err instanceof Error) {
    const raw = err.message.trim();
    if (raw.startsWith('{') && raw.includes('"operationType"')) {
      try {
        const parsed = JSON.parse(raw) as { error?: string; operationType?: string };
        const inner = String(parsed.error ?? '').toLowerCase();
        if (inner.includes('permission') || inner.includes('insufficient')) {
          return 'Недостаточно прав доступа для выполнения операции. Проверьте статус одобрения аккаунта или обновите страницу.';
        }
        if (inner.includes('offline') || inner.includes('unavailable') || inner.includes('network')) {
          return 'Нет связи с базой данных Firebase. Проверьте подключение и повторите синхронизацию.';
        }
        if (inner.includes('resource-exhausted') || inner.includes('quota')) {
          return 'Превышен лимит запросов к базе данных. Подождите немного и повторите.';
        }
        return 'Ошибка обмена данными с сервером Альянса. Повторите попытку.';
      } catch {
        return 'Ошибка обмена данными с сервером Альянса. Повторите попытку.';
      }
    }
    return raw;
  }

  return 'Произошла непредвиденная ошибка. Повторите попытку.';
}

export default function App() {
  const [sandboxMode, setSandboxMode] = useState<'none' | 'council' | 'pending'>(() => {
    if (typeof window === 'undefined') return 'none';
    const params = new URLSearchParams(window.location.search);
    const auto = params.get('autostart');
    if (auto === '1') return 'council';
    if (auto === 'pending') return 'pending';
    return 'none';
  });

  const [authReady, setAuthReady] = useState(sandboxMode !== 'none');
  const [authUid, setAuthUid] = useState<string | null>(() =>
    sandboxMode === 'council'
      ? PREVIEW_USERS[0].uid
      : sandboxMode === 'pending'
        ? PREVIEW_USERS[2].uid
        : null
  );
  const [authEmail, setAuthEmail] = useState<string | null>(() =>
    sandboxMode === 'council'
      ? PREVIEW_USERS[0].email ?? null
      : sandboxMode === 'pending'
        ? PREVIEW_USERS[2].email ?? null
        : null
  );
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [dataError, setDataError] = useState<string | null>(null);

  const [profile, setProfile] = useState<UserProfile | null>(() => {
    if (sandboxMode === 'council') return PREVIEW_USERS[0];
    if (sandboxMode === 'pending') return PREVIEW_USERS[2];
    return null;
  });
  const [empires, setEmpires] = useState<EmpireRecord[]>(() =>
    sandboxMode === 'council' ? PREVIEW_EMPIRES : []
  );
  const [approvedMembers, setApprovedMembers] = useState<UserProfile[]>(() =>
    sandboxMode === 'council' ? PREVIEW_USERS.filter((u) => u.status === 'approved') : []
  );
  const [allUsers, setAllUsers] = useState<UserProfile[]>(() =>
    sandboxMode === 'council' ? PREVIEW_USERS : []
  );
  const [topics, setTopics] = useState<ForumTopicRecord[]>(() =>
    sandboxMode === 'council' ? PREVIEW_TOPICS : []
  );
  const [sandboxReplies, setSandboxReplies] =
    useState<Record<string, ForumReplyRecord[]>>(PREVIEW_REPLIES);
  const sandboxRepliesRef = useRef(sandboxReplies);
  sandboxRepliesRef.current = sandboxReplies;
  const pendingNicknameRef = useRef<string | undefined>(undefined);
  const [userLikes, setUserLikes] = useState<Set<string>>(() => new Set());

  const [activeTab, setActiveTab] = useState<PortalTab>('overview');
  const [deepLinkEmpireId, setDeepLinkEmpireId] = useState<string | null>(null);
  const [deepLinkTopicId, setDeepLinkTopicId] = useState<string | null>(null);
  const [dataLoading, setDataLoading] = useState(false);
  const [aiOpen, setAiOpen] = useState(false);

  const loadPortalData = useCallback(async (userProfile: UserProfile) => {
    if (userProfile.status !== 'approved' && userProfile.role !== 'council_o7') {
      return;
    }
    setDataLoading(true);
    setDataError(null);
    try {
      const [empList, membersList, topicsList, likesSet] = await Promise.all([
        fetchEmpires(),
        fetchApprovedMembers(),
        fetchForumTopics(),
        fetchUserLikes(userProfile.uid),
      ]);
      setEmpires(empList);
      setApprovedMembers(membersList);
      setTopics(topicsList);
      setUserLikes(likesSet);

      if (userProfile.role === 'council_o7') {
        const councilUsers = await fetchAllUsersForCouncil();
        setAllUsers(councilUsers);
      }
    } catch (err) {
      setDataError(formatUserFacingError(err));
    } finally {
      setDataLoading(false);
    }
  }, []);

  // Auth listener + redirect fallback completion
  useEffect(() => {
    if (sandboxMode !== 'none') return;

    void getRedirectResult(auth).catch((err) => {
      setAuthError(formatUserFacingError(err));
    });

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (!firebaseUser) {
        setAuthUid(null);
        setAuthEmail(null);
        setProfile(null);
        setEmpires([]);
        setTopics([]);
        setApprovedMembers([]);
        setAllUsers([]);
        setUserLikes(new Set());
        setDataError(null);
        setAuthReady(true);
        return;
      }

      setAuthUid(firebaseUser.uid);
      setAuthEmail(firebaseUser.email ?? null);
      try {
        const userProf = await ensureUserProfile(firebaseUser, pendingNicknameRef.current);
        setProfile(userProf);
        setAuthError(null);
        setAuthReady(true);
        await loadPortalData(userProf);
      } catch (err) {
        setAuthError(formatUserFacingError(err));
        setAuthReady(true);
      }
    });

    return unsubscribe;
  }, [loadPortalData, sandboxMode]);

  // Real-time listener for current user's profile (auto-unlocks Pending screen upon Council O7 approval)
  useEffect(() => {
    if (sandboxMode !== 'none' || !authReady || !authUid) return;
    const unsubProfile = onSnapshot(
      doc(db, 'usersPublic', authUid),
      (snap) => {
        if (!snap.exists()) return;
        const nextProfile = mapSnapshotProfile(snap.data());
        setProfile((prev) => {
          if (prev && prev.status !== 'approved' && nextProfile.status === 'approved') {
            void loadPortalData(nextProfile);
          }
          return nextProfile;
        });
      },
      (err) => {
        try {
          handleFirestoreError(err, OperationType.GET, `usersPublic/${authUid}`);
        } catch (formatted) {
          setDataError(formatUserFacingError(formatted));
        }
      }
    );
    return unsubProfile;
  }, [authReady, authUid, loadPortalData, sandboxMode]);

  // Real-time listeners for Empires and Forum Topics once approved
  const isApproved = Boolean(profile && profile.status === 'approved');
  useEffect(() => {
    if (sandboxMode !== 'none' || !authReady || !authUid || !isApproved) return;

    const unsubEmpires = onSnapshot(
      query(collection(db, 'empires'), orderBy('name', 'asc'), limit(100)),
      (snap) => {
        setEmpires(snap.docs.map((d) => mapSnapshotEmpire(d.data())));
      },
      (err) => {
        try {
          handleFirestoreError(err, OperationType.LIST, 'empires');
        } catch (formatted) {
          setDataError(formatUserFacingError(formatted));
        }
      }
    );

    const unsubTopics = onSnapshot(
      query(collection(db, 'forumTopics'), orderBy('createdAt', 'desc'), limit(100)),
      (snap) => {
        setTopics(snap.docs.map((d) => mapSnapshotTopic(d.data())));
      },
      (err) => {
        try {
          handleFirestoreError(err, OperationType.LIST, 'forumTopics');
        } catch (formatted) {
          setDataError(formatUserFacingError(formatted));
        }
      }
    );

    return () => {
      unsubEmpires();
      unsubTopics();
    };
  }, [authReady, authUid, isApproved, sandboxMode]);

  const handleGoogleLogin = async () => {
    setAuthError(null);
    setAuthBusy(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: string }).code)
          : '';
      if (code === 'auth/popup-blocked') {
        try {
          await signInWithRedirect(auth, googleProvider);
          return;
        } catch (redirectErr) {
          setAuthError(formatUserFacingError(redirectErr));
        }
      } else {
        setAuthError(formatUserFacingError(err));
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handleEmailLogin = async (email: string, password: string) => {
    setAuthError(null);
    setAuthBusy(true);
    try {
      await signInWithEmailAndPassword(auth, email, password);
    } catch (err) {
      setAuthError(formatUserFacingError(err));
    } finally {
      setAuthBusy(false);
    }
  };

  const handleEmailRegister = async (email: string, password: string, nickname: string) => {
    setAuthError(null);
    setAuthBusy(true);
    pendingNicknameRef.current = nickname;
    try {
      const cred = await createUserWithEmailAndPassword(auth, email, password);
      await updateProfile(cred.user, { displayName: nickname });
      const userProf = await ensureUserProfile(cred.user, nickname);
      setProfile(userProf);
    } catch (err) {
      setAuthError(formatUserFacingError(err));
    } finally {
      pendingNicknameRef.current = undefined;
      setAuthBusy(false);
    }
  };

  const handleSignOut = async () => {
    setAuthError(null);
    setDataError(null);
    if (sandboxMode !== 'none') {
      setSandboxMode('none');
      setAuthUid(null);
      setAuthEmail(null);
      setProfile(null);
      return;
    }
    await signOut(auth);
  };

  const handleRefreshStatus = async () => {
    if (!profile || sandboxMode !== 'none') return;
    setAuthBusy(true);
    try {
      const updated = await refreshOwnProfile(profile.uid);
      if (updated) {
        setProfile(updated);
        if (updated.status === 'approved') {
          await loadPortalData(updated);
        }
      }
    } catch (err) {
      setAuthError(formatUserFacingError(err));
    } finally {
      setAuthBusy(false);
    }
  };

  const handleUpdatePendingApplication = async (nickname: string, bio: string) => {
    if (!profile) return;
    if (sandboxMode !== 'none') {
      setProfile({ ...profile, nickname, bio, updatedAtMs: Date.now() });
      return;
    }
    setAuthBusy(true);
    try {
      await updateOwnProfile(profile.uid, {
        nickname,
        avatarUrl: profile.avatarUrl,
        bio,
        empireId: profile.empireId,
        empireName: profile.empireName,
      });
      const updated = await refreshOwnProfile(profile.uid);
      if (updated) setProfile(updated);
    } catch (err) {
      throw new Error(formatUserFacingError(err));
    } finally {
      setAuthBusy(false);
    }
  };

  // --- Navigation helpers ---
  const handleSelectTab = (tab: PortalTab) => {
    setDeepLinkEmpireId(null);
    setDeepLinkTopicId(null);
    setActiveTab(tab);
  };

  const handleOpenEmpire = (empireId: string) => {
    setDeepLinkEmpireId(empireId);
    setDeepLinkTopicId(null);
    setActiveTab('empires');
  };

  const handleOpenTopic = (topicId: string) => {
    setDeepLinkTopicId(topicId);
    setDeepLinkEmpireId(null);
    setActiveTab('forum');
  };

  // --- Empires Handlers ---
  const handleSaveEmpire = async (
    payload: {
      id?: string;
      name: string;
      crestUrl: string;
      leaderName: string;
      description: string;
      rules: string;
      features: string;
      membersList: string[];
    },
    isUpdate: boolean
  ) => {
    if (!profile) return;
    if (sandboxMode !== 'none') {
      const id = isUpdate && payload.id ? payload.id : sanitizeId(`emp-${Date.now()}`);
      const next: EmpireRecord = {
        id,
        name: sanitizePlainText(payload.name, 80),
        crestUrl: payload.crestUrl,
        leaderName: sanitizePlainText(payload.leaderName, 60),
        description: sanitizePlainText(payload.description, 3000),
        rules: sanitizePlainText(payload.rules, 2000),
        features: sanitizePlainText(payload.features, 1000),
        membersList: payload.membersList,
        createdBy: profile.uid,
        createdAtMs: Date.now(),
        updatedAtMs: Date.now(),
      };
      setEmpires((prev) =>
        isUpdate ? prev.map((e) => (e.id === id ? next : e)) : [...prev, next]
      );
      return;
    }
    try {
      await saveEmpire(profile.uid, payload, isUpdate);
    } catch (err) {
      throw new Error(formatUserFacingError(err));
    }
  };

  const handleDeleteEmpire = async (empireId: string) => {
    if (sandboxMode !== 'none') {
      setEmpires((prev) => prev.filter((e) => e.id !== empireId));
      return;
    }
    try {
      await removeEmpire(empireId);
    } catch (err) {
      throw new Error(formatUserFacingError(err));
    }
  };

  const handleSeedStarterEmpires = async () => {
    if (!profile || sandboxMode !== 'none') return;
    try {
      await seedStarterEmpires(profile.uid);
    } catch (err) {
      setDataError(formatUserFacingError(err));
    }
  };

  // --- Forum Handlers ---
  const handleCreateTopic = async (section: ForumSection, title: string, content: string) => {
    if (!profile) return;
    if (sandboxMode !== 'none') {
      const next: ForumTopicRecord = {
        id: sanitizeId(`topic-${Date.now()}`),
        section,
        title: sanitizePlainText(title, 140),
        content: sanitizePlainText(content, 5000),
        authorId: profile.uid,
        authorName: profile.nickname,
        authorEmpire: profile.empireName,
        authorIsCouncil: profile.role === 'council_o7',
        isPinned: false,
        repliesCount: 0,
        likesCount: 0,
        createdAtMs: Date.now(),
        updatedAtMs: Date.now(),
      };
      setTopics((prev) => [next, ...prev]);
      return;
    }
    try {
      await createForumTopic({ section, title, content, author: profile });
    } catch (err) {
      throw new Error(formatUserFacingError(err));
    }
  };

  const handleTogglePin = async (topicId: string, nextPinned: boolean) => {
    if (sandboxMode !== 'none') {
      setTopics((prev) =>
        prev.map((t) => (t.id === topicId ? { ...t, isPinned: nextPinned } : t))
      );
      return;
    }
    try {
      await togglePinTopic(topicId, nextPinned);
    } catch (err) {
      throw new Error(formatUserFacingError(err));
    }
  };

  const handleDeleteTopic = async (topicId: string) => {
    if (sandboxMode !== 'none') {
      setTopics((prev) => prev.filter((t) => t.id !== topicId));
      return;
    }
    try {
      await deleteForumTopic(topicId);
    } catch (err) {
      throw new Error(formatUserFacingError(err));
    }
  };

  const handleLoadReplies = useCallback(
    async (topicId: string): Promise<ForumReplyRecord[]> => {
      if (sandboxMode !== 'none') {
        return sandboxRepliesRef.current[topicId] ?? [];
      }
      try {
        return await fetchTopicReplies(topicId);
      } catch (err) {
        throw new Error(formatUserFacingError(err));
      }
    },
    [sandboxMode]
  );

  const handleCreateReply = async (
    topic: ForumTopicRecord,
    content: string,
    quote?: { author: string; excerpt: string }
  ): Promise<ForumReplyRecord | void> => {
    if (!profile) return;
    if (sandboxMode !== 'none') {
      const newReply: ForumReplyRecord = {
        id: sanitizeId(`rep-${Date.now()}`),
        topicId: topic.id,
        content: sanitizePlainText(content, 3000),
        quoteAuthor: quote?.author ?? '',
        quoteExcerpt: quote?.excerpt ?? '',
        authorId: profile.uid,
        authorName: profile.nickname,
        authorEmpire: profile.empireName,
        authorIsCouncil: profile.role === 'council_o7',
        likesCount: 0,
        createdAtMs: Date.now(),
        updatedAtMs: Date.now(),
      };
      setSandboxReplies((prev) => ({
        ...prev,
        [topic.id]: [...(prev[topic.id] ?? []), newReply],
      }));
      setTopics((prev) =>
        prev.map((t) =>
          t.id === topic.id ? { ...t, repliesCount: t.repliesCount + 1 } : t
        )
      );
      return newReply;
    }
    try {
      return await createForumReply({
        topic,
        content,
        quoteAuthor: quote?.author,
        quoteExcerpt: quote?.excerpt,
        author: profile,
      });
    } catch (err) {
      throw new Error(formatUserFacingError(err));
    }
  };

  const handleDeleteReply = async (topic: ForumTopicRecord, replyId: string) => {
    if (sandboxMode !== 'none') {
      setSandboxReplies((prev) => ({
        ...prev,
        [topic.id]: (prev[topic.id] ?? []).filter((r) => r.id !== replyId),
      }));
      setTopics((prev) =>
        prev.map((t) =>
          t.id === topic.id
            ? { ...t, repliesCount: Math.max(0, t.repliesCount - 1) }
            : t
        )
      );
      return;
    }
    try {
      await deleteForumReply(topic, replyId);
    } catch (err) {
      throw new Error(formatUserFacingError(err));
    }
  };

  const handleToggleLike = async (
    targetType: 'topic' | 'reply',
    targetId: string,
    topicId: string,
    currentCount: number
  ) => {
    if (!profile) return;
    const likeId = `${targetType}_${targetId}_${profile.uid}`;
    const alreadyLiked = userLikes.has(likeId);

    if (sandboxMode !== 'none') {
      setUserLikes((prev) => {
        const next = new Set(prev);
        if (alreadyLiked) next.delete(likeId);
        else next.add(likeId);
        return next;
      });
      if (targetType === 'topic') {
        setTopics((prev) =>
          prev.map((t) =>
            t.id === targetId
              ? { ...t, likesCount: Math.max(0, t.likesCount + (alreadyLiked ? -1 : 1)) }
              : t
          )
        );
      } else {
        setSandboxReplies((prev) => ({
          ...prev,
          [topicId]: (prev[topicId] ?? []).map((r) =>
            r.id === targetId
              ? { ...r, likesCount: Math.max(0, r.likesCount + (alreadyLiked ? -1 : 1)) }
              : r
          ),
        }));
      }
      return;
    }

    try {
      const nowLiked = await toggleForumLike({
        targetType,
        targetId,
        topicId,
        currentCount,
        uid: profile.uid,
        alreadyLiked,
      });
      setUserLikes((prev) => {
        const next = new Set(prev);
        if (nowLiked) next.add(likeId);
        else next.delete(likeId);
        return next;
      });
    } catch (err) {
      throw new Error(formatUserFacingError(err));
    }
  };

  // --- Profile & Council Handlers ---
  const handleSaveProfile = async (updates: {
    nickname: string;
    avatarUrl: string;
    bio: string;
    empireId: string;
    empireName: string;
  }) => {
    if (!profile) return;
    if (sandboxMode !== 'none') {
      setProfile({ ...profile, ...updates, updatedAtMs: Date.now() });
      return;
    }
    try {
      await updateOwnProfile(profile.uid, updates);
      const refreshed = await refreshOwnProfile(profile.uid);
      if (refreshed) {
        setProfile(refreshed);
        setApprovedMembers(await fetchApprovedMembers());
      }
    } catch (err) {
      throw new Error(formatUserFacingError(err));
    }
  };

  const handleModerateUser = async (
    uid: string,
    updates: {
      status: ApprovalStatus;
      role: UserRole;
      empireId: string;
      empireName: string;
    }
  ) => {
    if (sandboxMode !== 'none') {
      setAllUsers((prev) =>
        prev.map((u) => (u.uid === uid ? { ...u, ...updates } : u))
      );
      return;
    }
    try {
      await moderateUserAccount(uid, updates);
      const [councilUsers, approved] = await Promise.all([
        fetchAllUsersForCouncil(),
        fetchApprovedMembers(),
      ]);
      setAllUsers(councilUsers);
      setApprovedMembers(approved);
    } catch (err) {
      throw new Error(formatUserFacingError(err));
    }
  };

  const handleUploadMedia = async (folder: 'avatars' | 'crests', file: File) => {
    if (!profile) throw new Error('Требуется авторизация.');
    if (sandboxMode !== 'none') {
      throw new Error('Загрузка в Storage доступна в обычном режиме Firebase. Выберите готовый знак.');
    }
    return await uploadPortalImage(folder, file, profile.uid);
  };

  const isAuthenticated = Boolean(authUid && profile);
  const isCouncil = Boolean(profile && profile.role === 'council_o7' && profile.status === 'approved');
  const pendingCount = allUsers.filter((u) => u.status === 'pending').length;

  return (
    <MotionConfig reducedMotion="user">
      {!authReady ? (
        <div className="min-h-screen bg-[#060709] avi-ambient-canvas text-[#EEF1F6] flex flex-col items-center justify-center gap-4 p-6">
          <BiohazardMark className="w-12 h-12" animated />
          <p className="text-sm font-mono text-[#9AA0A6]">
            Инициализация защищённого узла А.В.И...
          </p>
        </div>
      ) : !isAuthenticated || !profile ? (
        <>
          <AuthScreen
            onGoogleLogin={handleGoogleLogin}
            onEmailLogin={handleEmailLogin}
            onEmailRegister={handleEmailRegister}
            onOpenAi={() => setAiOpen(true)}
            authError={authError}
            busy={authBusy}
          />
          <AiAssistantDrawer
            open={aiOpen}
            onClose={() => setAiOpen(false)}
            empires={empires}
            currentUser={null}
          />
        </>
      ) : profile.status !== 'approved' ? (
        <>
          <PendingScreen
            profile={profile}
            userEmail={authEmail}
            onRefreshStatus={handleRefreshStatus}
            onUpdateApplication={handleUpdatePendingApplication}
            onSignOut={handleSignOut}
            onOpenAi={() => setAiOpen(true)}
            busy={authBusy}
          />
          <AiAssistantDrawer
            open={aiOpen}
            onClose={() => setAiOpen(false)}
            empires={empires}
            currentUser={profile}
          />
        </>
      ) : (
        <>
          <PortalShell
            activeTab={activeTab}
            onSelectTab={handleSelectTab}
            profile={profile}
            isCouncil={isCouncil}
            pendingCount={pendingCount}
            onOpenAi={() => setAiOpen(true)}
            onSignOut={() => void handleSignOut()}
          >
            {dataError ? (
              <div
                role="alert"
                className="mb-6 p-4 rounded-xl bg-red-950/40 border border-red-500/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-red-200"
              >
                <span>{dataError}</span>
                <button
                  type="button"
                  onClick={() => void loadPortalData(profile)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-red-950/70 border border-red-400/40 text-red-100 hover:bg-red-900/60 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Повторить синхронизацию</span>
                </button>
              </div>
            ) : null}

            {dataLoading && empires.length === 0 && topics.length === 0 ? (
              <div className="bg-[#0E1117] border border-white/[0.08] rounded-xl p-8 text-center text-sm font-mono text-[#9AA0A6]">
                Синхронизация данных Альянса...
              </div>
            ) : (
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeTab}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                >
                  {activeTab === 'overview' ? (
                    <AllianceOverviewView
                      profile={profile}
                      empires={empires}
                      approvedMembersCount={approvedMembers.length}
                      topics={topics}
                      isCouncil={isCouncil}
                      onNavigate={handleSelectTab}
                      onOpenTopic={handleOpenTopic}
                      onOpenEmpire={handleOpenEmpire}
                      onSeedStarterEmpires={handleSeedStarterEmpires}
                    />
                  ) : null}

                  {activeTab === 'empires' ? (
                    <EmpiresView
                      empires={empires}
                      approvedMembers={approvedMembers}
                      isCouncil={isCouncil}
                      initialSelectedId={deepLinkEmpireId}
                      onSaveEmpire={handleSaveEmpire}
                      onDeleteEmpire={handleDeleteEmpire}
                      onSeedStarterEmpires={handleSeedStarterEmpires}
                      onUploadCrest={(file) => handleUploadMedia('crests', file)}
                    />
                  ) : null}

                  {activeTab === 'forum' ? (
                    <ForumView
                      topics={topics}
                      currentUser={profile}
                      userLikes={userLikes}
                      initialTopicId={deepLinkTopicId}
                      onCreateTopic={handleCreateTopic}
                      onTogglePin={handleTogglePin}
                      onDeleteTopic={handleDeleteTopic}
                      onLoadReplies={handleLoadReplies}
                      onCreateReply={handleCreateReply}
                      onDeleteReply={handleDeleteReply}
                      onToggleLike={handleToggleLike}
                    />
                  ) : null}

                  {activeTab === 'profile' ? (
                    <ProfileView
                      profile={profile}
                      isAuthenticated={isAuthenticated}
                      authEmail={authEmail}
                      empires={empires}
                      onSaveProfile={handleSaveProfile}
                      onUploadAvatar={(file) => handleUploadMedia('avatars', file)}
                    />
                  ) : null}

                  {activeTab === 'council' && isCouncil ? (
                    <CouncilAdminView
                      users={allUsers}
                      empires={empires}
                      currentUserId={profile.uid}
                      onModerateUser={handleModerateUser}
                      onRefresh={async () => {
                        if (sandboxMode === 'none') {
                          try {
                            setAllUsers(await fetchAllUsersForCouncil());
                          } catch (err) {
                            throw new Error(formatUserFacingError(err));
                          }
                        }
                      }}
                    />
                  ) : null}
                </motion.div>
              </AnimatePresence>
            )}
          </PortalShell>

          <AiAssistantDrawer
            open={aiOpen}
            onClose={() => setAiOpen(false)}
            empires={empires}
            currentUser={profile}
          />
        </>
      )}
    </MotionConfig>
  );
}
