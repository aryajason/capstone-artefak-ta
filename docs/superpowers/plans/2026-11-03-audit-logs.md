# The audit log list

Branch `feat/audit-logs`. Backend only, no migration.

- `GET /admin/audit-logs` (`ADMIN`): paged with the shared `readPage`, newest first. Filters: `submissionId` (an
  unknown id gives an empty list) and `action` (`STATUS_CHANGE`, `METADATA_EDIT`, `CODE_REVOKED`, `CODE_CHECKED`;
  anything else is `400`). Rows: `presenters/audit-log.js`; `details` is passed on as each action saved it.
- Postman collection: new step "Audit log of the submission" at the end of folder 4.
- Tests: `backend/test/audit-logs.test.js`.

## Postman guide

**`GET {{baseUrl}}/admin/audit-logs`**, Bearer `{{adminToken}}`

| Case | Change | Expect |
| --- | --- | --- |
| Wrong role | Bearer `{{facultyToken}}` | `403 FORBIDDEN` |
| Unknown action | `?action=DELETED` | `400 VALIDATION_ERROR` |
| One submission | `?submissionId=5d8e2b7c-3a19-4f6e-9b02-c74a1e6d8f53` (seeded) | `200`, 2 entries: Rizky sent it back with a note, Maya submitted it |
| One action | `?action=CODE_REVOKED` | `200`, Sari's revoke of `TA-9QZE-4HFM-7CPV` with the reason |
| Works | | `200`, newest first, with `actor`, `submission`, `page`, `pageSize`, `total` |
