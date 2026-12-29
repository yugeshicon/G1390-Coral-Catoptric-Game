/* ==========================================================================
   Coral Catoptric — Procedural Web Audio Soundscape v2
   Zone-aware crystalline scales, independent volume controls & strategy foley
   ========================================================================== */
(function (root) {
  "use strict";
  const CC = (root.CoralCatoptric = root.CoralCatoptric || {});
  const { ZONES } = CC.CONFIG;

  function createAudio() {
    let ctx = null;
    let masterGain = null;
    let ambienceGain = null;
    let ambienceStarted = false;
    let musicTimer = null;
    let musicStep = 0;
    let settings = { sfx: true, ambience: true, sfxVolume: 0.85, ambienceVolume: 0.65 };
    let noteCounter = 0;
    let activeScale = ZONES.shallows.scale;

    function ensureContext() {
      if (!ctx) {
        const AudioCtx = root.AudioContext || root.webkitAudioContext;
        if (!AudioCtx) return null;
        try {
          ctx = new AudioCtx();
          masterGain = ctx.createGain();
          masterGain.gain.value = 0.72;
          masterGain.connect(ctx.destination);

          ambienceGain = ctx.createGain();
          ambienceGain.gain.value = 0;
          ambienceGain.connect(masterGain);
        } catch (_) {
          return null;
        }
      }
      if (ctx.state === "suspended") {
        ctx.resume().catch(() => {});
      }
      return ctx;
    }

    function startAmbience() {
      if (ambienceStarted || !ctx || !ambienceGain) return;
      ambienceStarted = true;

      const freqs = [130.81, 196.0, 261.63];
      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 340;
      filter.Q.value = 0.8;
      filter.connect(ambienceGain);

      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.type = "sine";
      lfo.frequency.value = 0.11;
      lfoGain.gain.value = 110;
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);
      lfo.start();

      freqs.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = idx === 0 ? "sine" : "triangle";
        osc.frequency.value = f;
        osc.detune.value = (idx - 1) * 5;
        g.gain.value = idx === 0 ? 0.045 : 0.018;
        osc.connect(g);
        g.connect(filter);
        osc.start();
      });

      updateAmbienceGain();

      // Gentle generative underwater bell-harp music loop
      if (!musicTimer) {
        const pattern = [0, 2, 4, 5, 4, 3, 2, 1];
        musicTimer = root.setInterval(() => {
          if (!ctx || ctx.state !== "running" || !settings.ambience) return;
          const vol = (typeof settings.ambienceVolume === "number" ? settings.ambienceVolume : 0.65) * 0.038;
          if (vol <= 0.002) return;
          const noteIdx = pattern[musicStep++ % pattern.length];
          const freq = activeScale[noteIdx % activeScale.length] || 329.63;
          const now = ctx.currentTime;
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = "sine";
          osc.frequency.setValueAtTime(freq, now);
          g.gain.setValueAtTime(0.0001, now);
          g.gain.linearRampToValueAtTime(vol, now + 0.08);
          g.gain.exponentialRampToValueAtTime(0.0001, now + 1.65);
          osc.connect(g);
          g.connect(masterGain);
          osc.start(now);
          osc.stop(now + 1.7);
        }, 1750);
      }
    }

    function updateAmbienceGain() {
      if (!ctx || !ambienceGain) return;
      const now = ctx.currentTime;
      const vol = typeof settings.ambienceVolume === "number" ? settings.ambienceVolume : 0.65;
      const target = settings.ambience ? vol * 1.1 : 0;
      ambienceGain.gain.cancelScheduledValues(now);
      ambienceGain.gain.setTargetAtTime(target, now, 0.35);
    }

    function tone(freq, opts) {
      if (!settings.sfx) return;
      const c = ensureContext();
      if (!c) return;
      const o = opts || {};
      const sfxScale = typeof settings.sfxVolume === "number" ? settings.sfxVolume : 0.85;
      const now = c.currentTime + (o.delay || 0);
      const dur = o.duration || 0.24;
      const vol = (o.volume || 0.14) * sfxScale;
      if (vol <= 0.001) return;

      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = o.type || "sine";
      osc.frequency.setValueAtTime(freq, now);
      if (o.endFreq) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, o.endFreq), now + dur);
      }

      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(vol, now + (o.attack || 0.012));
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      osc.connect(g);
      g.connect(masterGain);
      osc.start(now);
      osc.stop(now + dur + 0.03);
    }

    return {
      unlock() {
        const c = ensureContext();
        if (c) startAmbience();
      },

      setZone(zone) {
        if (zone && Array.isArray(zone.scale) && zone.scale.length >= 7) {
          activeScale = zone.scale;
        }
      },

      setSettings(next) {
        settings = { ...settings, ...next };
        if (ctx) updateAmbienceGain();
      },

      isMuted() {
        return !settings.sfx && !settings.ambience;
      },

      playClick() {
        tone(activeScale[4] || 440, { duration: 0.09, volume: 0.06, type: "triangle", endFreq: (activeScale[3] || 392) });
      },

      playRotate(orient) {
        const idx = ((orient % 4) + 4) % 4;
        const base = activeScale[2 + idx] || 392;
        tone(base, { duration: 0.19, volume: 0.11, type: "sine" });
        tone(base * 2, { duration: 0.11, volume: 0.04, type: "triangle", delay: 0.008 });
      },

      playMove() {
        tone(activeScale[0] || 261, { duration: 0.14, volume: 0.09, type: "sine", endFreq: activeScale[2] || 330 });
        tone(activeScale[4] || 440, { duration: 0.2, volume: 0.07, type: "triangle", delay: 0.03 });
      },

      playError() {
        tone(175, { duration: 0.18, volume: 0.08, type: "triangle", endFreq: 130 });
      },

      playPearl() {
        const base = activeScale[5 + (noteCounter++ % 3)] || 523.25;
        tone(base, { duration: 0.34, volume: 0.12, type: "sine" });
        tone(base * 1.5, { duration: 0.28, volume: 0.07, type: "sine", delay: 0.05 });
      },

      playSwitch() {
        tone(activeScale[3] || 392, { duration: 0.22, volume: 0.1, type: "triangle" });
        tone(activeScale[6] || 587.33, { duration: 0.32, volume: 0.09, type: "sine", delay: 0.06 });
      },

      playTideWarning() {
        tone(340, { duration: 0.14, volume: 0.08, type: "triangle", endFreq: 280 });
        tone(340, { duration: 0.16, volume: 0.08, type: "triangle", delay: 0.16, endFreq: 260 });
      },

      playBarrierCalcify() {
        tone(220, { duration: 0.16, volume: 0.11, type: "triangle", endFreq: 135 });
        tone(660, { duration: 0.11, volume: 0.06, type: "sine", delay: 0.02, endFreq: 420 });
      },

      playSunFocus() {
        const s = activeScale;
        tone(s[5] || 523.25, { duration: 0.36, volume: 0.09, type: "sine" });
        tone((s[7] || 659.25) * 1.5, { duration: 0.44, volume: 0.05, type: "triangle", delay: 0.05 });
      },

      playRelayBoost() {
        tone(activeScale[4] || 440, { duration: 0.26, volume: 0.09, type: "sine", endFreq: (activeScale[7] || 659) * 1.25 });
        tone(activeScale[6] || 587.33, { duration: 0.24, volume: 0.06, type: "triangle", delay: 0.04 });
      },

      playSporePurify() {
        const s = activeScale;
        tone(s[4] || 440, { duration: 0.22, volume: 0.1, type: "sine" });
        tone(s[6] || 587.33, { duration: 0.3, volume: 0.09, type: "sine", delay: 0.05 });
        tone(s[8] || 783.99, { duration: 0.42, volume: 0.08, type: "triangle", delay: 0.1 });
      },

      playBeacon() {
        const s = activeScale;
        tone(s[5] || 523.25, { duration: 0.45, volume: 0.12, type: "sine" });
        tone(s[7] || 659.25, { duration: 0.5, volume: 0.09, type: "triangle", delay: 0.04 });
        tone(s[8] || 783.99, { duration: 0.6, volume: 0.08, type: "sine", delay: 0.09 });
      },

      playHint() {
        tone(activeScale[7] || 659.25, { duration: 0.22, volume: 0.08, type: "sine" });
        tone((activeScale[4] || 440) * 2, { duration: 0.32, volume: 0.08, type: "sine", delay: 0.08 });
      },

      playAchievement() {
        const notes = [activeScale[4], activeScale[6], activeScale[8], activeScale[5] * 2];
        notes.forEach((f, i) => tone(f || 523, { duration: 0.42, volume: 0.09, type: "sine", delay: i * 0.07 }));
      },

      playWin() {
        const s = activeScale;
        const notes = [s[3], s[5], s[6], s[8], s[5] * 2];
        notes.forEach((f, i) => {
          tone(f || 523, {
            duration: 0.65 + i * 0.08,
            volume: 0.11,
            type: i % 2 === 0 ? "sine" : "triangle",
            delay: i * 0.085
          });
        });
      }
    };
  }

  CC.Audio = { createAudio };
})(window);
