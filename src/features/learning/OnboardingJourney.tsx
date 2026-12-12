import React, { useEffect, useRef } from 'react';
import { Check } from 'lucide-react';

const steps = ['Warm up', 'Find your starting point', 'Get your plan'];

export default function OnboardingJourney({ step, children }: { step: 0 | 1 | 2; children: React.ReactNode }) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { heading.current?.focus(); }, [step]);
  return <section className="mx-auto max-w-3xl space-y-5" aria-label="Getting started">
    <h2 ref={heading} tabIndex={-1} className="text-xs font-black text-purple-900 focus-visible:outline-2 focus-visible:outline-purple-600">Getting started · Step {step + 1} of {steps.length}</h2>
    <ol className="grid grid-cols-3 gap-2" aria-label="Onboarding progress">
      {steps.map((label, index) => <li key={label} aria-current={index === step ? 'step' : undefined}
        className={`flex min-h-14 flex-col items-start gap-1 rounded-xl border-2 p-2 text-xs font-extrabold sm:flex-row sm:items-center sm:gap-2 sm:px-3 ${index === step ? 'border-purple-300 bg-purple-100 text-purple-900' : 'border-gray-200 bg-white text-gray-600'}`}>
        <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full ${index <= step ? 'bg-purple-700 text-white' : 'bg-gray-100 text-gray-700'}`} aria-hidden="true">{index < step ? <Check size={14} /> : index + 1}</span>
        <span>{label}{index < step && <span className="sr-only"> (complete)</span>}</span>
      </li>)}
    </ol>
    {children}
  </section>;
}
