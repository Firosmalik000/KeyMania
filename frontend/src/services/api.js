const API_BASE = (import.meta.env.VITE_API_URL || 'https://piano-app.test/api').replace(/\/+$/, '');
const TOKEN_KEY = 'keymania_auth_token';

export function getAuthToken() {
  try {
    return localStorage.getItem(TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

export function setAuthToken(token) {
  try {
    if (token) {
      localStorage.setItem(TOKEN_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

async function requestJson(path, options = {}) {
  const token = getAuthToken();
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      Accept: 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  });

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const data = await res.json();
      if (data?.message) message = data.message;
    } catch {
      // Ignore parse error
    }
    const error = new Error(message);
    error.status = res.status;
    throw error;
  }

  return res.json();
}

// Auth
export async function register({ name, email, password }) {
  const data = await requestJson('/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, email, password }),
  });
  if (data.token) setAuthToken(data.token);
  return data;
}

export async function login({ email, password }) {
  const data = await requestJson('/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  if (data.token) setAuthToken(data.token);
  return data;
}

export async function fetchMe() {
  return requestJson('/auth/me');
}

export async function fetchProgression() {
  return requestJson('/progression');
}

export async function saveProgressionSession(payload) {
  return requestJson('/progression/sessions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

export async function logout() {
  try {
    await requestJson('/auth/logout', { method: 'POST' });
  } finally {
    setAuthToken('');
  }
}

// Songs & Favorites
export async function fetchSongs(instrument = 'piano') {
  const query = instrument ? `?instrument=${encodeURIComponent(instrument)}` : '';
  return requestJson(`/songs${query}`);
}

export async function uploadSong({
  file,
  title,
  artist = '',
  instrument = 'piano',
  bpm = 120,
  durationMs = 0,
}) {
  const formData = new FormData();
  formData.append('midi', file);
  formData.append('title', title);
  formData.append('instrument', instrument);
  if (artist) formData.append('artist', artist);
  formData.append('bpm', String(Math.round(bpm)));
  formData.append('duration_ms', String(Math.round(durationMs)));

  return requestJson('/songs', {
    method: 'POST',
    body: formData,
  });
}

export async function fetchSongMidiBuffer(songId) {
  const token = getAuthToken();
  const res = await fetch(`${API_BASE}/songs/${songId}/midi`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!res.ok) {
    throw new Error(`Failed to fetch MIDI (${res.status})`);
  }
  return res.arrayBuffer();
}

export async function deleteSong(songId) {
  return requestJson(`/songs/${songId}`, {
    method: 'DELETE',
  });
}

export async function toggleFavorite(songId) {
  return requestJson(`/songs/${songId}/favorite`, {
    method: 'POST',
  });
}

// Scores
export async function saveScore(payload) {
  return requestJson('/scores', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });
}

export async function fetchSongScores(songId) {
  return requestJson(`/songs/${songId}/scores`);
}

// Leaderboards
export async function fetchGlobalLeaderboard(instrument = 'piano') {
  const query = instrument ? `?instrument=${encodeURIComponent(instrument)}` : '';
  return requestJson(`/leaderboard${query}`);
}

export async function fetchSongLeaderboard(songId) {
  return requestJson(`/songs/${songId}/leaderboard`);
}
