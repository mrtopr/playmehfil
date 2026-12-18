# PlayMehfil (Mehfil) — Bollywood Music Streaming Application

A full-stack music streaming web application for Bollywood and Indian music, featuring real-time synchronized listening rooms, AI-driven recommendations, and a production-ready edge architecture.

## Features
- **Audio streaming** with multi-bitrate support and YouTube fallback
- **Listen Together rooms** — real-time WebSocket synchronization via PieSocket for shared playback
- **AI recommendation engine** (FastAPI microservice) using vector embeddings and cosine similarity with reinforcement learning from listening telemetry
- **10-band graphic equalizer** with presets via Web Audio API
- **Synchronized lyrics** with karaoke-style scrolling and seek-on-tap
- **Shazam-style audio recognition** via AudD integration
- **Bollywood movie soundtrack archive** with curated discographies
- **Progressive Web App** with offline caching (IndexedDB) and installability
- **JWT authentication** with bcrypt password hashing, backed by PostgreSQL (Prisma ORM)

## Screenshot

![Mehfil Desktop Preview](preview-desktop.jpg)

## Tech Stack
- **Frontend:** React 19, Vite, Zustand, React Router 7, Web Audio API, Phosphor Icons, Lucide React, Motion
- **Backend:** Hono (TypeScript), Prisma ORM, PostgreSQL (Neon / Supabase), Zod validation, bcryptjs, JWT
- **Edge Runtime:** Cloudflare Workers (Wrangler) with Node.js compatibility
- **ML Service:** FastAPI, scikit-learn, NumPy (vector similarity & recommendation engine)
- **Real-time Sync:** PieSocket WebSocket gateway
- **Audio Sources:** JioSaavn API, YouTube fallback, Internet Archive
- **Deployment:** Vercel / Cloudflare Pages (frontend), Cloudflare Workers / Docker (backend), Render / Railway (ML service)

## Project Structure
```
playmehfil/
├── frontend/                 # React 19 SPA (Vite)
│   ├── public/               # Icons, manifest, service worker
│   ├── src/
│   │   ├── api/              # HTTP clients (JioSaavn, Archive, Auth, Telemetry)
│   │   ├── automix/          # AutoMix engine (deck, analysis, DSP, workers)
│   │   ├── components/       # UI (Player, Equalizer, Modals, Layout)
│   │   ├── pages/            # Routes (Home, Search, Library, Artists, MovieSongs)
│   │   ├── store/            # Zustand stores (Player, Auth, Queue, Sync)
│   │   └── utils/            # Web Audio engine, Vibrant extractor, ML client
│   ├── .env.example
│   └── vite.config.js
│
├── backend/                  # Hono TypeScript API (Node / Cloudflare Edge)
│   ├── api/                  # Serverless entry points (Vercel, Cloudflare)
│   ├── prisma/               # Schema & migrations
│   ├── src/
│   │   ├── modules/          # Auth, Telemetry, Search, YouTube, Albums, Artists, etc.
│   │   ├── app.ts            # Hono routing & middleware
│   │   └── server.ts         # Dual runtime server
│   ├── .env.example
│   ├── wrangler.toml
│   └── package.json
│
├── ml-service/               # Python FastAPI Recommendation Engine
│   ├── main.py               # Cosine vector matcher & endpoints
│   ├── seed_data.py          # Data seeding
│   └── requirements.txt
│
├── showcase-site/            # Static marketing page
│
└── LICENSE                   # MIT License
```

## Getting Started

### Prerequisites
- Node.js >= 18
- Python >= 3.10 (for ML service)
- PostgreSQL database (Neon, Supabase, or local)

### Backend
```bash
cd backend
cp .env.example .env
# Edit .env: set DATABASE_URL, JWT_SECRET, FRONTEND_URL
npm install
npx prisma generate
npx prisma db push
npm run dev
# API runs on http://localhost:3000
```

### Frontend
```bash
cd frontend
cp .env.example .env
# Leave VITE_API_URL empty for Vite proxy, or set to backend URL
npm install
npm run dev
# App runs on http://localhost:5173
```

### ML Service (Optional)
```bash
cd ml-service
python -m venv venv
source venv/bin/activate  # Windows: .\venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

### Environment Variables
Backend (`.env`):
- `DATABASE_URL` — PostgreSQL connection string (required)
- `JWT_SECRET` — Strong random string (required)
- `FRONTEND_URL` — CORS origin(s), e.g. `http://localhost:5173`
- `AUDD_API_TOKEN` — Optional, for audio recognition
- `LASTFM_API_KEY` / `LASTFM_API_SECRET` — Optional, for scrobbling
- `LISTENBRAINZ_TOKEN` — Optional, for scrobbling

Frontend (`.env`):
- `VITE_API_URL` — Backend URL (empty = Vite proxy)
- `VITE_ML_SERVICE_URL` — ML service URL, e.g. `http://localhost:8000`

## Author
Sachin Kumar ([@mrtopr](https://github.com/mrtopr))

## License
This project is licensed under the [MIT License](LICENSE).