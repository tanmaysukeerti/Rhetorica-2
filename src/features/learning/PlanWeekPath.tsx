import React, { useId, useState } from 'react';
import { BookOpen, Check, Compass, Flag, MessageCircle } from 'lucide-react';
import type { buildPlanWeeks } from './planWeeks';

const icons = [BookOpen, MessageCircle, Compass, Flag];
const trail = [
  'M37 40 C37 77 101 83 101 120',
  'M101 120 C101 157 37 163 37 200',
  'M37 200 C37 237 101 243 101 280',
];

export default function PlanWeekPath({ weeks }: { weeks: ReturnType<typeof buildPlanWeeks> }) {
  const [selected, setSelected] = useState<number | null>(null);
  const current = weeks.findIndex(week => week.current);
  const active = selected ?? Math.max(0, current);
  const detail = weeks[active];
  const detailId = useId();
  const headingId = useId();
  return (
    <section aria-labelledby={headingId} className="rounded-3xl border-2 border-b-4 border-[#E5E7EB] bg-white p-4 sm:p-6">
      <h2 id={headingId} className="text-xl font-black text-[#1F2937]">Your four-week path</h2>
      <p className="mt-1 text-sm font-semibold text-gray-600">Pick a week to see what you’ll practice.</p>
      <div className="mt-5 grid items-start gap-4 lg:grid-cols-2">
        <div className="relative rounded-2xl bg-[#FCF9FF] px-2 sm:px-4">
          <svg className="pointer-events-none absolute top-0 h-80 w-[138px]" viewBox="0 0 138 320" fill="none" aria-hidden="true">
            {trail.map((segment, index) => <path key={segment} d={segment} stroke={weeks[index].completed ? '#C084FC' : '#E8DDEF'} strokeWidth="6" strokeLinecap="round" />)}
          </svg>
          <ol className="relative m-0 list-none p-0" aria-label="Weekly milestones">
            {weeks.map((week, index) => {
              const Icon = week.completed ? Check : icons[index];
              return (
                <li key={index}>
                  <button type="button" aria-controls={detailId} aria-pressed={active === index} aria-current={week.current ? 'step' : undefined}
                    onClick={() => setSelected(index)}
                    className="group grid h-20 w-full cursor-pointer grid-cols-[138px_minmax(0,1fr)] items-center rounded-xl text-left focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-purple-600">
                    <span className={`grid h-[54px] w-[54px] place-items-center rounded-full border-2 motion-safe:transition-transform motion-safe:group-hover:-translate-y-0.5 motion-safe:group-active:translate-y-1 ${index % 2 ? 'ml-[74px]' : 'ml-[10px]'} ${week.current ? 'border-purple-600 bg-[#9333EA] text-white shadow-[0_5px_0_#6B21A8]' : week.completed ? 'border-purple-300 bg-purple-100 text-purple-800 shadow-[0_4px_0_#D8B4FE]' : 'border-gray-200 bg-white text-gray-600 shadow-[0_4px_0_#E5E7EB]'} ${active === index ? 'ring-2 ring-purple-500 ring-offset-4 ring-offset-[#FCF9FF]' : ''}`}>
                      <Icon size={23} aria-hidden="true" />
                    </span>
                    <span className="min-w-0 pl-1">
                      <span className="block text-sm font-black text-[#1F2937]">Week {index + 1}</span>
                      <span className={`block text-xs font-semibold ${week.current ? 'text-[#9A3412]' : 'text-gray-600'}`}>{week.status}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </div>
        <section id={detailId} aria-live="polite" aria-atomic="true" className="min-w-0 space-y-4 rounded-2xl border-2 border-b-4 border-purple-200 bg-[#F3E8FF] p-4 sm:p-5">
          <div>
            <p className="text-xs font-black uppercase tracking-wide text-purple-800">Week {active + 1} · {detail.status}</p>
            <h3 className="mt-1 text-xl font-black text-[#1F2937]">{detail.title}</h3>
          </div>
          <div>
            <h4 className="text-xs font-extrabold text-purple-900">Your practice</h4>
            <p className="mt-1 break-words text-sm font-semibold text-gray-700">{detail.practice}</p>
          </div>
          <div className="border-t border-purple-200 pt-3">
            <h4 className="text-xs font-extrabold text-purple-900">{detail.duration}</h4>
            <p className="mt-1 text-sm font-semibold text-gray-700">{detail.checkIn}</p>
            <p className="mt-2 text-xs font-semibold text-gray-600">Planned for <time dateTime={detail.date}>{new Date(detail.date).toLocaleDateString('en', { day: 'numeric', month: 'short', year: 'numeric' })}</time></p>
          </div>
        </section>
      </div>
    </section>
  );
}
