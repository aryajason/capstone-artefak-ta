require("dotenv").config({ quiet: true });
const express = require("express");
const cors = require("cors");
const prisma = require("./lib/prisma");
const { notFound, errorHandler } = require("./middleware/errors");
const authRoutes = require("./routes/auth");
const adminRoutes = require("./routes/admin");
const submissionRoutes = require("./routes/submissions");
const verificationRoutes = require("./routes/verification");
const artifactRoutes = require("./routes/artifacts");
const advisorRoutes = require("./routes/advisors");

const app = express();
app.use(cors({ origin: process.env.FRONTEND_URL }));
app.use(express.json());

app.get("/health", async (req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({ status: "ok", database: "ok" });
  } catch (err) {
    console.error("Health check failed:", err.message);
    res.status(503).json({ status: "error", database: "unreachable" });
  }
});

app.use("/auth", authRoutes);
app.use("/admin", adminRoutes);
app.use("/submissions", submissionRoutes);
app.use("/verification", verificationRoutes);
app.use("/artifacts", artifactRoutes);
app.use("/advisors", advisorRoutes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
