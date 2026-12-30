/**
 * osu!mania-inspired timing judgment, combo, accuracy, and grade engine.
 */

export const TIMING_WINDOWS = {
  PERFECT: 45, // <= 45ms -> 300 pts
  GOOD: 95,    // <= 95ms -> 100 pts
  MISS: 140,   // > 140ms -> auto-miss (0 pts)
};

export const POINTS = {
  PERFECT: 300,
  GOOD: 100,
  MISS: 0,
};

export function createInitialStats(totalNotes = 0) {
  return {
    totalNotes,
    score: 0,
    combo: 0,
    maxCombo: 0,
    perfectCount: 0,
    goodCount: 0,
    missCount: 0,
    accuracy: 100,
    grade: 'SS',
  };
}

export function calculateAccuracy(perfectCount, goodCount, totalNotes) {
  if (!totalNotes || totalNotes <= 0) return 100;
  const maxPoints = totalNotes * POINTS.PERFECT;
  const earned = perfectCount * POINTS.PERFECT + goodCount * POINTS.GOOD;
  return Number(((earned / maxPoints) * 100).toFixed(2));
}

export function calculateLiveAccuracy(perfectCount, goodCount, missCount) {
  const judged = perfectCount + goodCount + missCount;
  if (judged === 0) return 100;
  return calculateAccuracy(perfectCount, goodCount, judged);
}

export function calculateGrade(accuracy) {
  if (accuracy >= 100) return 'SS';
  if (accuracy >= 95) return 'S';
  if (accuracy >= 90) return 'A';
  if (accuracy >= 80) return 'B';
  if (accuracy >= 70) return 'C';
  return 'D';
}

export function evaluateHitTiming(absDeltaMs) {
  if (absDeltaMs <= TIMING_WINDOWS.PERFECT) return 'PERFECT';
  if (absDeltaMs <= TIMING_WINDOWS.GOOD) return 'GOOD';
  if (absDeltaMs <= TIMING_WINDOWS.MISS) return 'MISS';
  return null;
}

export function applyJudgment(stats, judgment) {
  let { score, combo, maxCombo, perfectCount, goodCount, missCount, totalNotes } = stats;

  if (judgment === 'PERFECT') {
    perfectCount += 1;
    combo += 1;
    score += POINTS.PERFECT;
  } else if (judgment === 'GOOD') {
    goodCount += 1;
    combo += 1;
    score += POINTS.GOOD;
  } else if (judgment === 'MISS') {
    missCount += 1;
    combo = 0;
  }

  if (combo > maxCombo) {
    maxCombo = combo;
  }

  const accuracy = calculateLiveAccuracy(perfectCount, goodCount, missCount);
  const grade = calculateGrade(accuracy);

  return {
    totalNotes,
    score,
    combo,
    maxCombo,
    perfectCount,
    goodCount,
    missCount,
    accuracy,
    grade,
  };
}

export function finalizeStats(stats) {
  const accuracy = calculateAccuracy(
    stats.perfectCount,
    stats.goodCount,
    stats.totalNotes
  );
  return {
    ...stats,
    accuracy,
    grade: calculateGrade(accuracy),
  };
}
