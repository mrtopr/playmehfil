# Play Mehfil

> Full-stack Bollywood music streaming app with AI recommendations, AutoMix and Listen Together rooms.

Full-stack music streaming web app for Bollywood/Indian music. `frontend/` is a Vite + React SPA (pages, automix, store, api, hooks); `backend/` is a Hono + TypeScript API on Prisma/PostgreSQL (Neon serverless adapter) with JWT auth, Vitest tests and an esbuild/Vercel bundle; `ml-service/` is a FastAPI microservice for ML features and recommendations; `showcase-site/` is a static promotional site.

## Features

- Audio streaming with multi-bitrate support, an audio proxy and YouTube fallback
- Listen Together rooms with real-time playback synchronization (WebSocket/PieSocket)
- AI recommendation engine (FastAPI: `/api/ml/features`, `/api/ml/rank-search`, `/api/ml/recommend`, `/api/ml/update-profile`, `/health`) using vector embeddings, cosine similarity and listening-feedback telemetry
- AutoMix engine (`frontend/src/automix`)
- JWT authentication with bcryptjs hashing backed by PostgreSQL/Prisma
- Search, playlists, liked songs, lyrics fetching and a full player UI
- OpenAPI docs via @hono/zod-openapi + Scalar reference
- Vitest unit tests, Playwright e2e scripts and an esbuild Vercel/Cloudflare bundle
- Showcase landing page (`showcase-site/index.html`) and docs in `docs/`

## Tech Stack

- Frontend: React, Vite, TypeScript, Zustand, React Router, Motion, Phosphor/Lucide icons, node-vibrant
- Backend: Hono, @hono/node-server, @hono/zod-openapi, Prisma, Neon Postgres, Zod, bcryptjs, jsonwebtoken, Vitest
- ML service: Python, FastAPI, Uvicorn (see `ml-service/requirements.txt`)
- Showcase: static HTML/CSS

## Project Structure

```text
.github/
  workflows/
  copilot-instructions.md
backend/
  api/
  prisma/
  src/
  .env.example
  .gitignore
  README.md
  package.json
  restart-backend.ps1
  start-and-test.ps1
  start-and-test2.ps1
  start-server.bat
  test-audio-proxy.mjs
  test-full.ps1
  test-lyrics.mjs
  test-server.ps1
  tsconfig.json
  tsx.json
  vercel.json
  wrangler.toml
docs/
  API_DOCS.md
  AUTOMIX_DESIGN.md
frontend/
  e2e/
  playwright-report/
  public/
  src/
  styles/
  test-results/
  .env.example
  PRODUCTION.md
  bun.lock
  fetch-icons.js
  index.html
  package.json
  playwright.config.js
  styles.css
  vercel.json
  vite.config.js
  vitest.config.js
ml-service/
  Dockerfile
  main.py
  requirements.txt
  seed_data.py
showcase-site/
  assets/
  index.html
.gitignore
LICENSE
README.md
README.old.md
app-screenshot.png
bunfig.toml
dp.png
google3331008d037c388d.html
mehfil-logo.png
preview-desktop.jpg
... +1 more files
```

## Getting Started

### Prerequisites

- Node.js 20+ and npm
- PostgreSQL database (Neon, Supabase or local)
- Python 3.10+ for the optional ML service
- Optional third-party tokens for lyrics/audio metadata

### Installation

```bash
cd backend && npm install && npx prisma generate && npx prisma db push
cd ../frontend && npm install
cd ../ml-service && pip install -r requirements.txt
```

### Run

```bash
# backend (http://localhost:3000 or configured port)
cd backend && npm run dev
# frontend
cd frontend && npm run dev
# ML service (http://localhost:8000)
cd ml-service && uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

### Environment Variables

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection string used by Prisma |
| `JWT_SECRET` | Secret for signing auth tokens |
| `FRONTEND_URL` | Allowed frontend origin / callback base |
| `AUDD_API_TOKEN` | Audio recognition API token (lyrics/metadata lookup) |
| `LASTFM_API_KEY`, `LASTFM_API_SECRET` | Last.fm API credentials for artist/track metadata |
| `LISTENBRAINZ_TOKEN` | ListenBrainz user token for listening history features |

## Usage

- Backend: `npm run build`, `npm test`, `npm run prisma:push`, `npm run prisma:generate`; see `backend/API_DOCS.md` (moved to `docs/API_DOCS.md`) for the REST reference.
- Frontend: `npm run dev`, `npm run build`, `npm test`, `npm run test:e2e` (Playwright).
- ML service is optional; run it when you want live recommendations.

## Notes

- Screenshots and brand assets (`app-screenshot.png`, `preview-desktop.jpg`, `screenshot-mobile.png`, `dp.png`, `mehfil-logo.png`) remain in the project root.
- Helper start/test scripts (`restart-backend.ps1`, `start-and-test*.ps1`, `test-*.mjs`, `start-server.bat`) remain in `backend/`; runtime logs were removed during tidy; API docs moved to `docs/` alongside `AUTOMIX_DESIGN.md`.
- Original README preserved as `README.old.md`.

## Links

- **Repository:** [https://github.com/mrtopr/playmehfil](https://github.com/mrtopr/playmehfil.git)
- **Category:** Web Apps
