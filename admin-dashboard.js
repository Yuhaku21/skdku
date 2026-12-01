const $ = (id) => document.getElementById(id);

async function readJson(response) {
  const contentType = response.headers.get("content-type") || "";
  if (!contentType.toLowerCase().includes("json")) {
    throw new Error("Server admin tidak mengembalikan JSON.");
  }
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || `Permintaan gagal (${response.status}).`);
  return result;
}

async function loadAdminDashboard() {
  try {
    const session = await readJson(await fetch("/api/auth", { cache: "no-store" }));
    if (!session.user || session.user.role !== "admin") {
      window.location.replace("/admin-login");
      return;
    }
    if (session.user.username) $("admin-name").textContent = session.user.username;
    const statistics = await readJson(await fetch("/api/admin-dashboard", { cache: "no-store" }));
    if (!Number.isSafeInteger(statistics.totalUsers) || !Number.isSafeInteger(statistics.totalRatings)
      || typeof statistics.averageRating !== "number") {
      throw new Error("Format statistik dashboard tidak valid.");
    }
    $("admin-total-users").textContent = statistics.totalUsers.toLocaleString("id-ID");
    $("admin-total-ratings").textContent = statistics.totalRatings.toLocaleString("id-ID");
    $("admin-average-rating").textContent = statistics.totalRatings
      ? `Rata-rata ${statistics.averageRating.toLocaleString("id-ID", { maximumFractionDigits: 1 })} / 5 bintang`
      : "Belum ada ulasan";
  } catch (error) {
    $("admin-dashboard-message").textContent = error.message || "Dashboard admin tidak dapat dimuat.";
  }
}

$("admin-logout-button").addEventListener("click", async (event) => {
  const button = event.currentTarget;
  button.disabled = true;
  try {
    const response = await fetch("/api/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "logout" })
    });
    await readJson(response);
    window.location.assign("/admin-login");
  } catch (error) {
    $("admin-dashboard-message").textContent = error.message || "Logout admin gagal.";
    button.disabled = false;
  }
});

loadAdminDashboard();
