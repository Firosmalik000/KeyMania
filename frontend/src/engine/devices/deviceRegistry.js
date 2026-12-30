/**
 * Instrument & hardware device registry.
 * Separates Piano (61-key MIDI) from future instruments like Guitar and Bass.
 */

export const INSTRUMENTS = {
  piano: {
    id: 'piano',
    label: 'Piano (61-Key)',
    shortLabel: 'Piano',
    inputType: 'midi',
    minMidi: 36, // C2
    maxMidi: 96, // C7
    supported: true,
  },
  guitar: {
    id: 'guitar',
    label: 'Guitar (6-String)',
    shortLabel: 'Guitar',
    inputType: 'midi-or-audio',
    minMidi: 40, // E2
    maxMidi: 88, // E6
    supported: false,
    comingSoon: true,
  },
  bass: {
    id: 'bass',
    label: 'Bass (4-String)',
    shortLabel: 'Bass',
    inputType: 'midi-or-audio',
    minMidi: 28, // E1
    maxMidi: 67, // G4
    supported: false,
    comingSoon: true,
  },
};

export const INSTRUMENT_LIST = Object.values(INSTRUMENTS);

export function getInstrumentConfig(instrumentId = 'piano') {
  return INSTRUMENTS[instrumentId] || INSTRUMENTS.piano;
}

/**
 * Infer likely instrument type from a USB-MIDI device's reported name.
 */
export function classifyMidiDevice(deviceName = '') {
  const lower = deviceName.toLowerCase();
  if (lower.includes('bass')) return 'bass';
  if (lower.includes('guitar') || lower.includes('jamstik') || lower.includes('fret')) {
    return 'guitar';
  }
  return 'piano';
}
