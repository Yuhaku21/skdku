const crypto = require("node:crypto");
const { getSession } = require("../lib/session");
const { redisCommand } = require("../lib/redis");
const { sendJson } = require("../lib/http");
const { getQuestionBank } = require("../lib/question-bank");
const { calculateTryoutResult, getRankProgress, getXpForScore } = require("../lib/rank-xp");

const USERS_KEY = "ruangskd:users";
const XP_AWARDS_KEY = "ruangskd:xp:awards";
const XP_TOTALS_KEY = "ruangskd:xp:totals";
const XP_HISTORY_PREFIX = "ruangskd:xp:history:";
const TRYOUT_RESULTS_KEY = "ruangskd:tryouts:results";
const ATTEMPT_PREFIX = "ruangskd:tryouts:attempt:";
const SEEN_QUESTIONS_PREFIX = "ruangskd:tryouts:seen:";
const ATTEMPT_TTL_SECONDS = 3 * 60 * 60;
const MAX_BODY_BYTES = 8192;
const QUESTION_DIFFICULTY_LEVELS = ["mudah", "menengah", "sulit"];
const QUESTION_DIFFICULTY_MIX = {
  mudah: { mudah: 8, menengah: 2 },
  menengah: { mudah: 6, menengah: 18, sulit: 6 },
  sulit: { mudah: 5, menengah: 15, sulit: 30 }
};
const STARTER_DIFFICULTY_MIX = {
  mudah: { mudah: 8, menengah: 2 },
  menengah: { mudah: 2, menengah: 6, sulit: 2 },
  sulit: { mudah: 1, menengah: 3, sulit: 6 }
};
const CAT_COUNTS = { TWK: 30, TIU: 35, TKP: 45 };
const CAT_TOTAL_COUNT = Object.values(CAT_COUNTS).reduce((total, count) => total + count, 0);
const SAVE_RESULT_AND_XP_SCRIPT = [
  "local existing = redis.call('HGET', KEYS[1], ARGV[1])",
  "if existing then",
  "  local saved = cjson.decode(existing)",
  "  if saved.email ~= ARGV[2] then return {-2, ''} end",
  "  return {0, existing}",
  "end",
  "local activeAttempt = redis.call('GET', KEYS[4])",
  "if not activeAttempt or activeAttempt ~= ARGV[4] then return {-1, ''} end",
  "local previousTotal = tonumber(redis.call('HGET', KEYS[2], ARGV[2]) or '0')",
  "local result = cjson.decode(ARGV[3])",
  "local totalXp = redis.call('HINCRBY', KEYS[2], ARGV[2], result.xpAwarded)",
  "result.previousTotal = previousTotal",
  "result.totalXp = totalXp",
  "local resultJson = cjson.encode(result)",
  "redis.call('HSET', KEYS[1], ARGV[1], resultJson)",
  "redis.call('HSET', KEYS[5], ARGV[1], resultJson)",
  "redis.call('LPUSH', KEYS[3], resultJson)",
  "redis.call('LTRIM', KEYS[3], 0, 49)",
  "if result.test == 'CAT' then",
  "  redis.call('ZADD', KEYS[9], result.score, ARGV[2])",
  "  redis.call('HSET', KEYS[10], ARGV[2] .. ':TWK', result.scores.TWK, ARGV[2] .. ':TIU', result.scores.TIU, ARGV[2] .. ':TKP', result.scores.TKP)",
  "  redis.call('HSET', KEYS[8], ARGV[2], ARGV[6])",
  "else",
  "  redis.call('HINCRBY', KEYS[7], ARGV[2] .. ':' .. result.test, result.score)",
  "  local totalScore = 0",
  "  for _, test in ipairs({'TIU', 'TKP', 'TWK'}) do",
  "    totalScore = totalScore + tonumber(redis.call('HGET', KEYS[7], ARGV[2] .. ':' .. test) or '0')",
  "  end",
  "  if ARGV[5] == 'forever' then redis.call('ZADD', KEYS[6], totalScore, ARGV[2]) end",
  "  redis.call('HSET', KEYS[8], ARGV[2], ARGV[6])",
  "end",
  "local attempt = cjson.decode(ARGV[4])",
  "local collection = attempt.test == 'CAT' and 'cat' or 'tryout'",
  "for _, question in ipairs(attempt.questions) do",
  "  redis.call('SADD', KEYS[11], collection .. ':' .. question.test .. ':' .. question.id)",
  "end",
  "redis.call('DEL', KEYS[4])",
  "return {1, resultJson}"
].join("\n");

function inputError(message, statusCode = 400) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

function isRecord(value) {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function validatePayload(payload) {
  if (!isRecord(payload) || Buffer.byteLength(JSON.stringify(payload), "utf8") > MAX_BODY_BYTES) {
    throw inputError("Data tryout tidak valid.");
  }
}

async function getAccount(email) {
  const stored = await redisCommand(["HGET", USERS_KEY, email]);
  if (!stored) throw inputError("Akun pengguna tidak ditemukan.", 401);
  const account = JSON.parse(stored);
  if (!isRecord(account) || typeof account.name !== "string") {
    throw new Error("Data akun pengguna tidak valid.");
  }
  const expiresAt = account.expiresAt === undefined ? null : account.expiresAt;
  if (expiresAt !== null && (!Number.isSafeInteger(expiresAt) || expiresAt <= Date.now())) {
    throw inputError("Masa berlaku akun sudah habis.", 403);
  }
  const validity = ["1-day", "7-days", "forever"].includes(account.validity)
    ? account.validity
    : expiresAt === null ? "forever" : "7-days";
  return { ...account, validity };
}

function allowedQuestionCount(test, validity, count) {
  if (test === "CAT") return ["7-days", "forever"].includes(validity) && count === CAT_TOTAL_COUNT;
  if (validity === "1-day") return count === 10;
  if (validity === "7-days") return count === 15;
  return validity === "forever" && [10, 30, 50].includes(count);
}

function getDifficultyMix(difficulty, questionCount, starterAccount) {
  if (starterAccount) {
    return questionCount === 10 ? STARTER_DIFFICULTY_MIX[difficulty] : null;
  }
  if (QUESTION_DIFFICULTY_MIX[difficulty]
    && Object.values(QUESTION_DIFFICULTY_MIX[difficulty]).reduce((total, count) => total + count, 0) === questionCount) {
    return QUESTION_DIFFICULTY_MIX[difficulty];
  }
  return null;
}

async function buildAttemptQuestions(test, submittedQuestions, difficulty = null, starterAccount = false) {
  if (!Array.isArray(submittedQuestions) || !submittedQuestions.length
    || submittedQuestions.length > CAT_TOTAL_COUNT) {
    throw inputError("Jumlah soal tryout tidak valid.");
  }
  const seen = new Set();
  const counts = { TWK: 0, TIU: 0, TKP: 0 };
  const difficultyCounts = { mudah: 0, menengah: 0, sulit: 0 };
  const references = submittedQuestions.map((reference) => {
    if (!isRecord(reference) || typeof reference.id !== "string" || !reference.id
      || !["TIU", "TKP", "TWK"].includes(reference.test)) {
      throw inputError("Referensi soal tryout tidak valid.");
    }
    if (test !== "CAT" && reference.test !== test) {
      throw inputError("Jenis soal tidak sesuai dengan tryout.");
    }
    const uniqueId = `${reference.test}:${reference.id}`;
    if (seen.has(uniqueId)) throw inputError("Tryout tidak boleh memuat soal yang sama dua kali.");
    seen.add(uniqueId);
    return reference;
  });
  const collection = test === "CAT" ? "cat" : "tryout";
  const questionMaps = new Map(await Promise.all([...new Set(references.map((reference) => reference.test))]
    .map(async (subject) => [subject, new Map(
      (await getQuestionBank(collection, subject)).map((question) => [question.id, question])
    )])));
  const questions = references.map((reference) => {
    const question = questionMaps.get(reference.test).get(reference.id);
    if (!question || !QUESTION_DIFFICULTY_LEVELS.includes(question.difficulty)
      || !Array.isArray(question.options) || !Number.isSafeInteger(question.answer)
      || question.answer < 0 || question.answer >= question.options.length) {
      throw inputError("Soal tryout tidak ditemukan atau label kesulitannya tidak sesuai.");
    }
    difficultyCounts[question.difficulty] += 1;
    if (test === "CAT" && reference.test === "TIU"
      && (question.category === "PENALARAN FIGURAL"
        || Array.isArray(question.figureSequence) || Array.isArray(question.figureOptions))) {
      throw inputError("Soal figural tidak termasuk simulasi CAT.");
    }
    counts[reference.test] += 1;
    return {
      id: reference.id,
      test: reference.test,
      answer: question.answer,
      optionCount: question.options.length
    };
  });

  if (test === "CAT" && Object.entries(CAT_COUNTS).some(([subject, count]) => counts[subject] !== count)) {
    throw inputError("Komposisi soal simulasi CAT tidak valid.");
  }
  if (test !== "CAT" && counts[test] !== questions.length) {
    throw inputError("Komposisi soal tryout tidak valid.");
  }
  if (difficulty) {
    const expectedMix = getDifficultyMix(difficulty, questions.length, starterAccount);
    if (!expectedMix || Object.entries(expectedMix).some(([level, count]) => difficultyCounts[level] !== count)) {
      throw inputError("Komposisi tingkat kesulitan soal tryout tidak valid.");
    }
  }
  return questions;
}

function getAttemptKey(attemptId) {
  return `${ATTEMPT_PREFIX}${attemptId}`;
}

function getHistoryKey(email) {
  const digest = crypto.createHash("sha256").update(email).digest("hex");
  return `${XP_HISTORY_PREFIX}${digest}`;
}

function getSeenQuestionsKey(email) {
  const digest = crypto.createHash("sha256").update(email).digest("hex");
  return `${SEEN_QUESTIONS_PREFIX}${digest}`;
}

async function getSeenQuestions(payload, email) {
  if (!["TIU", "TKP", "TWK", "CAT"].includes(payload.test)) {
    throw inputError("Jenis tryout tidak valid.");
  }
  const collection = payload.test === "CAT" ? "cat" : "tryout";
  const subjects = payload.test === "CAT" ? ["TWK", "TIU", "TKP"] : [payload.test];
  const prefix = `${collection}:`;
  const stored = await redisCommand(["SMEMBERS", getSeenQuestionsKey(email)]);
  if (!Array.isArray(stored) || stored.some((entry) => typeof entry !== "string")) {
    throw new Error("Data riwayat soal tryout tidak valid.");
  }
  const seenIds = Object.fromEntries(subjects.map((subject) => [
    subject,
    stored.filter((entry) => entry.startsWith(`${prefix}${subject}:`))
      .map((entry) => entry.slice(`${prefix}${subject}:`.length))
  ]));
  return { seenIds };
}

function parseSavedResult(value, email) {
  let result;
  try {
    result = JSON.parse(value);
  } catch {
    throw new Error("Data hasil tryout tersimpan tidak valid.");
  }
  if (!isRecord(result) || result.email !== email
    || !Number.isSafeInteger(result.xpAwarded) || !Number.isSafeInteger(result.totalXp)) {
    throw inputError("Hasil tryout tidak ditemukan.", 404);
  }
  return result;
}

function formatResult(result, duplicate) {
  const rankBefore = getRankProgress(result.previousTotal);
  const rank = getRankProgress(result.totalXp);
  return {
    success: true,
    duplicate,
    result: {
      ...result,
      rankBefore: rankBefore.currentRank.name,
      rank: rank.currentRank.name,
      rankUp: !duplicate && rank.currentRank.name !== rankBefore.currentRank.name
        ? { from: rankBefore.currentRank.name, to: rank.currentRank.name }
        : null
    }
  };
}

async function startAttempt(payload, email, account) {
  if (!["TIU", "TKP", "TWK", "CAT"].includes(payload.test)) {
    throw inputError("Jenis tryout tidak valid.");
  }
  const needsSelectedDifficulty = payload.test !== "CAT"
    && ["1-day", "forever"].includes(account.validity);
  const difficulty = needsSelectedDifficulty ? payload.difficulty : null;
  if ((needsSelectedDifficulty && !QUESTION_DIFFICULTY_LEVELS.includes(difficulty))
    || (!needsSelectedDifficulty && payload.difficulty !== undefined)) {
    throw inputError("Tingkat kesulitan tryout tidak sesuai dengan pilihan atau paket akun.");
  }
  if (Array.isArray(payload.questions) && payload.questions.length > 0
    && !allowedQuestionCount(payload.test, account.validity, payload.questions.length)) {
    throw inputError("Jumlah soal tidak sesuai dengan paket akun.", 403);
  }
  const questions = await buildAttemptQuestions(
    payload.test,
    payload.questions,
    difficulty,
    account.validity === "1-day"
  );
  if (!allowedQuestionCount(payload.test, account.validity, questions.length)) {
    throw inputError("Jumlah soal tidak sesuai dengan paket akun.", 403);
  }
  const attemptId = crypto.randomUUID();
  const attempt = {
    email,
    test: payload.test,
    difficulty,
    questions,
    startedAt: Date.now()
  };
  const stored = await redisCommand([
    "SET",
    getAttemptKey(attemptId),
    JSON.stringify(attempt),
    "EX",
    ATTEMPT_TTL_SECONDS,
    "NX"
  ]);
  if (stored !== "OK") throw new Error("Sesi tryout tidak dapat disimpan.");
  return { success: true, attemptId, difficulty };
}

async function completeAttempt(payload, email, account) {
  if (typeof payload.attemptId !== "string"
    || !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(payload.attemptId)
    || !Array.isArray(payload.answers)) {
    throw inputError("Data penyelesaian tryout tidak valid.");
  }
  const attemptId = payload.attemptId;
  const existingAward = await redisCommand(["HGET", XP_AWARDS_KEY, attemptId]);
  if (existingAward) return formatResult(parseSavedResult(existingAward, email), true);

  const attemptKey = getAttemptKey(attemptId);
  const attemptJson = await redisCommand(["GET", attemptKey]);
  if (!attemptJson) throw inputError("Sesi tryout tidak ditemukan atau sudah kedaluwarsa.", 409);
  const attempt = JSON.parse(attemptJson);
  if (!isRecord(attempt) || attempt.email !== email || !Array.isArray(attempt.questions)) {
    throw inputError("Sesi tryout tidak sesuai dengan akun ini.", 403);
  }
  const graded = calculateTryoutResult(attempt.test, attempt.questions, payload.answers);
  if (graded.answeredCount === 0) throw inputError("Jawab setidaknya satu soal sebelum menyelesaikan tryout.");
  const xpAwarded = getXpForScore(graded.scorePercent);
  const result = {
    id: attemptId,
    email,
    test: attempt.test,
    ...graded,
    xpAwarded,
    completedAt: new Date().toISOString()
  };
  const commandResult = await redisCommand([
    "EVAL",
    SAVE_RESULT_AND_XP_SCRIPT,
    11,
    XP_AWARDS_KEY,
    XP_TOTALS_KEY,
    getHistoryKey(email),
    attemptKey,
    TRYOUT_RESULTS_KEY,
    "ruangskd:leaderboard:v2",
    "ruangskd:leaderboard:scores:v2",
    "ruangskd:leaderboard:names",
    "ruangskd:leaderboard:cat:v2",
    "ruangskd:leaderboard:cat-scores:v2",
    getSeenQuestionsKey(email),
    attemptId,
    email,
    JSON.stringify(result),
    attemptJson,
    account.validity,
    account.name
  ]);
  if (!Array.isArray(commandResult) || commandResult.length !== 2) {
    throw new Error("Database mengembalikan hasil penyimpanan tryout yang tidak valid.");
  }
  const status = Number(commandResult[0]);
  if (status === -1) throw inputError("Sesi tryout sudah digunakan atau kedaluwarsa.", 409);
  if (status === -2) throw inputError("Hasil tryout tidak ditemukan.", 404);
  if (![0, 1].includes(status) || typeof commandResult[1] !== "string") {
    throw new Error("Hasil penyimpanan tryout tidak dapat diproses.");
  }
  return formatResult(parseSavedResult(commandResult[1], email), status === 0);
}

module.exports = async function tryoutHandler(request, response) {
  if (request.method !== "POST") {
    response.setHeader("Allow", "POST");
    sendJson(response, 405, { error: "Metode tidak diizinkan." });
    return;
  }
  if (!/^application\/json(?:\s*;|$)/i.test(request.headers["content-type"] || "")) {
    sendJson(response, 400, { error: "Gunakan Content-Type application/json." });
    return;
  }

  try {
    const session = await getSession(request);
    if (!session || session.role !== "user" || !session.email) {
      sendJson(response, 401, { error: "Masuk sebagai pengguna untuk menyelesaikan tryout." });
      return;
    }
    const account = await getAccount(session.email);
    const payload = request.body;
    validatePayload(payload);
    let result;
    if (payload.action === "seen") result = await getSeenQuestions(payload, session.email);
    else if (payload.action === "start") result = await startAttempt(payload, session.email, account);
    else if (payload.action === "complete") result = await completeAttempt(payload, session.email, account);
    else throw inputError("Tindakan tryout tidak valid.");
    sendJson(response, 200, result);
  } catch (error) {
    if (error.statusCode && error.statusCode < 600) {
      sendJson(response, error.statusCode, { error: error.message });
      return;
    }
    console.error("API tryout gagal:", error);
    sendJson(response, 500, { error: "Tryout tidak dapat disimpan saat ini." });
  }
};
