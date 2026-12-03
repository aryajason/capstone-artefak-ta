# Kontrak API

## Daftar isi

1. [Aturan umum](#aturan-umum)
2. [Semua endpoint](#semua-endpoint)
3. [Aturan yang dijaga backend](#aturan-yang-dijaga-backend)
4. [Objek bersama](#objek-bersama)
5. Endpoint: [Auth](#auth) · [Submission mahasiswa](#submission-mahasiswa) · [Admin](#admin) ·
   [Admin fakultas](#admin-fakultas) · [Repository](#repository) · [Dosen pembimbing](#dosen-pembimbing) ·
   [Health](#health)
6. [Pertanyaan terbuka](#pertanyaan-terbuka)

## Aturan umum

**Base URL.** `http://localhost:3000` (`PORT` di `backend/.env`). Path tidak pakai awalan `/api`.

**Login.** `POST /auth/login` mengembalikan JWT. Semua endpoint yang tidak ditandai *Public* butuh header
`Authorization: Bearer <token>`. Token berisi id dan role user, dan berlaku 8 jam. Tidak ada endpoint logout. Untuk
logout, frontend cukup menghapus token.

**Siapa yang boleh memanggil.** Setiap endpoint menulis siapa yang boleh memanggilnya:

| Label | Artinya |
| --- | --- |
| Public | Tidak perlu token (hanya login, registrasi, reset password dan health). |
| Sudah login | Token apa pun yang valid, role apa pun. |
| `STUDENT` (owner) | Mahasiswa, dan hanya untuk submission miliknya sendiri. |
| `ADMIN` | Hanya role admin. |
| `FACULTY_ADMIN` | Hanya role admin fakultas. |

**Format.**
- Body request dan response berupa JSON (`Content-Type: application/json`). Nama field memakai camelCase.
- Id berupa string UUID. Tanggal berupa string ISO 8601 dalam UTC, misalnya `"2026-09-18T07:32:00.000Z"`.
- Nilai enum persis sama dengan nama di skema: `STUDENT`, `SUBMITTED`, `PUBLIC`, `DOCUMENT`, `ACTIVE`, ...
  UI yang memilih cara menampilkannya (misalnya `SUBMITTED` sebagai "In Review").
- Field tanpa nilai berisi `null`, tidak pernah dihilangkan.
- Backend tidak pernah mengirim `passwordHash` atau `storageKey` milik file.

**List dengan halaman.** List yang bisa bertambah panjang menerima `?page=` (mulai dari 1, default 1) dan
`?pageSize=` (default 20, maksimal 100), dan menjawab:

```json
{
  "items": [],
  "page": 1,
  "pageSize": 20,
  "total": 0
}
```

Kalau endpoint tidak bilang lain, list diurutkan dari yang terbaru (`updatedAt`, atau `createdAt` untuk audit log).
Antrean admin diurutkan menurut `submittedAt` (lihat `GET /admin/submissions`).

**Error.** Semua error punya bentuk yang sama. `code` untuk logika frontend, `message` untuk dibaca orang.
`details` menyebut field yang salah (hanya untuk error validasi, selain itu `null`).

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

| HTTP status | `code` | Kapan | Yang dilakukan frontend |
| --- | --- | --- | --- |
| 400 | `VALIDATION_ERROR` | Ada field yang kosong atau tidak valid | Menampilkan pesan di sebelah field-nya |
| 400 | `UNSUPPORTED_FILE_TYPE` | Ekstensi file tidak boleh untuk kind ini | Menampilkan pesannya |
| 400 | `FILE_NOT_UPLOADED` | Submit saat ada file yang tidak pernah sampai ke storage | Minta upload file itu lagi |
| 400 | `INVALID_PDF` | Saat submit atau replace: PDF skripsi tidak bisa dibuka (bukan PDF asli, rusak, atau dikunci password). File-nya dihapus | Minta upload PDF lagi |
| 400 | `INVALID_ADVISOR` | `advisor` tidak ada di daftar `GET /advisors` | Minta memilih dosen pembimbing dari dropdown |
| 400 | `INVALID_VERIFICATION_CODE` | Kode email salah atau tidak ada | Menampilkan pesan dan sisa percobaan |
| 400 | `VERIFICATION_CODE_EXPIRED` | Kode email sudah lebih dari 15 menit | Menawarkan kirim kode baru |
| 401 | `UNAUTHENTICATED` | Tidak ada token, atau token tidak valid atau kedaluwarsa | Logout, pindah ke `/login?from=<page>` |
| 401 | `INVALID_CREDENTIALS` | Email atau password salah saat login | Menampilkan "Wrong email or password" |
| 403 | `FORBIDDEN` | Sudah login, tapi role atau user ini tidak boleh melakukannya | Menampilkan halaman 403 |
| 403 | `PROFILE_INCOMPLETE` | Mahasiswa yang profilnya belum lengkap mencoba upload | Pindah ke form profil |
| 404 | `NOT_FOUND` | Data tidak ada, atau pemanggil tidak boleh tahu bahwa data itu ada | Menampilkan "not found" |
| 404 | `CODE_NOT_FOUND` | Kode konfirmasi yang tidak ada | Menampilkan "invalid code" |
| 409 | `INVALID_STATE` | Aksi ini tidak boleh di status submission yang sekarang | Menampilkan pesan, memuat ulang data |
| 409 | `CODE_ALREADY_REVOKED` | Me-revoke kode yang sudah di-revoke | Menampilkan pesan, memuat ulang |
| 409 | `EMAIL_ALREADY_REGISTERED` | Daftar dengan email yang sudah punya akun terverifikasi | Menawarkan login |
| 409 | `PROFILE_LOCKED` | Mahasiswa mengubah profil setelah submission pertamanya | Bilang untuk minta tolong admin |
| 413 | `FILE_TOO_LARGE` | PDF skripsi lebih dari 30 MB, atau file lain lebih dari 100 MB | Menampilkan pesannya |
| 422 | `INVALID_PDF` | Di `/view`: PDF skripsi yang tersimpan tidak bisa dibuka, jadi tidak bisa diberi watermark | Menampilkan pesannya |
| 429 | `TOO_MANY_ATTEMPTS` | 5 kali salah memasukkan kode email | Menawarkan kirim kode baru |
| 429 | `RESEND_TOO_SOON` | Minta kode baru kurang dari 60 detik setelah yang terakhir | Menampilkan berapa lama harus menunggu (`details.retryAfterSeconds`) |
| 500 | `INTERNAL_ERROR` | Error lain yang tidak terduga | Menampilkan tampilan error umum |

## Semua endpoint

Ada 32 endpoint. Nama halaman ditulis sesuai nama halamannya di aplikasi.

| Method | Path | Siapa yang boleh | Dipakai di halaman | Prioritas |
| --- | --- | --- | --- | --- |
| POST | `/auth/login` | Public | Login | P1 |
| GET | `/auth/me` | Sudah login | Semua halaman (siapa yang sedang login, setelah reload) | P1 |
| POST | `/auth/register` | Public | Register | P1 |
| POST | `/auth/verify-email` | Public | Enter code and choose a password | P1 |
| POST | `/auth/resend-code` | Public | Enter code and choose a password | P1 |
| PUT | `/auth/me/profile` | `STUDENT` | Fill in or edit profile | P1 |
| POST | `/auth/forgot` | Public | Forgot password | P2 |
| POST | `/auth/reset` | Public | Forgot password (kode dan password baru) | P2 |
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
| GET | `/admin/audit-logs` | `ADMIN` | Audit log, Review submission (riwayat) | P2 |
| POST | `/verification/check` | `FACULTY_ADMIN` | Check confirmation code | P1 |
| PATCH | `/verification/:code/revoke` | `FACULTY_ADMIN` | Check confirmation code | P1 |
| GET | `/verification/history` | `FACULTY_ADMIN` | Faculty dashboard | P2 |
| GET | `/artifacts` | Sudah login | Repository search | P1 |
| GET | `/artifacts/:id` | Sudah login | Artifact detail | P1 |
| GET | `/artifacts/:id/files/:fileId/view` | Sudah login | Artifact detail | P1 |
| GET | `/advisors` | Sudah login | Upload artifact, Submission detail (resubmit), Review submission (edit metadata) | P1 |
| GET | `/health` | Public | tidak ada (cek bahwa backend jalan; sudah dibuat) | selesai |

## Aturan yang dijaga backend

### Status submission

Hanya perubahan ini yang boleh. Perubahan lain dijawab `409 INVALID_STATE`. Setiap perubahan disimpan bersama entri
audit log-nya (dan kode konfirmasi, saat verifikasi) dalam satu `prisma.$transaction`.

| Dari | Ke | Siapa | Endpoint | `action` audit log |
| --- | --- | --- | --- | --- |
| `DRAFT` | `SUBMITTED` | `STUDENT` (owner) | `POST /submissions/:id/submit` | `STATUS_CHANGE` |
| `NEED_REVISION` | `SUBMITTED` | `STUDENT` (owner) | `POST /submissions/:id/submit` | `STATUS_CHANGE` |
| `SUBMITTED` | `VERIFIED` | `ADMIN` | `PATCH /submissions/:id/verify` | `STATUS_CHANGE` |
| `SUBMITTED` | `NEED_REVISION` | `ADMIN` | `PATCH /submissions/:id/request-revision` | `STATUS_CHANGE` |
| `VERIFIED` | `REVOKED` | `FACULTY_ADMIN` | `PATCH /verification/:code/revoke` | `CODE_REVOKED` |

- `REVOKED` itu final.
- `revisionNote` menyimpan catatan terakhir dari admin sampai resubmit, jadi admin bisa melihat apa yang diminta.
  Catatan ini dihapus saat submission diverifikasi.
- Resubmit dari `NEED_REVISION` butuh `changeNote` (apa yang diubah mahasiswa, 1–1000 karakter). Yang terakhir
  disimpan di submission sebagai `changeNote`, dan setiap catatan ada di entri audit `STATUS_CHANGE` milik resubmit
  itu.

### Siapa bisa melihat apa

Tidak ada pengunjung tanpa login. Setiap endpoint repository (`/artifacts`) butuh login, role apa pun. Tanpa token
jawabannya `401`. Hanya artefak `VERIFIED` yang muncul di sana. Status lain, termasuk `REVOKED`, dijawab `404`.

| `accessPolicy` | Sudah login, role apa pun | Pemilik atau `ADMIN` |
| --- | --- | --- |
| `PUBLIC` | Muncul di list, bisa melihat PDF skripsi | Muncul di list, bisa melihat PDF skripsi |
| `INTERNAL` | Muncul di list, bisa melihat PDF skripsi | Muncul di list, bisa melihat PDF skripsi |
| `PRIVATE` | Tidak muncul (`404`) | Muncul di list, bisa melihat PDF skripsi |

`PUBLIC` dan `INTERNAL` sekarang artinya sama (semua user yang login). Enum-nya tetap punya kedua nilai, jadi tidak
perlu migration.

**File hanya bisa dilihat.** Tidak pernah ada download link yang diberikan:
- Di repository, hanya file `DOCUMENT` (PDF skripsi) yang bisa dilihat, lewat
  `GET /artifacts/:id/files/:fileId/view`. Backend sendiri yang mengirim PDF-nya. Kind file lain dijawab `403`.
- Dataset, source code dan file lain hanya untuk pemilik dan `ADMIN`, di status apa pun, lewat
  `GET /submissions/:id/files/:fileId/download`. Mereka juga bisa melihat PDF skripsi di status apa pun lewat
  `GET /submissions/:id/files/:fileId/view`, karena admin harus membacanya sebelum memverifikasi.

**Setiap PDF yang dilihat diberi watermark.** Kedua endpoint view mengirim salinan yang sudah diberi watermark, tidak
pernah file yang disimpan. Setiap halaman dapat teks miring dan agak transparan: "DIKE UGM · Repository Artefak TA",
email orang yang melihat, dan tanggal serta jam dalam WIB (misalnya "26 Nov 2026 19:04 WIB"). Sama untuk setiap role.
File di MinIO tidak pernah diubah, jadi checksum-nya tetap cocok. `GET /submissions/:id/files/:fileId/download`
mengirim file asli, tanpa watermark. Kalau PDF yang tersimpan tidak bisa dibuka, `/view` menjawab `422 INVALID_PDF`,
bukan mengirimnya tanpa watermark.

**Untuk frontend (Davi).** Tampilkan PDF dengan `react-pdf`, tanpa tombol download. Endpoint view butuh header
`Authorization`, jadi berikan header itu ke react-pdf (`file={{ url, httpHeaders: { Authorization: `Bearer ${token}` } }}`)
atau ambil isi file-nya lewat `src/api/` lalu berikan datanya ke react-pdf. `<a href>` atau `<iframe>` biasa tidak
mengirim token.

### File

- **Ukuran maksimal per file:** 30 MB untuk PDF skripsi (`DOCUMENT`, 30 × 1024 × 1024 = 31.457.280 byte), dan
  100 MB untuk `DATASET`, `SOURCE_CODE` dan `OTHER` (100 × 1024 × 1024 = 104.857.600 byte). Dicek terhadap ukuran
  yang dikirim browser sebelum upload, terhadap ukuran asli di MinIO saat mahasiswa submit, dan terhadap ukuran asli
  PDF baru saat mengganti PDF lama. File yang melewati batas dihapus dari MinIO dan request-nya dijawab
  `413 FILE_TOO_LARGE`, dengan pesan yang menyebut batasnya: "The thesis PDF can be at most 30 MB." atau
  "A DATASET file can be at most 100 MB." (dengan kind file-nya).
- **PDF skripsi harus bisa dibuka.** Saat submit dan saat mengganti PDF lama, backend membuka PDF-nya. PDF yang
  bukan PDF asli, rusak, atau dikunci password dihapus dari MinIO dan database, dan request-nya dijawab
  `400 INVALID_PDF`: "The thesis PDF can't be opened. It may be damaged or password-protected. Upload it
  again."
- **Maksimal 10 file per submission**, dan **tepat satu `DOCUMENT`** (PDF skripsi) sebelum bisa di-submit.
  PDF kedua dijawab `400 VALIDATION_ERROR` saat submit. Saat revisi, ganti PDF lama saja.
- **Ekstensi file yang boleh** per kind (dicek dari ekstensi, karena browser melaporkan tipe file dengan tidak
  konsisten. Misalnya di Windows, `.zip` sering jadi `application/x-zip-compressed`):

  | `kind` | Ekstensi yang boleh |
  | --- | --- |
  | `DOCUMENT` | `.pdf` |
  | `DATASET` | `.csv`, `.json`, `.xlsx`, `.zip` |
  | `SOURCE_CODE` | `.zip`, `.tar.gz`, `.tgz` |
  | `OTHER` | `.pdf`, `.zip`, `.png`, `.jpg`, `.jpeg`, `.mp4` |

- Server yang membuat storage key: `submissions/<submissionId>/<uuid>-<fileName>`.
- File disimpan terenkripsi (SSE-S3, AES-256, enkripsi default bucket di MinIO). Tidak ada yang berubah untuk
  frontend: upload dan view bekerja sama seperti biasa.
- Upload link adalah presigned URL dari MinIO yang berlaku **10 menit**. Tidak ada download link: backend sendiri
  yang mengirim file (lihat [Siapa bisa melihat apa](#siapa-bisa-melihat-apa)).
- `checksum` SHA-256 dihitung backend saat mahasiswa submit. Sebelum itu nilainya `null`.

### Alur upload, langkah demi langkah

1. `POST /submissions` membuat `DRAFT` dengan metadata-nya.
2. Untuk setiap file, `POST /submissions/:id/files` mengecek nama, kind dan ukuran, lalu menjawab dengan presigned upload URL.
3. Browser mengirim file langsung ke URL itu dengan `PUT`, dengan header `Content-Type` dari langkah 2.
   File tidak pernah lewat backend.
4. `POST /submissions/:id/submit` mengecek bahwa setiap file benar-benar ada di MinIO dan di bawah batas ukurannya,
   menyimpan checksum, lalu mengubah status menjadi `SUBMITTED`.

### Alur revisi, langkah demi langkah

Kalau admin mengembalikan submission (`NEED_REVISION`), mahasiswa memperbaiki PDF skripsi dan mengirimnya lagi.
Mengganti PDF itu opsional (perbaikannya bisa hanya di metadata, dengan `PATCH /submissions/:id`, yang tidak
berubah). Catatan perubahan tidak opsional.

1. `POST /submissions/:id/files` dengan `kind: "DOCUMENT"` dan `.pdf` yang baru: dijawab dengan id file baru dan
   upload link, sama seperti alur upload.
2. Browser mengirim PDF baru ke link itu dengan `PUT`.
3. `POST /submissions/:id/files/<old PDF id>/replace` dengan `{ "newFileId": "<new PDF id>" }`: PDF baru mengambil
   tempat PDF lama. PDF lama dihapus dari MinIO, dan entri audit `FILE_REPLACED` menyimpan nama file dan checksum
   keduanya.
4. `POST /submissions/:id/submit` dengan `{ "changeNote": "..." }`: kembali ke `SUBMITTED`. Admin melihat catatan
   itu di submission (`changeNote`) dan di riwayatnya.

## Objek bersama

Ini bentuk data yang dikembalikan oleh beberapa endpoint. Contoh endpoint di bawah memakainya secara lengkap.

**User.** Dikembalikan oleh login dan `/auth/me`. `studentNumber` dan `programme` bernilai `null` untuk yang bukan
mahasiswa. Untuk mahasiswa, `name`, `studentNumber` dan `programme` bernilai `null` sampai profil diisi.
`profileComplete` dihitung oleh backend: selalu `true` untuk yang bukan mahasiswa. Untuk mahasiswa, `true` kalau
ketiga field itu sudah diisi.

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

**ArtifactFile.** Satu file yang sudah di-upload.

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

**Submission.** Data lengkap, seperti yang dilihat pemilik atau admin. `confirmationCode` bernilai `null` sampai
submission diverifikasi. `changeNote` bernilai `null` sampai mahasiswa resubmit setelah diminta revisi.
`submittedAt` adalah waktu mahasiswa pertama kali mengirimnya untuk direview. Nilainya `null` untuk draft dan tetap
sama saat resubmit. `SubmissionSummary` juga punya field ini.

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

**SubmissionSummary.** Satu baris di list. List admin menambahkan `student`.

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

**Artifact.** Submission terverifikasi seperti yang ditampilkan repository. Tidak ada email, NIM atau kode
konfirmasi. `files` berisi semua file, tapi hanya file `DOCUMENT` yang bisa dilihat oleh user lain.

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

`verifiedAt` adalah `createdAt` milik kode konfirmasi. Skema tidak punya kolom terpisah untuk ini.

---

## Auth

### POST /auth/login

**Siapa:** Public · **Halaman:** Login · **P1**

Mengecek email dan password (bcrypt), lalu mengembalikan token dan data user.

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

Error: `400 VALIDATION_ERROR` (email atau password kosong), `401 INVALID_CREDENTIALS`. Error yang sama dipakai untuk
"email tidak ada", "password salah" dan "email belum diverifikasi" (akun itu belum punya password).

### GET /auth/me

**Siapa:** Sudah login · **Halaman:** semua (frontend memanggilnya saat start untuk mengembalikan sesi) · **P1**

Request: `GET /auth/me` dengan header `Authorization`. Tanpa body.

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

Error: `401 UNAUTHENTICATED`.

### POST /auth/register

**Siapa:** Public · **Halaman:** Register · **P1**

Memulai akun mahasiswa dan mengirim kode 6 digit lewat email. Endpoint ini hanya menerima email. Password menyusul
nanti, bersama kodenya. Hanya alamat yang berakhiran `@mail.ugm.ac.id` yang diterima, dan role-nya selalu `STUDENT`.
Field lain di body diabaikan. Spasi di awal dan akhir email dihapus, dan email diubah ke huruf kecil.

- Email baru dijawab `201` dan membuat akun yang belum terverifikasi, tanpa password.
- Email yang punya akun belum terverifikasi dijawab `200` dengan kode baru, asalkan sudah lewat 60 detik sejak kode
  terakhir. Kode lama tidak berlaku lagi.
- Kalau email gagal dikirim, akunnya tetap disimpan, `emailSent` bernilai `false`, dan kode baru bisa langsung
  diminta.

Request:

```json
{
  "email": "budi@mail.ugm.ac.id"
}
```

Response `201 Created` (atau `200 OK`):

```json
{
  "email": "budi@mail.ugm.ac.id",
  "emailSent": true,
  "codeExpiresAt": "2026-11-01T08:15:00.000Z"
}
```

Error: `400 VALIDATION_ERROR` (bukan alamat `@mail.ugm.ac.id`), `409 EMAIL_ALREADY_REGISTERED` (sudah ada akun
terverifikasi dengan email ini), `429 RESEND_TOO_SOON`:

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

**Siapa:** Public · **Halaman:** Enter code and choose a password · **P1**

Mengecek kode. Kalau benar, endpoint ini mengatur password dan mengaktifkan akun, lalu mahasiswa bisa login. Kode
berlaku 15 menit dan hanya bisa dipakai sekali, dan hanya hash-nya yang disimpan. Password harus 8 sampai 72 byte.
Kode dengan format yang salah atau password yang tidak valid ditolak tanpa memakai jatah percobaan.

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

Error: `400 VALIDATION_ERROR` (kode bukan 6 digit, atau password tidak valid), `400 VERIFICATION_CODE_EXPIRED`,
`429 TOO_MANY_ATTEMPTS` (5 kali kode salah; kode baru mengulang hitungan ini), dan `400 INVALID_VERIFICATION_CODE`.
`details.attemptsLeft` menyebut sisa percobaan, atau `details` bernilai `null` kalau email itu tidak punya kode
aktif:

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

**Siapa:** Public · **Halaman:** Enter code and choose a password · **P1**

Mengirim kode baru lewat email ke akun yang belum terverifikasi, paling sering sekali setiap 60 detik. Kode lama
tidak berlaku lagi dan hitungan percobaan salah mulai dari awal. Jawabannya sama kalau email tidak dikenal atau
sudah terverifikasi, dan dalam kasus itu tidak ada yang dikirim.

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

Error: `400 VALIDATION_ERROR` (bukan alamat email), `429 RESEND_TOO_SOON`.

### PUT /auth/me/profile

**Siapa:** `STUDENT` · **Halaman:** Fill in or edit profile · **P1**

Menyimpan profil mahasiswa. Ketiga field wajib diisi. Mahasiswa harus melakukan ini setelah login pertama, sebelum
upload, dan bisa mengulanginya sampai submission pertamanya. Submission pertama artinya saat salah satu
submission-nya keluar dari `DRAFT`. Setelah itu hanya admin yang bisa mengubah profilnya. Format NIM adalah
`YY/NNNNNN/XX/NNNNN`, dengan dua huruf besar apa pun untuk fakultas.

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

Error: `400 VALIDATION_ERROR`, `401`, `403`, `409 PROFILE_LOCKED`.

### POST /auth/forgot

**Siapa:** Public · **Halaman:** Forgot password · **P2**

Mengirim kode 6 digit lewat email untuk reset password, kalau alamat itu punya akun terverifikasi. Kodenya bekerja
sama seperti kode registrasi: berlaku 15 menit, hanya bisa dipakai sekali, boleh salah 5 kali, dan hanya hash-nya
yang disimpan. Kode baru paling sering dikirim sekali setiap 60 detik. Jawabannya sama, entah email itu ada atau
tidak, sudah terverifikasi atau belum, atau baru minta kurang dari 60 detik yang lalu. Dalam kasus itu tidak ada
yang dikirim.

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

Error: `400 VALIDATION_ERROR` (bukan alamat email).

### POST /auth/reset

**Siapa:** Public · **Halaman:** Forgot password (langkah kedua: kode dan password baru) · **P2**

Mengecek kode dari `POST /auth/forgot`, mengatur password baru, dan menghabiskan kodenya. Password harus 8 sampai
72 byte, sama seperti saat registrasi.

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

Error: sama seperti `POST /auth/verify-email`: `400 VALIDATION_ERROR` (kode bukan 6 digit, atau password tidak
valid; `details.newPassword`), `400 INVALID_VERIFICATION_CODE` (dengan `details.attemptsLeft`),
`400 VERIFICATION_CODE_EXPIRED`, `429 TOO_MANY_ATTEMPTS`.

---

## Submission mahasiswa

### GET /submissions/me

**Siapa:** `STUDENT` · **Halaman:** Student dashboard, My submissions · **P1**

Submission milik pemanggil sendiri, dari yang terbaru. Tidak dibagi per halaman, karena mahasiswa hanya punya
sedikit submission. Filter opsional: `status` (satu status) dan `q` (mencari di judul).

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

Error: `400 VALIDATION_ERROR` (status tidak dikenal), `401`, `403`.

### POST /submissions

**Siapa:** `STUDENT` · **Halaman:** Upload artifact · **P1**

Membuat `DRAFT` milik pemanggil. `abstract` boleh `null`. `keywords` boleh kosong.
`accessPolicy` default-nya `INTERNAL` kalau tidak dikirim. `advisor` wajib, dan harus persis salah satu nama dari
[`GET /advisors`](#get-advisors).

Request:

```json
{
  "title": "Tangible Interfaces for Collaborative Climate Data Exploration",
  "abstract": "This thesis studies how tangible interfaces help small groups explore climate data together.",
  "keywords": ["tangible interfaces", "climate data", "collaboration"],
  "year": 2026,
  "advisor": "Prof. Budi Santoso",
  "accessPolicy": "PUBLIC"
}
```

Response `201 Created`: Submission yang baru.

```json
{
  "id": "3f2c9a1e-8b47-4d2a-a6c5-91e0d7b4f382",
  "title": "Tangible Interfaces for Collaborative Climate Data Exploration",
  "abstract": "This thesis studies how tangible interfaces help small groups explore climate data together.",
  "keywords": ["tangible interfaces", "climate data", "collaboration"],
  "year": 2026,
  "advisor": "Prof. Budi Santoso",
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

Error: `400 VALIDATION_ERROR` (judul, tahun atau pembimbing kosong; tahun di luar 2000–2100; access policy tidak
dikenal), `400 INVALID_ADVISOR` (pembimbing tidak ada di daftar), `401`, `403`, `403 PROFILE_INCOMPLETE` (mahasiswa
belum mengisi profilnya).

### GET /submissions/:id

**Siapa:** `STUDENT` (owner), `ADMIN` · **Halaman:** Submission detail, Review submission · **P1**

Request: `GET /submissions/3f2c9a1e-8b47-4d2a-a6c5-91e0d7b4f382`

Response `200 OK`: Submission-nya. Contoh ini adalah submission mahasiswa yang dikembalikan untuk revisi:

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

Error: `401`, `403 FORBIDDEN` (submission milik mahasiswa lain, atau pemanggilnya `FACULTY_ADMIN`),
`404 NOT_FOUND`.

### PATCH /submissions/:id

**Siapa:** `STUDENT` (owner) saat statusnya `DRAFT` atau `NEED_REVISION`; `ADMIN` saat statusnya `SUBMITTED`,
`NEED_REVISION` atau `VERIFIED` · **Halaman:** Submission detail (resubmit), Review submission (edit metadata) · **P1**

Mengubah metadata. Kirim hanya field yang berubah: `title`, `abstract`, `keywords`, `year`, `advisor`,
`accessPolicy`. Endpoint ini tidak pernah mengubah status. Edit oleh admin menulis entri audit log `METADATA_EDIT`
yang berisi nilai lama dan nilai baru.

`advisor` yang baru harus persis salah satu nama dari [`GET /advisors`](#get-advisors). Kalau `advisor` yang dikirim
sama dengan yang sudah tersimpan, nilainya diterima tanpa dicek. Jadi submission lama yang pembimbingnya tidak ada di
daftar tetap bisa diedit tanpa mengganti pembimbingnya.

Request:

```json
{
  "title": "Accessible Wayfinding in Complex Campus Buildings",
  "keywords": ["accessibility", "wayfinding", "low vision"]
}
```

Response `200 OK`: Submission yang sudah di-update (bentuknya sama seperti `GET /submissions/:id`).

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

Error: `400 VALIDATION_ERROR`, `400 INVALID_ADVISOR` (pembimbing baru tidak ada di daftar), `401`, `403`, `404`,
`409 INVALID_STATE` (misalnya mahasiswa mengedit saat statusnya `SUBMITTED`).

### POST /submissions/:id/files

**Siapa:** `STUDENT` (owner), status `DRAFT` atau `NEED_REVISION` · **Halaman:** Upload artifact, Submission detail · **P1**

Mengecek nama file, kind dan ukuran yang dikirim, menyimpan data file (dengan `checksum: null`), lalu mengembalikan
presigned upload URL. `mimeType` adalah `file.type` dari browser, atau `application/octet-stream` kalau itu kosong.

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

Setelah itu browser mengirim file dengan `PUT <upload.url>`, dengan `upload.headers` dan isi file mentah sebagai
body (tanpa header `Authorization`). MinIO menjawab `200` dengan body kosong.

Error: `400 VALIDATION_ERROR` (lebih dari 10 file), `400 UNSUPPORTED_FILE_TYPE`, `401`, `403`, `404`,
`409 INVALID_STATE`, `413 FILE_TOO_LARGE`.

### DELETE /submissions/:id/files/:fileId

**Siapa:** `STUDENT` (owner), status `DRAFT` atau `NEED_REVISION` · **Halaman:** Upload artifact, Submission detail · **P1**

Menghapus file (misalnya karena salah upload) dari database dan dari MinIO. Untuk menukar PDF skripsi saat revisi,
pakai [replace](#post-submissionsidfilesfileidreplace), yang mencatat pertukarannya.

Request: `DELETE /submissions/3f2c9a1e-8b47-4d2a-a6c5-91e0d7b4f382/files/b92e4d6f-1c83-4a57-9e0d-3f6b8a2c7e15`

Response `204 No Content`, tanpa body.

Error: `401`, `403`, `404`, `409 INVALID_STATE`.

### GET /submissions/:id/files/:fileId/view

**Siapa:** `STUDENT` (owner), `ADMIN`, status apa pun · **Halaman:** Submission detail, Review submission · **P1**

Menampilkan file `DOCUMENT` (PDF skripsi) di halaman, dengan watermark di setiap halaman PDF (email orang yang
melihat dan jamnya dalam WIB). Jawabannya adalah PDF itu sendiri, bukan JSON, dengan header
`Content-Type: application/pdf`, `Content-Disposition: inline` dan `Cache-Control: no-store`. `Content-Length`
adalah ukuran salinan yang sudah diberi watermark. Tampilkan dengan react-pdf (lihat
[Siapa bisa melihat apa](#siapa-bisa-melihat-apa)).

Request: `GET /submissions/3f2c9a1e-8b47-4d2a-a6c5-91e0d7b4f382/files/a81f3c5d-2e94-4b7a-8c16-d05f9e3b7a42/view`

Response `200 OK`: PDF yang sudah diberi watermark.

Error: `401`, `403` (bukan pemilik, atau bukan `DOCUMENT`), `404`, `422 INVALID_PDF` (PDF yang tersimpan tidak bisa
dibuka, jadi tidak dikirim).

### GET /submissions/:id/files/:fileId/download

**Siapa:** `STUDENT` (owner), `ADMIN`, status apa pun · **Halaman:** Submission detail, Review submission · **P1**

File apa pun dari submission itu (dataset, source code, ...). Jawabannya adalah file itu sendiri, bukan JSON, dengan
`Content-Disposition: attachment` (browser menyimpannya dengan nama aslinya) dan `Cache-Control: no-store`.
Backend mengirimnya langsung dari MinIO, jadi tidak ada link yang diberikan. Karena butuh header `Authorization`,
frontend mengambilnya lewat `src/api/` lalu menyimpan hasilnya sebagai file.

Request: `GET /submissions/3f2c9a1e-8b47-4d2a-a6c5-91e0d7b4f382/files/b92e4d6f-1c83-4a57-9e0d-3f6b8a2c7e15/download`

Response `200 OK`: file-nya.

Error: `401`, `403`, `404`.

### POST /submissions/:id/files/:fileId/replace

**Siapa:** `STUDENT` (owner), status `NEED_REVISION` · **Halaman:** Submission detail (resubmit) · **P1**

Mengganti PDF skripsi `:fileId` dengan PDF baru yang sudah ditambahkan dan di-upload (langkah 1–2 di
[alur revisi](#alur-revisi-langkah-demi-langkah)). Keduanya harus file `DOCUMENT` dari submission ini. Backend:

1. Mengecek bahwa PDF baru benar-benar ada di MinIO, di bawah 30 MB, dan bisa dibuka (yang gagal dihapus).
2. Menyimpan ukuran asli dan checksum SHA-256-nya.
3. Dalam satu transaction: menghapus file lama, dan menulis entri audit `FILE_REPLACED` dengan nama file dan
   checksum keduanya. Setelah itu menghapus file lama dari MinIO.

Request: `POST /submissions/3f2c9a1e-8b47-4d2a-a6c5-91e0d7b4f382/files/a81f3c5d-2e94-4b7a-8c16-d05f9e3b7a42/replace`

```json
{
  "newFileId": "c4d8e2a1-6f3b-4c9e-8a7d-2b5f0e1c9d36"
}
```

Response `200 OK`: Submission yang sudah di-update, masih `NEED_REVISION`, hanya dengan PDF yang baru.

Error: `400 VALIDATION_ERROR` (bukan dua file `DOCUMENT` yang berbeda), `400 FILE_NOT_UPLOADED` (PDF baru tidak ada
di storage), `400 INVALID_PDF` (PDF baru tidak bisa dibuka; file itu dihapus dan PDF lama tetap ada), `401`, `403`,
`404`, `409 INVALID_STATE` (bukan `NEED_REVISION`), `413 FILE_TOO_LARGE`.

### POST /submissions/:id/submit

**Siapa:** `STUDENT` (owner), status `DRAFT` atau `NEED_REVISION` · **Halaman:** Upload artifact, Submission detail (resubmit) · **P1**

Mengirim submission untuk direview. Backend:

1. Dari `NEED_REVISION`: mengecek `changeNote` (wajib, 1–1000 karakter setelah spasi di awal dan akhir dihapus).
   Dari `DRAFT` tidak perlu catatan, dan catatan yang dikirim diabaikan.
2. Mengecek bahwa ada tepat satu file `DOCUMENT`.
3. Mengecek bahwa setiap file benar-benar ada di MinIO dan di bawah batas ukurannya: 30 MB untuk PDF, 100 MB untuk
   file lain (file yang terlalu besar dihapus).
4. Mengecek bahwa PDF skripsi bisa dibuka (kalau tidak, file itu dihapus dan jawabannya `400 INVALID_PDF`).
5. Menyimpan ukuran asli dan checksum SHA-256 setiap file, dan `changeNote`. Saat submit pertama, backend juga
   mengisi `submittedAt`. Resubmit tidak mengubahnya.
6. Mengubah status menjadi `SUBMITTED` dan menulis entri audit log (dengan `details.changeNote` saat resubmit).

Request: `POST /submissions/3f2c9a1e-8b47-4d2a-a6c5-91e0d7b4f382/submit`. Pertama kali, tanpa body. Setelah diminta
revisi:

```json
{
  "changeNote": "Uploaded the full PDF with the signed approval page."
}
```

Response `200 OK`: Submission yang sudah di-update.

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

Error: `400 VALIDATION_ERROR` (tidak ada `changeNote` saat resubmit, tidak ada file `DOCUMENT`, atau lebih dari
satu), `400 FILE_NOT_UPLOADED` (`details` berisi id file yang tidak ada di storage), `400 INVALID_PDF` (PDF skripsi
tidak bisa dibuka; file itu dihapus), `401`, `403`, `404`, `409 INVALID_STATE`, `413 FILE_TOO_LARGE`.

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

**Siapa:** `ADMIN` · **Halaman:** Admin dashboard · **P1**

Jumlah submission di setiap status. `total` adalah jumlah dari kelimanya.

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

Error: `401`, `403`.

### GET /admin/submissions

**Siapa:** `ADMIN` · **Halaman:** Submission queue, Admin dashboard ("recent submissions": `?pageSize=5`) · **P1**

Dibagi per halaman. Draft tidak pernah ditampilkan (mahasiswa belum mengirimnya). Filter opsional:
- `status`: `SUBMITTED`, `NEED_REVISION`, `VERIFIED` atau `REVOKED`
- `q`: mencari di judul, nama mahasiswa dan NIM
- `sort`: menurut `submittedAt` (waktu mahasiswa pertama kali mengirimnya): `newest` (default) atau `oldest` (yang
  dikirim paling dulu ada di atas)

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

Error: `400 VALIDATION_ERROR` (status atau sort tidak dikenal, nomor halaman salah), `401`, `403`.

Untuk membuka satu submission, admin memakai `GET /submissions/:id`.

### PATCH /admin/users/:id/profile

**Siapa:** `ADMIN` · **Halaman:** Correct a student's profile · **P1**

Memperbaiki nama, NIM atau program studi mahasiswa, kapan saja. Kirim hanya field yang berubah, dengan aturan format
yang sama seperti `PUT /auth/me/profile`. Field tidak boleh dikosongkan. Ini tidak masuk audit log, karena setiap
entri audit log harus milik sebuah submission.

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

Error: `400 VALIDATION_ERROR` (body kosong, field kosong atau NIM salah), `401`, `403`, `404 NOT_FOUND` (user tidak
ada, atau user itu bukan mahasiswa).

### PATCH /submissions/:id/verify

**Siapa:** `ADMIN`, status `SUBMITTED` · **Halaman:** Review submission · **P1**

Dalam satu transaction: mengubah status menjadi `VERIFIED`, menghapus `revisionNote`, membuat kode konfirmasi, dan
menulis entri audit log. Setelah transaction, backend mengirim kode itu lewat email ke **mahasiswa pemilik
submission** (bukan ke admin). Kalau email gagal, verifikasinya tetap berlaku dan `emailSent` bernilai `false`.

Request: `PATCH /submissions/3f2c9a1e-8b47-4d2a-a6c5-91e0d7b4f382/verify`, tanpa body.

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

Error: `401`, `403`, `404`, `409 INVALID_STATE` (bukan `SUBMITTED`).

**Format kode:** `TA-` lalu 12 karakter acak dalam kelompok berisi 4, dibuat dengan `crypto.randomInt`. Karakternya
`23456789ABCDEFGHJKMNPQRSTUVWXYZ`, tanpa karakter yang mirip seperti 0/O dan 1/I/L.

### PATCH /submissions/:id/request-revision

**Siapa:** `ADMIN`, status `SUBMITTED` · **Halaman:** Review submission · **P1**

Mengembalikan submission ke mahasiswa dengan catatan (wajib, 10–2000 karakter). Catatan disimpan di `revisionNote`
dan di `details` milik entri audit log.

Request:

```json
{
  "revisionNote": "The PDF is missing the signed approval page. Please upload the full version."
}
```

Response `200 OK`: Submission yang sudah di-update.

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

Error: `400 VALIDATION_ERROR` (catatan kosong atau terlalu pendek), `401`, `403`, `404`, `409 INVALID_STATE`.

### GET /admin/audit-logs

**Siapa:** `ADMIN` · **Halaman:** Audit log, Review submission (riwayat satu submission) · **P2**

Dibagi per halaman, dari yang terbaru. Filter opsional: `submissionId` dan `action`. Action-nya adalah
`STATUS_CHANGE`, `METADATA_EDIT`, `FILE_REPLACED`, `CODE_REVOKED` dan `CODE_CHECKED`. Isi `details` tergantung
action-nya:

| `action` | `details` |
| --- | --- |
| `STATUS_CHANGE` | `null`; `{ "revisionNote": "..." }` saat dikembalikan untuk revisi; `{ "changeNote": "..." }` saat resubmit setelah revisi |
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

Error: `400 VALIDATION_ERROR`, `401`, `403`.

---

## Admin fakultas

### POST /verification/check

**Siapa:** `FACULTY_ADMIN` · **Halaman:** Check confirmation code · **P1**

Mencari kode konfirmasi. Sebelum mencari, backend mengabaikan huruf besar/kecil, spasi dan tanda strip yang hilang,
jadi `ta8f3kq7xm2phd` menemukan `TA-8F3K-Q7XM-2PHD`. Setiap cek untuk kode yang ada menulis entri audit log
`CODE_CHECKED`, yang dipakai untuk riwayat di dashboard fakultas.

Request:

```json
{
  "code": "TA-8F3K-Q7XM-2PHD"
}
```

Response `200 OK`. `result` bernilai `VALID` atau `REVOKED`:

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

Error: `400 VALIDATION_ERROR` (kode kosong), `401`, `403`, `404 CODE_NOT_FOUND`:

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

**Siapa:** `FACULTY_ADMIN` · **Halaman:** Check confirmation code · **P1**

Dalam satu transaction: mengubah kode menjadi `REVOKED` (dengan `revokedAt` dan `revokedById`), mengubah submission
menjadi `REVOKED` (jadi submission itu hilang dari repository), dan menulis entri audit log `CODE_REVOKED` dengan
alasannya. Alasan wajib diisi (10–500 karakter).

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

Error: `400 VALIDATION_ERROR` (alasan kosong atau terlalu pendek), `401`, `403`, `404 CODE_NOT_FOUND`,
`409 CODE_ALREADY_REVOKED`.

### GET /verification/history

**Siapa:** `FACULTY_ADMIN` · **Halaman:** Faculty dashboard ("recent checks") · **P2**

Cek dan revoke terakhir milik pemanggil sendiri (entri audit log `CODE_CHECKED` dan `CODE_REVOKED`), dibagi per
halaman dan dari yang terbaru.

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

Error: `401`, `403`.

---

## Repository

Endpoint ini butuh login (role apa pun). Tanpa token, atau dengan token yang tidak valid atau kedaluwarsa,
jawabannya `401`. Apa yang dilihat setiap user mengikuti [Siapa bisa melihat apa](#siapa-bisa-melihat-apa).

### GET /artifacts

**Siapa:** Sudah login · **Halaman:** Repository search · **P1**

Mencari artefak terverifikasi yang boleh dilihat pemanggil. Dibagi per halaman. Filter opsional:
- `q`: mencari di judul, abstrak, keyword, nama mahasiswa dan pembimbing
- `year`
- `sort`: `newest` (menurut `verifiedAt`, default) atau `title`

Request: `GET /artifacts?q=climate&year=2026&page=1&pageSize=20`

Response `200 OK`: satu halaman berisi objek Artifact.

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

Error: `400 VALIDATION_ERROR` (tahun atau nomor halaman salah), `401`.

### GET /artifacts/:id

**Siapa:** Sudah login · **Halaman:** Artifact detail · **P1**

Satu Artifact. Dijawab `404` kalau statusnya bukan `VERIFIED` atau pemanggil tidak boleh melihatnya, supaya tidak
ketahuan bahwa artefak itu ada.

Request: `GET /artifacts/3f2c9a1e-8b47-4d2a-a6c5-91e0d7b4f382` (artefak `INTERNAL`)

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

Error: `401`, `404 NOT_FOUND`.

### GET /artifacts/:id/files/:fileId/view

**Siapa:** Sudah login, sesuai access policy · **Halaman:** Artifact detail · **P1**

Menampilkan PDF skripsi di halaman, dengan watermark di setiap halaman PDF (email orang yang melihat dan jamnya dalam
WIB). Hanya untuk dilihat: tidak ada download link. Jawabannya adalah PDF itu sendiri, bukan JSON, dengan
`Content-Type: application/pdf`, `Content-Disposition: inline` dan `Cache-Control: no-store`. `Content-Length`
adalah ukuran salinan yang sudah diberi watermark. Tampilkan dengan react-pdf tanpa tombol download (lihat
[Siapa bisa melihat apa](#siapa-bisa-melihat-apa)).

Request: `GET /artifacts/3f2c9a1e-8b47-4d2a-a6c5-91e0d7b4f382/files/a81f3c5d-2e94-4b7a-8c16-d05f9e3b7a42/view`

Response `200 OK`: PDF yang sudah diberi watermark.

Error: `401 UNAUTHENTICATED` (tidak ada token), `403 FORBIDDEN` (bukan `DOCUMENT`: dataset dan source code hanya
untuk pemilik dan admin), `404 NOT_FOUND` (belum terverifikasi, `PRIVATE` dan bukan pemilik atau admin, atau file
tidak ada), `422 INVALID_PDF` (PDF yang tersimpan tidak bisa dibuka, jadi tidak dikirim).

---

## Dosen pembimbing

### GET /advisors

**Siapa:** Sudah login · **Halaman:** Upload artifact, Submission detail (resubmit), Review submission (edit
metadata) · **P1**

Daftar dosen pembimbing untuk dropdown "Thesis supervisor", diurutkan menurut nama. Daftarnya tetap: tidak ada
endpoint untuk menambah, mengubah atau menghapus. Untuk sekarang isinya 2 nama contoh, yang dimasukkan oleh migration
`add_advisors`.

Request: `GET /advisors`

Response `200 OK`:

```json
{
  "items": [
    { "id": "0b6f3d2e-9a41-4c87-b5e2-7d1a8c3f6e90", "name": "Dr. Elena Marquez" },
    { "id": "a2c8e5f1-3b7d-4e96-8f04-1d9b6c2a7e35", "name": "Prof. Budi Santoso" }
  ]
}
```

Error: `401`.

---

## Health

### GET /health

**Siapa:** Public · **Sudah dibuat** di `backend/src/server.js`.

Request: `GET /health`

Response `200 OK`:

```json
{
  "status": "ok",
  "database": "ok"
}
```

---

## Pertanyaan terbuka

Pertanyaan ini ditulis waktu kontrak API masih draft, untuk dijawab Davi. Sekarang API-nya sudah final. Jawaban yang
mengubah kontrak ditandai **Diubah** atau **Selesai**.

**Aturan yang harus diputuskan waktu draft**

1. **Siapa bisa melihat repository.** Pengunjung bisa *melihat* judul dan abstrak artefak `INTERNAL` tapi tidak
   bisa men-download-nya. Artefak `PRIVATE` disembunyikan dari semua orang kecuali pemilik dan admin. Atau apakah
   `INTERNAL` harus disembunyikan sepenuhnya dari pengunjung?
   **Diubah (review dari asisten dosen):** tidak ada pengunjung. Setiap endpoint repository butuh login,
   `PUBLIC` dan `INTERNAL` sama-sama berarti semua user yang login, dan file hanya bisa dilihat (lihat
   [Siapa bisa melihat apa](#siapa-bisa-melihat-apa)).
2. **"Only VERIFIED is downloadable."** Draft ini memakai aturan itu hanya untuk repository publik. Pemilik dan
   `ADMIN` bisa men-download file di status apa pun, karena admin harus membaca skripsi sebelum memverifikasinya.
   OK?
   **Diubah (review dari asisten dosen):** user lain hanya bisa *melihat* PDF skripsi dari artefak `VERIFIED`.
   Pemilik dan `ADMIN` bisa melihat atau men-download file apa pun di status apa pun, dikirim langsung oleh backend.
3. **Revoke.** Me-revoke kode juga mengubah submission menjadi `REVOKED`, dan itu final (tidak bisa dibatalkan,
   tidak bisa resubmit). OK?
4. **"Admin" untuk `PRIVATE`.** Apakah artinya hanya `ADMIN`, atau `FACULTY_ADMIN` juga? Draft ini bilang hanya
   `ADMIN`.
5. **Siapa yang mengecek kode.** Hanya `FACULTY_ADMIN` (seperti di rencana). Backend lama juga membolehkan `ADMIN`
   mengecek kode.
6. **Melihat kode di aplikasi.** Pemilik dan admin melihat kode konfirmasi di `GET /submissions/:id`, bukan hanya di
   email. OK?

**Perubahan dari nama di rencana awal proyek**

7. `POST /submissions/:id/complete` menjadi `POST /submissions/:id/submit`, karena juga dipakai untuk resubmit
   setelah revisi.
8. `PATCH /submissions/:id/verify` sekarang hanya untuk verifikasi. Mengembalikan untuk revisi memakai endpoint
   terpisah, `PATCH /submissions/:id/request-revision`.
9. `GET /artifacts/:id/download` menjadi `GET /artifacts/:id/files/:fileId/download`, karena satu submission bisa
   punya beberapa file. Sekarang endpoint-nya `GET /artifacts/:id/files/:fileId/view` (hanya untuk dilihat).
10. Endpoint yang ditambahkan dan tidak ada di daftar halaman: `GET /auth/me`, `PATCH /submissions/:id`,
    `POST /submissions/:id/files`, `DELETE /submissions/:id/files/:fileId`,
    `GET /submissions/:id/files/:fileId/download`, `GET /submissions/:id/files/:fileId/view`.

**Detail skema dan backend**

11. **Riwayat pengecekan.** `AuditLog.submissionId` wajib diisi, jadi cek untuk kode yang tidak ada tidak bisa
    dicatat. Draft ini hanya mencatat cek untuk kode yang benar-benar ada (action baru `CODE_CHECKED`). Kalau
    dashboard fakultas juga harus menampilkan cek yang gagal, kita butuh tabel baru.
    **Selesai:** hanya cek untuk kode yang ada yang dicatat dan ditampilkan di `GET /verification/history`. Tidak
    ada tabel baru.
12. **Reset password** butuh tabel baru untuk token reset (rencana sudah menyebutnya). Itu perubahan skema.
    **Selesai:** reset memakai kode 6 digit lewat email, bukan link, dan disimpan di tabel `EmailVerification`
    (akun terverifikasi sudah tidak punya kode verifikasi), jadi tidak perlu tabel baru.
13. **Batas file**: 10 file per submission, minimal satu `DOCUMENT`, daftar ekstensi di atas, dan
    100 MB = 104.857.600 byte. OK?
    **Diubah (review dari asisten dosen):** tepat satu `DOCUMENT`. Revisi menggantinya.
    **Diubah (masukan dari asisten dosen, 2026-11-22):** PDF skripsi (`DOCUMENT`) paling besar 30 MB. File lain
    tetap 100 MB.
14. **Token login** berlaku 8 jam tanpa refresh. Kalau sudah kedaluwarsa, request berikutnya dapat `401` dan
    frontend mengarahkan user untuk login lagi.
15. **Email yang gagal.** Kalau email kode gagal, `emailSent` bernilai `false`. Apakah demo butuh endpoint "kirim
    ulang kode"? Endpoint itu tidak ada di draft ini.
16. **Minggu 15, semuanya di Docker.** Presigned URL harus memakai alamat yang bisa dicapai *browser*
    (`http://localhost:9000`), bukan nama container (`http://minio:9000`), karena alamat itu termasuk bagian dari
    tanda tangan link. Artinya mungkin butuh setting kedua seperti `MINIO_PUBLIC_URL`.
    **Selesai (langkah 19):** link ditandatangani untuk `MINIO_PUBLIC_URL`, yang diatur `docker-compose.yml` ke
    `http://localhost:9000`. Sejak perubahan view-only, hanya upload link yang memakai presigned URL.

**Registrasi dan profil**

17. **Email ganda.** `POST /auth/register` menjawab `409` untuk email yang sudah terverifikasi, jadi ketahuan bahwa
    email itu punya akun. Login dan lupa password tidak membocorkan ini. OK untuk sistem yang hanya untuk kampus?
18. **Kirim ulang.** Kode baru paling sering setiap 60 detik, karena setiap kode memberi 5 tebakan lagi. OK?
19. **Mengunci profil.** "Submission pertama" artinya pertama kali sebuah submission keluar dari `DRAFT`, jadi
    mahasiswa yang hanya punya draft masih bisa memperbaiki salah ketik. OK?
