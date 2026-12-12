import React from 'react';
import { Target } from 'lucide-react';
import { buildScorecard } from './scorecard';
import { REFLECTIONS } from './speech';
import { replayTime } from './SpeechReplay';
import type { LabAttempt } from './model';

export default function LabScorecard({ opening, reply, previous }: { opening: LabAttempt; reply: LabAttempt; previous?: ReturnType<typeof buildScorecard> }) {
  const { current, coverage, rows, next, focus, reflection, assessed } = buildScorecard(opening, reply);
  const points = coverage ? `${current}/${coverage}` : 'Not assessed';
  return <section className="labs-scorecard labs-stack" aria-label="Labs diagnostic scorecard">
    <p className="labs-kicker">Your diagnostic scorecard</p>
    <div className="labs-score-head">
      <div><span>Current score</span><strong>{points}</strong>{coverage > 0 && coverage < 100 && <small>{coverage} of 100 points assessable</small>}</div>
      <div><span>Potential next score</span><strong>{next !== undefined ? `${next}/${coverage}` : 'Not set'}</strong><small>{next !== undefined ? 'Target for your next check' : 'No higher target set'}</small></div>
    </div>
    <p className="labs-muted">{coverage ? 'Provisional assessment based on these two responses. Unassessed categories do not count against you. The next score is a target, not a prediction.' : 'No points were awarded because there was not enough rated evidence. You can still review the recording and work through the practice drills.'}</p>
    {previous && coverage > 0 && previous.coverage > 0 && <p className="labs-muted">{previous.assessed === assessed ? `Previous check: ${previous.current}/${previous.coverage} · ${current === previous.current ? 'same score' : `${current - previous.current > 0 ? '+' : ''}${current - previous.current} points`} on the same categories.` : 'This check covered different categories from your previous check, so the totals aren’t directly comparable.'}</p>}
    <ul className="labs-score-list">{rows.map(row => <li key={row.id}>
      <details>
        <summary><span>{row.label}</span><strong>{row.rating ? `${row.rating.points}/20` : 'Not assessed'}</strong></summary>
        {row.rating ? <div className="labs-score-note">
          <blockquote className="labs-excerpt">“{row.rating.excerpt}”</blockquote>
          <p>{row.rating.note} {row.rating.atMs !== undefined && <strong>Replay at {replayTime(row.rating.atMs)}.</strong>}</p>
        </div> : <p className="labs-muted">{row.id === 'delivery' ? 'Delivery needs a usable recording and a relevant timestamped observation from each answer.' : 'There wasn’t enough scored evidence for this category.'}</p>}
      </details>
    </li>)}</ul>
    {focus && <div className="labs-callout"><p className="labs-kicker"><Target size={16} />Focus for your next take · {focus.label}</p><p>{focus.target}</p></div>}
    {reflection && <p className="labs-muted"><strong>Your check-in:</strong> “{REFLECTIONS[reflection]}.” {reflection === 'rushed' ? 'Give yourself an untimed rehearsal before doing the drill.' : reflection === 'stuck' ? 'Write one sentence with your main point before doing the drill.' : 'Start with a short private rehearsal. You can keep the first take just for playback.'} This doesn’t affect your score.</p>}
  </section>;
}
