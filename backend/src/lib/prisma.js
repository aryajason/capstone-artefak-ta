const { PrismaClient } = require("@prisma/client");

// Satu database client untuk seluruh aplikasi. Import file ini, jangan membuat client baru.
const prisma = new PrismaClient();

module.exports = prisma;
