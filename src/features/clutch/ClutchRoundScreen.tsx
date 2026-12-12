import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { ArrowLeft, ArrowRight, Check, RotateCcw, Volume2, VolumeX, Waves } from 'lucide-react';
import './clutch-arena.css';

const EXCHANGES = [
  { move: 'Cross-X', skill: 'Direct clash', title: 'Find the missing link.', claim: 'Free buses will end traffic.', speech: '“Make every bus free, and everyone will stop driving. Traffic disappears.”', chain: ['Free bus fares', 'Drivers switch', 'Traffic falls'], question: 'Which question challenges the jump in that argument?', options: ['How many buses does the city own?', 'What makes drivers switch if buses still arrive late?', 'Do you personally take the bus?'], correct: 1, hint: 'Test why a driver would switch. A cheaper ride does not fix an unreliable one.', feedback: 'You challenged the link between free fares and changed behavior. The Chancellor still has to prove drivers will switch.', hit: 'WARRANT EXPOSED' },
  { move: 'Rebut', skill: 'Evidence discipline', title: 'Make the evidence count.', claim: 'The numbers prove my case.', speech: '“A pilot recorded 18% more bus journeys. That proves traffic fell by 18%.”', chain: ['More bus journeys', 'Fewer car journeys', 'Less traffic'], question: 'What does this evidence actually establish?', evidence: 'Bus journeys rose 18%. Car journeys were not measured. Authored practice data.', options: ['Traffic definitely fell by 18%.', 'The pilot had no benefits at all.', 'Bus use rose. We do not know whether car use fell.'], correct: 2, hint: 'Keep the measured outcome separate from the claimed outcome. Look at what was counted.', feedback: 'More bus journeys could come from walkers or existing riders. Without car-use data, the traffic claim remains unproven.', hit: 'OVERCLAIM CAUGHT' },
  { move: 'Weigh', skill: 'Impact weighing', title: 'Give the judge a reason.', claim: 'A bigger promise always wins.', speech: '“My plan could eliminate traffic. Your reliable-bus plan only makes a modest improvement.”', chain: ['Possible benefit', 'Likely benefit', 'Reason to vote'], question: 'Which response best compares the two impacts?', options: ['A smaller, well-supported benefit can outweigh a larger claim with no proven path to success.', 'The biggest possible impact always wins.', 'Ignore traffic. My plan sounds more modern.'], correct: 0, hint: 'Compare both size and likelihood. A promise needs a credible path to its impact.', feedback: 'You weighed probability against magnitude. A judge now has a reason to prefer a supported benefit over an unsupported promise.', hit: 'BALLOT TURNED' },
] as const;

export default function ClutchRoundScreen({ onQuit }: { onQuit: () => void }) {
  const [round, setRound] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [result, setResult] = useState<'hit' | 'miss' | null>(null);
  const [attempts, setAttempts] = useState([0, 0, 0]);
  const [finished, setFinished] = useState(false);
  const [sound, setSound] = useState(false);
  const [still, setStill] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const heading = useRef<HTMLHeadingElement>(null);
  const activeAudio = useRef<HTMLAudioElement | null>(null);
  const exchange = EXCHANGES[round];
  const completed = round + (result === 'hit' ? 1 : 0);
  const momentum = Math.round(completed / EXCHANGES.length * 100);

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const change = (event: MediaQueryListEvent) => setStill(event.matches);
    media.addEventListener('change', change);
    return () => { media.removeEventListener('change', change); activeAudio.current?.pause(); };
  }, []);
  useEffect(() => { heading.current?.focus({ preventScroll: true }); }, [round, finished]);

  function submit() {
    if (selected === null || result) return;
    const hit = selected === exchange.correct;
    setResult(hit ? 'hit' : 'miss');
    setAttempts(previous => previous.map((count, index) => index === round ? count + 1 : count));
    if (sound) {
      activeAudio.current?.pause();
      const audio = new Audio(hit ? '/sounds/correct/corans1.mp3' : '/sounds/wrong/wans1.mp3');
      audio.volume = 0.25; activeAudio.current = audio;
      void audio.play().catch(() => {});
    }
  }
  function advance() {
    if (result === 'hit' && round === EXCHANGES.length - 1) { setFinished(true); return; }
    if (result === 'hit') setRound(current => current + 1);
    setResult(null); setSelected(null);
  }
  function restart() { setRound(0); setSelected(null); setResult(null); setAttempts([0, 0, 0]); setFinished(false); }

  return <main className={`clutch-arena ${still ? 'arena-still' : ''}`}>
    <header className="arena-topbar">
      <button className="arena-icon" onClick={onQuit} aria-label="Leave Clutch Round"><ArrowLeft size={18} /></button>
      <span className="arena-wordmark">rhetorica<span> / THE ARENA</span></span>
      <span className="arena-session"><i /> POLICY · PRACTICE CLASH</span>
      <div className="arena-settings">
        <button className="arena-icon" aria-label={sound ? 'Mute sound' : 'Enable sound'} aria-pressed={sound} onClick={() => { if (sound) activeAudio.current?.pause(); setSound(!sound); }}>{sound ? <Volume2 size={18} /> : <VolumeX size={18} />}</button>
        <button className="arena-icon" aria-label="Reduce motion" aria-pressed={still} onClick={() => setStill(!still)}><Waves size={18} /></button>
      </div>
    </header>
    <div className="arena-shell">
      <section className="arena-scoreboard" aria-label="Clash scoreboard">
        <Meter name="You + Felix" label="Momentum" value={momentum} side="player" />
        <div className="arena-round"><span>{finished ? 'COMPLETE' : 'EXCHANGE'}</span><strong>{String(round + 1).padStart(2, '0')}<small> / 03</small></strong><div className="round-pips">{EXCHANGES.map((item, index) => <i key={item.move} className={index < completed ? 'won' : ''} />)}</div></div>
        <Meter name="The Chancellor" label="Case integrity" value={100 - momentum} side="opponent" />
      </section>
      <section className="debate-stage" aria-label="The Transit Promise debate stage">
        <div className="stage-architecture" aria-hidden="true"><div className="stage-light stage-light-left" /><div className="stage-light stage-light-right" /><div className="stage-ribs" /><div className="stage-floor" /></div>
        <div className="stage-caption"><span>CASE FILE 001</span><span>THE TRANSIT PROMISE</span><span>TRAINING FLOOR</span></div>
        <aside className="stage-side stage-player" aria-hidden="true"><span>NEG</span><div className="side-emblem">R<span>THINK. SPEAK.<br />PERSUADE. LEAD.</span></div><div className="stage-podium" /></aside>
        <aside className="stage-side stage-opponent" aria-hidden="true"><span>AFF</span><div className="side-emblem">C<span>THE<br />CHANCELLOR</span></div><div className="stage-podium" /></aside>
        <div className="stage-case" key={round}>
          <div className="case-speaker"><span className="speaker-marker" /> THE CHANCELLOR’S ARGUMENT <span className="case-stamp">ON THE FLOW</span></div>
          <h1 ref={heading} tabIndex={-1}>{finished ? 'You broke the case.' : exchange.claim}</h1>
          <p className="opponent-speech">{finished ? 'Three arguments challenged. Three reasons a judge can use.' : exchange.speech}</p>
          <div className="argument-chain" aria-label="Opponent argument chain">{exchange.chain.map((node, index) => <div key={node} className={`argument-node ${index === 1 && result === 'hit' ? 'node-broken' : ''}`}><span>{['CLAIM', 'WARRANT', 'IMPACT'][index]}</span><strong>{node}</strong>{index === 1 && result === 'hit' && <b><Check size={12} /> CHALLENGED</b>}</div>)}</div>
          {result === 'hit' && <div className="impact-verdict" role="status">{exchange.hit}<span>+{round === 1 ? 34 : 33} MOMENTUM</span></div>}
          {result === 'hit' && <div className="paper-burst" aria-hidden="true">{Array.from({ length: 12 }, (_, index) => <i key={index} style={{ '--n': index } as CSSProperties} />)}</div>}
        </div>
        <div className="stage-baseline"><span>YOUR FLOOR. YOUR RESPONSE.</span><span>CLASH / {String(round + 1).padStart(2, '0')}</span></div>
      </section>
      {finished ? <section className="clash-results" aria-labelledby="clash-results-title">
        <div><p className="arena-eyebrow">CASE CLOSED</p><h2 id="clash-results-title">Make it stand up.</h2><p>Your practice record for this run.</p></div>
        <div className="skill-results">{EXCHANGES.map((item, index) => <div key={item.skill}><Check size={16} /><span>{item.skill}</span><strong>{attempts[index] === 1 ? 'First strike' : 'Recovered'}</strong></div>)}</div>
        <button className="arena-primary" onClick={restart}>Run it again <RotateCcw size={16} /></button><button className="arena-secondary" onClick={onQuit}>Back to training <ArrowRight size={16} /></button>
      </section> : <section className="command-deck" aria-labelledby="response-heading">
        <div className="deck-main">
          <div className="deck-heading"><div><p className="arena-eyebrow">YOUR MOVE <span>/ {exchange.move.toUpperCase()}</span></p><h2 id="response-heading">{exchange.title}</h2></div><span className="deck-count">{round + 1} OF 3</span></div>
          <p className="deck-question">{exchange.question}</p>
          {'evidence' in exchange && <p className="evidence-slip"><span>EXHIBIT A</span>{exchange.evidence}</p>}
          <fieldset className="response-options" disabled={result !== null}><legend className="sr-only">Choose your response</legend>
            {exchange.options.map((option, index) => <label key={option} className={`response-option ${selected === index ? 'is-selected' : ''} ${selected === index && result ? `is-${result}` : ''}`}><input type="radio" name="clash-response" checked={selected === index} onChange={() => setSelected(index)} /><span className="option-key">{selected === index && result === 'hit' ? <Check size={17} /> : String.fromCharCode(65 + index)}</span><span>{option}</span></label>)}
          </fieldset>
        </div>
        <aside className="coach-corner">
          <div className="coach-identity"><img src="/felix.png" alt="Felix the Fox" /><div><strong>FELIX</strong><span>IN YOUR CORNER</span></div></div>
          <div className={`coach-message ${result ? `coach-${result}` : ''}`} aria-live="polite"><strong>{result === 'hit' ? 'That lands.' : result === 'miss' ? 'Find your counterpunch.' : 'Listen for the leap.'}</strong><p>{result === 'hit' ? exchange.feedback : result === 'miss' ? exchange.hint : 'A confident claim still needs a reason. Make them defend the connection.'}</p></div>
          <button className="arena-primary" disabled={selected === null} onClick={result ? advance : submit}>{result === 'miss' ? 'Counterpunch' : result === 'hit' ? round === 2 ? 'See your result' : 'Next exchange' : 'Play your response'}<ArrowRight size={17} /></button>
          <span className="deck-footnote">{result === 'miss' ? 'Unlimited retries. Keep working the argument.' : 'Practice floor · no lives lost'}</span>
        </aside>
      </section>}
      <footer className="arena-footer"><span>THINK. SPEAK. PERSUADE. LEAD.</span><span>PRIVATE PRACTICE · POLICY / CX</span></footer>
    </div>
  </main>;
}

function Meter({ name, label, value, side }: { name: string; label: string; value: number; side: 'player' | 'opponent' }) {
  return <div className={`fighter-meter meter-${side}`}><div className="meter-title"><span>{name}</span><small>{side === 'player' ? 'CHALLENGER' : 'OPPONENT'}</small></div><div className="meter-track" role="progressbar" aria-label={`${name} ${label}`} aria-valuenow={value} aria-valuemin={0} aria-valuemax={100}><div style={{ width: `${value}%` }} /></div><div className="meter-caption"><span>{label}</span><strong>{value}<small> / 100</small></strong></div></div>;
}
