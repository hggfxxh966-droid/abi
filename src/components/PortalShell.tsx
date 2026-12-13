import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Bot,
  Compass,
  LogOut,
  Menu,
  MessageSquare,
  Shield,
  ShieldAlert,
  User,
  X,
} from 'lucide-react';
import type { UserProfile } from '../utils/portalLogic';
import { BiohazardMark, MediaImage } from './BiohazardLogo';

export type PortalTab = 'overview' | 'empires' | 'forum' | 'profile' | 'council';

interface PortalShellProps {
  activeTab: PortalTab;
  onSelectTab: (tab: PortalTab) => void;
  profile: UserProfile;
  isCouncil: boolean;
  pendingCount: number;
  onOpenAi: () => void;
  onSignOut: () => void;
  children: React.ReactNode;
}

const EASE = [0.16, 1, 0.3, 1] as const;

const TAB_TITLES: Record<PortalTab, string> = {
  overview: 'Обзор Альянса',
  empires: 'Империи Альянса',
  forum: 'Форум сообщества',
  profile: 'Личный кабинет',
  council: 'Панель Совета О7',
};

export function PortalShell({
  activeTab,
  onSelectTab,
  profile,
  isCouncil,
  pendingCount,
  onOpenAi,
  onSignOut,
  children,
}: PortalShellProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems: Array<{
    id: PortalTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }> = [
    { id: 'overview', label: 'Обзор', icon: Compass },
    { id: 'empires', label: 'Империи', icon: Shield },
    { id: 'forum', label: 'Форум', icon: MessageSquare },
    { id: 'profile', label: 'Профиль', icon: User },
  ];

  if (isCouncil) {
    navItems.push({
      id: 'council',
      label: 'Совет О7',
      icon: ShieldAlert,
      badge: pendingCount > 0 ? pendingCount : undefined,
    });
  }

  const handleSelect = (tab: PortalTab) => {
    onSelectTab(tab);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#060709] avi-ambient-canvas text-[#EEF1F6] flex flex-col lg:flex-row">
      {/* Desktop Left Command Rail */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen bg-[#0B0D12] border-r border-white/[0.08]">
        <div className="h-16 px-5 border-b border-white/[0.08] flex items-center gap-3">
          <button
            type="button"
            onClick={() => handleSelect('overview')}
            className="flex items-center gap-3 text-left cursor-pointer whitespace-nowrap shrink-0"
          >
            <BiohazardMark className="w-9 h-9" animated />
            <span className="font-display font-bold text-lg tracking-wider text-[#EEF1F6]">
              А.В.И.
            </span>
          </button>
        </div>

        <nav aria-label="Разделы портала" className="flex-1 p-3 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                className={`relative w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'text-[#B8F21A] bg-[#141820]'
                    : 'text-[#9AA0A6] hover:text-[#EEF1F6] hover:bg-white/[0.03]'
                }`}
              >
                {active ? (
                  <motion.span
                    layoutId="avi-rail-indicator"
                    transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                    className="absolute left-0 top-2 bottom-2 w-0.5 rounded-r bg-[#B8F21A]"
                  />
                ) : null}
                <span className="flex items-center gap-2.5">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </span>
                {item.badge ? (
                  <span className="font-mono text-xs text-[#060709] bg-[#B8F21A] px-1.5 py-0.5 rounded">
                    {item.badge}
                  </span>
                ) : null}
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-white/[0.08] space-y-3">
          <button
            type="button"
            onClick={onOpenAi}
            className="w-full flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-lg bg-[#B8F21A] text-[#060709] text-sm font-semibold hover:bg-[#a9df14] transition-colors whitespace-nowrap cursor-pointer"
          >
            <Bot className="w-4 h-4 shrink-0" />
            <span>ИИшка А.В.И.</span>
          </button>

          <div className="flex items-center gap-3 px-2 py-1.5 rounded-lg bg-[#060709] border border-white/[0.08]">
            <MediaImage
              src={profile.avatarUrl}
              alt={profile.nickname}
              className="w-9 h-9 rounded-md object-cover border border-white/10 shrink-0"
              fallbackLabel={profile.nickname.slice(0, 3)}
            />
            <div className="min-w-0 flex-1">
              <div className="text-xs font-semibold text-[#EEF1F6] truncate">
                {profile.nickname}
              </div>
              <div className="text-[11px] text-[#9AA0A6] truncate">
                {profile.empireName || (isCouncil ? 'Совет О7' : 'Участник А.В.И.')}
              </div>
            </div>
            <button
              type="button"
              onClick={onSignOut}
              aria-label="Выйти из аккаунта"
              title="Выйти из аккаунта"
              className="w-8 h-8 rounded-md flex items-center justify-center text-[#9AA0A6] hover:text-[#EEF1F6] hover:bg-white/5 shrink-0 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar (Mobile + Desktop Context) */}
        <header className="sticky top-0 z-30 h-14 border-b border-white/[0.08] bg-[#0B0D12]/90 backdrop-blur-md">
          <div className="h-full max-w-6xl mx-auto px-4 sm:px-6 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => handleSelect('overview')}
                className="lg:hidden flex items-center gap-2.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <BiohazardMark className="w-8 h-8" />
                <span className="font-display font-bold text-base tracking-wider text-[#EEF1F6]">
                  А.В.И.
                </span>
              </button>

              <span className="hidden lg:inline text-sm font-medium text-[#EEF1F6] truncate">
                {TAB_TITLES[activeTab]}
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={onOpenAi}
                className="lg:hidden inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#B8F21A] text-[#060709] text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Bot className="w-3.5 h-3.5 shrink-0" />
                <span>ИИшка А.В.И.</span>
              </button>

              <button
                type="button"
                onClick={() => setMobileMenuOpen((v) => !v)}
                aria-label={mobileMenuOpen ? 'Закрыть меню' : 'Открыть меню'}
                aria-expanded={mobileMenuOpen}
                className="lg:hidden w-10 h-10 rounded-md border border-white/10 bg-[#141820] flex items-center justify-center text-[#EEF1F6] cursor-pointer"
              >
                {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>

              <span className="hidden lg:inline text-xs font-mono text-[#9AA0A6] whitespace-nowrap">
                {profile.role === 'council_o7' ? 'Совет О7' : 'Участник А.В.И.'}
              </span>
            </div>
          </div>
        </header>

        {/* Mobile Drawer Navigation */}
        <AnimatePresence>
          {mobileMenuOpen ? (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.16, ease: EASE }}
              className="lg:hidden border-b border-white/10 bg-[#0B0D12] px-4 py-3 space-y-1.5"
            >
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelect(item.id)}
                    className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg text-sm font-medium cursor-pointer ${
                      active
                        ? 'bg-[#141820] text-[#B8F21A]'
                        : 'text-[#9AA0A6] hover:text-[#EEF1F6]'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className="w-4 h-4" />
                      <span>{item.label}</span>
                    </span>
                    {item.badge ? (
                      <span className="font-mono text-xs text-[#060709] bg-[#B8F21A] px-1.5 py-0.5 rounded">
                        {item.badge}
                      </span>
                    ) : null}
                  </button>
                );
              })}

              <button
                type="button"
                onClick={onSignOut}
                className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg text-sm font-medium text-red-300 hover:bg-red-950/30 cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>Выйти из аккаунта</span>
              </button>
            </motion.div>
          ) : null}
        </AnimatePresence>

        <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">
          {children}
        </main>

        <footer className="border-t border-white/[0.08] bg-[#0B0D12]/80">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#6B7280]">
            <span>А.В.И. — Альянс Великих Империй</span>
            <span>Одобренный узел сообщества</span>
          </div>
        </footer>
      </div>
    </div>
  );
}
