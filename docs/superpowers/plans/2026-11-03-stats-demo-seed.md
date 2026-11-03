# Admin stats and demo data

Branch `feat/stats-demo-seed`. Backend only, no migration.

- `GET /admin/stats` (`ADMIN`): `{ total, byStatus }`, one `groupBy` query; empty states are `0`.
- `npx prisma db seed` now also adds demo data from `prisma/demo-data.js`: 4 demo students and 11 submissions in
  every state, with real files in MinIO (`prisma/demo-files/`), confirmation codes and audit history. Maya's two are
  the `docs/api.md` examples, with the same ids.
- The demo submissions have fixed ids: each run deletes and recreates them. Other submissions are never touched.
- The seed needs MinIO (`docker compose up -d`).
- Tests: `backend/test/admin-stats.test.js`, `backend/test/seed.test.js`.

## Demo logins

| Who | Email | Password | What they have |
| --- | --- | --- | --- |
| Maya Chen (student) | `maya@mail.ugm.ac.id` | `maya-password-123` | Verified "Tangible Interfaces…", "Accessible Wayfinding…" sent back for revision |
| Rizky Pratama (admin) | `rizky@ugm.ac.id` | `rizky-password-123` | Queue with 2 in review: Nadia's and Fajar's |
| Sari Wulandari (faculty admin) | `sari@ugm.ac.id` | `sari-password-123` | Revoked "Automated Essay Scoring…" |
| Dimas Saputra (student) | `dimas@mail.ugm.ac.id` | `demo-password-123` | A draft, one sent back for revision, one revoked |
| Nadia Putri (student) | `nadia@mail.ugm.ac.id` | `demo-password-123` | One in review, one verified `PRIVATE` |
| Fajar Nugroho (student) | `fajar@mail.ugm.ac.id` | `demo-password-123` | One in review, one verified `PUBLIC` |
| Laras Wibowo (student) | `laras@mail.ugm.ac.id` | `demo-password-123` | A draft, one verified `INTERNAL` |

Codes to try at the faculty check:

| Code | Result | Thesis |
| --- | --- | --- |
| `TA-8F3K-Q7XM-2PHD` | `VALID` | Maya, Tangible Interfaces (`PUBLIC`) |
| `TA-5DGS-8TBN-2WKR` | `VALID` | Fajar, Drone Photogrammetry (`PUBLIC`) |
| `TA-4JRW-9KCZ-T6NB` | `VALID` | Laras, Javanese Script app (`INTERNAL`, visitors must log in to download) |
| `TA-7HPQ-3MVA-X5EY` | `VALID` | Nadia, BLE Indoor Positioning (`PRIVATE`, hidden from the repository) |
| `TA-9QZE-4HFM-7CPV` | `REVOKED` | Dimas, Automated Essay Scoring, with Sari's reason |

Revoking a code during the demo is final. Run `npx prisma db seed` again to get the demo back.

## Postman guide

**`GET {{baseUrl}}/admin/stats`**

| Case | Change | Expect |
| --- | --- | --- |
| No token | No Auth | `401 UNAUTHENTICATED` |
| Wrong role | Bearer `{{token}}` | `403 FORBIDDEN` |
| Works | Bearer `{{adminToken}}` | `200`, `total` and all five states; right after a fresh seed: 2, 2, 2, 4, 1 (plus your own submissions) |
