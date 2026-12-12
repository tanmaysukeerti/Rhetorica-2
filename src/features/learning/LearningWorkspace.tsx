import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, BookOpen, Check, CheckCircle, Clock3, Flag, Lock, MessageCircle, MicOff, Play, RefreshCw, Settings, Target, X } from 'lucide-react';
import type { ActiveTab, UserProfile } from '../../types';
import { clearGoalSelection, loadGoalSelection } from './selection';
import EverydaySetup from './EverydaySetup';
import OnboardingJourney from './OnboardingJourney';
import PlanWeekPath from './PlanWeekPath';
import { buildPlanWeeks } from './planWeeks';
import { GOALS, goalName, goalOutcome, goalSkills } from './goals';
import Navigation from '../../components/Navigation';
import Mascot from '../../components/Mascot';
import { DebateProvider } from '../../contexts/DebateContext';
import { deleteLearningHistory, enableLocalLearningPreview, learningAction, loadLearning } from './client';
import { getTask, promptFor, tasksForGoal, TRACKS } from './curriculum';
import { chooseTask, dueChecks, localDay, readyToPractice, skillStatus } from './engine';
import { SKILLS, SKILL_LABELS, TRACK_IDS, type Attempt, type Budget, type Draft, type LearnerGoal, type LearningSnapshot, type Mode, type TrackId } from './model';

// These are the existing app's colors, type weights, rounded cards, and raised buttons.
const card = 'bg-white rounded-3xl border-2 border-[#E5E7EB] border-b-4 p-6';
const primary = 'inline-flex items-center justify-center gap-2 bg-[#A855F7] hover:bg-[#9333EA] text-white font-black text-xs uppercase tracking-wide px-6 py-3.5 rounded-2xl shadow-[0_4px_0_#7E22CE] active:translate-y-1 active:shadow-none transition-all disabled:opacity-50 disabled:cursor-not-allowed';
const secondary = 'inline-flex items-center justify-center gap-2 border-2 border-[#E5E7EB] border-b-4 bg-white hover:border-[#D8B4FE] text-gray-600 font-extrabold text-xs px-4 py-3 rounded-2xl disabled:opacity-50';
const input = 'w-full bg-gray-50 border-2 border-[#E5E7EB] rounded-2xl px-4 py-3 text-sm font-semibold focus:outline-none focus:border-[#A855F7]';
const label = 'block text-xs font-extrabold text-gray-600 space-y-2';
const dateLabel = (value: string) => new Date(value).toLocaleDateString('en', { day: 'numeric', month: 'short', year: 'numeric' });
const trackIcons = { foundations: BookOpen, debate: MessageCircle, mun: Flag, articulation: MicOff };
const Labs = React.lazy(() => import('../labs/Labs'));

export default function LearningWorkspace({ user, onLogout }: { user: UserProfile; onLogout: () => void }) {
  const [voiceEntry, setVoiceEntry] = useState(false);
  const [snapshot, setSnapshot] = useState<LearningSnapshot | null>(null);
  const [tab, setTab] = useState<ActiveTab>('home');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [sessionOpen, setSessionOpen] = useState(false);
  const [legacyResume, setLegacyResume] = useState(false);
  const [editingGoal, setEditingGoal] = useState(false);
  const [resultsOpen, setResultsOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [deleteConfirmed, setDeleteConfirmed] = useState(false);
  const [lastAttempt, setLastAttempt] = useState<Attempt | null>(null);
  const mounted = useRef(true);
  const actionInFlight = useRef(false);
  useEffect(() => {
    mounted.current = true;
    loadLearning().then(value => { if (mounted.current) { setSnapshot(value); const pending = loadGoalSelection(); if (pending && value.state.goal?.goalId !== pending) setEditingGoal(true); } }).catch(e => { if (mounted.current) setError(e.message); });
    return () => { mounted.current = false; };
  }, []);

  async function act(action: string, payload: Record<string, unknown> = {}) {
    if (actionInFlight.current) return false;
    actionInFlight.current = true;
    setBusy(true); setError('');
    try {
      const draft = snapshot?.state.draft;
      const body = action === 'goal' ? { ...payload, goal: { ...(payload.goal as LearnerGoal), consent: { ...(payload.goal as LearnerGoal).consent, notice: snapshot?.access.providerNotice } } } : payload;
      const result = await learningAction(action, { ...(draft ? { sessionId: draft.id, index: draft.index, stage: draft.stage } : {}), ...body });
      if (!mounted.current) return false;
      setSnapshot(old => old ? { state: result.state, access: result.access, attempts: result.attempt && !old.attempts.some(a => a.id === result.attempt!.id) ? [...old.attempts, result.attempt] : old.attempts } : null);
      if (result.attempt) setLastAttempt(result.attempt);
      if (action === 'goal') clearGoalSelection();
      if (action === 'next' && !result.state.draft && result.state.screeningComplete && draft?.mode === 'screening') { setSessionOpen(false); setResultsOpen(true); }
      return true;
    } catch (e) { if (mounted.current) setError(e instanceof Error ? e.message : 'Your work could not be saved. Please retry.'); return false; }
    finally { actionInFlight.current = false; if (mounted.current) setBusy(false); }
  }
  async function start(mode: Mode, taskId?: string) {
    if (snapshot?.state.draft) { resume(); return; }
    if (await act('start', { mode, taskId })) { setLastAttempt(null); setSessionOpen(true); setResultsOpen(false); }
  }
  function resume() {
    setEditingGoal(false);
    setLegacyResume(true);
    const draft = snapshot?.state.draft;
    setLastAttempt(draft ? snapshot!.attempts.find(a => a.id === `${draft.id}-${draft.index}-${draft.stage}`) ?? null : null);
    setSessionOpen(true); setResultsOpen(false);
  }
  function navigate(next: ActiveTab) { setTab(next); setSessionOpen(false); setResultsOpen(false); }

  if (!snapshot) return <div className="min-h-screen bg-[#EEF2F6] flex items-center justify-center p-6"><div className={`${card} max-w-lg text-center space-y-4`}><Mascot size={130} expression="thinking" /><h1 className="text-xl font-black">{error ? 'Your learning profile is not available yet' : 'Getting your learning path ready…'}</h1><p className="text-sm text-gray-500 font-semibold" role="status">{error || 'Your existing account and history stay unchanged.'}</p>{error && <>{['localhost', '127.0.0.1'].includes(location.hostname) && <div><button className={primary} onClick={async () => { setError(''); try { enableLocalLearningPreview(); setSnapshot(await loadLearning()); } catch (e) { setError(e instanceof Error ? e.message : 'Local preview could not open.'); } }}>Try the local test & plan</button><p className="text-xs font-semibold text-gray-400 mt-2">Separate browser-only preview. No cloud writes or AI scoring.</p></div>}<button className={secondary} onClick={() => location.reload()}>Try again</button><button className={secondary} onClick={onLogout}>Sign out</button></>}</div></div>;
  const { state, access } = snapshot;
  const goal = state.goal;
  if (voiceEntry && goal?.goalId) return <main className="min-h-screen bg-[#EEF2F6] p-4 sm:p-8">
    <div className="mx-auto mb-4 max-w-5xl"><button className={secondary} onClick={() => setVoiceEntry(false)}><ArrowLeft size={16} />Back to learning setup</button></div>
    <React.Suspense fallback={<p role="status">Opening voice assessment…</p>}><Labs initialFocus={goal.goalId} /></React.Suspense>
  </main>;
  const introDone = !!goal?.goalId && (state.introCompletedFor ?? []).includes(goal.goalId);
  const nextTask = chooseTask(state);
  const checks = dueChecks(state);
  const demonstrated = SKILLS.filter(skill => skillStatus(state, skill).demonstrated).length;
  const notices = <>
    {error && <div className="rounded-2xl border-2 border-rose-200 bg-rose-50 text-rose-700 text-sm font-bold p-4 mb-5" role="alert">{error}<button className="ml-3 underline" onClick={() => setError('')}>Dismiss</button></div>}
    {access.preview && <p className="bg-[#F3E8FF] border-2 border-[#D8B4FE] text-purple-800 rounded-2xl px-4 py-3 text-xs font-semibold mb-5">Local preview: scenario answers are checked against their answer keys. Written responses get a self-review guide, not AI scoring. No speech ability or mastery is inferred.</p>}
  </>;

  if (!goal || (!goal.goalId && !legacyResume) || editingGoal || (goal.goalId && introDone && !goal.preferencesComplete)) {
    return <main className="min-h-screen bg-[#F9FAFB] p-4 text-[#1F2937] sm:p-8">
      <OnboardingJourney step={introDone ? 1 : 0}>
        {notices}
        {state.draft && <div className={card}>
          <p className="mb-3 text-sm font-bold">Your unfinished session is saved. Resume it or discard it before changing focus.</p>
          <div className="flex flex-wrap gap-3">
            <button className={secondary} onClick={resume}>Resume saved session</button>
            <button className={secondary} disabled={busy} onClick={() => { if (window.confirm('Discard this unfinished session? Submitted history remains saved.')) void act('discard'); }}>Discard unfinished session</button>
          </div>
        </div>}
        <EverydaySetup afterIntro={introDone} editing={editingGoal && !!goal?.goalId} initial={goal} notice={access.providerNotice} busy={busy}
          onCancel={editingGoal && goal?.goalId ? () => setEditingGoal(false) : onLogout}
          onSave={async value => {
            if (await act('goal', { goal: value })) {
              setEditingGoal(false);
              setSessionOpen(false);
              setResultsOpen(false);
            }
          }} />
      </OnboardingJourney>
    </main>;
  }

  if (goal.goalId && (!introDone || !state.screeningComplete)) {
    const mode = introDone ? 'screening' : 'intro';
    const journeyStep = introDone ? 1 : 0;
    return <main className="min-h-screen bg-[#F9FAFB] p-4 text-[#1F2937] sm:p-8">
      <OnboardingJourney key={sessionOpen ? 'questions' : 'overview'} step={journeyStep}>
        {notices}
        {state.draft && sessionOpen ? <TaskSession
          key={`${state.draft.id}:${state.draft.index}:${state.draft.stage}`}
          draft={state.draft} budget={goal.budget} busy={busy} result={lastAttempt} onAction={act}
          onPause={() => setSessionOpen(false)}
          onNext={async () => { if (await act('next')) setLastAttempt(null); }}
          onEnd={() => {}}
        /> : <section className={`${card} space-y-5`}>
          <div className="flex items-center gap-4">
            <Mascot expression="thinking" size={85} />
            <div>
              <p className="text-xs font-black uppercase tracking-wide text-purple-800">{goalName(goal)}</p>
              <h1 className="mt-1 text-2xl font-black sm:text-3xl">{introDone ? 'Let’s find your starting point' : 'Let’s try one together'}</h1>
            </div>
          </div>
          <p className="text-sm font-semibold text-gray-700">{introDone ? 'Three quick choices, then one short answer in your own words. We’ll use your responses to pick what you practice first.' : 'Pick a response to an everyday situation, see why it works, then try the tip in your own words. This is practice, not a test.'}</p>
          <p className="flex items-center gap-2 rounded-2xl bg-purple-50 p-3 text-sm font-bold text-purple-900">
            <Clock3 size={18} aria-hidden="true" />{introDone ? 'About 3–5 minutes' : 'About 1–2 minutes'} · Untimed · Save and pause anytime
          </p>
          {introDone && <p className="text-xs font-semibold text-gray-600">Everything is written. This check won’t rate your voice or tell you how good a speaker you are.</p>}
          <div className="flex flex-wrap gap-3">
            {!state.draft && <button className={primary} disabled={busy} onClick={() => setVoiceEntry(true)}>Start voice assessment<ArrowRight size={16} /></button>}
            <button className={state.draft ? primary : secondary} disabled={busy} onClick={() => start(mode)}>{busy ? 'Opening…' : state.draft ? 'Resume saved session' : introDone ? 'Take the written check instead' : 'Try a written warm-up instead'}<ArrowRight size={16} /></button>
            <button className={secondary} disabled={busy} onClick={() => setEditingGoal(true)}>{introDone ? 'Edit goal or pace' : 'Change focus'}</button>
            {state.draft && <button className={secondary} disabled={busy} onClick={() => { if (window.confirm('Discard this unfinished session? Submitted history remains saved.')) void act('discard'); }}>Discard saved session</button>}
          </div>
          <button className="min-h-11 text-sm font-bold text-gray-600 underline" disabled={busy} onClick={onLogout}>Sign out</button>
        </section>}
      </OnboardingJourney>
    </main>;
  }

  const content = sessionOpen && state.draft ? <TaskSession
    key={`${state.draft.id}:${state.draft.index}:${state.draft.stage}`}
    draft={state.draft} budget={goal.budget} busy={busy} result={lastAttempt}
    previous={snapshot.attempts.find(a => a.id === `${state.draft!.id}-${state.draft!.index}-attempt`)}
    onAction={act} onPause={() => setSessionOpen(false)}
    onNext={async () => { if (await act('next')) setLastAttempt(null); }}
    onEnd={async () => { if (await act('end')) setSessionOpen(false); }}
  /> : resultsOpen ? <OnboardingJourney step={2}><TestResults snapshot={snapshot} onPlan={() => { setResultsOpen(false); setTab('leaderboard'); }} onContinue={() => start('assessment')} busy={busy} /></OnboardingJourney> : tab === 'labs' ? <React.Suspense fallback={<p role="status">Opening Labs…</p>}><Labs /></React.Suspense> : tab === 'home' ? <div className="grid grid-cols-1 lg:grid-cols-12 gap-8" id="hometab_container">
    <div className="lg:col-span-8 flex flex-col items-center" id="learning_path_column">
      <div className={`${card} w-full mb-6 flex flex-col md:flex-row justify-between gap-4`} id="course_banner"><div><span className="text-[10px] font-black uppercase tracking-widest text-[#F97316]">Your learning path</span><h2 className="text-2xl font-black text-[#A855F7]">{goalName(goal)}</h2><p className="text-xs text-gray-500 font-semibold mt-2">{(goal.goalId ? GOALS[goal.goalId].description : 'Previous learning path · choose an everyday focus when ready.')}</p></div><span className="self-start bg-[#F3E8FF] text-[#A855F7] border-2 border-[#D8B4FE] px-4 py-2 rounded-2xl font-black text-xs">{goal.budget} MIN / DAY</span></div>
      <section className={`${card} w-full border-purple-200 mb-8`} id="diagnostic_test_card"><div className="flex items-start gap-4"><div className="rounded-2xl bg-[#F3E8FF] p-3 text-[#A855F7]"><Target size={25} /></div><div className="flex-1"><p className="text-[10px] font-black uppercase tracking-widest text-[#F97316]">{state.screeningComplete ? 'Your starting point is saved' : 'Start here · your diagnostic test'}</p><h3 className="text-xl font-black mt-1">{state.screeningComplete ? 'Your test. Your plan.' : 'Let’s find what you actually need.'}</h3><p className="text-xs font-semibold text-gray-500 mt-2">{state.screeningComplete ? 'Review your screening signals and the practice path built from them. Speech clarity and pacing still need speaking evidence.' : 'Three track-relevant scenarios, then one response in your own words. About 3–5 minutes; save and resume any time.'}</p><div className="flex flex-wrap gap-3 mt-5"><button className={primary} disabled={busy} onClick={() => state.draft ? resume() : state.screeningComplete ? setResultsOpen(true) : start('screening')}>{state.draft ? 'Resume saved session' : state.screeningComplete ? 'See my test results' : 'Take my test'}<ArrowRight size={16} /></button><button className={secondary} onClick={() => navigate('leaderboard')}>My personal plan</button></div></div></div></section>
      <div className="relative flex flex-col items-center py-4 w-full max-w-md isolate" id="skill_tree_path"><div className="absolute top-10 bottom-10 w-2.5 bg-[#E5E7EB] rounded-full -z-10" />{tasksForGoal(goal).map((task, index) => {
        const ready = state.screeningComplete && readyToPractice(state, task);
        const mastered = skillStatus(state, task.skill).demonstrated;
        const attempted = snapshot.attempts.some(a => a.taskId === task.id && a.mode === 'practice');
        const offset = index % 3 === 0 ? '' : index % 3 === 1 ? 'translate-x-6 md:translate-x-12' : '-translate-x-6 md:-translate-x-12';
        return <div className={`flex flex-col items-center my-8 relative ${offset}`} key={task.id}>
          <button disabled={!ready || busy} aria-label={`${ready ? 'Practice' : 'Locked'}: ${task.title}`} onClick={() => start('practice', task.id)} className={`h-20 w-20 rounded-full flex items-center justify-center border-4 transition-all hover:-translate-y-0.5 active:translate-y-1 ${mastered ? 'bg-[#22C55E] border-green-200 text-white shadow-3d-green' : ready ? 'bg-[#A855F7] border-[#D8B4FE] text-white shadow-3d-purple' : 'bg-gray-200 border-gray-300 text-gray-400 cursor-not-allowed'}`}>{mastered ? <Check size={32} /> : ready ? <Play size={28} className="fill-white ml-1" /> : <Lock size={25} />}</button>
          <span className="bg-white border-2 border-[#E5E7EB] text-[9px] font-black uppercase px-3 py-1 rounded-full text-gray-500 -mt-1 z-10">Lesson {index + 1}</span><div className="mt-3 text-center max-w-48"><h4 className="font-black text-xs uppercase text-[#1F2937]">{task.title}</h4><p className="text-[9px] font-bold text-gray-400 mt-1">{mastered ? 'Demonstrated with evidence' : !state.screeningComplete ? 'Take your test first' : !ready ? `First: ${task.prerequisites.map(s => SKILL_LABELS[s]).join(', ')}` : attempted ? 'Keep practicing · evidence pending' : task.id === nextTask.id ? 'Recommended next' : 'Ready to practice'}</p></div>
        </div>;
      })}</div>
    </div>
    <aside className="lg:col-span-4 space-y-6" id="dashboard_side_column"><div className={`${card} flex flex-col items-center text-center`}><Mascot expression={state.screeningComplete ? 'happy' : 'thinking'} outfit={user.stats.foxOutfit || 'classic'} size={130} speechBubble={state.screeningComplete ? 'Your plan starts with what the evidence says. Let’s improve one useful skill at a time!' : 'Take your test first! Your answers will help us find a good place to start.'} /><h4 className="font-extrabold text-sm mt-3 uppercase">Felix the Fox</h4><span className="text-[9px] font-black text-gray-400 uppercase tracking-widest">Your practice coach</span></div>
      <div className={`${card} space-y-3`}><h3 className="font-black uppercase text-sm flex gap-2"><Clock3 size={18} className="text-[#F97316]" />Your daily commitment</h3><p className="text-3xl font-black text-[#A855F7]">{goal.budget} minutes</p><p className="text-xs font-semibold text-gray-500">{goal.budget === 2 ? 'One attempt, one correction, one brief retry.' : goal.budget === 5 ? 'Learn from an example, attempt, get feedback, and retry.' : 'Learn, attempt, retry, then apply it to a new situation.'}</p><button className={secondary} onClick={() => setEditingGoal(true)}>Change goal or time</button></div>
      <div className={`${card} space-y-3`}><h3 className="font-black text-sm uppercase flex gap-2"><Target size={18} className="text-[#A855F7]" />Your next target</h3><p className="text-xs font-semibold text-gray-500">{nextTask.objective}</p><button className={primary} onClick={() => navigate('leaderboard')}>Open my plan<ArrowRight size={15} /></button></div>
    </aside>
  </div> : tab === 'leaderboard' ? <PersonalPlan snapshot={snapshot} busy={busy} onAction={act} onStart={() => start(state.screeningComplete ? 'practice' : 'screening')} onEdit={() => setEditingGoal(true)} /> : tab === 'lessons' ? <div className="space-y-6"><Heading title="Practice what you need." subtitle="Your new syllabus, with a purpose for every exercise. Everyday situations, not academic tracks or unrelated points." /><div className="grid md:grid-cols-3 gap-4">{([['assessment', 'Full assessment', '10–15 minutes · common skills + your track'], ['weekly', 'Weekly check', 'About 5 minutes · a fresh, uncoached prompt'], ['monthly', 'Four-week review', '10–15 minutes · can be split across sittings']] as const).map(([mode, title, description]) => <button key={mode} className={`${card} text-left hover:border-purple-300 disabled:opacity-50`} disabled={busy || !state.screeningComplete} onClick={() => start(mode)}><Target className="text-[#A855F7] mb-3" size={24} /><h3 className="font-black">{title}</h3><p className="text-xs font-semibold text-gray-500 mt-2">{description}</p><p className="text-[10px] font-black uppercase text-[#F97316] mt-4">{access.tier === 'free' ? 'Paid plan required · purchases disabled' : mode === 'weekly' && checks.weekly || mode === 'monthly' && checks.monthly ? 'Due for a check' : 'Available'}</p></button>)}</div>{tasksForGoal(goal).map(task => {
    const ready = state.screeningComplete && readyToPractice(state, task);
    return <article className={`${card} flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5`} key={task.id}><div><span className="text-[10px] uppercase font-black tracking-wider text-[#F97316]">{SKILL_LABELS[task.skill]} · {task.goalId ? GOALS[task.goalId].name : 'Historical practice'}</span><h3 className="font-black text-lg mt-1">{task.title}</h3><p className="text-xs font-semibold text-gray-500 mt-2">{task.objective}</p><p className="text-[10px] font-bold text-gray-400 mt-2">{ready ? `${goal.budget} minutes · preparation and feedback included` : !state.screeningComplete ? 'Complete your test first' : `Prerequisites: ${task.prerequisites.map(s => SKILL_LABELS[s]).join(', ')}`} · Draft curriculum</p></div><button className={ready ? primary : secondary} disabled={busy || !ready} onClick={() => start('practice', task.id)}>{ready ? <Play size={16} /> : <Lock size={16} />}Practice</button></article>;
  })}<Notice>Live spoken coaching and recording are not enabled. Written tasks do not assess vocal clarity or pacing.</Notice></div> : <Progress snapshot={snapshot} />;

  return <DebateProvider user={user} onUpdateStats={() => {}}><div className="min-h-screen bg-[#EEF2F6] text-gray-800 font-sans flex flex-col lg:flex-row">
    <Navigation activeTab={tab} setActiveTab={navigate} user={user} onLogout={onLogout} learning={{ track: goalName(goal), budget: goal.budget, demonstrated, practiceDays: state.practiceDays.length }} />
    <main id="main_content_area" className="flex-1 lg:pl-64 pt-16 sm:pt-20 lg:pt-8 pb-20 sm:pb-8 min-h-screen">
      <div className="max-w-6xl mx-auto px-4 md:px-6"><div className="flex justify-end items-center gap-3 mb-5"><span className="hidden sm:inline-flex items-center gap-2 bg-white px-4 py-2 rounded-full border border-gray-100 text-xs font-extrabold"><Clock3 size={15} className="text-[#F97316]" />{goal.budget} min/day<span className="text-[#A855F7] ml-2">{demonstrated} skills demonstrated</span></span><button className="flex items-center gap-2 bg-white px-4 py-2 rounded-full border border-gray-100 shadow-sm" aria-label="Account settings" onClick={() => setSettingsOpen(true)}><span className="h-7 w-7 bg-[#A855F7] rounded-lg text-white font-black text-xs flex items-center justify-center">{user.username[0]?.toUpperCase()}</span><span className="text-xs font-bold">{user.username}</span><Settings size={15} className="text-gray-400" /></button></div>{notices}{state.draft && !sessionOpen && <div className="flex flex-wrap items-center gap-3 mb-5 p-4 bg-white border-2 border-purple-200 rounded-2xl"><span className="text-xs font-bold flex-1">Your unfinished {state.draft.mode === 'screening' ? 'test' : 'session'} is saved.</span><button className={secondary} onClick={resume}>Resume</button><button className="text-xs font-bold underline text-gray-500" disabled={busy} onClick={async () => { if (window.confirm('Discard this unfinished session? Submitted responses stay in Progress. A started free sample remains used.')) { if (await act('discard')) setLastAttempt(null); } }}>Discard session</button></div>}{content}<footer className="text-center py-8 text-xs text-gray-400 font-medium">Rhetorica · Your original practice room. A learning path built around you.</footer></div>
    </main>
    {settingsOpen && <div className="fixed inset-0 bg-gray-900/70 z-50 flex items-center justify-center p-4"><section className={`${card} max-w-lg max-h-[90vh] overflow-auto w-full relative`} role="dialog" aria-modal="true" aria-labelledby="learning-settings-title"><button autoFocus className="absolute top-4 right-4 p-2" onClick={() => setSettingsOpen(false)} aria-label="Close settings"><X size={20} /></button><h2 id="learning-settings-title" className="font-black text-xl pr-8">Your learning account</h2><p className="text-xs font-semibold text-gray-500 mt-4">{access.providerNotice}</p><p className="text-xs font-semibold text-gray-500 mt-3">Recording is disabled. Your legacy activity stays separate and is not proof of speaking ability.</p><label className="flex gap-3 text-xs font-semibold text-gray-600 my-6"><input type="checkbox" checked={deleteConfirmed} onChange={e => setDeleteConfirmed(e.target.checked)} />Permanently delete my new learning history, responses, and plan. Keep my original account.</label><button className={secondary} disabled={!deleteConfirmed || busy} onClick={async () => { setBusy(true); try { setSnapshot(await deleteLearningHistory()); setSettingsOpen(false); setDeleteConfirmed(false); setSessionOpen(false); setResultsOpen(false); setLastAttempt(null); } catch (e) { setError(e instanceof Error ? e.message : 'Deletion failed; retry.'); } finally { setBusy(false); } }}>Delete learning history</button><button className={`${secondary} ml-2`} onClick={onLogout}>Sign out</button></section></div>}
  </div></DebateProvider>;
}

function Notice({ children }: { children: React.ReactNode }) { return <div className="rounded-2xl border-2 border-[#D8B4FE] bg-[#F3E8FF] p-4 text-xs text-purple-800 font-semibold">{children}</div>; }
function Heading({ title, subtitle }: { title: string; subtitle: string }) { return <div className="mb-6"><h1 className="text-2xl md:text-3xl font-black text-[#1F2937]">{title}</h1><p className="text-sm text-gray-500 font-semibold mt-2">{subtitle}</p></div>; }

function TaskSession({ draft, budget, busy, result, previous, onAction, onPause, onNext, onEnd }: { draft: Draft; budget: Budget; busy: boolean; result: Attempt | null; previous?: Attempt; onAction: (action: string, payload?: Record<string, unknown>) => Promise<boolean>; onPause: () => void; onNext: () => void; onEnd: () => void }) {
  const answerKey = `${draft.index}:${draft.stage}`;
  const storageKey = `rhetorica_unsaved_${draft.id}_${answerKey}`;
  const [response, setResponse] = useState(() => draft.answers[answerKey] ?? sessionStorage.getItem(storageKey) ?? '');
  const [seconds, setSeconds] = useState(draft.elapsedSeconds);
  const showClock = draft.mode !== 'intro' && draft.mode !== 'screening';
  const secondsRef = useRef(draft.elapsedSeconds);
  const taskRef = draft.tasks[draft.index];
  const task = getTask(taskRef.taskId);
  const variant = draft.stage === 'transfer' ? (taskRef.variant + 1) % 3 : taskRef.variant;
  const practice = draft.mode === 'practice';
  const estimate = practice ? budget * 60 : draft.mode === 'screening' ? 300 : draft.mode === 'weekly' ? 300 : 900;
  useEffect(() => { const timer = window.setInterval(() => { if (document.visibilityState === 'visible') { secondsRef.current += 1; if (showClock) setSeconds(secondsRef.current); } }, 1000); return () => clearInterval(timer); }, [showClock]);
  const save = async () => { const saved = await onAction('draft', { response, elapsedSeconds: secondsRef.current }); if (saved) sessionStorage.removeItem(storageKey); return saved; };
  return <section className="max-w-3xl mx-auto space-y-5" id="personal_assessment"><div className="flex justify-between items-center gap-3"><button className={secondary} disabled={busy} onClick={async () => { if (await save()) onPause(); }}><ArrowLeft size={15} />Save & pause</button><span className="text-xs font-black text-gray-500">{draft.mode === 'intro' ? 'About 1–2 min · untimed' : draft.mode === 'screening' ? 'About 3–5 min · untimed' : `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`}</span></div><div className="bg-gray-200 h-3.5 rounded-full overflow-hidden" role="progressbar" aria-label={draft.mode === 'intro' ? 'Warm-up progress' : 'Session progress'} aria-valuemin={0} aria-valuemax={draft.tasks.length} aria-valuenow={draft.index}><div className="h-full bg-[#A855F7] rounded-full transition-all" style={{ width: `${draft.index / draft.tasks.length * 100}%` }} /></div>
    <div className="flex items-center gap-4"><Mascot expression={result ? 'happy' : 'thinking'} size={85} /><div><p className="text-[10px] font-black text-[#F97316] uppercase tracking-widest">{draft.mode === 'intro' ? 'Your opening challenge' : draft.mode === 'screening' ? 'Your diagnostic test' : practice ? 'Focused practice' : 'Your assessment'} · {draft.index + 1} of {draft.tasks.length}</p><h1 className="text-2xl font-black mt-1">{task.title}</h1><p className="text-xs font-bold text-gray-400 mt-1">{draft.stage === 'retry' ? 'Retry · improve one thing' : draft.stage === 'transfer' ? 'A new situation · no example' : task.responseType === 'choice' ? 'Scenario recognition · not a speaking score' : 'Your own words · content and organization only'}</p></div></div>
    {showClock && seconds >= estimate && <Notice>You’ve reached the time estimate. Save and pause, or continue if you choose. {practice && <button className="underline font-black ml-2" onClick={async () => { if (await save()) onEnd(); }}>Finish for today</button>}</Notice>}
    {draft.stage === 'retry' && previous && <aside className={`${card} bg-purple-50`}><p className="text-[10px] font-black text-[#A855F7] uppercase">Your first attempt</p><p className="text-sm font-semibold text-gray-600 mt-2 whitespace-pre-wrap">{previous.response}</p><p className="text-xs font-bold text-purple-700 mt-3">{previous.feedback}</p></aside>}
    {practice && budget >= 5 && draft.stage === 'attempt' && <aside className={`${card} border-purple-200`}><h3 className="text-sm font-black text-[#A855F7]">Learn from an example</h3><p className="text-sm text-gray-600 font-semibold mt-3">{task.example}</p></aside>}
    <div className={card}><p className="text-xs font-semibold text-gray-500 mb-4">{task.track === 'mun' ? getTask('mun-position').brief : task.brief}</p><h2 className="font-extrabold text-base leading-relaxed">{promptFor(task, variant)}</h2></div>
    {task.responseType === 'choice' ? <fieldset className="space-y-3" disabled={busy || !!result}><legend className="text-xs font-black text-gray-500 mb-3">Choose the strongest response</legend>{task.choices!.map((option, index) => <label key={option} className={`flex items-start gap-4 rounded-2xl border-2 border-b-4 p-4 cursor-pointer font-bold text-sm ${response === option ? 'bg-[#F3E8FF] border-[#D8B4FE] text-purple-800' : 'bg-white border-[#E5E7EB] text-gray-600'}`}><input className="mt-1 accent-purple-500" type="radio" name={`answer-${draft.id}-${draft.index}`} checked={response === option} onChange={() => { setResponse(option); sessionStorage.setItem(storageKey, option); }} /><span><span className="text-gray-400 mr-2">{String.fromCharCode(65 + index)}.</span>{option}</span></label>)}</fieldset> : <label className={label}><span>{draft.stage === 'retry' ? 'Your improved response' : 'Write your response'}</span><textarea className={`${input} bg-white min-h-44`} rows={6} maxLength={6000} disabled={busy || !!result} value={response} onChange={e => { setResponse(e.target.value); sessionStorage.setItem(storageKey, e.target.value); }} placeholder="Make your point in your own words. No specialist vocabulary needed." /><span className="flex flex-wrap justify-between gap-2 text-xs text-gray-600"><span>At least 15 characters · text only</span><span>{response.length}/6,000</span></span></label>}
    {result ? <div className={`${card} border-purple-200 space-y-4`} role="status"><h3 className="font-black text-[#A855F7]">{result.source === 'guided-practice' ? 'Guided practice · not an assessment' : result.source === 'objective-check' ? 'What this answer tells us' : (result.source === 'preview' || result.source === 'self-review') ? 'Self-review · not an AI score' : 'Your provisional feedback'}</h3><p className="text-sm font-semibold text-gray-600">{result.feedback}</p>{result.ratings.map(r => <p className="text-xs font-bold text-gray-500" key={r.skill}>{SKILL_LABELS[r.skill]}: {result.source === 'objective-check' ? 'scenario recognition only' : 'provisional evidence'}. Next: {r.nextStep}</p>)}<button className={primary} disabled={busy} onClick={onNext}>{practice && draft.stage === 'attempt' ? 'Try again with feedback' : practice && draft.stage === 'retry' && budget === 10 ? 'Try a new situation' : draft.index + 1 === draft.tasks.length ? draft.mode === 'intro' ? 'Choose my practice pace' : draft.mode === 'screening' ? 'See my starting point' : 'Finish session' : draft.mode === 'intro' ? 'Try it in my own words' : 'Next question'}<ArrowRight size={16} /></button></div> : <div className="flex flex-wrap gap-3"><button className={primary} disabled={busy || (task.responseType === 'choice' ? !response : response.trim().length < 15)} onClick={async () => { if (await onAction('submit', { response, elapsedSeconds: secondsRef.current })) sessionStorage.removeItem(storageKey); }}>{busy ? 'Checking…' : task.responseType === 'choice' ? 'Check my answer' : 'Submit my response'}<ArrowRight size={16} /></button><button className={secondary} disabled={busy} onClick={save}>Save draft</button></div>}
  </section>;
}

function TestResults({ snapshot, onPlan, onContinue, busy }: { snapshot: LearningSnapshot; onPlan: () => void; onContinue: () => void; busy: boolean }) {
  const { state, attempts } = snapshot;
  const relevant = attempts.filter(a => a.mode === 'screening' && (state.goal!.goalId ? getTask(a.taskId).goalId === state.goal!.goalId : getTask(a.taskId).track === state.goal!.track || a.taskId === 'diagnostic-reason'));
  const observed = goalSkills(state.goal!).map(skill => ({ skill, ...skillStatus(state, skill) })).filter(s => s.latest);
  const next = chooseTask(state);
  const observation = observed.find(s => s.latest?.level === 1) ?? observed[0];
  return <div className="space-y-5">
    <section className={`${card} space-y-5`}>
      <div className="flex items-center gap-4">
        <Mascot expression="happy" size={85} />
        <div><p className="text-xs font-black uppercase tracking-wide text-purple-800">Starting-point check complete</p><h1 className="mt-1 text-2xl font-black sm:text-3xl">Here’s where we’ll start</h1></div>
      </div>
      {observation?.latest ? <div className="rounded-2xl bg-purple-50 p-4">
        <h2 className="font-black text-purple-900">What we noticed: {SKILL_LABELS[observation.skill].toLowerCase()}</h2>
        <p className="mt-1 text-sm font-semibold text-gray-700">{observation.latest.nextStep}</p>
        <p className="mt-2 text-xs font-semibold text-gray-600">This is an early clue from your check, not a skill rating.</p>
      </div> : <p className="text-sm font-semibold text-gray-700">We don’t have enough evidence to rate your skills yet. Your plan starts with a useful first exercise for your goal.</p>}
      <div>
        <h2 className="text-xs font-black uppercase tracking-wide text-purple-800">Your first practice · {state.goal!.budget} min</h2>
        <p className="mt-1 text-lg font-black">{next.title}</p>
        <p className="mt-1 text-sm font-semibold text-gray-600">{next.objective}</p>
      </div>
      <button className={primary} onClick={onPlan}>See my four-week plan<ArrowRight size={16} /></button>
    </section>
    <Notice>This written check can’t tell us how you sound. Recognizing a strong answer isn’t the same as using the skill on your own. {snapshot.access.preview && 'Your written answer was not scored by AI in this preview.'}</Notice>
    <details className={card}><summary className="cursor-pointer text-sm font-black">Review my answers and feedback</summary>
      {relevant.map(a => <div className="border-b border-gray-100 py-4" key={a.id}><h3 className="text-sm font-black">{getTask(a.taskId).title}</h3><p className="mt-2 whitespace-pre-wrap text-sm font-semibold text-gray-600">{a.response}</p><p className="mt-2 text-xs font-semibold text-purple-800">{a.feedback}</p></div>)}
    </details>
    {snapshot.access.tier !== 'free' && <button className={secondary} disabled={busy} onClick={onContinue}>Take the full assessment</button>}
  </div>;
}

function PersonalPlan({ snapshot, busy, onAction, onStart, onEdit }: { snapshot: LearningSnapshot; busy: boolean; onAction: (action: string) => Promise<boolean>; onStart: () => void; onEdit: () => void }) {
  const { state } = snapshot;
  const goal = state.goal!;
  const next = chooseTask(state);
  const forecast = state.forecasts.at(-1);
  const weaknesses = SKILLS.filter(s => skillStatus(state, s).latest?.level === 1);
  const daysPracticed = state.practiceDays.length;
  return <div className="space-y-6" id="personal_plan"><Heading title="Your personal learning plan" subtitle="Your plan starts with your goal, your answers, and the time you have to practice each day." />{!state.screeningComplete && <Notice>This is a preview. Take your diagnostic test to establish a starting point before following this path.</Notice>}<div className="grid lg:grid-cols-3 gap-6"><section className={`${card} lg:col-span-2 space-y-4`}><span className="text-[10px] font-black uppercase text-[#F97316]">Your goal · {goalName(goal)}</span><h2 className="font-black text-xl">{goal.goal}</h2><p className="font-semibold text-sm text-gray-500">{goal.budget} minutes on most days, plus brief weekly checks and a 10–15-minute performance review every four weeks.</p><div className="bg-[#F3E8FF] border-2 border-[#D8B4FE] rounded-2xl p-4"><p className="text-[10px] font-black uppercase text-[#A855F7]">Next observable target</p><p className="font-extrabold text-sm text-purple-900 mt-2">{next.objective}</p></div><p className="text-xs font-semibold text-gray-500">Why this first: {weaknesses.length ? `your screening flagged ${weaknesses.map(s => SKILL_LABELS[s].toLowerCase()).join(', ')} for practice; prerequisites still determine the next safe step.` : 'we start with an applicable skill that has not yet been independently demonstrated, then refine the path as evidence improves.'}</p><div className="flex flex-wrap gap-3"><button className={primary} disabled={busy} onClick={onStart}>{state.screeningComplete ? 'Start my next practice' : 'Take my test'}<Play size={15} /></button><button className={secondary} onClick={onEdit}>Change goal or time</button></div></section><aside className={`${card} space-y-4`}><Mascot expression="thinking" size={100} /><h3 className="font-black text-sm">A forecast, not a guarantee</h3>{forecast && <><p className="text-xs font-semibold text-gray-500">Provisional pathway target</p><p className="font-black text-lg text-[#A855F7]">{dateLabel(forecast.targetDate)}</p><p className="text-xs font-semibold text-gray-500">{forecast.objective}</p></>}<p className="text-[10px] font-semibold text-gray-400">This estimate is based on how much practice is planned. Your check-ins show what you can do.</p><button className={secondary} disabled={busy} onClick={() => onAction('refreshForecast')}>Refresh estimate</button></aside></div>
    <PlanWeekPath key={goal.goalId ?? goal.track} weeks={buildPlanWeeks(snapshot, next)} />
    <section className={card}><h2 className="font-black text-lg">The syllabus behind your plan</h2><div className="mt-4 space-y-4">{tasksForGoal(goal).map(task => <div className="flex gap-3" key={task.id}><BookOpen size={18} className="text-[#A855F7] shrink-0 mt-1" /><div><h3 className="font-extrabold text-sm">{task.title}</h3><p className="text-xs font-semibold text-gray-500 mt-1">{task.objective}</p><p className="text-[10px] font-bold text-gray-400 mt-1">{task.prerequisites.length ? `Builds on ${task.prerequisites.map(s => SKILL_LABELS[s]).join(', ')}` : 'A shared starting skill; skip only with sufficient performance evidence.'}</p></div></div>)}</div></section>
    {goal.eventDate && <Notice>Your event: {dateLabel(`${goal.eventDate}T12:00:00`)}. {forecast && Date.parse(goal.eventDate) < Date.parse(forecast.targetDate) ? 'This is earlier than the forecast. Focus on the next narrow target; this plan does not establish full event readiness.' : 'Use your check-ins to see whether you’re ready for the event. The date alone can’t tell you.'}</Notice>}
    <section className={card}><h2 className="font-black text-lg">After the first month</h2><p className="text-sm font-semibold text-gray-500 mt-3">Combine the skills you can demonstrate into short simulations, then work toward your track’s full outcome: {goalOutcome(goal)} A year-long pathway is a direction, not a promise of expertise or tournament results.</p><p className="text-xs font-bold text-[#A855F7] mt-3">{daysPracticed} practice days recorded · old streaks do not erase demonstrated skills.</p></section><details className={card}><summary className="font-black text-sm cursor-pointer">Forecast history · {state.forecasts.length} estimates</summary>{state.forecasts.map(f => <div key={f.id} className="border-b border-gray-100 py-4"><p className="font-bold text-xs">{dateLabel(f.createdAt)} → {dateLabel(f.targetDate)} · {f.budget} min/day</p><p className="text-xs font-semibold text-gray-500 mt-1">{f.reason}</p><p className="text-[10px] font-bold text-gray-400 mt-1">Original target preserved: {dateLabel(f.originalTargetDate)}</p></div>)}</details>
  </div>;
}

function Progress({ snapshot }: { snapshot: LearningSnapshot }) {
  const { state, attempts } = snapshot;
  const practicedTaskIds = [...new Set(attempts.filter(a => a.mode !== 'intro').map(a => a.taskId))];
  return <div className="space-y-6"><Heading title="Your progress, with evidence" subtitle="Screening signals, applied responses, and demonstrated skills are different things. No combined speaking score." /><Notice>Independent mastery requires calibrated evidence on different prompts on separate days, including an uncoached attempt. Scenario recognition and provisional AI ratings do not award mastery.</Notice><div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">{[...new Set([...goalSkills(state.goal!), 'clarity' as const, 'pacing' as const])].map(skill => { const status = skillStatus(state, skill); const latest = status.latest; const source = attempts.find(a => a.id === latest?.attemptId)?.source; return <section key={skill} className={card}><h3 className="font-black flex items-center justify-between gap-2">{SKILL_LABELS[skill]}{status.demonstrated && <CheckCircle size={19} className="text-green-500" />}</h3><p className="text-[10px] font-black uppercase text-[#A855F7] mt-3">{status.demonstrated ? 'Demonstrated' : !latest?.level ? 'Unassessed' : source === 'objective-check' ? 'Screening signal only' : 'Provisional evidence'}</p><p className="text-xs font-semibold text-gray-500 mt-3">{latest?.nextStep || (skill === 'clarity' || skill === 'pacing' ? 'Requires usable speaking evidence. Text cannot establish this skill.' : 'We need a relevant performance task before drawing a conclusion.')}</p>{latest && <p className="text-[10px] font-bold text-gray-400 mt-3">{dateLabel(latest.at)} · {latest.confidence} confidence</p>}</section>; })}</div><section className={card}><h2 className="font-black text-xl">Your actual responses</h2><p className="text-xs font-semibold text-gray-500 mt-2">Compare first and latest attempts. Different wording alone does not prove improvement.</p>{practicedTaskIds.length ? practicedTaskIds.map(id => { const history = attempts.filter(a => a.taskId === id); const first = history[0]; const latest = history.at(-1)!; return <details key={id} className="py-4 border-b border-gray-100"><summary className="font-extrabold text-sm cursor-pointer">{getTask(id).title} · {history.length} attempts</summary><div className="grid md:grid-cols-2 gap-4 mt-4">{[first, latest].map((a, i) => <div className="rounded-2xl bg-gray-50 border-2 border-gray-100 p-4" key={i}><p className="text-[10px] font-black uppercase text-[#F97316]">{i === 0 ? 'First' : 'Latest'} · {dateLabel(a.at)}</p><p className="text-sm font-semibold text-gray-600 mt-3 whitespace-pre-wrap break-words">{a.response}</p></div>)}</div><p className="text-xs font-semibold text-purple-700 mt-4">{latest.feedback}</p></details>; }) : <p className="text-sm font-semibold text-gray-500 mt-4">Take your test to add your first responses.</p>}</section></div>;
}
