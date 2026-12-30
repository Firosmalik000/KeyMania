export const DIFFICULTIES = ['Beginner', 'Intermediate', 'Advanced'];

export function inferDifficulty(song = {}) {
  if (DIFFICULTIES.includes(song.difficulty)) return song.difficulty;

  const bpm = Number(song.bpm || 120);
  const noteCount = Number(song.notes?.length || song.note_count || 0);
  const durationSeconds = Number(song.durationMs || song.duration_ms || 0) / 1000;
  const density = durationSeconds > 0 ? noteCount / durationSeconds : 0;

  if (bpm >= 150 || density >= 5) return 'Advanced';
  if (bpm >= 110 || density >= 3) return 'Intermediate';
  return 'Beginner';
}
