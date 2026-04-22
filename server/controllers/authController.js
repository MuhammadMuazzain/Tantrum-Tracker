const bcrypt = require("bcryptjs");
const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const prisma = require("../config/prisma");
const { auditLog } = require("../middleware/auditLog");

function requireEnv(name) {
  const v = process.env[name];
  if (!v) throw new Error(`${name} is required`);
  return v;
}

function signAccessToken(user) {
  const secret = requireEnv("JWT_SECRET");
  return jwt.sign({ email: user.email }, secret, { subject: user.id, expiresIn: "15m" });
}

function signRefreshToken(user) {
  const secret = requireEnv("JWT_REFRESH_SECRET");
  const jti = crypto.randomBytes(16).toString("hex");
  const token = jwt.sign({ jti }, secret, { subject: user.id, expiresIn: "30d" });
  const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
  return { token, tokenHash };
}

exports.register = async (req, res, next) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) return res.status(400).json({ success: false, message: "email and password required" });

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await prisma.user.create({ data: { email: String(email).toLowerCase(), passwordHash } });

    await auditLog({ userId: user.id, action: "CREATE", resource: "users", resourceId: user.id, req });

    const accessToken = signAccessToken(user);
    const { token: refreshToken, tokenHash } = signRefreshToken(user);
    await prisma.refreshToken.create({ data: { userId: user.id, tokenHash } });

    return res.status(201).json({ success: true, accessToken, refreshToken });
  } catch (e) {
    if (e.code === "P2002") return res.status(409).json({ success: false, message: "Email already exists" });
    return next(e);
  }
};

exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) return res.status(400).json({ success: false, message: "email and password required" });

    const user = await prisma.user.findUnique({ where: { email: String(email).toLowerCase() } });
    if (!user) return res.status(401).json({ success: false, message: "Invalid credentials" });

    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) return res.status(401).json({ success: false, message: "Invalid credentials" });

    await auditLog({ userId: user.id, action: "READ", resource: "users", resourceId: user.id, req });

    const accessToken = signAccessToken(user);
    const { token: refreshToken, tokenHash } = signRefreshToken(user);
    await prisma.refreshToken.create({ data: { userId: user.id, tokenHash } });

    return res.json({ success: true, accessToken, refreshToken });
  } catch (e) {
    return next(e);
  }
};

exports.refresh = async (req, res, next) => {
  try {
    const { refreshToken } = req.body || {};
    if (!refreshToken) return res.status(400).json({ success: false, message: "refreshToken required" });

    const secret = requireEnv("JWT_REFRESH_SECRET");
    let payload;
    try {
      payload = jwt.verify(refreshToken, secret);
    } catch {
      return res.status(401).json({ success: false, message: "Invalid refresh token" });
    }

    const userId = payload.sub;
    const tokenHash = crypto.createHash("sha256").update(refreshToken).digest("hex");

    const existing = await prisma.refreshToken.findFirst({
      where: { userId, tokenHash, revokedAt: null },
      orderBy: { createdAt: "desc" },
    });
    if (!existing) return res.status(401).json({ success: false, message: "Refresh token revoked" });

    // Rotate
    await prisma.refreshToken.update({ where: { id: existing.id }, data: { revokedAt: new Date() } });

    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) return res.status(401).json({ success: false, message: "User not found" });

    const accessToken = signAccessToken(user);
    const { token: newRefreshToken, tokenHash: newHash } = signRefreshToken(user);
    await prisma.refreshToken.create({ data: { userId: user.id, tokenHash: newHash } });

    await auditLog({ userId: user.id, action: "READ", resource: "refresh_tokens", resourceId: existing.id, req });

    return res.json({ success: true, accessToken, refreshToken: newRefreshToken });
  } catch (e) {
    return next(e);
  }
};

exports.logout = async (req, res, next) => {
  try {
    const { refreshToken } = req.body || {};
    if (!refreshToken) return res.json({ success: true });

    const tokenHash = crypto.createHash("sha256").update(refreshToken).digest("hex");
    await prisma.refreshToken.updateMany({ where: { tokenHash, revokedAt: null }, data: { revokedAt: new Date() } });

    return res.json({ success: true });
  } catch (e) {
    return next(e);
  }
};

exports.me = async (req, res, next) => {
  try {
    const user = await prisma.user.findUnique({ where: { id: req.user.id }, select: { id: true, email: true, createdAt: true } });
    await auditLog({ userId: req.user.id, action: "READ", resource: "users", resourceId: req.user.id, req });
    return res.json({ success: true, user });
  } catch (e) {
    return next(e);
  }
};

