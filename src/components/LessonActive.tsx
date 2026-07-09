import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { UserProfile, LessonModule, LessonQuestion } from '../types';
import Mascot from './Mascot';
import { Heart, Sparkles, AlertCircle, ArrowRight, CheckCircle2, X } from 'lucide-react';

interface LessonActiveProps {
  module: LessonModule;
  onLessonFinish: (gainedXp: number, heartsRemaining: number, isPassed: boolean) => void;
  onQuit: () => void;
}

export default function LessonActive({ module, onLessonFinish, onQuit }: LessonActiveProps) {
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  
  // State for builders / arrangers
  const [builderOrder, setBuilderOrder] = useState<string[]>([]);
  
  const [hasChecked, setHasChecked] = useState(false);
  const [isCorrect, setIsCorrect] = useState(false);
  const [hearts, setHearts] = useState(5);
  const [mascotExpression, setMascotExpression] = useState<'neutral' | 'thinking' | 'correct' | 'incorrect' | 'happy'>('neutral');
  const [mascotQuote, setMascotQuote] = useState("Take your time to structure your counter-case!");
  const [lessonPhase, setLessonPhase] = useState<'concept' | 'question'>('question');

  const currentQuestion: LessonQuestion = module.questions[currentQuestionIndex];
  const isLastQuestion = currentQuestionIndex === module.questions.length - 1;

  // Set initial speech or reset states on question change
  React.useEffect(() => {
    if (!currentQuestion) return;
    
    setSelectedOption(null);
    setBuilderOrder([]);
    setHasChecked(false);
    setMascotExpression('thinking');
    
    if (currentQuestion.context) {
      setLessonPhase('concept');
      setMascotQuote(currentQuestion.coachHint || "Read the concept carefully before we test your knowledge!");
    } else {
      setLessonPhase('question');
      if (currentQuestion.type === 'rebuttal_builder') {
        setMascotQuote("Tap on the logical building blocks below to arrange them in a solid argument chain (Claim -> Warrant -> Evidence -> Link).");
      } else if (currentQuestion.type === 'fallacy_match') {
        setMascotQuote("Can you spot the classic logical fallacy or distraction being used by the opponent here?");
      } else {
        setMascotQuote("Read the premise carefully. Which response dismantles their logic with the highest impact?");
      }
    }
  }, [currentQuestionIndex, currentQuestion]);

  // Handle building block toggles
  const handleBlockTap = (option: string) => {
    if (hasChecked) return;
    
    if (builderOrder.includes(option)) {
      setBuilderOrder(prev => prev.filter(item => item !== option));
    } else {
      setBuilderOrder(prev => [...prev, option]);
    }
  };

  const handleCheck = () => {
    if (hasChecked) return;

    let correct = false;

    if (currentQuestion.type === 'multiple_choice' || currentQuestion.type === 'fallacy_match') {
      correct = selectedOption === currentQuestion.correctAnswer;
    } else if (currentQuestion.type === 'rebuttal_builder' || currentQuestion.type === 'stakeholder_sort') {
      // Compare arrays
      const correctArr = currentQuestion.correctAnswer as string[];
      correct = builderOrder.length === correctArr.length && 
                builderOrder.every((val, index) => val === correctArr[index]);
    }

    setIsCorrect(correct);
    setHasChecked(true);

    if (correct) {
      setMascotExpression('correct');
      setMascotQuote("Incredible point! That argument stands perfectly. Read the explanation below to master the theory!");
    } else {
      setMascotExpression('incorrect');
      setMascotQuote("Ah, not quite! That argument has a structural vulnerability. Let's analyze the correct path!");
      setHearts(prev => Math.max(prev - 1, 0));
    }
  };

  const handleContinue = () => {
    if (hearts <= 0) {
      // Lost all lives, fail lesson
      onLessonFinish(0, 0, false);
      return;
    }

    if (isLastQuestion) {
      // Completed successfully!
      onLessonFinish(module.xpReward, hearts, true);
    } else {
      setCurrentQuestionIndex(prev => prev + 1);
    }
  };

  if (!currentQuestion) return null;

  // Calculate percentage progress
  const progressPercent = ((currentQuestionIndex) / module.questions.length) * 100;

  return (
    <div className="min-h-screen bg-[#F0F4FA] flex flex-col justify-between" id="active_lesson_player">
      
      {/* 1. TOP HEADER: Progress indicator and hearts */}
      <header className="bg-white border-b border-gray-100 h-16 px-4 md:px-8 flex items-center justify-between z-15 shadow-sm" id="lesson_player_header">
        <button
          id="btn_quit_lesson"
          onClick={onQuit}
          className="text-gray-400 hover:text-gray-600 p-2 hover:bg-gray-50 rounded-xl transition-all cursor-pointer"
          title="Quit Lesson"
        >
          <X size={20} />
        </button>

        {/* Progress Bar Container */}
        <div className="flex-1 max-w-xl mx-4 md:mx-8 space-y-1" id="lesson_player_progress_wrapper">
          <div className="flex justify-between text-[10px] font-bold text-gray-400 uppercase tracking-widest px-1">
            <span>{module.title}</span>
            <span>Question {currentQuestionIndex + 1} of {module.questions.length}</span>
          </div>
          <div className="h-3.5 w-full bg-gray-100 rounded-full overflow-hidden border border-gray-50">
            <div
              className="h-full bg-gradient-to-r from-[#A855F7] to-[#8B5CF6] rounded-full transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>

        {/* Lives Counter */}
        <div className="flex items-center gap-1.5 bg-rose-50 border border-rose-100 px-3.5 py-1.5 rounded-2xl" id="lives_counter_widget">
          <Heart size={16} className="text-rose-500 fill-rose-500 animate-pulse" />
          <span className="text-sm font-extrabold text-rose-600">{hearts} / 5</span>
        </div>
      </header>

      {/* 2. CENTER CONTENT SECTION: Split layout */}
      <main className="flex-1 max-w-5xl mx-auto w-full p-4 md:p-8 grid grid-cols-1 md:grid-cols-12 gap-6 items-center" id="lesson_player_canvas">
        
        {/* Left Column: Mascot dynamic guidance */}
        <div className="col-span-12 md:col-span-4 flex flex-col items-center justify-center text-center p-2" id="lesson_player_mascot_side">
          <Mascot
            expression={mascotExpression}
            outfit="classic"
            size={160}
            speechBubble={mascotQuote}
          />
        </div>

        {/* Right Column: Question form layout */}
        <div className="col-span-12 md:col-span-8" id="lesson_player_form_side">
          <motion.div
            key={currentQuestion.id}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="bg-white rounded-3xl border border-gray-100 p-6 md:p-8 shadow-sm space-y-6"
            id={`question_card_${currentQuestion.id}`}
          >
            {/* Task prompt/question context */}
            <div className="space-y-1.5" id="question_prompt_header">
              <span className="text-[10px] font-extrabold text-[#F97316] uppercase tracking-widest bg-orange-50 border border-orange-100 px-2.5 py-0.5 rounded-full inline-block">
                {currentQuestion.type.replace('_', ' ')}
              </span>
              <h2 className="text-lg md:text-xl font-bold text-[#1F2937] leading-snug">
                {currentQuestion.instruction}
              </h2>
              {lessonPhase === 'concept' ? (
                <div className="bg-blue-50 border border-blue-100 p-4 rounded-2xl text-xs md:text-sm text-gray-800 leading-relaxed mt-4 mb-4">
                  <strong>Concept: </strong>
                  {currentQuestion.context}
                </div>
              ) : (
                currentQuestion.prompt && (
                  <div className="bg-gray-50 border border-gray-100 p-4 rounded-2xl text-xs md:text-sm font-medium text-gray-700 leading-relaxed italic mt-4" id="question_speech_prompt">
                    "{currentQuestion.prompt}"
                  </div>
                )
              )}
            </div>

            {/* Answer Selector Inputs based on question types */}
            {lessonPhase === 'question' && (
              <div className="space-y-3" id="options_input_container">
                
                {/* Type A: Multiple choice selection or Fallacy finders */}
                {(currentQuestion.type === 'multiple_choice' || currentQuestion.type === 'fallacy_match') && (
                <div className="grid grid-cols-1 gap-3" id="mcq_grid">
                  {currentQuestion.options.map((option) => {
                    const isSelected = selectedOption === option;
                    return (
                      <button
                        key={option}
                        disabled={hasChecked}
                        id={`option_btn_${option.replace(/\s+/g, '_')}`}
                        onClick={() => setSelectedOption(option)}
                        className={`text-left p-4 rounded-2xl border-2 font-semibold text-xs md:text-sm leading-normal transition-all flex items-center justify-between cursor-pointer ${
                          isSelected
                            ? 'border-[#A855F7] bg-purple-50/20 text-[#A855F7]'
                            : 'border-gray-100 hover:border-gray-200 bg-white text-gray-600'
                        } ${hasChecked ? 'cursor-not-allowed opacity-80' : ''}`}
                      >
                        <span>{option}</span>
                        <span className={`h-5 w-5 rounded-full border flex items-center justify-center text-[10px] font-bold ${
                          isSelected ? 'bg-[#A855F7] border-transparent text-white' : 'border-gray-300'
                        }`}>
                          {isSelected ? '✓' : ''}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Type B: Rebuttal builder (ordered nodes assembler) */}
              {(currentQuestion.type === 'rebuttal_builder' || currentQuestion.type === 'stakeholder_sort') && (
                <div className="space-y-4" id="builder_layout">
                  {/* Building target zone container */}
                  <div className="min-h-[100px] border-2 border-dashed border-gray-200 rounded-2xl p-4 bg-gray-50/40 flex flex-col gap-2" id="builder_target_zone">
                    <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest block text-center mb-1">
                      My Argument Chain (WIP)
                    </span>
                    {builderOrder.length === 0 ? (
                      <p className="text-xs text-gray-400 font-medium text-center py-6">
                        Tap on the options below in the order they should logically flow!
                      </p>
                    ) : (
                      builderOrder.map((block, index) => (
                        <div
                          key={block}
                          onClick={() => handleBlockTap(block)}
                          className="p-3 bg-[#A855F7] text-white rounded-xl text-xs font-semibold cursor-pointer shadow-sm hover:bg-[#9333EA] transition-all flex items-center gap-2"
                        >
                          <span className="bg-white/20 h-5 w-5 rounded-full flex items-center justify-center text-[10px] font-bold">
                            {index + 1}
                          </span>
                          <span className="flex-1">{block}</span>
                        </div>
                      ))
                    )}
                  </div>

                  {/* Available building options source */}
                  <div className="space-y-2.5" id="builder_available_blocks">
                    <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest block px-1">
                      Available Components
                    </span>
                    {currentQuestion.options.map((option) => {
                      const isChosen = builderOrder.includes(option);
                      return (
                        <button
                          key={option}
                          disabled={hasChecked || isChosen}
                          onClick={() => handleBlockTap(option)}
                          className={`w-full text-left p-3.5 rounded-2xl border font-semibold text-xs transition-all ${
                            isChosen
                              ? 'border-dashed border-gray-200 bg-gray-100 text-gray-300 cursor-not-allowed'
                              : 'border-gray-200 hover:border-gray-300 bg-white text-gray-600 hover:shadow-sm cursor-pointer'
                          }`}
                        >
                          {option}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
          </motion.div>
        </div>
      </main>

      {/* 3. BOTTOM PANEL: Feedback grading and advance button */}
      <footer className="bg-white border-t border-gray-100 p-4 md:p-6 z-20" id="lesson_player_grading_bar">
        <div className="max-w-5xl mx-auto flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
          
          {/* Detailed correctness overlay logic */}
          <div className="flex-1" id="grading_details_text">
            <AnimatePresence mode="wait">
              {hasChecked && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className={`flex items-start gap-3 p-4 rounded-2xl border ${
                    isCorrect
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                      : 'bg-rose-50 border-rose-200 text-rose-800'
                  }`}
                  id="grade_response_banner"
                >
                  {isCorrect ? (
                    <CheckCircle2 className="text-emerald-500 mt-0.5 flex-shrink-0 animate-bounce" size={20} />
                  ) : (
                    <AlertCircle className="text-rose-500 mt-0.5 flex-shrink-0 animate-shake" size={20} />
                  )}
                  <div>
                    <h4 className="font-extrabold text-sm md:text-base">
                      {isCorrect ? 'Outstanding!' : 'Incomplete Case!'}
                    </h4>
                    <p className="text-xs mt-1 font-medium leading-relaxed">
                      {currentQuestion.explanation}
                    </p>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Action trigger button */}
          <div className="flex justify-end gap-3 self-center md:self-auto w-full md:w-auto" id="grading_action_wrapper">
            {lessonPhase === 'concept' ? (
              <button
                id="btn_concept_continue"
                onClick={() => {
                  setLessonPhase('question');
                  if (currentQuestion.type === 'rebuttal_builder') {
                    setMascotQuote("Tap on the logical building blocks below to arrange them in a solid argument chain (Claim -> Warrant -> Evidence -> Link).");
                  } else if (currentQuestion.type === 'fallacy_match') {
                    setMascotQuote("Can you spot the classic logical fallacy or distraction being used by the opponent here?");
                  } else {
                    setMascotQuote("Read the premise carefully. Which response dismantles their logic with the highest impact?");
                  }
                }}
                className="w-full md:w-44 py-3.5 bg-[#1F2937] hover:bg-black text-white rounded-2xl font-bold text-sm md:text-base flex items-center justify-center gap-2 shadow-md transition-all cursor-pointer"
              >
                Continue <ArrowRight size={16} />
              </button>
            ) : !hasChecked ? (
              <button
                id="btn_grading_check"
                disabled={
                  (currentQuestion.type === 'multiple_choice' || currentQuestion.type === 'fallacy_match')
                    ? !selectedOption
                    : builderOrder.length === 0
                }
                onClick={handleCheck}
                className={`w-full md:w-44 py-3.5 rounded-2xl font-bold text-sm md:text-base shadow-sm transition-all text-center flex items-center justify-center gap-2 cursor-pointer ${
                  ((currentQuestion.type === 'multiple_choice' || currentQuestion.type === 'fallacy_match') ? selectedOption : builderOrder.length > 0)
                    ? 'bg-[#A855F7] hover:bg-[#9333EA] text-white shadow-md'
                    : 'bg-gray-100 text-gray-400 cursor-not-allowed'
                }`}
              >
                Check Answer
              </button>
            ) : (
              <button
                id="btn_grading_continue"
                onClick={handleContinue}
                className="w-full md:w-44 py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl font-bold text-sm md:text-base flex items-center justify-center gap-2 shadow-md transition-all cursor-pointer"
              >
                {isLastQuestion ? 'Complete Lesson' : 'Continue'} <ArrowRight size={16} />
              </button>
            )}
          </div>

        </div>
      </footer>

    </div>
  );
}
