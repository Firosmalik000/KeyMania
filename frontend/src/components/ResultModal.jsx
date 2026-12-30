import { Award, RotateCcw, Trophy, X } from 'lucide-react';

const GRADE_STYLES = {
  SS: 'from-amber-300 via-yellow-200 to-amber-500 text-amber-300 shadow-amber-500/30',
  S: 'from-cyan-300 to-blue-500 text-cyan-300 shadow-cyan-500/30',
  A: 'from-emerald-300 to-teal-500 text-emerald-300 shadow-emerald-500/30',
  B: 'from-sky-300 to-indigo-500 text-sky-300 shadow-sky-500/30',
  C: 'from-violet-300 to-purple-500 text-violet-300 shadow-violet-500/30',
  D: 'from-rose-400 to-red-600 text-rose-400 shadow-rose-500/30',
};

export default function ResultModal({
  song,
  stats,
  mode,
  speedRate,
  personalBest,
  isNewBest,
  difficulty,
  progression,
  mistakeNotes = [],
  onRetry,
  onPracticeMistakes,
  onClose,
  onBackToLobby,
}) {
  if (!stats) return null;

  const gradeClass = GRADE_STYLES[stats.grade] || GRADE_STYLES.D;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-md">
      <div className="relative w-full max-w-md overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/95 shadow-2xl">
        {/* Top Accent Strip */}
        <div className="h-1.5 w-full bg-gradient-to-r from-cyan-400 via-fuchsia-500 to-amber-400" />

        <button
          onClick={onClose}
          className="absolute top-4 right-4 rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-white"
          title="Close"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="p-6">
          {/* Header */}
          <div className="mb-5">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-cyan-400">
              <Award className="h-4 w-4" />
              Stage Clear
            </div>
            <h2 className="mt-1 text-lg font-bold text-white truncate">{song.title}</h2>
            <p className="text-xs text-slate-400">
              {difficulty} · {mode === 'wait' ? 'Wait Mode' : 'Rhythm Mode'} · {speedRate.toFixed(2)}x Speed
            </p>
          </div>

          {/* Grade & Score Hero */}
          <div className="mb-5 flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/70 p-4">
            <div>
              <div className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                Final Score
              </div>
              <div className="font-mono text-3xl font-black tabular-nums text-white">
                {stats.score.toLocaleString()}
              </div>
              <div className="mt-1 flex items-center gap-2 text-xs">
                <span className="font-mono font-semibold text-cyan-300">
                  {stats.accuracy.toFixed(2)}%
                </span>
                <span className="text-slate-600">·</span>
                <span className="text-slate-300">
                  Max Combo {stats.maxCombo}x · Max Multiplier ×{stats.maxMultiplier || 1}
                </span>
              </div>
            </div>

            <div
              className={`flex h-20 w-20 items-center justify-center rounded-2xl border border-white/10 bg-slate-900 text-4xl font-black shadow-lg ${gradeClass}`}
            >
              {stats.grade}
            </div>
          </div>

          {/* Personal Best Banner */}
          {personalBest && (
            <div
              className={`mb-5 flex items-center justify-between rounded-lg border px-3.5 py-2 text-xs ${
                isNewBest
                  ? 'border-amber-400/40 bg-amber-500/15 text-amber-200'
                  : 'border-slate-800 bg-slate-950/50 text-slate-300'
              }`}
            >
              <div className="flex items-center gap-2 font-semibold">
                <Trophy className={`h-4 w-4 ${isNewBest ? 'text-amber-300' : 'text-slate-400'}`} />
                {isNewBest ? 'New Personal Best!' : 'Personal Best'}
              </div>
              <div className="font-mono font-bold">
                {personalBest.score.toLocaleString()} ({personalBest.grade})
              </div>
            </div>
          )}

          {progression && (
            <div className="mb-5 rounded-xl border border-fuchsia-400/30 bg-fuchsia-500/10 p-3">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="text-fuchsia-200">Progress Reward</span>
                <span className="font-mono text-fuchsia-300">+{progression.xpEarned} XP</span>
              </div>
              <div className="mt-2 flex items-center justify-between text-[11px] text-slate-300">
                <span className="text-amber-300">{'★'.repeat(progression.stars)}{'☆'.repeat(3 - progression.stars)}</span>
                <span>Mastery {progression.songProgress.mastery.toFixed(0)}%</span>
                <span>Level {progression.profile.level}</span>
              </div>
            </div>
          )}

          {/* Breakdown Grid */}
          <div className="mb-6 grid grid-cols-3 gap-2.5 text-center">
            <div className="rounded-xl border border-cyan-500/20 bg-cyan-500/10 p-3">
              <div className="text-[10px] font-bold uppercase tracking-wider text-cyan-300">
                Perfect
              </div>
              <div className="mt-1 font-mono text-xl font-bold text-white">
                {stats.perfectCount}
              </div>
            </div>
            <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-3">
              <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                Good
              </div>
              <div className="mt-1 font-mono text-xl font-bold text-white">
                {stats.goodCount}
              </div>
            </div>
            <div className="rounded-xl border border-rose-500/20 bg-rose-500/10 p-3">
              <div className="text-[10px] font-bold uppercase tracking-wider text-rose-300">
                Miss
              </div>
              <div className="mt-1 font-mono text-xl font-bold text-white">
                {stats.missCount}
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex flex-wrap items-center gap-3">
            {mistakeNotes.length > 0 && (
              <button
                onClick={onPracticeMistakes}
                className="flex flex-1 basis-full items-center justify-center gap-2 rounded-xl border border-amber-400/40 bg-amber-500/15 py-2.5 text-sm font-bold text-amber-200 transition hover:bg-amber-500/25 active:scale-[0.98]"
              >
                Practice {mistakeNotes.length} Mistake{mistakeNotes.length === 1 ? '' : 's'}
              </button>
            )}
            <button
              onClick={onRetry}
              className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-cyan-500 py-2.5 text-sm font-bold text-slate-950 transition hover:bg-cyan-400 active:scale-[0.98]"
            >
              <RotateCcw className="h-4 w-4" />
              Retry Song
            </button>
            {onBackToLobby ? (
              <button
                onClick={onBackToLobby}
                className="rounded-xl border border-slate-700 bg-slate-800/80 px-4 py-2.5 text-sm font-semibold text-slate-200 transition hover:bg-slate-800 hover:text-white"
              >
                Lobby
              </button>
            ) : (
              <button
                onClick={onClose}
                className="rounded-xl border border-slate-700 bg-slate-800/80 px-4 py-2.5 text-sm font-semibold text-slate-200 transition hover:bg-slate-800 hover:text-white"
              >
                Close
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
