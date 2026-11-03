# Step 12: admin review

Branch `feat/admin-review`. Backend only, no migration.

- `GET /admin/submissions`: the queue. Never shows drafts. Optional `status`, `q` (title, student name, NIM), `page`,
  `pageSize` (default 20, max 100). Answers `{ items, page, pageSize, total }`.
- `PATCH /submissions/:id/verify` (`ADMIN`, only `SUBMITTED`): state, cleared note, a `TA-XXXX-XXXX-XXXX` code
  (`services/confirmation-code.js`) and the audit entry in one transaction; then the code is emailed to the student.
  If the email fails, the answer has `emailSent: false` and the verification stays.
- `PATCH /submissions/:id/request-revision` (`ADMIN`, only `SUBMITTED`): a 10–2000 character note, saved in
  `revisionNote` and in the audit entry's `details`.
- `PATCH /submissions/:id`: metadata edit. The owner while `DRAFT` or `NEED_REVISION`; an `ADMIN` while `SUBMITTED`,
  `NEED_REVISION` or `VERIFIED`, which also writes a `METADATA_EDIT` audit entry with `{ field: { from, to } }`.
- `changeStatus` in `routes/submissions.js` saves a new state and its audit entry together; submit uses it too.
- Tests: `backend/test/admin-review.test.js`. The code email is faked in `test/helpers.js` (`sentConfirmations`).

## Postman guide

**Setup:** as in the uploads guide: Maya (`token`) and Rizky (`adminToken`), and a submission that Maya has
submitted (rows 1–4 of the uploads guide), so `{{submissionId}}` is `SUBMITTED`. Use Bearer `{{adminToken}}` unless a
row says otherwise. Emails: http://localhost:8025 (Mailpit).

**1. `GET {{baseUrl}}/admin/submissions`**

| Case | Change | Expect |
| --- | --- | --- |
| Wrong role | Bearer `{{token}}` | `403 FORBIDDEN` |
| Drafts can't be asked for | `?status=DRAFT` | `400 VALIDATION_ERROR` |
| Filters | `?status=SUBMITTED&q=maya&pageSize=5` | `200`, Maya's rows, `pageSize: 5` |
| Works | | `200`, `items` with `student`, plus `page`, `pageSize`, `total` |

**2. `PATCH {{baseUrl}}/submissions/{{submissionId}}`**, body `{"advisor":"Dr. Sri"}`

| Case | Change | Expect |
| --- | --- | --- |
| Student while in review | Bearer `{{token}}` | `409 INVALID_STATE` |
| Nothing to change | Body `{}` | `400 VALIDATION_ERROR` |
| Works | | `200`, new `advisor`, same `status` |

**3. `PATCH {{baseUrl}}/submissions/{{submissionId}}/request-revision`**, body
`{"revisionNote":"Please add the signed approval page."}`

| Case | Change | Expect |
| --- | --- | --- |
| Note too short | `"revisionNote":"short"` | `400 VALIDATION_ERROR` |
| Works | | `200`, `status: NEED_REVISION`, the note in `revisionNote` |
| Student fixes it | Bearer `{{token}}`, `PATCH /submissions/{{submissionId}}` with `{"keywords":["maps"]}` | `200` |

Then, as Maya, `POST /submissions/{{submissionId}}/submit` again so it's back to `SUBMITTED`.

**4. `PATCH {{baseUrl}}/submissions/{{submissionId}}/verify`**, no body

| Case | Change | Expect |
| --- | --- | --- |
| Wrong role | Bearer `{{token}}` | `403 FORBIDDEN` |
| Works | | `200`, `submission.status: VERIFIED`, `confirmationCode.code` like `TA-KMHA-P5TY-U9P5`, `emailSent: true` |
| Twice | Send again | `409 INVALID_STATE` |
| Email | Open Mailpit | "Your thesis artifacts are verified" to Maya, with the same code |
