import { midiToNoteName } from './midiParser';

const LESSON_DEFINITIONS = [
  {
    id: 'middle-c',
    title: 'Find Middle C',
    description: 'Build confidence locating middle C with your right thumb.',
    notes: [60, 60, 60, 60, 60, 60],
    stepMs: 800,
  },
  {
    id: 'five-finger',
    title: 'Five-Finger Position',
    description: 'Play C–D–E–F–G and return with relaxed fingers.',
    notes: [60, 62, 64, 65, 67, 65, 64, 62, 60],
    stepMs: 600,
  },
  {
    id: 'first-chords',
    title: 'First Chord Progression',
    description: 'Practice the C → G → Am → F chord shapes.',
    chords: [
      [60, 64, 67],
      [67, 71, 74],
      [69, 72, 76],
      [65, 69, 72],
    ],
    stepMs: 1200,
  },
];

export const LESSONS = LESSON_DEFINITIONS.map(({ id, title, description }) => ({
  id,
  title,
  description,
}));

export function createLessonSong(lessonId) {
  const definition = LESSON_DEFINITIONS.find((lesson) => lesson.id === lessonId) || LESSON_DEFINITIONS[0];
  const notes = [];
  let index = 0;
  const leadInMs = 1200;

  if (definition.notes) {
    definition.notes.forEach((midi, step) => {
      const timeMs = leadInMs + step * definition.stepMs;
      notes.push({
        id: `lesson-${definition.id}-${index++}`,
        midi,
        name: midiToNoteName(midi),
        timeMs,
        durationMs: Math.round(definition.stepMs * 0.75),
        velocity: 0.8,
        hand: 'right',
      });
    });
  } else {
    definition.chords.forEach((chord, step) => {
      const timeMs = leadInMs + step * definition.stepMs;
      chord.forEach((midi) => {
        notes.push({
          id: `lesson-${definition.id}-${index++}`,
          midi,
          name: midiToNoteName(midi),
          timeMs,
          durationMs: Math.round(definition.stepMs * 0.8),
          velocity: 0.78,
          hand: 'right',
        });
      });
    });
  }

  const durationMs = Math.max(...notes.map((note) => note.timeMs + note.durationMs), 0) + 1200;

  return {
    id: `lesson-${definition.id}`,
    title: `Lesson: ${definition.title}`,
    artist: 'KeyMania Lessons',
    bpm: Math.round(60000 / definition.stepMs),
    durationMs,
    notes,
    difficulty: 'Beginner',
  };
}
