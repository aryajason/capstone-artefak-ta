const express = require("express");
const prisma = require("../lib/prisma");
const { AppError } = require("../lib/errors");
const { requireAuth } = require("../middleware/auth");
const storage = require("../services/storage");
const { toArtifact } = require("../presenters/artifact");
const { validateArtifactFilters } = require("../validators/submissions");

const INCLUDE_ARTIFACT = { student: true, files: { orderBy: { uploadedAt: "asc" } }, code: true };

const router = express.Router();

// Semua role harus login. Tidak ada pengunjung tanpa login.
router.use(requireAuth);

// Hanya artefak terverifikasi. PUBLIC dan INTERNAL: semua user yang login. PRIVATE: hanya pemilik dan admin.
function visibleTo(user) {
  if (user.role === "ADMIN") return { status: "VERIFIED" };
  return { status: "VERIFIED", OR: [{ accessPolicy: { in: ["PUBLIC", "INTERNAL"] } }, { studentId: user.id }] };
}

// Artefak yang belum terverifikasi dan yang tidak boleh diakses sama-sama dijawab 404.
// Jadi orang tidak bisa tahu bahwa artefak yang disembunyikan itu ada.
async function loadArtifact(req) {
  const artifact = await prisma.submission.findFirst({
    where: { id: req.params.id, ...visibleTo(req.user) },
    include: INCLUDE_ARTIFACT,
  });
  if (!artifact) throw new AppError(404, "NOT_FOUND", "This artifact doesn't exist.");
  return artifact;
}

router.get("/", async (req, res) => {
  const { q, year, sort, page, pageSize } = validateArtifactFilters(req.query);
  const contains = { contains: q, mode: "insensitive" };
  const where = {
    AND: [
      visibleTo(req.user),
      ...(year ? [{ year }] : []),
      // Keyword hanya cocok kalau utuh, persis seperti yang diketik atau dalam huruf kecil.
      ...(q
        ? [
            {
              OR: [
                { title: contains },
                { abstract: contains },
                { advisor: contains },
                { student: { name: contains } },
                { keywords: { hasSome: [q, q.toLowerCase()] } },
              ],
            },
          ]
        : []),
    ],
  };

  const [total, artifacts] = await prisma.$transaction([
    prisma.submission.count({ where }),
    prisma.submission.findMany({
      where,
      include: INCLUDE_ARTIFACT,
      orderBy: sort === "title" ? { title: "asc" } : { code: { createdAt: "desc" } },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
  ]);
  res.json({ items: artifacts.map((artifact) => toArtifact(artifact)), page, pageSize, total });
});

router.get("/:id", async (req, res) => {
  res.json(toArtifact(await loadArtifact(req)));
});

// Hanya untuk dilihat: PDF skripsi ditampilkan di halaman, tidak pernah diberikan sebagai link. Dataset dan
// source code hanya untuk pemilik dan admin (GET /submissions/:id/files/:fileId/download).
router.get("/:id/files/:fileId/view", async (req, res) => {
  const artifact = await loadArtifact(req);
  const file = artifact.files.find((candidate) => candidate.id === req.params.fileId);
  if (!file) throw new AppError(404, "NOT_FOUND", "This file doesn't exist.");
  if (file.kind !== "DOCUMENT") {
    throw new AppError(403, "FORBIDDEN", "Only the thesis PDF can be viewed.");
  }
  await storage.viewPdf(res, file, req.user);
});

module.exports = router;
