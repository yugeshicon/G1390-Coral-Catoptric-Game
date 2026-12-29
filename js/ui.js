/* ==========================================================================
   Coral Catoptric — UI Controller (Phase 1 baseline)
   ========================================================================== */
(function (root) {
  "use strict";
  const CC = (root.CoralCatoptric = root.CoralCatoptric || {});
  const { toRoman } = CC.CONFIG;

  function createUI(store, game) {
    const el = (id) => document.getElementById(id);
    const app = el("app");
    const screenTitle = el("screen-title");
    const hudTop = el("hud-top");
    const hudBottom = el("hud-bottom");
    const toastEl = el("toast");
    const srEl = el("sr-announcer");
    let toastTimer = null;

    const modals = {
      levels: el("modal-levels"),
      pause: el("modal-pause"),
      help: el("modal-help"),
      settings: el("modal-settings"),
      complete: el("modal-complete"),
      failed: el("modal-failed"),
      victory: el("modal-victory"),
      endlessOver: el("modal-endless-over"),
      achievements: el("modal-achievements"),
      editor: el("modal-editor"),
      exit: el("modal-exit")
    };

    function announce(text) {
      if (!srEl) return;
      srEl.textContent = "";
      setTimeout(() => { srEl.textContent = text; }, 10);
    }

    function showToast(text, duration) {
      if (!toastEl) return;
      toastEl.textContent = text;
      toastEl.hidden = false;
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => { toastEl.hidden = true; }, duration || 2200);
    }

    function renderLevelsGrid() {
      const grid = el("levels-grid");
      if (!grid) return;
      grid.innerHTML = "";
      const levels = CC.LEVELS || [];
      const unlocked = store.state.save.unlockedCount;
      const completed = store.state.save.completed;
      const zones = [
        { id: "shallows", name: "Zone I — Sunlit Shallows", range: [0, 6] },
        { id: "lagoon", name: "Zone II — Prismatic Lagoon", range: [6, 12] },
        { id: "abyss", name: "Zone III — Twilight Abyss", range: [12, levels.length] }
      ];

      zones.forEach((zone) => {
        const slice = levels.slice(zone.range[0], zone.range[1]);
        if (slice.length === 0) return;

        const zCleared = slice.filter((l) => completed[l.id]).length;
        const section = document.createElement("div");
        section.className = `zone-section zone-${zone.id}`;

        const header = document.createElement("div");
        header.className = "zone-header";
        header.innerHTML = `
          <span class="zone-title">${zone.name}</span>
          <span class="zone-progress">${zCleared} / ${slice.length}</span>
        `;
        section.appendChild(header);

        const row = document.createElement("div");
        row.className = "zone-grid";

        slice.forEach((lvl, offset) => {
          const idx = zone.range[0] + offset;
          const btn = document.createElement("button");
          const done = completed[lvl.id];
          const isLocked = idx + 1 > unlocked;
          btn.type = "button";
          btn.className = "level-tile" +
            (done ? " is-completed" : "") +
            (idx === store.state.levelIndex && store.state.screen === "playing" ? " is-current" : "");
          btn.disabled = isLocked;

          const pearlsHtml = [0, 1, 2].map((p) =>
            `<span class="mini-pearl${done && done.pearls > p ? " is-earned" : ""}"></span>`
          ).join("");

          const mechBadges = [];
          if (lvl.inventory) mechBadges.push("Toolkit");
          if ((lvl.relays || []).length) mechBadges.push("Relay");
          if ((lvl.spores || []).length) mechBadges.push("Spore");
          if ((lvl.valves || []).length) mechBadges.push("Valve");

          btn.innerHTML = `
            <div class="level-tile-top">
              <span class="level-tile-num">${toRoman(idx + 1)}</span>
              <span class="mini-pearls">${isLocked ? "🔒" : pearlsHtml}</span>
            </div>
            <span class="level-tile-name">${lvl.name}</span>
            <span class="level-tile-meta">${isLocked ? "Locked" : (done ? `Best ${done.bestMoves}/${lvl.par} • ${done.bestScore || 500} pts` : `Par ${lvl.par}${mechBadges.length ? " • " + mechBadges[0] : ""}`)}</span>
          `;
          btn.addEventListener("click", () => {
            closeAllModals();
            game.startLevel(idx);
          });
          row.appendChild(btn);
        });

        section.appendChild(row);
        grid.appendChild(section);
      });

      const stats = store.getCompletedStats(levels.length);
      const summary = el("levels-summary");
      if (summary) {
        summary.textContent = `${stats.rank} • ${stats.cleared} / ${stats.totalLevels} awakened • ${stats.totalPearls} / ${stats.maxPearls} pearls • ${stats.totalScore} pts`;
      }
    }

    function renderAchievements() {
      const grid = el("achievements-grid");
      if (!grid || !CC.Achievements) return;
      grid.innerHTML = "";
      const owned = new Set(store.state.save.achievements || []);
      let count = 0;
      CC.Achievements.LIST.forEach((ach) => {
        const unlocked = owned.has(ach.id);
        if (unlocked) count++;
        const card = document.createElement("div");
        card.className = "ach-card" + (unlocked ? " is-unlocked" : "");
        card.innerHTML = `
          <span class="ach-icon" aria-hidden="true">${ach.icon}</span>
          <div class="ach-body">
            <strong>${ach.title}</strong>
            <small>${ach.desc}</small>
          </div>
        `;
        grid.appendChild(card);
      });
      el("achievements-summary").textContent = `${count} / ${CC.Achievements.LIST.length} badges unlocked`;
    }

    function openModal(name) {
      Object.entries(modals).forEach(([k, node]) => {
        if (node) node.hidden = k !== name;
      });
      store.state.activeModal = name;
      store.state.paused = name !== null;
      if (name === "levels") renderLevelsGrid();
      if (name === "achievements") renderAchievements();
      if (name === "editor" && game.openEditor) game.openEditor();
      if (name === "settings") syncSettingsInputs();
    }

    function closeAllModals() {
      Object.values(modals).forEach((node) => { if (node) node.hidden = true; });
      store.state.activeModal = null;
      store.state.paused = false;
    }

    function syncSettingsInputs() {
      const s = store.state.save.settings;
      el("opt-sfx").checked = !!s.sfx;
      el("opt-ambience").checked = !!s.ambience;
      el("opt-sfx-vol").value = String(Math.round((typeof s.sfxVolume === "number" ? s.sfxVolume : 0.85) * 100));
      el("opt-amb-vol").value = String(Math.round((typeof s.ambienceVolume === "number" ? s.ambienceVolume : 0.65) * 100));
      el("opt-flow").checked = s.showFlow !== false;
      el("opt-coords").checked = !!s.showCoords;
      el("opt-contrast").checked = !!s.highContrast;
      el("opt-reduced-motion").checked = !!s.reducedMotion;
      el("opt-guides").checked = !!s.guides;
      const audioBtn = el("btn-audio");
      const soundOn = !!(s.sfx || s.ambience);
      audioBtn.setAttribute("aria-pressed", String(soundOn));
    }

    function syncScreen() {
      const isActive = store.state.screen === "playing" || store.state.screen === "endless";
      app.dataset.screen = store.state.screen;
      screenTitle.hidden = isActive;
      hudTop.hidden = !isActive;
      hudBottom.hidden = !isActive;

      const stats = store.getCompletedStats();
      el("title-progress-text").textContent = `${stats.cleared} / ${stats.totalLevels} Chambers Restored`;
      el("title-pearls-text").textContent = `${stats.totalPearls} / ${stats.maxPearls} Pearls`;

      const hasProgress = stats.cleared > 0 || store.state.save.lastLevelIndex > 0;
      el("btn-continue").hidden = !hasProgress;
      syncSettingsInputs();
    }

    function formatTime(sec) {
      const s = Math.max(0, Math.floor(sec || 0));
      const m = Math.floor(s / 60);
      const r = s % 60;
      return String(m).padStart(2, "0") + ":" + String(r).padStart(2, "0");
    }

    function syncHUD() {
      const st = store.state;
      const lvl = st.level;
      if (!lvl) return;
      const isEndless = st.screen === "endless";
      el("pill-beacons").hidden = isEndless;
      el("pill-pearls").hidden = isEndless;
      el("pill-moves").hidden = isEndless;
      el("pill-elapsed").hidden = isEndless;
      el("pill-progress").hidden = isEndless;
      el("pill-sun-dir").hidden = isEndless;
      el("pill-tide").hidden = isEndless;
      if (isEndless) el("pill-barriers").hidden = true;
      el("pill-endless-wave").hidden = !isEndless;
      el("pill-endless-timer").hidden = !isEndless;
      el("pill-endless-lives").hidden = !isEndless;
      el("btn-hint").hidden = isEndless;
      const l1Bar = el("l1-instructions");
      if (l1Bar) l1Bar.hidden = isEndless || lvl.id !== "first-caustic" || st.levelWon;

      if (isEndless && game.getEndlessStats) {
        const es = game.getEndlessStats();
        el("hud-level-badge").textContent = "∞";
        el("hud-level-name").textContent = "Blight Tide";
        el("hud-level-tip").textContent = `Score: ${es.score} • Best Wave: ${st.save.endlessBest.wave}`;
        el("hud-wave").textContent = String(es.wave);
        el("hud-timer").textContent = `${es.tideTimer}s`;
        el("hud-lives").textContent = "♥".repeat(Math.max(0, es.lives)) || "0";
      } else {
        el("hud-level-badge").textContent = toRoman(st.levelIndex + 1);
        el("hud-level-name").textContent = lvl.name;
        el("hud-level-tip").textContent = lvl.tip || "";
        el("hud-moves").textContent = String(st.moves);
        el("hud-par").textContent = String(lvl.par);
        const litCount = st.optics ? st.optics.litBeacons.size : 0;
        el("hud-beacons").textContent = `${litCount} / ${lvl.beacons.length}`;
        el("pill-beacons").classList.toggle("is-active", lvl.beacons.length > 0 && litCount >= lvl.beacons.length);
        const pCount = st.optics && st.optics.hitPearls ? st.optics.hitPearls.size : 0;
        el("hud-pearls").textContent = `${pCount} / ${(lvl.pearls || []).length}`;
        const elapsed = st.levelElapsed || 0;
        const limit = Number(lvl.timeLimit) || 0;
        if (limit > 0) {
          const left = Math.max(0, limit - elapsed);
          el("hud-elapsed").textContent = formatTime(left);
          el("pill-elapsed").classList.toggle("is-danger", left <= 15);
          el("pill-elapsed").title = "Time remaining before tide expires";
        } else {
          el("hud-elapsed").textContent = formatTime(elapsed);
          el("pill-elapsed").classList.remove("is-danger");
          el("pill-elapsed").title = "Chamber timer";
        }
        const totalGoals = lvl.beacons.length + (lvl.pearls || []).length + (lvl.spores || []).length;
        const doneGoals = litCount + pCount + (st.optics && st.optics.purifiedSpores ? st.optics.purifiedSpores.size : 0);
        const pct = totalGoals > 0 ? Math.min(100, Math.round((doneGoals / totalGoals) * 100)) : 0;
        el("hud-progress-fill").style.width = pct + "%";
        el("hud-progress-pct").textContent = pct + "%";
        if (st.tide) {
          el("hud-tide-label").textContent = st.tide.label;
          el("hud-tide-arrow").textContent = st.tide.arrow;
          el("hud-tide-timer").textContent = `${st.tide.timeLeft}s`;
          el("pill-tide").classList.toggle("is-ebb", st.tide.phase === "ebb");
        }
        // Incoming sunlight direction summary
        const dirLabels = (lvl.emitters || []).map((em) => CC.CONFIG.DIRS[em.dir % 8].label);
        el("hud-sun-dir").textContent = Array.from(new Set(dirLabels)).join("/");

        // Live calcifying tide barrier status summary
        const barList = lvl.tideBarriers || [];
        const barPill = el("pill-barriers");
        barPill.hidden = barList.length === 0;
        if (barList.length > 0) {
          const bStates = st.barrierStates || {};
          let activeCnt = 0;
          let warnMin = Infinity;
          barList.forEach((tb) => {
            const info = bStates[tb.id];
            if (!info) return;
            if (info.status === "active") activeCnt++;
            else if (info.status === "warning") warnMin = Math.min(warnMin, info.timeLeft);
          });
          barPill.classList.toggle("is-active", activeCnt > 0);
          barPill.classList.toggle("is-warn", activeCnt === 0 && warnMin < Infinity);
          if (activeCnt > 0) {
            el("hud-barriers").textContent = `${activeCnt} Active`;
          } else if (warnMin < Infinity) {
            el("hud-barriers").textContent = `Warn ${warnMin}s`;
          } else {
            el("hud-barriers").textContent = "Clear";
          }
        }
      }
      el("btn-undo").disabled = st.undoStack.length === 0;
      el("btn-redo").disabled = st.redoStack.length === 0;

      const nodes = st.pieces.filter((p) => p.rotatable || p.movable);
      const selIdx = nodes.findIndex((p) => p.id === st.selectedPieceId);
      const sel = st.pieces.find((p) => p.id === st.selectedPieceId && p.rotatable);
      el("btn-node-prev").hidden = nodes.length <= 1;
      el("btn-node-next").hidden = nodes.length <= 1;
      el("btn-rotate-ccw").hidden = !sel;
      el("btn-rotate-cw").hidden = !sel;
      const chip = el("hud-selected-angle");
      if (chip) {
        if (sel && selIdx >= 0) {
          const glyphs = ["—", "\\", "|", "/"];
          chip.hidden = false;
          chip.textContent = `Node ${selIdx + 1}/${nodes.length} • ${glyphs[sel.orient % 4]} ${sel.orient * 45}°`;
        } else {
          chip.hidden = true;
        }
      }

      // Strategic toolkit dock
      const dock = el("inventory-dock");
      const hasInv = (lvl.inventory && ((lvl.inventory.mirror || 0) > 0 || (lvl.inventory.splitter || 0) > 0)) ||
        st.pieces.some((p) => p.fromStock);
      if (dock) {
        dock.hidden = !hasInv;
        const mc = st.inventory ? (st.inventory.mirror || 0) : 0;
        const sc = st.inventory ? (st.inventory.splitter || 0) : 0;
        el("stock-mirror-count").textContent = String(mc);
        el("stock-splitter-count").textContent = String(sc);
        const bm = el("btn-stock-mirror");
        const bs = el("btn-stock-splitter");
        bm.disabled = mc <= 0;
        bs.disabled = sc <= 0;
        bm.classList.toggle("is-armed", st.selectedStockType === "mirror");
        bs.classList.toggle("is-armed", st.selectedStockType === "splitter");
        const canReclaim = !!st.pieces.find((p) => p.id === st.selectedPieceId && p.fromStock);
        el("btn-reclaim").hidden = !canReclaim;
      }
    }

    function showCompleteModal(result) {
      const st = store.state;
      const lvl = st.level;
      el("complete-title").textContent = lvl.name;
      el("complete-time").textContent = formatTime(st.levelElapsed || 0);
      el("complete-moves").textContent = String(st.moves);
      el("complete-par").textContent = String(lvl.par);
      el("complete-best").textContent = String(result.bestMoves);

      const pearls = el("complete-pearls").querySelectorAll(".award-pearl");
      pearls.forEach((p, idx) => p.classList.toggle("is-earned", idx < result.earned));

      const note = el("complete-note");
      const scoreTag = result.score ? ` Score: ${result.score} pts.` : "";
      if (result.earned === 3) {
        note.textContent = `Radiant mastery — all 3 pearls within par!${scoreTag}`;
      } else if (!result.allBonus && (lvl.pearls || []).length > 0) {
        note.textContent = `Sweep light through every golden pearl to claim all three.${scoreTag}`;
      } else if (st.moves - lvl.par === 1 || st.moves - lvl.par === 2) {
        note.textContent = `Par Coach: just ${st.moves - lvl.par} move${st.moves - lvl.par === 1 ? "" : "s"} over par (${lvl.par}) — try right-clicking for CCW rotation!${scoreTag}`;
      } else {
        note.textContent = `Match or beat par (${lvl.par} moves) for a full triad of pearls.${scoreTag}`;
      }

      const isLast = st.levelIndex >= CC.LEVELS.length - 1;
      el("btn-next-level").textContent = isLast ? "Finish Sanctuary" : "Next Chamber";
      openModal("complete");
    }

    function showFailedModal() {
      const st = store.state;
      const lvl = st.level;
      if (!lvl) return;
      const litCount = st.optics ? st.optics.litBeacons.size : 0;
      el("failed-title").textContent = lvl.name + " Dimmed";
      el("failed-receivers").textContent = `${litCount} / ${lvl.beacons.length}`;
      el("failed-moves").textContent = String(st.moves);
      el("failed-limit").textContent = formatTime(lvl.timeLimit || 0);
      openModal("failed");
    }

    function showVictoryModal() {
      const stats = store.getCompletedStats();
      el("victory-levels").textContent = `${stats.cleared} / ${stats.totalLevels}`;
      el("victory-pearls").textContent = `${stats.totalPearls} / ${stats.maxPearls}`;
      openModal("victory");
    }

    function showEndlessGameOver(res) {
      const best = store.state.save.endlessBest;
      el("endless-wave-final").textContent = String(res.wave);
      el("endless-score-final").textContent = String(res.score);
      el("endless-best-final").textContent = String(best.score);
      el("endless-over-note").textContent = `You purified ${res.totalPurified} abyssal spores (Best Wave: ${best.wave}).`;
      openModal("endlessOver");
    }

    function bindEvents() {
      // Title buttons
      el("btn-play").addEventListener("click", () => game.startLevel(0));
      el("btn-blight-tide").addEventListener("click", () => game.startEndless());
      el("btn-continue").addEventListener("click", () => {
        const idx = Math.min(store.state.save.lastLevelIndex, CC.LEVELS.length - 1);
        game.startLevel(idx);
      });
      el("btn-title-levels").addEventListener("click", () => openModal("levels"));
      el("btn-title-editor").addEventListener("click", () => openModal("editor"));
      el("btn-title-achievements").addEventListener("click", () => openModal("achievements"));
      el("btn-title-help").addEventListener("click", () => openModal("help"));
      el("btn-title-settings").addEventListener("click", () => openModal("settings"));
      el("btn-title-exit").addEventListener("click", () => {
        el("exit-title").textContent = "Exit Coral Catoptric?";
        el("exit-note").textContent = "Your progress and pearls are safely saved in this browser. Close this tab anytime, or return to the reef.";
        el("btn-exit-confirm").hidden = false;
        el("btn-exit-cancel").textContent = "Stay in Menu";
        openModal("exit");
      });
      el("btn-exit-confirm").addEventListener("click", () => {
        // Attempt native window close (works in app/popup contexts); otherwise show clean farewell note.
        try {
          root.close();
        } catch (_) {}
        el("exit-title").textContent = "Thank You for Playing";
        el("exit-note").textContent = "Your browser keeps this tab open for security. You can safely close the tab now, or return anytime!";
        el("btn-exit-confirm").hidden = true;
        el("btn-exit-cancel").textContent = "Return to Game";
        announce("Thank you for playing Coral Catoptric.");
      });
      el("btn-exit-cancel").addEventListener("click", () => closeAllModals());

      // HUD buttons
      el("btn-hud-menu").addEventListener("click", () => openModal("pause"));
      el("btn-hud-levels").addEventListener("click", () => openModal("levels"));
      el("btn-hud-help").addEventListener("click", () => openModal("help"));
      el("btn-audio").addEventListener("click", () => game.toggleMute());
      el("btn-undo").addEventListener("click", () => game.undo());
      el("btn-redo").addEventListener("click", () => game.redo());
      el("btn-node-prev").addEventListener("click", () => game.cycleNode(-1));
      el("btn-node-next").addEventListener("click", () => game.cycleNode(1));
      el("btn-rotate-ccw").addEventListener("click", () => game.rotateSelected(-1));
      el("btn-rotate-cw").addEventListener("click", () => game.rotateSelected(1));
      el("btn-stock-mirror").addEventListener("click", () => game.selectStock("mirror"));
      el("btn-stock-splitter").addEventListener("click", () => game.selectStock("splitter"));
      el("btn-reclaim").addEventListener("click", () => game.reclaimSelected());
      el("btn-hint").addEventListener("click", () => game.showHint());
      el("btn-reset").addEventListener("click", () => game.resetLevel());

      // Pause buttons
      el("btn-resume").addEventListener("click", () => closeAllModals());
      el("btn-pause-restart").addEventListener("click", () => { closeAllModals(); game.resetLevel(); });
      el("btn-pause-levels").addEventListener("click", () => openModal("levels"));
      el("btn-pause-settings").addEventListener("click", () => openModal("settings"));
      el("btn-pause-help").addEventListener("click", () => openModal("help"));
      el("btn-pause-title").addEventListener("click", () => { closeAllModals(); game.returnToTitle(); });

      // Complete / Victory buttons
      el("btn-next-level").addEventListener("click", () => game.nextLevel());
      el("btn-replay-level").addEventListener("click", () => { closeAllModals(); game.resetLevel(); });
      el("btn-complete-levels").addEventListener("click", () => openModal("levels"));
      el("btn-failed-retry").addEventListener("click", () => { closeAllModals(); game.resetLevel(); });
      el("btn-failed-levels").addEventListener("click", () => openModal("levels"));
      el("btn-failed-title").addEventListener("click", () => { closeAllModals(); game.returnToTitle(); });
      el("btn-victory-levels").addEventListener("click", () => openModal("levels"));
      el("btn-victory-title").addEventListener("click", () => { closeAllModals(); game.returnToTitle(); });
      el("btn-endless-retry").addEventListener("click", () => { closeAllModals(); game.startEndless(); });
      el("btn-endless-title").addEventListener("click", () => { closeAllModals(); game.returnToTitle(); });

      // Settings inputs
      const onSetting = (id, key) => {
        el(id).addEventListener("change", (e) => {
          store.updateSettings({ [key]: e.target.checked });
          game.onSettingsChanged();
          syncSettingsInputs();
        });
      };
      onSetting("opt-sfx", "sfx");
      onSetting("opt-ambience", "ambience");
      onSetting("opt-flow", "showFlow");
      onSetting("opt-coords", "showCoords");
      onSetting("opt-contrast", "highContrast");
      onSetting("opt-reduced-motion", "reducedMotion");
      onSetting("opt-guides", "guides");

      el("opt-sfx-vol").addEventListener("input", (e) => {
        store.updateSettings({ sfxVolume: Number(e.target.value) / 100 });
        game.onSettingsChanged();
      });
      el("opt-amb-vol").addEventListener("input", (e) => {
        store.updateSettings({ ambienceVolume: Number(e.target.value) / 100 });
        game.onSettingsChanged();
      });

      el("btn-fullscreen").addEventListener("click", () => {
        try {
          if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
            document.documentElement.requestFullscreen().catch(() => {
              showToast("Fullscreen unavailable in this browser view");
            });
          } else if (document.fullscreenElement && document.exitFullscreen) {
            document.exitFullscreen().catch(() => {});
          } else {
            showToast("Fullscreen unavailable in this browser view");
          }
        } catch (_) {
          showToast("Fullscreen unavailable in this browser view");
        }
      });

      let resetArmed = false;
      let resetTimer = null;
      const resetBtn = el("btn-reset-progress");
      resetBtn.addEventListener("click", () => {
        if (!resetArmed) {
          resetArmed = true;
          resetBtn.textContent = "Click Again to Confirm Reset";
          clearTimeout(resetTimer);
          resetTimer = setTimeout(() => {
            resetArmed = false;
            resetBtn.textContent = "Reset Saved Progress";
          }, 3500);
          return;
        }
        resetArmed = false;
        clearTimeout(resetTimer);
        resetBtn.textContent = "Reset Saved Progress";
        store.resetProgress();
        showToast("Progress reset");
        syncScreen();
        if (store.state.activeModal === "levels") renderLevelsGrid();
        if (store.state.screen === "playing") game.startLevel(0);
      });

      // Close buttons & backdrop click
      document.querySelectorAll(".modal-close").forEach((btn) => {
        btn.addEventListener("click", () => closeAllModals());
      });
      Object.values(modals).forEach((modal) => {
        modal.addEventListener("click", (e) => {
          if (e.target === modal && modal !== modals.complete && modal !== modals.failed && modal !== modals.victory && modal !== modals.endlessOver) {
            closeAllModals();
          }
        });
      });
    }

    bindEvents();

    return {
      syncScreen,
      syncHUD,
      openModal,
      closeAllModals,
      showCompleteModal,
      showFailedModal,
      showVictoryModal,
      showEndlessGameOver,
      showToast,
      announce
    };
  }

  CC.UI = { createUI };
})(window);
