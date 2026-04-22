const prisma = require("../config/prisma");

async function auditLog({ userId, action, resource, resourceId, req }) {
  try {
    await prisma.auditLog.create({
      data: {
        userId: userId || null,
        action,
        resource,
        resourceId: resourceId || null,
        method: req.method,
        path: req.originalUrl || req.path,
        ip: req.ip,
        userAgent: req.headers["user-agent"] || null,
      },
    });
  } catch (e) {
    // Never fail the request due to audit logging
    console.warn("Audit log write failed:", e.message);
  }
}

module.exports = { auditLog };

