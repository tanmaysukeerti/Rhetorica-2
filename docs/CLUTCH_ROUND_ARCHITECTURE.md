# Clutch Round: Architecture and Delivery Plan

Status: approved direction, implementation not started  
Product: Rhetorica  
Target: a replayable 60–90 second debate game that feels dramatic while still rewarding real skill  
Cost target: ₹0 infrastructure and asset spend for v1

## 1. Product decision

Build Clutch Round as a hybrid game, not as a reskinned quiz:

- React owns the rules, questions, accessibility, timer truth, results, and profile persistence.
- Phaser owns the arena, character animation, particles, camera effects, and audio playback.
- A pure TypeScript state machine sits between them and is the only authority for gameplay.
- The whole feature is lazy-loaded, so users who do not open Clutch Round do not download the engine or arena assets.
- Normal graphics is the reliable baseline. High graphics is an enhancement that can downgrade automatically.

The first version is solo and deterministic. It does not need AI calls, paid services, multiplayer servers, or purchased assets.

## 2. Experience promise

The player enters a televised debate arena for a short final round. Every correct decision visibly breaks a weak point in the opponent's case. A streak builds Momentum, the arena intensifies, and the player spends that momentum on a final rebuttal. The judge then reveals a compact ballot explaining why the player won or lost.

The signature visual is the **Flowline**: a glowing debate flow running through the center of the arena. Claims, warrants, evidence, and impacts appear as connected nodes. Correct responses block, turn, or shatter those nodes. This makes the spectacle specific to debate rather than generic fantasy combat.

### Design principles

1. Skill creates the excitement. Fast random tapping must not be the optimal strategy.
2. Feedback is immediate: input reaction under 100 ms; result animation starts under 150 ms.
3. A complete run takes at most 90 active seconds.
4. The game remains fully playable with graphics, motion, sound, or vibration disabled.
5. Losing should reveal the missing debate skill and offer a direct retry.
6. Rewards are predictable. No loot boxes, gambling mechanics, or paid energy.

## 3. Architecture decision

### Engine

Use `phaser@4.2.1`, pinned exactly, behind a short technical-spike gate.

Why Phaser:

- It already supplies scenes, cameras, tweens, particles, input, audio, scaling, and WebGL/Canvas rendering.
- It is a better fit for a complete game loop than PixiJS, which is primarily a renderer and would require us to build more lifecycle infrastructure.
- `Phaser.AUTO` can prefer WebGL and fall back to Canvas.
- It can live inside one isolated React component without becoming the app framework.

Why there is still a spike:

- Phaser 4 is relatively new.
- React Strict Mode mounts and cleans up effects twice in development, so game creation and destruction must be proven leak-free.
- The exact lazy bundle and low-end mobile performance must be measured before the full arena is authored.

If the spike fails its acceptance gates, use the same bridge and state-machine architecture with pinned Phaser 3. The gameplay and React layers must not depend on Phaser-specific types.

Official references: [Phaser documentation](https://docs.phaser.io/), [Phaser scale manager](https://docs.phaser.io/api-documentation/class/scale-scalemanager), and [Phaser 4 releases](https://phaser.io/download/phaser4).

### System boundary

```mermaid
flowchart LR
    UI[React screen\nHUD + answer deck + dialogs] -->|player intent| SM[Pure clutch reducer\ncanonical session state]
    SM -->|typed render commands| BR[Clutch bridge]
    BR --> PH[Phaser scene\nvisuals + audio only]
    PH -->|ready / animation complete / failure| BR
    SM -->|final immutable result| APP[App profile owner]
    APP --> API[Existing ordered save queue]
    DATA[Versioned encounter data] --> SM
    DATA --> UI
```

Non-negotiable boundaries:

- Phaser never awards XP, grades answers, advances the timer, or writes a profile.
- React never updates state every animation frame.
- The reducer receives one answer submission per exchange and rejects duplicates.
- Only the final immutable run result crosses into the existing profile update path.
- The Phaser canvas is decorative and `aria-hidden`; every interactive control is real DOM.

## 4. App integration

The current app separately stores `activeLesson` and `activeBossFight`. Adding another boolean would permit impossible combinations. Replace these with a discriminated experience state:

```ts
type ActiveExperience =
  | { type: 'lesson'; module: LessonModule }
  | { type: 'boss' }
  | { type: 'clutch'; encounter: ClutchEncounter }
  | null;
```

`ClutchRoundScreen` is lazy-imported from `App.tsx`. The Phaser import happens inside the engine adapter only after the player opens the experience. Returning to a tab destroys the game instance, removes listeners, releases audio, and clears textures owned by the scene.

The existing `commitUser` and ordered save queue remain the sole persistence owner. Clutch emits a `ClutchRunResult`; `App.tsx` converts it into one atomic profile mutation.

## 5. Gameplay model

### Run structure

| Segment | Target time | Player task | Arena feedback |
|---|---:|---|---|
| Briefing | untimed | Read the motion and opponent tendency | Walk-in, title card, crowd bed |
| Countdown | 3 s | Get ready | Lights, 3–2–1 pulse |
| Opener cards × 3 | shared 90 s clock | Read the flow and establish rhythm | Flowline strike, shield, counter |
| Clash cards × 6 | shared 90 s clock | Break warrants and answer evidence | Combo tiers and rising crowd |
| Finisher cards × 3 | shared 90 s clock | Collapse the decisive argument chain | Sudden-death lighting and ballot |
| Judge ballot | untimed | Understand the result | Score reveal and skill feedback |

Active play is exactly 90 seconds unless Case Integrity or Resolve reaches zero first. Briefing and results are untimed. There is no per-question clock: a visible **Pass** action takes the miss and moves on, so one hard card cannot trap the run.

### Exchange skills

- **Cross-X Pierce** — identify the question that exposes a weak warrant.
- **Evidence Shield** — choose the more credible or responsive evidence.
- **Rebuttal Strike** — select the answer that directly engages the opponent.
- **Flow Break** — spot an unanswered claim or concession.
- **Impact Surge** — compare magnitude, probability, and timeframe.
- **Final Rebuttal** — choose the decisive response and ballot story.

V1 uses curated single-select and exact-set questions from the existing question model. Long reading and ordered builders remain in lessons; Clutch content must be readable within its time limit.

### Win and scoring rules

The round begins with 700 opponent Case Integrity and 100 player Resolve. Correct answers damage the case. Wrong answers or Pass damage Resolve. Victory occurs when Case Integrity reaches zero; defeat occurs when Resolve reaches zero or the 90-second clock expires.

Initial combat constants:

```ts
const CASE_INTEGRITY = 700;
const PLAYER_RESOLVE = 100;
const DURATION_MS = 90_000;
const SUDDEN_DEATH_MS = 10_000;
const BASE_DAMAGE = { 1: 70, 2: 90, 3: 120 } as const;
const COUNTER_DAMAGE = { 1: 14, 2: 18, 3: 24 } as const;
```

Damage and score are deterministic:

```ts
const comboAfterCorrect = Math.min(comboBefore + 1, 99);
const damageCombo = 1 + 0.10 * Math.min(comboAfterCorrect - 1, 4);
const suddenDeath = remainingMs <= 10_000 ? 1.5 : 1;
const damage = Math.round(BASE_DAMAGE[difficulty] * damageCombo * suddenDeath);

const scoreCombo = 1 + 0.15 * Math.min(comboAfterCorrect - 1, 6);
const answerPoints = correct ? Math.round(100 * difficulty * scoreCombo) : 0;
const victoryBonus = won ? 500 + 10 * Math.floor(remainingMs / 1000) : 0;
const flawlessBonus = won && misses === 0 ? 500 : 0;
const finalScore = Math.min(10_000, answerPointTotal + victoryBonus + flawlessBonus);
```

Correctness and uninterrupted combos dominate the score. Remaining time matters only after the player has actually won, so normal network variance does not alter every answer's value. Damage is presentation derived from the accepted result; graphics quality can never change it.

### Anti-frustration rules

- A selected answer locks immediately; double clicks cannot cost twice.
- Feedback is short and the round advances automatically.
- A free tutorial demonstrates two exchanges before an official attempt and never consumes the attempt.
- A defeat names the weakest skill and offers `Practice this skill` and `Retry`.
- Official Daily Runs use a server deadline and continue while the tab is hidden; practice pauses safely. A separate untimed Focus Run can earn the daily learning reward but is excluded from timed standings.
- Clutch never consumes the five lesson hearts. Resolve is local to one run.

## 6. Deterministic state machine

```mermaid
stateDiagram-v2
    [*] --> loading
    loading --> briefing: assets ready or fallback ready
    briefing --> countdown: player starts
    countdown --> awaiting
    awaiting --> locked: answer or pass
    locked --> resolving: grade once
    resolving --> awaiting: more cards and run active
    resolving --> victory: Case Integrity is zero
    resolving --> defeat: Resolve is zero
    awaiting --> defeat: absolute deadline expires
    victory --> reward
    defeat --> reward
    reward --> ballot
    ballot --> closed
    awaiting --> paused: practice pause
    paused --> awaiting: practice resume
    loading --> fallback: renderer fails
    fallback --> briefing: DOM mode ready
    closed --> [*]
```

Core actions:

```ts
type ClutchAction =
  | { type: 'ASSETS_READY'; mode: GraphicsMode }
  | { type: 'START'; runId: string; opensAt: number; endsAt: number; official: boolean }
  | { type: 'COUNTDOWN_DONE' }
  | { type: 'SUBMIT_ANSWER'; cardId: string; answer: QuestionAnswer; idempotencyKey: string; at: number }
  | { type: 'PASS'; cardId: string; idempotencyKey: string; at: number }
  | { type: 'ANSWER_RESOLVED'; cardId: string; result: ClutchAnswerResult }
  | { type: 'TIME_EXPIRED'; at: number }
  | { type: 'PAUSE'; at: number }
  | { type: 'RESUME'; at: number }
  | { type: 'QUALITY_CHANGED'; mode: GraphicsMode }
  | { type: 'QUIT' };
```

The reducer ignores duplicate, stale, out-of-order, and post-terminal actions. Practice uses a monotonic client deadline; pause records the remaining duration and resume creates a new deadline. An Official Daily Run uses the server's absolute `endsAt` and never extends it. The visible clock may update four to ten times per second, while the animation loop remains inside Phaser.

## 7. Data contracts

### Daily challenge and cards

```ts
interface ClutchCardPrivate {
  id: string;
  contentVersion: number;
  level: 'beginner' | 'intermediate';
  difficulty: 1 | 2 | 3;
  attack: 'cross_x' | 'evidence' | 'rebuttal';
  skillTags: string[];
  type: LessonQuestion['type'];
  instruction: string;
  prompt: string;
  options: { id: string; label: string }[];
  correctOptionIds: string[];
  explanation: string;
}

interface DailyClutchChallenge {
  challengeId: string; // policy:beginner:2026-08-20:v1
  dayId: string;       // UTC YYYY-MM-DD
  rulesVersion: 1;
  contentVersion: 1;
  level: 'beginner' | 'intermediate';
  durationMs: 90_000;
  cards: Array<Omit<ClutchCardPrivate, 'correctOptionIds' | 'explanation'>>;
}
```

The selector uses a specified seeded PRNG, never `Math.random`. Its seed is derived from `SHA-256("clutch|rules-v1|content-v1|policy|level|UTC-day")`. Each challenge contains 3 difficulty-1 openers, 6 difficulty-2 clashes, and 3 difficulty-3 finishers; it includes at least two multi-select cards and never has three identical attack classes in a row.

Practice can use bundled content because it is unranked. Official challenge answers and explanations live only in a server module. Public API payloads use opaque option IDs and never include answer keys. Content tests validate unique IDs, answer membership, reading length, difficulty mix, option shuffling, and skill coverage.

### Run result

```ts
interface ClutchRunResult {
  runId: string;
  encounterId: string;
  encounterVersion: number;
  startedAt: string;
  completedAt: string;
  outcome: 'victory' | 'defeat' | 'quit';
  score: number;
  correct: number;
  total: number;
  accuracy: number;
  bestCombo: number;
  answerTranscript: ClutchAnswerRecord[];
}
```

Practice evaluates this result locally. Official runs store their authoritative transcript in a separate server-owned run document; the unbounded transcript is never copied into the user profile.

### Profile addition

```ts
interface ClutchProgress {
  version: 1;
  lastOfficialDay: string;
  lastOfficialRunId: string;
  lastOfficialOutcome: 'none' | 'win' | 'loss';
  lastOfficialScore: number;
  lastRewardedDay: string;
  bestOfficialScore: number;
  bestPracticeScore: number;
  bestCombo: number;
  officialRuns: number;
  officialWins: number;
  winStreak: number;
  bestWinStreak: number;
  lastWinDay: string;
}
```

Add `clutch: ClutchProgress` to `UserStats`. Ship its type, default, legacy migration, strict server validation, Firestore rule allowlist, and tests together. Keep numeric values bounded and do not accumulate history in the profile.

## 8. Rewards and replay

- One Official Daily Run per UTC day; unlimited rematches are clearly labelled Practice.
- Official completion: 5 XP; victory: another 20 XP; flawless victory: another 5 XP. Maximum: 30 XP/day.
- Practice improves its own best score and combo but awards no XP and does not update a learning streak.
- Only an official victory advances the existing streak through the same streak helper used by lessons.
- The free tutorial never consumes the official attempt.
- Unlock Clutch after the learner passes the first Policy module.
- Clutch does not consume lesson hearts in v1. Resolve belongs to the run and resets next time.
- An untimed Focus Run can receive the same one-time daily learning reward but cannot appear in timed standings.

### Official-run integrity boundary

The current profile PUT accepts bounded client-originated XP, so it is not a credible competition boundary. Personal Practice scores can launch first. Before displaying timed standings or meaningful rewards, add:

```text
GET  /api/clutch/today
POST /api/clutch/start
POST /api/clutch/:runId/answer
POST /api/clutch/:runId/finish
```

- Authentication is required; developer sandbox and offline runs are visibly unranked.
- Start creates or resumes one opaque run per UID/day and returns server `opensAt` and `endsAt`.
- Answers are sequential, ownership-checked, server-graded, and carry a UUID idempotency key.
- The server accepts no client score, correctness, combo, damage, remaining time, or reward.
- Finish and XP grant are transactional and idempotent by `(uid, dayId)`.
- Correct answers and explanations never leave the server until their card is resolved.
- Rate limit to one live official run and at most 20 accepted answer operations per run.
- Authoritative run/score documents are server-written; the profile stores only compact UI summaries.

This uses the existing Firebase/Vercel stack and can remain inside free-tier quotas during beta. A public leaderboard stays disabled until this boundary and its abuse tests pass.

## 9. Visual system

### Art direction: The Flow Coliseum

- Arena: deep navy broadcast stage with violet player light and orange opponent light.
- Centerpiece: the Flowline, made of connected claim/evidence/impact cards.
- Player attacks: violet and electric cyan; opponent counters: orange and hot coral.
- Correct state: emerald plus a shape/icon; wrong state: rose plus a break icon.
- Felix remains the coach, not a sword-wielding combatant. The conflict is between cases.
- Judge silhouettes and a ballot meter create stakes without simulating violence.

Palette:

| Role | Color |
|---|---|
| Arena ink | `#0F172A` |
| Arena surface | `#1E293B` |
| Player violet | `#A855F7` |
| Deep violet | `#7E22CE` |
| Opponent orange | `#F97316` |
| Impact cyan | `#22D3EE` |
| Correct | `#22C55E` |
| Wrong | `#F43F5E` |
| Paper | `#F8FAFC` |

Use the current Plus Jakarta Sans for UI and JetBrains Mono for clocks, score, and flow metadata. Do not add another font family.

### Desktop layout

```text
┌──────────────── Player Resolve ─── 01:14 ─── Opponent Case ────────────────┐
│                                                                            │
│   FELIX / PLAYER          GLOWING FLOWLINE          ARGUS / OPPONENT       │
│                         [claim]─[warrant]─[impact]                         │
│                                                                            │
├──────────────────────────── command deck ──────────────────────────────────┤
│  Skill label · concise prompt                                              │
│  [ A response ] [ B response ] [ C response ] [ D response ]              │
└────────────────────────────────────────────────────────────────────────────┘
```

### Mobile portrait layout

```text
┌──── Resolve ─── 01:14 ─── Case ────┐
│       compact arena + Flowline      │  38–42% viewport
├─────────────────────────────────────┤
│ Skill label                         │
│ Prompt                              │
│ [ response A                       ]│
│ [ response B                       ]│  DOM answer deck
│ [ response C                       ]│
│ [ response D                       ]│
└─────────────────────────────────────┘
```

Answer targets are at least 48 px high, the deck respects safe-area insets, and the page has no horizontal scrolling at 320 px width. Use `100svh`, crop the arena intentionally rather than shrinking it blindly, hide the normal mobile navigation, and move Beta Feedback into Pause/Results so it cannot cover answers.

## 10. Graphics and device adaptation

### Modes

| Capability | High | Normal (default) | Battery saver / fallback |
|---|---|---|---|
| Renderer | WebGL | WebGL or Canvas | DOM/CSS with optional static canvas |
| Target | 60 fps | 60 fps, stable 30+ floor | 30 fps or event-driven |
| DPR cap | 1.5 | 1.25 | 1.0 |
| Particles | up to 150 active | up to 60 active | none or 3–5 fixed sprites |
| Post effects | selective glow/color | none or one cheap effect | none |
| Camera shake | subtle | reduced | none |
| Background | 4 layers | 2 layers | static image/gradient |
| Audio | music + SFX + crowd | SFX + light ambience | optional SFX only |

Start in Normal unless a short capability probe supports High. Downgrade one tier after sustained slow frames; never auto-upgrade during a run. Persist the player's explicit choice locally.

Use a fixed logical game size such as 1280×720 with Phaser `FIT` scaling inside a container with definite dimensions. Do not use an unrestricted `RESIZE` canvas, which can create very large framebuffers on high-DPI displays.

### Performance budgets

- Existing app initial bundle growth: ≤ 25 KB gzip, with no Phaser or arena assets.
- Lazy Phaser/game JavaScript: target ≤ 400 KB gzip after the spike.
- Critical Normal-mode arena art: ≤ 900 KB transfer; first-arena audio: ≤ 250 KB.
- Optional High-mode asset pack: ≤ 1.2 MB additional transfer.
- GPU texture budget: 32 MB Normal, 64 MB High, 20 MB Saver; no Normal texture above 2048×2048.
- First useful Clutch UI after click: ≤ 3 s on simulated 4G; show real loading progress immediately.
- Input-to-visual response: ≤ 100 ms.
- Normal mode: stable 30 fps on the chosen low-end Android test device.
- Auto-downgrade one tier when rolling p95 frame time exceeds 22 ms; never auto-upgrade mid-round.
- Memory and listeners return close to baseline after five enter/exit cycles.

## 11. Asset and audio pipeline

Proposed public structure:

```text
public/clutch/
  manifest.json
  arena/
    arena-normal.webp
    arena-high.webp
    crowd.webp
  characters/
    felix.webp
    argus.webp
    felix.atlas.json
    argus.atlas.json
  vfx/
    flow-nodes.webp
    particles.webp
  audio/
    music-loop.ogg
    ambience-loop.ogg
    correct.ogg
    counter.ogg
    finisher.ogg
```

- Begin with procedural shapes, gradients, and original Rhetorica art.
- Generate or commission sprite sheets only after the vertical slice proves fun.
- Convert large PNGs to optimized WebP; do not load the existing full Felix PNG as a per-frame sprite sheet.
- Use an asset manifest so Normal and High packs can load independently.
- Keep loops short and seamless. Prefer OGG with MP3 fallback only if browser testing requires it.
- Audio initializes only after the player's Start gesture to satisfy autoplay policies.

Replace per-event `new Audio()` calls with one `AudioDirector` that owns pooled sounds and `master`, `music`, and `sfx` gain groups. Pause or duck mutually exclusive cues, release them on scene teardown, and persist settings locally. Audio settings are separate: music, effects, crowd, and haptics. Important feedback always has a visual and textual equivalent.

## 12. Accessibility and safety

- Canvas is `aria-hidden="true"`; question text, answers, health, timer, and results are semantic DOM.
- Keyboard order follows prompt → answers → pause. Focus returns predictably after each transition.
- An `aria-live` region announces correct/wrong, Resolve/Case changes, and the next exchange.
- `prefers-reduced-motion` disables particles, flashes, shake, zoom, and parallax; transitions become short fades.
- Focus Run removes the deadline and remaining-time bonus while preserving question difficulty, damage, and feedback.
- Hidden tabs pause Phaser animation and audio. Practice also pauses its clock; an Official Daily Run reconciles against its unchanged server deadline on return. Focus Run is the untimed alternative.
- Color is never the only indicator of correct/wrong or health.
- Mute, quality, and reduced-motion overrides are available before countdown.
- Haptics are optional, feature-detected, and used only after a user gesture.
- Announce the timer only at meaningful thresholds: 60, 30, 10, 5, 4, 3, 2, and 1 seconds.

## 13. Suggested file map

```text
src/features/clutch/
  ClutchRoundScreen.tsx          # experience composition and lifecycle
  ClutchGameCanvas.tsx           # strict-mode-safe engine mount/teardown
  ClutchHud.tsx                  # accessible score, timer, Resolve, Case
  ClutchQuestionDeck.tsx         # DOM prompt and answers
  ClutchBriefing.tsx
  ClutchBallot.tsx
  ClutchSettings.tsx
  clutchTypes.ts
  clutchMachine.ts               # pure reducer and legal transitions
  clutchScoring.ts               # pure score/damage/win calculation
  clutchContent.ts               # seeded encounter selection
  clutchPersistence.ts           # result -> bounded stats patch
  clutchApi.ts                   # official run transport; no scoring logic
  clutchTelemetry.ts
  engine/
    createClutchGame.ts          # only module that imports Phaser
    ClutchScene.ts
    clutchBridge.ts              # typed commands/events
    quality.ts
    assets.ts
    AudioDirector.ts
    PerformanceMonitor.ts
  __tests__/
    clutchMachine.test.ts
    clutchScoring.test.ts
    clutchContent.test.ts
    clutchPersistence.test.ts

src/data/
  clutchPracticeCards.ts

server/clutch/
  clutchPrivateCards.ts          # never bundled into the browser
  challengeSelector.ts
  runService.ts
  scoring.ts

api/clutch/
  today.ts
  start.ts
  answer.ts
  finish.ts

public/clutch/
  ...deferred assets
```

Existing files changed:

- `src/App.tsx` — unified active experience, lazy route, atomic result handler.
- `src/components/HomeTab.tsx` — Daily Clutch entry card.
- `src/types.ts` — bounded `ClutchProgress` in the profile contract.
- `src/lib/profile.ts` — default and legacy migration.
- `server/profileValidation.ts` — strict bounded Clutch validation.
- `firestore.rules` — synchronized allowlist and nested checks.
- Existing reliability and server-validation test suites.
- `package.json` and lockfile — exact Phaser dependency after the spike passes.

## 14. Test strategy

### Pure logic

- Every legal and illegal state transition.
- One answer per card; duplicate, stale, out-of-order, and terminal actions are ignored.
- Client practice deadline plus server official deadline behavior with a fake clock.
- Score, victory bonus, flawless bonus, combo reset/cap, damage, Resolve, and clamp boundaries.
- Sudden Death behavior at 10,001 ms versus 10,000 ms.
- Case Integrity zero wins; Resolve zero or time expiry loses; terminal results are immutable.
- Same seed returns the same encounter; content version changes deliberately.
- Selector returns 3/6/3 difficulties, 12 unique cards, the required interaction mix, and no three identical attacks in a row.
- Option shuffle preserves answer mapping and no selector uses `Math.random`.
- Daily reward is idempotent and replay cannot farm XP.
- Profile migration and server validation accept safe data and reject malformed or oversized values.

### Official API

- Missing/invalid authentication returns 401; wrong run owner returns 403.
- Duplicate start resumes the same live run.
- Out-of-order answer returns 409; duplicate idempotency key returns the original response.
- Answers at or after expiry are rejected.
- Forged score, correctness, damage, time, or reward fields are ignored.
- Concurrent finish calls grant XP once.
- Public challenge/start payloads never contain answer keys or explanations.
- UTC rollover selects a new challenge and permits the next official run.

### React and accessibility

- Keyboard-only run, focus movement, live announcements, and Focus Run.
- Reduced-motion and muted settings are honored before the game starts.
- Renderer or asset failure exposes the Normal DOM fallback, never a blank screen.
- Practice hidden-tab pause, Official deadline reconciliation, and quit confirmation preserve the expected result.

### Engine lifecycle

- Exactly one live game after React Strict Mode setup/cleanup.
- All bridge listeners and audio nodes are removed on exit.
- Render commands produce effects but cannot mutate gameplay state.
- Enter and exit five times without accumulating canvases or material memory.

### End-to-end acceptance

1. Developer sign in.
2. Launch Daily Clutch from Home.
3. Complete tutorial, start Official, answer correctly and incorrectly, and simulate a hidden tab.
4. Finish and receive the judge ballot.
5. Refresh and confirm stats persisted.
6. Replay Practice and confirm XP is not awarded twice.
7. Retry an answer and finish request to verify idempotency.
8. Repeat with reduced motion, sound off, keyboard only, mobile portrait, Canvas fallback, Focus Run, and simulated renderer failure.

## 15. Delivery plan

### Phase 0 — engine spike (0.5–1 day)

- Pin Phaser and lazy-load it from an empty Clutch screen.
- Create one responsive scene, one animated object, and one React answer button.
- Prove typed bridge events, Strict Mode cleanup, Canvas fallback, and a failed-import DOM fallback.
- Record built chunk size, first-open time, frame time, and memory after repeated exits.

Gate: continue only if startup growth is ≤25 KB gzip, the lazy game chunk is ≤400 KB gzip, cleanup is reliable, and Normal mode holds 30 fps on the baseline low-end device.

### Phase 1 — playable vertical slice (1–2 days)

- Implement the reducer, clock, scoring, encounter contracts, and unit tests.
- Build the accessible React HUD/question deck and one complete 12-card Practice run.
- Add the Flowline with procedural graphics, simple hit/counter animation, and results ballot.
- Run without persistence or final art.

Gate: five testers understand the controls without explanation, complete a run in under two minutes, and can explain why they won or lost.

### Phase 2 — arena MVP (2–3 days)

- Add Felix, Argus, layered arena, five skill-specific effects, countdown, and audio.
- Add responsive desktop/mobile compositions and Normal/High asset manifests.
- Add Practice pause, mute, reduced motion, Focus Run, and quality settings.

Gate: no blocked input, no unreadable prompt, and no blank-screen failure across target browsers.

### Phase 3 — official daily run and progression (2–3 days)

- Add the four authenticated Clutch endpoints, separate authoritative run documents, transaction/idempotency tests, and UTC daily rotation.
- Add profile defaults, migration, server validation, Firestore rules, bounded summary, one-time reward, and Home entry card.
- Add tutorial gating, Practice rematches, Focus Run, and skill-specific loss recommendations.
- Add analytics hooks without prompt/answer content.

Gate: public payloads contain no answers, forged results are ignored, rewards are idempotent under concurrent retries, developer runs are unranked, and authenticated profiles persist correctly.

### Phase 4 — polish and beta (1–2 days)

- Tune timing, score, effects, audio mix, and adaptive downgrade thresholds.
- Run the full test matrix, bundle audit, accessibility pass, and mobile performance pass.
- Deploy a protected Vercel preview for feedback before promoting production.

Expected scope: roughly three focused days for a playable Practice prototype and eight to twelve focused development days for the polished Official Daily v1, depending on art iteration, server-integrity work, and low-end device findings.

## 16. Telemetry and balancing

Track only product events and coarse properties:

- `clutch_started`: encounter version, level, graphics mode.
- `clutch_card_answered`: skill, correct, coarse time-remaining bucket.
- `clutch_completed`: outcome, score, accuracy, best combo, duration.
- `clutch_abandoned`: exchange index and reason.
- `clutch_quality_downgraded`: from, to, coarse frame-time bucket.

Never send prompt text, chosen answer text, email, or username. If custom analytics is unavailable on the free Vercel plan, retain these as typed no-op hooks until a zero-cost analytics path is selected; telemetry must not block the feature.

Initial balancing targets:

- First-attempt Beginner win rate: 45–65%.
- Median run duration: 75–100 seconds including feedback.
- Retry rate after defeat: at least 30%.
- Pass rate: under 15% of cards after the guided run.
- Automatic downgrade rate: under 20% of supported mobile sessions.

## 17. Risks and controls

| Risk | Control |
|---|---|
| New engine destabilizes React app | Isolate one import adapter, lazy chunk, and spike cleanup first |
| Phaser 4 regression | Exact pin; adapter boundary permits Phaser 3 fallback |
| Low-end phones stutter | Normal default, DPR cap, particle pools, adaptive one-way downgrade |
| Assets make first load slow | Separate manifests, compressed WebP/OGG, strict budgets, preload only on intent |
| React and scene disagree | Reducer is canonical; scene only follows typed render commands |
| Background tab breaks timer | Practice monotonic pause; Official reconciles to immutable server `endsAt` |
| Flash/motion harms accessibility | DOM UI, reduced-motion mode, no shake/flash requirement |
| Players farm XP | One reward per day and pure idempotent reward calculation |
| Scores are cheated | Practice is unranked; Official grading, scoring, timing, and rewards are server-authoritative |
| Game becomes spectacle without learning | Damage only follows correct debate decisions; judge ballot names the decisive skill |
| Art scope balloons | Procedural vertical slice first; sprite production begins after fun is proven |

## 18. Definition of done

Clutch Round v1 is done when:

- It launches from Home and completes one deterministic 12-card, 90-second run.
- The state machine, scoring, win gate, daily reward, and persistence have automated tests.
- The arena has distinctive Flowline feedback for every supported skill.
- High, Normal, reduced-motion, muted, Focus Run, and renderer-failure paths work.
- It is usable by keyboard and screen reader without relying on the canvas.
- It meets the bundle, asset, response, frame-rate, and cleanup budgets above.
- The judge ballot clearly explains the outcome and offers a useful next action.
- Replaying cannot duplicate the daily reward.
- Official API payloads do not expose answer keys and never trust client score, damage, time, or correctness.
- The protected Vercel preview passes desktop and mobile end-to-end checks before production promotion.

## 19. Immediate next action

Implement Phase 0 only: the isolated Phaser spike plus measurement harness. Do not create final art or profile fields until the spike proves the engine boundary, fallback path, cleanup behavior, and bundle/performance budgets.
