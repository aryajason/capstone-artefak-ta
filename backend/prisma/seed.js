const path = require("node:path");
require("dotenv").config({ path: path.join(__dirname, "..", ".env"), quiet: true });
const prisma = require("../src/lib/prisma");
const { hashPassword } = require("../src/services/password");

// The 3 test users, with the ids from docs/api.md. These passwords are for local development only.
const testUsers = [
  {
    id: "7b1e4c2a-5d3f-4e8a-9c21-0f6d8b3a2e11",
    email: "maya@mail.ugm.ac.id",
    password: "maya-password-123",
    name: "Maya Chen",
    role: "STUDENT",
    studentNumber: "22/498765/PA/21456",
    programme: "Computer Science",
  },
  {
    id: "c4a7e9d2-1b6f-4a3e-8d50-2e9f7c1b6a04",
    email: "rizky@ugm.ac.id",
    password: "rizky-password-123",
    name: "Rizky Pratama",
    role: "ADMIN",
    studentNumber: null,
    programme: null,
  },
  {
    id: "e9d13b7f-4c2a-4f81-b6e5-7a0c3d9e1f28",
    email: "sari@ugm.ac.id",
    password: "sari-password-123",
    name: "Sari Wulandari",
    role: "FACULTY_ADMIN",
    studentNumber: null,
    programme: null,
  },
];

async function seed() {
  if (process.env.NODE_ENV === "production") {
    throw new Error("The seed has known passwords, so it refuses to run in production.");
  }
  for (const { password, ...user } of testUsers) {
    const fields = { ...user, passwordHash: await hashPassword(password), emailVerifiedAt: new Date() };
    await prisma.user.upsert({ where: { email: user.email }, create: fields, update: fields });
  }
}

if (require.main === module) {
  seed()
    .then(() => console.log(`Seeded ${testUsers.length} test users.`))
    .catch((err) => {
      console.error(err.message);
      process.exitCode = 1;
    })
    .finally(() => prisma.$disconnect());
}

module.exports = { seed };
