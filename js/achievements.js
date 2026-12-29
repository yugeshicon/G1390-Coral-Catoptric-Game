/* ==========================================================================
   Coral Catoptric — Achievements & Sanctuary Mastery Registry
   ========================================================================== */
(function (root) {
  "use strict";

  const CC = (root.CoralCatoptric = root.CoralCatoptric || {});

  const LIST = [
    {
      id: "first-light",
      title: "First Light",
      desc: "Awaken your very first reef chamber.",
      icon: "✦",
      check: (ctx) => ctx.cleared >= 1
    },
    {
      id: "perfectionist",
      title: "Radiant Triad",
      desc: "Earn all 3 golden pearls in any chamber.",
      icon: "◉",
      check: (ctx) => ctx.hasThreePearlLevel
    },
    {
      id: "shallows-cleared",
      title: "Shallows Keeper",
      desc: "Restore all 6 chambers of Sunlit Shallows.",
      icon: "◈",
      check: (ctx) => ctx.shallowsCleared >= 6
    },
    {
      id: "alchemist",
      title: "Orchid Alchemist",
      desc: "Fuse Coral and Aqua light inside Orchid Convergence.",
      icon: "❋",
      check: (ctx) => !!ctx.completed["orchid-convergence"]
    },
    {
      id: "lagoon-cleared",
      title: "Lagoon Archivist",
      desc: "Restore all 6 chambers of Prismatic Lagoon.",
      icon: "◇",
      check: (ctx) => ctx.lagoonCleared >= 6
    },
    {
      id: "deep-diver",
      title: "Deep Diver",
      desc: "Enter and clear a chamber in the Twilight Abyss.",
      icon: "☾",
      check: (ctx) => ctx.abyssCleared >= 1
    },
    {
      id: "spore-purifier",
      title: "Blight Purifier",
      desc: "Purify every abyssal spore in Blighted Reef.",
      icon: "✿",
      check: (ctx) => !!ctx.completed["blighted-reef"]
    },
    {
      id: "wave-survivor",
      title: "Tidebreaker",
      desc: "Reach Wave 3 in Blight Tide Defense.",
      icon: "≈",
      check: (ctx) => (ctx.endlessWave || 0) >= 3
    },
    {
      id: "architect",
      title: "Reef Architect",
      desc: "Create and save a custom chamber in the Editor.",
      icon: "⊞",
      check: (ctx) => (ctx.customCount || 0) >= 1
    },
    {
      id: "crown-master",
      title: "Crown of Catoptrics",
      desc: "Awaken all 18 sanctuary chambers.",
      icon: "♛",
      check: (ctx) => ctx.cleared >= 18
    }
  ];

  function buildContext(save) {
    const levels = CC.LEVELS || [];
    const completed = save.completed || {};
    let cleared = 0;
    let hasThreePearlLevel = false;
    let shallowsCleared = 0;
    let lagoonCleared = 0;
    let abyssCleared = 0;

    levels.forEach((lvl, idx) => {
      const e = completed[lvl.id];
      if (!e) return;
      cleared++;
      if ((Number(e.pearls) || 0) >= 3) hasThreePearlLevel = true;
      if (idx < 6) shallowsCleared++;
      else if (idx < 12) lagoonCleared++;
      else abyssCleared++;
    });

    return {
      cleared,
      completed,
      hasThreePearlLevel,
      shallowsCleared,
      lagoonCleared,
      abyssCleared,
      endlessWave: (save.endlessBest && save.endlessBest.wave) || 0,
      customCount: (save.customLevels || []).length
    };
  }

  function evaluateNewUnlocks(store) {
    const save = store.state.save;
    if (!Array.isArray(save.achievements)) save.achievements = [];
    const owned = new Set(save.achievements);
    const ctx = buildContext(save);
    const unlockedNow = [];

    LIST.forEach((ach) => {
      if (!owned.has(ach.id) && ach.check(ctx)) {
        owned.add(ach.id);
        save.achievements.push(ach.id);
        unlockedNow.push(ach);
      }
    });

    if (unlockedNow.length > 0) store.save();
    return unlockedNow;
  }

  CC.Achievements = { LIST, evaluateNewUnlocks, buildContext };
})(window);
