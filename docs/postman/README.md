# Postman collection

`artefak-ta.postman_collection.json` berisi request utama dari `docs/api.md`, dalam urutan demo. Collection ini
menunjukkan bahwa alur utama jalan. Error case yang bisa dicoba manual ada di bagian
[Error case yang bisa dicoba manual](#error-case-yang-bisa-dicoba-manual).

## Sebelum menjalankan

1. `docker compose up -d`
2. Di `backend/`: `npx prisma db seed`, lalu `npm run dev`

## Import dan jalankan

1. Di Postman: **Import** → **File** → pilih `artefak-ta.postman_collection.json`.
2. Klik kanan collection → **Run collection** → **Run Artefak TA**. Semua request harus lolos.

Kamu juga bisa mengirim request satu per satu, dari atas ke bawah. Setiap login menyimpan token-nya, dan setiap
request yang membuat sesuatu menyimpan id-nya, di tab **Variables** milik collection. Tidak perlu environment.

Dari command line: `npx newman run docs/postman/artefak-ta.postman_collection.json`

## Isinya

| Folder | Sebagai | Apa |
| --- | --- | --- |
| 1. Log in | Maya, Rizky, Sari, Dimas | Menyimpan `mayaToken`, `adminToken`, `facultyToken`, `demoToken` |
| 2. Register and verify | Mahasiswa baru | Daftar `student<time>@mail.ugm.ac.id`, membaca kode dari API Mailpit, verifikasi, login, mengisi profil |
| 3. Upload flow | Mahasiswa baru itu | Daftar dosen pembimbing (cek ada 2 nama), draft dengan pembimbing dari daftar itu, batas ukuran (PDF 31 MB ditolak, dataset 31 MB dapat link lalu dihapus lagi), upload link, PUT PDF asli yang kecil langsung ke MinIO (cek file disimpan terenkripsi, `AES256`), submit |
| 4. Admin review | Rizky, lalu mahasiswa itu | Statistik, antrean (yang paling lama di atas, cek urutan menurut `submittedAt`), buka submission, lihat PDF (cek ada watermark: ukurannya beda dari file yang disimpan), kembalikan untuk revisi, ubah judul, upload PDF baru dan ganti PDF lama, submit lagi dengan catatan perubahan, verifikasi (menyimpan `code`), audit log (cek `FILE_REPLACED` dan catatannya) |
| 5. Faculty | Sari | Cek kode baru, me-revoke kode itu, lalu melihat keduanya di riwayat pengecekannya |
| 6. Repository (logged in) | Dimas, Sari | Pencarian (`401` tanpa token), skripsi `PUBLIC` milik Maya dan PDF-nya sebagai Dimas, skripsi `INTERNAL` milik Laras sebagai Sari (melihatnya tanpa token hasilnya `401`). Setiap cek PDF mencari `application/pdf`, `inline` dan `no-store` (setiap PDF yang dilihat adalah salinan dengan watermark) |

Setiap run meninggalkan satu mahasiswa baru dengan satu submission yang sudah di-revoke di database. Data ini tidak
mengganggu data demo. Untuk menghapusnya, hapus lewat `npx prisma studio`.

`baseUrl` (`http://localhost:3000`) dan `mailpitUrl` (`http://localhost:8025`) adalah variable collection, kalau
nanti port-nya berubah.

## Akun demo

Dibuat oleh `npx prisma db seed` (juga dijalankan oleh `docker compose up`). Hanya untuk development lokal.

| Siapa | Email | Password | Yang dimiliki |
| --- | --- | --- | --- |
| Maya Chen (mahasiswa) | `maya@mail.ugm.ac.id` | `maya-password-123` | "Tangible Interfaces…" terverifikasi, "Accessible Wayfinding…" dikembalikan untuk revisi |
| Rizky Pratama (admin) | `rizky@ugm.ac.id` | `rizky-password-123` | Antrean dengan 2 yang sedang direview: milik Nadia dan Fajar |
| Sari Wulandari (admin fakultas) | `sari@ugm.ac.id` | `sari-password-123` | "Automated Essay Scoring…" yang sudah di-revoke, dan beberapa pengecekan di riwayatnya |
| Dimas Saputra (mahasiswa) | `dimas@mail.ugm.ac.id` | `demo-password-123` | Satu draft, satu dikembalikan untuk revisi, satu di-revoke |
| Nadia Putri (mahasiswa) | `nadia@mail.ugm.ac.id` | `demo-password-123` | Satu sedang direview, satu terverifikasi `PRIVATE` |
| Fajar Nugroho (mahasiswa) | `fajar@mail.ugm.ac.id` | `demo-password-123` | Satu sedang direview, satu terverifikasi `PUBLIC` |
| Laras Wibowo (mahasiswa) | `laras@mail.ugm.ac.id` | `demo-password-123` | Satu draft, satu terverifikasi `INTERNAL` |

Kode untuk dicoba di cek fakultas:

| Kode | Hasil | Skripsi |
| --- | --- | --- |
| `TA-8F3K-Q7XM-2PHD` | `VALID` | Maya, Tangible Interfaces (`PUBLIC`) |
| `TA-5DGS-8TBN-2WKR` | `VALID` | Fajar, Drone Photogrammetry (`PUBLIC`) |
| `TA-4JRW-9KCZ-T6NB` | `VALID` | Laras, aplikasi Aksara Jawa (`INTERNAL`) |
| `TA-7HPQ-3MVA-X5EY` | `VALID` | Nadia, BLE Indoor Positioning (`PRIVATE`, tidak tampil di repository) |
| `TA-9QZE-4HFM-7CPV` | `REVOKED` | Dimas, Automated Essay Scoring, dengan alasan dari Sari |

Me-revoke kode tidak bisa dibatalkan. Jalankan `npx prisma db seed` lagi (atau restart container backend) untuk
mengembalikan data demo.

## Error case yang bisa dicoba manual

Jalankan collection sekali dulu, supaya token dan id di bawah tersimpan di tab **Variables**. Email masuk ke
http://localhost:8025 (Mailpit). Resend harus berjarak 60 detik. Untuk melewati waktu tunggu, atau untuk membuat kode
kedaluwarsa, ubah `lastSentAt` atau `expiresAt` di `npx prisma studio`.

**Auth**

| Request | Yang diubah | Hasil |
| --- | --- | --- |
| `POST /auth/register` | `{"email":"budi@gmail.com"}` | `400 VALIDATION_ERROR` dengan `email` |
| `POST /auth/register` | Email baru yang sama dua kali bersamaan | `429 RESEND_TOO_SOON`, `retryAfterSeconds` |
| `POST /auth/register` | Email yang sudah terverifikasi (juga dengan huruf besar) | `409 EMAIL_ALREADY_REGISTERED` |
| `POST /auth/register` | Email baru dengan `"role":"ADMIN"` | `201`; Prisma Studio menunjukkan `STUDENT` |
| `POST /auth/login` | Email terdaftar yang belum diverifikasi | `401 INVALID_CREDENTIALS` |
| `POST /auth/login` | `{"email":"nobody@mail.ugm.ac.id","password":"whatever-1"}` | `401`, pesannya sama dengan password salah |
| `POST /auth/login` | `{}` | `400 VALIDATION_ERROR` |
| `POST /auth/verify-email` | `"code":"12"` | `400 VALIDATION_ERROR`, tidak memakai percobaan |
| `POST /auth/verify-email` | Kode 6 digit yang salah | `400 INVALID_VERIFICATION_CODE`, `attemptsLeft: 4` |
| `POST /auth/verify-email` | Kode salah 5 kali, lalu sekali lagi | Ke-5: `attemptsLeft: 0`; ke-6: `429 TOO_MANY_ATTEMPTS` |
| `POST /auth/verify-email` | `expiresAt` diubah ke masa lalu di Studio | `400 VERIFICATION_CODE_EXPIRED` |
| `POST /auth/resend-code` | Email yang sudah terverifikasi atau tidak dikenal | `202`, tidak ada email di Mailpit |
| `GET /auth/me` | Tanpa Auth, atau token dengan satu karakter diubah | `401 UNAUTHENTICATED` |
| `PUT /auth/me/profile` | Bearer `{{adminToken}}` | `403 FORBIDDEN` |
| `PUT /auth/me/profile` | `"studentNumber":"22498765"` | `400 VALIDATION_ERROR` dengan `studentNumber` |
| `PUT /auth/me/profile` | Sebagai mahasiswa yang submission-nya sudah keluar dari `DRAFT` | `409 PROFILE_LOCKED` |
| `PATCH /admin/users/:id/profile` | Bearer `{{mayaToken}}` | `403 FORBIDDEN` |
| `PATCH /admin/users/:id/profile` | Id yang tidak dikenal | `404 NOT_FOUND` |
| `POST /auth/forgot` | `{"email":"nobody@mail.ugm.ac.id"}` | `202`, pesannya sama, tidak ada email di Mailpit |
| `POST /auth/reset` | `"code":"000000"` | `400 INVALID_VERIFICATION_CODE`, `attemptsLeft: 4` |
| `POST /auth/reset` | `"newPassword":"short"` | `400 VALIDATION_ERROR`, `details.newPassword` |
| `POST /auth/reset` | Kode yang benar untuk kedua kalinya | `400 INVALID_VERIFICATION_CODE` |

Setelah reset, `npx prisma db seed` mengembalikan password mahasiswa demo ke `demo-password-123`.

**Submission dan upload** (sebagai mahasiswa, kecuali barisnya bilang lain)

| Request | Yang diubah | Hasil |
| --- | --- | --- |
| `POST /submissions` | Tanpa Auth | `401 UNAUTHENTICATED` |
| `POST /submissions` | Bearer `{{adminToken}}` | `403 FORBIDDEN` |
| `POST /submissions` | `{"title":"x"}` | `400 VALIDATION_ERROR` |
| `POST /submissions` | `"advisor":"Dr. Budi"` (tidak ada di `GET /advisors`) | `400 INVALID_ADVISOR` |
| `GET /advisors` | Tanpa Auth | `401 UNAUTHENTICATED` |
| `POST /submissions/:id/files` | `"fileName":"virus.exe"` | `400 UNSUPPORTED_FILE_TYPE` |
| `POST /submissions/:id/files` | `DOCUMENT` dengan `"sizeBytes":31457281` (30 MB + 1 byte) | `413 FILE_TOO_LARGE`, "The thesis PDF can be at most 30 MB." |
| `POST /submissions/:id/files` | `DATASET` dengan `"sizeBytes":104857601` (100 MB + 1 byte) | `413 FILE_TOO_LARGE`, "A DATASET file can be at most 100 MB." |
| `POST /submissions/:id/submit` | Sebelum file di-upload ke MinIO | `400 FILE_NOT_UPLOADED`, `details.fileIds` |
| `POST /submissions/:id/submit` | Upload `hello world` (bukan PDF asli) sebagai `DOCUMENT` | `400 INVALID_PDF`, dan file-nya dihapus |
| `POST /submissions/:id/submit` | Draft tanpa file `DOCUMENT` | `400 VALIDATION_ERROR` |
| `POST /submissions/:id/submit` | Setelah statusnya sudah `SUBMITTED` | `409 INVALID_STATE` |
| `POST /submissions/:id/submit` | Resubmit dari `NEED_REVISION` tanpa `changeNote` | `400 VALIDATION_ERROR` |
| `DELETE /submissions/:id/files/:fileId` | File yang sama dua kali | Ke-2: `404 NOT_FOUND` |
| `GET /submissions/me` | `?status=DONE` | `400 VALIDATION_ERROR`, `details.status` |
| `GET /submissions/:id` | Bearer `{{facultyToken}}` | `403 FORBIDDEN` |
| `GET /submissions/:id` | `/submissions/nope` | `404 NOT_FOUND` |
| `PATCH /submissions/:id` | Sebagai mahasiswa saat statusnya `SUBMITTED` | `409 INVALID_STATE` |
| `PATCH /submissions/:id` | `{}` | `400 VALIDATION_ERROR` |
| `GET /submissions/:id/files/:fileId/download` | Bearer `{{facultyToken}}` | `403 FORBIDDEN` |

**Admin** (Bearer `{{adminToken}}`, kecuali barisnya bilang lain)

| Request | Yang diubah | Hasil |
| --- | --- | --- |
| `GET /admin/stats` | Bearer `{{mayaToken}}` | `403 FORBIDDEN` |
| `GET /admin/submissions` | `?status=DRAFT` | `400 VALIDATION_ERROR` (draft tidak pernah masuk antrean) |
| `PATCH /submissions/:id/request-revision` | `{"revisionNote":"short"}` | `400 VALIDATION_ERROR` |
| `PATCH /submissions/:id/verify` | Bearer `{{mayaToken}}` | `403 FORBIDDEN` |
| `PATCH /submissions/:id/verify` | Dua kali | Ke-2: `409 INVALID_STATE` |
| `GET /admin/audit-logs` | Bearer `{{facultyToken}}` | `403 FORBIDDEN` |
| `GET /admin/audit-logs` | `?action=DELETED` | `400 VALIDATION_ERROR` |
| `GET /admin/audit-logs` | `?action=CODE_REVOKED` | `200`, revoke `TA-9QZE-4HFM-7CPV` oleh Sari dengan alasannya |

**Fakultas** (Bearer `{{facultyToken}}`, kecuali barisnya bilang lain)

| Request | Yang diubah | Hasil |
| --- | --- | --- |
| `POST /verification/check` | Bearer `{{adminToken}}` | `403 FORBIDDEN` |
| `POST /verification/check` | `{"code":""}` | `400 VALIDATION_ERROR` |
| `POST /verification/check` | `{"code":"TA-ZZZZ-ZZZZ-ZZZZ"}` | `404 CODE_NOT_FOUND` |
| `POST /verification/check` | `{"code":"ta 8f3k q7xm 2phd"}` | `200`, `result: VALID`, kodenya dengan tanda strip |
| `PATCH /verification/:code/revoke` | `{"reason":"short"}` | `400 VALIDATION_ERROR` |
| `PATCH /verification/:code/revoke` | Kode yang sudah di-revoke | `409 CODE_ALREADY_REVOKED` |
| `GET /verification/history` | `?pageSize=0` | `400 VALIDATION_ERROR`, `details.pageSize` |
| `GET /verification/history` | Bearer `{{adminToken}}` | `403 FORBIDDEN` |

**Repository** (role apa pun yang sudah login)

| Request | Yang diubah | Hasil |
| --- | --- | --- |
| `GET /artifacts` | Tanpa Auth | `401 UNAUTHENTICATED` |
| `GET /artifacts` | `?year=abc` | `400 VALIDATION_ERROR` |
| `GET /artifacts/:id` | Skripsi `PRIVATE` milik Nadia, sebagai siapa pun selain Nadia atau admin | `404 NOT_FOUND` |
| `GET /artifacts/:id/files/:fileId/view` | Dataset, bukan PDF skripsi | `403 FORBIDDEN` |
