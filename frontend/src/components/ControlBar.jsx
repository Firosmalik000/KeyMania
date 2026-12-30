import { useRef } from 'react';
import {
  ArrowLeft,
  Bell,
  Gauge,
  Keyboard,
  Library,
  Music,
  Pause,
  Play,
  Repeat,
  RotateCcw,
  Upload,
  Usb,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';

function formatTime(ms) {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export default function ControlBar({
  song,
  isPlaying,
  currentTimeMs,
  mode,
  speedRate,
  audioOn,
  midiStatus,
  loopStartMs,
  loopEndMs,
  loopEnabled,
  difficulty,
  countdownActive,
  metronomeOn,
  onTogglePlay,
  onRestart,
  onSeek,
  onModeChange,
  onSpeedChange,
  onToggleAudio,
  onToggleMetronome,
  onSetLoopA,
  onSetLoopB,
  onToggleLoop,
  onClearLoop,
  onFileUpload,
  onLoadDemo,
  onOpenLibrary,
  onBackToLobby,
}) {
  const fileInputRef = useRef(null);
  const midiConnected = midiStatus.devices.length > 0;
  const durationMs = Math.max(1, song?.durationMs || 1);
  const progressPct = Math.min(100, Math.max(0, (currentTimeMs / durationMs) * 100));

  const loopAPct = loopStartMs !== null ? (loopStartMs / durationMs) * 100 : null;
  const loopBPct = loopEndMs !== null ? (loopEndMs / durationMs) * 100 : null;

  const handleProgressClick = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    onSeek?.(Math.round(ratio * durationMs));
  };

  return (
    <header className="flex flex-col border-b border-slate-800/80 bg-slate-950/90 backdrop-blur">
      <div className="flex flex-wrap items-center justify-between gap-2.5 px-3 py-2 sm:px-4">
        {/* Brand + Song Info */}
        <div className="flex items-center gap-3">
          {onBackToLobby && (
            <button
              onClick={onBackToLobby}
              title="Back to osu! Lobby"
              className="flex items-center gap-1 rounded-lg border border-slate-700/80 bg-slate-900 px-2.5 py-1.5 text-xs font-semibold text-slate-300 transition hover:border-cyan-500/60 hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Lobby</span>
            </button>
          )}
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-cyan-500 to-fuchsia-500 shadow-lg shadow-cyan-500/20">
              <Music className="h-4 w-4 text-white" />
            </div>
            <div>
              <h1 className="text-sm font-bold tracking-tight text-white">KeyMania</h1>
              <p className="text-[11px] text-slate-400 truncate max-w-[180px] sm:max-w-[240px]">
                {song.title}
              </p>
            </div>
          </div>

          <div className="hidden h-6 w-px bg-slate-800 lg:block" />

          <div className="hidden lg:block text-[11px] text-slate-400 font-mono">
            {difficulty} · {song.bpm} BPM · {song.notes.length} notes · {formatTime(currentTimeMs)} /{' '}
            {formatTime(durationMs)}
          </div>
        </div>

        {/* Transport, Mode, Speed & A-B Loop */}
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          <button
            onClick={onTogglePlay}
            disabled={countdownActive}
            className="flex items-center gap-1.5 rounded-lg bg-cyan-500 px-3 py-1.5 text-xs font-semibold text-slate-950 transition hover:bg-cyan-400 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            {isPlaying ? 'Pause' : 'Play'}
          </button>

          <button
            onClick={onRestart}
            disabled={countdownActive}
            title="Restart"
            className="flex items-center justify-center rounded-lg border border-slate-700/80 bg-slate-900 p-1.5 text-slate-300 transition hover:border-slate-600 hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>

          {/* Mode Toggle */}
          <div className="flex rounded-lg border border-slate-700/80 bg-slate-900 p-0.5 text-[11px] font-semibold">
            <button
              onClick={() => onModeChange('rhythm')}
              className={`rounded-md px-2.5 py-1 transition ${
                mode === 'rhythm'
                  ? 'bg-cyan-500/20 text-cyan-300'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Rhythm
            </button>
            <button
              onClick={() => onModeChange('wait')}
              className={`rounded-md px-2.5 py-1 transition ${
                mode === 'wait'
                  ? 'bg-amber-500/20 text-amber-300'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Wait Mode
            </button>
          </div>

          {/* Speed Control */}
          <div className="flex items-center gap-1.5 rounded-lg border border-slate-700/80 bg-slate-900 px-2.5 py-1">
            <Gauge className="h-3.5 w-3.5 text-slate-400" />
            <input
              type="range"
              min="0.25"
              max="1.5"
              step="0.05"
              value={speedRate}
              onChange={(e) => onSpeedChange(parseFloat(e.target.value))}
              className="h-1.5 w-16 sm:w-20 cursor-pointer accent-cyan-400"
              title="Playback Speed"
            />
            <button
              onClick={() => onSpeedChange(1)}
              title="Reset to 1.00x"
              className="font-mono text-[11px] font-semibold text-cyan-300 hover:text-cyan-200 w-10 text-right"
            >
              {speedRate.toFixed(2)}x
            </button>
          </div>

          {/* A-B Loop Controls */}
          <div className="flex items-center gap-1 rounded-lg border border-slate-700/80 bg-slate-900 px-1.5 py-1 text-[11px]">
            <button
              onClick={onSetLoopA}
              title="Set Loop Start (A)"
              className={`rounded px-1.5 py-0.5 font-mono font-semibold transition ${
                loopStartMs !== null
                  ? 'bg-fuchsia-500/25 text-fuchsia-300'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              A
            </button>
            <button
              onClick={onSetLoopB}
              title="Set Loop End (B)"
              className={`rounded px-1.5 py-0.5 font-mono font-semibold transition ${
                loopEndMs !== null
                  ? 'bg-fuchsia-500/25 text-fuchsia-300'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              B
            </button>
            <button
              onClick={onToggleLoop}
              disabled={loopStartMs === null || loopEndMs === null || loopEndMs <= loopStartMs}
              title="Toggle A–B Loop"
              className={`flex items-center gap-1 rounded px-1.5 py-0.5 font-semibold transition disabled:opacity-35 ${
                loopEnabled
                  ? 'bg-emerald-500/25 text-emerald-300'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Repeat className="h-3 w-3" />
            </button>
            {(loopStartMs !== null || loopEndMs !== null) && (
              <button
                onClick={onClearLoop}
                title="Clear A–B Loop"
                className="rounded p-0.5 text-slate-400 hover:text-rose-300"
              >
                <X className="h-3 w-3" />
              </button>
            )}
          </div>

          <button
            onClick={onToggleAudio}
            title={audioOn ? 'Mute Synth' : 'Enable Synth'}
            className={`flex items-center gap-1 rounded-lg border px-2 py-1.5 text-xs font-medium transition ${
              audioOn
                ? 'border-slate-700 bg-slate-900 text-cyan-300 hover:border-slate-600'
                : 'border-slate-800 bg-slate-900/50 text-slate-500 hover:text-slate-300'
            }`}
          >
            {audioOn ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
          </button>

          <button
            onClick={onToggleMetronome}
            title={metronomeOn ? 'Disable metronome' : 'Enable metronome'}
            className={`flex items-center gap-1 rounded-lg border px-2 py-1.5 text-xs font-medium transition ${
              metronomeOn
                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300 hover:border-emerald-400'
                : 'border-slate-800 bg-slate-900/50 text-slate-500 hover:text-slate-300'
            }`}
          >
            <Bell className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Beat</span>
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept=".mid,.midi"
            onChange={onFileUpload}
            className="hidden"
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-slate-200 transition hover:border-cyan-500/60 hover:text-white"
          >
            <Upload className="h-3.5 w-3.5 text-cyan-400" />
            <span className="hidden sm:inline">.mid</span>
          </button>

          <button
            onClick={onOpenLibrary}
            className="flex items-center gap-1.5 rounded-lg border border-cyan-500/40 bg-cyan-500/10 px-2.5 py-1.5 text-xs font-semibold text-cyan-300 transition hover:bg-cyan-500/20"
          >
            <Library className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Library</span>
          </button>

          <button
            onClick={onLoadDemo}
            className="rounded-lg border border-slate-700/70 bg-slate-900/70 px-2.5 py-1.5 text-xs font-medium text-slate-300 transition hover:border-fuchsia-500/60 hover:text-white"
          >
            Demo
          </button>
        </div>

        {/* MIDI Status Badge */}
        <div
          className={`hidden xl:flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium ${
            midiConnected
              ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
              : 'border-slate-700 bg-slate-900 text-slate-400'
          }`}
        >
          {midiConnected ? (
            <>
              <Usb className="h-3 w-3 text-emerald-400" />
              <span>{midiStatus.devices[0].name}</span>
            </>
          ) : (
            <>
              <Keyboard className="h-3 w-3 text-cyan-400" />
              <span>
                PC Keys (Oct {midiStatus.octaveShift >= 0 ? `+${midiStatus.octaveShift}` : midiStatus.octaveShift})
              </span>
            </>
          )}
        </div>
      </div>

      {/* Interactive Seek & A-B Loop Progress Bar */}
      <div
        onClick={handleProgressClick}
        role="progressbar"
        aria-label="Song progress"
        aria-valuemin="0"
        aria-valuemax={durationMs}
        aria-valuenow={currentTimeMs}
        className="group relative h-1.5 w-full cursor-pointer bg-slate-900"
        title="Click to seek"
      >
        {/* A-B Loop Highlight Region */}
        {loopAPct !== null && loopBPct !== null && loopBPct > loopAPct && (
          <div
            className={`absolute top-0 bottom-0 ${
              loopEnabled ? 'bg-fuchsia-500/45' : 'bg-fuchsia-500/20'
            }`}
            style={{ left: `${loopAPct}%`, width: `${loopBPct - loopAPct}%` }}
          />
        )}

        {/* Current Playhead */}
        <div
          className="h-full bg-gradient-to-r from-cyan-400 to-fuchsia-500 transition-[width] duration-75"
          style={{ width: `${progressPct}%` }}
        />
      </div>
    </header>
  );
}
