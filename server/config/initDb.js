const prisma = require("./prisma");

async function initDb() {
  // Ensure required extensions exist.
  // Prisma schema doesn't declare extensions; this is a lightweight runtime guard.
  await prisma.$executeRawUnsafe('CREATE EXTENSION IF NOT EXISTS "pgcrypto";');
}

module.exports = { initDb };

