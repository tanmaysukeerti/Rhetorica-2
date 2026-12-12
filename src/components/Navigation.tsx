import React from 'react';
import { motion } from 'motion/react';
import { ActiveTab, UserProfile } from '../types';
import { DEBATE_FORMATS } from '../data/courses';
import { useDebate } from '../contexts/DebateContext';
import { Home, BookOpen, Trophy, User, LogOut, Flame, Sparkles, Heart, Target, Clock3, CheckCircle, FlaskConical } from 'lucide-react';

interface NavigationProps {
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  user: UserProfile;
  onLogout: () => void;
  learning?: { track: string; budget: number; demonstrated: number; practiceDays: number };
}

export default function Navigation({ activeTab, setActiveTab, user, onLogout, learning }: NavigationProps) {
  const { selectedDebateTrack, selectedSkillLevel } = useDebate();
  const currentFormat = DEBATE_FORMATS.find(f => f.id === selectedDebateTrack) || DEBATE_FORMATS[0];

  const navItems = [
    { id: 'home' as ActiveTab, label: 'Home Map', icon: Home },
    { id: 'lessons' as ActiveTab, label: 'Practice', icon: BookOpen },
    { id: 'leaderboard' as ActiveTab, label: learning ? 'My Plan' : 'Leaderboard', icon: learning ? Target : Trophy },
    { id: 'profile' as ActiveTab, label: learning ? 'Progress' : 'Profile', icon: User },
    { id: 'labs' as ActiveTab, label: 'Labs', icon: FlaskConical },
  ];

  // Helper to format level
  const formatLevel = (lvl: string) => {
    return lvl.charAt(0).toUpperCase() + lvl.slice(1);
  };

  return (
    <>
      {/* 1. DESKTOP SIDEBAR - Hidden on mobile/tablet */}
      <aside
        id="desktop_sidebar"
        className="hidden lg:flex flex-col justify-between w-64 fixed left-0 top-0 bottom-0 bg-white border-r-2 border-[#E5E7EB] p-6 z-20"
      >
        <div className="space-y-8">
          {/* Logo in custom Professional Polish purple */}
          <div className="flex items-center gap-2.5" id="sidebar_logo">
            <img src="/logo-icon.png" alt="Rhetorica" className="w-11 h-11 object-contain" />
            <h1 className="text-2xl font-black tracking-tight text-[#A855F7]">RHETORICA</h1>
          </div>

          {/* User Format / Status card with 3D bottom border */}
          <div className="bg-white rounded-2xl p-4 border-2 border-[#E5E7EB] border-b-4" id="sidebar_status_card">
            <span className="text-[10px] font-extrabold uppercase tracking-widest text-gray-400">Current Focus</span>
            <h4 className="font-extrabold text-[#1F2937] text-sm mt-0.5">{learning?.track ?? currentFormat.name}</h4>
            <div className="flex items-center gap-2 mt-2">
              <span className="text-[10px] bg-[#F3E8FF] text-[#A855F7] border border-[#D8B4FE] font-black px-2.5 py-0.5 rounded-full uppercase">
                {learning ? 'Personal plan' : selectedSkillLevel}
              </span>
              <span className="text-xs text-[#4B5563] font-bold flex items-center gap-1">
                <Flame size={13} className="text-[#F97316] fill-[#F97316]" /> {learning ? `${learning.practiceDays} practice days` : `${user.stats.streak}d streak`}
              </span>
            </div>
          </div>

          {/* Navigation Links with 3D-styled Active state */}
          <nav className="space-y-2" id="sidebar_nav_links">
            {navItems.map((item) => {
              const IsActive = activeTab === item.id;
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  id={`sidebar_btn_${item.id}`}
                  onClick={() => setActiveTab(item.id)}
                  aria-current={IsActive ? 'page' : undefined}
                  className={`w-full flex items-center gap-4 px-4 py-3 rounded-xl font-bold uppercase text-xs tracking-wider transition-all cursor-pointer border-2 ${
                    IsActive
                      ? 'bg-[#F3E8FF] text-[#A855F7] border-[#D8B4FE]'
                      : 'text-gray-500 border-transparent hover:bg-gray-50 hover:text-[#1F2937]'
                  }`}
                >
                  <Icon size={18} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Footer / Daily Goal + Logout */}
        <div className="space-y-4" id="sidebar_footer_actions">
          {/* Daily Goal container with shadow-3d-orange */}
          <div className="bg-[#F97316] rounded-2xl p-4 text-white shadow-[0_4px_0_0_#EA580C]">
            {learning ? <><p className="font-extrabold text-[10px] uppercase mb-1 tracking-wider opacity-90">Your daily commitment</p><p className="text-2xl font-black">{learning.budget} minutes</p><p className="text-[10px] font-bold mt-1">Practice at your pace. Progress through evidence.</p></> : <>
            <p className="font-extrabold text-[10px] uppercase mb-1 tracking-wider opacity-90">Daily Goal (XP)</p>
            <div className="w-full bg-white/30 h-2.5 rounded-full mb-2 overflow-hidden">
              <div 
                className="bg-white h-full rounded-full transition-all duration-500" 
                style={{ width: `${Math.min((user.stats.xp / 300) * 100, 100)}%` }} 
              />
            </div>
            <p className="text-[10px] font-black italic text-center uppercase tracking-wide">
              STREAK: {user.stats.streak} {user.stats.streak === 1 ? 'DAY' : 'DAYS'} ({user.stats.xp} XP)
            </p>
            </>}
          </div>

          <button
            id="sidebar_btn_logout"
            onClick={onLogout}
            className="w-full flex items-center justify-center gap-2 px-4 py-3 border-2 border-[#E5E7EB] hover:border-rose-200 text-[#4B5563] hover:text-[#EF4444] hover:bg-rose-50/50 rounded-xl font-bold uppercase text-xs tracking-wider transition-all cursor-pointer"
          >
            <LogOut size={14} />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* 2. TABLET TOP BAR - Hidden on mobile/desktop (640px to 1023px) */}
      <header
        id="tablet_topbar"
        className="hidden sm:flex lg:hidden fixed top-0 left-0 right-0 h-16 bg-white border-b-2 border-[#E5E7EB] px-6 items-center justify-between z-20 shadow-sm"
      >
        <div className="flex items-center gap-4">
          {/* Logo */}
          <div className="flex items-center gap-2">
            <img src="/logo-icon.png" alt="Rhetorica" className="h-10 w-10 object-contain" />
            <span className="font-black text-[#A855F7] text-lg tracking-tight">RHETORICA</span>
          </div>

          {/* Divider */}
          <div className="h-4 w-px bg-gray-200" />

          {/* Quick Active Module */}
          <span className="hidden min-[960px]:inline text-[10px] font-black uppercase text-gray-500 bg-[#F3E8FF] px-2.5 py-1 rounded-full border border-[#D8B4FE] text-[#A855F7]">
            {learning ? `${learning.track} • ${learning.budget} min/day` : `${currentFormat.shortName} • ${selectedSkillLevel}`}
          </span>
        </div>

        {/* Links Row */}
        <div className="flex items-center gap-2">
          {navItems.map((item) => {
            const IsActive = activeTab === item.id;
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                id={`tablet_btn_${item.id}`}
                onClick={() => setActiveTab(item.id)}
                aria-current={IsActive ? 'page' : undefined}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-xl font-bold uppercase tracking-wider text-[10px] transition-all cursor-pointer border ${
                  IsActive
                    ? 'bg-[#F3E8FF] text-[#A855F7] border-[#D8B4FE]'
                    : 'text-gray-500 border-transparent hover:bg-gray-100'
                }`}
              >
                <Icon size={12} />
                <span>{item.label}</span>
              </button>
            );
          })}

          <div className="h-4 w-px bg-gray-200 mx-2" />

          {/* Stats quick widgets */}
          <div className="flex items-center gap-3 text-xs font-black">
            {learning ? <><span className="flex items-center gap-1 text-[#F97316]"><Clock3 size={14} />{learning.budget}m</span><span className="flex items-center gap-1 text-[#A855F7]"><CheckCircle size={14} />{learning.demonstrated}</span></> : <>
            <span className="flex items-center gap-0.5 text-[#F97316]">
              <Flame size={14} className="fill-[#F97316]" /> {user.stats.streak}
            </span>
            <span className="flex items-center gap-0.5 text-[#A855F7]">
              <Sparkles size={14} className="fill-[#A855F7]" /> {user.stats.xp}
            </span>
            <span className="flex items-center gap-0.5 text-[#EF4444]">
              <Heart size={14} className="fill-[#EF4444]" /> {user.stats.hearts}
            </span>
            </>}
          </div>

          <button
            id="tablet_btn_logout"
            onClick={onLogout}
            title="Sign Out"
            aria-label="Sign Out"
            className="p-2 text-gray-400 hover:text-[#EF4444] hover:bg-rose-50 rounded-xl ml-2 cursor-pointer"
          >
            <LogOut size={16} />
          </button>
        </div>
      </header>

      {/* 3. MOBILE BOTTOM BAR - Hidden on tablet/desktop */}
      <nav
        id="mobile_bottom_bar"
        className="flex sm:hidden fixed bottom-0 left-0 right-0 h-16 bg-white border-t-2 border-[#E5E7EB] items-center justify-around pb-safe z-30 shadow-[0_-2px_10px_rgba(0,0,0,0.02)]"
      >
        {navItems.map((item) => {
          const IsActive = activeTab === item.id;
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              id={`mobile_btn_${item.id}`}
              onClick={() => setActiveTab(item.id)}
              aria-current={IsActive ? 'page' : undefined}
              className="flex flex-col items-center justify-center w-16 h-14 relative cursor-pointer"
            >
              {/* Highlight background curve on active */}
              {IsActive && (
                <motion.div
                  layoutId="mobile_active_indicator"
                  className="absolute top-0 h-1 bg-[#A855F7] left-2 right-2 rounded-full"
                  transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                />
              )}
              <Icon
                size={22}
                className={`transition-colors ${
                  IsActive ? 'text-[#A855F7] scale-105' : 'text-gray-400'
                }`}
              />
              <span
                className={`text-[10px] font-extrabold mt-1 transition-colors uppercase tracking-wider ${
                  IsActive ? 'text-[#A855F7]' : 'text-gray-400'
                }`}
              >
                {learning ? item.label : item.id.charAt(0).toUpperCase() + item.id.slice(1)}
              </span>
            </button>
          );
        })}
      </nav>
    </>
  );
}
