const crypto = require("node:crypto");
const { getSession } = require("../lib/session");
const { redisCommand } = require("../lib/redis");
const { sendJson } = require("../lib/http");
const adminDashboardHandler = require("../lib/admin-dashboard");

const REPORTS_KEY = "ruangskd:bug-reports";
const MAX_IMAGE_BYTES = 120 * 1024;
const MAX_BODY_BYTES = 180 * 1024;
const MAX_DESCRIPTION_LENGTH = 3000;
const MAX_STORED_REPORTS = 500;
const REPORT_ID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const APPEND_REPORT_SCRIPT = [
  "redis.call('LPUSH', KEYS[1], ARGV[1])",
  "if redis.call('LLEN', KEYS[1]) > tonumber(ARGV[2]) then",
  "  redis.call('RPOP', KEYS[1])",
  "end",
  "return 1"
].join("\n");
const DELETE_REPORT_SCRIPT = [
  "local entries = redis.call('LRANGE', KEYS[1], 0, -1)",
  "for _, entry in ipairs(entries) do",
  "  local report = cjson.decode(entry)",
  "  if report.id == ARGV[1] then",
  "    redis.call('LREM', KEYS[1], 1, entry)",
  "    if type(report.imageId) == 'string' then redis.call('HDEL', KEYS[2], report.imageId) end",
  "    return 1",
  "  end",
  "end",
  "return 0"
].join("\n");

function getRequestUrl(request) {
  return new URL(request.url || "/api/bug-reports", `http://${request.headers.host || "localhost"}`);
}

function isValidImageData(base64) {
  if (typeof base64 !== "string" || !/^[A-Za-z0-9+/]+={0,2}$/.test(base64)) return false;
  const image = Buffer.from(base64, "base64");
  return image.length > 0 && image.length <= MAX_IMAGE_BYTES
    && image.toString("base64") === base64
    && image.toString("ascii", 0, 4) === "RIFF"
    && image.toString("ascii", 8, 12) === "WEBP";
}

async function listReports(response, session) {
  if (!session || session.role !== "admin") {
    sendJson(response, 401, { error: "Hanya admin yang dapat melihat laporan bug." });
    return;
  }
  const entries = await redisCommand(["LRANGE", REPORTS_KEY, 0, MAX_STORED_REPORTS - 1]);
  if (!Array.isArray(entries)) throw new Error("Format data laporan bug di database tidak valid.");
  const reports = entries.map((entry) => {
    const report = JSON.parse(entry);
    if (!report || typeof report !== "object" || Array.isArray(report)
      || typeof report.id !== "string" || !REPORT_ID_PATTERN.test(report.id)
      || typeof report.username !== "string" || typeof report.description !== "string"
      || typeof report.createdAt !== "string") {
      throw new Error("Data laporan bug di database tidak valid.");
    }
    return {
      id: report.id,
      username: report.username,
      description: report.description,
      createdAt: report.createdAt
    };
  });
  sendJson(response, 200, reports);
}

async function getReportCount(response, session) {
  if (!session || session.role !== "admin") {
    sendJson(response, 401, { error: "Hanya admin yang dapat melihat jumlah laporan bug." });
    return;
  }
  const count = await redisCommand(["LLEN", REPORTS_KEY]);
  if (!Number.isSafeInteger(count) || count < 0) {
    throw new Error("Jumlah laporan bug di database tidak valid.");
  }
  sendJson(response, 200, { count });
}

async function deleteReport(request, response, session) {
  if (!session || session.role !== "admin") {
    sendJson(response, 401, { error: "Hanya admin yang dapat menghapus laporan bug." });
    return;
  }
  const reportId = getRequestUrl(request).searchParams.get("id");
  if (!REPORT_ID_PATTERN.test(reportId || "")) {
    sendJson(response, 400, { error: "ID laporan bug tidak valid." });
    return;
  }
  const deleted = await redisCommand([
    "EVAL",
    DELETE_REPORT_SCRIPT,
    2,
    REPORTS_KEY,
    "ruangskd:bug-report-images",
    reportId
  ]);
  if (deleted !== 1) {
    sendJson(response, 404, { error: "Laporan bug tidak ditemukan." });
    return;
  }
  sendJson(response, 200, { success: true });
}

function getDiscordWebhookUrl() {
  const configuredUrl = process.env.DISCORD_BUG_REPORT_WEBHOOK_URL;
  if (!configuredUrl) {
    const error = new Error("Webhook laporan bug belum dikonfigurasi di environment server.");
    error.statusCode = 503;
    throw error;
  }
  let webhookUrl;
  try {
    webhookUrl = new URL(configuredUrl);
  } catch {
    webhookUrl = null;
  }
  if (!webhookUrl || webhookUrl.protocol !== "https:"
    || !["discord.com", "discordapp.com"].includes(webhookUrl.hostname)
    || !/^\/api\/webhooks\/\d+\/[^/]+\/?$/.test(webhookUrl.pathname)) {
    const error = new Error("Konfigurasi webhook laporan bug tidak valid.");
    error.statusCode = 503;
    throw error;
  }
  webhookUrl.searchParams.set("wait", "true");
  return webhookUrl.toString();
}

async function sendDiscordBugReport(report, imageBase64) {
  const webhookUrl = getDiscordWebhookUrl();
  const image = Buffer.from(imageBase64, "base64");
  const formData = new FormData();
  formData.set("payload_json", JSON.stringify({
    allowed_mentions: { parse: [] },
    embeds: [{
      title: `Laporan bug dari ${report.username}`,
      description: report.description,
      color: 0x6254d9,
      timestamp: report.createdAt,
      image: { url: "attachment://laporan-bug.webp" }
    }]
  }));
  formData.set("files[0]", new Blob([image], { type: "image/webp" }), "laporan-bug.webp");

  let response;
  try {
    response = await fetch(webhookUrl, { method: "POST", body: formData, redirect: "error" });
  } catch (error) {
    console.error("Webhook Discord laporan bug tidak dapat dijangkau:", error.name || "Error");
    const webhookError = new Error("Laporan gagal dikirim ke Discord. Coba lagi.");
    webhookError.statusCode = 502;
    throw webhookError;
  }
  if (!response.ok) {
    const error = new Error(`Webhook Discord menolak laporan bug (HTTP ${response.status}).`);
    error.statusCode = 502;
    throw error;
  }
}

async function createReport(request, response, session) {
  if (!session || session.role !== "user" || !session.email) {
    sendJson(response, 401, { error: "Masuk sebagai pengguna untuk mengirim laporan bug." });
    return;
  }
  if (!/^application\/json(?:\s*;|$)/i.test(request.headers["content-type"] || "")) {
    sendJson(response, 400, { error: "Gunakan Content-Type application/json." });
    return;
  }
  const payload = request.body;
  if (!payload || typeof payload !== "object" || Array.isArray(payload)
    || Buffer.byteLength(JSON.stringify(payload), "utf8") > MAX_BODY_BYTES) {
    sendJson(response, 400, { error: "Data laporan tidak valid atau terlalu besar." });
    return;
  }
  const description = typeof payload.description === "string" ? payload.description.trim() : "";
  const imageMatch = typeof payload.image === "string"
    ? payload.image.match(/^data:image\/webp;base64,([A-Za-z0-9+/]+={0,2})$/)
    : null;
  if (!description || description.length > MAX_DESCRIPTION_LENGTH
    || !imageMatch || !isValidImageData(imageMatch[1])) {
    sendJson(response, 400, {
      error: "Deskripsi wajib diisi (maksimal 3000 karakter) dan gambar WebP maksimal 120 KB harus disertakan."
    });
    return;
  }
  const username = typeof session.name === "string" ? session.name.trim() : "";
  if (!username || username.length > 80) {
    sendJson(response, 400, { error: "Nama pengguna pada sesi tidak valid." });
    return;
  }

  const report = {
    id: crypto.randomUUID(),
    username,
    description,
    createdAt: new Date().toISOString()
  };
  await sendDiscordBugReport(report, imageMatch[1]);
  await redisCommand([
    "EVAL",
    APPEND_REPORT_SCRIPT,
    1,
    REPORTS_KEY,
    JSON.stringify(report),
    MAX_STORED_REPORTS
  ]);
  sendJson(response, 201, { success: true });
}

module.exports = async function bugReportsHandler(request, response) {
  if (getRequestUrl(request).searchParams.get("action") === "admin-dashboard") {
    await adminDashboardHandler(request, response);
    return;
  }
  if (!["GET", "POST", "DELETE"].includes(request.method)) {
    response.setHeader("Allow", "GET, POST, DELETE");
    sendJson(response, 405, { error: "Metode tidak diizinkan." });
    return;
  }
  try {
    const session = await getSession(request);
    if (request.method === "GET") {
      if (getRequestUrl(request).searchParams.get("count") === "1") {
        await getReportCount(response, session);
        return;
      }
      await listReports(response, session);
      return;
    }
    if (request.method === "DELETE") {
      await deleteReport(request, response, session);
      return;
    }
    await createReport(request, response, session);
  } catch (error) {
    if (error.statusCode && error.statusCode < 600) {
      sendJson(response, error.statusCode, { error: error.message });
      return;
    }
    console.error("API laporan bug gagal:", error);
    sendJson(response, 500, { error: "Laporan bug tidak dapat diproses saat ini." });
  }
};
