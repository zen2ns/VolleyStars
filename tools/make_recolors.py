# Generates recolor skins for the Stars (assets/creatures/recolors/<star>_<style>.png).
# Outlines (very dark pixels) and bright whites/eye shines are kept; everything else is
# re-painted with a themed palette ("gradient map") based on how light each pixel is,
# so the shading of the original drawing carries over.
#   python3 tools/make_recolors.py
import colorsys, json, math, os
from PIL import Image

ROOT = os.path.join(os.path.dirname(__file__), "..")
SRC = os.path.join(ROOT, "assets/creatures")
OUT = os.path.join(SRC, "recolors")

def hexrgb(h):
    h = h.lstrip("#")
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))

# dark -> light colour stops
STYLES = {
    "gilded":   ("Gilded",   ["#2a1600", "#7a4a00", "#d09000", "#ffd84a", "#fff6c8"]),
    "phantom":  ("Phantom",  ["#14123a", "#3e3c86", "#8c8ce0", "#d8d8ff", "#ffffff"]),
    "inferno":  ("Inferno",  ["#2a0000", "#8a1000", "#e04000", "#ffa020", "#fff080"]),
    "toxic":    ("Toxic",    ["#0a2400", "#256000", "#5cc800", "#bfff40", "#f2ffc8"]),
    "galaxy":   ("Galaxy",   ["#10002e", "#46087a", "#a82cc0", "#ff6cbc", "#9cf0ff"]),
    "glacier":  ("Glacier",  ["#0a1e40", "#1f5c9e", "#5cb0e2", "#b4e8ff", "#ffffff"]),
    "midnight": ("Midnight", ["#04040c", "#12122c", "#28285c", "#4c4ca8", "#9a9aff"]),
    "sunset":   ("Sunset",   ["#260a30", "#86204e", "#f25a3e", "#ffb040", "#fff0a0"]),
    "royal":    ("Royal",    ["#16002c", "#46107e", "#8a40c4", "#e0b030", "#fff0a0"]),
    "candy":    ("Candy",    ["#561040", "#be3080", "#ff80c0", "#ffd0e8", "#ffffff"]),
    "mint":     ("Mint",     ["#00281e", "#00684e", "#2cc79a", "#a6f5d8", "#f0fff9"]),
    "prism":    ("Prism",    None),  # rainbow across the body
}

# Which three skins each Star gets (hand-drawn recolors already in creatures.js count as one).
# "light": also repaint white areas (for Stars that are mostly white).
ASSIGN = {
    "volcobra":    ["glacier", "gilded"],
    "bramblehorn": ["inferno", "phantom", "gilded"],
    "aquivern":    ["sunset", "midnight"],
    "cryolith":    ["inferno", "toxic"],
    "thundroak":   ["glacier", "prism"],
    "desacti":     ["sunset", "phantom"],
    "bramblet":    ["glacier", "royal"],
    "arbur":       ["inferno", "midnight"],
    "zigazolt":    ["glacier", "toxic"],
    "carabix":     ["gilded", "galaxy", "inferno"],
    "ripplet":     ["candy", "midnight", "prism"],
    "drylion":     ["gilded", "glacier", "midnight"],
    "felimelon":   ["sunset", "glacier", "phantom"],
    "aquero":      ["inferno", "gilded"],
    "rokanock":    ["glacier", "toxic"],
    "frostone":    ["gilded", "toxic"],
    "timbolt":     ["glacier", "galaxy"],
    "embake":      ["glacier", "toxic", "gilded"],
    "obsision":    ["toxic", "inferno", "phantom"],
    "moofle":      ["candy", "mint"],
    "toxipine":    ["inferno", "glacier", "gilded"],
    "snumpkin":    ["phantom", "toxic", "midnight"],
    "frillet":     ["candy", "gilded"],
    "malull":      ["inferno", "toxic"],
    "stook":       ["royal", "inferno"],
    "lochlo":      ["inferno", "galaxy"],
    "zaplet":      ["glacier", "prism"],
    "rexlet":      ["glacier", "inferno"],
    "skippet":     ["inferno", "glacier", "prism"],
    "punchimp":    ["glacier", "inferno", "gilded"],
    "flarrow":     ["glacier", "gilded", "midnight"],
    "amethrax":    ["inferno", "glacier", "gilded"],
}
LIGHT = {"ripplet", "moofle", "arbur"}
# fun one-off names for some combos (otherwise the style name is used)
NAMES = {
    ("carabix", "gilded"): "Golden Scarab", ("ripplet", "midnight"): "Nightmare", ("ripplet", "prism"): "Rainbow",
    ("moofle", "candy"): "Strawberry", ("moofle", "mint"): "Mint Choc", ("snumpkin", "phantom"): "Ghost Gourd",
    ("thundroak", "prism"): "Storm Prism", ("volcobra", "glacier"): "Frostbite", ("arbur", "inferno"): "Meltdown",
    ("cryolith", "inferno"): "Magma Core", ("malull", "inferno"): "Hot Rock", ("embake", "glacier"): "Cold Snap",
    ("stook", "inferno"): "Little Devil", ("skippet", "inferno"): "Hot Foot", ("skippet", "glacier"): "Ice Skater", ("skippet", "prism"): "Rainbow Kick", ("punchimp", "glacier"): "Snow Monkey", ("punchimp", "inferno"): "Fire Fist", ("punchimp", "gilded"): "Golden Ape", ("flarrow", "glacier"): "Frostfeather", ("flarrow", "gilded"): "Sunbird", ("flarrow", "midnight"): "Night Flare", ("amethrax", "inferno"): "Magma Rock", ("amethrax", "glacier"): "Ice Geode", ("amethrax", "gilded"): "Gold Vein", ("obsision", "phantom"): "Specter", ("lochlo", "galaxy"): "Starry Loch",
}

def lerp_palette(stops, t):
    t = min(1.0, max(0.0, t)) * (len(stops) - 1)
    i = min(int(t), len(stops) - 2)
    f = t - i
    a, b = hexrgb(stops[i]), hexrgb(stops[i + 1])
    return tuple(int(round(a[k] + (b[k] - a[k]) * f)) for k in range(3))

def recolor(img, style, light=False):
    im = img.convert("RGBA")
    px = im.load()
    W, H = im.size
    cells = []
    for y in range(H):
        for x in range(W):
            r, g, b, a = px[x, y]
            if a == 0:
                continue
            h, s, v = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
            if v < 0.16:                                  # outline
                continue
            if not light and s < 0.12 and v > 0.86:       # whites / eye shine
                continue
            lum = (0.3 * r + 0.59 * g + 0.11 * b) / 255
            cells.append((x, y, h, s, v, lum))
    if not cells:
        return im
    lums = sorted(c[5] for c in cells)
    lo, hi = lums[int(len(lums) * 0.02)], lums[int(len(lums) * 0.98) - 1]
    span = max(0.08, hi - lo)
    stops = STYLES[style][1]
    # the most common body colour lands in the middle of the palette (each theme's signature colour);
    # darker shading goes toward the dark end, highlights toward the light end
    med = lums[len(lums) // 2]
    half = max(0.12, (hi - lo) * 0.6)
    xs = [c[0] for c in cells]
    x0, x1 = min(xs), max(xs) + 1
    for x, y, h, s, v, lum in cells:
        t = min(1, max(0, 0.55 + (lum - med) / (2 * half)))
        a = px[x, y][3]
        if style == "prism":
            hue = ((x - x0) / (x1 - x0) * 0.85 + y / H * 0.15) % 1.0
            rr, gg, bb = colorsys.hsv_to_rgb(hue, 0.85, min(1.0, 0.45 + 0.6 * min(1, max(0, t))))
            px[x, y] = (int(rr * 255), int(gg * 255), int(bb * 255), a)
        else:
            px[x, y] = lerp_palette(stops, t) + (a,)
    return im

if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    made = {}
    for star, styles in ASSIGN.items():
        base = Image.open(os.path.join(SRC, f"{star}.png" if star != "moofle" else "moofle_female.png"))
        for st in styles:
            recolor(base, st, star in LIGHT).save(os.path.join(OUT, f"{star}_{st}.png"))
            made.setdefault(star, []).append({"id": st, "name": NAMES.get((star, st), STYLES[st][0]),
                                              "img": f"assets/creatures/recolors/{star}_{st}.png"})
    with open(os.path.join(os.path.dirname(__file__), "recolors.json"), "w") as f:
        json.dump(made, f, indent=1)
    print(sum(len(v) for v in made.values()), "recolors made")
