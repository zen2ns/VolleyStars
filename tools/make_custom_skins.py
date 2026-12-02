# Hand-designed skins for Stars whose generic gradient recolors looked flat.
# Each sprite's colours are split into parts (body, spikes, helmet...); every part gets
# its own dark->light palette, and each original colour is placed on it by how light it is,
# so the shading of the drawing carries over. Black outlines stay black.
# "shimmer" parts change hue across the sprite (opal / aurora crystals).
#   python3 tools/make_custom_skins.py
import colorsys, os
from PIL import Image

ROOT = os.path.join(os.path.dirname(__file__), "..")
SRC = os.path.join(ROOT, "assets/creatures")
OUT = os.path.join(SRC, "recolors")

def H(*hexes): return [tuple(int(h[i:i + 2], 16) for i in (1, 3, 5)) for h in hexes]

PARTS = {
    "bramblehorn": {
        "hide":   [(3, 20, 11), (5, 29, 17), (8, 42, 25), (10, 43, 27), (12, 61, 37)],
        "plates": [(15, 62, 40), (25, 70, 49), (30, 73, 53), (22, 89, 58), (36, 101, 71), (43, 105, 76), (32, 128, 83), (52, 145, 102)],
        "glow":   [(0, 124, 66), (0, 178, 95), (46, 184, 120), (0, 255, 136)],
        "leaf":   [(44, 97, 41), (64, 140, 59), (135, 165, 134), (194, 237, 192)],
        "claw":   [(112, 112, 112), (161, 161, 161)],
        "helmet": [(29, 16, 4), (42, 24, 6), (61, 35, 9)],
    },
    "cryolith": {
        "rock": [(34, 34, 34), (49, 49, 49), (70, 70, 70), (126, 126, 126), (180, 180, 180)],
        "ice":  [(75, 105, 114), (107, 151, 163), (153, 217, 234)],
        "eye":  [(54, 76, 170), (77, 109, 243)],
    },
}

SKINS = {
    "bramblehorn": {
        # black basalt hide, cracks of magma, burning thorns
        "volcanic": ("Volcanic Titan", dict(
            hide=H("#0c0a0c", "#1e1a1e"), plates=H("#2a1410", "#6a1c0c", "#c83a10", "#ff7a1a"),
            glow=H("#ff8a00", "#ffd040", "#fff4b0"), leaf=H("#7a1808", "#e0480c", "#ffa040", "#ffe8a0"),
            claw=H("#3a3438", "#6a6268"), helmet=H("#141014", "#2c2428", "#4a3e44"))),
        # midnight-blue hide, glacier-ice thorns, frosted belly
        "frost": ("Frost Colossus", dict(
            hide=H("#060c24", "#0e1a44"), plates=H("#14285a", "#1e4a8a", "#3c86c8", "#7cc8f0"),
            glow=H("#40d0ff", "#a0f0ff", "#ffffff"), leaf=H("#2a6aa8", "#5cb4e8", "#bfe8ff", "#f4fcff"),
            claw=H("#8aa0b8", "#d8e6f2"), helmet=H("#2a3446", "#4c5c74", "#7a8ca6"))),
        # royal purple hide, gold thorns and crown-helmet, magenta gems
        "emperor": ("Thorn Emperor", dict(
            hide=H("#14061e", "#2a0c3e"), plates=H("#34104e", "#5a1c80", "#8a34b8", "#c070e8"),
            glow=H("#ff2aa0", "#ff80d0", "#ffe0f4"), leaf=H("#8a5a00", "#d8a010", "#ffd84a", "#fff6c0"),
            claw=H("#b08a20", "#f0d060"), helmet=H("#6a4600", "#a87400", "#e0b020"))),
    },
    "cryolith": {
        # dark basalt shell with molten crystals and a white-hot eye
        "molten": ("Molten Heart", dict(
            rock=H("#141012", "#221c1e", "#342a2c", "#5a4a48", "#8a7470"),
            ice=H("#b02a00", "#ff6a10", "#ffc040"), eye=H("#ffd040", "#fff8d0"))),
        # snow-white stone with shimmering aurora crystals
        "aurora": ("Aurora", dict(
            rock=H("#3a4660", "#5c6a88", "#8a98b8", "#c4d0e6", "#f2f6ff"),
            ice="shimmer", eye=H("#8a2ad0", "#d070ff"))),
    },
}

def lum(c): return colorsys.rgb_to_hls(*[v / 255 for v in c])[1]

def ramp(stops, t):
    t = min(1, max(0, t)) * (len(stops) - 1)
    i = min(int(t), len(stops) - 2); f = t - i
    return tuple(round(stops[i][k] + (stops[i + 1][k] - stops[i][k]) * f) for k in range(3))

def shimmer(x, y, t):  # aurora / opal: hue drifts green -> teal -> violet across the sprite
    h = (0.36 + ((x * 0.8 + y) / 90.0) % 0.45) % 1.0
    r, g, b = colorsys.hls_to_rgb(h, 0.45 + 0.3 * t, 0.85)
    return (int(r * 255), int(g * 255), int(b * 255))

def build(star, sid, pal):
    im = Image.open(os.path.join(SRC, f"{star}.png")).convert("RGBA")
    px = im.load()
    lookup = {}
    for part, cols in PARTS[star].items():
        ls = sorted(lum(c) for c in cols); lo, hi = ls[0], ls[-1]
        for c in cols: lookup[c] = (part, 0.5 if hi == lo else (lum(c) - lo) / (hi - lo))
    for y in range(im.height):
        for x in range(im.width):
            r, g, b, a = px[x, y]
            hit = a and lookup.get((r, g, b))
            if not hit: continue
            part, t = hit
            p = pal[part]
            px[x, y] = (shimmer(x, y, t) if p == "shimmer" else ramp(p, t)) + (a,)
    im.save(os.path.join(OUT, f"{star}_{sid}.png"))

if __name__ == "__main__":
    for star, skins in SKINS.items():
        for sid, (name, pal) in skins.items():
            build(star, sid, pal); print(star, sid, name)
