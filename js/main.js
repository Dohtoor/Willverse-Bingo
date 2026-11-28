// Entry point: loads the list of bingos, opens the chosen one (restoring or
// creating its sheet), and wires up the buttons. Each part of the app lives
// in its own module:
//   config.js     settings and winning lines
//   storage.js    localStorage (one saved sheet per bingo)
//   prompts.js    reading bingos.txt and each bingo's prompts file
//   sheet.js      creating sheets, wins, progress text
//   board.js      drawing the grid on the page
//   menu.js       the ☰ drawer for choosing a bingo
//   celebrate.js  "BINGO!" banner and confetti
//   picture.js    "Save picture"
//   theme.js      light / dark button (theme-init.js sets the starting theme)
//
// Each bingo has a link: index.html#<id>, where <id> is its file name without .txt.

import { LIST_URL, BINGO_DIR, NEEDED } from "./config.js";
import { loadSheet, saveSheet, loadCurrentId, saveCurrentId, migrateLegacySheet } from "./storage.js";
import { loadList, loadPrompts } from "./prompts.js";
import { createSheet, isValidSheet, progressText, takeNewBingo, isBlackout } from "./sheet.js";
import { createBoard } from "./board.js";
import { createMenu } from "./menu.js";
import { celebrate } from "./celebrate.js";
import { savePicture } from "./picture.js";
import { initThemeToggle } from "./theme.js";

const $board = document.getElementById("board");
const $title = document.getElementById("title");
const $progress = document.getElementById("progress");
const $controls = document.querySelector(".controls");
const $reroll = document.getElementById("reroll");
const $save = document.getElementById("save");
const $error = document.getElementById("error");
const $menuButton = document.getElementById("menu-button");

// Every bingo from bingos.txt: { id, file, title, prompts, version, error }
let bingos = [];
let current = null; // the bingo on screen
let sheet = null;   // its sheet, or null while an error is shown

const board = createBoard($board, { onToggle: toggleSquare });

const menu = createMenu({
  openButton: $menuButton,
  dialog: document.getElementById("menu"),
  list: document.getElementById("menu-list"),
  closeButton: document.getElementById("menu-close"),
  copyButton: document.getElementById("menu-copy"),
  getItems: menuItems,
  getLink: () => linkTo(current),
  onSelect: id => {
    const b = findBingo(id);
    if (!b || b === current) return;
    location.hash = b.id; // the hashchange listener below opens it
  }
});

function show() {
  board.render(sheet);
  $progress.textContent = progressText(sheet);
}

function toggleSquare(i) {
  if (!sheet) return;
  sheet.marked[i] = !sheet.marked[i];
  board.update(sheet);
  $progress.textContent = progressText(sheet);
  if (takeNewBingo(sheet)) celebrate(isBlackout(sheet));
  saveSheet(current.id, sheet);
}

// ---- Bingos -------------------------------------------------------------
// "my-bingo" -> "My Bingo", used when a file has no "# title:" line
function prettify(id) {
  return id.replace(/[-_]+/g, " ").replace(/\b\w/g, ch => ch.toUpperCase());
}

async function loadBingo(file) {
  const id = file.replace(/\.txt$/i, "");
  try {
    const { prompts, version, title } = await loadPrompts(BINGO_DIR + file);
    return { id, file, title: title || prettify(id), prompts, version, error: null };
  } catch (err) {
    return { id, file, title: prettify(id), prompts: [], version: null, error: err };
  }
}

function findBingo(id) {
  return bingos.find(b => b.id === id) || null;
}

function linkTo(b) {
  return location.href.split("#")[0] + "#" + encodeURIComponent(b.id);
}

function idFromHash() {
  try { return decodeURIComponent(location.hash.slice(1)); } catch { return ""; }
}

// The saved sheet for a bingo, if it can still be used. When the file's
// version number changed, the saved sheet is out of date and gets replaced.
// When the file couldn't be loaded, any saved sheet is better than nothing.
function usableSheet(b) {
  const saved = loadSheet(b.id);
  if (!isValidSheet(saved)) return null;
  if (!b.error && (saved.version ?? null) !== b.version) return null;
  return saved;
}

function menuItems() {
  return bingos.map(b => {
    const saved = usableSheet(b);
    return {
      id: b.id,
      title: b.title,
      current: b === current,
      isNew: !saved && !b.error,
      progress: saved ? progressText(saved) : b.error ? "Couldn't load" : "Not started"
    };
  });
}

function openBingo(b) {
  current = b;
  sheet = null;
  saveCurrentId(b.id);
  resetRerollButton();
  $reroll.disabled = false;
  $reroll.removeAttribute("title");
  hideError();

  $title.textContent = b.title;
  document.title = `${b.title} Bingo`;
  $board.setAttribute("aria-label", `${b.title} Bingo sheet`);

  const path = BINGO_DIR + b.file;
  const saved = usableSheet(b);

  if (b.error) {
    // If the prompts can't be loaded but a sheet is saved, still show it
    if (saved) {
      sheet = saved;
      $reroll.disabled = true;
      $reroll.title = "Prompts could not be loaded right now";
      show();
      return;
    }
    showError("Couldn't load the prompts",
      `The file <code>${path}</code> couldn't be loaded (${b.error.message}). ` +
      `Make sure it exists and that the page is opened through a web server, ` +
      `not directly from disk.`);
    return;
  }

  if (b.prompts.length < NEEDED) {
    showError("Not enough prompts",
      `<code>${path}</code> has ${b.prompts.length} unique prompt${b.prompts.length === 1 ? "" : "s"}, ` +
      `but a sheet needs at least ${NEEDED} (the first one for the centre square, plus 24 more).`);
    return;
  }

  if (saved) {
    sheet = saved;
    if (!Array.isArray(sheet.announced)) sheet.announced = [];
  } else {
    sheet = createSheet(b.prompts, b.version);
    saveSheet(b.id, sheet);
  }
  show();
}

// Opening a link (or using Back/Forward) switches to that bingo
window.addEventListener("hashchange", () => {
  const b = findBingo(idFromHash());
  if (b && b !== current) openBingo(b);
  // Unknown or empty hash: put the current bingo's link back in the address bar
  else if (!b && current) history.replaceState(null, "", "#" + encodeURIComponent(current.id));
});

// ---- New sheet: two taps to confirm instead of a browser dialog ----------
let confirmTimer = null;

function resetRerollButton() {
  clearTimeout(confirmTimer);
  $reroll.classList.remove("confirm");
  $reroll.textContent = "New sheet";
}

$reroll.addEventListener("click", () => {
  if (!current || current.error) return;
  if (!$reroll.classList.contains("confirm")) {
    $reroll.classList.add("confirm");
    $reroll.textContent = "Tap again to replace your sheet";
    confirmTimer = setTimeout(resetRerollButton, 3500);
    return;
  }
  resetRerollButton();
  sheet = createSheet(current.prompts, current.version);
  saveSheet(current.id, sheet);
  show();
});

// ---- Save picture -------------------------------------------------------
$save.addEventListener("click", async () => {
  if (!sheet) return;
  $save.disabled = true;
  try {
    await savePicture(sheet, current);
  } catch (err) {
    console.error(err);
  } finally {
    $save.disabled = false;
  }
});

// ---- Errors -------------------------------------------------------------
function showError(title, html) {
  $board.style.display = "none";
  $controls.style.display = "none";
  $progress.textContent = "";
  $error.style.display = "block";
  $error.innerHTML = `<h2>${title}</h2><div>${html}</div>`;
}

function hideError() {
  $board.style.display = "";
  $controls.style.display = "";
  $error.style.display = "none";
  $error.innerHTML = "";
}

// ---- Start --------------------------------------------------------------
async function init() {
  migrateLegacySheet();

  let files;
  try {
    files = await loadList(LIST_URL);
  } catch (err) {
    $menuButton.hidden = true;
    showError("Couldn't load the list of bingos",
      `The file <code>${LIST_URL}</code> couldn't be loaded (${err.message}). ` +
      `Make sure it sits next to <code>index.html</code> and that the page is opened ` +
      `through a web server, not directly from disk.`);
    return;
  }
  if (!files.length) {
    $menuButton.hidden = true;
    showError("No bingos listed",
      `<code>${LIST_URL}</code> doesn't list any bingo files. Add one file name per line, ` +
      `for example <code>commander.txt</code>, with the file inside <code>${BINGO_DIR}</code>.`);
    return;
  }

  // Load every bingo up front: the menu needs their titles, and the files are small
  bingos = await Promise.all(files.map(loadBingo));

  // Which bingo to open: the link, else the last one used, else the first one
  const start = findBingo(idFromHash()) || findBingo(loadCurrentId()) || bingos[0];
  history.replaceState(null, "", "#" + encodeURIComponent(start.id));
  openBingo(start);
}

initThemeToggle(document.getElementById("theme"));
init();
