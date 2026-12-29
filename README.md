# G1390: Coral Catoptric

A complete, polished **2D underwater optical strategy game** built with HTML5 Canvas, CSS3, and modular vanilla JavaScript. Runs cleanly in any modern browser **with zero backend server, zero build step, and zero external dependencies** — simply double-click `index.html` or serve locally!

## Quick Start (No Backend Required)
1. **Direct open (offline)**: Double-click [`index.html`](index.html) in Chrome, Edge, Firefox, or Safari.
2. **Optional local static server**:
   ```bash
   python -m http.server 8765 --bind 127.0.0.1
   ```
   Then open `http://127.0.0.1:8765`.
3. **Run automated test suite**:
   ```bash
   python tests/run_tests.py
   ```

## How to Play
Tilt sculpted **parabolic nacre mirrors** and **prismatic splitters** to bend moving golden sunlight beams through **sea-glass color filters**, **nautilus portals**, **solar relays**, **one-way shell valves**, and **abyssal spores** into **solar receivers** — while adapting to **Ebb/Flood tide reversals** and **calcifying tide barriers**!

### Game Modes
- **Campaign (20 Handcrafted Chambers across 3 Depth Zones)**:
  - **Zone I — Sunlit Shallows (I–VI)**: Level 1 teaches two parabolic reflector nodes with zero tide barriers; Level 2 introduces dual receivers, splitters, tide shifts, and calcifying tide barriers.
  - **Zone II — Prismatic Lagoon (VII–XII)**: Coral + Aqua → Orchid additive fusion, nautilus portals, and switch/gate puzzles.
  - **Zone III — Twilight Abyss (XIII–XX)**: Beam attenuation, hex Solar Relays, Abyssal Spores, One-Way Shell Valves, Toolkit placement/reclaim, and the multi-barrier **Leviathan Prism** finale.
- **Blight Tide Defense**: Endless wave-defense mode — earn and deploy optics to purify encroaching spores before the tide surges.
- **Reef Architect**: Built-in custom chamber editor with live test-play, local saves, and JSON share codes.

### Controls
| Input | Action |
|---|---|
| `Click` / `Tap` | Rotate piece +45° CW (or deploy armed Toolkit piece) |
| `Right-click` / `Shift+Click` | Rotate piece -45° CCW |
| `Mouse Wheel` | Tilt hovered/selected mirror ±45° |
| `Tab` / `Arrow Keys` / `1–9` | Switch between reflector nodes |
| `Q` / `E` / `Space` | Tilt selected node CCW / CW |
| `Drag` | Move pearl-socket or Toolkit pieces (touch drag lifts above finger) |
| `Delete` / `Backspace` | Reclaim selected Toolkit piece |
| `Z` / `Y` | Undo / Redo |
| `H` | Smart Hint (supports Toolkit placements) |
| `R` | Restart chamber immediately |
| `M` | Toggle Mute |
| `P` / `Esc` | Pause / Resume / Close dialog |

## Organized Project Structure
```
G1390 - Coral Catoptric/
├── index.html          # App shell, Main Menu, HUD & modals
├── README.md           # Setup steps, instructions & 20-phase log
├── .gitignore          # Python cache & OS clutter ignores
├── css/
│   └── styles.css      # Ocean-blue/turquoise/coral/gold glassmorphism & responsive layout
├── images/
│   ├── crest.svg       # Title screen coral prism crest
│   └── favicon.svg     # Browser tab icon
├── sounds/
│   ├── cues.json       # Complete manifest of all 15 audio cues + music loop
│   └── README.md       # Audio architecture documentation
├── levels/
│   ├── manifest.json   # Verified JSON index of all 20 chambers & 3 depth zones
│   └── README.md       # Level structure & verification guide
├── js/
│   ├── config.js       # Directions, color palette, depth zones & reflection math
│   ├── state.js        # State store, inventory, scoring, rank & v2 localStorage saves
│   ├── optics.js       # 8-direction raytracer v2 (barriers, relays, spores, valves)
│   ├── tide.js         # Ebb/Flood tide cycles & calcifying barrier lifecycle
│   ├── levels.js       # TITLE_DEMO + 20 mathematically verified solvable chambers
│   ├── endless.js      # Blight Tide endless defense controller
│   ├── editor.js       # Reef Architect custom level builder & JSON share codes
│   ├── achievements.js # 10 unlockable badges & mastery tracker
│   ├── audio.js        # Web Audio music loop, chimes, tide/barrier/sun SFX & volumes
│   ├── renderer.js     # Detailed coral reef art, parabolic mirrors, VFX & layout cache
│   ├── input.js        # Mouse, wheel, drag, touch lift & full keyboard controller
│   ├── ui.js           # Main menu, HUD pills, 3-zone map, settings & game state modals
│   └── game.js         # Main loop, animation, charging, fail/win flows & hints
└── tests/
    └── run_tests.py    # Automated integrity, math, optics v2, audio & 20-level verifier
```

## Features Summary
- **Visuals**: Ocean blue, turquoise, cyan, emerald green, glowing pink, and golden sunlight palette; glowing branching corals, sunlit rocks, swaying kelp & seagrass, distant sunken mirrors & solar receivers, drifting jellyfish, rising bubbles, golden sun-flecks, basin caustics, and smooth tide surge waves.
- **Tide & Barriers**: Live **Flood (`→`) / Ebb (`←`)** cycles reversing water currents, nudging mirrors on dynamic chambers, and cycling **Calcifying Tide Barriers** (`open` → amber `warning` countdown → hardened `active` blocker).
- **Game States & HUD**: Complete Win, Lose (`Chamber Dimmed`), Pause, Resume, and instant Restart (`R`); HUD shows Level, Timer/Countdown, Progress %, Sunlight Direction, Tide Direction, Mirror Angle (`Node X/Y • 135°`), and live Barrier Status.
- **Audio**: Generative zone-aware underwater bell-harp music + ocean pad, SFX for mirror tilt, move, sunlight focus, tide warning/shift, barrier calcification, pearls, relays, spores, achievements, and win — with Mute and independent Volume sliders.
- **Accessibility & Persistence**: High-contrast beams, flow pulse toggle, grid coordinates, reduced motion, angle guides, fullscreen toggle, and automatic `localStorage` save progress.

## Completed 20 Phases
1. Project Setup — Organized folders (`images/`, `sounds/`, `levels/`, `css/`, `js/`, `tests/`)
2. Game Design — Ocean blue, turquoise, cyan, green, pink & golden underwater theme
3. Main Menu — Title, Play, Continue, Blight Tide, Level Selection, How to Play, Settings, Architect, Badges & Exit
4. Game Background — Rocks, glowing corals, sea plants, sunken mirrors, solar receivers, waves, jellyfish & particles
5. Player Controls — Mouse click/right-click/wheel, drag, `Tab`/Arrows/`1–9` node switching & angle readout
6. Main Game Mechanic — Sculpted dual-face parabolic reflector mirrors & two-node Chamber I
7. Sunlight System — Moving pulsing sunbeams, directional photon crests, corona lock & `ACTIVE` badge
8. Tide System — Ebb/Flood cycles, reversing currents, HUD pill & mirror shifts
9. Level 1 — Single-screen two-node teaching chamber with zero calcifying barriers
10. Level 1 Improvements — Live timer, progress bar, instruction strip, chimes & completion screen
11. Level 2 — Harder single-screen chamber with 3 nodes, 2 receivers & calcifying barriers
12. Tide Barriers — `open` → `warning` → `active` calcification, warnings, audio cues & path blocking
13. Advanced Challenges — Chambers XIX (*Tidal Gauntlet*) & XX (*Leviathan Prism*), 20 total verified chambers
14. Game HUD — Level, timer, tide, direction, mirror angles, sunlight direction, receiver progress & barrier status
15. Sound Effects — Underwater music loop, mirror/sun/tide/barrier/win SFX, mute & volume sliders
16. Visual Effects — Glowing mirror auras, orbiting receiver sparkles, basin caustics & tide surge wave
17. Game States — Win, Lose (`modal-failed`), Pause (`P`/`Esc`), Resume & instant Restart (`R`)
18. Controls & Settings — Full shortcut guide, fullscreen toggle, readable contrast & resize support
19. Testing — Fail-state guards, expanded `tests/run_tests.py` covering optics, audio cues, offline compat & all 20 levels
20. Final Game — Integrated, organized, documented offline-ready release
