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

function renderBugReports(reports) {
  const list = $("admin-bug-reports-list");
  if (!reports.length) {
    const empty = document.createElement("p");
    empty.className = "admin-bug-report-empty";
    empty.textContent = "Belum ada laporan bug.";
    list.replaceChildren(empty);
    return;
  }

  list.replaceChildren(...reports.map((report) => {
    if (!report || typeof report.id !== "string" || typeof report.imageId !== "string"
      || typeof report.username !== "string" || typeof report.description !== "string"
      || typeof report.createdAt !== "string" || !Number.isFinite(Date.parse(report.createdAt))) {
      throw new Error("Format laporan bug tidak valid.");
    }
    const card = document.createElement("article");
    card.className = "admin-bug-report-card";
    const header = document.createElement("header");
    const username = document.createElement("strong");
    username.textContent = report.username;
    const date = document.createElement("time");
    date.dateTime = report.createdAt;
    date.textContent = new Date(report.createdAt).toLocaleString("id-ID", {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: "Asia/Jakarta"
    });
    const description = document.createElement("p");
    description.textContent = report.description;
    const imageLink = document.createElement("a");
    imageLink.className = "button button-outline";
    imageLink.href = `/api/bug-reports?image=${encodeURIComponent(report.imageId)}`;
    imageLink.target = "_blank";
    imageLink.rel = "noopener noreferrer";
    imageLink.textContent = "Lihat gambar";
    imageLink.setAttribute("aria-label", `Lihat gambar laporan dari ${report.username} di tab baru`);
    header.append(username, date);
    card.append(header, description, imageLink);
    return card;
  }));
}

async function loadBugReports() {
  const message = $("admin-bug-reports-message");
  try {
    const session = await readJson(await fetch("/api/auth", { cache: "no-store" }));
    if (!session.user || session.user.role !== "admin") {
      window.location.replace("/admin-login");
      return;
    }
    const reports = await readJson(await fetch("/api/bug-reports", { cache: "no-store" }));
    if (!Array.isArray(reports)) throw new Error("Format daftar laporan bug tidak valid.");
    renderBugReports(reports);
    message.textContent = reports.length ? `${reports.length} laporan bug.` : "";
  } catch (error) {
    message.textContent = error.message || "Laporan bug tidak dapat dimuat.";
  }
}

$("admin-logout-button").addEventListener("click", async (event) => {
  const button = event.currentTarget;
  button.disabled = true;
  try {
    await readJson(await fetch("/api/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "logout" })
    }));
    window.location.assign("/admin-login");
  } catch (error) {
    $("admin-bug-reports-message").textContent = error.message || "Logout admin gagal.";
    button.disabled = false;
  }
});

loadBugReports();
