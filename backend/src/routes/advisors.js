const express = require("express");
const prisma = require("../lib/prisma");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();

// Daftar dosen pembimbing untuk dropdown di form upload. Semua role yang login boleh membacanya.
router.get("/", requireAuth, async (req, res) => {
  const items = await prisma.advisor.findMany({ select: { id: true, name: true }, orderBy: { name: "asc" } });
  res.json({ items });
});

module.exports = router;
