# Artefak TA: Build Plan (Weeks 9–16)

Exported from the group's shared plan doc on 30 Oct 2026. The shared doc is the master copy; update this file when the plan changes.

## Where we stand after week 8

We have a complete set of screens, but none of them talk to a backend yet, and the same things have different names in different places.

**Frontend reference (reference/frontend-old, from PROJECTSKJ_SOFAR)**

- Built with Next.js (App Router), Tailwind v4 and lucide-react icons. 14 pages: login; student dashboard, submissions, upload, repository (each with a detail page); admin dashboard, submissions, submission detail, audit logs; a public verify page.
- Every piece of data is a hard-coded array (Maya Chen, ART-2026-0841). Login checks two fixed accounts and sets a `userRole` cookie. Verify accepts one fixed code. The upload form and the Approve/Reject buttons do nothing.
- The sidebar markup is copy-pasted between the admin and student layouts.

**Missing compared with the lecturer's minimum flow**

- No Admin Fakultas role. The verify page is public, and nobody can revoke a code.
- No "Need Revision" path for the admin to send work back.
- No search or download page for public visitors.
- No Forgot Password.

**Names that disagree**

The sources are the lecturer's slides and our code. The UTS answer was written for the open-book exam and is context only. The backend already uses the lecturer's states. The gaps are on the pages (no Need Revision or Revoked, and a "Rejected" state that doesn't exist) and in access policy, which the backend doesn't store at all.

| Item | Lecturer slides | Old frontend | Old backend (ta-backend) |
| --- | --- | --- | --- |
| Submission states | Draft, Submitted, Need Revision, Verified, Revoked | In Review, Approved, Rejected | DRAFT, SUBMITTED, NEED_REVISION, VERIFIED, REVOKED |
| Access policy | private, internal, public, approved-only | Open, Department, Restricted | Not stored |
| Roles | Mahasiswa, Admin, Admin Fakultas, other users | admin, student | STUDENT, ADMIN, FACULTY_ADMIN, VISITOR |
| Max upload size | Not set | 2 GB | Not checked |
| Frontend stack | Free choice | Next.js + Tailwind | Not relevant |

The old "Restricted: requires approval from the author" option implies an access-request feature nobody planned. It is dropped unless the group adds it to scope on purpose.

## Decisions (lock in week 9)

| Decision | Choice | Why |
| --- | --- | --- |
| Frontend stack | React + Vite + TypeScript + Tailwind + React Router. Reuse the old pages' JSX and Tailwind classes. | With a separate Express backend, Next.js's server features go unused. |
| Database and ORM | PostgreSQL + Prisma 5 with the new schema below. Don't upgrade Prisma mid-semester. | Relational data, tracked migrations, Prisma Studio to view data without SQL. |
| Submission states | `DRAFT`, `SUBMITTED`, `NEED_REVISION`, `VERIFIED`, `REVOKED`. The UI may show `SUBMITTED` as "In Review". | The lecturer's list; the old backend already uses it. |
| Access policy | `PUBLIC` (anyone), `INTERNAL` (any logged-in UGM user), `PRIVATE` (owner and admins). Only `VERIFIED` artifacts can be downloaded, whatever the policy. | Covers the lecturer's four options; "approved-only" is a rule for every artifact. |
| Roles | `STUDENT`, `ADMIN`, `FACULTY_ADMIN`. Visitors don't log in. | Admin Fakultas is in the core flow. |
| Max upload size | 100 MB per file, checked by the backend and shown in the UI. | Safe for MinIO in Docker on student laptops. |
| Login token | Backend checks the password (bcrypt) and returns a JWT; frontend sends `Authorization: Bearer <token>`. | Simplest pattern for Vite and Express on different ports. |
| API contract | `docs/api.md`: every endpoint, who may call it, sample request and response. Davi writes it, Arya reviews it. | Frontend and backend are built by different people. |

## Backend review (reference/backend-old, from ta-backend)

Keep the tools; rebuild the core.

**Keep:** Express 5, PostgreSQL + Prisma 5, `minio.service.js` (presigned URLs via the AWS SDK), `email.service.js` (Nodemailer to Mailpit), the Docker Compose services, and the status list.

**Fix**

| Problem in ta-backend | Why it matters | Fix |
| --- | --- | --- |
| `authorizeRoles` treats every request as ADMIN; no login, no password field | No real access control | `passwordHash` on User, `POST /auth/login` with bcrypt + JWT, middleware that reads the token |
| Confirmation code emailed to `req.user.email` (the admin) | The student never receives the code | Send to the submission's student email |
| No access policy field and no download route | "Download only what's allowed" is missing | `accessPolicy` column; download route checks VERIFIED + policy before making the presigned URL |
| No revoke; code has only `isValid` | Admin Fakultas can't revoke | Code status `ACTIVE`/`REVOKED` + revoke endpoint for FACULTY_ADMIN |
| Storage key is the filename the browser sends | Two students uploading `skripsi.pdf` overwrite each other | Server-generated key: `submissions/<id>/<uuid>-<name>` |
| No type or size check; presigned URL lasts 1 hour | Any file of any size can be uploaded | Check type and size before presigning; after upload check the real size in MinIO and delete if over 100 MB; URL valid 10 minutes |
| Verify accepts any status jump, crashes on an unknown id, 3 separate writes | Broken states, half-saved approvals | Allowed-transition list, 404 for unknown ids, one `prisma.$transaction` |
| No CORS | Browser blocks the frontend from calling the API | Add the `cors` package |
| No checksum computed | The integrity check in the design has nothing behind it | After upload, backend reads the file from MinIO and stores its SHA-256 |
| Tech extraction crashes when abstract is empty | Upload fails for some students | Freeze recommendations, analytics, tech extraction (P3) until after week 12 |
| `prisma skills sync` and `.agents`, `.cursor`, `.devin` folders | Clutter | Don't bring them over |
| MinIO image tag `latest` | Laptops may run different versions | Pin a specific version tag |

**Schema**

```prisma
enum Role             { STUDENT ADMIN FACULTY_ADMIN }
enum SubmissionStatus { DRAFT SUBMITTED NEED_REVISION VERIFIED REVOKED }
enum AccessPolicy     { PUBLIC INTERNAL PRIVATE }
enum FileKind         { DOCUMENT DATASET SOURCE_CODE OTHER }
enum CodeStatus       { ACTIVE REVOKED }

model User {
  id            String       @id @default(uuid())
  email         String       @unique
  passwordHash  String?      // empty until the email is verified
  name          String?      // empty until the student fills in the profile
  role          Role         @default(STUDENT)
  studentNumber String?      // NIM, students only
  programme     String?
  emailVerifiedAt   DateTime? // null = can't log in yet
  emailVerification EmailVerification?
  submissions   Submission[]
  auditLogs     AuditLog[]
  createdAt     DateTime     @default(now())
}

model EmailVerification {
  id            String    @id @default(uuid())
  userId        String    @unique // one active code per user; a resend replaces it
  user          User      @relation(fields: [userId], references: [id], onDelete: Cascade)
  codeHash      String    // bcrypt, never the plain code
  expiresAt     DateTime
  wrongAttempts Int       @default(0)
  lastSentAt    DateTime? // null = the last send failed, so a resend is allowed at once
  createdAt     DateTime  @default(now())
}

model Submission {
  id           String            @id @default(uuid())
  title        String
  abstract     String?
  keywords     String[]
  year         Int
  advisor      String
  status       SubmissionStatus  @default(DRAFT)
  accessPolicy AccessPolicy      @default(INTERNAL)
  revisionNote String?           // why the admin sent it back
  studentId    String
  student      User              @relation(fields: [studentId], references: [id])
  files        ArtifactFile[]
  auditLogs    AuditLog[]
  code         ConfirmationCode?
  createdAt    DateTime          @default(now())
  updatedAt    DateTime          @updatedAt
}

model ArtifactFile {
  id           String     @id @default(uuid())
  submissionId String
  submission   Submission @relation(fields: [submissionId], references: [id])
  kind         FileKind
  fileName     String     // original name, for display
  storageKey   String     @unique // generated by the server
  mimeType     String
  sizeBytes    Int
  checksum     String?    // SHA-256, filled in after upload
  uploadedAt   DateTime   @default(now())
}

model AuditLog {
  id           String            @id @default(uuid())
  submissionId String
  submission   Submission        @relation(fields: [submissionId], references: [id])
  actorId      String
  actor        User              @relation(fields: [actorId], references: [id])
  action       String            // STATUS_CHANGE, METADATA_EDIT, CODE_REVOKED
  oldStatus    SubmissionStatus?
  newStatus    SubmissionStatus?
  details      Json?
  createdAt    DateTime          @default(now())
}

model ConfirmationCode {
  id           String     @id @default(uuid())
  code         String     @unique   // crypto random, 10+ characters
  submissionId String     @unique
  submission   Submission @relation(fields: [submissionId], references: [id])
  status       CodeStatus @default(ACTIVE)
  revokedAt    DateTime?
  revokedById  String?
  createdAt    DateTime   @default(now())
}
```

Forgot Password (P2) will need one more small table for reset tokens; add it when we reach that feature.

## Roadmap (weeks 9–16)

The deadline that can't slip is the end of week 12: the demo flow (upload, verify, email code, check code) must work end to end. If it doesn't, cut P2 features, not testing. Shift the weeks if the demo date differs.

| Phase | Weeks | Goal | Davi | Arya | Devina | Aurora | Gate at the end |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 Foundation | 9 | Everyone runs the same setup | New schema, real login (JWT), CORS; write api.md | Vite skeleton, role layouts, shared components, mock API | Export Figma frames as PNGs; design the 4 missing pages | Lock decisions in CLAUDE.md; one GitHub issue per page | API contract agreed |
| 2 Core flow | 10–12 | Demo flow works end to end | Test every endpoint in Postman incl. 401/403; seed demo data | All P1 pages on mock data, then real API page by page | Build pages with Arya using the shared components | Write and run acceptance tests weekly; keep issues current | Demo flow works end to end |
| 3 Full scope | 13–14 | All P1 + P2 finished | Download policy checks, revoke, audit log, reset email | Resubmit, revoke, audit log, forgot password, search pages | Usability test with 2–3 classmates; fix top issues | Re-run all tests; freeze features at end of week 14 | Feature freeze |
| 4 Ship and demo | 15–16 | Anyone can run it and demo it | Whole stack in one docker compose; fix bugs | Phone widths, error states, bug fixes | Final pass against Figma; demo slides | README, demo script, fresh-laptop test, two rehearsals | Final demo |

## How to build each feature with Claude Code

One feature per branch, per Claude session, per pull request.

1. Open a GitHub issue for the feature.
2. Start a fresh Claude Code session and create a branch, e.g. `feat/upload-page`.
3. Ask for a plan first, not code. Example: "Read CLAUDE.md, docs/api.md and docs/design/student-upload.png. Plan how to build the Upload page. List the files you'll create or change. Don't write code yet."
4. Read the plan and question it.
5. Build in small steps; after each, run the app and compare with the Figma PNG.
6. Ask Claude to explain the code until you could explain it yourself.
7. Commit, push, open a PR, run `/review` or get a teammate review, merge.
8. Update `docs/progress.md` with what's done and what's next.

**Frontend build order**

1. Skeleton: Vite, Tailwind, React Router, one layout per role, shared components from the design (Sidebar, Card, StatusBadge, Table).
2. API layer in `src/api/` returning mock data shaped exactly like `docs/api.md`.
3. Swap mocks for real calls one page at a time.

## Frontend pages checklist

Endpoint names are suggestions; `docs/api.md` is final.

| Page | Role | Route | Main API calls | Priority | Old design? |
| --- | --- | --- | --- | --- | --- |
| Login | All | `/login` | `POST /auth/login` | P1 | Yes |
| Student dashboard | Student | `/dashboard` | `GET /submissions/me` | P1 | Yes |
| Upload artifact | Student | `/upload` | `POST /submissions`, PUT to presigned URL, `POST /submissions/:id/complete` | P1 | Yes |
| My submissions | Student | `/submissions` | `GET /submissions/me` | P1 | Yes |
| Submission detail (resubmit if Need Revision) | Student | `/submissions/:id` | `GET /submissions/:id` | P1 | Yes, no resubmit |
| Admin dashboard | Admin | `/admin` | `GET /admin/stats` | P1 | Yes |
| Submission queue (filter by state) | Admin | `/admin/submissions` | `GET /admin/submissions?status=` | P1 | Yes |
| Review submission: Verify, Need Revision + note, edit metadata | Admin | `/admin/submissions/:id` | `PATCH /submissions/:id/verify` | P1 | Yes, buttons only |
| Check confirmation code | Faculty admin | `/faculty/verify` | `POST /verification/check` | P1 | Yes, as public page |
| Revoke a code | Faculty admin | on the check page | `PATCH /verification/:code/revoke` | P1 | No |
| Public repository search | Visitor | `/repository` | `GET /artifacts?q=` | P1 | Yes |
| Artifact detail + download | Visitor | `/repository/:id` | `GET /artifacts/:id`, `GET /artifacts/:id/download` | P1 | Yes |
| 401 / 403 / 404 pages | All | `*` | none | P1 | No |
| Audit log | Admin | `/admin/audit-logs` | `GET /admin/audit-logs` | P2 | Yes |
| Forgot / reset password | All | `/forgot-password` | `POST /auth/forgot`, `POST /auth/reset` | P2 | No |
| Faculty dashboard (recent checks) | Faculty admin | `/faculty` | `GET /verification/history` | P2 | No |

A page is done when it has loading, empty and error states, works at phone width, and shows a 403 page (not a blank screen) when the wrong role opens it.
