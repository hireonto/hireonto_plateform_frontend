**Goal:** The portal opens in a light theme by default, with a sun/moon switch in the app shell (desktop sidebar, mobile header) that changes to dark; the choice is remembered in this browser.

**Done when:** in a fresh browser profile, `/login`, the dashboard and a candidate interview link open light (`document.documentElement.dataset.theme === "light"`, white background, no dark flash on a hard reload). Body text, modals, primary buttons, inputs, selects and charts are readable, including for a workspace with a brand colour set. The switch turns every page dark and back, and after a reload the last choice is kept, on pages outside the shell too.

**Check:** walk `/login`, the dashboard, a job, an interview page with a modal open, and a candidate interview link in both themes in the browser; then `npx tsc -b --noEmit && npm run lint` exits 0.

**Gate runs:** npx tsc -b --noEmit
