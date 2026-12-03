const badge = document.getElementById("admin-bug-report-count");

async function loadBugReportCount() {
  const response = await fetch("/api/bug-reports?count=1", { cache: "no-store" });
  if (response.status === 401) return;
  const contentType = response.headers.get("content-type") || "";
  if (!contentType.toLowerCase().includes("json")) {
    throw new Error("Server admin tidak mengembalikan JSON untuk jumlah laporan bug.");
  }
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || `Permintaan gagal (${response.status}).`);
  if (!Number.isSafeInteger(result.count) || result.count < 0) {
    throw new Error("Format jumlah laporan bug tidak valid.");
  }
  if (result.count === 0) {
    badge.textContent = "";
    badge.removeAttribute("aria-label");
    badge.removeAttribute("title");
    badge.hidden = true;
    return;
  }
  badge.textContent = result.count > 99 ? "99+" : String(result.count);
  badge.setAttribute("aria-label", `${result.count} laporan bug`);
  badge.title = `${result.count} laporan bug`;
  badge.hidden = false;
}

function showBugReportCountError(error) {
  console.error("Jumlah laporan bug tidak dapat dimuat:", error);
  badge.textContent = "!";
  badge.setAttribute("aria-label", "Jumlah laporan bug tidak dapat dimuat");
  badge.title = "Jumlah laporan bug tidak dapat dimuat";
  badge.hidden = false;
}

loadBugReportCount().catch(showBugReportCountError);

document.addEventListener("admin-session-ready", () => {
  loadBugReportCount().catch(showBugReportCountError);
});

document.addEventListener("admin-bug-report-count-refresh", () => {
  loadBugReportCount().catch(showBugReportCountError);
});
