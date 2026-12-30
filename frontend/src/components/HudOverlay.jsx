const JUDGMENT_STYLES = {
  PERFECT: 'text-cyan-300 drop-shadow-[0_0_16px_rgba(34,211,238,0.85)]',
  GOOD: 'text-emerald-300 drop-shadow-[0_0_14px_rgba(52,211,153,0.75)]',
  MISS: 'text-rose-400 drop-shadow-[0_0_14px_rgba(251,113,133,0.75)]',
};

const GRADE_COLORS = {
  SS: 'text-amber-300 border-amber-400/50 bg-amber-500/15',
  S: 'text-cyan-300 border-cyan-400/50 bg-cyan-500/15',
  A: 'text-emerald-300 border-emerald-400/50 bg-emerald-500/15',
  B: 'text-sky-300 border-sky-400/50 bg-sky-500/15',
  C: 'text-violet-300 border-violet-400/50 bg-violet-500/15',
  D: 'text-rose-300 border-rose-400/50 bg-rose-500/15',
};

export default function HudOverlay({
  stats,
  mode,
  speedRate,
  lastJudgment,
  detectedChord,
  isWaitingForNotes,
  waitingNoteNames = [],
}) {
  return (
    <div className="pointer-events-none absolute inset-0 flex flex-col justify-between">
      {/* Top HUD Bar */}
      <div className="flex items-start justify-between p-3 sm:p-4">
        {/* Left: Legend & Mode/Speed */}
        <div className="flex flex-col gap-1.5">
          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
            <span
              className={`rounded-md border px-2 py-0.5 font-semibold uppercase tracking-wider backdrop-blur ${
                mode === 'wait'
                  ? 'border-amber-400/40 bg-amber-500/15 text-amber-300'
                  : 'border-cyan-400/40 bg-cyan-500/15 text-cyan-300'
              }`}
            >
              {mode === 'wait' ? 'Wait Mode' : 'Rhythm Mode'}
            </span>
            <span className="rounded-md border border-slate-700/80 bg-slate-900/75 px-2 py-0.5 font-mono text-slate-300 backdrop-blur">
              {speedRate.toFixed(2)}x
            </span>
          </div>

          <div className="hidden sm:flex items-center gap-2 text-[11px] text-slate-400">
            <span className="flex items-center gap-1 rounded bg-slate-900/75 px-2 py-0.5 border border-slate-800/80">
              <span className="h-2 w-2 rounded-full bg-cyan-400" />
              LH
            </span>
            <span className="flex items-center gap-1 rounded bg-slate-900/75 px-2 py-0.5 border border-slate-800/80">
              <span className="h-2 w-2 rounded-full bg-fuchsia-400" />
              RH
            </span>
            <span className="rounded bg-slate-900/75 px-2 py-0.5 border border-slate-800/80">
              Z–M · Q–P · [ / ] Oct
            </span>
          </div>
        </div>

        {/* Right: Score, Accuracy, Grade, Combo */}
        <div className="flex flex-col items-end gap-1">
          <div className="flex items-center gap-2.5 rounded-xl border border-slate-800/90 bg-slate-950/75 px-3.5 py-2 backdrop-blur-md shadow-xl">
            <div className="text-right">
              <div className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
                Score
              </div>
              <div className="font-mono text-xl font-bold tabular-nums leading-none text-white sm:text-2xl">
                {stats.score.toLocaleString()}
              </div>
            </div>

            <div className="h-7 w-px bg-slate-800" />

            <div className="text-right">
              <div className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
                Accuracy
              </div>
              <div className="font-mono text-base font-semibold tabular-nums leading-none text-cyan-300 sm:text-lg">
                {stats.accuracy.toFixed(1)}%
              </div>
            </div>

            <div
              className={`flex h-9 w-9 items-center justify-center rounded-lg border font-black text-base ${
                GRADE_COLORS[stats.grade] || GRADE_COLORS.D
              }`}
            >
              {stats.grade}
            </div>
          </div>

          {stats.combo > 0 && (
            <div className="mt-1 flex items-baseline gap-1.5 rounded-lg bg-slate-950/60 px-3 py-1 backdrop-blur">
              <span className="font-mono text-2xl font-black tabular-nums text-amber-300 drop-shadow-[0_0_10px_rgba(252,211,77,0.45)]">
                {stats.combo}x
              </span>
              <span className="text-[11px] font-bold uppercase tracking-widest text-slate-300">
                Combo
              </span>
              <span className="ml-1 rounded bg-amber-400/15 px-1.5 py-0.5 font-mono text-[11px] font-bold text-amber-200">
                ×{stats.multiplier || 1}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Center / Above Hit Line Floating Badges */}
      <div className="relative mb-[24vh] flex flex-col items-center justify-end gap-2">
        {/* Wait Mode Prompt */}
        {isWaitingForNotes && waitingNoteNames.length > 0 && (
          <div className="animate-pulse rounded-full border border-amber-400/50 bg-amber-500/20 px-4 py-1.5 text-xs font-semibold text-amber-200 shadow-lg shadow-amber-500/10 backdrop-blur-md">
            HOLD: {waitingNoteNames.join(' + ')}
          </div>
        )}

        {/* Judgment Popup */}
        {lastJudgment && (
          <div key={lastJudgment.id} className="text-center">
            <div
              className={`text-2xl font-black uppercase tracking-widest sm:text-3xl transition-transform ${
                JUDGMENT_STYLES[lastJudgment.type] || 'text-white'
              }`}
            >
              {lastJudgment.type}
            </div>
            {lastJudgment.timingDeltaMs !== null && lastJudgment.timingDeltaMs !== undefined && (
              <div className="mt-1 rounded-full bg-slate-950/70 px-2.5 py-0.5 font-mono text-[11px] font-bold text-slate-300 backdrop-blur">
                {Math.abs(Math.round(lastJudgment.timingDeltaMs))}ms{' '}
                {lastJudgment.timingDeltaMs > 0 ? 'late' : 'early'}
              </div>
            )}
          </div>
        )}

        {/* Real-time Chord Detector Badge */}
        {detectedChord && (
          <div className="rounded-xl border border-fuchsia-400/40 bg-slate-950/85 px-4 py-1.5 text-center shadow-lg shadow-fuchsia-500/15 backdrop-blur-md">
            <div className="text-[9px] font-semibold uppercase tracking-widest text-fuchsia-300/80">
              Chord
            </div>
            <div className="font-mono text-xl font-black tracking-tight text-white">
              {detectedChord}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
