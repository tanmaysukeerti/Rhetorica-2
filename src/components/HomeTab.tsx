import React, { useState } from 'react';
import { motion } from 'motion/react';
import { UserProfile, LessonModule, DebateFormat } from '../types';
import { DEBATE_FORMATS } from '../data/courses';
import { getCourseForFormatAndLevel, getCourseDescription } from '../data/dynamicCourses';
import { useDebate } from '../contexts/DebateContext';
import Mascot from './Mascot';
import { Play, Lock, Check, Award, Flame, Sparkles, BookOpen, Volume2 } from 'lucide-react';

interface HomeTabProps {
  user: UserProfile;
  onStartLesson: (module: LessonModule) => void;
  onUnlockModule: (moduleId: string) => void;
}

export default function HomeTab({ user, onStartLesson, onUnlockModule }: HomeTabProps) {
  const { selectedDebateTrack, selectedSkillLevel } = useDebate();
  const currentFormatDetails = DEBATE_FORMATS.find(f => f.id === selectedDebateTrack) || DEBATE_FORMATS[0];
  const currentCourse = getCourseForFormatAndLevel(selectedDebateTrack, selectedSkillLevel);
  const dynamicDescription = getCourseDescription(selectedDebateTrack, selectedSkillLevel);
  
  const [selectedModule, setSelectedModule] = useState<LessonModule | null>(null);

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
                    {isCompleted ? 'Completed' : isUnlocked ? 'Active' : 'Locked'}
                  </p>
                </div>
              </div>
            );
          })}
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
                  className="text-gray-400 hover:text-gray-600 font-bold text-sm bg-gray-50 h-7 w-7 rounded-full flex items-center justify-center border border-gray-100 cursor-pointer relative z-10"
                >
                  ✕
                </button>
              </div>

              <p className="text-xs md:text-sm text-gray-500 mt-2 leading-relaxed font-semibold">
                {selectedModule.description}
              </p>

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
