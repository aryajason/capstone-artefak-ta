const app = require("./app");
const { ensureBucket } = require("./services/storage");

// Without this secret nobody could log in, so stop now with a clear message.
if (!process.env.JWT_SECRET) {
  console.error("JWT_SECRET is missing. Copy backend/.env.example to backend/.env.");
  process.exit(1);
}

// Uploads need the bucket, so make sure it exists before accepting requests.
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
