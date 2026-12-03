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
let discordRequests;
let discordStatus;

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
  if (operation === "LLEN") return (redis.lists.get(args[0]) || []).length;
  if (operation === "EVAL") {
    const keyCount = Number(args[1]);
    const keys = args.slice(2, 2 + keyCount);
    const values = args.slice(2 + keyCount);
    const reports = redis.lists.get(keys[0]) || [];
    if (keyCount === 1) {
      reports.unshift(values[0]);
      if (reports.length > Number(values[1])) reports.pop();
      redis.lists.set(keys[0], reports);
      return 1;
    }
    if (keyCount === 2) {
      const reportIndex = reports.findIndex((entry) => JSON.parse(entry).id === values[0]);
      if (reportIndex === -1) return 0;
      const [removed] = reports.splice(reportIndex, 1);
      const report = JSON.parse(removed);
      if (typeof report.imageId === "string") hashFor(keys[1]).delete(report.imageId);
      redis.lists.set(keys[0], reports);
      return 1;
    }
    throw new Error(`Unsupported fake Redis EVAL key count: ${keyCount}`);
  }
  throw new Error(`Unsupported fake Redis command: ${operation}`);
}

function mockDatabase() {
  redis = { strings: new Map(), hashes: new Map(), lists: new Map() };
  discordRequests = [];
  discordStatus = 204;
  redis.strings.set(ADMIN_SESSION_KEY, JSON.stringify({ role: "admin", username: "Root" }));
  redis.strings.set(USER_SESSION_KEY, JSON.stringify({
    role: "user", email: EMAIL, name: "Bug Reporter", validity: "7-days", expiresAt: null
  }));
  hashFor("ruangskd:users").set(EMAIL, JSON.stringify({ name: "Bug Reporter" }));
  global.fetch = async (url, options) => {
    if (new URL(url).hostname === "discord.com") {
      discordRequests.push({
        method: options.method,
        payload: JSON.parse(options.body.get("payload_json")),
        image: options.body.get("files[0]")
      });
      return { ok: discordStatus >= 200 && discordStatus < 300, status: discordStatus };
    }
    return {
      ok: true,
      json: async () => ({ result: executeCommand(JSON.parse(options.body)) })
    };
  };
  process.env.UPSTASH_REDIS_REST_URL = "https://redis.test";
  process.env.UPSTASH_REDIS_REST_TOKEN = "test-token";
  process.env.DISCORD_BUG_REPORT_WEBHOOK_URL = "https://discord.com/api/webhooks/1234567890/test-token";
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
    token: process.env.UPSTASH_REDIS_REST_TOKEN,
    discordWebhookUrl: process.env.DISCORD_BUG_REPORT_WEBHOOK_URL
  };
  mockDatabase();
});

afterEach(() => {
  global.fetch = originalFetch;
  for (const [key, value] of Object.entries({
    UPSTASH_REDIS_REST_URL: originalEnvironment.url,
    UPSTASH_REDIS_REST_TOKEN: originalEnvironment.token,
    DISCORD_BUG_REPORT_WEBHOOK_URL: originalEnvironment.discordWebhookUrl
  })) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
});

test("user can submit a report and send its image to Discord while admin sees text only", async () => {
  const submitted = await callHandler("POST", {
    image: `data:image/webp;base64,${WEBP}`,
    description: "Tombol mulai tidak merespons."
  }, USER_TOKEN);
  assert.equal(submitted.status, 201);
  assert.deepEqual(JSON.parse(submitted.body), { success: true });
  assert.equal(discordRequests.length, 1);
  assert.equal(discordRequests[0].method, "POST");
  assert.equal(discordRequests[0].payload.embeds[0].title, "Laporan bug dari Bug Reporter");
  assert.equal(discordRequests[0].payload.embeds[0].description, "Tombol mulai tidak merespons.");
  assert.equal(discordRequests[0].payload.embeds[0].image.url, "attachment://laporan-bug.webp");
  assert.deepEqual(discordRequests[0].payload.allowed_mentions, { parse: [] });
  assert.equal(discordRequests[0].image.name, "laporan-bug.webp");
  assert.equal(discordRequests[0].image.type, "image/webp");
  assert.equal(Buffer.from(await discordRequests[0].image.arrayBuffer()).toString("base64"), WEBP);

  const count = await callHandler("GET", undefined, ADMIN_TOKEN, "/api/bug-reports?count=1");
  assert.equal(count.status, 200);
  assert.deepEqual(JSON.parse(count.body), { count: 1 });
  const deniedCount = await callHandler("GET", undefined, USER_TOKEN, "/api/bug-reports?count=1");
  assert.equal(deniedCount.status, 401);

  const listed = await callHandler("GET", undefined, ADMIN_TOKEN);
  assert.equal(listed.status, 200);
  const [report] = JSON.parse(listed.body);
  assert.equal(report.username, "Bug Reporter");
  assert.equal(report.description, "Tombol mulai tidak merespons.");
  assert.deepEqual(Object.keys(report).sort(), ["createdAt", "description", "id", "username"]);
  assert.equal(JSON.stringify(report).includes(WEBP), false);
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

test("admin bug report list returns report text without exposing legacy image fields", async () => {
  const reportId = crypto.randomUUID();
  redis.lists.set("ruangskd:bug-reports", [JSON.stringify({
    id: reportId,
    imageId: crypto.randomUUID(),
    username: "Legacy User",
    description: "Laporan lama",
    createdAt: new Date().toISOString()
  })]);
  const listed = await callHandler("GET", undefined, ADMIN_TOKEN);
  assert.equal(listed.status, 200);
  const [report] = JSON.parse(listed.body);
  assert.equal(report.description, "Laporan lama");
  assert.equal(Object.hasOwn(report, "imageId"), false);

  assert.equal((await callHandler("GET", undefined, USER_TOKEN)).status, 401);
});

test("admin can mark a report fixed and delete it from the list", async () => {
  const reportId = crypto.randomUUID();
  const imageId = crypto.randomUUID();
  const report = {
    id: reportId,
    imageId,
    username: "Legacy User",
    description: "Laporan yang sudah diperbaiki",
    createdAt: new Date().toISOString()
  };
  redis.lists.set("ruangskd:bug-reports", [JSON.stringify(report)]);
  hashFor("ruangskd:bug-report-images").set(imageId, "legacy-image-data");

  const denied = await callHandler("DELETE", undefined, USER_TOKEN, `/api/bug-reports?id=${reportId}`);
  assert.equal(denied.status, 401);
  assert.equal(redis.lists.get("ruangskd:bug-reports").length, 1);

  const invalidId = await callHandler("DELETE", undefined, ADMIN_TOKEN, "/api/bug-reports?id=invalid");
  assert.equal(invalidId.status, 400);

  const deleted = await callHandler("DELETE", undefined, ADMIN_TOKEN, `/api/bug-reports?id=${reportId}`);
  assert.equal(deleted.status, 200);
  assert.deepEqual(JSON.parse(deleted.body), { success: true });
  assert.deepEqual(redis.lists.get("ruangskd:bug-reports"), []);
  assert.equal(hashFor("ruangskd:bug-report-images").has(imageId), false);

  const count = await callHandler("GET", undefined, ADMIN_TOKEN, "/api/bug-reports?count=1");
  assert.deepEqual(JSON.parse(count.body), { count: 0 });
  const missing = await callHandler("DELETE", undefined, ADMIN_TOKEN, `/api/bug-reports?id=${reportId}`);
  assert.equal(missing.status, 404);
});

test("bug report submission fails clearly when Discord webhook is missing or rejects the report", async () => {
  const payload = {
    image: `data:image/webp;base64,${WEBP}`,
    description: "Tombol tidak berfungsi."
  };
  delete process.env.DISCORD_BUG_REPORT_WEBHOOK_URL;
  const unconfigured = await callHandler("POST", payload, USER_TOKEN);
  assert.equal(unconfigured.status, 503);
  assert.match(JSON.parse(unconfigured.body).error, /Webhook laporan bug belum dikonfigurasi/);
  assert.equal(discordRequests.length, 0);

  process.env.DISCORD_BUG_REPORT_WEBHOOK_URL = "https://discord.com/api/webhooks/1234567890/test-token";
  discordStatus = 500;
  const rejected = await callHandler("POST", payload, USER_TOKEN);
  assert.equal(rejected.status, 502);
  assert.match(JSON.parse(rejected.body).error, /Webhook Discord menolak/);
  assert.equal(redis.lists.get("ruangskd:bug-reports"), undefined);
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
