const fs = require("node:fs");
const path = require("node:path");
const { getSession } = require("../lib/session");
const { redisCommand } = require("../lib/redis");
const { sendJson } = require("../lib/http");
const { getJakartaDate } = require("../lib/attendance");

const USERS_KEY = "ruangskd:users";
const REVIEWS_KEY = "ruangskd:reviews";
const REVIEWS_FILE = path.resolve(process.env.REVIEWS_FILE || path.join(__dirname, "..", "data", "reviews.json"));
function getRecentDates(today = getJakartaDate()) {
  const currentDate = new Date(`${today}T00:00:00.000Z`);
  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(currentDate);
    date.setUTCDate(date.getUTCDate() - (6 - index));
    return date.toISOString().slice(0, 10);
  });
}

async function getReviews() {
  if (process.env.VERCEL === "1") {
    const entries = await redisCommand(["LRANGE", REVIEWS_KEY, 0, 999]);
    if (!Array.isArray(entries)) throw new Error("Format data ulasan di database tidak valid.");
    return entries.map((entry) => JSON.parse(entry));
  }
  try {
    const contents = await fs.promises.readFile(REVIEWS_FILE, "utf8");
    const reviews = JSON.parse(contents);
    if (!Array.isArray(reviews)) throw new Error("Format file ulasan tidak valid.");
    return reviews;
  } catch (error) {
    if (error.code === "ENOENT") return [];
    throw error;
  }
}

module.exports = async function adminDashboardHandler(request, response) {
  if (request.method !== "GET") {
    response.setHeader("Allow", "GET");
    sendJson(response, 405, { error: "Metode tidak diizinkan." });
    return;
  }

  try {
    const session = await getSession(request);
    if (!session || session.role !== "admin") {
      sendJson(response, 401, { error: "Hanya admin yang dapat melihat statistik dashboard." });
      return;
    }

    const [accounts, reviews] = await Promise.all([
      redisCommand(["HGETALL", USERS_KEY]),
      getReviews()
    ]);
    if (!Array.isArray(accounts) || accounts.length % 2 !== 0) {
      throw new Error("Format daftar akun di database tidak valid.");
    }
    const totalUsers = [];
    for (let index = 0; index < accounts.length; index += 2) {
      const account = JSON.parse(accounts[index + 1]);
      if (!account || typeof account !== "object" || Array.isArray(account)) {
        throw new Error("Data akun di database tidak valid.");
      }
      if (account.dummy === true) continue;
      const createdAt = account.createdAt === undefined ? null : account.createdAt;
      if (createdAt !== null && (!Number.isSafeInteger(createdAt) || createdAt < 0)) {
        throw new Error("Tanggal pembuatan akun di database tidak valid.");
      }
      totalUsers.push(createdAt);
    }
    if (reviews.some((review) => !review || !Number.isInteger(review.rating)
      || review.rating < 1 || review.rating > 5)) {
      throw new Error("Data rating ulasan tidak valid.");
    }
    const ratingTotal = reviews.reduce((total, review) => total + review.rating, 0);
    const dates = getRecentDates();
    const dailyCounts = new Map(dates.map((date) => [date, 0]));
    totalUsers.forEach((createdAt) => {
      if (createdAt === null) return;
      const date = getJakartaDate(new Date(createdAt));
      if (dailyCounts.has(date)) dailyCounts.set(date, dailyCounts.get(date) + 1);
    });
    sendJson(response, 200, {
      totalUsers: totalUsers.length,
      newUsersToday: dailyCounts.get(getJakartaDate()),
      newUsersByDay: dates.map((date) => ({ date, count: dailyCounts.get(date) })),
      totalRatings: reviews.length,
      averageRating: reviews.length ? Number((ratingTotal / reviews.length).toFixed(1)) : 0
    });
  } catch (error) {
    if (error.statusCode === 503) {
      sendJson(response, 503, { error: error.message });
      return;
    }
    console.error("API dashboard admin gagal:", error);
    sendJson(response, 500, { error: "Statistik dashboard admin tidak dapat dimuat." });
  }
};
