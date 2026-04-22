const cron = require('node-cron');
const axios = require("axios");
const prisma = require("../config/prisma");

async function sendFcmPush({ deviceToken, eventId }) {
  const key = process.env.FCM_SERVER_KEY;
  if (!key) throw new Error("FCM_SERVER_KEY is required for push notifications.");

  // Deep link payload the app will route to ReflectionScreen with this event ID
  const body = {
    to: deviceToken,
    notification: {
      title: "Quick reflection",
      body: "When you’re ready, answer 4 quick questions about that moment.",
    },
    data: {
      deepLink: `tantrumtracker://reflection/${eventId}`,
      eventId,
      screen: "Reflection",
    },
    priority: "high",
  };

  await axios.post("https://fcm.googleapis.com/fcm/send", body, {
    headers: { Authorization: `key=${key}`, "Content-Type": "application/json" },
    timeout: 15000,
  });
}

// Runs every 5 minutes: find events created >= 2h ago and not yet notified
cron.schedule("*/5 * * * *", async () => {
  const now = new Date();
  const cutoff = new Date(now.getTime() - 2 * 60 * 60 * 1000);
  console.log(`Running 2-hour reflection notification job (${now.toLocaleTimeString()}) ...`);

  try {
    const dueEvents = await prisma.tantrumEvent.findMany({
      where: {
        createdAt: { lte: cutoff },
        notifiedAt: null,
        reflection: { is: null },
      },
      take: 50,
      select: { id: true, userId: true },
    });

    for (const evt of dueEvents) {
      const tokens = await prisma.deviceToken.findMany({
        where: { userId: evt.userId },
        select: { token: true },
      });

      for (const t of tokens) {
        try {
          await sendFcmPush({ deviceToken: t.token, eventId: evt.id });
        } catch (e) {
          console.warn("FCM send failed:", e.message);
        }
      }

      await prisma.tantrumEvent.update({ where: { id: evt.id }, data: { notifiedAt: new Date() } });
    }
  } catch (e) {
    console.error("Error during reflection notification job:", e);
  }
});

console.log("Reflection notification job scheduled (runs every 5 minutes).");