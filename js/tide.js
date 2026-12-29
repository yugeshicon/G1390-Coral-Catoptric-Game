/* ==========================================================================
   Coral Catoptric — Ebb & Flood Tide System
   Cycles water current direction and nudges mirrors on tide-dynamic chambers.
   ========================================================================== */
(function (root) {
  "use strict";

  const CC = (root.CoralCatoptric = root.CoralCatoptric || {});

  const TIDE_DURATION = 18; // seconds per Flood / Ebb phase

  function createTideController() {
    let phase = "flood"; // "flood" (+1 ->) | "ebb" (-1 <-)
    let timer = TIDE_DURATION;
    let flow = 1;        // smoothly interpolated -1..+1
    let shiftCount = 0;

    function reset() {
      phase = "flood";
      timer = TIDE_DURATION;
      flow = 1;
      shiftCount = 0;
    }

    function tick(dt, paused, levelWon) {
      const targetFlow = phase === "flood" ? 1 : -1;
      flow += (targetFlow - flow) * Math.min(1, dt * 2.2);

      if (paused || levelWon) return null;

      timer -= dt;
      if (timer <= 0) {
        phase = phase === "flood" ? "ebb" : "flood";
        timer = TIDE_DURATION;
        shiftCount++;
        return {
          event: "tide_shift",
          phase,
          dir: phase === "flood" ? 1 : -1,
          shiftCount
        };
      }
      return null;
    }

    return {
      reset,
      tick,
      getState() {
        return {
          phase,
          label: phase === "flood" ? "Flood" : "Ebb",
          arrow: phase === "flood" ? "→" : "←",
          dir: phase === "flood" ? 1 : -1,
          flow,
          timeLeft: Math.max(0, Math.ceil(timer)),
          duration: TIDE_DURATION
        };
      }
    };
  }

  function computeBarrierStates(barriers, elapsedSec) {
    const states = {};
    const activeIds = new Set();
    const warningIds = new Set();
    (barriers || []).forEach((tb) => {
      const period = Math.max(8, Number(tb.period) || 16);
      const warnDur = Math.max(1, Number(tb.warn) || 3);
      const activeDur = Math.max(1, Number(tb.active) || 5);
      const openDur = Math.max(2, period - warnDur - activeDur);
      const offset = Number(tb.offset) || 0;
      const t = ((elapsedSec + offset) % period + period) % period;

      let status = "open";
      let timeLeft = openDur - t;
      if (t >= openDur && t < openDur + warnDur) {
        status = "warning";
        timeLeft = openDur + warnDur - t;
        warningIds.add(tb.id);
      } else if (t >= openDur + warnDur) {
        status = "active";
        timeLeft = period - t;
        activeIds.add(tb.id);
      }

      states[tb.id] = { status, timeLeft: Math.max(0, Math.ceil(timeLeft)) };
    });
    return { states, activeIds, warningIds };
  }

  CC.Tide = { createTideController, computeBarrierStates, TIDE_DURATION };
})(window);
