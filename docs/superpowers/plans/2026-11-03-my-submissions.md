# Step 11: my submissions list and detail

Branch `feat/my-submissions`. Backend only, no migration.

- `GET /submissions/me`: the student's own submissions, newest first, as `{ items }` (no pages). Optional
  `?status=` (one of the 5 states, else `400 VALIDATION_ERROR`) and `?q=` (title, any case). Each row has `fileCount`.
- `GET /submissions/:id`: the full Submission for the owner or an `ADMIN`. Another student or a `FACULTY_ADMIN`
  gets `403`, an unknown id `404`.
- `loadOwnSubmission` is split into `loadSubmission` (404) and `requireOwner` (403), so the detail route can skip
  the owner check for admins.
- Tests: `backend/test/my-submissions.test.js`.

## Postman guide

**Setup:** `docker compose up -d`, then in `backend/`: `npx prisma db seed`, `npm run dev`. Log in as Maya (`token`),
Rizky (`adminToken`) and Sari (`facultyToken`), as in the auth guide. Create a submission with row 1 of the uploads
guide, so `{{submissionId}}` is set. Use Bearer `{{token}}` unless a row says otherwise.

**1. `GET {{baseUrl}}/submissions/me`**

| Case | Change | Expect |
| --- | --- | --- |
| No token | No Auth | `401 UNAUTHENTICATED` |
| Wrong role | Bearer `{{adminToken}}` | `403 FORBIDDEN` |
| Unknown status | `?status=DONE` | `400 VALIDATION_ERROR`, `details.status` |
| Filters | `?status=DRAFT&q=thesis` | `200`, only matching rows |
| Works | | `200`, `items` with `fileCount`, newest first |

**2. `GET {{baseUrl}}/submissions/{{submissionId}}`**

| Case | Change | Expect |
| --- | --- | --- |
| Wrong role | Bearer `{{facultyToken}}` | `403 FORBIDDEN` |
| Unknown id | `/submissions/nope` | `404 NOT_FOUND` |
| Admin | Bearer `{{adminToken}}` | `200`, the full Submission |
| Works | | `200`, with `student`, `files` and `confirmationCode: null` |

The seed has only one student, so "another student's submission → `403`" is covered by the tests only.
