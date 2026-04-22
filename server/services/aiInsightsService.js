const axios = require("axios");
const prisma = require("../config/prisma");
const { encryptText, decryptText } = require("../utils/pgcrypto");
const { auditLog } = require("../middleware/auditLog");

const SYSTEM_PROMPT =
  'You are a pediatric behavioral analyst trained in CBT and ABC (Antecedent-Behavior-Consequence) data collection. Analyze the following tantrum transcript and parent reflection. Identify: (1) behavioral patterns and triggers, (2) emotional trends over time if prior events exist, (3) evidence-based strategies from CBT/ABA behavioral science, (4) a concise clinician-ready summary a pediatrician could read in 2 minutes. Be empathetic, non-judgmental, and grounded in behavioral science.';

function cleanJson(text) {
  if (!text) return null;
  let t = String(text).trim();
  if (t.startsWith("```")) {
    t = t.replace(/^```[a-zA-Z]*\n?/, "").replace(/```$/, "").trim();
  }
  return t;
}

async function callOpenAI({ prompt }) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) throw new Error("OPENAI_API_KEY is required when LLM_PROVIDER=openai");

  const resp = await axios.post(
    "https://api.openai.com/v1/chat/completions",
    {
      model: "gpt-4o",
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: prompt },
      ],
      temperature: 0.3,
      response_format: { type: "json_object" },
    },
    { headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" } }
  );

  return resp.data?.choices?.[0]?.message?.content;
}

async function callAnthropic({ prompt }) {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) throw new Error("ANTHROPIC_API_KEY is required when LLM_PROVIDER=anthropic");

  const resp = await axios.post(
    "https://api.anthropic.com/v1/messages",
    {
      model: "claude-sonnet-4-20250514",
      max_tokens: 1200,
      temperature: 0.3,
      system: SYSTEM_PROMPT,
      messages: [{ role: "user", content: prompt }],
    },
    {
      headers: {
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
        "content-type": "application/json",
      },
    }
  );

  const blocks = resp.data?.content || [];
  const text = blocks.map((b) => (b.type === "text" ? b.text : "")).join("\n");
  return text;
}

async function getEventContext({ userId, tantrumEventId }) {
  const events = await prisma.tantrumEvent.findMany({
    where: { userId },
    orderBy: { recordedAt: "desc" },
    take: 5,
    include: { reflection: true, aiInsight: true },
  });

  const ctx = [];
  for (const e of events) {
    const transcript = await decryptText(e.transcriptEnc);
    const q1 = await decryptText(e.reflection?.q1TriggerEnc);
    const q2 = await decryptText(e.reflection?.q2AftermathEnc);
    const q3 = await decryptText(e.reflection?.q3ChildStateEnc);
    const q4 = await decryptText(e.reflection?.q4ParentResponseEnc);

    ctx.push({
      id: e.id,
      recorded_at: e.recordedAt,
      duration_seconds: e.durationSeconds,
      transcript: transcript || null,
      reflection: e.reflection
        ? {
            q1_trigger: q1 || null,
            q2_aftermath: q2 || null,
            q3_child_state: q3 || null,
            q4_parent_response: q4 || null,
            child_state_tags: e.reflection.childStateTags || [],
            submitted_at: e.reflection.submittedAt,
          }
        : null,
      is_current_event: e.id === tantrumEventId,
    });
  }

  return ctx;
}

async function generateAiInsightsForEvent({ userId, tantrumEventId }) {
  const evt = await prisma.tantrumEvent.findFirst({
    where: { id: tantrumEventId, userId },
    include: { reflection: true },
  });
  if (!evt) throw new Error("Event not found");

  const transcript = await decryptText(evt.transcriptEnc);
  if (!transcript) throw new Error("Transcript missing; cannot analyze");
  if (!evt.reflection) throw new Error("Reflection missing; cannot analyze");

  const q1 = await decryptText(evt.reflection.q1TriggerEnc);
  const q2 = await decryptText(evt.reflection.q2AftermathEnc);
  const q3 = await decryptText(evt.reflection.q3ChildStateEnc);
  const q4 = await decryptText(evt.reflection.q4ParentResponseEnc);

  const recent = await getEventContext({ userId, tantrumEventId });

  const prompt = [
    "Return ONLY valid JSON with these keys:",
    "- patterns (string)",
    "- behavioral_strategies (string)",
    "- emotional_trends (string)",
    "- clinician_summary (string)",
    "",
    "Current event:",
    JSON.stringify(
      {
        tantrum_event_id: tantrumEventId,
        transcript,
        reflection: {
          q1_trigger: q1 || "",
          q2_aftermath: q2 || "",
          q3_child_state: q3 || "",
          q4_parent_response: q4 || "",
          child_state_tags: evt.reflection.childStateTags || [],
        },
      },
      null,
      2
    ),
    "",
    "Prior pattern context (up to 5 most recent events):",
    JSON.stringify(recent, null, 2),
  ].join("\n");

  const provider = (process.env.LLM_PROVIDER || "openai").toLowerCase();
  let raw;
  if (provider === "anthropic") raw = await callAnthropic({ prompt });
  else raw = await callOpenAI({ prompt });

  const cleaned = cleanJson(raw);
  let parsed;
  try {
    parsed = JSON.parse(cleaned);
  } catch (e) {
    throw new Error("LLM returned non-JSON response");
  }

  const patterns = parsed.patterns || "";
  const behavioralStrategies = parsed.behavioral_strategies || "";
  const emotionalTrends = parsed.emotional_trends || "";
  const clinicianSummary = parsed.clinician_summary || "";

  const fullResponseEnc = await encryptText(JSON.stringify(parsed));

  const ai = await prisma.aiInsight.upsert({
    where: { tantrumEventId },
    create: {
      tantrumEventId,
      patternsEnc: patterns ? await encryptText(patterns) : null,
      behavioralStrategiesEnc: behavioralStrategies ? await encryptText(behavioralStrategies) : null,
      emotionalTrendsEnc: emotionalTrends ? await encryptText(emotionalTrends) : null,
      clinicianSummaryEnc: clinicianSummary ? await encryptText(clinicianSummary) : null,
      fullResponseEnc,
    },
    update: {
      patternsEnc: patterns ? await encryptText(patterns) : null,
      behavioralStrategiesEnc: behavioralStrategies ? await encryptText(behavioralStrategies) : null,
      emotionalTrendsEnc: emotionalTrends ? await encryptText(emotionalTrends) : null,
      clinicianSummaryEnc: clinicianSummary ? await encryptText(clinicianSummary) : null,
      fullResponseEnc,
      createdAt: new Date(),
    },
  });

  // Best-effort audit
  await auditLog({
    userId,
    action: "CREATE",
    resource: "ai_insights",
    resourceId: ai.id,
    req: { method: "SYSTEM", originalUrl: "/internal/ai", ip: null, headers: {} },
  });

  return ai;
}

module.exports = { generateAiInsightsForEvent };

