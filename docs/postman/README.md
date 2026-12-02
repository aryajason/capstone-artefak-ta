# Postman collection

`artefak-ta.postman_collection.json` holds the main requests of `docs/api.md`, in demo order. It shows the main
paths working. The error cases to try by hand are under [Error cases to try by hand](#error-cases-to-try-by-hand).

## Before you run it

1. `docker compose up -d`
2. In `backend/`: `npx prisma db seed`, then `npm run dev`

## Import and run

1. In Postman: **Import** → **File** → pick `artefak-ta.postman_collection.json`.
2. Right-click the collection → **Run collection** → **Run Artefak TA**. All requests should pass.

You can also send the requests one by one, top to bottom. Every login saves its token, and every request that
creates something saves its id, in the collection's **Variables** tab. No environment is needed.

From the command line: `npx newman run docs/postman/artefak-ta.postman_collection.json`

## What it does

| Folder | As | What |
| --- | --- | --- |
| 1. Log in | Maya, Rizky, Sari, Dimas | Saves `mayaToken`, `adminToken`, `facultyToken`, `demoToken` |
| 2. Register and verify | A new student | Registers `student<time>@mail.ugm.ac.id`, reads the code from Mailpit's API, verifies, logs in, fills in the profile |
| 3. Upload flow | The new student | Draft, the size limits (a 31 MB PDF is refused, a 31 MB dataset gets a link and is removed again), upload link, PUT a small real PDF straight to MinIO (checks it's stored encrypted, `AES256`), submit |
| 4. Admin review | Rizky, then the student | Stats, queue (oldest first, checks the order by `submittedAt`), open, view the PDF (checks it's watermarked: a different size from the stored file), send back, edit the title, upload a new PDF and replace the old one, submit again with a change note, verify (saves `code`), audit log (checks `FILE_REPLACED` and the note) |
| 5. Faculty | Sari | Checks the new code, revokes it, then sees both in her check history |
| 6. Repository (logged in) | Dimas, Sari | Search (`401` without a token), Maya's `PUBLIC` thesis and its PDF as Dimas, Laras's `INTERNAL` one as Sari (viewing it without a token is `401`). Each PDF check looks for `application/pdf`, `inline` and `no-store` (every viewed PDF is a watermarked copy) |

Each run leaves one new student with one revoked submission in the database. They don't affect the demo data. To
remove them, delete them in `npx prisma studio`.

`baseUrl` (`http://localhost:3000`) and `mailpitUrl` (`http://localhost:8025`) are collection variables, if the
ports ever change.

## Demo logins

From `npx prisma db seed` (also run by `docker compose up`). For local development only.

| Who | Email | Password | What they have |
| --- | --- | --- | --- |
| Maya Chen (student) | `maya@mail.ugm.ac.id` | `maya-password-123` | Verified "Tangible Interfaces…", "Accessible Wayfinding…" sent back for revision |
| Rizky Pratama (admin) | `rizky@ugm.ac.id` | `rizky-password-123` | Queue with 2 in review: Nadia's and Fajar's |
| Sari Wulandari (faculty admin) | `sari@ugm.ac.id` | `sari-password-123` | Revoked "Automated Essay Scoring…", and a few checks in her history |
| Dimas Saputra (student) | `dimas@mail.ugm.ac.id` | `demo-password-123` | A draft, one sent back for revision, one revoked |
| Nadia Putri (student) | `nadia@mail.ugm.ac.id` | `demo-password-123` | One in review, one verified `PRIVATE` |
| Fajar Nugroho (student) | `fajar@mail.ugm.ac.id` | `demo-password-123` | One in review, one verified `PUBLIC` |
| Laras Wibowo (student) | `laras@mail.ugm.ac.id` | `demo-password-123` | A draft, one verified `INTERNAL` |

Codes to try at the faculty check:

| Code | Result | Thesis |
| --- | --- | --- |
| `TA-8F3K-Q7XM-2PHD` | `VALID` | Maya, Tangible Interfaces (`PUBLIC`) |
| `TA-5DGS-8TBN-2WKR` | `VALID` | Fajar, Drone Photogrammetry (`PUBLIC`) |
| `TA-4JRW-9KCZ-T6NB` | `VALID` | Laras, Javanese Script app (`INTERNAL`) |
| `TA-7HPQ-3MVA-X5EY` | `VALID` | Nadia, BLE Indoor Positioning (`PRIVATE`, hidden from the repository) |
| `TA-9QZE-4HFM-7CPV` | `REVOKED` | Dimas, Automated Essay Scoring, with Sari's reason |

Revoking a code is final. Run `npx prisma db seed` again (or restart the backend container) to get the demo back.

## Error cases to try by hand

Run the collection once first, so the tokens and ids below are saved in its **Variables** tab. Emails arrive at
http://localhost:8025 (Mailpit). Resends need 60 seconds between them; to skip the wait, or to make a code expire,
change `lastSentAt` or `expiresAt` in `npx prisma studio`.

**Auth**

| Request | Change | Expect |
| --- | --- | --- |
| `POST /auth/register` | `{"email":"budi@gmail.com"}` | `400 VALIDATION_ERROR` naming `email` |
| `POST /auth/register` | The same new email twice at once | `429 RESEND_TOO_SOON`, `retryAfterSeconds` |
| `POST /auth/register` | An email that is already verified (also in capitals) | `409 EMAIL_ALREADY_REGISTERED` |
| `POST /auth/register` | A new email with `"role":"ADMIN"` | `201`; Prisma Studio shows `STUDENT` |
| `POST /auth/login` | A registered email that isn't verified yet | `401 INVALID_CREDENTIALS` |
| `POST /auth/login` | `{"email":"nobody@mail.ugm.ac.id","password":"whatever-1"}` | `401`, same message as a wrong password |
| `POST /auth/login` | `{}` | `400 VALIDATION_ERROR` |
| `POST /auth/verify-email` | `"code":"12"` | `400 VALIDATION_ERROR`, no attempt used |
| `POST /auth/verify-email` | A wrong 6-digit code | `400 INVALID_VERIFICATION_CODE`, `attemptsLeft: 4` |
| `POST /auth/verify-email` | The wrong code 5 times, then once more | 5th: `attemptsLeft: 0`; 6th: `429 TOO_MANY_ATTEMPTS` |
| `POST /auth/verify-email` | `expiresAt` set to the past in Studio | `400 VERIFICATION_CODE_EXPIRED` |
| `POST /auth/resend-code` | A verified or unknown email | `202`, no email in Mailpit |
| `GET /auth/me` | No Auth, or the token with one character changed | `401 UNAUTHENTICATED` |
| `PUT /auth/me/profile` | Bearer `{{adminToken}}` | `403 FORBIDDEN` |
| `PUT /auth/me/profile` | `"studentNumber":"22498765"` | `400 VALIDATION_ERROR` naming `studentNumber` |
| `PUT /auth/me/profile` | As a student whose submission has left `DRAFT` | `409 PROFILE_LOCKED` |
| `PATCH /admin/users/:id/profile` | Bearer `{{mayaToken}}` | `403 FORBIDDEN` |
| `PATCH /admin/users/:id/profile` | An unknown id | `404 NOT_FOUND` |
| `POST /auth/forgot` | `{"email":"nobody@mail.ugm.ac.id"}` | `202`, same message, no email in Mailpit |
| `POST /auth/reset` | `"code":"000000"` | `400 INVALID_VERIFICATION_CODE`, `attemptsLeft: 4` |
| `POST /auth/reset` | `"newPassword":"short"` | `400 VALIDATION_ERROR`, `details.newPassword` |
| `POST /auth/reset` | The right code a second time | `400 INVALID_VERIFICATION_CODE` |

After a reset, `npx prisma db seed` gives a demo student back `demo-password-123`.

**Submissions and uploads** (as a student, unless the row says otherwise)

| Request | Change | Expect |
| --- | --- | --- |
| `POST /submissions` | No Auth | `401 UNAUTHENTICATED` |
| `POST /submissions` | Bearer `{{adminToken}}` | `403 FORBIDDEN` |
| `POST /submissions` | `{"title":"x"}` | `400 VALIDATION_ERROR` |
| `POST /submissions/:id/files` | `"fileName":"virus.exe"` | `400 UNSUPPORTED_FILE_TYPE` |
| `POST /submissions/:id/files` | A `DOCUMENT` with `"sizeBytes":31457281` (30 MB + 1 byte) | `413 FILE_TOO_LARGE`, "The thesis PDF can be at most 30 MB." |
| `POST /submissions/:id/files` | A `DATASET` with `"sizeBytes":104857601` (100 MB + 1 byte) | `413 FILE_TOO_LARGE`, "A DATASET file can be at most 100 MB." |
| `POST /submissions/:id/submit` | Before the file is uploaded to MinIO | `400 FILE_NOT_UPLOADED`, `details.fileIds` |
| `POST /submissions/:id/submit` | Upload `hello world` (not a real PDF) as the `DOCUMENT` | `400 INVALID_PDF`, and the file is deleted |
| `POST /submissions/:id/submit` | A draft with no `DOCUMENT` file | `400 VALIDATION_ERROR` |
| `POST /submissions/:id/submit` | After it's already `SUBMITTED` | `409 INVALID_STATE` |
| `POST /submissions/:id/submit` | A resubmit from `NEED_REVISION` without `changeNote` | `400 VALIDATION_ERROR` |
| `DELETE /submissions/:id/files/:fileId` | The same file twice | 2nd: `404 NOT_FOUND` |
| `GET /submissions/me` | `?status=DONE` | `400 VALIDATION_ERROR`, `details.status` |
| `GET /submissions/:id` | Bearer `{{facultyToken}}` | `403 FORBIDDEN` |
| `GET /submissions/:id` | `/submissions/nope` | `404 NOT_FOUND` |
| `PATCH /submissions/:id` | As the student while it's `SUBMITTED` | `409 INVALID_STATE` |
| `PATCH /submissions/:id` | `{}` | `400 VALIDATION_ERROR` |
| `GET /submissions/:id/files/:fileId/download` | Bearer `{{facultyToken}}` | `403 FORBIDDEN` |

**Admin** (Bearer `{{adminToken}}`, unless the row says otherwise)

| Request | Change | Expect |
| --- | --- | --- |
| `GET /admin/stats` | Bearer `{{mayaToken}}` | `403 FORBIDDEN` |
| `GET /admin/submissions` | `?status=DRAFT` | `400 VALIDATION_ERROR` (drafts are never in the queue) |
| `PATCH /submissions/:id/request-revision` | `{"revisionNote":"short"}` | `400 VALIDATION_ERROR` |
| `PATCH /submissions/:id/verify` | Bearer `{{mayaToken}}` | `403 FORBIDDEN` |
| `PATCH /submissions/:id/verify` | Twice | 2nd: `409 INVALID_STATE` |
| `GET /admin/audit-logs` | Bearer `{{facultyToken}}` | `403 FORBIDDEN` |
| `GET /admin/audit-logs` | `?action=DELETED` | `400 VALIDATION_ERROR` |
| `GET /admin/audit-logs` | `?action=CODE_REVOKED` | `200`, Sari's revoke of `TA-9QZE-4HFM-7CPV` with the reason |

**Faculty** (Bearer `{{facultyToken}}`, unless the row says otherwise)

| Request | Change | Expect |
| --- | --- | --- |
| `POST /verification/check` | Bearer `{{adminToken}}` | `403 FORBIDDEN` |
| `POST /verification/check` | `{"code":""}` | `400 VALIDATION_ERROR` |
| `POST /verification/check` | `{"code":"TA-ZZZZ-ZZZZ-ZZZZ"}` | `404 CODE_NOT_FOUND` |
| `POST /verification/check` | `{"code":"ta 8f3k q7xm 2phd"}` | `200`, `result: VALID`, the code with dashes |
| `PATCH /verification/:code/revoke` | `{"reason":"short"}` | `400 VALIDATION_ERROR` |
| `PATCH /verification/:code/revoke` | A code that is already revoked | `409 CODE_ALREADY_REVOKED` |
| `GET /verification/history` | `?pageSize=0` | `400 VALIDATION_ERROR`, `details.pageSize` |
| `GET /verification/history` | Bearer `{{adminToken}}` | `403 FORBIDDEN` |

**Repository** (any logged-in role)

| Request | Change | Expect |
| --- | --- | --- |
| `GET /artifacts` | No Auth | `401 UNAUTHENTICATED` |
| `GET /artifacts` | `?year=abc` | `400 VALIDATION_ERROR` |
| `GET /artifacts/:id` | Nadia's `PRIVATE` thesis, as anyone but Nadia or an admin | `404 NOT_FOUND` |
| `GET /artifacts/:id/files/:fileId/view` | A dataset instead of the thesis PDF | `403 FORBIDDEN` |
