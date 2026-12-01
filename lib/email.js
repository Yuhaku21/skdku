function getEmailConfiguration() {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  const baseUrl = process.env.APP_BASE_URL;
  if (!apiKey || !from || !baseUrl) {
    const error = new Error("Email belum dikonfigurasi. Atur RESEND_API_KEY, EMAIL_FROM, dan APP_BASE_URL.");
    error.statusCode = 503;
    throw error;
  }

  let parsedBaseUrl;
  try {
    parsedBaseUrl = new URL(baseUrl);
  } catch {
    const error = new Error("APP_BASE_URL bukan URL yang valid.");
    error.statusCode = 503;
    throw error;
  }
  const isLocalhost = ["localhost", "127.0.0.1", "::1"].includes(parsedBaseUrl.hostname);
  if ((parsedBaseUrl.protocol !== "https:" && !(isLocalhost && parsedBaseUrl.protocol === "http:"))
    || parsedBaseUrl.username || parsedBaseUrl.password) {
    const error = new Error("APP_BASE_URL harus menggunakan HTTPS, kecuali untuk localhost.");
    error.statusCode = 503;
    throw error;
  }

  return { apiKey, from, baseUrl: parsedBaseUrl.origin };
}

function escapeHtml(value) {
  return value.replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[character]);
}

async function sendVerificationEmail(email, name, token) {
  const { apiKey, from, baseUrl } = getEmailConfiguration();
  const verificationUrl = new URL("/verify-email", baseUrl);
  verificationUrl.searchParams.set("token", token);
  const safeName = escapeHtml(name);
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      from,
      to: [email],
      subject: "Verifikasi akun kamu",
      html: `<div style="font-family:Arial,sans-serif;color:#171717;line-height:1.6"><h2>Selamat datang! 🎉</h2><p>Halo, ${safeName}!</p><p>Terima kasih telah mendaftar. Akun kamu hampir siap digunakan.</p><p>Silakan verifikasi alamat email dengan menekan tombol berikut.</p><p style="margin:28px 0"><a href="${verificationUrl.href}" style="display:inline-block;padding:12px 24px;border-radius:10px;background:#2864f0;color:#fff;text-decoration:none;font-weight:bold">Verifikasi Email</a></p><p>Jika tombol tidak berfungsi, buka tautan ini: <a href="${verificationUrl.href}">${verificationUrl.href}</a></p><p>Tautan berlaku selama 24 jam. Jika kamu tidak merasa mendaftar, abaikan email ini.</p></div>`,
      text: `Selamat datang, ${name}! Terima kasih telah mendaftar. Verifikasi alamat email kamu dengan membuka tautan berikut: ${verificationUrl.href}\n\nTautan berlaku selama 24 jam. Jika kamu tidak merasa mendaftar, abaikan email ini.`
    })
  });
  if (!response.ok) {
    let providerMessage = "";
    try {
      const result = await response.json();
      if (result && typeof result.message === "string") {
        providerMessage = result.message.trim().slice(0, 300);
      }
    } catch {
      providerMessage = "";
    }
    const error = new Error(providerMessage
      ? `Resend menolak email (${response.status}): ${providerMessage}`
      : `Resend menolak email dengan status ${response.status}. Periksa konfigurasi alamat pengirim dan domain di Resend.`);
    error.statusCode = 503;
    throw error;
  }
}

module.exports = { getEmailConfiguration, sendVerificationEmail };
