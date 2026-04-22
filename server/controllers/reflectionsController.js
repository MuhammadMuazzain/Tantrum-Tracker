const prisma = require("../config/prisma");
const { encryptText } = require("../utils/pgcrypto");
const { auditLog } = require("../middleware/auditLog");
const { generateAiInsightsForEvent } = require("../services/aiInsightsService");

exports.submit = async (req, res, next) => {
  try {
    const { tantrumEventId, q1_trigger, q2_aftermath, q3_child_state, q4_parent_response, child_state_tags } = req.body || {};
    if (!tantrumEventId) return res.status(400).json({ success: false, message: "tantrumEventId required" });

    const evt = await prisma.tantrumEvent.findFirst({ where: { id: tantrumEventId, userId: req.user.id } });
    if (!evt) return res.status(404).json({ success: false, message: "Event not found" });

    const reflection = await prisma.reflection.upsert({
      where: { tantrumEventId },
      create: {
        tantrumEventId,
        q1TriggerEnc: q1_trigger ? await encryptText(q1_trigger) : null,
        q2AftermathEnc: q2_aftermath ? await encryptText(q2_aftermath) : null,
        q3ChildStateEnc: q3_child_state ? await encryptText(Array.isArray(q3_child_state) ? q3_child_state.join(", ") : q3_child_state) : null,
        q4ParentResponseEnc: q4_parent_response ? await encryptText(q4_parent_response) : null,
        childStateTags: Array.isArray(child_state_tags) ? child_state_tags.map(String) : [],
      },
      update: {
        q1TriggerEnc: q1_trigger ? await encryptText(q1_trigger) : null,
        q2AftermathEnc: q2_aftermath ? await encryptText(q2_aftermath) : null,
        q3ChildStateEnc: q3_child_state ? await encryptText(Array.isArray(q3_child_state) ? q3_child_state.join(", ") : q3_child_state) : null,
        q4ParentResponseEnc: q4_parent_response ? await encryptText(q4_parent_response) : null,
        childStateTags: Array.isArray(child_state_tags) ? child_state_tags.map(String) : [],
        submittedAt: new Date(),
      },
    });

    await auditLog({ userId: req.user.id, action: "CREATE", resource: "reflections", resourceId: reflection.id, req });

    // Kick off AI analysis (sync for MVP)
    await generateAiInsightsForEvent({ userId: req.user.id, tantrumEventId });

    return res.status(201).json({ success: true, reflection: { id: reflection.id, tantrumEventId, submittedAt: reflection.submittedAt } });
  } catch (e) {
    return next(e);
  }
};

