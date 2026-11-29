# 0001 - Vite + React SPA with TanStack Query, deployed to Vercel

**Status:** Accepted · 2026-11-29 (recorded from the existing code)

**Applies to:** src/, vite.config.ts, vercel.json

## Context

One portal serves recruiters, candidates in a live AI interview (LiveKit, MediaPipe proctoring) and guest reviewers, all backed by the HireOnto API.

## Decision

- Vite 8, React 19, TypeScript, Tailwind v4, react-router-dom 7, TanStack Query 5, socket.io-client (`/recruiter`, `/interview`), LiveKit client.
- Pages under `src/pages/<area>/`, shared code in `src/lib/` and `src/components/`.
- API base `VITE_API_URL` (fallback `/api`); the dev server proxies `/api` and `/socket.io` to the API on :3001.
- Workspace colours from tenant branding theme the UI.
- Vercel deploy, SPA rewrite of every path to `/index.html`.

## Consequences

No automated tests yet; typecheck and oxlint are the only gate checks.

## Alternatives considered

- **Next.js for the portal**: not chosen; it is an authenticated SPA with no SEO needs.
