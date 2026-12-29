/* ==========================================================================
   Coral Catoptric — Blight Tide (Endless Optical Strategy Defense Mode)
   ========================================================================== */
(function (root) {
  "use strict";

  const CC = (root.CoralCatoptric = root.CoralCatoptric || {});

  function createEndlessController() {
    const ARENA_COLS = 9;
    const ARENA_ROWS = 7;

    // Candidate spawn coordinates kept clear of emitters & corners
    const SPAWN_POOL = [
      { x: 2, y: 1 }, { x: 4, y: 1 }, { x: 6, y: 1 },
      { x: 2, y: 2 }, { x: 4, y: 2 }, { x: 6, y: 2 },
      { x: 2, y: 3 }, { x: 4, y: 3 }, { x: 6, y: 3 },
      { x: 2, y: 4 }, { x: 4, y: 4 }, { x: 6, y: 4 },
      { x: 2, y: 5 }, { x: 4, y: 5 }, { x: 6, y: 5 }
    ];

    let active = false;
    let wave = 1;
    let score = 0;
    let lives = 3;
    let tideTimer = 28;
    let maxTideTimer = 28;
    let totalPurified = 0;
    let rngSeed = 1337;

    function nextRand() {
      rngSeed = (rngSeed * 1664525 + 1013904223) >>> 0;
      return rngSeed / 4294967296;
    }

    function createBaseLevel() {
      return {
        id: "blight-tide-arena",
        name: "Blight Tide",
        zone: "abyss",
        tip: "Purify all Abyssal Spores before the tide surges!",
        cols: ARENA_COLS,
        rows: ARENA_ROWS,
        par: 99,
        emitters: [
          { id: "be1", x: 0, y: 2, dir: 0, color: "sun" },
          { id: "be2", x: 8, y: 4, dir: 4, color: "sun" }
        ],
        beacons: [],
        walls: [
          { x: 0, y: 0 }, { x: 8, y: 0 }, { x: 0, y: 6 }, { x: 8, y: 6 }
        ],
        filters: [],
        portals: [],
        switches: [],
        gates: [],
        relays: [{ id: "er1", x: 4, y: 3 }],
        spores: [],
        valves: [],
        pearls: [],
        sockets: [],
        inventory: { mirror: 3, splitter: 2 },
        pieces: []
      };
    }

    function spawnWaveSpores(level, pieces, waveNum) {
      const count = Math.min(5, 1 + Math.ceil(waveNum * 0.65));
      const blocked = new Set();
      (pieces || []).forEach((p) => blocked.add(p.x + "," + p.y));
      (level.relays || []).forEach((r) => blocked.add(r.x + "," + r.y));
      (level.walls || []).forEach((w) => blocked.add(w.x + "," + w.y));

      const free = SPAWN_POOL.filter((pt) => !blocked.has(pt.x + "," + pt.y));
      // Deterministic shuffle using LCG
      for (let i = free.length - 1; i > 0; i--) {
        const j = Math.floor(nextRand() * (i + 1));
        const tmp = free[i];
        free[i] = free[j];
        free[j] = tmp;
      }

      const chosen = free.slice(0, Math.min(count, free.length));
      level.spores = chosen.map((pt, idx) => ({
        id: `bw_${waveNum}_${idx}`,
        x: pt.x,
        y: pt.y,
        color: "any"
      }));

      maxTideTimer = Math.max(16, 30 - Math.min(12, (waveNum - 1) * 1.5));
      tideTimer = maxTideTimer;
    }

    function start() {
      active = true;
      wave = 1;
      score = 0;
      lives = 3;
      totalPurified = 0;
      rngSeed = (Date.now() & 0xffffffff) >>> 0;
      const lvl = createBaseLevel();
      spawnWaveSpores(lvl, [], wave);
      return lvl;
    }

    function stop() {
      active = false;
    }

    function tick(dt, state) {
      if (!active || state.paused || !state.level || state.levelWon) return null;
      const spores = state.level.spores || [];
      const optics = state.optics;
      const purifiedNow = optics && optics.purifiedSpores ? optics.purifiedSpores.size : 0;

      // Check wave clear!
      if (spores.length > 0 && purifiedNow >= spores.length) {
        totalPurified += spores.length;
        score += spores.length * 100 * wave + Math.round(tideTimer * 10);
        wave++;
        // Grant +1 Mirror every even wave, +1 Splitter every 3rd wave (capped)
        if (wave % 2 === 0 && state.inventory.mirror < 6) state.inventory.mirror++;
        if (wave % 3 === 0 && state.inventory.splitter < 4) state.inventory.splitter++;
        spawnWaveSpores(state.level, state.pieces, wave);
        return { event: "wave_clear", wave, score };
      }

      tideTimer -= dt;
      if (tideTimer <= 0) {
        lives--;
        if (lives <= 0) {
          active = false;
          return { event: "game_over", wave, score, totalPurified };
        }
        // Reset wave timer and respawn fresh blight
        spawnWaveSpores(state.level, state.pieces, wave);
        return { event: "tide_hit", lives, wave };
      }

      return null;
    }

    return {
      isActive: () => active,
      start,
      stop,
      tick,
      getStats: () => ({
        wave,
        score,
        lives,
        tideTimer: Math.max(0, Math.ceil(tideTimer)),
        maxTideTimer,
        totalPurified
      })
    };
  }

  CC.Endless = { createEndlessController };
})(window);
