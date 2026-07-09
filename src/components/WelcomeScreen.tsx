import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { UserProfile, DebateFormat, SkillLevel } from '../types';
import Mascot from './Mascot';

interface WelcomeScreenProps {
  user: UserProfile;
  onSetupComplete: (format: DebateFormat, level: SkillLevel) => void;
}

export default function WelcomeScreen({ user, onSetupComplete }: WelcomeScreenProps) {
  const [selectedFormat, setSelectedFormat] = useState<DebateFormat | null>(null);
  const [step, setStep] = useState<1 | 2>(1);

  // High quality list of debate formats matching types.ts
  const formatsList = [
    { id: 'policy' as DebateFormat, name: 'Policy Debate', desc: 'Technical, fast-paced, evidence-heavy research battle' },
    { id: 'public_forum' as DebateFormat, name: 'Public Forum', desc: 'Logic, everyday persuasion, and current affairs' },
    { id: 'lincoln_douglas' as DebateFormat, name: 'Lincoln-Douglas', desc: 'Philosophical values, ethics, and deep theory' },
    { id: 'british_parliamentary' as DebateFormat, name: 'British Parliamentary', desc: 'Rapid-fire university style with four benches' },
    { id: 'world_schools' as DebateFormat, name: 'World Schools', desc: 'International eloquence, global strategy, and logic' }
  ];

  // High quality list of skill levels matching types.ts
  const levelsList = [
    { id: 'beginner' as SkillLevel, name: 'Beginner', desc: 'Learn core concepts, arguments, and detect fallacies' },
    { id: 'intermediate' as SkillLevel, name: 'Intermediate', desc: 'Master crossfires, rebuttal grouping, and evidence cards' },
    { id: 'advanced' as SkillLevel, name: 'Advanced', desc: 'Explore fiat arguments, critical philosophy (K), and meta-weighing' }
  ];

  const handleFormatSelect = (formatId: DebateFormat) => {
    setSelectedFormat(formatId);
    setStep(2);
  };

  const handleLevelSelect = (levelId: SkillLevel) => {
    if (selectedFormat) {
      onSetupComplete(selectedFormat, levelId);
    }
  };

  return (
    <div className="min-h-screen bg-[#F9FAFB] flex flex-col items-center justify-center p-6 md:p-12 font-sans" id="welcome_container">
      {/* Centered clean container with app name, mascot, question, and card options ONLY */}
      <div className="max-w-xl w-full flex flex-col items-center space-y-8 md:space-y-10" id="onboarding_content">
        
        {/* App Name */}
        <h1 className="text-4xl md:text-5xl font-black text-[#A855F7] tracking-widest uppercase text-center" id="onboarding_app_name">
          Rhetorica
        </h1>

        {/* Mascot */}
        <div className="flex justify-center" id="onboarding_mascot">
          <Mascot expression="happy" outfit="classic" size={170} />
        </div>

        {/* Dynamic Question Slide Sequence */}
        <AnimatePresence mode="wait">
          {step === 1 ? (
            <motion.div
              key="question_1"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.25 }}
              className="w-full flex flex-col items-center space-y-6"
              id="q1_container"
            >
              {/* Question 1 - Elegant Typography */}
              <h2 className="text-2xl md:text-3xl font-black text-[#1F2937] text-center tracking-tight leading-tight">
                what type of debate do you want to learn?
              </h2>

              {/* Debate Format Cards */}
              <div className="grid grid-cols-1 gap-3.5 w-full" id="q1_options">
                {formatsList.map((format) => {
                  const isAvailable = format.id === 'policy';
                  return (
                    <button
                      key={format.id}
                      id={`btn_format_${format.id}`}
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
          ) : (
            <motion.div
              key="question_2"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.25 }}
              className="w-full flex flex-col items-center space-y-6"
              id="q2_container"
            >
              {/* Question 2 - Elegant Typography */}
              <h2 className="text-2xl md:text-3xl font-black text-[#1F2937] text-center tracking-tight leading-tight">
                what is ur skill level?
              </h2>

              {/* Skill Level Cards */}
              <div className="grid grid-cols-1 gap-3.5 w-full" id="q2_options">
                {levelsList.map((level) => (
                  <button
                    key={level.id}
                    id={`btn_level_${level.id}`}
                    onClick={() => handleLevelSelect(level.id)}
                    className="w-full text-left p-5 rounded-2xl border-2 border-b-4 border-[#E5E7EB] hover:border-[#F97316] hover:bg-orange-50/10 bg-white transition-all transform hover:-translate-y-0.5 active:translate-y-1 shadow-sm hover:shadow-md cursor-pointer flex flex-col"
                  >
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
                ))}
              </div>

              {/* Navigation Back Link */}
              <button
                id="btn_back_to_formats"
                onClick={() => setStep(1)}
                className="text-[10px] font-black uppercase tracking-widest text-gray-400 hover:text-gray-600 transition-colors mt-4 cursor-pointer"
              >
                ← Back to Debate Formats
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
