const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();
const minioService = require("../services/minio.service");
const emailService = require("../services/email.service");
const crypto = require("crypto");

exports.requestUploadUrl = async (req, res) => {
  try {
    const { fileName, fileType } = req.body;
    const url = await minioService.getUploadPresignedUrl(fileName, fileType);
    res.json({ uploadUrl: url, fileKey: fileName });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.submitMetadata = async (req, res) => {
  try {
    const { title, abstract, topic, keywords, year, advisor, fileKey } = req.body;
    
    const techDictionary = ["React", "Node.js", "Python", "Prisma", "PostgreSQL", "MinIO", "Docker"];
    const extractedTechs = techDictionary.filter(tech => 
      abstract.toLowerCase().includes(tech.toLowerCase())
    );

    const artifact = await prisma.artifact.create({
      data: {
        title, abstract, topic, keywords, year, advisor, fileKey,
        technologies: extractedTechs,
        studentId: req.user.id,
        status: "SUBMITTED" 
      }
    });
    res.status(201).json(artifact);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.verifyArtifact = async (req, res) => {
  try {
    const { artifactId, newStatus, changes } = req.body;
    const artifact = await prisma.artifact.findUnique({ 
      where: { id: artifactId }, include: { student: true } 
    });

    await prisma.auditLog.create({
      data: {
        artifactId,
        adminId: req.user.id,
        oldStatus: artifact.status,
        newStatus,
        changes: JSON.stringify(changes)
      }
    });

    await prisma.artifact.update({
      where: { id: artifactId },
      data: { status: newStatus }
    });

    if (newStatus === "VERIFIED") {
      const code = crypto.randomBytes(4).toString("hex").toUpperCase();
      await prisma.confirmationCode.create({
        data: { code, artifactId }
      });
      await emailService.sendConfirmationEmail(req.user.email, artifact.title, code);
    }

    res.json({ message: "Verification completed and logged." });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.checkConfirmationCode = async (req, res) => {
  try {
    const { code } = req.params;
    const confirmation = await prisma.confirmationCode.findUnique({
      where: { code },
      include: { artifact: { include: { student: true } } }
    });

    if (!confirmation || !confirmation.isValid) {
      return res.status(404).json({ error: "Code is invalid or has been revoked." });
    }
    res.json(confirmation);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.searchArtifacts = async (req, res) => {
  try {
    const { topic, year, keyword } = req.query;
    const artifacts = await prisma.artifact.findMany({
      where: {
        status: "VERIFIED", 
        ...(topic && { topic: { contains: topic, mode: "insensitive" } }),
        ...(year && { year: parseInt(year) }),
        ...(keyword && { keywords: { has: keyword } })
      }
    });
    res.json(artifacts);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getRecommendations = async (req, res) => {
  try {
    const { artifactId } = req.params;
    const source = await prisma.artifact.findUnique({ where: { id: artifactId } });
    
    const recommendations = await prisma.artifact.findMany({
      where: {
        id: { not: artifactId },
        status: "VERIFIED",
        OR: [
          { topic: source.topic },
          { technologies: { hasSome: source.technologies } }
        ]
      },
      take: 5
    });
    res.json(recommendations);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getAnalytics = async (req, res) => {
  try {
    const trends = await prisma.artifact.groupBy({
      by: ['topic'],
      _count: { topic: true },
      orderBy: { _count: { topic: 'desc' } },
      take: 10
    });
    res.json(trends);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};