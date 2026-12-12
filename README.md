<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://ai.google.dev/static/site-assets/images/share-ais-513315318.png" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/16f0b792-500a-4bc8-911a-51f1322ec8e4

## Run Locally

**Prerequisites:** Node.js 24

1. Install dependencies:
   `npm install`
2. Copy `.env.example` to `.env.local` and set `GEMINI_API_KEY` to your
   Gemini API key. This powers the **boss fight's live AI showdown** (the
   `/api/boss/judge` route). It's optional — without a key, the boss fight
   automatically falls back to a multiple-choice finishing move, so the
   feature still works and graduation is never blocked.
   `FIREBASE_WEB_API_KEY` is optional for the checked-in Firebase project and
   can be set when using a different Firebase project. The API uses it to
   verify Firebase ID tokens before any route runs.
3. Run the app:
   `npm run dev`

This starts both the Vite dev server (`http://localhost:3000`) and the
Express API server (`http://localhost:3001`) together; the frontend proxies
`/api` requests to the API server. Verify the connection at
`http://localhost:3000/api/health` (API process only, not Firebase).
The Express server reads `.env.local` before `.env`; exported environment
variables take precedence. Keep `.env.local` out of source control.

### Architecture

- `src/` — React frontend. Talks to Firebase Auth directly (client SDK), and
  to the Express API (`/api/users/:uid`) for reading/writing user profile
  data instead of talking to Firestore directly.
- `server/` — Express backend. Forwards each request's Firebase ID token to
  Firebase Auth for verification, then to Firestore's REST API on the
  frontend's behalf. Firestore's own security rules (`firestore.rules`)
  enforce ownership, canonical email, field sets, and value bounds.

### Verification

- `npm test` runs the reliability and security regression suite.
- `npm run lint` typechecks the frontend and API.
- `npm run build` creates the production frontend in `dist/`.

### Learning progression

- Policy Beginner and Intermediate are the currently available curriculum tracks; other formats and Advanced are shown as **Coming Soon**.
- Curriculum lessons require 70% accuracy to pass. XP scales with performance, and 90% accuracy marks a module as mastered.
- The home-screen case brief tracks course-wide argument strength and recommends the weakest unlocked module to revisit.

Profile writes are serialized in the browser and schema-validated by the API.
Before deploying, publish the repository's `firestore.rules` to the named
Firestore database; keeping the file locally does not activate those rules.

For the private beta, progression remains client-calculated and bounded by
validation. A cheat-resistant public leaderboard will require trusted server
credentials plus action endpoints that calculate XP/unlocks in transactions;
whole-profile writes should be retired before competitive rewards have value.

### Production (self-hosted)

`npm run build` builds the frontend into `dist/`, then `npm run start` runs
a single Express process that serves the built frontend and the `/api`
routes together on `PORT` (default 3001).

### Deploy to Vercel

The frontend and the API deploy together as one Vercel project:
- The Vite frontend builds to `dist/` (static).
- The Express API is exposed as a serverless function at `api/[...path].mjs`
  (it loads the bundle built from `server/app.ts`), so every `/api/*` request
  is handled server-side — same-origin, no CORS.

Steps:

1. Install the CLI and log in:
   `npm i -g vercel` then `vercel login`
2. From the project folder, deploy:
   `vercel` (creates a preview) or `vercel --prod` (production).
   The CLI uploads the folder directly — no GitHub repo required.
3. **(Optional) AI boss fight:** add the Gemini key so the boss's live-AI
   finale works — `vercel env add GEMINI_API_KEY` (paste your key, choose
   Production). Without it the boss fight falls back to a multiple-choice
   finisher, so it still works.
4. **(Required for Google sign-in):** add your new Vercel domain
   (e.g. `your-app.vercel.app`) to **Firebase Console → Authentication →
   Settings → Authorized domains**. Email/password sign-in works without this;
   Google sign-in does not.
5. **(For the leaderboard):** publish `firestore.rules` in the Firebase
   Console (Firestore → Rules) if you haven't already.
