# Decisions

The decisions we made after the original project plan was written, and the changes from it. Newest first. Each
entry says what we decided, why, and what it replaced. The original plan is no longer in the repo; together with
`docs/api.md` and the code, this file is the reference.

**Add an entry here whenever we make or change a decision.**

## 2026-12-02

- **Old planning files and old code removed from the repo.**
  - Removed: `docs/plan.md`, `docs/progress.md`, `docs/design/`, `reference/` (our old code) and `.devcontainer/`
    (with it, the GitHub Codespaces section of the README).
  - Why: the plan and progress notes were out of date, and the old code was only kept for ideas. What still
    matters is in this file, `docs/api.md`, `docs/postman/` and the code. The database schema is
    `backend/prisma/schema.prisma`.
  - They stay in the git history if we ever need them.

- **The PDF watermark is darker** (the lecturer assistant's feedback).
  - Why: the grey watermark (50% grey, 25% opacity) was too faint to notice.
  - Now near black (`grayscale(0.1)`) at 35% opacity. Checked by rendering a full page of thesis text: the
    watermark is clearly visible and the text underneath is still easy to read. Same text, size and angle as
    before.
  - Replaced: `grayscale(0.5)` at 25% opacity.

- **The admin queue is sorted by when each submission was first sent** (the lecturer assistant's feedback).
  - Why: the admin needs to see which submissions were sent first, and `updatedAt` changes on every edit.
  - New column `Submission.submittedAt` (a change to the original plan's schema): set on the first submit and
    kept on a resubmit, so a revised submission doesn't lose its place. `null` for a draft. The migration fills it
    in for existing submissions from the first `DRAFT -> SUBMITTED` audit log entry (or `createdAt` if there is
    none). The Submission and SubmissionSummary objects now include `submittedAt`.
  - `GET /admin/submissions?sort=newest|oldest`, by `submittedAt`, default `newest`. Any other value is
    `400 VALIDATION_ERROR`.
  - Replaced: the queue was always sorted by `updatedAt`, newest first.

- **Email can reach a real inbox through Gmail; Mailpit stays the default** (the lecturer assistant's feedback).
  - Why: the lecturer assistant wanted the codes to arrive in a real inbox, not only in Mailpit.
  - What: the email service reads three optional settings, `SMTP_USER`, `SMTP_PASS` and `SMTP_SECURE`. If
    `SMTP_USER` is set, it logs in with it (Gmail: the project's account and an App Password, `smtp.gmail.com`,
    port 465 with `SMTP_SECURE=true`, or 587 with `false`). If not, it sends to Mailpit without logging in, as
    before. `docker-compose.yml` reads `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_SECURE` and
    `MAIL_FROM` from `.env`, with the Mailpit values as defaults. Setup steps are in `README.md`.
  - The real password only ever goes in `.env`, which is never committed.
  - Replaced: email always went to Mailpit.

## 2026-11-26

- **Every viewed thesis PDF carries a DIKE UGM watermark** (the lecturer assistant's feedback).
  - Why: the lecturer assistant pointed out that a view-only PDF can still be taken (screenshots, saving from the
    browser). A watermark doesn't stop that, but every copy shows where it came from, who viewed it and when.
  - What: both view endpoints (`GET /artifacts/:id/files/:fileId/view` and
    `GET /submissions/:id/files/:fileId/view`) stamp a copy of the PDF before sending it. Each page gets a diagonal,
    grey, semi-transparent text with three lines: "DIKE UGM · Repository Artefak TA", the viewer's email, and the
    date and time in WIB (e.g. "26 Nov 2026 19:04 WIB"). Same watermark for every role. The content was chosen
    together with Devina's design.
  - Made with `pdf-lib` 1.17.1 (pinned). The file in MinIO is never changed, so its stored SHA-256 checksum stays
    valid. `/download` (owner and admin only) still sends the original file. Encryption in MinIO is unchanged.
  - A stored PDF that can't be opened is never sent without a watermark: `/view` answers
    `422 INVALID_PDF` ("This PDF can't be shown. Ask the student to upload it again.").
  - Replaced: `/view` sent the stored PDF as it is.

- **A thesis PDF that can't be opened is refused at submit and at replace.**
  - Why: a `DOCUMENT` was only checked by its `.pdf` extension, so a fake, broken or password-protected PDF could
    be submitted and then fail when someone viewed it (it can't be watermarked).
  - At submit, and when a new PDF replaces the old one, the backend opens the PDF with `pdf-lib`. If it can't (not
    a real PDF, damaged, password-protected, or no pages), the file is deleted from MinIO and the database, the
    same way as an oversized file, and the answer is `400 INVALID_PDF`.
  - 199 backend tests pass. The Postman collection passes against the Docker backend (39 requests, 70 checks); its
    two uploads now send a small real PDF, and the admin's PDF view checks that the PDF it gets isn't the stored
    file.

## 2026-11-22

- **The thesis PDF is limited to 30 MB; other files keep 100 MB** (the lecturer assistant's feedback).
  - Why: the lecturer assistant asked for a smaller limit for the thesis PDF.
  - `DOCUMENT` (the thesis PDF): at most 30 MB (31,457,280 bytes). `DATASET`, `SOURCE_CODE` and `OTHER`: at most
    100 MB, as before. `OTHER` stays at 100 MB because the thesis itself must always be the `DOCUMENT` file.
  - Checked in all three places: the declared size when asking for an upload link, the real size in MinIO at
    submit, and the real size of a new PDF when it replaces the old one. A file over its limit is deleted and the
    answer is `413 FILE_TOO_LARGE`, with a message that names the limit ("The thesis PDF can be at most 30 MB." or
    "A DATASET file can be at most 100 MB.").
  - 196 backend tests pass, including a 31 MB PDF that is refused and a 31 MB dataset that is accepted. The Postman
    collection passes against the Docker backend (39 requests, 69 checks).
  - Replaced: one limit of 100 MB for every file.

## 2026-11-19

- **Stored files are encrypted in MinIO (SSE-S3, AES-256), and the website still works** (the lecturer assistant's
  review).
  - What was turned on: MinIO's built-in static key (`MINIO_KMS_SECRET_KEY` in `.env`), and default encryption on
    the bucket, which the backend sets every time it starts. MinIO encrypts each file as it's stored and decrypts
    it when it's read, so the backend and the browser never handle the key.
  - Does everything still work? Yes. All 193 backend tests pass, with a new one showing that a file uploaded
    through a presigned link (with no extra headers) is stored as `AES256`. The full Postman collection passes
    against the Docker stack (36 requests, 64 checks): presigned upload (MinIO answers
    `x-amz-server-side-encryption: AES256`), submit (the real size and the SHA-256 of the real content), replacing
    the PDF, and the PDF view endpoint. No other code had to change.
  - Limits:
    - The static key is for local/demo only. It sits in `.env` next to the data, and the example key in
      `.env.example` is public. A real deployment would use a key server (KMS, e.g. MinIO KES with Vault or a
      cloud KMS) that keeps and rotates the keys.
    - It protects files at rest (the disk or a copied volume), not anyone who can log in and view a PDF.
    - Traffic is still plain HTTP on our laptops. HTTPS would be added at deployment.
    - Changing or losing the key makes the stored files unreadable. Files stored before encryption was turned on
      stay unencrypted. The demo files are uploaded again at every start, so they are encrypted.
  - Replaced: files stored in plain form.
- **A revision replaces the thesis PDF, and a resubmit needs a change note** (the lecturer assistant's review).
  - While `NEED_REVISION`, the student adds and uploads a new PDF as usual, then
    `POST /submissions/:id/files/:fileId/replace` swaps it in: the old file is deleted from MinIO, and a new audit
    action `FILE_REPLACED` keeps both file names and checksums. Replacing is optional.
  - Resubmitting from `NEED_REVISION` needs a `changeNote` (1–1000 characters). It is saved on the submission and
    in that resubmit's `STATUS_CHANGE` audit entry, so the admin sees what changed.
  - A submission may have only one `DOCUMENT` when it's submitted; a second PDF answers `400` ("replace the old one").
  - Schema change from the original plan: `Submission.changeNote` (nullable), migration `add_change_note`.
  - Why: the revision is about the thesis itself, and the admin should see which file changed and why.
  - Replaced: "at least one `DOCUMENT`", and resubmitting with no explanation. Metadata editing is unchanged.
- **No anonymous visitors; files are view-only** (the lecturer assistant's review).
  - Every repository endpoint (`/artifacts`) needs a login, any role; no token answers `401`. Any logged-in user
    sees every `VERIFIED` artifact except `PRIVATE` ones, which stay for the owner and `ADMIN`. `PUBLIC` and
    `INTERNAL` now mean the same; the enum keeps both, so no migration.
  - Other users can only *view* the thesis PDF: `GET /artifacts/:id/files/:fileId/view`. The backend streams it
    from MinIO with `Content-Disposition: inline` and `Cache-Control: no-store`, so there is no link to share.
    Datasets and source code are only for the owner and `ADMIN`.
  - The owner and `ADMIN` view the PDF through `GET /submissions/:id/files/:fileId/view` and download any file
    through `GET /submissions/:id/files/:fileId/download`; both are streamed by the backend too.
  - The frontend shows the PDF with react-pdf and no download button (Davi).
  - Why: theses shouldn't be readable by anyone without an account, or copied around through download links.
  - Replaced: visitors browsing the repository, `INTERNAL` meaning "visitors see it but can't download it", the
    `canDownload` and `downloadBlockedReason` fields, and all 10-minute presigned download links (upload links stay).
    A determined user can still save what their browser shows; view-only only removes the easy ways.

## 2026-11-03

- **The check history shows only checks of codes that exist.** A wrong code isn't logged.
  - Why: every audit log entry needs a submission, and a wrong code has none. Logging it would need a new table.
  - Replaced: nothing; this settles open question 11 in `docs/api.md`. The demo seed now adds 3 checks by Sari,
    so her faculty dashboard history isn't empty.
- **Password reset uses a 6-digit emailed code, not a link.**
  - Why: it reuses the registration code: the same `EmailVerification` table, expiry (15 minutes), 5 tries and
    60-second wait. That means no migration, and Davi's page works like the registration code page.
  - Replaced: the reset link with a token in the `docs/api.md` draft, and the "one more small table for reset
    tokens" in the original plan, which was never needed (open question 12 in `docs/api.md`).
- **The seed runs on every Docker start.** The backend container runs the migration, then the seed, then the server.
  - Why: `docker compose up` alone gives a working demo, with the test users and demo data.
  - Replaced: running `npx prisma db seed` by hand. Each start resets the demo submissions (other data stays).
- **Upload and download links are signed for `MINIO_PUBLIC_URL`.**
  - Why: inside Docker the backend reaches MinIO at `minio:9000`, but the browser needs `localhost:9000`, and the
    address is part of the signature.
  - Replaced: signing with the backend's own MinIO address (open question 16).
- **The backend runs in Docker Compose already**, in week 9.
  - Why: one command starts everything, so teammates don't have to install Node and run the backend themselves.
  - Replaced: the plan's week 15 ("Whole stack in one docker compose").
- **The revoke reason is kept in the `CODE_REVOKED` audit log entry** (`details.reason`), not in a column.
  - Why: no schema change, and the audit entry already says who revoked it and when.
  - Replaced: nothing; the plan's `ConfirmationCode` has `revokedAt` and `revokedById` but no place for a reason.
- **The owner and `ADMIN` can download a submission's files in any state**, through
  `GET /submissions/:id/files/:fileId/download`. The public repository shows and downloads only `VERIFIED` ones,
  following the access policy.
  - Why: the admin has to read the thesis before verifying it.
  - Replaced: the plan's "Only `VERIFIED` artifacts can be downloaded, whatever the policy", which now applies to the
    public repository only (open question 2).
- **Keep it simple** (rule in `CLAUDE.md`): handle only errors a user could hit in the demo, test the main path and
  the important 401/403 cases, skip race conditions, rate limits and rare input problems, and add no features or
  endpoints without asking.
  - Why: this is a one-semester class project for a demo, not a production system.
  - Replaced: no limit on scope; the auth work before this rule also fixed rare input and race problems.

## 2026-11-01

- **Registration in two steps:** `POST /auth/register` takes only the email and sends a 6-digit code;
  `POST /auth/verify-email` takes the code plus a chosen password and activates the account.
  - Why: no password is stored, and no login is possible, until the student proves they own the mailbox.
  - Replaced: nothing; the plan had no registration (the old frontend had two fixed accounts). The schema gained the
    `EmailVerification` table and `User.emailVerifiedAt`, and `passwordHash` became optional.
- **Campus email only:** students register with an `@mail.ugm.ac.id` address and are always `STUDENT`. Name, NIM and
  programme are filled in after the first login, before uploading (`PUT /auth/me/profile`). The profile locks once a
  submission leaves `DRAFT`; after that only an admin can change it.
  - Why: a UGM-only system, and the student's details on a verified thesis shouldn't change silently.
  - Replaced: the plan's schema, where `name` was required; it is now optional until the profile is filled in.
- **Test users use the contract's UUIDs** (Maya, Rizky, Sari in `backend/prisma/seed.js`).
  - Why: the frontend's fake login and the real backend then point at the same users.
  - Replaced: the `fake-*` ids in the frontend's `session.ts` (Davi to update).
- **Roles swapped:** Arya owns `backend/`, Davi owns `frontend/`.
  - Why: a team decision in week 9.
  - Replaced: the split in the original plan (Davi backend, Arya frontend). The mock API work stopped; its plan is on
    branch `feat/mock-api` for Davi.

## 2026-10-30

- **Endpoint names changed from the plan's pages checklist** (open questions 7–10 in `docs/api.md`):
  `POST /submissions/:id/complete` became `/submit` (also used to resubmit); sending back for revision is its own
  `PATCH /submissions/:id/request-revision`; downloads are per file, `/artifacts/:id/files/:fileId/download`.
  - Why: a submission can have several files, and verify and revision are different actions.
  - Replaced: the endpoint names in the plan's pages checklist.
- **Prisma 5 pinned at 5.22.0.**
  - Why: the old backend uses Prisma 5, and an upgrade mid-semester could break migrations on someone's laptop.
  - Replaced: nothing; this pins the plan's "Prisma 5, don't upgrade mid-semester" to an exact version.
- **No 401 page.** A logged-out user is sent to `/login?from=<page>` and back after login.
  - Why: the redirect does the same job.
  - Replaced: the 401 page in the plan's pages checklist.
- **All styling in one theme**, `frontend/src/index.css`, following the look of our old frontend until the Figma
  PNGs exist (rule in `CLAUDE.md`).
  - Why: when the design arrives, only one file changes.
  - Replaced: building pages straight from Figma PNGs, which weren't ready.
