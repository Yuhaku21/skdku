const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const { afterEach, beforeEach, test } = require("node:test");
const authHandler = require("../api/auth");

const ADMIN_TOKEN = crypto.randomBytes(32).toString("base64url");
const ADMIN_SESSION_KEY = `ruangskd:session:${crypto.createHash("sha256").update(ADMIN_TOKEN).digest("hex")}`;
let redis;
let originalFetch;
let originalEnvironment;
let sentEmails;
let failEmailSend;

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
  if (operation === "DEL") return args.reduce((count, key) => count + Number(redis.strings.delete(key)), 0);
  if (operation === "HGET") return hashFor(args[0]).get(args[1]) || null;
  if (operation === "HSETNX") {
    const hash = hashFor(args[0]);
    if (hash.has(args[1])) return 0;
    hash.set(args[1], args[2]);
    return 1;
  }
  if (operation === "HSET") {
    hashFor(args[0]).set(args[1], String(args[2]));
    return 1;
  }
  throw new Error(`Unsupported fake Redis command: ${operation}`);
}

function getVerificationToken() {
  const verificationUrl = sentEmails[0].html.match(/href="([^"]*verify-email[^"]*)"/)[1];
  return new URL(verificationUrl).searchParams.get("token");
}

async function callHandler(body, token) {
  const response = {
    statusCode: 0,
    headers: {},
    setHeader(name, value) { this.headers[name] = value; },
    end(value) { this.body = value; }
  };
  const request = {
    method: "POST",
    headers: {
      ...(token ? { cookie: `ruangskd_session=${token}` } : {}),
      host: "example.com",
      "content-type": "application/json"
    },
    body,
    socket: {}
  };
  await authHandler(request, response);
  return { status: response.statusCode, headers: response.headers, body: JSON.parse(response.body || "{}") };
}

beforeEach(() => {
  originalFetch = global.fetch;
  originalEnvironment = { ...process.env };
  redis = { strings: new Map(), hashes: new Map() };
  sentEmails = [];
  failEmailSend = false;
  redis.strings.set(ADMIN_SESSION_KEY, JSON.stringify({ role: "admin", username: "Root" }));
  process.env.UPSTASH_REDIS_REST_URL = "https://redis.test";
  process.env.UPSTASH_REDIS_REST_TOKEN = "test-token";
  process.env.RESEND_API_KEY = "test-email-token";
  process.env.EMAIL_FROM = "Ruang SKD <noreply@example.com>";
  process.env.APP_BASE_URL = "https://skdku.example.com";
  global.fetch = async (url, options) => {
    if (url === "https://redis.test") {
      return { ok: true, json: async () => ({ result: executeCommand(JSON.parse(options.body)) }) };
    }
    if (url === "https://api.resend.com/emails") {
      sentEmails.push(JSON.parse(options.body));
      return {
        ok: !failEmailSend,
        status: failEmailSend ? 422 : 200,
        json: async () => ({ message: "The sender domain is not verified" })
      };
    }
    throw new Error(`Unexpected fetch URL: ${url}`);
  };
});

afterEach(() => {
  global.fetch = originalFetch;
  for (const key of Object.keys(process.env)) {
    if (!(key in originalEnvironment)) delete process.env[key];
  }
  Object.assign(process.env, originalEnvironment);
});

test("Starter registration requires email verification before login", async () => {
  const registration = await callHandler({
    action: "starter-register",
    name: "Email Tester",
    email: "tester@example.com",
    password: "A-secure-password-123"
  });
  assert.equal(registration.status, 201);
  assert.equal(registration.body.verificationRequired, true);
  assert.equal(registration.headers["Set-Cookie"], undefined);
  assert.equal(sentEmails.length, 1);
  assert.equal(sentEmails[0].to[0], "tester@example.com");
  assert.equal(sentEmails[0].subject, "Verifikasi akun kamu");

  const blockedLogin = await callHandler({
    action: "user-login",
    email: "tester@example.com",
    password: "A-secure-password-123"
  });
  assert.equal(blockedLogin.status, 403);
  assert.match(blockedLogin.body.error, /belum diverifikasi/);

  const verification = await callHandler({ action: "verify-email", token: getVerificationToken() });
  assert.equal(verification.status, 200);
  assert.equal(verification.body.success, true);
  const verifiedAccount = JSON.parse(hashFor("ruangskd:users").get("tester@example.com"));
  assert.equal(verifiedAccount.emailVerified, true);
  assert.ok(verifiedAccount.expiresAt - verifiedAccount.emailVerifiedAt >= 24 * 60 * 60 * 1000 - 1000);

  const login = await callHandler({
    action: "user-login",
    email: "tester@example.com",
    password: "A-secure-password-123"
  });
  assert.equal(login.status, 200);
  assert.match(login.headers["Set-Cookie"], /^ruangskd_session=/);
  assert.equal(sentEmails.length, 1);
});

test("Admin-created accounts also send a verification email", async () => {
  const result = await callHandler({
    action: "create-user",
    name: "Admin User",
    email: "admin-created@example.com",
    password: "A-secure-password-123",
    validity: "7-days"
  }, ADMIN_TOKEN);

  assert.equal(result.status, 201);
  assert.equal(sentEmails.length, 1);
  assert.equal(sentEmails[0].to[0], "admin-created@example.com");
  const account = JSON.parse(hashFor("ruangskd:users").get("admin-created@example.com"));
  assert.equal(account.emailVerified, false);
});

test("Existing accounts remain usable and failed email sends can be retried", async () => {
  const legacyEmail = "legacy@example.com";
  const legacyPassword = "Legacy-password-123";
  const legacySalt = crypto.randomBytes(16).toString("hex");
  const legacyHash = crypto.pbkdf2Sync(legacyPassword, legacySalt, 120000, 32, "sha256").toString("hex");
  hashFor("ruangskd:users").set(legacyEmail, JSON.stringify({
    name: "Legacy User",
    salt: legacySalt,
    passwordHash: legacyHash,
    validity: "forever",
    expiresAt: null
  }));
  const legacyLogin = await callHandler({
    action: "user-login",
    email: legacyEmail,
    password: legacyPassword
  });
  assert.equal(legacyLogin.status, 200);
  assert.equal(sentEmails.length, 0);

  failEmailSend = true;
  const originalConsoleError = console.error;
  console.error = () => {};
  let failedRegistration;
  try {
    failedRegistration = await callHandler({
      action: "starter-register",
      name: "Retry User",
      email: "retry@example.com",
      password: "A-secure-password-123"
    });
  } finally {
    console.error = originalConsoleError;
  }
  assert.equal(failedRegistration.status, 503);
  assert.match(failedRegistration.body.error, /sender domain is not verified/i);
  assert.doesNotMatch(failedRegistration.body.error, /test-email-token/);

  failEmailSend = false;
  const retryLogin = await callHandler({
    action: "user-login",
    email: "retry@example.com",
    password: "A-secure-password-123"
  });
  assert.equal(retryLogin.status, 403);
  assert.match(retryLogin.body.error, /tautan verifikasi telah dikirim/i);
  assert.equal(sentEmails.length, 2);
});

test("Verification rejects missing or invalid tokens", async () => {
  const result = await callHandler({ action: "verify-email", token: "invalid" });
  assert.equal(result.status, 400);
  assert.match(result.body.error, /tidak valid/);
});
