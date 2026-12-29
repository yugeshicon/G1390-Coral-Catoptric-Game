/* ==========================================================================
   Coral Catoptric — Game Loop, Juice, Hint Engine & Progression
   ========================================================================== */
(function (root) {
  "use strict";

  const CC = (root.CoralCatoptric = root.CoralCatoptric || {});
  const { COLORS, ZONES, getZoneForLevel, BEACON_CHARGE_TIME, WIN_DELAY } = CC.CONFIG;

  function boot() {
    const canvas = document.getElementById("game-canvas");
    const store = CC.State.createStore();
    const audio = CC.Audio.createAudio();
    const renderer = CC.Renderer.createRenderer(canvas);
    const endless = CC.Endless ? CC.Endless.createEndlessController() : null;
    const tide = CC.Tide ? CC.Tide.createTideController() : null;
    let ui = null;
    let editor = null;
    let endlessHudTick = 0;
    let tideHudTick = 0;

    let rafId = 0;
    let lastTime = 0;
    let elapsed = 0;
    let prevLitBeacons = new Set();
    let prevHitPearls = new Set();
    let prevActiveSwitches = new Set();
    let prevPurifiedSpores = new Set();
    let prevHitRelays = new Set();
    let prevActiveBarriers = new Set();
    let prevWarningBarriers = new Set();

    function spawnRipple(gx, gy, rgba, radius) {
      if (store.state.save.settings.reducedMotion) return;
      store.state.effects.push({
        kind: "ripple",
        gx,
        gy,
        rgba: rgba || "255, 226, 148",
        radius: radius || 1.15,
        life: 0.65,
        maxLife: 0.65
      });
    }

    function spawnSparks(gx, gy, rgba, count) {
      if (store.state.save.settings.reducedMotion) return;
      const pt = renderer.cellCenter(gx, gy);
      const n = count || 10;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + Math.random() * 0.45;
        const speed = 38 + Math.random() * 88;
        store.state.effects.push({
          kind: "spark",
          x: pt.x,
          y: pt.y,
          vx: Math.cos(a) * speed,
          vy: Math.sin(a) * speed,
          r: 2.4 + Math.random() * 2.2,
          rgba: rgba || "255, 232, 160",
          life: 0.45 + Math.random() * 0.3,
          maxLife: 0.75
        });
      }
    }

    function updateEffects(dt) {
      const fx = store.state.effects;
      for (let i = fx.length - 1; i >= 0; i--) {
        const item = fx[i];
        item.life -= dt;
        if (item.life <= 0) {
          fx.splice(i, 1);
          continue;
        }
        if (item.kind === "spark") {
          item.x += item.vx * dt;
          item.y += item.vy * dt;
          item.vx *= 0.94;
          item.vy *= 0.94;
        }
      }
    }

    function updatePieceInterpolation(dt) {
      const st = store.state;
      const instant = !!st.save.settings.reducedMotion;
      const rate = Math.min(1, dt * 16);

      st.pieces.forEach((p) => {
        if (st.visualAngles[p.id] === undefined) st.visualAngles[p.id] = p.orient;
        if (!st.visualPos[p.id]) st.visualPos[p.id] = { x: p.x, y: p.y };

        if (instant) {
          st.visualAngles[p.id] = p.orient;
          st.visualPos[p.id].x = p.x;
          st.visualPos[p.id].y = p.y;
          return;
        }

        // Shortest signed angular diff modulo 4 (since mirrors are 180° symmetric)
        let cur = st.visualAngles[p.id];
        let diff = ((p.orient - cur) % 4 + 6) % 4 - 2;
        if (Math.abs(diff) < 0.004) {
          st.visualAngles[p.id] = p.orient;
        } else {
          st.visualAngles[p.id] = cur + diff * rate;
        }

        const vp = st.visualPos[p.id];
        vp.x += (p.x - vp.x) * rate;
        vp.y += (p.y - vp.y) * rate;
      });
    }

    function updateBeaconsAndWin(dt) {
      const st = store.state;
      if (st.screen !== "playing" || !st.level || st.paused || st.levelWon || st.levelFailed) return;
      const beacons = st.level.beacons || [];
      const optics = st.optics;
      if (!optics) return;

      let allCharged = beacons.length > 0;
      beacons.forEach((b) => {
        const isLit = optics.litBeacons.has(b.id);
        const cur = st.beaconCharge[b.id] || 0;
        const speed = 1 / BEACON_CHARGE_TIME;
        const next = isLit ? Math.min(1, cur + dt * speed) : Math.max(0, cur - dt * speed * 1.4);
        st.beaconCharge[b.id] = next;
        if (next < 1) allCharged = false;
      });

      const totalSpores = (st.level.spores || []).length;
      const purifiedCount = optics.purifiedSpores ? optics.purifiedSpores.size : 0;
      const allSporesClear = purifiedCount >= totalSpores;

      if (allCharged && allSporesClear) {
        st.winTimer += dt;
        if (st.winTimer >= WIN_DELAY) {
          completeCurrentLevel();
        }
      } else {
        st.winTimer = 0;
      }
    }

    function completeCurrentLevel() {
      const st = store.state;
      if (st.levelWon || st.levelFailed || !st.level) return;
      st.levelWon = true;

      const bonusTotal = (st.level.pearls || []).length;
      const bonusHit = st.optics && st.optics.hitPearls ? st.optics.hitPearls.size : 0;
      const purifiedCount = st.optics && st.optics.purifiedSpores ? st.optics.purifiedSpores.size : 0;
      const result = store.recordCompletion(st.level, st.moves, bonusHit, bonusTotal, purifiedCount);

      audio.playWin();
      (st.level.beacons || []).forEach((b) => {
        const col = COLORS[b.color && b.color !== "any" ? b.color : "sun"] || COLORS.sun;
        spawnRipple(b.x, b.y, col.rgba, 1.8);
        spawnSparks(b.x, b.y, col.rgba, 16);
      });

      ui.syncScreen();
      ui.syncHUD();
      ui.showCompleteModal(result);
      api.checkAchievements();
      ui.announce(`Chamber awakened! ${result.earned} of 3 pearls earned.`);
    }

    const api = {
      checkAchievements() {
        if (!CC.Achievements) return;
        const unlocked = CC.Achievements.evaluateNewUnlocks(store);
        if (unlocked.length > 0) {
          audio.playAchievement();
          ui.showToast(`Badge Unlocked: ${unlocked[0].icon} ${unlocked[0].title}`, 3400);
        }
      },

      unlockAudio() {
        audio.unlock();
      },

      playInvalidMove() {
        audio.playError();
      },

      getEndlessStats() {
        return endless ? endless.getStats() : { wave: 1, score: 0, lives: 3, tideTimer: 0 };
      },

      startEndless() {
        if (!endless) return;
        audio.unlock();
        const lvl = endless.start();
        const st = store.state;
        st.levelIndex = 12;
        st.level = lvl;
        st.isCustomPlay = false;
        st.pieces = [];
        st.sockets = [];
        st.inventory = store.cloneInventory(lvl.inventory);
        st.selectedStockType = "mirror";
        st.nextStockSeq = 1;
        st.visualAngles = {};
        st.visualPos = {};
        st.beaconCharge = {};
        st.moves = 0;
        st.undoStack = [];
        st.redoStack = [];
        st.levelWon = false;
        st.levelFailed = false;
        st.winTimer = 0;
        st.levelElapsed = 0;
        const firstNode = st.pieces.find((p) => p.rotatable || p.movable);
        st.selectedPieceId = firstNode ? firstNode.id : null;
        st.drag = null;
        st.hint = null;
        st.ghostPreview = null;
        st.effects = [];
        st.screen = "endless";
        st.activeModal = null;
        st.paused = false;
        prevLitBeacons = new Set();
        prevHitPearls = new Set();
        prevActiveSwitches = new Set();
        prevPurifiedSpores = new Set();
        prevHitRelays = new Set();
        audio.setZone(ZONES.abyss);
        this.retrace(true);
        ui.closeAllModals();
        ui.syncScreen();
        ui.syncHUD();
        ui.showToast("Place mirrors from Toolkit to purify Wave 1 spores!");
      },

      openEditor() {
        if (editor) editor.open();
      },

      startCustomLevel(lvl) {
        if (endless) endless.stop();
        audio.unlock();
        const st = store.state;
        st.levelIndex = 6;
        st.level = lvl;
        st.isCustomPlay = true;
        st.pieces = store.clonePieces(lvl.pieces || []);
        st.sockets = (lvl.sockets || []).map((s) => ({ ...s }));
        st.inventory = store.cloneInventory(lvl.inventory);
        st.selectedStockType = null;
        st.nextStockSeq = 1;
        st.visualAngles = {};
        st.visualPos = {};
        st.pieces.forEach((p) => {
          st.visualAngles[p.id] = p.orient;
          st.visualPos[p.id] = { x: p.x, y: p.y };
        });
        st.beaconCharge = {};
        st.moves = 0;
        st.undoStack = [];
        st.redoStack = [];
        st.levelWon = false;
        st.levelFailed = false;
        st.winTimer = 0;
        st.levelElapsed = 0;
        const firstNode = st.pieces.find((p) => p.rotatable || p.movable);
        st.selectedPieceId = firstNode ? firstNode.id : null;
        st.drag = null;
        st.hint = null;
        st.ghostPreview = null;
        st.effects = [];
        st.screen = "playing";
        st.activeModal = null;
        st.paused = false;
        prevLitBeacons = new Set();
        prevHitPearls = new Set();
        prevActiveSwitches = new Set();
        prevPurifiedSpores = new Set();
        prevHitRelays = new Set();
        audio.setZone(getZoneForLevel(6, lvl));
        this.retrace(true);
        ui.closeAllModals();
        ui.syncScreen();
        ui.syncHUD();
      },

      startLevel(index) {
        if (endless) endless.stop();
        store.state.isCustomPlay = false;
        audio.unlock();
        const levels = CC.LEVELS || [];
        const safeIdx = Math.max(0, Math.min(index, levels.length - 1));
        const lvl = levels[safeIdx];
        const st = store.state;
        st.levelIndex = safeIdx;
        st.level = lvl;
        st.pieces = store.clonePieces(lvl.pieces);
        st.sockets = (lvl.sockets || []).map((s) => ({ ...s }));
        st.inventory = store.cloneInventory(lvl.inventory);
        st.selectedStockType = null;
        st.nextStockSeq = 1;
        st.ghostPreview = null;
        st.visualAngles = {};
        st.visualPos = {};
        st.pieces.forEach((p) => {
          st.visualAngles[p.id] = p.orient;
          st.visualPos[p.id] = { x: p.x, y: p.y };
        });
        st.beaconCharge = {};
        st.collectedPearls = new Set();
        st.moves = 0;
        st.undoStack = [];
        st.redoStack = [];
        st.levelWon = false;
        st.levelFailed = false;
        st.winTimer = 0;
        st.levelElapsed = 0;
        const firstNode = st.pieces.find((p) => p.rotatable || p.movable);
        st.selectedPieceId = firstNode ? firstNode.id : null;
        st.drag = null;
        st.hint = null;
        st.effects = [];
        st.screen = "playing";
        st.activeModal = null;
        st.paused = false;

        prevActiveSwitches = new Set();
        prevPurifiedSpores = new Set();
        prevHitRelays = new Set();
        prevActiveBarriers = new Set();
        prevWarningBarriers = new Set();
        st.activeBarriers = new Set();
        st.barrierStates = {};
        if (tide) {
          tide.reset();
          st.tide = tide.getState();
        }
        audio.setZone(getZoneForLevel(safeIdx, lvl));

        this.retrace(true);
        ui.closeAllModals();
        ui.syncScreen();
        ui.syncHUD();
        ui.announce(`Chamber ${safeIdx + 1}: ${lvl.name}`);

        // First-time mechanic toast
        const seen = new Set(store.state.save.seenMechanics || []);
        const announceOnce = (key, msg) => {
          if (!seen.has(key)) {
            seen.add(key);
            store.state.save.seenMechanics = Array.from(seen);
            store.save();
            ui.showToast(msg, 3600);
          }
        };
        if ((lvl.relays || []).length > 0) announceOnce("relay", "New: Solar Relays recharge fading abyssal beams!");
        else if ((lvl.spores || []).length > 0) announceOnce("spore", "New: Purify thorny Abyssal Spores with matching light!");
        else if ((lvl.valves || []).length > 0) announceOnce("valve", "New: One-way Shell Valves pass light in the arrow direction only!");
        else if (lvl.inventory) announceOnce("toolkit", "New: Deploy optics from the Toolkit dock onto any open tile!");
      },

      returnToTitle() {
        if (endless) endless.stop();
        store.state.screen = "title";
        store.state.paused = false;
        store.state.activeModal = null;
        store.state.hint = null;
        store.state.drag = null;
        ui.syncScreen();
      },

      retrace(silent) {
        const st = store.state;
        if (!st.level) return;
        st.optics = CC.Optics.traceLevel(st.level, st.pieces, {
          activeBarriers: st.activeBarriers || new Set()
        });

        const lit = st.optics.litBeacons;
        const pearls = st.optics.hitPearls;
        const switches = st.optics.activeSwitches;
        const spores = st.optics.purifiedSpores || new Set();
        const relays = st.optics.hitRelays || new Set();

        if (!silent) {
          // Newly lit beacons
          for (const bid of lit) {
            if (!prevLitBeacons.has(bid)) {
              const b = (st.level.beacons || []).find((item) => item.id === bid);
              if (b) {
                const col = COLORS[b.color && b.color !== "any" ? b.color : "sun"] || COLORS.sun;
                spawnRipple(b.x, b.y, col.rgba, 1.35);
                spawnSparks(b.x, b.y, col.rgba, 12);
              }
              audio.playBeacon();
              audio.playSunFocus();
            }
          }

          // Newly lit bonus pearls
          for (const pid of pearls) {
            if (!prevHitPearls.has(pid)) {
              const p = (st.level.pearls || []).find((item) => item.id === pid);
              if (p) {
                spawnRipple(p.x, p.y, "255, 232, 150", 0.95);
                spawnSparks(p.x, p.y, "255, 240, 175", 8);
              }
              audio.playPearl();
            }
          }

          // Newly triggered switches
          for (const sg of switches) {
            if (!prevActiveSwitches.has(sg)) {
              const sw = (st.level.switches || []).find((item) => item.group === sg);
              if (sw) spawnRipple(sw.x, sw.y, "255, 215, 114", 1.25);
              audio.playSwitch();
            }
          }

          // Newly purified spores
          for (const sid of spores) {
            if (!prevPurifiedSpores.has(sid)) {
              const sp = (st.level.spores || []).find((item) => item.id === sid);
              if (sp) {
                spawnRipple(sp.x, sp.y, "142, 248, 228", 1.4);
                spawnSparks(sp.x, sp.y, "255, 226, 178", 14);
              }
              audio.playSporePurify();
            }
          }

          // Newly charged relays
          for (const rid of relays) {
            if (!prevHitRelays.has(rid)) {
              const rel = (st.level.relays || []).find((item) => item.id === rid);
              if (rel) spawnRipple(rel.x, rel.y, "130, 252, 232", 1.15);
              audio.playRelayBoost();
            }
          }
        }

        prevLitBeacons = new Set(lit);
        prevHitPearls = new Set(pearls);
        prevActiveSwitches = new Set(switches);
        prevPurifiedSpores = new Set(spores);
        prevHitRelays = new Set(relays);
      },

      resetLevel() {
        if (store.state.screen === "endless") {
          this.startEndless();
          return;
        }
        if (!store.state.level) return;
        audio.playClick();
        this.startLevel(store.state.levelIndex);
        ui.showToast("Chamber reset");
      },

      nextLevel() {
        const st = store.state;
        audio.playClick();
        if (st.levelIndex + 1 < CC.LEVELS.length) {
          this.startLevel(st.levelIndex + 1);
        } else {
          ui.showVictoryModal();
        }
      },

      undo() {
        const st = store.state;
        if (st.undoStack.length === 0 || st.levelWon || st.levelFailed) return;
        st.redoStack.push({
          pieces: store.clonePieces(st.pieces),
          inventory: store.cloneInventory(st.inventory),
          moves: st.moves
        });
        const prev = st.undoStack.pop();
        st.pieces = prev.pieces;
        if (prev.inventory) st.inventory = prev.inventory;
        st.moves = prev.moves;
        st.selectedStockType = null;
        st.hint = null;
        this.retrace(false);
        audio.playClick();
        ui.syncHUD();
      },

      redo() {
        const st = store.state;
        if (st.redoStack.length === 0 || st.levelWon || st.levelFailed) return;
        st.undoStack.push({
          pieces: store.clonePieces(st.pieces),
          inventory: store.cloneInventory(st.inventory),
          moves: st.moves
        });
        const next = st.redoStack.pop();
        st.pieces = next.pieces;
        if (next.inventory) st.inventory = next.inventory;
        st.moves = next.moves;
        st.selectedStockType = null;
        st.hint = null;
        this.retrace(false);
        audio.playClick();
        ui.syncHUD();
      },

      isCellOccupied(x, y) {
        const st = store.state;
        const lvl = st.level;
        if (!lvl) return true;
        const hit = (arr) => (arr || []).some((it) => it.x === x && it.y === y);
        const blockedByBarrier = (lvl.tideBarriers || []).some(
          (tb) => tb.x === x && tb.y === y && st.activeBarriers && st.activeBarriers.has(tb.id)
        );
        return hit(lvl.walls) || hit(lvl.emitters) || hit(lvl.beacons) || hit(lvl.filters) ||
          hit(lvl.portals) || hit(lvl.gates) || hit(lvl.switches) || hit(lvl.relays) ||
          hit(lvl.spores) || hit(lvl.valves) || hit(st.pieces) || blockedByBarrier;
      },

      selectStock(type) {
        const st = store.state;
        if (!st.inventory || (st.inventory[type] || 0) <= 0) {
          st.selectedStockType = null;
          ui.syncHUD();
          return;
        }
        st.selectedStockType = st.selectedStockType === type ? null : type;
        st.selectedPieceId = null;
        audio.playClick();
        if (st.selectedStockType) {
          ui.showToast(`Click an empty tile to place ${type}`);
        }
        ui.syncHUD();
      },

      placeStockPiece(type, x, y) {
        const st = store.state;
        if (st.levelWon || st.levelFailed || !st.inventory || (st.inventory[type] || 0) <= 0) return false;
        if (this.isCellOccupied(x, y)) {
          audio.playError();
          ui.showToast("Choose an open tile");
          return false;
        }
        store.pushUndoSnapshot();
        const id = `stk_${type}_${st.nextStockSeq++}`;
        const piece = {
          id,
          type,
          x,
          y,
          orient: 3, // Start at '/' for instant helpful bend
          rotatable: true,
          movable: true,
          fromStock: true
        };
        st.pieces.push(piece);
        st.visualAngles[id] = piece.orient;
        st.visualPos[id] = { x, y };
        st.inventory[type]--;
        st.selectedPieceId = id;
        if (st.inventory[type] <= 0) st.selectedStockType = null;
        st.moves++;
        st.hint = null;
        this.retrace(false);
        audio.playMove();
        spawnRipple(x, y, "255, 226, 148", 0.95);
        ui.syncHUD();
        return true;
      },

      reclaimSelected() {
        const st = store.state;
        const idx = st.pieces.findIndex((p) => p.id === st.selectedPieceId && p.fromStock);
        if (idx === -1 || st.levelWon || st.levelFailed) return false;
        const p = st.pieces[idx];
        store.pushUndoSnapshot();
        st.pieces.splice(idx, 1);
        st.inventory[p.type] = (st.inventory[p.type] || 0) + 1;
        st.selectedPieceId = null;
        st.hint = null;
        this.retrace(false);
        audio.playClick();
        spawnRipple(p.x, p.y, "130, 236, 244", 0.85);
        ui.showToast(`Returned ${p.type} to toolkit`);
        ui.syncHUD();
        return true;
      },

      cycleNode(step) {
        const st = store.state;
        const list = st.pieces.filter((p) => p.rotatable || p.movable);
        if (list.length === 0) return;
        const curIdx = list.findIndex((p) => p.id === st.selectedPieceId);
        const nextIdx = curIdx === -1 ? 0 : (curIdx + step + list.length) % list.length;
        st.selectedPieceId = list[nextIdx].id;
        this.onNodeSelected(list[nextIdx]);
        ui.syncHUD();
      },

      onNodeSelected(piece) {
        if (!piece) return;
        audio.playClick();
        spawnRipple(piece.x, piece.y, "255, 226, 138", 0.68);
      },

      rotateSelected(delta) {
        const st = store.state;
        if (!st.selectedPieceId) return;
        this.rotatePiece(st.selectedPieceId, delta);
      },

      rotatePiece(pieceId, delta) {
        const st = store.state;
        const p = st.pieces.find((item) => item.id === pieceId);
        if (!p || !p.rotatable || st.levelWon || st.levelFailed) return;
        store.pushUndoSnapshot();
        p.orient = ((p.orient + delta) % 4 + 4) % 4;
        st.moves++;
        st.hint = null;
        this.retrace(false);
        audio.playRotate(p.orient);
        spawnRipple(p.x, p.y, "148, 236, 245", 0.72);
        ui.syncHUD();
      },

      movePiece(pieceId, nx, ny) {
        const st = store.state;
        const p = st.pieces.find((item) => item.id === pieceId);
        if (!p || !p.movable || st.levelWon || st.levelFailed) return;
        store.pushUndoSnapshot();
        p.x = nx;
        p.y = ny;
        st.moves++;
        st.hint = null;
        this.retrace(false);
        audio.playMove();
        spawnRipple(nx, ny, "255, 226, 148", 0.9);
        ui.syncHUD();
      },

      showHint() {
        const st = store.state;
        if (!st.level || st.levelWon) return;
        const solution = st.level.solution || [];
        let target = null;
        for (const sol of solution) {
          const cur = st.pieces.find((p) => p.id === sol.id);
          if (cur) {
            if (cur.x !== sol.x || cur.y !== sol.y || cur.orient !== sol.orient) {
              target = { kind: "existing", cur, sol };
              break;
            }
          } else {
            // Inventory-deployed solution slot: check if player already placed matching type at target
            const atTarget = st.pieces.find((p) => p.x === sol.x && p.y === sol.y);
            if (!atTarget) {
              target = { kind: "stock", sol };
              break;
            } else if (atTarget.type === (sol.type || "mirror") && atTarget.orient !== sol.orient) {
              target = { kind: "existing", cur: atTarget, sol };
              break;
            }
          }
        }

        if (!target) {
          ui.showToast("Everything is aligned — or reclaim a misplaced toolkit piece!");
          return;
        }

        audio.playHint();
        if (target.kind === "stock") {
          const stType = target.sol.type || "mirror";
          if (st.inventory && (st.inventory[stType] || 0) > 0) {
            st.selectedStockType = stType;
          }
          st.hint = {
            pieceId: null,
            isStockPlacement: true,
            stockType: stType,
            targetX: target.sol.x,
            targetY: target.sol.y,
            targetOrient: target.sol.orient
          };
          ui.syncHUD();
          ui.showToast(`Place a ${stType} from Toolkit onto the gold ring`, 3400);
          return;
        }

        st.selectedPieceId = target.cur.id;
        st.hint = {
          pieceId: target.cur.id,
          targetX: target.sol.x,
          targetY: target.sol.y,
          targetOrient: target.sol.orient
        };
        ui.syncHUD();
        if (target.cur.x !== target.sol.x || target.cur.y !== target.sol.y) {
          ui.showToast("Move the highlighted pearl piece to the gold socket", 3200);
        } else {
          ui.showToast("Rotate the highlighted piece to match the gold guide", 3200);
        }
      },

      toggleMute() {
        const s = store.state.save.settings;
        const anyOn = !!(s.sfx || s.ambience);
        store.updateSettings({ sfx: !anyOn, ambience: !anyOn });
        this.onSettingsChanged();
        ui.syncScreen();
        ui.showToast(anyOn ? "Audio muted" : "Audio enabled");
      },

      onSettingsChanged() {
        audio.setSettings(store.state.save.settings);
      }
    };

    ui = CC.UI.createUI(store, api);
    editor = CC.Editor ? CC.Editor.createEditorUI(store, api, ui) : null;
    const input = CC.Input.createInput(canvas, renderer, store, api, ui);
    input.attach();
    audio.setSettings(store.state.save.settings);
    ui.syncScreen();

    root.addEventListener("resize", () => renderer.resize());
    document.addEventListener("fullscreenchange", () => renderer.resize());

    function frame(now) {
      if (!lastTime) lastTime = now;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      elapsed += dt;

      updatePieceInterpolation(dt);
      updateEffects(dt);
      if (tide && store.state.screen === "playing") {
        if (!store.state.paused && !store.state.levelWon && !store.state.levelFailed) {
          store.state.levelElapsed = (store.state.levelElapsed || 0) + dt;
          const lim = store.state.level && Number(store.state.level.timeLimit);
          if (lim > 0 && store.state.levelElapsed >= lim) {
            store.state.levelFailed = true;
            audio.playError();
            ui.syncHUD();
            ui.showFailedModal();
            ui.announce("Tide expired. Chamber failed — press Restart to try again.");
          }
        }
        const tev = tide.tick(dt, store.state.paused, store.state.levelWon);
        store.state.tide = tide.getState();
        tideHudTick += dt;
        if (tev) {
          audio.playSwitch();
          const st = store.state;
          if (!st.save.settings.reducedMotion) {
            st.effects.push({ kind: "tide_surge", dir: tev.dir, life: 0.95, maxLife: 0.95 });
          }
          // On tide-dynamic chambers, shifting current gently nudges 1 rotatable mirror
          if (st.level && st.level.tideShift && !st.levelWon) {
            const rotList = st.pieces.filter((p) => p.rotatable);
            if (rotList.length > 0) {
              const target = rotList[tev.shiftCount % rotList.length];
              target.orient = ((target.orient + tev.dir) % 4 + 4) % 4;
              api.retrace(false);
              spawnRipple(target.x, target.y, "54, 232, 255", 1.25);
              ui.showToast(`${tev.phase === "flood" ? "Flood" : "Ebb"} tide shifted! Readjust your mirror`, 3200);
            }
          } else {
            ui.showToast(`Current reversed — ${tev.phase === "flood" ? "Flood →" : "Ebb ←"} tide`, 2400);
          }
          ui.syncHUD();
        } else if (tideHudTick >= 0.4) {
          tideHudTick = 0;
          ui.syncHUD();
        }

        // Evaluate live calcifying tide barrier states (open -> warning -> active)
        const curLvl = store.state.level;
        if (CC.Tide && CC.Tide.computeBarrierStates && curLvl && (curLvl.tideBarriers || []).length > 0 && !store.state.levelWon) {
          const bRes = CC.Tide.computeBarrierStates(curLvl.tideBarriers, store.state.levelElapsed || 0);
          store.state.barrierStates = bRes.states;
          store.state.activeBarriers = bRes.activeIds;

          let activeChanged = bRes.activeIds.size !== prevActiveBarriers.size;
          if (!activeChanged) {
            for (const id of bRes.activeIds) {
              if (!prevActiveBarriers.has(id)) { activeChanged = true; break; }
            }
          }
          for (const wid of bRes.warningIds) {
            if (!prevWarningBarriers.has(wid)) {
              audio.playTideWarning();
              ui.showToast("Warning: Tide barrier calcifying soon — find another path!", 2600);
              break;
            }
          }
          prevWarningBarriers = new Set(bRes.warningIds);
          if (activeChanged) {
            for (const aid of bRes.activeIds) {
              if (!prevActiveBarriers.has(aid)) {
                audio.playBarrierCalcify();
                const barObj = curLvl.tideBarriers.find((tb) => tb.id === aid);
                if (barObj) spawnRipple(barObj.x, barObj.y, "255, 138, 184", 1.15);
                break;
              }
            }
            prevActiveBarriers = new Set(bRes.activeIds);
            api.retrace(false);
            ui.syncHUD();
          }
        }
      }
      if (store.state.screen === "endless" && endless) {
        const ev = endless.tick(dt, store.state);
        endlessHudTick += dt;
        if (ev) {
          if (ev.event === "wave_clear") {
            audio.playWin();
            api.retrace(false);
            ui.showToast(`Wave ${ev.wave} — +bonus optics!`);
            ui.syncHUD();
          } else if (ev.event === "tide_hit") {
            audio.playError();
            api.retrace(true);
            ui.showToast(`Tide surged! ${ev.lives} vitality left`);
            ui.syncHUD();
          } else if (ev.event === "game_over") {
            audio.playError();
            const best = store.state.save.endlessBest;
            if (ev.score > best.score) best.score = ev.score;
            if (ev.wave > best.wave) best.wave = ev.wave;
            store.save();
            api.checkAchievements();
            ui.showEndlessGameOver(ev);
          }
        } else if (endlessHudTick >= 0.25) {
          endlessHudTick = 0;
          ui.syncHUD();
        }
      } else {
        updateBeaconsAndWin(dt);
      }
      renderer.render(store.state, elapsed);
      rafId = root.requestAnimationFrame(frame);
    }

    rafId = root.requestAnimationFrame(frame);
    CC.app = { store, api, renderer, ui, audio, stop: () => root.cancelAnimationFrame(rafId) };
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})(window);
