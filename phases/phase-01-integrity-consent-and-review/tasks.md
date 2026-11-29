# Phase 01 tasks

## 1 · Integrity client library

- [ ] `src/lib/integrity.ts`: `INTEGRITY_NOTICE_VERSION = 'integrity-notice-v1'`; types for notice, report, timeline page and review bodies, copied from the ADR 0002 contract; label maps and event wording from screens.md; `qk.integrityReport(id)`, `qk.integrityTimeline(id, source)` added to `src/lib/queries.ts`
- [ ] Hooks: `useIntegrityNotice(interviewId)` (candidate auth), `useIntegrityReport(id)` and `useIntegrityTimeline(id, source)` (staff auth, `retry: false` on 403), `useReviewIntegrityEvent`, `useReviewIntegrityReport` (invalidate both keys, sonner toast)
- [ ] `recordIntegrityConsent(interviewId)`: posts consent, retries network errors and 5xx 3 times at 1 s, 2 s, 4 s, never throws

**Check:** `npx tsc -b --noEmit` exits 0.

## 2 · Candidate notice and consent

- [ ] In `CandidateInterview.tsx`, call `useIntegrityNotice` when the confirm modal opens; keep "Yes, start interview" disabled while it is loading
- [ ] `enabled: true`: render the D01 integrity rules list, paragraph, notice version and checkbox text; on "Yes, start" call `recordIntegrityConsent` without awaiting, then run `begin()` as today
- [ ] Anything else (error, `enabled: false`): render today's rules and checkbox untouched; no consent call

**Check:** with DevTools open, at company A one `GET .../integrity/notice` then one `POST .../integrity/consent` with body `{"noticeVersion":"integrity-notice-v1","granted":true}`; at company Z the notice call returns `enabled: false`, no consent request is made, and the modal text matches `git show HEAD:src/pages/candidate/CandidateInterview.tsx` lines 391-408.

## 3 · Recruiter integrity section

- [ ] `src/pages/interviews/IntegritySection.tsx` per screens.md D02: header, evidence level badge with `evidenceLevelExplanation`, consent line, coverage row, limitations, counts by source, timeline with source filter and "Load more", per-event review control with note, report review panel
- [ ] Review controls (per event and panel) are disabled with a "Read-only for interviewers" hint when the staff user's role is INTERVIEWER
- [ ] `finished: false` shows the note "Interview not finished: this report updates as events arrive."
- [ ] Mount it in `InterviewDetail.tsx` below the existing left-column cards; render nothing while the report query errors with 403
- [ ] States: Skeleton while loading, `Empty` for no events, inline error with Retry for other errors

**Check:** `npx tsc -b --noEmit` and `npm run lint` exit 0, and `grep -niE "cheat|ai-generated|written by ai|percent" src/pages/interviews/IntegritySection.tsx src/lib/integrity.ts` prints nothing.

## 4 · Prove it on the running system

- [ ] With API phase 01 deployed: at company A run one interview and exit fullscreen once; open it as a recruiter; confirm Inconclusive, the coverage row and consent Granted; mark the "Left fullscreen" event Not relevant with a note; save a review decision; reload
- [ ] Open the same page as an INTERVIEWER: controls disabled, no error toast
- [ ] At company Z: open the candidate modal and an interview page as a recruiter
- [ ] `npm run build`, then search the fresh bundle

**Check:** after reload the event still shows Not relevant with its note and the decision is filled in; at Z the modal matches today's text and no integrity section appears; after `npm run build`, `grep -lE "cheated|AI-generated|written by AI" dist/assets/*.js` prints nothing.

## Traps in this phase

- `api()` retries once on 401 and some mutations toast errors globally; a 403 from the report means "feature off" and must not toast.
- `index.css` remaps every colour palette to neutral; evidence level and severity must be readable from the label and Badge fill/border, not colour.
- `begin()` enters fullscreen; awaiting anything before it delays fullscreen. Keep the consent call un-awaited.
- `oxlint` lints `dist/` too; build after lint, or old bundle warnings mix in.
- The existing `AuthenticityPanel` contains "AI" verdict text and a percentage; the bundle grep in task 4 deliberately avoids matching its strings ("Likely read from AI", "likely own words"). Do not edit that panel in this phase.
