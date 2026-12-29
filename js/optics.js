/* ==========================================================================
   Coral Catoptric — Exact 8-Direction Optical Raytracing Engine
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
    const pieceMap = new Map();

    (level.walls || []).forEach((w) => walls.add(cellKey(w.x, w.y)));
    (level.emitters || []).forEach((e) => emitters.set(cellKey(e.x, e.y), e));
    (level.beacons || []).forEach((b) => beacons.set(cellKey(b.x, b.y), b));
    (level.filters || []).forEach((f) => filters.set(cellKey(f.x, f.y), f));
    (level.switches || []).forEach((s) => switches.set(cellKey(s.x, s.y), s));
    (level.gates || []).forEach((g) => gates.set(cellKey(g.x, g.y), g));
    (level.pearls || []).forEach((p) => pearls.set(cellKey(p.x, p.y), p));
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
      pieceMap
    };
  }

  function tracePass(level, lookup, openGates) {
    const { cols, rows } = level;
    const segments = [];
    const segKeys = new Set();
    const hits = [];
    const hitKeys = new Set();
    const visited = new Set();
    const beaconInputs = new Map();
    const activeSwitches = new Set();
    const hitPearls = new Set();
    const mirrorEnergized = new Set();
    const portalEnergized = new Set();
    const filterEnergized = new Set();

    (level.beacons || []).forEach((b) => beaconInputs.set(b.id, new Set()));

    function addHit(x, y, color, kind) {
      const hk = `${x.toFixed(2)},${y.toFixed(2)},${color},${kind}`;
      if (hitKeys.has(hk)) return;
      hitKeys.add(hk);
      hits.push({ x, y, color, kind });
    }

    function addSegment(x1, y1, x2, y2, color, dir) {
      const sk = `${x1.toFixed(2)},${y1.toFixed(2)},${x2.toFixed(2)},${y2.toFixed(2)},${color}`;
      if (segKeys.has(sk)) return;
      segKeys.add(sk);
      segments.push({ x1, y1, x2, y2, color, dir });
    }

    // Breadth-first queue for deterministic beam tracing
    const queue = [];
    (level.emitters || []).forEach((e) => {
      queue.push({ x: e.x, y: e.y, dir: e.dir, color: e.color || "sun", depth: 0 });
    });

    while (queue.length > 0 && segments.length < MAX_TOTAL_SEGMENTS) {
      const ray = queue.shift();
      let cx = ray.x;
      let cy = ray.y;
      const dir = ((ray.dir % 8) + 8) % 8;
      let color = ray.color;
      const { dx, dy } = DIRS[dir];

      const startKey = `${cx},${cy},${dir},${color}`;
      if (visited.has(startKey)) continue;
      visited.add(startKey);

      for (let step = 0; step < MAX_RAY_STEPS; step++) {
        const nx = cx + dx;
        const ny = cy + dy;

        // Board boundary exit
        if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) {
          addSegment(cx, cy, cx + dx * 0.5, cy + dy * 0.5, color, dir);
          break;
        }

        // Prevent diagonal rays from squeezing through two touching opaque blocks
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
            addSegment(cx, cy, hx, hy, color, dir);
            addHit(hx, hy, color, "wall");
            break;
          }
        }

        const nKey = cellKey(nx, ny);

        // Solid coral wall
        if (lookup.walls.has(nKey)) {
          const hx = nx - dx * 0.42;
          const hy = ny - dy * 0.42;
          addSegment(cx, cy, hx, hy, color, dir);
          addHit(hx, hy, color, "wall");
          break;
        }

        // Closed shell gate
        const gate = lookup.gates.get(nKey);
        if (gate && !openGates.has(gate.group)) {
          const hx = nx - dx * 0.36;
          const hy = ny - dy * 0.36;
          addSegment(cx, cy, hx, hy, color, dir);
          addHit(hx, hy, color, "gate");
          break;
        }

        // Another emitter body blocks incoming beam
        if (lookup.emitters.has(nKey)) {
          const hx = nx - dx * 0.36;
          const hy = ny - dy * 0.36;
          addSegment(cx, cy, hx, hy, color, dir);
          addHit(hx, hy, color, "wall");
          break;
        }

        // Beam reaches center of (nx, ny)
        addSegment(cx, cy, nx, ny, color, dir);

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

        // Reef Beacon (absorbs beam & collects color for additive mixing)
        const beacon = lookup.beacons.get(nKey);
        if (beacon) {
          beaconInputs.get(beacon.id).add(color);
          addHit(nx, ny, color, "beacon");
          break;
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
          const postFilterKey = `${nx},${ny},${dir},${color}`;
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
            queue.push({ x: twin.x, y: twin.y, dir, color, depth: ray.depth + 1 });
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
              queue.push({ x: nx, y: ny, dir: outDir, color, depth: ray.depth + 1 });
            }
            break;
          }
          if (piece.type === "splitter") {
            addHit(nx, ny, color, "split");
            if (!isEdgeOn(dir, piece.orient) && ray.depth < 24) {
              const outDir = reflectDir(dir, piece.orient);
              queue.push({ x: nx, y: ny, dir: outDir, color, depth: ray.depth + 1 });
            }
            // Straight-through ray continues in same loop
            const contKey = `${nx},${ny},${dir},${color}`;
            if (visited.has(contKey)) break;
            visited.add(contKey);
            cx = nx;
            cy = ny;
            continue;
          }
        }

        // Empty tile or open gate — continue ray
        cx = nx;
        cy = ny;
      }
    }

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
      litBeacons,
      beaconColors,
      activeSwitches,
      openGates: new Set(openGates),
      hitPearls,
      mirrorEnergized,
      portalEnergized,
      filterEnergized
    };
  }

  function traceLevel(level, pieces) {
    if (!level) {
      return {
        segments: [],
        hits: [],
        litBeacons: new Set(),
        beaconColors: {},
        activeSwitches: new Set(),
        openGates: new Set(),
        hitPearls: new Set(),
        mirrorEnergized: new Set(),
        portalEnergized: new Set(),
        filterEnergized: new Set()
      };
    }

    const lookup = buildLookup(level, pieces);
    let openGates = new Set();
    let result = null;

    // Fixed-point convergence so lighting a switch opens linked shell gates
    for (let pass = 0; pass < MAX_GATE_PASSES; pass++) {
      result = tracePass(level, lookup, openGates);
      const nextOpen = result.activeSwitches;
      let changed = nextOpen.size !== openGates.size;
      if (!changed) {
        for (const g of nextOpen) {
          if (!openGates.has(g)) { changed = true; break; }
        }
      }
      openGates = new Set(nextOpen);
      if (!changed) break;
    }

    return result;
  }

  CC.Optics = { traceLevel, applyFilter };
})(window);
