import React, { useEffect, useRef, useState } from 'react';
import { AudioLines, Play } from 'lucide-react';
import type { SpeechReview } from './speech';

export function replayTime(ms: number) {
  const sec = Math.round(ms / 100) / 10;
  return `${Math.floor(sec / 60)}:${(sec % 60).toFixed(1).padStart(4, '0')}`;
}

export default function SpeechReplay({ review, clip, title = 'Speech replay', preparing = false, playbackOnly = false }: { review?: SpeechReview; clip?: Blob; title?: string; preparing?: boolean; playbackOnly?: boolean }) {
  const [url, setUrl] = useState('');
  const [seekError, setSeekError] = useState(false);
  const audio = useRef<HTMLAudioElement>(null);
  useEffect(() => {
    if (!clip) { setUrl(''); return; }
    const next = URL.createObjectURL(clip);
    setUrl(next);
    return () => URL.revokeObjectURL(next);
  }, [clip]);
  if (!review && !clip) return null;
  const fillers = review?.moments.filter(m => m.kind === 'filler').length ?? 0;
  const timeline = review?.timeline;
  const gap = review?.moments.find(m => m.kind === 'pause' && m.endMs !== undefined);
  function jump(atMs: number) {
    const player = audio.current;
    if (!player) return;
    setSeekError(false);
    try {
      const time = Math.max(0, atMs / 1000 - 0.3);
      player.currentTime = time;
      void player.play().catch(() => setSeekError(true));
    } catch { setSeekError(true); }
  }
  return <section className="labs-replay labs-stack" aria-label={title}>
    <p className="labs-kicker"><AudioLines size={17} aria-hidden="true" />{title}</p>
    {!playbackOnly && !preparing && <div className="labs-replay-stats">
      <span><strong>{review?.wordsPerMinute ? `~${review.wordsPerMinute} wpm` : 'Not measured'}</strong>Pace</span>
      <span><strong>{review && (!timeline || timeline.status === 'usable') ? review.moments.filter(m => m.kind === 'pause').length : 'Not measured'}</strong>{timeline?.source === 'silero' ? 'Possible pauses shown' : 'Quiet gaps shown'}</span>
      <span><strong>{fillers || 'Not measured'}</strong>Possible fillers shown</span>
    </div>}
    {clip ? (url && <audio ref={audio} className="labs-playback" src={url} controls playsInline preload="metadata" aria-label={title} />) : <p className="labs-muted">Only the observations were saved. This take is no longer available for playback.</p>}
    {timeline?.status === 'usable' && review && <>
      <div className="relative h-3 overflow-hidden rounded-full bg-purple-100" aria-hidden="true">
        {timeline.spans.map(span => <span className="absolute inset-y-0 rounded-full bg-purple-600" key={span.startMs} style={{ left: `${span.startMs * 100 / review.durationMs}%`, width: `${(span.endMs - span.startMs) * 100 / review.durationMs}%` }} />)}
      </div>
      <p className="labs-muted">{timeline.source === 'silero' ? 'Speech-like audio · may include background voices' : 'Audio activity · can include background noise'} · {timeline.version}</p>
      {clip && url && !!timeline.spans.length && <div><button className="labs-moment" onClick={() => jump(timeline.spans[0].startMs)}><Play size={14} aria-hidden="true" />Jump to first activity</button></div>}
    </>}
    {timeline && timeline.status !== 'usable' && <p className="labs-muted" role="status">{timeline.reason === 'short' ? 'Take too short to map. Try a longer take.' : timeline.reason === 'quiet' ? 'The recording was very quiet. Try moving a little closer to the mic.' : timeline.reason === 'clipping' ? 'Parts of the recording may be distorted. Try moving a little farther from the mic.' : timeline.reason === 'decode' ? 'This browser couldn’t analyze the recording. You can still try playback.' : 'Couldn’t reliably separate audio activity from the background. Try a quieter spot.'}</p>}
    {seekError && <p className="labs-muted" role="status">This recording couldn’t jump to that point. Try playing from the audio controls.</p>}
    {!!review?.moments.length && <ol className="labs-moments">{review.moments.map((moment, i) => <li key={`${moment.atMs}-${i}`}>
      {clip && url ? <button type="button" className="labs-moment" onClick={() => jump(moment.atMs)}><Play size={14} aria-hidden="true" /><time>{replayTime(moment.atMs)}</time>{moment.label}</button> : <span className="labs-moment"><time>{replayTime(moment.atMs)}</time>{moment.label}</span>}
    </li>)}</ol>}
    {gap && <p className="labs-muted"><strong>Try one change:</strong> listen around {replayTime(gap.atMs)}. If this is where your example begins, try a signpost like “Here’s why that matters.” Keep the pause if it helps.</p>}
    {preparing && <p className="labs-muted" role="status">Finding replay moments on this device…</p>}
    {!playbackOnly && !preparing && <p className="labs-muted">{review ? 'These are replay cues, not point deductions. Recognition may miss fillers or repeated words.' : 'This clip can be played back, but it didn’t yield reliable audio measurements.'}</p>}
  </section>;
}
