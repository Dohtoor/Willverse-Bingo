// Reading and writing localStorage.
// Every call is wrapped: storage can be missing or blocked in some browsers
// (private modes, strict settings), and the app should keep working anyway.

import {
  SHEET_KEY_PREFIX, CURRENT_KEY, THEME_KEY, LEGACY_SHEET_KEY, LEGACY_BINGO_ID
} from "./config.js";

export function loadSheet(id) {
  try { return JSON.parse(localStorage.getItem(SHEET_KEY_PREFIX + id)); } catch { return null; }
}

export function saveSheet(id, sheet) {
  try { localStorage.setItem(SHEET_KEY_PREFIX + id, JSON.stringify(sheet)); } catch { /* ignore */ }
}

export function loadCurrentId() {
  try { return localStorage.getItem(CURRENT_KEY); } catch { return null; }
}

export function saveCurrentId(id) {
  try { localStorage.setItem(CURRENT_KEY, id); } catch { /* ignore */ }
}

// Moves a sheet saved by the single-bingo version of the site to its new key,
// so nobody loses their marks after the update.
export function migrateLegacySheet() {
  try {
    const old = localStorage.getItem(LEGACY_SHEET_KEY);
    if (old === null) return;
    if (localStorage.getItem(SHEET_KEY_PREFIX + LEGACY_BINGO_ID) === null) {
      localStorage.setItem(SHEET_KEY_PREFIX + LEGACY_BINGO_ID, old);
    }
    localStorage.removeItem(LEGACY_SHEET_KEY);
  } catch { /* ignore */ }
}

export function saveTheme(theme) {
  try { localStorage.setItem(THEME_KEY, theme); } catch { /* ignore */ }
}
