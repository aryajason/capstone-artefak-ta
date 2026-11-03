# Step 13: Admin Fakultas checks and revokes a code

Branch `feat/code-check`. Backend only, no migration. `routes/verification.js` at `/verification`, `FACULTY_ADMIN` only.

- `POST /verification/check`: ignores case, spaces and dashes. Answers `{ result, code, submission }` (`VALID` or
  `REVOKED`); no email or download links. Every check of a real code writes a `CODE_CHECKED` audit entry.
  Empty code `400`, unknown or malformed code `404 CODE_NOT_FOUND`.
- `PATCH /verification/:code/revoke`: a 10–500 character reason. Code, submission (`REVOKED`) and a `CODE_REVOKED`
  audit entry `{ code, reason }` in one transaction. Already revoked `409 CODE_ALREADY_REVOKED`.
- The code table has no reason column, so `revokeReason` is read from the `CODE_REVOKED` audit entry.
- Not included: `GET /verification/history` (P2).
- Tests: `backend/test/verification.test.js`.

## Postman guide

**Setup:** finish the admin review guide up to verify, and save the code from its answer as `{{code}}` (Post-response
script: `pm.environment.set("code", pm.response.json().submission.confirmationCode.code);`). Log in as Sari
(`sari@ugm.ac.id` / `sari-password-123`) and save her token as `facultyToken`. Use Bearer `{{facultyToken}}` unless a
row says otherwise.

**1. `POST {{baseUrl}}/verification/check`**, body `{"code":"{{code}}"}`

| Case | Change | Expect |
| --- | --- | --- |
| Wrong role | Bearer `{{adminToken}}` | `403 FORBIDDEN` |
| Empty | `{"code":""}` | `400 VALIDATION_ERROR` |
| Unknown | `{"code":"TA-ZZZZ-ZZZZ-ZZZZ"}` | `404 CODE_NOT_FOUND` |
| Messy spelling | The code in lower case without dashes | `200`, `result: VALID`, the code with dashes |
| Works | | `200`, `result: VALID`, the submission, its student and files |

**2. `PATCH {{baseUrl}}/verification/{{code}}/revoke`**, body
`{"reason":"Plagiarism confirmed by the faculty committee."}`

| Case | Change | Expect |
| --- | --- | --- |
| Short reason | `{"reason":"short"}` | `400 VALIDATION_ERROR` |
| Works | | `200`, `result: REVOKED`, `revokedBy` is Sari, the reason, `submission.status: REVOKED` |
| Twice | Send again | `409 CODE_ALREADY_REVOKED` |
| Check again | Row 1 "Works" | `200`, `result: REVOKED`, with Sari and the reason |

Revoking is final. To test again, verify a new submission.
