// Loading bingos.txt (the list of bingos) and each bingo's prompts file.

// One prompt per line. Blank lines and lines starting with # are ignored,
// except "# version: X" and "# title: X", which are picked up as settings.
export function parsePrompts(text) {
  const list = [];
  let version = null;
  let title = null;
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    if (line.startsWith("#")) {
      const m = line.match(/^#\s*(version|title)\s*:\s*(.+)$/i);
      if (m && m[1].toLowerCase() === "version") version = m[2].trim();
      if (m && m[1].toLowerCase() === "title") title = m[2].trim();
      continue;
    }
    list.push(line);
  }
  // Drop exact duplicates so one prompt can't appear twice on a sheet
  return { prompts: [...new Set(list)], version, title };
}

// Fetches and parses one bingo's prompts file. Throws if it can't be loaded.
export async function loadPrompts(url) {
  return parsePrompts(await fetchText(url));
}

// Fetches bingos.txt: one file name per line, # comments and blank lines ignored.
// Names must look like "my-bingo.txt" (letters, digits, - and _), because the
// name without ".txt" is used in links (#my-bingo) and storage keys.
export async function loadList(url) {
  const files = [];
  for (const raw of (await fetchText(url)).split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    if (!/^[\w-]+\.txt$/i.test(line)) {
      console.warn(`${url}: skipping "${line}" (expected a name like my-bingo.txt)`);
      continue;
    }
    if (!files.includes(line)) files.push(line);
  }
  return files;
}

async function fetchText(url) {
  const res = await fetch(url, { cache: "no-cache" });
  if (!res.ok) throw new Error("HTTP " + res.status);
  return res.text();
}
