# HireOnto Portal

The web app people actually use: recruiters manage jobs, candidates, AI phone-screening campaigns, interviews and reviews; candidates take their proctored AI interview with Tovia; guests leave reviews and decisions from shared links. It talks only to the HireOnto API (hireonto-ai-plateform) and is deployed on Vercel.

Start here: [WORKLIST.md](../WORKLIST.md) · [phases](../phases/README.md) · [decisions](decisions/) · project README: [README.md](../README.md)

## The one number

**10 paying companies running AI interviews on HireOnto by 31 March 2027.** (Set by the owner, 2026-11-29.)

## Rules

**1. No secrets in `VITE_*` variables.** They are baked into the public bundle.

**2. All API calls go through `api<T>()` in src/lib/api.ts and TanStack Query hooks with the `qk` key factory.** That is where tokens, refresh and cache invalidation live.

**3. Staff and candidate sessions stay separate.** Staff tokens in localStorage (`hm.staff`), candidate sessions in sessionStorage (`hm.candidate`).

**4. Routes are declared in src/App.tsx.** Staff pages nest under the workspace layout.

## Checks the gate runs

`npx tsc -b --noEmit` · `npm run lint`

## Phases

| # | Phase | Done means |
|---|---|---|
| 01 | light-theme | The portal opens in a light theme by default, with a switch to dark that is remembered per browser ([scope](../phases/phase-01-light-theme/scope.md)) |
| 02 | integrity-consent-and-review | Candidates accept a recorded integrity notice; recruiters review the integrity timeline and report on a completed interview ([scope](../phases/phase-02-integrity-consent-and-review/scope.md)) |
| 03 | ai-phone-screening | A recruiter runs a screening campaign end to end against the production API |
