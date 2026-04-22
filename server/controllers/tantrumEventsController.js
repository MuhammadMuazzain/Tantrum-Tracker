const { v4: uuidv4 } = require("uuid");
const prisma = require("../config/prisma");
const { putAudioObject, getAudioPresignedUrl } = require("../services/objectStorage");
const { transcribeAudio } = require("../services/transcriptionService");
const { encryptText, decryptText } = require("../utils/pgcrypto");
const { auditLog } = require("../middleware/auditLog");

exports.create = async (req, res, next) => {
  try {
    if (!req.file?.buffer) {
      return res.status(400).json({ success: false, message: "Missing audio file" });
    }

    const durationSeconds = Number(req.body?.durationSeconds || 0);
    const recordedAt = req.body?.recordedAt ? new Date(req.body.recordedAt) : new Date();

    const ext = (req.file.originalname || "audio.m4a").split(".").pop() || "m4a";
    const key = `tantrums/${req.user.id}/${uuidv4()}.${ext}`;

    await putAudioObject({ key, body: req.file.buffer, contentType: req.file.mimetype });

    const transcript = await transcribeAudio({ audioBuffer: req.file.buffer, filename: req.file.originalname || "audio.m4a" });
    const transcriptEnc = transcript ? await encryptText(transcript) : null;

    const evt = await prisma.tantrumEvent.create({
      data: {
        userId: req.user.id,
        audioKey: key,
        transcriptEnc,
        recordedAt,
        durationSeconds: Number.isFinite(durationSeconds) ? Math.max(0, Math.round(durationSeconds)) : 0,
      },
    });

    await auditLog({ userId: req.user.id, action: "CREATE", resource: "tantrum_events", resourceId: evt.id, req });

    return res.status(201).json({ success: true, tantrumEvent: { id: evt.id, recordedAt: evt.recordedAt, durationSeconds: evt.durationSeconds } });
  } catch (e) {
    return next(e);
  }
};

exports.list = async (req, res, next) => {
  try {
    const events = await prisma.tantrumEvent.findMany({
      where: { userId: req.user.id },
      orderBy: { recordedAt: "desc" },
      take: 50,
      select: { id: true, recordedAt: true, durationSeconds: true, createdAt: true, notifiedAt: true },
    });
    await auditLog({ userId: req.user.id, action: "READ", resource: "tantrum_events", resourceId: null, req });
    return res.json({ success: true, tantrumEvents: events });
  } catch (e) {
    return next(e);
  }
};

exports.getById = async (req, res, next) => {
  try {
    const evt = await prisma.tantrumEvent.findFirst({
      where: { id: req.params.id, userId: req.user.id },
      include: { reflection: true, aiInsight: true },
    });
    if (!evt) return res.status(404).json({ success: false, message: "Not found" });

    const transcript = await decryptText(evt.transcriptEnc);

    await auditLog({ userId: req.user.id, action: "READ", resource: "tantrum_events", resourceId: evt.id, req });

    return res.json({
      success: true,
      tantrumEvent: {
        id: evt.id,
        recordedAt: evt.recordedAt,
        durationSeconds: evt.durationSeconds,
        transcript,
        reflectionSubmittedAt: evt.reflection?.submittedAt || null,
        aiInsightCreatedAt: evt.aiInsight?.createdAt || null,
      },
    });
  } catch (e) {
    return next(e);
  }
};

exports.getAudioUrl = async (req, res, next) => {
  try {
    const evt = await prisma.tantrumEvent.findFirst({
      where: { id: req.params.id, userId: req.user.id },
      select: { id: true, audioKey: true },
    });
    if (!evt) return res.status(404).json({ success: false, message: "Not found" });

    const url = await getAudioPresignedUrl({ key: evt.audioKey, expiresInSeconds: 3600 });

    await auditLog({ userId: req.user.id, action: "READ", resource: "tantrum_events_audio", resourceId: evt.id, req });

    return res.json({ success: true, url, expiresInSeconds: 3600 });
  } catch (e) {
    return next(e);
  }
};

