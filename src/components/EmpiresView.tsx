import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ChevronLeft,
  Edit3,
  Plus,
  Search,
  Shield,
  Sparkles,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import {
  combineEmpireMembers,
  formatRuDate,
  type EmpireRecord,
  type UserProfile,
} from '../utils/portalLogic';
import { BLUEPRINT_LIMITS, normalizeMembersList } from '../utils/security';
import { PRESET_MEDIA_GALLERY } from '../data/presetData';
import { MediaImage } from './BiohazardLogo';

interface EmpiresViewProps {
  empires: EmpireRecord[];
  approvedMembers: UserProfile[];
  isCouncil: boolean;
  initialSelectedId?: string | null;
  onSaveEmpire: (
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
  ) => Promise<void>;
  onDeleteEmpire: (empireId: string) => Promise<void>;
  onSeedStarterEmpires: () => Promise<void>;
  onUploadCrest: (file: File) => Promise<string>;
}

export function EmpiresView({
  empires,
  approvedMembers,
  isCouncil,
  initialSelectedId = null,
  onSaveEmpire,
  onDeleteEmpire,
  onSeedStarterEmpires,
  onUploadCrest,
}: EmpiresViewProps) {
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(initialSelectedId);
  const [editorOpen, setEditorOpen] = useState(false);

  useEffect(() => {
    if (initialSelectedId) {
      setSelectedId(initialSelectedId);
    }
  }, [initialSelectedId]);
  const [editingEmpire, setEditingEmpire] = useState<EmpireRecord | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Form state
  const [name, setName] = useState('');
  const [crestUrl, setCrestUrl] = useState('');
  const [leaderName, setLeaderName] = useState('');
  const [description, setDescription] = useState('');
  const [rules, setRules] = useState('');
  const [features, setFeatures] = useState('');
  const [membersText, setMembersText] = useState('');

  const filteredEmpires = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return empires;
    return empires.filter(
      (e) =>
        e.name.toLowerCase().includes(q) ||
        e.leaderName.toLowerCase().includes(q) ||
        e.description.toLowerCase().includes(q)
    );
  }, [empires, search]);

  const selectedEmpire = useMemo(
    () => empires.find((e) => e.id === selectedId) ?? null,
    [empires, selectedId]
  );

  const openCreateModal = () => {
    setEditingEmpire(null);
    setName('');
    setCrestUrl(PRESET_MEDIA_GALLERY[1].url);
    setLeaderName('');
    setDescription('');
    setRules('');
    setFeatures('');
    setMembersText('');
    setFormError(null);
    setEditorOpen(true);
  };

  const openEditModal = (empire: EmpireRecord) => {
    setEditingEmpire(empire);
    setName(empire.name);
    setCrestUrl(empire.crestUrl);
    setLeaderName(empire.leaderName);
    setDescription(empire.description);
    setRules(empire.rules);
    setFeatures(empire.features);
    setMembersText(empire.membersList.join(', '));
    setFormError(null);
    setEditorOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setBusy(true);
    try {
      await onSaveEmpire(
        {
          id: editingEmpire?.id,
          name,
          crestUrl,
          leaderName,
          description,
          rules,
          features,
          membersList: normalizeMembersList(membersText),
        },
        Boolean(editingEmpire)
      );
      setEditorOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Ошибка сохранения Империи.');
    } finally {
      setBusy(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFormError(null);
    setBusy(true);
    try {
      const url = await onUploadCrest(file);
      setCrestUrl(url);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Не удалось загрузить герб.');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (id: string) => {
    setBusy(true);
    try {
      await onDeleteEmpire(id);
      setConfirmDeleteId(null);
      if (selectedId === id) setSelectedId(null);
    } finally {
      setBusy(false);
    }
  };

  if (selectedEmpire) {
    const combinedMembers = combineEmpireMembers(selectedEmpire, approvedMembers);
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
            onClick={() => setSelectedId(null)}
            className="inline-flex items-center gap-2 px-3 py-2 text-sm font-medium rounded-md border border-white/10 bg-[#0E1117] text-[#B6BCC6] hover:text-[#ECEFF4] hover:border-white/20 transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Назад к каталогу Империй</span>
          </button>

          {isCouncil ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => openEditModal(selectedEmpire)}
                className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-semibold rounded-md bg-[#1A1E26] border border-white/15 text-[#ECEFF4] hover:bg-[#242934] transition-colors cursor-pointer"
              >
                <Edit3 className="w-4 h-4" />
                <span>Редактировать Империю</span>
              </button>
              <button
                type="button"
                onClick={() => setConfirmDeleteId(selectedEmpire.id)}
                className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-semibold rounded-md bg-red-950/40 border border-red-500/40 text-red-300 hover:bg-red-950/70 transition-colors cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                <span>Удалить</span>
              </button>
            </div>
          ) : null}
        </div>

        {confirmDeleteId === selectedEmpire.id ? (
          <div className="p-4 rounded-xl bg-red-950/30 border border-red-500/40 flex flex-wrap items-center justify-between gap-4">
            <p className="text-sm text-red-200">
              Удалить карточку Империи «{selectedEmpire.name}» из реестра А.В.И.?
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteId(null)}
                className="px-3 py-1.5 text-xs font-medium rounded border border-white/15 text-[#ECEFF4] cursor-pointer"
              >
                Отмена
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleDelete(selectedEmpire.id)}
                className="px-3 py-1.5 text-xs font-semibold rounded bg-red-600 text-white hover:bg-red-500 cursor-pointer"
              >
                Подтвердить удаление
              </button>
            </div>
          </div>
        ) : null}

        <article className="bg-[#0E1117] border border-white/10 rounded-xl overflow-hidden">
          <div className="p-6 sm:p-8 border-b border-white/10 flex flex-col sm:flex-row gap-6 items-start sm:items-center">
            <MediaImage
              src={selectedEmpire.crestUrl}
              alt={`Герб Империи ${selectedEmpire.name}`}
              className="w-24 h-24 sm:w-28 sm:h-28 rounded-lg object-cover border border-white/15 shrink-0"
              fallbackLabel={selectedEmpire.name}
            />
            <div className="space-y-2 min-w-0">
              <h1 className="font-display font-bold text-2xl sm:text-3xl text-[#E6E8EC]">
                {selectedEmpire.name}
              </h1>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs sm:text-sm text-[#9AA0A6]">
                <span>
                  Глава Империи:{' '}
                  <strong className="text-[#B8F21A] font-semibold">
                    {selectedEmpire.leaderName}
                  </strong>
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono">
                  Участников: {combinedMembers.length}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono">
                  Обновлено: {formatRuDate(selectedEmpire.updatedAtMs)}
                </span>
              </div>
            </div>
          </div>

          <div className="p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-6">
              <section className="space-y-2">
                <h2 className="font-display font-semibold text-base text-[#E6E8EC]">
                  История и описание
                </h2>
                <p className="text-sm text-[#B6BCC6] leading-relaxed whitespace-pre-line">
                  {selectedEmpire.description}
                </p>
              </section>

              {selectedEmpire.features ? (
                <section className="space-y-2 pt-5 border-t border-white/10">
                  <h2 className="font-display font-semibold text-base text-[#E6E8EC]">
                    Особенности
                  </h2>
                  <p className="text-sm text-[#B6BCC6] leading-relaxed whitespace-pre-line">
                    {selectedEmpire.features}
                  </p>
                </section>
              ) : null}

              {selectedEmpire.rules ? (
                <section className="space-y-2 pt-5 border-t border-white/10">
                  <h2 className="font-display font-semibold text-base text-[#E6E8EC]">
                    Внутренние правила
                  </h2>
                  <p className="text-sm text-[#B6BCC6] leading-relaxed whitespace-pre-line">
                    {selectedEmpire.rules}
                  </p>
                </section>
              ) : null}
            </div>

            <aside className="bg-[#07080A] border border-white/10 rounded-xl p-5 space-y-4 h-fit">
              <div className="flex items-center justify-between">
                <h2 className="font-display font-semibold text-sm text-[#ECEFF4] flex items-center gap-2">
                  <Users className="w-4 h-4 text-[#B8F21A]" />
                  <span>Состав Империи</span>
                </h2>
                <span className="text-xs font-mono text-[#9AA0A6]">
                  {combinedMembers.length}
                </span>
              </div>
              <ul className="divide-y divide-white/5 text-sm">
                {combinedMembers.map((member, index) => (
                  <li
                    key={member}
                    className="py-2 flex items-center justify-between gap-2 text-[#B6BCC6]"
                  >
                    <span className="truncate">{member}</span>
                    {index === 0 ? (
                      <span className="text-[11px] font-mono text-[#B8F21A] shrink-0">
                        Глава
                      </span>
                    ) : null}
                  </li>
                ))}
              </ul>
            </aside>
          </div>
        </article>
      </motion.div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display font-bold text-2xl sm:text-3xl text-[#E6E8EC]">
            Империи Альянса
          </h1>
          <p className="text-sm text-[#9AA0A6]">
            Единый реестр Великих Империй, состоящих в союзе А.В.И.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-[#6B7280] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Поиск Империи..."
              aria-label="Поиск Империи"
              className="w-full min-h-10 pl-9 pr-3 py-2 rounded-md bg-[#0E1117] border border-white/10 text-sm text-[#ECEFF4] placeholder:text-[#6B7280] focus:outline-none focus:border-[#B8F21A]"
            />
          </div>

          {isCouncil ? (
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-2 min-h-10 px-4 py-2 rounded-md bg-[#B8F21A] text-[#07080A] text-sm font-semibold hover:bg-[#c3d400] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Добавить Империю</span>
            </button>
          ) : null}
        </div>
      </div>

      {filteredEmpires.length === 0 ? (
        <div className="bg-[#0E1117] border border-white/10 rounded-xl p-8 text-center space-y-4">
          <Shield className="w-10 h-10 text-[#6B7280] mx-auto" />
          <div className="space-y-1">
            <h2 className="font-display font-semibold text-lg text-[#E6E8EC]">
              {empires.length === 0
                ? 'Реестр Империй пока пуст'
                : 'Подходящие Империи не найдены'}
            </h2>
            <p className="text-sm text-[#9AA0A6] max-w-md mx-auto">
              {isCouncil
                ? 'Совет О7 может добавить первую Империю вручную или развернуть стартовые записи Альянса.'
                : 'Ожидайте добавления Империй администрацией Совета О7.'}
            </p>
          </div>
          {isCouncil && empires.length === 0 ? (
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => void onSeedStarterEmpires()}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-[#1D2129] border border-white/15 text-sm font-semibold text-[#E6E8EC] hover:bg-[#262B35] cursor-pointer"
              >
                <Sparkles className="w-4 h-4 text-[#B8F21A]" />
                <span>Развернуть базовые Империи</span>
              </button>
              <button
                type="button"
                onClick={openCreateModal}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-[#B8F21A] text-[#0A0B0D] text-sm font-semibold hover:bg-[#c3d400] cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Создать вручную</span>
              </button>
            </div>
          ) : null}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filteredEmpires.map((empire, idx) => {
            const members = combineEmpireMembers(empire, approvedMembers);
            return (
              <motion.article
                key={empire.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                whileHover={{ y: -2 }}
                transition={{ duration: 0.22, delay: Math.min(idx * 0.04, 0.2), ease: [0.16, 1, 0.3, 1] }}
                className="bg-[#0E1117] border border-white/10 rounded-xl p-5 flex flex-col justify-between gap-5 hover:border-[#B8F21A]/40 transition-colors"
              >
                <div className="space-y-4">
                  <div className="flex items-start gap-4">
                    <MediaImage
                      src={empire.crestUrl}
                      alt={`Герб ${empire.name}`}
                      className="w-16 h-16 rounded-md object-cover border border-white/15 shrink-0"
                      fallbackLabel={empire.name}
                    />
                    <div className="min-w-0 space-y-1">
                      <h2 className="font-display font-bold text-lg text-[#E6E8EC] truncate">
                        {empire.name}
                      </h2>
                      <p className="text-xs text-[#9AA0A6] truncate">
                        Глава: <span className="text-[#E6E8EC]">{empire.leaderName}</span>
                      </p>
                      <p className="text-xs font-mono text-[#9AA0A6]">
                        Участников: {members.length}
                      </p>
                    </div>
                  </div>

                  <p className="text-sm text-[#B6BCC6] leading-relaxed line-clamp-3">
                    {empire.description}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-3 pt-4 border-t border-white/10">
                  <button
                    type="button"
                    onClick={() => setSelectedId(empire.id)}
                    className="text-sm font-semibold text-[#B8F21A] hover:underline cursor-pointer"
                  >
                    Открыть карточку
                  </button>
                  {isCouncil ? (
                    <button
                      type="button"
                      onClick={() => openEditModal(empire)}
                      className="text-xs font-medium text-[#9AA0A6] hover:text-[#E6E8EC] cursor-pointer"
                    >
                      Редактировать
                    </button>
                  ) : null}
                </div>
              </motion.article>
            );
          })}
        </div>
      )}

      {/* Council O7 Create/Edit Empire Modal */}
      <AnimatePresence>
        {editorOpen ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="empire-modal-title"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="bg-[#0E1117] border border-white/15 rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-5"
            >
            <div className="flex items-center justify-between gap-4 pb-3 border-b border-white/10">
              <h2 id="empire-modal-title" className="font-display font-bold text-xl text-[#E6E8EC]">
                {editingEmpire ? 'Редактировать Империю' : 'Добавить Империю в А.В.И.'}
              </h2>
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                aria-label="Закрыть окно"
                className="w-9 h-9 rounded-md flex items-center justify-center text-[#9AA0A6] hover:text-[#E6E8EC] hover:bg-white/5 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="emp-name" className="block text-xs font-medium text-[#B6BCC6] mb-1.5">
                    Название Империи
                  </label>
                  <input
                    id="emp-name"
                    type="text"
                    required
                    minLength={BLUEPRINT_LIMITS.empireName.min}
                    maxLength={BLUEPRINT_LIMITS.empireName.max}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full min-h-10 px-3 py-2 rounded-md bg-[#0A0B0D] border border-white/15 text-sm text-[#E6E8EC] focus:outline-none focus:border-[#B8F21A]"
                  />
                </div>
                <div>
                  <label htmlFor="emp-leader" className="block text-xs font-medium text-[#B6BCC6] mb-1.5">
                    Глава Империи
                  </label>
                  <input
                    id="emp-leader"
                    type="text"
                    required
                    minLength={BLUEPRINT_LIMITS.leaderName.min}
                    maxLength={BLUEPRINT_LIMITS.leaderName.max}
                    value={leaderName}
                    onChange={(e) => setLeaderName(e.target.value)}
                    className="w-full min-h-10 px-3 py-2 rounded-md bg-[#0A0B0D] border border-white/15 text-sm text-[#E6E8EC] focus:outline-none focus:border-[#B8F21A]"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label htmlFor="emp-crest" className="block text-xs font-medium text-[#B6BCC6]">
                  Герб / знак Империи (URL или загрузка)
                </label>
                <div className="flex flex-wrap items-center gap-3">
                  <MediaImage
                    src={crestUrl}
                    alt="Предпросмотр герба"
                    className="w-12 h-12 rounded object-cover border border-white/15 shrink-0"
                    fallbackLabel={name || 'АВИ'}
                  />
                  <input
                    id="emp-crest"
                    type="text"
                    maxLength={BLUEPRINT_LIMITS.avatarUrl.max}
                    value={crestUrl}
                    onChange={(e) => setCrestUrl(e.target.value)}
                    placeholder="https://... или выберите ниже"
                    className="flex-1 min-w-[200px] min-h-10 px-3 py-2 rounded-md bg-[#0A0B0D] border border-white/15 text-sm text-[#E6E8EC] focus:outline-none focus:border-[#B8F21A]"
                  />
                  <label className="inline-flex items-center gap-1.5 px-3 py-2 min-h-10 rounded-md bg-[#1D2129] border border-white/15 text-xs font-medium text-[#E6E8EC] hover:bg-[#262B35] cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Загрузить</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => void handleFileUpload(e)}
                      className="sr-only"
                    />
                  </label>
                </div>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {PRESET_MEDIA_GALLERY.slice(0, 3).map((preset) => (
                    <button
                      key={preset.url}
                      type="button"
                      onClick={() => setCrestUrl(preset.url)}
                      className="px-2.5 py-1 text-xs rounded border border-white/10 bg-[#0A0B0D] text-[#9AA0A6] hover:text-[#E6E8EC] hover:border-[#B8F21A]/50 cursor-pointer"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="emp-desc" className="block text-xs font-medium text-[#B6BCC6] mb-1.5">
                  Описание и история Империи
                </label>
                <textarea
                  id="emp-desc"
                  required
                  rows={4}
                  minLength={BLUEPRINT_LIMITS.empireDescription.min}
                  maxLength={BLUEPRINT_LIMITS.empireDescription.max}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3 py-2 rounded-md bg-[#0A0B0D] border border-white/15 text-sm text-[#E6E8EC] focus:outline-none focus:border-[#B8F21A]"
                />
              </div>

              <div>
                <label htmlFor="emp-features" className="block text-xs font-medium text-[#B6BCC6] mb-1.5">
                  Особенности
                </label>
                <textarea
                  id="emp-features"
                  rows={2}
                  maxLength={BLUEPRINT_LIMITS.empireFeatures.max}
                  value={features}
                  onChange={(e) => setFeatures(e.target.value)}
                  className="w-full px-3 py-2 rounded-md bg-[#0A0B0D] border border-white/15 text-sm text-[#E6E8EC] focus:outline-none focus:border-[#B8F21A]"
                />
              </div>

              <div>
                <label htmlFor="emp-rules" className="block text-xs font-medium text-[#B6BCC6] mb-1.5">
                  Правила Империи
                </label>
                <textarea
                  id="emp-rules"
                  rows={3}
                  maxLength={BLUEPRINT_LIMITS.empireRules.max}
                  value={rules}
                  onChange={(e) => setRules(e.target.value)}
                  className="w-full px-3 py-2 rounded-md bg-[#0A0B0D] border border-white/15 text-sm text-[#E6E8EC] focus:outline-none focus:border-[#B8F21A]"
                />
              </div>

              <div>
                <label htmlFor="emp-members" className="block text-xs font-medium text-[#B6BCC6] mb-1.5">
                  Список участников (через запятую или с новой строки)
                </label>
                <textarea
                  id="emp-members"
                  rows={2}
                  value={membersText}
                  onChange={(e) => setMembersText(e.target.value)}
                  placeholder="Никнейм1, Никнейм2, Никнейм3"
                  className="w-full px-3 py-2 rounded-md bg-[#0A0B0D] border border-white/15 text-sm text-[#E6E8EC] placeholder:text-[#6B7280] focus:outline-none focus:border-[#B8F21A]"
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
                  onClick={() => setEditorOpen(false)}
                  className="px-4 py-2 text-sm font-medium rounded-md border border-white/15 text-[#B6BCC6] hover:text-[#E6E8EC] cursor-pointer"
                >
                  Отмена
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="px-5 py-2 text-sm font-semibold rounded-md bg-[#B8F21A] text-[#0A0B0D] hover:bg-[#c3d400] disabled:opacity-50 cursor-pointer"
                >
                  {editingEmpire ? 'Сохранить изменения' : 'Создать Империю'}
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
