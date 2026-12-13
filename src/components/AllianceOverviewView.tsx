import React from 'react';
import { motion } from 'motion/react';
import { ArrowRight, MessageSquare, Shield, Sparkles, UserCheck } from 'lucide-react';
import {
  FORUM_SECTIONS,
  formatRuDate,
  type EmpireRecord,
  type ForumTopicRecord,
  type UserProfile,
} from '../utils/portalLogic';
import { PORTAL_ASSETS } from '../data/presetData';
import { MediaImage } from './BiohazardLogo';
import type { PortalTab } from './PortalShell';

interface AllianceOverviewViewProps {
  profile: UserProfile;
  empires: EmpireRecord[];
  approvedMembersCount: number;
  topics: ForumTopicRecord[];
  isCouncil: boolean;
  onNavigate: (tab: PortalTab) => void;
  onOpenTopic: (topicId: string) => void;
  onOpenEmpire: (empireId: string) => void;
  onSeedStarterEmpires: () => Promise<void>;
}

const EASE = [0.16, 1, 0.3, 1] as const;

export function AllianceOverviewView({
  profile,
  empires,
  approvedMembersCount,
  topics,
  isCouncil,
  onNavigate,
  onOpenTopic,
  onOpenEmpire,
  onSeedStarterEmpires,
}: AllianceOverviewViewProps) {
  const latestTopics = topics.slice(0, 4);
  const featuredEmpires = empires.slice(0, 3);

  return (
    <div className="space-y-8">
      {/* Hero Banner */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28, ease: EASE }}
        className="relative rounded-xl overflow-hidden border border-white/[0.08] bg-[#0E1117]"
      >
        <div className="relative h-56 sm:h-64">
          <MediaImage
            src={PORTAL_ASSETS.citadelHero}
            alt="Штаб Альянса Великих Империй"
            className="w-full h-full object-cover"
            fallbackLabel="АВИ"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#060709] via-[#060709]/80 to-transparent" />
          <div className="absolute inset-0 p-6 sm:p-8 flex flex-col justify-between">
            <div className="text-xs font-mono text-[#B8F21A]">
              Добро пожаловать, {profile.nickname}
              {profile.empireName ? ` · ${profile.empireName}` : ''}
            </div>

            <div className="max-w-2xl space-y-2.5">
              <h1 className="font-display font-bold text-2xl sm:text-4xl text-[#EEF1F6] [text-wrap:balance]">
                Альянс Великих Империй
              </h1>
              <p className="text-xs sm:text-sm text-[#B6BCC6] leading-relaxed">
                Единый центр координации Империй А.В.И., официальных решений Совета О7 и дипломатических обсуждений.
              </p>
            </div>
          </div>
        </div>

        {/* Metrics Strip (Real counts only) */}
        <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-white/[0.08] border-t border-white/[0.08] bg-[#0B0D12]">
          <div className="p-5 flex items-center justify-between gap-4">
            <div>
              <div className="text-xs text-[#9AA0A6]">Империй в Альянсе</div>
              <div className="font-mono text-2xl font-semibold text-[#EEF1F6] mt-1">
                {empires.length}
              </div>
            </div>
            <Shield className="w-5 h-5 text-[#B8F21A]" />
          </div>
          <div className="p-5 flex items-center justify-between gap-4">
            <div>
              <div className="text-xs text-[#9AA0A6]">Одобренных участников</div>
              <div className="font-mono text-2xl font-semibold text-[#EEF1F6] mt-1">
                {approvedMembersCount}
              </div>
            </div>
            <UserCheck className="w-5 h-5 text-[#B8F21A]" />
          </div>
          <div className="p-5 flex items-center justify-between gap-4">
            <div>
              <div className="text-xs text-[#9AA0A6]">Тем на форуме</div>
              <div className="font-mono text-2xl font-semibold text-[#EEF1F6] mt-1">
                {topics.length}
              </div>
            </div>
            <MessageSquare className="w-5 h-5 text-[#B8F21A]" />
          </div>
        </div>
      </motion.section>

      {/* Content Split: Empires + Latest Forum Topics */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Empires Snapshot */}
        <section className="lg:col-span-6 bg-[#0E1117] border border-white/[0.08] rounded-xl p-6 space-y-5">
          <div className="flex items-center justify-between gap-4">
            <h2 className="font-display font-bold text-lg text-[#EEF1F6]">
              Империи Альянса
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('empires')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B8F21A] hover:underline cursor-pointer whitespace-nowrap"
            >
              <span>Весь каталог</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {featuredEmpires.length === 0 ? (
            <div className="py-6 text-center space-y-3 border border-dashed border-white/10 rounded-lg p-5">
              <p className="text-sm text-[#9AA0A6]">
                Каталог Империй пока не заполнен.
              </p>
              {isCouncil ? (
                <button
                  type="button"
                  onClick={() => void onSeedStarterEmpires()}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-[#B8F21A] text-[#060709] text-xs font-semibold hover:bg-[#a9df14] cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Развернуть базовые Империи</span>
                </button>
              ) : null}
            </div>
          ) : (
            <div className="space-y-3">
              {featuredEmpires.map((emp) => (
                <button
                  key={emp.id}
                  type="button"
                  onClick={() => onOpenEmpire(emp.id)}
                  className="w-full text-left p-3.5 rounded-lg bg-[#060709] border border-white/[0.07] hover:border-[#B8F21A]/40 transition-colors flex items-center gap-4 cursor-pointer"
                >
                  <MediaImage
                    src={emp.crestUrl}
                    alt={emp.name}
                    className="w-12 h-12 rounded-md object-cover border border-white/10 shrink-0"
                    fallbackLabel={emp.name}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="font-display font-semibold text-sm text-[#EEF1F6] truncate">
                      {emp.name}
                    </div>
                    <div className="text-xs text-[#9AA0A6] truncate mt-0.5">
                      Глава: {emp.leaderName}
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-[#6B7280] shrink-0" />
                </button>
              ))}
            </div>
          )}
        </section>

        {/* Right: Forum Digest */}
        <section className="lg:col-span-6 bg-[#0E1117] border border-white/[0.08] rounded-xl p-6 space-y-5">
          <div className="flex items-center justify-between gap-4">
            <h2 className="font-display font-bold text-lg text-[#EEF1F6]">
              Последние темы форума
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('forum')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B8F21A] hover:underline cursor-pointer whitespace-nowrap"
            >
              <span>Перейти в форум</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {latestTopics.length === 0 ? (
            <div className="py-6 text-center space-y-3 border border-dashed border-white/10 rounded-lg p-5">
              <p className="text-sm text-[#9AA0A6]">
                На форуме пока нет обсуждений. Создайте первую тему в разделе форума.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('forum')}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-[#151A23] border border-white/10 text-xs font-semibold text-[#EEF1F6] hover:border-[#B8F21A]/40 cursor-pointer"
              >
                <span>Открыть форум</span>
              </button>
            </div>
          ) : (
            <div className="divide-y divide-white/[0.07]">
              {latestTopics.map((topic) => {
                const secLabel =
                  FORUM_SECTIONS.find((s) => s.id === topic.section)?.label ?? topic.section;
                return (
                  <button
                    key={topic.id}
                    type="button"
                    onClick={() => onOpenTopic(topic.id)}
                    className="w-full text-left py-3 first:pt-0 last:pb-0 hover:text-[#B8F21A] transition-colors cursor-pointer space-y-1"
                  >
                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#9AA0A6]">
                      <span>{secLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono">{formatRuDate(topic.createdAtMs)}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono">Ответов: {topic.repliesCount}</span>
                    </div>
                    <div className="font-display font-semibold text-sm text-[#EEF1F6] line-clamp-1">
                      {topic.title}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
