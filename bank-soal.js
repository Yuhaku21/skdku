const $ = (id) => document.getElementById(id);
const TEST_BANKS = { TIU: "question.json", TKP: "tkp.json", TWK: "twk.json" };
const PAGE_SIZE = 10;
const MAX_FILE_BYTES = 1024 * 1024;
const MAX_SOURCE_IMAGE_BYTES = 10 * 1024 * 1024;
const MAX_COMPRESSED_IMAGE_BYTES = 120 * 1024;
const FIGURAL_OPTION_LABELS = ["A", "B", "C", "D", "E"];
let currentQuestions = [];
let uploadedIds = new Set();
let currentFileQuestions = null;
let currentPage = 1;
const figuralPreviewUrls = new Map();

async function readJson(response) {
  const contentType = response.headers.get("content-type") || "";
  if (!contentType.toLowerCase().includes("json")) {
    throw new Error("Server bank soal tidak mengembalikan JSON.");
  }
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || `Permintaan gagal (${response.status}).`);
  return result;
}

function showEmptyMessage(message) {
  const row = document.createElement("tr");
  const cell = document.createElement("td");
  cell.colSpan = 5;
  cell.className = "admin-users-empty";
  cell.textContent = message;
  row.append(cell);
  $("bank-questions-body").replaceChildren(row);
}

function getFilteredQuestions() {
  const query = $("bank-search").value.trim().toLowerCase();
  const difficulty = $("bank-difficulty-filter").value;
  return currentQuestions.filter((question) => {
    const matchesText = !query || [question.id, question.category, question.question]
      .some((value) => value.toLowerCase().includes(query));
    return matchesText && (!difficulty || question.difficulty === difficulty);
  });
}

function renderQuestionTable() {
  const filtered = getFilteredQuestions();
  const pageCount = Math.ceil(filtered.length / PAGE_SIZE);
  currentPage = pageCount ? Math.min(currentPage, pageCount) : 1;
  const start = (currentPage - 1) * PAGE_SIZE;
  const pageQuestions = filtered.slice(start, start + PAGE_SIZE);
  const body = $("bank-questions-body");
  body.textContent = "";
  if (!pageQuestions.length) {
    showEmptyMessage("Tidak ada soal yang sesuai dengan filter.");
  } else {
    for (const question of pageQuestions) {
      const row = document.createElement("tr");
      const idCell = document.createElement("td");
      const questionCell = document.createElement("td");
      const categoryCell = document.createElement("td");
      const difficultyCell = document.createElement("td");
      const sourceCell = document.createElement("td");
      const details = document.createElement("details");
      const summary = document.createElement("summary");
      const extra = document.createElement("div");
      idCell.textContent = question.id;
      categoryCell.textContent = question.category;
      difficultyCell.textContent = question.difficulty;
      difficultyCell.className = `bank-difficulty bank-difficulty-${question.difficulty}`;
      sourceCell.textContent = uploadedIds.has(question.id) ? "Impor admin" : "Bank bawaan";
      summary.textContent = question.question;
      const answer = document.createElement("p");
      answer.textContent = `Kunci jawaban: ${question.options[question.answer]}`;
      const explanation = document.createElement("p");
      explanation.textContent = question.explanation;
      extra.className = "bank-question-detail";
      extra.append(answer, explanation);
      if (typeof question.questionImage === "string") {
        const questionImage = document.createElement("img");
        questionImage.className = "bank-figural-thumbnail";
        questionImage.src = question.questionImage;
        questionImage.alt = "Gambar soal figural";
        extra.append(questionImage);
      }
      if (Array.isArray(question.optionImages)) {
        const optionImages = document.createElement("div");
        optionImages.className = "bank-figural-option-thumbnails";
        question.optionImages.forEach((source, index) => {
          if (typeof source !== "string") return;
          const image = document.createElement("img");
          image.src = source;
          image.alt = `Gambar opsi ${FIGURAL_OPTION_LABELS[index] || index + 1}`;
          optionImages.append(image);
        });
        extra.append(optionImages);
      }
      details.append(summary, extra);
      questionCell.append(details);
      row.append(idCell, questionCell, categoryCell, difficultyCell, sourceCell);
      body.append(row);
    }
  }
  $("bank-results-count").textContent = filtered.length
    ? `Menampilkan ${start + 1}–${start + pageQuestions.length} dari ${filtered.length} soal`
    : "Tidak ada soal";
  $("bank-page-info").textContent = `Halaman ${currentPage} dari ${Math.max(pageCount, 1)}`;
  $("bank-prev-page").disabled = currentPage <= 1;
  $("bank-next-page").disabled = currentPage >= pageCount;
}

async function loadBank() {
  const collection = $("bank-collection").value;
  const subject = $("bank-subject").value;
  $("bank-list-subject").textContent = `${subject} · ${collection === "cat" ? "Simulasi CAT" : "Tryout Reguler"}`;
  $("bank-list-message").textContent = "";
  $("bank-results-count").textContent = "Memuat bank soal...";
  showEmptyMessage("Memuat bank soal...");
  try {
    const [baseResponse, uploadedResponse] = await Promise.all([
      fetch(`/${TEST_BANKS[subject]}`, { cache: "no-store" }),
      fetch(`/api/question-bank?collection=${encodeURIComponent(collection)}&subject=${encodeURIComponent(subject)}`, { cache: "no-store" })
    ]);
    if (!baseResponse.ok) throw new Error(`Bank soal bawaan ${subject} tidak dapat dimuat (${baseResponse.status}).`);
    const [baseQuestions, uploaded] = await Promise.all([
      baseResponse.json(),
      readJson(uploadedResponse)
    ]);
    if (!Array.isArray(baseQuestions) || !Array.isArray(uploaded.questions)) {
      throw new Error("Format bank soal yang diterima server tidak valid.");
    }
    currentQuestions = baseQuestions.concat(uploaded.questions);
    uploadedIds = new Set(uploaded.questions.map((question) => question.id));
    $("bank-total-count").textContent = currentQuestions.length.toLocaleString("id-ID");
    $("bank-uploaded-count").textContent = uploaded.questions.length.toLocaleString("id-ID");
    $("bank-easy-count").textContent = currentQuestions.filter((question) => question.difficulty === "mudah").length.toLocaleString("id-ID");
    $("bank-medium-count").textContent = currentQuestions.filter((question) => question.difficulty === "menengah").length.toLocaleString("id-ID");
    $("bank-hard-count").textContent = currentQuestions.filter((question) => question.difficulty === "sulit").length.toLocaleString("id-ID");
    currentPage = 1;
    renderQuestionTable();
  } catch (error) {
    currentQuestions = [];
    uploadedIds = new Set();
    $("bank-list-message").textContent = error.message || "Bank soal tidak dapat dimuat.";
    $("bank-total-count").textContent = "—";
    $("bank-uploaded-count").textContent = "—";
    $("bank-easy-count").textContent = "—";
    $("bank-medium-count").textContent = "—";
    $("bank-hard-count").textContent = "—";
    $("bank-results-count").textContent = "Data tidak tersedia";
    showEmptyMessage("Bank soal gagal dimuat.");
  }
}

async function checkAdminSession() {
  try {
    const result = await readJson(await fetch("/api/auth", { cache: "no-store" }));
    if (!result.user || result.user.role !== "admin") {
      window.location.replace("/admin-login");
      return false;
    }
    return true;
  } catch (error) {
    $("bank-list-message").textContent = error.message || "Sesi admin tidak dapat diperiksa.";
    showEmptyMessage("Login admin diperlukan untuk mengelola bank soal.");
    return false;
  }
}

async function previewSelectedFile(file) {
  currentFileQuestions = null;
  $("bank-file-preview").textContent = "";
  if (!file) return;
  if (!file.name.toLowerCase().endsWith(".json")) {
    throw new Error("Pilih file berformat .json.");
  }
  if (file.size > MAX_FILE_BYTES) throw new Error("Ukuran file maksimal 1 MB.");
  const parsed = JSON.parse(await file.text());
  const questions = Array.isArray(parsed) ? parsed : parsed && parsed.questions;
  if (!Array.isArray(questions) || !questions.length) {
    throw new Error("File harus berisi array soal atau objek dengan properti questions.");
  }
  currentFileQuestions = questions;
  const counts = { mudah: 0, menengah: 0, sulit: 0 };
  questions.forEach((question) => {
    if (question && Object.prototype.hasOwnProperty.call(counts, question.difficulty)) counts[question.difficulty] += 1;
  });
  $("bank-file-preview").textContent = `${file.name} · ${questions.length} soal · Mudah ${counts.mudah} · Menengah ${counts.menengah} · Sulit ${counts.sulit}`;
}

async function importQuestions(event) {
  event.preventDefault();
  const message = $("bank-import-message");
  const button = $("bank-import-button");
  message.textContent = "";
  message.classList.remove("success");
  try {
    const file = $("bank-json-file").files[0];
    if (!currentFileQuestions || !file) throw new Error("Pilih file JSON yang valid terlebih dahulu.");
    button.disabled = true;
    button.textContent = "Mengimpor...";
    const collection = $("bank-collection").value;
    const subject = $("bank-subject").value;
    const selectedDifficulty = $("bank-difficulty").value;
    const questions = selectedDifficulty === "json"
      ? currentFileQuestions
      : currentFileQuestions.map((question) => ({ ...question, difficulty: selectedDifficulty }));
    const result = await readJson(await fetch("/api/question-bank", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        collection,
        subject,
        questions
      })
    }));
    message.textContent = `${result.importedCount} soal berhasil ditambahkan ke bank ${result.collection === "cat" ? "Simulasi CAT" : "tryout reguler"} ${result.subject}.`;
    message.classList.add("success");
    $("bank-import-form").reset();
    $("bank-collection").value = collection;
    $("bank-subject").value = subject;
    currentFileQuestions = null;
    $("bank-file-preview").textContent = "Pilih file JSON (maksimal 1 MB dan 300 soal per impor).";
    await loadBank();
  } catch (error) {
    message.textContent = error.message || "File JSON tidak dapat diimpor.";
  } finally {
    button.disabled = false;
    button.textContent = "Impor soal";
  }
}

function updateFiguralImagePreview(file, image, wrapper, previewKey) {
  const previousUrl = figuralPreviewUrls.get(previewKey);
  if (previousUrl) URL.revokeObjectURL(previousUrl);
  if (!file) {
    wrapper.classList.add("hidden");
    image.removeAttribute("src");
    figuralPreviewUrls.delete(previewKey);
    return;
  }
  const previewUrl = URL.createObjectURL(file);
  figuralPreviewUrls.set(previewKey, previewUrl);
  image.src = previewUrl;
  wrapper.classList.remove("hidden");
}

async function compressFiguralImage(file, slot) {
  if (!file || !["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
    throw new Error(`Pilih gambar PNG, JPG, atau WebP untuk ${slot}.`);
  }
  if (file.size > MAX_SOURCE_IMAGE_BYTES) {
    throw new Error(`Gambar ${slot} melebihi batas 10 MB sebelum kompresi.`);
  }
  const bitmap = await createImageBitmap(file);
  try {
    if (bitmap.width > 6000 || bitmap.height > 6000) {
      throw new Error(`Resolusi gambar ${slot} terlalu besar (maksimal 6000 × 6000 piksel).`);
    }
    let maximumDimension = 1000;
    let quality = 0.84;
    for (let attempt = 0; attempt < 7; attempt += 1) {
      const scale = Math.min(1, maximumDimension / Math.max(bitmap.width, bitmap.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      const context = canvas.getContext("2d");
      if (!context) throw new Error("Browser tidak dapat memproses gambar.");
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/webp", quality));
      if (!blob || blob.type !== "image/webp") {
        throw new Error("Browser tidak mendukung kompresi WebP untuk gambar.");
      }
      if (blob.size <= MAX_COMPRESSED_IMAGE_BYTES) {
        const bytes = new Uint8Array(await blob.arrayBuffer());
        let binary = "";
        for (let offset = 0; offset < bytes.length; offset += 0x8000) {
          binary += String.fromCharCode(...bytes.subarray(offset, offset + 0x8000));
        }
        return { mimeType: "image/webp", data: btoa(binary) };
      }
      if (attempt < 3) {
        quality -= 0.12;
      } else {
        maximumDimension = Math.floor(maximumDimension * 0.82);
        quality = 0.7;
      }
    }
    throw new Error(`Gambar ${slot} tetap lebih dari 120 KB setelah dikompres. Gunakan gambar yang lebih sederhana.`);
  } finally {
    bitmap.close();
  }
}

function clearFiguralPreviews() {
  for (const [key, url] of figuralPreviewUrls) {
    URL.revokeObjectURL(url);
    figuralPreviewUrls.delete(key);
  }
  const questionImage = $("figural-question-preview");
  const questionWrapper = $("figural-question-preview-wrap");
  updateFiguralImagePreview(null, questionImage, questionWrapper, "question");
  document.querySelectorAll("[data-figural-option]").forEach((input) => {
    const index = input.dataset.figuralOption;
    const wrapper = input.parentElement.querySelector(".figural-option-preview");
    updateFiguralImagePreview(null, wrapper.querySelector("img"), wrapper, `option-${index}`);
  });
}

function setupFiguralImagePreviews() {
  $("figural-question-image").addEventListener("change", (event) => {
    updateFiguralImagePreview(
      event.currentTarget.files[0],
      $("figural-question-preview"),
      $("figural-question-preview-wrap"),
      "question"
    );
  });
  document.querySelectorAll("[data-figural-option]").forEach((input) => {
    input.addEventListener("change", (event) => {
      const index = event.currentTarget.dataset.figuralOption;
      const wrapper = event.currentTarget.parentElement.querySelector(".figural-option-preview");
      updateFiguralImagePreview(
        event.currentTarget.files[0],
        wrapper.querySelector("img"),
        wrapper,
        `option-${index}`
      );
    });
  });
}

async function importFiguralQuestion(event) {
  event.preventDefault();
  const message = $("figural-question-message");
  const button = $("figural-question-submit");
  message.textContent = "";
  message.classList.remove("success");
  try {
    const questionFile = $("figural-question-image").files[0];
    const optionFiles = [...document.querySelectorAll("[data-figural-option]")]
      .map((input) => input.files[0]);
    if (!questionFile || optionFiles.some((file) => !file)) {
      throw new Error("Unggah satu gambar soal dan lima gambar opsi terlebih dahulu.");
    }
    button.disabled = true;
    button.textContent = "Memproses gambar...";
    const [questionImage, ...optionImages] = await Promise.all([
      compressFiguralImage(questionFile, "soal"),
      ...optionFiles.map((file, index) => compressFiguralImage(file, `opsi ${FIGURAL_OPTION_LABELS[index]}`))
    ]);
    button.textContent = "Menyimpan soal...";
    const result = await readJson(await fetch("/api/question-bank", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "import-figural",
        collection: $("figural-question-collection").value,
        subject: "TIU",
        question: {
          id: $("figural-question-id").value.trim(),
          difficulty: $("figural-question-difficulty").value,
          question: $("figural-question-text").value.trim(),
          options: FIGURAL_OPTION_LABELS,
          answer: Number($("figural-answer").value),
          explanation: $("figural-explanation").value.trim()
        },
        images: { question: questionImage, options: optionImages }
      })
    }));
    const collection = result.collection;
    const destination = collection === "both"
      ? "tryout reguler dan Simulasi CAT"
      : collection === "cat" ? "Simulasi CAT" : "tryout reguler";
    message.textContent = `Soal figural dan keenam gambarnya berhasil disimpan ke bank TIU ${destination}.`;
    message.classList.add("success");
    $("figural-question-form").reset();
    clearFiguralPreviews();
    $("figural-question-collection").value = collection;
    $("bank-collection").value = collection === "both" ? "tryout" : collection;
    $("bank-subject").value = "TIU";
    await loadBank();
  } catch (error) {
    message.textContent = error.message || "Soal figural tidak dapat disimpan.";
  } finally {
    button.disabled = false;
    button.textContent = "Simpan soal figural";
  }
}

async function logoutAdmin(button) {
  button.disabled = true;
  try {
    await readJson(await fetch("/api/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "logout" })
    }));
    window.location.assign("/admin-login");
  } catch (error) {
    $("bank-list-message").textContent = error.message || "Logout admin gagal.";
    button.disabled = false;
  }
}

async function initializeBankPage() {
  $("admin-logout-button").addEventListener("click", (event) => logoutAdmin(event.currentTarget));
  $("bank-import-form").addEventListener("submit", importQuestions);
  $("figural-question-form").addEventListener("submit", importFiguralQuestion);
  setupFiguralImagePreviews();
  $("bank-json-file").addEventListener("change", async (event) => {
    try {
      await previewSelectedFile(event.currentTarget.files[0]);
    } catch (error) {
      currentFileQuestions = null;
      $("bank-file-preview").textContent = error.message || "File JSON tidak valid.";
    }
  });
  $("bank-collection").addEventListener("change", loadBank);
  $("bank-subject").addEventListener("change", loadBank);
  $("bank-refresh-button").addEventListener("click", loadBank);
  $("bank-search").addEventListener("input", () => { currentPage = 1; renderQuestionTable(); });
  $("bank-difficulty-filter").addEventListener("change", () => { currentPage = 1; renderQuestionTable(); });
  $("bank-prev-page").addEventListener("click", () => {
    if (currentPage <= 1) return;
    currentPage -= 1;
    renderQuestionTable();
  });
  $("bank-next-page").addEventListener("click", () => {
    if (currentPage * PAGE_SIZE >= getFilteredQuestions().length) return;
    currentPage += 1;
    renderQuestionTable();
  });
  if (await checkAdminSession()) await loadBank();
}

initializeBankPage();
