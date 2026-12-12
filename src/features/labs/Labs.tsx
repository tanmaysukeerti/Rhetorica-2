import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, ChevronRight, Clock3, FlaskConical, Lock, MessageSquare, RotateCcw, Target } from 'lucide-react';
import Mascot from '../../components/Mascot';
import LabRecorder from './LabRecorder';
import LabScorecard from './LabScorecard';
import LabsSample from './LabsSample';
import LabFocusPicker from './LabFocusPicker';
import { forLabFocus, LAB_FOCUS } from './focus';
import type { GoalId } from '../learning/model';
import SpeechReplay from './SpeechReplay';
import { deleteLabs, labsCanPreview, loadLabs, readLabsPreview, saveLabPreferences, submitLab, type LabsView } from './client';
import { counterFor, EXERCISES, isDiagnosticOpening, isDiagnosticReply, isSparring, labComparison, labExercise, labPlan, labReady, LABS_SKILLS, replyTask, sparringReady, type LabAttempt, type LabSkill, type LabState } from './model';
import { assessmentPair, buildScorecard, priorAssessment } from './scorecard';
import { REFLECTIONS, type Reflection, type SpeechReview, type SpeechTranscript } from './speech';
import './labs.css';

const button = 'labs-button';
const secondary = 'labs-button labs-secondary';
const date = (at: string) => new Date(at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
const skillEntries = (Object.entries(LABS_SKILLS) as Array<[LabSkill, typeof LABS_SKILLS[LabSkill]]>).filter(([id]) => id !== 'delivery');
type Run = { exercise: string; parent?: LabAttempt; key: string };
type Media = { clip?: Blob; speech?: SpeechReview };
type Answer = Media & { response: string; id: string; reflection?: Reflection; speechReceipt?: string; audioOnly?: boolean };
const runFor = (exercise: string, parent?: LabAttempt): Run => ({ exercise, parent, key: crypto.randomUUID() });
const message = (error: unknown) => error instanceof Error ? error.message : 'Something went wrong. Please retry.';

export default function Labs({ initialFocus }: { initialFocus?: GoalId } = {}) {
  const [view, setView] = useState<LabsView | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [run, setRun] = useState<Run | null>(null);
  const [review, setReview] = useState<LabAttempt | null>(null);
  const [calibration, setCalibration] = useState(false);
  const [reload, setReload] = useState(0);
  const [adult, setAdult] = useState(false);
  const [approved, setApproved] = useState(false);
  const [confirmation, setConfirmation] = useState(false);
  const [sampleOpen, setSampleOpen] = useState(false);
  const [focusChoice, setFocusChoice] = useState<GoalId | undefined>(initialFocus);
  const [changingFocus, setChangingFocus] = useState(false);
  const [acceptedEntryFocus, setAcceptedEntryFocus] = useState(false);
  const [media, setMedia] = useState<Record<string, Media>>({});
  const mounted = useRef(false);
  useEffect(() => {
    let current = true;
    mounted.current = true;
    loadLabs().then(data => { if (current) setView(data); }).catch(e => { if (current) setError(message(e)); });
    return () => { current = false; mounted.current = false; };
  }, [reload]);
  async function persist(action: () => Promise<LabsView>, onSuccess?: () => void) {
    setBusy(true); setError('');
    try {
      const data = await action();
      if (mounted.current) { setView(data); onSuccess?.(); }
    } catch (e) { if (mounted.current) setError(message(e)); }
    finally { if (mounted.current) setBusy(false); }
  }
  function begin(id: string, parent?: LabAttempt) {
    setError(''); setCalibration(false); setReview(null); setRun(runFor(id, parent));
  }
  function home() { setRun(null); setReview(null); setCalibration(false); setError(''); }
  if (sampleOpen) return <LabsSample onExit={() => setSampleOpen(false)} />;
  const sample = labsCanPreview() && <button className={secondary} onClick={() => setSampleOpen(true)}>Try the sample scorecard<ArrowRight size={16} /></button>;
  if (!view) return <div className="labs-shell">
    <section className="labs-card">
      <p className="labs-kicker"><FlaskConical size={16} />Rhetorica Labs</p>
      <h1>{error ? 'Labs isn’t available right now' : 'Opening Labs…'}</h1>
      <p className={error ? 'labs-error' : 'labs-muted'} role="status">{error || 'Loading your private practice history.'}</p>
      {error && <div className="labs-actions">
        <button className={secondary} onClick={() => { setError(''); setReload(n => n + 1); }}>Try again</button>
        {labsCanPreview() && <button className={button} onClick={() => { setError(''); setView(readLabsPreview()); }}>Open local preview</button>}
        {sample}
      </div>}
    </section>
  </div>;
  const { state, capabilities } = view;
  const needsFocus = !state.focus || changingFocus || (!!initialFocus && initialFocus !== state.focus && !acceptedEntryFocus);
  const ready = labReady(state);
  const plan = labPlan(state);
  const pair = assessmentPair(state);
  const card = pair && buildScorecard(pair.opening, pair.followup);
  const opening = state.attempts.some(a => a.exercise === 'opening' && a.focus === state.focus);
  const pending = [...state.attempts].reverse().find(a => a.focus === state.focus && isSparring(labExercise(a.exercise)) && a.phase === 'first' && !state.attempts.some(b => b.parent === a.id));
  const preview = capabilities.preview;
  const allowRecording = capabilities.voice || preview;
  const learnerPick = card?.reflection === 'rushed' || card?.reflection === 'nervous' ? allowRecording ? 'delivery' : 'build' : card?.reflection ? 'wording' : undefined;
  const voiceDrill = preview && pair?.opening.audioOnly && pair.followup.audioOnly && [pair.opening, pair.followup].some(a => a.speech?.timeline?.status === 'usable') ? 'delivery' : undefined;
  const chosen = card?.focus?.drill ?? learnerPick ?? voiceDrill ?? (state.focus ? LAB_FOCUS[state.focus].drill : plan.order[0]);
  const training = [...new Set([chosen, ...plan.order])];
  const freshOpening = state.attempts.reduce((last, a, i) => a.exercise === 'opening-fresh' && a.focus === state.focus ? i : last, -1);
  const freshReply = state.attempts.reduce((last, a, i) => a.exercise === 'rebuttal-fresh' && a.focus === state.focus ? i : last, -1);
  const freshNext = freshOpening > freshReply ? 'rebuttal-fresh' : 'opening-fresh';
  const savePace = (minutes: LabState['dailyMinutes']) => void persist(() => saveLabPreferences(view, minutes, adult));
  const closeReview = () => { setReview(null); setRun(null); setError(''); };
  const clearMedia = () => { setMedia({}); home(); };
  return <div className="labs-shell">
    {preview && <p className="labs-banner"><strong>Local preview</strong> · Submitted text stays on this browser. No transcription or AI scoring.</p>}
    {error && <p className="labs-error labs-banner" role="alert">{error}</p>}
    {state.consent !== capabilities.notice ? <section className="labs-card labs-stack">
      <p className="labs-kicker"><FlaskConical size={17} />Rhetorica Labs · Private practice</p>
      <h1>Let’s find out how you think, speak, and argue.</h1>
      <p className="labs-muted">Make a case, then answer a counterpoint. Labs uses those responses to suggest one skill to practice next. No leaderboard and no overall speaking score.</p>
      <div className="labs-callout">{capabilities.notice} Submitted answers and feedback stay in Labs history until you delete them or they roll out of recent history. {preview ? 'Do not use a shared browser for private practice.' : 'Rhetorica does not store raw audio. Always review and correct your transcript before saving it.'}</div>
      <label className="labs-check"><input type="checkbox" checked={adult} onChange={e => setAdult(e.target.checked)} />I’m 18 or older.</label>
      <label className="labs-check"><input type="checkbox" checked={approved} onChange={e => setApproved(e.target.checked)} />I agree to the processing described above and won’t include sensitive personal details.</label>
      <div className="labs-actions"><button className={button} disabled={!adult || !approved || busy} onClick={() => savePace(state.dailyMinutes)}>{busy ? 'Saving…' : 'Enter Labs'}<ArrowRight size={17} /></button>{sample}</div>
      {!!state.attempts.length && <button className={secondary} disabled={busy} onClick={() => { if (window.confirm('Delete all Labs answers, feedback, and preferences? Your Rhetorica account and progress elsewhere will stay.')) void persist(() => deleteLabs(view), clearMedia); }}>Delete saved Labs data</button>}
    </section> : needsFocus ? <section className="labs-card labs-stack labs-focus">
      <p className="labs-kicker">Step 1 · Pick your goal</p><h1>What feels hard when you speak?</h1>
      <p className="labs-muted">Your goal changes the two prompts and helps us pick the drill after your assessment.</p>
      <LabFocusPicker value={focusChoice ?? state.focus} onChange={setFocusChoice} />
      <div className="labs-actions"><button className={button} disabled={busy || !(focusChoice ?? state.focus)} onClick={() => void persist(() => saveLabPreferences(view, state.dailyMinutes, adult, focusChoice ?? state.focus), () => { setChangingFocus(false); setAcceptedEntryFocus(true); setCalibration(true); })}>Continue to assessment<ArrowRight size={16} /></button>{sample}</div>
    </section> : run ? <LabTask key={run.key} run={run} focus={state.focus} startWithVoice={allowRecording} allowRecording={allowRecording} preview={preview} busy={busy} onBack={home} onSave={({ clip, speech, audioOnly, ...answer }) => void persist(async () => {
      const data = await submitLab(view, { exercise: run.exercise, parent: run.parent?.id, ...answer }, speech, audioOnly);
      if (mounted.current) {
        if (clip) setMedia(old => ({ ...Object.fromEntries(Object.entries(old).slice(-3)), [data.attempt.id]: { clip, speech } }));
        setRun(null); setReview(data.attempt);
      }
      return data;
  })} /> : review ? <LabReview attempt={review} previous={[...state.attempts].reverse().find(a => a.id !== review.id && a.exercise === review.exercise && a.focus === review.focus && a.phase === review.phase && a.version === review.version && a.at <= review.at)}
      first={state.attempts.find(a => a.id === review.parent)} diagnosticOpening={assessmentPair(state, review)?.opening}
      priorDiagnostic={isDiagnosticReply(review.exercise) ? priorAssessment(state, review) : undefined}
      media={media} ready={ready} next={chosen} freshNext={freshNext} canReply={!state.attempts.some(a => a.parent === review.id)} onStart={begin} onBack={closeReview} /> : calibration ? <section className="labs-card labs-stack">
      <button className={secondary} onClick={home}><ArrowLeft size={16} />Back to Labs</button>
      <p className="labs-kicker">Step 2 · {state.focus && LAB_FOCUS[state.focus].label}</p>
      <h1>{allowRecording ? 'Start with your voice.' : 'Start with two written answers.'}</h1>
      <p className="labs-muted">You’ll answer one prompt, then a follow-up. {preview ? 'Record both to get your replays and a practice suggestion. This preview won’t grade your voice.' : 'We’ll show the available feedback and a drill after both.'} {allowRecording ? 'The mic check is optional.' : 'Voice is not enabled here, so delivery stays unassessed.'}</p>
      {allowRecording ? <LabRecorder preview={preview} calibration disabled={false} onTranscript={() => {}} /> : <p className="labs-callout">Voice capture is not enabled in this pilot. You can complete the same check in writing.</p>}
      <div><button className={button} onClick={() => begin(opening ? 'rebuttal' : 'opening')}>{opening ? 'Continue to the counterargument' : 'Open the first prompt'}<ArrowRight size={17} /></button></div>
    </section> : <>
      <section className="labs-card labs-hero">
        <div>
          <p className="labs-kicker"><FlaskConical size={17} />Rhetorica Labs</p>
          <h1>{ready ? 'Give your next argument a better second take.' : 'Find the next thing to improve.'}</h1>
          <p className="labs-muted">{ready ? card?.focus ? `Your next focus: ${card.focus.label.toLowerCase()}. ${card.focus.target}` : learnerPick ? 'Start with the part that felt difficult on your last take.' : plan.reason : 'Make your case, handle a counterpoint, and get a practice plan based on what the check can actually tell us.'}</p>
          <div className="labs-actions">
            <button className={button} onClick={() => ready ? begin(pending ? pending.exercise : chosen, pending) : setCalibration(true)}>{ready ? 'Continue training' : opening ? 'Continue your assessment' : 'Start your assessment'}<ArrowRight size={17} /></button>
            {ready && <button className={secondary} onClick={() => begin(freshNext)}><RotateCcw size={16} />{freshNext === 'rebuttal-fresh' ? 'Resume the check' : freshReply >= 0 ? 'Repeat the alternate check' : 'Try a fresh check'}</button>}
            {pair && <button className={secondary} onClick={() => setReview(pair.followup)}>See my scorecard</button>}
            {sample}
            <button className={secondary} onClick={() => setChangingFocus(true)}>Change goal</button>
          </div>
        </div>
        <div className="labs-felix"><Mascot expression="thinking" size={110} /></div>
      </section>
      <div className="labs-grid">
        <section className="labs-card labs-stack">
          <p className="labs-kicker"><Target size={16} />Your training plan</p>
          <h2>{ready ? 'Practice what your test showed' : 'Start with two short prompts'}</h2>
          {ready ? <ol className="labs-list">{training.map(id => {
            const exercise = labExercise(id);
            const done = state.attempts.some(a => a.exercise === id && a.correct !== false);
            return <li key={id}><button className="labs-row" onClick={() => begin(id)}><span className="labs-node">{done ? <Check size={17} /> : <Target size={16} />}</span><span><strong>{exercise.title}</strong><small>{id === chosen ? `Recommended next · ${exercise.minutes} min` : done ? 'Completed · retry anytime' : `${exercise.minutes} min · ${exercise.skills.map(skill => LABS_SKILLS[skill].label).join(', ')}`}</small></span><ChevronRight size={17} /></button></li>;
          })}</ol> : <p className="labs-muted">{opening ? 'Your opening answer is saved. Finish by answering a counterpoint.' : 'Make a short opening argument, then respond to a specific concern. Neither response is timed if you choose to type.'}</p>}
          <fieldset className="labs-pace" disabled={busy}>
            <legend><Clock3 size={16} />Optional daily target</legend>
            <div className="labs-actions">{([2, 5, 10] as const).map(n => <button className={secondary} aria-pressed={state.dailyMinutes === n} key={n} onClick={() => savePace(n)}>{n} min</button>)}</div>
            <p className="labs-muted">Set a pace that works for you. No missed-day penalties.</p>
          </fieldset>
        </section>
        <section className="labs-card labs-stack">
          <p className="labs-kicker">What the evidence shows</p>
          <h2>Skill snapshot</h2>
          <dl className="labs-skills">{skillEntries.map(([skill, detail]) => <div key={skill}><dt>{detail.label}</dt><dd>{plan.latest.get(skill)?.level === 'shown' ? 'Shown in one answer' : plan.latest.has(skill) ? 'Practice next' : 'Not assessed'}</dd></div>)}<div><dt>Delivery</dt><dd>{card?.rows.find(r => r.id === 'delivery')?.rating?.points ? `${card.rows.find(r => r.id === 'delivery')!.rating!.points}/20 on your check` : 'Not assessed'}</dd></div></dl>
          <p className="labs-muted">These are observations from specific answers, not mastery ratings. {capabilities.feedback ? 'Correct your transcript before submitting so feedback is based on what you meant.' : 'Without AI assessment, written and spoken responses get a self-review checklist.'}</p>
        </section>
      </div>
      <section className="labs-card labs-stack">
        <p className="labs-kicker"><MessageSquare size={16} />Two-turn sparring</p>
        <h2>{sparringReady(state) ? 'Pick a debate topic' : 'Unlock sparring after the core drills'}</h2>
        <p className="labs-muted">{sparringReady(state) ? 'Make a short argument, then respond to a follow-up. When individual feedback is unavailable, Labs uses a standard practice question and labels it.' : 'Complete Build an Argument, Spot the Weakness, and Defend Your Position to open two-turn practice.'}</p>
        {sparringReady(state) ? <div className="labs-actions">
          {pending && <button className={button} onClick={() => begin(pending.exercise, pending)}>Resume saved debate<ArrowRight size={16} /></button>}
          {Object.values(EXERCISES).filter(isSparring).map(item => <button className={secondary} key={item.id} onClick={() => begin(item.id)}>{item.title}</button>)}
        </div> : <p className="labs-kicker"><Lock size={15} />{['build', 'spot', 'defend'].filter(id => state.attempts.some(a => a.exercise === id && a.correct !== false)).length} of 3 drills completed</p>}
      </section>
      <section className="labs-card labs-stack">
        <h2>Recent attempts</h2>
        {!state.attempts.length ? <p className="labs-muted">Your saved answers and retries will appear here.</p> : <ul className="labs-list">
          {[...state.attempts].reverse().slice(0, 6).map(a => <li key={a.id}><button className="labs-row" onClick={() => setReview(a)}><span className="labs-node"><MessageSquare size={16} /></span><span><strong>{a.phase === 'reply' ? `${labExercise(a.exercise).title} · reply` : labExercise(a.exercise).title}</strong><small>{date(a.at)} · {sourceName(a)}</small></span><ChevronRight size={17} /></button></li>)}
        </ul>}
        <details className="labs-data"><summary>Labs privacy & data</summary><p className="labs-muted">{capabilities.notice} This only affects Labs; your Rhetorica account and other progress stay unchanged.</p>
          {confirmation ? <div className="labs-actions"><button className={secondary} disabled={busy} onClick={() => void persist(() => deleteLabs(view), () => { clearMedia(); setConfirmation(false); setAdult(false); setApproved(false); })}>{busy ? 'Deleting…' : 'Confirm deletion of Labs data'}</button><button className={secondary} disabled={busy} onClick={() => setConfirmation(false)}>Cancel</button></div> : <button className={secondary} disabled={busy} onClick={() => setConfirmation(true)}>Delete Labs data</button>}
        </details>
      </section>
    </>}
  </div>;
}

function LabTask({ run, focus, startWithVoice, allowRecording, preview, busy, onBack, onSave }: { run: Run; focus?: GoalId; startWithVoice: boolean; allowRecording: boolean; preview: boolean; busy: boolean; onBack: () => void; onSave: (answer: Answer) => void }) {
  const base = forLabFocus(labExercise(run.exercise), focus);
  const task = run.parent ? replyTask(base, run.parent) : base;
  const [response, setResponse] = useState('');
  const [accepted, setAccepted] = useState<SpeechTranscript>();
  const [localTake, setLocalTake] = useState(false);
  const [reflection, setReflection] = useState<Reflection>();
  const [capture, setCapture] = useState<Media>({});
  const [recorder, setRecorder] = useState(startWithVoice && (task.kind === 'diagnostic' || task.id === 'delivery'));
  const last = useRef({ key: '', id: run.key });
  const showText = !recorder || !!accepted;
  const audioOnly = preview && recorder && localTake && !!capture.clip;
  const canSave = audioOnly || ((task.choices || showText) && response.trim().length >= 15);
  function save() {
    if (!canSave || busy) return;
    const answer = audioOnly ? '' : response.trim();
    const key = JSON.stringify([answer, audioOnly, reflection, accepted?.receipt]);
    if (last.current.key && last.current.key !== key) last.current = { key, id: crypto.randomUUID() };
    else last.current.key = key;
    onSave({ response: answer, id: last.current.id, reflection, audioOnly, speechReceipt: accepted?.receipt, ...(audioOnly || accepted ? { clip: capture.clip, speech: accepted?.speech ?? capture.speech } : {}) });
  }
  return <section className="labs-card labs-stack labs-focus">
    <div><button className={secondary} disabled={busy} onClick={() => { if ((!response.trim() && !capture.clip) || window.confirm('Leave this challenge? Your unsaved answer and recording will be discarded.')) onBack(); }}><ArrowLeft size={16} />Back to Labs</button></div>
    <p className="labs-kicker">{task.kind === 'diagnostic' ? isDiagnosticOpening(task.id) ? 'Assessment · 1 of 2' : 'Assessment · 2 of 2' : task.kind === 'sparring' ? run.parent ? 'Sparring · Turn 2 of 2' : 'Sparring · Turn 1 of 2' : `Practice drill · About ${task.minutes} min`}</p>
    <h1>{task.title}</h1>
    <p className="labs-prompt">{task.prompt}</p>
    {run.parent && <details><summary>{run.parent.question ? 'What the opponent is responding to' : 'Review your first turn'}</summary><blockquote className="labs-excerpt">{run.parent.question?.excerpt ?? run.parent.response}</blockquote><small>{run.parent.question ? 'AI follow-up, grounded in this excerpt' : 'Standard follow-up question · not AI-generated'}</small></details>}
    {!!task.skills.length && <p className="labs-muted"><strong>Focus:</strong> {task.skills.map(skill => LABS_SKILLS[skill].criterion).join(' ')}</p>}
    {task.choices ? <fieldset className="labs-options" disabled={busy}>
      <legend>Choose the strongest explanation</legend>
      {task.choices.map(option => <label key={option} className="labs-check"><input type="radio" name="labs-answer" checked={response === option} onChange={() => setResponse(option)} />{option}</label>)}
    </fieldset> : <>
      {allowRecording && <div><button className={secondary} aria-expanded={recorder} disabled={busy} onClick={() => { setLocalTake(false); setRecorder(value => !value); }}>{recorder ? accepted ? 'Hide recorder' : 'Use text instead' : 'Record instead of typing'}</button></div>}
      {recorder && <LabRecorder preview={preview} disabled={busy} used={!!accepted || audioOnly}
        beforeUse={() => preview || !response.trim() || window.confirm('Replace your typed draft with the transcript?')}
        onTranscript={value => { setResponse(value.transcript); setAccepted(value); }}
        onUseLocalTake={() => setLocalTake(true)}
        onClip={(clip, speech) => { setCapture(clip ? { clip, speech } : {}); if (!clip) { setAccepted(undefined); setLocalTake(false); } }} />}
      {audioOnly && <p className="labs-callout" role="status">Recording selected. You can continue without typing. The preview saves available timing observations, not the audio or a score.</p>}
      {accepted?.speech && <SpeechReplay review={accepted.speech} clip={capture.clip} title="Review timed transcript cues" />}
      {showText && <label className="labs-field"><span>{accepted ? 'Review your transcript' : 'Your answer'}</span><textarea value={response} onChange={e => setResponse(e.target.value)} maxLength={3500} disabled={busy} rows={6} placeholder="Start with the point you want the listener to take away." /><small>{accepted ? 'Correct any words we missed, then submit when ready.' : '15–3,500 characters.'} Raw audio is not saved.</small></label>}
      {task.kind === 'diagnostic' && <label className="labs-field"><span>How did that take feel? (Optional)</span><select value={reflection ?? ''} disabled={busy} onChange={event => setReflection(event.target.value ? event.target.value as Reflection : undefined)}><option value="">Skip this check-in</option>{Object.entries(REFLECTIONS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select><small>This helps choose a drill. It never changes your score.</small></label>}
    </>}
    <div><button className={button} disabled={busy || !canSave} onClick={save}>{busy ? 'Saving…' : audioOnly ? 'Save take and continue' : task.choices ? 'Check my answer' : 'Confirm and get feedback'}<ArrowRight size={16} /></button></div>
  </section>;
}

function sourceName(attempt: LabAttempt) { return attempt.source === 'rubric' ? 'Provisional rubric feedback' : attempt.source === 'recognition' ? 'Answer explained' : 'Self-review only'; }
function LabReview({ attempt, previous, first, diagnosticOpening, priorDiagnostic, media, ready, next, freshNext, canReply, onStart, onBack }: { attempt: LabAttempt; previous?: LabAttempt; first?: LabAttempt; diagnosticOpening?: LabAttempt; priorDiagnostic?: ReturnType<typeof assessmentPair>; media: Record<string, Media>; ready: boolean; next: string; freshNext: string; canReply: boolean; onStart: (id: string, parent?: LabAttempt) => void; onBack: () => void }) {
  const task = labExercise(attempt.exercise);
  const changes = previous ? labComparison(previous, attempt) : [];
  const opensAssessment = isDiagnosticOpening(task.id);
  const recordingPair = !!diagnosticOpening?.audioOnly && !!attempt.audioOnly;
  const hasTimeline = recordingPair && [diagnosticOpening.speech, attempt.speech].some(speech => speech?.timeline?.status === 'usable');
  const advance = opensAssessment ? counterFor(task.id) : next;
  const spar = isSparring(task);
  if (opensAssessment) return <section className="labs-card labs-stack labs-focus">
    <p className="labs-kicker"><Check size={16} />Assessment · First answer saved</p><h1>One more answer.</h1>
    <p className="labs-muted">The follow-up checks how you handle a response in the same situation. {attempt.audioOnly ? 'After the second take, you can replay both answers.' : 'Your feedback and practice recommendation come after both answers.'}</p>
    <div className="labs-actions"><button className={button} onClick={() => onStart(advance)}>Open the follow-up<ArrowRight size={16} /></button><button className={secondary} onClick={onBack}>Pause and go back</button></div>
  </section>;
  return <section className="labs-card labs-stack labs-focus labs-reveal">
    <div><button className={secondary} onClick={onBack}><ArrowLeft size={16} />Back to Labs</button></div>
    <p className="labs-kicker"><Check size={16} />Attempt saved · {sourceName(attempt)}</p>
    <h1>{recordingPair ? 'Your voice baseline' : diagnosticOpening ? 'Your Labs starting point' : attempt.correct === undefined ? attempt.phase === 'reply' ? 'Your debate recap' : 'Here’s what to work on' : attempt.correct ? 'You spotted the gap' : 'One example isn’t enough'}</h1>
    {diagnosticOpening && !recordingPair && <LabScorecard opening={diagnosticOpening} reply={attempt} previous={priorDiagnostic && buildScorecard(priorDiagnostic.opening, priorDiagnostic.followup)} />}
    {recordingPair && <p className="labs-muted">Both takes are below. Listen for where your main point starts. Timing markers show moments to review, not mistakes or a speaking grade.</p>}
    {!diagnosticOpening && attempt.ratings.length > 0 && <div className="labs-grid">{attempt.ratings.map(r => <article className="labs-evidence" key={r.skill}>
      <p className="labs-kicker">{LABS_SKILLS[r.skill].label} · {r.level === 'shown' ? 'Shown in this answer' : 'Practice this'}</p>
      <blockquote className="labs-excerpt">“{r.excerpt}”</blockquote><p>{r.note}</p>
    </article>)}</div>}
    {attempt.source === 'self-review' && <p className="labs-muted">{attempt.audioOnly ? 'This was a recording-only preview. No transcript or score was generated.' : `We didn’t rate ${diagnosticOpening ? 'the counterargument response' : 'this response'}. Use the checklist below to review your own answer.`}</p>}
    {diagnosticOpening && <SpeechReplay title="Opening · speech replay" clip={media[diagnosticOpening.id]?.clip} review={diagnosticOpening.speech ?? media[diagnosticOpening.id]?.speech} />}
    <SpeechReplay title={isDiagnosticReply(task.id) ? 'Counterargument · speech replay' : 'Speech replay'} clip={media[attempt.id]?.clip} review={attempt.speech ?? media[attempt.id]?.speech} />
    <div className="labs-callout"><strong>{attempt.source === 'recognition' ? 'Why this works' : 'Try this next'}</strong><p>{recordingPair ? hasTimeline ? 'Try one deliberate pause before your reason. Record a new take and listen for whether the reason is easier to pick out.' : 'The replay couldn’t map useful timing. Try another take in a quieter spot, and start with your main point.' : attempt.next}</p></div>
    {first && <details open><summary>Review both debate turns</summary><div className="labs-compare"><article><h3>Your opening</h3><p>{first.response}</p></article><article><h3>Your reply</h3><p>{attempt.response}</p></article></div><p className="labs-muted">Follow-up: {replyTask(task, first).prompt}</p></details>}
    {previous && !first && <details open><summary>Compare with your previous take</summary>
      <div className="labs-compare"><article><h3>Previous · {date(previous.at)}</h3><p>{previous.audioOnly ? 'Recording only · no transcript' : previous.response}</p></article><article><h3>This take · {date(attempt.at)}</h3><p>{attempt.audioOnly ? 'Recording only · no transcript' : attempt.response}</p></article></div>
      <p className="labs-muted">{changes.length ? `New evidence in this take: ${changes.join(', ')}. This doesn’t establish mastery.` : 'No change is verified by this comparison. Read both takes to decide what you’d keep.'}</p>
    </details>}
    <p className="labs-muted">No score is based on accent, stammering, or how nervous you sounded.</p>
    <div className="labs-actions">
      {spar && attempt.phase === 'first' && canReply ? <button className={button} onClick={() => onStart(task.id, attempt)}>Answer the opponent<ArrowRight size={16} /></button> : (ready || opensAssessment) && <button className={button} onClick={() => onStart(advance)}>{opensAssessment ? 'Open the counterargument' : `Next: ${labExercise(advance).title}`}<ArrowRight size={16} /></button>}
      <button className={secondary} onClick={() => onStart(task.id)}><RotateCcw size={16} />{spar ? 'Start a new debate' : 'Try another take'}</button>
      {ready && task.kind === 'practice' && <button className={secondary} onClick={() => onStart(freshNext)}>Check progress<ArrowRight size={16} /></button>}
    </div>
  </section>;
}
