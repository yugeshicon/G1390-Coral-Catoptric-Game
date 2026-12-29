# G1390: Coral Catoptric

A luminous 2D underwater **optical strategy game** built with vanilla HTML5 Canvas, CSS3, and modular JavaScript. Bend sunlight through living nacre mirrors, prismatic splitters, stained sea-glass lenses, nautilus portals, solar relays, and one-way shell valves to awaken coral beacons and purify encroaching abyssal blight across three ocean depth zones.

## Features
- **Exact 8-direction optical raytracer** with orthogonal and diagonal reflections, diagonal corner-pinch blocking, cycle protection, and fixed-point switch/gate convergence.
- **Additive Reef Color Mixing**: Tint sunlight with **Coral** (◆) or **Aqua** (●) sea-glass lenses and fuse both into **Orchid** (✦) light.
- **Handcrafted Campaign** across three ocean zones (*Sunlit Shallows*, *Prismatic Lagoon*, *Twilight Abyss*) with bonus golden pearls, par move mastery, and interactive hints.
- **Procedural Reef Art & Audio**: Animated pelagic depth gradients, god-rays, swaying kelp, rising bubbles, plankton motes, volumetric multi-pass beams with flowing photon crests, and Web Audio glass-harp chimes with an ambient reef pad.
- **Zero Build Dependencies**: Runs cleanly from any static HTTP server or directly via `index.html`.

## Controls
| Input | Action |
|---|---|
| `Click` / `Tap` | Rotate piece +45° clockwise |
| `Right-click` / `Shift+Click` | Rotate piece -45° counter-clockwise |
| `Drag` | Move pearl-socket pieces (and deploy/reclaim toolkit stock in later phases) |
| `Tab` / `←` / `→` | Cycle interactive pieces |
| `Q` / `E` / `Space` | Rotate selected piece CCW / CW |
| `Z` / `Y` | Undo / Redo |
| `H` | Show Hint |
| `R` | Reset Chamber |
| `M` | Toggle Audio |
| `Esc` | Pause / Close Dialog |

## Architecture
```
index.html         App shell, HUD, and accessible modal dialogs
css/styles.css     Responsive glassmorphism theme & depth-zone styles
js/config.js       Directions, color masks, reflection helpers, constants
js/state.js        Central state store, undo/redo, safe localStorage saves
js/optics.js       Deterministic 8-direction optical raytracing engine
js/levels.js       TITLE_DEMO showcase & verified campaign chambers
js/audio.js        Procedural Web Audio soundscape & ambience synthesizer
js/renderer.js     DPR-aware Canvas reef art, beams, flares, and particles
js/input.js        Pointer, drag, touch, and keyboard input controller
js/ui.js           HUD updates, modals, charts, and toast notifications
js/game.js         Main loop, interpolation, charging, hints, win flow
tests/run_tests.py Automated static, syntax, math, and level verifier
```

## Running Locally & Testing
```bash
python -m http.server 8765 --bind 127.0.0.1
python tests/run_tests.py
```

## 20-Phase Development Roadmap
1. Project Audit, Architecture & Automated Test Suite
2. Optical Engine v2 — Relays, Attenuation, Spores & One-Way Valves
3. Strategic State, Inventory System, Scoring & Save Migration
4. Zone I Visual Upgrade — Procedural Caustics & Reactive Reef Fish
5. Zone II & III Biome Palettes & Dynamic Depth Transitions
6. Optical VFX Polish — Dispersion, Wall Light-Cast & Animated Gates
7. Strategic Placement Toolkit & Inventory Dock UI
8. Interactive Ghost Ray Preview & Drag-Snap Polish
9. Strategy Element Art — Solar Relays, Abyssal Spores & Shell Valves
10. Campaign Expansion — Zone III Chambers (Levels 13–18)
11. Living Reef Campaign Map (Visual Sanctuary Chart)
12. Tactical Endless Defense Mode (*Blight Tide*)
13. Audio Engine v2 — Zone Scales, Foley & Volume Controls
14. Achievements & Sanctuary Mastery System
15. Reef Architect — Custom Level Editor & Shareable JSON Codes
16. Smart Hint System, First-Time Mechanic Banners & Par Coach
17. Accessibility, Settings v2 & Complete Keyboard Support
18. Responsive Layout, Touch Offsets & Mobile Polish
19. Performance Caching, Bug Bash & Expanded Test Coverage
20. Final Polish, Documentation & End-to-End Release Verification
