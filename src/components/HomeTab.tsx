import React, { useState } from 'react';
import { motion } from 'motion/react';
import { UserProfile, LessonModule, DebateFormat } from '../types';
import { DEBATE_FORMATS } from '../data/courses';
import { getCourseForFormatAndLevel, getCourseDescription } from '../data/dynamicCourses';
import { useDebate } from '../contexts/DebateContext';
import { hasCompletedBeginner } from '../lib/graduation';
import Mascot from './Mascot';
import { Play, Lock, Check, Award, Flame, Sparkles, BookOpen, Volume2, Swords, BookMarked, CheckCircle2, Mic, Zap } from 'lucide-react';
import { getTodaysWord, isDailyWordDoneToday, DAILY_WORD_XP, RHETORIC_PER_COMPLETION } from '../lib/dailyWord';
import { TOTAL_VOCAB_WORDS } from '../data/vocabulary';
import { MODULE_MASTERY_PERCENT, recommendModule, summarizeCourseMastery } from '../lib/mastery';

interface HomeTabProps {
  user: UserProfile;
  onStartLesson: (module: LessonModule) => void;
  onStartBossFight: () => void;
  onStartClutchRound: () => void;
  onStartDailyWord: () => void;
  onReplenishHearts: () => void;
}

const preloadClutchRound = () => {
  void import('../features/clutch/ClutchRoundScreen');
};

export default function HomeTab({ user, onStartLesson, onStartBossFight, onStartClutchRound, onStartDailyWord, onReplenishHearts }: HomeTabProps) {
  const { selectedDebateTrack, selectedSkillLevel } = useDebate();
  const currentFormatDetails = DEBATE_FORMATS.find(f => f.id === selectedDebateTrack) || DEBATE_FORMATS[0];
  const currentCourse = getCourseForFormatAndLevel(selectedDebateTrack, selectedSkillLevel);
  const dynamicDescription = getCourseDescription(selectedDebateTrack, selectedSkillLevel);
  
  const [selectedModule, setSelectedModule] = useState<LessonModule | null>(null);
  const [wordRevealed, setWordRevealed] = useState(false);

  const dailyWordDone = isDailyWordDoneToday(user.stats, new Date());
  const todaysWord = getTodaysWord(user.stats);
  const learnedCount = (user.stats.learnedWords ?? []).length;
  const mastery = user.stats.moduleMastery ?? {};
  const courseMastery = summarizeCourseMastery(currentCourse.modules, mastery);
  const recommendedModule = recommendModule(
    currentCourse.modules,
    user.stats.unlockedModules,
    user.stats.completedLessons,
    mastery,
  );

  React.useEffect(() => {
    if (selectedModule) {
      document.getElementById('module_detail_section')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [selectedModule]);

  // Dynamic mascot advice based on streak/level
  const getMotivationalQuote = () => {
    if (user.stats.streak === 0) {
      return "Start your first debate module today to launch your daily streak! Consistency makes champions.";
    }
    if (user.stats.streak > 0 && user.stats.streak < 5) {
      return `Awesome ${user.stats.streak}-day streak! Felix is proud. Let's crush another lesson today!`;
    }
    return `Incredible! A ${user.stats.streak}-day streak! You are becoming unstoppable. Let's maintain this momentum!`;
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 max-w-6xl mx-auto p-4 md:p-6" id="hometab_container">
      {/* LEFT COLUMN: Main Learning Path Tree (takes 8 cols) */}
      <div className="lg:col-span-8 flex flex-col items-center" id="learning_path_column">
        {/* Course Banner */}
        <div className="w-full bg-white rounded-3xl border-2 border-[#E5E7EB] border-b-4 p-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8" id="course_banner">
          <div className="space-y-1">
            <span className="text-[10px] font-black uppercase tracking-widest text-[#F97316]">Active Specialization</span>
            <h2 className="text-2xl font-black text-[#1F2937] flex items-center gap-2">
              <span className="text-[#A855F7]">{currentFormatDetails.name}</span> Course
            </h2>
            <p className="text-xs text-gray-500 font-semibold max-w-md">
              {dynamicDescription}
            </p>
          </div>
          <div className="bg-[#F3E8FF] text-[#A855F7] border-2 border-[#D8B4FE] px-4 py-2 rounded-2xl font-black text-xs uppercase tracking-wide flex items-center gap-1.5 self-start md:self-auto">
            <BookOpen size={14} />
            LEVEL: {selectedSkillLevel.toUpperCase()}
          </div>
        </div>

        {/* Vertical Skill Tree Path */}
        <div className="relative flex flex-col items-center py-6 w-full max-w-md" id="skill_tree_path">
          {/* Vertical connecting line */}
          <div className="absolute top-12 bottom-12 w-2.5 bg-[#E5E7EB] rounded-full -z-10" />

          {currentCourse.modules.map((mod, index) => {
            const isUnlocked = user.stats.unlockedModules.includes(mod.id) || index === 0;
            const isCompleted = user.stats.completedLessons.includes(mod.id);
            const isSelected = selectedModule?.id === mod.id;
            const bestAccuracy = mastery[mod.id]?.bestAccuracy;
            const isMastered = (bestAccuracy ?? 0) >= MODULE_MASTERY_PERCENT;

            // Offset alignment for a wavy Duolingo layout
            const alignmentClass = index % 3 === 0 
              ? 'translate-x-0' 
              : index % 3 === 1 
                ? 'translate-x-6 md:translate-x-12' 
                : '-translate-x-6 md:-translate-x-12';

            return (
              <div
                key={mod.id}
                className={`flex flex-col items-center my-8 transition-transform duration-300 relative ${alignmentClass}`}
                id={`module_wrapper_${mod.id}`}
              >
                {/* Module node button */}
                <div className="relative">
                  {/* Pulse Ring for active, incomplete module */}
                  {isUnlocked && !isCompleted && (
                    <span className="absolute -inset-3 rounded-full bg-[#A855F7]/15 animate-ping pointer-events-none" />
                  )}

                  <button
                    id={`module_node_${mod.id}`}
                    aria-label={`${isUnlocked ? 'Open' : 'Locked'} Module ${index + 1}: ${mod.title}`}
                    disabled={!isUnlocked}
                    onClick={() => {
                      if (isUnlocked) {
                        setSelectedModule(mod);
                      }
                    }}
                    className={`h-20 w-20 rounded-full flex items-center justify-center font-black border-4 text-white transition-all transform hover:translate-y-[-2px] active:translate-y-[4px] cursor-pointer relative z-10 ${
                      isCompleted
                        ? 'bg-[#22C55E] border-[#E5E7EB] shadow-3d-green hover:shadow-[0_2px_0_0_#16A34A] active:shadow-none'
                        : isUnlocked
                          ? 'bg-[#A855F7] border-[#D8B4FE] shadow-3d-purple hover:shadow-[0_2px_0_0_#9333EA] active:shadow-none'
                          : 'bg-gray-200 border-gray-300 text-gray-400 cursor-not-allowed'
                    }`}
                  >
                    {isCompleted ? (
                      <Check size={32} className="stroke-[3]" />
                    ) : isUnlocked ? (
                      <Play size={28} className="ml-1 fill-white" />
                    ) : (
                      <Lock size={26} />
                    )}
                  </button>

                  {bestAccuracy !== undefined && (
                    <span className={`absolute -right-4 -top-2 z-20 min-w-10 rounded-full border-2 border-white px-2 py-1 text-center text-[9px] font-black shadow-sm ${
                      isMastered ? 'bg-[#1F2937] text-white' : 'bg-orange-100 text-orange-700'
                    }`} aria-label={`Best accuracy ${bestAccuracy}%`}>
                      {bestAccuracy}%
                    </span>
                  )}

                  {/* Level text bubble badge */}
                  <div className="absolute -bottom-6 left-1/2 transform -translate-x-1/2 whitespace-nowrap bg-white border-2 border-[#E5E7EB] text-[9px] font-black uppercase tracking-wider px-3 py-1 rounded-full text-gray-500">
                    Module {index + 1}
                  </div>
                </div>

                {/* Left/Right Floating Module title */}
                <div className="mt-8 text-center max-w-[150px]">
                  <h4 className="font-black text-[#1F2937] text-xs uppercase tracking-wide leading-tight">
                    {mod.title}
                  </h4>
                  <p className="text-[9px] font-black text-gray-400 mt-1 uppercase tracking-widest">
                    {isMastered
                      ? 'Mastered'
                      : isCompleted
                        ? `Passed${bestAccuracy !== undefined ? ` · ${bestAccuracy}%` : ''}`
                        : bestAccuracy !== undefined
                          ? `Needs work · ${bestAccuracy}%`
                          : isUnlocked ? 'Active' : 'Locked'}
                  </p>
                </div>
              </div>
            );
          })}

          {/* Boss node: appears after all seven Policy Beginner modules are complete. */}
          {selectedDebateTrack === 'policy' && selectedSkillLevel === 'beginner' && (() => {
            const bossUnlocked = hasCompletedBeginner(user.stats);
            return (
              <div className="flex flex-col items-center my-8 relative" id="boss_node_wrapper">
                <div className="relative">
                  {bossUnlocked && (
                    <span className="absolute -inset-3 rounded-full bg-[#F97316]/25 animate-ping pointer-events-none" />
                  )}
                  <button
                    id="btn_boss_node"
                    aria-label={bossUnlocked ? 'Start The Graduation Gauntlet boss fight' : 'The Graduation Gauntlet is locked'}
                    onClick={() => bossUnlocked && onStartBossFight()}
                    disabled={!bossUnlocked}
                    className={`h-24 w-24 rounded-full flex items-center justify-center font-black border-4 text-white transition-all transform relative z-10 ${
                      bossUnlocked
                        ? 'bg-[#F97316] border-[#FDBA74] shadow-[0_5px_0_0_#EA580C] hover:translate-y-[-2px] active:translate-y-[5px] active:shadow-none cursor-pointer'
                        : 'bg-gray-200 border-gray-300 text-gray-400 cursor-not-allowed'
                    }`}
                  >
                    {bossUnlocked ? <Swords size={34} /> : <Lock size={28} />}
                  </button>
                  <div className="absolute -bottom-6 left-1/2 transform -translate-x-1/2 whitespace-nowrap bg-[#1F2937] text-white text-[9px] font-black uppercase tracking-wider px-3 py-1 rounded-full">
                    Boss Fight
                  </div>
                </div>
                <div className="mt-8 text-center max-w-[170px]">
                  <h4 className="font-black text-[#1F2937] text-xs uppercase tracking-wide leading-tight">The Graduation Gauntlet</h4>
                  <p className="text-[9px] font-black text-gray-400 mt-1 uppercase tracking-widest">
                    {bossUnlocked ? 'Defeat Argus to graduate!' : 'Complete every module to unlock'}
                  </p>
                </div>
              </div>
            );
          })()}
        </div>

        {/* Selected Module Detail Panel (Drawn as beautiful overlay/dock card) */}
        <div className="w-full mt-6" id="module_detail_section">
          {selectedModule ? (
            <motion.div
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white rounded-3xl border-2 border-[#E5E7EB] border-b-4 p-6 relative overflow-hidden ring-4 ring-[#A855F7]/10"
              id="module_detail_card"
            >
              {/* Highlight Background Flare */}
              <div className="absolute -right-12 -bottom-12 h-36 w-36 bg-[#A855F7]/5 rounded-full" />

              <div className="flex justify-between items-start" id="module_detail_header">
                <div>
                  <span className="text-[10px] font-black uppercase tracking-widest text-[#A855F7]">
                    Selected Module
                  </span>
                  <h3 className="text-xl font-black text-[#1F2937] mt-0.5">
                    {selectedModule.title}
                  </h3>
                </div>
                <button
                  id="btn_close_module_detail"
                  onClick={() => setSelectedModule(null)}
                  aria-label="Close module details"
                  className="text-gray-400 hover:text-gray-600 font-bold text-sm bg-gray-50 h-7 w-7 rounded-full flex items-center justify-center border border-gray-100 cursor-pointer relative z-10"
                >
                  ✕
                </button>
              </div>

              <p className="text-xs md:text-sm text-gray-500 mt-2 leading-relaxed font-semibold">
                {selectedModule.description}
              </p>

              {selectedModule.learningObjectives && selectedModule.learningObjectives.length > 0 && (
                <div className="mt-5 overflow-hidden rounded-2xl border-2 border-[#E5E7EB] bg-[#FBFAFF]" id="module_learning_brief">
                  <div className="flex items-center justify-between border-b-2 border-[#E5E7EB] bg-white px-4 py-3">
                    <div>
                      <span className="block text-[9px] font-black uppercase tracking-[0.2em] text-[#A855F7]">Skill brief</span>
                      <span className="text-xs font-extrabold text-[#1F2937]">After this module, you can:</span>
                    </div>
                    {selectedModule.estimatedMinutes && (
                      <span className="rounded-full bg-[#1F2937] px-3 py-1 text-[9px] font-black uppercase tracking-wider text-white">
                        ~{selectedModule.estimatedMinutes} min
                      </span>
                    )}
                  </div>
                  <ul className="divide-y divide-[#E5E7EB] px-4" aria-label="Learning objectives">
                    {selectedModule.learningObjectives.map((objective) => (
                      <li key={objective} className="flex items-start gap-2.5 py-3 text-xs font-semibold leading-relaxed text-gray-600">
                        <CheckCircle2 size={15} className="mt-0.5 flex-shrink-0 text-[#22C55E]" aria-hidden="true" />
                        <span>{objective}</span>
                      </li>
                    ))}
                  </ul>
                  {selectedModule.assessment && (
                    <div className="border-t-2 border-[#E5E7EB] bg-orange-50 px-4 py-3 text-xs font-semibold leading-relaxed text-orange-900">
                      <span className="mr-1 font-black uppercase tracking-wide text-[#F97316]">Exit drill:</span>
                      {selectedModule.assessment}
                    </div>
                  )}
                </div>
              )}

              {/* Targets / Exercises summary */}
              <div className="mt-4 flex flex-wrap items-center gap-4 text-xs font-bold text-gray-500" id="module_detail_indicators">
                <span className="flex items-center gap-1">
                  <Sparkles size={14} className="text-[#22C55E]" />
                  Reward: <strong className="text-[#22C55E]">{selectedModule.xpReward} XP</strong>
                </span>
                <span className="flex items-center gap-1">
                  <BookOpen size={14} className="text-[#A855F7]" />
                  Exercises: <strong className="text-[#1F2937]">{selectedModule.questions.length} tasks</strong>
                </span>
              </div>

              <div className="mt-5 rounded-2xl border border-gray-100 bg-gray-50 p-4" id="module_mastery_meter">
                <div className="flex items-center justify-between gap-3 text-[10px] font-black uppercase tracking-widest">
                  <span className="text-gray-500">Argument strength</span>
                  <span className={(mastery[selectedModule.id]?.bestAccuracy ?? 0) >= MODULE_MASTERY_PERCENT ? 'text-emerald-600' : 'text-[#A855F7]'}>
                    {mastery[selectedModule.id]?.bestAccuracy === undefined
                      ? 'Not attempted'
                      : `${mastery[selectedModule.id].bestAccuracy}% best`}
                  </span>
                </div>
                <div className="relative mt-2 h-3 overflow-hidden rounded-full border border-gray-200 bg-white">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#F97316] via-[#A855F7] to-[#22C55E] transition-[width] duration-500"
                    style={{ width: `${mastery[selectedModule.id]?.bestAccuracy ?? 0}%` }}
                  />
                  <span className="absolute inset-y-0 w-0.5 bg-[#1F2937]" style={{ left: `${MODULE_MASTERY_PERCENT}%` }} />
                </div>
                <p className="mt-2 text-[10px] font-semibold text-gray-500">Pass at 70%. Reach {MODULE_MASTERY_PERCENT}% to master this case.</p>
              </div>

              <div className="mt-6 flex flex-col sm:flex-row gap-3" id="module_detail_action_bar">
                <button
                  id="btn_start_lesson"
                  onClick={() => onStartLesson(selectedModule)}
                  className="flex-1 py-4 bg-[#A855F7] text-white font-black text-sm md:text-base uppercase tracking-widest rounded-2xl shadow-[0_4px_0_0_#9333EA] hover:translate-y-[2px] hover:shadow-[0_2px_0_0_#9333EA] active:translate-y-[4px] active:shadow-none transition-all cursor-pointer relative z-10 flex items-center justify-center gap-2"
                >
                  Start Lesson Session <Play size={14} className="fill-white" />
                </button>
                <button
                  id="btn_dismiss_module"
                  onClick={() => setSelectedModule(null)}
                  className="px-6 py-4 bg-white hover:bg-gray-50 border-2 border-[#E5E7EB] border-b-4 text-gray-500 font-black text-xs uppercase tracking-wider rounded-2xl transition-colors cursor-pointer relative z-10"
                >
                  Close
                </button>
              </div>
              {user.stats.hearts < 5 && (
                <div className="mt-4 flex flex-col sm:flex-row items-center justify-between gap-3 rounded-2xl border border-rose-100 bg-rose-50 px-4 py-3">
                  <p className="text-xs font-bold text-rose-700">
                    You have {user.stats.hearts} {user.stats.hearts === 1 ? 'life' : 'lives'} for the next lesson.
                  </p>
                  <button
                    type="button"
                    onClick={onReplenishHearts}
                    disabled={user.stats.xp < 50}
                    className="rounded-xl bg-white border border-rose-200 px-4 py-2 text-[10px] font-black uppercase tracking-wider text-rose-600 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                  >
                    Refill for 50 XP
                  </button>
                </div>
              )}
            </motion.div>
          ) : (
            <div className="bg-white rounded-3xl border-2 border-[#E5E7EB] border-dashed p-8 text-center text-gray-500 font-bold text-xs md:text-sm shadow-sm" id="module_detail_placeholder">
              💡 Tip: Click on any unlocked colored node in your path above to expand lesson guidelines and start earning XP!
            </div>
          )}
        </div>
      </div>

      {/* RIGHT COLUMN: Streak, Daily goals, Mascot motivation (takes 4 cols) */}
      <div className="lg:col-span-4 space-y-6" id="dashboard_side_column">
        {/* The debate-specific dashboard signature: a live strength brief. */}
        <div className="relative overflow-hidden rounded-3xl bg-[#1F2937] p-6 text-white shadow-[0_5px_0_0_#111827]" id="case_strength_card">
          <div className="absolute -right-8 -top-10 h-28 w-28 rounded-full border-[18px] border-white/5" />
          <div className="relative space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <span className="text-[9px] font-black uppercase tracking-[0.22em] text-orange-300">Case brief</span>
                <h3 className="mt-1 text-lg font-black uppercase tracking-wide">Argument strength</h3>
              </div>
              <div className="text-right">
                <div className="text-3xl font-black text-white">{courseMastery.overallAccuracy}%</div>
                <div className="text-[9px] font-bold uppercase tracking-widest text-gray-400">Across track</div>
              </div>
            </div>
            <div className="h-3 overflow-hidden rounded-full bg-white/10 ring-1 ring-white/10">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#F97316] to-[#A855F7] transition-[width] duration-500"
                style={{ width: `${courseMastery.overallAccuracy}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-gray-300">
              <span>{courseMastery.masteredCount} / {currentCourse.modules.length} mastered</span>
              <span>{MODULE_MASTERY_PERCENT}% target</span>
            </div>
            {recommendedModule ? (
              <button
                type="button"
                onClick={() => setSelectedModule(recommendedModule)}
                className="w-full rounded-2xl border border-orange-300/30 bg-orange-400/10 px-4 py-3 text-left transition-colors hover:bg-orange-400/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-300 cursor-pointer"
              >
                <span className="block text-[9px] font-black uppercase tracking-widest text-orange-300">Strengthen next</span>
                <span className="mt-1 block text-xs font-extrabold text-white">{recommendedModule.title} →</span>
              </button>
            ) : (
              <p className="rounded-2xl border border-emerald-300/20 bg-emerald-400/10 px-4 py-3 text-xs font-bold text-emerald-200">
                Every unlocked module is mastered. Your case is tournament-ready.
              </p>
            )}
          </div>
        </div>

        <div
          className="relative overflow-hidden border border-[#75dedb]/25 bg-[#142630] p-6 text-[#f0eedf]"
          id="clutch_round_card"
        >
          <div className="absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-cyan-300 to-transparent" aria-hidden="true" />
          <div className="relative">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="inline-flex items-center gap-1.5 border border-red-300/20 bg-red-500/15 px-2.5 py-1 text-[8px] font-black uppercase tracking-[0.2em] text-red-200">
                  <Zap size={11} /> Practice clash
                </span>
                <h3 className="mt-3 text-xl font-black uppercase tracking-tight">Clutch Round</h3>
                <p className="mt-1 text-[11px] font-semibold leading-relaxed text-slate-300">
                  The Transit Promise. Challenge the Chancellor across Cross-X, evidence, and impact weighing.
                </p>
              </div>
              <div className="grid h-11 w-11 flex-none place-items-center border border-[#75dedb]/30 text-[#75dedb]">
                <Swords size={21} />
              </div>
            </div>

            <div className="my-5 flex items-center" aria-label="Living Flow preview">
              {['C', 'W', 'E', 'I'].map((node, index) => (
                <React.Fragment key={node}>
                  <span className={`grid h-8 w-8 flex-none place-items-center border font-mono text-[9px] font-black ${index === 1 ? 'border-orange-400 bg-orange-400/15 text-orange-200' : 'border-cyan-200/30 bg-[#142630] text-cyan-100'}`}>
                    {node}
                  </span>
                  {index < 3 && <span className="h-px flex-1 bg-cyan-200/40" />}
                </React.Fragment>
              ))}
            </div>

            <button
              type="button"
              onClick={onStartClutchRound}
              onPointerEnter={preloadClutchRound}
              onFocus={preloadClutchRound}
              className="flex w-full items-center justify-center gap-2 bg-[#ff9953] px-4 py-3.5 text-xs font-black uppercase tracking-[0.14em] text-[#142630] transition-transform hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 cursor-pointer"
            >
              Enter the Arena <Play size={14} />
            </button>
            <p className="mt-3 text-center font-mono text-[8px] font-bold uppercase tracking-[0.18em] text-slate-400">3 exchanges · Unlimited retries</p>
          </div>
        </div>

        {/* Mascot Speech Bubble Card */}
        <div className="bg-white rounded-3xl border-2 border-[#E5E7EB] border-b-4 p-6 flex flex-col items-center text-center" id="side_mascot_card">
          <Mascot
            expression={selectedModule ? 'thinking' : 'happy'}
            outfit={user.stats.foxOutfit || 'classic'}
            size={130}
            speechBubble={getMotivationalQuote()}
          />
          <h4 className="font-extrabold text-sm text-[#1F2937] mt-3 uppercase tracking-wide">Felix the Fox</h4>
          <span className="text-[9px] font-black text-gray-400 uppercase tracking-widest mt-0.5">Rhetorica AI Coach</span>
        </div>

        {/* Word of the Day: learn -> quiz -> done, mixing in words learned earlier */}
        <div className="bg-white rounded-3xl border-2 border-[#E5E7EB] border-b-4 p-6 space-y-4" id="daily_word_card">
          <div className="flex items-center justify-between">
            <h3 className="font-black text-[#1F2937] text-base uppercase tracking-wider flex items-center gap-2">
              <BookMarked className="text-[#A855F7]" size={18} />
              Daily Word
            </h3>
            <span
              className="flex items-center gap-1 text-[10px] font-black uppercase tracking-widest text-[#F97316] bg-orange-50 border border-orange-100 px-2 py-0.5 rounded-full"
              id="rhetoric_score_badge"
            >
              <Mic size={11} />
              {user.stats.rhetoric ?? 0}
            </span>
          </div>

          {dailyWordDone ? (
            <div className="space-y-3" id="daily_word_done_state">
              <div className="flex items-center gap-2 text-[#22C55E]">
                <CheckCircle2 size={20} />
                <span className="font-extrabold text-sm">Done for today!</span>
              </div>
              <p className="text-[11px] text-gray-500 font-semibold leading-relaxed">
                Come back tomorrow for a new word and a quick review of the ones you’ve learned.
              </p>
              <div className="space-y-1">
                <div className="flex justify-between text-xs font-bold text-gray-500">
                  <span>Words Learned</span>
                  <span className="text-[#1F2937]">{learnedCount} / {TOTAL_VOCAB_WORDS}</span>
                </div>
                <div className="h-3 w-full bg-gray-100 rounded-full overflow-hidden border border-gray-200">
                  <div
                    className="h-full bg-[#A855F7] rounded-full transition-all duration-500"
                    style={{ width: `${Math.min((learnedCount / TOTAL_VOCAB_WORDS) * 100, 100)}%` }}
                  />
                </div>
              </div>
            </div>
          ) : !wordRevealed && todaysWord ? (
            <div className="space-y-3" id="daily_word_learn_state">
              <div className="bg-purple-50 border-2 border-dashed border-[#D8B4FE] rounded-2xl p-5 text-center">
                <Sparkles className="text-[#A855F7] mx-auto mb-2" size={24} />
                <div className="font-black text-[#9333EA] text-sm uppercase tracking-wide">
                  Word #{learnedCount + 1} awaits
                </div>
                <p className="text-[10px] text-gray-500 font-bold mt-1 uppercase tracking-widest">
                  {learnedCount} of {TOTAL_VOCAB_WORDS} mastered
                </p>
              </div>
              <button
                onClick={() => setWordRevealed(true)}
                id="btn_reveal_daily_word"
                className="w-full py-3.5 bg-[#A855F7] hover:bg-[#9333EA] text-white font-black text-xs uppercase tracking-widest rounded-2xl shadow-[0_4px_0_0_#9333EA] active:translate-y-[3px] active:shadow-none transition-all cursor-pointer"
              >
                Reveal Today's Word
              </button>
            </div>
          ) : (
            <div className="space-y-3" id="daily_word_reveal_state">
              {todaysWord ? (
                <>
                  <div>
                    <div className="text-2xl font-black text-[#A855F7] uppercase tracking-tight">{todaysWord.term}</div>
                    <p className="text-xs text-gray-500 font-semibold leading-relaxed mt-1">{todaysWord.definition}</p>
                  </div>
                  <div className="bg-gray-50 border border-gray-100 rounded-2xl p-3">
                    <p className="text-[11px] text-gray-600 font-medium italic leading-relaxed">{todaysWord.example}</p>
                  </div>
                </>
              ) : (
                <div>
                  <div className="text-lg font-black text-[#A855F7] uppercase tracking-tight">Vocab Review</div>
                  <p className="text-xs text-gray-500 font-semibold leading-relaxed mt-1">
                    You’ve mastered all {TOTAL_VOCAB_WORDS} words. Try a review round to keep them fresh.
                  </p>
                </div>
              )}
              <div className="flex items-center justify-center gap-4 text-[10px] font-black uppercase tracking-widest">
                <span className="flex items-center gap-1 text-[#A855F7]">
                  <Sparkles size={12} /> +{DAILY_WORD_XP} XP
                </span>
                <span className="flex items-center gap-1 text-[#F97316]">
                  <Mic size={12} /> +{RHETORIC_PER_COMPLETION} Rhetoric
                </span>
              </div>
              <button
                onClick={onStartDailyWord}
                id="btn_start_daily_word_quiz"
                className="w-full py-3.5 bg-[#A855F7] hover:bg-[#9333EA] text-white font-black text-xs uppercase tracking-widest rounded-2xl shadow-[0_4px_0_0_#9333EA] active:translate-y-[3px] active:shadow-none transition-all cursor-pointer flex items-center justify-center gap-2"
              >
                <Play size={14} className="fill-white" />
                Take the Quiz
              </button>
              <p className="text-[10px] text-gray-400 font-bold text-center uppercase tracking-widest">
                {learnedCount > 0 ? 'Mixed with words you already learned' : 'Prove you know where it belongs'}
              </p>
            </div>
          )}
        </div>

        {/* Daily Challenges Goal panel */}
        <div className="bg-white rounded-3xl border-2 border-[#E5E7EB] border-b-4 p-6 space-y-4" id="daily_goals_card">
          <h3 className="font-black text-[#1F2937] text-base uppercase tracking-wider flex items-center gap-2">
            <Award className="text-[#F97316]" size={18} />
            Daily Goals
          </h3>
          
          <div className="space-y-3.5" id="goals_list">
            {/* Goal 1 */}
            <div className="space-y-1">
              <div className="flex justify-between text-xs font-bold text-gray-500">
                <span>Daily XP Target</span>
                <span className="text-[#1F2937]">{user.stats.xp} / 100 XP</span>
              </div>
              <div className="h-3 w-full bg-gray-100 rounded-full overflow-hidden border border-gray-200">
                <div
                  className="h-full bg-[#22C55E] rounded-full transition-all duration-500"
                  style={{ width: `${Math.min((user.stats.xp / 100) * 100, 100)}%` }}
                />
              </div>
            </div>

            {/* Goal 2 */}
            <div className="space-y-1">
              <div className="flex justify-between text-xs font-bold text-gray-500">
                <span>Lessons Completed</span>
                <span className="text-[#1F2937]">
                  {user.stats.completedLessons.length} / 3 Finished
                </span>
              </div>
              <div className="h-3 w-full bg-gray-100 rounded-full overflow-hidden border border-gray-200">
                <div
                  className="h-full bg-[#A855F7] rounded-full transition-all duration-500"
                  style={{ width: `${Math.min((user.stats.completedLessons.length / 3) * 100, 100)}%` }}
                />
              </div>
            </div>

            {/* Goal 3 */}
            <div className="space-y-1">
              <div className="flex justify-between text-xs font-bold text-gray-500">
                <span>Streak Active</span>
                <span className="text-[#1F2937]">{user.stats.streak} / 7 Days</span>
              </div>
              <div className="h-3 w-full bg-gray-100 rounded-full overflow-hidden border border-gray-200">
                <div
                  className="h-full bg-[#F97316] rounded-full transition-all duration-500"
                  style={{ width: `${Math.min((user.stats.streak / 7) * 100, 100)}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Level Quick Actions/Trivia */}
        <div className="bg-[#1F2937] text-white rounded-3xl p-6 shadow-[0_4px_0_0_#111827] space-y-3 relative overflow-hidden" id="quick_trivia_panel">
          <div className="absolute -right-8 -top-8 h-24 w-24 bg-white/5 rounded-full" />
          <span className="text-[9px] font-extrabold bg-[#F97316] text-white px-2.5 py-0.5 rounded-full uppercase tracking-widest">
            Quick Orator Fact
          </span>
          <h4 className="font-black text-sm mt-1 uppercase tracking-wide text-white">Socratic Paradox</h4>
          <p className="text-[11px] text-gray-300 leading-relaxed font-medium">
            "I know that I know nothing." In high-level Lincoln-Douglas and Policy debates, admitting limits in evidence is often a powerful strategic pivot called "epistemic modesty." Use it to turn heavy claims!
          </p>
        </div>
      </div>
    </div>
  );
}
