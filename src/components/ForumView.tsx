import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ChevronLeft,
  Heart,
  MessageSquare,
  Pin,
  Plus,
  Quote,
  Search,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import {
  buildQuoteExcerpt,
  filterForumTopics,
  FORUM_SECTIONS,
  formatRuDateTime,
  resolveAuthorAffiliation,
  type ForumReplyRecord,
  type ForumSection,
  type ForumTopicRecord,
  type UserProfile,
} from '../utils/portalLogic';
import { BLUEPRINT_LIMITS } from '../utils/security';

interface ForumViewProps {
  topics: ForumTopicRecord[];
  currentUser: UserProfile;
  userLikes: Set<string>;
  initialTopicId?: string | null;
  onCreateTopic: (section: ForumSection, title: string, content: string) => Promise<void>;
  onTogglePin: (topicId: string, nextPinned: boolean) => Promise<void>;
  onDeleteTopic: (topicId: string) => Promise<void>;
  onLoadReplies: (topicId: string) => Promise<ForumReplyRecord[]>;
  onCreateReply: (
    topic: ForumTopicRecord,
    content: string,
    quote?: { author: string; excerpt: string }
  ) => Promise<ForumReplyRecord | void>;
  onDeleteReply: (topic: ForumTopicRecord, replyId: string) => Promise<void>;
  onToggleLike: (
    targetType: 'topic' | 'reply',
    targetId: string,
    topicId: string,
    currentCount: number
  ) => Promise<void>;
}

export function ForumView({
  topics,
  currentUser,
  userLikes,
  initialTopicId = null,
  onCreateTopic,
  onTogglePin,
  onDeleteTopic,
  onLoadReplies,
  onCreateReply,
  onDeleteReply,
  onToggleLike,
}: ForumViewProps) {
  const [activeSection, setActiveSection] = useState<ForumSection | 'all'>('all');
  const [search, setSearch] = useState('');
  const [selectedTopicId, setSelectedTopicId] = useState<string | null>(initialTopicId);
  const [replies, setReplies] = useState<ForumReplyRecord[]>([]);
  const [loadingReplies, setLoadingReplies] = useState(false);

  const [composerOpen, setComposerOpen] = useState(false);
  const [newSection, setNewSection] = useState<ForumSection>('general');
  const [newTitle, setNewTitle] = useState('');
  const [newContent, setNewContent] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [replyText, setReplyText] = useState('');
  const [quoteDraft, setQuoteDraft] = useState<{ author: string; excerpt: string } | null>(null);
  const [replyError, setReplyError] = useState<string | null>(null);

  useEffect(() => {
    setSelectedTopicId(initialTopicId ?? null);
  }, [initialTopicId]);

  const isCouncil = currentUser.role === 'council_o7';

  const visibleTopics = useMemo(
    () => filterForumTopics(topics, activeSection, search),
    [topics, activeSection, search]
  );

  const selectedTopic = useMemo(
    () => topics.find((t) => t.id === selectedTopicId) ?? null,
    [topics, selectedTopicId]
  );

  useEffect(() => {
    if (!selectedTopicId) {
      setReplies([]);
      return;
    }
    let cancelled = false;
    setLoadingReplies(true);
    setActionError(null);
    onLoadReplies(selectedTopicId)
      .then((list) => {
        if (!cancelled) setReplies(list);
      })
      .catch((err) => {
        if (!cancelled) {
          setActionError(err instanceof Error ? err.message : 'Не удалось загрузить ответы.');
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingReplies(false);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedTopicId, onLoadReplies]);

  const handleOpenCreate = () => {
    const defaultSec: ForumSection =
      activeSection !== 'all' && (activeSection !== 'announcements' || isCouncil)
        ? activeSection
        : isCouncil
          ? 'announcements'
          : 'general';
    setNewSection(defaultSec);
    setNewTitle('');
    setNewContent('');
    setFormError(null);
    setComposerOpen(true);
  };

  const handleCreateTopic = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setBusy(true);
    try {
      await onCreateTopic(newSection, newTitle, newContent);
      setComposerOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Не удалось создать тему.');
    } finally {
      setBusy(false);
    }
  };

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTopic) return;
    setReplyError(null);
    setBusy(true);
    try {
      const created = await onCreateReply(selectedTopic, replyText, quoteDraft ?? undefined);
      setReplyText('');
      setQuoteDraft(null);
      if (created) {
        setReplies((prev) => [...prev, created]);
      } else {
        const updated = await onLoadReplies(selectedTopic.id);
        setReplies(updated);
      }
    } catch (err) {
      setReplyError(err instanceof Error ? err.message : 'Не удалось отправить ответ.');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteReplyClick = async (replyId: string) => {
    if (!selectedTopic) return;
    setActionError(null);
    setBusy(true);
    try {
      await onDeleteReply(selectedTopic, replyId);
      setReplies((prev) => prev.filter((r) => r.id !== replyId));
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Не удалось удалить ответ.');
    } finally {
      setBusy(false);
    }
  };

  const renderAuthorBadge = (authorName: string, authorEmpire: string, authorIsCouncil: boolean) => {
    const affiliation = resolveAuthorAffiliation({ authorIsCouncil, authorEmpire });
    return (
      <span className="inline-flex flex-wrap items-center gap-2 text-xs">
        <strong className="text-[#EEF1F6] font-semibold">{authorName}</strong>
        <span
          className={`px-1.5 py-0.5 rounded-sm font-mono text-[11px] border ${
            affiliation.isCouncil
              ? 'border-[#B8F21A]/50 text-[#B8F21A] bg-[#B8F21A]/10'
              : 'border-white/10 text-[#9AA0A6] bg-[#060709]'
          }`}
        >
          {affiliation.label}
        </span>
      </span>
    );
  };

  if (selectedTopic) {
    const topicLiked = userLikes.has(`topic_${selectedTopic.id}_${currentUser.uid}`);
    const sectionMeta = FORUM_SECTIONS.find((s) => s.id === selectedTopic.section);
    const canDeleteTopic = isCouncil || selectedTopic.authorId === currentUser.uid;

    return (
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
        className="space-y-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => {
              setSelectedTopicId(null);
              setQuoteDraft(null);
              setActionError(null);
            }}
            className="inline-flex items-center gap-2 px-3 py-2 text-sm font-medium rounded-md border border-white/10 bg-[#0E1117] text-[#B6BCC6] hover:text-[#EEF1F6] cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Ко всем темам</span>
          </button>

          <div className="flex items-center gap-2">
            {isCouncil ? (
              <button
                type="button"
                onClick={() =>
                  void onTogglePin(selectedTopic.id, !selectedTopic.isPinned).catch((err) =>
                    setActionError(err instanceof Error ? err.message : 'Ошибка обновления темы.')
                  )
                }
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md border border-white/15 bg-[#0E1117] text-[#EEF1F6] hover:border-[#B8F21A]/50 cursor-pointer"
              >
                <Pin className="w-3.5 h-3.5 text-[#B8F21A]" />
                <span>{selectedTopic.isPinned ? 'Открепить' : 'Закрепить'}</span>
              </button>
            ) : null}
            {canDeleteTopic ? (
              <button
                type="button"
                onClick={() => {
                  void onDeleteTopic(selectedTopic.id)
                    .then(() => setSelectedTopicId(null))
                    .catch((err) =>
                      setActionError(err instanceof Error ? err.message : 'Не удалось удалить тему.')
                    );
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md border border-red-500/40 bg-red-950/30 text-red-300 hover:bg-red-950/60 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Удалить тему</span>
              </button>
            ) : null}
          </div>
        </div>

        {actionError ? (
          <div role="alert" className="p-3 rounded-lg bg-red-950/40 border border-red-500/40 text-xs text-red-200">
            {actionError}
          </div>
        ) : null}

        {/* Topic Post */}
        <article className="bg-[#0E1117] border border-white/[0.08] rounded-xl p-6 space-y-5">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#9AA0A6]">
              <span>{sectionMeta?.label ?? 'Форум'}</span>
              {selectedTopic.isPinned ? (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#B8F21A] font-medium">Закреплено</span>
                </>
              ) : null}
              <span aria-hidden="true">·</span>
              <span className="font-mono">{formatRuDateTime(selectedTopic.createdAtMs)}</span>
            </div>
            <h1 className="font-display font-bold text-2xl text-[#EEF1F6] [text-wrap:balance]">
              {selectedTopic.title}
            </h1>
            {renderAuthorBadge(
              selectedTopic.authorName,
              selectedTopic.authorEmpire,
              selectedTopic.authorIsCouncil
            )}
          </div>

          <p className="text-sm sm:text-base text-[#D1D5DB] leading-relaxed whitespace-pre-line">
            {selectedTopic.content}
          </p>

          <div className="flex items-center gap-4 pt-4 border-t border-white/[0.08]">
            <button
              type="button"
              onClick={() =>
                void onToggleLike(
                  'topic',
                  selectedTopic.id,
                  selectedTopic.id,
                  selectedTopic.likesCount
                ).catch((err) =>
                  setActionError(err instanceof Error ? err.message : 'Не удалось обновить отметку.')
                )
              }
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium border transition-colors cursor-pointer ${
                topicLiked
                  ? 'border-[#B8F21A]/60 bg-[#B8F21A]/15 text-[#B8F21A]'
                  : 'border-white/10 text-[#9AA0A6] hover:text-[#EEF1F6]'
              }`}
            >
              <Heart className={`w-3.5 h-3.5 ${topicLiked ? 'fill-current' : ''}`} />
              <span className="font-mono">{selectedTopic.likesCount}</span>
            </button>

            <button
              type="button"
              onClick={() =>
                setQuoteDraft({
                  author: selectedTopic.authorName,
                  excerpt: buildQuoteExcerpt(selectedTopic.content),
                })
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium border border-white/10 text-[#9AA0A6] hover:text-[#EEF1F6] cursor-pointer"
            >
              <Quote className="w-3.5 h-3.5" />
              <span>Цитировать</span>
            </button>
          </div>
        </article>

        {/* Replies List */}
        <section className="space-y-3">
          <h2 className="font-display font-semibold text-base text-[#EEF1F6]">
            Ответы ({replies.length})
          </h2>

          {loadingReplies ? (
            <div className="bg-[#0E1117] border border-white/[0.08] rounded-xl p-6 text-sm text-[#9AA0A6]">
              Загрузка сообщений...
            </div>
          ) : replies.length === 0 ? (
            <div className="bg-[#0E1117] border border-white/[0.08] rounded-xl p-6 text-sm text-[#9AA0A6]">
              Ответов пока нет. Оставьте первый комментарий ниже.
            </div>
          ) : (
            <div className="space-y-3">
              {replies.map((reply, idx) => {
                const replyLiked = userLikes.has(`reply_${reply.id}_${currentUser.uid}`);
                const canDeleteReply = isCouncil || reply.authorId === currentUser.uid;
                return (
                  <motion.article
                    key={reply.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: 0.18,
                      delay: Math.min(idx * 0.03, 0.15),
                      ease: [0.16, 1, 0.3, 1],
                    }}
                    className="bg-[#0E1117] border border-white/[0.08] rounded-xl p-5 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      {renderAuthorBadge(
                        reply.authorName,
                        reply.authorEmpire,
                        reply.authorIsCouncil
                      )}
                      <span className="text-xs font-mono text-[#6B7280]">
                        {formatRuDateTime(reply.createdAtMs)}
                      </span>
                    </div>

                    {reply.quoteExcerpt ? (
                      <blockquote className="p-3 rounded-md bg-[#060709] border border-white/10 text-xs text-[#9AA0A6] space-y-1">
                        <div className="font-semibold text-[#B6BCC6]">
                          Цитата · {reply.quoteAuthor}
                        </div>
                        <p className="italic">{reply.quoteExcerpt}</p>
                      </blockquote>
                    ) : null}

                    <p className="text-sm text-[#D1D5DB] leading-relaxed whitespace-pre-line">
                      {reply.content}
                    </p>

                    <div className="flex items-center justify-between gap-3 pt-2">
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() =>
                            void onToggleLike(
                              'reply',
                              reply.id,
                              selectedTopic.id,
                              reply.likesCount
                            ).catch((err) =>
                              setActionError(
                                err instanceof Error ? err.message : 'Не удалось обновить отметку.'
                              )
                            )
                          }
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium border transition-colors cursor-pointer ${
                            replyLiked
                              ? 'border-[#B8F21A]/60 bg-[#B8F21A]/15 text-[#B8F21A]'
                              : 'border-white/10 text-[#9AA0A6] hover:text-[#EEF1F6]'
                          }`}
                        >
                          <Heart className={`w-3.5 h-3.5 ${replyLiked ? 'fill-current' : ''}`} />
                          <span className="font-mono">{reply.likesCount}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            setQuoteDraft({
                              author: reply.authorName,
                              excerpt: buildQuoteExcerpt(reply.content),
                            })
                          }
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium border border-white/10 text-[#9AA0A6] hover:text-[#EEF1F6] cursor-pointer"
                        >
                          <Quote className="w-3.5 h-3.5" />
                          <span>Цитировать</span>
                        </button>
                      </div>

                      {canDeleteReply ? (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleDeleteReplyClick(reply.id)}
                          className="text-xs text-red-400 hover:text-red-300 cursor-pointer"
                        >
                          Удалить
                        </button>
                      ) : null}
                    </div>
                  </motion.article>
                );
              })}
            </div>
          )}
        </section>

        {/* Reply Composer */}
        <form
          onSubmit={(e) => void handleSendReply(e)}
          className="bg-[#0E1117] border border-white/[0.08] rounded-xl p-5 space-y-4"
        >
          <h3 className="font-display font-semibold text-sm text-[#EEF1F6]">
            Написать ответ
          </h3>

          {quoteDraft ? (
            <div className="p-3 rounded-md bg-[#060709] border border-[#B8F21A]/30 flex items-start justify-between gap-3 text-xs">
              <div className="space-y-1 min-w-0">
                <div className="text-[#B8F21A] font-medium">
                  Цитирование · {quoteDraft.author}
                </div>
                <p className="text-[#9AA0A6] truncate">{quoteDraft.excerpt}</p>
              </div>
              <button
                type="button"
                onClick={() => setQuoteDraft(null)}
                aria-label="Убрать цитату"
                className="text-[#9AA0A6] hover:text-[#EEF1F6] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ) : null}

          <textarea
            required
            rows={3}
            maxLength={BLUEPRINT_LIMITS.replyContent.max}
            value={replyText}
            onChange={(e) => setReplyText(e.target.value)}
            placeholder="Введите сообщение..."
            aria-label="Текст ответа"
            className="w-full px-3 py-2 rounded-md bg-[#060709] border border-white/15 text-sm text-[#EEF1F6] placeholder:text-[#6B7280] focus:outline-none focus:border-[#B8F21A]"
          />

          {replyError ? (
            <p role="alert" className="text-xs text-red-400">
              {replyError}
            </p>
          ) : null}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={busy}
              className="inline-flex items-center gap-2 min-h-10 px-4 py-2 rounded-md bg-[#B8F21A] text-[#060709] text-sm font-semibold hover:bg-[#a9df14] disabled:opacity-50 cursor-pointer"
            >
              <Send className="w-4 h-4" />
              <span>Отправить</span>
            </button>
          </div>
        </form>
      </motion.div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display font-bold text-2xl sm:text-3xl text-[#EEF1F6]">
            Форум сообщества
          </h1>
          <p className="text-sm text-[#9AA0A6]">
            Объявления Совета О7, дипломатия Империй и общие обсуждения А.В.И.
          </p>
        </div>

        <button
          type="button"
          onClick={handleOpenCreate}
          className="inline-flex items-center justify-center gap-2 min-h-10 px-4 py-2 rounded-md bg-[#B8F21A] text-[#060709] text-sm font-semibold hover:bg-[#a9df14] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Создать тему</span>
        </button>
      </div>

      {/* Section Filter Tabs & Search */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-[#0E1117] border border-white/[0.08] rounded-xl">
          <button
            type="button"
            onClick={() => setActiveSection('all')}
            className={`px-3 py-1.5 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
              activeSection === 'all'
                ? 'bg-[#151A23] text-[#B8F21A]'
                : 'text-[#9AA0A6] hover:text-[#EEF1F6]'
            }`}
          >
            Все разделы
          </button>
          {FORUM_SECTIONS.map((sec) => (
            <button
              key={sec.id}
              type="button"
              onClick={() => setActiveSection(sec.id)}
              className={`px-3 py-1.5 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                activeSection === sec.id
                  ? 'bg-[#151A23] text-[#B8F21A]'
                  : 'text-[#9AA0A6] hover:text-[#EEF1F6]'
              }`}
            >
              {sec.label}
            </button>
          ))}
        </div>

        <div className="relative w-full lg:w-64">
          <Search className="w-4 h-4 text-[#6B7280] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Поиск по темам..."
            aria-label="Поиск по темам форума"
            className="w-full min-h-10 pl-9 pr-3 py-2 rounded-md bg-[#0E1117] border border-white/10 text-sm text-[#EEF1F6] placeholder:text-[#6B7280] focus:outline-none focus:border-[#B8F21A]"
          />
        </div>
      </div>

      {/* Topics List */}
      {visibleTopics.length === 0 ? (
        <div className="bg-[#0E1117] border border-white/[0.08] rounded-xl p-8 text-center space-y-3">
          <MessageSquare className="w-9 h-9 text-[#6B7280] mx-auto" />
          <h2 className="font-display font-semibold text-lg text-[#EEF1F6]">
            Тем пока нет
          </h2>
          <p className="text-sm text-[#9AA0A6]">
            Создайте первую тему в выбранном разделе или измените поисковый запрос.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-white/[0.08] bg-[#0E1117] border border-white/[0.08] rounded-xl overflow-hidden">
          {visibleTopics.map((topic, idx) => {
            const sectionLabel =
              FORUM_SECTIONS.find((s) => s.id === topic.section)?.label ?? topic.section;
            const affiliation = resolveAuthorAffiliation({
              authorIsCouncil: topic.authorIsCouncil,
              authorEmpire: topic.authorEmpire,
            });
            return (
              <motion.div
                key={topic.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.2,
                  delay: Math.min(idx * 0.03, 0.18),
                  ease: [0.16, 1, 0.3, 1],
                }}
                className="p-4 sm:p-5 hover:bg-white/[0.025] transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#9AA0A6]">
                    {topic.isPinned ? (
                      <span className="inline-flex items-center gap-1 text-[#B8F21A] font-medium">
                        <Pin className="w-3 h-3" />
                        Закреплено
                      </span>
                    ) : null}
                    {topic.isPinned ? <span aria-hidden="true">·</span> : null}
                    <span>{sectionLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono">{formatRuDateTime(topic.createdAtMs)}</span>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedTopicId(topic.id)}
                    className="block text-left font-display font-semibold text-base sm:text-lg text-[#EEF1F6] hover:text-[#B8F21A] transition-colors cursor-pointer"
                  >
                    {topic.title}
                  </button>

                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#9AA0A6]">
                    <span className="text-[#EEF1F6] font-medium">{topic.authorName}</span>
                    <span
                      className={`px-1.5 py-0.5 rounded-sm font-mono text-[11px] border ${
                        affiliation.isCouncil
                          ? 'border-[#B8F21A]/50 text-[#B8F21A] bg-[#B8F21A]/10'
                          : 'border-white/10 text-[#9AA0A6] bg-[#060709]'
                      }`}
                    >
                      {affiliation.label}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-4 text-xs font-mono text-[#9AA0A6] shrink-0">
                  <span className="inline-flex items-center gap-1.5">
                    <MessageSquare className="w-3.5 h-3.5" />
                    {topic.repliesCount}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Heart className="w-3.5 h-3.5" />
                    {topic.likesCount}
                  </span>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}

      {/* New Topic Modal */}
      <AnimatePresence>
        {composerOpen ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="new-topic-title"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="bg-[#0E1117] border border-white/15 rounded-xl max-w-xl w-full p-6 space-y-5"
            >
              <div className="flex items-center justify-between gap-4 pb-3 border-b border-white/10">
                <h2 id="new-topic-title" className="font-display font-bold text-xl text-[#EEF1F6]">
                  Новая тема на форуме
                </h2>
                <button
                  type="button"
                  onClick={() => setComposerOpen(false)}
                  aria-label="Закрыть окно"
                  className="w-9 h-9 rounded-md flex items-center justify-center text-[#9AA0A6] hover:text-[#EEF1F6] hover:bg-white/5 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={(e) => void handleCreateTopic(e)} className="space-y-4">
                <div>
                  <label htmlFor="topic-section" className="block text-xs font-medium text-[#B6BCC6] mb-1.5">
                    Раздел форума
                  </label>
                  <select
                    id="topic-section"
                    value={newSection}
                    onChange={(e) => setNewSection(e.target.value as ForumSection)}
                    className="w-full min-h-10 px-3 py-2 rounded-md bg-[#060709] border border-white/15 text-sm text-[#EEF1F6] focus:outline-none focus:border-[#B8F21A]"
                  >
                    {FORUM_SECTIONS.map((sec) => {
                      const disabled = sec.councilOnlyCreate && !isCouncil;
                      return (
                        <option key={sec.id} value={sec.id} disabled={disabled}>
                          {sec.label} {disabled ? '(только Совет О7)' : ''}
                        </option>
                      );
                    })}
                  </select>
                </div>

                <div>
                  <label htmlFor="topic-title" className="block text-xs font-medium text-[#B6BCC6] mb-1.5">
                    Заголовок темы
                  </label>
                  <input
                    id="topic-title"
                    type="text"
                    required
                    minLength={BLUEPRINT_LIMITS.topicTitle.min}
                    maxLength={BLUEPRINT_LIMITS.topicTitle.max}
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    className="w-full min-h-10 px-3 py-2 rounded-md bg-[#060709] border border-white/15 text-sm text-[#EEF1F6] focus:outline-none focus:border-[#B8F21A]"
                  />
                </div>

                <div>
                  <label htmlFor="topic-content" className="block text-xs font-medium text-[#B6BCC6] mb-1.5">
                    Сообщение
                  </label>
                  <textarea
                    id="topic-content"
                    required
                    rows={5}
                    minLength={BLUEPRINT_LIMITS.topicContent.min}
                    maxLength={BLUEPRINT_LIMITS.topicContent.max}
                    value={newContent}
                    onChange={(e) => setNewContent(e.target.value)}
                    className="w-full px-3 py-2 rounded-md bg-[#060709] border border-white/15 text-sm text-[#EEF1F6] focus:outline-none focus:border-[#B8F21A]"
                  />
                </div>

                {formError ? (
                  <p role="alert" className="text-xs text-red-400">
                    {formError}
                  </p>
                ) : null}

                <div className="flex justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setComposerOpen(false)}
                    className="px-4 py-2 text-sm font-medium rounded-md border border-white/15 text-[#B6BCC6] hover:text-[#EEF1F6] cursor-pointer"
                  >
                    Отмена
                  </button>
                  <button
                    type="submit"
                    disabled={busy}
                    className="px-5 py-2 text-sm font-semibold rounded-md bg-[#B8F21A] text-[#060709] hover:bg-[#a9df14] disabled:opacity-50 cursor-pointer"
                  >
                    Опубликовать
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
