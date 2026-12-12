import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { UserProfile, LeaderboardEntry } from '../types';
import { auth } from '../lib/firebase';
import { getLeaderboard } from '../lib/api';
import { Trophy, Flame, Sparkles, Medal, ShieldAlert, ArrowUp, Crown, Mic, Feather } from 'lucide-react';

interface LeaderboardTabProps {
  user: UserProfile;
}

const AVATAR_PALETTE = ['#EF4444', '#3B82F6', '#10B981', '#F59E0B', '#EC4899', '#8B5CF6'];

// Awarded to the three highest Rhetoric scores — earned through daily vocabulary,
// so they're a separate honour from the XP-ordered league standings.
const RHETORIC_TITLES = [
  { title: 'Grand Orator', color: '#F59E0B', bg: '#FFFBEB', icon: Crown },
  { title: 'Master Rhetorician', color: '#A855F7', bg: '#F3E8FF', icon: Mic },
  { title: 'Silver Tongue', color: '#64748B', bg: '#F1F5F9', icon: Feather },
];

function colorForUid(uid: string): string {
  let hash = 0;
  for (let i = 0; i < uid.length; i++) hash = (hash * 31 + uid.charCodeAt(i)) | 0;
  return AVATAR_PALETTE[Math.abs(hash) % AVATAR_PALETTE.length];
}

export default function LeaderboardTab({ user }: LeaderboardTabProps) {
  const [activeLeague, setActiveLeague] = useState<'bronze' | 'silver' | 'gold' | 'diamond'>('gold');
  const [goldLeagueCompetitors, setGoldLeagueCompetitors] = useState<LeaderboardEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [hasLiveData, setHasLiveData] = useState(false);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      const idToken = await auth.currentUser?.getIdToken().catch(() => null);
      if (!idToken) {
        setIsLoading(false);
        return;
      }

      try {
        const entries = await getLeaderboard(idToken);
        if (cancelled) return;
        setGoldLeagueCompetitors(
          entries.map((entry) => ({
            id: entry.uid,
            username: entry.username,
            xp: entry.xp,
            streak: entry.streak,
            rhetoric: entry.rhetoric ?? 0,
            avatarColor: colorForUid(entry.uid),
            foxOutfit: entry.foxOutfit,
          }))
        );
        setHasLiveData(true);
      } catch (e) {
        console.error('Failed to load leaderboard:', e);
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    })();

    return () => { cancelled = true; };
  }, []);

  // Merge current user dynamically in the appropriate position based on their XP!
  const mergeUserAndSort = (competitors: LeaderboardEntry[]) => {
    const userEntry: LeaderboardEntry = {
      id: 'current_user',
      username: user.username || 'You',
      xp: user.stats.xp,
      streak: user.stats.streak,
      rhetoric: user.stats.rhetoric ?? 0,
      avatarColor: '#A855F7', // User signature purple
      foxOutfit: user.stats.foxOutfit || 'classic',
      isCurrentUser: true,
    };

    // Drop both a stale synthetic row and the server's mirror of this same user,
    // so they never appear twice in the standings.
    const cleaned = competitors.filter(c => c.id !== 'current_user' && c.username !== userEntry.username);
    const merged = [...cleaned, userEntry];
    return merged.sort((a, b) => b.xp - a.xp);
  };

  const sortedGoldCompetitors = mergeUserAndSort(goldLeagueCompetitors);

  // Titles are awarded on Rhetoric, independent of the XP ordering of the list.
  const rhetoricTitleById = new Map<string, typeof RHETORIC_TITLES[number]>();
  [...sortedGoldCompetitors]
    .filter(c => (c.rhetoric ?? 0) > 0)
    .sort((a, b) => (b.rhetoric ?? 0) - (a.rhetoric ?? 0))
    .slice(0, RHETORIC_TITLES.length)
    .forEach((competitor, index) => rhetoricTitleById.set(competitor.id, RHETORIC_TITLES[index]));

  // Get rank suffix
  const getRankSuffix = (rank: number) => {
    if (rank === 1) return 'st';
    if (rank === 2) return 'nd';
    if (rank === 3) return 'rd';
    return 'th';
  };

  // Find user's current rank
  const userRank = sortedGoldCompetitors.findIndex(c => c.isCurrentUser) + 1;

  const leagues = [
    { id: 'bronze' as const, label: 'Bronze League', icon: '🥉', color: 'border-amber-700 bg-amber-50 text-amber-900' },
    { id: 'silver' as const, label: 'Silver League', icon: '🥈', color: 'border-slate-400 bg-slate-50 text-slate-800' },
    { id: 'gold' as const, label: 'Gold League', icon: '🥇', color: 'border-yellow-400 bg-amber-50 text-yellow-900' },
    { id: 'diamond' as const, label: 'Diamond League', icon: '💎', color: 'border-cyan-400 bg-cyan-50 text-cyan-900' },
  ];

  return (
    <div className="max-w-4xl mx-auto p-4 md:p-6 space-y-8" id="leaderboard_container">
      {/* League Selection Tabs */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3" id="league_selector_tabs">
        {leagues.map((league) => {
          const isSelected = activeLeague === league.id;
          return (
            <button
              key={league.id}
              id={`league_tab_${league.id}`}
              onClick={() => setActiveLeague(league.id)}
              className={`p-3.5 rounded-2xl border-2 border-b-4 font-black uppercase tracking-widest text-xs transition-all flex items-center justify-center gap-2 cursor-pointer ${
                isSelected
                  ? 'border-[#A855F7] bg-[#F3E8FF]/40 text-[#A855F7]'
                  : 'border-[#E5E7EB] hover:bg-gray-50 bg-white text-gray-500'
              }`}
            >
              <span className="text-sm">{league.icon}</span>
              <span>{league.id}</span>
            </button>
          );
        })}
      </div>

      {activeLeague !== 'gold' ? (
        /* Alternate League Mock State */
        <div className="bg-white rounded-3xl border-2 border-[#E5E7EB] border-b-4 p-8 text-center" id="alt_league_locked">
          <Medal className="text-gray-300 mx-auto mb-3" size={48} />
          <h3 className="font-black text-lg text-[#1F2937] uppercase tracking-wide">League Season Complete</h3>
          <p className="text-sm text-gray-500 font-semibold mt-1 max-w-sm mx-auto">
            You are currently competing in the **Gold League** this week! Work hard to finish in the Top 3 to advance to the prestigious Diamond League.
          </p>
          <button
            id="btn_return_gold_league"
            onClick={() => setActiveLeague('gold')}
            className="mt-5 px-6 py-3.5 bg-white border-2 border-[#E5E7EB] border-b-4 hover:bg-gray-50 text-[#1F2937] font-black uppercase tracking-widest text-xs rounded-2xl transition-all cursor-pointer"
          >
            Go to My Current Gold League
          </button>
        </div>
      ) : (
        /* Gold League active list */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start" id="gold_league_grid">
          {/* Main Competitor List (takes 8 cols) */}
          <div className="lg:col-span-8 bg-white rounded-3xl border-2 border-[#E5E7EB] border-b-4 p-4 md:p-6 space-y-4 shadow-sm" id="competitor_list_panel">
            <div className="flex justify-between items-center px-2 border-b-2 border-dashed border-[#E5E7EB] pb-4" id="leaderboard_table_header">
              <h3 className="font-black text-[#1F2937] text-base md:text-lg uppercase tracking-wide flex items-center gap-2">
                <Trophy className="text-[#F97316] fill-[#F97316]" size={20} />
                Gold League Standings
              </h3>
              <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">
                Ending in: 3d 14h
              </span>
            </div>

            {!isLoading && !hasLiveData && (
              <div className="flex items-center gap-2 text-xs font-semibold text-amber-700 bg-amber-50 border border-amber-100 rounded-2xl px-4 py-3" id="leaderboard_no_live_data_note">
                <ShieldAlert size={14} className="flex-shrink-0" />
                Sign in with a real account to see the live leaderboard. Showing your stats only.
              </div>
            )}

            {/* List entries */}
            <div className="space-y-2.5" id="competitor_items">
              {sortedGoldCompetitors.map((competitor, index) => {
                const rank = index + 1;
                const isUser = competitor.isCurrentUser;
                const rhetoricTitle = rhetoricTitleById.get(competitor.id);
                const TitleIcon = rhetoricTitle?.icon;

                // Styling based on rank
                const getRankColor = (r: number) => {
                  if (r === 1) return 'bg-amber-100 text-amber-700 border-amber-300 font-black';
                  if (r === 2) return 'bg-slate-100 text-slate-700 border-slate-300 font-black';
                  if (r === 3) return 'bg-orange-100 text-orange-800 border-orange-300 font-black';
                  return 'bg-gray-50 text-gray-400 border-[#E5E7EB] font-black';
                };

                return (
                  <motion.div
                    key={competitor.id}
                    layoutId={`leaderboard_row_${competitor.id}`}
                    className={`p-4 rounded-2xl border-2 flex items-center justify-between transition-all ${
                      isUser
                        ? 'border-[#A855F7] bg-[#F3E8FF]/15'
                        : 'border-[#E5E7EB] bg-white'
                    }`}
                  >
                    <div className="flex items-center gap-4">
                      {/* Rank badge */}
                      <span className={`h-8 w-8 rounded-full border-2 font-black text-xs flex items-center justify-center ${getRankColor(rank)}`}>
                        {rank}
                      </span>

                      {/* Character avatar symbol with color */}
                      <div
                        className="h-9 w-9 rounded-xl flex items-center justify-center text-white font-black text-sm"
                        style={{ backgroundColor: competitor.avatarColor }}
                      >
                        {competitor.username.charAt(0).toUpperCase()}
                      </div>

                      {/* Profile Name & Badge */}
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className={`font-black text-sm ${isUser ? 'text-[#A855F7]' : 'text-[#1F2937]'}`}>
                            {competitor.username} {isUser && ' (You)'}
                          </span>
                          {rhetoricTitle && TitleIcon && (
                            <span
                              id={`rhetoric_title_${rank}`}
                              className="flex items-center gap-1 text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full border"
                              style={{
                                color: rhetoricTitle.color,
                                backgroundColor: rhetoricTitle.bg,
                                borderColor: rhetoricTitle.color,
                              }}
                            >
                              <TitleIcon size={10} />
                              {rhetoricTitle.title}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2 mt-0.5">
                          <span className="text-[9px] font-black text-gray-400 uppercase tracking-widest">
                            Felix Outfit: {competitor.foxOutfit}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-4 text-xs md:text-sm font-black">
                      <span className="flex items-center gap-0.5 text-[#F97316]">
                        <Flame size={14} className="fill-[#F97316]" /> {competitor.streak}d
                      </span>
                      <span className="hidden sm:flex items-center gap-1 bg-orange-50 border border-orange-200 text-[#F97316] px-2.5 py-1 rounded-full text-xs font-black uppercase tracking-wider">
                        <Mic size={11} /> {competitor.rhetoric ?? 0}
                      </span>
                      <span className="flex items-center gap-1 bg-[#F3E8FF] border border-[#D8B4FE] text-[#A855F7] px-2.5 py-1 rounded-full text-xs font-black uppercase tracking-wider">
                        <Sparkles size={11} className="fill-[#A855F7]" /> {competitor.xp} XP
                      </span>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </div>

          {/* Side Info Panel: Promo & League Info (takes 4 cols) */}
          <div className="lg:col-span-4 space-y-6" id="leaderboard_info_column">
            {/* Promotion Zone Card */}
            <div className="bg-white rounded-3xl border-2 border-[#E5E7EB] border-b-4 p-6 shadow-sm space-y-3" id="promotion_zone_card">
              <span className="text-[9px] font-black bg-[#F97316] text-white px-2.5 py-1 rounded-full uppercase tracking-widest">
                Rank Status
              </span>
              <h4 className="font-black text-[#1F2937] text-lg uppercase tracking-wide flex items-center gap-1.5 mt-1">
                Promotion Zone! <ArrowUp className="text-[#22C55E] animate-bounce" size={18} />
              </h4>
              <p className="text-xs text-gray-500 font-semibold leading-relaxed">
                You are currently placed at **{userRank}{getRankSuffix(userRank)} place** with **{user.stats.xp} XP**. The top 3 debaters at the end of the weekly season will get promoted to the **Diamond League**!
              </p>
              <div className="h-3 w-full bg-[#E5E7EB] rounded-full overflow-hidden mt-2">
                <div
                  className="h-full bg-[#22C55E] rounded-full"
                  style={{ width: `${Math.max(100 - (userRank - 1) * 15, 10)}%` }}
                />
              </div>
              <p className="text-[9px] text-gray-400 font-black uppercase tracking-widest">
                Finish more lessons to hold your rank against Sofia Socrates!
              </p>
            </div>

            {/* League guidelines */}
            <div className="bg-white rounded-3xl border-2 border-[#E5E7EB] border-b-4 p-6 shadow-sm space-y-4" id="league_guidelines_card">
              <h4 className="font-black text-xs text-[#1F2937] uppercase tracking-widest">League Guidelines</h4>
              <div className="space-y-3" id="guidelines_list">
                <div className="flex gap-3 items-start text-xs leading-relaxed text-gray-500 font-semibold">
                  <span className="text-base">📅</span>
                  <p>Weekly seasons start every Monday and reset Sunday night at 11:59 PM.</p>
                </div>
                <div className="flex gap-3 items-start text-xs leading-relaxed text-gray-500 font-semibold">
                  <span className="text-base">⭐</span>
                  <p>XP is gained from completing lessons, successfully resolving fallacy drills, and keeping your daily streak active.</p>
                </div>
                <div className="flex gap-3 items-start text-xs leading-relaxed text-gray-500 font-semibold">
                  <span className="text-base">🎙️</span>
                  <p>Rhetoric is earned from the Daily Word. The top three scores hold the titles Grand Orator, Master Rhetorician, and Silver Tongue.</p>
                </div>
                <div className="flex gap-3 items-start text-xs leading-relaxed text-gray-500 font-semibold">
                  <span className="text-base">❌</span>
                  <p>Failing a lesson or losing all 5 hearts prevents you from submitting XP. Keep your lives filled!</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
