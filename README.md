# HireOnto Portal

The HireOnto web app: the recruiter workspace, the candidate AI-interview portal (with Tovia, the AI interviewer) and guest review pages.

**Stack:** Vite 8, React 19, TypeScript, Tailwind CSS v4, TanStack Query, React Router 7, Socket.IO client, LiveKit, Recharts

This repo is the frontend only. It needs the HireOnto backend API running (REST + Socket.IO).

## Run locally

Requires Node.js 20+ and the backend running on `http://localhost:3001`.

```bash
npm install
npm run dev        # http://localhost:3000
```

The dev server runs on port 3000 because the backend's `APP_URL` (used in invite emails) points there. It proxies `/api/*` and `/socket.io` to `VITE_PROXY_TARGET`.

## Environment variables

All variables live in `.env` (gitignored). `VITE_*` values are baked into the browser bundle at build time, so never put secrets in them.

| Variable | Local | Production |
|---|---|---|
| `VITE_API_URL` | `/api` (proxied by Vite) | `https://api.your-domain.com` |
| `VITE_SOCKET_URL` | `http://localhost:3001` | `https://api.your-domain.com` |
| `VITE_PROXY_TARGET` | `http://localhost:3001` | not used |

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Dev server on :3000 with API proxy |
| `npm run build` | Type-check and build to `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run lint` | Lint with oxlint |

## Deploy (Vercel)

1. Import the repo in Vercel. Framework, build command (`npm run build`) and output (`dist`) come from `vercel.json`.
2. Add `VITE_API_URL` and `VITE_SOCKET_URL` (your backend URL) under Settings → Environment Variables.
3. Deploy, then point your domain (e.g. `app.your-domain.com`) at it.

`vercel.json` rewrites every path to `index.html`, so deep links such as `/jobs/:id` and candidate invite links work on refresh.

On the backend, set `APP_URL` to this portal's URL (invite emails link here) and allow this domain in CORS.

## Routes

| Path | Who | What |
|------|-----|------|
| `/` | staff | Dashboard: KPIs, funnel, setup checklist, live interview counts |
| `/jobs`, `/jobs/new` | staff | Job cards, 4-step job builder |
| `/jobs/:id` | staff | Pipeline (fit scores, bulk shortlist/hold/reject, send interviews, resume upload), interview design, knowledge docs, settings |
| `/candidates/:id` | staff | Profile, resumes, tags, notes, GDPR export/delete |
| `/interviews`, `/interviews/:id` | staff | Status tracking, extend/resend/cancel, AI evaluation + override, team and guest reviews, live proctoring timeline |
| `/analytics`, `/team`, `/audit`, `/settings` | staff | Analytics charts, invites, audit log, branding and plan usage |
| `/welcome` | public | Product overview page to share with clients |
| `/candidate/interview/:accessToken` | candidate | Invite link → temp password → camera/system check → AI interview with Tovia: **voice** over LiveKit when the backend has LiveKit keys, otherwise **chat**. Proctoring runs in both. |
| `/guest/review/:token` | guest | One-off rating and comments |

The workspace's `primaryColor` / `secondaryColor` theme the whole UI, including the candidate pages.

## Notes

- File uploads PUT directly to presigned S3/R2 URLs, so the storage bucket must allow CORS from this portal's domain.
- Optional interviewer video clips: drop `listening.mp4` and `talking.mp4` into `public/tovia/`. Without them the interview room shows the animated Tovia avatar.
