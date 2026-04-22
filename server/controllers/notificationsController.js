const prisma = require("../config/prisma");
const { auditLog } = require("../middleware/auditLog");

exports.registerDeviceToken = async (req, res, next) => {
  try {
    const { token, platform } = req.body || {};
    if (!token) return res.status(400).json({ success: false, message: "token required" });

    const saved = await prisma.deviceToken.upsert({
      where: { userId_token: { userId: req.user.id, token: String(token) } },
      create: { userId: req.user.id, token: String(token), platform: platform ? String(platform) : null },
      update: { lastSeenAt: new Date(), platform: platform ? String(platform) : null },
    });

    await auditLog({ userId: req.user.id, action: "CREATE", resource: "device_tokens", resourceId: saved.id, req });

    return res.json({ success: true });
  } catch (e) {
    return next(e);
  }
};

