const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const { afterEach, beforeEach, test } = require("node:test");
const adminDashboardHandler = require("../lib/admin-dashboard");
const questionBankHandler = require("../api/question-bank");
const questionImageHandler = require("../api/question-image");
const tryoutHandler = require("../api/tryout");
const { getQuestionBank } = require("../lib/question-bank");
const { QUESTION_BANKS } = require("../lib/question-bank");
const { getJakartaDate } = require("../lib/attendance");

const ADMIN_TOKEN = crypto.randomBytes(32).toString("base64url");
const USER_TOKEN = crypto.randomBytes(32).toString("base64url");
const ADMIN_SESSION_KEY = `ruangskd:session:${crypto.createHash("sha256").update(ADMIN_TOKEN).digest("hex")}`;
const USER_SESSION_KEY = `ruangskd:session:${crypto.createHash("sha256").update(USER_TOKEN).digest("hex")}`;
const EMAIL = "bank-test@example.com";
let redis;
let originalFetch;
let originalEnvironment;

function hashFor(key) {
  if (!redis.hashes.has(key)) redis.hashes.set(key, new Map());
  return redis.hashes.get(key);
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
  if (operation === "HGET") return hashFor(args[0]).get(args[1]) || null;
  if (operation === "HGETALL") {
    return Array.from(hashFor(args[0]).entries()).flatMap(([field, value]) => [field, value]);
  }
  if (operation === "LRANGE") {
    const list = redis.lists.get(args[0]) || [];
    return list.slice(Number(args[1]), Number(args[2]) + 1);
  }
  if (operation === "EVAL") {
    const keyCount = Number(args[1]);
    const [key, imageKey] = args.slice(2, 2 + keyCount);
    const [subject, questionsJson, imagesJson] = args.slice(2 + keyCount);
    const hash = hashFor(key);
    const existing = hash.has(subject) ? JSON.parse(hash.get(subject)) : [];
    const questions = JSON.parse(questionsJson);
    const ids = new Set(existing.map((question) => question.id));
    if (questions.some((question) => ids.has(question.id))) return -1;
    hash.set(subject, JSON.stringify(existing.concat(questions)));
    if (imagesJson) {
      for (const [field, image] of Object.entries(JSON.parse(imagesJson))) {
        hashFor(imageKey).set(field, image);
      }
    }
    return questions.length;
  }
  throw new Error(`Unsupported fake Redis command: ${operation}`);
}

function mockDatabase() {
  redis = { strings: new Map(), hashes: new Map(), lists: new Map() };
  redis.strings.set(ADMIN_SESSION_KEY, JSON.stringify({ role: "admin", username: "Root" }));
  redis.strings.set(USER_SESSION_KEY, JSON.stringify({
    role: "user", email: EMAIL, name: "Bank Tester", validity: "7-days", expiresAt: null
  }));
  hashFor("ruangskd:users").set(EMAIL, JSON.stringify({
    name: "Bank Tester", validity: "7-days", expiresAt: null
  }));
  hashFor("ruangskd:users").set("dummy@example.com", JSON.stringify({ name: "Dummy", dummy: true }));
  hashFor("ruangskd:users").set("second@example.com", JSON.stringify({ name: "Second" }));
  redis.lists.set("ruangskd:reviews", [
    JSON.stringify({ rating: 5, comment: "Bagus" }),
    JSON.stringify({ rating: 4, comment: "Membantu" }),
    JSON.stringify({ rating: 3, comment: "Cukup" })
  ]);
  global.fetch = async (url, options) => ({
    ok: true,
    json: async () => ({ result: executeCommand(JSON.parse(options.body)) })
  });
  process.env.UPSTASH_REDIS_REST_URL = "https://redis.test";
  process.env.UPSTASH_REDIS_REST_TOKEN = "test-token";
  process.env.VERCEL = "1";
}

function callHandler(handler, method, body, token = ADMIN_TOKEN, url = "/api/test") {
  const response = {
    statusCode: 0,
    headers: {},
    setHeader(name, value) { this.headers[name] = value; },
    end(value) { this.body = value; }
  };
  const request = {
    method,
    url,
    headers: {
      ...(token ? { cookie: `ruangskd_session=${token}` } : {}),
      host: "example.com",
      "content-type": "application/json"
    },
    body,
    socket: {}
  };
  return handler(request, response).then(() => ({
    status: response.statusCode,
    body: JSON.parse(response.body || "{}")
  }));
}

function callRawHandler(handler, method, token, url) {
  const response = {
    statusCode: 0,
    headers: {},
    setHeader(name, value) { this.headers[name] = value; },
    end(value) { this.body = value; }
  };
  const request = {
    method,
    url,
    headers: { cookie: `ruangskd_session=${token}`, host: "example.com" },
    socket: {}
  };
  return handler(request, response).then(() => ({
    status: response.statusCode,
    headers: response.headers,
    body: response.body
  }));
}

function question(id, overrides = {}) {
  return {
    id,
    category: "PENALARAN NUMERIK",
    difficulty: "mudah",
    question: "Berapakah hasil 2 + 2?",
    options: ["3", "4", "5", "6", "7"],
    answer: 1,
    explanation: "2 + 2 = 4.",
    ...overrides
  };
}

beforeEach(() => {
  originalFetch = global.fetch;
  originalEnvironment = {
    url: process.env.UPSTASH_REDIS_REST_URL,
    token: process.env.UPSTASH_REDIS_REST_TOKEN,
    vercel: process.env.VERCEL
  };
  mockDatabase();
});

afterEach(() => {
  global.fetch = originalFetch;
  for (const [key, value] of Object.entries({
    UPSTASH_REDIS_REST_URL: originalEnvironment.url,
    UPSTASH_REDIS_REST_TOKEN: originalEnvironment.token,
    VERCEL: originalEnvironment.vercel
  })) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
});

test("admin dashboard counts real accounts and reports review count and average", async () => {
  const today = getJakartaDate();
  const yesterdayDate = new Date(`${today}T00:00:00.000Z`);
  yesterdayDate.setUTCDate(yesterdayDate.getUTCDate() - 1);
  hashFor("ruangskd:users").set(EMAIL, JSON.stringify({
    name: "Bank Tester",
    validity: "7-days",
    expiresAt: null,
    createdAt: Date.parse(`${today}T12:00:00+07:00`)
  }));
  hashFor("ruangskd:users").set("second@example.com", JSON.stringify({
    name: "Second",
    createdAt: Date.parse(`${yesterdayDate.toISOString().slice(0, 10)}T12:00:00+07:00`)
  }));
  hashFor("ruangskd:users").set("dummy@example.com", JSON.stringify({
    name: "Dummy",
    dummy: true,
    createdAt: Date.now()
  }));

  const result = await callHandler(adminDashboardHandler, "GET");
  assert.equal(result.status, 200);
  assert.equal(result.body.totalUsers, 2);
  assert.equal(result.body.totalRatings, 3);
  assert.equal(result.body.averageRating, 4);
  assert.equal(result.body.newUsersToday, 1);
  assert.equal(result.body.newUsersByDay.length, 7);
  assert.equal(result.body.newUsersByDay[6].date, today);
  assert.equal(result.body.newUsersByDay[6].count, 1);
  assert.equal(result.body.newUsersByDay[5].count, 1);

  const denied = await callHandler(adminDashboardHandler, "GET", undefined, USER_TOKEN);
  assert.equal(denied.status, 401);
});

test("question bank imports are admin-only, reject duplicate IDs, and feed the tryout bank", async () => {
  const imported = question("admin-added-01");
  const result = await callHandler(questionBankHandler, "POST", {
    collection: "tryout",
    subject: "TIU",
    questions: [imported]
  });
  assert.equal(result.status, 201);
  assert.equal(result.body.importedCount, 1);

  const uploaded = await callHandler(
    questionBankHandler,
    "GET",
    undefined,
    USER_TOKEN,
    "/api/question-bank?collection=tryout&subject=TIU"
  );
  assert.equal(uploaded.status, 200);
  assert.deepEqual(uploaded.body.questions.map((item) => item.id), [imported.id]);
  assert.ok((await getQuestionBank("tryout", "TIU")).some((item) => item.id === imported.id));

  const duplicate = await callHandler(questionBankHandler, "POST", {
    collection: "tryout",
    subject: "TIU",
    questions: [imported]
  });
  assert.equal(duplicate.status, 409);

  const denied = await callHandler(questionBankHandler, "POST", {
    collection: "tryout",
    subject: "TIU",
    questions: [question("user-added-01")]
  }, USER_TOKEN);
  assert.equal(denied.status, 401);
});

test("CAT imports can be referenced by a new CAT attempt", async () => {
  const imported = question("cat-twk-added-01", { category: "PANCASILA", difficulty: "sulit" });
  const upload = await callHandler(questionBankHandler, "POST", {
    collection: "cat",
    subject: "TWK",
    questions: [imported]
  });
  assert.equal(upload.status, 201);

  const references = [
    ...QUESTION_BANKS.TWK.slice(0, 30).map((item) => ({ id: item.id, test: "TWK" })),
    ...QUESTION_BANKS.TIU.filter((item) => item.category !== "PENALARAN FIGURAL"
      && !item.figureSequence && !item.figureOptions).slice(0, 35)
      .map((item) => ({ id: item.id, test: "TIU" })),
    ...QUESTION_BANKS.TKP.slice(0, 45).map((item) => ({ id: item.id, test: "TKP" }))
  ];
  references[0] = { id: imported.id, test: "TWK" };
  const account = JSON.stringify({ name: "Bank Tester", validity: "7-days", expiresAt: null });
  hashFor("ruangskd:users").set(EMAIL, account);
  const userToken = USER_TOKEN;
  const started = await callHandler(tryoutHandler, "POST", {
    action: "start",
    test: "CAT",
    questions: references
  }, userToken);
  assert.equal(started.status, 200);
  assert.equal(started.body.success, true);
});

test("bank upload rejects invalid difficulty and CAT figural questions", async () => {
  const invalidDifficulty = await callHandler(questionBankHandler, "POST", {
    collection: "tryout",
    subject: "TWK",
    questions: [question("wrong-difficulty", { difficulty: "expert" })]
  });
  assert.equal(invalidDifficulty.status, 400);

  const figural = question("cat-figural-01", {
    category: "PENALARAN FIGURAL",
    figureSequence: ["circle", "square"],
    figureOptions: [["circle"], ["square"], ["triangle"], ["diamond"], ["star"]]
  });
  const invalidCat = await callHandler(questionBankHandler, "POST", {
    collection: "cat",
    subject: "TIU",
    questions: [figural]
  });
  assert.equal(invalidCat.status, 400);
});

test("admin figural import stores question and option images for authenticated tryout users", async () => {
  const webp = Buffer.from([82, 73, 70, 70, 0, 0, 0, 0, 87, 69, 66, 80]).toString("base64");
  const image = { mimeType: "image/webp", data: webp };
  const result = await callHandler(questionBankHandler, "POST", {
    action: "import-figural",
    collection: "tryout",
    subject: "TIU",
    question: {
      id: "figural-image-001",
      difficulty: "menengah",
      question: "Pilih gambar yang melanjutkan pola.",
      options: ["A", "B", "C", "D", "E"],
      answer: 2,
      explanation: "Bentuk berputar 90 derajat searah jarum jam."
    },
    images: { question: image, options: Array(5).fill(image) }
  });
  assert.equal(result.status, 201);

  const regularQuestionRefs = [
    { id: "figural-image-001", test: "TIU" },
    ...QUESTION_BANKS.TIU.slice(0, 14).map((question) => ({ id: question.id, test: "TIU" }))
  ];
  const tryout = await callHandler(tryoutHandler, "POST", {
    action: "start",
    test: "TIU",
    questions: regularQuestionRefs
  }, USER_TOKEN);
  assert.equal(tryout.status, 200);
  assert.equal(tryout.body.success, true);

  const bank = await callHandler(
    questionBankHandler,
    "GET",
    undefined,
    USER_TOKEN,
    "/api/question-bank?collection=tryout&subject=TIU"
  );
  const imported = bank.body.questions.find((item) => item.id === "figural-image-001");
  assert.equal(typeof imported.questionImage, "string");
  assert.equal(imported.optionImages.length, 5);
  assert.ok(imported.optionImages.every((url) => typeof url === "string"));

  const imageResponse = await callRawHandler(
    questionImageHandler,
    "GET",
    USER_TOKEN,
    "/api/question-image?collection=tryout&subject=TIU&id=figural-image-001&slot=option-4"
  );
  assert.equal(imageResponse.status, 200);
  assert.equal(imageResponse.headers["Content-Type"], "image/webp");
  assert.equal(Buffer.from(imageResponse.body).toString("base64"), webp);

  const unauthenticated = await callRawHandler(
    questionImageHandler,
    "GET",
    null,
    "/api/question-image?collection=tryout&subject=TIU&id=figural-image-001&slot=question"
  );
  assert.equal(unauthenticated.status, 401);
});
