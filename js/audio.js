/* ==========================================================================
   Coral Catoptric — Procedural Web Audio Soundscape
   ========================================================================== */
(function (root) {
  "use strict";
  const CC = (root.CoralCatoptric = root.CoralCatoptric || {});

  // Pentatonic glass-harp scale (C major / A minor sunlit lagoon feel)
  const SCALE_HZ = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99];

  function createAudio() {
    let ctx = null;
    let masterGain = null;
    let ambienceGain = null;
    let ambienceStarted = false;
    let settings = { sfx: true, ambience: true };
    let noteCounter = 0;

    function ensureContext() {
      if (!ctx) {
        const AudioCtx = root.AudioContext || root.webkitAudioContext;
        if (!AudioCtx) return null;
        try {
          ctx = new AudioCtx();
          masterGain = ctx.createGain();
          masterGain.gain.value = 0.7;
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

      // Soft warm underwater harmonic pad
      const freqs = [130.81, 196.0, 261.63];
      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 340;
      filter.Q.value = 0.8;
      filter.connect(ambienceGain);

      // Gentle breathing LFO on filter cutoff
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
    }

    function updateAmbienceGain() {
      if (!ctx || !ambienceGain) return;
      const now = ctx.currentTime;
      const target = settings.ambience ? 0.9 : 0;
      ambienceGain.gain.cancelScheduledValues(now);
      ambienceGain.gain.setTargetAtTime(target, now, 0.35);
    }

    function tone(freq, opts) {
      if (!settings.sfx) return;
      const c = ensureContext();
      if (!c) return;
      const o = opts || {};
      const now = c.currentTime + (o.delay || 0);
      const dur = o.duration || 0.24;
      const vol = o.volume || 0.14;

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

      setSettings(next) {
        settings = { ...settings, ...next };
        if (ctx) updateAmbienceGain();
      },

      isMuted() {
        return !settings.sfx && !settings.ambience;
      },

      playClick() {
        tone(520, { duration: 0.09, volume: 0.06, type: "triangle", endFreq: 420 });
      },

      playRotate(orient) {
        const idx = ((orient % 4) + 4) % 4;
        const base = SCALE_HZ[2 + idx];
        tone(base, { duration: 0.19, volume: 0.11, type: "sine" });
        tone(base * 2, { duration: 0.11, volume: 0.04, type: "triangle", delay: 0.008 });
      },

      playMove() {
        tone(220, { duration: 0.14, volume: 0.09, type: "sine", endFreq: 330 });
        tone(440, { duration: 0.2, volume: 0.07, type: "triangle", delay: 0.03 });
      },

      playError() {
        tone(175, { duration: 0.18, volume: 0.08, type: "triangle", endFreq: 130 });
      },

      playPearl() {
        const base = SCALE_HZ[5 + (noteCounter++ % 3)];
        tone(base, { duration: 0.34, volume: 0.12, type: "sine" });
        tone(base * 1.5, { duration: 0.28, volume: 0.07, type: "sine", delay: 0.05 });
      },

      playSwitch() {
        tone(392, { duration: 0.22, volume: 0.1, type: "triangle" });
        tone(587.33, { duration: 0.32, volume: 0.09, type: "sine", delay: 0.06 });
      },

      playBeacon() {
        tone(523.25, { duration: 0.45, volume: 0.12, type: "sine" });
        tone(659.25, { duration: 0.5, volume: 0.09, type: "triangle", delay: 0.04 });
        tone(783.99, { duration: 0.6, volume: 0.08, type: "sine", delay: 0.09 });
      },

      playHint() {
        tone(659.25, { duration: 0.22, volume: 0.08, type: "sine" });
        tone(880, { duration: 0.32, volume: 0.08, type: "sine", delay: 0.08 });
      },

      playWin() {
        const notes = [392.0, 493.88, 587.33, 783.99, 987.77];
        notes.forEach((f, i) => {
          tone(f, {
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
