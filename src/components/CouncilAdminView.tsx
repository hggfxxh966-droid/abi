import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { Ban, CheckCircle2, RefreshCw, ShieldAlert, Users } from 'lucide-react';
import {
  formatRuDateTime,
  type ApprovalStatus,
  type EmpireRecord,
  type UserProfile,
  type UserRole,
} from '../utils/portalLogic';
import { BOOTSTRAP_ADMIN_EMAIL } from '../data/presetData';

interface CouncilAdminViewProps {
  users: UserProfile[];
  empires: EmpireRecord[];
  currentUserId: string;
  onModerateUser: (
    uid: string,
    updates: {
      status: ApprovalStatus;
      role: UserRole;
      empireId: string;
      empireName: string;
    }
  ) => Promise<void>;
  onRefresh: () => Promise<void>;
}

export function CouncilAdminView({
  users,
  empires,
  currentUserId,
  onModerateUser,
  onRefresh,
}: CouncilAdminViewProps) {
  const [filter, setFilter] = useState<'pending' | 'approved' | 'rejected' | 'all'>('pending');
  const [busyUid, setBusyUid] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [draftEdits, setDraftEdits] = useState<
    Record<string, { role: UserRole; empireId: string }>
  >({});

  const filteredUsers = useMemo(() => {
    if (filter === 'all') return users;
    return users.filter((u) => u.status === filter);
  }, [users, filter]);

  const counts = useMemo(() => {
    return {
      pending: users.filter((u) => u.status === 'pending').length,
      approved: users.filter((u) => u.status === 'approved').length,
      rejected: users.filter((u) => u.status === 'rejected').length,
      all: users.length,
    };
  }, [users]);

  const getDraft = (u: UserProfile) => {
    return draftEdits[u.uid] ?? { role: u.role, empireId: u.empireId };
  };

  const setDraftField = (
    uid: string,
    patch: Partial<{ role: UserRole; empireId: string }>,
    fallback: UserProfile
  ) => {
    const current = getDraft(fallback);
    setDraftEdits((prev) => ({
      ...prev,
      [uid]: { ...current, ...patch },
    }));
  };

  const handleDecision = async (user: UserProfile, status: ApprovalStatus) => {
    const draft = getDraft(user);
    const emp = empires.find((e) => e.id === draft.empireId);
    setActionError(null);
    setBusyUid(user.uid);
    try {
      await onModerateUser(user.uid, {
        status,
        role: draft.role,
        empireId: emp ? emp.id : '',
        empireName: emp ? emp.name : '',
      });
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Не удалось применить решение.');
    } finally {
      setBusyUid(null);
    }
  };

  const handleRefresh = async () => {
    setActionError(null);
    setRefreshing(true);
    try {
      await onRefresh();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Не удалось обновить список заявок.');
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display font-bold text-2xl sm:text-3xl text-[#EEF1F6] flex items-center gap-2.5">
            <ShieldAlert className="w-6 h-6 text-[#B8F21A]" />
            <span>Панель Совета О7</span>
          </h1>
          <p className="text-sm text-[#9AA0A6]">
            Модерация новых заявок в А.В.И., назначение Империй и прав доступа.
          </p>
        </div>

        <button
          type="button"
          disabled={refreshing}
          onClick={() => void handleRefresh()}
          className="inline-flex items-center gap-2 min-h-10 px-4 py-2 rounded-md bg-[#0E1117] border border-white/15 text-sm font-medium text-[#EEF1F6] hover:border-[#B8F21A]/50 disabled:opacity-50 cursor-pointer self-start sm:self-auto"
        >
          <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
          <span>Обновить список</span>
        </button>
      </div>

      {actionError ? (
        <div role="alert" className="p-3 rounded-lg bg-red-950/40 border border-red-500/40 text-xs text-red-200">
          {actionError}
        </div>
      ) : null}

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center gap-1 p-1 bg-[#0E1117] border border-white/[0.08] rounded-xl w-fit">
        {(
          [
            { id: 'pending', label: `Заявки (${counts.pending})` },
            { id: 'approved', label: `Одобренные (${counts.approved})` },
            { id: 'rejected', label: `Отклонённые (${counts.rejected})` },
            { id: 'all', label: `Все (${counts.all})` },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={`px-3 py-1.5 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
              filter === tab.id
                ? 'bg-[#151A23] text-[#B8F21A]'
                : 'text-[#9AA0A6] hover:text-[#EEF1F6]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {filteredUsers.length === 0 ? (
        <div className="bg-[#0E1117] border border-white/[0.08] rounded-xl p-8 text-center space-y-2">
          <Users className="w-9 h-9 text-[#6B7280] mx-auto" />
          <h2 className="font-display font-semibold text-lg text-[#EEF1F6]">
            Список пуст
          </h2>
          <p className="text-sm text-[#9AA0A6]">
            В выбранной категории нет пользователей.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredUsers.map((u, idx) => {
            const draft = getDraft(u);
            const isSelfOrRoot = u.uid === currentUserId || u.email === BOOTSTRAP_ADMIN_EMAIL;
            const busy = busyUid === u.uid;

            return (
              <motion.div
                key={u.uid}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.2,
                  delay: Math.min(idx * 0.03, 0.18),
                  ease: [0.16, 1, 0.3, 1],
                }}
                className="bg-[#0E1117] border border-white/[0.08] rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-display font-bold text-base text-[#EEF1F6]">
                      {u.nickname}
                    </span>
                    <span
                      className={`text-xs font-mono ${
                        u.status === 'approved'
                          ? 'text-emerald-400'
                          : u.status === 'rejected'
                            ? 'text-red-400'
                            : 'text-[#B8F21A]'
                      }`}
                    >
                      {u.status === 'approved'
                        ? 'Одобрен'
                        : u.status === 'rejected'
                          ? 'Отклонён'
                          : 'На рассмотрении'}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#9AA0A6]">
                    {u.email ? <span className="font-mono">{u.email}</span> : null}
                    {u.email ? <span aria-hidden="true">·</span> : null}
                    <span className="font-mono">Регистрация: {formatRuDateTime(u.joinedAtMs)}</span>
                  </div>

                  {u.bio ? (
                    <p className="text-xs text-[#B6BCC6] max-w-2xl pt-1">{u.bio}</p>
                  ) : null}
                </div>

                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  <select
                    aria-label={`Империя для ${u.nickname}`}
                    value={draft.empireId}
                    onChange={(e) =>
                      setDraftField(u.uid, { empireId: e.target.value }, u)
                    }
                    className="min-h-10 px-2.5 py-1.5 rounded-md bg-[#060709] border border-white/15 text-xs text-[#EEF1F6]"
                  >
                    <option value="">Без Империи</option>
                    {empires.map((emp) => (
                      <option key={emp.id} value={emp.id}>
                        {emp.name}
                      </option>
                    ))}
                  </select>

                  <select
                    aria-label={`Роль для ${u.nickname}`}
                    disabled={isSelfOrRoot}
                    value={draft.role}
                    onChange={(e) =>
                      setDraftField(u.uid, { role: e.target.value as UserRole }, u)
                    }
                    className="min-h-10 px-2.5 py-1.5 rounded-md bg-[#060709] border border-white/15 text-xs text-[#EEF1F6] disabled:opacity-60"
                  >
                    <option value="member">Участник</option>
                    <option value="council_o7">Совет О7</option>
                  </select>

                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleDecision(u, 'approved')}
                    className="inline-flex items-center gap-1.5 min-h-10 px-3.5 py-2 rounded-md bg-[#B8F21A] text-[#060709] text-xs font-semibold hover:bg-[#a9df14] disabled:opacity-50 cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Одобрить</span>
                  </button>

                  {!isSelfOrRoot ? (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleDecision(u, 'rejected')}
                      className="inline-flex items-center gap-1.5 min-h-10 px-3.5 py-2 rounded-md bg-red-950/40 border border-red-500/40 text-red-300 text-xs font-semibold hover:bg-red-950/70 disabled:opacity-50 cursor-pointer"
                    >
                      <Ban className="w-4 h-4" />
                      <span>Отклонить</span>
                    </button>
                  ) : null}
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}
