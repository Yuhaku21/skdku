const crypto = require("node:crypto");
const { redisCommand } = require("./redis");

const COOKIE_NAME = "ruangskd_session";
const SESSION_TTL_SECONDS = 12 * 60 * 60;
const USERS_KEY = "ruangskd:users";

function getSessionToken(request) {
  const cookies = (request.headers.cookie || "").split(";");
  for (const cookie of cookies) {
    const separator = cookie.indexOf("=");
    if (separator < 0 || cookie.slice(0, separator).trim() !== COOKIE_NAME) continue;
    return cookie.slice(separator + 1).trim();
  }
  return "";
}

function sessionKey(token) {
  const digest = crypto.createHash("sha256").update(token).digest("hex");
  return `ruangskd:session:${digest}`;
}

function setSessionCookie(request, response, token, maxAge) {
  const secure = request.headers["x-forwarded-proto"] === "https" || Boolean(request.socket && request.socket.encrypted);
  const flags = ["HttpOnly", "SameSite=Strict", "Path=/", `Max-Age=${maxAge}`];
  if (secure) flags.push("Secure");
  response.setHeader("Set-Cookie", `${COOKIE_NAME}=${token}; ${flags.join("; ")}`);
}

async function createSession(request, response, user) {
  const starterAccount = user.role === "user" && user.validity === "1-day";
  const now = Date.now();
  const accountSecondsLeft = Number.isSafeInteger(user.expiresAt)
    ? Math.ceil((user.expiresAt - now) / 1000)
    : SESSION_TTL_SECONDS;
  const sessionTtlSeconds = starterAccount
    ? SESSION_TTL_SECONDS
    : Math.min(SESSION_TTL_SECONDS, accountSecondsLeft);
  if (sessionTtlSeconds < 1) {
    const error = new Error("Masa berlaku akun sudah habis.");
    error.statusCode = 403;
    throw error;
  }
  const token = crypto.randomBytes(32).toString("base64url");
  const { sessionExpiresAt, ...sessionUser } = user;
  const storedUser = starterAccount
    ? { ...sessionUser, sessionExpiresAt: now + sessionTtlSeconds * 1000 }
    : sessionUser;
  await redisCommand(["SET", sessionKey(token), JSON.stringify(storedUser), "EX", sessionTtlSeconds]);
  setSessionCookie(request, response, token, sessionTtlSeconds);
  return user;
}

async function getSession(request) {
  const token = getSessionToken(request);
  if (!/^[A-Za-z0-9_-]{40,50}$/.test(token)) return null;
  const stored = await redisCommand(["GET", sessionKey(token)]);
  if (!stored) return null;
  const session = JSON.parse(stored);
  if (!session || !["admin", "user"].includes(session.role)) return null;
  if (session.role === "user") {
    const account = typeof session.email === "string" && session.email
      ? await redisCommand(["HGET", USERS_KEY, session.email])
      : null;
    if (!account) {
      await redisCommand(["DEL", sessionKey(token)]);
      return null;
    }
  }
  const sessionExpiresAt = session.sessionExpiresAt === undefined
    ? session.expiresAt
    : session.sessionExpiresAt;
  if (sessionExpiresAt !== undefined && sessionExpiresAt !== null
    && (!Number.isSafeInteger(sessionExpiresAt) || sessionExpiresAt <= Date.now())) {
    await redisCommand(["DEL", sessionKey(token)]);
    return null;
  }
  return session;
}

async function destroySession(request, response) {
  const token = getSessionToken(request);
  setSessionCookie(request, response, "", 0);
  if (token) await redisCommand(["DEL", sessionKey(token)]);
}

module.exports = { createSession, destroySession, getSession };
