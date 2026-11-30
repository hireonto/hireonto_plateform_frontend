# Phase 02 - integrity-consent-and-review

**Goal:** At companies with integrity analysis on, show candidates an accurate notice of what is logged and record their consent on the server, and let recruiters review an interview's integrity timeline and report; at every other company, change nothing.

**Who it is for:** candidates at those companies, who are told exactly what is logged and why; recruiters and admins, who afterwards can open an "AI Interview Integrity" section on an interview, see the evidence level, coverage gaps and consent status, filter the event timeline, mark events relevant or not, and record a review decision. None of that is possible today.

**Depends on:** API phase 01 integrity-foundation deployed. Endpoints, response shapes and enum values are the "Contract shared with the portal" and "Consent" sections of `../hireonto-ai-plateform/docs/decisions/0002-integrity-evidence-model.md`.

**Done when:** against the deployed API, with test company A (flag on) and test company Z (flag off):
1. At A, the start modal shows the integrity rules and notice from screens.md D01; starting the interview sends exactly one consent call with notice version `integrity-notice-v1`, and the API report then shows consent `GRANTED`.
2. At A, the recruiter's interview page shows the "AI Interview Integrity" section with evidence level "Inconclusive", coverage showing Screen, Transcript and Editor as "Not available", and the timeline.
3. Marking one event "Not relevant" with a note, and saving a review decision, both persist across a page reload.
4. At Z, the candidate modal text is byte-for-byte today's (five rules and checkbox unchanged), no consent call is sent, and the recruiter page has no integrity section.
5. No text in the new section or in the new notice says "cheated", "AI-generated" or "written by AI", or shows a number as a percentage.

## In scope

| Item | Notes |
|---|---|
| Notice lookup | When the start modal opens, `GET /sessions/:id/integrity/notice` with candidate auth. While it loads, the "Yes, start" button stays disabled (it already is until the checkbox is ticked). Any error or `enabled: false` means today's modal, unchanged. |
| Integrity notice variant | Only when `enabled: true`: the rules list and checkbox text from screens.md D01, which describe what is actually logged (no tab-switch strike, no screen monitoring, paste length logged), plus the integrity paragraph and notice version. |
| Consent call | Only when `enabled: true`: on "Yes, start interview", `POST /sessions/:id/integrity/consent {noticeVersion, granted: true}`, not awaited before the interview starts; on a network error or 5xx, retry up to 3 times (1 s, 2 s, 4 s), then give up silently. The API report shows "consent not recorded" in that case (ADR 0002). |
| Types and hooks | `src/lib/integrity.ts`: types copied from the ADR 0002 contract, label maps from screens.md, `qk.integrityReport`, `qk.integrityTimeline`, `useIntegrityNotice`, `useIntegrityReport`, `useIntegrityTimeline` (infinite, `nextCursor`), review mutations with invalidation and sonner toasts. |
| Recruiter section | `src/pages/interviews/IntegritySection.tsx`, rendered in `InterviewDetail.tsx` below the existing left-column cards when the report query succeeds; a 403 renders nothing. Existing cards (`ProctoringCard`, `AuthenticityPanel` and the rest) are not changed. |
| States | loading, empty timeline, interview not finished, interviewer read-only, error with retry, hidden on 403. |

## Out of scope

- The existing `AuthenticityPanel`, which already shows "Likely read from AI" and a "likely own words" percentage: unchanged here; rewording it to the PRD's rules is in WORKLIST.md for PRD phase 4.
- Screen share capture: PRD phase 2. Coding editor and telemetry: PRD phase 3. Evidence viewer and export: PRD phase 4.
- Turning the page into tabs: the page has none and the owner asked not to change other things.
- Re-enabling TAB_SWITCH / FOCUS_LOST, batching proctoring events, adding a test runner: WORKLIST.md.

**Removes tests:** none

**Locked tests:** none

**Gate runs:** npx tsc -b --noEmit

**Budget:** 900 lines, 6 files

## Decisions

- Consent notice (owner, 2026-11-30): D01 must disclose everything the integrity timeline will show, including the AI interviewer's analysis (for example whether an answer seems read out), the candidate remarks it flags, its integrity flags, and disconnections; and the "never an automatic decision" line must be reworded, because strikes do end the interview. To be written into screens.md D01 when this phase is re-reviewed. Raised by the 2026-11-30 docs review.

- Candidates at flag-off companies see exactly today's modal. The owner chose (2026-11-29) to correct the inaccurate rules wording only where integrity is on.
- The integrity section is a card, not a tab, so the existing layout stays.
- Consent never blocks a candidate from starting; a failed consent call is retried, then visible to the recruiter as a limitation (ADR 0002 "Consent").
- Event rows are labelled "Observed" (they are recorded facts); interpretations, when later phases add them, are labelled "Possible". "Matched" arrives with screen-to-speech in PRD phase 2.
- No locked tests: the portal has no test runner yet. The gate runs the typecheck (the project's lint check runs as a normal check); "Done when" is proved by hand in task 4.
