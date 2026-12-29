/* ==========================================================================
   Coral Catoptric — 12 Handcrafted, Verified Optical Puzzles + Title Demo
   ==========================================================================
   Directions: 0:E, 1:SE, 2:S, 3:SW, 4:W, 5:NW, 6:N, 7:NE
   Orientations: 0:—, 1:\, 2:|, 3:/
   reflectDir(d, m) = (8 + 2*m - d) % 8
   ========================================================================== */
(function (root) {
  "use strict";
  const CC = (root.CoralCatoptric = root.CoralCatoptric || {});

  CC.TITLE_DEMO = {
    id: "title-demo",
    name: "Sanctuary",
    cols: 11,
    rows: 7,
    emitters: [
      { id: "te1", x: 0, y: 3, dir: 0, color: "sun" }
    ],
    beacons: [
      { id: "tb1", x: 10, y: 1, color: "coral" },
      { id: "tb2", x: 10, y: 5, color: "aqua" },
      { id: "tb3", x: 8, y: 3, color: "orchid" }
    ],
    walls: [
      { x: 7, y: 3 }
    ],
    filters: [
      { x: 4, y: 1, color: "coral" },
      { x: 5, y: 4, color: "aqua" }
    ],
    portals: [],
    switches: [],
    gates: [],
    pearls: [],
    sockets: [],
    pieces: [
      { id: "tm1", type: "splitter", x: 2, y: 3, orient: 3, rotatable: false, movable: false },
      { id: "tm2", type: "mirror", x: 2, y: 1, orient: 3, rotatable: false, movable: false },
      { id: "tm3", type: "splitter", x: 5, y: 3, orient: 1, rotatable: false, movable: false },
      { id: "tm4", type: "splitter", x: 8, y: 1, orient: 1, rotatable: false, movable: false },
      { id: "tm5", type: "mirror", x: 5, y: 5, orient: 1, rotatable: false, movable: false },
      { id: "tm6", type: "splitter", x: 8, y: 5, orient: 3, rotatable: false, movable: false }
    ]
  };

  CC.LEVELS = [
    /* 1. First Caustic — single-screen tutorial with two reflector nodes, no tide barriers */
    {
      id: "first-caustic",
      name: "First Caustic",
      tideShift: false,
      tip: "Tilt reflector nodes 1 & 2 to focus sunlight into the solar receiver.",
      cols: 7,
      rows: 5,
      par: 3,
      emitters: [{ id: "e1", x: 0, y: 3, dir: 0, color: "sun" }],
      beacons: [{ id: "b1", x: 6, y: 1, color: "sun" }],
      walls: [
        { x: 4, y: 3 }, { x: 5, y: 3 }, { x: 0, y: 1 }
      ],
      filters: [],
      portals: [],
      switches: [],
      gates: [],
      pearls: [{ id: "p1", x: 4, y: 1 }],
      sockets: [],
      pieces: [
        { id: "m1", type: "mirror", x: 2, y: 3, orient: 1, rotatable: true, movable: false },
        { id: "m2", type: "mirror", x: 2, y: 1, orient: 2, rotatable: true, movable: false }
      ],
      solution: [
        { id: "m1", x: 2, y: 3, orient: 3 },
        { id: "m2", x: 2, y: 1, orient: 3 }
      ]
    },

    /* 2. Twin Reflections — harder single-screen chamber: 3 nodes, 2 receivers, active tide barriers */
    {
      id: "twin-reflections",
      name: "Twin Reflections",
      tideShift: true,
      timeLimit: 120,
      tip: "Split sunlight to both receivers while avoiding calcifying tide barriers!",
      cols: 8,
      rows: 5,
      par: 4,
      emitters: [{ id: "e1", x: 0, y: 3, dir: 0, color: "sun" }],
      beacons: [
        { id: "b1", x: 7, y: 1, color: "sun" },
        { id: "b2", x: 4, y: 4, color: "sun" }
      ],
      walls: [
        { x: 6, y: 3 }, { x: 2, y: 4 }
      ],
      tideBarriers: [
        { id: "tb1", x: 3, y: 3, offset: 0, period: 16, warn: 3, active: 6 },
        { id: "tb2", x: 5, y: 2, offset: 8, period: 16, warn: 3, active: 6 }
      ],
      filters: [],
      portals: [],
      switches: [],
      gates: [],
      pearls: [
        { id: "p1", x: 2, y: 1 },
        { id: "p2", x: 4, y: 2 }
      ],
      sockets: [],
      pieces: [
        { id: "m1", type: "mirror", x: 1, y: 3, orient: 1, rotatable: true, movable: false },
        { id: "m2", type: "mirror", x: 1, y: 1, orient: 2, rotatable: true, movable: false },
        { id: "s1", type: "splitter", x: 4, y: 1, orient: 0, rotatable: true, movable: false }
      ],
      solution: [
        { id: "m1", x: 1, y: 3, orient: 3 },
        { id: "m2", x: 1, y: 1, orient: 3 },
        { id: "s1", x: 4, y: 1, orient: 1 }
      ]
    },

    /* 3. Sunken Arch — introduces dragging a movable mirror + tide shift */
    {
      id: "sunken-arch",
      name: "Sunken Arch",
      tideShift: true,
      tip: "Drag the pearl-ringed mirror into an empty socket, then rotate it.",
      cols: 7,
      rows: 5,
      par: 4,
      emitters: [{ id: "e1", x: 0, y: 2, dir: 0, color: "sun" }],
      beacons: [{ id: "b1", x: 6, y: 4, color: "sun" }],
      walls: [
        { x: 4, y: 2 }, { x: 4, y: 1 }, { x: 2, y: 4 }
      ],
      filters: [],
      portals: [],
      switches: [],
      gates: [],
      pearls: [{ id: "p1", x: 3, y: 3 }],
      sockets: [
        { x: 3, y: 2 },
        { x: 3, y: 4 },
        { x: 5, y: 0 }
      ],
      pieces: [
        { id: "m1", type: "mirror", x: 1, y: 0, orient: 0, rotatable: true, movable: true },
        { id: "m2", type: "mirror", x: 3, y: 4, orient: 2, rotatable: true, movable: false }
      ],
      solution: [
        { id: "m1", x: 3, y: 2, orient: 1 },
        { id: "m2", x: 3, y: 4, orient: 1 }
      ]
    },

    /* 4. Diagonal Current — embraces 45° diagonal beams */
    {
      id: "diagonal-current",
      name: "Diagonal Current",
      tip: "Horizontal (—) and vertical (|) mirrors bounce diagonal sunbeams.",
      cols: 7,
      rows: 5,
      par: 4,
      emitters: [{ id: "e1", x: 0, y: 0, dir: 1, color: "sun" }],
      beacons: [{ id: "b1", x: 4, y: 4, color: "sun" }],
      walls: [
        { x: 3, y: 3 }, { x: 1, y: 4 }, { x: 5, y: 0 }
      ],
      filters: [],
      portals: [],
      switches: [],
      gates: [],
      pearls: [
        { id: "p1", x: 3, y: 1 },
        { id: "p2", x: 5, y: 3 }
      ],
      sockets: [],
      pieces: [
        { id: "m1", type: "mirror", x: 2, y: 2, orient: 2, rotatable: true, movable: false },
        { id: "m2", type: "mirror", x: 4, y: 0, orient: 1, rotatable: true, movable: false },
        { id: "m3", type: "mirror", x: 6, y: 2, orient: 3, rotatable: true, movable: false }
      ],
      solution: [
        { id: "m1", x: 2, y: 2, orient: 0 },
        { id: "m2", x: 4, y: 0, orient: 0 },
        { id: "m3", x: 6, y: 2, orient: 2 }
      ]
    },

    /* 5. Prismatic Tide — introduces the Beam Splitter */
    {
      id: "prismatic-tide",
      name: "Prismatic Tide",
      tip: "A prismatic splitter sends one ray straight through and reflects a twin.",
      cols: 8,
      rows: 5,
      par: 4,
      emitters: [{ id: "e1", x: 0, y: 2, dir: 0, color: "sun" }],
      beacons: [
        { id: "b1", x: 7, y: 2, color: "sun" },
        { id: "b2", x: 3, y: 0, color: "sun" },
        { id: "b3", x: 5, y: 4, color: "sun" }
      ],
      walls: [
        { x: 1, y: 0 }, { x: 7, y: 0 }, { x: 1, y: 4 }
      ],
      filters: [],
      portals: [],
      switches: [],
      gates: [],
      pearls: [{ id: "p1", x: 6, y: 2 }],
      sockets: [],
      pieces: [
        { id: "s1", type: "splitter", x: 3, y: 2, orient: 1, rotatable: true, movable: false },
        { id: "s2", type: "splitter", x: 5, y: 2, orient: 2, rotatable: true, movable: false }
      ],
      solution: [
        { id: "s1", x: 3, y: 2, orient: 3 },
        { id: "s2", x: 5, y: 2, orient: 1 }
      ]
    },

    /* 6. Sea-Glass Sanctuary — introduces Coral & Aqua filters + calcifying barrier */
    {
      id: "sea-glass-sanctuary",
      name: "Sea-Glass Sanctuary",
      tideShift: true,
      tip: "Sea-glass lenses tint sunlight into Coral (◆) and Aqua (●) beams.",
      cols: 8,
      rows: 6,
      par: 6,
      emitters: [{ id: "e1", x: 0, y: 2, dir: 0, color: "sun" }],
      beacons: [
        { id: "b1", x: 7, y: 0, color: "coral" },
        { id: "b2", x: 7, y: 4, color: "aqua" }
      ],
      walls: [
        { x: 6, y: 2 }, { x: 1, y: 5 }
      ],
      tideBarriers: [
        { id: "tb6", x: 2, y: 4, offset: 2, period: 16, warn: 3, active: 5 }
      ],
      filters: [
        { x: 5, y: 0, color: "coral" },
        { x: 6, y: 4, color: "aqua" }
      ],
      portals: [],
      switches: [],
      gates: [],
      pearls: [
        { id: "p1", x: 4, y: 0 },
        { id: "p2", x: 5, y: 4 }
      ],
      sockets: [],
      pieces: [
        { id: "s1", type: "splitter", x: 3, y: 2, orient: 0, rotatable: true, movable: false },
        { id: "s2", type: "splitter", x: 4, y: 2, orient: 3, rotatable: true, movable: false },
        { id: "m1", type: "mirror", x: 3, y: 0, orient: 1, rotatable: true, movable: false },
        { id: "m2", type: "mirror", x: 4, y: 4, orient: 0, rotatable: true, movable: false }
      ],
      solution: [
        { id: "s1", x: 3, y: 2, orient: 3 },
        { id: "s2", x: 4, y: 2, orient: 1 },
        { id: "m1", x: 3, y: 0, orient: 3 },
        { id: "m2", x: 4, y: 4, orient: 1 }
      ]
    },

    /* 7. Orchid Convergence — Coral + Aqua fuse into Orchid */
    {
      id: "orchid-convergence",
      name: "Orchid Convergence",
      tip: "Send both Coral and Aqua beams into the Orchid (✦) beacon to fuse them.",
      cols: 8,
      rows: 7,
      par: 3,
      emitters: [
        { id: "e1", x: 0, y: 1, dir: 0, color: "sun" },
        { id: "e2", x: 0, y: 5, dir: 0, color: "sun" }
      ],
      beacons: [
        { id: "b1", x: 5, y: 3, color: "orchid" }
      ],
      walls: [
        { x: 3, y: 3 }, { x: 7, y: 3 }
      ],
      filters: [
        { x: 2, y: 1, color: "coral" },
        { x: 2, y: 5, color: "aqua" }
      ],
      portals: [],
      switches: [],
      gates: [],
      pearls: [
        { id: "p1", x: 5, y: 2 },
        { id: "p2", x: 5, y: 4 }
      ],
      sockets: [],
      pieces: [
        { id: "m1", type: "mirror", x: 5, y: 1, orient: 2, rotatable: true, movable: false },
        { id: "m2", type: "mirror", x: 5, y: 5, orient: 0, rotatable: true, movable: false }
      ],
      solution: [
        { id: "m1", x: 5, y: 1, orient: 1 },
        { id: "m2", x: 5, y: 5, orient: 3 }
      ]
    },

    /* 8. Nautilus Passage — introduces linked Shell Portals + tide shift */
    {
      id: "nautilus-passage",
      name: "Nautilus Passage",
      tideShift: true,
      tip: "Beams entering a nautilus portal emerge from its twin in the same direction.",
      cols: 9,
      rows: 5,
      par: 6,
      emitters: [{ id: "e1", x: 0, y: 2, dir: 0, color: "sun" }],
      beacons: [{ id: "b1", x: 7, y: 0, color: "sun" }],
      walls: [
        { x: 4, y: 0 }, { x: 4, y: 1 }, { x: 4, y: 2 }, { x: 4, y: 3 }, { x: 4, y: 4 }
      ],
      filters: [],
      portals: [
        { x: 2, y: 0, group: "A" },
        { x: 5, y: 3, group: "A" }
      ],
      switches: [],
      gates: [],
      pearls: [
        { id: "p1", x: 2, y: 1 },
        { id: "p2", x: 6, y: 1 }
      ],
      sockets: [
        { x: 7, y: 1 }, { x: 7, y: 3 }
      ],
      pieces: [
        { id: "m1", type: "mirror", x: 2, y: 2, orient: 0, rotatable: true, movable: false },
        { id: "m2", type: "mirror", x: 5, y: 1, orient: 1, rotatable: true, movable: false },
        { id: "m3", type: "mirror", x: 7, y: 4, orient: 0, rotatable: true, movable: true }
      ],
      solution: [
        { id: "m1", x: 2, y: 2, orient: 3 },
        { id: "m2", x: 5, y: 1, orient: 3 },
        { id: "m3", x: 7, y: 1, orient: 3 }
      ]
    },

    /* 9. Clam Gate — introduces Switch & linked Shell Gate */
    {
      id: "clam-gate",
      name: "Clam Gate",
      tip: "Light the glowing pressure switch to open the matching golden shell gate.",
      cols: 9,
      rows: 6,
      par: 5,
      emitters: [
        { id: "e1", x: 0, y: 4, dir: 0, color: "sun" }
      ],
      beacons: [
        { id: "b1", x: 8, y: 1, color: "sun" },
        { id: "b2", x: 5, y: 4, color: "sun" }
      ],
      walls: [
        { x: 6, y: 0 }, { x: 6, y: 2 }, { x: 6, y: 3 }, { x: 6, y: 4 }, { x: 6, y: 5 }
      ],
      filters: [],
      portals: [],
      switches: [
        { x: 5, y: 2, group: "A", color: "any" }
      ],
      gates: [
        { x: 6, y: 1, group: "A" }
      ],
      pearls: [
        { id: "p1", x: 1, y: 4 },
        { id: "p2", x: 7, y: 1 }
      ],
      sockets: [],
      pieces: [
        { id: "m1", type: "mirror", x: 2, y: 4, orient: 1, rotatable: true, movable: false },
        { id: "m2", type: "mirror", x: 2, y: 1, orient: 0, rotatable: true, movable: false },
        { id: "s1", type: "splitter", x: 5, y: 1, orient: 0, rotatable: true, movable: false }
      ],
      solution: [
        { id: "m1", x: 2, y: 4, orient: 3 },
        { id: "m2", x: 2, y: 1, orient: 3 },
        { id: "s1", x: 5, y: 1, orient: 1 }
      ]
    },

    /* 10. Crossed Currents — dual splitters + twin portals + filters */
    {
      id: "crossed-currents",
      name: "Crossed Currents",
      tip: "Split sunlight across the dividing reef with paired nautilus portals.",
      cols: 9,
      rows: 7,
      par: 7,
      emitters: [{ id: "e1", x: 0, y: 3, dir: 0, color: "sun" }],
      beacons: [
        { id: "b1", x: 8, y: 1, color: "coral" },
        { id: "b2", x: 8, y: 5, color: "aqua" }
      ],
      walls: [
        { x: 4, y: 0 }, { x: 4, y: 1 }, { x: 4, y: 2 }, { x: 4, y: 3 }, { x: 4, y: 4 }, { x: 4, y: 5 }, { x: 4, y: 6 }
      ],
      filters: [
        { x: 6, y: 1, color: "coral" },
        { x: 6, y: 5, color: "aqua" }
      ],
      portals: [
        { x: 3, y: 1, group: "A" },
        { x: 5, y: 1, group: "A" },
        { x: 3, y: 5, group: "B" },
        { x: 5, y: 5, group: "B" }
      ],
      switches: [],
      gates: [],
      pearls: [
        { id: "p1", x: 7, y: 1 },
        { id: "p2", x: 7, y: 5 }
      ],
      sockets: [],
      pieces: [
        { id: "s1", type: "splitter", x: 1, y: 3, orient: 2, rotatable: true, movable: false },
        { id: "s2", type: "splitter", x: 2, y: 3, orient: 0, rotatable: true, movable: false },
        { id: "m1", type: "mirror", x: 2, y: 1, orient: 1, rotatable: true, movable: false },
        { id: "m2", type: "mirror", x: 1, y: 5, orient: 3, rotatable: true, movable: false }
      ],
      solution: [
        { id: "s1", x: 1, y: 3, orient: 1 },
        { id: "s2", x: 2, y: 3, orient: 3 },
        { id: "m1", x: 2, y: 1, orient: 3 },
        { id: "m2", x: 1, y: 5, orient: 1 }
      ]
    },

    /* 11. Abyssal Orrery — switch + gate + coral/aqua orchid fusion + tide shift */
    {
      id: "abyssal-orrery",
      name: "Abyssal Orrery",
      tideShift: true,
      tip: "Awaken the golden switch with Coral light to unseal the Orchid chamber.",
      cols: 9,
      rows: 7,
      par: 4,
      emitters: [
        { id: "e1", x: 0, y: 1, dir: 0, color: "sun" },
        { id: "e2", x: 0, y: 5, dir: 0, color: "sun" }
      ],
      beacons: [
        { id: "b1", x: 6, y: 3, color: "orchid" },
        { id: "b2", x: 8, y: 1, color: "coral" }
      ],
      walls: [
        { x: 4, y: 0 }, { x: 4, y: 2 }, { x: 4, y: 3 }, { x: 4, y: 4 }, { x: 4, y: 6 }
      ],
      filters: [
        { x: 2, y: 1, color: "coral" },
        { x: 2, y: 5, color: "aqua" }
      ],
      portals: [],
      switches: [
        { x: 5, y: 1, group: "A", color: "coral" }
      ],
      gates: [
        { x: 4, y: 5, group: "A" }
      ],
      pearls: [
        { id: "p1", x: 6, y: 2 },
        { id: "p2", x: 6, y: 4 }
      ],
      sockets: [
        { x: 6, y: 5 }, { x: 3, y: 3 }
      ],
      pieces: [
        { id: "s1", type: "splitter", x: 6, y: 1, orient: 0, rotatable: true, movable: false },
        { id: "m1", type: "mirror", x: 3, y: 3, orient: 2, rotatable: true, movable: true }
      ],
      solution: [
        { id: "s1", x: 6, y: 1, orient: 1 },
        { id: "m1", x: 6, y: 5, orient: 3 }
      ]
    },

    /* 12. Crown of Catoptrics — Grand Finale */
    {
      id: "crown-of-catoptrics",
      name: "Crown of Catoptrics",
      tip: "Split, tint, unlock the shell gate, and fuse Coral + Aqua into Orchid.",
      cols: 10,
      rows: 7,
      par: 10,
      emitters: [
        { id: "e1", x: 0, y: 3, dir: 0, color: "sun" }
      ],
      beacons: [
        { id: "b1", x: 9, y: 1, color: "coral" },
        { id: "b2", x: 9, y: 5, color: "aqua" },
        { id: "b3", x: 7, y: 3, color: "orchid" }
      ],
      walls: [
        { x: 5, y: 0 }, { x: 5, y: 2 }, { x: 5, y: 3 }, { x: 5, y: 4 }, { x: 5, y: 6 }
      ],
      filters: [
        { x: 3, y: 1, color: "coral" },
        { x: 3, y: 5, color: "aqua" }
      ],
      portals: [],
      switches: [
        { x: 4, y: 3, group: "A", color: "sun" }
      ],
      gates: [
        { x: 5, y: 5, group: "A" }
      ],
      pearls: [
        { id: "p1", x: 6, y: 1 },
        { id: "p2", x: 6, y: 5 }
      ],
      sockets: [
        { x: 7, y: 5 }, { x: 7, y: 1 }, { x: 8, y: 3 }
      ],
      pieces: [
        { id: "s1", type: "splitter", x: 1, y: 3, orient: 2, rotatable: true, movable: false },
        { id: "s2", type: "splitter", x: 2, y: 3, orient: 0, rotatable: true, movable: false },
        { id: "m1", type: "mirror", x: 2, y: 1, orient: 1, rotatable: true, movable: false },
        { id: "m2", type: "mirror", x: 1, y: 5, orient: 3, rotatable: true, movable: false },
        { id: "s3", type: "splitter", x: 7, y: 1, orient: 2, rotatable: true, movable: false },
        { id: "s4", type: "splitter", x: 8, y: 3, orient: 0, rotatable: true, movable: true }
      ],
      solution: [
        { id: "s1", x: 1, y: 3, orient: 1 },
        { id: "s2", x: 2, y: 3, orient: 3 },
        { id: "m1", x: 2, y: 1, orient: 3 },
        { id: "m2", x: 1, y: 5, orient: 1 },
        { id: "s3", x: 7, y: 1, orient: 1 },
        { id: "s4", x: 7, y: 5, orient: 3 }
      ]
    },

    /* 13. The Deep Relay — Zone III: attenuation + Solar Relay + tide shift */
    {
      id: "the-deep-relay",
      name: "The Deep Relay",
      zone: "abyss",
      tideShift: true,
      tip: "Sunlight fades in the abyss — route it through the hex Solar Relay to recharge!",
      cols: 10,
      rows: 5,
      par: 4,
      beamRange: 7,
      emitters: [{ id: "e1", x: 0, y: 2, dir: 0, color: "sun" }],
      beacons: [{ id: "b1", x: 9, y: 2, color: "sun" }],
      walls: [
        { x: 4, y: 2 }, { x: 5, y: 2 }, { x: 4, y: 4 }, { x: 6, y: 4 }
      ],
      filters: [],
      portals: [],
      switches: [],
      gates: [],
      relays: [{ id: "r1", x: 5, y: 0 }],
      spores: [],
      valves: [],
      pearls: [
        { id: "p1", x: 4, y: 0 },
        { id: "p2", x: 7, y: 2 }
      ],
      sockets: [],
      pieces: [
        { id: "m1", type: "mirror", x: 2, y: 2, orient: 1, rotatable: true, movable: false },
        { id: "m2", type: "mirror", x: 2, y: 0, orient: 0, rotatable: true, movable: false },
        { id: "m3", type: "mirror", x: 7, y: 0, orient: 2, rotatable: true, movable: false },
        { id: "m4", type: "mirror", x: 7, y: 2, orient: 0, rotatable: true, movable: false }
      ],
      solution: [
        { id: "m1", x: 2, y: 2, orient: 3 },
        { id: "m2", x: 2, y: 0, orient: 3 },
        { id: "m3", x: 7, y: 0, orient: 1 },
        { id: "m4", x: 7, y: 2, orient: 1 }
      ]
    },

    /* 14. Blighted Reef — Abyssal Spore purification */
    {
      id: "blighted-reef",
      name: "Blighted Reef",
      zone: "abyss",
      tip: "Purify both thorny Abyssal Spores with matching light to awaken the beacon.",
      cols: 9,
      rows: 6,
      par: 4,
      emitters: [{ id: "e1", x: 0, y: 4, dir: 0, color: "sun" }],
      beacons: [{ id: "b1", x: 8, y: 1, color: "coral" }],
      walls: [
        { x: 4, y: 4 }, { x: 4, y: 3 }, { x: 1, y: 1 }
      ],
      filters: [{ x: 3, y: 1, color: "coral" }],
      portals: [],
      switches: [],
      gates: [],
      relays: [],
      spores: [
        { id: "sp1", x: 2, y: 2, color: "any" },
        { id: "sp2", x: 5, y: 1, color: "coral" }
      ],
      valves: [],
      pearls: [
        { id: "p1", x: 6, y: 1 }
      ],
      sockets: [],
      pieces: [
        { id: "m1", type: "mirror", x: 2, y: 4, orient: 1, rotatable: true, movable: false },
        { id: "m2", type: "mirror", x: 2, y: 1, orient: 0, rotatable: true, movable: false }
      ],
      solution: [
        { id: "m1", x: 2, y: 4, orient: 3 },
        { id: "m2", x: 2, y: 1, orient: 3 }
      ]
    },

    /* 15. Nacre Valve — One-Way Shell Valve + Toolkit Stock */
    {
      id: "nacre-valve",
      name: "Nacre Valve",
      zone: "abyss",
      tip: "Deploy a Mirror from your Toolkit to route light through the one-way valve.",
      cols: 9,
      rows: 6,
      par: 5,
      emitters: [{ id: "e1", x: 0, y: 1, dir: 0, color: "sun" }],
      beacons: [{ id: "b1", x: 8, y: 4, color: "sun" }],
      walls: [
        { x: 5, y: 0 }, { x: 5, y: 1 }, { x: 5, y: 2 }, { x: 5, y: 3 }, { x: 5, y: 5 }
      ],
      filters: [],
      portals: [],
      switches: [],
      gates: [],
      relays: [],
      spores: [],
      valves: [{ x: 5, y: 4, dir: 0 }],
      pearls: [
        { id: "p1", x: 3, y: 2 },
        { id: "p2", x: 6, y: 4 }
      ],
      sockets: [],
      inventory: { mirror: 1, splitter: 0 },
      pieces: [
        { id: "m1", type: "mirror", x: 3, y: 1, orient: 0, rotatable: true, movable: false }
      ],
      solution: [
        { id: "m1", x: 3, y: 1, orient: 1 },
        { id: "stk_m1", type: "mirror", x: 3, y: 4, orient: 1 }
      ]
    },

    /* 16. Bioluminescent Cache — Strategic Toolkit (Mirror + Splitter) */
    {
      id: "bioluminescent-cache",
      name: "Bioluminescent Cache",
      zone: "abyss",
      tip: "Place both toolkit optics strategically to purify blight and light two beacons.",
      cols: 9,
      rows: 6,
      par: 4,
      emitters: [{ id: "e1", x: 0, y: 3, dir: 0, color: "sun" }],
      beacons: [
        { id: "b1", x: 4, y: 0, color: "sun" },
        { id: "b2", x: 8, y: 5, color: "coral" }
      ],
      walls: [
        { x: 4, y: 5 }, { x: 2, y: 1 }, { x: 7, y: 2 }
      ],
      filters: [{ x: 6, y: 3, color: "coral" }],
      portals: [],
      switches: [],
      gates: [],
      relays: [],
      spores: [{ id: "sp1", x: 7, y: 3, color: "coral" }],
      valves: [],
      pearls: [
        { id: "p1", x: 4, y: 1 },
        { id: "p2", x: 8, y: 4 }
      ],
      sockets: [],
      inventory: { mirror: 1, splitter: 1 },
      pieces: [],
      solution: [
        { id: "stk_s1", type: "splitter", x: 4, y: 3, orient: 3 },
        { id: "stk_m1", type: "mirror", x: 8, y: 3, orient: 1 }
      ]
    },

    /* 17. Twilight Conduit — Relay + Valve + Portal + Color Filter + tide shift */
    {
      id: "twilight-conduit",
      name: "Twilight Conduit",
      zone: "abyss",
      tideShift: true,
      tip: "Recharge faded light with the Relay before jumping the abyssal wall.",
      cols: 10,
      rows: 6,
      par: 5,
      beamRange: 6,
      emitters: [{ id: "e1", x: 0, y: 4, dir: 0, color: "sun" }],
      beacons: [{ id: "b1", x: 9, y: 1, color: "aqua" }],
      walls: [
        { x: 5, y: 0 }, { x: 5, y: 1 }, { x: 5, y: 2 }, { x: 5, y: 3 }, { x: 5, y: 4 }, { x: 5, y: 5 }
      ],
      filters: [{ x: 7, y: 1, color: "aqua" }],
      portals: [
        { x: 4, y: 1, group: "A" },
        { x: 6, y: 1, group: "A" }
      ],
      switches: [],
      gates: [],
      relays: [{ id: "r1", x: 2, y: 2 }],
      spores: [],
      valves: [{ x: 8, y: 1, dir: 0 }],
      pearls: [
        { id: "p1", x: 3, y: 1 },
        { id: "p2", x: 2, y: 3 }
      ],
      sockets: [],
      inventory: { mirror: 1, splitter: 0 },
      pieces: [
        { id: "m1", type: "mirror", x: 2, y: 4, orient: 0, rotatable: true, movable: false }
      ],
      solution: [
        { id: "m1", x: 2, y: 4, orient: 3 },
        { id: "stk_m1", type: "mirror", x: 2, y: 1, orient: 3 }
      ]
    },

    /* 18. Heart of the Abyss — Grand Zone III Finale + tide shift */
    {
      id: "heart-of-the-abyss",
      name: "Heart of the Abyss",
      zone: "abyss",
      tideShift: true,
      tip: "Command every craft — toolkit, relay, switch, gate, spore, and Orchid fusion.",
      cols: 10,
      rows: 7,
      par: 8,
      beamRange: 8,
      emitters: [{ id: "e1", x: 0, y: 3, dir: 0, color: "sun" }],
      beacons: [
        { id: "b1", x: 9, y: 1, color: "coral" },
        { id: "b2", x: 9, y: 5, color: "aqua" },
        { id: "b3", x: 7, y: 3, color: "orchid" }
      ],
      walls: [
        { x: 5, y: 0 }, { x: 5, y: 2 }, { x: 5, y: 3 }, { x: 5, y: 4 }, { x: 5, y: 6 }
      ],
      filters: [
        { x: 3, y: 1, color: "coral" },
        { x: 3, y: 5, color: "aqua" }
      ],
      portals: [],
      switches: [
        { x: 4, y: 3, group: "A", color: "sun" }
      ],
      gates: [
        { x: 5, y: 5, group: "A" }
      ],
      relays: [
        { id: "r1", x: 6, y: 1 },
        { id: "r2", x: 6, y: 5 }
      ],
      spores: [
        { id: "sp1", x: 8, y: 1, color: "coral" }
      ],
      valves: [
        { x: 8, y: 5, dir: 0 }
      ],
      pearls: [
        { id: "p1", x: 4, y: 1 },
        { id: "p2", x: 4, y: 5 }
      ],
      sockets: [],
      inventory: { mirror: 1, splitter: 1 },
      pieces: [
        { id: "s1", type: "splitter", x: 1, y: 3, orient: 2, rotatable: true, movable: false },
        { id: "s2", type: "splitter", x: 2, y: 3, orient: 0, rotatable: true, movable: false },
        { id: "m2", type: "mirror", x: 1, y: 5, orient: 3, rotatable: true, movable: false },
        { id: "s3", type: "splitter", x: 7, y: 1, orient: 2, rotatable: true, movable: false }
      ],
      solution: [
        { id: "s1", x: 1, y: 3, orient: 1 },
        { id: "s2", x: 2, y: 3, orient: 3 },
        { id: "stk_m1", type: "mirror", x: 2, y: 1, orient: 3 },
        { id: "m2", x: 1, y: 5, orient: 1 },
        { id: "s3", x: 7, y: 1, orient: 1 },
        { id: "stk_s1", type: "splitter", x: 7, y: 5, orient: 3 }
      ]
    },

    /* 19. Tidal Gauntlet — dual beams, 4 nodes, 3 receivers, tide shift & alternating barriers */
    {
      id: "tidal-gauntlet",
      name: "Tidal Gauntlet",
      zone: "abyss",
      tideShift: true,
      timeLimit: 150,
      tip: "Split Coral & Aqua streams into 3 receivers while outpacing calcifying barriers!",
      cols: 10,
      rows: 7,
      par: 7,
      emitters: [
        { id: "e1", x: 0, y: 2, dir: 0, color: "sun" },
        { id: "e2", x: 0, y: 5, dir: 0, color: "sun" }
      ],
      beacons: [
        { id: "b1", x: 9, y: 1, color: "coral" },
        { id: "b2", x: 9, y: 5, color: "aqua" },
        { id: "b3", x: 6, y: 3, color: "orchid" }
      ],
      walls: [
        { x: 5, y: 0 }, { x: 5, y: 6 }, { x: 8, y: 3 }
      ],
      tideBarriers: [
        { id: "tb1", x: 5, y: 3, offset: 0, period: 14, warn: 3, active: 5 },
        { id: "tb2", x: 7, y: 3, offset: 7, period: 14, warn: 3, active: 5 }
      ],
      filters: [
        { x: 2, y: 2, color: "coral" },
        { x: 2, y: 5, color: "aqua" }
      ],
      portals: [],
      switches: [],
      gates: [],
      relays: [],
      spores: [],
      valves: [],
      pearls: [
        { id: "p1", x: 7, y: 1 },
        { id: "p2", x: 7, y: 5 }
      ],
      sockets: [],
      pieces: [
        { id: "m1", type: "mirror", x: 4, y: 2, orient: 1, rotatable: true, movable: false },
        { id: "m2", type: "mirror", x: 4, y: 1, orient: 0, rotatable: true, movable: false },
        { id: "s1", type: "splitter", x: 6, y: 1, orient: 2, rotatable: true, movable: false },
        { id: "s2", type: "splitter", x: 6, y: 5, orient: 0, rotatable: true, movable: false }
      ],
      solution: [
        { id: "m1", x: 4, y: 2, orient: 3 },
        { id: "m2", x: 4, y: 1, orient: 3 },
        { id: "s1", x: 6, y: 1, orient: 1 },
        { id: "s2", x: 6, y: 5, orient: 3 }
      ]
    },

    /* 20. Leviathan Prism — Grand 20-Chamber Finale */
    {
      id: "leviathan-prism",
      name: "Leviathan Prism",
      zone: "abyss",
      tideShift: true,
      timeLimit: 180,
      beamRange: 8,
      tip: "Deploy your movable reflector, recharge with relays, and dodge 3 tide barriers!",
      cols: 10,
      rows: 7,
      par: 7,
      emitters: [{ id: "e1", x: 0, y: 3, dir: 0, color: "sun" }],
      beacons: [
        { id: "b1", x: 9, y: 3, color: "sun" },
        { id: "b2", x: 9, y: 1, color: "coral" },
        { id: "b3", x: 9, y: 5, color: "aqua" }
      ],
      walls: [
        { x: 0, y: 0 }, { x: 0, y: 6 }, { x: 5, y: 0 }, { x: 5, y: 6 }
      ],
      tideBarriers: [
        { id: "tb1", x: 3, y: 2, offset: 0, period: 15, warn: 3, active: 5 },
        { id: "tb2", x: 4, y: 4, offset: 5, period: 15, warn: 3, active: 5 },
        { id: "tb3", x: 8, y: 2, offset: 10, period: 15, warn: 3, active: 5 }
      ],
      filters: [
        { x: 4, y: 1, color: "coral" },
        { x: 7, y: 5, color: "aqua" }
      ],
      portals: [],
      switches: [],
      gates: [],
      relays: [
        { id: "r1", x: 4, y: 3 },
        { id: "r2", x: 6, y: 1 }
      ],
      spores: [
        { id: "sp1", x: 7, y: 1, color: "coral" }
      ],
      valves: [
        { x: 8, y: 3, dir: 0 }
      ],
      pearls: [
        { id: "p1", x: 8, y: 1 },
        { id: "p2", x: 8, y: 5 }
      ],
      sockets: [
        { x: 2, y: 1 }, { x: 2, y: 5 }
      ],
      inventory: { mirror: 0, splitter: 0 },
      pieces: [
        { id: "s1", type: "splitter", x: 2, y: 3, orient: 0, rotatable: true, movable: false },
        { id: "s2", type: "splitter", x: 6, y: 3, orient: 3, rotatable: true, movable: false },
        { id: "m1", type: "mirror", x: 2, y: 5, orient: 1, rotatable: true, movable: true },
        { id: "m2", type: "mirror", x: 6, y: 5, orient: 0, rotatable: true, movable: false }
      ],
      solution: [
        { id: "s1", x: 2, y: 3, orient: 3 },
        { id: "s2", x: 6, y: 3, orient: 1 },
        { id: "m1", x: 2, y: 1, orient: 3 },
        { id: "m2", x: 6, y: 5, orient: 1 }
      ]
    }
  ];
})(window);
