import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Bot, Send, X } from 'lucide-react';
import { auth } from '../firebase';
import { type EmpireRecord, type UserProfile } from '../utils/portalLogic';
import { BLUEPRINT_LIMITS } from '../utils/security';

interface ChatItem {
  id: string;
  role: 'user' | 'assistant';
  text: string;
}

interface AiAssistantDrawerProps {
  open: boolean;
  onClose: () => void;
  empires: EmpireRecord[];
  currentUser: UserProfile | null;
}

const STARTER_PROMPTS = [
  'Какие Империи входят в А.В.И.?',
  'Как устроено одобрение заявки Советом О7?',
  'Какие разделы есть на форуме портала?',
];

export function AiAssistantDrawer({
  open,
  onClose,
  empires,
  currentUser,
}: AiAssistantDrawerProps) {
  const [messages, setMessages] = useState<ChatItem[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: 'Бортовой компьютер «ИИшка А.В.И.» на связи. Подскажу информацию об Империях Альянса, правилах вступления и разделах портала.',
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, open]);

  const sendQuestion = async (questionText: string) => {
    const trimmed = questionText.trim().slice(0, BLUEPRINT_LIMITS.aiMessageMax);
    if (!trimmed || loading) return;

    setError(null);
    const userMsg: ChatItem = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
    };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setLoading(true);

    try {
      const token = auth.currentUser ? await auth.currentUser.getIdToken() : '';
      const empiresSummary = empires
        .map(
          (e) =>
            `- ${e.name} (Глава: ${e.leaderName}, Участников в списке: ${e.membersList.length}): ${e.description}`
        )
        .join('\n');

      const userContext = currentUser
        ? `Никнейм: ${currentUser.nickname}, статус: ${currentUser.status}, роль: ${currentUser.role}, Империя: ${currentUser.empireName || 'не указана'}`
        : 'Гость (не выполнен вход в аккаунт)';

      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          prompt: trimmed,
          history: messages.slice(-8).map((m) => ({ role: m.role, text: m.text })),
          empiresSummary,
          userContext,
        }),
      });

      const data = (await res.json()) as { reply?: string; error?: string };
      if (!res.ok || !data.reply) {
        throw new Error(data.error || 'Не удалось получить ответ от бортового ИИ.');
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: data.reply as string,
        },
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ошибка связи с ИИшкой А.В.И.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          key="ai-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 bg-black/65 backdrop-blur-[2px] flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-labelledby="ai-drawer-title"
        >
          <motion.div
            key="ai-panel"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            className="w-full max-w-md bg-[#0B0D12] border-l border-white/15 h-full flex flex-col"
          >
            <div className="px-5 h-16 border-b border-white/10 flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-2.5">
                <Bot className="w-5 h-5 text-[#B8F21A]" />
                <div>
                  <h2 id="ai-drawer-title" className="font-display font-bold text-base text-[#EEF1F6]">
                    ИИшка А.В.И.
                  </h2>
                  <p className="text-[11px] text-[#9AA0A6]">
                    Бортовой компьютер Альянса
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Закрыть помощника"
                className="w-9 h-9 rounded-md flex items-center justify-center text-[#9AA0A6] hover:text-[#ECEFF4] hover:bg-white/5 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div ref={scrollRef} className="flex-1 overflow-y-auto p-5 space-y-4">
              {messages.map((msg) => (
                <motion.div
                  key={msg.id}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                  className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[85%] rounded-lg px-4 py-3 text-sm leading-relaxed whitespace-pre-line ${
                      msg.role === 'user'
                        ? 'bg-[#B8F21A] text-[#060709] font-medium'
                        : 'bg-[#141820] border border-white/10 text-[#EEF1F6]'
                    }`}
                  >
                    {msg.text}
                  </div>
                </motion.div>
              ))}

              {loading ? (
                <div className="flex justify-start">
                  <div className="rounded-lg px-4 py-3 text-xs font-mono bg-[#14171F] border border-white/10 text-[#9AA0A6]">
                    Обработка запроса бортовым компьютером...
                  </div>
                </div>
              ) : null}

              {error ? (
                <div
                  role="alert"
                  className="p-3 rounded-md bg-red-950/40 border border-red-500/40 text-xs text-red-200"
                >
                  {error}
                </div>
              ) : null}
            </div>

            {messages.length <= 2 ? (
              <div className="px-5 pb-3 flex flex-wrap gap-2">
                {STARTER_PROMPTS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    disabled={loading}
                    onClick={() => void sendQuestion(q)}
                      className="px-2.5 py-1.5 text-xs rounded-md bg-[#141820] border border-white/10 text-[#B6BCC6] hover:text-[#B8F21A] hover:border-[#B8F21A]/40 transition-colors cursor-pointer text-left"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              ) : null}

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void sendQuestion(input);
                }}
                className="p-4 border-t border-white/10 bg-[#060709] flex items-center gap-2 shrink-0"
              >
                <input
                  type="text"
                  value={input}
                  maxLength={BLUEPRINT_LIMITS.aiMessageMax}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Спросите ИИшку А.В.И..."
                  aria-label="Сообщение для ИИшки А.В.И."
                  className="flex-1 min-h-11 px-3 py-2 rounded-md bg-[#0E1117] border border-white/15 text-sm text-[#EEF1F6] placeholder:text-[#6B7280] focus:outline-none focus:border-[#B8F21A]"
                />
                <button
                  type="submit"
                  disabled={loading || !input.trim()}
                  aria-label="Отправить сообщение"
                  className="w-11 h-11 rounded-md bg-[#B8F21A] text-[#060709] flex items-center justify-center hover:bg-[#a9df14] disabled:opacity-50 transition-colors shrink-0 cursor-pointer"
                >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
