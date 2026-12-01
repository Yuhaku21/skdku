const { redisCommand } = require("./redis");

const QUESTION_BANKS = {
  TIU: require("../question.json"),
  TKP: require("../tkp.json"),
  TWK: require("../twk.json")
};
const QUESTION_BANK_KEYS = {
  tryout: "ruangskd:questions:tryout",
  cat: "ruangskd:questions:cat"
};
const QUESTION_IMAGE_KEYS = {
  tryout: "ruangskd:questions:images:tryout",
  cat: "ruangskd:questions:images:cat"
};
const SUBJECTS = ["TIU", "TKP", "TWK"];

function isRecord(value) {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

async function getUploadedQuestions(collection, subject) {
  const key = QUESTION_BANK_KEYS[collection];
  if (!key || !SUBJECTS.includes(subject)) {
    throw new Error("Kategori bank soal tidak valid.");
  }
  const stored = await redisCommand(["HGET", key, subject]);
  if (!stored) return [];
  let questions;
  try {
    questions = JSON.parse(stored);
  } catch {
    throw new Error(`Data bank soal ${collection}/${subject} di database tidak valid.`);
  }
  if (!Array.isArray(questions) || questions.some((question) => !isRecord(question))) {
    throw new Error(`Data bank soal ${collection}/${subject} di database tidak valid.`);
  }
  return questions;
}

async function getQuestionBank(collection, subject) {
  if (!SUBJECTS.includes(subject)) {
    throw new Error("Kategori bank soal tidak valid.");
  }
  return [
    ...QUESTION_BANKS[subject],
    ...await getUploadedQuestions(collection, subject)
  ];
}

module.exports = {
  QUESTION_BANKS,
  QUESTION_BANK_KEYS,
  QUESTION_IMAGE_KEYS,
  SUBJECTS,
  getQuestionBank,
  getUploadedQuestions,
  isRecord
};
