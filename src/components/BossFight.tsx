import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Heart, Shield, Skull, Swords, X } from 'lucide-react';
import {
  BOSS_FINISHER_REQUIRED,
  BOSS_FINISHER_START_INDEX,
  BOSS_NAME,
  BOSS_PASSING_SCORE,
  BOSS_QUESTIONS,
  BOSS_TITLE,
  isBossVictory,
} from '../data/bossFight';

interface BossFightProps {
  onWin: () => void;
  onQuit: () => void;
}

const MAX_MISSES = BOSS_QUESTIONS.length - BOSS_PASSING_SCORE + 1;
const CORRECT_SOUNDS = ['/sounds/correct/corans1.mp3', '/sounds/correct/corans2.mp3'];
const WRONG_SOUNDS = ['/sounds/wrong/wans1.mp3', '/sounds/wrong/wans2.mp3', '/sounds/wrong/wans3.mp3'];

function playSound(correct: boolean) {
  const pool = correct ? CORRECT_SOUNDS : WRONG_SOUNDS;
  new Audio(pool[Math.floor(Math.random() * pool.length)]).play().catch(() => {});
}

function playClick() {
  new Audio('/sounds/click.mp3').play().catch(() => {});
}

type Phase = 'intro' | 'combat' | 'defeat';

export default function BossFight({ onWin, onQuit }: BossFightProps) {
  const [phase, setPhase] = useState<Phase>('intro');
  const [hearts, setHearts] = useState(MAX_MISSES);
  const [bossShields, setBossShields] = useState(BOSS_QUESTIONS.length);
  const [combatIndex, setCombatIndex] = useState(0);
  const [results, setResults] = useState<boolean[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [checked, setChecked] = useState(false);
  const [wasCorrect, setWasCorrect] = useState(false);

  const combatQuestion = BOSS_QUESTIONS[combatIndex];
  const isFinisher = combatIndex >= BOSS_FINISHER_START_INDEX;
  const displayedScore = results.filter(Boolean).length + (checked && wasCorrect ? 1 : 0);

  const handleCombatCheck = () => {
    if (checked || !selected) return;
    const correct = selected === combatQuestion.correctAnswer;
    setWasCorrect(correct);
    setChecked(true);
    playSound(correct);

    if (correct) {
      setBossShields((current) => Math.max(current - 1, 0));
    } else {
      setHearts((current) => Math.max(current - 1, 0));
    }
  };

  const handleCombatContinue = () => {
    const nextResults = [...results, wasCorrect];
    setResults(nextResults);

    if (combatIndex + 1 >= BOSS_QUESTIONS.length) {
      if (isBossVictory(nextResults)) onWin();
      else setPhase('defeat');
      return;
    }

    // Four misses make 7/10 mathematically impossible, so end early without
    // letting revealed answers turn the assessment into unlimited retries.
    if (hearts <= 0) {
      setPhase('defeat');
      return;
    }

    setCombatIndex((current) => current + 1);
    setSelected(null);
    setChecked(false);
    setWasCorrect(false);
  };

  const retry = () => {
    setPhase('intro');
    setHearts(MAX_MISSES);
    setBossShields(BOSS_QUESTIONS.length);
    setCombatIndex(0);
    setResults([]);
    setSelected(null);
    setChecked(false);
    setWasCorrect(false);
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#1E1B2E] to-[#2D1B44] flex flex-col text-white" id="boss_fight_screen">
      <header className="h-16 px-4 md:px-8 flex items-center justify-between border-b border-white/10">
        <button
          id="btn_quit_boss"
          onClick={onQuit}
          className="text-white/50 hover:text-white p-2 hover:bg-white/10 rounded-xl transition-all cursor-pointer"
          title="Leave the assessment"
          aria-label="Leave the graduation assessment"
        >
          <X size={20} />
        </button>
        <span className="text-[11px] md:text-sm font-black uppercase tracking-[0.2em] text-[#F97316]">
          Graduation Gauntlet
        </span>
        <div className="flex items-center gap-1.5 bg-rose-500/15 border border-rose-400/30 px-3 py-1.5 rounded-2xl" id="boss_hearts">
          <Heart size={16} className="text-rose-400 fill-rose-400" aria-hidden="true" />
          <span className="text-sm font-extrabold text-rose-200">{hearts}</span>
        </div>
      </header>

      <div className="max-w-3xl mx-auto w-full px-4 pt-6 flex flex-col items-center text-center" id="boss_banner">
        <motion.div
          key={bossShields}
          initial={{ scale: 1 }}
          animate={{ scale: [1, 1.06, 1] }}
          transition={{ duration: 0.3 }}
          className="h-20 w-20 rounded-3xl bg-[#F97316]/20 border-2 border-[#F97316]/40 flex items-center justify-center text-4xl"
          aria-hidden="true"
        >
          ⚖️
        </motion.div>
        <h2 className="mt-3 font-black text-xl md:text-2xl tracking-tight">{BOSS_NAME}</h2>
        <p className="text-[10px] font-black uppercase tracking-[0.2em] text-white/40">{BOSS_TITLE}</p>
        <div className="mt-3 flex max-w-xs flex-wrap items-center justify-center gap-1.5" id="boss_shields" aria-label={`${bossShields} shields remain`}>
          {Array.from({ length: BOSS_QUESTIONS.length }).map((_, index) => (
            <Shield
              key={index}
              size={19}
              aria-hidden="true"
              className={index < bossShields ? 'text-[#A855F7] fill-[#A855F7]' : 'text-white/15'}
            />
          ))}
        </div>
      </div>

      <main className="flex-1 max-w-3xl mx-auto w-full p-4 md:p-6 flex flex-col justify-center">
        <AnimatePresence mode="wait">
          {phase === 'intro' && (
            <motion.div
              key="intro"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="text-center space-y-6"
              id="boss_intro"
            >
              <div className="mx-auto max-w-xl space-y-3 text-sm md:text-base text-white/80 font-semibold leading-relaxed">
                <p>
                  Ten one-attempt decisions stand between you and <strong className="text-[#A855F7]">Intermediate</strong>.
                  Score at least {BOSS_PASSING_SCORE}/10 and land {BOSS_FINISHER_REQUIRED}/3 finishing moves.
                </p>
                <p className="text-xs text-white/50">
                  No paid AI judge and no retrying a revealed answer. This is your real Beginner exit check.
                </p>
              </div>
              <button
                id="btn_begin_duel"
                onClick={() => { playClick(); setPhase('combat'); }}
                className="inline-flex items-center gap-2 px-8 py-4 bg-[#A855F7] hover:bg-[#9333EA] text-white font-black text-sm uppercase tracking-widest rounded-2xl shadow-[0_4px_0_0_#7E22CE] hover:translate-y-[2px] hover:shadow-[0_2px_0_0_#7E22CE] active:translate-y-[4px] active:shadow-none transition-all cursor-pointer"
              >
                <Swords size={18} aria-hidden="true" /> Begin Assessment
              </button>
            </motion.div>
          )}

          {phase === 'combat' && (
            <motion.div
              key={`combat_${combatIndex}`}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-5"
              id="boss_combat"
            >
              <div className="flex items-center justify-between px-1 text-[10px] font-black uppercase tracking-widest text-white/45">
                <span>{isFinisher ? `Finisher ${combatIndex - BOSS_FINISHER_START_INDEX + 1} / 3` : `Checkpoint ${combatIndex + 1} / 7`}</span>
                <span>{displayedScore} correct</span>
              </div>

              <div className={`rounded-3xl border p-5 md:p-6 space-y-4 ${isFinisher ? 'border-orange-400/30 bg-orange-400/10' : 'border-white/10 bg-white/5'}`}>
                <span className="text-[10px] font-black uppercase tracking-widest text-[#F97316]">{combatQuestion.instruction}</span>
                <p className="text-sm md:text-base font-semibold text-white/90 leading-relaxed">{combatQuestion.prompt}</p>

                <div className="grid grid-cols-1 gap-2.5">
                  {combatQuestion.options.map((option, optionIndex) => {
                    const isSelected = selected === option;
                    const isRight = option === combatQuestion.correctAnswer;
                    return (
                      <button
                        key={option}
                        id={`boss_option_${optionIndex}`}
                        disabled={checked}
                        onClick={() => { setSelected(option); playClick(); }}
                        className={`text-left p-3.5 rounded-2xl border-2 font-semibold text-xs md:text-sm transition-all ${
                          checked && isRight ? 'border-emerald-400 bg-emerald-400/15 text-emerald-200'
                            : checked && isSelected ? 'border-rose-400 bg-rose-400/15 text-rose-200'
                              : isSelected ? 'border-[#A855F7] bg-[#A855F7]/15 text-white'
                                : 'border-white/10 hover:border-white/25 bg-white/5 text-white/75'
                        } ${checked ? 'cursor-not-allowed' : 'cursor-pointer'}`}
                      >
                        {option}
                      </button>
                    );
                  })}
                </div>
              </div>

              {checked && (
                <div className={`p-4 rounded-2xl border text-xs md:text-sm font-semibold ${wasCorrect ? 'bg-emerald-500/10 border-emerald-400/30 text-emerald-200' : 'bg-rose-500/10 border-rose-400/30 text-rose-200'}`} role="status">
                  <strong>{wasCorrect ? 'Shield broken.' : 'Miss recorded.'}</strong> {combatQuestion.explanation}
                </div>
              )}

              <div className="flex justify-end">
                {!checked ? (
                  <button
                    id="btn_boss_check"
                    disabled={!selected}
                    onClick={handleCombatCheck}
                    className={`px-8 py-3.5 rounded-2xl font-black text-sm uppercase tracking-widest transition-all ${selected ? 'bg-[#A855F7] hover:bg-[#9333EA] text-white cursor-pointer' : 'bg-white/10 text-white/30 cursor-not-allowed'}`}
                  >
                    Lock Answer
                  </button>
                ) : (
                  <button
                    id="btn_boss_continue"
                    onClick={handleCombatContinue}
                    className="px-8 py-3.5 rounded-2xl font-black text-sm uppercase tracking-widest bg-[#F97316] hover:bg-[#EA580C] text-white cursor-pointer transition-all"
                  >
                    {combatIndex + 1 >= BOSS_QUESTIONS.length ? 'See Verdict' : 'Next Challenge'}
                  </button>
                )}
              </div>
            </motion.div>
          )}

          {phase === 'defeat' && (
            <motion.div key="defeat" initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} className="text-center space-y-6" id="boss_defeat">
              <Skull size={56} className="mx-auto text-rose-400" aria-hidden="true" />
              <div>
                <h2 className="text-2xl md:text-3xl font-black text-rose-300">Not yet.</h2>
                <p className="text-sm text-white/70 font-semibold mt-2 max-w-md mx-auto">
                  Review the explanations and strengthen the modules that cost you shields. You need {BOSS_PASSING_SCORE}/10 overall and {BOSS_FINISHER_REQUIRED}/3 finishers to graduate.
                </p>
              </div>
              <div className="flex justify-center gap-3">
                <button id="btn_boss_retry" onClick={retry} className="px-8 py-3.5 bg-[#A855F7] hover:bg-[#9333EA] text-white font-black text-sm uppercase tracking-widest rounded-2xl cursor-pointer transition-all">
                  Try Again
                </button>
                <button id="btn_boss_flee" onClick={onQuit} className="px-6 py-3.5 bg-white/10 hover:bg-white/20 text-white font-black text-xs uppercase tracking-widest rounded-2xl cursor-pointer transition-all">
                  Review Course
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}
