import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, AudioLines, Check, RotateCcw } from 'lucide-react';
import LabScorecard from './LabScorecard';
import { buildScorecard } from './scorecard';
import { SAMPLE_OPENING, SAMPLE_REPLY, SAMPLE_RETEST, WORDS_OPENING, WORDS_REPLY, WORDS_RETEST } from './labSample';
import { replayTime } from './SpeechReplay';
import LabFocusPicker from './LabFocusPicker';
import { forLabFocus, LAB_FOCUS } from './focus';
import { labExercise } from './model';
import type { GoalId } from '../learning/model';

const moments = [
  { at: 3250, title: 'Filler', excerpt: 'Um, one reason is that projects show how people use what they learned.', note: 'The “um” comes just before the reason. A filler cue is a place to review, not a point deduction.' },
  { at: 11600, title: 'Pause', excerpt: 'For instance, a budget project asks you to choose what to spend…', note: 'The sample pause makes it easier to hear the start of the example.' },
  { at: 5100, title: 'Missed objection', excerpt: 'But projects give students a better chance to use the material.', note: 'This repeats an advantage. It doesn’t explain how the teacher would check each student’s understanding.' },
];
const answers = [
  'Projects are more interesting than written exams.',
  'Ask each student to explain one decision they made on their own.',
  'Give the group another week to finish their project.',
];
const primary = 'labs-button';
const secondary = 'labs-button labs-secondary';

export default function LabsSample({ onExit, exitHref }: { onExit: () => void; exitHref?: never } | { onExit?: never; exitHref: string }) {
  const [step, setStep] = useState<'goal' | 'opening' | 'reply' | 'score' | 'drill' | 'retest'>('goal');
  const [goal, setGoal] = useState<GoalId>();
  const [cue, setCue] = useState(0);
  const [choice, setChoice] = useState<number | null>(null);
  const [checked, setChecked] = useState<number | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { heading.current?.focus(); }, [step]);
  const moment = moments[cue];
  const words = goal === 'find-words';
  const opening = words ? WORDS_OPENING : SAMPLE_OPENING;
  const reply = words ? WORDS_REPLY : SAMPLE_REPLY;
  const before = words ? opening : reply;
  const retake = words ? WORDS_RETEST : SAMPLE_RETEST;
  const choices = words ? ['Because the weather might turn and the table could get wet…', 'I’d move the picnic indoors so we can serve the food on a dry table.', 'It might be different depending on what happens.'] : answers;
  return <div className="labs-shell">
    <p className="labs-banner"><strong>Sample walkthrough</strong> · Scripted example, not an assessment of you. No recording, uploads, or saved results.</p>
    <section className="labs-card labs-stack labs-focus">
      <div>{exitHref ? <a className={secondary} href={exitHref}><ArrowLeft size={16} />Rhetorica home</a> : <button className={secondary} onClick={onExit}><ArrowLeft size={16} />Back to Labs</button>}</div>
      <p className="labs-kicker">{step === 'goal' ? '1 · Pick a goal' : step === 'opening' || step === 'reply' ? `2 · Voice test · ${step === 'opening' ? '1' : '2'} of 2` : step === 'score' ? '3 · See the result' : '4 · Practice and retest'}</p>
      <h1 ref={heading} tabIndex={-1}>{step === 'goal' ? 'What do you want to get better at?' : step === 'opening' ? 'Give a short spoken answer' : step === 'reply' ? 'Answer the follow-up' : step === 'score' ? 'What earned the score?' : step === 'drill' ? words ? 'Put the main point first' : 'Answer the actual concern' : 'See what one change can do'}</h1>
      {step === 'goal' && <><LabFocusPicker value={goal} onChange={setGoal} choices={['find-words', 'handle-pushback']} /><div><button className={primary} disabled={!goal} onClick={() => setStep('opening')}>Open the sample voice test<ArrowRight size={16} /></button></div></>}
      {(step === 'opening' || step === 'reply') && goal && <>
        <p className="labs-muted">{LAB_FOCUS[goal].label} · In the pilot, you would record your own answer. Here, use this sample transcript.</p>
        <p className="labs-prompt">{forLabFocus(labExercise(step === 'opening' ? 'opening' : 'rebuttal'), goal).prompt}</p>
        <blockquote className="labs-excerpt">“{step === 'opening' ? opening.response : reply.response}”</blockquote>
        <div><button className={primary} onClick={() => setStep(step === 'opening' ? 'reply' : 'score')}>{step === 'opening' ? 'Use sample and open follow-up' : 'Use sample and see results'}<ArrowRight size={16} /></button></div>
      </>}
      {step === 'score' && <>
        <LabScorecard opening={opening} reply={reply} />
        {!words && <section className="labs-replay labs-stack" aria-label="Sample replay cues">
          <p className="labs-kicker"><AudioLines size={17} aria-hidden="true" />Speech replay · sample</p>
          <p className="labs-muted">Tap a cue to inspect the example transcript. These are sample timestamps; no audio is attached.</p>
          <div className="labs-actions">{moments.map((item, index) => <button type="button" className={secondary} key={item.at} aria-pressed={cue === index} onClick={() => setCue(index)}>{replayTime(item.at)} · {item.title}</button>)}</div>
          <div aria-live="polite"><blockquote className="labs-excerpt">“{moment.excerpt}”</blockquote><p className="labs-muted">{moment.note}</p></div>
        </section>}
        <div><button className={primary} onClick={() => setStep('drill')}>Try the recommended drill<ArrowRight size={16} /></button></div>
      </>}
      {step === 'drill' && <>
        <p className="labs-prompt">{words ? 'You want to move the picnic indoors. Lead with the change first, then give the reason.' : '“How would we know what each student learned if they all worked on one group project?”'}</p>
        <fieldset className="labs-options">
          <legend>{words ? 'Which version would be easiest to follow?' : 'Which response answers this specific concern?'}</legend>
          {choices.map((answer, index) => <label className="labs-check" key={answer}><input type="radio" name="labs-sample-drill" checked={choice === index} onChange={() => { setChoice(index); setChecked(null); }} />{answer}</label>)}
        </fieldset>
        {checked !== null && <p className="labs-callout" role="status">{words ? checked === 1 ? 'The proposed change is clear before you explain why.' : 'Try the response that names the change before the reason.' : checked === 1 ? 'That addresses the concern: the teacher can check what each student understood.' : 'That doesn’t tell the teacher what each student understood. Try again.'}</p>}
        <div className="labs-actions">
          {checked === 1 ? <button className={primary} onClick={() => setStep('retest')}><Check size={16} />See the sample retest</button> : <button className={primary} disabled={choice === null} onClick={() => setChecked(choice)}>Check my answer</button>}
        </div>
      </>}
      {step === 'retest' && <>
        <div className="labs-compare"><article><h3>Before</h3><p>{before.response}</p></article><article><h3>Sample retest</h3><p>{retake.response}</p></article></div>
        <LabScorecard opening={words ? retake : opening} reply={words ? reply : retake} previous={buildScorecard(opening, reply)} />
        <div><button className={secondary} onClick={() => { setChoice(null); setChecked(null); setCue(0); setGoal(undefined); setStep('goal'); }}><RotateCcw size={16} />Restart sample</button></div>
      </>}
    </section>
  </div>;
}
