const STORAGE = {
  currentUser: "ruangskd.currentUser",
  currentName: "ruangskd.currentName",
  currentValidity: "ruangskd.currentValidity",
  currentExpiresAt: "ruangskd.currentExpiresAt",
  savedQuestions: "ruangskd.savedQuestions.v1",
  profilePhotoId: "ruangskd.profilePhotoId",
  starterWelcomeDismissed: "ruangskd.starterWelcomeDismissed",
  completedTests: "ruangskd.completedTests",
  history: "ruangskd.history",
  questionRotation: "ruangskd.questionRotation",
  tiuLearningProgress: "ruangskd.tiuLearningProgress.v2",
  learningProgress: "ruangskd.learningProgress.v1",
  learningHistory: "ruangskd.learningHistory.v1",
  activityTotals: "ruangskd.activityTotals.v1"
};
const DIFFICULTIES = {
  mudah: { questionCount: 10, durationSeconds: 12 * 60 },
  menengah: { questionCount: 30, durationSeconds: 32 * 60 },
  sulit: { questionCount: 50, durationSeconds: 52 * 60 }
};
const QUESTION_DIFFICULTY_MIX = {
  mudah: { mudah: 8, menengah: 2 },
  menengah: { mudah: 6, menengah: 18, sulit: 6 },
  sulit: { mudah: 5, menengah: 15, sulit: 30 }
};
const STARTER_DIFFICULTY_MIX = {
  mudah: { mudah: 8, menengah: 2 },
  menengah: { mudah: 2, menengah: 6, sulit: 2 },
  sulit: { mudah: 1, menengah: 3, sulit: 6 }
};
const QUESTION_DIFFICULTY_LEVELS = ["mudah", "menengah", "sulit"];
const CAT_CONFIG = {
  durationSeconds: 100 * 60,
  questionCounts: { TWK: 30, TIU: 35, TKP: 45 },
  passingScores: { TWK: 65, TIU: 80, TKP: 156 }
};
const CAT_TESTS = ["TWK", "TIU", "TKP"];
const CAT_TOTAL_QUESTION_COUNT = Object.values(CAT_CONFIG.questionCounts)
  .reduce((total, count) => total + count, 0);
const CAT_SCORE_MAXIMUMS = { TWK: 150, TIU: 175, TKP: 225 };
const CAT_TOTAL_SCORE = Object.values(CAT_SCORE_MAXIMUMS)
  .reduce((total, score) => total + score, 0);
const LETTERS = ["A", "B", "C", "D", "E", "F"];
const TIU_LEVEL_GROUPS = [
  {
    title: "Numerik · Level 1–3",
    levels: [
      { id: 1, title: "Level 1", topic: "Operasi hitung dasar" },
      { id: 2, title: "Level 2", topic: "Pecahan dan persentase" },
      { id: 3, title: "Level 3", topic: "Rasio dan penerapan numerik" }
    ]
  },
  {
    title: "Deret · Level 4–6",
    levels: [
      { id: 4, title: "Level 4", topic: "Deret aritmatika" },
      { id: 5, title: "Level 5", topic: "Deret geometri" },
      { id: 6, title: "Level 6", topic: "Fibonacci, kuadrat, dan pola" }
    ]
  },
  {
    title: "Analogi & Verbal · Level 7–9",
    levels: [
      { id: 7, title: "Level 7", topic: "Analogi" },
      { id: 8, title: "Level 8", topic: "Kosakata verbal" },
      { id: 9, title: "Level 9", topic: "Penalaran verbal" }
    ]
  },
  {
    title: "Penalaran Logis & Analitis · Level 10–12",
    levels: [
      { id: 10, title: "Level 10", topic: "Silogisme" },
      { id: 11, title: "Level 11", topic: "Logika bersyarat" },
      { id: 12, title: "Level 12", topic: "Urutan dan posisi" }
    ]
  }
];
const TKP_LEVELS = [
  { id: 1, title: "Level 1", topic: "Pelayanan publik", sections: [{ category: "PELAYANAN PUBLIK" }, { category: "ORIENTASI PELAYANAN" }], material: ["Dengarkan kebutuhan pengguna layanan dengan empati, lalu pastikan informasi yang diberikan akurat dan mudah dipahami.", "Utamakan akses layanan yang adil, tanggap, dan sesuai prosedur. Jelaskan tindak lanjut jika masalah belum dapat diselesaikan saat itu."] },
  { id: 2, title: "Level 2", topic: "Integritas", sections: [{ category: "INTEGRITAS" }], material: ["Jaga kejujuran, konsistensi, dan tanggung jawab dalam setiap keputusan kerja.", "Tolak manipulasi data, gratifikasi, dan penyalahgunaan wewenang. Laporkan masalah melalui jalur yang tepat dan berbasis fakta."] },
  { id: 3, title: "Level 3", topic: "Kerja sama", sections: [{ category: "KERJA SAMA" }], material: ["Bangun tujuan bersama dengan berbagi informasi, menghargai kontribusi, dan menyelesaikan perbedaan secara profesional.", "Ambil peran yang dibutuhkan tim serta berikan dukungan tanpa mengabaikan tanggung jawab pribadi."] },
  { id: 4, title: "Level 4", topic: "Profesionalisme", sections: [{ category: "PROFESIONALISME" }], material: ["Pahami aturan dan standar kerja, lalu gunakan kompetensi secara objektif dan konsisten.", "Kelola tugas dengan cermat, jaga kerahasiaan, dan kembangkan kemampuan untuk memperbaiki kualitas hasil."] },
  { id: 5, title: "Level 5", topic: "Sosial budaya", sections: [{ category: "SOSIAL BUDAYA" }], material: ["Hormati perbedaan latar belakang, budaya, dan cara berkomunikasi.", "Ciptakan lingkungan inklusif dengan bersikap terbuka, tidak diskriminatif, dan menjaga hubungan yang harmonis."] },
  { id: 6, title: "Level 6", topic: "Orientasi hasil & tanggung jawab", sections: [{ category: "ORIENTASI HASIL" }, { category: "TANGGUNG JAWAB" }], material: ["Tetapkan prioritas dan target yang terukur, lalu pantau kemajuan pekerjaan.", "Akui tanggung jawab atas hasil dan tindak lanjuti hambatan dengan solusi yang realistis."] },
  { id: 7, title: "Level 7", topic: "Komunikasi, adaptasi & pengendalian diri", sections: [{ category: "KOMUNIKASI" }, { category: "ADAPTASI" }, { category: "PENGENDALIAN DIRI" }], material: ["Sampaikan gagasan dengan jelas dan dengarkan masukan untuk memastikan pemahaman bersama.", "Hadapi perubahan dengan fleksibel dan kendalikan respons emosi, terutama saat berada di bawah tekanan."] },
  { id: 8, title: "Level 8", topic: "Teknologi & keamanan informasi", sections: [{ category: "TEKNOLOGI INFORMASI" }, { category: "KEAMANAN INFORMASI" }], material: ["Gunakan teknologi untuk bekerja lebih efektif sambil mengikuti kebijakan organisasi.", "Lindungi data dan kredensial, verifikasi sumber informasi, dan laporkan potensi insiden keamanan."] }
];
const TWK_LEVELS = [
  { id: 1, title: "Level 1", topic: "Pancasila", sections: [{ category: "PANCASILA" }], material: ["Pahami Pancasila sebagai dasar negara dan pandangan hidup bangsa.", "Pelajari makna setiap sila dan penerapannya dalam kehidupan bermasyarakat, berbangsa, dan bernegara."] },
  { id: 2, title: "Level 2", topic: "UUD 1945 · Bagian 1", sections: [{ category: "UUD 1945", start: 0, count: 10 }], material: ["Kenali kedudukan UUD Negara Republik Indonesia Tahun 1945 sebagai hukum dasar tertulis.", "Pelajari prinsip kedaulatan rakyat, bentuk negara, dan ketentuan dasar dalam konstitusi."] },
  { id: 3, title: "Level 3", topic: "UUD 1945 · Bagian 2", sections: [{ category: "UUD 1945", start: 10, count: 10 }], material: ["Pahami pembagian kekuasaan dan hubungan antarlembaga negara menurut konstitusi.", "Gunakan bunyi pasal dan konteksnya untuk menilai pernyataan tentang ketatanegaraan."] },
  { id: 4, title: "Level 4", topic: "UUD 1945 · Bagian 3", sections: [{ category: "UUD 1945", start: 20, count: 10 }], material: ["Pelajari hak, kewajiban, dan jaminan konstitusional warga negara.", "Bedakan ketentuan yang mengatur kewenangan lembaga dengan hak warga negara."] },
  { id: 5, title: "Level 5", topic: "Bentuk negara & kebinekaan", sections: [{ category: "BENTUK NEGARA" }, { category: "BHINNEKA TUNGGAL IKA" }, { category: "LEMBAGA NEGARA" }, { category: "HAK DAN KEWAJIBAN" }], material: ["Pahami bentuk Negara Kesatuan Republik Indonesia dan makna Bhinneka Tunggal Ika.", "Kenali fungsi lembaga negara serta keseimbangan hak dan kewajiban warga."] },
  { id: 6, title: "Level 6", topic: "Nasionalisme & wawasan kebangsaan", sections: [{ category: "NASIONALISME" }, { category: "WAWASAN KEBANGSAAN" }], material: ["Nasionalisme diwujudkan melalui kepentingan bersama, persatuan, dan kontribusi positif bagi bangsa.", "Wawasan kebangsaan memandang keberagaman sebagai kekuatan dalam kerangka persatuan Indonesia."] },
  { id: 7, title: "Level 7", topic: "Sejarah Indonesia", sections: [{ category: "SEJARAH KEMERDEKAAN" }, { category: "SEJARAH INDONESIA", start: 0, count: 8 }], material: ["Susun peristiwa sejarah dalam urutan waktu dan pahami hubungan sebab-akibatnya.", "Pelajari perjuangan kemerdekaan serta peran tokoh dan peristiwa penting dalam sejarah Indonesia."] },
  { id: 8, title: "Level 8", topic: "Sejarah & bela negara", sections: [{ category: "SEJARAH INDONESIA", start: 8, count: 3 }, { category: "BELA NEGARA" }], material: ["Tinjau kembali peristiwa sejarah dan nilai persatuan yang terkandung di dalamnya.", "Bela negara dapat diwujudkan melalui sikap taat aturan, menjaga persatuan, dan berkontribusi sesuai peran."] }
];
const PRACTICE_SUBJECTS = {
  TIU: {
    name: "Tes Intelegensia Umum",
    description: "Numerik, deret, analogi, verbal, dan penalaran logis.",
    levels: TIU_LEVEL_GROUPS.flatMap((group) => group.levels),
    groups: TIU_LEVEL_GROUPS
  },
  TKP: {
    name: "Tes Karakteristik Pribadi",
    description: "Pelayanan, integritas, kerja sama, dan karakter kerja.",
    levels: TKP_LEVELS,
    groups: [{ title: "Pengembangan karakter kerja · 8 level", levels: TKP_LEVELS }]
  },
  TWK: {
    name: "Tes Wawasan Kebangsaan",
    description: "Pancasila, konstitusi, kebangsaan, dan sejarah Indonesia.",
    levels: TWK_LEVELS,
    groups: [{ title: "Wawasan kebangsaan · 8 level", levels: TWK_LEVELS }]
  }
};
const TEST_BANKS = { TIU: "question.json", TKP: "tkp.json", TWK: "twk.json" };
const TEST_TARGETS = { TIU: 80, TKP: 156, TWK: 65 };
const FIXED_ACCESS_LIMITS = {
  "1-day": { questionCount: 10, durationSeconds: 12 * 60 },
  "7-days": { questionCount: 15, durationSeconds: 16 * 60 }
};
const PACKAGES = {
  starter: {
    name: "Starter",
    price: 0,
    benefits: [
      { included: true, text: "Akses selama 1 hari" },
      { included: true, text: "10 soal per sesi" },
      { included: true, text: "Pilih tingkat kesulitan" },
      { included: false, text: "Simulasi CAT dan leaderboard CAT" },
      { included: false, text: "E-book gratis" },
      { included: false, text: "Analisis belajar lanjutan" }
    ]
  },
  tempur: {
    name: "Tempur",
    price: 30000,
    benefits: [
      { included: true, text: "Akses selama 7 hari" },
      { included: true, text: "15 soal per sesi" },
      { included: false, text: "Pilih tingkat kesulitan" },
      { included: true, text: "Ikut leaderboard lewat simulasi CAT" },
      { included: true, text: "E-book gratis" },
      { included: false, text: "Analisis belajar lanjutan" }
    ]
  },
  victory: {
    name: "Victory",
    price: 50000,
    benefits: [
      { included: true, text: "Akses selamanya" },
      { included: true, text: "Pilih jumlah soal dan tingkat kesulitan" },
      { included: true, text: "Ikut leaderboard lewat simulasi CAT" },
      { included: true, text: "E-book gratis" },
      { included: true, text: "Fitur materi belajar" },
      { included: true, text: "Analisis belajar lanjutan" }
    ]
  }
};
const screens = ["landing-view", "auth-view", "starter-auth-view", "dashboard-view", "simulation-view", "practice-view", "analysis-view", "saved-questions-view", "profile-view", "reviews-view", "quiz-view", "result-view", "tiu-learning-view"];

let selectedTest = "TIU";
let selectedDifficulty = null;
let sessionQuestions = [];
let answers = [];
let currentQuestion = 0;
let isCatSimulation = false;
let remainingSeconds = DIFFICULTIES.mudah.durationSeconds;
let timerId = null;
let reviewRefreshId = null;
let reviewRequestPromise = null;
let landingReviewCarouselTimer = null;
let landingReviewPage = 0;
let landingReviewPageSize = window.matchMedia("(max-width: 800px)").matches ? 2 : 3;
let landingReviews = [];
let landingReviewCarouselPaused = false;
let leaderboardRequestPromise = null;
let scoreProgressRequestId = 0;
let rankXpRequestId = 0;
let homeLeaderboardRequestId = 0;
let attendanceRequestId = 0;
let sessionFinished = false;
let activeAttemptId = null;
let pendingXpSubmission = null;
let accountExpiryTimer = null;
const practiceDataCache = {};
let selectedPracticeSubject = null;
let activeLearningLevel = null;
let activeLearningQuestions = [];
let activeLearningAnswers = [];
let activeLearningQuestion = 0;
let learningStage = "lesson";

const $ = (id) => document.getElementById(id);
const readStored = (key, fallback) => {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) : fallback;
  } catch (error) {
    console.error(`Tidak dapat membaca penyimpanan ${key}:`, error);
    return fallback;
  }
};
const writeStored = (key, value) => localStorage.setItem(key, JSON.stringify(value));

function setMobileMenuOpen(isOpen) {
  const toggle = $("mobile-menu-toggle");
  $("landing-nav").classList.toggle("is-open", isOpen);
  toggle.setAttribute("aria-expanded", String(isOpen));
  toggle.setAttribute("aria-label", isOpen ? "Tutup menu navigasi" : "Buka menu navigasi");
}

function closeMobileMenu() {
  setMobileMenuOpen(false);
}

function packageWhatsAppUrl(selectedPackage) {
  const message = selectedPackage.price === 0
    ? `hai saya ingin mengaktifkan paket ${selectedPackage.name} gratis`
    : `hai saya ingin memesan harga paketan ${selectedPackage.name}`;
  return `https://wa.me/6283192124659?text=${encodeURIComponent(message)}`;
}

function showPackageDetails(packageKey) {
  const selectedPackage = PACKAGES[packageKey];
  if (!selectedPackage) return;
  if (packageKey === "starter") {
    showStarterAuth("register");
    return;
  }

  const formatPrice = (price) => price === 0 ? "Gratis" : new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0
  }).format(price);
  const benefitsList = $("package-summary-benefits");
  benefitsList.replaceChildren();
  selectedPackage.benefits.forEach((benefit) => {
    const item = document.createElement("li");
    const mark = document.createElement("span");
    mark.className = benefit.included ? "benefit-check" : "benefit-unavailable";
    mark.setAttribute("aria-hidden", "true");
    mark.textContent = benefit.included ? "✓" : "×";
    item.append(mark, document.createTextNode(benefit.text));
    benefitsList.append(item);
  });

  $("package-summary-name").textContent = `Paket ${selectedPackage.name}`;
  $("package-summary-price").textContent = formatPrice(selectedPackage.price);
  $("package-summary-total").textContent = formatPrice(selectedPackage.price);
  const whatsappButton = $("package-whatsapp-button");
  whatsappButton.href = packageWhatsAppUrl(selectedPackage);
  const arrow = document.createElement("span");
  arrow.setAttribute("aria-hidden", "true");
  arrow.textContent = "→";
  whatsappButton.replaceChildren(
    document.createTextNode(selectedPackage.price === 0
      ? "Hubungi WhatsApp untuk aktivasi "
      : "Lanjutkan pembayaran via WhatsApp "),
    arrow
  );
  $("package-dialog").showModal();
}

function createUpgradePackageCard(packageKey) {
  const sourceButton = document.querySelector(`[data-package="${packageKey}"]`);
  const sourceCard = sourceButton && sourceButton.closest(".pricing-card");
  if (!sourceCard) throw new Error(`Rincian paket ${packageKey} tidak ditemukan.`);

  const card = sourceCard.cloneNode(true);
  const originalButton = card.querySelector(".pricing-button");
  if (!originalButton) throw new Error(`Tombol paket ${packageKey} tidak ditemukan.`);

  const whatsappLink = document.createElement("a");
  whatsappLink.className = originalButton.className;
  whatsappLink.href = packageWhatsAppUrl(PACKAGES[packageKey]);
  whatsappLink.target = "_blank";
  whatsappLink.rel = "noopener noreferrer";
  whatsappLink.setAttribute("aria-label", `Bayar paket ${PACKAGES[packageKey].name} via WhatsApp`);
  whatsappLink.textContent = "Bayar via WhatsApp →";
  originalButton.replaceWith(whatsappLink);
  return card;
}

function showUpgradeOptions() {
  $("upgrade-package-options").replaceChildren(
    createUpgradePackageCard("tempur"),
    createUpgradePackageCard("victory")
  );
  $("upgrade-dialog").showModal();
}

function showScreen(screenId) {
  if (screenId !== "reviews-view" && screenId !== "landing-view" && reviewRefreshId !== null) {
    clearInterval(reviewRefreshId);
    reviewRefreshId = null;
  }
  if (screenId !== "landing-view" && landingReviewCarouselTimer !== null) {
    clearInterval(landingReviewCarouselTimer);
    landingReviewCarouselTimer = null;
  }
  closeMobileMenu();
  $("landing-nav").classList.toggle("hidden", screenId !== "landing-view" || Boolean(currentUser()));
  $("mobile-menu-toggle").classList.toggle("hidden", screenId !== "landing-view" || Boolean(currentUser()));
  const navScreens = ["dashboard-view", "practice-view", "simulation-view", "analysis-view", "saved-questions-view", "profile-view"];
  const showUserNavigation = Boolean(currentUser()) && navScreens.includes(screenId);
  $("user-bottom-nav").classList.toggle("hidden", !showUserNavigation);
  document.body.classList.toggle("has-user-bottom-nav", showUserNavigation);
  $("user-bottom-nav").querySelectorAll("[data-nav-screen]").forEach((button) => {
    if (button.dataset.navScreen === screenId) button.setAttribute("aria-current", "page");
    else button.removeAttribute("aria-current");
  });
  screens.forEach((id) => $(id).classList.toggle("hidden", id !== screenId));
}

function savedQuestionEntries(email = currentUser()) {
  const stored = readStored(STORAGE.savedQuestions, {});
  const savedByUser = stored && typeof stored === "object" && !Array.isArray(stored) ? stored : {};
  const entries = savedByUser[email];
  return Array.isArray(entries)
    ? entries.filter((entry) => entry && typeof entry.key === "string"
      && entry.question && typeof entry.question.question === "string"
      && Array.isArray(entry.question.options))
    : [];
}

function getQuestionBookmarkKey(question, test) {
  if (!question || typeof question.id !== "string" || !question.id || typeof test !== "string" || !test) {
    return null;
  }
  return `${test}:${question.id}`;
}

function getQuestionBookmarkSource(question, fallbackTest, catSimulation) {
  const test = question.test || fallbackTest;
  return catSimulation ? `CAT:${test}` : test;
}

function isQuestionBookmarked(question, test) {
  const key = getQuestionBookmarkKey(question, test);
  return key !== null && savedQuestionEntries().some((entry) => entry.key === key);
}

function updateQuestionBookmarkButton(button, question, test) {
  const bookmarked = isQuestionBookmarked(question, test);
  button.classList.toggle("is-bookmarked", bookmarked);
  button.setAttribute("aria-pressed", String(bookmarked));
  button.setAttribute("aria-label", bookmarked ? "Hapus penanda soal" : "Tandai soal untuk nanti");
  button.innerHTML = bookmarked
    ? '<i class="bi bi-bookmark-star-fill" aria-hidden="true"></i> Tersimpan'
    : '<i class="bi bi-bookmark-plus" aria-hidden="true"></i> Tandai soal';
}

function toggleQuestionBookmark(question, test, button) {
  const email = currentUser();
  const key = getQuestionBookmarkKey(question, test);
  if (!email || key === null) {
    showToast("Soal tidak dapat ditandai saat ini.");
    return;
  }
  const stored = readStored(STORAGE.savedQuestions, {});
  const savedByUser = stored && typeof stored === "object" && !Array.isArray(stored) ? stored : {};
  const entries = savedQuestionEntries(email);
  const existingIndex = entries.findIndex((entry) => entry.key === key);
  const bookmarked = existingIndex < 0;
  if (bookmarked) {
    entries.unshift({
      key,
      test,
      question: { ...question, test },
      savedAt: new Date().toISOString()
    });
  } else {
    entries.splice(existingIndex, 1);
  }
  savedByUser[email] = entries;
  try {
    writeStored(STORAGE.savedQuestions, savedByUser);
  } catch (error) {
    console.error("Tidak dapat menyimpan penanda soal:", error);
    showToast("Penanda soal tidak dapat disimpan. Periksa ruang penyimpanan browser.");
    return;
  }
  updateQuestionBookmarkButton(button, question, test);
  if (!$("saved-questions-view").classList.contains("hidden")) renderSavedQuestions();
}

function removeSavedQuestion(key) {
  const email = currentUser();
  const entries = savedQuestionEntries(email).filter((entry) => entry.key !== key);
  const stored = readStored(STORAGE.savedQuestions, {});
  const savedByUser = stored && typeof stored === "object" && !Array.isArray(stored) ? stored : {};
  savedByUser[email] = entries;
  try {
    writeStored(STORAGE.savedQuestions, savedByUser);
  } catch (error) {
    console.error("Tidak dapat menghapus penanda soal:", error);
    showToast("Penanda soal tidak dapat dihapus saat ini.");
    return;
  }
  renderSavedQuestions();
}

function renderSavedQuestions() {
  const entries = savedQuestionEntries();
  $("saved-question-count").textContent = `${entries.length} soal tersimpan`;
  const list = $("saved-question-list");
  if (!entries.length) {
    list.innerHTML = '<p class="empty-state">Belum ada soal tersimpan. Tandai soal saat mengerjakan atau meninjau hasil.</p>';
    return;
  }
  list.innerHTML = entries.map((entry, index) => {
    const question = entry.question;
    const storedTest = entry.test || question.test || "Soal";
    const test = storedTest.startsWith("CAT:")
      ? `Simulasi CAT · ${storedTest.slice(4)}`
      : storedTest.startsWith("MATERI:")
        ? `Materi ${storedTest.slice(7)}`
        : storedTest;
    const questionFigure = question.questionImage
      ? `<div class="review-figure">${renderQuestionImageMarkup(question.questionImage, "Gambar soal tersimpan", "figural-image review-figural-image")}</div>`
      : question.figureSequence
        ? `<div class="review-figure">${renderFigureMarkup(question.figureSequence, "Urutan gambar soal tersimpan", true)}</div>`
        : "";
    const options = question.options.map((option, optionIndex) => {
      const letter = LETTERS[optionIndex] || optionIndex + 1;
      const optionImage = Array.isArray(question.optionImages) ? question.optionImages[optionIndex] : null;
      const content = optionImage
        ? renderQuestionImageMarkup(optionImage, `Gambar opsi ${letter}`, "figural-image review-figural-image")
        : question.figureOptions
          ? renderFigureMarkup(question.figureOptions[optionIndex], `Gambar opsi ${letter}`)
          : escapeHtml(option);
      return `<li><span class="answer-letter">${letter}</span><span>${content}</span></li>`;
    }).join("");
    return `
      <article class="review-card saved-question-card">
        <div class="review-heading">
          <strong>${escapeHtml(test)} · ${escapeHtml(question.category || "Soal tersimpan")}</strong>
          <button class="button button-outline saved-question-remove" type="button" data-remove-saved-question="${escapeHtml(entry.key)}" aria-label="Hapus soal tersimpan ${index + 1}">Hapus</button>
        </div>
        <p class="review-question">${escapeHtml(question.question)}</p>
        ${questionFigure}
        <ol class="saved-question-options">${options}</ol>
      </article>
    `;
  }).join("");
  list.querySelectorAll("[data-remove-saved-question]").forEach((button) => {
    button.addEventListener("click", () => removeSavedQuestion(button.dataset.removeSavedQuestion));
  });
}

function showSavedQuestions() {
  if (!currentUser()) {
    showLogin();
    return;
  }
  $("saved-questions-expired-gate").classList.toggle("hidden", !isStarterExpired());
  $("saved-questions-content").classList.toggle("hidden", isStarterExpired());
  if (!isStarterExpired()) renderSavedQuestions();
  showScreen("saved-questions-view");
}

function currentUser() {
  return localStorage.getItem(STORAGE.currentUser);
}

function currentUserName() {
  const name = localStorage.getItem(STORAGE.currentName);
  return name || (currentUser() ? currentUser().split("@")[0] : "");
}

function currentValidity() {
  return localStorage.getItem(STORAGE.currentValidity);
}

function currentExpiresAt() {
  const expiresAt = localStorage.getItem(STORAGE.currentExpiresAt);
  if (expiresAt === null) return null;
  const parsed = Number(expiresAt);
  return Number.isSafeInteger(parsed) ? parsed : null;
}

function isStarterExpired() {
  const expiresAt = currentExpiresAt();
  return currentValidity() === "1-day" && expiresAt !== null && expiresAt <= Date.now();
}

function getCompletedTestTypes(email = currentUser()) {
  const stored = readStored(STORAGE.completedTests, {});
  const completed = new Set(
    stored && typeof stored === "object" && !Array.isArray(stored) && Array.isArray(stored[email])
      ? stored[email].filter((test) => Object.prototype.hasOwnProperty.call(TEST_BANKS, test))
      : []
  );
  const history = readStored(STORAGE.history, []);
  if (Array.isArray(history)) {
    history.forEach((item) => {
      if (item && item.email === email && Object.prototype.hasOwnProperty.call(TEST_BANKS, item.test)) {
        completed.add(item.test);
      }
    });
  }
  return completed;
}

function recordCompletedTest(test) {
  const email = currentUser();
  if (!email || !Object.prototype.hasOwnProperty.call(TEST_BANKS, test)) return;
  const stored = readStored(STORAGE.completedTests, {});
  const completedByUser = stored && typeof stored === "object" && !Array.isArray(stored) ? stored : {};
  const completed = getCompletedTestTypes(email);
  completed.add(test);
  completedByUser[email] = [...completed];
  writeStored(STORAGE.completedTests, completedByUser);
}

function hasCompletedAllTestTypes() {
  const completed = getCompletedTestTypes();
  return Object.keys(TEST_BANKS).every((test) => completed.has(test));
}

function getCurrentSessionConfig() {
  const validity = currentValidity();
  if (["1-day", "forever"].includes(validity)) {
    if (!selectedDifficulty) return null;
    return validity === "1-day" ? FIXED_ACCESS_LIMITS[validity] : DIFFICULTIES[selectedDifficulty];
  }
  return FIXED_ACCESS_LIMITS[validity] || null;
}

function updateSessionOptions() {
  const validity = currentValidity();
  const canSelectDifficulty = ["1-day", "forever"].includes(validity);
  const config = getCurrentSessionConfig();
  if (isStarterExpired()) {
    $("session-limit-pill").textContent = "Akun Starter telah berakhir";
    $("source-note").textContent = "Upgrade akun untuk membuka kembali fitur latihan.";
    $("start-button").disabled = true;
    return;
  }
  if (!config) {
    $("session-limit-pill").textContent = canSelectDifficulty
      ? "Pilih tingkat kesulitan"
      : "Akses tidak tersedia";
    $("source-note").textContent = canSelectDifficulty
      ? "Pilih tingkat kesulitan untuk melanjutkan."
      : "Masa akses akun tidak dikenali. Silakan masuk kembali.";
    $("start-button").disabled = true;
    return;
  }
  const minutes = Math.floor(config.durationSeconds / 60);
  const difficultyLabel = canSelectDifficulty && selectedDifficulty
    ? ` tingkat ${selectedDifficulty}`
    : "";
  $("session-limit-pill").textContent = `${config.questionCount} soal${difficultyLabel} · ${minutes} menit`;
  $("source-note").textContent = validity === "forever"
    ? `Akses selamanya · ${config.questionCount} soal ${selectedDifficulty || "acak"}`
    : validity === "1-day"
      ? `Paket 1 hari · ${config.questionCount} soal tingkat ${selectedDifficulty || "acak"}`
      : `Paket 7 hari · ${config.questionCount} soal acak`;
  $("bank-title").textContent = `Bank soal ${selectedTest}`;
  const answerKeysUnlocked = validity !== "1-day" || hasCompletedAllTestTypes();
  const reviewAccessText = answerKeysUnlocked
    ? "Kunci jawaban dan pembahasan tersedia setelah sesi."
    : "Selesaikan satu tryout TIU, TKP, dan TWK untuk membuka kunci jawaban dan pembahasan.";
  $("bank-description").textContent = `${config.questionCount} soal ${selectedDifficulty ? `tingkat ${selectedDifficulty}` : "acak"} dipilih dari bank soal ${selectedTest}. ${reviewAccessText}`;
  $("start-button").disabled = false;
}

function configureAccountAccess() {
  const validity = currentValidity();
  const expiredStarter = isStarterExpired();
  const difficultyAccess = !expiredStarter && ["1-day", "forever"].includes(validity);
  const catAccess = ["7-days", "forever"].includes(validity);
  $("cat-simulation-start").classList.toggle("hidden", !catAccess);
  $("cat-simulation-locked").classList.toggle("hidden", catAccess);
  $("cat-simulation-locked").querySelector("span").textContent = expiredStarter
    ? "Masa akses Starter telah berakhir. Upgrade akun untuk membuka simulasi CAT."
    : "Simulasi CAT dan leaderboard tersedia untuk paket Tempur dan Victory.";
  $("cat-simulation-locked").querySelector(".upgrade-account-button").innerHTML = expiredStarter
    ? 'Upgrade akun <span aria-hidden="true">→</span>'
    : 'Lihat pilihan paket <span aria-hidden="true">→</span>';
  $("ebook-card").classList.toggle("hidden", !["7-days", "forever"].includes(validity));
  $("difficulty-section").classList.toggle("hidden", !difficultyAccess);
  $("difficulty-options").querySelectorAll("[data-difficulty]").forEach((button) => {
    button.disabled = !difficultyAccess;
    const optionDifficulty = button.dataset.difficulty;
    const optionConfig = DIFFICULTIES[optionDifficulty];
    button.querySelector("span").textContent = validity === "1-day"
      ? "10 soal · 12 menit"
      : `${optionConfig.questionCount} soal · ${Math.floor(optionConfig.durationSeconds / 60)} menit`;
  });
  if (!difficultyAccess) {
    selectedDifficulty = null;
    $("difficulty-options").querySelectorAll("[data-difficulty]").forEach((button) => {
      button.classList.remove("selected");
      button.setAttribute("aria-pressed", "false");
    });
  }
  updateSessionOptions();
}

function profilePhotoUrl(profilePhotoId) {
  return `/api/profile?id=${encodeURIComponent(profilePhotoId)}`;
}

function renderProfilePhoto() {
  const profilePhotoId = localStorage.getItem(STORAGE.profilePhotoId);
  ["profile-avatar", "profile-page-avatar"].forEach((avatarId) => {
    const avatar = $(avatarId);
    if (!avatar) return;
    const image = avatar.querySelector(".avatar-image");
    const initial = avatar.querySelector(".avatar-initial");
    initial.textContent = Array.from(currentUserName().trim())[0] || "U";
    initial.hidden = false;
    initial.classList.remove("hidden");
    image.hidden = true;
    image.classList.add("hidden");
    if (!profilePhotoId) return;
    image.src = `${profilePhotoUrl(profilePhotoId)}&v=${Date.now()}`;
    activateAvatarImages(avatar);
  });
}

function activateAvatarImages(root) {
  root.querySelectorAll(".avatar-image").forEach((image) => {
    const fallback = image.parentElement.querySelector(".avatar-initial");
    const showImage = () => {
      image.hidden = false;
      image.classList.remove("hidden");
      fallback.classList.add("hidden");
    };
    const showFallback = () => {
      image.hidden = true;
      image.classList.add("hidden");
      fallback.classList.remove("hidden");
    };
    image.addEventListener("load", showImage, { once: true });
    image.addEventListener("error", showFallback, { once: true });
    if (image.complete) {
      if (image.naturalWidth) showImage();
      else showFallback();
    }
  });
}

function avatarMarkup(profilePhotoId, name, className) {
  const initial = Array.from(String(name).trim())[0] || "U";
  const image = typeof profilePhotoId === "string" && profilePhotoId
    ? `<img class="avatar-image" src="${escapeHtml(profilePhotoUrl(profilePhotoId))}" alt="" loading="lazy" decoding="async" hidden />`
    : "";
  return `<span class="profile-avatar ${className}"><span class="avatar-initial">${escapeHtml(initial)}</span>${image}</span>`;
}

function readProfilePhoto(file) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    const objectUrl = URL.createObjectURL(file);
    image.onload = () => {
      URL.revokeObjectURL(objectUrl);
      if (!image.naturalWidth || !image.naturalHeight
        || image.naturalWidth > 8000 || image.naturalHeight > 8000) {
        reject(new Error("Ukuran gambar tidak didukung."));
        return;
      }
      const sourceSize = Math.min(image.naturalWidth, image.naturalHeight);
      const sourceX = (image.naturalWidth - sourceSize) / 2;
      const sourceY = (image.naturalHeight - sourceSize) / 2;
      const canvas = document.createElement("canvas");
      const context = canvas.getContext("2d");
      if (!context) {
        reject(new Error("Foto tidak dapat diproses di browser ini."));
        return;
      }

      const resize = async () => {
        for (const dimension of [256, 192, 128]) {
          canvas.width = dimension;
          canvas.height = dimension;
          context.drawImage(image, sourceX, sourceY, sourceSize, sourceSize, 0, 0, dimension, dimension);
          for (const quality of [0.82, 0.68, 0.54, 0.4, 0.28]) {
            const blob = await new Promise((resolveBlob) => canvas.toBlob(resolveBlob, "image/webp", quality));
            if (blob && blob.type === "image/webp" && blob.size <= 20 * 1024) {
              const reader = new FileReader();
              reader.onload = () => resolve(reader.result);
              reader.onerror = () => reject(new Error("Foto tidak dapat dibaca."));
              reader.readAsDataURL(blob);
              return;
            }
          }
        }
        reject(new Error("Foto terlalu besar. Coba pilih gambar yang lebih sederhana."));
      };
      resize().catch(reject);
    };
    image.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("File tersebut bukan gambar yang dapat dibuka."));
    };
    image.src = objectUrl;
  });
}

async function handleProfilePhotoChange(event) {
  const input = event.currentTarget;
  const file = input.files && input.files[0];
  const message = $("profile-photo-message");
  message.classList.remove("success");
  message.textContent = "";
  if (!file) return;
  if (!file.type.startsWith("image/") || file.size > 5 * 1024 * 1024) {
    message.textContent = "Pilih file gambar dengan ukuran maksimal 5 MB.";
    input.value = "";
    return;
  }
  $("profile-photo-button").disabled = true;
  message.textContent = "Memproses foto...";
  try {
    const image = await readProfilePhoto(file);
    const response = await fetch("/api/profile", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ image })
    });
    const result = await readApiJson(response);
    if (!response.ok || typeof result.profilePhotoId !== "string") {
      throw new Error(result.error || "Foto profil gagal disimpan.");
    }
    localStorage.setItem(STORAGE.profilePhotoId, result.profilePhotoId);
    renderProfilePhoto();
    message.textContent = "Foto profil berhasil diperbarui.";
    message.classList.add("success");
  } catch (error) {
    console.error("Tidak dapat mengunggah foto profil:", error);
    message.textContent = error.message || "Foto profil gagal diunggah. Coba lagi.";
  } finally {
    $("profile-photo-button").disabled = false;
    input.value = "";
  }
}

function readBugReportImage(file) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    const objectUrl = URL.createObjectURL(file);
    image.onload = () => {
      URL.revokeObjectURL(objectUrl);
      if (!image.naturalWidth || !image.naturalHeight
        || image.naturalWidth > 8000 || image.naturalHeight > 8000) {
        reject(new Error("Ukuran gambar tidak didukung."));
        return;
      }
      const scale = Math.min(1, 1600 / Math.max(image.naturalWidth, image.naturalHeight));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
      const context = canvas.getContext("2d");
      if (!context) {
        reject(new Error("Gambar tidak dapat diproses di browser ini."));
        return;
      }
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      const encode = async () => {
        try {
          for (const quality of [0.82, 0.68, 0.54, 0.4, 0.28]) {
            const blob = await new Promise((resolveBlob) => canvas.toBlob(resolveBlob, "image/webp", quality));
            if (blob && blob.type === "image/webp" && blob.size <= 120 * 1024) {
              const reader = new FileReader();
              reader.onload = () => resolve(reader.result);
              reader.onerror = () => reject(new Error("Gambar tidak dapat dibaca."));
              reader.readAsDataURL(blob);
              return;
            }
          }
          reject(new Error("Gambar terlalu besar setelah dikompres. Coba pilih gambar lain."));
        } catch (error) {
          reject(error);
        }
      };
      encode();
    };
    image.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("File tersebut bukan gambar yang dapat dibuka."));
    };
    image.src = objectUrl;
  });
}

async function submitBugReport(event) {
  event.preventDefault();
  const form = $("bug-report-form");
  const imageInput = $("bug-report-image");
  const file = imageInput.files && imageInput.files[0];
  const description = $("bug-report-description").value.trim();
  const message = $("bug-report-message");
  const button = $("bug-report-submit");
  message.classList.remove("success");
  message.textContent = "";
  if (!file || !["image/png", "image/jpeg", "image/webp"].includes(file.type) || file.size > 5 * 1024 * 1024) {
    message.textContent = "Pilih gambar PNG, JPG, atau WebP dengan ukuran maksimal 5 MB.";
    return;
  }
  if (!description || description.length > 3000) {
    message.textContent = "Deskripsi wajib diisi dan maksimal 3000 karakter.";
    return;
  }
  button.disabled = true;
  message.textContent = "Mengirim laporan...";
  try {
    const image = await readBugReportImage(file);
    const response = await fetch("/api/bug-reports", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ image, description })
    });
    const result = await readApiJson(response);
    if (!response.ok || result.success !== true) {
      throw new Error(result.error || "Laporan bug gagal dikirim.");
    }
    form.reset();
    message.textContent = "";
    $("bug-report-dialog").showModal();
  } catch (error) {
    console.error("Tidak dapat mengirim laporan bug:", error);
    message.textContent = error.message || "Laporan bug gagal dikirim. Coba lagi.";
  } finally {
    button.disabled = false;
  }
}

function syncHeader() {
  const email = currentUser();
  $("session-label").textContent = email ? `Hai, ${currentUserName()}` : "";
  $("profile-menu-name").textContent = email ? currentUserName() : "";
  $("profile-menu-email").textContent = email || "";
  $("profile-menu").classList.toggle("hidden", !email);
  $("profile-edit-name").value = email ? currentUserName() : "";
  $("profile-account-email").value = email || "";
  if (!email) closeProfileMenu();
}

function closeProfileMenu() {
  $("profile-menu-panel").hidden = true;
  $("profile-menu-toggle").setAttribute("aria-expanded", "false");
}

function toggleProfileMenu() {
  const panel = $("profile-menu-panel");
  const isOpen = !panel.hidden;
  panel.hidden = isOpen;
  $("profile-menu-toggle").setAttribute("aria-expanded", String(!isOpen));
}

async function logoutUser() {
  try {
    const response = await fetch("/api/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "logout" })
    });
    const result = await readApiJson(response);
    if (!response.ok) throw new Error(result.error || "Logout tidak dapat diproses.");
  } catch (error) {
    console.error("Tidak dapat mengakhiri sesi:", error);
  } finally {
    clearAccountExpiryTimer();
    scoreProgressRequestId += 1;
    $("print-certificate-button").disabled = true;
    $("certificate-status").textContent = "Masuk dengan akun Victory untuk memeriksa kelayakan sertifikat.";
    localStorage.removeItem(STORAGE.currentUser);
    localStorage.removeItem(STORAGE.currentName);
    localStorage.removeItem(STORAGE.currentValidity);
    localStorage.removeItem(STORAGE.currentExpiresAt);
    localStorage.removeItem(STORAGE.profilePhotoId);
    syncHeader();
    showLanding();
  }
}

function clearAccountExpiryTimer() {
  if (accountExpiryTimer !== null) clearTimeout(accountExpiryTimer);
  accountExpiryTimer = null;
}

function scheduleAccountExpiry(expiresAt, validity) {
  clearAccountExpiryTimer();
  if (!Number.isSafeInteger(expiresAt)) return;
  const remaining = expiresAt - Date.now();
  accountExpiryTimer = setTimeout(() => {
    if (Date.now() < expiresAt) {
      scheduleAccountExpiry(expiresAt, validity);
      return;
    }
    clearAccountExpiryTimer();
    if (validity === "1-day" && currentUser()) {
      clearInterval(timerId);
      timerId = null;
      sessionFinished = true;
      showDashboard();
      return;
    }
    clearInterval(timerId);
    timerId = null;
    sessionFinished = true;
    localStorage.removeItem(STORAGE.currentUser);
    localStorage.removeItem(STORAGE.currentName);
    localStorage.removeItem(STORAGE.currentValidity);
    localStorage.removeItem(STORAGE.currentExpiresAt);
    localStorage.removeItem(STORAGE.profilePhotoId);
    syncHeader();
    showScreen("auth-view");
    $("auth-message").textContent = "Masa berlaku akun telah habis. Hubungi admin.";
  }, Math.max(0, Math.min(remaining, 2147483647)));
}

async function handleAuth(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const captchaToken = window.turnstileCaptcha.token(form);
  const email = $("auth-email").value.trim().toLowerCase();
  const password = $("auth-password").value;
  const message = $("auth-message");
  message.classList.remove("success");
  message.textContent = "";
  if (!captchaToken) {
    message.textContent = "Centang verifikasi CAPTCHA sebelum masuk.";
    return;
  }

  try {
    const response = await fetch("/api/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "user-login", email, password, captchaToken })
    });
    const result = await readApiJson(response);
    if (!response.ok || !result.user || result.user.role !== "user") {
      throw new Error(result.error || "Email atau password tidak sesuai.");
    }
    startUserSession(result.user);
  } catch (error) {
    message.textContent = error.message || "Login tidak dapat diproses saat ini.";
  } finally {
    window.turnstileCaptcha.reset(form);
  }
}

function showDashboard() {
  if (!currentUser()) {
    showLanding();
    return;
  }
  $("expired-starter-notice").classList.toggle("hidden", !isStarterExpired());
  $("welcome-title").textContent = `Siap latihan hari ini, ${currentUserName().split(" ")[0]}?`;
  renderProfilePhoto();
  syncHeader();
  configureAccountAccess();
  renderHomeSummary();
  renderDailyAttendance();
  renderHomeLeaderboardRanks();
  renderRankXp();
  renderHistory();
  renderCatHistory();
  renderScoreProgress();
  showScreen("dashboard-view");
}

function showSimulation() {
  if (!currentUser()) {
    showLogin();
    return;
  }
  configureAccountAccess();
  showScreen("simulation-view");
}

function getLearningProgress(subject, email = currentUser()) {
  const stored = readStored(STORAGE.learningProgress, {});
  const userProgress = stored && typeof stored === "object" && !Array.isArray(stored)
    ? stored[email]
    : null;
  const subjectProgress = userProgress && typeof userProgress === "object" && !Array.isArray(userProgress)
    ? userProgress[subject]
    : null;
  if (subjectProgress && typeof subjectProgress === "object" && !Array.isArray(subjectProgress)) return subjectProgress;
  if (subject === "TIU") {
    const oldProgress = readStored(STORAGE.tiuLearningProgress, {});
    const oldUserProgress = oldProgress && typeof oldProgress === "object" && !Array.isArray(oldProgress)
      ? oldProgress[email]
      : null;
    if (oldUserProgress && typeof oldUserProgress === "object" && !Array.isArray(oldUserProgress)) return oldUserProgress;
  }
  return {};
}

function canAccessLearningLevel(subject, levelId, progress = getLearningProgress(subject)) {
  const course = PRACTICE_SUBJECTS[subject];
  if (!course || !Number.isInteger(levelId) || levelId < 1 || levelId > course.levels.length) return false;
  for (let previousLevel = 1; previousLevel < levelId; previousLevel += 1) {
    if (!progress[previousLevel]) return false;
  }
  return true;
}

function renderHomeSummary() {
  const totals = getStudyTotals();
  $("home-tryout-count").textContent = String(totals.tryoutQuestions);
  $("home-practice-count").textContent = String(totals.practiceQuestions);
}

function renderAttendanceSummary(summary) {
  const weekdays = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];
  $("attendance-streak").textContent = String(summary.streak);
  $("attendance-status").textContent = summary.checkedInToday
    ? "Kamu sudah absen hari ini. Pertahankan streak-mu!"
    : "Absen hari ini untuk menjaga konsistensi belajarmu.";
  $("attendance-week").replaceChildren(...summary.week.map((day) => {
    const weekday = weekdays[new Date(`${day.date}T00:00:00.000Z`).getUTCDay()];
    const item = document.createElement("div");
    item.className = `attendance-day${day.checkedIn ? " is-complete" : ""}${day.isToday ? " is-today" : ""}`;
    item.setAttribute("role", "listitem");
    item.setAttribute("aria-label", `${weekday}${day.checkedIn ? ", sudah absen" : ", belum absen"}${day.isToday ? ", hari ini" : ""}`);
    const label = document.createElement("span");
    label.textContent = weekday;
    const mark = document.createElement("span");
    mark.className = "attendance-day-mark";
    mark.setAttribute("aria-hidden", "true");
    mark.textContent = day.checkedIn ? "✓" : "·";
    item.append(label, mark);
    return item;
  }));
  const button = $("attendance-checkin");
  button.disabled = summary.checkedInToday;
  button.textContent = summary.checkedInToday ? "Sudah absen hari ini ✓" : "Absen hari ini →";
}

async function renderDailyAttendance() {
  const requestId = ++attendanceRequestId;
  const email = currentUser();
  if (!email) return;
  const button = $("attendance-checkin");
  button.disabled = true;
  button.textContent = "Memuat absensi...";
  $("attendance-status").textContent = "Memuat absensi...";
  try {
    const response = await fetch("/api/attendance", { cache: "no-store" });
    const result = await readApiJson(response);
    if (!response.ok) throw new Error(result.error || "Absensi gagal dimuat.");
    if (requestId !== attendanceRequestId || email !== currentUser()) return;
    renderAttendanceSummary(result);
  } catch (error) {
    if (requestId !== attendanceRequestId || email !== currentUser()) return;
    console.error("Tidak dapat memuat absensi:", error);
    $("attendance-status").textContent = error.message || "Absensi gagal dimuat. Coba lagi.";
    button.disabled = false;
    button.textContent = "Coba lagi →";
  }
}

async function submitDailyAttendance() {
  const email = currentUser();
  const button = $("attendance-checkin");
  if (!email || button.disabled) return;
  const requestId = ++attendanceRequestId;
  button.disabled = true;
  button.textContent = "Menyimpan...";
  $("attendance-status").textContent = "Menyimpan absensi hari ini...";
  try {
    const response = await fetch("/api/attendance", { method: "POST" });
    const result = await readApiJson(response);
    if (!response.ok) throw new Error(result.error || "Absensi gagal disimpan.");
    if (requestId !== attendanceRequestId || email !== currentUser()) return;
    renderAttendanceSummary(result);
  } catch (error) {
    if (requestId !== attendanceRequestId || email !== currentUser()) return;
    console.error("Tidak dapat menyimpan absensi:", error);
    $("attendance-status").textContent = error.message || "Absensi gagal disimpan. Coba lagi.";
    button.disabled = false;
    button.textContent = "Coba lagi →";
  }
}

function formatXp(value) {
  return new Intl.NumberFormat("id-ID").format(value);
}

async function renderRankXp() {
  const requestId = ++rankXpRequestId;
  const email = currentUser();
  try {
    const response = await fetch("/api/rank", { cache: "no-store" });
    const result = await readApiJson(response);
    if (!response.ok) throw new Error(result.error || `Rank dan XP gagal dimuat (${response.status}).`);
    const rank = result.currentRank;
    const nextRank = result.nextRank;
    const rankNames = ["Rookie", "Explorer", "Scholar", "Achiever", "Elite", "Grandmaster", "Luminary"];
    if (!Number.isSafeInteger(result.totalXp) || result.totalXp < 0
      || !rank || !rankNames.includes(rank.name)
      || (nextRank && (!rankNames.includes(nextRank.name) || !Number.isSafeInteger(nextRank.minXp)))
      || !Number.isInteger(result.progressPercent) || result.progressPercent < 0 || result.progressPercent > 100
      || !Number.isSafeInteger(result.remainingXp) || result.remainingXp < 0
      || typeof result.isMaxRank !== "boolean" || !Array.isArray(result.history)) {
      throw new Error("Data rank dan XP dari server tidak valid.");
    }
    if (requestId !== rankXpRequestId || email !== currentUser()) return;

    const rankClass = rank.name.toLowerCase();
    const icons = {
      Rookie: "bi-award",
      Explorer: "bi-compass-fill",
      Scholar: "bi-book-half",
      Achiever: "bi-lightning-charge-fill",
      Elite: "bi-gem",
      Grandmaster: "bi-shield-fill-check",
      Luminary: "bi-stars"
    };
    $("rank-xp-card").className = `rank-xp-card rank-${rankClass}`;
    document.querySelectorAll(".rank-info-item").forEach((item) => {
      const isCurrentRank = item.dataset.rank === rank.name;
      item.classList.toggle("is-current", isCurrentRank);
      item.querySelector(".rank-info-current").classList.toggle("hidden", !isCurrentRank);
    });
    $("rank-xp-badge").innerHTML = `<i class="bi ${icons[rank.name]}" aria-hidden="true"></i>`;
    $("rank-xp-title").innerHTML = `Rank <strong>${escapeHtml(rank.name)}</strong>`;
    $("rank-xp-total").textContent = `Total XP: ${formatXp(result.totalXp)} XP`;
    $("rank-xp-next-label").textContent = result.isMaxRank
      ? "MAX RANK · Luminary"
      : `Progress menuju ${nextRank.name}`;
    $("rank-xp-progress-label").textContent = result.isMaxRank
      ? `${formatXp(result.totalXp)} XP`
      : `${formatXp(result.totalXp)} / ${formatXp(nextRank.minXp)} XP`;
    $("rank-xp-progress").setAttribute("aria-valuenow", String(result.progressPercent));
    $("rank-xp-progress-fill").style.width = `${result.progressPercent}%`;
    $("rank-xp-remaining").textContent = result.isMaxRank
      ? "Kamu sudah mencapai rank tertinggi."
      : `Sisa ${formatXp(result.remainingXp)} XP untuk naik rank.`;
    renderXpHistory(result.history);
  } catch (error) {
    if (requestId !== rankXpRequestId || email !== currentUser()) return;
    console.error("Tidak dapat memuat rank dan XP:", error);
    $("rank-xp-title").innerHTML = "Rank <strong>belum tersedia</strong>";
    $("rank-xp-total").textContent = error.message || "Rank dan XP tidak dapat dimuat.";
    $("rank-xp-next-label").textContent = "Progres rank belum tersedia";
    $("rank-xp-progress-label").textContent = "— XP";
    $("rank-xp-remaining").textContent = "Coba muat ulang halaman.";
    $("rank-xp-history").innerHTML = '<li class="empty-state">Riwayat XP belum dapat dimuat.</li>';
  }
}

function renderXpHistory(history) {
  const list = $("rank-xp-history");
  if (!history.length) {
    list.innerHTML = '<li class="empty-state">Belum ada XP. Selesaikan tryout untuk mendapatkan XP pertamamu.</li>';
    return;
  }
  list.innerHTML = history.map((item) => {
    if (!item || typeof item.test !== "string" || !Number.isSafeInteger(item.xpAwarded)
      || item.xpAwarded < 0 || typeof item.completedAt !== "string") {
      throw new Error("Data riwayat XP tidak valid.");
    }
    const completedAt = Date.parse(item.completedAt);
    const date = Number.isFinite(completedAt)
      ? new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", year: "numeric" }).format(new Date(completedAt))
      : "Tanggal tidak tersedia";
    const score = Number.isSafeInteger(item.score) && Number.isSafeInteger(item.maxScore)
      ? `${item.score}/${item.maxScore}`
      : "Nilai tidak tersedia";
    return `<li><span><strong>${escapeHtml(item.test === "CAT" ? "Simulasi CAT" : `Tryout ${item.test}`)}</strong><small>${escapeHtml(date)} · ${escapeHtml(score)}</small></span><b>+${formatXp(item.xpAwarded)} XP</b></li>`;
  }).join("");
}

function getStudyTotals(email = currentUser()) {
  const totals = { tryoutQuestions: 0, practiceQuestions: 0, bySubject: {} };
  Object.keys(PRACTICE_SUBJECTS).forEach((subject) => {
    totals.bySubject[subject] = { practice: 0, tryout: 0 };
  });
  const tryouts = readStored(STORAGE.history, []);
  if (Array.isArray(tryouts)) {
    tryouts.forEach((item) => {
      if (!item || item.email !== email || !Object.prototype.hasOwnProperty.call(totals.bySubject, item.test)) return;
      const count = Number.isSafeInteger(item.answeredCount) && item.answeredCount >= 0
        ? item.answeredCount
        : Number.isSafeInteger(item.questionCount) && item.questionCount >= 0 ? item.questionCount : 0;
      totals.tryoutQuestions += count;
      totals.bySubject[item.test].tryout += count;
    });
  }
  const practice = readStored(STORAGE.learningHistory, []);
  if (Array.isArray(practice)) {
    practice.forEach((item) => {
      if (!item || item.email !== email || !Object.prototype.hasOwnProperty.call(totals.bySubject, item.subject)) return;
      const count = Number.isSafeInteger(item.answeredCount) && item.answeredCount >= 0 ? item.answeredCount : 0;
      totals.practiceQuestions += count;
      totals.bySubject[item.subject].practice += count;
    });
  }
  const savedTotals = readStored(STORAGE.activityTotals, {});
  const userTotals = savedTotals && typeof savedTotals === "object" && !Array.isArray(savedTotals)
    ? savedTotals[email]
    : null;
  Object.keys(totals.bySubject).forEach((subject) => {
    ["practice", "tryout"].forEach((activity) => {
      const savedCount = userTotals && userTotals[subject] && userTotals[subject][activity];
      if (Number.isSafeInteger(savedCount) && savedCount >= 0) {
        totals.bySubject[subject][activity] = Math.max(totals.bySubject[subject][activity], savedCount);
      }
    });
  });
  totals.practiceQuestions = Object.values(totals.bySubject).reduce((sum, item) => sum + item.practice, 0);
  totals.tryoutQuestions = Object.values(totals.bySubject).reduce((sum, item) => sum + item.tryout, 0);
  return totals;
}

function recordActivityQuestions(activity, subject, answeredCount, email = currentUser()) {
  const totals = getStudyTotals(email);
  const saved = readStored(STORAGE.activityTotals, {});
  const allTotals = saved && typeof saved === "object" && !Array.isArray(saved) ? saved : {};
  const userTotals = Object.fromEntries(Object.entries(totals.bySubject).map(([name, counts]) => [name, { ...counts }]));
  userTotals[subject][activity] += answeredCount;
  allTotals[email] = userTotals;
  writeStored(STORAGE.activityTotals, allTotals);
}

function renderAnalysis() {
  const hasAnalysisAccess = currentValidity() === "forever";
  const expiredStarter = isStarterExpired();
  $("analysis-locked").classList.toggle("hidden", hasAnalysisAccess);
  $("analysis-content").classList.toggle("hidden", !hasAnalysisAccess);
  $("analysis-locked-title").textContent = expiredStarter
    ? "Masa akun Starter telah berakhir"
    : "Buka kunci Analisis Belajar";
  $("analysis-locked").querySelector(".section-kicker").textContent = expiredStarter
    ? "MASA STARTER BERAKHIR"
    : "FITUR PAKET VICTORY";
  $("analysis-locked").querySelector("p").textContent = expiredStarter
    ? "Upgrade akun untuk membuka fitur latihan, simulasi CAT, dan analisis."
    : "Analisis progres latihan tersedia dengan paket Victory.";
  $("analysis-unlock-button").innerHTML = expiredStarter
    ? 'Upgrade akun <span aria-hidden="true">→</span>'
    : 'Buka kunci <span aria-hidden="true">→</span>';
  if (!hasAnalysisAccess) return;

  const totals = getStudyTotals();
  $("analysis-practice-total").textContent = String(totals.practiceQuestions);
  $("analysis-tryout-total").textContent = String(totals.tryoutQuestions);
  const maxCount = Math.max(1, ...Object.values(totals.bySubject).flatMap((counts) => [counts.practice, counts.tryout]));
  $("analysis-chart").innerHTML = Object.entries(totals.bySubject).map(([subject, counts]) => `
    <article class="analysis-subject">
      <h3>${subject}</h3>
      <div class="analysis-bar-row"><span>Latihan</span><div class="analysis-bar-track"><span class="analysis-bar practice-bar" style="width:${Math.round((counts.practice / maxCount) * 100)}%"></span></div><strong>${counts.practice}</strong></div>
      <div class="analysis-bar-row"><span>Tryout</span><div class="analysis-bar-track"><span class="analysis-bar tryout-bar" style="width:${Math.round((counts.tryout / maxCount) * 100)}%"></span></div><strong>${counts.tryout}</strong></div>
    </article>
  `).join("");
  const tryouts = readStored(STORAGE.history, []);
  const practice = readStored(STORAGE.learningHistory, []);
  renderCategoryAnalysis(tryouts, practice);
  const recentItems = [
    ...(Array.isArray(tryouts) ? tryouts.filter((item) => item.email === currentUser()).map((item) => ({ ...item, activity: "Tryout", subject: item.test })) : []),
    ...(Array.isArray(practice) ? practice.filter((item) => item.email === currentUser()).map((item) => ({ ...item, activity: "Latihan", subject: item.subject })) : [])
  ].sort((first, second) => Date.parse(second.completedAt || "") - Date.parse(first.completedAt || "")).slice(0, 8);
  $("analysis-history").innerHTML = recentItems.length
    ? recentItems.map((item) => {
      const completedAt = Date.parse(item.completedAt || "");
      const date = item.date || (Number.isFinite(completedAt)
        ? new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", year: "numeric" }).format(new Date(completedAt))
        : "Tanggal tidak tersedia");
      const scoreLabel = Number.isFinite(item.score)
        ? item.subject === "CAT" ? `${item.score}/${getCatScoreMaximum(item.questionCount)}` : `${item.score}%`
        : "—";
      return `<div class="history-item"><span>${escapeHtml(item.activity)} · ${escapeHtml(item.subject)}${item.level ? ` · ${escapeHtml(item.level)}` : ""} · ${escapeHtml(date)}</span><strong>${scoreLabel}</strong></div>`;
    }).join("")
    : '<p class="empty-state">Selesaikan latihan atau tryout untuk mulai melihat progresmu.</p>';
}

function renderCategoryAnalysis(tryouts, practice) {
  const subjectStats = Object.fromEntries(
    Object.keys(PRACTICE_SUBJECTS).map((subject) => [subject, { topics: {}, answeredCount: 0, correctCount: 0 }])
  );
  const sessions = [
    ...(Array.isArray(tryouts) ? tryouts : []),
    ...(Array.isArray(practice) ? practice : [])
  ].filter((item) => item && item.email === currentUser())
    .sort((first, second) => {
      const firstDate = Date.parse(first.completedAt || "");
      const secondDate = Date.parse(second.completedAt || "");
      return (Number.isFinite(secondDate) ? secondDate : 0) - (Number.isFinite(firstDate) ? firstDate : 0);
    });

  sessions.forEach((session) => {
    const categoryStats = session.categoryStats;
    if (!categoryStats || typeof categoryStats !== "object" || Array.isArray(categoryStats)) return;
    Object.entries(categoryStats).forEach(([subject, topics]) => {
      if (!Object.prototype.hasOwnProperty.call(subjectStats, subject)
        || !topics || typeof topics !== "object" || Array.isArray(topics)) return;
      Object.entries(topics).forEach(([category, result]) => {
        if (typeof category !== "string" || !category.trim()
          || !result || typeof result !== "object" || Array.isArray(result)) return;
        const { questionCount, answeredCount, correctCount } = result;
        if (!Number.isSafeInteger(questionCount) || questionCount < 1
          || !Number.isSafeInteger(answeredCount) || answeredCount < 1 || answeredCount > questionCount
          || !Number.isSafeInteger(correctCount) || correctCount < 0 || correctCount > answeredCount) return;

        const subjectData = subjectStats[subject];
        const topic = subjectData.topics[category] || {
          answeredCount: 0,
          correctCount: 0,
          latestAccuracy: null,
          previousAccuracy: null
        };
        const sessionAccuracy = correctCount / answeredCount;
        if (topic.latestAccuracy === null) topic.latestAccuracy = sessionAccuracy;
        else if (topic.previousAccuracy === null) topic.previousAccuracy = sessionAccuracy;
        topic.answeredCount += answeredCount;
        topic.correctCount += correctCount;
        subjectData.answeredCount += answeredCount;
        subjectData.correctCount += correctCount;
        subjectData.topics[category] = topic;
      });
    });
  });

  const topics = Object.entries(subjectStats).flatMap(([subject, data]) =>
    Object.entries(data.topics).map(([category, result]) => ({
      subject,
      category,
      ...result,
      accuracy: result.answeredCount ? result.correctCount / result.answeredCount : 0
    }))
  );
  if (!topics.length) {
    $("analysis-category-insights").innerHTML =
      '<p class="empty-state">Rincian kategori akan muncul setelah kamu menyelesaikan tryout atau latihan berikutnya.</p>';
    return;
  }

  const recommendedTopics = topics.filter((topic) => topic.answeredCount >= 3);
  const weakest = [...(recommendedTopics.length ? recommendedTopics : topics)]
    .sort((first, second) => first.accuracy - second.accuracy || second.answeredCount - first.answeredCount)[0];
  const subjectCards = Object.entries(subjectStats).map(([subject, data]) => {
    const subjectTopics = Object.entries(data.topics)
      .map(([category, result]) => ({
        category,
        ...result,
        accuracy: result.answeredCount ? result.correctCount / result.answeredCount : 0
      }))
      .sort((first, second) => first.accuracy - second.accuracy || second.answeredCount - first.answeredCount);
    if (!subjectTopics.length) return "";
    const overallAccuracy = Math.round((data.correctCount / data.answeredCount) * 100);
    return `
      <section class="analysis-topic-subject" aria-label="Analisis topik ${subject}">
        <header><strong>${subject}</strong><span>Akurasi keseluruhan ${overallAccuracy}%</span></header>
        <div class="analysis-topic-list">${subjectTopics.map((topic) => {
          const accuracy = Math.round(topic.accuracy * 100);
          const trend = topic.previousAccuracy === null
            ? "Satu sesi tercatat"
            : `${topic.latestAccuracy > topic.previousAccuracy ? "Naik" : topic.latestAccuracy < topic.previousAccuracy ? "Turun" : "Tetap"} ${Math.abs(Math.round((topic.latestAccuracy - topic.previousAccuracy) * 100))} poin persentase`;
          const answerLabel = subject === "TKP" ? "jawaban bernilai penuh" : "jawaban benar";
          return `
            <article class="analysis-topic-item">
              <div class="analysis-topic-heading"><strong>${escapeHtml(topic.category)}</strong><strong>${accuracy}%</strong></div>
              <div class="analysis-topic-track" role="img" aria-label="Akurasi ${accuracy} persen"><span style="width:${accuracy}%"></span></div>
              <small>${topic.correctCount}/${topic.answeredCount} ${answerLabel} · ${escapeHtml(trend)}</small>
            </article>
          `;
        }).join("")}</div>
      </section>
    `;
  }).join("");

  const recommendationAccuracy = Math.round(weakest.accuracy * 100);
  $("analysis-category-insights").innerHTML = `
    <aside class="analysis-recommendation">
      <div><span class="section-kicker">REKOMENDASI LATIHAN</span><strong>${weakest.subject} · ${escapeHtml(weakest.category)}</strong><p>Akurasi ${recommendationAccuracy}% dari ${weakest.answeredCount} jawaban. Ulangi materi terkait untuk memperkuat topik ini.</p></div>
      <button class="button button-outline" type="button" data-analysis-practice="${weakest.subject}">Buka latihan ${weakest.subject} <span aria-hidden="true">→</span></button>
    </aside>
    <div class="analysis-topic-grid">${subjectCards}</div>
  `;
}

function getCatScoreMaximum(questionCount) {
  return questionCount === CAT_TOTAL_QUESTION_COUNT ? CAT_TOTAL_SCORE : 500;
}

async function renderHomeLeaderboardRanks() {
  const requestId = ++homeLeaderboardRequestId;
  const email = currentUser();
  if (!email) return;
  const catPosition = $("home-cat-rank-position");
  const catParticipants = $("home-cat-rank-participants");
  const catMessage = $("home-cat-rank-message");
  const xpPosition = $("home-xp-rank-position");
  const xpParticipants = $("home-xp-rank-participants");
  const xpMessage = $("home-xp-rank-message");
  const hasCatAccess = ["7-days", "forever"].includes(currentValidity());
  if (hasCatAccess) {
    catPosition.textContent = "Memuat...";
    catParticipants.textContent = "Memuat jumlah peserta...";
    catMessage.textContent = "Selesaikan simulasi CAT untuk masuk leaderboard.";
    $("home-cat-rank-action").textContent = "Simulasi CAT →";
  } else {
    catPosition.textContent = "Terkunci";
    catParticipants.textContent = "Fitur paket Tempur dan Victory";
    catMessage.textContent = "Upgrade akun untuk mengikuti Simulasi CAT.";
    $("home-cat-rank-action").textContent = "Lihat paket →";
  }
  xpPosition.textContent = "Memuat...";
  xpParticipants.textContent = "Memuat jumlah peserta...";
  xpMessage.textContent = "Selesaikan tryout untuk mengumpulkan XP dan masuk leaderboard Rank XP.";
  try {
    const response = await fetch("/api/leaderboard", { cache: "no-store" });
    const result = await readApiJson(response);
    if (!response.ok) throw new Error((result && result.error) || `Peringkat gagal dimuat (${response.status}).`);
    const rankings = [
      { data: result && result.leaderboard, position: catPosition, participants: catParticipants, message: catMessage, type: "cat" },
      { data: result && result.rankXpLeaderboard, position: xpPosition, participants: xpParticipants, message: xpMessage, type: "xp" }
    ];
    for (const ranking of rankings) {
      const { rank, participantCount } = ranking.data || {};
      if (!Number.isSafeInteger(participantCount) || participantCount < 0
        || (rank !== null && (!Number.isSafeInteger(rank) || rank < 1 || rank > participantCount))) {
        throw new Error("Data peringkat leaderboard dari server tidak valid.");
      }
    }
    if (requestId !== homeLeaderboardRequestId || email !== currentUser()) return;
    for (const { data, position, participants, message, type } of rankings) {
      if (type === "cat" && !hasCatAccess) continue;
      const { rank, participantCount } = data;
      position.textContent = rank === null ? "Belum masuk" : `#${rank}`;
      participants.textContent = `dari ${participantCount} peserta${type === "xp" ? " Rank XP" : ""}`;
      message.textContent = rank === 1
        ? type === "xp"
          ? "Kamu berada di peringkat 1 Rank XP. Selesaikan tryout lagi untuk menambah XP!"
          : "Kamu berada di peringkat 1. Ikuti simulasi CAT lagi untuk memperbarui skor!"
        : rank === null
          ? type === "xp"
            ? "Selesaikan tryout untuk mendapatkan XP dan masuk peringkat."
            : "Selesaikan simulasi CAT untuk mendapatkan peringkat."
          : type === "xp"
            ? "Selesaikan tryout lagi untuk menambah XP dan mengejar peringkat 1."
            : "Ikuti simulasi CAT lagi untuk memperbarui skor dan mengejar peringkat 1.";
    }
  } catch (error) {
    console.error("Tidak dapat memuat peringkat pengguna:", error);
    if (requestId !== homeLeaderboardRequestId || email !== currentUser()) return;
    for (const [position, participants, message] of [
      [catPosition, catParticipants, catMessage],
      [xpPosition, xpParticipants, xpMessage]
    ]) {
      position.textContent = "—";
      participants.textContent = "Peringkat belum tersedia";
      message.textContent = error.message || "Data peringkat belum dapat dimuat. Coba lagi nanti.";
    }
  }
}

function renderPracticeSubjects() {
  $("practice-subject-picker").innerHTML = Object.entries(PRACTICE_SUBJECTS).map(([subject, course]) => {
    const completed = Object.keys(getLearningProgress(subject)).length;
    return `
      <button class="practice-subject-card" type="button" data-practice-subject="${subject}">
        <span class="practice-subject-icon">${subject}</span>
        <span class="practice-subject-name">${escapeHtml(course.name)}</span>
        <span class="practice-subject-description">${escapeHtml(course.description)}</span>
        <span class="practice-subject-progress">${completed} dari ${course.levels.length} level selesai <span aria-hidden="true">→</span></span>
      </button>
    `;
  }).join("");
}

function configurePracticeLearningAccess() {
  const starterAccount = currentValidity() === "1-day";
  const content = $("practice-learning-content");
  content.inert = starterAccount;
  content.setAttribute("aria-hidden", String(starterAccount));
  $("practice-learning-gate").classList.toggle("is-locked", starterAccount);
  $("starter-learning-overlay").classList.toggle("hidden", !starterAccount);
  $("practice-view").classList.toggle("starter-tryout-first", starterAccount);
}

function showPractice() {
  if (!currentUser()) {
    showLogin();
    return;
  }
  const expiredStarter = isStarterExpired();
  $("practice-expired-gate").classList.toggle("hidden", !expiredStarter);
  $("practice-learning-gate").classList.toggle("hidden", expiredStarter);
  $("practice-tryout-grid").classList.toggle("hidden", expiredStarter);
  if (expiredStarter) {
    showScreen("practice-view");
    return;
  }
  configurePracticeLearningAccess();
  selectedPracticeSubject = null;
  $("practice-level-view").classList.add("hidden");
  $("practice-subject-picker").classList.remove("hidden");
  renderPracticeSubjects();
  showScreen("practice-view");
}

function showAnalysis() {
  if (!currentUser()) {
    showLogin();
    return;
  }
  renderAnalysis();
  showScreen("analysis-view");
}

function showProfile() {
  if (!currentUser()) {
    showLogin();
    return;
  }
  $("profile-edit-name").value = currentUserName();
  $("profile-name-message").textContent = "";
  $("profile-name-message").classList.remove("success");
  $("profile-photo-message").textContent = "";
  $("profile-photo-message").classList.remove("success");
  renderProfilePhoto();
  syncHeader();
  showScreen("profile-view");
}

async function updateProfileName(event) {
  event.preventDefault();
  const name = $("profile-edit-name").value.trim();
  const message = $("profile-name-message");
  const button = $("profile-save-button");
  message.classList.remove("success");
  message.textContent = "";
  if (!name || name.length > 80) {
    message.textContent = "Nama wajib diisi dan maksimal 80 karakter.";
    return;
  }
  button.disabled = true;
  message.textContent = "Menyimpan perubahan...";
  try {
    const response = await fetch("/api/profile", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name })
    });
    const result = await readApiJson(response);
    if (!response.ok || !result.user || result.user.name !== name) {
      throw new Error(result.error || "Nama profil gagal diperbarui.");
    }
    localStorage.setItem(STORAGE.currentName, result.user.name);
    syncHeader();
    renderProfilePhoto();
    $("welcome-title").textContent = `Siap latihan hari ini, ${currentUserName().split(" ")[0]}?`;
    message.textContent = "Nama profil berhasil diperbarui.";
    message.classList.add("success");
  } catch (error) {
    console.error("Tidak dapat memperbarui nama profil:", error);
    message.textContent = error.message || "Nama profil gagal diperbarui. Coba lagi.";
  } finally {
    button.disabled = false;
  }
}

async function loadPracticeData(subject) {
  if (practiceDataCache[subject]) return practiceDataCache[subject];
  const path = subject === "TIU" ? "./tiu-learning.json" : `./${TEST_BANKS[subject]}`;
  const response = await fetch(path);
  if (!response.ok) throw new Error(`Materi ${subject} tidak dapat dimuat (${response.status}).`);
  const data = await response.json();
  if (subject === "TIU" ? !data || !Array.isArray(data.levels) : !Array.isArray(data)) {
    throw new Error(`Bank soal ${subject} tidak memiliki format yang valid.`);
  }
  practiceDataCache[subject] = data;
  return data;
}

function getPracticeQuestions(subject, level, data) {
  if (subject === "TIU") return level.questions;
  return level.sections.flatMap((section) => {
    const matching = data.filter((question) => question.category === section.category);
    const start = section.start || 0;
    return section.count === undefined ? matching.slice(start) : matching.slice(start, start + section.count);
  });
}

async function openPracticeSubject(subject) {
  if (currentValidity() === "1-day") return;
  if (!Object.prototype.hasOwnProperty.call(PRACTICE_SUBJECTS, subject)) return;
  selectedPracticeSubject = subject;
  try {
    const data = await loadPracticeData(subject);
    const course = PRACTICE_SUBJECTS[subject];
    $("practice-subject-picker").classList.add("hidden");
    $("practice-level-view").classList.remove("hidden");
    $("practice-subject-title").textContent = `Belajar ${subject}`;
    $("practice-subject-description").textContent = course.description;
    await renderPracticeLevels(subject, data);
  } catch (error) {
    console.error(`Tidak dapat memuat materi ${subject}:`, error);
    showToast(error.message || `Materi ${subject} gagal dimuat.`);
  }
}

async function renderPracticeLevels(subject, loadedData) {
  const course = PRACTICE_SUBJECTS[subject];
  const data = loadedData || await loadPracticeData(subject);
  const progress = getLearningProgress(subject);
  $("practice-levels").innerHTML = course.groups.map((group) => `
    <section class="victory-tiu-group" aria-label="${escapeHtml(group.title)}">
      <h3>${escapeHtml(group.title)}</h3>
      <div class="victory-tiu-group-list">${group.levels.map((levelInfo) => {
        const level = subject === "TIU" ? data.levels.find((item) => item.id === levelInfo.id) : levelInfo;
        if (!level) return "";
        const questions = getPracticeQuestions(subject, level, data);
        const completed = Boolean(progress[level.id]);
        const locked = !canAccessLearningLevel(subject, level.id, progress);
        const requiredLevel = locked
          ? Array.from({ length: level.id - 1 }, (_, index) => index + 1).find((id) => !progress[id])
          : null;
        const status = locked
          ? `Terkunci · selesaikan Level ${requiredLevel} terlebih dahulu · ${questions.length} soal`
          : completed ? `Selesai · ${progress[level.id].score}% · bisa diulang` : `Materi + ${questions.length} soal`;
        return `
          <article class="victory-tiu-level ${locked ? "locked" : ""}">
            <span class="victory-tiu-level-number">${String(level.id).padStart(2, "0")}</span>
            <div class="victory-tiu-level-copy"><strong>${escapeHtml(level.title)}</strong><span>${escapeHtml(level.topic)}</span><small>${status}</small></div>
            <button class="button ${locked ? "button-outline" : "button-primary"}" type="button" data-learning-level="${level.id}" ${locked ? "disabled" : ""}>${locked ? "Terkunci" : completed ? "Ulangi" : "Mulai"} <span aria-hidden="true">→</span></button>
          </article>
        `;
      }).join("")}</div>
    </section>
  `).join("");
}

function returnToPracticeLevels() {
  if (!currentUser()) {
    showLanding();
    return;
  }
  if (currentValidity() === "1-day") {
    showPractice();
    return;
  }
  if (!selectedPracticeSubject) {
    showPractice();
    return;
  }
  $("practice-subject-picker").classList.add("hidden");
  $("practice-level-view").classList.remove("hidden");
  renderPracticeLevels(selectedPracticeSubject).catch((error) => {
    console.error("Tidak dapat memperbarui daftar level:", error);
    showToast(error.message || "Daftar level gagal dimuat.");
  });
  showScreen("practice-view");
}

async function openLearningLevel(subject, levelId) {
  if (currentValidity() === "1-day") return;
  const course = PRACTICE_SUBJECTS[subject];
  const progress = getLearningProgress(subject);
  if (!course || !canAccessLearningLevel(subject, levelId, progress)) {
    showToast("Selesaikan level sebelumnya untuk membuka materi ini.");
    return;
  }

  try {
    const data = await loadPracticeData(subject);
    const level = subject === "TIU"
      ? data.levels.find((item) => item.id === levelId)
      : course.levels.find((item) => item.id === levelId);
    const questions = level && getPracticeQuestions(subject, level, data);
    if (!level || !Array.isArray(questions) || !questions.length
      || (subject === "TIU" && questions.length !== 10)) {
      throw new Error(`Materi Level ${levelId} ${subject} tidak lengkap. Silakan coba lagi nanti.`);
    }
    const questionsWithIds = questions.map((question, index) => ({
      ...question,
      id: typeof question.id === "string" && question.id
        ? question.id
        : `level-${levelId}-question-${index + 1}`
    }));
    activeLearningLevel = { ...level, questions: questionsWithIds, subject };
    activeLearningQuestions = questionsWithIds;
    learningStage = "lesson";
    $("tiu-learning-heading").textContent = `KELAS ${subject} · ${course.name.toUpperCase()}`;
    renderLearning();
    showScreen("tiu-learning-view");
  } catch (error) {
    console.error(`Tidak dapat membuka materi ${subject}:`, error);
    showToast(error.message || `Materi ${subject} gagal dimuat.`);
  }
}

function renderLearning() {
  const content = $("tiu-learning-content");
  const questionCount = activeLearningQuestions.length;
  if (learningStage === "lesson") {
    content.innerHTML = `
      <article class="tiu-lesson-card">
        <span class="section-kicker">${escapeHtml(activeLearningLevel.subject)} · ${escapeHtml(activeLearningLevel.topic)}</span>
        <h1>${escapeHtml(activeLearningLevel.title)}</h1>
        <p class="muted">${escapeHtml(activeLearningLevel.description || `Pelajari materi ${activeLearningLevel.topic} sebelum mengerjakan latihan.`)}</p>
        <h2>Materi sebelum latihan</h2>
        <ol class="tiu-material-list">${activeLearningLevel.material.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ol>
        <div class="tiu-lesson-footer"><span>${questionCount} soal · Tanpa batas waktu</span><button class="button button-primary" type="button" data-tiu-action="start">Mulai latihan <span aria-hidden="true">→</span></button></div>
      </article>
    `;
    return;
  }
  if (learningStage === "quiz") {
    const question = activeLearningQuestions[activeLearningQuestion];
    const bookmarkSource = `MATERI:${activeLearningLevel.subject}`;
    const bookmarked = isQuestionBookmarked(question, bookmarkSource);
    content.innerHTML = `
      <div class="tiu-practice-heading"><div><span class="section-kicker">${escapeHtml(activeLearningLevel.subject)} · ${escapeHtml(activeLearningLevel.title)}</span><h1>Latihan ${escapeHtml(activeLearningLevel.title)}</h1></div><span class="pill">Tanpa batas waktu</span></div>
      <div class="progress-track"><div class="progress-fill" style="width:${((activeLearningQuestion + 1) / questionCount) * 100}%"></div></div>
      <article class="tiu-question-card">
        <div class="question-category">${escapeHtml(question.category)}</div>
        <span class="tiu-question-count">SOAL ${String(activeLearningQuestion + 1).padStart(2, "0")} / ${questionCount}</span>
        <h2>${escapeHtml(question.question)}</h2>
        <button class="question-bookmark-button ${bookmarked ? "is-bookmarked" : ""}" type="button" data-learning-bookmark aria-pressed="${bookmarked}" aria-label="${bookmarked ? "Hapus penanda soal" : "Tandai soal untuk nanti"}">${bookmarked ? '<i class="bi bi-bookmark-star-fill" aria-hidden="true"></i> Tersimpan' : '<i class="bi bi-bookmark-plus" aria-hidden="true"></i> Tandai soal'}</button>
        <div class="answer-list">${question.options.map((option, index) => `
          <button class="answer-option ${activeLearningAnswers[activeLearningQuestion] === index ? "selected" : ""}" type="button" data-tiu-answer="${index}">
            <span class="answer-letter">${LETTERS[index] || index + 1}</span><span>${escapeHtml(option)}</span>
          </button>
        `).join("")}</div>
        <div class="tiu-question-navigation">
          <button class="button button-outline" type="button" data-tiu-action="previous" ${activeLearningQuestion === 0 ? "disabled" : ""}>← Sebelumnya</button>
          <span>${activeLearningAnswers.filter((answer) => answer !== null).length} / ${questionCount} terjawab</span>
          ${activeLearningQuestion === questionCount - 1
            ? '<button class="button button-primary" type="button" data-tiu-action="finish">Lihat hasil <span aria-hidden="true">✓</span></button>'
            : '<button class="button button-primary" type="button" data-tiu-action="next">Berikutnya <span aria-hidden="true">→</span></button>'}
        </div>
        <div class="tiu-question-grid">${activeLearningQuestions.map((_, index) => `
          <button class="question-number ${activeLearningAnswers[index] !== null ? "answered" : ""} ${index === activeLearningQuestion ? "current" : ""}" type="button" data-tiu-question="${index}" aria-label="Soal ${index + 1}">${String(index + 1).padStart(2, "0")}</button>
        `).join("")}</div>
      </article>
    `;
    return;
  }

  const correct = activeLearningAnswers.reduce((total, answer, index) => total + (answer === activeLearningQuestions[index].answer ? 1 : 0), 0);
  const score = Math.round((correct / questionCount) * 100);
  const nextLevel = activeLearningLevel.id < PRACTICE_SUBJECTS[activeLearningLevel.subject].levels.length ? activeLearningLevel.id + 1 : null;
  content.innerHTML = `
    <section class="tiu-result-hero">
      <span class="section-kicker">LEVEL SELESAI</span>
      <h1>${score === 100 ? "Sempurna, hebat!" : "Latihan selesai!"}</h1>
      <p class="muted">${escapeHtml(activeLearningLevel.subject)} · ${escapeHtml(activeLearningLevel.title)} · ${correct} dari ${questionCount} jawaban benar</p>
      <div class="tiu-result-score">${score}<small>/ 100</small></div>
      <p class="tiu-result-unlock">${nextLevel ? "Kunci jawaban dan pembahasan sudah tersedia. Level berikutnya sekarang terbuka." : "Kunci jawaban dan pembahasan sudah tersedia. Kamu telah menyelesaikan seluruh level materi ini."}</p>
      ${nextLevel
        ? `<button class="button button-primary" type="button" data-tiu-action="next-level">Lanjut ke Level ${nextLevel} <span aria-hidden="true">→</span></button>`
        : '<button class="button button-primary" type="button" data-tiu-action="dashboard">Kembali ke materi <span aria-hidden="true">→</span></button>'}
    </section>
    <section class="tiu-corrections">
      <div class="section-heading compact"><div><span class="section-kicker">KUNCI & PEMBAHASAN</span><h2>Koreksi jawabanmu</h2></div><span class="pill">${questionCount - correct} perlu dipelajari</span></div>
      <div class="review-list">${activeLearningQuestions.map((question, index) => {
        const isCorrect = activeLearningAnswers[index] === question.answer;
        const bookmarkSource = `MATERI:${activeLearningLevel.subject}`;
        const bookmarked = isQuestionBookmarked(question, bookmarkSource);
        const yourAnswer = activeLearningAnswers[index] === null ? "Belum dijawab" : `${LETTERS[activeLearningAnswers[index]] || activeLearningAnswers[index] + 1}. ${question.options[activeLearningAnswers[index]]}`;
        const keyAnswer = `${LETTERS[question.answer] || question.answer + 1}. ${question.options[question.answer]}`;
        return `
          <article class="review-card ${isCorrect ? "correct" : "incorrect"}">
            <div class="review-heading"><strong>SOAL ${String(index + 1).padStart(2, "0")} · ${escapeHtml(question.category)}</strong><span class="review-status">${isCorrect ? "✓ Benar" : "✕ Perlu dipelajari"}</span></div>
            <p class="review-question">${escapeHtml(question.question)}</p>
            <div class="review-answer"><span>Jawabanmu: <strong>${escapeHtml(yourAnswer)}</strong></span><span>Kunci jawaban: <strong>${escapeHtml(keyAnswer)}</strong></span></div>
            ${!isCorrect ? `<div class="review-explanation"><strong>Pembahasan:</strong> ${escapeHtml(question.explanation)}</div>` : ""}
            <button class="question-bookmark-button review-bookmark-button ${bookmarked ? "is-bookmarked" : ""}" type="button" data-learning-review-bookmark="${index}" aria-pressed="${bookmarked}" aria-label="${bookmarked ? "Hapus penanda soal" : "Tandai soal untuk nanti"}">${bookmarked ? '<i class="bi bi-bookmark-star-fill" aria-hidden="true"></i> Tersimpan' : '<i class="bi bi-bookmark-plus" aria-hidden="true"></i> Tandai soal'}</button>
          </article>
        `;
      }).join("")}</div>
    </section>
  `;
}

function startTiuLearningPractice() {
  activeLearningQuestions = [...activeLearningLevel.questions];
  activeLearningAnswers = Array(activeLearningQuestions.length).fill(null);
  activeLearningQuestion = 0;
  learningStage = "quiz";
  renderLearning();
}

function buildCategoryStats(questions, selectedAnswers, defaultSubject) {
  return questions.reduce((stats, question, index) => {
    const subject = question.test || defaultSubject;
    if (!Object.prototype.hasOwnProperty.call(PRACTICE_SUBJECTS, subject)
      || typeof question.category !== "string" || !question.category.trim()) return stats;
    const category = question.category.trim();
    const subjectStats = stats[subject] || (stats[subject] = {});
    const categoryStats = subjectStats[category] || (subjectStats[category] = {
      questionCount: 0,
      answeredCount: 0,
      correctCount: 0
    });
    const answer = selectedAnswers[index];
    categoryStats.questionCount += 1;
    if (answer !== null) {
      categoryStats.answeredCount += 1;
      if (answer === question.answer) categoryStats.correctCount += 1;
    }
    return stats;
  }, {});
}

function finishTiuLearningPractice() {
  const correct = activeLearningAnswers.reduce((total, answer, index) => total + (answer === activeLearningQuestions[index].answer ? 1 : 0), 0);
  const score = Math.round((correct / activeLearningQuestions.length) * 100);
  const completedAt = new Date().toISOString();
  const answeredCount = activeLearningAnswers.filter((answer) => answer !== null).length;
  recordActivityQuestions("practice", activeLearningLevel.subject, answeredCount);
  const users = readStored(STORAGE.learningProgress, {});
  const allProgress = users && typeof users === "object" && !Array.isArray(users) ? users : {};
  const userProgress = allProgress[currentUser()] && typeof allProgress[currentUser()] === "object"
    ? allProgress[currentUser()]
    : {};
  userProgress[activeLearningLevel.subject] = {
    ...getLearningProgress(activeLearningLevel.subject),
    [activeLearningLevel.id]: { score, completedAt }
  };
  allProgress[currentUser()] = userProgress;
  writeStored(STORAGE.learningProgress, allProgress);
  const history = readStored(STORAGE.learningHistory, []);
  const learningHistory = Array.isArray(history) ? history : [];
  learningHistory.unshift({
    email: currentUser(),
    subject: activeLearningLevel.subject,
    level: activeLearningLevel.title,
    score,
    correct,
    questionCount: activeLearningQuestions.length,
    answeredCount,
    categoryStats: buildCategoryStats(activeLearningQuestions, activeLearningAnswers, activeLearningLevel.subject),
    completedAt
  });
  writeStored(STORAGE.learningHistory, learningHistory.slice(0, 200));
  learningStage = "result";
  renderLearning();
  renderPracticeLevels(activeLearningLevel.subject).catch((error) => {
    console.error("Tidak dapat memperbarui progres level:", error);
  });
  renderHomeSummary();
}

function handleTiuLearningAction(event) {
  const bookmarkButton = event.target.closest("[data-learning-bookmark]");
  if (bookmarkButton) {
    const question = activeLearningQuestions[activeLearningQuestion];
    if (question) {
      toggleQuestionBookmark(question, `MATERI:${activeLearningLevel.subject}`, bookmarkButton);
    }
    return;
  }
  const reviewBookmarkButton = event.target.closest("[data-learning-review-bookmark]");
  if (reviewBookmarkButton) {
    const question = activeLearningQuestions[Number(reviewBookmarkButton.dataset.learningReviewBookmark)];
    if (question) {
      toggleQuestionBookmark(question, `MATERI:${activeLearningLevel.subject}`, reviewBookmarkButton);
    }
    return;
  }
  const answerButton = event.target.closest("[data-tiu-answer]");
  if (answerButton) {
    activeLearningAnswers[activeLearningQuestion] = Number(answerButton.dataset.tiuAnswer);
    renderLearning();
    return;
  }
  const questionButton = event.target.closest("[data-tiu-question]");
  if (questionButton) {
    activeLearningQuestion = Number(questionButton.dataset.tiuQuestion);
    renderLearning();
    return;
  }
  const actionButton = event.target.closest("[data-tiu-action]");
  if (!actionButton) return;
  const action = actionButton.dataset.tiuAction;
  if (action === "start") startTiuLearningPractice();
  if (action === "previous" && activeLearningQuestion > 0) {
    activeLearningQuestion -= 1;
    renderLearning();
  }
  if (action === "next" && activeLearningQuestion < activeLearningQuestions.length - 1) {
    activeLearningQuestion += 1;
    renderLearning();
  }
  if (action === "finish") {
    const unanswered = activeLearningAnswers.filter((answer) => answer === null).length;
    if (unanswered && !window.confirm(`Masih ada ${unanswered} soal belum dijawab. Selesaikan latihan sekarang?`)) return;
    finishTiuLearningPractice();
  }
  if (action === "next-level") openLearningLevel(activeLearningLevel.subject, activeLearningLevel.id + 1);
  if (action === "dashboard") returnToPracticeLevels();
}

function showLanding(force = false) {
  if (currentUser() && !force) {
    showDashboard();
    return;
  }
  syncHeader();
  showScreen("landing-view");
  maybeShowStarterWelcome();
  renderReviews();
  renderLeaderboard();
  clearInterval(reviewRefreshId);
  reviewRefreshId = setInterval(() => {
    renderReviews();
    renderLeaderboard();
  }, 15000);
}

function showLogin() {
  syncHeader();
  showScreen("auth-view");
  window.turnstileCaptcha.render($("auth-form"));
  $("auth-email").focus();
}

function maybeShowStarterWelcome() {
  if (currentUser() || localStorage.getItem(STORAGE.starterWelcomeDismissed) === "true") return;
  const dialog = $("starter-welcome-dialog");
  if (!dialog.open) dialog.showModal();
}

function dismissStarterWelcome() {
  localStorage.setItem(STORAGE.starterWelcomeDismissed, "true");
  const dialog = $("starter-welcome-dialog");
  if (dialog.open) dialog.close();
}

function showPricingFromStarterWelcome() {
  dismissStarterWelcome();
  returnToPricing();
}

function showLoginFromStarterWelcome() {
  dismissStarterWelcome();
  showLogin();
}

function setStarterAuthMode(mode) {
  const isRegister = mode === "register";
  $("starter-register-form").classList.toggle("hidden", !isRegister);
  $("starter-login-form").classList.toggle("hidden", isRegister);
  $("starter-register-tab").classList.toggle("active", isRegister);
  $("starter-register-tab").setAttribute("aria-pressed", String(isRegister));
  $("starter-login-tab").classList.toggle("active", !isRegister);
  $("starter-login-tab").setAttribute("aria-pressed", String(!isRegister));
  $("starter-auth-title").textContent = isRegister ? "Buat akun Starter" : "Masuk ke Starter";
  $("starter-auth-description").textContent = isRegister
    ? "Akses latihan selama 1 hari dengan 10 soal per sesi."
    : "Masuk dengan akun Starter. Akun yang sudah berakhir tetap bisa login untuk upgrade.";
  window.turnstileCaptcha.render(isRegister ? $("starter-register-form") : $("starter-login-form"));
  if (isRegister) $("starter-register-name").focus();
  else $("starter-login-email").focus();
}

function showStarterAuth(mode) {
  if (currentUser()) {
    showDashboard();
    return;
  }
  showScreen("starter-auth-view");
  setStarterAuthMode(mode);
}

function returnToPricing() {
  if (currentUser()) {
    showDashboard();
    return;
  }
  showLanding();
  $("pricing-section").scrollIntoView({ behavior: "smooth", block: "start" });
}

function startUserSession(user) {
  localStorage.setItem(STORAGE.currentUser, user.email);
  localStorage.setItem(STORAGE.currentName, user.name);
  localStorage.setItem(STORAGE.currentValidity, user.validity);
  if (Number.isSafeInteger(user.expiresAt)) {
    localStorage.setItem(STORAGE.currentExpiresAt, String(user.expiresAt));
  } else {
    localStorage.removeItem(STORAGE.currentExpiresAt);
  }
  if (user.profilePhotoId) localStorage.setItem(STORAGE.profilePhotoId, user.profilePhotoId);
  else localStorage.removeItem(STORAGE.profilePhotoId);
  scheduleAccountExpiry(user.expiresAt, user.validity);
  syncHeader();
  showDashboard();
}

async function handleStarterRegister(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const message = $("starter-register-message");
  const name = $("starter-register-name").value.trim();
  const email = $("starter-register-email").value.trim().toLowerCase();
  const password = $("starter-register-password").value;
  const passwordConfirm = $("starter-register-password-confirm").value;
  message.classList.remove("success");
  message.textContent = "";
  if (password !== passwordConfirm) {
    message.textContent = "Kata sandi dan ulangannya belum sama.";
    return;
  }
  const captchaToken = window.turnstileCaptcha.token(form);
  if (!captchaToken) {
    message.textContent = "Centang verifikasi CAPTCHA sebelum mendaftar.";
    return;
  }

  const submitButton = form.querySelector('button[type="submit"]');
  submitButton.disabled = true;
  try {
    const response = await fetch("/api/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "starter-register", name, email, password, captchaToken })
    });
    const result = await readApiJson(response);
    if (!response.ok) {
      throw new Error(result.error || "Pendaftaran Starter tidak berhasil.");
    }
    if (!result.user || result.user.role !== "user" || result.user.validity !== "1-day") {
      throw new Error("Server tidak mengembalikan status pendaftaran yang valid.");
    }
    form.reset();
    startUserSession(result.user);
  } catch (error) {
    message.textContent = error.message || "Pendaftaran tidak dapat diproses saat ini.";
  } finally {
    window.turnstileCaptcha.reset(form);
    submitButton.disabled = false;
  }
}

async function handleStarterLogin(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const message = $("starter-login-message");
  message.classList.remove("success");
  message.textContent = "";
  const captchaToken = window.turnstileCaptcha.token(form);
  if (!captchaToken) {
    message.textContent = "Centang verifikasi CAPTCHA sebelum masuk.";
    return;
  }
  const email = $("starter-login-email").value.trim().toLowerCase();
  const password = $("starter-login-password").value;
  const submitButton = form.querySelector('button[type="submit"]');
  submitButton.disabled = true;
  try {
    const response = await fetch("/api/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "starter-login", email, password, captchaToken })
    });
    const result = await readApiJson(response);
    if (!response.ok || !result.user || result.user.role !== "user" || result.user.validity !== "1-day") {
      throw new Error(result.error || "Email atau kata sandi akun Starter tidak sesuai.");
    }
    form.reset();
    startUserSession(result.user);
  } catch (error) {
    message.textContent = error.message || "Login Starter tidak dapat diproses saat ini.";
  } finally {
    window.turnstileCaptcha.reset(form);
    submitButton.disabled = false;
  }
}

function showReviews() {
  if (!currentUser()) {
    showLogin();
    return;
  }
  showScreen("reviews-view");
  $("reviews-list").innerHTML = '<p class="empty-state">Memuat ulasan...</p>';
  renderReviews();
  clearInterval(reviewRefreshId);
  reviewRefreshId = setInterval(renderReviews, 15000);
}

function renderHistory() {
  const history = readStored(STORAGE.history, []).filter((item) => item.email === currentUser()).slice(0, 4);
  const list = $("history-list");
  if (!history.length) {
    list.innerHTML = '<p class="empty-state">Belum ada sesi latihan. Setiap langkah kecil tetap berarti.</p>';
    return;
  }
  list.innerHTML = history.map((item) => {
    const resultSummary = item.test === "CAT"
      ? `${item.answeredCount || 0}/${item.questionCount || 100} terjawab`
      : `${item.correct}/${item.questionCount || 10} benar`;
    const scoreLabel = item.test === "CAT" ? `${item.score}/${getCatScoreMaximum(item.questionCount)}` : item.score;
    return `<div class="history-item"><span>${escapeHtml(item.test || "TIU")} · ${escapeHtml(item.date)} · ${resultSummary}</span><strong>${scoreLabel}</strong></div>`;
  }).join("");
}

function renderCatHistory() {
  const card = $("cat-history-card");
  const hasCatAccess = ["7-days", "forever"].includes(currentValidity());
  card.classList.toggle("hidden", !hasCatAccess);
  if (!hasCatAccess) return;

  const history = readStored(STORAGE.history, []);
  const catRuns = (Array.isArray(history) ? history : [])
    .filter((item) => item && item.email === currentUser() && item.test === "CAT"
      && Number.isSafeInteger(item.score) && item.score >= 0
      && item.score <= getCatScoreMaximum(item.questionCount))
    .map((item) => ({ ...item, maximum: getCatScoreMaximum(item.questionCount) }));
  if (!catRuns.length) {
    $("cat-history-summary").innerHTML = '<p class="empty-state">Belum ada simulasi CAT. Selesaikan simulasi untuk mulai melihat perkembangan skor.</p>';
    $("cat-history-chart").innerHTML = "";
    $("cat-history-breakdown").innerHTML = "";
    return;
  }

  const latest = catRuns[0];
  const comparableRuns = catRuns.filter((item) => item.maximum === latest.maximum);
  const previous = comparableRuns[1];
  const best = comparableRuns.reduce((highest, item) => item.score > highest.score ? item : highest, comparableRuns[0]);
  const delta = previous ? latest.score - previous.score : null;
  const formatScoreChange = (change) => change === null
    ? "Belum ada pembanding"
    : change > 0 ? `Naik ${change} poin` : change < 0 ? `Turun ${Math.abs(change)} poin` : "Tetap";
  const summaryItems = [
    { label: "Skor terbaru", value: `${latest.score}/${latest.maximum}`, note: latest.date || "Simulasi terakhir" },
    { label: "Skor terbaik", value: `${best.score}/${best.maximum}`, note: best.date || "Format yang sama" },
    { label: "Perubahan", value: formatScoreChange(delta), note: previous ? "Dibandingkan simulasi sebelumnya" : "Selesaikan simulasi berikutnya untuk membandingkan" }
  ];
  $("cat-history-summary").innerHTML = summaryItems.map((item) => `
    <article class="cat-history-stat"><span>${item.label}</span><strong>${item.value}</strong><small>${escapeHtml(item.note)}</small></article>
  `).join("");

  const chartRuns = comparableRuns.slice(0, 6).reverse();
  $("cat-history-chart").innerHTML = `
    <ol class="cat-history-chart-list">
      ${chartRuns.map((item) => {
        const date = item.date || "Tanggal tidak tersedia";
        const height = Math.max(2, Math.round((item.score / item.maximum) * 100));
        return `<li aria-label="${escapeHtml(date)}: ${item.score} dari ${item.maximum} poin"><strong>${item.score}</strong><div class="cat-history-bar-track"><span style="height:${height}%"></span></div><small>${escapeHtml(date)}</small></li>`;
      }).join("")}
    </ol>
    <p class="muted cat-history-note">Menampilkan hingga enam simulasi terakhir dengan skor maksimal yang sama.</p>
  `;

  const validScores = (item) => item && item.scores && CAT_TESTS.every((test) =>
    Number.isSafeInteger(item.scores[test]) && item.scores[test] >= 0 && item.scores[test] <= CAT_SCORE_MAXIMUMS[test]);
  if (!validScores(latest)) {
    $("cat-history-breakdown").innerHTML = '<p class="empty-state">Rincian subtes belum tersedia untuk simulasi ini.</p>';
    return;
  }
  $("cat-history-breakdown").innerHTML = `
    <div class="cat-history-breakdown-grid">
      ${CAT_TESTS.map((test) => {
        const subtestDelta = validScores(previous) ? latest.scores[test] - previous.scores[test] : null;
        return `
          <article class="cat-history-subtest">
            <span>${test}</span>
            <strong>${latest.scores[test]} <small>/ ${CAT_SCORE_MAXIMUMS[test]}</small></strong>
            <small>${escapeHtml(formatScoreChange(subtestDelta))}${previous ? " · dibanding simulasi sebelumnya" : ""}</small>
          </article>
        `;
      }).join("")}
    </div>
  `;
}

async function renderScoreProgress() {
  const list = $("score-progress-list");
  const requestId = ++scoreProgressRequestId;
  const isStarter = currentValidity() === "1-day";
  const progressLocked = isStarter && !hasCompletedAllTestTypes();
  list.classList.toggle("hidden", progressLocked);
  $("score-progress-gate").classList.toggle("hidden", !progressLocked);
  $("score-progress-upgrade").classList.toggle("hidden", !isStarter);
  if (progressLocked) {
    $("certificate-status").textContent = "Sertifikat tersedia untuk akun Victory setelah seluruh target TIU, TKP, dan TWK tercapai.";
    $("certificate-status").classList.remove("success");
    $("print-certificate-button").disabled = true;
    return;
  }
  list.innerHTML = '<p class="empty-state">Memuat progres skor...</p>';
  $("certificate-status").textContent = "Memeriksa kelayakan sertifikat...";
  $("certificate-status").classList.remove("success");
  $("print-certificate-button").disabled = true;
  try {
    const response = await fetch("/api/leaderboard", { cache: "no-store" });
    const result = await readApiJson(response);
    if (!response.ok) throw new Error(result.error || `Progres skor gagal dimuat (${response.status}).`);
    if (!result.progress || Object.entries(TEST_TARGETS).some(([test]) =>
      !Number.isSafeInteger(result.progress[test]) || result.progress[test] < 0)
      || typeof result.certificateEligible !== "boolean"
      || (result.certificateEligible && (typeof result.certificateName !== "string" || !result.certificateName))) {
      throw new Error("Data progres skor dari server tidak valid.");
    }
    if (requestId !== scoreProgressRequestId) return;
    list.innerHTML = Object.entries(TEST_TARGETS).map(([test, target]) => {
      const score = result.progress[test];
      const progress = Math.min(100, Math.round((score / target) * 100));
      const reached = score >= target;
      return `
        <div class="score-progress-item">
          <div class="score-progress-heading"><strong>${test}</strong><span class="score-progress-status ${reached ? "target-reached" : "target-pending"}"><i aria-hidden="true">${reached ? "✓" : "×"}</i>${progress}%</span></div>
          <div class="score-progress-track" role="progressbar" aria-label="Progres ${test}" aria-valuemin="0" aria-valuemax="${target}" aria-valuenow="${Math.min(score, target)}"><span style="width: ${progress}%"></span></div>
          <small class="${reached ? "target-reached" : ""}">${reached ? `Target tercapai · ${score}/${target}` : `Belum tercapai · ${score}/${target}`}</small>
        </div>
      `;
    }).join("");
    updateCertificate(result.progress, result.certificateEligible, result.certificateName);
  } catch (error) {
    console.error("Tidak dapat memuat progres skor:", error);
    if (requestId !== scoreProgressRequestId) return;
    list.innerHTML = `<p class="empty-state">${escapeHtml(error.message || "Progres skor tidak dapat dimuat.")}</p>`;
    $("certificate-status").textContent = "Kelayakan sertifikat belum dapat diverifikasi. Coba muat ulang dashboard.";
  }
}

function updateCertificate(progress, eligible, certificateName) {
  const status = $("certificate-status");
  const button = $("print-certificate-button");
  button.disabled = !eligible;
  status.classList.toggle("success", eligible);
  if (!eligible) {
    status.textContent = currentValidity() === "forever"
      ? "Akun Victory perlu mencapai seluruh target TIU, TKP, dan TWK untuk membuka sertifikat."
      : "Sertifikat tersedia untuk akun Victory setelah seluruh target TIU, TKP, dan TWK tercapai.";
    return;
  }

  const displayName = certificateName.replace(/\bVictory\b/gi, "").replace(/\s+/g, " ").trim();
  $("certificate-name").textContent = displayName || "Peserta SKDKU";
  $("certificate-score-tiu").textContent = progress.TIU;
  $("certificate-score-tkp").textContent = progress.TKP;
  $("certificate-score-twk").textContent = progress.TWK;
  status.textContent = "Selamat! Akun Victory telah mencapai semua target. Sertifikat siap dicetak atau disimpan sebagai PDF.";
}

function printCertificate() {
  if ($("print-certificate-button").disabled) return;
  $("certificate-date").textContent = `Diterbitkan pada ${new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric"
  }).format(new Date())}`;
  $("certificate-page").classList.remove("hidden");
  window.print();
}

function showLandingReviewPage(page) {
  const track = $("landing-reviews-list");
  const slides = [...track.querySelectorAll(".landing-review-slide")];
  if (!slides.length) return;
  landingReviewPage = (page + slides.length) % slides.length;
  track.style.transform = `translateX(-${landingReviewPage * 100}%)`;
  slides.forEach((slide, index) => {
    slide.setAttribute("aria-hidden", String(index !== landingReviewPage));
  });
  $("landing-review-page").textContent = `${landingReviewPage + 1} / ${slides.length}`;
}

function renderLandingReviewCarousel(renderReview) {
  const track = $("landing-reviews-list");
  const controls = $("landing-reviews-controls");
  if (!landingReviews.length) {
    track.style.transform = "";
    track.innerHTML = '<p class="community-empty">Belum ada ulasan pengguna.</p>';
    controls.hidden = true;
    if (landingReviewCarouselTimer !== null) {
      clearInterval(landingReviewCarouselTimer);
      landingReviewCarouselTimer = null;
    }
    return;
  }

  const pageCount = Math.ceil(landingReviews.length / landingReviewPageSize);
  landingReviewPage = Math.min(landingReviewPage, pageCount - 1);
  track.innerHTML = Array.from({ length: pageCount }, (_, page) => {
    const start = Math.min(page * landingReviewPageSize, landingReviews.length - landingReviewPageSize);
    const slideReviews = landingReviews.slice(start, start + landingReviewPageSize);
    const firstReview = start + 1;
    const lastReview = start + slideReviews.length;
    return `<div class="landing-review-slide" role="group" aria-roledescription="slide" aria-label="Ulasan ${firstReview} sampai ${lastReview} dari ${landingReviews.length}">
      ${slideReviews.map(renderReview).join("")}
    </div>`;
  }).join("");
  activateAvatarImages(track);
  controls.hidden = pageCount <= 1;
  showLandingReviewPage(landingReviewPage);

  if (pageCount > 1 && !$("landing-view").classList.contains("hidden")
    && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    if (landingReviewCarouselTimer === null) {
      landingReviewCarouselTimer = setInterval(() => {
        if (!landingReviewCarouselPaused) showLandingReviewPage(landingReviewPage + 1);
      }, 5000);
    }
  } else if (landingReviewCarouselTimer !== null) {
    clearInterval(landingReviewCarouselTimer);
    landingReviewCarouselTimer = null;
  }
}

function renderReviewCard(review) {
  const date = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", year: "numeric" }).format(new Date(review.createdAt));
  return `<article class="user-review">
    <div class="user-review-heading">
      <div class="user-review-person">
        ${avatarMarkup(review.profilePhotoId, review.username, "user-review-avatar")}
        <div><strong class="user-review-name">${escapeHtml(maskReviewUsername(review.username))}</strong><span class="user-review-date">${escapeHtml(date)}</span></div>
      </div>
      <span class="user-review-stars" aria-label="${review.rating} dari 5 bintang">${"★".repeat(review.rating)}${"☆".repeat(5 - review.rating)}</span>
    </div>
    <p>${escapeHtml(review.comment)}</p>
  </article>`;
}

function maskReviewUsername(username) {
  const characters = Array.from(String(username).trim());
  if (characters.length <= 4) return characters.join("");
  return `${characters.slice(0, 4).join("")}${"*".repeat(characters.length - 4)}`;
}

function renderReviews() {
  if (reviewRequestPromise) return reviewRequestPromise;
  reviewRequestPromise = fetchAndRenderReviews();
  return reviewRequestPromise;
}

async function fetchAndRenderReviews() {
  try {
    const response = await fetch("/api/reviews", { cache: "no-store" });
    const savedReviews = await readApiJson(response);
    if (!response.ok) throw new Error(savedReviews.error || `Ulasan gagal dimuat (${response.status}).`);
    if (!Array.isArray(savedReviews)) throw new Error("Data ulasan dari server tidak valid.");
    const reviews = savedReviews
      .filter((review) => review && typeof review.username === "string" && typeof review.comment === "string"
        && Number.isInteger(review.rating) && review.rating >= 1 && review.rating <= 5
        && typeof review.createdAt === "string" && Number.isFinite(Date.parse(review.createdAt)))
      .sort((first, second) => Date.parse(second.createdAt) - Date.parse(first.createdAt));
    $("community-review-count").textContent = `${reviews.length} ulasan`;
    $("landing-review-count").textContent = `${reviews.length} ulasan`;
    if (!reviews.length) {
      landingReviews = [];
      $("reviews-list").innerHTML = '<p class="empty-state">Belum ada ulasan. Jadilah yang pertama berbagi pengalaman.</p>';
      renderLandingReviewCarousel(renderReviewCard);
      return;
    }
    landingReviews = reviews;
    $("reviews-list").innerHTML = reviews.map(renderReviewCard).join("");
    activateAvatarImages($("reviews-list"));
    renderLandingReviewCarousel(renderReviewCard);
  } catch (error) {
    console.error("Tidak dapat memuat ulasan:", error);
    $("community-review-count").textContent = "Tidak tersedia";
    $("landing-review-count").textContent = "Tidak tersedia";
    $("reviews-list").innerHTML = '<p class="empty-state">Ulasan tidak dapat dimuat. Pastikan API sudah ter-deploy, lalu muat ulang halaman.</p>';
    landingReviews = [];
    $("landing-reviews-list").innerHTML = '<p class="community-empty">Ulasan belum dapat dimuat. Silakan coba beberapa saat lagi.</p>';
    $("landing-reviews-controls").hidden = true;
    if (landingReviewCarouselTimer !== null) {
      clearInterval(landingReviewCarouselTimer);
      landingReviewCarouselTimer = null;
    }
  } finally {
    reviewRequestPromise = null;
  }
}

function renderLeaderboard() {
  if (leaderboardRequestPromise) return leaderboardRequestPromise;
  leaderboardRequestPromise = fetchAndRenderLeaderboard();
  return leaderboardRequestPromise;
}

function selectLeaderboardTable(selection) {
  const isCat = selection === "cat";
  const table = $(isCat ? "cat-leaderboard-table" : "rank-leaderboard-table");
  $("cat-leaderboard-table").hidden = !isCat;
  $("rank-leaderboard-table").hidden = isCat;
  $("leaderboard-jump-cat").setAttribute("aria-pressed", String(isCat));
  $("leaderboard-jump-rank").setAttribute("aria-pressed", String(!isCat));
  const behavior = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
  table.scrollIntoView({ behavior, block: "center" });
}

async function fetchAndRenderLeaderboard() {
  const list = $("landing-leaderboard-list");
  const rankList = $("landing-rank-leaderboard-list");
  const message = $("leaderboard-message");
  const rankMessage = $("rank-leaderboard-message");
  try {
    const response = await fetch("/api/leaderboard", { cache: "no-store" });
    const result = await readApiJson(response);
    if (!response.ok) throw new Error(result.error || `Leaderboard gagal dimuat (${response.status}).`);
    const rankNames = ["Rookie", "Explorer", "Scholar", "Achiever", "Elite", "Grandmaster", "Luminary"];
    if (!result || !Array.isArray(result.users)
      || result.users.some((user) => !user || typeof user.username !== "string"
        || (user.profilePhotoId !== null && typeof user.profilePhotoId !== "string")
        || !Number.isSafeInteger(user.score) || user.score < 0
        || !user.scores || Object.keys(TEST_TARGETS).some((test) =>
          !Number.isSafeInteger(user.scores[test]) || user.scores[test] < 0))
      || !Array.isArray(result.rankLeaderboard)
      || result.rankLeaderboard.some((user) => !user || typeof user.username !== "string"
        || (user.profilePhotoId !== null && typeof user.profilePhotoId !== "string")
        || !Number.isSafeInteger(user.totalXp) || user.totalXp <= 0
        || !rankNames.includes(user.rank))
      || !result.rankXpLeaderboard
      || !Number.isSafeInteger(result.rankXpLeaderboard.participantCount)
      || result.rankXpLeaderboard.participantCount < 0
      || (result.rankXpLeaderboard.rank !== null
        && (!Number.isSafeInteger(result.rankXpLeaderboard.rank)
          || result.rankXpLeaderboard.rank < 1
          || result.rankXpLeaderboard.rank > result.rankXpLeaderboard.participantCount))) {
      throw new Error("Data leaderboard dari server tidak valid.");
    }
    message.textContent = "";
    rankMessage.textContent = "";
    if (!result.users.length) {
      list.innerHTML = '<li class="community-empty">Belum ada skor. Selesaikan tryout untuk mengisi peringkat.</li>';
    } else {
      list.innerHTML = result.users.slice(0, 5).map((user, index) => `
        <li class="leaderboard-item">
          <span class="leaderboard-rank">${String(index + 1).padStart(2, "0")}</span>
          ${avatarMarkup(user.profilePhotoId, user.username, "leaderboard-avatar")}
          <span class="leaderboard-player"><strong>${escapeHtml(maskReviewUsername(user.username))}</strong><small>TIU ${user.scores.TIU} · TKP ${user.scores.TKP} · TWK ${user.scores.TWK}</small></span>
          <strong class="leaderboard-score">${user.score}<small>/ ${CAT_TOTAL_SCORE}</small></strong>
        </li>
      `).join("");
    }
    if (!result.rankLeaderboard.length) {
      rankList.innerHTML = '<li class="community-empty">Belum ada pengguna dengan XP. Selesaikan tryout untuk masuk peringkat rank.</li>';
    } else {
      rankList.innerHTML = result.rankLeaderboard.map((user, index) => `
        <li class="leaderboard-item">
          <span class="leaderboard-rank">${String(index + 1).padStart(2, "0")}</span>
          ${avatarMarkup(user.profilePhotoId, user.username, "leaderboard-avatar")}
          <span class="leaderboard-player"><strong>${escapeHtml(maskReviewUsername(user.username))}</strong><small><span class="rank-leaderboard-label rank-${user.rank.toLowerCase()}">${escapeHtml(user.rank)}</span></small></span>
          <strong class="leaderboard-score">${formatXp(user.totalXp)}<small>XP</small></strong>
        </li>
      `).join("");
    }
    activateAvatarImages(list);
    activateAvatarImages(rankList);
  } catch (error) {
    console.error("Tidak dapat memuat leaderboard:", error);
    message.textContent = error.message || "Leaderboard tidak dapat dimuat.";
    list.innerHTML = '<li class="community-empty">Peringkat belum tersedia.</li>';
    rankMessage.textContent = error.message || "Leaderboard rank tidak dapat dimuat.";
    rankList.innerHTML = '<li class="community-empty">Peringkat rank belum tersedia.</li>';
  } finally {
    leaderboardRequestPromise = null;
  }
}

async function readApiJson(response) {
  const contentType = response.headers.get("content-type") || "";
  if (!contentType.toLowerCase().includes("json")) {
    throw new Error("Server API tidak mengembalikan JSON. Pastikan fungsi API sudah ter-deploy.");
  }
  return response.json();
}

async function refreshReviewsAfterSubmit() {
  if (reviewRequestPromise) await reviewRequestPromise;
  return renderReviews();
}

function updateStarRating(rating) {
  $("review-form").querySelectorAll(".star-rating label").forEach((label, index) => {
    label.classList.toggle("selected", index < rating);
  });
}

async function handleReviewSubmit(event) {
  event.preventDefault();
  const message = $("review-message");
  message.classList.remove("success");
  message.textContent = "";
  const email = currentUser();
  if (!email) {
    message.textContent = "Silakan masuk untuk mengirim ulasan.";
    return;
  }
  const selectedRating = document.querySelector('input[name="review-rating"]:checked');
  const rating = selectedRating ? Number(selectedRating.value) : 0;
  const comment = $("review-comment").value.trim();
  if (!Number.isInteger(rating) || rating < 1 || rating > 5 || !comment) {
    message.textContent = "Pilih rating dan isi komentar sebelum mengirim.";
    return;
  }
  try {
    const response = await fetch("/api/reviews", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ rating, comment })
    });
    const result = await readApiJson(response);
    if (!response.ok) throw new Error(result.error || `Ulasan gagal dikirim (${response.status}).`);
  } catch (error) {
    console.error("Tidak dapat mengirim ulasan:", error);
    message.textContent = error instanceof TypeError
      ? "Server ulasan tidak dapat dijangkau. Coba lagi nanti."
      : error.message || "Ulasan gagal dikirim. Coba lagi nanti.";
    return;
  }
  $("review-form").reset();
  updateStarRating(0);
  message.textContent = "Terima kasih, ulasanmu berhasil dikirim.";
  message.classList.add("success");
  await refreshReviewsAfterSubmit();
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[character]);
}

function takeRotatingQuestions(questionPool, questionCount, rotation, rotationKey, excludedIds = new Set()) {
  if (!questionCount) return [];
  const questionById = new Map(questionPool.map((question) => [question.id, question]));
  const savedIds = Array.isArray(rotation[rotationKey]) ? rotation[rotationKey] : [];
  const remainingIds = [...new Set(savedIds.filter((id) => questionById.has(id) && !excludedIds.has(id)))];
  const remainingSet = new Set(remainingIds);
  const newIds = questionPool.map((question) => question.id)
    .filter((id) => !remainingSet.has(id) && !excludedIds.has(id));
  const availableIds = remainingIds.concat(shuffleItems(newIds));
  const selectedIds = availableIds.slice(0, questionCount);
  rotation[rotationKey] = availableIds.slice(questionCount);
  return selectedIds.map((id) => questionById.get(id));
}

async function loadSeenQuestionIds(test) {
  const response = await fetch("/api/tryout", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "seen", test })
  });
  const result = await readApiJson(response);
  if (!response.ok) throw new Error(result.error || `Riwayat soal ${test} gagal dimuat.`);
  if (!result.seenIds || typeof result.seenIds !== "object" || Array.isArray(result.seenIds)) {
    throw new Error("Server mengembalikan riwayat soal yang tidak valid.");
  }
  return Object.fromEntries(Object.entries(result.seenIds).map(([subject, ids]) => {
    if (!Array.isArray(ids) || ids.some((id) => typeof id !== "string")) {
      throw new Error("Server mengembalikan riwayat soal yang tidak valid.");
    }
    return [subject, new Set(ids)];
  }));
}

function takeUnseenFirst(questionPool, questionCount, rotation, rotationKey, seenIds, difficultyName = null) {
  if (difficultyName) {
    const selectedQuestions = [];
    const selectedIds = new Set();
    const difficultyMix = questionCount === 10
      ? STARTER_DIFFICULTY_MIX[difficultyName]
      : QUESTION_DIFFICULTY_MIX[difficultyName];
    Object.entries(difficultyMix).forEach(([level, count]) => {
      const questionsForLevel = questionPool.filter((question) => question.difficulty === level);
      const fresh = takeRotatingQuestions(
        questionsForLevel.filter((question) => !seenIds.has(question.id)),
        count,
        rotation,
        `${rotationKey}:${level}`,
        selectedIds
      );
      fresh.forEach((question) => selectedIds.add(question.id));
      const repeated = takeRotatingQuestions(
        questionsForLevel.filter((question) => seenIds.has(question.id)),
        count - fresh.length,
        rotation,
        `${rotationKey}:${level}:seen`,
        selectedIds
      );
      repeated.forEach((question) => selectedIds.add(question.id));
      selectedQuestions.push(...fresh, ...repeated);
    });
    return shuffleItems(selectedQuestions);
  }

  const freshQuestions = questionPool.filter((question) => !seenIds.has(question.id));
  const selected = takeRotatingQuestions(
    freshQuestions,
    questionCount,
    rotation,
    rotationKey
  );
  if (selected.length >= questionCount) return selected;

  const selectedIds = new Set(selected.map((question) => question.id));
  const repeatedQuestions = takeRotatingQuestions(
    questionPool.filter((question) => seenIds.has(question.id)),
    questionCount - selected.length,
    rotation,
    `${rotationKey}:seen`,
    selectedIds
  );
  return shuffleItems(selected.concat(repeatedQuestions));
}

async function loadBankQuestions(collection, subject) {
  const [bankResponse, uploadedResponse] = await Promise.all([
    fetch(`./${TEST_BANKS[subject]}`),
    fetch(`/api/question-bank?collection=${encodeURIComponent(collection)}&subject=${encodeURIComponent(subject)}`)
  ]);
  if (!bankResponse.ok) throw new Error(`Bank soal ${subject} tidak dapat dimuat (${bankResponse.status}).`);
  const questions = await bankResponse.json();
  const uploaded = await readApiJson(uploadedResponse);
  if (!uploadedResponse.ok) {
    throw new Error(uploaded.error || `Soal tambahan ${subject} tidak dapat dimuat (${uploadedResponse.status}).`);
  }
  if (!Array.isArray(questions) || !Array.isArray(uploaded.questions)) {
    throw new Error(`Format bank soal ${subject} tidak valid.`);
  }
  return questions.concat(uploaded.questions);
}

async function loadLocalQuestions(questionCount, difficultyName = null) {
  const [questions, seenBySubject] = await Promise.all([
    loadBankQuestions("tryout", selectedTest),
    loadSeenQuestionIds(selectedTest)
  ]);
  if (!Array.isArray(questions) || questions.length < questionCount) {
    throw new Error(`Bank soal ${selectedTest} hanya memiliki ${Array.isArray(questions) ? questions.length : 0} dari ${questionCount} soal yang dibutuhkan.`);
  }
  if (questions.some((question) => !QUESTION_DIFFICULTY_LEVELS.includes(question.difficulty))) {
    throw new Error(`Bank soal ${selectedTest} memiliki label tingkat kesulitan yang tidak valid.`);
  }
  if (difficultyName && !QUESTION_DIFFICULTY_MIX[difficultyName]) {
    throw new Error("Tingkat kesulitan tryout tidak valid.");
  }
  const seenIds = seenBySubject[selectedTest] || new Set();
  const savedRotation = readStored(STORAGE.questionRotation, {});
  const rotation = savedRotation && typeof savedRotation === "object" && !Array.isArray(savedRotation) ? savedRotation : {};
  const selectedQuestions = takeUnseenFirst(
    questions,
    questionCount,
    rotation,
    selectedTest,
    seenIds,
    difficultyName
  );
  if (selectedQuestions.length < questionCount) {
    throw new Error(`Bank soal ${selectedTest} belum memiliki cukup soal untuk tryout.`);
  }
  writeStored(STORAGE.questionRotation, rotation);
  return selectedQuestions;
}

function shuffleItems(items) {
  const shuffled = [...items];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const randomIndex = Math.floor(Math.random() * (index + 1));
    [shuffled[index], shuffled[randomIndex]] = [shuffled[randomIndex], shuffled[index]];
  }
  return shuffled;
}

async function loadCatQuestions() {
  const banks = {};
  const seenBySubject = await loadSeenQuestionIds("CAT");
  await Promise.all(CAT_TESTS.map(async (test) => {
    banks[test] = await loadBankQuestions("cat", test);
  }));
  const savedRotation = readStored(STORAGE.questionRotation, {});
  const rotation = savedRotation && typeof savedRotation === "object" && !Array.isArray(savedRotation) ? savedRotation : {};
  CAT_TESTS.forEach((test) => {
    const questions = banks[test];
    const requiredCount = CAT_CONFIG.questionCounts[test];
    if (!Array.isArray(questions) || questions.length < requiredCount) {
      throw new Error(`Bank soal ${test} harus memiliki sedikitnya ${requiredCount} soal.`);
    }
    banks[test] = takeUnseenFirst(
      banks[test],
      requiredCount,
      rotation,
      `CAT:${test}`,
      seenBySubject[test] || new Set()
    );
    if (banks[test].length < requiredCount) {
      throw new Error(`Bank soal ${test} belum memiliki cukup soal untuk simulasi CAT.`);
    }
  });
  writeStored(STORAGE.questionRotation, rotation);
  return [
    ...shuffleItems(banks.TWK).map((question) => ({ ...question, test: "TWK" })),
    ...banks.TIU.map((question) => ({ ...question, test: "TIU" })),
    ...shuffleItems(banks.TKP).map((question) => ({ ...question, test: "TKP" }))
  ];
}

function startQuizSession(questions, durationSeconds, catSimulation = false, attemptId = null) {
  sessionQuestions = questions;
  answers = Array(sessionQuestions.length).fill(null);
  activeAttemptId = attemptId;
  pendingXpSubmission = null;
  $("quiz-save-status").classList.add("hidden");
  $("xp-result-message").classList.add("hidden");
  $("xp-result-retry-button").classList.add("hidden");
  currentQuestion = 0;
  remainingSeconds = durationSeconds;
  isCatSimulation = catSimulation;
  sessionFinished = false;
  renderQuestion();
  showScreen("quiz-view");
  startTimer();
}

async function createTryoutAttempt(test, questions, difficultyName = null) {
  const response = await fetch("/api/tryout", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      action: "start",
      test,
      ...(difficultyName ? { difficulty: difficultyName } : {}),
      questions: questions.map((question) => ({ id: question.id, test: question.test || test }))
    })
  });
  const result = await readApiJson(response);
  if (!response.ok) throw new Error(result.error || `Sesi tryout gagal disiapkan (${response.status}).`);
  if (!result.success || typeof result.attemptId !== "string") {
    throw new Error("Server tidak mengembalikan ID sesi tryout yang valid.");
  }
  return result.attemptId;
}

async function beginQuiz() {
  if (isStarterExpired()) {
    showUpgradeOptions();
    return;
  }
  const difficulty = getCurrentSessionConfig();
  if (!difficulty) {
    showToast(currentValidity() === "forever"
      ? "Pilih tingkat kesulitan sebelum memulai tryout."
      : "Akses akun tidak tersedia. Silakan masuk kembali.");
    return;
  }
  $("start-button").disabled = true;
  $("start-button").textContent = "Menyiapkan soal...";
  $("level-options").querySelectorAll("[data-test]").forEach((button) => { button.disabled = true; });
  $("difficulty-options").querySelectorAll("[data-difficulty]").forEach((button) => { button.disabled = true; });
  try {
    const difficultyName = ["1-day", "forever"].includes(currentValidity()) ? selectedDifficulty : null;
    const questions = await loadLocalQuestions(difficulty.questionCount, difficultyName);
    const attemptId = await createTryoutAttempt(selectedTest, questions, difficultyName);
    startQuizSession(questions, difficulty.durationSeconds, false, attemptId);
  } catch (error) {
    showToast(error.message || "Soal gagal dimuat.");
    console.error(error);
  } finally {
    $("level-options").querySelectorAll("[data-test]").forEach((button) => { button.disabled = false; });
    $("difficulty-options").querySelectorAll("[data-difficulty]").forEach((button) => { button.disabled = false; });
    $("start-button").disabled = !getCurrentSessionConfig();
    $("start-button").innerHTML = 'Mulai tryout <span>→</span>';
  }
}

async function beginCatSimulation() {
  if (isStarterExpired()) {
    showUpgradeOptions();
    return;
  }
  if (!["7-days", "forever"].includes(currentValidity())) {
    showToast("Simulasi CAT hanya tersedia untuk paket Tempur dan Victory.");
    return;
  }
  const button = $("cat-simulation-start");
  button.disabled = true;
  button.textContent = "Menyiapkan simulasi...";
  try {
    const questions = await loadCatQuestions();
    if (questions.length !== CAT_TOTAL_QUESTION_COUNT) {
      throw new Error(`Simulasi CAT harus berisi tepat ${CAT_TOTAL_QUESTION_COUNT} soal.`);
    }
    const attemptId = await createTryoutAttempt("CAT", questions);
    startQuizSession(questions, CAT_CONFIG.durationSeconds, true, attemptId);
  } catch (error) {
    showToast(error.message || "Simulasi CAT gagal disiapkan.");
    console.error("Simulasi CAT gagal disiapkan:", error);
  } finally {
    button.disabled = false;
    button.innerHTML = 'Mulai simulasi CAT <span aria-hidden="true">→</span>';
  }
}

const FIGURAL_SHAPES = {
  circle: (x) => `<circle cx="${x}" cy="32" r="13" />`,
  square: (x) => `<rect x="${x - 12}" y="20" width="24" height="24" rx="2" />`,
  triangle: (x) => `<polygon points="${x},18 ${x + 14},44 ${x - 14},44" />`,
  diamond: (x) => `<polygon points="${x},17 ${x + 14},32 ${x},47 ${x - 14},32" />`,
  pentagon: (x) => `<polygon points="${x},17 ${x + 14},27 ${x + 9},44 ${x - 9},44 ${x - 14},27" />`,
  star: (x) => `<polygon points="${x},17 ${x + 4},27 ${x + 15},28 ${x + 7},35 ${x + 10},46 ${x},40 ${x - 10},46 ${x - 7},35 ${x - 15},28 ${x - 4},27" />`
};

function renderFigureMarkup(shapes, label, sequence = false) {
  if (!Array.isArray(shapes) || !shapes.length
    || shapes.some((shape) => !Object.prototype.hasOwnProperty.call(FIGURAL_SHAPES, shape))) {
    throw new Error("Data soal figural tidak valid.");
  }
  const spacing = sequence ? 60 : 54;
  const width = shapes.length * spacing;
  const figures = shapes.map((shape, index) => {
    const x = spacing / 2 + index * spacing;
    const arrow = sequence && index < shapes.length - 1
      ? `<text x="${x + spacing / 2}" y="36" text-anchor="middle" class="figure-arrow">→</text>`
      : "";
    return `${FIGURAL_SHAPES[shape](x)}${arrow}`;
  }).join("");
  return `<svg class="figural-svg" width="${width}" height="64" viewBox="0 0 ${width} 64" role="img" aria-label="${escapeHtml(label)}"><g fill="#6254d9" stroke="#41369e" stroke-width="1">${figures}</g></svg>`;
}

function renderQuestionImageMarkup(source, label, className = "figural-image") {
  if (typeof source !== "string" || !source.startsWith("/api/question-image?")) return "";
  return `<img class="${className}" src="${escapeHtml(source)}" alt="${escapeHtml(label)}" loading="lazy" decoding="async">`;
}

function renderCatSectionNavigation(activeTest) {
  const navigation = $("cat-section-navigation");
  navigation.classList.toggle("hidden", !isCatSimulation);
  if (!isCatSimulation) return;

  navigation.querySelectorAll("[data-cat-section]").forEach((button) => {
    const test = button.dataset.catSection;
    const sectionQuestions = sessionQuestions
      .map((question, index) => ({ question, index }))
      .filter((item) => item.question.test === test);
    const answered = sectionQuestions.filter((item) => answers[item.index] !== null).length;
    const selected = test === activeTest;
    button.classList.toggle("selected", selected);
    button.setAttribute("aria-pressed", String(selected));
    button.setAttribute("aria-label", `${test}, ${answered} dari ${sectionQuestions.length} soal terjawab`);
    button.querySelector("[data-cat-section-progress]").textContent =
      `${answered}/${sectionQuestions.length}`;
  });
}

function navigateToCatSection(test) {
  const sectionIndices = sessionQuestions
    .map((question, index) => question.test === test ? index : -1)
    .filter((index) => index >= 0);
  if (!sectionIndices.length) return;

  currentQuestion = sectionIndices.find((index) => answers[index] === null) ?? sectionIndices[0];
  renderQuestion();
}

function renderQuestion() {
  const question = sessionQuestions[currentQuestion];
  const questionTest = getQuestionBookmarkSource(question, selectedTest, isCatSimulation);
  $("quiz-test").textContent = isCatSimulation
    ? "SIMULASI CAT"
    : `${selectedTest}${selectedDifficulty ? ` · ${selectedDifficulty.toUpperCase()}` : ""}`;
  $("quiz-counter").textContent = `SOAL ${String(currentQuestion + 1).padStart(2, "0")} / ${sessionQuestions.length}`;
  renderCatSectionNavigation(question.test);
  $("question-category").textContent = isCatSimulation
    ? `${question.test} · ${question.category.toUpperCase()}`
    : question.category.toUpperCase();
  updateQuestionBookmarkButton($("question-bookmark-button"), question, questionTest);
  $("question-text").textContent = question.question;
  const figure = $("question-figure");
  figure.innerHTML = question.questionImage
    ? renderQuestionImageMarkup(question.questionImage, "Gambar soal figural")
    : question.figureSequence
      ? renderFigureMarkup(question.figureSequence, "Urutan gambar soal figural", true)
      : "";
  figure.classList.toggle("hidden", !question.questionImage && !question.figureSequence);
  $("progress-fill").style.width = `${((currentQuestion + 1) / sessionQuestions.length) * 100}%`;
  $("answer-list").innerHTML = question.options.map((option, index) => {
    const letter = LETTERS[index] || index + 1;
    const optionImage = Array.isArray(question.optionImages) ? question.optionImages[index] : null;
    const optionContent = optionImage
      ? renderQuestionImageMarkup(optionImage, `Gambar opsi ${letter}`)
      : question.figureOptions
        ? renderFigureMarkup(question.figureOptions[index], `Gambar opsi ${letter}`)
        : escapeHtml(option);
    return `
      <button class="answer-option ${answers[currentQuestion] === index ? "selected" : ""}" type="button" data-answer="${index}" aria-label="Pilih opsi ${letter}${optionImage || question.figureOptions ? "" : `: ${escapeHtml(option)}`}">
        <span class="answer-letter">${letter}</span><span class="answer-content">${optionContent}</span>
      </button>
    `;
  }).join("");
  $("answer-list").querySelectorAll("[data-answer]").forEach((button) => {
    button.addEventListener("click", () => {
      answers[currentQuestion] = Number(button.dataset.answer);
      renderQuestion();
    });
  });
  $("previous-button").disabled = currentQuestion === 0;
  $("previous-button").style.opacity = currentQuestion === 0 ? ".45" : "1";
  $("next-button").classList.toggle("hidden", currentQuestion === sessionQuestions.length - 1);
  $("submit-button").classList.toggle("hidden", currentQuestion !== sessionQuestions.length - 1);
  $("submit-button").innerHTML = isCatSimulation
    ? 'Selesaikan simulasi CAT <span>✓</span>'
    : 'Selesaikan tryout <span>✓</span>';
  $("answered-count").textContent = `${answers.filter((answer) => answer !== null).length}/${sessionQuestions.length} terjawab`;
  const visibleQuestionIndices = sessionQuestions
    .map((item, index) => ({ item, index }))
    .filter((entry) => !isCatSimulation || entry.item.test === question.test);
  $("question-grid").innerHTML = visibleQuestionIndices.map(({ index }, sectionIndex) => `
    <button type="button" class="question-number ${answers[index] !== null ? "answered" : ""} ${index === currentQuestion ? "current" : ""}" data-question="${index}" aria-label="${isCatSimulation ? `${question.test} ` : ""}Soal ${sectionIndex + 1}${answers[index] !== null ? ", terjawab" : ", belum dijawab"}">${String(sectionIndex + 1).padStart(2, "0")}</button>
  `).join("");
  $("question-grid").querySelectorAll("[data-question]").forEach((button) => {
    button.addEventListener("click", () => {
      currentQuestion = Number(button.dataset.question);
      renderQuestion();
    });
  });
  updateTimerDisplay();
}

function startTimer() {
  clearInterval(timerId);
  timerId = setInterval(() => {
    remainingSeconds -= 1;
    updateTimerDisplay();
    if (remainingSeconds <= 0) finishQuiz(true);
  }, 1000);
}

function updateTimerDisplay() {
  const minutes = Math.floor(remainingSeconds / 60);
  const seconds = remainingSeconds % 60;
  $("timer-text").textContent = `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  $("timer").classList.toggle("warning", remainingSeconds <= 60);
}

async function submitTryoutCompletion(attemptId, answerValues, expectedTest) {
  let response;
  let result;
  try {
    response = await fetch("/api/tryout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "complete", attemptId, answers: answerValues })
    });
    result = await readApiJson(response);
  } catch (error) {
    error.retryable = true;
    throw error;
  }
  if (!response.ok) {
    const error = new Error(result.error || `Hasil tryout gagal disimpan (${response.status}).`);
    error.retryable = response.status >= 500 || response.status === 429;
    throw error;
  }
  const grade = result && result.result;
  if (!result.success || typeof result.duplicate !== "boolean" || !grade
    || grade.id !== attemptId || grade.test !== expectedTest
    || !Number.isSafeInteger(grade.score) || !Number.isSafeInteger(grade.maxScore)
    || !Number.isSafeInteger(grade.scorePercent) || !Number.isSafeInteger(grade.correct)
    || !Number.isSafeInteger(grade.answeredCount) || !Number.isSafeInteger(grade.questionCount)
    || grade.scorePercent < 0 || grade.scorePercent > 100
    || grade.score < 0 || grade.score > grade.maxScore
    || ![10, 50].includes(grade.xpAwarded)
    || grade.xpAwarded !== (grade.scorePercent >= 70 ? 50 : 10)
    || !Number.isSafeInteger(grade.totalXp)
    || typeof grade.rank !== "string"
    || (grade.rankUp !== null && (!grade.rankUp || typeof grade.rankUp.from !== "string"
      || typeof grade.rankUp.to !== "string"))) {
    throw new Error("Server mengembalikan hasil tryout yang tidak valid.");
  }
  return { grade, duplicate: result.duplicate };
}

function renderCatResultBreakdown(scores) {
  $("cat-result-breakdown").classList.remove("hidden");
  $("cat-result-breakdown").innerHTML = CAT_TESTS.map((test) => {
    const passed = scores[test] >= CAT_CONFIG.passingScores[test];
    return `<div class="cat-score-line ${passed ? "passed" : "below-target"}"><strong>${test}</strong><span>${scores[test]} / ${CAT_SCORE_MAXIMUMS[test]}</span><small>Ambang ${CAT_CONFIG.passingScores[test]} · ${passed ? "Tercapai" : "Belum tercapai"}</small></div>`;
  }).join("");
}

function showRankUpDialog(rankUp) {
  if (!rankUp) return;
  $("rank-up-description").textContent = `Kamu naik dari ${rankUp.from} menjadi ${rankUp.to}.`;
  if (!$("rank-up-dialog").open) $("rank-up-dialog").showModal();
}

function updateLocalTryoutResult(grade) {
  const history = readStored(STORAGE.history, []);
  if (!Array.isArray(history)) return;
  const item = history.find((entry) => entry && entry.resultId === grade.id);
  if (!item) return;
  Object.assign(item, {
    score: grade.score,
    correct: grade.correct,
    answeredCount: grade.answeredCount,
    completedAt: grade.completedAt,
    xpAwarded: grade.xpAwarded,
    verified: true,
    ...(grade.scores ? { scores: grade.scores } : {})
  });
  writeStored(STORAGE.history, history);
}

function renderVerifiedTryout(grade, duplicate) {
  $("score-value").textContent = String(grade.score);
  $("score-scale").textContent = `/ ${grade.maxScore}`;
  $("correct-label").textContent = grade.test === "CAT" ? "Jawaban terisi" : "Jawaban benar";
  $("correct-value").textContent = grade.test === "CAT"
    ? `${grade.answeredCount} / ${grade.questionCount}`
    : `${grade.correct} / ${grade.questionCount}`;
  if (grade.test === "CAT" && grade.scores) {
    renderCatResultBreakdown(grade.scores);
    const catPassed = CAT_TESTS.every((test) => grade.scores[test] >= CAT_CONFIG.passingScores[test]);
    $("result-heading").textContent = catPassed
      ? "Selamat, seluruh ambang batas tercapai!"
      : "Terus berlatih dan coba lagi!";
  } else {
    $("result-heading").textContent = grade.score >= 80
      ? "Luar biasa, pertahankan!"
      : grade.score >= 50 ? "Latihan yang hebat!" : "Terus berlatih, kamu pasti bisa!";
  }
  updateLocalTryoutResult(grade);

  const notice = $("xp-result-message");
  notice.className = "xp-result-message";
  notice.textContent = duplicate
    ? "Hasil tryout ini sudah tersimpan. XP tidak ditambahkan ulang."
    : grade.scorePercent >= 70
      ? "Selamat! Kamu mendapatkan +50 XP karena berhasil mencapai nilai minimal 70."
      : "Tryout selesai! Kamu mendapatkan +10 XP. Terus berlatih untuk mendapatkan lebih banyak XP.";
  $("xp-result-retry-button").classList.add("hidden");
  pendingXpSubmission = null;
  activeAttemptId = null;
  $("leaderboard-submit-message").classList.add("success");
  $("leaderboard-submit-message").textContent = grade.test === "CAT"
    ? "Skor CAT terbaru berhasil disimpan dan digunakan untuk leaderboard."
    : `Progres ${grade.test} berhasil disimpan. Peringkat dihitung dari simulasi CAT terbaru.`;
  if (grade.test === "CAT") renderScoreProgress();
  renderHomeLeaderboardRanks();
  renderLeaderboard();
  renderRankXp();
  if (!duplicate) showRankUpDialog(grade.rankUp);
}

function showTryoutSaveError(error, submission) {
  console.error("Hasil tryout tidak dapat disimpan:", error);
  const notice = $("xp-result-message");
  notice.className = "xp-result-message error";
  notice.textContent = `Hasil tryout belum berhasil disimpan. XP belum diberikan. ${error.message || "Coba lagi nanti."}`;
  if (error.retryable && submission.attemptId) {
    pendingXpSubmission = submission;
    $("xp-result-retry-button").classList.remove("hidden");
  } else {
    pendingXpSubmission = null;
    $("xp-result-retry-button").classList.add("hidden");
  }
  $("leaderboard-submit-message").classList.remove("success");
  $("leaderboard-submit-message").textContent = "Hasil tryout belum tersimpan ke database.";
}

async function retryTryoutSave() {
  if (!pendingXpSubmission) return;
  const button = $("xp-result-retry-button");
  button.disabled = true;
  button.textContent = "Menyimpan...";
  try {
    const { grade, duplicate } = await submitTryoutCompletion(
      pendingXpSubmission.attemptId,
      pendingXpSubmission.answers,
      pendingXpSubmission.test
    );
    renderVerifiedTryout(grade, duplicate);
  } catch (error) {
    showTryoutSaveError(error, pendingXpSubmission);
  } finally {
    button.disabled = false;
    button.textContent = "Coba simpan hasil lagi";
  }
}

async function finishQuiz(expired = false) {
  if (sessionFinished) return;
  sessionFinished = true;
  clearInterval(timerId);
  const completedQuestions = [...sessionQuestions];
  const completedAnswers = [...answers];
  const completedTest = isCatSimulation ? "CAT" : selectedTest;
  const attemptId = activeAttemptId;
  const userEmail = currentUser();
  const submission = { attemptId, answers: completedAnswers, test: completedTest };
  $("quiz-save-status").textContent = "Memeriksa dan menyimpan hasil tryout...";
  $("quiz-save-status").classList.remove("hidden");
  $("quiz-view").querySelectorAll("button").forEach((button) => { button.disabled = true; });

  let savedResult = null;
  let saveError = null;
  try {
    if (!userEmail || !attemptId) throw new Error("Sesi tryout tidak dapat diverifikasi. Silakan mulai ulang tryout.");
    savedResult = await submitTryoutCompletion(attemptId, completedAnswers, completedTest);
  } catch (error) {
    saveError = error;
  }

  const correct = completedAnswers.reduce((total, answer, index) =>
    total + (answer === completedQuestions[index].answer ? 1 : 0), 0);
  const answeredCount = completedAnswers.filter((answer) => answer !== null).length;
  const catScores = isCatSimulation
    ? completedQuestions.reduce((scores, question, index) => {
      const answer = completedAnswers[index];
      if (answer === null) return scores;
      if (question.test === "TKP") {
        scores.TKP += answer === question.answer ? 5 : 1;
      } else if (answer === question.answer) {
        scores[question.test] += 5;
      }
      return scores;
    }, { TWK: 0, TIU: 0, TKP: 0 })
    : null;
  const localScore = isCatSimulation
    ? Object.values(catScores).reduce((total, sectionScore) => total + sectionScore, 0)
    : Math.round((correct / completedQuestions.length) * 100);
  const grade = savedResult && savedResult.grade;
  const score = grade ? grade.score : localScore;
  const resultCorrect = grade ? grade.correct : correct;
  const resultAnsweredCount = grade ? grade.answeredCount : answeredCount;
  const resultCatScores = grade && grade.scores ? grade.scores : catScores;
  const categoryStats = buildCategoryStats(completedQuestions, completedAnswers, isCatSimulation ? null : selectedTest);
  const catPassed = isCatSimulation
    && CAT_TESTS.every((test) => resultCatScores[test] >= CAT_CONFIG.passingScores[test]);
  if (isCatSimulation) {
    CAT_TESTS.forEach((test) => {
      const sectionAnswered = completedQuestions.reduce((total, question, index) =>
        total + (question.test === test && completedAnswers[index] !== null ? 1 : 0), 0);
      recordActivityQuestions("tryout", test, sectionAnswered);
    });
  } else {
    recordActivityQuestions("tryout", selectedTest, answeredCount);
  }
  $("score-value").textContent = String(score);
  $("score-scale").textContent = isCatSimulation ? `/ ${CAT_TOTAL_SCORE}` : "/ 100";
  $("correct-label").textContent = isCatSimulation ? "Jawaban terisi" : "Jawaban benar";
  $("correct-value").textContent = isCatSimulation
    ? `${resultAnsweredCount} / ${completedQuestions.length}`
    : `${resultCorrect} / ${completedQuestions.length}`;
  $("result-test").textContent = isCatSimulation ? "Simulasi CAT" : selectedTest;
  $("result-source").textContent = isCatSimulation
    ? `${CAT_TOTAL_QUESTION_COUNT} soal · ${CAT_CONFIG.durationSeconds / 60} menit`
    : "Bank soal lokal";
  $("result-heading").textContent = isCatSimulation
    ? catPassed ? "Selamat, seluruh ambang batas tercapai!" : "Terus berlatih dan coba lagi!"
    : score >= 80 ? "Luar biasa, pertahankan!" : score >= 50 ? "Latihan yang hebat!" : "Terus berlatih, kamu pasti bisa!";
  $("result-subtitle").textContent = isCatSimulation
    ? expired
      ? "Waktu habis. Skor dihitung dari jawaban yang sempat dipilih."
      : "Simulasi CAT selesai. Skor ini adalah nilai latihan, bukan hasil tes resmi."
    : expired
      ? "Waktu habis. Pelajari pembahasan dan coba lagi untuk meningkatkan skor."
      : "Setiap latihan membawamu selangkah lebih siap.";
  const breakdown = $("cat-result-breakdown");
  breakdown.classList.toggle("hidden", !isCatSimulation);
  if (isCatSimulation) renderCatResultBreakdown(resultCatScores);
  else breakdown.innerHTML = "";

  const history = readStored(STORAGE.history, []);
  const completedAt = grade ? grade.completedAt : new Date().toISOString();
  history.unshift({
    email: userEmail,
    test: completedTest,
    correct: resultCorrect,
    score,
    questionCount: completedQuestions.length,
    answeredCount: resultAnsweredCount,
    categoryStats,
    ...(isCatSimulation ? { scores: resultCatScores } : {}),
    resultId: attemptId,
    xpAwarded: grade ? grade.xpAwarded : 0,
    verified: Boolean(grade),
    completedAt,
    date: new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", year: "numeric" }).format(new Date())
  });
  writeStored(STORAGE.history, history.slice(0, 30));
  const isStarter = currentValidity() === "1-day";
  if (isStarter) recordCompletedTest(selectedTest);
  const answerKeysUnlocked = !isStarter || hasCompletedAllTestTypes();

  const review = $("review-list");
  const needsReview = completedQuestions.filter((question, index) => {
    if (!isCatSimulation || question.test !== "TKP") return completedAnswers[index] !== question.answer;
    return completedAnswers[index] === null || completedAnswers[index] !== question.answer;
  }).length;
  $("review-count").textContent = `${needsReview} perlu ditinjau`;
  review.classList.toggle("hidden", isStarter && !answerKeysUnlocked);
  $("review-upgrade-gate").classList.toggle("hidden", !isStarter || answerKeysUnlocked);
  $("review-upgrade-available").classList.toggle("hidden", !isStarter || !answerKeysUnlocked);
  review.innerHTML = isStarter && !answerKeysUnlocked ? "" : completedQuestions.map((question, index) => {
    const answer = completedAnswers[index];
    const questionTest = getQuestionBookmarkSource(question, selectedTest, isCatSimulation);
    const isCorrect = answer === question.answer;
    const tkpPoints = isCatSimulation && question.test === "TKP"
      ? answer === null ? 0 : isCorrect ? 5 : 1
      : null;
    const reviewClass = tkpPoints !== null
      ? tkpPoints === 5 ? "correct" : answer === null ? "incorrect" : "partial"
      : isCorrect ? "correct" : "incorrect";
    const status = tkpPoints !== null
      ? `Poin TKP ${tkpPoints}/5`
      : isCorrect ? "✓ Benar" : "✕ Perlu dipelajari";
    const yourAnswer = answer === null ? "Belum dijawab" : `${LETTERS[answer] || answer + 1}. ${question.optionImages && question.optionImages[answer] ? "Gambar opsi" : question.options[answer]}`;
    const keyAnswer = `${LETTERS[question.answer] || question.answer + 1}. ${question.optionImages && question.optionImages[question.answer] ? "Gambar opsi" : question.options[question.answer]}`;
    const questionFigureContent = question.questionImage
      ? renderQuestionImageMarkup(question.questionImage, "Gambar soal figural", "figural-image review-figural-image")
      : question.figureSequence
        ? renderFigureMarkup(question.figureSequence, "Urutan gambar soal figural", true)
        : "";
    const questionFigure = questionFigureContent ? `<div class="review-figure">${questionFigureContent}</div>` : "";
    const answerImage = answer !== null && question.optionImages && question.optionImages[answer];
    const keyImage = question.optionImages && question.optionImages[question.answer];
    const answerFigure = answerImage
      ? `<div class="review-figure">${renderQuestionImageMarkup(answerImage, "Gambar jawaban yang dipilih", "figural-image review-figural-image")}</div>`
      : question.figureOptions && answer !== null
        ? `<div class="review-figure">${renderFigureMarkup(question.figureOptions[answer], "Gambar jawaban yang dipilih")}</div>`
        : "";
    const keyFigure = keyImage
      ? `<div class="review-figure">${renderQuestionImageMarkup(keyImage, "Gambar kunci jawaban", "figural-image review-figural-image")}</div>`
      : question.figureOptions
        ? `<div class="review-figure">${renderFigureMarkup(question.figureOptions[question.answer], "Gambar kunci jawaban")}</div>`
        : "";
    const bookmarked = isQuestionBookmarked(question, questionTest);
    return `
      <article class="review-card ${reviewClass}">
        <div class="review-heading"><strong>SOAL ${String(index + 1).padStart(2, "0")} · ${escapeHtml(question.test || selectedTest)} · ${escapeHtml(question.category)}</strong><span class="review-status">${status}</span></div>
        <p class="review-question">${escapeHtml(question.question)}</p>
        ${questionFigure}
        <div class="review-answer"><span>Jawabanmu: <strong>${escapeHtml(yourAnswer)}</strong>${answerFigure}</span>${!isCorrect || (isStarter && answerKeysUnlocked) ? `<span>Kunci jawaban: <strong>${escapeHtml(keyAnswer)}</strong>${keyFigure}</span>` : ""}</div>
        ${!isCorrect ? `<div class="review-explanation"><strong>Cara menjawab:</strong> ${escapeHtml(question.explanation)}</div>` : ""}
        <button class="question-bookmark-button review-bookmark-button ${bookmarked ? "is-bookmarked" : ""}" type="button" data-review-bookmark-index="${index}" aria-pressed="${bookmarked}" aria-label="${bookmarked ? "Hapus penanda soal" : "Tandai soal untuk nanti"}">${bookmarked ? '<i class="bi bi-bookmark-star-fill" aria-hidden="true"></i> Tersimpan' : '<i class="bi bi-bookmark-plus" aria-hidden="true"></i> Tandai soal'}</button>
      </article>
    `;
  }).join("");
  review.querySelectorAll("[data-review-bookmark-index]").forEach((button) => {
    const question = completedQuestions[Number(button.dataset.reviewBookmarkIndex)];
    if (!question) return;
    button.addEventListener("click", () =>
      toggleQuestionBookmark(
        question,
        getQuestionBookmarkSource(question, selectedTest, isCatSimulation),
        button
      ));
  });
  showScreen("result-view");
  $("leaderboard-submit-message").classList.remove("success");
  if (grade) {
    renderVerifiedTryout(grade, savedResult.duplicate);
  } else {
    showTryoutSaveError(saveError || new Error("Sesi tryout tidak dapat diverifikasi."), submission);
  }
}

function showToast(message) {
  const toast = $("toast");
  toast.textContent = message;
  toast.classList.remove("hidden");
  clearTimeout(showToast.timeout);
  showToast.timeout = setTimeout(() => toast.classList.add("hidden"), 4000);
}

async function restoreUserSession() {
  const hadPreviousSession = Boolean(currentUser());
  const loginRequested = window.location.pathname === "/login";
  try {
    const response = await fetch("/api/auth", { cache: "no-store" });
    const result = await readApiJson(response);
    if (!response.ok) throw new Error(result.error || `Sesi tidak dapat dipulihkan (${response.status}).`);
    if (!result.user || result.user.role !== "user") {
      clearAccountExpiryTimer();
      localStorage.removeItem(STORAGE.currentUser);
      localStorage.removeItem(STORAGE.currentName);
      localStorage.removeItem(STORAGE.currentValidity);
      localStorage.removeItem(STORAGE.currentExpiresAt);
      localStorage.removeItem(STORAGE.profilePhotoId);
      syncHeader();
      if (hadPreviousSession) {
        $("auth-message").textContent = "Sesi atau masa berlaku akun telah berakhir. Silakan login kembali.";
        showLogin();
      } else if (loginRequested) {
        showLogin();
      } else {
        showLanding();
      }
      return;
    }
    startUserSession(result.user);
  } catch (error) {
    console.error("Tidak dapat memulihkan sesi:", error);
    clearAccountExpiryTimer();
    localStorage.removeItem(STORAGE.currentUser);
    localStorage.removeItem(STORAGE.currentName);
    localStorage.removeItem(STORAGE.currentValidity);
    localStorage.removeItem(STORAGE.currentExpiresAt);
    localStorage.removeItem(STORAGE.profilePhotoId);
    syncHeader();
    showLogin();
    $("auth-message").textContent = error.message || "Sesi tidak dapat dipulihkan.";
  }
}

function initialize() {
  syncHeader();
  $("mobile-menu-toggle").addEventListener("click", () => {
    setMobileMenuOpen($("mobile-menu-toggle").getAttribute("aria-expanded") !== "true");
  });
  $("landing-nav").querySelectorAll("a, button").forEach((item) => item.addEventListener("click", closeMobileMenu));
  document.querySelectorAll("[data-package]").forEach((button) => {
    button.addEventListener("click", () => showPackageDetails(button.dataset.package));
  });
  $("package-dialog-close").addEventListener("click", () => $("package-dialog").close());
  $("package-dialog").addEventListener("click", (event) => {
    if (event.target === $("package-dialog")) $("package-dialog").close();
  });
  $("upgrade-dialog-close").addEventListener("click", () => $("upgrade-dialog").close());
  $("upgrade-dialog").addEventListener("click", (event) => {
    if (event.target === $("upgrade-dialog")) $("upgrade-dialog").close();
  });
  $("rank-up-close").addEventListener("click", () => $("rank-up-dialog").close());
  $("rank-up-confirm").addEventListener("click", () => $("rank-up-dialog").close());
  $("rank-up-dialog").addEventListener("click", (event) => {
    if (event.target === $("rank-up-dialog")) $("rank-up-dialog").close();
  });
  $("rank-info-open").addEventListener("click", () => $("rank-info-dialog").showModal());
  $("rank-info-close").addEventListener("click", () => $("rank-info-dialog").close());
  $("rank-info-dialog").addEventListener("click", (event) => {
    if (event.target === $("rank-info-dialog")) $("rank-info-dialog").close();
  });
  $("leaderboard-jump-cat").addEventListener("click", () => selectLeaderboardTable("cat"));
  $("leaderboard-jump-rank").addEventListener("click", () => selectLeaderboardTable("rank"));
  document.querySelectorAll(".upgrade-account-button").forEach((button) => {
    button.addEventListener("click", showUpgradeOptions);
  });
  $("starter-welcome-close").addEventListener("click", dismissStarterWelcome);
  $("starter-welcome-cta").addEventListener("click", showPricingFromStarterWelcome);
  $("starter-welcome-login").addEventListener("click", showLoginFromStarterWelcome);
  $("starter-welcome-dialog").addEventListener("click", (event) => {
    if (event.target === $("starter-welcome-dialog")) dismissStarterWelcome();
  });
  $("starter-welcome-dialog").addEventListener("close", () => {
    localStorage.setItem(STORAGE.starterWelcomeDismissed, "true");
  });
  $("landing-reviews-previous").addEventListener("click", () => showLandingReviewPage(landingReviewPage - 1));
  $("landing-reviews-next").addEventListener("click", () => showLandingReviewPage(landingReviewPage + 1));
  $("landing-reviews-section").addEventListener("mouseenter", () => { landingReviewCarouselPaused = true; });
  $("landing-reviews-section").addEventListener("mouseleave", () => { landingReviewCarouselPaused = false; });
  $("landing-reviews-section").addEventListener("focusin", () => { landingReviewCarouselPaused = true; });
  $("landing-reviews-section").addEventListener("focusout", (event) => {
    if (!$("landing-reviews-section").contains(event.relatedTarget)) landingReviewCarouselPaused = false;
  });
  window.addEventListener("resize", () => {
    const pageSize = window.matchMedia("(max-width: 800px)").matches ? 2 : 3;
    if (pageSize === landingReviewPageSize) return;
    const firstVisibleReview = landingReviewPage * landingReviewPageSize;
    landingReviewPageSize = pageSize;
    landingReviewPage = Math.floor(firstVisibleReview / pageSize);
    renderLandingReviewCarousel(renderReviewCard);
  });
  document.addEventListener("click", (event) => {
    if (!$("profile-menu").contains(event.target)) closeProfileMenu();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      closeMobileMenu();
      if (!$("profile-menu-panel").hidden) {
        closeProfileMenu();
        $("profile-menu-toggle").focus();
      }
    }
  });
  $("nav-start-test-button").addEventListener("click", showLogin);
  $("landing-login-button").addEventListener("click", showLogin);
  $("back-to-landing-button").addEventListener("click", showLanding);
  $("starter-back-button").addEventListener("click", returnToPricing);
  $("starter-register-tab").addEventListener("click", () => setStarterAuthMode("register"));
  $("starter-login-tab").addEventListener("click", () => setStarterAuthMode("login"));
  $("starter-register-form").addEventListener("submit", handleStarterRegister);
  $("starter-login-form").addEventListener("submit", handleStarterLogin);
  $("auth-form").addEventListener("submit", handleAuth);
  $("level-options").querySelectorAll("[data-test]").forEach((button) => {
    button.addEventListener("click", () => {
      selectedTest = button.dataset.test;
      $("level-options").querySelectorAll("[data-test]").forEach((item) => item.classList.toggle("selected", item === button));
      if (["1-day", "forever"].includes(currentValidity())) {
        selectedDifficulty = null;
        $("difficulty-options").querySelectorAll("[data-difficulty]").forEach((item) => {
          item.classList.remove("selected");
          item.setAttribute("aria-pressed", "false");
        });
      }
      updateSessionOptions();
    });
  });
  $("difficulty-options").querySelectorAll("[data-difficulty]").forEach((button) => {
    button.addEventListener("click", () => {
      selectedDifficulty = button.dataset.difficulty;
      $("difficulty-options").querySelectorAll("[data-difficulty]").forEach((item) => {
        const selected = item === button;
        item.classList.toggle("selected", selected);
        item.setAttribute("aria-pressed", String(selected));
      });
      updateSessionOptions();
    });
  });
  $("start-button").addEventListener("click", beginQuiz);
  $("question-bookmark-button").addEventListener("click", () => {
    const question = sessionQuestions[currentQuestion];
    if (question) {
      toggleQuestionBookmark(
        question,
        getQuestionBookmarkSource(question, selectedTest, isCatSimulation),
        $("question-bookmark-button")
      );
    }
  });
  $("cat-simulation-start").addEventListener("click", beginCatSimulation);
  $("profile-menu-toggle").addEventListener("click", toggleProfileMenu);
  $("profile-menu-open-profile").addEventListener("click", () => {
    closeProfileMenu();
    showProfile();
  });
  $("user-bottom-nav").addEventListener("click", (event) => {
    const button = event.target.closest("[data-nav-screen]");
    if (!button) return;
    const actions = {
      "dashboard-view": showDashboard,
      "practice-view": showPractice,
      "simulation-view": showSimulation,
      "analysis-view": showAnalysis,
      "saved-questions-view": showSavedQuestions,
      "profile-view": showProfile
    };
    if (actions[button.dataset.navScreen]) actions[button.dataset.navScreen]();
  });
  $("analysis-unlock-button").addEventListener("click", () => {
    if (isStarterExpired()) showUpgradeOptions();
    else showPackageDetails("victory");
  });
  $("analysis-content").addEventListener("click", (event) => {
    const button = event.target.closest("[data-analysis-practice]");
    if (!button) return;
    showPractice();
    openPracticeSubject(button.dataset.analysisPractice);
  });
  $("home-cat-rank-action").addEventListener("click", () => {
    if (isStarterExpired()) {
      showUpgradeOptions();
      return;
    }
    if (currentValidity() === "1-day") {
      showPackageDetails("tempur");
      return;
    }
    showSimulation();
    $("cat-simulation-title").scrollIntoView({ behavior: "smooth", block: "center" });
  });
  $("home-xp-rank-action").addEventListener("click", showPractice);
  $("practice-subject-picker").addEventListener("click", (event) => {
    const button = event.target.closest("[data-practice-subject]");
    if (button) openPracticeSubject(button.dataset.practiceSubject);
  });
  $("practice-levels").addEventListener("click", (event) => {
    const button = event.target.closest("[data-learning-level]");
    if (button && !button.disabled) openLearningLevel(selectedPracticeSubject, Number(button.dataset.learningLevel));
  });
  $("practice-subjects-back").addEventListener("click", showPractice);
  $("tiu-learning-content").addEventListener("click", handleTiuLearningAction);
  $("tiu-learning-back").addEventListener("click", returnToPracticeLevels);
  $("profile-form").addEventListener("submit", updateProfileName);
  $("bug-report-form").addEventListener("submit", submitBugReport);
  $("bug-report-dialog-close").addEventListener("click", () => $("bug-report-dialog").close());
  $("bug-report-dialog").addEventListener("click", (event) => {
    if (event.target === $("bug-report-dialog")) $("bug-report-dialog").close();
  });
  $("attendance-checkin").addEventListener("click", submitDailyAttendance);
  $("profile-photo-button").addEventListener("click", () => $("profile-photo-input").click());
  $("profile-photo-input").addEventListener("change", handleProfilePhotoChange);
  $("profile-logout-button").addEventListener("click", logoutUser);
  $("open-reviews-button").addEventListener("click", showReviews);
  $("reviews-home-button").addEventListener("click", showDashboard);
  $("review-form").addEventListener("submit", handleReviewSubmit);
  $("review-form").querySelectorAll('input[name="review-rating"]').forEach((input) => {
    input.addEventListener("change", () => updateStarRating(Number(input.value)));
  });
  $("next-button").addEventListener("click", () => { currentQuestion += 1; renderQuestion(); });
  $("previous-button").addEventListener("click", () => { currentQuestion = Math.max(0, currentQuestion - 1); renderQuestion(); });
  $("cat-section-navigation").addEventListener("click", (event) => {
    const button = event.target.closest("[data-cat-section]");
    if (button) navigateToCatSection(button.dataset.catSection);
  });
  $("submit-button").addEventListener("click", () => {
    const unanswered = answers.filter((answer) => answer === null).length;
    if (unanswered && !window.confirm(`Masih ada ${unanswered} soal belum dijawab. Selesaikan tryout sekarang?`)) return;
    finishQuiz();
  });
  $("xp-result-retry-button").addEventListener("click", retryTryoutSave);
  $("quit-button").addEventListener("click", () => {
    if (window.confirm("Keluar dari sesi? Jawabanmu yang belum dikirim tidak akan disimpan.")) {
      clearInterval(timerId);
      showDashboard();
    }
  });
  $("home-button").addEventListener("click", showDashboard);
  $("print-certificate-button").addEventListener("click", printCertificate);
  window.addEventListener("afterprint", () => $("certificate-page").classList.add("hidden"));
  $("logout-button").addEventListener("click", logoutUser);
  document.querySelectorAll("[data-home]").forEach((element) => element.addEventListener("click", (event) => {
    event.preventDefault();
    if (currentUser()) showDashboard();
    else showLanding();
  }));
  showScreen("landing-view");
  restoreUserSession();
}

initialize();
