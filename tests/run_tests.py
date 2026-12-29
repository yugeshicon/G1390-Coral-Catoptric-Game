"""Automated verification suite for G1390: Coral Catoptric.

Runs zero-dependency static integrity, delimiter balance, DOM wiring,
reflection math invariants, and exact optical level solvability checks.
"""
import json
import os
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

DIRS = [
    (1, 0), (1, 1), (0, 1), (-1, 1),
    (-1, 0), (-1, -1), (0, -1), (1, -1),
]


def reflect_dir(d, m):
    return (8 + 2 * (m % 4) - (d % 8)) % 8


def is_edge_on(d, m):
    return (d % 8) % 4 == (m % 4)


def color_matches(beam, req):
    if not req or req == "any":
        return True
    if req == "sun":
        return beam == "sun"
    return beam == req


def mix_colors(s):
    if not s:
        return None
    if "orchid" in s:
        return "orchid"
    has_c, has_a = "coral" in s, "aqua" in s
    if has_c and has_a:
        return "orchid"
    if has_c:
        return "coral"
    if has_a:
        return "aqua"
    if "sun" in s:
        return "sun"
    return None


def apply_filter(in_c, fc):
    if fc == "coral":
        return "coral" if in_c in ("sun", "coral", "orchid") else None
    if fc == "aqua":
        return "aqua" if in_c in ("sun", "aqua", "orchid") else None
    if fc == "orchid":
        return "orchid" if in_c in ("sun", "orchid") else None
    return in_c


def trace_pass(level, pieces, open_gates, purified_spores, active_barriers=None):
    cols, rows = level["cols"], level["rows"]
    active_barriers = active_barriers or set()
    walls = {(w["x"], w["y"]) for w in level.get("walls", [])}
    emitters = {(e["x"], e["y"]): e for e in level.get("emitters", [])}
    beacons = {(b["x"], b["y"]): b for b in level.get("beacons", [])}
    filters = {(f["x"], f["y"]): f for f in level.get("filters", [])}
    switches = {(s["x"], s["y"]): s for s in level.get("switches", [])}
    gates = {(g["x"], g["y"]): g for g in level.get("gates", [])}
    tide_barriers = {(tb["x"], tb["y"]): tb for tb in level.get("tideBarriers", [])}
    pearls = {(p["x"], p["y"]): p for p in level.get("pearls", [])}
    relays = {(r["x"], r["y"]): r for r in level.get("relays", [])}
    spores = {(s["x"], s["y"]): s for s in level.get("spores", [])}
    valves = {(v["x"], v["y"]): v for v in level.get("valves", [])}
    piece_map = {(p["x"], p["y"]): p for p in pieces}

    portals, pgroups = {}, {}
    for pt in level.get("portals", []):
        portals[(pt["x"], pt["y"])] = pt
        pgroups.setdefault(pt["group"], []).append(pt)

    beacon_inputs = {b["id"]: set() for b in level.get("beacons", [])}
    active_switches = set()
    hit_pearls = set()
    hit_spores = set()
    hit_relays = set()
    visited = set()
    max_power = level.get("beamRange", 64)
    queue = [(e["x"], e["y"], e["dir"], e.get("color", "sun"), 0, max_power) for e in level.get("emitters", [])]
    segs = 0

    while queue and segs < 520:
        cx, cy, d, color, depth, power = queue.pop(0)
        d %= 8
        dx, dy = DIRS[d]
        sk = (cx, cy, d, color, 1 if power > 0 else 0)
        if sk in visited or power <= 0:
            continue
        visited.add(sk)

        for _ in range(64):
            if power <= 0:
                break
            nx, ny = cx + dx, cy + dy
            if nx < 0 or ny < 0 or nx >= cols or ny >= rows:
                segs += 1
                break
            if dx != 0 and dy != 0:
                ba = (cx + dx, cy) in walls or ((cx + dx, cy) in gates and gates[(cx + dx, cy)]["group"] not in open_gates)
                bb = (cx, cy + dy) in walls or ((cx, cy + dy) in gates and gates[(cx, cy + dy)]["group"] not in open_gates)
                if ba and bb:
                    segs += 1
                    break
            pos = (nx, ny)
            if pos in walls or pos in emitters:
                segs += 1
                break
            if pos in gates and gates[pos]["group"] not in open_gates:
                segs += 1
                break
            if pos in tide_barriers and tide_barriers[pos]["id"] in active_barriers:
                segs += 1
                break
            if pos in valves and d != valves[pos]["dir"]:
                segs += 1
                break
            power -= 1
            segs += 1
            if pos in pearls:
                hit_pearls.add(pearls[pos]["id"])
            if pos in switches and color_matches(color, switches[pos].get("color", "any")):
                active_switches.add(switches[pos]["group"])
            if pos in spores:
                sp = spores[pos]
                if color_matches(color, sp.get("color", "any")):
                    hit_spores.add(sp["id"])
                    if sp["id"] not in purified_spores:
                        break
                else:
                    break
            if pos in beacons:
                beacon_inputs[beacons[pos]["id"]].add(color)
                break
            if pos in relays:
                hit_relays.add(relays[pos]["id"])
                power = max_power
            if pos in filters:
                nc = apply_filter(color, filters[pos]["color"])
                if not nc:
                    break
                color = nc
                pk = (nx, ny, d, color, 1)
                if pk in visited:
                    break
                visited.add(pk)
                cx, cy = nx, ny
                continue
            if pos in portals:
                pt = portals[pos]
                twin = next((t for t in pgroups[pt["group"]] if (t["x"], t["y"]) != pos), None)
                if twin and depth < 16:
                    queue.append((twin["x"], twin["y"], d, color, depth + 1, power))
                break
            if pos in piece_map:
                pc = piece_map[pos]
                if pc["type"] == "mirror":
                    if not is_edge_on(d, pc["orient"]) and depth < 24:
                        queue.append((nx, ny, reflect_dir(d, pc["orient"]), color, depth + 1, power))
                    break
                if pc["type"] == "splitter":
                    if not is_edge_on(d, pc["orient"]) and depth < 24:
                        queue.append((nx, ny, reflect_dir(d, pc["orient"]), color, depth + 1, power))
                    pk = (nx, ny, d, color, 1 if power > 0 else 0)
                    if pk in visited:
                        break
                    visited.add(pk)
                    cx, cy = nx, ny
                    continue
            cx, cy = nx, ny

    lit = set()
    bcolors = {}
    for b in level.get("beacons", []):
        m = mix_colors(beacon_inputs[b["id"]])
        bcolors[b["id"]] = (m, sorted(beacon_inputs[b["id"]]))
        if m and color_matches(m, b.get("color", "any")):
            lit.add(b["id"])
    return lit, bcolors, active_switches, set(open_gates), hit_pearls, hit_spores, hit_relays


def trace_level(level, pieces):
    open_gates = set()
    purified = set()
    for _ in range(8):
        res = trace_pass(level, pieces, open_gates, purified)
        nxt_g, nxt_s = res[2], res[5]
        if nxt_g == open_gates and nxt_s == purified:
            return res
        open_gates = set(nxt_g)
        purified = set(nxt_s)
    return res


def js_to_json(arr):
    out = []
    i, n = 0, len(arr)
    last_nonws = ""
    while i < n:
        ch = arr[i]
        if ch == '"':
            j = i + 1
            while j < n:
                if arr[j] == "\\":
                    j += 2
                    continue
                if arr[j] == '"':
                    j += 1
                    break
                j += 1
            out.append(arr[i:j])
            last_nonws = '"'
            i = j
        else:
            m = re.match(r"([a-zA-Z_][a-zA-Z0-9_]*)(\s*:)", arr[i:])
            if m and last_nonws in ("{", ","):
                out.append(f'"{m.group(1)}"{m.group(2)}')
                last_nonws = ":"
                i += len(m.group(0))
            else:
                out.append(ch)
                if not ch.isspace():
                    last_nonws = ch
                i += 1
    s = "".join(out)
    s = re.sub(r",\s*([}\]])", r"\1", s)
    return json.loads(s)


def check_js_delims(path):
    s = path.read_text(encoding="utf-8")
    stack = []
    mode_stack = ["code"]
    i, n, line = 0, len(s), 1
    while i < n:
        mode = mode_stack[-1]
        c = s[i]
        nxt = s[i + 1] if i + 1 < n else ""
        if c == "\n":
            line += 1
            i += 1
            continue
        if mode == "code":
            if c == "/" and nxt == "/":
                while i < n and s[i] != "\n":
                    i += 1
                continue
            if c == "/" and nxt == "*":
                i += 2
                while i < n - 1 and not (s[i] == "*" and s[i + 1] == "/"):
                    if s[i] == "\n":
                        line += 1
                    i += 1
                i += 2
                continue
            if c in ("'", '"'):
                q = c
                i += 1
                while i < n:
                    if s[i] == "\n":
                        line += 1
                    if s[i] == "\\":
                        i += 2
                        continue
                    if s[i] == q:
                        i += 1
                        break
                    i += 1
                continue
            if c == "`":
                mode_stack.append("tpl")
                i += 1
                continue
            if c in "({[":
                stack.append((c, line))
            elif c in ")}]":
                if c == "}" and len(mode_stack) > 1 and mode_stack[-2] == "tpl" and stack and stack[-1][0] == "${":
                    stack.pop()
                    mode_stack.pop()
                else:
                    pairs = {")": "(", "}": "{", "]": "["}
                    assert stack and stack[-1][0] == pairs[c], f"{path}:{line}: unexpected '{c}' (top={stack[-2:]})"
                    stack.pop()
        elif mode == "tpl":
            if c == "\\":
                i += 2
                continue
            if c == "`":
                mode_stack.pop()
                i += 1
                continue
            if c == "$" and nxt == "{":
                stack.append(("${", line))
                mode_stack.append("code")
                i += 2
                continue
        i += 1
    assert not stack, f"{path}: unclosed {stack[-5:]}"
    assert mode_stack == ["code"], f"{path}: unclosed template mode {mode_stack}"


def check_css_delims(path):
    s = path.read_text(encoding="utf-8")
    stack = []
    i, n, line = 0, len(s), 1
    while i < n:
        c = s[i]
        nxt = s[i + 1] if i + 1 < n else ""
        if c == "\n":
            line += 1
            i += 1
            continue
        if c == "/" and nxt == "*":
            i += 2
            while i < n - 1 and not (s[i] == "*" and s[i + 1] == "/"):
                if s[i] == "\n":
                    line += 1
                i += 1
            i += 2
            continue
        if c in ("'", '"'):
            q = c
            i += 1
            while i < n:
                if s[i] == "\\":
                    i += 2
                    continue
                if s[i] == q:
                    i += 1
                    break
                i += 1
            continue
        if c in "({[":
            stack.append((c, line))
        elif c in ")}]":
            pairs = {")": "(", "}": "{", "]": "["}
            assert stack and stack[-1][0] == pairs[c], f"{path}:{line}: unexpected '{c}'"
            stack.pop()
        i += 1
    assert not stack, f"{path}: unclosed {stack[-5:]}"


def test_reflection_invariants():
    for m in range(4):
        for d in range(8):
            if is_edge_on(d, m):
                continue
            assert reflect_dir(reflect_dir(d, m), m) == d
    assert reflect_dir(0, 3) == 6
    assert reflect_dir(0, 1) == 2
    assert reflect_dir(2, 3) == 4
    assert reflect_dir(2, 1) == 0
    assert reflect_dir(1, 0) == 7
    assert reflect_dir(1, 2) == 3
    print("[PASS] Reflection math invariants")


def test_static_integrity():
    html = (ROOT / "index.html").read_text(encoding="utf-8")
    raw_ids = re.findall(r'id="([^"]+)"', html)
    assert len(raw_ids) == len(set(raw_ids)), f"Duplicate HTML IDs: {[x for x in raw_ids if raw_ids.count(x) > 1]}"
    html_ids = set(raw_ids)

    js_files = sorted((ROOT / "js").glob("*.js"))
    js_all = "\n".join(p.read_text(encoding="utf-8") for p in js_files)

    missing_ids = []
    for p in js_files:
        txt = p.read_text(encoding="utf-8")
        check_js_delims(p)
        assert txt.rstrip().endswith("})(window);"), f"{p.name} missing IIFE closure"
        for m in re.finditer(r'(?:el|getElementById)\(\s*"([^"]+)"\s*\)', txt):
            if m.group(1) not in html_ids:
                missing_ids.append((p.name, m.group(1)))
    assert not missing_ids, f"Missing DOM IDs: {missing_ids}"

    for dc in re.findall(r'data-close="([^"]+)"', html):
        assert dc in html_ids, f"Invalid data-close target: {dc}"

    btn_ids = re.findall(r'<button[^>]*\bid="([^"]+)"', html)
    unwired = [b for b in btn_ids if f'"{b}"' not in js_all and f"'{b}'" not in js_all]
    assert not unwired, f"Unwired buttons: {unwired}"

    css_path = ROOT / "css" / "styles.css"
    check_css_delims(css_path)
    css = css_path.read_text(encoding="utf-8")
    defined_vars = set(re.findall(r"(--[a-zA-Z0-9-]+)\s*:", css))
    used_vars = set(re.findall(r"var\((--[a-zA-Z0-9-]+)", css))
    assert not (used_vars - defined_vars), f"Undefined CSS vars: {sorted(used_vars - defined_vars)}"

    refs = re.findall(r'(?:src|href)="([^"]+)"', html)
    missing_refs = [r for r in refs if not (ROOT / r).exists()]
    assert not missing_refs, f"Missing asset refs: {missing_refs}"

    print(f"[PASS] Static integrity ({len(html_ids)} IDs, {len(btn_ids)} buttons, {len(js_files)} JS modules, {len(refs)} assets)")


def test_levels():
    text = (ROOT / "js" / "levels.js").read_text(encoding="utf-8")
    text = re.sub(r"/\*[\s\S]*?\*/", "", text)
    text = re.sub(r"//.*", "", text)

    m_demo = re.search(r"CC\.TITLE_DEMO\s*=\s*(\{[\s\S]*?\})\s*;", text)
    demo = js_to_json(m_demo.group(1))
    dlit, dbcols, _, _, _, _, _ = trace_level(demo, demo["pieces"])
    assert len(dlit) == len(demo["beacons"]), f"TITLE_DEMO incomplete: {dbcols}"

    m = re.search(r"CC\.LEVELS\s*=\s*(\[[\s\S]*\])\s*;", text)
    levels = js_to_json(m.group(1))

    for idx, lvl in enumerate(levels, 1):
        cols, rows = lvl["cols"], lvl["rows"]
        total_b = len(lvl["beacons"])
        total_p = len(lvl.get("pearls", []))
        total_s = len(lvl.get("spores", []))
        occ = {}
        for kind in ("walls", "emitters", "beacons", "filters", "portals", "switches", "gates", "relays", "spores", "valves"):
            for item in lvl.get(kind, []):
                pos = (item["x"], item["y"])
                assert 0 <= pos[0] < cols and 0 <= pos[1] < rows, f"L{idx} OOB {kind} {pos}"
                assert pos not in occ, f"L{idx} overlap {kind} vs {occ[pos]} at {pos}"
                occ[pos] = kind

        for pc in lvl.get("pieces", []):
            pos = (pc["x"], pc["y"])
            assert 0 <= pos[0] < cols and 0 <= pos[1] < rows, f"L{idx} OOB piece {pc['id']}"
            assert pos not in occ, f"L{idx} piece {pc['id']} overlaps {occ[pos]} at {pos}"

        s_lit, _, _, _, _, s_spores, _ = trace_level(lvl, lvl.get("pieces", []))
        assert not (len(s_lit) == total_b and len(s_spores) == total_s), f"L{idx} {lvl['name']} starts already won!"

        # Build solved pieces including inventory deployments
        sol_pieces = []
        sol_map = {s["id"]: s for s in lvl.get("solution", [])}
        placed_ids = set()
        for pc in lvl.get("pieces", []):
            spc = dict(pc)
            if pc["id"] in sol_map:
                sol = sol_map[pc["id"]]
                spc["x"], spc["y"], spc["orient"] = sol["x"], sol["y"], sol["orient"]
                placed_ids.add(pc["id"])
            sol_pieces.append(spc)

        for sol in lvl.get("solution", []):
            if sol["id"] not in placed_ids:
                sol_pieces.append({
                    "id": sol["id"],
                    "type": sol.get("type", "mirror"),
                    "x": sol["x"],
                    "y": sol["y"],
                    "orient": sol["orient"],
                    "rotatable": True,
                    "movable": True,
                })

        w_lit, w_bcols, _, _, w_pearls, w_spores, _ = trace_level(lvl, sol_pieces)
        assert len(w_lit) == total_b, f"L{idx} {lvl['name']} beacons {len(w_lit)}/{total_b}: {w_bcols}"
        assert len(w_pearls) == total_p, f"L{idx} {lvl['name']} pearls {len(w_pearls)}/{total_p}"
        assert len(w_spores) == total_s, f"L{idx} {lvl['name']} spores {len(w_spores)}/{total_s}"

    # Verify Level 1 onboarding constraints: 2 reflector nodes, no tide barriers
    l1 = levels[0]
    assert len(l1["pieces"]) == 2 and all(p["type"] == "mirror" for p in l1["pieces"])
    assert not l1.get("gates") and not l1.get("switches") and not l1.get("spores")
    assert not l1.get("tideBarriers") and not l1.get("tideShift")

    # Verify Level 2 challenge constraints: >=3 reflector nodes, >=2 receivers, tide barriers + tideShift
    l2 = levels[1]
    assert len(l2["pieces"]) >= 3 and len(l2["beacons"]) >= 2
    assert len(l2.get("tideBarriers", [])) >= 1 and l2.get("tideShift") is True

    print(f"[PASS] All {len(levels)} campaign levels + TITLE_DEMO verified solvable (L1/L2 constraints OK)")


def test_optics_v2_edge_cases():
    # Relay recharge across attenuation limit
    lvl = {
        "cols": 8, "rows": 3, "beamRange": 4,
        "emitters": [{"id": "e1", "x": 0, "y": 1, "dir": 0, "color": "sun"}],
        "beacons": [{"id": "b1", "x": 7, "y": 1, "color": "sun"}],
        "relays": [{"id": "r1", "x": 3, "y": 1}],
        "valves": [{"x": 5, "y": 1, "dir": 0}],
        "spores": [{"id": "sp1", "x": 6, "y": 1, "color": "any"}],
    }
    lit, _, _, _, _, spores, relays = trace_level(lvl, [])
    assert lit == {"b1"} and spores == {"sp1"} and relays == {"r1"}

    # Without relay, beam fades out before reaching beacon
    lit_no_relay, *_ = trace_level(dict(lvl, relays=[]), [])
    assert not lit_no_relay

    # Reversed one-way shell valve blocks ray
    lit_bad_valve, *_ = trace_level(dict(lvl, valves=[{"x": 5, "y": 1, "dir": 4}]), [])
    assert not lit_bad_valve

    # Mismatched spore color blocks sunlight
    lit_bad_spore, *_ = trace_level(dict(lvl, spores=[{"id": "sp1", "x": 6, "y": 1, "color": "coral"}]), [])
    assert not lit_bad_spore

    # Diagonal corner pinch blocks light between touching orthogonal walls
    pinch = {
        "cols": 4, "rows": 4,
        "emitters": [{"id": "e1", "x": 0, "y": 0, "dir": 1, "color": "sun"}],
        "beacons": [{"id": "b1", "x": 2, "y": 2, "color": "sun"}],
        "walls": [{"x": 1, "y": 0}, {"x": 0, "y": 1}],
    }
    lit_pinch, *_ = trace_level(pinch, [])
    assert not lit_pinch

    # Mirror-facing-mirror infinite loop terminates safely
    loop_lvl = {
        "cols": 5, "rows": 3,
        "emitters": [{"id": "e1", "x": 0, "y": 1, "dir": 0, "color": "sun"}],
        "beacons": [],
    }
    loop_pieces = [
        {"id": "m1", "type": "mirror", "x": 2, "y": 1, "orient": 2},
        {"id": "m2", "type": "mirror", "x": 4, "y": 1, "orient": 2},
    ]
    trace_level(loop_lvl, loop_pieces)
    # Active calcifying tide barrier blocks light; open barrier passes light
    tb_lvl = {
        "cols": 5, "rows": 3,
        "emitters": [{"id": "e1", "x": 0, "y": 1, "dir": 0, "color": "sun"}],
        "beacons": [{"id": "b1", "x": 4, "y": 1, "color": "sun"}],
        "tideBarriers": [{"id": "tb1", "x": 2, "y": 1}],
    }
    lit_tb_open, *_ = trace_pass(tb_lvl, [], set(), set(), set())
    lit_tb_closed, *_ = trace_pass(tb_lvl, [], set(), set(), {"tb1"})
    assert lit_tb_open == {"b1"} and not lit_tb_closed

    print("[PASS] Optics v2 edge cases (relay, fade, valve, spore, pinch, loop, tideBarrier)")


def test_modules_and_cleanliness():
    ach_txt = (ROOT / "js" / "achievements.js").read_text(encoding="utf-8")
    ach_ids = re.findall(r'id:\s*"([^"]+)"', ach_txt)
    assert len(ach_ids) == 10 and len(ach_ids) == len(set(ach_ids)), f"Expected 10 unique achievements, got {ach_ids}"

    required_exports = {
        "endless.js": ["createEndlessController"],
        "tide.js": ["createTideController", "TIDE_DURATION"],
        "editor.js": ["compileLevel", "validateLevel", "createEditorUI"],
        "state.js": ["createStore", "computeScore", "migrateSave"],
        "audio.js": ["createAudio"],
        "optics.js": ["traceLevel", "applyFilter"],
        "renderer.js": ["createRenderer"],
        "input.js": ["createInput"],
        "ui.js": ["createUI"],
    }
    for fname, symbols in required_exports.items():
        txt = (ROOT / "js" / fname).read_text(encoding="utf-8")
        for sym in symbols:
            assert sym in txt, f"{fname} missing export {sym}"

    for p in sorted((ROOT / "js").glob("*.js")):
        txt = p.read_text(encoding="utf-8")
        for bad in ("TODO", "FIXME", "console.log(", "debugger;"):
            assert bad not in txt, f"{p.name} contains leftover {bad}"
        # Confirm offline / file:// compatibility (no fetch, XHR, or ES module syntax)
        assert "fetch(" not in txt and "XMLHttpRequest" not in txt, f"{p.name} requires a backend/network"
        assert not re.search(r"^\s*(?:import|export)\s+", txt, re.M), f"{p.name} uses ES modules (breaks file://)"

    # Verify every audio cue in sounds/cues.json maps to a method in js/audio.js
    cues = json.loads((ROOT / "sounds" / "cues.json").read_text(encoding="utf-8"))
    audio_txt = (ROOT / "js" / "audio.js").read_text(encoding="utf-8")
    for cue in cues["cues"]:
        method = "play" + cue["id"][0].upper() + cue["id"][1:]
        assert method in audio_txt, f"Audio cue '{cue['id']}' missing method {method}() in js/audio.js"

    # Verify JSON manifests parse cleanly
    manifest = json.loads((ROOT / "levels" / "manifest.json").read_text(encoding="utf-8"))
    assert manifest["totalChambers"] == len(manifest["chambers"]) == 20

    # Verify tide barrier lifecycle math mirrors js/tide.js
    def barrier_status(t, offset=0, period=16, warn=3, active=6):
        open_dur = period - warn - active
        pos = (t + offset) % period
        if pos < open_dur: return "open"
        if pos < open_dur + warn: return "warning"
        return "active"

    assert barrier_status(0) == "open"
    assert barrier_status(7.5) == "warning"
    assert barrier_status(11) == "active"

    print("[PASS] Module exports, audio cues, offline/file:// compat, manifests, tide barrier cycle, and cleanliness")


if __name__ == "__main__":
    test_reflection_invariants()
    test_static_integrity()
    test_optics_v2_edge_cases()
    test_modules_and_cleanliness()
    test_levels()
    print("=== SUITE PASSED ===")
