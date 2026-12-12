# Rhetorica

Rhetorica helps you speak up in everyday conversations. Pick a situation, try an answer, and practice one thing you want to do better next time.

[Try Rhetorica](https://rhetorica-xi.vercel.app/)

## What you can try

- **Find the words:** Explain an idea without getting tangled.
- **Handle the pushback:** Respond when someone challenges your point.
- **Make your point land:** Show why an idea matters.
- **Take the floor:** Start and structure a contribution to a group.

The written starting-point check helps you choose what to practice first. Pick a daily target of 2, 5, or 10 minutes and follow a four-week practice plan. The dates are estimates, not promises about when you’ll master a skill.

**Rhetorica Labs** lets you record two short answers, replay them, and try a speaking drill. Click **Test Login** on the homepage to open the browser preview without an account. Guest recordings are not uploaded. The preview does not transcribe or score your voice. Cloud assessment is a separate, invitation-only adult pilot.

## Run locally

You’ll need Node.js 24.

```sh
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). Vite starts the frontend on port 3000 and proxies API requests to Express on port 3001 by default. [The health endpoint](http://localhost:3000/api/health) checks that the API is running.

Test Login does not require an API key. To configure provider-backed features, copy [`.env.example`](.env.example) to `.env.local` and fill in the settings you need. Keep real keys and service account credentials out of Git. The optional Gemini-powered boss fight falls back to a multiple-choice challenge when its key is unset.

## Development

- `src/` contains the React app, learning paths, and Labs.
- `server/` contains the Express API and Firebase integration.
- `api/` contains the Vercel function entry point.

```sh
npm run lint
npm test
npm run build
```

Vercel serves the Vite build from `dist/` and the Express API through its function entry point. To self-host, run `npm run build` followed by `npm start`. For Firebase-backed deployments, publish [`firestore.rules`](firestore.rules) to the intended database and authorize your domain in Firebase Auth if you use Google sign-in.

See [Labs replay validation](docs/LABS_REPLAY_VALIDATION.md) and [learning pilot setup](LEARNING_PILOT.md) for feature limits and configuration.
