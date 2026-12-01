const { sendJson } = require("../lib/http");

module.exports = function publicConfigHandler(request, response) {
  if (request.method !== "GET") {
    response.setHeader("Allow", "GET");
    sendJson(response, 405, { error: "Metode tidak diizinkan." });
    return;
  }
  const siteKey = (process.env.TURNSTILE_SITE_KEY || "").trim();
  if (!siteKey) {
    sendJson(response, 503, { error: "CAPTCHA belum dikonfigurasi. Atur TURNSTILE_SITE_KEY." });
    return;
  }
  sendJson(response, 200, { turnstileSiteKey: siteKey });
};
