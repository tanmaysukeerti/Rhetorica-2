# Rhetorica Labs

Labs is an opt-in tab inside Rhetorica. The Rhetorica homepage, original navigation destinations, modules, games, account model, and learning plan are unchanged. Both the classic and everyday-learning workspaces lazy-load the same Labs panel. Labs uses the existing React/Vite frontend, Express API (also served by the existing Vercel catch-all), Firebase identity checks, and server-side Firestore access. It does not write to legacy XP or everyday-learning records.

## Try it locally

1. From the directory with `package.json`, run `npm run dev`.
2. Open the localhost URL printed by Vite. Use the existing developer preview if you do not have an invited account. If everyday-learning onboarding is active, the normal navigation appears after its first-run flow.
3. Open **Labs** in the navigation and read the local preview notice. Make an argument, then answer a counterargument. The optional microphone check and recording/playback are browser-local. When the browser can decode a usable recording, Speech Replay shows actual quiet gaps you can jump to. Choose **Use this recording** to continue without typing; the preview saves observations only, not transcripts, audio, or scores. **Use text instead** remains optional.
4. Complete **Build an Argument**, **Spot the Weakness**, and **Defend Your Position**. Identify the flaw correctly to complete the recognition drill. Either sparring topic then opens for two turns. Retry a drill to compare the two saved answers. Return to Labs after a refresh to confirm history, pace, or an unfinished second turn. Delete Labs data from **Labs privacy & data** if you want to clear this browser's Labs history.
5. Verification commands: `npm run lint`, `npm test`, and `npm run build`. Use sample practice text without personal information.

Local preview deliberately does not call cloud storage, AI, or transcription. The objective exercise uses a real answer key; original answers use explicit self-review criteria rather than fabricated scores. After both diagnostic answers, **See my scorecard** reopens the result and **Try a fresh check** starts an alternate two-question form.

On localhost, **Try the sample scorecard** opens an interactive walkthrough before any assessment or consent is required. It uses authored answers and sample timestamps (no audio), the same score calculation as Labs, an interactive rebuttal drill, and a before/after retest. It never writes sample attempts or scores to the user's history.

## Controlled cloud pilot

Server-side values only; never prefix credentials with `VITE_`. The checked-in `.env.example` leaves all approvals off. The local Express server loads `.env.local` before `.env`; deployment settings may supply the same values without a file.

| Capability | Configuration |
|---|---|
| Cloud Labs history | `LABS_PILOT_ENABLED=true`, reviewed `LABS_PROCESSING_NOTICE`, `FIREBASE_SERVICE_ACCOUNT_JSON`, and the existing verified adult invitation setup (`LEARNING_PILOT_ENABLED`, `LEARNING_PILOT_EMAILS`, `LEARNING_PRIVACY_APPROVED`, `LEARNING_PROVIDER_NOTICE`). |
| Provisional rubric feedback and adaptive follow-ups | `LABS_AI_MODEL` (a current Gateway model with structured output support) and `AI_GATEWAY_API_KEY`. Include the provider and retention terms in the reviewed processing notice. |
| Audio transcription | `LABS_VOICE_APPROVED=true`, reviewed `LABS_AUDIO_NOTICE`, and either the timed connector below or `LABS_AUDIO_MODEL` plus `AI_GATEWAY_API_KEY` for plain transcription. Enable only after confirming provider retention, approved markets and age policy, and supported codecs. |
| Word timestamps and saved replay measurements | `LABS_SPEECH_API_KEY` (server-only key restricted to Google Cloud Speech-to-Text), reviewed `LABS_TIMED_SPEECH_NOTICE`, and `LABS_SPEECH_SIGNING_SECRET` (at least 32 random characters). The [synchronous connector](https://docs.cloud.google.com/speech-to-text/docs/reference/rest/v1/speech/recognize) accepts browser-normalized mono PCM and requests word offsets and confidence. The signing secret also allows saved quiet-gap measurements with plain transcription; plain transcription alone cannot establish delivery scores. |

Cloud users affirm adult eligibility and separate Labs processing consent. Recording requires another explicit opt-in; enrollment doesn't grant browser microphone permission. **Use this recording** uploads a bounded clip after auth/consent and fills the answer box when transcription returns. The clip is not written to Firestore, and the transcript is not saved until the learner reviews and explicitly submits it. The calibration recording is never uploaded. Provider retention is governed by the verified notice, not by the app's deletion button. Do not activate the cloud pilot or invite minors based on this implementation alone.

Labs history, consent and daily pace sit in a versioned private Firestore document per UID, with a bounded recent history and preserved core completion records. Labs deletion removes this document; a separate per-account daily allowance counter contains no response content. Rubric feedback is provisional and tied to exact excerpts. An unconfigured or unreachable feedback provider falls back to self-review and authored sparring.

### Speech Replay and scoring

- Quiet gaps come from the actual waveform. Timed words can add approximate pace, possible fillers, and repeated-word cues when recognition quality and coverage are sufficient. Absence of a filler marker does not prove there were no fillers. Audio stays in memory during the Labs visit for replay; only submitted text, review cues, feedback, and optional check-ins are saved.
- The scorecard has five 20-point categories: clarity and structure, evidence, rebuttal, wording and grammar, and delivery. Rubric observations use 5/10/15/20 bands. The score uses only assessed categories and never rescales partial evidence. Delivery needs signed acoustic evidence and a timestamp tied to an exact quote from each of the two answers. Old attempts are not retroactively converted into scores.
- The next target is one scoring band in one category and is not a prediction. The plan sends the learner to that category's drill, followed by an alternate check. Retest totals are compared only across the same assessed categories.
- Accent, nervousness, and stammering are never inferred or scored. Learners can optionally say they felt rushed, stuck, or nervous to receive practice guidance.

For cloud acceptance before enabling voice: use an invited adult test account, review the rendered notice, confirm browser permission denial leaves the text flow available, record a synthetic answer, pause/resume/play/retry, transcribe and correct it, submit the two turns, refresh, compare a retry, and confirm deletion. Also verify rejects for an unauthenticated request and a request without the current consent. The local build and rubric tests do not substitute for this provider/browser check.

## Changed files

- **New UI:** `src/features/labs/Labs.tsx`, `LabRecorder.tsx`, and `labs.css`.
- **New Labs logic:** `src/features/labs/model.ts`, `client.ts`, and `model.test.ts`.
- **New server:** `server/routes/labs.ts` and `server/labsFeedback.ts`.
- **Integration:** `src/App.tsx`, `src/types.ts`, `src/components/Navigation.tsx`, `src/features/learning/LearningWorkspace.tsx`, and `server/app.ts`.
- **Configuration and verification:** `.env.example`, `firestore.rules`, `package.json`, and this guide.

Not included: real-time voice conversation, clinical speech or anxiety assessment, independent mastery certification, or a public release. To enable the pilot, complete the provider/browser run with the actual selected providers; unit tests don't establish clinical or educational validity.
