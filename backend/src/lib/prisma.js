const { PrismaClient } = require("@prisma/client");

// One shared database client for the whole app; import this instead of creating new ones.
const prisma = new PrismaClient();

module.exports = prisma;
