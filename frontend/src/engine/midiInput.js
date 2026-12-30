/**
 * Web MIDI API listener + PC keyboard fallback mapper for 61-key (C2–C7, MIDI 36–96) input.
 * Supports per-device filtering so Piano, Guitar, or Bass MIDI controllers can be separated.
 */

import { classifyMidiDevice } from './devices/deviceRegistry';

export const MIN_MIDI = 36; // C2
export const MAX_MIDI = 96; // C7

// Base PC keyboard mapping (offsettable by octave):
// Lower row: C3..B3 (MIDI 48..59)
// Upper row: C4..E5 (MIDI 60..76)
const KEY_MAP_OFFSETS = {
  // Lower manual (C3 = 48)
  z: 48,
  s: 49,
  x: 50,
  d: 51,
  c: 52,
  v: 53,
  g: 54,
  b: 55,
  h: 56,
  n: 57,
  j: 58,
  m: 59,

  // Upper manual (C4 = 60)
  q: 60,
  '2': 61,
  w: 62,
  '3': 63,
  e: 64,
  r: 65,
  '5': 66,
  t: 67,
  '6': 68,
  y: 69,
  '7': 70,
  u: 71,
  i: 72,
  '9': 73,
  o: 74,
  '0': 75,
  p: 76,
};

export function createMidiInputManager({
  onNoteOn,
  onNoteOff,
  onStatusChange,
  initialDeviceId = null,
}) {
  let midiAccess = null;
  let octaveShift = 0; // -1, 0, +1
  let selectedDeviceId = initialDeviceId;
  const activeKeyboardNotes = new Map(); // code -> midi

  const emitStatus = () => {
    if (!onStatusChange) return;
    const devices = [];
    if (midiAccess) {
      for (const input of midiAccess.inputs.values()) {
        if (input.state === 'connected') {
          const name = input.name || 'MIDI Device';
          devices.push({
            id: input.id,
            name,
            manufacturer: input.manufacturer || '',
            instrumentHint: classifyMidiDevice(name),
          });
        }
      }
    }
    onStatusChange({
      supported: typeof navigator !== 'undefined' && 'requestMIDIAccess' in navigator,
      devices,
      selectedDeviceId,
      octaveShift,
    });
  };

  const handleMidiMessage = (event) => {
    const inputId = event.currentTarget?.id;
    if (selectedDeviceId && inputId && inputId !== selectedDeviceId) {
      return;
    }

    const [status, data1, data2] = event.data;
    const command = status & 0xf0;
    const midi = data1;
    const velocity = data2 ?? 0;

    if (command === 0x90 && velocity > 0) {
      onNoteOn?.(midi, velocity / 127, 'midi', inputId);
    } else if (command === 0x80 || (command === 0x90 && velocity === 0)) {
      onNoteOff?.(midi, 'midi', inputId);
    }
  };

  const attachMidiInputs = () => {
    if (!midiAccess) return;
    for (const input of midiAccess.inputs.values()) {
      input.onmidimessage = handleMidiMessage;
    }
    emitStatus();
  };

  const initWebMidi = async () => {
    if (typeof navigator === 'undefined' || !navigator.requestMIDIAccess) {
      emitStatus();
      return;
    }
    try {
      midiAccess = await navigator.requestMIDIAccess();
      attachMidiInputs();
      midiAccess.onstatechange = () => {
        attachMidiInputs();
      };
    } catch {
      emitStatus();
    }
  };

  const isEditableTarget = (target) => {
    if (!target) return false;
    const tag = target.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
  };

  const handleKeyDown = (e) => {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    if (isEditableTarget(e.target)) return;

    const key = e.key.toLowerCase();

    if (key === '-' || key === '[') {
      octaveShift = Math.max(-1, octaveShift - 1);
      emitStatus();
      return;
    }
    if (key === '=' || key === ']') {
      octaveShift = Math.min(2, octaveShift + 1);
      emitStatus();
      return;
    }

    const baseMidi = KEY_MAP_OFFSETS[key];
    if (baseMidi === undefined) return;

    const midi = baseMidi + octaveShift * 12;
    if (midi < MIN_MIDI || midi > MAX_MIDI) return;

    if (!activeKeyboardNotes.has(key)) {
      activeKeyboardNotes.set(key, midi);
      onNoteOn?.(midi, 0.85, 'keyboard');
    }
  };

  const handleKeyUp = (e) => {
    const key = e.key.toLowerCase();
    const midi = activeKeyboardNotes.get(key);
    if (midi !== undefined) {
      activeKeyboardNotes.delete(key);
      onNoteOff?.(midi, 'keyboard');
    }
  };

  const handleBlur = () => {
    for (const [, midi] of activeKeyboardNotes.entries()) {
      onNoteOff?.(midi, 'keyboard');
    }
    activeKeyboardNotes.clear();
  };

  window.addEventListener('keydown', handleKeyDown);
  window.addEventListener('keyup', handleKeyUp);
  window.addEventListener('blur', handleBlur);
  initWebMidi();

  return {
    destroy() {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleBlur);
      if (midiAccess) {
        midiAccess.onstatechange = null;
        for (const input of midiAccess.inputs.values()) {
          input.onmidimessage = null;
        }
      }
    },
    setSelectedDeviceId(deviceId) {
      selectedDeviceId = deviceId || null;
      emitStatus();
    },
    getOctaveShift: () => octaveShift,
  };
}
