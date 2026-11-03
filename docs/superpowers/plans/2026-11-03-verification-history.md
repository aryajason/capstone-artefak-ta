# Verification history

Branch `feat/verification-history`. Backend only, no migration.

- `GET /verification/history` (`FACULTY_ADMIN`): the caller's own `CODE_CHECKED` and `CODE_REVOKED` audit entries,
  newest first, with `?page=` and `?pageSize=` (the shared `readPage` helper).
- Each item: `id`, `action`, `code` (from the entry's `details.code`), `result` (a check keeps the `VALID` or
  `REVOKED` it saw; a revoke is always `REVOKED`), `submission { id, title, studentName }`, `createdAt`.
- Only checks of real codes are logged, so a wrong code never appears (open question 11 resolved).
- The demo seed adds 3 checks by Sari (Maya's and Fajar's verified theses, and Dimas's revoked one, checked the day
  before it was revoked). A check doesn't change the submission's `updatedAt`.
- Tests: `backend/test/verification-history.test.js`, plus a check in `backend/test/seed.test.js`.
- Postman collection: "Check history" at the end of folder 5.

## Postman guide

**Setup:** the backend running (`docker compose up --build`), logged in as Sari (folder 1 saves `facultyToken`).

**`GET {{baseUrl}}/verification/history`**, token `{{facultyToken}}`

| Case | Change | Expect |
| --- | --- | --- |
| Works | | `200`; Sari's seeded entries, newest first: Maya's and Fajar's checks, then Dimas's revoke and its check |
| After a check | Run "Check the code" in folder 5 first | `200`; that check is now the first item |
| Pages | `?page=2&pageSize=2` | `200`; the 3rd and 4th items, same `total` |
| Bad page size | `?pageSize=0` | `400 VALIDATION_ERROR`, `details.pageSize` |
| Another role | Token `{{adminToken}}` or `{{mayaToken}}` | `403 FORBIDDEN` |
| No token | Auth: No Auth | `401 UNAUTHENTICATED` |
