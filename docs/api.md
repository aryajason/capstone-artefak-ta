# API contract

> **DRAFT, needs Davi's review.** Drafted 30 Oct 2026 from the pages checklist and schema in the original project plan.
> Nothing here is final until Arya (backend) and Davi (frontend) agree. The decisions that need an answer are
> collected in [Open questions](#open-questions) at the end. Once agreed, remove this note; from then on the
> frontend mock API and the real backend must both match this file exactly.

## Contents

1. [Conventions](#conventions)
2. [All endpoints at a glance](#all-endpoints-at-a-glance)
3. [Rules the backend enforces](#rules-the-backend-enforces)
4. [Shared objects](#shared-objects)
5. Endpoints: [Auth](#auth) · [Student submissions](#student-submissions) · [Admin](#admin) ·
   [Faculty admin](#faculty-admin) · [Repository](#repository) · [Health](#health)
6. [Open questions](#open-questions)

## Conventions

**Base URL.** `http://localhost:3000` (the `PORT` in `backend/.env`). Paths have no `/api` prefix.

**Logging in.** `POST /auth/login` returns a JWT. Every endpoint that isn't marked *Public* needs the header
`Authorization: Bearer <token>`. The token carries the user's id and role and lasts 8 hours. There is no logout
endpoint: the frontend logs out by forgetting the token.

**Who may call.** Each endpoint lists who may call it:

| Label | Meaning |
| --- | --- |
| Public | No token needed (login, registration, password reset and health only). |
| Logged in | Any valid token, any role. |
| `STUDENT` (owner) | A student, and only for their own submissions. |
| `ADMIN` | Admin role only. |
| `FACULTY_ADMIN` | Faculty admin role only. |

**Format.**
- Request and response bodies are JSON (`Content-Type: application/json`), field names in camelCase.
- Ids are UUID strings. Dates are ISO 8601 strings in UTC, e.g. `"2026-09-18T07:32:00.000Z"`.
- Enum values are exactly the names from the schema: `STUDENT`, `SUBMITTED`, `PUBLIC`, `DOCUMENT`, `ACTIVE`, ...
  The UI chooses how to show them (e.g. `SUBMITTED` as "In Review").
- Fields with no value are `null`, never left out.
- The backend never sends `passwordHash` or a file's `storageKey`.

**Lists with pages.** Lists that can grow take `?page=` (starts at 1, default 1) and `?pageSize=` (default 20,
max 100) and answer:

```json
{
  "items": [],
  "page": 1,
  "pageSize": 20,
  "total": 0
}
```

Unless an endpoint says otherwise, lists are sorted newest first (`updatedAt`, or `createdAt` for audit logs).
The admin queue is sorted by `submittedAt` instead (see `GET /admin/submissions`).

**Errors.** Every error has the same shape. `code` is for the frontend's logic and `message` is for people.
`details` names the fields that are wrong (validation errors only, otherwise `null`).

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Some fields are missing or invalid.",
    "details": {
      "title": "Title is required.",
      "year": "Year must be between 2000 and 2100."
    }
  }
}
```

| HTTP status | `code` | When | What the frontend does |
| --- | --- | --- | --- |
| 400 | `VALIDATION_ERROR` | A field is missing or invalid | Shows the messages next to the fields |
| 400 | `UNSUPPORTED_FILE_TYPE` | File extension not allowed for this kind | Shows the message |
| 400 | `FILE_NOT_UPLOADED` | Submitting while a file never reached storage | Asks to upload the file again |
| 400 | `INVALID_PDF` | At submit or replace: the thesis PDF can't be opened (not a real PDF, damaged, or password-protected). It is deleted | Asks to upload the PDF again |
| 400 | `INVALID_VERIFICATION_CODE` | The email code is wrong or doesn't exist | Shows the message and the attempts left |
| 400 | `VERIFICATION_CODE_EXPIRED` | The email code is more than 15 minutes old | Offers to send a new code |
| 401 | `UNAUTHENTICATED` | No token, or the token is invalid or expired | Logs out, goes to `/login?from=<page>` |
| 401 | `INVALID_CREDENTIALS` | Wrong email or password at login | Shows "Wrong email or password" |
| 403 | `FORBIDDEN` | Logged in, but this role or user may not do this | Shows the 403 page |
| 403 | `PROFILE_INCOMPLETE` | A student without a complete profile tries to upload | Goes to the profile form |
| 404 | `NOT_FOUND` | No such item, or the caller isn't allowed to know it exists | Shows "not found" |
| 404 | `CODE_NOT_FOUND` | A confirmation code that doesn't exist | Shows "invalid code" |
| 409 | `INVALID_STATE` | The action isn't allowed in the submission's current state | Shows the message, reloads the data |
| 409 | `CODE_ALREADY_REVOKED` | Revoking a code that is already revoked | Shows the message, reloads |
| 409 | `EMAIL_ALREADY_REGISTERED` | Registering an email that already has a verified account | Offers to log in |
| 409 | `PROFILE_LOCKED` | A student edits their profile after their first submission | Says to ask an admin |
| 413 | `FILE_TOO_LARGE` | The thesis PDF is over 30 MB, or another file is over 100 MB | Shows the message |
| 422 | `INVALID_PDF` | On `/view`: the stored thesis PDF can't be opened, so it can't be watermarked | Shows the message |
| 429 | `TOO_MANY_ATTEMPTS` | 5 wrong tries on the email code | Offers to send a new code |
| 429 | `RESEND_TOO_SOON` | Asking for a new code within 60 seconds of the last | Shows how long to wait (`details.retryAfterSeconds`) |
| 500 | `INTERNAL_ERROR` | Anything unexpected | Shows the generic error state |

## All endpoints at a glance

| Method | Path | Who may call | Used by page | Priority |
| --- | --- | --- | --- | --- |
| POST | `/auth/login` | Public | Login | P1 |
| GET | `/auth/me` | Logged in | Every page (who is logged in, after a reload) | P1 |
| POST | `/auth/register` | Public | Register | P1 |
| POST | `/auth/verify-email` | Public | Enter code and choose a password | P1 |
| POST | `/auth/resend-code` | Public | Enter code and choose a password | P1 |
| PUT | `/auth/me/profile` | `STUDENT` | Fill in or edit profile | P1 |
| POST | `/auth/forgot` | Public | Forgot password | P2 |
| POST | `/auth/reset` | Public | Forgot password (code and new password) | P2 |
| GET | `/submissions/me` | `STUDENT` | Student dashboard, My submissions | P1 |
| POST | `/submissions` | `STUDENT` | Upload artifact | P1 |
| GET | `/submissions/:id` | `STUDENT` (owner), `ADMIN` | Submission detail, Review submission | P1 |
| PATCH | `/submissions/:id` | `STUDENT` (owner), `ADMIN` | Submission detail (resubmit), Review submission (edit metadata) | P1 |
| POST | `/submissions/:id/files` | `STUDENT` (owner) | Upload artifact, Submission detail (resubmit) | P1 |
| DELETE | `/submissions/:id/files/:fileId` | `STUDENT` (owner) | Upload artifact, Submission detail (resubmit) | P1 |
| POST | `/submissions/:id/files/:fileId/replace` | `STUDENT` (owner) | Submission detail (resubmit) | P1 |
| GET | `/submissions/:id/files/:fileId/view` | `STUDENT` (owner), `ADMIN` | Submission detail, Review submission | P1 |
| GET | `/submissions/:id/files/:fileId/download` | `STUDENT` (owner), `ADMIN` | Submission detail, Review submission | P1 |
| POST | `/submissions/:id/submit` | `STUDENT` (owner) | Upload artifact, Submission detail (resubmit) | P1 |
| GET | `/admin/stats` | `ADMIN` | Admin dashboard | P1 |
| GET | `/admin/submissions` | `ADMIN` | Admin dashboard, Submission queue | P1 |
| PATCH | `/admin/users/:id/profile` | `ADMIN` | Correct a student's profile | P1 |
| PATCH | `/submissions/:id/verify` | `ADMIN` | Review submission | P1 |
| PATCH | `/submissions/:id/request-revision` | `ADMIN` | Review submission | P1 |
| GET | `/admin/audit-logs` | `ADMIN` | Audit log, Review submission (history) | P2 |
| POST | `/verification/check` | `FACULTY_ADMIN` | Check confirmation code | P1 |
| PATCH | `/verification/:code/revoke` | `FACULTY_ADMIN` | Check confirmation code | P1 |
| GET | `/verification/history` | `FACULTY_ADMIN` | Faculty dashboard | P2 |
| GET | `/artifacts` | Logged in | Repository search | P1 |
| GET | `/artifacts/:id` | Logged in | Artifact detail | P1 |
| GET | `/artifacts/:id/files/:fileId/view` | Logged in | Artifact detail | P1 |
| GET | `/health` | Public | none (checks the backend is up; already built) | done |

## Rules the backend enforces

### Submission states

Only these changes are allowed. Anything else answers `409 INVALID_STATE`. Each change, together with its audit
log entry (and the confirmation code, when verifying), is saved in one `prisma.$transaction`.

| From | To | Who | Endpoint | Audit log `action` |
| --- | --- | --- | --- | --- |
| `DRAFT` | `SUBMITTED` | `STUDENT` (owner) | `POST /submissions/:id/submit` | `STATUS_CHANGE` |
| `NEED_REVISION` | `SUBMITTED` | `STUDENT` (owner) | `POST /submissions/:id/submit` | `STATUS_CHANGE` |
| `SUBMITTED` | `VERIFIED` | `ADMIN` | `PATCH /submissions/:id/verify` | `STATUS_CHANGE` |
| `SUBMITTED` | `NEED_REVISION` | `ADMIN` | `PATCH /submissions/:id/request-revision` | `STATUS_CHANGE` |
| `VERIFIED` | `REVOKED` | `FACULTY_ADMIN` | `PATCH /verification/:code/revoke` | `CODE_REVOKED` |

- `REVOKED` is final.
- `revisionNote` keeps the admin's latest note through the resubmission, so the admin can see what was asked for.
  It is cleared when the submission is verified.
- A resubmit from `NEED_REVISION` needs a `changeNote` (what the student changed, 1–1000 characters). The latest one
  is kept on the submission as `changeNote`, and each one is in that resubmit's `STATUS_CHANGE` audit entry.

### Who can see and view what

There are no anonymous visitors: every repository endpoint (`/artifacts`) needs a login, any role. No token
answers `401`. Only `VERIFIED` artifacts appear there. Other states, including `REVOKED`, answer `404`.

| `accessPolicy` | Logged in, any role | Owner or `ADMIN` |
| --- | --- | --- |
| `PUBLIC` | Listed, can view the thesis PDF | Listed, can view the thesis PDF |
| `INTERNAL` | Listed, can view the thesis PDF | Listed, can view the thesis PDF |
| `PRIVATE` | Not listed (`404`) | Listed, can view the thesis PDF |

`PUBLIC` and `INTERNAL` now mean the same thing (any logged-in user). The enum keeps both values so no migration
is needed.

**Files are view-only.** No download link is ever given out:
- In the repository, only `DOCUMENT` files (the thesis PDF) can be viewed, through
  `GET /artifacts/:id/files/:fileId/view`. The backend streams the PDF itself. Any other file kind answers `403`.
- Datasets, source code and other files are only for the owner and `ADMIN`, in any state, through
  `GET /submissions/:id/files/:fileId/download`. They can also view the thesis PDF in any state through
  `GET /submissions/:id/files/:fileId/view`, because the admin has to read it before verifying.

**Every viewed PDF is watermarked.** Both view endpoints send a stamped copy, never the stored file. Each page gets
a diagonal, semi-transparent text: "DIKE UGM · Repository Artefak TA", the viewer's email, and the date and time in
WIB (e.g. "26 Nov 2026 19:04 WIB"). Same for every role. The file in MinIO is never changed, so its checksum still
matches. `GET /submissions/:id/files/:fileId/download` sends the original file, without a watermark. If the stored
PDF can't be opened, `/view` answers `422 INVALID_PDF` instead of sending it without a watermark.

**For the frontend (Davi).** Show the PDF with `react-pdf`, with no download button. The view endpoints need the
`Authorization` header, so pass it to react-pdf (`file={{ url, httpHeaders: { Authorization: `Bearer ${token}` } }}`)
or fetch the bytes through `src/api/` and give react-pdf the data. A plain `<a href>` or `<iframe>` won't send
the token.

### Files

- **Max size per file:** 30 MB for the thesis PDF (`DOCUMENT`, 30 × 1024 × 1024 = 31,457,280 bytes), and 100 MB
  for `DATASET`, `SOURCE_CODE` and `OTHER` (100 × 1024 × 1024 = 104,857,600 bytes). Checked against the size
  the browser declares before uploading, against the real size in MinIO when the student submits, and against the
  real size of a new PDF when it replaces the old one. A file over its limit is deleted from MinIO and the request
  answers `413 FILE_TOO_LARGE`, with a message that names the limit: "The thesis PDF can be at most 30 MB." or
  "A DATASET file can be at most 100 MB." (with the file's kind).
- **The thesis PDF must open.** At submit and when it replaces the old one, the backend opens the PDF. One that
  isn't a real PDF, is damaged, or is password-protected is deleted from MinIO and the database, and the request
  answers `400 INVALID_PDF`: "The thesis PDF can't be opened. It may be damaged or password-protected. Upload it
  again."
- **At most 10 files per submission**, and **exactly one `DOCUMENT`** (the thesis PDF) before it can be submitted.
  A second PDF answers `400 VALIDATION_ERROR` on submit: during a revision, replace the old PDF instead.
- **Allowed file extensions** per kind (checked by extension, because browsers report file types inconsistently;
  e.g. on Windows a `.zip` is often `application/x-zip-compressed`):

  | `kind` | Allowed extensions |
  | --- | --- |
  | `DOCUMENT` | `.pdf` |
  | `DATASET` | `.csv`, `.json`, `.xlsx`, `.zip` |
  | `SOURCE_CODE` | `.zip`, `.tar.gz`, `.tgz` |
  | `OTHER` | `.pdf`, `.zip`, `.png`, `.jpg`, `.jpeg`, `.mp4` |

- The server makes the storage key: `submissions/<submissionId>/<uuid>-<fileName>`.
- Files are stored encrypted (SSE-S3, AES-256, MinIO's default bucket encryption). Nothing changes for the
  frontend: uploads and views work the same.
- Upload links are MinIO presigned URLs that are valid for **10 minutes**. There are no download links: the
  backend streams files itself (see [Who can see and view what](#who-can-see-and-view-what)).
- The SHA-256 `checksum` is computed by the backend when the student submits. Until then it is `null`.

### Upload flow, step by step

1. `POST /submissions` creates a `DRAFT` with the metadata.
2. For each file, `POST /submissions/:id/files` checks the name, kind and size, and answers with a presigned upload URL.
3. The browser `PUT`s the file straight to that URL, with the `Content-Type` header from step 2.
   The file never passes through the backend.
4. `POST /submissions/:id/submit` checks every file really is in MinIO and under its size limit, stores the checksums, and
   changes the state to `SUBMITTED`.

### Revision flow, step by step

When the admin sends a submission back (`NEED_REVISION`), the student fixes the thesis PDF and sends it again.
Replacing the PDF is optional (the fix may be in the metadata only, with `PATCH /submissions/:id`, unchanged); the
change note is not.

1. `POST /submissions/:id/files` with `kind: "DOCUMENT"` and the new `.pdf`: answers with the new file's id and an
   upload link, as in the upload flow.
2. The browser `PUT`s the new PDF to that link.
3. `POST /submissions/:id/files/<old PDF id>/replace` with `{ "newFileId": "<new PDF id>" }`: the new PDF takes the
   old one's place. The old one is deleted from MinIO, and a `FILE_REPLACED` audit entry keeps both file names
   and checksums.
4. `POST /submissions/:id/submit` with `{ "changeNote": "..." }`: back to `SUBMITTED`. The admin sees the note in
   the submission (`changeNote`) and in its history.

## Shared objects

These are the shapes that several endpoints return. The endpoint examples below use them in full.

**User.** Returned by login and `/auth/me`. `studentNumber` and `programme` are `null` for non-students. For a
student, `name`, `studentNumber` and `programme` are `null` until the profile is filled in. `profileComplete` is
worked out by the backend: always `true` for non-students; for students, `true` once all three fields are filled in.

```json
{
  "id": "7b1e4c2a-5d3f-4e8a-9c21-0f6d8b3a2e11",
  "email": "maya@mail.ugm.ac.id",
  "name": "Maya Chen",
  "role": "STUDENT",
  "studentNumber": "22/498765/PA/21456",
  "programme": "Computer Science",
  "profileComplete": true
}
```

**ArtifactFile.** One uploaded file.

```json
{
  "id": "a81f3c5d-2e94-4b7a-8c16-d05f9e3b7a42",
  "kind": "DOCUMENT",
  "fileName": "skripsi-maya-chen.pdf",
  "mimeType": "application/pdf",
  "sizeBytes": 4823190,
  "checksum": "9f2b6c1e4a7d8e0f3b5c2a9d6e1f4b7c0a3d5e8f1b4c7a0d2e5f8b1c4a7d0e3f",
  "uploadedAt": "2026-09-18T07:20:11.000Z"
}
```

**Submission.** The full record, as the owner or an admin sees it. `confirmationCode` is `null` until the
submission is verified. `changeNote` is `null` until the student resubmits after a revision request.
`submittedAt` is when the student first sent it for review; it is `null` for a draft and stays the same on a
resubmit. `SubmissionSummary` has it too.

```json
{
  "id": "3f2c9a1e-8b47-4d2a-a6c5-91e0d7b4f382",
  "title": "Tangible Interfaces for Collaborative Climate Data Exploration",
  "abstract": "This thesis studies how tangible interfaces help small groups explore climate data together.",
  "keywords": ["tangible interfaces", "climate data", "collaboration"],
  "year": 2026,
  "advisor": "Dr. Budi Santoso",
  "status": "VERIFIED",
  "accessPolicy": "PUBLIC",
  "revisionNote": null,
  "changeNote": null,
  "student": {
    "id": "7b1e4c2a-5d3f-4e8a-9c21-0f6d8b3a2e11",
    "name": "Maya Chen",
    "email": "maya@mail.ugm.ac.id",
    "studentNumber": "22/498765/PA/21456",
    "programme": "Computer Science"
  },
  "files": [
    {
      "id": "a81f3c5d-2e94-4b7a-8c16-d05f9e3b7a42",
      "kind": "DOCUMENT",
      "fileName": "skripsi-maya-chen.pdf",
      "mimeType": "application/pdf",
      "sizeBytes": 4823190,
      "checksum": "9f2b6c1e4a7d8e0f3b5c2a9d6e1f4b7c0a3d5e8f1b4c7a0d2e5f8b1c4a7d0e3f",
      "uploadedAt": "2026-09-18T07:20:11.000Z"
    }
  ],
  "confirmationCode": {
    "code": "TA-8F3K-Q7XM-2PHD",
    "status": "ACTIVE",
    "createdAt": "2026-09-20T02:15:44.000Z",
    "revokedAt": null
  },
  "submittedAt": "2026-09-18T07:32:00.000Z",
  "createdAt": "2026-09-18T07:05:02.000Z",
  "updatedAt": "2026-09-20T02:15:44.000Z"
}
```

**SubmissionSummary.** One row in a list. Admin lists add `student`.

```json
{
  "id": "3f2c9a1e-8b47-4d2a-a6c5-91e0d7b4f382",
  "title": "Tangible Interfaces for Collaborative Climate Data Exploration",
  "year": 2026,
  "status": "SUBMITTED",
  "accessPolicy": "PUBLIC",
  "fileCount": 2,
  "submittedAt": "2026-09-18T07:32:00.000Z",
  "createdAt": "2026-09-18T07:05:02.000Z",
  "updatedAt": "2026-09-18T07:32:00.000Z"
}
```

**Artifact.** A verified submission as the repository shows it. It has no email, NIM or confirmation code.
`files` lists every file, but only the `DOCUMENT` ones can be viewed by other users.

```json
{
  "id": "3f2c9a1e-8b47-4d2a-a6c5-91e0d7b4f382",
  "title": "Tangible Interfaces for Collaborative Climate Data Exploration",
  "abstract": "This thesis studies how tangible interfaces help small groups explore climate data together.",
  "keywords": ["tangible interfaces", "climate data", "collaboration"],
  "year": 2026,
  "advisor": "Dr. Budi Santoso",
  "accessPolicy": "INTERNAL",
  "student": { "name": "Maya Chen", "programme": "Computer Science" },
  "verifiedAt": "2026-09-20T02:15:44.000Z",
  "files": [
    {
      "id": "a81f3c5d-2e94-4b7a-8c16-d05f9e3b7a42",
      "kind": "DOCUMENT",
      "fileName": "skripsi-maya-chen.pdf",
      "mimeType": "application/pdf",
      "sizeBytes": 4823190,
      "checksum": "9f2b6c1e4a7d8e0f3b5c2a9d6e1f4b7c0a3d5e8f1b4c7a0d2e5f8b1c4a7d0e3f",
      "uploadedAt": "2026-09-18T07:20:11.000Z"
    }
  ]
}
```

`verifiedAt` is the confirmation code's `createdAt`; the schema has no separate column for it.

---

## Auth

### POST /auth/login

**Who:** Public · **Page:** Login · **P1**

Checks the email and password (bcrypt) and returns a token plus the user.

Request:

```json
{
  "email": "maya@mail.ugm.ac.id",
  "password": "maya-password-123"
}
```

Response `200 OK`:

```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI3YjFlNGMyYSIsInJvbGUiOiJTVFVERU5UIn0.c2lnbmF0dXJl",
  "expiresAt": "2026-10-30T16:00:00.000Z",
  "user": {
    "id": "7b1e4c2a-5d3f-4e8a-9c21-0f6d8b3a2e11",
    "email": "maya@mail.ugm.ac.id",
    "name": "Maya Chen",
    "role": "STUDENT",
    "studentNumber": "22/498765/PA/21456",
    "programme": "Computer Science",
    "profileComplete": true
  }
}
```

Errors: `400 VALIDATION_ERROR` (email or password empty), `401 INVALID_CREDENTIALS`. The same error is used for
"no such email", "wrong password" and "email not verified yet" (that account has no password yet).

### GET /auth/me

**Who:** Logged in · **Page:** all (the frontend calls it on start-up to restore the session) · **P1**

Request: `GET /auth/me` with the `Authorization` header. No body.

Response `200 OK`:

```json
{
  "user": {
    "id": "c4a7e9d2-1b6f-4a3e-8d50-2e9f7c1b6a04",
    "email": "rizky@ugm.ac.id",
    "name": "Rizky Pratama",
    "role": "ADMIN",
    "studentNumber": null,
    "programme": null,
    "profileComplete": true
  }
}
```

Errors: `401 UNAUTHENTICATED`.

### POST /auth/register

**Who:** Public · **Page:** Register · **P1**

Starts a student account and emails a 6-digit code. It takes only the email; the password comes later, with the
code. Only addresses ending in `@mail.ugm.ac.id` are accepted, and the role is always `STUDENT`. Any other field in
the body is ignored. Emails are trimmed and lower-cased.

- A new email answers `201` and creates an unverified account with no password.
- An email with an unverified account answers `200` with a new code, as long as 60 seconds have passed since the
  last one. The old code stops working.
- If the email fails to send, the account is kept, `emailSent` is `false`, and a new code can be requested at once.

Request:

```json
{
  "email": "budi@mail.ugm.ac.id"
}
```

Response `201 Created` (or `200 OK`):

```json
{
  "email": "budi@mail.ugm.ac.id",
  "emailSent": true,
  "codeExpiresAt": "2026-11-01T08:15:00.000Z"
}
```

Errors: `400 VALIDATION_ERROR` (not a `@mail.ugm.ac.id` address), `409 EMAIL_ALREADY_REGISTERED` (a verified
account has this email), `429 RESEND_TOO_SOON`:

```json
{
  "error": {
    "code": "RESEND_TOO_SOON",
    "message": "Please wait before asking for a new code.",
    "details": { "retryAfterSeconds": 42 }
  }
}
```

### POST /auth/verify-email

**Who:** Public · **Page:** Enter code and choose a password · **P1**

Checks the code. If it is right, this sets the password and activates the account, and the student can then log
in. The code lasts 15 minutes and works once, and only its hash is stored. The password must be 8 to 72 bytes.
A badly formatted code or an invalid password is refused without using up an attempt.

Request:

```json
{
  "email": "budi@mail.ugm.ac.id",
  "code": "048213",
  "password": "budi-password-1"
}
```

Response `200 OK`:

```json
{
  "message": "Your email is verified. You can log in now."
}
```

Errors: `400 VALIDATION_ERROR` (code isn't 6 digits, or invalid password), `400 VERIFICATION_CODE_EXPIRED`,
`429 TOO_MANY_ATTEMPTS` (5 wrong codes; a new code resets this), and `400 INVALID_VERIFICATION_CODE`.
`details.attemptsLeft` says how many tries remain, or `details` is `null` if the email has no active code:

```json
{
  "error": {
    "code": "INVALID_VERIFICATION_CODE",
    "message": "That code isn't right.",
    "details": { "attemptsLeft": 4 }
  }
}
```

### POST /auth/resend-code

**Who:** Public · **Page:** Enter code and choose a password · **P1**

Emails a new code to an unverified account, at most once every 60 seconds. The old code stops working and the
count of wrong attempts starts again. The answer is the same if the email is unknown or already verified, and
nothing is sent then.

Request:

```json
{
  "email": "budi@mail.ugm.ac.id"
}
```

Response `202 Accepted`:

```json
{
  "message": "If this email is waiting for verification, we've sent a new code."
}
```

Errors: `400 VALIDATION_ERROR` (not an email address), `429 RESEND_TOO_SOON`.

### PUT /auth/me/profile

**Who:** `STUDENT` · **Page:** Fill in or edit profile · **P1**

Saves the student's profile. All three fields are required. A student must do this after first logging in, before
uploading, and can repeat it until their first submission. That is the moment any of their submissions leaves
`DRAFT`; after that only an admin can change it. The NIM format is `YY/NNNNNN/XX/NNNNN`, with any two capital
letters for the faculty.

Request:

```json
{
  "name": "Budi Santoso",
  "studentNumber": "22/498765/PA/21456",
  "programme": "Computer Science"
}
```

Response `200 OK`:

```json
{
  "user": {
    "id": "2d6f8a13-7c4e-4b91-a5d2-8e0c3f7b1a64",
    "email": "budi@mail.ugm.ac.id",
    "name": "Budi Santoso",
    "role": "STUDENT",
    "studentNumber": "22/498765/PA/21456",
    "programme": "Computer Science",
    "profileComplete": true
  }
}
```

Errors: `400 VALIDATION_ERROR`, `401`, `403`, `409 PROFILE_LOCKED`.

### POST /auth/forgot

**Who:** Public · **Page:** Forgot password · **P2**

Emails a 6-digit code to reset the password, if the address has a verified account. The code works the same
way as the registration code: it lasts 15 minutes, works once, allows 5 wrong tries, and only its hash is stored.
A new code can be sent at most once every 60 seconds. The answer is the same whether or not the email exists, is
verified, or asked less than 60 seconds ago; in those cases nothing is sent.

Request:

```json
{
  "email": "maya@mail.ugm.ac.id"
}
```

Response `202 Accepted`:

```json
{
  "message": "If this email has an account, we've sent a code to reset the password."
}
```

Errors: `400 VALIDATION_ERROR` (not an email address).

### POST /auth/reset

**Who:** Public · **Page:** Forgot password (second step: code and new password) · **P2**

Checks the code from `POST /auth/forgot`, sets the new password and uses up the code. The password must be 8 to
72 bytes, as at registration.

Request:

```json
{
  "email": "maya@mail.ugm.ac.id",
  "code": "048213",
  "newPassword": "a-new-password-456"
}
```

Response `200 OK`:

```json
{
  "message": "Your password has been changed. You can log in now."
}
```

Errors: the same as `POST /auth/verify-email`: `400 VALIDATION_ERROR` (code isn't 6 digits, or invalid
password; `details.newPassword`), `400 INVALID_VERIFICATION_CODE` (with `details.attemptsLeft`),
`400 VERIFICATION_CODE_EXPIRED`, `429 TOO_MANY_ATTEMPTS`.

---

## Student submissions

### GET /submissions/me

**Who:** `STUDENT` · **Pages:** Student dashboard, My submissions · **P1**

The caller's own submissions, newest first. Not paged, because a student has only a few.
Optional filters: `status` (one state) and `q` (searches the title).

Request: `GET /submissions/me?status=NEED_REVISION`

Response `200 OK`:

```json
{
  "items": [
    {
      "id": "5d8e2b7c-3a19-4f6e-9b02-c74a1e6d8f53",
      "title": "Accessible Wayfinding in Complex Campus Environments",
      "year": 2026,
      "status": "NEED_REVISION",
      "accessPolicy": "INTERNAL",
      "fileCount": 1,
      "submittedAt": "2026-08-22T03:40:00.000Z",
      "createdAt": "2026-08-21T03:40:00.000Z",
      "updatedAt": "2026-08-25T09:12:30.000Z"
    }
  ]
}
```

Errors: `400 VALIDATION_ERROR` (unknown status), `401`, `403`.

### POST /submissions

**Who:** `STUDENT` · **Page:** Upload artifact · **P1**

Creates a `DRAFT` owned by the caller. `abstract` may be `null`; `keywords` may be empty.
`accessPolicy` defaults to `INTERNAL` if left out.

Request:

```json
{
  "title": "Tangible Interfaces for Collaborative Climate Data Exploration",
  "abstract": "This thesis studies how tangible interfaces help small groups explore climate data together.",
  "keywords": ["tangible interfaces", "climate data", "collaboration"],
  "year": 2026,
  "advisor": "Dr. Budi Santoso",
  "accessPolicy": "PUBLIC"
}
```

Response `201 Created`: the new Submission.

```json
{
  "id": "3f2c9a1e-8b47-4d2a-a6c5-91e0d7b4f382",
  "title": "Tangible Interfaces for Collaborative Climate Data Exploration",
  "abstract": "This thesis studies how tangible interfaces help small groups explore climate data together.",
  "keywords": ["tangible interfaces", "climate data", "collaboration"],
  "year": 2026,
  "advisor": "Dr. Budi Santoso",
  "status": "DRAFT",
  "accessPolicy": "PUBLIC",
  "revisionNote": null,
  "changeNote": null,
  "student": {
    "id": "7b1e4c2a-5d3f-4e8a-9c21-0f6d8b3a2e11",
    "name": "Maya Chen",
    "email": "maya@mail.ugm.ac.id",
    "studentNumber": "22/498765/PA/21456",
    "programme": "Computer Science"
  },
  "files": [],
  "confirmationCode": null,
  "submittedAt": null,
  "createdAt": "2026-09-18T07:05:02.000Z",
  "updatedAt": "2026-09-18T07:05:02.000Z"
}
```

Errors: `400 VALIDATION_ERROR` (title, year or advisor missing; year outside 2000–2100; unknown access policy),
`401`, `403`, `403 PROFILE_INCOMPLETE` (the student hasn't filled in their profile).

### GET /submissions/:id

**Who:** `STUDENT` (owner), `ADMIN` · **Pages:** Submission detail, Review submission · **P1**

Request: `GET /submissions/3f2c9a1e-8b47-4d2a-a6c5-91e0d7b4f382`

Response `200 OK`: the Submission. This example is a student's submission that was sent back for revision:

```json
{
  "id": "5d8e2b7c-3a19-4f6e-9b02-c74a1e6d8f53",
  "title": "Accessible Wayfinding in Complex Campus Environments",
  "abstract": "We designed and tested indoor navigation aids for visitors with low vision.",
  "keywords": ["accessibility", "wayfinding"],
  "year": 2026,
  "advisor": "Dr. Sri Hartati",
  "status": "NEED_REVISION",
  "accessPolicy": "INTERNAL",
  "revisionNote": "The PDF is missing the signed approval page. Please upload the full version.",
  "changeNote": null,
  "student": {
    "id": "7b1e4c2a-5d3f-4e8a-9c21-0f6d8b3a2e11",
    "name": "Maya Chen",
    "email": "maya@mail.ugm.ac.id",
    "studentNumber": "22/498765/PA/21456",
    "programme": "Computer Science"
  },
  "files": [
    {
      "id": "c03a7e1b-6f28-4d95-b1c4-e8a2d7f0b913",
      "kind": "DOCUMENT",
      "fileName": "wayfinding-thesis.pdf",
      "mimeType": "application/pdf",
      "sizeBytes": 3120544,
      "checksum": "4e1d8a2b7c0f5e3a9d6b1c4f7a0e3d5b8c1f4a7e0d3b6c9f2a5e8d1b4c7f0a3e",
      "uploadedAt": "2026-08-21T03:44:10.000Z"
    }
  ],
  "confirmationCode": null,
  "submittedAt": "2026-08-22T03:40:00.000Z",
  "createdAt": "2026-08-21T03:40:00.000Z",
  "updatedAt": "2026-08-25T09:12:30.000Z"
}
```

Errors: `401`, `403 FORBIDDEN` (another student's submission, or a `FACULTY_ADMIN`), `404 NOT_FOUND`.

### PATCH /submissions/:id

**Who:** `STUDENT` (owner) when the state is `DRAFT` or `NEED_REVISION`; `ADMIN` when it is `SUBMITTED`,
`NEED_REVISION` or `VERIFIED` · **Pages:** Submission detail (resubmit), Review submission (edit metadata) · **P1**

Changes metadata. Send only the fields that change: `title`, `abstract`, `keywords`, `year`, `advisor`,
`accessPolicy`. It never changes the state. An admin edit writes a `METADATA_EDIT` audit log entry listing the old
and new values.

Request:

```json
{
  "title": "Accessible Wayfinding in Complex Campus Buildings",
  "keywords": ["accessibility", "wayfinding", "low vision"]
}
```

Response `200 OK`: the updated Submission (same shape as `GET /submissions/:id`).

```json
{
  "id": "5d8e2b7c-3a19-4f6e-9b02-c74a1e6d8f53",
  "title": "Accessible Wayfinding in Complex Campus Buildings",
  "abstract": "We designed and tested indoor navigation aids for visitors with low vision.",
  "keywords": ["accessibility", "wayfinding", "low vision"],
  "year": 2026,
  "advisor": "Dr. Sri Hartati",
  "status": "NEED_REVISION",
  "accessPolicy": "INTERNAL",
  "revisionNote": "The PDF is missing the signed approval page. Please upload the full version.",
  "changeNote": null,
  "student": {
    "id": "7b1e4c2a-5d3f-4e8a-9c21-0f6d8b3a2e11",
    "name": "Maya Chen",
    "email": "maya@mail.ugm.ac.id",
    "studentNumber": "22/498765/PA/21456",
    "programme": "Computer Science"
  },
  "files": [
    {
      "id": "c03a7e1b-6f28-4d95-b1c4-e8a2d7f0b913",
      "kind": "DOCUMENT",
      "fileName": "wayfinding-thesis.pdf",
      "mimeType": "application/pdf",
      "sizeBytes": 3120544,
      "checksum": "4e1d8a2b7c0f5e3a9d6b1c4f7a0e3d5b8c1f4a7e0d3b6c9f2a5e8d1b4c7f0a3e",
      "uploadedAt": "2026-08-21T03:44:10.000Z"
    }
  ],
  "confirmationCode": null,
  "submittedAt": "2026-08-22T03:40:00.000Z",
  "createdAt": "2026-08-21T03:40:00.000Z",
  "updatedAt": "2026-08-26T01:03:12.000Z"
}
```

Errors: `400 VALIDATION_ERROR`, `401`, `403`, `404`, `409 INVALID_STATE` (e.g. a student editing while it is
`SUBMITTED`).

### POST /submissions/:id/files

**Who:** `STUDENT` (owner), state `DRAFT` or `NEED_REVISION` · **Pages:** Upload artifact, Submission detail · **P1**

Checks the file's name, kind and declared size, saves the file record (with `checksum: null`) and returns a
presigned upload URL. `mimeType` is the browser's `file.type`, or `application/octet-stream` when that is empty.

Request:

```json
{
  "kind": "DATASET",
  "fileName": "climate-sessions.zip",
  "mimeType": "application/x-zip-compressed",
  "sizeBytes": 58211840
}
```

Response `201 Created`:

```json
{
  "file": {
    "id": "b92e4d6f-1c83-4a57-9e0d-3f6b8a2c7e15",
    "kind": "DATASET",
    "fileName": "climate-sessions.zip",
    "mimeType": "application/x-zip-compressed",
    "sizeBytes": 58211840,
    "checksum": null,
    "uploadedAt": "2026-09-18T07:21:40.000Z"
  },
  "upload": {
    "method": "PUT",
    "url": "http://localhost:9000/ta-artifacts/submissions/3f2c9a1e-8b47-4d2a-a6c5-91e0d7b4f382/6c1d0e2f-climate-sessions.zip?X-Amz-Algorithm=AWS4-HMAC-SHA256&X-Amz-Expires=600&X-Amz-Signature=abc123",
    "headers": { "Content-Type": "application/x-zip-compressed" },
    "expiresAt": "2026-09-18T07:31:40.000Z"
  }
}
```

The browser then sends the file with `PUT <upload.url>`, the `upload.headers` and the raw file as the body (no
`Authorization` header). MinIO answers `200` with an empty body.

Errors: `400 VALIDATION_ERROR` (more than 10 files), `400 UNSUPPORTED_FILE_TYPE`, `401`, `403`, `404`,
`409 INVALID_STATE`, `413 FILE_TOO_LARGE`.

### DELETE /submissions/:id/files/:fileId

**Who:** `STUDENT` (owner), state `DRAFT` or `NEED_REVISION` · **Pages:** Upload artifact, Submission detail · **P1**

Removes a file (e.g. the wrong one was uploaded) from the database and from MinIO. To swap the thesis PDF during a
revision, use [replace](#post-submissionsidfilesfileidreplace), which keeps a record of the swap.

Request: `DELETE /submissions/3f2c9a1e-8b47-4d2a-a6c5-91e0d7b4f382/files/b92e4d6f-1c83-4a57-9e0d-3f6b8a2c7e15`

Response `204 No Content`, with no body.

Errors: `401`, `403`, `404`, `409 INVALID_STATE`.

### GET /submissions/:id/files/:fileId/view

**Who:** `STUDENT` (owner), `ADMIN`, any state · **Pages:** Submission detail, Review submission · **P1**

Shows a `DOCUMENT` file (the thesis PDF) in the page, with the watermark on every page (the viewer's email and the
time in WIB). The answer is the PDF itself, not JSON, with the headers `Content-Type: application/pdf`,
`Content-Disposition: inline` and `Cache-Control: no-store`; `Content-Length` is the size of the watermarked copy.
Show it with react-pdf (see [Who can see and view what](#who-can-see-and-view-what)).

Request: `GET /submissions/3f2c9a1e-8b47-4d2a-a6c5-91e0d7b4f382/files/a81f3c5d-2e94-4b7a-8c16-d05f9e3b7a42/view`

Response `200 OK`: the watermarked PDF.

Errors: `401`, `403` (not the owner, or not a `DOCUMENT`), `404`, `422 INVALID_PDF` (the stored PDF can't be
opened, so it isn't sent).

### GET /submissions/:id/files/:fileId/download

**Who:** `STUDENT` (owner), `ADMIN`, any state · **Pages:** Submission detail, Review submission · **P1**

Any file of the submission (datasets, source code, ...). The answer is the file itself, not JSON, with
`Content-Disposition: attachment` (the browser saves it under its original name) and `Cache-Control: no-store`.
The backend streams it from MinIO, so no link is given out. Because it needs the `Authorization` header, the
frontend fetches it through `src/api/` and saves the result as a file.

Request: `GET /submissions/3f2c9a1e-8b47-4d2a-a6c5-91e0d7b4f382/files/b92e4d6f-1c83-4a57-9e0d-3f6b8a2c7e15/download`

Response `200 OK`: the file.

Errors: `401`, `403`, `404`.

### POST /submissions/:id/files/:fileId/replace

**Who:** `STUDENT` (owner), state `NEED_REVISION` · **Page:** Submission detail (resubmit) · **P1**

Replaces the thesis PDF `:fileId` with a new one that was already added and uploaded (steps 1–2 of the
[revision flow](#revision-flow-step-by-step)). Both must be `DOCUMENT` files of this submission. The backend:

1. Checks the new PDF is really in MinIO, under 30 MB, and can be opened (one that fails is deleted).
2. Saves its real size and SHA-256 checksum.
3. In one transaction: deletes the old file, and writes a `FILE_REPLACED` audit entry with both file names and
   checksums. Then deletes the old file from MinIO.

Request: `POST /submissions/3f2c9a1e-8b47-4d2a-a6c5-91e0d7b4f382/files/a81f3c5d-2e94-4b7a-8c16-d05f9e3b7a42/replace`

```json
{
  "newFileId": "c4d8e2a1-6f3b-4c9e-8a7d-2b5f0e1c9d36"
}
```

Response `200 OK`: the updated Submission, still `NEED_REVISION`, with only the new PDF.

Errors: `400 VALIDATION_ERROR` (not two different `DOCUMENT` files), `400 FILE_NOT_UPLOADED` (the new PDF isn't in
storage), `400 INVALID_PDF` (the new PDF can't be opened; it is deleted and the old one stays), `401`, `403`,
`404`, `409 INVALID_STATE` (not `NEED_REVISION`), `413 FILE_TOO_LARGE`.

### POST /submissions/:id/submit

**Who:** `STUDENT` (owner), state `DRAFT` or `NEED_REVISION` · **Pages:** Upload artifact, Submission detail (resubmit) · **P1**

Sends the submission for review. The backend:

1. From `NEED_REVISION`: checks the `changeNote` (required, 1–1000 characters after trimming spaces). From `DRAFT`
   no note is needed, and one that is sent is ignored.
2. Checks there is exactly one `DOCUMENT` file.
3. Checks every file is really in MinIO and under its size limit: 30 MB for the PDF, 100 MB for other files (an
   oversized file is deleted).
4. Checks the thesis PDF can be opened (if not, it is deleted and the answer is `400 INVALID_PDF`).
5. Saves each file's real size and SHA-256 checksum, and the `changeNote`. On the first submit it also sets
   `submittedAt`; a resubmit keeps it.
6. Changes the state to `SUBMITTED` and writes the audit log entry (with `details.changeNote` on a resubmit).

Request: `POST /submissions/3f2c9a1e-8b47-4d2a-a6c5-91e0d7b4f382/submit`. The first time, with no body. After a
revision request:

```json
{
  "changeNote": "Uploaded the full PDF with the signed approval page."
}
```

Response `200 OK`: the updated Submission.

```json
{
  "id": "3f2c9a1e-8b47-4d2a-a6c5-91e0d7b4f382",
  "title": "Tangible Interfaces for Collaborative Climate Data Exploration",
  "abstract": "This thesis studies how tangible interfaces help small groups explore climate data together.",
  "keywords": ["tangible interfaces", "climate data", "collaboration"],
  "year": 2026,
  "advisor": "Dr. Budi Santoso",
  "status": "SUBMITTED",
  "accessPolicy": "PUBLIC",
  "revisionNote": null,
  "changeNote": null,
  "student": {
    "id": "7b1e4c2a-5d3f-4e8a-9c21-0f6d8b3a2e11",
    "name": "Maya Chen",
    "email": "maya@mail.ugm.ac.id",
    "studentNumber": "22/498765/PA/21456",
    "programme": "Computer Science"
  },
  "files": [
    {
      "id": "a81f3c5d-2e94-4b7a-8c16-d05f9e3b7a42",
      "kind": "DOCUMENT",
      "fileName": "skripsi-maya-chen.pdf",
      "mimeType": "application/pdf",
      "sizeBytes": 4823190,
      "checksum": "9f2b6c1e4a7d8e0f3b5c2a9d6e1f4b7c0a3d5e8f1b4c7a0d2e5f8b1c4a7d0e3f",
      "uploadedAt": "2026-09-18T07:20:11.000Z"
    },
    {
      "id": "b92e4d6f-1c83-4a57-9e0d-3f6b8a2c7e15",
      "kind": "DATASET",
      "fileName": "climate-sessions.zip",
      "mimeType": "application/x-zip-compressed",
      "sizeBytes": 58211840,
      "checksum": "1a4d7b0e3c6f9a2d5b8e1c4f7a0d3b6e9c2f5a8d1b4e7c0f3a6d9b2e5c8f1a4d",
      "uploadedAt": "2026-09-18T07:21:40.000Z"
    }
  ],
  "confirmationCode": null,
  "submittedAt": "2026-09-18T07:32:00.000Z",
  "createdAt": "2026-09-18T07:05:02.000Z",
  "updatedAt": "2026-09-18T07:32:00.000Z"
}
```

Errors: `400 VALIDATION_ERROR` (no `changeNote` on a resubmit, no `DOCUMENT` file, or more than one), `400
FILE_NOT_UPLOADED` (`details` lists the file ids that aren't in storage), `400 INVALID_PDF` (the thesis PDF can't be
opened; it is deleted), `401`, `403`, `404`, `409 INVALID_STATE`, `413 FILE_TOO_LARGE`.

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Only one PDF is allowed. Replace the old PDF instead of adding another.",
    "details": { "files": "Only one DOCUMENT file (PDF) is allowed. Replace the old one." }
  }
}
```

```json
{
  "error": {
    "code": "FILE_NOT_UPLOADED",
    "message": "Some files didn't finish uploading. Remove them and upload them again.",
    "details": { "fileIds": ["b92e4d6f-1c83-4a57-9e0d-3f6b8a2c7e15"] }
  }
}
```

---

## Admin

### GET /admin/stats

**Who:** `ADMIN` · **Page:** Admin dashboard · **P1**

Counts of submissions in each state. `total` is the sum of all five.

Request: `GET /admin/stats`

Response `200 OK`:

```json
{
  "total": 128,
  "byStatus": {
    "DRAFT": 9,
    "SUBMITTED": 14,
    "NEED_REVISION": 6,
    "VERIFIED": 97,
    "REVOKED": 2
  }
}
```

Errors: `401`, `403`.

### GET /admin/submissions

**Who:** `ADMIN` · **Pages:** Submission queue, Admin dashboard ("recent submissions": `?pageSize=5`) · **P1**

Paged. Drafts are never shown (the student hasn't sent them yet). Optional filters:
- `status`: `SUBMITTED`, `NEED_REVISION`, `VERIFIED` or `REVOKED`
- `q`: searches the title, the student's name and the NIM
- `sort`: by `submittedAt` (when the student first sent it): `newest` (the default) or `oldest` (sent first, at
  the top)

Request: `GET /admin/submissions?status=SUBMITTED&sort=oldest&page=1&pageSize=20`

Response `200 OK`:

```json
{
  "items": [
    {
      "id": "3f2c9a1e-8b47-4d2a-a6c5-91e0d7b4f382",
      "title": "Tangible Interfaces for Collaborative Climate Data Exploration",
      "year": 2026,
      "status": "SUBMITTED",
      "accessPolicy": "PUBLIC",
      "fileCount": 2,
      "student": {
        "id": "7b1e4c2a-5d3f-4e8a-9c21-0f6d8b3a2e11",
        "name": "Maya Chen",
        "studentNumber": "22/498765/PA/21456"
      },
      "submittedAt": "2026-09-18T07:32:00.000Z",
      "createdAt": "2026-09-18T07:05:02.000Z",
      "updatedAt": "2026-09-18T07:32:00.000Z"
    }
  ],
  "page": 1,
  "pageSize": 20,
  "total": 14
}
```

Errors: `400 VALIDATION_ERROR` (unknown status or sort, bad page numbers), `401`, `403`.

To open one submission, the admin uses `GET /submissions/:id`.

### PATCH /admin/users/:id/profile

**Who:** `ADMIN` · **Page:** Correct a student's profile · **P1**

Corrects a student's name, NIM or programme, at any time. Send only the fields that change, with the same format
rules as `PUT /auth/me/profile`. A field can't be emptied. This isn't in the audit log, because every audit log
entry must belong to a submission.

Request: `PATCH /admin/users/7b1e4c2a-5d3f-4e8a-9c21-0f6d8b3a2e11/profile`

```json
{
  "studentNumber": "22/498766/PA/21456"
}
```

Response `200 OK`:

```json
{
  "user": {
    "id": "7b1e4c2a-5d3f-4e8a-9c21-0f6d8b3a2e11",
    "email": "maya@mail.ugm.ac.id",
    "name": "Maya Chen",
    "role": "STUDENT",
    "studentNumber": "22/498766/PA/21456",
    "programme": "Computer Science",
    "profileComplete": true
  }
}
```

Errors: `400 VALIDATION_ERROR` (empty body, an empty field or a bad NIM), `401`, `403`, `404 NOT_FOUND` (no such
user, or the user isn't a student).

### PATCH /submissions/:id/verify

**Who:** `ADMIN`, state `SUBMITTED` · **Page:** Review submission · **P1**

In one transaction: sets the state to `VERIFIED`, clears `revisionNote`, creates the confirmation code and writes
the audit log entry. After the transaction, it emails the code to **the submission's student** (not the admin).
If the email fails, the verification still stands and `emailSent` is `false`.

Request: `PATCH /submissions/3f2c9a1e-8b47-4d2a-a6c5-91e0d7b4f382/verify`, with no body.

Response `200 OK`:

```json
{
  "submission": {
    "id": "3f2c9a1e-8b47-4d2a-a6c5-91e0d7b4f382",
    "title": "Tangible Interfaces for Collaborative Climate Data Exploration",
    "abstract": "This thesis studies how tangible interfaces help small groups explore climate data together.",
    "keywords": ["tangible interfaces", "climate data", "collaboration"],
    "year": 2026,
    "advisor": "Dr. Budi Santoso",
    "status": "VERIFIED",
    "accessPolicy": "PUBLIC",
    "revisionNote": null,
    "changeNote": null,
    "student": {
      "id": "7b1e4c2a-5d3f-4e8a-9c21-0f6d8b3a2e11",
      "name": "Maya Chen",
      "email": "maya@mail.ugm.ac.id",
      "studentNumber": "22/498765/PA/21456",
      "programme": "Computer Science"
    },
    "files": [
      {
        "id": "a81f3c5d-2e94-4b7a-8c16-d05f9e3b7a42",
        "kind": "DOCUMENT",
        "fileName": "skripsi-maya-chen.pdf",
        "mimeType": "application/pdf",
        "sizeBytes": 4823190,
        "checksum": "9f2b6c1e4a7d8e0f3b5c2a9d6e1f4b7c0a3d5e8f1b4c7a0d2e5f8b1c4a7d0e3f",
        "uploadedAt": "2026-09-18T07:20:11.000Z"
      }
    ],
    "confirmationCode": {
      "code": "TA-8F3K-Q7XM-2PHD",
      "status": "ACTIVE",
      "createdAt": "2026-09-20T02:15:44.000Z",
      "revokedAt": null
    },
    "submittedAt": "2026-09-18T07:32:00.000Z",
    "createdAt": "2026-09-18T07:05:02.000Z",
    "updatedAt": "2026-09-20T02:15:44.000Z"
  },
  "emailSent": true,
  "emailSentTo": "maya@mail.ugm.ac.id"
}
```

Errors: `401`, `403`, `404`, `409 INVALID_STATE` (not `SUBMITTED`).

**Code format:** `TA-` followed by 12 random characters in groups of 4, made with `crypto.randomInt`. The characters
are `23456789ABCDEFGHJKMNPQRSTUVWXYZ`, which leaves out look-alikes such as 0/O and 1/I/L.

### PATCH /submissions/:id/request-revision

**Who:** `ADMIN`, state `SUBMITTED` · **Page:** Review submission · **P1**

Sends the submission back to the student with a note (required, 10–2000 characters). The note is saved in
`revisionNote` and in the audit log entry's `details`.

Request:

```json
{
  "revisionNote": "The PDF is missing the signed approval page. Please upload the full version."
}
```

Response `200 OK`: the updated Submission.

```json
{
  "id": "5d8e2b7c-3a19-4f6e-9b02-c74a1e6d8f53",
  "title": "Accessible Wayfinding in Complex Campus Environments",
  "abstract": "We designed and tested indoor navigation aids for visitors with low vision.",
  "keywords": ["accessibility", "wayfinding"],
  "year": 2026,
  "advisor": "Dr. Sri Hartati",
  "status": "NEED_REVISION",
  "accessPolicy": "INTERNAL",
  "revisionNote": "The PDF is missing the signed approval page. Please upload the full version.",
  "changeNote": null,
  "student": {
    "id": "7b1e4c2a-5d3f-4e8a-9c21-0f6d8b3a2e11",
    "name": "Maya Chen",
    "email": "maya@mail.ugm.ac.id",
    "studentNumber": "22/498765/PA/21456",
    "programme": "Computer Science"
  },
  "files": [
    {
      "id": "c03a7e1b-6f28-4d95-b1c4-e8a2d7f0b913",
      "kind": "DOCUMENT",
      "fileName": "wayfinding-thesis.pdf",
      "mimeType": "application/pdf",
      "sizeBytes": 3120544,
      "checksum": "4e1d8a2b7c0f5e3a9d6b1c4f7a0e3d5b8c1f4a7e0d3b6c9f2a5e8d1b4c7f0a3e",
      "uploadedAt": "2026-08-21T03:44:10.000Z"
    }
  ],
  "confirmationCode": null,
  "submittedAt": "2026-08-22T03:40:00.000Z",
  "createdAt": "2026-08-21T03:40:00.000Z",
  "updatedAt": "2026-08-25T09:12:30.000Z"
}
```

Errors: `400 VALIDATION_ERROR` (note missing or too short), `401`, `403`, `404`, `409 INVALID_STATE`.

### GET /admin/audit-logs

**Who:** `ADMIN` · **Pages:** Audit log, Review submission (history of one submission) · **P2**

Paged, newest first. Optional filters: `submissionId` and `action`. The actions are `STATUS_CHANGE`,
`METADATA_EDIT`, `FILE_REPLACED`, `CODE_REVOKED` and `CODE_CHECKED`. `details` depends on the action:

| `action` | `details` |
| --- | --- |
| `STATUS_CHANGE` | `null`; `{ "revisionNote": "..." }` when sent back for revision; `{ "changeNote": "..." }` when resubmitted after one |
| `METADATA_EDIT` | `{ "changes": { "<field>": { "from": ..., "to": ... } } }` |
| `FILE_REPLACED` | `{ "old": { "fileName": "...", "checksum": "..." }, "new": { "fileName": "...", "checksum": "..." } }` |
| `CODE_REVOKED` | `{ "code": "...", "reason": "..." }` |
| `CODE_CHECKED` | `{ "code": "...", "result": "VALID" or "REVOKED" }` |

Request: `GET /admin/audit-logs?submissionId=5d8e2b7c-3a19-4f6e-9b02-c74a1e6d8f53`

Response `200 OK`:

```json
{
  "items": [
    {
      "id": "f17a2c9e-5b3d-4e80-a6f1-9d2c7b4e0a58",
      "action": "STATUS_CHANGE",
      "oldStatus": "SUBMITTED",
      "newStatus": "NEED_REVISION",
      "details": {
        "revisionNote": "The PDF is missing the signed approval page. Please upload the full version."
      },
      "actor": {
        "id": "c4a7e9d2-1b6f-4a3e-8d50-2e9f7c1b6a04",
        "name": "Rizky Pratama",
        "role": "ADMIN"
      },
      "submission": {
        "id": "5d8e2b7c-3a19-4f6e-9b02-c74a1e6d8f53",
        "title": "Accessible Wayfinding in Complex Campus Environments"
      },
      "createdAt": "2026-08-25T09:12:30.000Z"
    },
    {
      "id": "0b6e3d1f-8a24-4c97-b5e2-7f1a9c3d6e04",
      "action": "STATUS_CHANGE",
      "oldStatus": "DRAFT",
      "newStatus": "SUBMITTED",
      "details": null,
      "actor": {
        "id": "7b1e4c2a-5d3f-4e8a-9c21-0f6d8b3a2e11",
        "name": "Maya Chen",
        "role": "STUDENT"
      },
      "submission": {
        "id": "5d8e2b7c-3a19-4f6e-9b02-c74a1e6d8f53",
        "title": "Accessible Wayfinding in Complex Campus Environments"
      },
      "createdAt": "2026-08-21T03:50:02.000Z"
    }
  ],
  "page": 1,
  "pageSize": 20,
  "total": 2
}
```

Errors: `400 VALIDATION_ERROR`, `401`, `403`.

---

## Faculty admin

### POST /verification/check

**Who:** `FACULTY_ADMIN` · **Page:** Check confirmation code · **P1**

Looks up a confirmation code. Before looking it up, the backend ignores case, spaces and missing dashes, so
`ta8f3kq7xm2phd` finds `TA-8F3K-Q7XM-2PHD`. Every check of a code that exists writes a `CODE_CHECKED` audit log
entry, which feeds the faculty dashboard history.

Request:

```json
{
  "code": "TA-8F3K-Q7XM-2PHD"
}
```

Response `200 OK`. `result` is `VALID` or `REVOKED`:

```json
{
  "result": "VALID",
  "code": {
    "code": "TA-8F3K-Q7XM-2PHD",
    "status": "ACTIVE",
    "issuedAt": "2026-09-20T02:15:44.000Z",
    "revokedAt": null,
    "revokedBy": null,
    "revokeReason": null
  },
  "submission": {
    "id": "3f2c9a1e-8b47-4d2a-a6c5-91e0d7b4f382",
    "title": "Tangible Interfaces for Collaborative Climate Data Exploration",
    "year": 2026,
    "advisor": "Dr. Budi Santoso",
    "status": "VERIFIED",
    "student": {
      "name": "Maya Chen",
      "studentNumber": "22/498765/PA/21456",
      "programme": "Computer Science"
    },
    "files": [
      {
        "id": "a81f3c5d-2e94-4b7a-8c16-d05f9e3b7a42",
        "kind": "DOCUMENT",
        "fileName": "skripsi-maya-chen.pdf",
        "mimeType": "application/pdf",
        "sizeBytes": 4823190,
        "checksum": "9f2b6c1e4a7d8e0f3b5c2a9d6e1f4b7c0a3d5e8f1b4c7a0d2e5f8b1c4a7d0e3f",
        "uploadedAt": "2026-09-18T07:20:11.000Z"
      }
    ]
  }
}
```

Errors: `400 VALIDATION_ERROR` (empty code), `401`, `403`, `404 CODE_NOT_FOUND`:

```json
{
  "error": {
    "code": "CODE_NOT_FOUND",
    "message": "No artifact matches this code. Check the code and try again.",
    "details": null
  }
}
```

### PATCH /verification/:code/revoke

**Who:** `FACULTY_ADMIN` · **Page:** Check confirmation code · **P1**

In one transaction: sets the code to `REVOKED` (with `revokedAt` and `revokedById`), sets the submission to
`REVOKED` (which removes it from the repository), and writes a `CODE_REVOKED` audit log entry with the
reason. A reason is required (10–500 characters).

Request: `PATCH /verification/TA-8F3K-Q7XM-2PHD/revoke`

```json
{
  "reason": "Plagiarism confirmed by the faculty committee on 28 Oct 2026."
}
```

Response `200 OK`:

```json
{
  "result": "REVOKED",
  "code": {
    "code": "TA-8F3K-Q7XM-2PHD",
    "status": "REVOKED",
    "issuedAt": "2026-09-20T02:15:44.000Z",
    "revokedAt": "2026-10-30T04:05:18.000Z",
    "revokedBy": { "id": "e9d13b7f-4c2a-4f81-b6e5-7a0c3d9e1f28", "name": "Sari Wulandari" },
    "revokeReason": "Plagiarism confirmed by the faculty committee on 28 Oct 2026."
  },
  "submission": {
    "id": "3f2c9a1e-8b47-4d2a-a6c5-91e0d7b4f382",
    "title": "Tangible Interfaces for Collaborative Climate Data Exploration",
    "year": 2026,
    "advisor": "Dr. Budi Santoso",
    "status": "REVOKED",
    "student": {
      "name": "Maya Chen",
      "studentNumber": "22/498765/PA/21456",
      "programme": "Computer Science"
    },
    "files": [
      {
        "id": "a81f3c5d-2e94-4b7a-8c16-d05f9e3b7a42",
        "kind": "DOCUMENT",
        "fileName": "skripsi-maya-chen.pdf",
        "mimeType": "application/pdf",
        "sizeBytes": 4823190,
        "checksum": "9f2b6c1e4a7d8e0f3b5c2a9d6e1f4b7c0a3d5e8f1b4c7a0d2e5f8b1c4a7d0e3f",
        "uploadedAt": "2026-09-18T07:20:11.000Z"
      }
    ]
  }
}
```

Errors: `400 VALIDATION_ERROR` (reason missing or too short), `401`, `403`, `404 CODE_NOT_FOUND`,
`409 CODE_ALREADY_REVOKED`.

### GET /verification/history

**Who:** `FACULTY_ADMIN` · **Page:** Faculty dashboard ("recent checks") · **P2**

The caller's own recent checks and revokes (the `CODE_CHECKED` and `CODE_REVOKED` audit log entries), paged and
newest first.

Request: `GET /verification/history?pageSize=10`

Response `200 OK`:

```json
{
  "items": [
    {
      "id": "7c3e9a1d-2f64-4b8e-a0d5-c1b7e4f92a36",
      "action": "CODE_REVOKED",
      "code": "TA-8F3K-Q7XM-2PHD",
      "result": "REVOKED",
      "submission": {
        "id": "3f2c9a1e-8b47-4d2a-a6c5-91e0d7b4f382",
        "title": "Tangible Interfaces for Collaborative Climate Data Exploration",
        "studentName": "Maya Chen"
      },
      "createdAt": "2026-10-30T04:05:18.000Z"
    },
    {
      "id": "2a8d5f0b-6e17-4c39-9b4a-e3f1d8c6a075",
      "action": "CODE_CHECKED",
      "code": "TA-8F3K-Q7XM-2PHD",
      "result": "VALID",
      "submission": {
        "id": "3f2c9a1e-8b47-4d2a-a6c5-91e0d7b4f382",
        "title": "Tangible Interfaces for Collaborative Climate Data Exploration",
        "studentName": "Maya Chen"
      },
      "createdAt": "2026-10-30T04:01:52.000Z"
    }
  ],
  "page": 1,
  "pageSize": 10,
  "total": 2
}
```

Errors: `401`, `403`.

---

## Repository

These endpoints need a login (any role). No token, or an invalid or expired one, answers `401`. What each user
sees follows [Who can see and view what](#who-can-see-and-view-what).

### GET /artifacts

**Who:** Logged in · **Page:** Repository search · **P1**

Searches verified artifacts the caller may see. Paged. Optional filters:
- `q`: searches the title, abstract, keywords, the student's name and the advisor
- `year`
- `sort`: `newest` (by `verifiedAt`, the default) or `title`

Request: `GET /artifacts?q=climate&year=2026&page=1&pageSize=20`

Response `200 OK`: a page of Artifact objects.

```json
{
  "items": [
    {
      "id": "3f2c9a1e-8b47-4d2a-a6c5-91e0d7b4f382",
      "title": "Tangible Interfaces for Collaborative Climate Data Exploration",
      "abstract": "This thesis studies how tangible interfaces help small groups explore climate data together.",
      "keywords": ["tangible interfaces", "climate data", "collaboration"],
      "year": 2026,
      "advisor": "Dr. Budi Santoso",
      "accessPolicy": "PUBLIC",
      "student": { "name": "Maya Chen", "programme": "Computer Science" },
      "verifiedAt": "2026-09-20T02:15:44.000Z",
      "files": [
        {
          "id": "a81f3c5d-2e94-4b7a-8c16-d05f9e3b7a42",
          "kind": "DOCUMENT",
          "fileName": "skripsi-maya-chen.pdf",
          "mimeType": "application/pdf",
          "sizeBytes": 4823190,
          "checksum": "9f2b6c1e4a7d8e0f3b5c2a9d6e1f4b7c0a3d5e8f1b4c7a0d2e5f8b1c4a7d0e3f",
          "uploadedAt": "2026-09-18T07:20:11.000Z"
        }
      ]
    }
  ],
  "page": 1,
  "pageSize": 20,
  "total": 1
}
```

Errors: `400 VALIDATION_ERROR` (bad year or page numbers), `401`.

### GET /artifacts/:id

**Who:** Logged in · **Page:** Artifact detail · **P1**

One Artifact. Answers `404` if it isn't `VERIFIED` or the caller may not see it, so its existence isn't revealed.

Request: `GET /artifacts/3f2c9a1e-8b47-4d2a-a6c5-91e0d7b4f382` (an `INTERNAL` artifact)

Response `200 OK`:

```json
{
  "id": "3f2c9a1e-8b47-4d2a-a6c5-91e0d7b4f382",
  "title": "Tangible Interfaces for Collaborative Climate Data Exploration",
  "abstract": "This thesis studies how tangible interfaces help small groups explore climate data together.",
  "keywords": ["tangible interfaces", "climate data", "collaboration"],
  "year": 2026,
  "advisor": "Dr. Budi Santoso",
  "accessPolicy": "INTERNAL",
  "student": { "name": "Maya Chen", "programme": "Computer Science" },
  "verifiedAt": "2026-09-20T02:15:44.000Z",
  "files": [
    {
      "id": "a81f3c5d-2e94-4b7a-8c16-d05f9e3b7a42",
      "kind": "DOCUMENT",
      "fileName": "skripsi-maya-chen.pdf",
      "mimeType": "application/pdf",
      "sizeBytes": 4823190,
      "checksum": "9f2b6c1e4a7d8e0f3b5c2a9d6e1f4b7c0a3d5e8f1b4c7a0d2e5f8b1c4a7d0e3f",
      "uploadedAt": "2026-09-18T07:20:11.000Z"
    }
  ]
}
```

Errors: `401`, `404 NOT_FOUND`.

### GET /artifacts/:id/files/:fileId/view

**Who:** Logged in, subject to the access policy · **Page:** Artifact detail · **P1**

Shows the thesis PDF in the page, with the watermark on every page (the viewer's email and the time in WIB). View
only: there is no download link. The answer is the PDF itself, not JSON, with `Content-Type: application/pdf`,
`Content-Disposition: inline` and `Cache-Control: no-store`; `Content-Length` is the size of the watermarked copy.
Show it with react-pdf and no download button (see [Who can see and view what](#who-can-see-and-view-what)).

Request: `GET /artifacts/3f2c9a1e-8b47-4d2a-a6c5-91e0d7b4f382/files/a81f3c5d-2e94-4b7a-8c16-d05f9e3b7a42/view`

Response `200 OK`: the watermarked PDF.

Errors: `401 UNAUTHENTICATED` (no token), `403 FORBIDDEN` (not a `DOCUMENT`: datasets and source code are only
for the owner and admins), `404 NOT_FOUND` (not verified, `PRIVATE` and not the owner or an admin, or no such
file), `422 INVALID_PDF` (the stored PDF can't be opened, so it isn't sent).

---

## Health

### GET /health

**Who:** Public · **Already built** in `backend/src/server.js`.

Request: `GET /health`

Response `200 OK`:

```json
{
  "status": "ok",
  "database": "ok"
}
```

---

## Open questions

Davi: please answer these (agree, or change the contract) before we remove the DRAFT note.

**Rules this draft had to decide**

1. **Repository visibility.** A visitor can *see* an `INTERNAL` artifact's title and abstract but not download it;
   `PRIVATE` artifacts are hidden from everyone except the owner and admins. Or should `INTERNAL` be hidden from
   visitors entirely?
   **Changed (lecturer assistant's review):** there are no visitors. Every repository endpoint needs a login,
   `PUBLIC` and `INTERNAL` both mean any logged-in user, and files are view-only (see
   [Who can see and view what](#who-can-see-and-view-what)).
2. **"Only VERIFIED is downloadable."** This draft applies that rule to the public repository only. The owner and
   `ADMIN` can download files in any state, because the admin has to read a thesis before verifying it. OK?
   **Changed (lecturer assistant's review):** other users only *view* the thesis PDF of a `VERIFIED` artifact.
   The owner and `ADMIN` view or download any file in any state, streamed by the backend.
3. **Revoking.** Revoking a code also sets the submission to `REVOKED`, and that is final (no un-revoke, no
   resubmit). OK?
4. **"Admins" for `PRIVATE`.** Does that mean only `ADMIN`, or `FACULTY_ADMIN` too? This draft says only `ADMIN`.
5. **Who checks codes.** Only `FACULTY_ADMIN` (as in the plan). The old backend also let `ADMIN` check codes.
6. **Seeing the code in the app.** The owner and admins see the confirmation code in `GET /submissions/:id`, not
   only in the email. OK?

**Changes from the names in the original project plan**

7. `POST /submissions/:id/complete` became `POST /submissions/:id/submit`, because it's also used to resubmit after
   revision.
8. `PATCH /submissions/:id/verify` now only verifies. Sending back for revision is a separate
   `PATCH /submissions/:id/request-revision`.
9. `GET /artifacts/:id/download` became `GET /artifacts/:id/files/:fileId/download`, because a submission can have
   several files. It is now `GET /artifacts/:id/files/:fileId/view` (view only).
10. Endpoints added that the checklist didn't list: `GET /auth/me`, `PATCH /submissions/:id`,
    `POST /submissions/:id/files`, `DELETE /submissions/:id/files/:fileId`,
    `GET /submissions/:id/files/:fileId/download`, `GET /submissions/:id/files/:fileId/view`.

**Schema and backend details**

11. **Check history.** `AuditLog.submissionId` is required, so a check of a code that doesn't exist can't be
    logged. This draft logs only checks of real codes (new action `CODE_CHECKED`). If the faculty dashboard must
    also show failed checks, we need a new table.
    **Resolved:** only checks of real codes are logged and shown in `GET /verification/history`; no new table.
12. **Password reset** needs a new table for reset tokens (the plan already says so). That's a schema change.
    **Resolved:** reset uses a 6-digit emailed code instead of a link, kept in the `EmailVerification` table
    (a verified account has no verification code left), so no new table was needed.
13. **File limits**: 10 files per submission, at least one `DOCUMENT`, the extension list above, and
    100 MB = 104,857,600 bytes. OK?
    **Changed (lecturer assistant's review):** exactly one `DOCUMENT`; a revision replaces it.
    **Changed (lecturer assistant's feedback, 2026-11-22):** the thesis PDF (`DOCUMENT`) is at most 30 MB; other
    files keep 100 MB.
14. **Login token** lasts 8 hours with no refresh. When it expires, the next request gets `401` and the frontend
    sends the user to log in again.
15. **Failed emails.** If the code email fails, `emailSent` is `false`. Is a "resend code" endpoint needed for the
    demo? It isn't in this draft.
16. **Week 15, everything in Docker.** Presigned URLs must use an address the *browser* can reach
    (`http://localhost:9000`), not the container name (`http://minio:9000`), because the address is part of the
    signature. That probably means a second setting such as `MINIO_PUBLIC_URL`.
    **Resolved (step 19):** links are signed for `MINIO_PUBLIC_URL`, which `docker-compose.yml` sets to
    `http://localhost:9000`. Since the view-only change, only upload links are presigned.

**Registration and profile**

17. **Duplicate emails.** `POST /auth/register` answers `409` for a verified email, which reveals that it has an
    account. Login and forgot-password avoid revealing this. OK for a campus-only system?
18. **Resending.** A new code at most every 60 seconds, because each one gives 5 more guesses. OK?
19. **Locking the profile.** "First submission" means the first time a submission leaves `DRAFT`, so a student with
    only a draft can still fix a typo. OK?
