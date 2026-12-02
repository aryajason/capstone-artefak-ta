# Progress

Update this after each piece of work: what got done, what's next, anything blocked.

## Done
- Week 8: plan written (`docs/plan.md`), old frontend and backend kept in `reference/`.
- Week 9: local git repo started; `reference/` is now tracked so everyone's Claude can read it (delete before final submission).
- Week 9: `docker-compose.yml` with PostgreSQL 17.11, MinIO (coollabsio rebuild, pinned release) and Mailpit v1.31.6; root `.env.example`.
- Week 9: `backend/` shell: Express 5, Prisma 5.22.0 (pinned), CORS, `GET /health`; schema from the plan migrated (`init`).
- Week 9: `frontend/` skeleton: Vite 8 + React 19 + TypeScript + Tailwind 4 + React Router 8. Every route from the
  pages checklist exists and shows a temporary "Coming soon" page (`src/pages/ComingSoon.tsx`); `/` redirects to
  `/login`; unknown addresses show a 404 page. One page file per route in `src/pages/<role>/`, so each teammate edits
  their own file. Empty `src/api/`, `src/components/`, `src/layouts/`, `src/types/` folders are ready for Step 4–5.
- Week 9: Step 4, layouts and shared components (merge commit `37dc2ad`). The Figma design isn't ready, so the look
  copies `reference/frontend-old`.
  - Theme: every color, font (Geist), text size, corner and spacing is a named value in `src/index.css`.
    Changing the design later = changing that file. Rule added to `CLAUDE.md`.
  - Components in `src/components/`: Sidebar, TopBar, PageHeader, Card, StatCard, Button, StatusBadge, Table,
    LoadingState, EmptyState, ErrorState, ErrorScreen, Avatar, BrandMark. Icons: `lucide-react` 1.57.0 (pinned).
  - Layouts in `src/layouts/`: AppLayout (sidebar, logged-in roles), PublicLayout (visitors), AuthLayout (login
    screens), RepositoryLayout (`/repository*`: sidebar when logged in, public header otherwise). Sidebar menus per
    role are in `layouts/navigation.ts`.
  - Access: logged out -> `/login?from=<page>`, and back to that page after login. Wrong role -> 403 page inside
    the user's own layout. Group decision: no 401 page (the redirect replaces it). Each route group in
    `src/router.tsx` says which role may open it (`handle: onlyFor('ADMIN')`); each page sets its top-bar title.
  - TEMPORARY fake login: `src/api/session.ts` (one fake user per role, remembered in the browser) and the
    "Log in as a fake user" buttons on `/login` (`src/pages/auth/DevLogin.tsx`).
- Week 9: first draft of `docs/api.md` on branch `docs/api-draft` (from `main`), marked "DRAFT, needs Davi's
  review": all 24 endpoints, who may call them, example JSON, and 16 open questions at the end.
- Week 9: branch cleanup. Deleted the merged branches `chore/codespaces` and `feat/layouts-components` (local and
  GitHub); `chore/docker-setup`, `chore/backend-skeleton` and `feat/frontend-skeleton` were already gone. Removed
  the empty `refs/original` folder from the local `.git`. `docs/api-draft` stays until Davi's review is done.
- Week 9: `docs/api.md` is up for review in PR #2 (open, not merged).
- Week 9: roles changed: Arya now owns `backend/` and Davi owns `frontend/`. Mock API work stopped before any code
  was written; its plan is on branch `feat/mock-api` (not merged) for Davi to use or drop.
- Week 9: Tasks 1–3 of the auth plan on branch `feat/auth` (no PR yet):
  the contract now has registration, email verification and profile (29 endpoints, 19 open questions); migration for
  optional passwords and email verification; shared error format; backend tests on a separate test database; bcrypt
  passwords; `POST /auth/login`; the seed with 3 test users. 29 backend tests pass.
- Week 9: Tasks 4–7 of the auth plan on `feat/auth` (no PR yet, waiting for Arya's review): `GET /auth/me`; middleware
  for later features (`requireAuth`, `requireRole`, `requireCompleteProfile` in `backend/src/middleware/auth.js`);
  `POST /auth/register`, `/auth/verify-email`, `/auth/resend-code`; `PUT /auth/me/profile`;
  `PATCH /admin/users/:id/profile`. Every row of the plan's Postman guide was run against the real server, Mailpit and
  the dev database. A whole-branch review found 6 problems, now fixed with tests: emails and profile text that could
  crash the server or answer 500, and a way to overwrite a verified account's password.
  - Test users (`cd backend && npx prisma db seed`, development only): `maya@mail.ugm.ac.id` / `maya-password-123`
    (STUDENT), `rizky@ugm.ac.id` / `rizky-password-123` (ADMIN), `sari@ugm.ac.id` / `sari-password-123` (FACULTY_ADMIN).
  - Tests: `cd backend && npm test`, on a separate database `artefak_ta_test`, so they never touch dev data.
- Week 9: merged PR #2 (`docs/api.md`, still marked as a draft) and PR #4 (auth) into `main`. Deleted the merged branches
  `feat/auth` and `docs/api-draft` (local and GitHub). `feat/mock-api` stays for Davi.
- Week 9: steps 9–10, merged in PR #5; `feat/uploads` is deleted. The backend creates the MinIO bucket when it starts and stops with a clear message if MinIO is down; `POST /submissions`, `POST /submissions/:id/files`,
  `DELETE /submissions/:id/files/:fileId`, `POST /submissions/:id/submit`. Tests need `docker compose up -d`, and use a
  separate bucket `ta-artifacts-test`. Error cases: `docs/postman/README.md`.
- Week 9: deleted the merged branch `docs/progress-step-11` (local and GitHub).
- Week 9: step 11, merged into `main`; `feat/my-submissions` is deleted. `GET /submissions/me` (with `status` and `q` filters)
  and `GET /submissions/:id` (owner or admin). 154 backend tests pass; the Postman guide was run against the dev
  server. Error cases: `docs/postman/README.md`.
- Week 9: deleted the merged local branch `chore/branch-cleanup`.
- Week 9: step 12, merged into `main`; `feat/admin-review` is deleted. The admin queue `GET /admin/submissions`, `verify` (code
  `TA-XXXX-XXXX-XXXX`, emailed to the student), `request-revision` with a note, and `PATCH /submissions/:id` for the
  admin and the student. 163 backend tests pass; the Postman guide was run against the dev server and Mailpit.
  Error cases: `docs/postman/README.md`.
- Week 9: step 13, merged into `main`; `feat/code-check` is deleted. `POST /verification/check` and
  `PATCH /verification/:code/revoke` for `FACULTY_ADMIN`. The revoke reason is kept in the `CODE_REVOKED` audit entry
  (no column for it). `GET /verification/history` (P2) is not done. 168 backend tests pass; the Postman guide was run
  against the dev server. Error cases: `docs/postman/README.md`.
- Week 9: step 14, merged into `main`; `feat/repository` is deleted. The public repository `GET /artifacts` (search, year,
  sort, pages), `GET /artifacts/:id`, `GET /artifacts/:id/files/:fileId/download` (follows the access policy), and
  `GET /submissions/:id/files/:fileId/download` (owner or admin, any state). Keywords match only whole. 175 backend
  tests pass; the Postman guide was run against the dev server. Error cases:
  `docs/postman/README.md`.
- Week 9: merged into `main`; `feat/stats-demo-seed` is deleted. `GET /admin/stats`, and `npx prisma db seed` now also adds
  demo data: 4 demo students (password `demo-password-123`) and 11 submissions in every state, with real files in
  MinIO, codes and audit history. Rerunning it resets only the demo submissions. 178 backend tests pass. Demo logins,
  codes to try and error cases: `docs/postman/README.md`.
- Week 9: step 16, merged into `main`; `docs/postman-collection` is deleted. A Postman collection,
  `docs/postman/artefak-ta.postman_collection.json`, with the main paths in demo order (logins, register and verify
  with the code read from Mailpit, upload, admin review, faculty check and revoke, public repository). Tokens and ids
  are saved automatically. Newman run: 30 requests, 43 checks, 0 failed. How to run: `docs/postman/README.md`.
- Week 9: step 19, merged into `main`; `chore/backend-docker` is deleted. The backend runs in Docker Compose too
  (`backend/Dockerfile`), so `docker compose up --build` starts everything and runs the migration and seed.
  Upload and download links are signed for `MINIO_PUBLIC_URL` (open question 16 in `docs/api.md`). The root `.env`
  now needs `JWT_SECRET`. 179 backend tests pass; the Postman collection passes against the Docker backend.
- Week 9: merged into `main`; `feat/audit-logs` is deleted. `GET /admin/audit-logs` with `submissionId` and `action` filters,
  and an "Audit log of the submission" step in the Postman collection. 182 backend tests pass; the collection passes
  against the Docker backend (31 requests, 45 checks). Error cases: `docs/postman/README.md`.
- Week 9: merged into `main`; `feat/password-reset` is deleted. `POST /auth/forgot` and `POST /auth/reset` with a 6-digit
  emailed code instead of the contract's link (`docs/api.md` updated; open question 12 resolved, no new table).
  186 backend tests pass; checked against the Docker backend and Mailpit. Error cases:
  `docs/postman/README.md`.
- Week 9: `docs/decisions.md`, a log of the decisions and changes since `docs/plan.md`, newest first. Add an entry
  whenever a decision changes.
- Week 9: merged into `main`; `feat/verification-history` is deleted. `GET /verification/history`, the faculty admin's own
  checks and revokes, newest first, in pages (open question 11 resolved). The seed adds 3 checks by Sari, and the
  Postman collection has a "Check history" step in folder 5. 189 backend tests pass; the collection passes against
  the Docker backend (32 requests, 47 checks). Error cases: `docs/postman/README.md`.
- 2026-11-19 (lecturer assistant's review, task A of 3), branch `feat/view-only`: no anonymous visitors, and files are
  view-only. `/artifacts` needs a login; the thesis PDF is shown through new `/view` endpoints that stream it
  from MinIO (`inline`, `no-store`); the owner and `ADMIN` download other files through the backend too. No
  presigned download links are left. 189 backend tests pass; the Postman collection passes against the dev server
  (33 requests, 55 checks). See `docs/decisions.md` (2026-11-19).
- 2026-11-19 (task B of 3), branch `feat/revision-pdf` (on top of `feat/view-only`): during a revision the student
  replaces the thesis PDF (`POST /submissions/:id/files/:fileId/replace`, logged as `FILE_REPLACED`), a resubmit
  needs a `changeNote` (new nullable column, migration `add_change_note`), and submit allows only one `DOCUMENT`.
  192 backend tests pass; the Postman collection passes against the dev server (36 requests, 62 checks).
- 2026-11-19 (task C of 3), branch `feat/minio-encryption` (on top of `feat/revision-pdf`): MinIO encrypts stored
  files (SSE-S3, AES-256) with the static key `MINIO_KMS_SECRET_KEY`; the backend turns on default encryption for
  the bucket when it starts. Nothing broke: 193 backend tests pass, and the Postman collection passes against the
  Docker stack (36 requests, 64 checks). Limits in `docs/decisions.md`.
- 2026-11-22 (lecturer assistant's feedback), branch `feat/pdf-size-limit` (PR #22): the thesis PDF (`DOCUMENT`)
  is limited to 30 MB; other files keep 100 MB. Checked on the declared size, at submit and when replacing the PDF;
  the `FILE_TOO_LARGE` message names the limit. 196 backend tests pass; the Postman collection passes against the
  Docker backend (39 requests, 69 checks). See `docs/decisions.md` (2026-11-22).
- 2026-11-26 (lecturer assistant's feedback), branch `feat/pdf-watermark`: every viewed thesis PDF gets a
  watermark (DIKE UGM, the viewer's email, the date and time in WIB) with `pdf-lib` 1.17.1; the file in MinIO is
  unchanged. A PDF that can't be opened is refused at submit and replace (`400 INVALID_PDF`), and a stored one that
  can't be shown answers `422 INVALID_PDF` on `/view`. 199 backend tests pass; the Postman collection passes
  against the Docker backend (39 requests, 70 checks). See `docs/decisions.md` (2026-11-26).
- 2026-12-02 (lecturer assistant's feedback), branch `feat/lecturer-feedback-email-sort-watermark`: email can go
  to a real inbox through Gmail (optional `SMTP_USER`, `SMTP_PASS`, `SMTP_SECURE`; Mailpit stays the default);
  new `Submission.submittedAt` (first submit, kept on resubmit, backfilled) and
  `GET /admin/submissions?sort=newest|oldest`; a darker watermark (near black, 35% opacity). 202 backend
  tests pass; the Postman collection passes against the Docker backend (39 requests, 72 checks). See
  `docs/decisions.md` (2026-12-02).

## How to run (fresh clone)
1. `cp .env.example .env` (it has a public demo encryption key; make your own with `openssl rand -base64 32`)
2. `docker compose up --build`: starts the database, MinIO, Mailpit and the backend, which runs the migration and
   the seed (test users and demo data) by itself. Every start resets the demo data.
3. Open http://localhost:3000/health; it should say `{"status":"ok","database":"ok"}`
4. For backend development instead (automatic reload): `docker compose up -d postgres minio mailpit`, then
   `cp backend/.env.example backend/.env` and `cd backend && npm install && npx prisma migrate dev && npx prisma db seed && npm run dev`.
   Port 3000 can only be used by one of the two at a time.
5. In a second terminal: `cd frontend && npm install && npm run dev`
6. Open http://localhost:5173; it redirects to `/login`. Pick a fake user under "Log in as a fake user", then use
   the sidebar or the "Skeleton routes" links to click through every page. "Log out" is at the bottom of the sidebar.

## Next
- **Next session starts here:** Arya (backend): merge PRs #18, #19 and the encryption PR in order, then pick
  the next backend step with the group.
- Everyone: add `MINIO_KMS_SECRET_KEY` to your root `.env` (see `.env.example`; better, make your own key with
  `openssl rand -base64 32`), then `docker compose up --build`. Without it, Docker Compose stops with a message.
- Davi (frontend), from task B: the resubmit page needs a required "What did you change?" box (`changeNote`, max
  1000 characters), and a "Replace PDF" action (add and upload the new PDF, then call `.../replace`). Show
  `changeNote` and `FILE_REPLACED` entries on the admin's review page. Only one PDF per submission.
- Davi (frontend), from task A: the repository is for logged-in users only. Remove `PublicLayout` and the visitor
  header from `/repository*`, drop `canDownload`/`LOGIN_REQUIRED` handling, and show the thesis PDF with react-pdf
  (no download button), sending the `Authorization` header. Datasets and source code: a download button only on
  the owner's and the admin's pages (`GET /submissions/:id/files/:fileId/download`). Details in `docs/api.md`.
- Davi (frontend): forgot password changed in `docs/api.md`. It's now a 6-digit code, not a link: the page has two
  steps (email, then code and new password), like the registration code page, with the same error codes. Everyone with an existing root `.env` must add `JWT_SECRET` (see `.env.example`).
  Run `docker compose up -d` first.
- Davi reviews `docs/api.md` and answers its open questions.
- Davi (frontend): change the fake user ids in `src/api/session.ts` to the ones in `docs/api.md` (Arya to ask).
- Davi (frontend), from real auth: `user.name` can now be `null`, but `Sidebar.tsx`, `AppLayout.tsx` and `Avatar`
  assume it's text. `User` gains `profileComplete`; students with `false` go to a profile form.
- Davi (frontend): new pages not in the pages checklist: register (email only), enter code and choose a password (with
  resend), fill in or edit profile, and an admin form to correct a student's profile. Add them to the group's shared
  plan doc as new scope.
- Known and left alone under the keep-it-simple rule: a profile edit at the same moment as a submit can get through the
  lock, and refused resends still cost some CPU hashing a code.
- Davi (frontend): decide whether to use the mock API plan on the `feat/mock-api` branch or do Step 5 another
  way. Pages can be built after that.
- Davi (frontend), when the real login exists: replace the inside of `src/api/session.ts` with `POST /auth/login` +
  JWT, build the real form in `LoginPage.tsx`, delete `DevLogin.tsx`.
- Davi (frontend), when the Figma PNGs arrive: change the values in `frontend/src/index.css` first, then adjust
  components.
- Update the group's shared plan doc: the new roles, no 401 page (logged-out users are redirected to `/login`), and
  the styling rule above.
- Lock the decisions in `docs/plan.md` with the group.

## Blocked / questions
- `docs/design/` has no PNGs yet (Devina).
- `docs/api.md` is still a draft: open questions 1–6 change who can see and download what, for both the backend
  and any mock API.
