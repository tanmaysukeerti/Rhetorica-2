import React from 'react';
import { motion } from 'motion/react';
import { UserProfile, LessonModule } from '../types';
import { DAILY_CHALLENGE_DRILL, REBUTTAL_BUILDER_DRILL, FALLACY_FINDER_DRILL, RULES_TRIVIA_DRILL } from '../data/practiceDrills';
import { getDueEntries } from '../lib/reviewQueue';
import { useDebate } from '../contexts/DebateContext';
import { ShieldAlert, BookOpen, UserCheck, Flame, Play, HelpCircle, Trophy, Sparkles, Brain } from 'lucide-react';

interface LessonsTabProps {
  user: UserProfile;
  onStartLesson: (module: LessonModule) => void;
}

export default function LessonsTab({ user, onStartLesson }: LessonsTabProps) {
  const { selectedSkillLevel } = useDebate();

  const practiceModules = [
    {
      id: 'practice_rebuttal',
      title: REBUTTAL_BUILDER_DRILL.title,
      description: REBUTTAL_BUILDER_DRILL.description,
      icon: UserCheck,
      color: '#A855F7', // Purple
      module: REBUTTAL_BUILDER_DRILL,
      timeEstimate: '3 mins',
      xpReward: `${REBUTTAL_BUILDER_DRILL.xpReward} XP`
    },
    {
      id: 'practice_fallacies',
      title: FALLACY_FINDER_DRILL.title,
      description: FALLACY_FINDER_DRILL.description,
      icon: ShieldAlert,
      color: '#F97316', // Orange
      module: FALLACY_FINDER_DRILL,
      timeEstimate: '4 mins',
      xpReward: `${FALLACY_FINDER_DRILL.xpReward} XP`
    },
    {
      id: 'practice_trivia',
      title: RULES_TRIVIA_DRILL.title,
      description: RULES_TRIVIA_DRILL.description,
      icon: HelpCircle,
      color: '#22C55E', // Green
      module: RULES_TRIVIA_DRILL,
      timeEstimate: '2 mins',
      xpReward: `${RULES_TRIVIA_DRILL.xpReward} XP`
    }
  ];

  const dueReviewEntries = getDueEntries(user.stats.reviewQueue, new Date());

  const handleLaunchReview = () => {
    if (dueReviewEntries.length === 0) return;
    const reviewModule: LessonModule = {
      id: 'review_session',
      title: 'Spaced Review',
      description: 'Questions from completed lessons, resurfaced at the right time for review.',
      xpReward: 25,
      questions: dueReviewEntries.map(entry => entry.question),
      questionSourceModuleIds: dueReviewEntries.map(entry => entry.moduleId),
      isUnlocked: true,
      isCompleted: false,
    };
    onStartLesson(reviewModule);
  };

  return (
    <div className="max-w-4xl mx-auto p-4 md:p-6 space-y-8" id="lessonstab_container">
      {/* Header Banner */}
      <div className="bg-[#A855F7] text-white border-2 border-[#9333EA] border-b-4 rounded-3xl p-6 md:p-8 flex flex-col md:flex-row justify-between items-start md:items-center gap-6" id="lessons_header_banner">
        <div className="space-y-1.5 max-w-lg">
          <span className="text-[10px] font-black uppercase tracking-widest bg-white/20 px-3 py-1 rounded-full text-white">
            Rhetorica Gym
          </span>
          <h2 className="text-2xl md:text-3xl font-black uppercase tracking-tight">The Practice Arena</h2>
          <p className="text-xs md:text-sm text-purple-50 font-semibold">
            Jump directly into targeted training sessions to polish specific speaking and logical refutation muscles. Earn bonus XP towards your daily achievements!
          </p>
        </div>
        <div className="bg-white/15 p-4 rounded-2xl border border-white/20 flex items-center gap-3 self-start md:self-auto">
          <div className="h-10 w-10 rounded-xl bg-amber-400 flex items-center justify-center">
            <Trophy className="text-amber-950 fill-amber-950" size={20} />
          </div>
          <div>
            <div className="text-[10px] font-black text-purple-100 uppercase tracking-widest">Practice Level</div>
            <div className="font-black text-white text-base">
              {selectedSkillLevel.toUpperCase()}
            </div>
          </div>
        </div>
      </div>

      {/* Grid of Mini Games / Drills */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6" id="practice_drills_grid">
        {practiceModules.map((drill) => {
          const Icon = drill.icon;
          const isUnlocked = true; // FORCE UNLOCK

          return (
            <motion.div
              key={drill.id}
              whileHover={isUnlocked ? { y: -3 } : {}}
              className={`bg-white rounded-3xl border-2 border-[#E5E7EB] border-b-4 p-6 flex flex-col justify-between relative overflow-hidden ${
                !isUnlocked ? 'opacity-70 bg-gray-50/50' : ''
              }`}
              id={`practice_card_${drill.id}`}
            >
              {/* Highlight background blob */}
              <div
                className="absolute -right-8 -top-8 h-20 w-20 rounded-full opacity-10"
                style={{ backgroundColor: drill.color }}
              />

              <div className="space-y-4">
                {/* Icon block */}
                <div
                  className="h-12 w-12 rounded-2xl flex items-center justify-center border-2 border-b-4"
                  style={{
                    backgroundColor: `${drill.color}15`,
                    borderColor: `${drill.color}30`,
                    color: drill.color
                  }}
                >
                  <Icon size={24} />
                </div>

                <div className="space-y-1">
                  <h3 className="font-black text-base md:text-lg uppercase tracking-wide text-[#1F2937] leading-snug">
                    {drill.title}
                  </h3>
                  <p className="text-xs text-gray-500 font-semibold leading-relaxed">
                    {drill.description}
                  </p>
                </div>
              </div>

              <div className="mt-6 pt-4 border-t-2 border-dashed border-[#E5E7EB] flex flex-col gap-3">
                {/* Specs */}
                <div className="flex justify-between items-center text-[10px] font-black uppercase tracking-wider text-[#A0A0A0]">
                  <span className="flex items-center gap-1 text-[#1F2937]">
                    ⏱️ {drill.timeEstimate}
                  </span>
                  <span className="flex items-center gap-1 text-[#A855F7]">
                    <Sparkles size={11} className="fill-[#A855F7]" /> {drill.xpReward}
                  </span>
                </div>

                {isUnlocked ? (
                  <button
                    id={`btn_drill_launch_${drill.id}`}
                    onClick={() => onStartLesson(drill.module)}
                    className="w-full py-3.5 bg-white hover:bg-[#A855F7] text-[#1F2937] hover:text-white rounded-2xl font-black text-xs uppercase tracking-widest flex items-center justify-center gap-1.5 transition-all cursor-pointer border-2 border-[#E5E7EB] border-b-4 hover:border-[#9333EA] active:translate-y-[2px] active:border-b-2"
                  >
                    Start Drill <Play size={10} className="fill-current" />
                  </button>
                ) : (
                  <div className="w-full py-3.5 bg-gray-100 text-gray-400 rounded-2xl font-black text-xs uppercase tracking-widest flex items-center justify-center gap-1.5 border-2 border-gray-200 cursor-not-allowed">
                    Locked
                  </div>
                )}
              </div>
            </motion.div>
          );
        })}

        {/* Spaced Review drill: resurfaces previously-missed questions */}
        <motion.div
          whileHover={dueReviewEntries.length > 0 ? { y: -3 } : {}}
          className={`bg-white rounded-3xl border-2 border-[#E5E7EB] border-b-4 p-6 flex flex-col justify-between relative overflow-hidden ${
            dueReviewEntries.length === 0 ? 'opacity-70 bg-gray-50/50' : ''
          }`}
          id="practice_card_spaced_review"
        >
          <div className="absolute -right-8 -top-8 h-20 w-20 rounded-full opacity-10" style={{ backgroundColor: '#0EA5E9' }} />

          <div className="space-y-4">
            <div
              className="h-12 w-12 rounded-2xl flex items-center justify-center border-2 border-b-4"
              style={{ backgroundColor: '#0EA5E915', borderColor: '#0EA5E930', color: '#0EA5E9' }}
            >
              <Brain size={24} />
            </div>

            <div className="space-y-1">
              <h3 className="font-black text-base md:text-lg uppercase tracking-wide text-[#1F2937] leading-snug flex items-center gap-2">
                Spaced Review
                {dueReviewEntries.length > 0 && (
                  <span className="bg-[#0EA5E9] text-white text-[10px] font-black px-2 py-0.5 rounded-full" id="spaced_review_due_badge">
                    {dueReviewEntries.length} due
                  </span>
                )}
              </h3>
              <p className="text-xs text-gray-500 font-semibold leading-relaxed">
                Revisit questions you previously got wrong, spaced out over time so they actually stick.
              </p>
            </div>
          </div>

          <div className="mt-6 pt-4 border-t-2 border-dashed border-[#E5E7EB] flex flex-col gap-3">
            <div className="flex justify-between items-center text-[10px] font-black uppercase tracking-wider text-[#A0A0A0]">
              <span className="flex items-center gap-1 text-[#1F2937]">⏱️ ~2 mins</span>
              <span className="flex items-center gap-1 text-[#0EA5E9]">
                <Sparkles size={11} className="fill-[#0EA5E9]" /> 25 XP
              </span>
            </div>

            {dueReviewEntries.length > 0 ? (
              <button
                id="btn_drill_launch_spaced_review"
                onClick={handleLaunchReview}
                className="w-full py-3.5 bg-white hover:bg-[#0EA5E9] text-[#1F2937] hover:text-white rounded-2xl font-black text-xs uppercase tracking-widest flex items-center justify-center gap-1.5 transition-all cursor-pointer border-2 border-[#E5E7EB] border-b-4 hover:border-[#0284C7] active:translate-y-[2px] active:border-b-2"
              >
                Start Review <Play size={10} className="fill-current" />
              </button>
            ) : (
              <div className="w-full py-3.5 bg-gray-100 text-gray-400 rounded-2xl font-black text-xs uppercase tracking-widest flex items-center justify-center gap-1.5 border-2 border-gray-200 cursor-not-allowed">
                All Caught Up!
              </div>
            )}
          </div>
        </motion.div>
      </div>

      {/* Bonus Oratorical Challenge block */}
      <div className="bg-[#1F2937] text-white border-2 border-[#111827] border-b-4 rounded-3xl p-6 md:p-8 flex flex-col md:flex-row gap-6 items-center justify-between overflow-hidden relative animate-pulse-subtle" id="bonus_challenge_card">
        {/* Floating background gradient */}
        <div className="absolute right-0 bottom-0 h-44 w-44 bg-gradient-to-tr from-[#F97316]/10 to-[#A855F7]/10 rounded-full blur-2xl" />

        <div className="space-y-2 relative">
          <span className="text-[10px] font-black bg-[#F97316] text-white px-2.5 py-0.5 rounded-full uppercase tracking-widest">
            Featured Case Challenge
          </span>
          <h3 className="text-xl font-black uppercase tracking-tight">{DAILY_CHALLENGE_DRILL.title}</h3>
          <p className="text-xs md:text-sm text-gray-300 font-semibold max-w-xl leading-relaxed">
            Claim: “Federal transit grants force cities to cut essential services.” Find the missing link, ask the setup question, and build a ballot-ready response.
          </p>
        </div>
        <button
          id="btn_live_challenge"
          onClick={() => onStartLesson(DAILY_CHALLENGE_DRILL)}
          className="px-6 py-4 bg-white text-[#1F2937] font-black uppercase tracking-widest rounded-2xl text-xs md:text-sm border-2 border-[#E5E7EB] border-b-4 hover:bg-gray-50 active:translate-y-[2px] active:border-b-2 transition-all cursor-pointer flex-shrink-0 flex items-center gap-1.5"
        >
          Begin Drill <Play size={10} className="fill-current" />
        </button>
      </div>
    </div>
  );
}
