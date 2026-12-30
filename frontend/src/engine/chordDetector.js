/**
 * Real-time chord symbol detector from currently held MIDI notes (3+ keys).
 */

const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

// Ordered by most common / unambiguous chord shapes first
const CHORD_PATTERNS = [
  { suffix: '', intervals: [0, 4, 7] },           // Major triad
  { suffix: 'm', intervals: [0, 3, 7] },          // Minor triad
  { suffix: '7', intervals: [0, 4, 7, 10] },      // Dominant 7th
  { suffix: 'maj7', intervals: [0, 4, 7, 11] },   // Major 7th
  { suffix: 'm7', intervals: [0, 3, 7, 10] },     // Minor 7th
  { suffix: 'dim', intervals: [0, 3, 6] },        // Diminished
  { suffix: 'dim7', intervals: [0, 3, 6, 9] },    // Diminished 7th
  { suffix: 'm7b5', intervals: [0, 3, 6, 10] },   // Half-diminished
  { suffix: 'aug', intervals: [0, 4, 8] },        // Augmented
  { suffix: 'sus4', intervals: [0, 5, 7] },       // Suspended 4th
  { suffix: 'sus2', intervals: [0, 2, 7] },       // Suspended 2nd
  { suffix: '6', intervals: [0, 4, 7, 9] },       // Major 6th
  { suffix: 'm6', intervals: [0, 3, 7, 9] },      // Minor 6th
  { suffix: 'add9', intervals: [0, 2, 4, 7] },    // Add 9
];

/**
 * Detect a chord name from a Set or Array of MIDI note numbers.
 * Returns null if fewer than 3 distinct pitch classes are held.
 */
export function detectChord(activeNotes) {
  if (!activeNotes) return null;
  const midiList = Array.from(activeNotes).sort((a, b) => a - b);
  if (midiList.length < 3) return null;

  const bassPitch = midiList[0] % 12;
  const pitchClasses = Array.from(new Set(midiList.map((m) => m % 12)));
  if (pitchClasses.length < 3) return null;

  const pitchSet = new Set(pitchClasses);

  // Try bass note as root first (root-position preference), then other pitch classes
  const candidateRoots = [
    bassPitch,
    ...pitchClasses.filter((p) => p !== bassPitch),
  ];

  for (const root of candidateRoots) {
    for (const pattern of CHORD_PATTERNS) {
      if (pattern.intervals.length !== pitchClasses.length) continue;
      const matches = pattern.intervals.every((iv) => pitchSet.has((root + iv) % 12));
      if (matches) {
        const rootName = NOTE_NAMES[root];
        if (root !== bassPitch) {
          return `${rootName}${pattern.suffix}/${NOTE_NAMES[bassPitch]}`;
        }
        return `${rootName}${pattern.suffix}`;
      }
    }
  }

  return null;
}
