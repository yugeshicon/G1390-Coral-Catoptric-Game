/* ==========================================================================
   Coral Catoptric — Reef Architect (Custom Chamber Builder & Share Codes)
   ========================================================================== */
(function (root) {
  "use strict";

  const CC = (root.CoralCatoptric = root.CoralCatoptric || {});

  const TOOLS = [
    { id: "erase", label: "Erase", glyph: "×" },
    { id: "emitter", label: "Emitter", glyph: "➤" },
    { id: "beacon_sun", label: "Sun Beacon", glyph: "☀" },
    { id: "beacon_coral", label: "Coral Beacon", glyph: "◆" },
    { id: "beacon_aqua", label: "Aqua Beacon", glyph: "●" },
    { id: "mirror", label: "Mirror", glyph: "╱" },
    { id: "splitter", label: "Splitter", glyph: "◇" },
    { id: "wall", label: "Coral Wall", glyph: "■" },
    { id: "filter_coral", label: "Coral Lens", glyph: "◈" },
    { id: "filter_aqua", label: "Aqua Lens", glyph: "◎" },
    { id: "relay", label: "Relay", glyph: "✦" },
    { id: "spore", label: "Spore", glyph: "✹" },
    { id: "pearl", label: "Pearl", glyph: "○" }
  ];

  function createEmptyGrid(cols, rows) {
    const cells = [];
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        cells.push({ x, y, kind: "empty" });
      }
    }
    // Helpful starter emitter + mirror + beacon so players can test instantly
    cells[2 * cols + 0].kind = "emitter";
    cells[2 * cols + 4].kind = "mirror";
    cells[0 * cols + 4].kind = "beacon_sun";
    return cells;
  }

  function compileLevel(name, cols, rows, cells) {
    const level = {
      id: "custom-" + Date.now(),
      name: (name || "Custom Chamber").trim().slice(0, 32),
      zone: "lagoon",
      tip: "Custom Reef Architect chamber — rotate mirrors to light every beacon.",
      cols,
      rows,
      par: 4,
      emitters: [],
      beacons: [],
      walls: [],
      filters: [],
      portals: [],
      switches: [],
      gates: [],
      relays: [],
      spores: [],
      valves: [],
      pearls: [],
      sockets: [],
      pieces: [],
      solution: []
    };

    let seq = 1;
    cells.forEach((c) => {
      switch (c.kind) {
        case "emitter":
          level.emitters.push({ id: `ce${seq++}`, x: c.x, y: c.y, dir: 0, color: "sun" });
          break;
        case "beacon_sun":
          level.beacons.push({ id: `cb${seq++}`, x: c.x, y: c.y, color: "sun" });
          break;
        case "beacon_coral":
          level.beacons.push({ id: `cb${seq++}`, x: c.x, y: c.y, color: "coral" });
          break;
        case "beacon_aqua":
          level.beacons.push({ id: `cb${seq++}`, x: c.x, y: c.y, color: "aqua" });
          break;
        case "wall":
          level.walls.push({ x: c.x, y: c.y });
          break;
        case "filter_coral":
          level.filters.push({ x: c.x, y: c.y, color: "coral" });
          break;
        case "filter_aqua":
          level.filters.push({ x: c.x, y: c.y, color: "aqua" });
          break;
        case "relay":
          level.relays.push({ id: `cr${seq++}`, x: c.x, y: c.y });
          break;
        case "spore":
          level.spores.push({ id: `cs${seq++}`, x: c.x, y: c.y, color: "any" });
          break;
        case "pearl":
          level.pearls.push({ id: `cp${seq++}`, x: c.x, y: c.y });
          break;
        case "mirror":
          level.pieces.push({ id: `cm${seq++}`, type: "mirror", x: c.x, y: c.y, orient: 1, rotatable: true, movable: false });
          break;
        case "splitter":
          level.pieces.push({ id: `csp${seq++}`, type: "splitter", x: c.x, y: c.y, orient: 3, rotatable: true, movable: false });
          break;
        default:
          break;
      }
    });

    level.par = Math.max(2, level.pieces.length * 2);
    return level;
  }

  function validateLevel(level) {
    const errors = [];
    if (!level || typeof level !== "object") return ["Invalid chamber data."];
    if (!Array.isArray(level.emitters) || level.emitters.length < 1) errors.push("Add at least 1 Emitter.");
    if (!Array.isArray(level.beacons) || level.beacons.length < 1) errors.push("Add at least 1 Beacon.");
    if (!Number.isInteger(level.cols) || level.cols < 4 || level.cols > 12) errors.push("Width must be 4–12.");
    if (!Number.isInteger(level.rows) || level.rows < 4 || level.rows > 9) errors.push("Height must be 4–9.");
    return errors;
  }

  function createEditorUI(store, game, ui) {
    const cols = 8;
    const rows = 5;
    let cells = createEmptyGrid(cols, rows);
    let activeTool = "mirror";

    function el(id) {
      return document.getElementById(id);
    }

    function glyphFor(kind) {
      const t = TOOLS.find((x) => x.id === kind);
      return t ? t.glyph : "";
    }

    function renderPalette() {
      const host = el("editor-palette");
      if (!host) return;
      host.innerHTML = "";
      TOOLS.forEach((t) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "editor-tool" + (activeTool === t.id ? " is-active" : "");
        b.textContent = `${t.glyph} ${t.label}`;
        b.addEventListener("click", () => {
          activeTool = t.id;
          renderPalette();
        });
        host.appendChild(b);
      });
    }

    function renderGrid() {
      const host = el("editor-grid");
      if (!host) return;
      host.style.gridTemplateColumns = `repeat(${cols}, 1fr)`;
      host.innerHTML = "";
      cells.forEach((cell) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = `editor-cell kind-${cell.kind}`;
        b.setAttribute("aria-label", `Cell ${cell.x + 1},${cell.y + 1}: ${cell.kind}`);
        b.textContent = glyphFor(cell.kind);
        b.addEventListener("click", () => {
          cell.kind = activeTool === "erase" ? "empty" : activeTool;
          renderGrid();
        });
        host.appendChild(b);
      });
    }

    function renderSavedList() {
      const host = el("editor-saved-list");
      const status = el("editor-status");
      const list = store.state.save.customLevels || [];
      if (status) status.textContent = `${list.length} saved custom chamber${list.length === 1 ? "" : "s"}`;
      if (!host) return;
      host.innerHTML = "";
      if (list.length === 0) return;

      list.forEach((lvl, idx) => {
        const row = document.createElement("div");
        row.className = "saved-chamber-row";

        const title = document.createElement("span");
        title.className = "saved-chamber-name";
        title.textContent = lvl.name || `Custom #${idx + 1}`;

        const playBtn = document.createElement("button");
        playBtn.type = "button";
        playBtn.className = "btn btn-ghost saved-btn";
        playBtn.textContent = "Play";
        playBtn.addEventListener("click", () => {
          ui.closeAllModals();
          game.startCustomLevel(lvl);
        });

        const delBtn = document.createElement("button");
        delBtn.type = "button";
        delBtn.className = "btn btn-danger-ghost saved-btn";
        delBtn.textContent = "Delete";
        delBtn.addEventListener("click", () => {
          store.state.save.customLevels.splice(idx, 1);
          store.save();
          renderSavedList();
          ui.showToast("Custom chamber deleted");
        });

        row.appendChild(title);
        row.appendChild(playBtn);
        row.appendChild(delBtn);
        host.appendChild(row);
      });
    }

    function open() {
      renderPalette();
      renderGrid();
      renderSavedList();
    }

    function bind() {
      el("btn-editor-test").addEventListener("click", () => {
        const lvl = compileLevel(el("editor-name").value, cols, rows, cells);
        const errs = validateLevel(lvl);
        if (errs.length > 0) {
          ui.showToast(errs[0]);
          return;
        }
        ui.closeAllModals();
        game.startCustomLevel(lvl);
      });

      el("btn-editor-save").addEventListener("click", () => {
        const lvl = compileLevel(el("editor-name").value, cols, rows, cells);
        const errs = validateLevel(lvl);
        if (errs.length > 0) {
          ui.showToast(errs[0]);
          return;
        }
        if (!Array.isArray(store.state.save.customLevels)) store.state.save.customLevels = [];
        store.state.save.customLevels.push(lvl);
        store.save();
        renderSavedList();
        ui.showToast(`Saved "${lvl.name}"!`);
        game.checkAchievements();
      });

      el("btn-editor-export").addEventListener("click", () => {
        const lvl = compileLevel(el("editor-name").value, cols, rows, cells);
        const code = JSON.stringify(lvl);
        el("editor-code").value = code;
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(code).catch(() => {});
        }
        ui.showToast("Share JSON exported to box!");
      });

      el("btn-editor-import").addEventListener("click", () => {
        const raw = el("editor-code").value.trim();
        if (!raw) {
          ui.showToast("Paste a chamber JSON code first");
          return;
        }
        try {
          const parsed = JSON.parse(raw);
          const errs = validateLevel(parsed);
          if (errs.length > 0) {
            ui.showToast(errs[0]);
            return;
          }
          ui.closeAllModals();
          game.startCustomLevel(parsed);
          ui.showToast(`Loaded "${parsed.name || "Imported Chamber"}"`);
        } catch (_) {
          ui.showToast("Invalid JSON share code");
        }
      });

      el("btn-editor-clear").addEventListener("click", () => {
        cells.forEach((c) => { c.kind = "empty"; });
        renderGrid();
      });
    }

    bind();
    return { open };
  }

  CC.Editor = { TOOLS, compileLevel, validateLevel, createEditorUI };
})(window);
