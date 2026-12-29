/* ==========================================================================
   Coral Catoptric — Configuration & Constants
   ========================================================================== */
(function (root) {
  "use strict";

  const CC = (root.CoralCatoptric = root.CoralCatoptric || {});

  // 8-direction grid vectors (clockwise starting East = 0, canvas y-down)
  const DIRS = [
    { dx: 1, dy: 0, label: "E", angle: 0 },
    { dx: 1, dy: 1, label: "SE", angle: Math.PI * 0.25 },
    { dx: 0, dy: 1, label: "S", angle: Math.PI * 0.5 },
    { dx: -1, dy: 1, label: "SW", angle: Math.PI * 0.75 },
    { dx: -1, dy: 0, label: "W", angle: Math.PI },
    { dx: -1, dy: -1, label: "NW", angle: Math.PI * 1.25 },
    { dx: 0, dy: -1, label: "N", angle: Math.PI * 1.5 },
    { dx: 1, dy: -1, label: "NE", angle: Math.PI * 1.75 }
  ];

  // Optical color palette — high contrast & distinct shapes for accessibility
  const COLORS = {
    sun: {
      id: "sun",
      name: "Sunlight",
      core: "#fffdf0",
      mid: "#ffe596",
      glow: "#ffbe4f",
      rgba: "255, 224, 130",
      shape: "circle"
    },
    coral: {
      id: "coral",
      name: "Coral",
      core: "#fff1f4",
      mid: "#ff728e",
      glow: "#ff3366",
      rgba: "255, 102, 138",
      shape: "diamond"
    },
    aqua: {
      id: "aqua",
      name: "Aqua",
      core: "#efffff",
      mid: "#58e8f2",
      glow: "#00c8e0",
      rgba: "76, 232, 242",
      shape: "circle"
    },
    orchid: {
      id: "orchid",
      name: "Orchid",
      core: "#fbf0ff",
      mid: "#cf8cff",
      glow: "#a24dff",
      rgba: "204, 132, 255",
      shape: "star"
    }
  };

  // Channel color rules: Coral + Aqua -> Orchid; Sun mixed stays itself or tints via filter
  const COLOR_MASKS = {
    sun: 0,       // Pure white/gold sunlight
    coral: 1,     // Bit 0
    aqua: 2,      // Bit 1
    orchid: 3     // Bit 0 | Bit 1 (Coral + Aqua!)
  };

  const MASK_TO_COLOR = {
    0: "sun",
    1: "coral",
    2: "aqua",
    3: "orchid"
  };

  const PORTAL_COLORS = {
    A: { core: "#fff7dc", rim: "#4fe8d6", glow: "79, 232, 214" },
    B: { core: "#ffe6fa", rim: "#ff9de2", glow: "255, 157, 226" }
  };

  const GATE_COLORS = {
    A: { rim: "#ffd772", glow: "255, 215, 114" },
    B: { rim: "#68f0b8", glow: "104, 240, 184" }
  };

  // Reflection helpers
  function reflectDir(inDir, mirrorOrient) {
    // Mirror line runs along angle (mirrorOrient * 45°), modulo 4 (0: —, 1: \, 2: |, 3: /)
    const m = ((mirrorOrient % 4) + 4) % 4;
    const d = ((inDir % 8) + 8) % 8;
    return (8 + 2 * m - d) % 8;
  }

  function isEdgeOn(inDir, mirrorOrient) {
    const m = ((mirrorOrient % 4) + 4) % 4;
    const d = ((inDir % 8) + 8) % 8;
    return d % 4 === m;
  }

  function colorMatches(beamColor, reqColor) {
    if (!reqColor || reqColor === "any") return true;
    if (reqColor === "sun") return beamColor === "sun";
    return beamColor === reqColor;
  }

  function mixColors(colorsSet) {
    if (!colorsSet || colorsSet.size === 0) return null;
    if (colorsSet.has("orchid")) return "orchid";
    const hasCoral = colorsSet.has("coral");
    const hasAqua = colorsSet.has("aqua");
    if (hasCoral && hasAqua) return "orchid";
    if (hasCoral) return "coral";
    if (hasAqua) return "aqua";
    if (colorsSet.has("sun")) return "sun";
    return null;
  }

  const ZONES = {
    shallows: {
      id: "shallows",
      name: "Sunlit Shallows",
      subtitle: "Chambers I–VI",
      top: "#16b6b8",
      mid: "#0d6e8e",
      low: "#083c6b",
      deep: "#041c38",
      rayRgba: "102, 240, 255",
      sunRgba: "255, 226, 138",
      accent: "#36e8ff",
      kelpA: "rgba(22, 168, 118, 0.62)",
      kelpB: "rgba(44, 214, 154, 0.52)",
      scale: [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99]
    },
    lagoon: {
      id: "lagoon",
      name: "Prismatic Lagoon",
      subtitle: "Chambers VII–XII",
      top: "#0e5e7a",
      mid: "#093a58",
      low: "#061f38",
      deep: "#031020",
      rayRgba: "160, 232, 255",
      sunRgba: "255, 212, 236",
      accent: "#88d4ff",
      kelpA: "rgba(14, 52, 78, 0.58)",
      kelpB: "rgba(26, 68, 92, 0.46)",
      scale: [261.63, 293.66, 329.63, 369.99, 392.0, 440.0, 523.25, 587.33, 739.99]
    },
    abyss: {
      id: "abyss",
      name: "Twilight Abyss",
      subtitle: "Chambers XIII–XVIII",
      top: "#1b3366",
      mid: "#111f48",
      low: "#09112b",
      deep: "#040814",
      rayRgba: "178, 152, 255",
      sunRgba: "130, 240, 255",
      accent: "#c98bff",
      kelpA: "rgba(30, 24, 68, 0.62)",
      kelpB: "rgba(44, 34, 88, 0.48)",
      scale: [220.0, 261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25]
    }
  };

  function getZoneForLevel(levelIndex, level) {
    if (level && level.zone && ZONES[level.zone]) return ZONES[level.zone];
    if (levelIndex >= 12) return ZONES.abyss;
    if (levelIndex >= 6) return ZONES.lagoon;
    return ZONES.shallows;
  }

  function toRoman(num) {
    const pairs = [
      [10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]
    ];
    let n = num;
    let out = "";
    for (const [val, sym] of pairs) {
      while (n >= val) {
        out += sym;
        n -= val;
      }
    }
    return out || String(num);
  }

  CC.CONFIG = {
    STORAGE_KEY: "coral_catoptric_save_v1",
    SAVE_VERSION: 2,
    DIRS,
    COLORS,
    COLOR_MASKS,
    MASK_TO_COLOR,
    PORTAL_COLORS,
    GATE_COLORS,
    ZONES,
    getZoneForLevel,
    MAX_RAY_STEPS: 64,
    MAX_TOTAL_SEGMENTS: 420,
    MAX_GATE_PASSES: 6,
    BEACON_CHARGE_TIME: 0.24,
    WIN_DELAY: 0.55,
    reflectDir,
    isEdgeOn,
    colorMatches,
    mixColors,
    toRoman
  };
})(window);
