import React, { useState } from 'react';
import { motion } from 'motion/react';
import { UserProfile, DebateFormat, SkillLevel } from '../types';
import { DEBATE_FORMATS } from '../data/courses';
import { hasGraduatedPolicyBeginner } from '../lib/graduation';
import Mascot from './Mascot';
import { Award, Flame, Sparkles, BookOpen, Settings, Check, Coins, ShoppingBag, Eye } from 'lucide-react';

interface ProfileTabProps {
  user: UserProfile;
  onUpdateStats: (updatedStats: Partial<UserProfile['stats']>) => void;
  onSelectFormatAndLevel: () => void; // Trigger onboarding modal again to let them switch courses!
}

interface OutfitItem {
  id: string;
  name: string;
  description: string;
  cost: number;
  unlocked: boolean;
  tag: string;
}

export default function ProfileTab({ user, onUpdateStats, onSelectFormatAndLevel }: ProfileTabProps) {
  const currentFormat = DEBATE_FORMATS.find(f => f.id === user.stats.format) || DEBATE_FORMATS[0];

  // Mascot wardrobe items state
  const [outfits, setOutfits] = useState<OutfitItem[]>([
    { id: 'classic', name: 'Classic Bowtie', description: 'Smart spectacles and the signature purple debater bowtie.', cost: 0, unlocked: true, tag: 'Standard' },
    { id: 'casual', name: 'Casual Beats', description: 'Fresh purple headphones and matching glasses for study sessions.', cost: 100, unlocked: user.stats.xp >= 100, tag: 'Casual' },
    { id: 'professor', name: 'Professor Felix', description: 'A cute mortarboard graduate cap and academic spectacles.', cost: 200, unlocked: user.stats.xp >= 200, tag: 'Intellectual' },
    { id: 'super_debater', name: 'Super Debater', description: 'A bright superhero cape and red spectacles to turn arguments.', cost: 300, unlocked: user.stats.xp >= 300, tag: 'Rare' },
    { id: 'gold', name: 'Golden Champion', description: 'A sparkling golden crown and spectacles for elite tournament winners.', cost: 500, unlocked: user.stats.xp >= 500, tag: 'Legendary' }
  ]);

  const handleEquipOutfit = (outfitId: string) => {
    onUpdateStats({ foxOutfit: outfitId });
  };

  // Badges lists
  const achievements = [
    { id: 'ach_first', name: 'First Gavel', desc: 'Completed your first debate lesson module.', earned: user.stats.completedLessons.length > 0, icon: '🎤' },
    { id: 'ach_streak', name: 'Dedicated Orator', desc: 'Achieved a 3-day daily streak.', earned: user.stats.streak >= 3, icon: '🔥' },
    { id: 'ach_scholar', name: 'Rhetoric Scholar', desc: 'Accumulated over 200 study XP.', earned: user.stats.xp >= 200, icon: '📚' },
    { id: 'ach_graduate', name: 'Beginner Graduate', desc: 'Defeated Professor Argus and advanced past Beginner.', earned: hasGraduatedPolicyBeginner(user.stats), icon: '🎓' },
    { id: 'ach_legend', name: 'Diamond Master', desc: 'Accumulated over 500 study XP.', earned: user.stats.xp >= 500, icon: '👑' }
  ];

  return (
    <div className="max-w-4xl mx-auto p-4 md:p-6 space-y-8" id="profiletab_container">
      {/* 1. Profile Header Card */}
      <div className="bg-white rounded-3xl border border-gray-100 p-6 md:p-8 shadow-sm grid grid-cols-1 md:grid-cols-12 gap-6 items-center" id="profile_header_card">
        {/* Dynamic Felix Preview */}
        <div className="col-span-12 md:col-span-4 flex flex-col items-center text-center p-2" id="profile_mascot_preview">
          <div className="bg-gray-50 p-4 rounded-3xl border border-gray-100">
            <Mascot
              expression="happy"
              outfit={user.stats.foxOutfit || 'classic'}
              size={140}
            />
          </div>
          <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mt-2">Active Mascot Avatar</span>
        </div>

        {/* User Stats Summary */}
        <div className="col-span-12 md:col-span-8 space-y-4 text-center md:text-left" id="profile_stats_panel">
          <div>
            <div className="flex flex-col md:flex-row items-center gap-2" id="profile_username_row">
              <h2 className="text-2xl md:text-3xl font-extrabold text-[#1F2937]">
                {user.username}
              </h2>
              <span className="text-xs bg-[#A855F7]/10 text-[#A855F7] font-extrabold px-3 py-1 rounded-full uppercase tracking-wider">
                {user.stats.level} Debater
              </span>
            </div>
            <p className="text-xs md:text-sm text-gray-400 mt-1 font-semibold">Joined Rhetorica Academy in July 2026</p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2" id="profile_stats_metrics">
            <div className="bg-gray-50 border border-gray-100 p-3 rounded-2xl text-center">
              <Sparkles className="text-[#A855F7] mx-auto" size={18} />
              <div className="font-extrabold text-base text-gray-800 mt-1">{user.stats.xp}</div>
              <div className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Total XP</div>
            </div>

            <div className="bg-gray-50 border border-gray-100 p-3 rounded-2xl text-center relative" id="profile_streak_metric">
              <Flame className="text-[#F97316] mx-auto" size={18} />
              <div className="font-extrabold text-base text-gray-800 mt-1">{user.stats.streak}d</div>
              <div className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Streak</div>
              {user.stats.streakFreezes > 0 && (
                <span
                  className="absolute -top-1.5 -right-1.5 bg-sky-500 text-white text-[9px] font-black h-5 w-5 rounded-full flex items-center justify-center shadow-sm"
                  id="streak_freeze_badge"
                  title={`${user.stats.streakFreezes} streak freeze${user.stats.streakFreezes > 1 ? 's' : ''} available`}
                >
                  🧊{user.stats.streakFreezes}
                </span>
              )}
            </div>

            <div className="bg-gray-50 border border-gray-100 p-3 rounded-2xl text-center">
              <BookOpen className="text-[#A855F7] mx-auto" size={18} />
              <div className="font-extrabold text-base text-gray-800 mt-1">
                {user.stats.completedLessons.length}
              </div>
              <div className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Lessons</div>
            </div>

            <div className="bg-gray-50 border border-gray-100 p-3 rounded-2xl text-center">
              <Award className="text-[#22C55E] mx-auto" size={18} />
              <div className="font-extrabold text-base text-gray-800 mt-1">
                {achievements.filter(a => a.earned).length}
              </div>
              <div className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Badges</div>
            </div>
          </div>

          <div className="pt-2 flex flex-col sm:flex-row gap-3" id="profile_quick_settings">
            <button
              id="btn_change_course"
              onClick={onSelectFormatAndLevel}
              className="px-5 py-2.5 bg-gray-50 hover:bg-gray-100 border border-gray-200 text-gray-700 font-bold text-xs rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5"
            >
              <Settings size={14} /> Change Specialization Format / Level
            </button>
            <div className="text-xs text-gray-500 font-semibold self-center">
              Active Focus: <strong className="text-gray-700">{currentFormat.name}</strong>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Mascot Wardrobe Shop Section */}
      <div className="bg-white rounded-3xl border border-gray-100 p-6 md:p-8 shadow-sm space-y-6" id="mascot_shop_section">
        <div className="flex items-center gap-2" id="shop_header">
          <ShoppingBag className="text-[#A855F7]" size={22} />
          <div>
            <h3 className="font-extrabold text-[#1F2937] text-lg">Felix's Wardrobe</h3>
            <p className="text-xs text-gray-500 font-medium">Unlocks automatically as you accumulate study XP! Equip custom outfits to personalize Felix.</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4" id="outfits_shop_grid">
          {outfits.map((outfit) => {
            const isEquipped = user.stats.foxOutfit === outfit.id;
            const meetsRequirements = user.stats.xp >= outfit.cost;

            return (
              <div
                key={outfit.id}
                id={`shop_item_${outfit.id}`}
                className={`p-4 rounded-2xl border-2 transition-all flex items-start justify-between gap-4 ${
                  isEquipped
                    ? 'border-[#A855F7] bg-purple-50/10'
                    : 'border-gray-100 bg-white hover:border-gray-200'
                }`}
              >
                <div className="flex-1 space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-extrabold text-sm text-[#1F2937]">{outfit.name}</span>
                    <span className={`text-[9px] font-extrabold px-2 py-0.5 rounded-full ${
                      outfit.id === 'gold' ? 'bg-yellow-100 text-yellow-800' : 'bg-gray-100 text-gray-500'
                    }`}>
                      {outfit.tag}
                    </span>
                  </div>
                  <p className="text-xs text-gray-500 leading-relaxed">{outfit.description}</p>
                  
                  <div className="flex items-center gap-1 pt-1 text-xs font-bold text-gray-400">
                    <Coins size={12} className="text-amber-500 fill-amber-500" />
                    <span>Req: {outfit.cost} XP</span>
                  </div>
                </div>

                <div className="flex flex-col justify-center items-end" id={`shop_action_cell_${outfit.id}`}>
                  {meetsRequirements ? (
                    isEquipped ? (
                      <span className="bg-[#22C55E] text-white px-3 py-1.5 rounded-xl font-bold text-xs flex items-center gap-1.5 shadow-sm">
                        <Check size={12} strokeWidth={3} /> Equipped
                      </span>
                    ) : (
                      <button
                        id={`btn_equip_${outfit.id}`}
                        onClick={() => handleEquipOutfit(outfit.id)}
                        className="px-4 py-1.5 bg-[#A855F7] hover:bg-[#9333EA] text-white rounded-xl font-bold text-xs transition-colors cursor-pointer shadow-sm"
                      >
                        Equip Outfit
                      </button>
                    )
                  ) : (
                    <span className="text-xs text-gray-400 font-bold bg-gray-50 px-3 py-1.5 rounded-xl border border-gray-100">
                      🔒 Locks at {outfit.cost} XP
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 3. Achievements Badge Block */}
      <div className="bg-white rounded-3xl border border-gray-100 p-6 md:p-8 shadow-sm space-y-6" id="achievements_section">
        <h3 className="font-extrabold text-lg text-[#1F2937] flex items-center gap-2">
          <Award className="text-[#F97316]" size={22} />
          Unlocked Badges & Achievements
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4" id="badges_grid">
          {achievements.map((badge) => {
            return (
              <div
                key={badge.id}
                id={`badge_card_${badge.id}`}
                className={`p-4 rounded-2xl border text-center flex flex-col items-center justify-center space-y-2 transition-all ${
                  badge.earned
                    ? 'border-yellow-200 bg-amber-50/20 shadow-sm'
                    : 'border-gray-100 opacity-50 bg-gray-50/50'
                }`}
              >
                <div className={`h-12 w-12 rounded-full border flex items-center justify-center text-xl shadow-sm ${
                  badge.earned ? 'bg-amber-100 border-amber-200' : 'bg-gray-100 border-gray-200'
                }`}>
                  {badge.earned ? badge.icon : '🔒'}
                </div>
                <div>
                  <h4 className="font-extrabold text-xs text-gray-800 leading-tight">{badge.name}</h4>
                  <p className="text-[10px] text-gray-500 mt-1 leading-normal px-1">{badge.desc}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
