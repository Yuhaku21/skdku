const { getSession } = require("../lib/session");
const { redisCommand } = require("../lib/redis");
const { sendJson } = require("../lib/http");
const {
  QUESTION_BANK_KEYS,
  QUESTION_IMAGE_KEYS,
  SUBJECTS,
  getQuestionBank,
  getUploadedQuestions,
  isRecord
} = require("../lib/question-bank");

const DIFFICULTIES = ["mudah", "menengah", "sulit"];
const MAX_BODY_BYTES = 1024 * 1024;
const MAX_FIGURAL_BODY_BYTES = 2 * 1024 * 1024;
const MAX_IMAGE_BYTES = 120 * 1024;
const MAX_QUESTIONS_PER_IMPORT = 300;
const ALLOWED_SHAPES = new Set(["circle", "square", "triangle", "diamond", "pentagon", "star"]);
const FIGURAL_QUESTION_COUNT = 5;
const APPEND_QUESTIONS_SCRIPT = [
  "local existingJson = redis.call('HGET', KEYS[1], ARGV[1])",
  "local existing = existingJson and cjson.decode(existingJson) or {}",
  "local incoming = cjson.decode(ARGV[2])",
  "local seen = {}",
  "for _, question in ipairs(existing) do seen[question.id] = true end",
  "for _, question in ipairs(incoming) do",
  "  if seen[question.id] then return -1 end",
  "  seen[question.id] = true",
  "end",
  "for _, question in ipairs(incoming) do table.insert(existing, question) end",
  "redis.call('HSET', KEYS[1], ARGV[1], cjson.encode(existing))",
  "local images = cjson.decode(ARGV[3])",
  "for field, image in pairs(images) do redis.call('HSET', KEYS[2], field, image) end",
  "return #incoming"
].join("\n");
const APPEND_FIGURAL_TO_BOTH_SCRIPT = [
  "local incoming = cjson.decode(ARGV[2])",
  "local images = cjson.decode(ARGV[3])",
  "local updates = {}",
  "local function sameArray(left, right)",
  "  if type(left) ~= 'table' or type(right) ~= 'table' or #left ~= #right then return false end",
  "  for index, value in ipairs(left) do if value ~= right[index] then return false end end",
  "  return true",
  "end",
  "local function sameQuestion(left, right)",
  "  return left.id == right.id and left.category == right.category",
  "    and left.difficulty == right.difficulty and left.question == right.question",
  "    and left.answer == right.answer and left.explanation == right.explanation",
  "    and sameArray(left.options, right.options)",
  "    and left.questionImage == right.questionImage",
  "    and sameArray(left.optionImages, right.optionImages)",
  "end",
  "for _, keyIndex in ipairs({1, 3}) do",
  "  local existingJson = redis.call('HGET', KEYS[keyIndex], ARGV[1])",
  "  local existing = existingJson and cjson.decode(existingJson) or {}",
  "  local found = false",
  "  for _, savedQuestion in ipairs(existing) do",
  "    if savedQuestion.id == incoming[1].id then",
  "      if not sameQuestion(savedQuestion, incoming[1]) then return -2 end",
  "      for field, image in pairs(images) do",
  "        if redis.call('HGET', KEYS[keyIndex + 1], field) ~= image then return -2 end",
  "      end",
  "      found = true",
  "      break",
  "    end",
  "  end",
  "  if not found then",
  "    for _, question in ipairs(incoming) do table.insert(existing, question) end",
  "    updates[keyIndex] = cjson.encode(existing)",
  "  end",
  "end",
  "for keyIndex, questionsJson in pairs(updates) do",
  "  redis.call('HSET', KEYS[keyIndex], ARGV[1], questionsJson)",
  "  for field, image in pairs(images) do redis.call('HSET', KEYS[keyIndex + 1], field, image) end",
  "end",
  "return #incoming"
].join("\n");

function inputError(message, statusCode = 400) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

function readRequestUrl(request) {
  return new URL(request.url || "/api/question-bank", `http://${request.headers.host || "localhost"}`);
}

function validateShapeArray(value) {
  return Array.isArray(value) && value.length > 0 && value.length <= 10
    && value.every((shape) => typeof shape === "string" && ALLOWED_SHAPES.has(shape))
    ? value
    : null;
}

function validateQuestion(question, subject, collection) {
  if (!isRecord(question)
    || typeof question.id !== "string" || !/^[A-Za-z0-9._-]{1,80}$/.test(question.id)
    || typeof question.category !== "string" || !question.category.trim() || question.category.length > 100
    || !DIFFICULTIES.includes(question.difficulty)
    || typeof question.question !== "string" || !question.question.trim() || question.question.length > 5000
    || !Array.isArray(question.options) || question.options.length < 2 || question.options.length > 6
    || question.options.some((option) => typeof option !== "string" || !option.trim() || option.length > 1000)
    || !Number.isSafeInteger(question.answer) || question.answer < 0 || question.answer >= question.options.length
    || typeof question.explanation !== "string" || question.explanation.length > 5000) {
    throw inputError(`Format soal ${question && typeof question.id === "string" ? question.id : ""} tidak valid. Periksa id, category, difficulty, question, options, answer, dan explanation.`);
  }

  const normalized = {
    id: question.id,
    category: question.category.trim(),
    difficulty: question.difficulty,
    question: question.question.trim(),
    options: question.options.map((option) => option.trim()),
    answer: question.answer,
    explanation: question.explanation.trim()
  };
  if (question.figureSequence !== undefined || question.figureOptions !== undefined) {
    const sequence = validateShapeArray(question.figureSequence);
    const options = Array.isArray(question.figureOptions)
      && question.figureOptions.length === question.options.length
      ? question.figureOptions.map((option) => validateShapeArray(option))
      : null;
    if (!sequence || !options || options.some((option) => !option)) {
      throw inputError(`Data gambar soal ${question.id} tidak valid.`);
    }
    if (subject !== "TIU") throw inputError("Soal figural hanya dapat dimasukkan ke kategori TIU.");
    normalized.figureSequence = sequence;
    normalized.figureOptions = options;
  }
  if (question.questionImage !== undefined || question.optionImages !== undefined) {
    if (subject !== "TIU"
      || question.category !== "PENALARAN FIGURAL"
      || question.questionImage !== true
      || !Array.isArray(question.optionImages)
      || question.optionImages.length !== question.options.length
      || question.optionImages.some((hasImage) => hasImage !== true)) {
      throw inputError("Gambar hanya didukung untuk soal TIU figural dengan satu gambar soal dan gambar pada setiap opsi.");
    }
    normalized.questionImage = true;
    normalized.optionImages = question.optionImages;
  }
  return normalized;
}

function getQuestionImageUrl(collection, subject, id, slot) {
  const parameters = new URLSearchParams({ collection, subject, id, slot });
  return `/api/question-image?${parameters.toString()}`;
}

function attachQuestionImageUrls(question, collection, subject) {
  const result = { ...question };
  if (question.questionImage === true) {
    result.questionImage = getQuestionImageUrl(collection, subject, question.id, "question");
  }
  if (Array.isArray(question.optionImages)) {
    result.optionImages = question.optionImages.map((hasImage, index) => hasImage
      ? getQuestionImageUrl(collection, subject, question.id, `option-${index}`)
      : null);
  }
  return result;
}

async function listUploadedQuestions(request, response, session) {
  if (!session || !["user", "admin"].includes(session.role)) {
    sendJson(response, 401, { error: "Masuk terlebih dahulu untuk memuat bank soal." });
    return;
  }
  const url = readRequestUrl(request);
  const collection = url.searchParams.get("collection");
  const subject = url.searchParams.get("subject");
  if (!Object.prototype.hasOwnProperty.call(QUESTION_BANK_KEYS, collection)
    || !SUBJECTS.includes(subject)) {
    sendJson(response, 400, { error: "Kategori dan subtes bank soal tidak valid." });
    return;
  }
  const questions = (await getUploadedQuestions(collection, subject))
    .map((question) => attachQuestionImageUrls(question, collection, subject));
  sendJson(response, 200, { collection, subject, questions });
}

async function saveQuestions(collection, subject, questions, images = {}) {
  const existingQuestions = await getQuestionBank(collection, subject);
  const existingIds = new Set(existingQuestions.map((question) => question.id));
  const duplicate = questions.find((question) => existingIds.has(question.id));
  if (duplicate) {
    throw inputError(`ID soal ${duplicate.id} sudah digunakan di bank ${collection.toUpperCase()} ${subject}.`, 409);
  }
  const storedCount = await redisCommand([
    "EVAL",
    APPEND_QUESTIONS_SCRIPT,
    2,
    QUESTION_BANK_KEYS[collection],
    QUESTION_IMAGE_KEYS[collection],
    subject,
    JSON.stringify(questions),
    JSON.stringify(images)
  ]);
  if (Number(storedCount) === -1) {
    throw inputError("ID soal bentrok dengan impor lain. Muat ulang bank lalu coba lagi.", 409);
  }
  if (Number(storedCount) !== questions.length) {
    throw new Error("Jumlah soal yang tersimpan tidak sesuai dengan file impor.");
  }
}

async function saveFiguralQuestionToBothBanks(question, images) {
  const storedCount = await redisCommand([
    "EVAL",
    APPEND_FIGURAL_TO_BOTH_SCRIPT,
    4,
    QUESTION_BANK_KEYS.tryout,
    QUESTION_IMAGE_KEYS.tryout,
    QUESTION_BANK_KEYS.cat,
    QUESTION_IMAGE_KEYS.cat,
    "TIU",
    JSON.stringify([question]),
    JSON.stringify(images)
  ]);
  if (Number(storedCount) === -2) {
    throw inputError(`ID soal ${question.id} sudah digunakan dengan isi atau gambar yang berbeda.`, 409);
  }
  if (Number(storedCount) !== 1) {
    throw new Error("Jumlah soal figural yang tersimpan tidak sesuai.");
  }
}

async function importQuestions(request, response, session) {
  if (!session || session.role !== "admin") {
    sendJson(response, 401, { error: "Hanya admin yang dapat mengimpor bank soal." });
    return;
  }
  if (!/^application\/json(?:\s*;|$)/i.test(request.headers["content-type"] || "")) {
    throw inputError("Gunakan Content-Type application/json.");
  }
  const payload = request.body;
  if (!isRecord(payload) || Buffer.byteLength(JSON.stringify(payload), "utf8") > MAX_BODY_BYTES) {
    throw inputError("File JSON tidak valid atau ukurannya melebihi 1 MB.");
  }
  const { collection, subject, questions } = payload;
  if (!Object.prototype.hasOwnProperty.call(QUESTION_BANK_KEYS, collection)
    || !SUBJECTS.includes(subject) || !Array.isArray(questions)
    || questions.length < 1 || questions.length > MAX_QUESTIONS_PER_IMPORT) {
    throw inputError("Pilih kategori dan subtes yang valid. Satu impor harus berisi 1–300 soal.");
  }

  const normalizedQuestions = questions.map((question) => validateQuestion(question, subject, collection));
  if (normalizedQuestions.some((question) =>
    question.questionImage !== undefined || question.optionImages !== undefined)) {
    throw inputError("Soal dengan gambar asli harus ditambahkan melalui formulir Soal TIU Figural.");
  }
  const incomingIds = new Set();
  for (const question of normalizedQuestions) {
    if (incomingIds.has(question.id)) throw inputError(`ID soal ${question.id} muncul lebih dari satu kali di file JSON.`);
    incomingIds.add(question.id);
  }

  await saveQuestions(collection, subject, normalizedQuestions);
  sendJson(response, 201, {
    success: true,
    collection,
    subject,
    importedCount: normalizedQuestions.length
  });
}

function validateImage(image, slot) {
  if (!isRecord(image) || image.mimeType !== "image/webp" || typeof image.data !== "string"
    || !/^[A-Za-z0-9+/]+={0,2}$/.test(image.data)) {
    throw inputError(`Gambar ${slot} tidak valid. Unggah gambar PNG/JPG/WebP yang bisa diproses browser.`);
  }
  const bytes = Buffer.from(image.data, "base64");
  if (!bytes.length || bytes.length > MAX_IMAGE_BYTES || bytes.toString("base64") !== image.data
    || bytes.toString("ascii", 0, 4) !== "RIFF" || bytes.toString("ascii", 8, 12) !== "WEBP") {
    throw inputError(`Gambar ${slot} harus berformat WebP dan maksimal 120 KB setelah kompresi.`);
  }
  return JSON.stringify({ mimeType: "image/webp", data: image.data });
}

async function importFiguralQuestion(request, response, session) {
  if (!session || session.role !== "admin") {
    sendJson(response, 401, { error: "Hanya admin yang dapat mengimpor soal figural." });
    return;
  }
  if (!/^application\/json(?:\s*;|$)/i.test(request.headers["content-type"] || "")) {
    throw inputError("Gunakan Content-Type application/json.");
  }
  const payload = request.body;
  if (!isRecord(payload) || Buffer.byteLength(JSON.stringify(payload), "utf8") > MAX_FIGURAL_BODY_BYTES) {
    throw inputError("Data soal figural tidak valid atau terlalu besar.");
  }
  if ((payload.collection !== "both"
    && !Object.prototype.hasOwnProperty.call(QUESTION_BANK_KEYS, payload.collection)) || payload.subject !== "TIU"
    || !isRecord(payload.question) || !isRecord(payload.images)
    || !Array.isArray(payload.images.options)
    || payload.images.options.length !== FIGURAL_QUESTION_COUNT) {
    throw inputError("Soal gambar hanya dapat ditambahkan ke bank TIU dengan lima gambar opsi.");
  }
  const imageFields = {};
  imageFields[`TIU:${payload.question.id}:question`] = validateImage(payload.images.question, "soal");
  for (let index = 0; index < FIGURAL_QUESTION_COUNT; index += 1) {
    imageFields[`TIU:${payload.question.id}:option-${index}`] =
      validateImage(payload.images.options[index], `opsi ${index + 1}`);
  }

  const question = {
    ...payload.question,
    category: "PENALARAN FIGURAL",
    questionImage: true,
    optionImages: Array(FIGURAL_QUESTION_COUNT).fill(true)
  };
  const collection = payload.collection;
  const validationCollection = collection === "both" ? "tryout" : collection;
  const normalizedQuestion = validateQuestion(question, "TIU", validationCollection);
  if (collection === "both") {
    await saveFiguralQuestionToBothBanks(normalizedQuestion, imageFields);
  } else {
    await saveQuestions(collection, "TIU", [normalizedQuestion], imageFields);
  }
  sendJson(response, 201, {
    success: true,
    collection,
    subject: "TIU",
    importedCount: 1
  });
}

module.exports = async function questionBankHandler(request, response) {
  try {
    const session = await getSession(request);
    if (request.method === "GET") {
      await listUploadedQuestions(request, response, session);
      return;
    }
    if (request.method === "POST") {
      if (request.body && request.body.action === "import-figural") {
        await importFiguralQuestion(request, response, session);
        return;
      }
      await importQuestions(request, response, session);
      return;
    }
    response.setHeader("Allow", "GET, POST");
    sendJson(response, 405, { error: "Metode tidak diizinkan." });
  } catch (error) {
    if (error.statusCode && error.statusCode < 600) {
      sendJson(response, error.statusCode, { error: error.message });
      return;
    }
    console.error("API bank soal gagal:", error);
    sendJson(response, 500, { error: "Bank soal tidak dapat diproses saat ini." });
  }
};
