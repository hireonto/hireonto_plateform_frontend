# Phase 01 screens

| ID | Screen | States | Export |
|---|---|---|---|
| D01 | Candidate start modal, integrity variant (flag on only) | notice loading, default, consent ticked | docs/design/exports/D01-consent-notice.png |
| D02 | Recruiter interview page, AI Interview Integrity section | loading, empty timeline, filled, not finished, interviewer read-only, error | docs/design/exports/D02-integrity-section.png |

Exports are produced by `/phaseproof:design 01` after this doc passes review.

## D01 · Candidate start modal, integrity variant

Shown only when `GET /sessions/:id/integrity/notice` returns `enabled: true`. Otherwise the modal is exactly today's.

Same title, description and buttons as today. Rules list:
1. "Speak naturally — answer, explain your thinking, and ask for a repeat if needed."
2. "Your transcript appears live on the right side of the call."
3. "Keep your face in view. Camera off, a covered camera, or another person in frame is logged, and counts as a strike."
4. "The interview runs in fullscreen. Leaving fullscreen, muting your microphone, and pasting text are logged (for pastes, only the length, never the content)."
5. "{MAX_STRIKES} strikes end the interview. Once started, the interview cannot be paused."

Paragraph under the list:
"For integrity review, HireOnto records these events with timestamps. A person at {preview.company.name} reviews them together with your answers. They are evidence for a human reviewer, never an automatic decision."

Small muted line: "Notice version integrity-notice-v1".

Checkbox: "I'll take this interview alone and consent to video and audio recording and the activity logging described above."

## D02 · AI Interview Integrity section

- Card title "AI Interview Integrity", eyebrow "Evidence for human review".
- Evidence level badge and the API's `evidenceLevelExplanation` under it. Labels: `low` Low, `moderate` Moderate, `high` High, `inconclusive` Inconclusive.
- Consent line: `GRANTED` "Consent recorded ({noticeVersion}, {recordedAt})", `DECLINED` "Candidate declined integrity review", `NOT_RECORDED` "Consent not recorded".
- Coverage row: Browser, Camera, Screen, Transcript, Editor; `available` Available, `partial` Partial, `not_available` Not available.
- Limitations: bulleted, from the report.
- Counts by source: stat tiles with plain names (browser Browser, camera_vision Camera, ai_interviewer AI interviewer, others title-cased).
- Not finished: note "Interview not finished: this report updates as events arrive."
- Timeline: source filter (All plus each source present); each row shows "Observed", time, plain event name, source, severity badge (info Info, warning Warning, strike Strike), "Unauthenticated source" tag when `ingestPath` is `public_unauthenticated`, and the review control.
- Plain event names: PAGE_VISIBILITY_CHANGED "Switched tab or window", WINDOW_FOCUS_LOST "Window lost focus", FULLSCREEN_EXITED "Left fullscreen", PAGE_PASTE_DETECTED "Pasted text ({payload.length} characters)", MULTIPLE_PERSONS_DETECTED "More than one person in camera view", PROCTORING_SIGNAL the original name from `payload.originalType`, humanized; anything else humanized.
- Per-event review control: Relevant (`relevant`), Not relevant (`not_relevant`), Clear (`unreviewed`), with an optional note.
- Review panel: status Unreviewed (`unreviewed`), In review (`in_review`), Reviewed (`reviewed`); decision; notes; Save.
- Interviewers: all review controls disabled, hint "Read-only for interviewers".
- Loading: Skeleton. Empty timeline: "No integrity events recorded for this interview." Error: message with Retry. 403: section not rendered.
- No wording says "cheated", "AI-generated" or "written by AI", and no number is shown as a percentage.
