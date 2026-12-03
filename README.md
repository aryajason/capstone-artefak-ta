# Artefak TA Repository

Proyek capstone DIKE UGM. Di website ini mahasiswa meng-upload artefak Tugas Akhir (TA): PDF skripsi, dataset, dan
source code. Admin memverifikasi artefak itu, lalu mahasiswa dapat kode konfirmasi lewat email. Admin Fakultas
memakai kode itu untuk mengecek bahwa artefak TA mahasiswa sudah lengkap dan terverifikasi.

## Alur utama

1. **Upload.** Mahasiswa daftar dengan email `@mail.ugm.ac.id`, mengisi profil, membuat submission, meng-upload
   file, lalu mengirimnya untuk direview.
2. **Verifikasi.** Admin mereview submission. Admin bisa memverifikasi, atau mengembalikannya dengan catatan
   revisi. Setelah revisi, mahasiswa mengirim ulang dengan catatan perubahan.
3. **Kode lewat email.** Kalau submission terverifikasi, mahasiswa dapat kode konfirmasi seperti
   `TA-8F3K-Q7XM-2PHD`.
4. **Cek kode.** Admin Fakultas memasukkan kode itu dan melihat apakah kodenya valid. Kalau ada masalah, Admin
   Fakultas bisa me-revoke kode itu dengan alasannya.

Artefak yang sudah terverifikasi muncul di repository dan bisa dicari oleh semua user yang login. PDF skripsi hanya
bisa dilihat di halaman, tidak bisa di-download.

## Tiga role

| Role | Siapa | Yang bisa dilakukan |
| --- | --- | --- |
| `STUDENT` | Mahasiswa | Upload artefak, mengirim untuk direview, merevisi, melihat status dan kode konfirmasi |
| `ADMIN` | Admin | Mereview antrean submission, memverifikasi atau minta revisi, melihat statistik dan audit log |
| `FACULTY_ADMIN` | Admin Fakultas | Mengecek kode konfirmasi, me-revoke kode, melihat riwayat pengecekan |

Tidak ada pengunjung tanpa login. Selain halaman login dan registrasi, semua halaman butuh login.

## Stack

- **Frontend:** React, Vite, TypeScript, Tailwind CSS, React Router (di `frontend/`)
- **Backend:** Node.js, Express 5, Prisma 5, PostgreSQL (di `backend/`)
- **Penyimpanan file:** MinIO (mirip S3). Setiap file dienkripsi (SSE-S3, AES-256).
- **Email:** Nodemailer ke Mailpit (inbox lokal, tidak ada email yang benar-benar terkirim). Bisa juga ke inbox
  sungguhan lewat Gmail kalau diatur (lihat [Email sungguhan lewat Gmail](#email-sungguhan-lewat-gmail)).
- Semuanya jalan dengan Docker Compose.

## Menjalankan dengan Docker

Yang dibutuhkan: [Docker Desktop](https://www.docker.com/products/docker-desktop/) yang sedang jalan, dan Node.js
untuk frontend.

1. Jalankan backend dan semua service-nya:

   ```sh
   cp .env.example .env
   docker compose up --build
   ```

   Perintah ini menyalakan database, MinIO, Mailpit, dan backend. Backend menyiapkan database dan mengisi test user
   serta data demo sendiri. Backend siap kalau log menampilkan `Backend running on http://localhost:3000`.

2. Di terminal kedua, jalankan frontend:

   ```sh
   cd frontend
   npm install
   npm run dev
   ```

| Apa | Alamat |
| --- | --- |
| Frontend | http://localhost:5173 |
| Health check backend | http://localhost:3000/health |
| Email (Mailpit) | http://localhost:8025 |
| File (MinIO console) | http://localhost:9001 |

Catatan:
- Setiap `docker compose up` mengembalikan data demo ke awal. Data lain yang kamu buat tetap ada.
- `Ctrl+C` menghentikan semuanya. `docker compose down` menghapus container, tapi datanya tetap tersimpan.
- Setelah pull kode backend baru, tetap pakai `--build` supaya image backend dibuat ulang.

### Development backend

Supaya backend otomatis reload saat kodenya diubah, jalankan service-nya di Docker dan backend di komputer sendiri:

```sh
docker compose up -d postgres minio mailpit
cd backend
cp .env.example .env   # hanya pertama kali
npm install
npx prisma migrate dev
npx prisma db seed
npm run dev
```

Test: `cd backend && npm test` (service Docker harus sedang jalan).

### Email sungguhan lewat Gmail

Biasanya semua email masuk ke Mailpit (http://localhost:8025). Supaya email sampai ke inbox sungguhan, pakai akun
Gmail proyek dengan App Password:

1. Login ke akun Gmail proyek, buka https://myaccount.google.com/security, lalu nyalakan **2-Step Verification**.
2. Buka https://myaccount.google.com/apppasswords, buat App Password (namanya bebas, misalnya "Artefak TA"), lalu
   salin 16 hurufnya. App Password hanya muncul sekali.
3. Isi `.env` di root (untuk Docker) atau `backend/.env` (untuk `npm run dev`). Contohnya ada di `.env.example`:

   ```sh
   SMTP_HOST=smtp.gmail.com
   SMTP_PORT=465
   SMTP_SECURE=true
   SMTP_USER=akun-proyek@gmail.com
   SMTP_PASS=abcdefghijklmnop
   MAIL_FROM="Artefak TA Repository <akun-proyek@gmail.com>"
   ```

   Port 587 juga bisa, dengan `SMTP_SECURE=false`.
4. Jalankan ulang backend (`docker compose up --build` atau `npm run dev`).

Kalau `SMTP_USER` kosong, backend kembali mengirim ke Mailpit. **Jangan pernah commit password sungguhan.** Hanya
`.env.example` yang masuk ke GitHub, `.env` tidak.

## Dokumentasi API dan Postman

- **Kontrak API:** [docs/api.md](docs/api.md). Isinya semua endpoint, siapa yang boleh memanggilnya, dan contoh
  request dan response.
- **Postman collection:** [docs/postman/](docs/postman/README.md). Isinya request utama dalam urutan demo, cara
  menjalankannya, akun demo dan kode untuk dicoba, dan error case yang bisa dicoba manual.
- **Keputusan proyek:** [docs/decisions.md](docs/decisions.md). Isinya setiap keputusan dan perubahannya, yang
  terbaru di atas.

## Tim

| Nama | Peran |
| --- | --- |
| Arya | Backend |
| Davi | Frontend |
| Devina | Desain UI/UX (Figma) |
| Aurora | Manajemen proyek dan QA |
