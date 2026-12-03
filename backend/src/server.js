const app = require("./app");
const { ensureBucket } = require("./services/storage");

// Tanpa secret ini tidak ada yang bisa login, jadi berhenti sekarang dengan pesan yang jelas.
if (!process.env.JWT_SECRET) {
  console.error("JWT_SECRET is missing. Copy backend/.env.example to backend/.env.");
  process.exit(1);
}

// Upload butuh bucket, jadi pastikan bucket sudah ada sebelum menerima request.
ensureBucket()
  .then(() => {
    const PORT = process.env.PORT || 3000;
    app.listen(PORT, () => {
      console.log(`Backend running on http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error("Can't reach MinIO. Run: docker compose up -d");
    console.error(err.message || err.code);
    process.exit(1);
  });
