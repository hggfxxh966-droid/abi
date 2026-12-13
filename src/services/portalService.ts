import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
  type DocumentData,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { db, handleFirestoreError, OperationType, storage } from '../firebase';
import {
  type ApprovalStatus,
  type EmpireRecord,
  type ForumReplyRecord,
  type ForumSection,
  type ForumTopicRecord,
  type UserProfile,
  type UserRole,
} from '../utils/portalLogic';
import { BLUEPRINT_LIMITS, isSafeMediaUrl, sanitizeId, sanitizePlainText } from '../utils/security';
import { BOOTSTRAP_ADMIN_EMAIL, STARTER_EMPIRES_SEED } from '../data/presetData';

function tsToMs(val: unknown): number {
  if (val instanceof Timestamp) return val.toMillis();
  if (typeof val === 'number') return val;
  return Date.now();
}

function mapUserPublic(data: DocumentData): UserProfile {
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

function mapEmpire(data: DocumentData): EmpireRecord {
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

function mapTopic(data: DocumentData): ForumTopicRecord {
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

function mapReply(data: DocumentData): ForumReplyRecord {
  return {
    id: String(data.id ?? ''),
    topicId: String(data.topicId ?? ''),
    content: String(data.content ?? ''),
    quoteAuthor: String(data.quoteAuthor ?? ''),
    quoteExcerpt: String(data.quoteExcerpt ?? ''),
    authorId: String(data.authorId ?? ''),
    authorName: String(data.authorName ?? ''),
    authorEmpire: String(data.authorEmpire ?? ''),
    authorIsCouncil: Boolean(data.authorIsCouncil),
    likesCount: typeof data.likesCount === 'number' ? data.likesCount : 0,
    createdAtMs: tsToMs(data.createdAt),
    updatedAtMs: tsToMs(data.updatedAt),
  };
}

const inFlightProfileSync = new Map<string, Promise<UserProfile>>();

export function ensureUserProfile(
  user: User,
  preferredNickname?: string
): Promise<UserProfile> {
  const existing = inFlightProfileSync.get(user.uid);
  if (existing && !preferredNickname) {
    return existing;
  }

  const task = runEnsureUserProfile(user, preferredNickname).finally(() => {
    inFlightProfileSync.delete(user.uid);
  });
  inFlightProfileSync.set(user.uid, task);
  return task;
}

async function runEnsureUserProfile(
  user: User,
  preferredNickname?: string
): Promise<UserProfile> {
  const publicPath = `usersPublic/${user.uid}`;
  const privatePath = `usersPrivate/${user.uid}`;

  let existingSnap;
  try {
    existingSnap = await getDoc(doc(db, 'usersPublic', user.uid));
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, publicPath);
  }

  const isBootstrappedCouncil =
    user.email === BOOTSTRAP_ADMIN_EMAIL && user.emailVerified === true;

  if (existingSnap.exists()) {
    const mapped = mapUserPublic(existingSnap.data());
    if (
      isBootstrappedCouncil &&
      (mapped.role !== 'council_o7' || mapped.status !== 'approved')
    ) {
      try {
        await updateDoc(doc(db, 'usersPublic', user.uid), {
          role: 'council_o7',
          status: 'approved',
          updatedAt: serverTimestamp(),
        });
        return {
          ...mapped,
          role: 'council_o7',
          status: 'approved',
          updatedAtMs: Date.now(),
        };
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, publicPath);
      }
    }
    return mapped;
  }

  const rawNickname =
    preferredNickname ||
    user.displayName ||
    user.email?.split('@')[0] ||
    `Участник_${user.uid.slice(0, 6)}`;
  let safeNickname = sanitizePlainText(rawNickname, BLUEPRINT_LIMITS.nickname.max);
  if (safeNickname.length < BLUEPRINT_LIMITS.nickname.min) {
    safeNickname = `Участник_${user.uid.slice(0, 4)}`;
  }

  const safePhoto =
    user.photoURL &&
    user.photoURL.length <= BLUEPRINT_LIMITS.avatarUrl.max &&
    isSafeMediaUrl(user.photoURL)
      ? user.photoURL
      : '';

  const publicPayload = {
    uid: user.uid,
    nickname: safeNickname,
    avatarUrl: safePhoto,
    bio: '',
    empireId: '',
    empireName: '',
    role: (isBootstrappedCouncil ? 'council_o7' : 'member') as UserRole,
    status: (isBootstrappedCouncil ? 'approved' : 'pending') as ApprovalStatus,
    joinedAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  const privatePayload = {
    uid: user.uid,
    email: sanitizePlainText(user.email ?? '', 254),
    createdAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'usersPublic', user.uid), publicPayload);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, publicPath);
  }

  try {
    const privSnap = await getDoc(doc(db, 'usersPrivate', user.uid));
    if (!privSnap.exists()) {
      await setDoc(doc(db, 'usersPrivate', user.uid), privatePayload);
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, privatePath);
  }

  try {
    const created = await getDoc(doc(db, 'usersPublic', user.uid));
    if (created.exists()) {
      return mapUserPublic(created.data());
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, publicPath);
  }

  return {
    ...publicPayload,
    joinedAtMs: Date.now(),
    updatedAtMs: Date.now(),
  };
}

export async function refreshOwnProfile(uid: string): Promise<UserProfile | null> {
  const path = `usersPublic/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'usersPublic', uid));
    return snap.exists() ? mapUserPublic(snap.data()) : null;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function updateOwnProfile(
  uid: string,
  updates: {
    nickname: string;
    avatarUrl: string;
    bio: string;
    empireId: string;
    empireName: string;
  }
): Promise<void> {
  const cleanNick = sanitizePlainText(updates.nickname, BLUEPRINT_LIMITS.nickname.max);
  if (cleanNick.length < BLUEPRINT_LIMITS.nickname.min) {
    throw new Error('Никнейм должен содержать от 2 до 40 символов.');
  }
  if (!isSafeMediaUrl(updates.avatarUrl)) {
    throw new Error('Недопустимая ссылка на аватарку. Используйте HTTPS или встроенный герб.');
  }
  if (updates.avatarUrl.trim().length > BLUEPRINT_LIMITS.avatarUrl.max) {
    throw new Error('Ссылка на аватарку слишком длинная (максимум 500 символов).');
  }
  const cleanBio = sanitizePlainText(updates.bio, BLUEPRINT_LIMITS.bio.max);

  const path = `usersPublic/${uid}`;
  try {
    await updateDoc(doc(db, 'usersPublic', uid), {
      nickname: cleanNick,
      avatarUrl: updates.avatarUrl.trim(),
      bio: cleanBio,
      empireId: updates.empireId.trim(),
      empireName: sanitizePlainText(updates.empireName, BLUEPRINT_LIMITS.empireName.max),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function fetchApprovedMembers(): Promise<UserProfile[]> {
  const path = 'usersPublic';
  try {
    const q = query(
      collection(db, path),
      where('status', '==', 'approved'),
      limit(150)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => mapUserPublic(d.data()));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function fetchAllUsersForCouncil(): Promise<UserProfile[]> {
  const pubPath = 'usersPublic';
  const privPath = 'usersPrivate';
  try {
    const [pubSnap, privSnap] = await Promise.all([
      getDocs(query(collection(db, pubPath), orderBy('joinedAt', 'desc'), limit(200))),
      getDocs(query(collection(db, privPath), limit(200))),
    ]);

    const emails = new Map<string, string>();
    for (const d of privSnap.docs) {
      const data = d.data();
      if (typeof data.uid === 'string' && typeof data.email === 'string') {
        emails.set(data.uid, data.email);
      }
    }

    return pubSnap.docs.map((d) => {
      const profile = mapUserPublic(d.data());
      return {
        ...profile,
        email: emails.get(profile.uid),
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, pubPath);
  }
}

export async function moderateUserAccount(
  uid: string,
  updates: {
    status: ApprovalStatus;
    role: UserRole;
    empireId: string;
    empireName: string;
  }
): Promise<void> {
  const path = `usersPublic/${uid}`;
  try {
    await updateDoc(doc(db, 'usersPublic', uid), {
      status: updates.status,
      role: updates.role,
      empireId: updates.empireId.trim(),
      empireName: sanitizePlainText(updates.empireName, BLUEPRINT_LIMITS.empireName.max),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function fetchEmpires(): Promise<EmpireRecord[]> {
  const path = 'empires';
  try {
    const q = query(collection(db, path), orderBy('name', 'asc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => mapEmpire(d.data()));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function saveEmpire(
  councilUid: string,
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
): Promise<string> {
  const cleanName = sanitizePlainText(payload.name, BLUEPRINT_LIMITS.empireName.max);
  const cleanLeader = sanitizePlainText(payload.leaderName, BLUEPRINT_LIMITS.leaderName.max);
  const cleanDesc = sanitizePlainText(
    payload.description,
    BLUEPRINT_LIMITS.empireDescription.max
  );
  const cleanRules = sanitizePlainText(payload.rules, BLUEPRINT_LIMITS.empireRules.max);
  const cleanFeatures = sanitizePlainText(
    payload.features,
    BLUEPRINT_LIMITS.empireFeatures.max
  );

  if (cleanName.length < BLUEPRINT_LIMITS.empireName.min) {
    throw new Error('Название Империи должно содержать минимум 2 символа.');
  }
  if (cleanLeader.length < BLUEPRINT_LIMITS.leaderName.min) {
    throw new Error('Имя главы Империи должно содержать минимум 2 символа.');
  }
  if (cleanDesc.length < BLUEPRINT_LIMITS.empireDescription.min) {
    throw new Error('Описание Империи должно содержать минимум 10 символов.');
  }
  if (!isSafeMediaUrl(payload.crestUrl)) {
    throw new Error('Недопустимый URL герба. Используйте HTTPS или встроенную галерею.');
  }
  if (payload.crestUrl.trim().length > BLUEPRINT_LIMITS.avatarUrl.max) {
    throw new Error('Ссылка на герб слишком длинная (максимум 500 символов).');
  }

  const empireId = isUpdate && payload.id
    ? payload.id
    : sanitizeId(`emp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`);

  const path = `empires/${empireId}`;
  const cleanMembers = payload.membersList
    .map((m) => sanitizePlainText(m, BLUEPRINT_LIMITS.empireMemberNameMax))
    .filter(Boolean)
    .slice(0, BLUEPRINT_LIMITS.empireMembersMax);

  if (isUpdate) {
    try {
      await updateDoc(doc(db, 'empires', empireId), {
        name: cleanName,
        crestUrl: payload.crestUrl.trim(),
        leaderName: cleanLeader,
        description: cleanDesc,
        rules: cleanRules,
        features: cleanFeatures,
        membersList: cleanMembers,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  } else {
    try {
      await setDoc(doc(db, 'empires', empireId), {
        id: empireId,
        name: cleanName,
        crestUrl: payload.crestUrl.trim(),
        leaderName: cleanLeader,
        description: cleanDesc,
        rules: cleanRules,
        features: cleanFeatures,
        membersList: cleanMembers,
        createdBy: councilUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  }

  return empireId;
}

export async function removeEmpire(empireId: string): Promise<void> {
  const path = `empires/${empireId}`;
  try {
    await deleteDoc(doc(db, 'empires', empireId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function seedStarterEmpires(councilUid: string): Promise<void> {
  const batch = writeBatch(db);
  for (const emp of STARTER_EMPIRES_SEED) {
    const refDoc = doc(db, 'empires', emp.id);
    batch.set(refDoc, {
      ...emp,
      createdBy: councilUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }
  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'empires');
  }
}

export async function fetchForumTopics(): Promise<ForumTopicRecord[]> {
  const path = 'forumTopics';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => mapTopic(d.data()));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function createForumTopic(params: {
  section: ForumSection;
  title: string;
  content: string;
  author: UserProfile;
}): Promise<string> {
  const cleanTitle = sanitizePlainText(params.title, BLUEPRINT_LIMITS.topicTitle.max);
  const cleanContent = sanitizePlainText(params.content, BLUEPRINT_LIMITS.topicContent.max);

  if (cleanTitle.length < BLUEPRINT_LIMITS.topicTitle.min) {
    throw new Error('Заголовок темы должен содержать минимум 3 символа.');
  }
  if (cleanContent.length < BLUEPRINT_LIMITS.topicContent.min) {
    throw new Error('Текст темы должен содержать минимум 5 символов.');
  }

  const topicId = sanitizeId(`topic-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`);
  const path = `forumTopics/${topicId}`;

  try {
    await setDoc(doc(db, 'forumTopics', topicId), {
      id: topicId,
      section: params.section,
      title: cleanTitle,
      content: cleanContent,
      authorId: params.author.uid,
      authorName: sanitizePlainText(params.author.nickname, BLUEPRINT_LIMITS.nickname.max),
      authorEmpire: sanitizePlainText(params.author.empireName, BLUEPRINT_LIMITS.empireName.max),
      authorIsCouncil: params.author.role === 'council_o7',
      isPinned: false,
      repliesCount: 0,
      likesCount: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
  return topicId;
}

export async function togglePinTopic(topicId: string, isPinned: boolean): Promise<void> {
  const path = `forumTopics/${topicId}`;
  try {
    await updateDoc(doc(db, 'forumTopics', topicId), {
      isPinned,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteForumTopic(topicId: string): Promise<void> {
  const path = `forumTopics/${topicId}`;
  try {
    await deleteDoc(doc(db, 'forumTopics', topicId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function fetchTopicReplies(topicId: string): Promise<ForumReplyRecord[]> {
  const path = `forumTopics/${topicId}/replies`;
  try {
    const q = query(collection(db, 'forumTopics', topicId, 'replies'), orderBy('createdAt', 'asc'), limit(150));
    const snap = await getDocs(q);
    return snap.docs.map((d) => mapReply(d.data()));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function createForumReply(params: {
  topic: ForumTopicRecord;
  content: string;
  quoteAuthor?: string;
  quoteExcerpt?: string;
  author: UserProfile;
}): Promise<ForumReplyRecord> {
  const cleanContent = sanitizePlainText(params.content, BLUEPRINT_LIMITS.replyContent.max);
  if (cleanContent.length < BLUEPRINT_LIMITS.replyContent.min) {
    throw new Error('Введите текст ответа.');
  }

  const replyId = sanitizeId(`rep-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`);
  const batch = writeBatch(db);
  const replyRef = doc(db, 'forumTopics', params.topic.id, 'replies', replyId);
  const topicRef = doc(db, 'forumTopics', params.topic.id);

  const safeQuoteAuthor = sanitizePlainText(params.quoteAuthor ?? '', BLUEPRINT_LIMITS.quoteAuthorMax);
  const safeQuoteExcerpt = sanitizePlainText(params.quoteExcerpt ?? '', BLUEPRINT_LIMITS.quoteExcerptMax);
  const safeAuthorName = sanitizePlainText(params.author.nickname, BLUEPRINT_LIMITS.nickname.max);
  const safeAuthorEmpire = sanitizePlainText(params.author.empireName, BLUEPRINT_LIMITS.empireName.max);
  const isCouncil = params.author.role === 'council_o7';

  batch.set(replyRef, {
    id: replyId,
    topicId: params.topic.id,
    content: cleanContent,
    quoteAuthor: safeQuoteAuthor,
    quoteExcerpt: safeQuoteExcerpt,
    authorId: params.author.uid,
    authorName: safeAuthorName,
    authorEmpire: safeAuthorEmpire,
    authorIsCouncil: isCouncil,
    likesCount: 0,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.update(topicRef, {
    repliesCount: increment(1),
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `forumTopics/${params.topic.id}/replies/${replyId}`);
  }

  return {
    id: replyId,
    topicId: params.topic.id,
    content: cleanContent,
    quoteAuthor: safeQuoteAuthor,
    quoteExcerpt: safeQuoteExcerpt,
    authorId: params.author.uid,
    authorName: safeAuthorName,
    authorEmpire: safeAuthorEmpire,
    authorIsCouncil: isCouncil,
    likesCount: 0,
    createdAtMs: Date.now(),
    updatedAtMs: Date.now(),
  };
}

export async function deleteForumReply(topic: ForumTopicRecord, replyId: string): Promise<void> {
  const batch = writeBatch(db);
  batch.delete(doc(db, 'forumTopics', topic.id, 'replies', replyId));
  batch.update(doc(db, 'forumTopics', topic.id), {
    repliesCount: increment(-1),
    updatedAt: serverTimestamp(),
  });
  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `forumTopics/${topic.id}/replies/${replyId}`);
  }
}

export async function fetchUserLikes(uid: string): Promise<Set<string>> {
  const path = 'forumLikes';
  try {
    const q = query(collection(db, path), where('userId', '==', uid), limit(300));
    const snap = await getDocs(q);
    return new Set(snap.docs.map((d) => d.id));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function toggleForumLike(params: {
  targetType: 'topic' | 'reply';
  targetId: string;
  topicId: string;
  currentCount: number;
  uid: string;
  alreadyLiked: boolean;
}): Promise<boolean> {
  const likeId = `${params.targetType}_${params.targetId}_${params.uid}`;
  const likeRef = doc(db, 'forumLikes', likeId);
  const targetRef =
    params.targetType === 'topic'
      ? doc(db, 'forumTopics', params.targetId)
      : doc(db, 'forumTopics', params.topicId, 'replies', params.targetId);

  const batch = writeBatch(db);
  if (params.alreadyLiked) {
    batch.delete(likeRef);
    batch.update(targetRef, {
      likesCount: increment(-1),
      updatedAt: serverTimestamp(),
    });
  } else {
    batch.set(likeRef, {
      targetType: params.targetType,
      targetId: params.targetId,
      topicId: params.topicId,
      userId: params.uid,
      createdAt: serverTimestamp(),
    });
    batch.update(targetRef, {
      likesCount: increment(1),
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
    return !params.alreadyLiked;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `forumLikes/${likeId}`);
  }
}

export async function uploadPortalImage(
  folder: 'avatars' | 'crests',
  file: File,
  uid: string
): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Можно загружать только изображения (PNG, JPEG, WebP).');
  }
  if (file.size > 2 * 1024 * 1024) {
    throw new Error('Максимальный размер файла — 2 МБ.');
  }

  const ext = file.name.split('.').pop()?.replace(/[^a-zA-Z0-9]/g, '').slice(0, 6) || 'png';
  const fileRef = ref(storage, `${folder}/${uid}/${Date.now()}.${ext}`);
  try {
    await uploadBytes(fileRef, file, { contentType: file.type });
    return await getDownloadURL(fileRef);
  } catch {
    throw new Error(
      'Загрузка в Storage не настроена для проекта. Выберите готовый знак из галереи ниже или вставьте HTTPS-ссылку.'
    );
  }
}
