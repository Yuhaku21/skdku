const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const { afterEach, beforeEach, test } = require("node:test");
const bugReportsHandler = require("../api/bug-reports");

const ADMIN_TOKEN = crypto.randomBytes(32).toString("base64url");
const USER_TOKEN = crypto.randomBytes(32).toString("base64url");
const ADMIN_SESSION_KEY = `ruangskd:session:${crypto.createHash("sha256").update(ADMIN_TOKEN).digest("hex")}`;
const USER_SESSION_KEY = `ruangskd:session:${crypto.createHash("sha256").update(USER_TOKEN).digest("hex")}`;
const EMAIL = "bug-reporter@example.com";
const WEBP = Buffer.from([82, 73, 70, 70, 0, 0, 0, 0, 87, 69, 66, 80]).toString("base64");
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
    const [reportsKey, imagesKey] = args.slice(2, 2 + keyCount);
    const [reportJson, imageId, imageData, maxReports] = args.slice(2 + keyCount);
    hashFor(imagesKey).set(imageId, imageData);
    const reports = redis.lists.get(reportsKey) || [];
    reports.unshift(reportJson);
    if (reports.length > Number(maxReports)) {
      const removed = JSON.parse(reports.pop());
      hashFor(imagesKey).delete(removed.imageId);
    }
    redis.lists.set(reportsKey, reports);
    return 1;
  }
  throw new Error(`Unsupported fake Redis command: ${operation}`);
}

function mockDatabase() {
  redis = { strings: new Map(), hashes: new Map(), lists: new Map() };
  redis.strings.set(ADMIN_SESSION_KEY, JSON.stringify({ role: "admin", username: "Root" }));
  redis.strings.set(USER_SESSION_KEY, JSON.stringify({
    role: "user", email: EMAIL, name: "Bug Reporter", validity: "7-days", expiresAt: null
  }));
  hashFor("ruangskd:users").set(EMAIL, JSON.stringify({ name: "Bug Reporter" }));
  global.fetch = async (url, options) => ({
    ok: true,
    json: async () => ({ result: executeCommand(JSON.parse(options.body)) })
  });
  process.env.UPSTASH_REDIS_REST_URL = "https://redis.test";
  process.env.UPSTASH_REDIS_REST_TOKEN = "test-token";
}

function callHandler(method, body, token, url = "/api/bug-reports") {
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
  return bugReportsHandler(request, response).then(() => ({
    status: response.statusCode,
    headers: response.headers,
    body: response.body
  }));
}

beforeEach(() => {
  originalFetch = global.fetch;
  originalEnvironment = {
    url: process.env.UPSTASH_REDIS_REST_URL,
    token: process.env.UPSTASH_REDIS_REST_TOKEN
  };
  mockDatabase();
});

afterEach(() => {
  global.fetch = originalFetch;
  for (const [key, value] of Object.entries({
    UPSTASH_REDIS_REST_URL: originalEnvironment.url,
    UPSTASH_REDIS_REST_TOKEN: originalEnvironment.token
  })) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
});

test("user can submit a report and admin can view its details and image", async () => {
  const submitted = await callHandler("POST", {
    image: `data:image/webp;base64,${WEBP}`,
    description: "Tombol mulai tidak merespons."
  }, USER_TOKEN);
  assert.equal(submitted.status, 201);
  assert.deepEqual(JSON.parse(submitted.body), { success: true });

  const listed = await callHandler("GET", undefined, ADMIN_TOKEN);
  assert.equal(listed.status, 200);
  const [report] = JSON.parse(listed.body);
  assert.equal(report.username, "Bug Reporter");
  assert.equal(report.description, "Tombol mulai tidak merespons.");
  assert.ok(report.imageId);
  assert.equal(JSON.stringify(report).includes(WEBP), false);

  const image = await callHandler("GET", undefined, ADMIN_TOKEN, `/api/bug-reports?image=${report.imageId}`);
  assert.equal(image.status, 200);
  assert.equal(image.headers["Content-Type"], "image/webp");
  assert.equal(Buffer.from(image.body).toString("base64"), WEBP);
});

test("bug report submission rejects missing sessions and invalid images", async () => {
  const payload = { image: `data:image/webp;base64,${WEBP}`, description: "Tidak bisa menyimpan." };
  const unauthenticated = await callHandler("POST", payload, null);
  assert.equal(unauthenticated.status, 401);

  const invalidImage = await callHandler("POST", {
    image: "data:image/png;base64,invalid",
    description: "Tidak bisa menyimpan."
  }, USER_TOKEN);
  assert.equal(invalidImage.status, 400);
});

test("only admins can list and preview bug report images", async () => {
  const submitted = await callHandler("POST", {
    image: `data:image/webp;base64,${WEBP}`,
    description: "Tampilan salah."
  }, USER_TOKEN);
  assert.equal(submitted.status, 201);
  const [report] = JSON.parse((await callHandler("GET", undefined, ADMIN_TOKEN)).body);

  assert.equal((await callHandler("GET", undefined, USER_TOKEN)).status, 401);
  assert.equal((await callHandler(
    "GET", undefined, USER_TOKEN, `/api/bug-reports?image=${report.imageId}`
  )).status, 401);
});

test("admin dashboard is available through the consolidated bug reports function", async () => {
  const dashboard = await callHandler(
    "GET", undefined, ADMIN_TOKEN, "/api/bug-reports?action=admin-dashboard"
  );
  assert.equal(dashboard.status, 200);
  const statistics = JSON.parse(dashboard.body);
  assert.equal(statistics.totalUsers, 1);
  assert.equal(statistics.totalRatings, 0);
  assert.equal(statistics.newUsersByDay.length, 7);

  const denied = await callHandler(
    "GET", undefined, USER_TOKEN, "/api/bug-reports?action=admin-dashboard"
  );
  assert.equal(denied.status, 401);
});
