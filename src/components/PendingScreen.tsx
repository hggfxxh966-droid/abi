import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Bot, Check, LogOut, RefreshCw, ShieldAlert, ShieldX } from 'lucide-react';
import { BiohazardMark } from './BiohazardLogo';
import type { UserProfile } from '../utils/portalLogic';
import { BLUEPRINT_LIMITS } from '../utils/security';

interface PendingScreenProps {
  profile: UserProfile;
  userEmail?: string | null;
  onRefreshStatus: () => Promise<void>;
  onUpdateApplication: (nickname: string, bio: string) => Promise<void>;
  onSignOut: () => Promise<void>;
  onOpenAi: () => void;
  busy: boolean;
}

const EASE = [0.16, 1, 0.3, 1] as const;

export function PendingScreen({
  profile,
  userEmail,
  onRefreshStatus,
  onUpdateApplication,
  onSignOut,
  onOpenAi,
  busy,
}: PendingScreenProps) {
  const [nickname, setNickname] = useState(profile.nickname);
  const [bio, setBio] = useState(profile.bio);
  const [savedNotice, setSavedNotice] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isRejected = profile.status === 'rejected';

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSavedNotice(false);
    try {
      await onUpdateApplication(nickname, bio);
      setSavedNotice(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось обновить заявку.');
    }
  };

  return (
    <div className="min-h-screen bg-[#060709] avi-ambient-canvas text-[#EEF1F6] flex flex-col">
      <header className="border-b border-white/[0.08] bg-[#0B0D12]/90 backdrop-blur-md">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 whitespace-nowrap shrink-0">
            <BiohazardMark className="w-9 h-9" animated />
            <span className="font-display font-bold text-lg tracking-wider">А.В.И.</span>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onOpenAi}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs sm:text-sm font-medium rounded-lg border border-[#B8F21A]/40 bg-[#141820] text-[#B8F21A] hover:bg-[#B8F21A]/10 cursor-pointer whitespace-nowrap"
            >
              <Bot className="w-4 h-4" />
              <span>ИИшка А.В.И.</span>
            </button>
            <button
              type="button"
              onClick={() => void onSignOut()}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs sm:text-sm font-medium rounded-lg border border-white/10 text-[#B6BCC6] hover:text-[#EEF1F6] hover:border-white/20 cursor-pointer whitespace-nowrap"
            >
              <LogOut className="w-4 h-4" />
              <span>Выйти</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-2xl w-full mx-auto px-4 sm:px-6 py-12 flex items-center">
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease: EASE }}
          className="w-full bg-[#0E1117] border border-white/[0.08] rounded-xl overflow-hidden"
        >
          <div className={`h-1.5 ${isRejected ? 'bg-red-600' : 'avi-hazard-bar'}`} />
          <div className="p-6 sm:p-8 space-y-6">
            <div className="flex items-start gap-4">
              <div
                className={`w-12 h-12 rounded-lg flex items-center justify-center shrink-0 border ${
                  isRejected
                    ? 'bg-red-950/50 border-red-500/40 text-red-400'
                    : 'bg-[#B8F21A]/10 border-[#B8F21A]/35 text-[#B8F21A]'
                }`}
              >
                {isRejected ? <ShieldX className="w-6 h-6" /> : <ShieldAlert className="w-6 h-6" />}
              </div>
              <div className="space-y-1.5">
                <div className="text-xs font-mono text-[#9AA0A6]">
                  {isRejected
                    ? 'Не принят в А.В.И. · Заявка отклонена'
                    : 'Не принят в А.В.И. · На рассмотрении'}
                  {userEmail ? ` · ${userEmail}` : ''}
                </div>
                <h1 className="font-display font-bold text-2xl sm:text-3xl text-[#EEF1F6] [text-wrap:balance]">
                  {isRejected
                    ? 'Доступ к порталу закрыт'
                    : 'Доступ ограничен. Ваша заявка в Альянс Великих Империй проверяется администрацией'}
                </h1>
              </div>
            </div>

            <p className="text-sm text-[#B6BCC6] leading-relaxed">
              {isRejected
                ? 'Совет О7 отклонил вашу заявку на вступление в Альянс. Вы пока не являетесь участником А.В.И.'
                : 'Вы вошли в аккаунт, но ещё не приняты в А.В.И. Как только администратор Совета О7 одобрит вашу заявку, разделы портала откроются автоматически.'}
            </p>

            {!isRejected ? (
              <form
                onSubmit={(e) => void handleSave(e)}
                className="space-y-4 pt-4 border-t border-white/[0.08]"
              >
                <div className="grid grid-cols-1 gap-4">
                  <div>
                    <label
                      htmlFor="pending-nick"
                      className="block text-xs font-medium text-[#B6BCC6] mb-1.5"
                    >
                      Ваш игровой никнейм для рассмотрения
                    </label>
                    <input
                      id="pending-nick"
                      type="text"
                      required
                      minLength={BLUEPRINT_LIMITS.nickname.min}
                      maxLength={BLUEPRINT_LIMITS.nickname.max}
                      value={nickname}
                      onChange={(e) => setNickname(e.target.value)}
                      className="w-full min-h-10 px-3 py-2 rounded-lg bg-[#060709] border border-white/15 text-sm text-[#EEF1F6] focus:outline-none focus:border-[#B8F21A]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="pending-bio"
                      className="block text-xs font-medium text-[#B6BCC6] mb-1.5"
                    >
                      О себе и желаемой Империи
                    </label>
                    <textarea
                      id="pending-bio"
                      rows={3}
                      maxLength={BLUEPRINT_LIMITS.bio.max}
                      value={bio}
                      onChange={(e) => setBio(e.target.value)}
                      placeholder="Кратко укажите опыт или Империю, в которую подаёте заявку..."
                      className="w-full px-3 py-2 rounded-lg bg-[#060709] border border-white/15 text-sm text-[#EEF1F6] placeholder:text-[#6B7280] focus:outline-none focus:border-[#B8F21A]"
                    />
                  </div>
                </div>

                {error ? (
                  <p role="alert" className="text-xs text-red-400">
                    {error}
                  </p>
                ) : null}

                {savedNotice ? (
                  <p className="text-xs text-emerald-400 flex items-center gap-1.5">
                    <Check className="w-4 h-4" />
                    <span>Данные заявки обновлены для Совета О7.</span>
                  </p>
                ) : null}

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void onRefreshStatus()}
                    className="inline-flex items-center gap-2 min-h-10 px-4 py-2 rounded-lg border border-white/15 bg-[#141820] text-sm font-medium text-[#EEF1F6] hover:border-[#B8F21A]/50 disabled:opacity-50 cursor-pointer"
                  >
                    <RefreshCw className="w-4 h-4" />
                    <span>Проверить статус</span>
                  </button>

                  <button
                    type="submit"
                    disabled={busy}
                    className="inline-flex items-center gap-2 min-h-10 px-5 py-2 rounded-lg bg-[#B8F21A] text-[#060709] text-sm font-semibold hover:bg-[#a9df14] disabled:opacity-50 cursor-pointer"
                  >
                    <span>Сохранить заявку</span>
                  </button>
                </div>
              </form>
            ) : null}
          </div>
        </motion.section>
      </main>
    </div>
  );
}
