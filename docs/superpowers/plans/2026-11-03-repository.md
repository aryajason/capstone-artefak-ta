# Step 14: the public repository and downloads

Branch `feat/repository`. Backend only, no migration.

- `routes/artifacts.js` at `/artifacts` uses `optionalAuth`: no token is a visitor, a token that is sent must be valid
  (else `401`). Only `VERIFIED`; `PRIVATE` only for the owner and `ADMIN` (`visibleTo`). Hidden or unverified is `404`.
- `GET /artifacts`: `q` (title, abstract, advisor, student name, any case; keywords only whole, as typed or lower
  case), `year`, `sort=newest|title`, pages.
- `GET /artifacts/:id`: one Artifact, `canDownload: false` with `LOGIN_REQUIRED` for a visitor on `INTERNAL`.
- `GET /artifacts/:id/files/:fileId/download`: a 10-minute link that saves the file under its name. `INTERNAL` with no
  token is `401`.
- `GET /submissions/:id/files/:fileId/download`: the owner or an `ADMIN`, in any state.
- The page checks are shared by the admin queue and the repository (`readPage`).
- Tests: `backend/test/artifacts.test.js` (they open the download links in the test MinIO bucket).

## Postman guide

**Setup:** finish the admin review guide up to verify, with `"accessPolicy":"INTERNAL"` when creating the
submission. Save `{{submissionId}}` and `{{fileId}}` from those rows. Tokens: `token` (Maya), `adminToken` (Rizky),
`facultyToken` (Sari). No Auth unless a row says otherwise.

**1. `GET {{baseUrl}}/artifacts`**

| Case | Change | Expect |
| --- | --- | --- |
| Bad token | Bearer `nope` | `401 UNAUTHENTICATED` |
| Bad year | `?year=abc` | `400 VALIDATION_ERROR` |
| Search | `?q=thesis&sort=title` | `200`, the artifact, `canDownload: false`, `downloadBlockedReason: LOGIN_REQUIRED` |
| Logged in | Bearer `{{facultyToken}}` | `200`, `canDownload: true` |

**2. `GET {{baseUrl}}/artifacts/{{submissionId}}/files/{{fileId}}/download`**

| Case | Change | Expect |
| --- | --- | --- |
| Visitor on INTERNAL | | `401 UNAUTHENTICATED` |
| Logged in | Bearer `{{facultyToken}}` | `200`, `url`, `fileName`, `expiresAt`; opening `url` in a browser saves `thesis.pdf` |

**3. Make it PRIVATE:** Bearer `{{adminToken}}`, `PATCH {{baseUrl}}/submissions/{{submissionId}}` with
`{"accessPolicy":"PRIVATE"}`. Then `GET {{baseUrl}}/artifacts/{{submissionId}}`:

| Case | Change | Expect |
| --- | --- | --- |
| Visitor | | `404 NOT_FOUND` |
| Someone else | Bearer `{{facultyToken}}` | `404 NOT_FOUND` |
| Owner | Bearer `{{token}}` | `200`, `canDownload: true` |

**4. `GET {{baseUrl}}/submissions/{{submissionId}}/files/{{fileId}}/download`** (any state, also before verify)

| Case | Change | Expect |
| --- | --- | --- |
| No token | | `401 UNAUTHENTICATED` |
| Wrong role | Bearer `{{facultyToken}}` | `403 FORBIDDEN` |
| Works | Bearer `{{token}}` or `{{adminToken}}` | `200`, a link to the file |
