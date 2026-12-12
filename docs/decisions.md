# Keputusan

Keputusan yang kami buat setelah rencana awal proyek ditulis, dan apa yang berubah dari rencana itu. Yang terbaru di
atas. Setiap entri menjelaskan apa yang diputuskan, kenapa, dan apa yang diganti. Rencana awal sudah tidak ada di
repo. Sekarang acuannya adalah file ini, `docs/api.md`, dan kodenya.

**Tambahkan entri di sini setiap kali kita membuat atau mengubah keputusan.**

## 2026-12-12

- **Frontend juga jalan di Docker Compose. Satu perintah menyalakan semuanya, dan ada `setup.sh`.**
  - Apa: `frontend/Dockerfile` (Node 24.21.0 seperti backend) membuat build Next.js lalu menjalankan `next start`
    di port 5173. Service `frontend` di `docker-compose.yml` mendapat `NEXT_PUBLIC_API_URL=http://localhost:3000`
    saat build. Alamatnya `localhost`, bukan nama service `backend`, karena yang memanggil backend adalah browser.
    `docker compose up --build` sekarang menyalakan 5 service. `setup.sh` di root mengecek Git dan Docker, meng-clone
    repo kalau perlu, membuat `.env` dari `.env.example`, lalu menyalakan semuanya.
  - Supaya `next build` lolos, `app/layout.tsx` membungkus aplikasi dengan satu `<Suspense>`. Tanpa itu,
    `cacheComponents` di `next.config.ts` menghentikan build karena `usePathname` di layout admin. Tampilannya tidak
    berubah.
  - Kenapa: untuk pengumpulan akhir, siapa pun cukup install Docker dan Git. Node.js tidak perlu lagi.
  - Yang diganti: frontend dijalankan dengan `npm run dev` di terminal kedua.

## 2026-12-03

- **Dosen pembimbing sekarang dipilih dari daftar tetap, untuk sekarang hanya 2 nama contoh.**
  - Kenapa: form upload di Figma memakai dropdown untuk "Thesis supervisor", sedangkan backend menerima teks bebas.
  - Apa: tabel baru `Advisor` (`id`, `name` yang unik), migration `add_advisors` (perubahan dari skema di rencana
    awal). Isinya 2 nama contoh: "Dr. Elena Marquez" dan "Prof. Budi Santoso". Endpoint baru `GET /advisors` (role
    apa pun yang login) mengembalikan daftarnya, diurutkan menurut nama. Tidak ada endpoint untuk menambah, mengubah
    atau menghapus. Sekarang ada 32 endpoint.
  - Kedua nama dimasukkan oleh migration, bukan oleh seed. Jadi namanya ada setelah `docker compose up --build` yang
    baru, setelah `npx prisma migrate dev`, dan di database test, tanpa langkah seed.
  - Kolom teks `Submission.advisor` tetap ada. `POST /submissions` selalu mengecek bahwa `advisor` persis salah satu
    nama di daftar. `PATCH /submissions/:id` hanya mengeceknya kalau nilainya beda dari yang tersimpan. Kalau tidak
    ada di daftar, jawabannya `400 INVALID_ADVISOR` ("Choose a thesis supervisor from the list."). Advisor tetap wajib
    saat membuat submission, dan boleh tidak dikirim saat edit, seperti sebelumnya.
  - Submission lama (termasuk data demo) tidak diubah. Submission lama tetap bisa diedit, juga kalau frontend
    mengirim lagi nama pembimbing lamanya.
  - 209 test backend lolos (7 test baru). Postman collection lolos terhadap stack Docker yang baru (40 request,
    74 cek), dengan request baru "List advisors".
  - Yang diganti: `advisor` berupa teks bebas.

## 2026-12-02

- **Dokumentasi dan komentar kode sekarang dalam bahasa Indonesia.**
  - Apa: semua file `.md` (`README.md`, `docs/api.md`, `docs/decisions.md`, `docs/postman/README.md`) dan semua
    komentar di `backend/`, `docker-compose.yml`, kedua `.env.example`, `.gitignore` dan `.gitattributes`. Bahasanya
    sederhana: kalimat pendek, dan istilah teknis yang tidak punya kata Indonesia yang umum (endpoint, token,
    upload, database) tetap dalam bahasa Inggris.
  - Yang tetap bahasa Inggris: kode, nama variable, nama file, string di kode (pesan error, isi email, nama test),
    dan Postman collection. Folder `backend/prisma/migrations/` tidak diubah, karena Prisma mengecek isinya.
  - Catatan "DRAFT, needs Davi's review" di atas `docs/api.md` dihapus, karena API-nya sudah final.
  - Kenapa: supaya semua anggota tim mudah membacanya.
  - Yang diganti: dokumentasi dan sebagian komentar dalam bahasa Inggris.

- **File rencana lama dan kode lama dihapus dari repo.**
  - Yang dihapus: `docs/plan.md`, `docs/progress.md`, `docs/design/`, `reference/` (kode lama kami) dan
    `.devcontainer/` (bersama bagian GitHub Codespaces di README).
  - Kenapa: catatan rencana dan progres sudah tidak sesuai, dan kode lama hanya disimpan untuk ide. Yang masih
    penting ada di file ini, `docs/api.md`, `docs/postman/` dan kodenya. Skema database ada di
    `backend/prisma/schema.prisma`.
  - Semuanya tetap ada di riwayat git kalau suatu saat dibutuhkan.

- **Watermark PDF lebih gelap** (masukan dari asisten dosen).
  - Kenapa: watermark abu-abu (abu-abu 50%, opacity 25%) terlalu samar sampai tidak terlihat.
  - Sekarang hampir hitam (`grayscale(0.1)`) dengan opacity 35%. Sudah dicek dengan me-render satu halaman penuh
    teks skripsi: watermark jelas terlihat dan teks di bawahnya tetap mudah dibaca. Teks, ukuran, dan sudutnya sama
    seperti sebelumnya.
  - Yang diganti: `grayscale(0.5)` dengan opacity 25%.

- **Antrean admin diurutkan menurut kapan submission pertama kali dikirim** (masukan dari asisten dosen).
  - Kenapa: admin perlu melihat submission mana yang dikirim lebih dulu, dan `updatedAt` berubah setiap kali ada
    edit.
  - Kolom baru `Submission.submittedAt` (perubahan dari skema di rencana awal): diisi saat submit pertama dan tetap
    sama saat resubmit, jadi submission yang direvisi tidak kehilangan tempatnya. Isinya `null` untuk draft.
    Migration mengisinya untuk submission yang sudah ada, dari entri audit log `DRAFT -> SUBMITTED` yang pertama
    (atau dari `createdAt` kalau entri itu tidak ada). Objek Submission dan SubmissionSummary sekarang punya
    `submittedAt`.
  - `GET /admin/submissions?sort=newest|oldest`, menurut `submittedAt`, default `newest`. Nilai lain hasilnya
    `400 VALIDATION_ERROR`.
  - Yang diganti: antrean selalu diurutkan menurut `updatedAt`, yang terbaru di atas.

- **Email bisa sampai ke inbox sungguhan lewat Gmail. Default-nya tetap Mailpit** (masukan dari asisten dosen).
  - Kenapa: asisten dosen ingin kodenya sampai ke inbox sungguhan, bukan hanya ke Mailpit.
  - Apa: email service membaca tiga setting opsional, `SMTP_USER`, `SMTP_PASS` dan `SMTP_SECURE`. Kalau
    `SMTP_USER` diisi, backend login dengannya (Gmail: akun proyek dan App Password, `smtp.gmail.com`, port 465
    dengan `SMTP_SECURE=true`, atau 587 dengan `false`). Kalau tidak, backend mengirim ke Mailpit tanpa login,
    seperti sebelumnya. `docker-compose.yml` membaca `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`,
    `SMTP_SECURE` dan `MAIL_FROM` dari `.env`, dengan nilai Mailpit sebagai default. Cara setup-nya ada di
    `README.md`.
  - Password sungguhan hanya ditulis di `.env`, yang tidak pernah di-commit.
  - Yang diganti: email selalu dikirim ke Mailpit.

## 2026-11-26

- **Setiap PDF skripsi yang dilihat diberi watermark DIKE UGM** (masukan dari asisten dosen).
  - Kenapa: asisten dosen menunjukkan bahwa PDF yang hanya bisa dilihat tetap bisa diambil (screenshot, disimpan
    dari browser). Watermark tidak mencegah itu, tapi setiap salinan menunjukkan dari mana asalnya, siapa yang
    melihatnya, dan kapan.
  - Apa: kedua endpoint view (`GET /artifacts/:id/files/:fileId/view` dan
    `GET /submissions/:id/files/:fileId/view`) memberi watermark pada salinan PDF sebelum mengirimnya. Setiap
    halaman dapat teks miring, abu-abu, dan agak transparan dengan tiga baris: "DIKE UGM · Repository Artefak TA",
    email orang yang melihat, dan tanggal serta jam dalam WIB (misalnya "26 Nov 2026 19:04 WIB"). Watermark-nya
    sama untuk setiap role. Isinya dipilih bersama desain dari Devina.
  - Dibuat dengan `pdf-lib` 1.17.1 (versinya dikunci). File di MinIO tidak pernah diubah, jadi checksum SHA-256
    yang disimpan tetap valid. `/download` (hanya pemilik dan admin) tetap mengirim file asli. Enkripsi di MinIO
    tidak berubah.
  - PDF tersimpan yang tidak bisa dibuka tidak pernah dikirim tanpa watermark: `/view` menjawab
    `422 INVALID_PDF` ("This PDF can't be shown. Ask the student to upload it again.").
  - Yang diganti: `/view` mengirim PDF tersimpan apa adanya.

- **PDF skripsi yang tidak bisa dibuka ditolak saat submit dan saat replace.**
  - Kenapa: `DOCUMENT` hanya dicek dari ekstensi `.pdf`, jadi PDF palsu, rusak, atau yang dikunci password bisa
    di-submit, lalu gagal saat ada yang melihatnya (tidak bisa diberi watermark).
  - Saat submit, dan saat PDF baru mengganti yang lama, backend membuka PDF itu dengan `pdf-lib`. Kalau tidak bisa
    (bukan PDF asli, rusak, dikunci password, atau tidak ada halamannya), file-nya dihapus dari MinIO dan database,
    sama seperti file yang terlalu besar, dan jawabannya `400 INVALID_PDF`.
  - 199 test backend lolos. Postman collection lolos terhadap backend Docker (39 request, 70 cek). Dua upload di
    collection sekarang mengirim PDF asli yang kecil, dan cek PDF view admin memastikan PDF yang diterima bukan file
    yang disimpan.

## 2026-11-22

- **PDF skripsi dibatasi 30 MB. File lain tetap 100 MB** (masukan dari asisten dosen).
  - Kenapa: asisten dosen minta batas yang lebih kecil untuk PDF skripsi.
  - `DOCUMENT` (PDF skripsi): paling besar 30 MB (31.457.280 byte). `DATASET`, `SOURCE_CODE` dan `OTHER`: paling
    besar 100 MB, seperti sebelumnya. `OTHER` tetap 100 MB karena skripsinya sendiri harus selalu berupa file
    `DOCUMENT`.
  - Dicek di tiga tempat: ukuran yang dikirim saat minta upload link, ukuran asli di MinIO saat submit, dan ukuran
    asli PDF baru saat mengganti yang lama. File yang melewati batas dihapus dan jawabannya `413 FILE_TOO_LARGE`,
    dengan pesan yang menyebut batasnya ("The thesis PDF can be at most 30 MB." atau
    "A DATASET file can be at most 100 MB.").
  - 196 test backend lolos, termasuk PDF 31 MB yang ditolak dan dataset 31 MB yang diterima. Postman collection
    lolos terhadap backend Docker (39 request, 69 cek).
  - Yang diganti: satu batas 100 MB untuk semua file.

## 2026-11-19

- **File yang disimpan dienkripsi di MinIO (SSE-S3, AES-256), dan website tetap jalan** (review dari asisten
  dosen).
  - Yang dinyalakan: static key bawaan MinIO (`MINIO_KMS_SECRET_KEY` di `.env`), dan enkripsi default di bucket,
    yang diatur backend setiap kali start. MinIO mengenkripsi setiap file saat disimpan dan mendekripsinya saat
    dibaca, jadi backend dan browser tidak pernah memegang key-nya.
  - Apakah semuanya masih jalan? Ya. Semua 193 test backend lolos, dengan satu test baru yang menunjukkan bahwa file
    yang di-upload lewat presigned link (tanpa header tambahan) disimpan sebagai `AES256`. Seluruh Postman
    collection lolos terhadap stack Docker (36 request, 64 cek): presigned upload (MinIO menjawab
    `x-amz-server-side-encryption: AES256`), submit (ukuran asli dan SHA-256 dari isi asli), mengganti PDF, dan
    endpoint PDF view. Tidak ada kode lain yang perlu diubah.
  - Batasannya:
    - Static key ini hanya untuk lokal/demo. Key-nya ada di `.env`, di sebelah datanya, dan contoh key di
      `.env.example` bersifat publik. Deployment sungguhan akan memakai key server (KMS, misalnya MinIO KES dengan
      Vault atau KMS dari cloud) yang menyimpan dan mengganti key secara berkala.
    - Enkripsi ini melindungi file yang tersimpan (di disk atau volume yang disalin), bukan dari orang yang bisa
      login dan melihat PDF.
    - Lalu lintas data di laptop kami masih HTTP biasa. HTTPS akan ditambahkan saat deployment.
    - Kalau key diganti atau hilang, file yang tersimpan tidak bisa dibaca. File yang disimpan sebelum enkripsi
      dinyalakan tetap tidak terenkripsi. File demo di-upload ulang setiap start, jadi file demo terenkripsi.
  - Yang diganti: file disimpan tanpa enkripsi.
- **Revisi mengganti PDF skripsi, dan resubmit butuh catatan perubahan** (review dari asisten dosen).
  - Saat `NEED_REVISION`, mahasiswa menambah dan meng-upload PDF baru seperti biasa, lalu
    `POST /submissions/:id/files/:fileId/replace` memasangnya: file lama dihapus dari MinIO, dan audit action baru
    `FILE_REPLACED` menyimpan nama file dan checksum keduanya. Mengganti file itu opsional.
  - Resubmit dari `NEED_REVISION` butuh `changeNote` (1–1000 karakter). Catatan ini disimpan di submission dan di
    entri audit `STATUS_CHANGE` milik resubmit itu, jadi admin bisa melihat apa yang berubah.
  - Submission hanya boleh punya satu `DOCUMENT` saat di-submit. PDF kedua dijawab `400` ("replace the old one").
  - Perubahan skema dari rencana awal: `Submission.changeNote` (boleh kosong), migration `add_change_note`.
  - Kenapa: revisinya tentang skripsi itu sendiri, dan admin harus bisa melihat file mana yang berubah dan kenapa.
  - Yang diganti: "minimal satu `DOCUMENT`", dan resubmit tanpa penjelasan. Edit metadata tidak berubah.
- **Tidak ada pengunjung tanpa login. File hanya bisa dilihat** (review dari asisten dosen).
  - Setiap endpoint repository (`/artifacts`) butuh login, role apa pun. Tanpa token jawabannya `401`. Setiap user
    yang login melihat semua artefak `VERIFIED` kecuali yang `PRIVATE`, yang hanya untuk pemilik dan `ADMIN`.
    `PUBLIC` dan `INTERNAL` sekarang artinya sama. Enum-nya tetap punya keduanya, jadi tidak perlu migration.
  - User lain hanya bisa *melihat* PDF skripsi: `GET /artifacts/:id/files/:fileId/view`. Backend mengirimnya
    langsung dari MinIO dengan `Content-Disposition: inline` dan `Cache-Control: no-store`, jadi tidak ada link yang
    bisa dibagikan. Dataset dan source code hanya untuk pemilik dan `ADMIN`.
  - Pemilik dan `ADMIN` melihat PDF lewat `GET /submissions/:id/files/:fileId/view` dan men-download file apa pun
    lewat `GET /submissions/:id/files/:fileId/download`. Keduanya juga dikirim langsung oleh backend.
  - Frontend menampilkan PDF dengan react-pdf, tanpa tombol download (Davi).
  - Kenapa: skripsi tidak boleh bisa dibaca orang tanpa akun, atau disebar lewat link download.
  - Yang diganti: pengunjung bisa melihat-lihat repository, `INTERNAL` yang artinya "pengunjung bisa melihat tapi
    tidak bisa download", field `canDownload` dan `downloadBlockedReason`, dan semua presigned download link
    10 menit (upload link tetap ada). User yang benar-benar mau tetap bisa menyimpan apa yang tampil di browser-nya.
    View-only hanya menghilangkan cara yang mudah.

## 2026-11-03

- **Riwayat pengecekan hanya menampilkan cek untuk kode yang ada.** Kode yang salah tidak dicatat.
  - Kenapa: setiap entri audit log butuh submission, dan kode yang salah tidak punya submission. Untuk mencatatnya
    butuh tabel baru.
  - Yang diganti: tidak ada. Ini menjawab pertanyaan terbuka 11 di `docs/api.md`. Seed demo sekarang menambah 3 cek oleh
    Sari, jadi riwayat di dashboard fakultasnya tidak kosong.
- **Reset password memakai kode 6 digit lewat email, bukan link.**
  - Kenapa: memakai ulang kode registrasi: tabel `EmailVerification` yang sama, masa berlaku (15 menit), 5 kali
    percobaan, dan waktu tunggu 60 detik. Jadi tidak perlu migration, dan halaman buatan Davi bekerja seperti
    halaman kode registrasi.
  - Yang diganti: link reset dengan token di draft `docs/api.md`, dan "satu tabel kecil lagi untuk token reset" di
    rencana awal, yang ternyata tidak pernah dibutuhkan (pertanyaan terbuka 12 di `docs/api.md`).
- **Seed dijalankan setiap Docker start.** Container backend menjalankan migration, lalu seed, lalu server.
  - Kenapa: `docker compose up` saja sudah memberi demo yang jalan, dengan test user dan data demo.
  - Yang diganti: menjalankan `npx prisma db seed` secara manual. Setiap start mengembalikan submission demo ke awal
    (data lain tetap ada).
- **Upload link dan download link ditandatangani untuk `MINIO_PUBLIC_URL`.**
  - Kenapa: di dalam Docker, backend menghubungi MinIO di `minio:9000`, tapi browser butuh `localhost:9000`, dan
    alamat itu termasuk bagian dari tanda tangan link.
  - Yang diganti: menandatangani dengan alamat MinIO milik backend sendiri (pertanyaan terbuka 16).
- **Backend sudah jalan di Docker Compose**, di minggu 9.
  - Kenapa: satu perintah menyalakan semuanya, jadi anggota tim tidak perlu install Node dan menjalankan backend
    sendiri.
  - Yang diganti: rencana di minggu 15 ("Whole stack in one docker compose").
- **Alasan revoke disimpan di entri audit log `CODE_REVOKED`** (`details.reason`), bukan di kolom.
  - Kenapa: tidak perlu mengubah skema, dan entri audit sudah mencatat siapa yang me-revoke dan kapan.
  - Yang diganti: tidak ada. `ConfirmationCode` di rencana punya `revokedAt` dan `revokedById`, tapi tidak punya
    tempat untuk alasan.
- **Pemilik dan `ADMIN` bisa men-download file submission di status apa pun**, lewat
  `GET /submissions/:id/files/:fileId/download`. Repository publik hanya menampilkan dan men-download yang
  `VERIFIED`, sesuai access policy.
  - Kenapa: admin harus membaca skripsinya sebelum memverifikasi.
  - Yang diganti: aturan di rencana "Only `VERIFIED` artifacts can be downloaded, whatever the policy", yang
    sekarang hanya berlaku untuk repository publik (pertanyaan terbuka 2).
- **Buat sederhana** (aturan di `CLAUDE.md`): tangani hanya error yang bisa dialami user saat demo, test alur utama
  dan kasus 401/403 yang penting, lewati race condition, rate limit dan input aneh yang jarang, dan jangan tambah
  fitur atau endpoint tanpa bertanya dulu.
  - Kenapa: ini proyek kelas satu semester untuk demo, bukan sistem production.
  - Yang diganti: tidak ada batasan cakupan. Pekerjaan auth sebelum aturan ini juga memperbaiki input aneh dan race
    condition yang jarang.

## 2026-11-01

- **Registrasi dalam dua langkah:** `POST /auth/register` hanya menerima email dan mengirim kode 6 digit.
  `POST /auth/verify-email` menerima kode itu dan password pilihan mahasiswa, lalu mengaktifkan akun.
  - Kenapa: tidak ada password yang disimpan, dan tidak bisa login, sampai mahasiswa membuktikan bahwa dia pemilik
    email itu.
  - Yang diganti: tidak ada. Rencana tidak punya registrasi (frontend lama punya dua akun tetap). Skema mendapat
    tabel `EmailVerification` dan `User.emailVerifiedAt`, dan `passwordHash` menjadi opsional.
- **Hanya email kampus:** mahasiswa daftar dengan alamat `@mail.ugm.ac.id` dan selalu `STUDENT`. Nama, NIM dan
  program studi diisi setelah login pertama, sebelum upload (`PUT /auth/me/profile`). Profil terkunci begitu ada
  submission yang keluar dari `DRAFT`. Setelah itu hanya admin yang bisa mengubahnya.
  - Kenapa: sistem ini hanya untuk UGM, dan data mahasiswa di skripsi yang sudah terverifikasi tidak boleh berubah
    diam-diam.
  - Yang diganti: skema di rencana, di mana `name` wajib. Sekarang `name` opsional sampai profil diisi.
- **Test user memakai UUID dari kontrak API** (Maya, Rizky, Sari di `backend/prisma/seed.js`).
  - Kenapa: dengan begitu login palsu di frontend dan backend sungguhan menunjuk ke user yang sama.
  - Yang diganti: id `fake-*` di `session.ts` milik frontend (akan di-update oleh Davi).
- **Pembagian tugas ditukar:** Arya memegang `backend/`, Davi memegang `frontend/`.
  - Kenapa: keputusan tim di minggu 9.
  - Yang diganti: pembagian di rencana awal (Davi backend, Arya frontend). Pekerjaan mock API berhenti dan tidak
    dilanjutkan, karena frontend langsung memakai backend sungguhan.

## 2026-10-30

- **Nama endpoint diubah dari daftar halaman di rencana** (pertanyaan terbuka 7–10 di `docs/api.md`):
  `POST /submissions/:id/complete` menjadi `/submit` (juga dipakai untuk resubmit). Mengembalikan untuk revisi punya
  endpoint sendiri, `PATCH /submissions/:id/request-revision`. Download dilakukan per file,
  `/artifacts/:id/files/:fileId/download`.
  - Kenapa: satu submission bisa punya beberapa file, dan verifikasi dan revisi adalah aksi yang berbeda.
  - Yang diganti: nama endpoint di daftar halaman rencana.
- **Prisma 5 dikunci di versi 5.22.0.**
  - Kenapa: backend lama memakai Prisma 5, dan upgrade di tengah semester bisa merusak migration di laptop salah
    satu anggota.
  - Yang diganti: tidak ada. Ini mengunci aturan di rencana "Prisma 5, don't upgrade mid-semester" ke satu versi
    yang pasti.
- **Tidak ada halaman 401.** User yang belum login diarahkan ke `/login?from=<page>`, lalu kembali setelah login.
  - Kenapa: redirect itu sudah melakukan hal yang sama.
  - Yang diganti: halaman 401 di daftar halaman rencana.
- **Semua styling di satu theme**, `frontend/src/index.css`, mengikuti tampilan frontend lama sampai PNG dari
  Figma siap (aturan di `CLAUDE.md`).
  - Kenapa: saat desainnya datang, hanya satu file yang berubah.
  - Yang diganti: membuat halaman langsung dari PNG Figma, yang belum siap.
