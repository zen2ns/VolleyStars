# Hand-designed skins for Amethrax (the generic gradient recolors looked flat on him).
# His sprite uses a tiny palette, so every colour is mapped by hand:
# grey rock shell, green-grey skin, purple amethyst crystals; black outline stays.
#   python3 tools/make_amethrax_skins.py
import colorsys, os
from PIL import Image

ROOT = os.path.join(os.path.dirname(__file__), "..")
SRC = os.path.join(ROOT, "assets/creatures/amethrax.png")
OUT = os.path.join(ROOT, "assets/creatures/recolors")

SHELL = [(40, 40, 40), (66, 66, 66), (97, 97, 97), (117, 117, 117)]           # dark -> light
SKIN = [(35, 40, 35), (55, 64, 55), (76, 90, 76)]
GEM = [(123, 31, 162), (156, 39, 176), (171, 71, 188), (186, 104, 200), (206, 147, 216)]

SKINS = {
    # glossy black volcanic glass, blood-red rubies
    "ruby": dict(shell=[(18, 14, 24), (34, 28, 44), (60, 52, 76), (104, 96, 128)],
                 skin=[(48, 10, 22), (78, 18, 34), (110, 30, 46)],
                 gem=[(150, 0, 34), (205, 20, 52), (235, 50, 70), (255, 110, 110), (255, 205, 190)]),
    # pale limestone cave, teal skin, glowing emeralds
    "emerald": dict(shell=[(92, 84, 70), (138, 128, 108), (184, 174, 148), (222, 214, 190)],
                    skin=[(16, 58, 56), (26, 88, 82), (40, 120, 108)],
                    gem=[(0, 130, 70), (10, 185, 95), (50, 225, 120), (130, 250, 170), (220, 255, 225)]),
    # deep-space shell, opal crystals that shimmer through every colour
    "opal": dict(shell=[(14, 16, 48), (28, 32, 86), (52, 60, 140), (96, 108, 200)],
                 skin=[(30, 18, 60), (48, 30, 94), (70, 48, 130)],
                 gem="opal"),
}
NAMES = {"ruby": "Obsidian Ruby", "emerald": "Emerald Grotto", "opal": "Opal Nebula"}

def opal(x, y, shade):
    h = ((x + y * 0.6) / 70.0) % 1.0
    l = 0.42 + 0.12 * shade                       # keep the original light/dark shading
    r, g, b = colorsys.hls_to_rgb(h, l, 0.9)
    return (int(r * 255), int(g * 255), int(b * 255))

def build(style):
    im = Image.open(SRC).convert("RGBA")
    px = im.load()
    pal = SKINS[style]
    for y in range(im.height):
        for x in range(im.width):
            r, g, b, a = px[x, y]
            if not a: continue
            c = (r, g, b)
            if c in SHELL: px[x, y] = pal["shell"][SHELL.index(c)] + (a,)
            elif c in SKIN: px[x, y] = pal["skin"][SKIN.index(c)] + (a,)
            elif c in GEM:
                i = GEM.index(c)
                px[x, y] = (opal(x, y, i) if pal["gem"] == "opal" else pal["gem"][i]) + (a,)
    if style == "opal":                            # a sprinkle of stars across the shell
        import random
        rnd = random.Random(7)
        shell_px = [(x, y) for y in range(im.height) for x in range(im.width)
                    if px[x, y][3] and px[x, y][:3] in [tuple(c) for c in pal["shell"][1:]]]
        for x, y in rnd.sample(shell_px, 9):
            px[x, y] = (rnd.choice([(255, 255, 255), (255, 220, 250), (200, 240, 255)])) + (255,)
    im.save(os.path.join(OUT, f"amethrax_{style}.png"))

for s in SKINS: build(s)
print(", ".join(NAMES.values()))
