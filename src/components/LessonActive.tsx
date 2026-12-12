import React, { useState, useRef } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import { LessonModule, LessonQuestion } from '../types';
import { QuestionResult } from '../lib/reviewQueue';
import {
  gradeQuestion,
  isMultipleSelectQuestion,
  isOrderedQuestion,
  isQuestionAnswerComplete,
  isSingleSelectQuestion,
} from '../lib/questionGrading';
import { Heart, AlertCircle, ArrowRight, CheckCircle2, X } from 'lucide-react';
import './lesson-studio.css';
import BetaFeedback from './BetaFeedback';

interface LessonActiveProps {
  module: LessonModule;
  initialHearts: number;
  onLessonFinish: (heartsRemaining: number, sessionCompleted: boolean, questionResults: QuestionResult[]) => void;
  onQuit: (heartsRemaining: number, questionResults: QuestionResult[]) => void;
}

// Renders lightweight inline markup so key words pop with color:
//   **term**  -> purple highlight (primary concepts)
//   __term__  -> orange highlight (keyword triggers / emphasis)
// Anything else (including newlines for whitespace-pre-line) is left untouched.
function renderRichText(text?: string): React.ReactNode {
  if (!text) return null;
  const parts = text.split(/(\*\*[^*]+\*\*|__[^_]+__)/g);
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return <span key={i} className="lesson-concept-term">{part.slice(2, -2)}</span>;
    }
    if (part.startsWith('__') && part.endsWith('__')) {
      return <span key={i} className="lesson-keyword">{part.slice(2, -2)}</span>;
    }
    return <React.Fragment key={i}>{part}</React.Fragment>;
  });
}

const CORRECT_SOUNDS = ['/sounds/correct/corans1.mp3', '/sounds/correct/corans2.mp3'];
const WRONG_SOUNDS = ['/sounds/wrong/wans1.mp3', '/sounds/wrong/wans2.mp3', '/sounds/wrong/wans3.mp3'];

export default function LessonActive({ module, initialHearts, onLessonFinish, onQuit }: LessonActiveProps) {
  const reducedMotion = useReducedMotion();
  // Currently playing correct/wrong feedback sound, so it can be cut off on advance.
  const answerSoundRef = useRef<HTMLAudioElement | null>(null);

  // Accumulates this session's per-question results for spaced repetition.
  const questionResultsRef = useRef<QuestionResult[]>([]);
  const checkedRef = useRef(false);
  const advancingRef = useRef(false);

  const playClickSound = () => {
    new Audio('/sounds/click.mp3').play().catch(() => {});
  };

  const playAnswerSound = (correct: boolean) => {
    const pool = correct ? CORRECT_SOUNDS : WRONG_SOUNDS;
    const audio = new Audio(pool[Math.floor(Math.random() * pool.length)]);
    answerSoundRef.current = audio;
    audio.play().catch(() => {});
  };

  const stopAnswerSound = () => {
    if (answerSoundRef.current) {
      answerSoundRef.current.pause();
      answerSoundRef.current.currentTime = 0;
      answerSoundRef.current = null;
    }
  };

  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [selectedOptions, setSelectedOptions] = useState<string[]>([]);
  
  // State for builders / arrangers
  const [builderOrder, setBuilderOrder] = useState<string[]>([]);
  
  const [hasChecked, setHasChecked] = useState(false);
  const [isCorrect, setIsCorrect] = useState(false);
  const [hearts, setHearts] = useState(() => Math.max(1, Math.min(5, initialHearts)));
  const [mascotQuote, setMascotQuote] = useState("Take your time to structure your counter-case!");
  const [lessonPhase, setLessonPhase] = useState<'concept' | 'question'>('question');

  const currentQuestion: LessonQuestion = module.questions[currentQuestionIndex];
  const isLastQuestion = currentQuestionIndex === module.questions.length - 1;

  // Set initial speech or reset states on question change
  React.useEffect(() => {
    if (!currentQuestion) return;
    
    setSelectedOption(null);
    setSelectedOptions([]);
    setBuilderOrder([]);
    setHasChecked(false);
    checkedRef.current = false;
    advancingRef.current = false;
    
    if (currentQuestion.context) {
      setLessonPhase('concept');
      setMascotQuote(currentQuestion.coachHint || "Find the idea you can use in a round. Then put it to work.");
    } else {
      setLessonPhase('question');
      // A follow-up question (no teaching) prefers its own coachHint so it can
      // reinforce the concept it just taught; otherwise fall back per type.
      if (currentQuestion.coachHint) {
        setMascotQuote(currentQuestion.coachHint);
      } else if (currentQuestion.type === 'rebuttal_builder') {
        setMascotQuote("Arrange the responsive blocks in the order a judge can follow. Leave any distractor unused.");
      } else if (currentQuestion.type === 'fallacy_match') {
        setMascotQuote("Can you spot the classic logical fallacy or distraction being used by the opponent here?");
      } else {
        setMascotQuote("Read the flow carefully and choose the response that does the exact job the prompt asks for.");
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

  const handleMultiOptionTap = (option: string) => {
    if (hasChecked) return;

    setSelectedOptions((previous) => previous.includes(option)
      ? previous.filter((item) => item !== option)
      : [...previous, option]);
  };

  const currentAnswer = isSingleSelectQuestion(currentQuestion)
    ? selectedOption
    : isMultipleSelectQuestion(currentQuestion)
      ? selectedOptions
      : builderOrder;
  const answerIsComplete = isQuestionAnswerComplete(currentQuestion, currentAnswer);

  const handleCheck = () => {
    if (checkedRef.current) return;
    checkedRef.current = true;

    const correct = gradeQuestion(currentQuestion, currentAnswer);

    setIsCorrect(correct);
    setHasChecked(true);
    playAnswerSound(correct);
    const sourceModuleId = module.questionSourceModuleIds?.[currentQuestionIndex] ?? module.id;
    questionResultsRef.current.push({ moduleId: sourceModuleId, question: currentQuestion, correct });

    if (correct) {
      setMascotQuote("That works. Check the reasoning below so you can use this move in a round.");
    } else {
      setMascotQuote("Check the connection. The explanation shows which part of the reasoning needs work.");
      setHearts(prev => Math.max(prev - 1, 0));
    }
  };

  const handleContinue = () => {
    if (advancingRef.current) return;
    advancingRef.current = true;
    stopAnswerSound();

    if (hearts <= 0) {
      // Lost all lives, fail lesson
      onLessonFinish(0, false, questionResultsRef.current);
      return;
    }

    if (isLastQuestion) {
      // The app grades curriculum accuracy and calculates the earned reward.
      onLessonFinish(hearts, true, questionResultsRef.current);
    } else {
      setCurrentQuestionIndex(prev => prev + 1);
    }
  };

  if (!currentQuestion) return null;

  // Calculate percentage progress
  const progressPercent = ((currentQuestionIndex + (hasChecked ? 1 : 0)) / module.questions.length) * 100;

  return (
    <div className="lesson-studio min-h-screen flex flex-col justify-between" id="active_lesson_player">
      
      {/* 1. TOP HEADER: Progress indicator and hearts */}
      <header className="bg-white border-b border-gray-100 h-16 px-4 md:px-8 flex items-center justify-between z-15 shadow-sm" id="lesson_player_header">
        <button
          id="btn_quit_lesson"
          onClick={() => {
            stopAnswerSound();
            onQuit(hearts, questionResultsRef.current);
          }}
          className="text-gray-400 hover:text-gray-600 p-2 hover:bg-gray-50 rounded-xl transition-all cursor-pointer"
          title="Quit Lesson"
          aria-label="Quit Lesson"
        >
          <X size={20} />
        </button>
        <span className="lesson-brand">rhetorica<span> / TRAINING</span></span>

        {/* Progress Bar Container */}
        <div className="flex-1 max-w-xl mx-4 md:mx-8 space-y-1" id="lesson_player_progress_wrapper">
          <div className="flex justify-between text-[10px] font-bold text-gray-400 uppercase tracking-widest px-1">
            <span>{module.title}</span>
            <span>Question {currentQuestionIndex + 1} of {module.questions.length}</span>
          </div>
          <div className="lesson-progress-track" role="progressbar" aria-label="Lesson progress" aria-valuenow={Math.round(progressPercent)} aria-valuemin={0} aria-valuemax={100}>
            <div
              className="lesson-progress-fill"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>

        {/* Lives Counter */}
        <div className="flex items-center gap-1.5 bg-rose-50 border border-rose-100 px-3.5 py-1.5 rounded-2xl" id="lives_counter_widget">
          <Heart size={16} aria-hidden="true" />
          <span className="text-sm font-extrabold text-rose-600">{hearts} / 5</span>
        </div>
      </header>

      {/* 2. CENTER CONTENT SECTION: Split layout */}
      <main className="flex-1 max-w-5xl mx-auto w-full p-4 md:p-8 grid grid-cols-1 md:grid-cols-12 gap-6 items-center" id="lesson_player_canvas">
        
        {/* Left Column: Mascot dynamic guidance */}
        <div className="col-span-12 md:col-span-4 flex flex-col items-center justify-center text-center p-2" id="lesson_player_mascot_side">
          <div className="lesson-brief">
            <p className="lesson-eyebrow">THE TRAINING FLOOR</p>
            <h1>Every word.<br /><em>A reason.</em></h1>
            <p className="lesson-module-name">{module.title}</p>
            <div className="lesson-step-list" aria-label="Current lesson stage">
              <span className={lessonPhase === 'concept' ? 'active' : ''}>01 <b>Read the brief</b></span>
              <span className={lessonPhase === 'question' && !hasChecked ? 'active' : ''}>02 <b>Make your move</b></span>
              <span className={hasChecked ? 'active' : ''}>03 <b>Study the reasoning</b></span>
            </div>
          </div>
          <aside className="lesson-coach" aria-label="Felix's guidance">
            <div><img src="/felix.png" alt="Felix the Fox" /><span><strong>FELIX</strong><small>IN YOUR CORNER</small></span></div>
            <p aria-live="polite">{mascotQuote}</p>
          </aside>
          <p className="lesson-motto">THINK. SPEAK. PERSUADE. LEAD.</p>
          <BetaFeedback screen={`Lesson: ${module.title}`} inline />
        </div>

        {/* Right Column: Question form layout */}
        <div className="col-span-12 md:col-span-8" id="lesson_player_form_side">
          <motion.div
            key={currentQuestion.id}
            initial={{ opacity: 0, x: reducedMotion ? 0 : 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="lesson-paper space-y-6"
            id={`question_card_${currentQuestion.id}`}
          >
            {/* Task prompt/question context */}
            <div className="space-y-1.5" id="question_prompt_header">
              <span className="text-[10px] font-extrabold text-[#F97316] uppercase tracking-widest bg-orange-50 border border-orange-100 px-2.5 py-0.5 rounded-full inline-block">
                {lessonPhase === 'concept' ? 'THE BRIEF' : isOrderedQuestion(currentQuestion) ? 'BUILD YOUR RESPONSE' : isMultipleSelectQuestion(currentQuestion) ? 'SELECT THE CONNECTIONS' : 'MAKE THE CALL'}
              </span>
              <h2 className="text-lg md:text-xl font-bold text-[#1F2937] leading-snug">
                {currentQuestion.instruction}
              </h2>
              {lessonPhase === 'concept' ? (
                <div className="lesson-concept whitespace-pre-line">
                  <strong>Concept: </strong>
                  {renderRichText(currentQuestion.context)}
                </div>
              ) : (
                currentQuestion.prompt && (
                  <div className="bg-gray-50 border border-gray-100 p-4 rounded-2xl text-xs md:text-sm font-medium text-gray-700 leading-relaxed italic mt-4" id="question_speech_prompt">
                    "{renderRichText(currentQuestion.prompt)}"
                  </div>
                )
              )}
            </div>

            {/* Answer Selector Inputs based on question types */}
            {lessonPhase === 'question' && (
              <div className="space-y-3" id="options_input_container">
                
                {/* Type A: single- and multiple-select questions */}
                {(isSingleSelectQuestion(currentQuestion) || isMultipleSelectQuestion(currentQuestion)) && (
                <div className="grid grid-cols-1 gap-3" id="mcq_grid">
                  {isMultipleSelectQuestion(currentQuestion) && (
                    <p className="px-1 text-[11px] font-bold uppercase tracking-wider text-gray-400">
                      Select all that apply
                    </p>
                  )}
                  {currentQuestion.options.map((option, optionIndex) => {
                    const isMultiSelect = isMultipleSelectQuestion(currentQuestion);
                    const isSelected = isMultiSelect
                      ? selectedOptions.includes(option)
                      : selectedOption === option;
                    return (
                      <button
                        key={option}
                        type="button"
                        disabled={hasChecked}
                        aria-pressed={isSelected}
                        id={`option_btn_${option.replace(/\s+/g, '_')}`}
                        onClick={() => {
                          if (isMultiSelect) {
                            handleMultiOptionTap(option);
                          } else {
                            setSelectedOption(option);
                          }
                          playClickSound();
                        }}
                        data-answer-state={hasChecked && isSelected ? (isCorrect ? 'correct' : 'incorrect') : undefined}
                        className={`lesson-option text-left p-4 border font-semibold text-xs md:text-sm leading-normal transition-all flex items-center justify-between cursor-pointer ${
                          isSelected
                            ? 'border-[#A855F7] bg-purple-50/20 text-[#A855F7]'
                            : 'border-gray-100 hover:border-gray-200 bg-white text-gray-600'
                        } ${hasChecked ? 'cursor-not-allowed opacity-80' : ''}`}
                      >
                        <span className="lesson-option-letter" aria-hidden="true">{String.fromCharCode(65 + optionIndex)}</span>
                        <span className="lesson-option-copy">{option}</span>
                        <span className={`h-5 w-5 ${isMultiSelect ? 'rounded-md' : 'rounded-full'} border flex items-center justify-center text-[10px] font-bold ${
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
              {isOrderedQuestion(currentQuestion) && (
                <div className="space-y-4" id="builder_layout">
                  {/* Building target zone container */}
                  <div className="min-h-[100px] border-2 border-dashed border-gray-200 rounded-2xl p-4 bg-gray-50/40 flex flex-col gap-2" id="builder_target_zone">
                    <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest block text-center mb-1">
                      Ordered Response
                    </span>
                    {builderOrder.length === 0 ? (
                      <p className="text-xs text-gray-400 font-medium text-center py-6">
                        Tap blocks into the exact order. Leave any distractors unused.
                      </p>
                    ) : (
                      builderOrder.map((block, index) => (
                        <button
                          key={block}
                          type="button"
                          disabled={hasChecked}
                          onClick={() => handleBlockTap(block)}
                          className="w-full p-3 bg-[#A855F7] text-left text-white rounded-xl text-xs font-semibold cursor-pointer shadow-sm hover:bg-[#9333EA] transition-all flex items-center gap-2 disabled:cursor-not-allowed"
                        >
                          <span className="bg-white/20 h-5 w-5 rounded-full flex items-center justify-center text-[10px] font-bold">
                            {index + 1}
                          </span>
                          <span className="flex-1">{block}</span>
                        </button>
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
                  initial={{ opacity: 0, y: reducedMotion ? 0 : 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: reducedMotion ? 0 : -10 }}
                  className={`flex items-start gap-3 p-4 rounded-2xl border ${
                    isCorrect
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                      : 'bg-rose-50 border-rose-200 text-rose-800'
                  }`}
                  id="grade_response_banner"
                  role="status"
                >
                  {isCorrect ? (
                    <CheckCircle2 className="text-emerald-500 mt-0.5 flex-shrink-0" size={20} />
                  ) : (
                    <AlertCircle className="text-rose-500 mt-0.5 flex-shrink-0" size={20} />
                  )}
                  <div>
                    <h4 className="font-extrabold text-sm md:text-base">
                      {isCorrect ? 'That reasoning holds.' : 'Here’s where it breaks.'}
                    </h4>
                    <p className="text-xs mt-1 font-medium leading-relaxed">
                      {renderRichText(currentQuestion.explanation)}
                    </p>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
            {!hasChecked && <div className="lesson-footer-note"><span>{lessonPhase === 'concept' ? 'READ → APPLY → REFINE' : 'YOUR RESPONSE MATTERS'}</span><p>{lessonPhase === 'concept' ? 'Take the idea into the next decision.' : isOrderedQuestion(currentQuestion) ? 'Build a sequence the judge can follow.' : 'Choose the response that does the job.'}</p></div>}
          </div>

          {/* Action trigger button */}
          <div className="flex justify-end gap-3 self-center md:self-auto w-full md:w-auto" id="grading_action_wrapper">
            {lessonPhase === 'concept' ? (
              <button
                id="btn_concept_continue"
                onClick={() => {
                  setLessonPhase('question');
                  if (currentQuestion.coachHint) {
                    setMascotQuote(currentQuestion.coachHint);
                  } else if (currentQuestion.type === 'rebuttal_builder') {
                    setMascotQuote("Arrange the responsive blocks in the order a judge can follow. Leave any distractor unused.");
                  } else if (currentQuestion.type === 'fallacy_match') {
                    setMascotQuote("Can you spot the classic logical fallacy or distraction being used by the opponent here?");
                  } else {
                    setMascotQuote("Read the flow carefully and choose the response that does the exact job the prompt asks for.");
                  }
                }}
                className="w-full md:w-44 py-3.5 bg-[#1F2937] hover:bg-black text-white rounded-2xl font-bold text-sm md:text-base flex items-center justify-center gap-2 shadow-md transition-all cursor-pointer"
              >
                Put it to work <ArrowRight size={16} />
              </button>
            ) : !hasChecked ? (
              <button
                id="btn_grading_check"
                disabled={!answerIsComplete}
                onClick={handleCheck}
                className={`w-full md:w-44 py-3.5 rounded-2xl font-bold text-sm md:text-base shadow-sm transition-all text-center flex items-center justify-center gap-2 cursor-pointer ${
                  answerIsComplete
                    ? 'bg-[#A855F7] hover:bg-[#9333EA] text-white shadow-md'
                    : 'bg-gray-100 text-gray-400 cursor-not-allowed'
                }`}
              >
                Lock response <ArrowRight size={16} />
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
