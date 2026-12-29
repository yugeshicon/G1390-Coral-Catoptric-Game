# G1390: Coral Catoptric

A luminous 2D underwater **optical strategy game** built with vanilla HTML5 Canvas, CSS3, and modular JavaScript — zero build tools, zero external assets, and fully playable offline or served locally.

## Game Modes
1. **Sanctuary Campaign (18 Handcrafted Chambers across 3 Depth Zones)**
   - **Zone I — Sunlit Shallows (I–VI)**: Nacre mirrors, pearl-socket dragging, diagonal reflections, prismatic splitters, and sea-glass filters.
   - **Zone II — Prismatic Lagoon (VII–XII)**: Coral + Aqua → Orchid additive fusion, linked nautilus portals, and switch/shell-gate puzzles.
   - **Zone III — Twilight Abyss (XIII–XVIII)**: Beam attenuation, hex Solar Relays, Abyssal Spores, One-Way Shell Valves, and strategic Toolkit deployment/reclaim.
2. **Blight Tide Defense (Endless Strategy Mode)**
   - Defend the reef arena against escalating waves of Abyssal Spores before the tide surges by deploying and rotating optics earned from wave clears.
3. **Reef Architect (Custom Chamber Editor)**
   - Design custom chambers, test-play instantly, save locally, and export/import JSON share codes.

## Key Features
- **Exact 8-direction optical raytracer** with orthogonal/diagonal reflections, corner-pinch blocking, attenuation/relay recharge, spore purification convergence, valve directional gates, beam crossings, wall light-cast glows, and cycle protection.
- **Live Ghost Ray Preview** when dragging movable pieces or hovering with Toolkit stock armed.
- **Procedural Reef Art & Audio**: Three biome palettes, animated caustic ribbons, swimming reef fish schools, volumetric multi-pass beams with flowing photon crests, starburst flares, ripples, sparks, and zone-aware Web Audio crystalline scales with independent SFX & Ambience volume controls.
- **Progression & Mastery**: 3-pearl ratings, Par Coach feedback, inventory-aware Hints, strategic Score & Sanctuary Ranks, **10 Achievements**, and safe v2 `localStorage` save migration.
- **Accessibility & Responsive Controls**: High-contrast beams, flow pulse toggle, tactical grid coordinates, reduced motion, angle guides, full keyboard navigation, and mobile touch drag lift offset with safe-area padding.

## Controls
| Input | Action |
|---|---|
| `Click` / `Tap` | Rotate piece +45° CW (or deploy armed Toolkit piece) |
| `Right-click` / `Shift+Click` | Rotate piece -45° CCW |
| `Drag` | Move pearl-socket or Toolkit-placed pieces |
| `Delete` / `Backspace` | Reclaim selected Toolkit piece |
| `Tab` / `←` / `→` | Cycle interactive pieces |
| `Q` / `E` / `Space` | Rotate selected piece CCW / CW |
| `Z` / `Y` | Undo / Redo |
| `H` | Smart Hint (supports Toolkit placements) |
| `R` | Reset Chamber |
| `M` | Toggle Audio |
| `Esc` | Pause / Close Dialog |

## Architecture
```
index.html         App shell, HUD, and accessible modal dialogs
css/styles.css     Responsive sunlit-reef glassmorphism & zone styling
js/config.js       Directions, colors, depth zones, reflection math
js/state.js        State store, inventory, scoring, rank, v2 save migration
js/optics.js       Deterministic 8-direction raytracing engine v2
js/levels.js       TITLE_DEMO + 18 verified campaign chambers
js/endless.js      Blight Tide wave defense strategy controller
js/editor.js       Reef Architect builder & JSON share-code validator
js/achievements.js 10 unlockable badges & mastery evaluator
js/audio.js        Zone-aware procedural Web Audio synthesizer
js/renderer.js     DPR-aware Canvas reef visuals, beams, VFX & layout cache
js/input.js        Pointer, touch lift, drag preview & keyboard controller
js/ui.js           HUD, 3-zone map, settings v2, badges & modals
js/game.js         Main loop, interpolation, charging, hints & win flow
tests/run_tests.py Automated test suite (static, math, optics v2, 18 levels)
```

## Running Locally & Testing
```bash
python -m http.server 8765 --bind 127.0.0.1
python tests/run_tests.py
```

## Completed 20-Phase Build Log
1. Audit, README & Automated Test Suite
2. Optical Engine v2 (Relays, Attenuation, Spores & Valves)
3. Strategic State, Zones, Inventory, Scoring & Save Migration
4. Zone I Visuals — Caustic Ribbons & Swimming Reef Fish
5. Zone II & III Ocean Biome Palettes & Transitions
6. Optical VFX — Attenuation Fade, Wall Light-Cast & Crossings
7. Strategic Placement Toolkit & Inventory Dock UI
8. Live Ghost Ray Preview & Flexible Stock Drag-Snap
9. Strategy Element Art — Relays, Spores, Valves & Coordinates
10. Campaign Expansion — Zone III Chambers (Levels 13–18)
11. Living 3-Zone Reef Campaign Map
12. Blight Tide Endless Defense Mode
13. Audio Engine v2 — Zone Scales, Foley & Volume Control
14. Achievements & Sanctuary Mastery Gallery
15. Reef Architect Custom Level Editor & JSON Share Codes
16. Inventory-Aware Hints, Mechanic Banners & Par Coach
17. Accessibility, Settings v2 & Expanded Guide
18. Responsive Safe-Area Layout & Touch Drag Offset
19. Layout Caching, Bug Bash & Expanded Automated Tests
20. Final Documentation, Release Check & 20-Commit Verification
