const crypto = require("node:crypto");
const { getSession } = require("../lib/session");
const { redisCommand } = require("../lib/redis");
const { sendJson } = require("../lib/http");
const { getRankProgress } = require("../lib/rank-xp");

const XP_TOTALS_KEY = "ruangskd:xp:totals";
const XP_HISTORY_PREFIX = "ruangskd:xp:history:";

function getHistoryKey(email) {
  const digest = crypto.createHash("sha256").update(email).digest("hex");
  return `${XP_HISTORY_PREFIX}${digest}`;
}

module.exports = async function rankHandler(request, response) {
  if (request.method !== "GET") {
    response.setHeader("Allow", "GET");
    sendJson(response, 405, { error: "Metode tidak diizinkan." });
    return;
  }

  try {
    const session = await getSession(request);
    if (!session || session.role !== "user" || !session.email) {
      sendJson(response, 401, { error: "Masuk sebagai pengguna untuk melihat rank dan XP." });
      return;
    }
    const historyKey = getHistoryKey(session.email);
    const [storedTotal, storedHistory] = await Promise.all([
      redisCommand(["HGET", XP_TOTALS_KEY, session.email]),
      redisCommand(["LRANGE", historyKey, 0, 19])
    ]);
    const totalXp = storedTotal === null ? 0 : Number(storedTotal);
    if (!Number.isSafeInteger(totalXp) || totalXp < 0 || !Array.isArray(storedHistory)) {
      throw new Error("Data rank dan XP tidak valid.");
    }
    const history = storedHistory.map((entry) => {
      const item = JSON.parse(entry);
      if (!item || typeof item.id !== "string" || typeof item.test !== "string"
        || !Number.isSafeInteger(item.score) || !Number.isSafeInteger(item.maxScore)
        || !Number.isSafeInteger(item.xpAwarded) || typeof item.completedAt !== "string") {
        throw new Error("Riwayat XP tidak valid.");
      }
      return {
        id: item.id,
        test: item.test,
        score: item.score,
        maxScore: item.maxScore,
        xpAwarded: item.xpAwarded,
        completedAt: item.completedAt
      };
    });
    sendJson(response, 200, { totalXp, ...getRankProgress(totalXp), history });
  } catch (error) {
    if (error.statusCode && error.statusCode < 600) {
      sendJson(response, error.statusCode, { error: error.message });
      return;
    }
    console.error("API rank gagal:", error);
    sendJson(response, 500, { error: "Data rank dan XP tidak dapat dimuat saat ini." });
  }
};
