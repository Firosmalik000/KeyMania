import { useEffect, useState } from 'react';
import { Crown, Globe, Loader2, Medal, Music2, Trophy, X } from 'lucide-react';
import { fetchGlobalLeaderboard, fetchSongLeaderboard } from '../services/api';

const RANK_BADGE = {
  1: 'bg-amber-400/20 text-amber-300 border-amber-400/50',
  2: 'bg-slate-300/20 text-slate-200 border-slate-300/40',
  3: 'bg-orange-400/20 text-orange-300 border-orange-400/40',
};

export default function LeaderboardModal({
  isOpen,
  initialTab = 'global',
  instrument = 'piano',
  selectedSong,
  currentUserId,
  onClose,
}) {
  const [tabOverride, setTabOverride] = useState(null);
  const [globalRows, setGlobalRows] = useState([]);
  const [songRows, setSongRows] = useState([]);
  const [loading, setLoading] = useState(false);

  const hasSong = selectedSong && typeof selectedSong.id === 'number';
  const defaultTab = initialTab === 'song' && hasSong ? 'song' : 'global';
  const tab = tabOverride && (tabOverride !== 'song' || hasSong) ? tabOverride : defaultTab;

  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      try {
        if (tab === 'global') {
          const data = await fetchGlobalLeaderboard(instrument);
          if (!cancelled) setGlobalRows(data);
        } else if (hasSong) {
          const data = await fetchSongLeaderboard(selectedSong.id);
          if (!cancelled) setSongRows(data);
        }
      } catch {
        if (!cancelled) {
          if (tab === 'global') setGlobalRows([]);
          else setSongRows([]);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [isOpen, tab, instrument, hasSong, selectedSong?.id]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-md">
      <div className="relative flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-800 bg-slate-900 shadow-2xl">
        <div className="h-1.5 w-full bg-gradient-to-r from-amber-400 via-cyan-400 to-fuchsia-500" />

        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <Trophy className="h-5 w-5 text-amber-300" />
            <div>
              <h2 className="text-base font-black text-white">KeyMania Leaderboard</h2>
              <p className="text-xs text-slate-400">
                Ranked Total Score & Per-Song Top Players
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              setTabOverride(null);
              onClose();
            }}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 border-b border-slate-800/80 bg-slate-950/50 px-6 py-3">
          <button
            type="button"
            onClick={() => setTabOverride('global')}
            className={`flex items-center gap-1.5 rounded-xl border px-3.5 py-1.5 text-xs font-bold transition ${
              tab === 'global'
                ? 'border-amber-400/50 bg-amber-500/15 text-amber-300'
                : 'border-slate-800 bg-slate-900 text-slate-400 hover:text-white'
            }`}
          >
            <Globe className="h-3.5 w-3.5" />
            Global Total Score
          </button>

          <button
            type="button"
            disabled={!hasSong}
            onClick={() => hasSong && setTabOverride('song')}
            className={`flex items-center gap-1.5 rounded-xl border px-3.5 py-1.5 text-xs font-bold transition disabled:cursor-not-allowed disabled:opacity-40 ${
              tab === 'song'
                ? 'border-cyan-400/50 bg-cyan-500/15 text-cyan-300'
                : 'border-slate-800 bg-slate-900 text-slate-400 hover:text-white'
            }`}
          >
            <Music2 className="h-3.5 w-3.5" />
            {hasSong ? `Song: ${selectedSong.title}` : 'Select an uploaded song'}
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {loading ? (
            <div className="flex items-center justify-center py-14 text-xs text-slate-400">
              <Loader2 className="mr-2 h-4 w-4 animate-spin text-cyan-400" />
              Loading rankings...
            </div>
          ) : tab === 'global' ? (
            globalRows.length === 0 ? (
              <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-8 text-center text-xs text-slate-400">
                No ranked scores yet. Sign in and finish a song from the library to claim #1!
              </div>
            ) : (
              <div className="space-y-2">
                {globalRows.map((row) => {
                  const isMe = currentUserId && row.user_id === currentUserId;
                  const badgeStyle =
                    RANK_BADGE[row.rank] || 'bg-slate-800 text-slate-300 border-slate-700';
                  return (
                    <div
                      key={row.user_id}
                      className={`flex items-center justify-between rounded-xl border px-4 py-3 ${
                        isMe
                          ? 'border-cyan-400/60 bg-cyan-500/10'
                          : 'border-slate-800 bg-slate-950/60'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className={`flex h-8 w-8 items-center justify-center rounded-lg border font-mono text-xs font-black ${badgeStyle}`}
                        >
                          {row.rank === 1 ? <Crown className="h-4 w-4" /> : `#${row.rank}`}
                        </span>
                        <div>
                          <div className="flex items-center gap-2 text-sm font-bold text-white">
                            <span>{row.name}</span>
                            {isMe && (
                              <span className="rounded bg-cyan-500/20 px-1.5 py-0.5 text-[10px] font-bold text-cyan-300">
                                YOU
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-400">
                            {row.songs_played} songs · Avg {Number(row.avg_accuracy).toFixed(1)}%
                          </div>
                        </div>
                      </div>

                      <div className="text-right">
                        <div className="font-mono text-base font-black text-amber-300">
                          {Number(row.total_score).toLocaleString()}
                        </div>
                        <div className="text-[10px] uppercase tracking-wider text-slate-500">
                          Ranked Score
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )
          ) : songRows.length === 0 ? (
            <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-8 text-center text-xs text-slate-400">
              No player scores on this song yet. Be the first!
            </div>
          ) : (
            <div className="space-y-2">
              {songRows.map((row) => {
                const isMe = currentUserId && row.user_id === currentUserId;
                const badgeStyle =
                  RANK_BADGE[row.rank] || 'bg-slate-800 text-slate-300 border-slate-700';
                return (
                  <div
                    key={`${row.user_id}-${row.rank}`}
                    className={`flex items-center justify-between rounded-xl border px-4 py-3 ${
                      isMe
                        ? 'border-cyan-400/60 bg-cyan-500/10'
                        : 'border-slate-800 bg-slate-950/60'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className={`flex h-8 w-8 items-center justify-center rounded-lg border font-mono text-xs font-black ${badgeStyle}`}
                      >
                        {row.rank === 1 ? <Medal className="h-4 w-4" /> : `#${row.rank}`}
                      </span>
                      <div>
                        <div className="flex items-center gap-2 text-sm font-bold text-white">
                          <span>{row.name}</span>
                          {isMe && (
                            <span className="rounded bg-cyan-500/20 px-1.5 py-0.5 text-[10px] font-bold text-cyan-300">
                              YOU
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {Number(row.accuracy).toFixed(1)}% · {row.max_combo}x combo · {row.mode} (
                          {Number(row.speed_rate).toFixed(2)}x)
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <span className="rounded-lg border border-amber-400/30 bg-amber-500/15 px-2.5 py-1 font-mono text-xs font-black text-amber-300">
                        {row.grade}
                      </span>
                      <div className="font-mono text-base font-black text-white">
                        {Number(row.score).toLocaleString()}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
