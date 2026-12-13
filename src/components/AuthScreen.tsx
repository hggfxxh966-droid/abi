import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertCircle,
  ArrowRight,
  Bot,
  KeyRound,
  Lock,
  Mail,
  ShieldCheck,
  UserPlus,
} from 'lucide-react';
import { BiohazardMark, MediaImage } from './BiohazardLogo';
import { PORTAL_ASSETS } from '../data/presetData';

interface AuthScreenProps {
  onGoogleLogin: () => Promise<void>;
  onEmailLogin: (email: string, password: string) => Promise<void>;
  onEmailRegister: (email: string, password: string, nickname: string) => Promise<void>;
  onOpenAi: () => void;
  authError: string | null;
  busy: boolean;
}

const EASE = [0.16, 1, 0.3, 1] as const;

export function AuthScreen({
  onGoogleLogin,
  onEmailLogin,
  onEmailRegister,
  onOpenAi,
  authError,
  busy,
}: AuthScreenProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [nickname, setNickname] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setLocalError('Укажите электронную почту и пароль.');
      return;
    }
    if (mode === 'register') {
      const cleanNick = nickname.trim();
      if (cleanNick.length < 2 || cleanNick.length > 40) {
        setLocalError('Никнейм должен быть от 2 до 40 символов.');
        return;
      }
      if (password.length < 6) {
        setLocalError('Пароль должен содержать не менее 6 символов.');
        return;
      }
      await onEmailRegister(trimmedEmail, password, cleanNick);
    } else {
      await onEmailLogin(trimmedEmail, password);
    }
  };

  const displayError = localError || authError;

  return (
    <div className="min-h-screen bg-[#060709] avi-ambient-canvas text-[#EEF1F6] flex flex-col">
      {/* Top Bar: 3-zone contract */}
      <header className="sticky top-0 z-30 border-b border-white/[0.08] bg-[#0B0D12]/90 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          <div className="flex items-center gap-3 whitespace-nowrap shrink-0">
            <BiohazardMark className="w-9 h-9" animated />
            <span className="font-display font-bold text-lg tracking-wider text-[#EEF1F6]">
              А.В.И.
            </span>
          </div>

          <nav aria-label="Навигация по странице" className="hidden md:flex items-center gap-6 text-sm text-[#9AA0A6]">
            <a href="#auth-gate" className="hover:text-[#EEF1F6] transition-colors whitespace-nowrap shrink-0">
              Авторизация
            </a>
            <a href="#alliance-showcase" className="hover:text-[#EEF1F6] transition-colors whitespace-nowrap shrink-0">
              Об Альянсе
            </a>
            <a href="#alliance-pillars" className="hover:text-[#EEF1F6] transition-colors whitespace-nowrap shrink-0">
              Разделы
            </a>
          </nav>

          <button
            type="button"
            onClick={onOpenAi}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg bg-[#141820] border border-[#B8F21A]/45 text-[#B8F21A] hover:bg-[#B8F21A]/10 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Bot className="w-4 h-4 shrink-0" />
            <span>ИИшка А.В.И.</span>
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-8 lg:py-12 space-y-8">
        {/* Asymmetric Split: Auth Gate on Left (First on Mobile), Citadel Showcase on Right */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          {/* Left: Access Dock */}
          <motion.section
            id="auth-gate"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, ease: EASE }}
            className="lg:col-span-5 bg-[#0E1117] border border-white/[0.08] rounded-xl overflow-hidden flex flex-col justify-between"
          >
            <div>
              <div className="h-1.5 avi-hazard-bar" />
              <div className="p-6 sm:p-8 space-y-6">
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-1">
                    <div className="inline-flex items-center gap-1.5 text-xs font-mono text-[#9AA0A6]">
                      <Lock className="w-3.5 h-3.5 text-[#B8F21A]" />
                      <span>Вы не вошли в аккаунт</span>
                    </div>
                    <h1 className="font-display font-bold text-2xl sm:text-3xl text-[#EEF1F6]">
                      Вход в А.В.И.
                    </h1>
                  </div>
                  <MediaImage
                    src={PORTAL_ASSETS.biohazardEmblem}
                    alt="Эмблема А.В.И."
                    className="w-12 h-12 rounded-lg object-cover border border-white/15 shrink-0"
                    fallbackLabel="АВИ"
                  />
                </div>

                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void onGoogleLogin()}
                  className="w-full min-h-11 px-4 py-2.5 rounded-lg bg-[#B8F21A] text-[#060709] font-semibold text-sm hover:bg-[#a9df14] disabled:opacity-50 transition-colors flex items-center justify-center gap-2 cursor-pointer"
                >
                  <ShieldCheck className="w-4 h-4 shrink-0" />
                  <span>Войти через Google</span>
                </button>

                <div className="flex items-center gap-3 text-xs text-[#6B7280]">
                  <div className="h-px flex-1 bg-white/10" />
                  <span>или по Email и паролю</span>
                  <div className="h-px flex-1 bg-white/10" />
                </div>

                <div className="grid grid-cols-2 gap-1 p-1 bg-[#060709] border border-white/[0.08] rounded-lg">
                  <button
                    type="button"
                    onClick={() => {
                      setMode('login');
                      setLocalError(null);
                    }}
                    className={`min-h-10 px-3 py-1.5 text-xs sm:text-sm font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                      mode === 'login'
                        ? 'bg-[#151A23] text-[#EEF1F6]'
                        : 'text-[#9AA0A6] hover:text-[#EEF1F6]'
                    }`}
                  >
                    Вход в аккаунт
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMode('register');
                      setLocalError(null);
                    }}
                    className={`min-h-10 px-3 py-1.5 text-xs sm:text-sm font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                      mode === 'register'
                        ? 'bg-[#151A23] text-[#EEF1F6]'
                        : 'text-[#9AA0A6] hover:text-[#EEF1F6]'
                    }`}
                  >
                    Регистрация
                  </button>
                </div>

                <AnimatePresence mode="wait">
                  <motion.form
                    key={mode}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.16, ease: EASE }}
                    onSubmit={(e) => void handleSubmit(e)}
                    className="space-y-4"
                  >
                    {mode === 'register' ? (
                      <div>
                        <label
                          htmlFor="auth-nickname"
                          className="block text-xs font-medium text-[#B6BCC6] mb-1.5"
                        >
                          Игровой никнейм
                        </label>
                        <input
                          id="auth-nickname"
                          type="text"
                          required
                          minLength={2}
                          maxLength={40}
                          value={nickname}
                          onChange={(e) => setNickname(e.target.value)}
                          placeholder="Например: Архонт"
                          className="w-full min-h-11 px-3 py-2 rounded-lg bg-[#060709] border border-white/15 text-sm text-[#EEF1F6] placeholder:text-[#6B7280] focus:outline-none focus:border-[#B8F21A]"
                        />
                      </div>
                    ) : null}

                    <div>
                      <label
                        htmlFor="auth-email"
                        className="block text-xs font-medium text-[#B6BCC6] mb-1.5"
                      >
                        Электронная почта
                      </label>
                      <div className="relative">
                        <Mail className="w-4 h-4 text-[#6B7280] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          id="auth-email"
                          type="email"
                          required
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="name@example.com"
                          className="w-full min-h-11 pl-9 pr-3 py-2 rounded-lg bg-[#060709] border border-white/15 text-sm text-[#EEF1F6] placeholder:text-[#6B7280] focus:outline-none focus:border-[#B8F21A]"
                        />
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="auth-password"
                        className="block text-xs font-medium text-[#B6BCC6] mb-1.5"
                      >
                        Пароль
                      </label>
                      <div className="relative">
                        <KeyRound className="w-4 h-4 text-[#6B7280] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          id="auth-password"
                          type="password"
                          required
                          minLength={6}
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="Минимум 6 символов"
                          className="w-full min-h-11 pl-9 pr-3 py-2 rounded-lg bg-[#060709] border border-white/15 text-sm text-[#EEF1F6] placeholder:text-[#6B7280] focus:outline-none focus:border-[#B8F21A]"
                        />
                      </div>
                    </div>

                    {displayError ? (
                      <div
                        role="alert"
                        className="p-3 rounded-lg bg-red-950/50 border border-red-500/40 text-xs text-red-200 flex items-start gap-2"
                      >
                        <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                        <span className="leading-relaxed">{displayError}</span>
                      </div>
                    ) : null}

                    <button
                      type="submit"
                      disabled={busy}
                      className="w-full min-h-11 px-4 py-2.5 rounded-lg bg-[#151A23] border border-white/15 text-[#EEF1F6] text-sm font-semibold hover:bg-[#1E2531] disabled:opacity-50 transition-colors flex items-center justify-center gap-2 cursor-pointer"
                    >
                      {mode === 'register' ? (
                        <>
                          <UserPlus className="w-4 h-4" />
                          <span>Зарегистрироваться и подать заявку</span>
                        </>
                      ) : (
                        <>
                          <ArrowRight className="w-4 h-4" />
                          <span>Войти по паролю</span>
                        </>
                      )}
                    </button>
                  </motion.form>
                </AnimatePresence>
              </div>
            </div>

            <div className="px-6 sm:px-8 py-4 border-t border-white/[0.08] text-xs text-[#6B7280] leading-relaxed">
              До входа вы не числитесь в Альянсе. Новые заявки проверяются Советом О7.
            </div>
          </motion.section>

          {/* Right: Alliance Visual Showcase */}
          <motion.section
            id="alliance-showcase"
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: 0.06, ease: EASE }}
            className="lg:col-span-7 bg-[#0E1117] border border-white/[0.08] rounded-xl overflow-hidden flex flex-col justify-between"
          >
            <div className="relative h-64 sm:h-80 lg:flex-1 lg:min-h-[340px]">
              <MediaImage
                src={PORTAL_ASSETS.citadelHero}
                alt="Цитадель Альянса Великих Империй"
                className="w-full h-full object-cover"
                fallbackLabel="АВИ"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0E1117] via-[#0E1117]/55 to-transparent" />
              <div className="absolute bottom-0 left-0 right-0 p-6 sm:p-8 space-y-2">
                <p className="text-xs font-mono text-[#B8F21A]">
                  Официальный закрытый портал сообщества
                </p>
                <h2 className="font-display font-bold text-3xl sm:text-4xl lg:text-5xl leading-tight text-[#EEF1F6] [text-wrap:balance]">
                  Альянс Великих Империй
                </h2>
              </div>
            </div>

            <div className="p-6 sm:p-8 border-t border-white/[0.08]">
              <p className="text-sm sm:text-base text-[#B6BCC6] leading-relaxed max-w-2xl">
                Централизованный узел управления А.В.И.: структурированный реестр Великих Империй под управлением Совета О7, защищённый форум дипломатии и объявлений, а также встроенный бортовой ИИ-ассистент.
              </p>
            </div>
          </motion.section>
        </div>

        {/* Full-Width 3-Column Feature Strip */}
        <section
          id="alliance-pillars"
          className="grid grid-cols-1 md:grid-cols-3 gap-5"
        >
          <div className="bg-[#0E1117] border border-white/[0.08] rounded-xl p-6 space-y-2">
            <h2 className="font-display font-bold text-base text-[#EEF1F6]">
              01. Империи Альянса
            </h2>
            <p className="text-xs sm:text-sm text-[#9AA0A6] leading-relaxed">
              Единый каталог Империй с гербами, историей, внутренними правилами, главой и списком участников.
            </p>
          </div>
          <div className="bg-[#0E1117] border border-white/[0.08] rounded-xl p-6 space-y-2">
            <h2 className="font-display font-bold text-base text-[#EEF1F6]">
              02. Форум сообщества
            </h2>
            <p className="text-xs sm:text-sm text-[#9AA0A6] leading-relaxed">
              Объявления Совета О7, дипломатия Империй, общий чат и предложения с цитированием и реакциями.
            </p>
          </div>
          <div className="bg-[#0E1117] border border-white/[0.08] rounded-xl p-6 space-y-2">
            <h2 className="font-display font-bold text-base text-[#EEF1F6]">
              03. Система допуска Совета О7
            </h2>
            <p className="text-xs sm:text-sm text-[#9AA0A6] leading-relaxed">
              Каждый новый участник проходит проверку заявки перед открытием доступа к закрытым разделам.
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}
