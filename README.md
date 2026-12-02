# Artefak TA Repository

Proyek capstone DIKE UGM. Website ini dipakai mahasiswa untuk meng-upload artefak Tugas Akhir (TA): PDF skripsi,
dataset, dan source code. Admin memverifikasi artefak tersebut, lalu mahasiswa menerima kode konfirmasi lewat email.
Admin Fakultas memakai kode itu untuk memastikan artefak TA mahasiswa sudah lengkap dan terverifikasi.

## Alur utama

1. **Upload.** Mahasiswa mendaftar dengan email `@mail.ugm.ac.id`, mengisi profil, membuat submission, meng-upload
   file-nya, lalu mengirimkannya untuk direview.
2. **Verifikasi.** Admin mereview submission. Admin bisa memverifikasinya, atau mengembalikannya dengan catatan
   revisi. Setelah revisi, mahasiswa mengirim ulang beserta catatan perubahan.
3. **Kode lewat email.** Saat submission terverifikasi, mahasiswa menerima kode konfirmasi seperti
   `TA-8F3K-Q7XM-2PHD`.
4. **Cek kode.** Admin Fakultas memasukkan kode itu dan melihat apakah kodenya valid. Kalau ada masalah, Admin
   Fakultas bisa me-revoke kode tersebut beserta alasannya.

Artefak yang sudah terverifikasi muncul di repository dan bisa dicari oleh semua user yang login. PDF skripsi hanya
bisa dilihat di halaman, tidak bisa di-download.

## Tiga role

| Role | Siapa | Yang bisa dilakukan |
| --- | --- | --- |
| `STUDENT` | Mahasiswa | Upload artefak, mengirim untuk direview, merevisi, melihat status dan kode konfirmasi |
| `ADMIN` | Admin | Mereview antrean submission, memverifikasi atau meminta revisi, melihat statistik dan audit log |
| `FACULTY_ADMIN` | Admin Fakultas | Mengecek kode konfirmasi, me-revoke kode, melihat riwayat pengecekan |

Tidak ada pengunjung anonim: selain halaman login dan registrasi, semua halaman butuh login.

## Stack

- **Frontend:** React, Vite, TypeScript, Tailwind CSS, React Router (di `frontend/`)
- **Backend:** Node.js, Express 5, Prisma 5, PostgreSQL (di `backend/`)
- **Penyimpanan file:** MinIO (kompatibel dengan S3), setiap file dienkripsi (SSE-S3, AES-256)
- **Email:** Nodemailer ke Mailpit (inbox lokal, tidak ada email yang benar-benar terkirim), atau ke inbox
  sungguhan lewat Gmail kalau diatur (lihat [Email sungguhan lewat Gmail](#email-sungguhan-lewat-gmail))
- Semuanya berjalan dengan Docker Compose

## Menjalankan dengan Docker

Yang dibutuhkan: [Docker Desktop](https://www.docker.com/products/docker-desktop/) yang sedang berjalan, dan Node.js
untuk frontend.

1. Jalankan backend dan semua service-nya:

   ```sh
   cp .env.example .env
   docker compose up --build
   ```

   Perintah ini menyalakan database, MinIO, Mailpit, dan backend. Backend menyiapkan database serta mengisi test user
   dan data demo dengan sendirinya. Backend siap kalau log menampilkan `Backend running on http://localhost:3000`.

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
- `Ctrl+C` menghentikan semuanya. `docker compose down` menghapus container, tetapi datanya tetap tersimpan.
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

Test: `cd backend && npm test` (service Docker harus sedang berjalan).

### Email sungguhan lewat Gmail

Secara default semua email masuk ke Mailpit (http://localhost:8025). Supaya email sampai ke inbox sungguhan, pakai
akun Gmail proyek dengan App Password:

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

Kalau `SMTP_USER` kosong, backend kembali mengirim ke Mailpit. **Jangan pernah commit password sungguhan:** hanya
`.env.example` yang masuk ke GitHub, `.env` tidak.

### Frontend di GitHub Codespaces

Frontend juga bisa dijalankan tanpa install apa pun di komputer sendiri:

1. Di halaman GitHub repo, klik **Code** → **Codespaces** → **Create codespace on main**, lalu tunggu sampai
   setup selesai (`npm ci` berjalan otomatis).
2. Di terminal Codespace, jalankan `cd frontend` lalu `npm run dev`. Aplikasi terbuka di tab baru. Kalau tidak,
   buka tab **Ports** dan klik ikon globe di port **5173**.

Hanya frontend yang berjalan di Codespaces; untuk sekarang frontend masih memakai login palsu, jadi belum butuh
backend. Port 5173 bersifat private; untuk menunjukkannya ke orang lain, klik kanan port-nya → **Port Visibility**
→ **Public**. Matikan Codespace setelah selesai, karena jam gratis GitHub terbatas.

## Dokumentasi API dan Postman

- **Kontrak API:** [docs/api.md](docs/api.md), berisi semua endpoint, siapa yang boleh memanggilnya, serta contoh
  request dan response.
- **Postman collection:** [docs/postman/](docs/postman/README.md), berisi request utama dalam urutan demo, cara
  menjalankannya, akun demo dan kode untuk dicoba, serta error case yang bisa dicoba manual.
- Rencana proyek ada di [docs/plan.md](docs/plan.md), keputusan yang dibuat setelahnya ada di
  [docs/decisions.md](docs/decisions.md), dan progres ada di [docs/progress.md](docs/progress.md).

## Tim

| Nama | Peran |
| --- | --- |
| Arya | Backend |
| Davi | Frontend |
| Devina | Desain UI/UX (Figma) |
| Aurora | Manajemen proyek dan QA |
