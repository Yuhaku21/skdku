const { getSession } = require("../lib/session");
const { redisCommand } = require("../lib/redis");
const { QUESTION_IMAGE_KEYS } = require("../lib/question-bank");
const { sendJson } = require("../lib/http");

function readRequestUrl(request) {
  return new URL(request.url || "/api/question-image", `http://${request.headers.host || "localhost"}`);
}

function sendImage(response, statusCode, body) {
  response.setHeader("Content-Type", "image/webp");
  response.setHeader("Cache-Control", statusCode === 200 ? "private, max-age=3600" : "no-store");
  response.setHeader("X-Content-Type-Options", "nosniff");
  response.statusCode = statusCode;
  response.end(body);
}

module.exports = async function questionImageHandler(request, response) {
  if (request.method !== "GET") {
    response.setHeader("Allow", "GET");
    sendJson(response, 405, { error: "Metode tidak diizinkan." });
    return;
  }
  try {
    const session = await getSession(request);
    if (!session || !["user", "admin"].includes(session.role)) {
      sendJson(response, 401, { error: "Masuk terlebih dahulu untuk melihat gambar soal." });
      return;
    }
    const url = readRequestUrl(request);
    const collection = url.searchParams.get("collection");
    const subject = url.searchParams.get("subject");
    const id = url.searchParams.get("id");
    const slot = url.searchParams.get("slot");
    if (!Object.prototype.hasOwnProperty.call(QUESTION_IMAGE_KEYS, collection) || subject !== "TIU"
      || typeof id !== "string" || !/^[A-Za-z0-9._-]{1,80}$/.test(id)
      || !["question", "option-0", "option-1", "option-2", "option-3", "option-4"].includes(slot)) {
      sendJson(response, 400, { error: "Referensi gambar soal tidak valid." });
      return;
    }
    const stored = await redisCommand([
      "HGET",
      QUESTION_IMAGE_KEYS[collection],
      `${subject}:${id}:${slot}`
    ]);
    if (!stored) {
      sendJson(response, 404, { error: "Gambar soal tidak ditemukan." });
      return;
    }
    const image = JSON.parse(stored);
    if (!image || image.mimeType !== "image/webp" || typeof image.data !== "string"
      || !/^[A-Za-z0-9+/]+={0,2}$/.test(image.data)) {
      throw new Error("Data gambar soal di database tidak valid.");
    }
    const body = Buffer.from(image.data, "base64");
    if (body.length > 120 * 1024
      || body.toString("base64") !== image.data
      || body.toString("ascii", 0, 4) !== "RIFF"
      || body.toString("ascii", 8, 12) !== "WEBP") {
      throw new Error("Format gambar soal di database tidak valid.");
    }
    sendImage(response, 200, body);
  } catch (error) {
    if (error.statusCode === 503) {
      sendJson(response, 503, { error: error.message });
      return;
    }
    console.error("API gambar soal gagal:", error);
    sendJson(response, 500, { error: "Gambar soal tidak dapat dimuat saat ini." });
  }
};
