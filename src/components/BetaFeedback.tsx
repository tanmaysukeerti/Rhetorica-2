import { useEffect, useMemo, useState } from 'react';
import { Check, Copy, MessageSquareText, X } from 'lucide-react';

interface BetaFeedbackProps {
  screen: string;
  inline?: boolean;
}

type FeedbackKind = 'Something broke' | 'Something confused me' | 'I have an idea';

export default function BetaFeedback({ screen, inline = false }: BetaFeedbackProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [kind, setKind] = useState<FeedbackKind>('Something confused me');
  const [note, setNote] = useState('');
  const [copied, setCopied] = useState(false);
  const [copyFailed, setCopyFailed] = useState(false);

  const report = useMemo(() => [
    'Rhetorica beta note',
    `Type: ${kind}`,
    `Screen: ${screen}`,
    `Device: ${window.innerWidth}×${window.innerHeight}`,
    `Browser: ${navigator.userAgent}`,
    '',
    note.trim(),
  ].join('\n'), [kind, note, screen]);

  useEffect(() => {
    if (!isOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsOpen(false);
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [isOpen]);

  const copyReport = async () => {
    if (!note.trim()) return;
    try {
      await navigator.clipboard.writeText(report);
      setCopyFailed(false);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2_000);
    } catch {
      setCopyFailed(true);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className={inline ? 'lesson-feedback-link' : 'fixed bottom-20 right-3 z-40 flex min-h-11 items-center gap-2 rounded-full border-2 border-[#D8B4FE] bg-white px-4 py-2.5 text-xs font-black text-[#7E22CE] shadow-lg transition hover:-translate-y-0.5 hover:border-[#A855F7] focus:outline-none focus:ring-4 focus:ring-purple-200 sm:bottom-5 sm:right-5'}
        aria-label="Open beta feedback"
      >
        <MessageSquareText size={16} />
        <span className="hidden min-[360px]:inline">Beta note</span>
      </button>

      {isOpen && (
        <div
          className="fixed inset-0 z-[80] flex items-end justify-center bg-[#111827]/65 p-3 backdrop-blur-sm sm:items-center"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setIsOpen(false);
          }}
        >
          <section
            className="w-full max-w-lg rounded-[1.75rem] border-2 border-[#E5E7EB] bg-white p-5 shadow-2xl sm:p-7"
            role="dialog"
            aria-modal="true"
            aria-labelledby="beta_feedback_title"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <span className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[#F97316]">Coach's clipboard</span>
                <h2 id="beta_feedback_title" className="mt-1 text-xl font-black text-[#1F2937]">What should we sharpen?</h2>
                <p className="mt-1 text-xs font-semibold leading-relaxed text-gray-500">
                  Your note stays on this device until you copy and share it.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="rounded-xl p-2 text-gray-400 transition hover:bg-gray-100 hover:text-gray-700 focus:outline-none focus:ring-4 focus:ring-gray-200"
                aria-label="Close beta feedback"
              >
                <X size={19} />
              </button>
            </div>

            <div className="mt-5 grid gap-2 sm:grid-cols-3" aria-label="Feedback type">
              {(['Something broke', 'Something confused me', 'I have an idea'] as FeedbackKind[]).map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => setKind(option)}
                  className={`min-h-11 rounded-xl border-2 px-3 py-2 text-left text-[11px] font-extrabold transition focus:outline-none focus:ring-4 focus:ring-purple-100 ${
                    kind === option
                      ? 'border-[#A855F7] bg-[#F3E8FF] text-[#7E22CE]'
                      : 'border-[#E5E7EB] text-gray-500 hover:border-purple-200'
                  }`}
                >
                  {option}
                </button>
              ))}
            </div>

            <label htmlFor="beta_feedback_note" className="mt-5 block text-[10px] font-black uppercase tracking-widest text-gray-500">
              Your note
            </label>
            <textarea
              id="beta_feedback_note"
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder="I expected… but instead…"
              rows={5}
              maxLength={1_000}
              autoFocus
              className="mt-2 w-full resize-none rounded-2xl border-2 border-[#E5E7EB] px-4 py-3 text-sm font-semibold text-gray-800 outline-none transition placeholder:text-gray-300 focus:border-[#A855F7] focus:ring-4 focus:ring-purple-100"
            />
            <div className="mt-2 flex items-center justify-between text-[10px] font-bold text-gray-400">
              <span>Includes the current screen and device size.</span>
              <span>{note.length}/1000</span>
            </div>

            <button
              type="button"
              onClick={copyReport}
              disabled={!note.trim()}
              className="mt-5 flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-[#A855F7] px-4 py-3 text-xs font-black uppercase tracking-widest text-white shadow-[0_4px_0_0_#7E22CE] transition hover:translate-y-0.5 hover:shadow-[0_2px_0_0_#7E22CE] focus:outline-none focus:ring-4 focus:ring-purple-200 disabled:cursor-not-allowed disabled:bg-gray-300 disabled:shadow-none"
            >
              {copied ? <><Check size={16} /> Report copied</> : <><Copy size={16} /> Copy test report</>}
            </button>
            {copyFailed && (
              <p className="mt-3 text-center text-xs font-bold text-rose-600" role="alert">
                Copy was blocked by the browser. Select your note and copy it manually.
              </p>
            )}
          </section>
        </div>
      )}
    </>
  );
}
