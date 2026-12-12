import React, { useEffect, useRef, useState } from 'react';
import { Mic, Pause, Play, RotateCcw, Square } from 'lucide-react';
import { MAX_LAB_AUDIO_BYTES } from './model';
import { transcribeLabClip } from './client';
import { prepareSpeech } from './speechBrowser';
import { unavailableReview, type SpeechReview, type SpeechTranscript } from './speech';
import SpeechReplay from './SpeechReplay';
import { microphoneError } from './microphone';

type Status = 'idle' | 'asking' | 'recording' | 'paused' | 'saving' | 'ready';
const button = 'labs-button labs-secondary';
export default function LabRecorder({ preview, disabled, onTranscript, onClip, onUseLocalTake, beforeUse, used, calibration = false }: { preview: boolean; disabled: boolean; onTranscript: (value: SpeechTranscript) => void; onClip?: (clip: Blob | null, review?: SpeechReview) => void; onUseLocalTake?: () => void; beforeUse?: () => boolean; used?: boolean; calibration?: boolean }) {
  const [consent, setConsent] = useState(false);
  const [status, setStatus] = useState<Status>('idle');
  const [clip, setClip] = useState<Blob | null>(null);
  const [error, setError] = useState('');
  const [seconds, setSeconds] = useState(0);
  const [processing, setProcessing] = useState(false);
  const [review, setReview] = useState<SpeechReview>();
  const canvas = useRef<HTMLCanvasElement>(null);
  const resources = useRef<{ stream?: MediaStream; recorder?: MediaRecorder; context?: AudioContext; frame?: number; timer?: number }>({});
  const alive = useRef(true);
  const activeSeconds = useRef(0);
  const permissionRequest = useRef(0);
  const prepared = useRef<Promise<{ wav: Blob; review?: SpeechReview } | null> | null>(null);
  const analysis = useRef<AbortController | null>(null);
  const supported = window.isSecureContext && typeof MediaRecorder !== 'undefined' && !!navigator.mediaDevices?.getUserMedia;
  const browserLink = <a className={button} href={window.location.href} target="_blank" rel="noopener noreferrer">Open Rhetorica in a new tab</a>;
  const limit = calibration ? 10 : 60;
  function release() {
    const current = resources.current;
    if (current.timer !== undefined) window.clearInterval(current.timer);
    if (current.frame !== undefined) window.cancelAnimationFrame(current.frame);
    current.stream?.getTracks().forEach(track => track.stop());
    if (current.context && current.context.state !== 'closed') void current.context.close().catch(() => {});
    resources.current = {};
  }
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      permissionRequest.current++;
      analysis.current?.abort();
      const recorder = resources.current.recorder;
      if (recorder && recorder.state !== 'inactive') {
        recorder.onstop = null;
        try { recorder.stop(); } catch { /* The input may already have disconnected. */ }
      }
      release();
    };
  }, []);
  async function record() {
    if (!supported || !consent || disabled) return;
    const request = ++permissionRequest.current;
    onClip?.(null);
    setReview(undefined);
    analysis.current?.abort();
    prepared.current = null;
    setStatus('asking'); setError(''); setClip(null); setSeconds(0); activeSeconds.current = 0;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!alive.current || request !== permissionRequest.current) { stream.getTracks().forEach(t => t.stop()); return; }
      resources.current.stream = stream;
      const mimeType = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/ogg;codecs=opus'].find(type => MediaRecorder.isTypeSupported?.(type));
      let recorder: MediaRecorder;
      try { recorder = new MediaRecorder(stream, { ...(mimeType ? { mimeType } : {}), audioBitsPerSecond: 48_000 }); }
      catch { recorder = new MediaRecorder(stream); }
      resources.current.recorder = recorder;
      let chunks: Blob[] = [];
      recorder.ondataavailable = event => { if (event.data.size) chunks.push(event.data); };
      // Recorder errors can still be followed by final data and a stop event.
      recorder.onerror = () => { if (alive.current) setError('The microphone disconnected. If any audio was captured, you can play it back below.'); };
      recorder.onstop = () => {
        const result = new Blob(chunks, { type: recorder.mimeType || chunks[0]?.type || 'audio/webm' });
        chunks = [];
        release();
        if (!alive.current) return;
        if (result.size > 0 && result.size <= MAX_LAB_AUDIO_BYTES) {
          setClip(result); setStatus('ready');
          if (!calibration) {
            const controller = new AbortController();
            analysis.current = controller;
            const experimental = preview && new URLSearchParams(window.location.search).get('speech') === 'experimental';
            const preparation = prepareSpeech(result, experimental, controller.signal).catch(() => null);
            prepared.current = preparation;
            onClip?.(result);
            void preparation.then(data => {
              if (!alive.current || prepared.current !== preparation) return;
              const observed = data?.review ?? unavailableReview();
              setReview(observed);
              onClip?.(result, observed);
            });
          }
        }
        else { setStatus('idle'); setError('No usable clip was captured. Record a shorter take or type your answer.'); }
      };
      recorder.start(250);
      setStatus('recording');
      resources.current.timer = window.setInterval(() => {
        if (recorder.state !== 'recording') return;
        activeSeconds.current += 0.25;
        setSeconds(Math.floor(activeSeconds.current));
        if (activeSeconds.current >= limit) stop();
      }, 250);
      // Playback works even if waveform rendering is unsupported.
      if (typeof AudioContext !== 'undefined' && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        try {
          const context = new AudioContext();
          resources.current.context = context;
          const analyser = context.createAnalyser();
          analyser.fftSize = 128;
          context.createMediaStreamSource(stream).connect(analyser);
          const data = new Uint8Array(analyser.fftSize);
          const draw = () => {
            const element = canvas.current;
            const ctx = element?.getContext('2d');
            if (element && ctx) {
              analyser.getByteTimeDomainData(data);
              ctx.clearRect(0, 0, element.width, element.height);
              ctx.strokeStyle = '#a855f7'; ctx.lineWidth = 2; ctx.beginPath();
              data.forEach((sample, i) => {
                const x = i * element.width / (data.length - 1);
                const y = recorder.state === 'paused' ? element.height / 2 : sample / 256 * element.height;
                if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
              });
              ctx.stroke();
            }
            resources.current.frame = window.requestAnimationFrame(draw);
          };
          draw();
        } catch { /* Audio meter is optional. */ }
      }
    } catch (e) {
      if (alive.current && request === permissionRequest.current) {
        release();
        setStatus('idle');
        setError(microphoneError(e));
      }
    }
  }
  function stop() {
    const recorder = resources.current.recorder;
    if (!recorder || recorder.state === 'inactive') return;
    setStatus('saving');
    recorder.stop();
  }
  const running = status === 'recording' || status === 'paused';
  if (!supported) return <div className="labs-recorder labs-stack"><p className="labs-muted">Microphone recording isn’t available here. Open the secure Rhetorica site in a regular browser tab, or use the written option.</p><div>{browserLink}</div></div>;
  return <div className="labs-recorder">
    <div className="labs-recorder-label"><Mic size={18} aria-hidden="true" />{calibration ? 'Optional mic check' : 'Record a take'}</div>
    {status === 'idle' && <label className="labs-check"><input type="checkbox" checked={consent} onChange={e => setConsent(e.target.checked)} />I agree to record this take. {calibration || preview ? 'Playback stays on this device.' : 'Audio is only uploaded if I choose to transcribe it.'}</label>}
    {running && <canvas ref={canvas} width={440} height={52} className="labs-wave" aria-hidden="true" />}
    <p className="labs-muted" role="status">{status === 'asking' ? 'Waiting for microphone permission…' : status === 'recording' ? 'Recording · microphone in use' : status === 'paused' ? 'Recording paused' : status === 'saving' ? 'Preparing playback…' : status === 'ready' ? 'Take ready to play' : `Up to ${limit} seconds. You can stop sooner.`}</p>
    {running && <span className="labs-time" aria-label={`${seconds} seconds recorded`}>{seconds}s / {limit}s</span>}
    {clip && <SpeechReplay clip={clip} review={review} preparing={!calibration && !review} playbackOnly={calibration} title={calibration ? 'Play your mic check' : 'Replay this take'} />}
    {error && <p className="labs-error" role="alert">{error}</p>}
    <div className="labs-actions">
      {status === 'asking' && <button type="button" className={button} onClick={() => { permissionRequest.current++; setStatus('idle'); }}>Cancel microphone request</button>}
      {error && status === 'idle' && browserLink}
      {status === 'idle' && <button type="button" className={button} disabled={!consent || disabled} onClick={() => void record()}><Mic size={16} />Start recording</button>}
      {running && <>
        <button type="button" className={button} onClick={() => { const mic = resources.current.recorder; if (mic?.state === 'recording') { mic.pause(); setStatus('paused'); } else if (mic?.state === 'paused') { mic.resume(); setStatus('recording'); } }}>{status === 'paused' ? <Play size={16} /> : <Pause size={16} />}{status === 'paused' ? 'Resume' : 'Pause'}</button>
        <button type="button" className={button} onClick={stop}><Square size={16} />Stop</button>
      </>}
      {clip && <>
        <button type="button" className={button} disabled={disabled || processing} onClick={() => { analysis.current?.abort(); prepared.current = null; onClip?.(null); setReview(undefined); setConsent(false); setClip(null); setStatus('idle'); setError(''); }}><RotateCcw size={16} />Discard take</button>
        {!calibration && <button type="button" className="labs-button" disabled={disabled || processing || used} onClick={async () => {
          if (beforeUse && !beforeUse()) return;
          setProcessing(true); setError('');
          try {
            const normalized = await prepared.current;
            if (!alive.current) return;
            if (preview) { onUseLocalTake?.(); return; }
            const value = await transcribeLabClip(normalized?.wav ?? clip);
            if (alive.current) onTranscript(value);
          }
          catch (e) { if (alive.current) setError(e instanceof Error ? e.message : 'Could not transcribe this clip.'); }
          finally { if (alive.current) setProcessing(false); }
        }}>{processing ? preview ? 'Preparing recording…' : 'Transcribing…' : used ? 'Recording selected' : 'Use this recording'}</button>}
      </>}
    </div>
    {!calibration && <p className="labs-muted">{preview ? 'In this preview you can continue with your recording without typing. No transcript or speech score is generated.' : 'Use this recording to upload it for transcription. You can review and edit the transcript before submitting.'}</p>}
  </div>;
}
