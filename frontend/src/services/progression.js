const STORAGE_KEY = 'keymania_player_progress_v1';
export const DAILY_GOAL_MINUTES = 10;

function todayKey() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`;
}

function yesterdayKey() {
  const date = new Date();
  date.setDate(date.getDate() - 1);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(
    date.getDate()
  ).padStart(2, '0')}`;
}

export function createInitialProgression() {
  return {
    xp: 0,
    level: 1,
    streak: 0,
    dailyGoalMinutes: DAILY_GOAL_MINUTES,
    practicedMinutesToday: 0,
    practiceDate: todayKey(),
    songs: {},
  };
}

export function loadProgression() {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    const profile = { ...createInitialProgression(), ...(stored || {}) };
    if (profile.practiceDate !== todayKey()) {
      profile.practicedMinutesToday = 0;
      profile.practiceDate = todayKey();
    }
    return profile;
  } catch {
    return createInitialProgression();
  }
}

function levelFromXp(xp) {
  return Math.max(1, Math.floor(Math.sqrt(Math.max(0, xp) / 100)) + 1);
}

function starsFromAccuracy(accuracy) {
  if (accuracy >= 95) return 3;
  if (accuracy >= 85) return 2;
  if (accuracy >= 70) return 1;
  return 0;
}

export function awardSession(profile, session) {
  const today = todayKey();
  const previous = profile.practiceDate === today ? profile : {
    ...profile,
    practicedMinutesToday: 0,
    practiceDate: today,
  };
  const previousSong = previous.songs[session.songId] || {
    stars: 0,
    mastery: 0,
    bestAccuracy: 0,
    bestScore: 0,
    plays: 0,
  };
  const stars = starsFromAccuracy(session.accuracy);
  const xpEarned = Math.max(10, Math.round(50 + session.accuracy * 0.5 + stars * 25));
  const practicedMinutes = Math.max(1, Math.ceil((session.durationMs || 0) / 60000));
  const lastPractice = previous.lastPracticeDate;
  const streak = lastPractice === today
    ? previous.streak
    : lastPractice === yesterdayKey()
      ? previous.streak + 1
      : 1;
  const next = {
    ...previous,
    xp: previous.xp + xpEarned,
    streak,
    lastPracticeDate: today,
    practicedMinutesToday: Math.min(
      previous.dailyGoalMinutes,
      previous.practicedMinutesToday + practicedMinutes
    ),
    songs: {
      ...previous.songs,
      [session.songId]: {
        stars: Math.max(previousSong.stars, stars),
        mastery: Math.max(previousSong.mastery, Number(session.accuracy.toFixed(1))),
        bestAccuracy: Math.max(previousSong.bestAccuracy, session.accuracy),
        bestScore: Math.max(previousSong.bestScore, session.score),
        plays: previousSong.plays + 1,
      },
    },
  };
  next.level = levelFromXp(next.xp);

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Progress remains available for this session even when storage is unavailable.
  }

  return { profile: next, xpEarned, stars, songProgress: next.songs[session.songId] };
}
