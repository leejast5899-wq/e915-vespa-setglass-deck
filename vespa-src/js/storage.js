// Persistent current build, garage slots (max 12), and user preferences.
import { DEFAULT_STATE, sanitizeState } from './config.js';

const KEY_CURRENT = 'vespa_pride_current_v2';
const KEY_GARAGE = 'vespa_pride_garage_v2';
const KEY_PREFS = 'vespa_pride_prefs_v2';
const MAX_GARAGE = 12;

function readJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeJSON(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function loadCurrentState() {
  const saved = readJSON(KEY_CURRENT, null);
  return saved ? sanitizeState(saved) : { ...DEFAULT_STATE };
}

export function saveCurrentState(state) {
  writeJSON(KEY_CURRENT, sanitizeState(state));
}

export function loadGarage() {
  const list = readJSON(KEY_GARAGE, []);
  if (!Array.isArray(list)) return [];
  return list
    .filter((item) => item && item.id && item.state)
    .slice(0, MAX_GARAGE)
    .map((item) => ({
      id: String(item.id),
      name: String(item.name || '未命名改裝車').slice(0, 24),
      savedAt: Number(item.savedAt) || Date.now(),
      thumb: typeof item.thumb === 'string' && item.thumb.startsWith('data:image/') ? item.thumb : '',
      state: sanitizeState(item.state)
    }));
}

export function addToGarage(entry) {
  const list = loadGarage();
  const item = {
    id: 'g_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6),
    name: String(entry.name || '我的愛車').trim().slice(0, 24) || '我的愛車',
    savedAt: Date.now(),
    thumb: typeof entry.thumb === 'string' ? entry.thumb : '',
    state: sanitizeState(entry.state)
  };
  const next = [item, ...list].slice(0, MAX_GARAGE);
  writeJSON(KEY_GARAGE, next);
  return { list: next, item };
}

export function removeFromGarage(id) {
  const next = loadGarage().filter((item) => item.id !== id);
  writeJSON(KEY_GARAGE, next);
  return next;
}

export function loadPrefs() {
  const p = readJSON(KEY_PREFS, {});
  return {
    muted: Boolean(p?.muted),
    autoSpin: p?.autoSpin !== false,
    installDismissed: Boolean(p?.installDismissed),
    hintSeen: Boolean(p?.hintSeen),
    visits: Number(p?.visits) || 0
  };
}

export function savePrefs(partial) {
  const merged = { ...loadPrefs(), ...partial };
  writeJSON(KEY_PREFS, merged);
  return merged;
}
