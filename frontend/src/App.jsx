import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import AuthScreen from './components/AuthScreen';
import ControlBar from './components/ControlBar';
import HudOverlay from './components/HudOverlay';
import OsuLobby from './components/OsuLobby';
import PianoCanvas from './components/PianoCanvas';
import ResultModal from './components/ResultModal';
import SongLibrary from './components/SongLibrary';
import {
  ensureAudioStarted,
  playNoteDuration,
  playNoteOff,
  playNoteOn,
  releaseAllNotes,
  setAudioEnabled,
} from './engine/audioEngine';
import { detectChord } from './engine/chordDetector';
import {
  TIMING_WINDOWS,
  applyJudgment,
  createInitialStats,
  evaluateHitTiming,
  finalizeStats,
} from './engine/judge';
import { createMidiInputManager } from './engine/midiInput';
import { createDemoProgression, parseMidiBuffer } from './engine/midiParser';
import {
  deleteSong,
  fetchMe,
  fetchSongMidiBuffer,
  fetchSongs,
  getAuthToken,
  logout,
  saveScore,
  setAuthToken,
  toggleFavorite,
  uploadSong,
} from './services/api';

const WAIT_CHORD_WINDOW_MS = 35;

function cloneNotesForSession(rawNotes) {
  return rawNotes.map((n) => ({ ...n, status: 'pending' }));
}

function loadLocalPersonalBest(songId) {
  try {
    const raw = localStorage.getItem(`keymania_pb_${songId}`);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function saveLocalPersonalBest(songId, stats) {
  try {
    const existing = loadLocalPersonalBest(songId);
    const isNewBest = !existing || stats.score > existing.score;
    const best = isNewBest
      ? { score: stats.score, accuracy: stats.accuracy, grade: stats.grade }
      : existing;
    if (isNewBest) {
      localStorage.setItem(`keymania_pb_${songId}`, JSON.stringify(best));
    }
    return { best, isNewBest };
  } catch {
    return { best: null, isNewBest: false };
  }
}

export default function App() {
  // Navigation & Auth state
  const [screen, setScreen] = useState(() => (getAuthToken() ? 'lobby' : 'auth'));
  const [user, setUser] = useState(null);

  // Song & Gameplay state
  const [song, setSong] = useState(() => createDemoProgression());
  const [instrument, setInstrument] = useState('piano');
  const [sessionNotes, setSessionNotes] = useState(() =>
    cloneNotesForSession(createDemoProgression().notes)
  );
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTimeMs, setCurrentTimeMs] = useState(0);
  const [mode, setMode] = useState('rhythm'); // 'rhythm' | 'wait'
  const [speedRate, setSpeedRate] = useState(1);
  const [audioOn, setAudioOn] = useState(true);
  const [midiStatus, setMidiStatus] = useState({
    supported: false,
    devices: [],
    selectedDeviceId: null,
    octaveShift: 0,
  });
  const midiManagerRef = useRef(null);

  // A-B Loop state
  const [loopStartMs, setLoopStartMs] = useState(null);
  const [loopEndMs, setLoopEndMs] = useState(null);
  const [loopEnabled, setLoopEnabled] = useState(false);

  // Gameplay HUD & Result state
  const [stats, setStats] = useState(() => createInitialStats(song.notes.length));
  const [lastJudgment, setLastJudgment] = useState(null);
  const [particles, setParticles] = useState([]);
  const [activeNotes, setActiveNotes] = useState(() => new Set());
  const [waitingNoteNames, setWaitingNoteNames] = useState([]);
  const [resultData, setResultData] = useState(null);

  // Song Library & Lobby state
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [librarySongs, setLibrarySongs] = useState([]);
  const [selectedSongMeta, setSelectedSongMeta] = useState(null);
  const [libraryLoading, setLibraryLoading] = useState(false);
  const [apiError, setApiError] = useState('');

  // Mutable refs for 60 FPS loop
  const activeNotesRef = useRef(new Set());
  const sessionNotesRef = useRef(sessionNotes);
  const statsRef = useRef(stats);
  const modeRef = useRef(mode);
  const speedRef = useRef(speedRate);
  const loopRef = useRef({ loopStartMs, loopEndMs, loopEnabled });
  const playbackRef = useRef({
    lastFrameTime: 0,
    currentTimeMs: 0,
    triggeredNoteIds: new Set(),
  });
  const judgmentCounterRef = useRef(0);

  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);

  useEffect(() => {
    speedRef.current = speedRate;
  }, [speedRate]);

  useEffect(() => {
    loopRef.current = { loopStartMs, loopEndMs, loopEnabled };
  }, [loopStartMs, loopEndMs, loopEnabled]);

  const detectedChord = useMemo(() => detectChord(activeNotes), [activeNotes]);

  const refreshLibrary = useCallback(async () => {
    setLibraryLoading(true);
    setApiError('');
    try {
      const list = await fetchSongs(instrument);
      setLibrarySongs(list);
    } catch (err) {
      setApiError(err.message || 'API unavailable');
    } finally {
      setLibraryLoading(false);
    }
  }, [instrument]);

  // Restore user session if token exists
  useEffect(() => {
    const token = getAuthToken();
    if (!token) return;
    let cancelled = false;
    fetchMe()
      .then((u) => {
        if (!cancelled) {
          setUser(u);
          setScreen('lobby');
        }
      })
      .catch(() => {
        if (!cancelled) {
          setAuthToken('');
          setUser(null);
          setScreen('auth');
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Load songs when entering lobby or playing
  useEffect(() => {
    if (screen === 'auth') return;
    let cancelled = false;
    fetchSongs(instrument)
      .then((list) => {
        if (!cancelled) {
          setLibrarySongs(list);
          setApiError('');
        }
      })
      .catch((err) => {
        if (!cancelled) setApiError(err.message || 'API unavailable');
      });
    return () => {
      cancelled = true;
    };
  }, [screen, user, instrument]);

  const spawnParticles = useCallback((midi, judgment) => {
    const nowPerf = performance.now();
    const color = judgment === 'PERFECT' ? '#22d3ee' : '#34d399';
    const burst = Array.from({ length: 6 }, (_, i) => {
      const angle = -Math.PI * 0.15 - (Math.PI * 0.7 * i) / 5;
      const speed = 35 + Math.random() * 45;
      return {
        midi,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 10,
        size: 2.5 + Math.random() * 2,
        lifeMs: 380,
        createdAt: nowPerf,
        color,
      };
    });

    setParticles((prev) => {
      const alive = prev.filter((p) => nowPerf - p.createdAt < p.lifeMs);
      return [...alive, ...burst];
    });
  }, []);

  const recordJudgment = useCallback(
    (judgment, midi = null) => {
      statsRef.current = applyJudgment(statsRef.current, judgment);
      setStats(statsRef.current);
      judgmentCounterRef.current += 1;
      setLastJudgment({ id: judgmentCounterRef.current, type: judgment });
      if (midi !== null && (judgment === 'PERFECT' || judgment === 'GOOD')) {
        spawnParticles(midi, judgment);
      }
    },
    [spawnParticles]
  );

  const handleNoteOn = useCallback(
    (midi, velocity = 0.85) => {
      activeNotesRef.current.add(midi);
      setActiveNotes(new Set(activeNotesRef.current));
      playNoteOn(midi, velocity);

      if (screen !== 'playing' || !isPlaying || modeRef.current !== 'rhythm') return;

      const nowMs = playbackRef.current.currentTimeMs;
      const notes = sessionNotesRef.current;

      let candidate = null;
      let bestDelta = Infinity;
      for (let i = 0; i < notes.length; i++) {
        const n = notes[i];
        if (n.status !== 'pending') continue;
        if (n.midi !== midi) continue;
        const delta = Math.abs(n.timeMs - nowMs);
        if (delta <= TIMING_WINDOWS.MISS && delta < bestDelta) {
          candidate = n;
          bestDelta = delta;
        }
        if (n.timeMs - nowMs > TIMING_WINDOWS.MISS) break;
      }

      if (candidate) {
        const judgment = evaluateHitTiming(bestDelta);
        if (judgment === 'PERFECT' || judgment === 'GOOD') {
          candidate.status = 'hit';
          recordJudgment(judgment, midi);
        } else if (judgment === 'MISS') {
          candidate.status = 'missed';
          recordJudgment('MISS');
        }
      }
    },
    [screen, isPlaying, recordJudgment]
  );

  const handleNoteOff = useCallback((midi) => {
    activeNotesRef.current.delete(midi);
    setActiveNotes(new Set(activeNotesRef.current));
    playNoteOff(midi);
  }, []);

  // Initialize Web MIDI + PC keyboard fallback
  useEffect(() => {
    const manager = createMidiInputManager({
      onNoteOn: handleNoteOn,
      onNoteOff: handleNoteOff,
      onStatusChange: setMidiStatus,
    });
    midiManagerRef.current = manager;
    return () => {
      midiManagerRef.current = null;
      manager.destroy();
    };
  }, [handleNoteOn, handleNoteOff]);

  // Main 60 FPS Gameplay & Clock Loop
  useEffect(() => {
    if (screen !== 'playing' || !isPlaying) return;

    playbackRef.current.lastFrameTime = performance.now();
    let rafId = 0;

    const tick = (now) => {
      const rawDt = now - playbackRef.current.lastFrameTime;
      playbackRef.current.lastFrameTime = now;
      const dt = Math.min(rawDt, 50) * speedRef.current;

      let nextTime = playbackRef.current.currentTimeMs + dt;
      const notes = sessionNotesRef.current;
      const { loopStartMs: lStart, loopEndMs: lEnd, loopEnabled: lOn } = loopRef.current;

      if (lOn && lStart !== null && lEnd !== null && lEnd > lStart && nextTime >= lEnd) {
        nextTime = lStart;
        for (let i = 0; i < notes.length; i++) {
          if (notes[i].timeMs >= lStart) {
            notes[i].status = 'pending';
            playbackRef.current.triggeredNoteIds.delete(notes[i].id);
          }
        }
        setWaitingNoteNames([]);
      }

      if (modeRef.current === 'wait') {
        let firstPending = null;
        for (let i = 0; i < notes.length; i++) {
          if (notes[i].status === 'pending') {
            firstPending = notes[i];
            break;
          }
        }

        if (firstPending && nextTime >= firstPending.timeMs) {
          const group = [];
          for (let i = 0; i < notes.length; i++) {
            const n = notes[i];
            if (n.status !== 'pending') continue;
            if (n.timeMs - firstPending.timeMs <= WAIT_CHORD_WINDOW_MS) {
              group.push(n);
            } else {
              break;
            }
          }

          const allHeld = group.every((n) => activeNotesRef.current.has(n.midi));
          if (allHeld) {
            for (const n of group) {
              n.status = 'hit';
              recordJudgment('PERFECT', n.midi);
            }
            setWaitingNoteNames([]);
          } else {
            nextTime = firstPending.timeMs;
            setWaitingNoteNames(group.map((n) => n.name));
          }
        } else {
          setWaitingNoteNames([]);
        }
      } else {
        for (let i = 0; i < notes.length; i++) {
          const n = notes[i];
          if (n.status === 'pending' && nextTime - n.timeMs > TIMING_WINDOWS.MISS) {
            n.status = 'missed';
            recordJudgment('MISS');
          }
          if (n.timeMs > nextTime) break;
        }
      }

      playbackRef.current.currentTimeMs = nextTime;
      setCurrentTimeMs(nextTime);

      for (let i = 0; i < notes.length; i++) {
        const note = notes[i];
        if (note.timeMs > nextTime) break;
        if (
          note.timeMs <= nextTime &&
          note.timeMs >= nextTime - 60 &&
          !playbackRef.current.triggeredNoteIds.has(note.id)
        ) {
          playbackRef.current.triggeredNoteIds.add(note.id);
          playNoteDuration(
            note.midi,
            Math.max(0.12, note.durationMs / 1000 / speedRef.current),
            (note.velocity ?? 0.7) * 0.45
          );
        }
      }

      if (nextTime >= song.durationMs) {
        setIsPlaying(false);
        setWaitingNoteNames([]);
        releaseAllNotes();

        const finalStats = finalizeStats(statsRef.current);
        statsRef.current = finalStats;
        setStats(finalStats);
        const { best, isNewBest } = saveLocalPersonalBest(song.id, finalStats);
        setResultData({ stats: finalStats, personalBest: best, isNewBest });

        if (typeof song.id === 'number') {
          saveScore({
            song_id: song.id,
            instrument,
            mode: modeRef.current,
            speed_rate: speedRef.current,
            score: finalStats.score,
            accuracy: finalStats.accuracy,
            max_combo: finalStats.maxCombo,
            perfect_count: finalStats.perfectCount,
            good_count: finalStats.goodCount,
            miss_count: finalStats.missCount,
            grade: finalStats.grade,
          })
            .then(() => refreshLibrary())
            .catch(() => {});
        }
        return;
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [screen, isPlaying, song, instrument, recordJudgment, refreshLibrary]);

  const resetSession = useCallback(
    (targetSong = song) => {
      setIsPlaying(false);
      releaseAllNotes();
      const freshNotes = cloneNotesForSession(targetSong.notes);
      sessionNotesRef.current = freshNotes;
      setSessionNotes(freshNotes);

      const freshStats = createInitialStats(targetSong.notes.length);
      statsRef.current = freshStats;
      setStats(freshStats);

      playbackRef.current.currentTimeMs = 0;
      playbackRef.current.triggeredNoteIds.clear();
      setCurrentTimeMs(0);
      setLastJudgment(null);
      setWaitingNoteNames([]);
      setResultData(null);
    },
    [song]
  );

  const loadSongFromMeta = async (songMeta) => {
    if (!songMeta || songMeta.id === 'demo-progression' || songMeta.is_demo) {
      const demo = createDemoProgression();
      setSong(demo);
      setLoopStartMs(null);
      setLoopEndMs(null);
      setLoopEnabled(false);
      resetSession(demo);
      return demo;
    }

    const buffer = await fetchSongMidiBuffer(songMeta.id);
    const parsed = parseMidiBuffer(buffer, songMeta.title);
    const loaded = {
      ...parsed,
      id: songMeta.id,
      title: songMeta.title,
      artist: songMeta.artist || 'MIDI Library',
      bpm: songMeta.bpm || parsed.bpm,
    };
    setSong(loaded);
    setLoopStartMs(null);
    setLoopEndMs(null);
    setLoopEnabled(false);
    resetSession(loaded);
    return loaded;
  };

  const handleStartFromLobby = async (entry) => {
    await ensureAudioStarted();
    await loadSongFromMeta(entry);
    setScreen('playing');
    setIsPlaying(true);
  };

  const handleUploadMidiToBackend = async (file) => {
    const buffer = await file.arrayBuffer();
    const parsed = parseMidiBuffer(buffer, file.name);
    const created = await uploadSong({
      file,
      title: parsed.title,
      artist: user?.name || 'Uploaded MIDI',
      instrument,
      bpm: parsed.bpm,
      durationMs: parsed.durationMs,
    });
    await refreshLibrary();
    setSelectedSongMeta(created);
    const loaded = {
      ...parsed,
      id: created.id,
      title: created.title,
      bpm: created.bpm,
    };
    setSong(loaded);
    resetSession(loaded);
  };

  const handleToggleFavorite = async (songId) => {
    if (!user) return;
    const res = await toggleFavorite(songId);
    setLibrarySongs((prev) =>
      prev.map((s) => (s.id === songId ? { ...s, is_favorite: res.is_favorite } : s))
    );
    setSelectedSongMeta((prev) =>
      prev && prev.id === songId ? { ...prev, is_favorite: res.is_favorite } : prev
    );
  };

  const handleDeleteSong = async (songId) => {
    await deleteSong(songId);
    if (selectedSongMeta?.id === songId) {
      setSelectedSongMeta(null);
    }
    await refreshLibrary();
  };

  const handleLogout = async () => {
    setIsPlaying(false);
    releaseAllNotes();
    if (user) {
      await logout();
    }
    setUser(null);
    setScreen('auth');
  };

  const togglePlay = async () => {
    await ensureAudioStarted();
    if (!isPlaying && playbackRef.current.currentTimeMs >= song.durationMs) {
      resetSession(song);
    }
    setIsPlaying((prev) => !prev);
  };

  const handleSeek = (targetMs) => {
    const clamped = Math.max(0, Math.min(song.durationMs, targetMs));
    playbackRef.current.currentTimeMs = clamped;
    playbackRef.current.triggeredNoteIds.clear();
    const notes = sessionNotesRef.current;
    for (let i = 0; i < notes.length; i++) {
      if (notes[i].timeMs >= clamped) {
        notes[i].status = 'pending';
      }
    }
    setWaitingNoteNames([]);
    setCurrentTimeMs(clamped);
  };

  const handleToggleAudio = () => {
    const next = !audioOn;
    setAudioOn(next);
    setAudioEnabled(next);
  };

  const handleLoadDemo = () => {
    const demo = createDemoProgression();
    setSong(demo);
    setLoopStartMs(null);
    setLoopEndMs(null);
    setLoopEnabled(false);
    resetSession(demo);
  };

  const handleLocalFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const buffer = await file.arrayBuffer();
      const parsed = parseMidiBuffer(buffer, file.name);
      setSong(parsed);
      setLoopStartMs(null);
      setLoopEndMs(null);
      setLoopEnabled(false);
      resetSession(parsed);
    } catch (err) {
      console.error('Failed to parse MIDI file:', err);
      alert('Could not parse this MIDI file. Please select a valid .mid file.');
    } finally {
      e.target.value = '';
    }
  };

  // View 1: Auth Screen
  if (screen === 'auth') {
    return (
      <AuthScreen
        onAuthenticated={(loggedInUser) => {
          setUser(loggedInUser);
          setScreen('lobby');
        }}
        onGuestMode={() => {
          setUser(null);
          setScreen('lobby');
        }}
      />
    );
  }

  // View 2: Interactive osu!-style Song Select & Mode Lobby
  if (screen === 'lobby') {
    return (
      <OsuLobby
        user={user}
        songs={librarySongs}
        selectedSongMeta={selectedSongMeta}
        instrument={instrument}
        mode={mode}
        speedRate={speedRate}
        midiStatus={midiStatus}
        isLoading={libraryLoading}
        apiError={apiError}
        onSelectSongMeta={setSelectedSongMeta}
        onInstrumentChange={setInstrument}
        onSelectMidiDevice={(deviceId) => midiManagerRef.current?.setSelectedDeviceId(deviceId)}
        onModeChange={setMode}
        onSpeedChange={setSpeedRate}
        onStartGame={handleStartFromLobby}
        onUploadMidi={handleUploadMidiToBackend}
        onToggleFavorite={handleToggleFavorite}
        onDeleteSong={handleDeleteSong}
        onLogout={handleLogout}
      />
    );
  }

  // View 3: 60 FPS Piano Arena
  return (
    <div className="flex h-screen w-screen flex-col bg-[#0b0f19] text-slate-100">
      <ControlBar
        song={song}
        isPlaying={isPlaying}
        currentTimeMs={currentTimeMs}
        mode={mode}
        speedRate={speedRate}
        audioOn={audioOn}
        midiStatus={midiStatus}
        loopStartMs={loopStartMs}
        loopEndMs={loopEndMs}
        loopEnabled={loopEnabled}
        onTogglePlay={togglePlay}
        onRestart={() => resetSession(song)}
        onSeek={handleSeek}
        onModeChange={(nextMode) => {
          setMode(nextMode);
          setWaitingNoteNames([]);
        }}
        onSpeedChange={setSpeedRate}
        onToggleAudio={handleToggleAudio}
        onSetLoopA={() => setLoopStartMs(Math.round(playbackRef.current.currentTimeMs))}
        onSetLoopB={() => {
          const b = Math.round(playbackRef.current.currentTimeMs);
          setLoopEndMs(b);
          if (loopStartMs !== null && b > loopStartMs) {
            setLoopEnabled(true);
          }
        }}
        onToggleLoop={() => setLoopEnabled((v) => !v)}
        onClearLoop={() => {
          setLoopStartMs(null);
          setLoopEndMs(null);
          setLoopEnabled(false);
        }}
        onFileUpload={handleLocalFileUpload}
        onLoadDemo={handleLoadDemo}
        onOpenLibrary={() => {
          setLibraryOpen(true);
          refreshLibrary();
        }}
        onBackToLobby={() => {
          setIsPlaying(false);
          releaseAllNotes();
          setScreen('lobby');
        }}
      />

      <main className="relative flex-1 overflow-hidden">
        <PianoCanvas
          notes={sessionNotes}
          currentTimeMs={currentTimeMs}
          activeNotes={activeNotes}
          particles={particles}
          onPointerNoteOn={handleNoteOn}
          onPointerNoteOff={handleNoteOff}
        />

        <HudOverlay
          stats={stats}
          mode={mode}
          speedRate={speedRate}
          lastJudgment={lastJudgment}
          detectedChord={detectedChord}
          isWaitingForNotes={mode === 'wait' && waitingNoteNames.length > 0}
          waitingNoteNames={waitingNoteNames}
        />
      </main>

      {resultData && (
        <ResultModal
          song={song}
          stats={resultData.stats}
          mode={mode}
          speedRate={speedRate}
          personalBest={resultData.personalBest}
          isNewBest={resultData.isNewBest}
          onRetry={() => {
            resetSession(song);
            setIsPlaying(true);
          }}
          onClose={() => setResultData(null)}
          onBackToLobby={() => {
            setResultData(null);
            setScreen('lobby');
          }}
        />
      )}

      <SongLibrary
        isOpen={libraryOpen}
        songs={librarySongs}
        currentSongId={song.id}
        isLoading={libraryLoading}
        apiError={apiError}
        onClose={() => setLibraryOpen(false)}
        onSelectDemo={handleLoadDemo}
        onSelectSong={loadSongFromMeta}
        onUploadToLibrary={handleUploadMidiToBackend}
        onDeleteSong={handleDeleteSong}
      />
    </div>
  );
}
