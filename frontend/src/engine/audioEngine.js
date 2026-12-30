import * as Tone from 'tone';
import { midiToNoteName } from './midiParser';

let synth = null;
let audioEnabled = true;

function getSynth() {
  if (!synth) {
    synth = new Tone.PolySynth(Tone.Synth, {
      maxPolyphony: 24,
      oscillator: {
        type: 'triangle',
      },
      envelope: {
        attack: 0.01,
        decay: 0.25,
        sustain: 0.35,
        release: 0.6,
      },
    }).toDestination();
    synth.volume.value = -8;
  }
  return synth;
}

export async function ensureAudioStarted() {
  if (Tone.getContext().state !== 'running') {
    await Tone.start();
  }
}

export function setAudioEnabled(enabled) {
  audioEnabled = enabled;
  if (!enabled && synth) {
    synth.releaseAll();
  }
}

export function isAudioEnabled() {
  return audioEnabled;
}

export function playNoteOn(midi, velocity = 0.8) {
  if (!audioEnabled) return;
  try {
    if (Tone.getContext().state !== 'running') {
      Tone.start().catch(() => {});
    }
    const s = getSynth();
    s.triggerAttack(midiToNoteName(midi), Tone.now(), velocity);
  } catch {
    // Ignore audio context errors before user gesture
  }
}

export function playNoteOff(midi) {
  if (!synth) return;
  try {
    synth.triggerRelease(midiToNoteName(midi), Tone.now());
  } catch {
    // Ignore
  }
}

export function playNoteDuration(midi, durationSec = 0.3, velocity = 0.7) {
  if (!audioEnabled) return;
  try {
    if (Tone.getContext().state !== 'running') return;
    const s = getSynth();
    s.triggerAttackRelease(midiToNoteName(midi), durationSec, Tone.now(), velocity);
  } catch {
    // Ignore
  }
}

export function playMetronomeClick(accent = false) {
  playNoteDuration(accent ? 84 : 79, 0.08, accent ? 0.65 : 0.42);
}

export function releaseAllNotes() {
  if (synth) {
    synth.releaseAll();
  }
}
