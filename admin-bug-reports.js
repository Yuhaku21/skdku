const $ = (id) => document.getElementById(id);
const BUG_REPORTS_PER_PAGE = 10;

let bugReports = [];
let currentBugReportPage = 1;

async function readJson(response) {
  const contentType = response.headers.get("content-type") || "";
  if (!contentType.toLowerCase().includes("json")) {
    throw new Error("Server admin tidak mengembalikan JSON.");
  }
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || `Permintaan gagal (${response.status}).`);
  return result;
}

function getFilteredBugReports() {
  const query = $("admin-bug-report-search").value.trim().toLocaleLowerCase("id");
  const reports = bugReports.filter((report) =>
    report.username.toLocaleLowerCase("id").includes(query)
    || report.description.toLocaleLowerCase("id").includes(query));
  const sort = $("admin-bug-report-sort").value;
  if (sort === "oldest") {
    return reports.sort((first, second) => Date.parse(first.createdAt) - Date.parse(second.createdAt));
  }
  if (sort === "name") {
    return reports.sort((first, second) => first.username.localeCompare(second.username, "id")
      || Date.parse(second.createdAt) - Date.parse(first.createdAt));
  }
  return reports.sort((first, second) => Date.parse(second.createdAt) - Date.parse(first.createdAt));
}

function appendEmptyRow(body, message) {
  const row = document.createElement("tr");
  const cell = document.createElement("td");
  cell.colSpan = 4;
  cell.className = "admin-users-empty";
  cell.textContent = message;
  row.append(cell);
  body.append(row);
}

function renderBugReports() {
  const body = $("admin-bug-reports-table-body");
  const query = $("admin-bug-report-search").value.trim();
  const filteredReports = getFilteredBugReports();
  const pageCount = Math.ceil(filteredReports.length / BUG_REPORTS_PER_PAGE);
  currentBugReportPage = pageCount ? Math.min(currentBugReportPage, pageCount) : 1;
  const startIndex = (currentBugReportPage - 1) * BUG_REPORTS_PER_PAGE;
  const pageReports = filteredReports.slice(startIndex, startIndex + BUG_REPORTS_PER_PAGE);
  body.replaceChildren();

  if (!pageReports.length) {
    appendEmptyRow(body, query
      ? "Tidak ada laporan yang cocok dengan pencarian."
      : "Belum ada laporan bug.");
  } else {
    for (const report of pageReports) {
      const row = document.createElement("tr");
      const username = document.createElement("td");
      const dateCell = document.createElement("td");
      const date = document.createElement("time");
      const description = document.createElement("td");
      const action = document.createElement("td");
      const resolveButton = document.createElement("button");

      username.textContent = report.username;
      date.dateTime = report.createdAt;
      date.textContent = new Date(report.createdAt).toLocaleString("id-ID", {
        dateStyle: "medium",
        timeStyle: "short",
        timeZone: "Asia/Jakarta"
      });
      dateCell.append(date);
      description.className = "admin-bug-report-description";
      description.textContent = report.description;
      resolveButton.className = "button button-primary admin-resolve-report-button";
      resolveButton.type = "button";
      resolveButton.dataset.resolveReport = report.id;
      resolveButton.textContent = "Telah diperbaiki";
      resolveButton.setAttribute("aria-label", `Tandai laporan dari ${report.username} telah diperbaiki`);
      action.append(resolveButton);
      row.append(username, dateCell, description, action);
      body.append(row);
    }
  }

  $("admin-bug-reports-page-info").textContent = filteredReports.length
    ? `Menampilkan ${startIndex + 1}–${startIndex + pageReports.length} dari ${filteredReports.length} laporan`
    : query ? "Tidak ada laporan yang cocok" : "Tidak ada laporan";
  $("admin-bug-reports-prev-page").disabled = currentBugReportPage <= 1;
  $("admin-bug-reports-next-page").disabled = currentBugReportPage >= pageCount;
}

async function loadBugReports() {
  const message = $("admin-bug-reports-message");
  const body = $("admin-bug-reports-table-body");
  message.textContent = "";
  message.classList.remove("success");
  body.replaceChildren();
  appendEmptyRow(body, "Memuat laporan bug...");

  try {
    const session = await readJson(await fetch("/api/auth", { cache: "no-store" }));
    if (!session.user || session.user.role !== "admin") {
      window.location.replace("/admin-login");
      return;
    }
    const reports = await readJson(await fetch("/api/bug-reports", { cache: "no-store" }));
    if (!Array.isArray(reports) || reports.some((report) => !report
      || typeof report.id !== "string" || typeof report.username !== "string"
      || typeof report.description !== "string" || typeof report.createdAt !== "string"
      || !Number.isFinite(Date.parse(report.createdAt)))) {
      throw new Error("Format daftar laporan bug tidak valid.");
    }
    bugReports = reports;
    currentBugReportPage = 1;
    renderBugReports();
    document.dispatchEvent(new Event("admin-bug-report-count-refresh"));
  } catch (error) {
    bugReports = [];
    appendEmptyRow(body, "Daftar laporan bug tidak dapat dimuat.");
    $("admin-bug-reports-page-info").textContent = "Data tidak tersedia";
    $("admin-bug-reports-prev-page").disabled = true;
    $("admin-bug-reports-next-page").disabled = true;
    message.textContent = error.message || "Laporan bug tidak dapat dimuat.";
  }
}

async function markBugReportFixed(button) {
  const reportId = button.dataset.resolveReport;
  const report = bugReports.find((item) => item.id === reportId);
  if (!report) throw new Error("Laporan bug yang dipilih tidak ditemukan.");
  const message = $("admin-bug-reports-message");
  button.disabled = true;
  button.textContent = "Menghapus...";
  message.textContent = "";
  message.classList.remove("success");

  try {
    const response = await fetch(`/api/bug-reports?id=${encodeURIComponent(reportId)}`, {
      method: "DELETE",
      cache: "no-store"
    });
    const result = await readJson(response);
    if (result.success !== true) throw new Error("Laporan bug tidak berhasil dihapus.");
    bugReports = bugReports.filter((item) => item.id !== reportId);
    renderBugReports();
    message.textContent = "Laporan ditandai telah diperbaiki dan dihapus.";
    message.classList.add("success");
    document.dispatchEvent(new Event("admin-bug-report-count-refresh"));
  } catch (error) {
    button.disabled = false;
    button.textContent = "Telah diperbaiki";
    message.textContent = error.message || "Laporan bug tidak dapat dihapus.";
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

$("admin-bug-reports-table-body").addEventListener("click", (event) => {
  const button = event.target.closest("[data-resolve-report]");
  if (!button || button.disabled) return;
  markBugReportFixed(button).catch((error) => {
    $("admin-bug-reports-message").textContent = error.message || "Laporan bug tidak dapat dihapus.";
  });
});

$("admin-bug-reports-filter-form").addEventListener("submit", (event) => {
  event.preventDefault();
  currentBugReportPage = 1;
  renderBugReports();
});

$("admin-bug-report-sort").addEventListener("change", () => {
  currentBugReportPage = 1;
  renderBugReports();
});

$("admin-bug-reports-prev-page").addEventListener("click", () => {
  if (currentBugReportPage <= 1) return;
  currentBugReportPage -= 1;
  renderBugReports();
});

$("admin-bug-reports-next-page").addEventListener("click", () => {
  if (currentBugReportPage * BUG_REPORTS_PER_PAGE >= getFilteredBugReports().length) return;
  currentBugReportPage += 1;
  renderBugReports();
});

$("refresh-bug-reports-button").addEventListener("click", loadBugReports);

loadBugReports();
