/* ==========================================================================
   Coral Catoptric — Optical Raytracing Engine v2
   Supports mirrors, splitters, sea-glass filters, additive orchid mixing,
   nautilus portals, switch/gate pairs, solar relays, beam range attenuation,
   abyssal spores, and one-way shell valves.
   ========================================================================== */
(function (root) {
  "use strict";

  const CC = (root.CoralCatoptric = root.CoralCatoptric || {});
  const {
    DIRS,
    MAX_RAY_STEPS,
    MAX_TOTAL_SEGMENTS,
    MAX_GATE_PASSES,
    reflectDir,
    isEdgeOn,
    colorMatches,
    mixColors
  } = CC.CONFIG;

  function cellKey(x, y) {
    return x + "," + y;
  }

  function setsEqual(a, b) {
    if (a.size !== b.size) return false;
    for (const v of a) {
      if (!b.has(v)) return false;
    }
    return true;
  }

  function applyFilter(inColor, filterColor) {
    if (filterColor === "coral") {
      if (inColor === "sun" || inColor === "coral" || inColor === "orchid") return "coral";
      return null;
    }
    if (filterColor === "aqua") {
      if (inColor === "sun" || inColor === "aqua" || inColor === "orchid") return "aqua";
      return null;
    }
    if (filterColor === "orchid") {
      if (inColor === "sun" || inColor === "orchid") return "orchid";
      return null;
    }
    return inColor;
  }

  function buildLookup(level, pieces) {
    const walls = new Set();
    const emitters = new Map();
    const beacons = new Map();
    const filters = new Map();
    const portals = new Map();
    const portalGroups = new Map();
    const switches = new Map();
    const gates = new Map();
    const pearls = new Map();
    const relays = new Map();
    const spores = new Map();
    const valves = new Map();
    const tideBarriers = new Map();
    const pieceMap = new Map();

    (level.walls || []).forEach((w) => walls.add(cellKey(w.x, w.y)));
    (level.emitters || []).forEach((e) => emitters.set(cellKey(e.x, e.y), e));
    (level.beacons || []).forEach((b) => beacons.set(cellKey(b.x, b.y), b));
    (level.filters || []).forEach((f) => filters.set(cellKey(f.x, f.y), f));
    (level.switches || []).forEach((s) => switches.set(cellKey(s.x, s.y), s));
    (level.gates || []).forEach((g) => gates.set(cellKey(g.x, g.y), g));
    (level.pearls || []).forEach((p) => pearls.set(cellKey(p.x, p.y), p));
    (level.relays || []).forEach((r) => relays.set(cellKey(r.x, r.y), r));
    (level.spores || []).forEach((s) => spores.set(cellKey(s.x, s.y), s));
    (level.valves || []).forEach((v) => valves.set(cellKey(v.x, v.y), v));
    (level.tideBarriers || []).forEach((tb) => tideBarriers.set(cellKey(tb.x, tb.y), tb));
    (pieces || []).forEach((p) => pieceMap.set(cellKey(p.x, p.y), p));

    (level.portals || []).forEach((pt) => {
      portals.set(cellKey(pt.x, pt.y), pt);
      if (!portalGroups.has(pt.group)) portalGroups.set(pt.group, []);
      portalGroups.get(pt.group).push(pt);
    });

    return {
      walls,
      emitters,
      beacons,
      filters,
      portals,
      portalGroups,
      switches,
      gates,
      pearls,
      relays,
      spores,
      valves,
      tideBarriers,
      pieceMap
    };
  }

  function tracePass(level, lookup, openGates, purifiedSpores, opts) {
    const { cols, rows } = level;
    const hasAttenuation = typeof level.beamRange === "number" && level.beamRange > 0 && level.beamRange < MAX_RAY_STEPS;
    const maxPower = hasAttenuation ? level.beamRange : MAX_RAY_STEPS;
    const maxSegments = (opts && opts.maxSegments) || MAX_TOTAL_SEGMENTS;

    const segments = [];
    const segKeys = new Set();
    const hits = [];
    const hitKeys = new Set();
    const visited = new Set();
    const beaconInputs = new Map();
    const activeSwitches = new Set();
    const hitPearls = new Set();
    const hitRelays = new Set();
    const purifiedThisPass = new Set();
    const mirrorEnergized = new Set();
    const portalEnergized = new Set();
    const filterEnergized = new Set();
    const valveEnergized = new Set();
    const wallGlows = new Map();
    const cellTraffic = new Map();

    (level.beacons || []).forEach((b) => beaconInputs.set(b.id, new Set()));

    function recordTraffic(cx, cy, dir, color) {
      const k = cellKey(cx, cy);
      let entry = cellTraffic.get(k);
      if (!entry) {
        entry = { dirs: new Set(), colors: new Set() };
        cellTraffic.set(k, entry);
      }
      entry.dirs.add(dir % 4);
      entry.colors.add(color);
    }

    function recordWallGlow(wx, wy, color) {
      const k = cellKey(wx, wy);
      if (!wallGlows.has(k)) wallGlows.set(k, color);
    }

    function addHit(x, y, color, kind) {
      const hk = `${x.toFixed(2)},${y.toFixed(2)},${color},${kind}`;
      if (hitKeys.has(hk)) return;
      hitKeys.add(hk);
      hits.push({ x, y, color, kind });
    }

    function addSegment(x1, y1, x2, y2, color, dir, powerRatio) {
      const sk = `${x1.toFixed(2)},${y1.toFixed(2)},${x2.toFixed(2)},${y2.toFixed(2)},${color}`;
      if (segKeys.has(sk)) return;
      segKeys.add(sk);
      segments.push({
        x1,
        y1,
        x2,
        y2,
        color,
        dir,
        power: hasAttenuation ? Math.max(0.28, Math.min(1, powerRatio)) : 1,
        attenuated: hasAttenuation
      });
    }

    const queue = [];
    (level.emitters || []).forEach((e) => {
      queue.push({
        x: e.x,
        y: e.y,
        dir: e.dir,
        color: e.color || "sun",
        depth: 0,
        power: maxPower
      });
    });

    while (queue.length > 0 && segments.length < maxSegments) {
      const ray = queue.shift();
      let cx = ray.x;
      let cy = ray.y;
      const dir = ((ray.dir % 8) + 8) % 8;
      let color = ray.color;
      let power = ray.power;
      const { dx, dy } = DIRS[dir];

      const startKey = `${cx},${cy},${dir},${color},${hasAttenuation ? power : 1}`;
      if (visited.has(startKey) || power <= 0) continue;
      visited.add(startKey);

      for (let step = 0; step < MAX_RAY_STEPS; step++) {
        if (power <= 0) {
          addHit(cx, cy, color, "fade");
          break;
        }

        const nx = cx + dx;
        const ny = cy + dy;

        if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) {
          addSegment(cx, cy, cx + dx * 0.5, cy + dy * 0.5, color, dir, power / maxPower);
          break;
        }

        // Prevent diagonal rays from leaking through touching orthogonal walls/closed gates
        if (dx !== 0 && dy !== 0) {
          const kA = cellKey(cx + dx, cy);
          const kB = cellKey(cx, cy + dy);
          const gA = lookup.gates.get(kA);
          const gB = lookup.gates.get(kB);
          const blockA = lookup.walls.has(kA) || (gA && !openGates.has(gA.group));
          const blockB = lookup.walls.has(kB) || (gB && !openGates.has(gB.group));
          if (blockA && blockB) {
            const hx = cx + dx * 0.5;
            const hy = cy + dy * 0.5;
            addSegment(cx, cy, hx, hy, color, dir, power / maxPower);
            addHit(hx, hy, color, "wall");
            recordWallGlow(cx + dx, cy, color);
            recordWallGlow(cx, cy + dy, color);
            break;
          }
        }

        const nKey = cellKey(nx, ny);

        // Solid coral wall
        if (lookup.walls.has(nKey)) {
          const hx = nx - dx * 0.42;
          const hy = ny - dy * 0.42;
          addSegment(cx, cy, hx, hy, color, dir, power / maxPower);
          addHit(hx, hy, color, "wall");
          recordWallGlow(nx, ny, color);
          break;
        }

        // Closed shell gate
        const gate = lookup.gates.get(nKey);
        if (gate && !openGates.has(gate.group)) {
          const hx = nx - dx * 0.36;
          const hy = ny - dy * 0.36;
          addSegment(cx, cy, hx, hy, color, dir, power / maxPower);
          addHit(hx, hy, color, "gate");
          recordWallGlow(nx, ny, color);
          break;
        }

        // Active calcifying tide barrier
        const tbar = lookup.tideBarriers.get(nKey);
        if (tbar && opts && opts.activeBarriers && opts.activeBarriers.has(tbar.id)) {
          const hx = nx - dx * 0.38;
          const hy = ny - dy * 0.38;
          addSegment(cx, cy, hx, hy, color, dir, power / maxPower);
          addHit(hx, hy, color, "barrier");
          recordWallGlow(nx, ny, color);
          break;
        }

        // One-way shell valve
        const valve = lookup.valves.get(nKey);
        if (valve && dir !== valve.dir) {
          const hx = nx - dx * 0.34;
          const hy = ny - dy * 0.34;
          addSegment(cx, cy, hx, hy, color, dir, power / maxPower);
          addHit(hx, hy, color, "valve_block");
          break;
        }

        // Another emitter body blocks incoming beam
        if (lookup.emitters.has(nKey)) {
          const hx = nx - dx * 0.36;
          const hy = ny - dy * 0.36;
          addSegment(cx, cy, hx, hy, color, dir, power / maxPower);
          addHit(hx, hy, color, "wall");
          break;
        }

        const segRatio = power / maxPower;
        addSegment(cx, cy, nx, ny, color, dir, segRatio);
        recordTraffic(nx, ny, dir, color);
        if (hasAttenuation) power -= 1;

        if (valve) {
          valveEnergized.add(nKey);
          addHit(nx, ny, color, "valve");
        }

        // Bonus pearl (transparent collectible)
        const pearl = lookup.pearls.get(nKey);
        if (pearl) {
          hitPearls.add(pearl.id);
          addHit(nx, ny, "sun", "pearl");
        }

        // Pressure switch (transparent trigger)
        const sw = lookup.switches.get(nKey);
        if (sw && colorMatches(color, sw.color || "any")) {
          activeSwitches.add(sw.group);
          addHit(nx, ny, color, "switch");
        }

        // Abyssal spore / reef blight (blocks until purified by matching color)
        const spore = lookup.spores.get(nKey);
        if (spore) {
          if (colorMatches(color, spore.color || "any")) {
            purifiedThisPass.add(spore.id);
            addHit(nx, ny, color, "spore_purify");
            if (!purifiedSpores.has(spore.id)) {
              break;
            }
          } else {
            addHit(nx, ny, color, "spore_block");
            break;
          }
        }

        // Reef Beacon (absorbs beam & collects color for additive mixing)
        const beacon = lookup.beacons.get(nKey);
        if (beacon) {
          beaconInputs.get(beacon.id).add(color);
          addHit(nx, ny, color, "beacon");
          break;
        }

        // Solar Relay / Amplifier (recharges beam power back to full!)
        const relay = lookup.relays.get(nKey);
        if (relay) {
          hitRelays.add(relay.id);
          power = maxPower;
          addHit(nx, ny, color, "relay");
        }

        // Sea-glass color filter (omnidirectional lens)
        const filter = lookup.filters.get(nKey);
        if (filter) {
          const nextColor = applyFilter(color, filter.color);
          filterEnergized.add(nKey);
          if (!nextColor) {
            addHit(nx, ny, color, "filter_block");
            break;
          }
          color = nextColor;
          addHit(nx, ny, color, "filter");
          const postFilterKey = `${nx},${ny},${dir},${color},${hasAttenuation ? power : 1}`;
          if (visited.has(postFilterKey)) break;
          visited.add(postFilterKey);
          cx = nx;
          cy = ny;
          continue;
        }

        // Linked Nautilus Portal
        const portal = lookup.portals.get(nKey);
        if (portal) {
          const pair = lookup.portalGroups.get(portal.group) || [];
          const twin = pair.find((pt) => pt.x !== portal.x || pt.y !== portal.y);
          portalEnergized.add(portal.group);
          addHit(nx, ny, color, "portal");
          if (twin && ray.depth < 16) {
            addHit(twin.x, twin.y, color, "portal");
            queue.push({ x: twin.x, y: twin.y, dir, color, depth: ray.depth + 1, power });
          }
          break;
        }

        // Interactive optical piece (mirror or prismatic splitter)
        const piece = lookup.pieceMap.get(nKey);
        if (piece) {
          mirrorEnergized.add(piece.id);
          if (piece.type === "mirror") {
            if (isEdgeOn(dir, piece.orient)) {
              addHit(nx, ny, color, "edge");
              break;
            }
            const outDir = reflectDir(dir, piece.orient);
            addHit(nx, ny, color, "reflect");
            if (ray.depth < 24) {
              queue.push({ x: nx, y: ny, dir: outDir, color, depth: ray.depth + 1, power });
            }
            break;
          }
          if (piece.type === "splitter") {
            addHit(nx, ny, color, "split");
            if (!isEdgeOn(dir, piece.orient) && ray.depth < 24) {
              const outDir = reflectDir(dir, piece.orient);
              queue.push({ x: nx, y: ny, dir: outDir, color, depth: ray.depth + 1, power });
            }
            const contKey = `${nx},${ny},${dir},${color},${hasAttenuation ? power : 1}`;
            if (visited.has(contKey)) break;
            visited.add(contKey);
            cx = nx;
            cy = ny;
            continue;
          }
        }

        cx = nx;
        cy = ny;
      }
    }

    // Collect crossing nodes where >= 2 beams of different angles overlap on an open cell
    const intersections = [];
    cellTraffic.forEach((entry, k) => {
      if (entry.dirs.size >= 2) {
        const [xStr, yStr] = k.split(",");
        const x = Number(xStr);
        const y = Number(yStr);
        if (!lookup.pieceMap.has(k) && !lookup.beacons.has(k) && !lookup.filters.has(k)) {
          const mixed = mixColors(entry.colors) || "sun";
          intersections.push({ x, y, color: mixed });
        }
      }
    });

    // Evaluate beacons with additive color mixing
    const litBeacons = new Set();
    const beaconColors = {};
    (level.beacons || []).forEach((b) => {
      const inputs = beaconInputs.get(b.id);
      const mixed = mixColors(inputs);
      beaconColors[b.id] = {
        mixed,
        inputs: Array.from(inputs || [])
      };
      if (mixed && colorMatches(mixed, b.color || "any")) {
        litBeacons.add(b.id);
      }
    });

    return {
      segments,
      hits,
      intersections,
      wallGlows,
      litBeacons,
      beaconColors,
      activeSwitches,
      openGates: new Set(openGates),
      hitPearls,
      hitRelays,
      purifiedSpores: purifiedThisPass,
      mirrorEnergized,
      portalEnergized,
      filterEnergized,
      valveEnergized,
      beamRange: hasAttenuation ? maxPower : 0
    };
  }

  function traceLevel(level, pieces, opts) {
    if (!level) {
      return {
        segments: [],
        hits: [],
        intersections: [],
        wallGlows: new Map(),
        litBeacons: new Set(),
        beaconColors: {},
        activeSwitches: new Set(),
        openGates: new Set(),
        hitPearls: new Set(),
        hitRelays: new Set(),
        purifiedSpores: new Set(),
        mirrorEnergized: new Set(),
        portalEnergized: new Set(),
        filterEnergized: new Set(),
        valveEnergized: new Set(),
        beamRange: 0
      };
    }

    const lookup = buildLookup(level, pieces);
    let openGates = new Set();
    let purifiedSpores = new Set();
    let result = null;

    // Fixed-point convergence for both gates and spore purification
    for (let pass = 0; pass < MAX_GATE_PASSES + 2; pass++) {
      result = tracePass(level, lookup, openGates, purifiedSpores, opts);
      const nextGates = result.activeSwitches;
      const nextSpores = result.purifiedSpores;
      if (setsEqual(nextGates, openGates) && setsEqual(nextSpores, purifiedSpores)) {
        break;
      }
      openGates = new Set(nextGates);
      purifiedSpores = new Set(nextSpores);
    }

    return result;
  }

  CC.Optics = { traceLevel, applyFilter };
})(window);
