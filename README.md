# Codex UI (Bun + React + TypeScript)

## Setup
1. Install deps
   - `bun install`
2. Add your API key
   - Copy `.env.example` to `.env` and set `CODEX_API_KEY`

## Run
- API server: `bun run server`
- Web app (Vite): `bun run dev`

The UI proxies `/api/*` requests to the Bun server on `http://localhost:8787`.

## Endpoints
- `POST /api/run`
  - Body: `{ "prompt": "...", "threadId": "optional" }`
  - Response: `{ "threadId": "...", "response": "..." }`
