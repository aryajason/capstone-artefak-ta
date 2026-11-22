const { PrismaClient } = require("@prisma/client");

// Satu database client bersama untuk seluruh aplikasi; import ini, jangan membuat client baru.
const prisma = new PrismaClient();

module.exports = prisma;
