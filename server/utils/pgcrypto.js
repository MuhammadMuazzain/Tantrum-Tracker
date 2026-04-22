const prisma = require("../config/prisma");

function requireEncryptionKey() {
  const key = process.env.ENCRYPTION_KEY;
  if (!key) {
    throw new Error("ENCRYPTION_KEY is required for PHI encryption/decryption.");
  }
  return key;
}

async function encryptText(plaintext) {
  if (plaintext === null || plaintext === undefined) return null;
  const key = requireEncryptionKey();
  const rows = await prisma.$queryRaw`
    SELECT pgp_sym_encrypt(${String(plaintext)}, ${key}) AS ct
  `;
  return rows?.[0]?.ct ?? null;
}

async function decryptText(ciphertextBytes) {
  if (!ciphertextBytes) return null;
  const key = requireEncryptionKey();
  const rows = await prisma.$queryRaw`
    SELECT pgp_sym_decrypt(${ciphertextBytes}::bytea, ${key}) AS pt
  `;
  return rows?.[0]?.pt ?? null;
}

module.exports = { encryptText, decryptText };

