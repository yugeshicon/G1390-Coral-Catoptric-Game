/* ==========================================================================
   Coral Catoptric — Strategic State Store, Scoring & Save Migration (v2)
   ========================================================================== */
(function (root) {
  "use strict";

  const CC = (root.CoralCatoptric = root.CoralCatoptric || {});
  const { STORAGE_KEY, SAVE_VERSION } = CC.CONFIG;

  const DEFAULT_SETTINGS = {
    sfx: true,
    ambience: true,
    sfxVolume: 0.85,
    ambienceVolume: 0.65,
    reducedMotion: false,
    guides: true,
    showFlow: true,
    showCoords: false,
    colorblindBoost: false,
    highContrast: false
  };

  function createDefaultSave() {
    return {
      version: SAVE_VERSION || 2,
      unlockedCount: 1,
      lastLevelIndex: 0,
      completed: {}, // { [levelId]: { moves, pearls, bestMoves, bestScore } }
      achievements: [],
      endlessBest: { wave: 0, score: 0 },
      customLevels: [],
      seenMechanics: [],
      settings: { ...DEFAULT_SETTINGS }
    };
  }

  function migrateSave(parsed) {
    if (!parsed || typeof parsed !== "object") return createDefaultSave();
    return {
      version: SAVE_VERSION || 2,
      unlockedCount: Math.max(1, Number(parsed.unlockedCount) || 1),
      lastLevelIndex: Math.max(0, Number(parsed.lastLevelIndex) || 0),
      completed: parsed.completed && typeof parsed.completed === "object" ? parsed.completed : {},
      achievements: Array.isArray(parsed.achievements) ? parsed.achievements : [],
      endlessBest: parsed.endlessBest && typeof parsed.endlessBest === "object"
        ? { wave: Number(parsed.endlessBest.wave) || 0, score: Number(parsed.endlessBest.score) || 0 }
        : { wave: 0, score: 0 },
      customLevels: Array.isArray(parsed.customLevels) ? parsed.customLevels : [],
      seenMechanics: Array.isArray(parsed.seenMechanics) ? parsed.seenMechanics : [],
      settings: { ...DEFAULT_SETTINGS, ...(parsed.settings || {}) }
    };
  }

  function loadSave() {
    try {
      const raw = root.localStorage.getItem(STORAGE_KEY);
      if (!raw) return createDefaultSave();
      return migrateSave(JSON.parse(raw));
    } catch (_) {
      return createDefaultSave();
    }
  }

  function persistSave(save) {
    try {
      root.localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
    } catch (_) {
      // Storage unavailable — continue safely in memory.
    }
  }

  function clonePieces(pieces) {
    return (pieces || []).map((p) => ({ ...p }));
  }

  function cloneInventory(inv) {
    return {
      mirror: inv && inv.mirror ? inv.mirror : 0,
      splitter: inv && inv.splitter ? inv.splitter : 0
    };
  }

  function computeScore(level, moves, bonusPearls, totalPearls, purifiedSpores, unusedStock) {
    let score = 500;
    const diff = (level.par || moves) - moves;
    score += Math.max(-200, diff * 60);
    if (moves <= (level.par || moves)) score += 150;
    if (totalPearls > 0) score += bonusPearls * 120;
    if (purifiedSpores > 0) score += purifiedSpores * 100;
    if (unusedStock > 0) score += unusedStock * 140;
    return Math.max(100, Math.round(score));
  }

  function getRankTitle(cleared, totalPearls, maxPearls) {
    const ratio = maxPearls > 0 ? totalPearls / maxPearls : 0;
    if (ratio >= 0.95) return "Sovereign of Light";
    if (ratio >= 0.72) return "Prism Archivist";
    if (ratio >= 0.45) return "Lagoon Keeper";
    if (cleared >= 3) return "Reef Navigator";
    if (cleared >= 1) return "Tide Apprentice";
    return "Pearl Seeker";
  }

  function createStore() {
    const state = {
      screen: "title", // "title" | "playing" | "endless" | "editor"
      activeModal: null,
      paused: false,

      levelIndex: 0,
      level: null,
      isCustomPlay: false,
      pieces: [],
      sockets: [],
      inventory: { mirror: 0, splitter: 0 },
      selectedStockType: null,
      nextStockSeq: 1,
      visualAngles: {},
      visualPos: {},

      optics: null,
      beaconCharge: {},
      collectedPearls: new Set(),
      levelWon: false,
      winTimer: 0,
      levelStartTime: 0,

      moves: 0,
      undoStack: [],
      redoStack: [],

      hoverCell: null,
      selectedPieceId: null,
      drag: null,
      hint: null,
      ghostPreview: null, // { optics, valid, gx, gy }

      effects: [],
      save: loadSave()
    };

    function getCompletedStats(totalLevels) {
      let cleared = 0;
      let totalPearls = 0;
      let totalScore = 0;
      const levels = CC.LEVELS || [];
      for (let i = 0; i < levels.length; i++) {
        const entry = state.save.completed[levels[i].id];
        if (entry) {
          cleared++;
          totalPearls += Math.min(3, Number(entry.pearls) || 0);
          totalScore += Number(entry.bestScore) || 500;
        }
      }
      const total = totalLevels || levels.length;
      const maxPearls = total * 3;
      return {
        cleared,
        totalLevels: total,
        totalPearls,
        maxPearls,
        totalScore,
        rank: getRankTitle(cleared, totalPearls, maxPearls)
      };
    }

    function recordCompletion(level, moves, bonusPearlsCollected, totalBonusPearls, purifiedCount) {
      let earned = 1;
      const allBonus = totalBonusPearls > 0 ? bonusPearlsCollected >= totalBonusPearls : moves <= level.par;
      if (allBonus) earned++;
      if (moves <= level.par) earned++;

      const unusedStock = (state.inventory.mirror || 0) + (state.inventory.splitter || 0);
      const score = computeScore(level, moves, bonusPearlsCollected, totalBonusPearls, purifiedCount || 0, unusedStock);

      const prev = state.save.completed[level.id];
      const bestMoves = prev ? Math.min(prev.bestMoves, moves) : moves;
      const bestPearls = prev ? Math.max(prev.pearls, earned) : earned;
      const bestScore = prev ? Math.max(Number(prev.bestScore) || 0, score) : score;

      if (!state.isCustomPlay) {
        state.save.completed[level.id] = {
          moves,
          pearls: bestPearls,
          bestMoves,
          bestScore
        };

        const totalLevels = (CC.LEVELS || []).length;
        if (state.levelIndex + 2 > state.save.unlockedCount) {
          state.save.unlockedCount = Math.min(totalLevels, state.levelIndex + 2);
        }
        state.save.lastLevelIndex = Math.min(totalLevels - 1, state.levelIndex + 1);
        persistSave(state.save);
      }

      return {
        earned,
        bestPearls,
        bestMoves,
        score,
        bestScore,
        unusedStock,
        beatPar: moves <= level.par,
        allBonus
      };
    }

    function pushUndoSnapshot() {
      state.undoStack.push({
        pieces: clonePieces(state.pieces),
        inventory: cloneInventory(state.inventory),
        moves: state.moves
      });
      if (state.undoStack.length > 100) state.undoStack.shift();
      state.redoStack.length = 0;
    }

    function resetProgress() {
      const keepSettings = { ...state.save.settings };
      const keepCustom = state.save.customLevels || [];
      state.save = createDefaultSave();
      state.save.settings = keepSettings;
      state.save.customLevels = keepCustom;
      persistSave(state.save);
    }

    function updateSettings(patch) {
      state.save.settings = { ...state.save.settings, ...patch };
      persistSave(state.save);
    }

    return {
      state,
      clonePieces,
      cloneInventory,
      computeScore,
      migrateSave,
      pushUndoSnapshot,
      recordCompletion,
      getCompletedStats,
      resetProgress,
      updateSettings,
      save: () => persistSave(state.save)
    };
  }

  CC.State = { createStore, DEFAULT_SETTINGS, computeScore, migrateSave };
})(window);
