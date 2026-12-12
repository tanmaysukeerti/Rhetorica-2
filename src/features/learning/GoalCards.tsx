import React from 'react';
import { ArrowRight, BookOpen, MessageCircle, Target, Users } from 'lucide-react';
import { GOALS, GOAL_IDS } from './goals';
import type { GoalId } from './model';
const icons = { 'find-words': BookOpen, 'handle-pushback': MessageCircle, 'make-point-land': Target, 'take-floor': Users };
export default function GoalCards({ onSelect }: { onSelect: (id: GoalId) => void }) {
  return <div className="grid sm:grid-cols-2 gap-4">{GOAL_IDS.map(id => { const Icon = icons[id]; return <button key={id} type="button" onClick={() => onSelect(id)} className="text-left bg-white border-2 border-[#E5E7EB] border-b-4 rounded-3xl p-6 hover:border-[#D8B4FE] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-purple-500 transition-colors"><div className="flex items-center justify-between"><span className="bg-[#F3E8FF] text-[#A855F7] p-3 rounded-2xl"><Icon size={24} /></span><ArrowRight size={20} className="text-[#A855F7]" /></div><h3 className="text-xl font-black text-[#1F2937] mt-4">{GOALS[id].name}</h3><p className="text-sm font-bold text-gray-600 mt-2">“{GOALS[id].quote}”</p><p className="text-xs font-semibold text-gray-500 mt-3">{GOALS[id].description}</p></button>; })}</div>;
}
