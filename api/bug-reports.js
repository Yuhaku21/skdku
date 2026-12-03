const crypto = require("node:crypto");
const { getSession } = require("../lib/session");
const { redisCommand } = require("../lib/redis");
const { sendJson } = require("../lib/http");
const adminDashboardHandler = require("../lib/admin-dashboard");

const REPORTS_KEY = "ruangskd:bug-reports";
const REPORT_IMAGES_KEY = "ruangskd:bug-report-images";
const MAX_IMAGE_BYTES = 120 * 1024;
const MAX_BODY_BYTES = 180 * 1024;
const MAX_DESCRIPTION_LENGTH = 3000;
const MAX_STORED_REPORTS = 500;
const REPORT_IMAGE_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const APPEND_REPORT_SCRIPT = [
  "redis.call('HSET', KEYS[2], ARGV[2], ARGV[3])",
  "redis.call('LPUSH', KEYS[1], ARGV[1])",
  "if redis.call('LLEN', KEYS[1]) > tonumber(ARGV[4]) then",
  "  local removed = redis.call('RPOP', KEYS[1])",
  "  local report = cjson.decode(removed)",
  "  redis.call('HDEL', KEYS[2], report.imageId)",
  "end",
  "return 1"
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

function sendImage(response, base64) {
  response.statusCode = 200;
  response.setHeader("Content-Type", "image/webp");
  response.setHeader("Cache-Control", "private, no-store");
  response.setHeader("Content-Disposition", "inline");
  response.setHeader("X-Content-Type-Options", "nosniff");
  response.end(Buffer.from(base64, "base64"));
}

async function handleImageRequest(request, response, session) {
  if (!session || session.role !== "admin") {
    sendJson(response, 401, { error: "Hanya admin yang dapat melihat gambar laporan bug." });
    return;
  }
  const imageId = getRequestUrl(request).searchParams.get("image");
  if (!REPORT_IMAGE_PATTERN.test(imageId || "")) {
    sendJson(response, 400, { error: "Referensi gambar laporan tidak valid." });
    return;
  }
  const image = await redisCommand(["HGET", REPORT_IMAGES_KEY, imageId]);
  if (typeof image !== "string") {
    sendJson(response, 404, { error: "Gambar laporan bug tidak ditemukan." });
    return;
  }
  if (!isValidImageData(image)) throw new Error("Data gambar laporan di database tidak valid.");
  sendImage(response, image);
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
      || typeof report.id !== "string" || !REPORT_IMAGE_PATTERN.test(report.id)
      || typeof report.imageId !== "string" || !REPORT_IMAGE_PATTERN.test(report.imageId)
      || typeof report.username !== "string" || typeof report.description !== "string"
      || typeof report.createdAt !== "string") {
      throw new Error("Data laporan bug di database tidak valid.");
    }
    return report;
  });
  sendJson(response, 200, reports);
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
    imageId: crypto.randomUUID(),
    username,
    description,
    createdAt: new Date().toISOString()
  };
  await redisCommand([
    "EVAL",
    APPEND_REPORT_SCRIPT,
    2,
    REPORTS_KEY,
    REPORT_IMAGES_KEY,
    JSON.stringify(report),
    report.imageId,
    imageMatch[1],
    MAX_STORED_REPORTS
  ]);
  sendJson(response, 201, { success: true });
}

module.exports = async function bugReportsHandler(request, response) {
  if (getRequestUrl(request).searchParams.get("action") === "admin-dashboard") {
    await adminDashboardHandler(request, response);
    return;
  }
  if (!["GET", "POST"].includes(request.method)) {
    response.setHeader("Allow", "GET, POST");
    sendJson(response, 405, { error: "Metode tidak diizinkan." });
    return;
  }
  try {
    const session = await getSession(request);
    if (request.method === "GET") {
      if (getRequestUrl(request).searchParams.has("image")) {
        await handleImageRequest(request, response, session);
        return;
      }
      await listReports(response, session);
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
