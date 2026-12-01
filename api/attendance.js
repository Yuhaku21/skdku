const crypto = require("node:crypto");
const { getSession } = require("../lib/session");
const { redisCommand } = require("../lib/redis");
const { sendJson } = require("../lib/http");
const { getAttendanceSummary, getJakartaDate } = require("../lib/attendance");

const ATTENDANCE_PREFIX = "ruangskd:attendance:";

function getAttendanceKey(email) {
  const digest = crypto.createHash("sha256").update(email).digest("hex");
  return `${ATTENDANCE_PREFIX}${digest}`;
}

module.exports = async function attendanceHandler(request, response) {
  if (!["GET", "POST"].includes(request.method)) {
    response.setHeader("Allow", "GET, POST");
    sendJson(response, 405, { error: "Metode tidak diizinkan." });
    return;
  }

  try {
    const session = await getSession(request);
    if (!session || session.role !== "user" || !session.email) {
      sendJson(response, 401, { error: "Masuk terlebih dahulu untuk melihat absensi." });
      return;
    }

    const key = getAttendanceKey(session.email);
    if (request.method === "POST") {
      await redisCommand(["SADD", key, getJakartaDate()]);
    }
    const attendanceDates = await redisCommand(["SMEMBERS", key]);
    if (!Array.isArray(attendanceDates) || attendanceDates.some((date) => typeof date !== "string")) {
      throw new Error("Data absensi di database tidak valid.");
    }

    sendJson(response, 200, getAttendanceSummary(attendanceDates));
  } catch (error) {
    if (error.statusCode && error.statusCode < 600) {
      sendJson(response, error.statusCode, { error: error.message });
      return;
    }
    console.error("API absensi gagal:", error);
    sendJson(response, 500, { error: "Data absensi tidak dapat diproses saat ini." });
  }
};
