import { Midi } from '@tonejs/midi';
import { MAX_MIDI, MIN_MIDI } from './midiInput';

const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

export function midiToNoteName(midi) {
  const octave = Math.floor(midi / 12) - 1;
  const pitch = NOTE_NAMES[midi % 12];
  return `${pitch}${octave}`;
}

function clampTo61KeyRange(midi) {
  let n = midi;
  while (n < MIN_MIDI) n += 12;
  while (n > MAX_MIDI) n -= 12;
  return n;
}

/**
 * Parse a .mid ArrayBuffer into normalized KeyMania song data.
 */
export function parseMidiBuffer(arrayBuffer, fallbackTitle = 'Untitled MIDI') {
  const midi = new Midi(arrayBuffer);
  const bpm = Math.round(midi.header.tempos[0]?.bpm || 120);
  const nonEmptyTracks = midi.tracks.filter((t) => t.notes && t.notes.length > 0);
  const multiTrack = nonEmptyTracks.length >= 2;

  const notes = [];
  let noteCounter = 0;

  nonEmptyTracks.forEach((track, trackIdx) => {
    const trackName = (track.name || '').toLowerCase();
    const avgMidi =
      track.notes.reduce((sum, n) => sum + n.midi, 0) / Math.max(1, track.notes.length);

    const trackIsLeft =
      trackName.includes('left') ||
      trackName.includes('bass') ||
      trackName.includes('lh') ||
      (multiTrack && trackIdx === 1 && avgMidi < 64) ||
      (multiTrack && avgMidi < 56);

    for (const n of track.notes) {
      const clampedMidi = clampTo61KeyRange(n.midi);
      const timeMs = Math.round(n.time * 1000);
      const durationMs = Math.max(80, Math.round(n.duration * 1000));

      const hand = multiTrack
        ? trackIsLeft
          ? 'left'
          : 'right'
        : clampedMidi < 60
          ? 'left'
          : 'right';

      notes.push({
        id: `n-${noteCounter++}`,
        midi: clampedMidi,
        name: midiToNoteName(clampedMidi),
        timeMs,
        durationMs,
        velocity: n.velocity ?? 0.8,
        hand,
      });
    }
  });

  notes.sort((a, b) => a.timeMs - b.timeMs || a.midi - b.midi);

  const lastNoteEnd = notes.reduce(
    (max, n) => Math.max(max, n.timeMs + n.durationMs),
    0
  );

  const rawTitle = midi.name?.trim() || fallbackTitle.replace(/\.(mid|midi)$/i, '');

  return {
    id: `local-${Date.now()}`,
    title: rawTitle || 'Untitled MIDI',
    artist: 'MIDI File',
    bpm,
    durationMs: Math.max(lastNoteEnd + 1000, Math.round((midi.duration || 0) * 1000)),
    notes,
  };
}

/**
 * Built-in demo chord progression: C -> G -> Am -> F (2 bars each, 100 BPM)
 * Includes Left Hand root/fifth bass notes (Cyan) + Right Hand triads & melody (Violet).
 */
export function createDemoProgression() {
  const bpm = 100;
  const beatMs = 60000 / bpm; // 600ms per beat
  const leadInMs = 1800;

  const progression = [
    {
      name: 'C',
      bass: [48, 55], // C3, G3
      chord: [60, 64, 67], // C4, E4, G4
      melody: [72, 76, 79, 76], // C5, E5, G5, E5
    },
    {
      name: 'G',
      bass: [43, 50], // G2, D3
      chord: [59, 62, 67], // B3, D4, G4 (Wait: B3<60, let's keep RH >= 60: G4, B4, D5)
      chordRH: [67, 71, 74], // G4, B4, D5
      melody: [74, 71, 67, 71],
    },
    {
      name: 'Am',
      bass: [45, 52], // A2, E3
      chordRH: [60, 64, 69], // C4, E4, A4
      melody: [69, 72, 76, 72],
    },
    {
      name: 'F',
      bass: [41, 48], // F2, C3
      chordRH: [60, 65, 69], // C4, F4, A4
      melody: [69, 72, 77, 72],
    },
  ];

  const notes = [];
  let idx = 0;

  // Repeat progression twice for a ~20-second playable demo
  for (let repeat = 0; repeat < 2; repeat++) {
    progression.forEach((bar, barIdx) => {
      const barStart = leadInMs + (repeat * 4 + barIdx) * (beatMs * 4);
      const chordNotes = bar.chordRH || bar.chord;

      // Left hand bass on beat 1 and beat 3
      notes.push({
        id: `demo-${idx++}`,
        midi: bar.bass[0],
        name: midiToNoteName(bar.bass[0]),
        timeMs: Math.round(barStart),
        durationMs: Math.round(beatMs * 1.8),
        velocity: 0.85,
        hand: 'left',
      });
      notes.push({
        id: `demo-${idx++}`,
        midi: bar.bass[1],
        name: midiToNoteName(bar.bass[1]),
        timeMs: Math.round(barStart + beatMs * 2),
        durationMs: Math.round(beatMs * 1.8),
        velocity: 0.8,
        hand: 'left',
      });

      // Right hand block chord on beat 1
      for (const m of chordNotes) {
        notes.push({
          id: `demo-${idx++}`,
          midi: m,
          name: midiToNoteName(m),
          timeMs: Math.round(barStart),
          durationMs: Math.round(beatMs * 1.6),
          velocity: 0.85,
          hand: 'right',
        });
      }

      // Right hand arpeggio / melody on beats 2.5, 3, 3.5, 4
      bar.melody.forEach((m, step) => {
        notes.push({
          id: `demo-${idx++}`,
          midi: m,
          name: midiToNoteName(m),
          timeMs: Math.round(barStart + beatMs * (2 + step * 0.5)),
          durationMs: Math.round(beatMs * 0.42),
          velocity: 0.78,
          hand: 'right',
        });
      });
    });
  }

  notes.sort((a, b) => a.timeMs - b.timeMs || a.midi - b.midi);
  const lastEnd = notes.reduce((max, n) => Math.max(max, n.timeMs + n.durationMs), 0);

  return {
    id: 'demo-progression',
    title: 'Demo: C → G → Am → F Progression',
    artist: 'KeyMania Built-in',
    bpm,
    durationMs: lastEnd + 1500,
    notes,
  };
}
