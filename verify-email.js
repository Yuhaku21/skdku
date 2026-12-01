async function verifyEmail() {
  const message = document.getElementById("verification-message");
  const heading = document.getElementById("verification-heading");
  const homeLink = document.getElementById("verification-home-link");
  const token = new URLSearchParams(window.location.search).get("token");
  if (!token) {
    heading.textContent = "Tautan verifikasi tidak valid";
    message.textContent = "Buka tautan verifikasi lengkap dari email yang kami kirim.";
    homeLink.classList.remove("hidden");
    return;
  }

  try {
    const response = await fetch("/api/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "verify-email", token })
    });
    const result = await response.json();
    if (!response.ok || result.success !== true) {
      throw new Error(result.error || "Tautan verifikasi tidak valid atau sudah kedaluwarsa.");
    }
    heading.textContent = "Email berhasil diverifikasi";
    message.textContent = "Akunmu sudah siap digunakan. Silakan kembali ke beranda lalu masuk.";
  } catch (error) {
    heading.textContent = "Verifikasi email gagal";
    message.textContent = error.message || "Tautan verifikasi tidak valid atau sudah kedaluwarsa.";
  }
  homeLink.classList.remove("hidden");
}

verifyEmail();
