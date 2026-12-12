import { useEffect, useRef, useState } from 'react';
import { LoaderCircle, MonitorCog } from 'lucide-react';
import type { ClutchBridge, ClutchGraphicsMode } from './contracts';

interface ClutchGameCanvasProps {
  bridge: ClutchBridge;
  quality: ClutchGraphicsMode;
  reducedMotion: boolean;
}

type EngineStatus =
  | { type: 'loading' }
  | { type: 'ready'; renderer: 'webgl' | 'canvas'; fps?: number }
  | { type: 'error'; message: string };

function LivingFlowFallback() {
  const nodes = ['Claim', 'Warrant', 'Evidence', 'Impact'];

  return (
    <div className="absolute inset-0 overflow-hidden bg-[#160F29] bg-cover bg-center" style={{ backgroundImage: "url('/clutch/v1/boss-arena-production.png')" }} aria-hidden="true">
      <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(7,5,16,.3),rgba(7,5,16,.8))]" />
      <div className="absolute left-4 top-4 border border-cyan-300/25 bg-black/45 px-3 py-1 font-mono text-[9px] font-bold uppercase tracking-[0.2em] text-cyan-200 backdrop-blur-md">
        Saver renderer
      </div>
      <div className="relative flex h-full flex-col items-center justify-center px-5">
        <div className="mb-8 text-center">
          <p className="text-[9px] font-black uppercase tracking-[0.35em] text-cyan-200">The Living Flow</p>
          <p className="mt-2 text-xs font-bold text-slate-300">Tactical view active • full round available</p>
        </div>
        <div className="flex w-full max-w-3xl items-center justify-center border border-cyan-300/15 bg-[#070510]/70 p-4 shadow-[0_0_60px_rgba(34,211,238,.12)] backdrop-blur-md">
          {nodes.map((node, index) => (
            <div key={node} className="contents">
              <div className={`grid h-12 min-w-16 place-items-center border bg-[#0D1020]/90 px-2 font-mono text-[8px] font-black uppercase tracking-wide sm:h-16 sm:min-w-28 sm:text-xs ${index === 1 ? 'border-orange-400 text-orange-200 shadow-[0_0_24px_rgba(249,115,22,.22)]' : 'border-purple-400/60 text-purple-100'}`}>
                {node}
              </div>
              {index < nodes.length - 1 && <div className="h-0.5 min-w-3 flex-1 bg-gradient-to-r from-purple-500 to-cyan-300 shadow-[0_0_12px_rgba(34,211,238,.7)] sm:min-w-8" />}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function ClutchGameCanvas({ bridge, quality, reducedMotion }: ClutchGameCanvasProps) {
  const parentRef = useRef<HTMLDivElement>(null);
  const initialConfig = useRef({ quality, reducedMotion });
  const [status, setStatus] = useState<EngineStatus>({ type: 'loading' });

  useEffect(() => {
    return bridge.onEvent((event) => {
      if (event.type === 'READY') {
        setStatus({ type: 'ready', renderer: event.renderer });
      } else if (event.type === 'PERFORMANCE_SAMPLE') {
        setStatus((current) => current.type === 'ready' ? { ...current, fps: event.fps } : current);
      } else {
        setStatus({ type: 'error', message: event.message });
      }
    });
  }, [bridge]);

  useEffect(() => {
    const parent = parentRef.current;
    if (!parent) return;

    let cancelled = false;
    let handle: { destroy: () => void } | null = null;
    const readyTimeout = window.setTimeout(() => {
      setStatus((current) => current.type === 'loading'
        ? { type: 'error', message: 'The arena took too long to start.' }
        : current);
    }, 8_000);

    void import('./engine/createClutchGame')
      .then(({ createClutchGame }) => createClutchGame({
        parent,
        bridge,
        quality: initialConfig.current.quality,
        reducedMotion: initialConfig.current.reducedMotion,
      }))
      .then((createdHandle) => {
        if (cancelled) createdHandle.destroy();
        else handle = createdHandle;
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        const message = error instanceof Error ? error.message : 'The arena renderer could not start.';
        setStatus({ type: 'error', message });
      });

    return () => {
      cancelled = true;
      window.clearTimeout(readyTimeout);
      handle?.destroy();
    };
  }, [bridge]);

  useEffect(() => {
    bridge.send({ type: 'SET_QUALITY', mode: quality });
  }, [bridge, quality]);

  useEffect(() => {
    bridge.send({ type: 'SET_REDUCED_MOTION', enabled: reducedMotion });
  }, [bridge, reducedMotion]);

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#160F29]">
      <div ref={parentRef} className={`h-full w-full ${status.type === 'error' ? 'invisible' : ''}`} />

      {status.type === 'loading' && (
        <div className="absolute inset-0 grid place-items-center bg-[#0A0712] bg-cover bg-center text-center" style={{ backgroundImage: "linear-gradient(rgba(7,5,16,.62),rgba(7,5,16,.9)),url('/clutch/v1/boss-arena-production.png')" }} role="status">
          <div>
            <LoaderCircle className="mx-auto animate-spin text-cyan-300" size={28} />
            <p className="mt-3 text-[10px] font-black uppercase tracking-[0.25em] text-purple-100">Entering the Flow Chamber</p>
          </div>
        </div>
      )}

      {status.type === 'error' && <LivingFlowFallback />}

      <div className="pointer-events-none absolute bottom-3 left-3 flex items-center gap-2 border border-white/10 bg-black/45 px-3 py-1.5 font-mono text-[9px] font-bold uppercase tracking-wider text-slate-300 backdrop-blur-sm">
        <MonitorCog size={12} aria-hidden="true" />
        {status.type === 'ready'
          ? `${status.renderer}${status.fps == null ? '' : ` · ${status.fps} fps`}`
          : status.type === 'error' ? 'DOM fallback' : 'Loading engine'}
      </div>
    </div>
  );
}
