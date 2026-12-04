const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const { afterEach, beforeEach, test } = require("node:test");
const tryoutHandler = require("../api/tryout");
const rankHandler = require("../api/rank");
const leaderboardHandler = require("../api/leaderboard");
const { calculateTryoutResult, getRankProgress, getXpForScore } = require("../lib/rank-xp");
const tiuQuestions = require("../question.json");
const tkpQuestions = require("../tkp.json");
const twkQuestions = require("../twk.json");

const EMAIL = "xp-test@example.com";
const SESSION_TOKEN = crypto.randomBytes(32).toString("base64url");
const SESSION_KEY = `ruangskd:session:${crypto.createHash("sha256").update(SESSION_TOKEN).digest("hex")}`;
let redis;
let originalFetch;
let originalEnvironment;

function hashFor(key) {
  if (!redis.hashes.has(key)) redis.hashes.set(key, new Map());
  return redis.hashes.get(key);
}

function listFor(key) {
  if (!redis.lists.has(key)) redis.lists.set(key, []);
  return redis.lists.get(key);
}

function executeScript(args) {
  const keyCount = Number(args[1]);
  const keys = args.slice(2, 2 + keyCount);
  const [resultId, email, resultJson, expectedAttempt, validity, name] = args.slice(2 + keyCount);
  const awards = hashFor(keys[0]);
  const existing = awards.get(resultId);
  if (existing) {
    const saved = JSON.parse(existing);
    return saved.email === email ? [0, existing] : [-2, ""];
  }
  if (redis.strings.get(keys[3]) !== expectedAttempt) return [-1, ""];

  const result = JSON.parse(resultJson);
  const attempt = JSON.parse(expectedAttempt);
  const totals = hashFor(keys[1]);
  const previousTotal = Number(totals.get(email) || 0);
  const totalXp = previousTotal + result.xpAwarded;
  result.previousTotal = previousTotal;
  result.totalXp = totalXp;
  const encoded = JSON.stringify(result);
  totals.set(email, String(totalXp));
  awards.set(resultId, encoded);
  hashFor(keys[4]).set(resultId, encoded);
  listFor(keys[2]).unshift(encoded);
  listFor(keys[2]).splice(50);
  if (!redis.sets.has(keys[10])) redis.sets.set(keys[10], new Set());
  const collection = attempt.test === "CAT" ? "cat" : "tryout";
  attempt.questions.forEach((question) => {
    redis.sets.get(keys[10]).add(`${collection}:${question.test}:${question.id}`);
  });

  if (result.test === "CAT") {
    redis.sortedSets.set(keys[8], { score: result.score, member: email });
    const catScores = hashFor(keys[9]);
    Object.entries(result.scores).forEach(([testName, score]) => catScores.set(`${email}:${testName}`, String(score)));
  } else {
    const progress = hashFor(keys[6]);
    const field = `${email}:${result.test}`;
    progress.set(field, String(Number(progress.get(field) || 0) + result.score));
    if (validity === "forever") redis.sortedSets.set(keys[5], { score: totalXp, member: email });
  }
  hashFor(keys[7]).set(email, name);
  redis.strings.delete(keys[3]);
  return [1, encoded];
}

function executeCommand(command) {
  const [operation, ...args] = command;
  if (operation === "GET") return redis.strings.get(args[0]) || null;
  if (operation === "SET") {
    const [key, value, ...options] = args;
    if (options.includes("NX") && redis.strings.has(key)) return null;
    redis.strings.set(key, value);
    return "OK";
  }
  if (operation === "DEL") return args.reduce((count, key) => count + Number(redis.strings.delete(key)), 0);
  if (operation === "HGET") return hashFor(args[0]).get(args[1]) || null;
  if (operation === "HMGET") return args.slice(1).map((field) => hashFor(args[0]).get(field) || null);
  if (operation === "HGETALL") {
    return Array.from(hashFor(args[0]).entries()).flatMap(([field, value]) => [field, value]);
  }
  if (operation === "HSET") {
    const hash = hashFor(args[0]);
    for (let index = 1; index < args.length; index += 2) hash.set(args[index], String(args[index + 1]));
    return 1;
  }
  if (operation === "ZREVRANGE") return [];
  if (operation === "LRANGE") {
    const list = redis.lists.get(args[0]) || [];
    return list.slice(Number(args[1]), Number(args[2]) + 1);
  }
  if (operation === "SMEMBERS") return Array.from(redis.sets.get(args[0]) || []);
  if (operation === "EVAL") return executeScript(args);
  throw new Error(`Unsupported fake Redis command: ${operation}`);
}

function mockRedis() {
  redis = { strings: new Map(), hashes: new Map(), lists: new Map(), sortedSets: new Map(), sets: new Map() };
  const account = { name: "XP Tester", validity: "forever", expiresAt: null };
  const session = { role: "user", email: EMAIL, name: account.name, validity: "forever", expiresAt: null };
  hashFor("ruangskd:users").set(EMAIL, JSON.stringify(account));
  redis.strings.set(SESSION_KEY, JSON.stringify(session));
  global.fetch = async (url, options) => ({
    ok: true,
    json: async () => ({ result: executeCommand(JSON.parse(options.body)) })
  });
  process.env.UPSTASH_REDIS_REST_URL = "https://redis.test";
  process.env.UPSTASH_REDIS_REST_TOKEN = "test-token";
}

function callHandler(handler, method, body) {
  const response = {
    statusCode: 0,
    headers: {},
    setHeader(name, value) { this.headers[name] = value; },
    end(value) { this.body = value; }
  };
  const request = {
    method,
    headers: { cookie: `ruangskd_session=${SESSION_TOKEN}`, "content-type": "application/json" },
    body,
    socket: {}
  };
  return handler(request, response).then(() => ({
    status: response.statusCode,
    body: JSON.parse(response.body || "{}")
  }));
}

function questionsForDifficulty(difficulty) {
  const mix = {
    mudah: { mudah: 8, menengah: 2 },
    menengah: { mudah: 6, menengah: 18, sulit: 6 },
    sulit: { mudah: 5, menengah: 15, sulit: 30 }
  }[difficulty];
  return Object.entries(mix).flatMap(([level, count]) => tiuQuestions
    .filter((question) => question.difficulty === level)
    .slice(0, count));
}

function starterQuestionsForDifficulty(difficulty) {
  const mix = {
    mudah: { mudah: 8, menengah: 2 },
    menengah: { mudah: 2, menengah: 6, sulit: 2 },
    sulit: { mudah: 1, menengah: 3, sulit: 6 }
  }[difficulty];
  return Object.entries(mix).flatMap(([level, count]) => tiuQuestions
    .filter((question) => question.difficulty === level)
    .slice(0, count));
}

function setAccountValidity(validity) {
  const account = { name: "XP Tester", validity, expiresAt: Date.now() + 60 * 60 * 1000 };
  hashFor("ruangskd:users").set(EMAIL, JSON.stringify(account));
  redis.strings.set(SESSION_KEY, JSON.stringify({
    role: "user",
    email: EMAIL,
    name: account.name,
    validity,
    expiresAt: account.expiresAt
  }));
}

function questionRefs() {
  return questionsForDifficulty("mudah")
    .map((question) => ({ id: question.id, test: "TIU" }));
}

function questionRefsForDifficulty(difficulty) {
  return questionsForDifficulty(difficulty)
    .map((question) => ({ id: question.id, test: "TIU" }));
}

function catQuestionRefs() {
  const nonFiguralTiu = tiuQuestions.filter((question) =>
    question.category !== "PENALARAN FIGURAL" && !question.figureSequence && !question.figureOptions);
  return [
    ...twkQuestions.slice(0, 30).map((question) => ({ id: question.id, test: "TWK" })),
    ...nonFiguralTiu.slice(0, 35).map((question) => ({ id: question.id, test: "TIU" })),
    ...tkpQuestions.slice(0, 45).map((question) => ({ id: question.id, test: "TKP" }))
  ];
}

function answerSet(correctCount, questions = questionsForDifficulty("mudah")) {
  return questions.map((question, index) =>
    index < correctCount ? question.answer : question.answer === 0 ? 1 : 0);
}

beforeEach(() => {
  originalFetch = global.fetch;
  originalEnvironment = {
    url: process.env.UPSTASH_REDIS_REST_URL,
    token: process.env.UPSTASH_REDIS_REST_TOKEN
  };
  mockRedis();
});

afterEach(() => {
  global.fetch = originalFetch;
  if (originalEnvironment.url === undefined) delete process.env.UPSTASH_REDIS_REST_URL;
  else process.env.UPSTASH_REDIS_REST_URL = originalEnvironment.url;
  if (originalEnvironment.token === undefined) delete process.env.UPSTASH_REDIS_REST_TOKEN;
  else process.env.UPSTASH_REDIS_REST_TOKEN = originalEnvironment.token;
});

test("XP thresholds grant 10 below 70 and 50 at or above 70", () => {
  assert.equal(getXpForScore(69), 10);
  assert.equal(getXpForScore(70), 50);
  assert.equal(getXpForScore(100), 50);
});

test("tryout banks have unique IDs and complete difficulty labels", () => {
  for (const [subject, questions] of Object.entries({
    TIU: tiuQuestions,
    TKP: tkpQuestions,
    TWK: twkQuestions
  })) {
    const ids = new Set();
    for (const question of questions) {
      assert.equal(typeof question.id, "string", `${subject} question ID must be text`);
      assert.equal(ids.has(question.id), false, `${subject} question ID must be unique`);
      assert.equal(typeof question.category, "string", `${question.id} needs a category`);
      assert.ok(["mudah", "menengah", "sulit"].includes(question.difficulty), `${question.id} needs a valid difficulty`);
      assert.ok(Array.isArray(question.options) && question.options.length >= 2, `${question.id} needs answer options`);
      assert.ok(Number.isSafeInteger(question.answer) && question.answer >= 0 && question.answer < question.options.length, `${question.id} needs a valid answer index`);
      assert.equal(typeof question.explanation, "string", `${question.id} needs an explanation`);
      ids.add(question.id);
    }
  }
});

test("rank boundaries and maximum rank use the configured XP thresholds", () => {
  assert.equal(getRankProgress(499).currentRank.name, "Rookie");
  assert.equal(getRankProgress(500).currentRank.name, "Explorer");
  assert.equal(getRankProgress(1499).currentRank.name, "Explorer");
  assert.equal(getRankProgress(1500).currentRank.name, "Scholar");
  assert.equal(getRankProgress(3500).currentRank.name, "Achiever");
  assert.equal(getRankProgress(7000).currentRank.name, "Elite");
  assert.equal(getRankProgress(12000).currentRank.name, "Grandmaster");
  const maxRank = getRankProgress(20000);
  assert.equal(maxRank.currentRank.name, "Luminary");
  assert.equal(maxRank.progressPercent, 100);
  assert.equal(maxRank.isMaxRank, true);
});

test("CAT score is normalized before applying the 70-point XP threshold", () => {
  const questions = [
    ...Array.from({ length: 30 }, () => ({ test: "TWK", answer: 0, optionCount: 5 })),
    ...Array.from({ length: 35 }, () => ({ test: "TIU", answer: 0, optionCount: 5 })),
    ...Array.from({ length: 45 }, () => ({ test: "TKP", answer: 0, optionCount: 5 }))
  ];
  const answers = questions.map((question, index) => {
    if (index < 65) return 0;
    if (index < 69) return 0;
    if (index === 69) return null;
    return 1;
  });
  const result = calculateTryoutResult("CAT", questions, answers);
  assert.equal(result.score, 385);
  assert.equal(result.scorePercent, 70);
  assert.equal(getXpForScore(result.scorePercent), 50);
});

test("a CAT result normalized to 69 earns 10 XP", async () => {
  const questions = catQuestionRefs();
  assert.equal(questions.length, 110);
  const start = await callHandler(tryoutHandler, "POST", {
    action: "start",
    test: "CAT",
    questions
  });
  assert.equal(start.status, 200);
  const answerKeys = {
    TWK: new Map(twkQuestions.map((question) => [question.id, question.answer])),
    TIU: new Map(tiuQuestions.map((question) => [question.id, question.answer])),
    TKP: new Map(tkpQuestions.map((question) => [question.id, question.answer]))
  };
  const answers = questions.map((reference, index) => {
    const correctAnswer = answerKeys[reference.test].get(reference.id);
    if (reference.test !== "TKP") return correctAnswer;
    const tkpIndex = index - 65;
    if (tkpIndex >= 42) return null;
    return tkpIndex < 3 ? correctAnswer : correctAnswer === 0 ? 1 : 0;
  });
  const completed = await callHandler(tryoutHandler, "POST", {
    action: "complete",
    attemptId: start.body.attemptId,
    answers
  });
  assert.equal(completed.status, 200);
  assert.equal(completed.body.result.score, 379);
  assert.equal(completed.body.result.scorePercent, 69);
  assert.equal(completed.body.result.xpAwarded, 10);
  assert.equal(hashFor("ruangskd:xp:totals").get(EMAIL), "10");
  const seen = await callHandler(tryoutHandler, "POST", { action: "seen", test: "CAT" });
  assert.deepEqual(Object.fromEntries(Object.entries(seen.body.seenIds).map(([subject, ids]) => [subject, ids.length])), {
    TWK: 30,
    TIU: 35,
    TKP: 45
  });
});

test("the server requires and verifies the selected question difficulty mix", async () => {
  const missingDifficulty = await callHandler(tryoutHandler, "POST", {
    action: "start",
    test: "TIU",
    questions: questionRefsForDifficulty("mudah")
  });
  assert.equal(missingDifficulty.status, 400);

  const mismatchedDifficulty = await callHandler(tryoutHandler, "POST", {
    action: "start",
    test: "TIU",
    difficulty: "sulit",
    questions: questionRefsForDifficulty("mudah")
  });
  assert.equal(mismatchedDifficulty.status, 400);

  const matchingDifficulty = await callHandler(tryoutHandler, "POST", {
    action: "start",
    test: "TIU",
    difficulty: "menengah",
    questions: questionRefsForDifficulty("menengah")
  });
  assert.equal(matchingDifficulty.status, 200);
  assert.equal(matchingDifficulty.body.difficulty, "menengah");
});

test("Starter can select each difficulty while remaining limited to 10 questions", async () => {
  setAccountValidity("1-day");
  const missingDifficulty = await callHandler(tryoutHandler, "POST", {
    action: "start",
    test: "TIU",
    questions: starterQuestionsForDifficulty("mudah").map((question) => ({ id: question.id, test: "TIU" }))
  });
  assert.equal(missingDifficulty.status, 400);

  for (const difficulty of ["mudah", "menengah", "sulit"]) {
    const questions = starterQuestionsForDifficulty(difficulty);
    assert.equal(questions.length, 10);
    const result = await callHandler(tryoutHandler, "POST", {
      action: "start",
      test: "TIU",
      difficulty,
      questions: questions.map((question) => ({ id: question.id, test: "TIU" }))
    });
    assert.equal(result.status, 200);
    assert.equal(result.body.difficulty, difficulty);
  }

  const tooManyQuestions = await callHandler(tryoutHandler, "POST", {
    action: "start",
    test: "TIU",
    difficulty: "menengah",
    questions: questionRefsForDifficulty("menengah")
  });
  assert.equal(tooManyQuestions.status, 403);
});

test("server issues results, ignores client score fields, and awards a result only once", async () => {
  const start = await callHandler(tryoutHandler, "POST", {
    action: "start",
    test: "TIU",
    difficulty: "mudah",
    questions: questionRefs()
  });
  assert.equal(start.status, 200);
  assert.equal(hashFor("ruangskd:xp:totals").has(EMAIL), false);

  const completion = {
    action: "complete",
    attemptId: start.body.attemptId,
    answers: answerSet(7),
    score: 100,
    xp: 999999
  };
  const [first, repeated] = await Promise.all([
    callHandler(tryoutHandler, "POST", completion),
    callHandler(tryoutHandler, "POST", completion)
  ]);
  assert.equal(first.status, 200);
  assert.equal(repeated.status, 200);
  assert.equal(first.body.result.score, 70);
  assert.equal(first.body.result.xpAwarded, 50);
  assert.equal([first.body.duplicate, repeated.body.duplicate].filter(Boolean).length, 1);
  assert.equal(hashFor("ruangskd:xp:totals").get(EMAIL), "50");
  const historyKey = `ruangskd:xp:history:${crypto.createHash("sha256").update(EMAIL).digest("hex")}`;
  assert.equal(redis.lists.get(historyKey).length, 1);
});

test("new completed sessions earn XP while an empty result is rejected", async () => {
  const firstStart = await callHandler(tryoutHandler, "POST", {
    action: "start",
    test: "TIU",
    difficulty: "mudah",
    questions: questionRefs()
  });
  const empty = await callHandler(tryoutHandler, "POST", {
    action: "complete",
    attemptId: firstStart.body.attemptId,
    answers: Array(10).fill(null)
  });
  assert.equal(empty.status, 400);
  assert.equal(hashFor("ruangskd:xp:totals").has(EMAIL), false);

  const secondStart = await callHandler(tryoutHandler, "POST", {
    action: "start",
    test: "TIU",
    difficulty: "mudah",
    questions: questionRefs()
  });
  const completed = await callHandler(tryoutHandler, "POST", {
    action: "complete",
    attemptId: secondStart.body.attemptId,
    answers: answerSet(10)
  });
  assert.equal(completed.status, 200);
  assert.equal(completed.body.result.score, 100);
  assert.equal(completed.body.result.xpAwarded, 50);
  assert.equal(hashFor("ruangskd:xp:totals").get(EMAIL), "50");
});

test("rank endpoint returns total XP, progress, and recent award history", async () => {
  const start = await callHandler(tryoutHandler, "POST", {
    action: "start",
    test: "TIU",
    difficulty: "mudah",
    questions: questionRefs()
  });
  await callHandler(tryoutHandler, "POST", {
    action: "complete",
    attemptId: start.body.attemptId,
    answers: answerSet(7)
  });
  const response = await callHandler(rankHandler, "GET");
  assert.equal(response.status, 200);
  assert.equal(response.body.totalXp, 50);
  assert.equal(response.body.currentRank.name, "Rookie");
  assert.equal(response.body.nextRank.name, "Explorer");
  assert.equal(response.body.history.length, 1);
});

test("tryout exposes only questions from completed sessions as seen", async () => {
  const initial = await callHandler(tryoutHandler, "POST", { action: "seen", test: "TIU" });
  assert.equal(initial.status, 200);
  assert.deepEqual(initial.body.seenIds.TIU, []);

  const start = await callHandler(tryoutHandler, "POST", {
    action: "start",
    test: "TIU",
    difficulty: "mudah",
    questions: questionRefs()
  });
  assert.equal(start.status, 200);
  const stillUnseen = await callHandler(tryoutHandler, "POST", { action: "seen", test: "TIU" });
  assert.deepEqual(stillUnseen.body.seenIds.TIU, []);

  await callHandler(tryoutHandler, "POST", {
    action: "complete",
    attemptId: start.body.attemptId,
    answers: answerSet(7)
  });
  const completed = await callHandler(tryoutHandler, "POST", { action: "seen", test: "TIU" });
  assert.deepEqual(new Set(completed.body.seenIds.TIU), new Set(questionRefs().map((question) => question.id)));
});

test("a completed tryout crossing a rank threshold reports the rank-up", async () => {
  hashFor("ruangskd:xp:totals").set(EMAIL, "450");
  const start = await callHandler(tryoutHandler, "POST", {
    action: "start",
    test: "TIU",
    difficulty: "mudah",
    questions: questionRefs()
  });
  const completed = await callHandler(tryoutHandler, "POST", {
    action: "complete",
    attemptId: start.body.attemptId,
    answers: answerSet(7)
  });
  assert.equal(completed.status, 200);
  assert.equal(completed.body.result.totalXp, 500);
  assert.deepEqual(completed.body.result.rankUp, { from: "Rookie", to: "Explorer" });
});

test("leaderboard rejects client-submitted scores", async () => {
  const response = await callHandler(leaderboardHandler, "POST", { score: 550 });
  assert.equal(response.status, 405);
  assert.equal(response.body.error, "Metode tidak diizinkan.");
});

test("leaderboard returns the five highest users by XP, including expired accounts", async () => {
  const users = hashFor("ruangskd:users");
  const totals = hashFor("ruangskd:xp:totals");
  const now = Date.now();
  const rankedUsers = [
    { email: EMAIL, name: "XP Tester", xp: 20000, validity: "forever", expiresAt: null },
    { email: "gm@example.com", name: "Grand Master", xp: 12000, validity: "forever", expiresAt: null },
    { email: "elite@example.com", name: "Elite Player", xp: 7000, validity: "forever", expiresAt: null },
    { email: "achiever@example.com", name: "Achiever Player", xp: 3500, validity: "forever", expiresAt: null },
    { email: "scholar@example.com", name: "Scholar Player", xp: 1500, validity: "7-days", expiresAt: now + 100000 },
    { email: "explorer@example.com", name: "Explorer Player", xp: 500, validity: "forever", expiresAt: null },
    { email: "expired@example.com", name: "Expired Player", xp: 25000, validity: "1-day", expiresAt: now - 1000 },
    { email: "new@example.com", name: "New Player", xp: 0, validity: "forever", expiresAt: null }
  ];
  rankedUsers.forEach(({ email, name, xp, validity, expiresAt }) => {
    users.set(email, JSON.stringify({ name, validity, expiresAt }));
    totals.set(email, String(xp));
  });

  const response = await callHandler(leaderboardHandler, "GET");
  assert.equal(response.status, 200);
  assert.deepEqual(response.body.rankLeaderboard.map((user) => user.username), [
    "Expired Player",
    "XP Tester",
    "Grand Master",
    "Elite Player",
    "Achiever Player"
  ]);
  assert.equal(response.body.rankLeaderboard[0].rank, "Luminary");
  assert.equal(response.body.rankLeaderboard[0].totalXp, 25000);
  assert.deepEqual(response.body.rankXpLeaderboard, { rank: 2, participantCount: 7 });
});

test("expired Starter accounts remain in the XP leaderboard with their name and points", async () => {
  const users = hashFor("ruangskd:users");
  const totals = hashFor("ruangskd:xp:totals");
  const expiresAt = Date.now() - 60 * 60 * 1000;
  users.set(EMAIL, JSON.stringify({
    name: "Starter Tester",
    validity: "1-day",
    expiresAt
  }));
  totals.set(EMAIL, "500");
  users.set("top@example.com", JSON.stringify({
    name: "Top Player",
    validity: "forever",
    expiresAt: null
  }));
  totals.set("top@example.com", "1000");
  redis.strings.set(SESSION_KEY, JSON.stringify({
    role: "user",
    email: EMAIL,
    name: "Starter Tester",
    validity: "1-day",
    expiresAt
  }));

  const response = await callHandler(leaderboardHandler, "GET");
  assert.equal(response.status, 200);
  assert.deepEqual(response.body.rankXpLeaderboard, { rank: null, participantCount: 2 });
  assert.deepEqual(response.body.rankLeaderboard.map((user) => user.username), [
    "Top Player",
    "Starter Tester"
  ]);
  assert.equal(response.body.rankLeaderboard[1].rank, "Explorer");
  assert.equal(response.body.rankLeaderboard[1].totalXp, 500);
  assert.equal(response.body.leaderboard.rank, null);
});
