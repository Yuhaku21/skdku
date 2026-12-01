const RANKS = [
  { name: "Rookie", minXp: 0 },
  { name: "Explorer", minXp: 500 },
  { name: "Scholar", minXp: 1500 },
  { name: "Achiever", minXp: 3500 },
  { name: "Elite", minXp: 7000 },
  { name: "Grandmaster", minXp: 12000 },
  { name: "Luminary", minXp: 20000 }
];
const CAT_MAX_SCORE = 550;

function getRankProgress(totalXp) {
  if (!Number.isSafeInteger(totalXp) || totalXp < 0) {
    throw new Error("Total XP tidak valid.");
  }
  let rankIndex = 0;
  for (let index = 1; index < RANKS.length; index += 1) {
    if (totalXp < RANKS[index].minXp) break;
    rankIndex = index;
  }
  const currentRank = RANKS[rankIndex];
  const nextRank = RANKS[rankIndex + 1] || null;
  return {
    currentRank,
    nextRank,
    remainingXp: nextRank ? nextRank.minXp - totalXp : 0,
    progressPercent: nextRank ? Math.min(100, Math.floor((totalXp / nextRank.minXp) * 100)) : 100,
    isMaxRank: nextRank === null
  };
}

function getXpForScore(scorePercent) {
  if (!Number.isFinite(scorePercent) || scorePercent < 0 || scorePercent > 100) {
    throw new Error("Persentase nilai tryout tidak valid.");
  }
  return scorePercent >= 70 ? 50 : 10;
}

function calculateTryoutResult(test, questions, answers) {
  if (!Array.isArray(questions) || !questions.length || !Array.isArray(answers)
    || questions.length !== answers.length) {
    throw new Error("Jawaban tryout tidak lengkap atau tidak valid.");
  }
  const isCat = test === "CAT";
  if (!isCat && !["TIU", "TKP", "TWK"].includes(test)) {
    throw new Error("Jenis tryout tidak valid.");
  }

  const scores = isCat ? { TWK: 0, TIU: 0, TKP: 0 } : null;
  let correct = 0;
  let answeredCount = 0;
  questions.forEach((question, index) => {
    const answer = answers[index];
    if (!Number.isSafeInteger(question.answer) || !Number.isSafeInteger(question.optionCount)
      || question.optionCount < 2 || question.answer < 0 || question.answer >= question.optionCount) {
      throw new Error("Kunci jawaban tryout tidak valid.");
    }
    if (answer !== null) {
      if (!Number.isSafeInteger(answer) || answer < 0 || answer >= question.optionCount) {
        throw new Error("Pilihan jawaban tryout tidak valid.");
      }
      answeredCount += 1;
    }
    if (answer === question.answer) correct += 1;
    if (isCat && answer !== null) {
      if (!Object.prototype.hasOwnProperty.call(scores, question.test)) {
        throw new Error("Jenis soal simulasi CAT tidak valid.");
      }
      if (question.test === "TKP") scores.TKP += answer === question.answer ? 5 : 1;
      else if (answer === question.answer) scores[question.test] += 5;
    }
  });

  const score = isCat
    ? Object.values(scores).reduce((total, sectionScore) => total + sectionScore, 0)
    : Math.round((correct / questions.length) * 100);
  const maxScore = isCat ? CAT_MAX_SCORE : 100;
  return {
    score,
    maxScore,
    scorePercent: Math.round((score / maxScore) * 100),
    correct,
    questionCount: questions.length,
    answeredCount,
    ...(isCat ? { scores } : {})
  };
}

module.exports = { RANKS, calculateTryoutResult, getRankProgress, getXpForScore };
