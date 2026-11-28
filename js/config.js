// Settings shared by the whole app.

// bingos.txt lists the bingo files (inside BINGO_DIR) shown in the menu
export const LIST_URL = "bingos.txt";
export const BINGO_DIR = "bingos/";

// localStorage keys
export const SHEET_KEY_PREFIX = "bingo-sheet:"; // + bingo id, one saved sheet per bingo
export const CURRENT_KEY = "bingo-current";     // id of the last opened bingo
export const THEME_KEY = "bingo-theme";         // also used in theme-init.js

// Before there were several bingos, the one sheet was saved under this key.
// It is moved to the bingo below the first time the page opens.
export const LEGACY_SHEET_KEY = "bingo-sheet";
export const LEGACY_BINGO_ID = "commander";

// Board shape
export const SIZE = 5;
export const CENTER = 12; // the middle square, filled by the first prompt of each bingo file
export const NEEDED = SIZE * SIZE; // 25: the centre prompt plus 24 more

// All 12 winning lines: 5 rows, 5 columns, 2 diagonals
export const LINES = [];
for (let r = 0; r < SIZE; r++) LINES.push([0, 1, 2, 3, 4].map(c => r * SIZE + c));
for (let c = 0; c < SIZE; c++) LINES.push([0, 1, 2, 3, 4].map(r => r * SIZE + c));
LINES.push([0, 6, 12, 18, 24], [4, 8, 12, 16, 20]);
