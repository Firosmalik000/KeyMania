import { useState } from 'react';
import {
  History,
  Library,
  Loader2,
  Play,
  Trash2,
  Trophy,
  Upload,
  X,
} from 'lucide-react';
import { fetchSongScores } from '../services/api';

function formatDuration(ms) {
  const totalSec = Math.max(0, Math.floor((ms || 0) / 1000));
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export default function SongLibrary({
  isOpen,
  songs = [],
  currentSongId,
  isLoading,
  apiError,
  onClose,
  onSelectSong,
  onSelectDemo,
  onUploadToLibrary,
  onDeleteSong,
}) {
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [historySongId, setHistorySongId] = useState(null);
  const [historyRows, setHistoryRows] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  if (!isOpen) return null;

  const handleLibraryFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError('');
    setUploading(true);
    try {
      await onUploadToLibrary(file);
    } catch (err) {
      setUploadError(err.message || 'Upload failed.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleToggleHistory = async (songId) => {
    if (historySongId === songId) {
      setHistorySongId(null);
      setHistoryRows([]);
      return;
    }
    setHistorySongId(songId);
    setHistoryLoading(true);
    try {
      const rows = await fetchSongScores(songId);
      setHistoryRows(rows);
    } catch {
      setHistoryRows([]);
    } finally {
      setHistoryLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/75 backdrop-blur-sm">
      <div className="flex h-full w-full max-w-lg flex-col border-l border-slate-800 bg-slate-900 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <Library className="h-5 w-5 text-cyan-400" />
            <div>
              <h2 className="text-base font-bold text-white">Song Library</h2>
              <p className="text-xs text-slate-400">
                Upload .mid tracks & track Personal Best scores
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Upload Bar */}
        <div className="border-b border-slate-800/80 bg-slate-950/50 px-5 py-3">
          <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-cyan-500/40 bg-cyan-500/10 px-4 py-2.5 text-xs font-semibold text-cyan-300 transition hover:border-cyan-400 hover:bg-cyan-500/15">
            {uploading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Uploading to Laravel API...
              </>
            ) : (
              <>
                <Upload className="h-4 w-4" />
                Upload & Save .mid to Library
              </>
            )}
            <input
              type="file"
              accept=".mid,.midi"
              onChange={handleLibraryFileChange}
              disabled={uploading}
              className="hidden"
            />
          </label>
          {uploadError && (
            <p className="mt-2 text-xs text-rose-400">{uploadError}</p>
          )}
        </div>

        {/* Song List */}
        <div className="flex-1 space-y-2.5 overflow-y-auto p-4">
          {/* Built-in Demo */}
          <div
            className={`flex items-center justify-between rounded-xl border p-3.5 transition ${
              currentSongId === 'demo-progression'
                ? 'border-cyan-500/60 bg-cyan-500/10'
                : 'border-slate-800 bg-slate-950/50 hover:border-slate-700'
            }`}
          >
            <div>
              <div className="text-sm font-semibold text-white">
                Demo: C → G → Am → F Progression
              </div>
              <div className="mt-0.5 text-xs text-slate-400">
                Built-in · 100 BPM · 0:21
              </div>
            </div>
            <button
              onClick={() => {
                onSelectDemo();
                onClose();
              }}
              className="flex items-center gap-1.5 rounded-lg bg-cyan-500 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-cyan-400"
            >
              <Play className="h-3.5 w-3.5" />
              Play
            </button>
          </div>

          {apiError && (
            <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200">
              Backend offline ({apiError}). You can still play the Demo or upload local `.mid` files from the top bar.
            </div>
          )}

          {isLoading ? (
            <div className="flex items-center justify-center py-10 text-xs text-slate-400">
              <Loader2 className="mr-2 h-4 w-4 animate-spin text-cyan-400" />
              Loading songs...
            </div>
          ) : songs.length === 0 && !apiError ? (
            <div className="rounded-xl border border-slate-800 bg-slate-950/40 p-6 text-center text-xs text-slate-400">
              No saved songs yet. Upload a `.mid` file above to save it to the database!
            </div>
          ) : (
            songs.map((s) => {
              const isSelected = currentSongId === s.id;
              const showingHistory = historySongId === s.id;
              return (
                <div
                  key={s.id}
                  className={`rounded-xl border p-3.5 transition ${
                    isSelected
                      ? 'border-cyan-500/60 bg-cyan-500/10'
                      : 'border-slate-800 bg-slate-950/50 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-semibold text-white">
                        {s.title}
                      </div>
                      <div className="mt-0.5 text-xs text-slate-400">
                        {s.bpm} BPM · {formatDuration(s.duration_ms)} · {s.plays_count || 0} plays
                      </div>

                      {s.best_score !== null && s.best_score !== undefined && (
                        <div className="mt-2 inline-flex items-center gap-1.5 rounded-md border border-amber-400/30 bg-amber-500/10 px-2 py-0.5 text-[11px] font-semibold text-amber-200">
                          <Trophy className="h-3 w-3 text-amber-300" />
                          Best: {Number(s.best_score).toLocaleString()} · {s.best_grade} (
                          {Number(s.best_accuracy).toFixed(1)}%)
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => handleToggleHistory(s.id)}
                        title="Score History"
                        className={`rounded-lg border p-1.5 transition ${
                          showingHistory
                            ? 'border-cyan-500/50 bg-cyan-500/20 text-cyan-300'
                            : 'border-slate-700 bg-slate-900 text-slate-400 hover:text-white'
                        }`}
                      >
                        <History className="h-3.5 w-3.5" />
                      </button>

                      <button
                        onClick={() => onDeleteSong(s.id)}
                        title="Delete Song"
                        className="rounded-lg border border-slate-700 bg-slate-900 p-1.5 text-slate-400 transition hover:border-rose-500/50 hover:text-rose-300"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>

                      <button
                        onClick={() => {
                          onSelectSong(s);
                          onClose();
                        }}
                        className="flex items-center gap-1 rounded-lg bg-cyan-500 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-cyan-400"
                      >
                        <Play className="h-3.5 w-3.5" />
                        Play
                      </button>
                    </div>
                  </div>

                  {/* Expandable Score History */}
                  {showingHistory && (
                    <div className="mt-3 border-t border-slate-800 pt-2.5">
                      {historyLoading ? (
                        <div className="text-[11px] text-slate-400">Loading history...</div>
                      ) : historyRows.length === 0 ? (
                        <div className="text-[11px] text-slate-500">No scores recorded yet.</div>
                      ) : (
                        <div className="space-y-1 max-h-36 overflow-y-auto">
                          {historyRows.map((row) => (
                            <div
                              key={row.id}
                              className="flex items-center justify-between rounded bg-slate-900/90 px-2.5 py-1 text-[11px]"
                            >
                              <span className="font-mono font-bold text-cyan-300">
                                {row.grade} · {Number(row.score).toLocaleString()}
                              </span>
                              <span className="text-slate-400">
                                {Number(row.accuracy).toFixed(1)}% · {row.mode} ({Number(row.speed_rate).toFixed(2)}x)
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
