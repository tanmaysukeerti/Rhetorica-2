import React, { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import Mascot from '../../components/Mascot';
import GoalCards from './GoalCards';
import { getTask } from './curriculum';
import { GOALS } from './goals';
import { loadGoalSelection, saveGoalSelection } from './selection';
import type { Budget, GoalId, LearnerGoal } from './model';

const field = 'w-full rounded-2xl border-2 border-gray-200 bg-gray-50 p-3 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-purple-600';
const button = 'bg-purple-700 text-white rounded-2xl shadow-[0_4px_0_#581C87] px-6 py-3 min-h-12 font-black text-sm disabled:opacity-50 inline-flex items-center justify-center gap-2 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-purple-700';

export default function EverydaySetup({ initial, notice, busy, afterIntro, editing, onSave, onCancel }: { initial: LearnerGoal | null; notice: string; busy: boolean; afterIntro: boolean; editing: boolean; onSave: (goal: LearnerGoal) => void; onCancel: () => void }) {
  const [selected, setSelected] = useState<GoalId | null>(() => loadGoalSelection() ?? initial?.goalId ?? null);
  const [budget, setBudget] = useState<Budget>(initial?.budget ?? 5);
  const [experience, setExperience] = useState<LearnerGoal['experience']>(initial?.experience ?? 'new');
  const [age, setAge] = useState<LearnerGoal['ageBand'] | ''>(initial?.ageBand ?? '');
  const [event, setEvent] = useState(initial?.eventDate ?? '');
  const [consent, setConsent] = useState(false);
  const preferences = afterIntro && selected === initial?.goalId;
  const existingConsent = selected === initial?.goalId && initial?.consent.processing && initial.consent.notice === notice && initial.ageBand === age;
  const goal = selected ? GOALS[selected] : null;

  return <div className="space-y-5">
    {!selected || !goal ? <>
      <div className="rounded-3xl border-2 border-b-4 border-gray-200 bg-white p-5 sm:p-7">
        <h1 className="text-2xl font-black">Which moment sounds familiar?</h1>
        <p className="mt-2 text-sm font-semibold text-gray-600">Pick one situation you’d like to handle better. You can change your focus later.</p>
      </div>
      <GoalCards onSelect={id => { saveGoalSelection(id); setConsent(false); setSelected(id); }} />
    </> : <form className="space-y-5 rounded-3xl border-2 border-b-4 border-gray-200 bg-white p-5 sm:p-7" onSubmit={e => {
      e.preventDefault();
      if (busy || age !== '18+' || (!existingConsent && !consent)) return;
      onSave({
        goalId: selected, context: 'everyday', preferencesComplete: preferences, track: goal.track, goal: goal.outcome,
        budget: preferences ? budget : 5, experience: preferences ? experience : 'new', ageBand: age, eventDate: preferences ? event : '',
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        consent: { processing: true, recording: false, saveRecordings: false, at: existingConsent ? initial!.consent.at : new Date().toISOString(), notice },
      });
    }}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-black uppercase tracking-wide text-purple-800">{goal.name}</p>
        <button type="button" className="min-h-10 text-xs font-bold text-gray-600 underline" disabled={busy} onClick={() => { setConsent(false); setSelected(null); }}>Change focus</button>
      </div>
      <div className="flex items-center gap-3 sm:gap-5">
        <Mascot expression={preferences ? 'happy' : 'thinking'} size={80} />
        <div>
          <h1 className="text-2xl font-black sm:text-3xl">{preferences ? editing ? 'Update your practice pace' : 'Warm-up complete!' : goal.description}</h1>
          <p className="mt-2 text-sm font-semibold text-gray-600">{preferences ? 'Pick a pace you can actually make time for. It shapes your practice plan, not your starting-point check.' : 'I’m Felix. We’ll try one everyday situation together, then find out what would help you most.'}</p>
        </div>
      </div>
      {preferences && <>
        {!editing && <p className="rounded-2xl bg-purple-50 p-4 text-sm font-semibold text-purple-900"><strong>Keep this tip:</strong> {getTask(`${selected}-intro-choice`).choiceExplanation}</p>}
        <fieldset>
          <legend className="mb-3 text-sm font-extrabold">How much time can you practice on most days?</legend>
          <div className="grid grid-cols-3 gap-2 sm:gap-3">{([2, 5, 10] as Budget[]).map(n => <button key={n} type="button" aria-pressed={budget === n} className={`min-h-20 rounded-2xl border-2 border-b-4 p-2 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-600 sm:p-4 ${n === budget ? 'border-purple-400 bg-purple-50 text-purple-900' : 'border-gray-200 text-gray-700'}`} onClick={() => setBudget(n)}><strong className="block text-lg font-black">{n} min</strong><span className="text-xs font-semibold">{n === 2 ? 'One small fix' : n === 5 ? 'Try and retry' : 'Add a new situation'}</span></button>)}</div>
          <p className="mt-3 text-xs font-semibold text-gray-600">You can change this later. Weekly check-ins take about 5 minutes; the four-week review takes 10–15 minutes and can be split.</p>
        </fieldset>
        <details className="rounded-2xl border-2 border-gray-200 px-4">
          <summary className="cursor-pointer py-3 text-sm font-bold text-gray-700">Add experience or an event date (optional)</summary>
          <div className="space-y-4 pb-4">
            <label className="block space-y-2 text-sm font-semibold"><span>Experience with this situation</span><select className={field} value={experience} onChange={e => setExperience(e.target.value as LearnerGoal['experience'])}><option value="new">I’m new to practicing this</option><option value="some">I have tried it a little</option><option value="returning">I’m returning to practice</option></select></label>
            <label className="block space-y-2 text-sm font-semibold"><span>Event date</span><input className={field} type="date" value={event} onChange={e => setEvent(e.target.value)} /></label>
          </div>
        </details>
      </>}
      {!existingConsent && <>
        <label className="block max-w-sm space-y-2 text-sm font-semibold"><span>Your age range</span><select className={field} required value={age} onChange={e => { setConsent(false); setAge(e.target.value as LearnerGoal['ageBand'] | ''); }}><option value="" disabled>Select an age range</option><option value="18+">18 or older</option><option value="16-17">16–17</option><option value="13-15">13–15</option></select></label>
        {age && age !== '18+' ? <p className="rounded-xl bg-orange-50 p-3 text-sm font-bold text-orange-900" role="status">This pilot is open to adults only. You can’t submit responses yet.</p> : <>
          <p className="rounded-2xl border-2 border-purple-200 bg-purple-50 p-4 text-sm font-semibold text-purple-900">{notice} No microphone is used. Written responses don’t tell us how you sound.</p>
          <label className="flex min-h-11 items-start gap-3 text-sm font-semibold text-gray-700"><input type="checkbox" className="mt-1 h-5 w-5 shrink-0 accent-purple-700" required checked={consent} onChange={e => setConsent(e.target.checked)} />I agree to the processing described above and won’t include sensitive personal information.</label>
        </>}
      </>}
      <button className={`${button} w-full sm:w-auto`} disabled={busy || (!existingConsent && !consent) || age !== '18+'}>{busy ? 'Saving…' : preferences ? editing ? 'Save changes' : 'Continue to check overview' : 'Continue to warm-up'}<ArrowRight size={16} /></button>
    </form>}
    <button type="button" className="min-h-11 text-sm font-bold text-gray-600 underline" disabled={busy} onClick={onCancel}>{editing ? 'Back' : 'Sign out'}</button>
  </div>;
}
