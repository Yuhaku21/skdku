async function verifyTurnstileToken(token) {
  const secretKey = (process.env.TURNSTILE_SECRET_KEY || "").trim();
  if (!secretKey) {
    const error = new Error("CAPTCHA belum dikonfigurasi. Atur TURNSTILE_SECRET_KEY di environment server.");
    error.statusCode = 503;
    throw error;
  }
  if (typeof token !== "string" || token.length === 0 || token.length > 2048) {
    const error = new Error("Selesaikan verifikasi CAPTCHA terlebih dahulu.");
    error.statusCode = 400;
    throw error;
  }

  let response;
  try {
    response = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ secret: secretKey, response: token })
    });
  } catch {
    const error = new Error("Layanan CAPTCHA tidak dapat dihubungi. Coba lagi.");
    error.statusCode = 503;
    throw error;
  }

  if (!response.ok) {
    const error = new Error("Layanan CAPTCHA sedang bermasalah. Coba lagi nanti.");
    error.statusCode = 503;
    throw error;
  }

  let result;
  try {
    result = await response.json();
  } catch {
    const error = new Error("Layanan CAPTCHA mengembalikan respons yang tidak valid.");
    error.statusCode = 503;
    throw error;
  }
  return Boolean(result && result.success === true);
}

module.exports = { verifyTurnstileToken };
