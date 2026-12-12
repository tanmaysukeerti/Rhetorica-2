import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowRight,
  Check,
  ChevronDown,
  Clock3,
  FileText,
  Gauge,
  LockKeyhole,
  RotateCcw,
  Scale,
  Swords,
  Target,
  Users,
} from 'lucide-react';
import './LandingPage.css';

interface LandingPageProps {
  onEnterBeta: () => void;
  onSignIn: () => void;
}

type ChallengeAnswer = 'traffic' | 'ridership' | 'fairness';
type ScreenshotKey = 'home' | 'practice' | 'lesson';

const challengeOptions: Array<{ id: ChallengeAnswer; label: string }> = [
  { id: 'traffic', label: 'Traffic is frustrating for commuters.' },
  { id: 'ridership', label: 'Removing fares increases ridership, replacing some car trips.' },
  { id: 'fairness', label: 'Public transportation should be fair for everyone.' },
];

const screenshots: Record<ScreenshotKey, { label: string; src: string; alt: string; caption: string }> = {
  home: {
    label: 'Learning map',
    src: '/screenshots/home-map.png',
    alt: 'Rhetorica Policy Debate learning map with argument strength and Clutch Round panels',
    caption: 'A visible route from your first CX round to a complete final rebuttal.',
  },
  practice: {
    label: 'Practice arena',
    src: '/screenshots/practice-lab.png',
    alt: 'Rhetorica practice arena with Rebuttal Forge, Reasoning Audit and Flow and Cross-X Lab',
    caption: 'Target one weakness without replaying an entire course module.',
  },
  lesson: {
    label: 'Applied lesson',
    src: '/screenshots/applied-question.png',
    alt: 'Rhetorica lesson player showing an applied Policy Debate question',
    caption: 'Short decisions, useful feedback and a clear standard for mastery.',
  },
};

const formats = [
  {
    name: 'Policy Debate',
    short: 'CX',
    description: 'Evidence, plans, disadvantages, cross-examination and strategic rebuttals.',
    status: 'Available in beta',
    available: true,
    icon: FileText,
  },
  {
    name: 'Public Forum',
    short: 'PF',
    description: 'Current affairs, clear persuasion, crossfire and judge adaptation.',
    status: 'Coming soon',
    available: false,
    icon: Users,
  },
  {
    name: 'Lincoln-Douglas',
    short: 'LD',
    description: 'Values, ethics, philosophical frameworks and one-on-one strategy.',
    status: 'Coming soon',
    available: false,
    icon: Scale,
  },
  {
    name: 'British Parliamentary',
    short: 'BP',
    description: 'Four-team strategy, extensions, bench roles and Points of Information.',
    status: 'Coming soon',
    available: false,
    icon: Swords,
  },
  {
    name: 'World Schools Style',
    short: 'WSDC',
    description: 'Style, content, strategy and international persuasive speaking.',
    status: 'Coming soon',
    available: false,
    icon: Target,
  },
];

const beginnerModules = [
  'Map the CX Round',
  'Build an Argument',
  'Build the 1AC',
  'Evidence That Survives',
  'Flow, Cross-X, Refute',
  'Build the Negative',
  'Close the Mini-Round',
];

const faqs = [
  {
    question: 'What can I learn in the beta?',
    answer: 'The first live track is U.S. high-school Policy (CX) Debate. It includes seven Beginner modules, six Intermediate modules, targeted practice drills, placement and a graduation assessment.',
  },
  {
    question: 'Are the other debate formats available?',
    answer: 'Not yet. Public Forum, Lincoln-Douglas, British Parliamentary and World Schools are visible on the roadmap and clearly marked Coming Soon.',
  },
  {
    question: 'Is this a speaking or microphone app?',
    answer: 'The current beta trains debate decisions: flowing, argument construction, evidence comparison, cross-examination strategy and rebuttal. Voice analysis is not part of this release.',
  },
  {
    question: 'Can I use the practice evidence in a tournament?',
    answer: 'No. Practice evidence is fictional and is labelled as such. It exists to teach research and comparison skills, not to replace a tournament evidence file.',
  },
  {
    question: 'What does beta mean here?',
    answer: 'The core Policy learning experience works, but the product is still being tested and improved. Some competitive and game systems remain experimental.',
  },
];

function scrollToSection(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

export default function LandingPage({ onEnterBeta, onSignIn }: LandingPageProps) {
  const [answer, setAnswer] = useState<ChallengeAnswer | null>(null);
  const [activeScreenshot, setActiveScreenshot] = useState<ScreenshotKey>('home');
  const answerIsCorrect = answer === 'ridership';
  const currentScreenshot = screenshots[activeScreenshot];

  return (
    <div className="lp-shell">
      <a className="lp-skip" href="#main-content">Skip to content</a>

      <header className="lp-nav-wrap">
        <nav className="lp-nav" aria-label="Main navigation">
          <button className="lp-brand" type="button" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} aria-label="Rhetorica home">
            <img src="/logo-horizontal.png" alt="Rhetorica" />
          </button>
          <div className="lp-nav-links">
            <button type="button" onClick={() => scrollToSection('method')}>How it works</button>
            <button type="button" onClick={() => scrollToSection('product')}>Inside the app</button>
            <button type="button" onClick={() => scrollToSection('formats')}>Debate formats</button>
            <button type="button" onClick={() => scrollToSection('faq')}>FAQ</button>
          </div>
          <div className="lp-nav-actions">
            <button className="lp-sign-in" type="button" onClick={onSignIn}>Sign in</button>
            <button className="lp-button lp-button-small" type="button" onClick={onEnterBeta}>
              Enter beta <ArrowRight size={16} />
            </button>
          </div>
        </nav>
      </header>

      <main id="main-content">
        <section className="lp-hero" aria-labelledby="hero-title">
          <div className="lp-hero-copy">
            <div className="lp-eyebrow"><span /> The debate training arena</div>
            <motion.h1
              id="hero-title"
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
            >
              Train the decisions that <em>win the clash.</em>
            </motion.h1>
            <p className="lp-hero-lede">
              Build arguments, expose weak reasoning and practise high-pressure rebuttals. Begin with the complete Policy Debate path; four more formats are on the roadmap.
            </p>
            <div className="lp-hero-actions">
              <button className="lp-button" type="button" onClick={onEnterBeta}>
                Enter the private beta <ArrowRight size={18} />
              </button>
              <button className="lp-text-button" type="button" onClick={() => scrollToSection('product')}>
                See the real app <span aria-hidden="true">↓</span>
              </button>
            </div>
            <div className="lp-availability">
              <span className="lp-live-dot" aria-hidden="true" />
              Policy Debate live now
              <span aria-hidden="true">•</span>
              Free during private beta
            </div>
          </div>

          <motion.div
            className="lp-challenge-wrap"
            initial={{ opacity: 0, x: 24 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
          >
            <div className="lp-challenge" aria-live="polite">
              <div className="lp-challenge-topline">
                <span><span className="lp-live-dot" /> Live drill</span>
                <span>Question 01 / 01</span>
              </div>
              <div className="lp-flow-track" aria-label="Claim, warrant, evidence and impact flow">
                <span className="is-active">C</span><i />
                <span className={answer ? 'is-active' : ''}>W</span><i />
                <span>E</span><i />
                <span>I</span>
              </div>
              <div className="lp-claim">
                <span>Claim</span>
                Free city buses will reduce rush-hour congestion.
              </div>
              <fieldset className="lp-answer-list">
                <legend>Which warrant connects the policy to the impact?</legend>
                {challengeOptions.map((option, index) => {
                  const selected = answer === option.id;
                  const correct = option.id === 'ridership';
                  const className = [
                    'lp-answer',
                    selected ? 'is-selected' : '',
                    answer && correct ? 'is-correct' : '',
                    selected && !correct ? 'is-wrong' : '',
                  ].filter(Boolean).join(' ');
                  return (
                    <button
                      className={className}
                      type="button"
                      key={option.id}
                      onClick={() => setAnswer(option.id)}
                      aria-pressed={selected}
                    >
                      <span>{String.fromCharCode(65 + index)}</span>
                      {option.label}
                      {answer && correct && <Check size={17} aria-label="Correct answer" />}
                    </button>
                  );
                })}
              </fieldset>
              {answer && (
                <motion.div
                  className={`lp-feedback ${answerIsCorrect ? 'is-correct' : 'is-wrong'}`}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                >
                  <strong>{answerIsCorrect ? 'Warrant holds.' : 'That does not complete the link.'}</strong>
                  <span>{answerIsCorrect ? 'It explains the mechanism between free fares and fewer cars.' : 'A warrant must explain how the policy produces the claimed impact.'}</span>
                  <button type="button" onClick={() => setAnswer(null)} aria-label="Reset challenge"><RotateCcw size={15} /> Try again</button>
                </motion.div>
              )}
            </div>
            <img className="lp-hero-felix" src="/felix.png" alt="Felix, the Rhetorica debate guide" />
            <div className="lp-coach-note">Find the missing link.<br />That is where rounds turn.</div>
          </motion.div>
        </section>

        <section className="lp-proof" aria-label="Policy curriculum facts">
          <div><strong>13</strong><span>Policy modules</span></div>
          <div><strong>104</strong><span>Applied tasks</span></div>
          <div><strong>70%</strong><span>Pass standard</span></div>
          <div><strong>90%</strong><span>Mastery standard</span></div>
          <p>Real beta numbers. No invented user counts.</p>
        </section>

        <section className="lp-section lp-method" id="method" aria-labelledby="method-title">
          <div className="lp-section-heading">
            <div className="lp-kicker">How Rhetorica teaches</div>
            <h2 id="method-title">From knowing the term to making the call.</h2>
            <p>Each module moves toward the kind of decision a debater must make while the clock is running.</p>
          </div>
          <div className="lp-method-flow">
            {[
              ['Know', 'Understand the concept and what it does in a round.'],
              ['Identify', 'Find it on a flow, card or short scenario.'],
              ['Build', 'Construct the response, question chain or speech move.'],
              ['Perform', 'Choose under pressure and defend the ballot impact.'],
            ].map(([title, copy], index) => (
              <motion.article
                key={title}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.4 }}
                transition={{ duration: 0.35, delay: index * 0.07 }}
              >
                <span>{index + 1}</span>
                <h3>{title}</h3>
                <p>{copy}</p>
              </motion.article>
            ))}
          </div>
        </section>

        <section className="lp-product" id="product" aria-labelledby="product-title">
          <div className="lp-product-copy">
            <div className="lp-kicker lp-kicker-light">Inside the beta</div>
            <h2 id="product-title">See the product.<br />Not a concept render.</h2>
            <p>These are current screens from the working Rhetorica beta. Switch views to inspect the learning path, practice system and lesson player.</p>
            <div className="lp-shot-tabs" role="tablist" aria-label="Product screenshots">
              {(Object.keys(screenshots) as ScreenshotKey[]).map((key) => (
                <button
                  key={key}
                  id={`product-tab-${key}`}
                  type="button"
                  role="tab"
                  aria-controls={`product-panel-${key}`}
                  aria-selected={activeScreenshot === key}
                  onClick={() => setActiveScreenshot(key)}
                >
                  {screenshots[key].label}
                </button>
              ))}
            </div>
            <div className="lp-shot-caption"><span>↳</span>{currentScreenshot.caption}</div>
          </div>
          <div
            className="lp-screen-stage"
            id={`product-panel-${activeScreenshot}`}
            role="tabpanel"
            aria-labelledby={`product-tab-${activeScreenshot}`}
          >
            <div className="lp-screen-bar"><i /><i /><i /><span>rhetorica / private beta</span></div>
            <motion.img
              key={activeScreenshot}
              src={currentScreenshot.src}
              alt={currentScreenshot.alt}
              loading="lazy"
              initial={{ opacity: 0.2, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.28 }}
            />
          </div>
        </section>

        <section className="lp-section lp-curriculum" aria-labelledby="curriculum-title">
          <div className="lp-section-heading lp-section-heading-left">
            <div className="lp-kicker">The first complete track</div>
            <h2 id="curriculum-title">Build your first mini-round.</h2>
            <p>Seven Beginner checkpoints form one connected outcome. Intermediate then turns those fundamentals into round strategy.</p>
          </div>
          <div className="lp-curriculum-layout">
            <ol className="lp-module-list">
              {beginnerModules.map((module, index) => (
                <li key={module}>
                  <span>{String(index + 1).padStart(2, '0')}</span>
                  <strong>{module}</strong>
                  <i>{index === beginnerModules.length - 1 ? 'Final checkpoint' : 'Applied module'}</i>
                </li>
              ))}
            </ol>
            <aside className="lp-mastery-card">
              <Gauge size={26} />
              <span>Progress with a standard</span>
              <strong>90%</strong>
              <p>Passing unlocks the next module. Mastery shows that the skill survives a harder attempt.</p>
              <div className="lp-meter"><i /></div>
              <small>Example mastery target</small>
            </aside>
          </div>
        </section>

        <section className="lp-formats" id="formats" aria-labelledby="formats-title">
          <div className="lp-format-intro">
            <div className="lp-kicker lp-kicker-light">Choose your arena</div>
            <h2 id="formats-title">One platform.<br />Five distinct formats.</h2>
            <p>You can play Policy today. The other formats are on the roadmap but aren’t playable yet.</p>
          </div>
          <div className="lp-format-roster">
            {formats.map((format) => {
              const Icon = format.icon;
              return (
                <article className={format.available ? 'is-live' : ''} key={format.name}>
                  <div className="lp-format-code"><Icon size={20} /><span>{format.short}</span></div>
                  <div>
                    <h3>{format.name}</h3>
                    <p>{format.description}</p>
                  </div>
                  <div className="lp-format-status">
                    {format.available ? <span className="lp-live-dot" /> : <LockKeyhole size={14} />}
                    {format.status}
                  </div>
                  {format.available && (
                    <button type="button" onClick={onEnterBeta}>Start this track <ArrowRight size={16} /></button>
                  )}
                </article>
              );
            })}
          </div>
        </section>

        <section className="lp-section lp-felix-section" aria-labelledby="felix-title">
          <div className="lp-felix-portrait">
            <span className="lp-felix-ring" aria-hidden="true" />
            <img src="/felix.png" alt="Felix the Fox" loading="lazy" />
          </div>
          <div className="lp-felix-copy">
            <div className="lp-kicker">Meet your corner</div>
            <h2 id="felix-title">Felix helps you see where the argument breaks.</h2>
            <blockquote>“I won’t give you the argument. I’ll help you find the missing link.”</blockquote>
            <p>Hints explain the next move without removing the work that makes the skill stick.</p>
          </div>
          <div className="lp-training-note">
            <Clock3 size={19} />
            <strong>Short sessions.<br />Tournament-sized decisions.</strong>
          </div>
        </section>

        <section className="lp-section lp-faq" id="faq" aria-labelledby="faq-title">
          <div className="lp-section-heading lp-section-heading-left">
            <div className="lp-kicker">Before you enter</div>
            <h2 id="faq-title">Straight answers.</h2>
          </div>
          <div className="lp-faq-list">
            {faqs.map((faq, index) => (
              <details key={faq.question} open={index === 0}>
                <summary>{faq.question}<ChevronDown size={20} /></summary>
                <p>{faq.answer}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="lp-final-cta" aria-labelledby="final-cta-title">
          <div>
            <div className="lp-kicker lp-kicker-light">Private beta</div>
            <h2 id="final-cta-title">Build an argument that survives the round.</h2>
          </div>
          <div className="lp-final-actions">
            <button className="lp-button lp-button-inverse" type="button" onClick={onEnterBeta}>
              Enter Rhetorica <ArrowRight size={18} />
            </button>
            <span>No credit card · Policy track live</span>
          </div>
        </section>
      </main>

      <footer className="lp-footer">
        <img src="/logo-horizontal.png" alt="Rhetorica" />
        <p>Think <span>•</span> Speak <span>•</span> Persuade <span>•</span> Lead</p>
        <small>Private beta · Built for debaters who want the reasoning, not just the points.</small>
      </footer>
    </div>
  );
}
