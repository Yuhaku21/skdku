const { getSession } = require("../lib/session");
const { redisCommand } = require("../lib/redis");
const { sendJson } = require("../lib/http");
const { getRankProgress } = require("../lib/rank-xp");

const USERS_KEY = "ruangskd:users";
const XP_TOTALS_KEY = "ruangskd:xp:totals";
const LEADERBOARD_NAMES_KEY = "ruangskd:leaderboard:names";
const LEADERBOARD_SCORES_KEY = "ruangskd:leaderboard:scores:v2";
const CAT_LEADERBOARD_KEY = "ruangskd:leaderboard:cat:v2";
const CAT_SCORES_KEY = "ruangskd:leaderboard:cat-scores:v2";
const CERTIFICATE_TARGETS = { TIU: 80, TKP: 156, TWK: 65 };
const CAT_SCORE_MAXIMUMS = { TWK: 150, TIU: 175, TKP: 225 };

async function getLeaderboard(currentEmail = null) {
  const entries = await redisCommand(["ZREVRANGE", CAT_LEADERBOARD_KEY, 0, -1, "WITHSCORES"]);
  if (!Array.isArray(entries) || entries.length % 2 !== 0) {
    throw new Error("Format data leaderboard tidak valid.");
  }
  if (!entries.length) return { users: [], rank: null, participantCount: 0 };

  const accounts = await redisCommand(["HGETALL", USERS_KEY]);
  if (!Array.isArray(accounts) || accounts.length % 2 !== 0) {
    throw new Error("Format data akun leaderboard tidak valid.");
  }
  const eligibleAccountEmails = new Set();
  const now = Date.now();
  for (let index = 0; index < accounts.length; index += 2) {
    const account = JSON.parse(accounts[index + 1]);
    if (!account || typeof account !== "object" || Array.isArray(account)) {
      throw new Error("Data akun leaderboard tidak valid.");
    }
    if (account.validity === "forever"
      || (!account.validity && (account.expiresAt === null || account.expiresAt === undefined))
      || (account.validity === "7-days" && Number.isSafeInteger(account.expiresAt) && account.expiresAt > now)
      || (!account.validity && Number.isSafeInteger(account.expiresAt) && account.expiresAt > now)) {
      eligibleAccountEmails.add(accounts[index]);
    }
  }
  const eligibleEntries = [];
  for (let index = 0; index < entries.length; index += 2) {
    if (eligibleAccountEmails.has(entries[index])) eligibleEntries.push(entries[index], entries[index + 1]);
  }
  const eligibleEmails = eligibleEntries.filter((_, index) => index % 2 === 0);
  const rankIndex = currentEmail ? eligibleEmails.indexOf(currentEmail) : -1;
  const participantCount = eligibleEmails.length;
  const emails = eligibleEmails.slice(0, 5);
  const topEntries = eligibleEntries.slice(0, emails.length * 2);
  if (!emails.length) return { users: [], rank: null, participantCount };
  const scoreFields = emails.flatMap((email) => [`${email}:TWK`, `${email}:TIU`, `${email}:TKP`]);
  const [names, scores] = await Promise.all([
    redisCommand(["HMGET", LEADERBOARD_NAMES_KEY, ...emails]),
    redisCommand(["HMGET", CAT_SCORES_KEY, ...scoreFields])
  ]);
  if (!Array.isArray(names) || names.length !== emails.length) {
    throw new Error("Data nama leaderboard tidak lengkap.");
  }
  if (!Array.isArray(scores) || scores.length !== scoreFields.length) {
    throw new Error("Data skor leaderboard tidak lengkap.");
  }
  const profilePhotoIds = new Map();
  for (let index = 0; index < accounts.length; index += 2) {
    const account = JSON.parse(accounts[index + 1]);
    if (account.profilePhotoUploadedAt && typeof account.profilePhotoId === "string") {
      profilePhotoIds.set(accounts[index], account.profilePhotoId);
    }
  }
  const users = emails.map((email, index) => {
    const score = Number(topEntries[index * 2 + 1]);
    const sectionScores = scores.slice(index * 3, index * 3 + 3).map((value) => Number(value || 0));
    if (typeof names[index] !== "string" || !Number.isSafeInteger(score) || score < 0
      || sectionScores.some((value, scoreIndex) => !Number.isSafeInteger(value) || value < 0
        || value > CAT_SCORE_MAXIMUMS[["TWK", "TIU", "TKP"][scoreIndex]])
      || sectionScores.reduce((total, value) => total + value, 0) !== score) {
      throw new Error("Data leaderboard tidak valid.");
    }
    return {
      username: names[index],
      profilePhotoId: profilePhotoIds.get(email) || null,
      score,
      scores: { TWK: sectionScores[0], TIU: sectionScores[1], TKP: sectionScores[2] }
    };
  });
  return {
    users,
    rank: rankIndex < 0 ? null : rankIndex + 1,
    participantCount
  };
}

async function getRankLeaderboard(currentEmail = null) {
  const [storedTotals, storedAccounts] = await Promise.all([
    redisCommand(["HGETALL", XP_TOTALS_KEY]),
    redisCommand(["HGETALL", USERS_KEY])
  ]);
  if (!Array.isArray(storedTotals) || storedTotals.length % 2 !== 0
    || !Array.isArray(storedAccounts) || storedAccounts.length % 2 !== 0) {
    throw new Error("Format data leaderboard rank tidak valid.");
  }

  const accounts = new Map();
  for (let index = 0; index < storedAccounts.length; index += 2) {
    const account = JSON.parse(storedAccounts[index + 1]);
    if (!account || typeof account !== "object" || Array.isArray(account)
      || typeof account.name !== "string") {
      throw new Error("Data akun leaderboard rank tidak valid.");
    }
    accounts.set(storedAccounts[index], account);
  }

  const now = Date.now();
  const users = [];
  for (let index = 0; index < storedTotals.length; index += 2) {
    const email = storedTotals[index];
    const totalXp = Number(storedTotals[index + 1]);
    const account = accounts.get(email);
    if (!Number.isSafeInteger(totalXp) || totalXp < 0) {
      throw new Error("Total XP leaderboard tidak valid.");
    }
    if (!account || totalXp === 0) continue;
    const expiresAt = account.expiresAt;
    if (Number.isSafeInteger(expiresAt) && expiresAt <= now) continue;
    if (expiresAt !== null && expiresAt !== undefined && !Number.isSafeInteger(expiresAt)) {
      throw new Error("Masa berlaku akun leaderboard tidak valid.");
    }
    users.push({
      email,
      username: account.name,
      profilePhotoId: account.profilePhotoUploadedAt && typeof account.profilePhotoId === "string"
        ? account.profilePhotoId
        : null,
      totalXp,
      rank: getRankProgress(totalXp).currentRank.name
    });
  }

  const sortedUsers = users
    .sort((first, second) => second.totalXp - first.totalXp
      || first.username.localeCompare(second.username, "id"));
  const rankIndex = currentEmail ? sortedUsers.findIndex((user) => user.email === currentEmail) : -1;
  return {
    users: sortedUsers.slice(0, 5).map(({ email, ...user }) => user),
    rank: rankIndex < 0 ? null : rankIndex + 1,
    participantCount: sortedUsers.length
  };
}

async function getUserProgress(email) {
  const tests = ["TIU", "TKP", "TWK"];
  const scores = await redisCommand([
    "HMGET",
    LEADERBOARD_SCORES_KEY,
    ...tests.map((test) => `${email}:${test}`)
  ]);
  if (!Array.isArray(scores) || scores.length !== tests.length) {
    throw new Error("Data progres tryout tidak lengkap.");
  }
  const progress = Object.fromEntries(tests.map((test, index) => [test, Number(scores[index] || 0)]));
  if (Object.values(progress).some((score) => !Number.isSafeInteger(score) || score < 0)) {
    throw new Error("Data progres tryout tidak valid.");
  }
  return { ...progress, total: Object.values(progress).reduce((total, score) => total + score, 0) };
}

async function getSessionValidity(session) {
  if (session.validity) return session.validity;
  const stored = await redisCommand(["HGET", USERS_KEY, session.email]);
  if (!stored) return null;
  const account = JSON.parse(stored);
  if (["1-day", "7-days", "forever"].includes(account.validity)) return account.validity;
  return account.expiresAt === null || account.expiresAt === undefined ? "forever" : "7-days";
}

module.exports = async function leaderboardHandler(request, response) {
  if (request.method !== "GET") {
    response.setHeader("Allow", "GET");
    sendJson(response, 405, { error: "Metode tidak diizinkan." });
    return;
  }

  try {
    const session = await getSession(request);
    const authenticatedUser = session && session.role === "user" && session.email;
    const progress = authenticatedUser
      ? await getUserProgress(session.email)
      : null;
    const validity = authenticatedUser ? await getSessionValidity(session) : null;
    const certificateEligible = validity === "forever" && progress
      && Object.entries(CERTIFICATE_TARGETS).every(([test, target]) => progress[test] >= target);
    const [leaderboard, rankLeaderboard] = await Promise.all([
      getLeaderboard(authenticatedUser ? session.email : null),
      getRankLeaderboard(authenticatedUser ? session.email : null)
    ]);
    sendJson(response, 200, {
      users: leaderboard.users,
      rankLeaderboard: rankLeaderboard.users,
      rankXpLeaderboard: {
        rank: rankLeaderboard.rank,
        participantCount: rankLeaderboard.participantCount
      },
      leaderboard: {
        rank: leaderboard.rank,
        participantCount: leaderboard.participantCount
      },
      progress,
      certificateEligible: Boolean(certificateEligible),
      certificateName: authenticatedUser ? session.name : null
    });
    return;
  } catch (error) {
    if (error.statusCode === 503) {
      sendJson(response, 503, { error: error.message });
      return;
    }
    console.error("API leaderboard gagal:", error);
    sendJson(response, 502, { error: "Leaderboard tidak dapat diproses saat ini." });
  }
};
