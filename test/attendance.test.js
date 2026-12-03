const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const { afterEach, beforeEach, test } = require("node:test");
const attendanceHandler = require("../api/attendance");
const { getAttendanceSummary, getJakartaDate } = require("../lib/attendance");

const EMAIL = "attendance-test@example.com";
const SESSION_TOKEN = crypto.randomBytes(32).toString("base64url");
const SESSION_KEY = `ruangskd:session:${crypto.createHash("sha256").update(SESSION_TOKEN).digest("hex")}`;
let redis;
let originalFetch;
let originalEnvironment;

function executeCommand(command) {
  const [operation, ...args] = command;
  if (operation === "GET") return redis.strings.get(args[0]) || null;
  if (operation === "HGET") return redis.hashes.get(args[0]) && redis.hashes.get(args[0]).get(args[1]) || null;
  if (operation === "SADD") {
    const [key, ...members] = args;
    if (!redis.sets.has(key)) redis.sets.set(key, new Set());
    const set = redis.sets.get(key);
    const size = set.size;
    members.forEach((member) => set.add(member));
    return set.size - size;
  }
  if (operation === "SMEMBERS") return Array.from(redis.sets.get(args[0]) || []);
  throw new Error(`Unsupported fake Redis command: ${operation}`);
}

function callHandler(method) {
  const response = {
    statusCode: 0,
    headers: {},
    setHeader(name, value) { this.headers[name] = value; },
    end(value) { this.body = value; }
  };
  const request = {
    method,
    headers: { cookie: `ruangskd_session=${SESSION_TOKEN}` },
    socket: {}
  };
  return attendanceHandler(request, response).then(() => ({
    status: response.statusCode,
    body: JSON.parse(response.body || "{}")
  }));
}

beforeEach(() => {
  originalFetch = global.fetch;
  originalEnvironment = {
    url: process.env.UPSTASH_REDIS_REST_URL,
    token: process.env.UPSTASH_REDIS_REST_TOKEN
  };
  redis = { strings: new Map(), sets: new Map(), hashes: new Map() };
  redis.hashes.set("ruangskd:users", new Map([[EMAIL, JSON.stringify({ name: "Attendance Tester" })]]));
  redis.strings.set(SESSION_KEY, JSON.stringify({ role: "user", email: EMAIL }));
  global.fetch = async (url, options) => ({
    ok: true,
    json: async () => ({ result: executeCommand(JSON.parse(options.body)) })
  });
  process.env.UPSTASH_REDIS_REST_URL = "https://redis.test";
  process.env.UPSTASH_REDIS_REST_TOKEN = "test-token";
});

afterEach(() => {
  global.fetch = originalFetch;
  if (originalEnvironment.url === undefined) delete process.env.UPSTASH_REDIS_REST_URL;
  else process.env.UPSTASH_REDIS_REST_URL = originalEnvironment.url;
  if (originalEnvironment.token === undefined) delete process.env.UPSTASH_REDIS_REST_TOKEN;
  else process.env.UPSTASH_REDIS_REST_TOKEN = originalEnvironment.token;
});

test("attendance streak includes today or remains active through yesterday", () => {
  const today = "2026-12-01";
  assert.equal(getAttendanceSummary([today, "2026-11-30", "2026-11-29"], today).streak, 3);
  assert.equal(getAttendanceSummary(["2026-11-30", "2026-11-29"], today).streak, 2);
  assert.equal(getAttendanceSummary(["2026-11-29"], today).streak, 0);
});

test("attendance week is Monday through Sunday with the current check-in marked", () => {
  const summary = getAttendanceSummary(["2026-11-30", "2026-12-01"], "2026-12-01");
  assert.deepEqual(summary.week.map((day) => day.date), [
    "2026-11-30", "2026-12-01", "2026-12-02", "2026-12-03",
    "2026-12-04", "2026-12-05", "2026-12-06"
  ]);
  assert.equal(summary.week[1].checkedIn, true);
  assert.equal(summary.week[1].isToday, true);
  assert.equal(summary.checkedInToday, true);
});

test("daily attendance records a user once and returns the current streak", async () => {
  const key = `ruangskd:attendance:${crypto.createHash("sha256").update(EMAIL).digest("hex")}`;
  const previousDate = new Date(`${getJakartaDate()}T00:00:00.000Z`);
  previousDate.setUTCDate(previousDate.getUTCDate() - 1);
  redis.sets.set(key, new Set([previousDate.toISOString().slice(0, 10)]));

  const first = await callHandler("POST");
  const repeated = await callHandler("POST");

  assert.equal(first.status, 200);
  assert.equal(first.body.checkedInToday, true);
  assert.equal(first.body.streak, 2);
  assert.equal(repeated.status, 200);
  assert.equal(repeated.body.streak, 2);
  assert.equal(redis.sets.get(key).size, 2);
});

test("attendance rejects unauthenticated users", async () => {
  redis.strings.clear();
  const response = await callHandler("GET");
  assert.equal(response.status, 401);
});
