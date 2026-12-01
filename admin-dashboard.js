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
      || typeof statistics.averageRating !== "number" || !Number.isSafeInteger(statistics.newUsersToday)
      || statistics.newUsersToday < 0
      || !Array.isArray(statistics.newUsersByDay) || statistics.newUsersByDay.length !== 7
      || statistics.newUsersByDay.some((day) => !day || typeof day.date !== "string"
        || !Number.isSafeInteger(day.count) || day.count < 0)) {
      throw new Error("Format statistik dashboard tidak valid.");
    }
    $("admin-total-users").textContent = statistics.totalUsers.toLocaleString("id-ID");
    $("admin-new-users-today").textContent = statistics.newUsersToday.toLocaleString("id-ID");
    renderNewUsersByDay(statistics.newUsersByDay);
    $("admin-total-ratings").textContent = statistics.totalRatings.toLocaleString("id-ID");
    $("admin-average-rating").textContent = statistics.totalRatings
      ? `Rata-rata ${statistics.averageRating.toLocaleString("id-ID", { maximumFractionDigits: 1 })} / 5 bintang`
      : "Belum ada ulasan";
  } catch (error) {
    $("admin-dashboard-message").textContent = error.message || "Dashboard admin tidak dapat dimuat.";
  }
}

function renderNewUsersByDay(days) {
  const chart = $("admin-new-users-chart");
  const maximum = Math.max(1, ...days.map((day) => day.count));
  chart.setAttribute("aria-label", `Pengguna baru 7 hari terakhir: ${days.map((day) =>
    `${day.date}, ${day.count} pengguna`).join("; ")}`);
  chart.replaceChildren(...days.map((day) => {
    const column = document.createElement("div");
    column.className = "admin-daily-user-column";
    const count = document.createElement("span");
    count.className = "admin-daily-user-count";
    count.textContent = String(day.count);
    const track = document.createElement("span");
    track.className = "admin-daily-user-track";
    const bar = document.createElement("span");
    bar.className = "admin-daily-user-bar";
    bar.style.height = `${Math.max(day.count ? 8 : 2, Math.round(day.count / maximum * 44))}px`;
    track.append(bar);
    const label = document.createElement("small");
    label.textContent = new Date(`${day.date}T12:00:00+07:00`).toLocaleDateString("id-ID", {
      day: "numeric",
      month: "short",
      timeZone: "Asia/Jakarta"
    });
    column.append(count, track, label);
    return column;
  }));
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
