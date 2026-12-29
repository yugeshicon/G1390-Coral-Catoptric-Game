/* ==========================================================================
   Coral Catoptric — State Store & Persistence
   ========================================================================== */
(function (root) {
  "use strict";

  const CC = (root.CoralCatoptric = root.CoralCatoptric || {});
  const { STORAGE_KEY } = CC.CONFIG;

  const DEFAULT_SETTINGS = {
    sfx: true,
    ambience: true,
    reducedMotion: false,
    guides: true
  };

  function createDefaultSave() {
    return {
      version: 1,
      unlockedCount: 1,
      lastLevelIndex: 0,
      completed: {}, // { [levelId]: { moves, pearls, bestMoves } }
      settings: { ...DEFAULT_SETTINGS }
    };
  }

  function loadSave() {
    try {
      const raw = root.localStorage.getItem(STORAGE_KEY);
      if (!raw) return createDefaultSave();
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object") return createDefaultSave();
      return {
        version: 1,
        unlockedCount: Math.max(1, Number(parsed.unlockedCount) || 1),
        lastLevelIndex: Math.max(0, Number(parsed.lastLevelIndex) || 0),
        completed: parsed.completed && typeof parsed.completed === "object" ? parsed.completed : {},
        settings: { ...DEFAULT_SETTINGS, ...(parsed.settings || {}) }
      };
    } catch (_) {
      return createDefaultSave();
    }
  }

  function persistSave(save) {
    try {
      root.localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
    } catch (_) {
      // Storage unavailable (private mode or quota) — continue safely in memory.
    }
  }

  function clonePieces(pieces) {
    return pieces.map((p) => ({ ...p }));
  }

  function createStore() {
    const state = {
      screen: "title", // "title" | "playing"
      activeModal: null, // null | "levels" | "pause" | "help" | "settings" | "complete" | "victory"
      previousModal: null,
      paused: false,

      levelIndex: 0,
      level: null,
      pieces: [],       // Mutable interactive pieces (mirrors, splitters, etc.)
      sockets: [],      // Allowed drop positions for movable pieces
      visualAngles: {}, // Smooth interpolated orientation per piece id
      visualPos: {},    // Smooth interpolated grid position per piece id

      optics: null,     // Latest raytrace result
      beaconCharge: {}, // { [beaconId]: 0..1 }
      collectedPearls: new Set(),
      levelWon: false,
      winTimer: 0,

      moves: 0,
      undoStack: [],
      redoStack: [],

      hoverCell: null,
      selectedPieceId: null,
      drag: null, // { pieceId, startX, startY, curX, curY, active, validCell }
      hint: null, // { pieceId, targetX, targetY, targetOrient, timer }

      effects: [], // Transient particle/ripple effects
      save: loadSave()
    };

    function getCompletedStats(totalLevels) {
      let cleared = 0;
      let totalPearls = 0;
      const levels = CC.LEVELS || [];
      for (let i = 0; i < levels.length; i++) {
        const entry = state.save.completed[levels[i].id];
        if (entry) {
          cleared++;
          totalPearls += Math.min(3, Number(entry.pearls) || 0);
        }
      }
      return {
        cleared,
        totalLevels: totalLevels || levels.length,
        totalPearls,
        maxPearls: (totalLevels || levels.length) * 3
      };
    }

    function recordCompletion(level, moves, bonusPearlsCollected, totalBonusPearls) {
      // 3-pearl mastery formula:
      // 1 pearl for awakening all beacons
      // 1 pearl for collecting all bonus pearls in the chamber (or <= par if level has 0 bonus pearls)
      // 1 pearl for finishing within par moves
      let earned = 1;
      const allBonus = totalBonusPearls > 0 ? bonusPearlsCollected >= totalBonusPearls : moves <= level.par;
      if (allBonus) earned++;
      if (moves <= level.par) earned++;

      const prev = state.save.completed[level.id];
      const bestMoves = prev ? Math.min(prev.bestMoves, moves) : moves;
      const bestPearls = prev ? Math.max(prev.pearls, earned) : earned;

      state.save.completed[level.id] = {
        moves,
        pearls: bestPearls,
        bestMoves
      };

      const totalLevels = (CC.LEVELS || []).length;
      if (state.levelIndex + 2 > state.save.unlockedCount) {
        state.save.unlockedCount = Math.min(totalLevels, state.levelIndex + 2);
      }
      state.save.lastLevelIndex = Math.min(totalLevels - 1, state.levelIndex + 1);
      persistSave(state.save);

      return {
        earned,
        bestPearls,
        bestMoves,
        beatPar: moves <= level.par,
        allBonus
      };
    }

    function pushUndoSnapshot() {
      state.undoStack.push({
        pieces: clonePieces(state.pieces),
        moves: state.moves
      });
      if (state.undoStack.length > 100) state.undoStack.shift();
      state.redoStack.length = 0;
    }

    function resetProgress() {
      const keepSettings = { ...state.save.settings };
      state.save = createDefaultSave();
      state.save.settings = keepSettings;
      persistSave(state.save);
    }

    function updateSettings(patch) {
      state.save.settings = { ...state.save.settings, ...patch };
      persistSave(state.save);
    }

    return {
      state,
      clonePieces,
      pushUndoSnapshot,
      recordCompletion,
      getCompletedStats,
      resetProgress,
      updateSettings,
      save: () => persistSave(state.save)
    };
  }

  CC.State = { createStore, DEFAULT_SETTINGS };
})(window);
