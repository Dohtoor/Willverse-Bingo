// The ☰ menu: a drawer that slides in from the left and lists every bingo
// with your progress on it, plus a button to copy a link to the current one.
// It is a <dialog> opened with showModal(), so the browser handles Esc,
// keeping keyboard focus inside, and returning focus to ☰ when it closes.

export function createMenu({ openButton, dialog, list, closeButton, copyButton, getItems, getLink, onSelect }) {
  const copyLabel = copyButton.querySelector(".label");
  let copyTimer = null;

  // items: [{ id, title, progress, isNew, current }]
  function render() {
    list.innerHTML = "";
    let current = null;
    for (const item of getItems()) {
      const row = document.createElement("button");
      row.type = "button";
      row.className = "menu-row";
      row.dataset.id = item.id;

      const text = document.createElement("span");
      text.className = "menu-text";
      const title = document.createElement("span");
      title.className = "menu-title";
      title.textContent = item.title;
      const progress = document.createElement("span");
      progress.className = "menu-progress";
      progress.textContent = item.progress;
      text.append(title, progress);

      const end = document.createElement("span");
      if (item.isNew) {
        end.className = "menu-new";
        end.textContent = "NEW";
      } else {
        end.className = "menu-chev";
        end.textContent = "›";
        end.setAttribute("aria-hidden", "true");
      }

      if (item.current) {
        row.setAttribute("aria-current", "true");
        const dot = document.createElement("span");
        dot.className = "menu-dot";
        dot.setAttribute("aria-hidden", "true");
        row.append(dot);
        current = item;
      }
      row.append(text, end);
      list.appendChild(row);
    }

    resetCopyButton();
    copyButton.hidden = !current;
    if (current) copyButton.dataset.title = current.title;
    copyLabel.textContent = current ? `Copy link to ${current.title}` : "";
  }

  function open() {
    render();
    dialog.showModal();
    // Start keyboard focus on the bingo you're on
    (list.querySelector('[aria-current="true"]') || list.firstElementChild || closeButton).focus();
  }

  function close() {
    if (dialog.open) dialog.close();
  }

  function resetCopyButton() {
    clearTimeout(copyTimer);
    copyButton.classList.remove("confirm");
    if (copyButton.dataset.title) copyLabel.textContent = `Copy link to ${copyButton.dataset.title}`;
  }

  openButton.addEventListener("click", open);
  closeButton.addEventListener("click", close);

  // A click on the dimmed area outside the panel lands on the <dialog> itself
  dialog.addEventListener("click", e => { if (e.target === dialog) close(); });

  list.addEventListener("click", e => {
    const row = e.target.closest(".menu-row");
    if (!row) return;
    close();
    onSelect(row.dataset.id);
  });

  copyButton.addEventListener("click", async () => {
    const ok = await copyText(getLink(), dialog);
    copyButton.focus(); // the fallback copy moves focus away
    clearTimeout(copyTimer);
    copyButton.classList.toggle("confirm", ok);
    copyLabel.textContent = ok ? "Link copied!" : "Couldn't copy, use the address bar";
    copyTimer = setTimeout(resetCopyButton, 2000);
  });

  return { open, close };
}

async function copyText(text, container) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Older browsers, or pages not served over https: copy from a hidden text box.
    // It goes inside the dialog, because a modal dialog makes the rest of the page unfocusable.
    const box = document.createElement("textarea");
    box.value = text;
    box.setAttribute("readonly", "");
    box.style.cssText = "position:fixed;top:0;left:0;opacity:0;";
    container.appendChild(box);
    box.select();
    let ok = false;
    try { ok = document.execCommand("copy"); } catch { /* ignore */ }
    box.remove();
    return ok;
  }
}
