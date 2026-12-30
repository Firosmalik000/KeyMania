import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Flame,
  Gauge,
  GraduationCap,
  Keyboard,
  Loader2,
  LogOut,
  Music,
  Play,
  Search,
  Star,
  Trash2,
  Trophy,
  Upload,
  Usb,
} from 'lucide-react';
import { INSTRUMENT_LIST } from '../engine/devices/deviceRegistry';
import { DIFFICULTIES, inferDifficulty } from '../engine/difficulty';
import { LESSONS } from '../engine/lessons';
import { fetchSongScores } from '../services/api';
import LeaderboardModal from './LeaderboardModal';

const SPEED_PRESETS = [0.5, 0.75, 1.0, 1.25, 1.5];

function formatDuration(ms) {
  const totalSec = Math.max(0, Math.floor((ms || 0) / 1000));
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export default function OsuLobby({
  user,
  songs = [],
  selectedSongMeta,
  instrument = 'piano',
  mode,
  speedRate,
  difficulty,
  progression,
  midiStatus,
  isLoading,
  apiError,
  onSelectSongMeta,
  onInstrumentChange,
  onSelectMidiDevice,
  onModeChange,
  onSpeedChange,
  onDifficultyChange,
  onStartLesson,
  onStartGame,
  onUploadMidi,
  onToggleFavorite,
  onDeleteSong,
  onLogout,
}) {
  const [search, setSearch] = useState('');
  const [filterTab, setFilterTab] = useState('all'); // 'all' | 'favorites'
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [scores, setScores] = useState([]);
  const [loadingScores, setLoadingScores] = useState(false);
  const [leaderboardOpen, setLeaderboardOpen] = useState(false);
  const [leaderboardTab, setLeaderboardTab] = useState('global');
  const [lessonOpen, setLessonOpen] = useState(false);
  const fileInputRef = useRef(null);

  const midiConnected = midiStatus.devices.length > 0;

  // Built-in Demo entry always available at top
  const allEntries = useMemo(() => {
    const demoEntry = {
      id: 'demo-progression',
      title: 'Demo: C → G → Am → F Progression',
      artist: 'KeyMania Built-in',
      bpm: 100,
      duration_ms: 21000,
      difficulty: 'Beginner',
      is_demo: true,
      is_favorite: false,
      plays_count: 0,
    };
    return [demoEntry, ...songs];
  }, [songs]);

  const filteredEntries = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allEntries.filter((item) => {
      if (filterTab === 'favorites' && !item.is_favorite) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        (item.artist || '').toLowerCase().includes(q)
      );
    });
  }, [allEntries, filterTab, search]);

  useEffect(() => {
    if (!selectedSongMeta || typeof selectedSongMeta.id !== 'number') {
      return;
    }
    let cancelled = false;
    fetchSongScores(selectedSongMeta.id)
      .then((rows) => {
        if (!cancelled) setScores(rows);
      })
      .catch(() => {
        if (!cancelled) setScores([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingScores(false);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedSongMeta]);

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError('');
    setUploading(true);
    try {
      await onUploadMidi(file);
    } catch (err) {
      setUploadError(err.message || 'Upload failed.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const activeEntry = selectedSongMeta || allEntries[0];
  const activeDifficulty = difficulty || inferDifficulty(activeEntry);
  const activeProgress = progression?.songs?.[activeEntry.id] || {
    stars: 0,
    mastery: 0,
    plays: 0,
  };
  const dailyGoalPct = Math.min(
    100,
    ((progression?.practicedMinutesToday || 0) / Math.max(1, progression?.dailyGoalMinutes || 10)) * 100
  );

  return (
    <div className="relative flex h-screen w-screen flex-col overflow-hidden bg-[#0b0f19] text-slate-100">
      {/* Ambient Background Glow */}
      <div className="pointer-events-none absolute -top-40 left-1/4 h-96 w-96 rounded-full bg-cyan-500/10 blur-[140px]" />
      <div className="pointer-events-none absolute right-1/4 -bottom-40 h-96 w-96 rounded-full bg-fuchsia-500/10 blur-[140px]" />

      {/* Top Lobby Header */}
      <header className="relative z-10 flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 bg-slate-950/85 px-4 py-3 backdrop-blur-md sm:px-6">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-500 to-fuchsia-500 shadow-lg shadow-cyan-500/20">
            <Music className="h-5 w-5 text-white" />
          </div>
          <div>
            <h1 className="text-base font-black tracking-tight text-white">KeyMania</h1>
            <p className="text-[11px] text-slate-400">osu!mania × Piano From Above</p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="hidden items-center gap-2 rounded-xl border border-fuchsia-400/30 bg-fuchsia-500/10 px-3 py-1.5 md:flex">
            <span className="font-mono text-xs font-black text-fuchsia-200">LV {progression?.level || 1}</span>
            <span className="text-[11px] text-fuchsia-300">{(progression?.xp || 0).toLocaleString()} XP</span>
            <span className="h-3 w-px bg-fuchsia-400/30" />
            <span className="text-[11px] font-bold text-amber-300">🔥 {progression?.streak || 0}</span>
          </div>
          {/* MIDI Device Selector / Status */}
          {midiConnected ? (
            <div className="hidden md:flex items-center gap-1.5 rounded-full border border-emerald-500/40 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-300">
              <Usb className="h-3.5 w-3.5 text-emerald-400" />
              <select
                value={midiStatus.selectedDeviceId || ''}
                onChange={(e) => onSelectMidiDevice?.(e.target.value || null)}
                className="bg-transparent text-xs font-medium text-emerald-200 outline-none cursor-pointer"
                title="Select MIDI Input Device"
              >
                <option value="" className="bg-slate-900 text-slate-200">
                  All MIDI ({midiStatus.devices.length})
                </option>
                {midiStatus.devices.map((d) => (
                  <option key={d.id} value={d.id} className="bg-slate-900 text-slate-200">
                    {d.name} [{d.instrumentHint}]
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div className="hidden md:flex items-center gap-1.5 rounded-full border border-slate-700 bg-slate-900 px-3 py-1 text-xs font-medium text-slate-400">
              <Keyboard className="h-3.5 w-3.5 text-cyan-400" />
              <span>PC Keyboard Ready</span>
            </div>
          )}

          <button
            onClick={() => {
              setLeaderboardTab('global');
              setLeaderboardOpen(true);
            }}
            className="flex items-center gap-1.5 rounded-xl border border-amber-400/40 bg-amber-500/15 px-3 py-1.5 text-xs font-bold text-amber-300 transition hover:bg-amber-500/25"
          >
            <Trophy className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Leaderboard</span>
          </button>

          <button
            onClick={() => setLessonOpen(true)}
            className="flex items-center gap-1.5 rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-3 py-1.5 text-xs font-bold text-emerald-300 transition hover:bg-emerald-500/25"
          >
            <GraduationCap className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Lessons</span>
          </button>

          {/* Upload .mid */}
          <input
            ref={fileInputRef}
            type="file"
            accept=".mid,.midi"
            onChange={handleFileChange}
            className="hidden"
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
            className="flex items-center gap-1.5 rounded-xl border border-cyan-500/40 bg-cyan-500/15 px-3.5 py-1.5 text-xs font-bold text-cyan-300 transition hover:bg-cyan-500/25 disabled:opacity-50"
          >
            {uploading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Upload className="h-3.5 w-3.5" />
            )}
            Add .mid Song
          </button>

          {/* Player Badge & Logout */}
          <div className="flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-900/90 px-3 py-1.5">
            <div className="flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-br from-fuchsia-500 to-cyan-500 text-[11px] font-black text-white">
              {(user?.name || 'G')[0].toUpperCase()}
            </div>
            <span className="text-xs font-semibold text-slate-200">
              {user ? user.name : 'Guest'}
            </span>
            <button
              onClick={onLogout}
              title={user ? 'Sign Out' : 'Sign In'}
              className="ml-1 rounded p-1 text-slate-400 transition hover:bg-slate-800 hover:text-rose-300"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </header>

      {uploadError && (
        <div className="mx-6 mt-3 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2 text-xs text-rose-300">
          {uploadError}
        </div>
      )}

      {/* Main 2-Column osu!-style Lobby */}
      <div className="relative z-10 grid flex-1 grid-cols-1 gap-5 overflow-hidden p-4 sm:p-6 lg:grid-cols-12">
        {/* Left Column: Selected Beatmap Stage + Mode & Speed Config */}
        <section className="flex flex-col justify-between overflow-y-auto rounded-2xl border border-slate-800/90 bg-slate-900/75 p-5 backdrop-blur-md lg:col-span-5">
          <div>
            {/* Instrument / Device Selector */}
            <div className="mb-4">
              <div className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Instrument Device
              </div>
              <div className="flex flex-wrap gap-1.5">
                {INSTRUMENT_LIST.map((inst) => {
                  const isActive = instrument === inst.id;
                  return (
                    <button
                      key={inst.id}
                      type="button"
                      disabled={!inst.supported}
                      onClick={() => inst.supported && onInstrumentChange?.(inst.id)}
                      className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                        isActive
                          ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                          : inst.supported
                            ? 'border-slate-800 bg-slate-950/70 text-slate-300 hover:border-slate-700'
                            : 'cursor-not-allowed border-slate-800/60 bg-slate-950/40 text-slate-500'
                      }`}
                    >
                      <span>{inst.shortLabel}</span>
                      {inst.comingSoon && (
                        <span className="rounded bg-slate-800 px-1 py-0.5 text-[9px] uppercase text-slate-400">
                          Soon
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mb-4 rounded-xl border border-emerald-400/25 bg-emerald-500/10 p-3">
              <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-emerald-200">
                <span>Daily Practice Goal</span>
                <span>{progression?.practicedMinutesToday || 0}/{progression?.dailyGoalMinutes || 10} min</span>
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-950/70">
                <div className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-cyan-400 transition-[width]" style={{ width: `${dailyGoalPct}%` }} />
              </div>
              <p className="mt-1.5 text-[10px] text-emerald-200/70">
                {dailyGoalPct >= 100 ? 'Goal complete — keep the streak alive!' : `🔥 ${progression?.streak || 0} day streak`}
              </p>
            </div>

            {/* Song Title & Favorite */}
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <span className="inline-block rounded-md bg-cyan-500/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest text-cyan-300">
                  Selected Track
                </span>
                <h2 className="mt-2 truncate text-2xl font-black tracking-tight text-white">
                  {activeEntry.title}
                </h2>
                <p className="mt-0.5 text-xs text-slate-400">
                  {activeEntry.artist || 'MIDI Track'} · {activeEntry.bpm} BPM ·{' '}
                  {formatDuration(activeEntry.duration_ms)}
                </p>
                <span className="mt-2 inline-flex rounded-md border border-fuchsia-400/30 bg-fuchsia-500/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-fuchsia-300">
                  {activeDifficulty}
                </span>
                <div className="mt-3 flex items-center gap-3 text-[11px]">
                  <span className="font-bold tracking-widest text-amber-300">
                    {'★'.repeat(activeProgress.stars)}{'☆'.repeat(3 - activeProgress.stars)}
                  </span>
                  <span className="text-slate-400">Mastery {activeProgress.mastery.toFixed(0)}%</span>
                  <span className="text-slate-500">{activeProgress.plays || 0} plays</span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {typeof activeEntry.id === 'number' && (
                  <button
                    type="button"
                    onClick={() => {
                      setLeaderboardTab('song');
                      setLeaderboardOpen(true);
                    }}
                    title="Song Leaderboard"
                    className="flex items-center gap-1 rounded-xl border border-cyan-500/40 bg-cyan-500/10 px-2.5 py-2 text-xs font-bold text-cyan-300 transition hover:bg-cyan-500/20"
                  >
                    <Trophy className="h-3.5 w-3.5" />
                    Rank
                  </button>
                )}

                {typeof activeEntry.id === 'number' && user && (
                  <button
                    onClick={() => onToggleFavorite(activeEntry.id)}
                    title="Toggle Favorite"
                    className={`rounded-xl border p-2.5 transition ${
                      activeEntry.is_favorite
                        ? 'border-amber-400/50 bg-amber-500/20 text-amber-300'
                        : 'border-slate-700 bg-slate-950/70 text-slate-400 hover:text-amber-200'
                    }`}
                  >
                    <Star
                      className={`h-5 w-5 ${activeEntry.is_favorite ? 'fill-amber-300' : ''}`}
                    />
                  </button>
                )}
              </div>
            </div>

            {/* Personal Best & History */}
            <div className="mt-5 rounded-xl border border-slate-800 bg-slate-950/70 p-4">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-400">
                  <Trophy className="h-3.5 w-3.5 text-amber-300" />
                  Personal Best
                </span>
                {activeEntry.best_score !== null && activeEntry.best_score !== undefined ? (
                  <span className="font-mono text-sm font-black text-amber-300">
                    {activeEntry.best_grade} · {Number(activeEntry.best_score).toLocaleString()} (
                    {Number(activeEntry.best_accuracy).toFixed(1)}%)
                  </span>
                ) : (
                  <span className="text-xs text-slate-500">No plays yet</span>
                )}
              </div>

              {typeof activeEntry.id === 'number' && (
                <div className="mt-3 border-t border-slate-800/80 pt-2.5">
                  {loadingScores ? (
                    <div className="text-[11px] text-slate-500">Loading recent plays...</div>
                  ) : scores.length === 0 ? (
                    <div className="text-[11px] text-slate-500">
                      Play this track to record your first score!
                    </div>
                  ) : (
                    <div className="max-h-24 space-y-1 overflow-y-auto pr-1">
                      {scores.slice(0, 5).map((s) => (
                        <div
                          key={s.id}
                          className="flex items-center justify-between rounded bg-slate-900/90 px-2.5 py-1 text-[11px]"
                        >
                          <span className="font-mono font-bold text-cyan-300">
                            {s.grade} · {Number(s.score).toLocaleString()}
                          </span>
                          <span className="text-slate-400">
                            {Number(s.accuracy).toFixed(1)}% · {s.mode} ({Number(s.speed_rate).toFixed(2)}x)
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Interactive Game Mode Selector */}
            <div className="mt-5">
              <div className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-400">
                Select Game Mode
              </div>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => onModeChange('rhythm')}
                  className={`flex flex-col items-start rounded-xl border p-3.5 text-left transition ${
                    mode === 'rhythm'
                      ? 'border-cyan-400 bg-cyan-500/15 shadow-lg shadow-cyan-500/10'
                      : 'border-slate-800 bg-slate-950/60 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-2 text-sm font-bold text-white">
                    <Flame
                      className={`h-4 w-4 ${mode === 'rhythm' ? 'text-cyan-400' : 'text-slate-400'}`}
                    />
                    Rhythm Mode
                  </div>
                  <p className="mt-1 text-[11px] text-slate-400">
                    osu!mania continuous scroll, timing judgment & combo.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => onModeChange('wait')}
                  className={`flex flex-col items-start rounded-xl border p-3.5 text-left transition ${
                    mode === 'wait'
                      ? 'border-amber-400 bg-amber-500/15 shadow-lg shadow-amber-500/10'
                      : 'border-slate-800 bg-slate-950/60 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-2 text-sm font-bold text-white">
                    <GraduationCap
                      className={`h-4 w-4 ${mode === 'wait' ? 'text-amber-300' : 'text-slate-400'}`}
                    />
                    Wait Mode
                  </div>
                  <p className="mt-1 text-[11px] text-slate-400">
                    Pauses at Hit Line until you hold the target chord.
                  </p>
                </button>
              </div>
            </div>

            {/* Speed Modifier */}
            <div className="mt-5">
              <div className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-400">
                Difficulty
              </div>
              <div className="grid grid-cols-3 gap-2">
                {DIFFICULTIES.map((level) => (
                  <button
                    key={level}
                    type="button"
                    onClick={() => onDifficultyChange?.(level)}
                    className={`rounded-lg border px-2 py-2 text-[11px] font-bold transition ${
                      activeDifficulty === level
                        ? 'border-fuchsia-400 bg-fuchsia-500/20 text-fuchsia-200'
                        : 'border-slate-800 bg-slate-950/70 text-slate-400 hover:border-slate-700 hover:text-white'
                    }`}
                  >
                    {level}
                  </button>
                ))}
              </div>
            </div>

            {/* Speed Modifier */}
            <div className="mt-5">
              <div className="mb-2 flex items-center justify-between text-xs">
                <span className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-slate-400">
                  <Gauge className="h-3.5 w-3.5" />
                  Speed Modifier
                </span>
                <span className="font-mono font-bold text-cyan-300">
                  {speedRate.toFixed(2)}x
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {SPEED_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => onSpeedChange(preset)}
                    className={`rounded-lg border px-3 py-1.5 font-mono text-xs font-bold transition ${
                      Math.abs(speedRate - preset) < 0.01
                        ? 'border-cyan-400 bg-cyan-500/20 text-cyan-300'
                        : 'border-slate-800 bg-slate-950/70 text-slate-400 hover:border-slate-700 hover:text-white'
                    }`}
                  >
                    {preset.toFixed(2)}x
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Big osu!-style PLAY Button */}
          <button
            type="button"
            onClick={() => onStartGame(activeEntry)}
            className="mt-6 flex w-full items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-r from-cyan-500 via-sky-500 to-fuchsia-500 py-4 text-base font-black uppercase tracking-widest text-white shadow-xl shadow-cyan-500/25 transition hover:brightness-110 active:scale-[0.99]"
          >
            <Play className="h-5 w-5 fill-white" />
            Play Now
          </button>
        </section>

        {/* Right Column: Interactive Beatmap / Song List */}
        <section className="flex flex-col overflow-hidden rounded-2xl border border-slate-800/90 bg-slate-900/65 backdrop-blur-md lg:col-span-7">
          {/* Search & Filter Tabs */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 p-4">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search songs..."
                className="w-full rounded-xl border border-slate-800 bg-slate-950 py-2 pr-3 pl-9 text-xs text-white placeholder-slate-500 outline-none focus:border-cyan-400"
              />
            </div>

            <div className="flex rounded-xl border border-slate-800 bg-slate-950 p-1 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setFilterTab('all')}
                className={`rounded-lg px-3 py-1.5 transition ${
                  filterTab === 'all'
                    ? 'bg-cyan-500/20 text-cyan-300'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                All ({allEntries.length})
              </button>
              <button
                type="button"
                onClick={() => setFilterTab('favorites')}
                className={`flex items-center gap-1 rounded-lg px-3 py-1.5 transition ${
                  filterTab === 'favorites'
                    ? 'bg-amber-500/20 text-amber-300'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Star className="h-3 w-3" />
                Favorites ({songs.filter((s) => s.is_favorite).length})
              </button>
            </div>
          </div>

          {/* Song Cards */}
          <div className="flex-1 space-y-2.5 overflow-y-auto p-4">
            {apiError && (
              <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200">
                Backend offline ({apiError}). Demo track is ready to play.
              </div>
            )}

            {isLoading ? (
              <div className="flex items-center justify-center py-12 text-xs text-slate-400">
                <Loader2 className="mr-2 h-4 w-4 animate-spin text-cyan-400" />
                Loading beatmaps...
              </div>
            ) : filteredEntries.length === 0 ? (
              <div className="rounded-xl border border-slate-800 bg-slate-950/40 p-8 text-center text-xs text-slate-400">
                {filterTab === 'favorites'
                  ? 'No favorite songs yet. Click the ★ icon on any uploaded song!'
                  : 'No matching songs found.'}
              </div>
            ) : (
              filteredEntries.map((item) => {
                const isSelected = activeEntry.id === item.id;
                const itemProgress = progression?.songs?.[item.id];
                return (
                  <div
                    key={item.id}
                    onClick={() => onSelectSongMeta(item)}
                    className={`group flex cursor-pointer items-center justify-between gap-3 rounded-xl border p-3.5 transition ${
                      isSelected
                        ? 'border-cyan-400/80 bg-gradient-to-r from-cyan-500/15 to-fuchsia-500/10 shadow-lg shadow-cyan-500/10'
                        : 'border-slate-800/90 bg-slate-950/55 hover:border-slate-700 hover:bg-slate-900/80'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="truncate text-sm font-bold text-white">
                          {item.title}
                        </span>
                        {item.is_demo && (
                          <span className="rounded bg-fuchsia-500/20 px-1.5 py-0.5 text-[10px] font-bold text-fuchsia-300">
                            DEMO
                          </span>
                        )}
                        <span className="rounded bg-fuchsia-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-fuchsia-300">
                          {item.difficulty || inferDifficulty(item)}
                        </span>
                      </div>
                      <div className="mt-0.5 text-xs text-slate-400">
                        {item.bpm} BPM · {formatDuration(item.duration_ms)}
                        {typeof item.id === 'number' && ` · ${item.plays_count || 0} plays`}
                      </div>
                      {itemProgress && (
                        <div className="mt-1 flex items-center gap-2 text-[10px]">
                          <span className="font-bold tracking-wider text-amber-300">
                            {'★'.repeat(itemProgress.stars)}{'☆'.repeat(3 - itemProgress.stars)}
                          </span>
                          <span className="text-slate-500">Mastery {itemProgress.mastery.toFixed(0)}%</span>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      {item.best_grade && (
                        <div className="rounded-lg border border-amber-400/30 bg-amber-500/15 px-2.5 py-1 font-mono text-xs font-black text-amber-300">
                          {item.best_grade}
                        </div>
                      )}

                      {typeof item.id === 'number' && (
                        <>
                          {user && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onToggleFavorite(item.id);
                              }}
                              className={`rounded-lg p-1.5 transition ${
                                item.is_favorite
                                  ? 'text-amber-300'
                                  : 'text-slate-500 hover:text-amber-200'
                              }`}
                              title="Favorite"
                            >
                              <Star
                                className={`h-4 w-4 ${item.is_favorite ? 'fill-amber-300' : ''}`}
                              />
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onDeleteSong(item.id);
                            }}
                            className="rounded-lg p-1.5 text-slate-500 transition hover:text-rose-400"
                            title="Delete Song"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>
      </div>

      <LeaderboardModal
        isOpen={leaderboardOpen}
        initialTab={leaderboardTab}
        instrument={instrument}
        selectedSong={activeEntry}
        currentUserId={user?.id}
        onClose={() => setLeaderboardOpen(false)}
      />

      {lessonOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-md">
          <div className="w-full max-w-lg rounded-2xl border border-emerald-400/30 bg-slate-900 p-5 shadow-2xl">
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 text-emerald-300">
                  <GraduationCap className="h-5 w-5" />
                  <h2 className="text-lg font-black text-white">Beginner Lessons</h2>
                </div>
                <p className="mt-1 text-xs text-slate-400">
                  Short guided drills. The game waits for each note or chord.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setLessonOpen(false)}
                className="rounded-lg px-2 py-1 text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                Close
              </button>
            </div>
            <div className="space-y-2.5">
              {LESSONS.map((lesson, index) => (
                <button
                  key={lesson.id}
                  type="button"
                  onClick={() => {
                    setLessonOpen(false);
                    onStartLesson?.(lesson.id);
                  }}
                  className="flex w-full items-center gap-3 rounded-xl border border-slate-800 bg-slate-950/70 p-3 text-left transition hover:border-emerald-400/60 hover:bg-emerald-500/10"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-500/15 font-mono text-sm font-black text-emerald-300">
                    {index + 1}
                  </span>
                  <span>
                    <span className="block text-sm font-bold text-white">{lesson.title}</span>
                    <span className="mt-0.5 block text-xs text-slate-400">{lesson.description}</span>
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
