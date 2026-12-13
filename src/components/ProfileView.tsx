import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Calendar, Check, LogIn, Save, Shield, Upload } from 'lucide-react';
import { formatRuDate, type EmpireRecord, type UserProfile } from '../utils/portalLogic';
import { BLUEPRINT_LIMITS } from '../utils/security';
import { PRESET_MEDIA_GALLERY } from '../data/presetData';
import { MediaImage } from './BiohazardLogo';

interface ProfileViewProps {
  profile: UserProfile;
  isAuthenticated: boolean;
  authEmail?: string | null;
  empires: EmpireRecord[];
  onSaveProfile: (updates: {
    nickname: string;
    avatarUrl: string;
    bio: string;
    empireId: string;
    empireName: string;
  }) => Promise<void>;
  onUploadAvatar: (file: File) => Promise<string>;
  onRequestSignIn?: () => void;
}

export function ProfileView({
  profile,
  isAuthenticated,
  authEmail,
  empires,
  onSaveProfile,
  onUploadAvatar,
  onRequestSignIn,
}: ProfileViewProps) {
  const [nickname, setNickname] = useState(profile.nickname);
  const [avatarUrl, setAvatarUrl] = useState(profile.avatarUrl);
  const [bio, setBio] = useState(profile.bio);
  const [empireId, setEmpireId] = useState(profile.empireId);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setNickname(profile.nickname);
    setAvatarUrl(profile.avatarUrl);
    setBio(profile.bio);
    const validEmpire = empires.some((emp) => emp.id === profile.empireId);
    setEmpireId(validEmpire || empires.length === 0 ? profile.empireId : '');
  }, [profile.uid, profile.updatedAtMs, profile.nickname, profile.avatarUrl, profile.bio, profile.empireId, empires]);

  if (!isAuthenticated) {
    return (
      <div className="max-w-2xl bg-[#0E1117] border border-white/10 rounded-xl p-8 space-y-4">
        <h1 className="font-display font-bold text-2xl text-[#ECEFF4]">
          Личный кабинет недоступен
        </h1>
        <p className="text-sm text-[#9AA0A6]">
          Вы не вошли в аккаунт. Выполните вход, чтобы открыть свой профиль и увидеть статус в Альянсе Великих Империй.
        </p>
        {onRequestSignIn ? (
          <button
            type="button"
            onClick={onRequestSignIn}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-[#B8F21A] text-[#07080A] text-sm font-semibold hover:bg-[#c3d400] cursor-pointer"
          >
            <LogIn className="w-4 h-4" />
            <span>Войти в аккаунт</span>
          </button>
        ) : null}
      </div>
    );
  }

  const isApproved = profile.status === 'approved';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);
    setError(null);
    setBusy(true);
    try {
      const selectedEmpire = empires.find((emp) => emp.id === empireId);
      await onSaveProfile({
        nickname,
        avatarUrl,
        bio,
        empireId: selectedEmpire ? selectedEmpire.id : '',
        empireName: selectedEmpire ? selectedEmpire.name : '',
      });
      setNotice('Профиль успешно обновлён.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось сохранить профиль.');
    } finally {
      setBusy(false);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setBusy(true);
    try {
      const url = await onUploadAvatar(file);
      setAvatarUrl(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось загрузить аватарку.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
      className="max-w-3xl space-y-6"
    >
      <div className="space-y-1">
        <h1 className="font-display font-bold text-2xl sm:text-3xl text-[#ECEFF4]">
          Личный кабинет
        </h1>
        <p className="text-sm text-[#9AA0A6]">
          Профиль участника и принадлежность к Империи Альянса.
        </p>
      </div>

      <section className="bg-[#0E1117] border border-white/10 rounded-xl p-6 sm:p-8 space-y-6">
        {/* Profile Header Summary */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5 pb-6 border-b border-white/10">
          <MediaImage
            src={avatarUrl}
            alt={`Аватар ${nickname}`}
            className="w-20 h-20 rounded-xl object-cover border border-white/15 shrink-0"
            fallbackLabel={nickname}
          />
          <div className="space-y-1.5 min-w-0">
            <h2 className="font-display font-bold text-xl text-[#ECEFF4] truncate">
              {profile.nickname}
            </h2>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#9AA0A6]">
              {isApproved ? (
                <span className="inline-flex items-center gap-1.5 font-mono">
                  <Calendar className="w-3.5 h-3.5" />
                  В А.В.И. с {formatRuDate(profile.joinedAtMs)}
                </span>
              ) : (
                <span className="text-[#B8F21A]">Заявка не одобрена</span>
              )}
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1.5">
                <Shield className="w-3.5 h-3.5 text-[#B8F21A]" />
                {profile.role === 'council_o7' ? 'Совет О7' : 'Участник Альянса'}
              </span>
              {profile.empireName ? (
                <>
                  <span aria-hidden="true">·</span>
                  <span>Империя: {profile.empireName}</span>
                </>
              ) : (
                <>
                  <span aria-hidden="true">·</span>
                  <span>Без Империи</span>
                </>
              )}
              {authEmail ? (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono">{authEmail}</span>
                </>
              ) : null}
            </div>
          </div>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="prof-nick" className="block text-xs font-medium text-[#B6BCC6] mb-1.5">
                Никнейм
              </label>
              <input
                id="prof-nick"
                type="text"
                required
                minLength={BLUEPRINT_LIMITS.nickname.min}
                maxLength={BLUEPRINT_LIMITS.nickname.max}
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                className="w-full min-h-10 px-3 py-2 rounded-md bg-[#07080A] border border-white/15 text-sm text-[#ECEFF4] focus:outline-none focus:border-[#B8F21A]"
              />
            </div>

            <div>
              <label htmlFor="prof-empire" className="block text-xs font-medium text-[#B6BCC6] mb-1.5">
                Империя в Альянсе
              </label>
              <select
                id="prof-empire"
                value={empireId}
                onChange={(e) => setEmpireId(e.target.value)}
                className="w-full min-h-10 px-3 py-2 rounded-md bg-[#07080A] border border-white/15 text-sm text-[#ECEFF4] focus:outline-none focus:border-[#B8F21A]"
              >
                <option value="">Без Империи</option>
                {empires.map((emp) => (
                  <option key={emp.id} value={emp.id}>
                    {emp.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-2">
            <label htmlFor="prof-avatar" className="block text-xs font-medium text-[#B6BCC6]">
              Аватарка (URL или загрузка файла)
            </label>
            <div className="flex flex-wrap items-center gap-3">
              <input
                id="prof-avatar"
                type="text"
                maxLength={BLUEPRINT_LIMITS.avatarUrl.max}
                value={avatarUrl}
                onChange={(e) => setAvatarUrl(e.target.value)}
                placeholder="https://... или выберите готовый знак"
                className="flex-1 min-w-[200px] min-h-10 px-3 py-2 rounded-md bg-[#07080A] border border-white/15 text-sm text-[#ECEFF4] focus:outline-none focus:border-[#B8F21A]"
              />
              <label className="inline-flex items-center gap-1.5 px-3 py-2 min-h-10 rounded-md bg-[#1A1E26] border border-white/15 text-xs font-medium text-[#ECEFF4] hover:bg-[#242934] cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                <span>Загрузить</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => void handleFileChange(e)}
                  className="sr-only"
                />
              </label>
            </div>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              {PRESET_MEDIA_GALLERY.slice(0, 3).map((preset) => (
                <button
                  key={preset.url}
                  type="button"
                  onClick={() => setAvatarUrl(preset.url)}
                  className="px-2.5 py-1 text-xs rounded border border-white/10 bg-[#07080A] text-[#9AA0A6] hover:text-[#ECEFF4] hover:border-[#B8F21A]/50 cursor-pointer"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="prof-bio" className="block text-xs font-medium text-[#B6BCC6] mb-1.5">
              О себе
            </label>
            <textarea
              id="prof-bio"
              rows={4}
              maxLength={BLUEPRINT_LIMITS.bio.max}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Расскажите о вашей роли в сообществе, интересах и истории в А.В.И..."
              className="w-full px-3 py-2 rounded-md bg-[#07080A] border border-white/15 text-sm text-[#ECEFF4] placeholder:text-[#6B7280] focus:outline-none focus:border-[#B8F21A]"
            />
          </div>

          {notice ? (
            <p className="text-xs text-emerald-400 flex items-center gap-1.5">
              <Check className="w-4 h-4" />
              <span>{notice}</span>
            </p>
          ) : null}
          {error ? (
            <p role="alert" className="text-xs text-red-400">
              {error}
            </p>
          ) : null}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={busy}
              className="inline-flex items-center gap-2 min-h-10 px-5 py-2 rounded-md bg-[#B8F21A] text-[#07080A] text-sm font-semibold hover:bg-[#c3d400] disabled:opacity-50 transition-colors cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>Сохранить профиль</span>
            </button>
          </div>
        </form>
      </section>
    </motion.div>
  );
}
