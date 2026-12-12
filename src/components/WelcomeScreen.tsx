import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { UserProfile, DebateFormat, SkillLevel } from '../types';
import { PLACEMENT_QUESTIONS, scoreToLevel } from '../data/placementQuiz';
import Mascot from './Mascot';

interface WelcomeScreenProps {
  user: UserProfile;
  onSetupComplete: (format: DebateFormat, level: SkillLevel) => void;
}

type Step = 'format' | 'method' | 'quiz' | 'result' | 'manual';

export default function WelcomeScreen({ user, onSetupComplete }: WelcomeScreenProps) {
  const [selectedFormat, setSelectedFormat] = useState<DebateFormat | null>(null);
  const [step, setStep] = useState<Step>('format');
  const [quizIndex, setQuizIndex] = useState(0);
  const [quizScore, setQuizScore] = useState(0);
  const [recommendedLevel, setRecommendedLevel] = useState<SkillLevel>('beginner');

  const formatsList = [
    { id: 'policy' as DebateFormat, name: 'Policy Debate', desc: 'Technical, fast-paced, evidence-heavy research battle' },
    { id: 'public_forum' as DebateFormat, name: 'Public Forum', desc: 'Logic, everyday persuasion, and current affairs' },
    { id: 'lincoln_douglas' as DebateFormat, name: 'Lincoln-Douglas', desc: 'Philosophical values, ethics, and deep theory' },
    { id: 'british_parliamentary' as DebateFormat, name: 'British Parliamentary', desc: 'Rapid-fire university style with four benches' },
    { id: 'world_schools' as DebateFormat, name: 'World Schools', desc: 'International eloquence, global strategy, and logic' }
  ];

  const levelsList = [
    { id: 'beginner' as SkillLevel, name: 'Beginner', desc: 'Learn the CX round, build a case, flow, research, refute, and close a mini-round' },
    { id: 'intermediate' as SkillLevel, name: 'Intermediate', desc: 'Master speech strategy, DAs, counterplans, topicality, evidence comparison, and rebuttal collapse' },
    { id: 'advanced' as SkillLevel, name: 'Advanced', desc: 'Explore advanced theory, kritik strategy, research systems, and open-division adaptation' }
  ];
  const levelInfo = (id: SkillLevel) => levelsList.find(l => l.id === id)!;

  const handleFormatSelect = (formatId: DebateFormat) => {
    setSelectedFormat(formatId);
    setStep('method');
  };

  const startQuiz = () => {
    setQuizIndex(0);
    setQuizScore(0);
    setStep('quiz');
  };

  const handleQuizAnswer = (option: string) => {
    const question = PLACEMENT_QUESTIONS[quizIndex];
    const nextScore = quizScore + (option === question.correctAnswer ? 1 : 0);
    setQuizScore(nextScore);

    if (quizIndex + 1 >= PLACEMENT_QUESTIONS.length) {
      setRecommendedLevel(scoreToLevel(nextScore));
      setStep('result');
    } else {
      setQuizIndex(quizIndex + 1);
    }
  };

  const handleLevelSelect = (levelId: SkillLevel) => {
    if (selectedFormat) onSetupComplete(selectedFormat, levelId);
  };

  const currentQuizQuestion = PLACEMENT_QUESTIONS[quizIndex];
  const availableRecommendedLevel: SkillLevel = recommendedLevel === 'advanced' ? 'intermediate' : recommendedLevel;
  const recInfo = levelInfo(availableRecommendedLevel);

  const mascotExpression = step === 'result' ? 'happy' : step === 'quiz' ? 'thinking' : 'happy';

  return (
    <div className="min-h-screen bg-[#F9FAFB] flex flex-col items-center justify-center p-6 md:p-12 font-sans" id="welcome_container">
      <div className="max-w-xl w-full flex flex-col items-center space-y-8 md:space-y-10" id="onboarding_content">

        <img src="/logo-horizontal.png" alt="Rhetorica" className="w-full max-w-xs md:max-w-sm object-contain" id="onboarding_app_name" />

        <div className="flex justify-center" id="onboarding_mascot">
          <Mascot expression={mascotExpression} outfit="classic" size={130} />
        </div>

        <AnimatePresence mode="wait">
          {/* ===== STEP: FORMAT ===== */}
          {step === 'format' && (
            <motion.div
              key="step_format"
              initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -15 }} transition={{ duration: 0.25 }}
              className="w-full flex flex-col items-center space-y-6" id="q1_container"
            >
              <h2 className="text-2xl md:text-3xl font-black text-[#1F2937] text-center tracking-tight leading-tight">
                what type of debate do you want to learn?
              </h2>

              <div className="grid grid-cols-1 gap-3.5 w-full" id="q1_options">
                {formatsList.map((format) => {
                  const isAvailable = format.id === 'policy';
                  return (
                    <button
                      key={format.id}
                      type="button"
                      id={`btn_format_${format.id}`}
                      disabled={!isAvailable}
                      onClick={() => isAvailable && handleFormatSelect(format.id)}
                      className={`relative w-full text-left p-5 rounded-2xl border-2 border-b-4 border-[#E5E7EB] bg-white transition-all overflow-hidden flex flex-col ${
                        isAvailable
                          ? 'hover:border-[#A855F7] hover:bg-[#F3E8FF]/10 transform hover:-translate-y-0.5 active:translate-y-1 shadow-sm hover:shadow-md cursor-pointer'
                          : 'cursor-not-allowed opacity-80'
                      }`}
                    >
                      {!isAvailable && (
                        <div className="absolute inset-0 bg-gray-100/60 backdrop-blur-[1px] flex items-center justify-end pr-5 z-10">
                          <span className="bg-gray-800 text-white text-[10px] font-black px-3 py-1.5 rounded-full uppercase tracking-widest shadow-sm">Coming Soon</span>
                        </div>
                      )}
                      <span className={`text-[9px] font-black uppercase tracking-widest ${isAvailable ? 'text-[#F97316]' : 'text-gray-400'} mb-1 relative z-0`}>
                        Debate Track
                      </span>
                      <h3 className={`font-black text-base ${isAvailable ? 'text-[#1F2937]' : 'text-gray-500'} uppercase tracking-wide relative z-0`}>
                        {format.name}
                      </h3>
                      <p className="text-xs text-gray-500 font-semibold mt-1 leading-relaxed relative z-0">
                        {format.desc}
                      </p>
                    </button>
                  );
                })}
              </div>
            </motion.div>
          )}

          {/* ===== STEP: METHOD CHOICE ===== */}
          {step === 'method' && (
            <motion.div
              key="step_method"
              initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -15 }} transition={{ duration: 0.25 }}
              className="w-full flex flex-col items-center space-y-6" id="method_container"
            >
              <h2 className="text-2xl md:text-3xl font-black text-[#1F2937] text-center tracking-tight leading-tight">
                how should we set your level?
              </h2>

              <div className="grid grid-cols-1 gap-3.5 w-full" id="method_options">
                <button
                  id="btn_method_quiz"
                  onClick={startQuiz}
                  className="w-full text-left p-5 rounded-2xl border-2 border-b-4 border-[#A855F7] bg-[#F3E8FF]/30 hover:bg-[#F3E8FF]/60 transition-all transform hover:-translate-y-0.5 active:translate-y-1 shadow-sm hover:shadow-md cursor-pointer flex flex-col"
                >
                  <span className="text-[9px] font-black uppercase tracking-widest text-[#A855F7] mb-1">Recommended</span>
                  <h3 className="font-black text-base text-[#1F2937] uppercase tracking-wide">Take a Quick Placement Quiz</h3>
                  <p className="text-xs text-gray-500 font-semibold mt-1 leading-relaxed">
                    8 Policy scenarios (about 2 minutes). Felix will place you by applied round skill, not trivia.
                  </p>
                </button>

                <button
                  id="btn_method_manual"
                  onClick={() => setStep('manual')}
                  className="w-full text-left p-5 rounded-2xl border-2 border-b-4 border-[#E5E7EB] bg-white hover:border-[#F97316] hover:bg-orange-50/10 transition-all transform hover:-translate-y-0.5 active:translate-y-1 shadow-sm hover:shadow-md cursor-pointer flex flex-col"
                >
                  <span className="text-[9px] font-black uppercase tracking-widest text-[#F97316] mb-1">Skip the quiz</span>
                  <h3 className="font-black text-base text-[#1F2937] uppercase tracking-wide">I'll Choose Myself</h3>
                  <p className="text-xs text-gray-500 font-semibold mt-1 leading-relaxed">
                    Already know where you stand? Pick your level directly.
                  </p>
                </button>
              </div>

              <button
                id="btn_back_to_formats"
                onClick={() => setStep('format')}
                className="text-[10px] font-black uppercase tracking-widest text-gray-400 hover:text-gray-600 transition-colors mt-4 cursor-pointer"
              >
                ← Back to Debate Formats
              </button>
            </motion.div>
          )}

          {/* ===== STEP: QUIZ ===== */}
          {step === 'quiz' && (
            <motion.div
              key="step_quiz"
              initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -15 }} transition={{ duration: 0.25 }}
              className="w-full flex flex-col items-center space-y-6" id="quiz_container"
            >
              {/* Progress */}
              <div className="w-full space-y-2">
                <div className="flex justify-between text-[10px] font-black uppercase tracking-widest text-gray-400 px-1">
                  <span>Placement Quiz</span>
                  <span>Question {quizIndex + 1} of {PLACEMENT_QUESTIONS.length}</span>
                </div>
                <div className="h-2.5 w-full bg-gray-100 rounded-full overflow-hidden border border-gray-200">
                  <div
                    className="h-full bg-[#A855F7] rounded-full transition-all duration-300"
                    style={{ width: `${(quizIndex / PLACEMENT_QUESTIONS.length) * 100}%` }}
                  />
                </div>
              </div>

              <h2 className="text-lg md:text-2xl font-black text-[#1F2937] text-center tracking-tight leading-snug" id="quiz_prompt">
                {currentQuizQuestion.prompt}
              </h2>

              <div className="grid grid-cols-1 gap-3 w-full" id="quiz_options">
                {currentQuizQuestion.options.map((option, i) => (
                  <button
                    key={i}
                    id={`btn_quiz_option_${i}`}
                    onClick={() => handleQuizAnswer(option)}
                    className="w-full text-left p-4 rounded-2xl border-2 border-b-4 border-[#E5E7EB] bg-white hover:border-[#A855F7] hover:bg-[#F3E8FF]/10 transition-all transform hover:-translate-y-0.5 active:translate-y-1 shadow-sm hover:shadow-md cursor-pointer font-semibold text-sm text-gray-700"
                  >
                    {option}
                  </button>
                ))}
              </div>

              <button
                id="btn_quiz_skip"
                onClick={() => setStep('manual')}
                className="text-[10px] font-black uppercase tracking-widest text-gray-400 hover:text-gray-600 transition-colors mt-2 cursor-pointer"
              >
                Skip quiz & choose manually
              </button>
            </motion.div>
          )}

          {/* ===== STEP: RESULT ===== */}
          {step === 'result' && (
            <motion.div
              key="step_result"
              initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -15 }} transition={{ duration: 0.25 }}
              className="w-full flex flex-col items-center space-y-6" id="result_container"
            >
              <div className="text-center space-y-1">
                <span className="text-[10px] font-black uppercase tracking-widest text-[#F97316]">
                  You scored {quizScore} / {PLACEMENT_QUESTIONS.length}
                </span>
                <h2 className="text-2xl md:text-3xl font-black text-[#1F2937] tracking-tight leading-tight">
                  Your starting brief:
                </h2>
              </div>

              <div className="w-full p-6 rounded-2xl border-2 border-b-4 border-[#A855F7] bg-[#F3E8FF]/30 text-center" id="result_recommended_card">
                <h3 className="font-black text-2xl text-[#A855F7] uppercase tracking-wide" id="result_level_name">
                  {recInfo.name}
                </h3>
                <p className="text-xs text-gray-600 font-semibold mt-2 leading-relaxed max-w-sm mx-auto">
                  {recInfo.desc}
                </p>
              </div>

              {recommendedLevel === 'advanced' && (
                <div className="w-full rounded-2xl border border-orange-200 bg-orange-50 px-4 py-3 text-center text-xs font-bold text-orange-800" id="advanced_recommendation_note">
                  You tested at Advanced. That track is still being prepared, so Intermediate is the strongest complete starting point today.
                </div>
              )}

              <button
                id="btn_result_accept"
                onClick={() => handleLevelSelect(availableRecommendedLevel)}
                className="w-full py-4 bg-[#A855F7] text-white font-black text-sm uppercase tracking-widest rounded-2xl shadow-[0_4px_0_0_#9333EA] hover:translate-y-[2px] hover:shadow-[0_2px_0_0_#9333EA] active:translate-y-[4px] active:shadow-none transition-all cursor-pointer"
              >
                Start Learning at {recInfo.name} →
              </button>

              <button
                id="btn_result_choose_manual"
                onClick={() => setStep('manual')}
                className="text-[10px] font-black uppercase tracking-widest text-gray-400 hover:text-gray-600 transition-colors cursor-pointer"
              >
                Or pick a different level myself
              </button>
            </motion.div>
          )}

          {/* ===== STEP: MANUAL LEVEL PICK ===== */}
          {step === 'manual' && (
            <motion.div
              key="step_manual"
              initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -15 }} transition={{ duration: 0.25 }}
              className="w-full flex flex-col items-center space-y-6" id="q2_container"
            >
              <h2 className="text-2xl md:text-3xl font-black text-[#1F2937] text-center tracking-tight leading-tight">
                What is your skill level?
              </h2>

              <div className="grid grid-cols-1 gap-3.5 w-full" id="q2_options">
                {levelsList.map((level) => {
                  const isAvailable = level.id !== 'advanced';
                  return (
                  <button
                    key={level.id}
                    type="button"
                    id={`btn_level_${level.id}`}
                    disabled={!isAvailable}
                    onClick={() => isAvailable && handleLevelSelect(level.id)}
                    className={`relative w-full overflow-hidden text-left p-5 rounded-2xl border-2 border-b-4 border-[#E5E7EB] bg-white transition-all flex flex-col ${
                      isAvailable
                        ? 'hover:border-[#F97316] hover:bg-orange-50/10 transform hover:-translate-y-0.5 active:translate-y-1 shadow-sm hover:shadow-md cursor-pointer'
                        : 'cursor-not-allowed opacity-80'
                    }`}
                  >
                    {!isAvailable && (
                      <div className="absolute inset-0 z-10 flex items-center justify-end bg-gray-100/60 pr-5 backdrop-blur-[1px]">
                        <span className="rounded-full bg-gray-800 px-3 py-1.5 text-[10px] font-black uppercase tracking-widest text-white shadow-sm">Coming Soon</span>
                      </div>
                    )}
                    <span className="text-[9px] font-black uppercase tracking-widest text-[#F97316] mb-1">
                      Experience Band
                    </span>
                    <h3 className="font-black text-base text-[#1F2937] uppercase tracking-wide">
                      {level.name}
                    </h3>
                    <p className="text-xs text-gray-500 font-semibold mt-1 leading-relaxed">
                      {level.desc}
                    </p>
                  </button>
                  );
                })}
              </div>

              <button
                id="btn_back_to_method"
                onClick={() => setStep('method')}
                className="text-[10px] font-black uppercase tracking-widest text-gray-400 hover:text-gray-600 transition-colors mt-4 cursor-pointer"
              >
                ← Back
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
