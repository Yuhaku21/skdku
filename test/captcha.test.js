const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const { afterEach, beforeEach, test } = require("node:test");
const authHandler = require("../api/auth");
const publicConfigHandler = require("../api/public-config");
const tryoutHandler = require("../api/tryout");

const ADMIN_TOKEN = crypto.randomBytes(32).toString("base64url");
const ADMIN_SESSION_KEY = `ruangskd:session:${crypto.createHash("sha256").update(ADMIN_TOKEN).digest("hex")}`;
let redis;
let originalFetch;
let originalEnvironment;
let turnstileSuccess;
let verifiedTokens;

function hashFor(key) {
  if (!redis.hashes.has(key)) redis.hashes.set(key, new Map());
  return redis.hashes.get(key);
}

function addAccount(email, validity) {
  const salt = "test-password-salt";
  const password = "A-secure-password-123";
  const passwordHash = crypto.pbkdf2Sync(password, salt, 120000, 32, "sha256").toString("hex");
  hashFor("ruangskd:users").set(email, JSON.stringify({
    name: "Captcha Tester",
    salt,
    passwordHash,
    validity,
    expiresAt: Date.now() + 60 * 60 * 1000,
    profilePhotoId: "123e4567-e89b-42d3-a456-426614174000"
  }));
  return password;
}

function executeCommand(command) {
  const [operation, ...args] = command;
  if (operation === "GET") return redis.strings.get(args[0]) || null;
  if (operation === "DEL") return args.reduce((count, key) => count + Number(redis.strings.delete(key)), 0);
  if (operation === "SET") {
    const [key, value, ...options] = args;
    if (options.includes("NX") && redis.strings.has(key)) return null;
    redis.strings.set(key, value);
    return "OK";
  }
  if (operation === "HGET") return hashFor(args[0]).get(args[1]) || null;
  if (operation === "HDEL") return Number(hashFor(args[0]).delete(args[1]));
  if (operation === "HGETALL") {
    return Array.from(hashFor(args[0]).entries()).flatMap(([field, value]) => [field, value]);
  }
  if (operation === "HSETNX") {
    const hash = hashFor(args[0]);
    if (hash.has(args[1])) return 0;
    hash.set(args[1], args[2]);
    return 1;
  }
  throw new Error(`Unsupported fake Redis command: ${operation}`);
}

function createResponse() {
  return {
    statusCode: 0,
    headers: {},
    setHeader(name, value) { this.headers[name] = value; },
    end(value) { this.body = value; }
  };
}

async function callAuth(body, token) {
  const response = createResponse();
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

async function callAuthGet(token) {
  const response = createResponse();
  const request = {
    method: "GET",
    headers: token ? { cookie: `ruangskd_session=${token}` } : {},
    socket: {}
  };
  await authHandler(request, response);
  return { status: response.statusCode, headers: response.headers, body: JSON.parse(response.body || "{}") };
}

beforeEach(() => {
  originalFetch = global.fetch;
  originalEnvironment = { ...process.env };
  redis = { strings: new Map(), hashes: new Map() };
  turnstileSuccess = true;
  verifiedTokens = [];
  redis.strings.set(ADMIN_SESSION_KEY, JSON.stringify({ role: "admin", username: "Root" }));
  process.env.UPSTASH_REDIS_REST_URL = "https://redis.test";
  process.env.UPSTASH_REDIS_REST_TOKEN = "test-redis-token";
  process.env.TURNSTILE_SITE_KEY = "test-site-key";
  process.env.TURNSTILE_SECRET_KEY = "test-secret-key";
  global.fetch = async (url, options) => {
    if (url === "https://redis.test") {
      return { ok: true, json: async () => ({ result: executeCommand(JSON.parse(options.body)) }) };
    }
    if (url === "https://challenges.cloudflare.com/turnstile/v0/siteverify") {
      const request = new URLSearchParams(options.body);
      assert.equal(request.get("secret"), "test-secret-key");
      verifiedTokens.push(request.get("response"));
      return { ok: true, json: async () => ({ success: turnstileSuccess }) };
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

test("Starter registration verifies Turnstile server-side and logs the user in", async () => {
  const registration = await callAuth({
    action: "starter-register",
    name: "Captcha Tester",
    email: "captcha@example.com",
    password: "A-secure-password-123",
    captchaToken: "turnstile-response-token"
  });

  assert.equal(registration.status, 201);
  assert.equal(registration.body.user.email, "captcha@example.com");
  assert.match(registration.headers["Set-Cookie"], /^ruangskd_session=/);
  assert.deepEqual(verifiedTokens, ["turnstile-response-token"]);
  const account = JSON.parse(hashFor("ruangskd:users").get("captcha@example.com"));
  assert.equal(account.emailVerified, undefined);
  assert.ok(Number.isSafeInteger(account.createdAt));
});

test("Starter registration rejects missing or invalid CAPTCHA tokens", async () => {
  const missingToken = await callAuth({
    action: "starter-register",
    name: "No Token",
    email: "missing@example.com",
    password: "A-secure-password-123"
  });
  assert.equal(missingToken.status, 400);
  assert.equal(verifiedTokens.length, 0);

  turnstileSuccess = false;
  const invalidToken = await callAuth({
    action: "starter-register",
    name: "Invalid Token",
    email: "invalid@example.com",
    password: "A-secure-password-123",
    captchaToken: "rejected-token"
  });
  assert.equal(invalidToken.status, 403);
  assert.match(invalidToken.body.error, /CAPTCHA gagal/i);
  assert.equal(hashFor("ruangskd:users").has("invalid@example.com"), false);
});

test("Starter registration fails closed when the server secret is missing", async () => {
  delete process.env.TURNSTILE_SECRET_KEY;
  const originalConsoleError = console.error;
  console.error = () => {};
  let result;
  try {
    result = await callAuth({
      action: "starter-register",
      name: "Unconfigured CAPTCHA",
      email: "unconfigured@example.com",
      password: "A-secure-password-123",
      captchaToken: "turnstile-response-token"
    });
  } finally {
    console.error = originalConsoleError;
  }
  assert.equal(result.status, 503);
  assert.match(result.body.error, /TURNSTILE_SECRET_KEY/);
  assert.equal(hashFor("ruangskd:users").has("unconfigured@example.com"), false);
  assert.equal(verifiedTokens.length, 0);
});

test("Admin-created accounts do not require CAPTCHA after admin authorization", async () => {
  const unauthenticated = await callAuth({
    action: "create-user",
    name: "Admin User",
    email: "admin-created@example.com",
    password: "A-secure-password-123",
    validity: "7-days"
  });
  assert.equal(unauthenticated.status, 401);
  assert.equal(hashFor("ruangskd:users").has("admin-created@example.com"), false);

  const result = await callAuth({
    action: "create-user",
    name: "Admin User",
    email: "admin-created@example.com",
    password: "A-secure-password-123",
    validity: "7-days"
  }, ADMIN_TOKEN);
  assert.equal(result.status, 201);
  assert.equal(result.body.user.email, "admin-created@example.com");
  assert.deepEqual(verifiedTokens, []);
  const account = JSON.parse(hashFor("ruangskd:users").get("admin-created@example.com"));
  assert.ok(Number.isSafeInteger(account.createdAt));
});

test("admin user list returns newly created users first and keeps legacy users last", async () => {
  const users = hashFor("ruangskd:users");
  users.set("older@example.com", JSON.stringify({
    name: "Older",
    validity: "forever",
    expiresAt: null,
    createdAt: 1000
  }));
  users.set("newer@example.com", JSON.stringify({
    name: "Newer",
    validity: "forever",
    expiresAt: null,
    createdAt: 2000
  }));
  users.set("legacy@example.com", JSON.stringify({
    name: "Legacy",
    validity: "forever",
    expiresAt: null
  }));
  users.set("dummy@example.com", JSON.stringify({
    name: "Dummy",
    dummy: true,
    createdAt: 3000
  }));

  const result = await callAuth({ action: "list-users" }, ADMIN_TOKEN);
  assert.equal(result.status, 200);
  assert.deepEqual(result.body.users.map((user) => user.email), [
    "newer@example.com",
    "older@example.com",
    "legacy@example.com"
  ]);
  assert.equal(result.body.users[2].createdAt, null);
});

test("admin can delete a user account and immediately revoke its active session", async () => {
  addAccount("delete-me@example.com", "7-days");
  const userToken = crypto.randomBytes(32).toString("base64url");
  const userSessionKey = `ruangskd:session:${crypto.createHash("sha256").update(userToken).digest("hex")}`;
  redis.strings.set(userSessionKey, JSON.stringify({
    role: "user",
    email: "delete-me@example.com",
    name: "Captcha Tester"
  }));

  const deleted = await callAuth({ action: "delete-user", email: "DELETE-ME@example.com" }, ADMIN_TOKEN);
  assert.equal(deleted.status, 200);
  assert.equal(deleted.body.email, "delete-me@example.com");
  assert.equal(hashFor("ruangskd:users").has("delete-me@example.com"), false);
  const revokedSession = await callAuthGet(userToken);
  assert.equal(revokedSession.status, 200);
  assert.equal(revokedSession.body.user, null);
  assert.equal(redis.strings.has(userSessionKey), false);
});

test("only admins may delete existing non-dummy user accounts", async () => {
  addAccount("protected@example.com", "7-days");
  const denied = await callAuth({ action: "delete-user", email: "protected@example.com" }, null);
  assert.equal(denied.status, 401);
  assert.equal(hashFor("ruangskd:users").has("protected@example.com"), true);

  const dummy = hashFor("ruangskd:users");
  dummy.set("dummy@example.com", JSON.stringify({ name: "Dummy", dummy: true }));
  const protectedDummy = await callAuth({ action: "delete-user", email: "dummy@example.com" }, ADMIN_TOKEN);
  assert.equal(protectedDummy.status, 404);
  assert.equal(dummy.has("dummy@example.com"), true);
});

test("User and Starter login require a valid CAPTCHA", async () => {
  const password = addAccount("login@example.com", "1-day");
  const missingToken = await callAuth({
    action: "user-login",
    email: "login@example.com",
    password
  });
  assert.equal(missingToken.status, 400);
  assert.equal(verifiedTokens.length, 0);

  const userLogin = await callAuth({
    action: "user-login",
    email: "login@example.com",
    password,
    captchaToken: "user-login-token"
  });
  assert.equal(userLogin.status, 200);
  assert.equal(userLogin.body.user.email, "login@example.com");

  const starterLogin = await callAuth({
    action: "starter-login",
    email: "login@example.com",
    password,
    captchaToken: "starter-login-token"
  });
  assert.equal(starterLogin.status, 200);
  assert.deepEqual(verifiedTokens, ["user-login-token", "starter-login-token"]);
});

test("expired Starter accounts can log in and restore their session", async () => {
  const email = "expired-starter@example.com";
  const password = addAccount(email, "1-day");
  const users = hashFor("ruangskd:users");
  const account = JSON.parse(users.get(email));
  account.expiresAt = Date.now() - 1000;
  users.set(email, JSON.stringify(account));

  const login = await callAuth({
    action: "starter-login",
    email,
    password,
    captchaToken: "expired-starter-token"
  });
  assert.equal(login.status, 200);
  assert.equal(login.body.user.validity, "1-day");
  assert.equal(login.body.user.expiresAt, account.expiresAt);

  const standardLogin = await callAuth({
    action: "user-login",
    email,
    password,
    captchaToken: "expired-starter-standard-token"
  });
  assert.equal(standardLogin.status, 200);

  const token = login.headers["Set-Cookie"].match(/^ruangskd_session=([^;]+)/)[1];
  const sessionKey = `ruangskd:session:${crypto.createHash("sha256").update(token).digest("hex")}`;
  assert.ok(JSON.parse(redis.strings.get(sessionKey)).sessionExpiresAt > Date.now());
  const restored = await callAuthGet(token);
  assert.equal(restored.status, 200);
  assert.equal(restored.body.user.validity, "1-day");
  assert.equal(restored.body.user.expiresAt, account.expiresAt);

  const tryoutResponse = createResponse();
  await tryoutHandler({
    method: "POST",
    headers: {
      cookie: `ruangskd_session=${token}`,
      "content-type": "application/json"
    },
    body: { action: "seen" },
    socket: {}
  }, tryoutResponse);
  assert.equal(tryoutResponse.statusCode, 403);
  assert.equal(JSON.parse(tryoutResponse.body).error, "Masa berlaku akun sudah habis.");
});

test("Admin login requires a valid CAPTCHA", async () => {
  process.env.ADMIN_USERNAME = "Root";
  process.env.ADMIN_PASSWORD = "A-secure-admin-password";

  const missingToken = await callAuth({
    action: "admin-login",
    username: "Root",
    password: "A-secure-admin-password"
  });
  assert.equal(missingToken.status, 400);
  assert.equal(verifiedTokens.length, 0);

  const login = await callAuth({
    action: "admin-login",
    username: "Root",
    password: "A-secure-admin-password",
    captchaToken: "admin-login-token"
  });
  assert.equal(login.status, 200);
  assert.equal(login.body.user.role, "admin");
  assert.deepEqual(verifiedTokens, ["admin-login-token"]);
});

test("Public config exposes the site key but never the secret", () => {
  const response = createResponse();
  publicConfigHandler({ method: "GET" }, response);
  assert.equal(response.statusCode, 200);
  assert.deepEqual(JSON.parse(response.body), { turnstileSiteKey: "test-site-key" });
  assert.doesNotMatch(response.body, /test-secret-key/);
});
