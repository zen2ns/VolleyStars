"""Pixel-art backgrounds for story scenes (assets/backgrounds/<name>.png, 320x180).
Run: python3 tools/make_backgrounds.py [name ...]
The dialogue box covers roughly the bottom quarter, so the interesting bits sit higher up."""
import math, random, sys
from PIL import Image, ImageDraw

W, H = 320, 180
BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]


def hexc(h):
    h = h.lstrip("#")
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def mix(a, b, t):
    return tuple(round(a[i] + (b[i] - a[i]) * t) for i in range(3))


class Canvas:
    def __init__(self, seed=1):
        self.img = Image.new("RGB", (W, H))
        self.px = self.img.load()
        self.d = ImageDraw.Draw(self.img)
        self.r = random.Random(seed)

    # ---------- basics ----------
    def put(self, x, y, c):
        if 0 <= x < W and 0 <= y < H:
            self.px[x, y] = c

    def rect(self, x0, y0, x1, y1, c):
        self.d.rectangle([x0, y0, x1, y1], fill=c)

    def poly(self, pts, c):
        self.d.polygon(pts, fill=c)

    def ell(self, x0, y0, x1, y1, c):
        self.d.ellipse([x0, y0, x1, y1], fill=c)

    def line(self, pts, c, w=1):
        self.d.line(pts, fill=c, width=w)

    # ---------- skies: colour bands with an ordered dither between them ----------
    def bands(self, y0, y1, colors):
        cols = [hexc(c) for c in colors]
        n = len(cols) - 1
        for y in range(y0, y1):
            t = (y - y0) / max(1, (y1 - y0 - 1)) * n
            i = min(int(t), n - 1)
            f = t - i
            for x in range(W):
                self.px[x, y] = cols[i + 1] if f * 16 > BAYER[y % 4][x % 4] + 0.5 else cols[i]

    # ---------- weather ----------
    def cloud(self, cx, cy, w, light="#ffffff", shade="#d8e6f5"):
        L, S = hexc(light), hexc(shade)
        h = max(6, w // 4)
        puffs = []
        x = cx - w // 2
        while x < cx + w // 2:
            r = self.r.randint(h // 2 + 1, h)
            puffs.append((x, cy - r // 2, r))
            x += max(3, r)
        for x, y, r in puffs:
            self.ell(x - r, y - r, x + r, y + r, S)
        for x, y, r in puffs:
            self.ell(x - r + 1, y - r, x + r - 1, y + r - 2, L)
        self.rect(cx - w // 2 - 2, cy, cx + w // 2 + 2, cy + h // 2, S)
        self.rect(cx - w // 2, cy, cx + w // 2, cy + 1, L)

    def sun(self, cx, cy, r, core="#fff6c8", mid="#ffe27a", rim="#ffc94a"):
        self.ell(cx - r - 3, cy - r - 3, cx + r + 3, cy + r + 3, hexc(rim))
        self.ell(cx - r, cy - r, cx + r, cy + r, hexc(mid))
        self.ell(cx - r + 3, cy - r + 3, cx + r - 3, cy + r - 3, hexc(core))

    # ---------- land ----------
    def hills(self, base, amp, color, edge=None, freq=(0.02, 0.05), phase=0.0):
        c, e = hexc(color), hexc(edge) if edge else None
        for x in range(W):
            y = base + amp * (math.sin(x * freq[0] + phase) * 0.7 + math.sin(x * freq[1] + phase * 2.3) * 0.3)
            y = int(y)
            for yy in range(max(0, y), H):
                self.px[x, yy] = c
            if e and 0 <= y < H:
                self.px[x, y] = e

    def speckle(self, x0, y0, x1, y1, colors, density=0.08):
        cols = [hexc(c) for c in colors]
        for y in range(y0, y1):
            for x in range(x0, x1):
                if self.r.random() < density:
                    self.px[x, y] = self.r.choice(cols)

    def tufts(self, x0, y0, x1, y1, color, n=40):
        c = hexc(color)
        for _ in range(n):
            x, y = self.r.randint(x0, x1), self.r.randint(y0, y1)
            self.put(x, y, c); self.put(x - 1, y + 1, c); self.put(x + 1, y + 1, c); self.put(x, y - 1, c)

    # ---------- props ----------
    def tree(self, x, ground, size=12, leaf="#3f9a3a", leaf_hi="#5fbf4a", leaf_lo="#2e7430", trunk="#6a4428"):
        self.rect(x - 1, ground - size // 2, x + 1, ground, hexc(trunk))
        s = size
        for dx, dy, r, col in [(-s // 3, -s // 2, s // 2, leaf_lo), (s // 3, -s // 2, s // 2, leaf_lo), (0, -s, s // 2 + 1, leaf_lo)]:
            self.ell(x + dx - r, ground + dy - r, x + dx + r, ground + dy + r, hexc(col))
        for dx, dy, r, col in [(-s // 3, -s // 2 - 1, s // 2 - 1, leaf), (s // 3, -s // 2 - 1, s // 2 - 1, leaf), (0, -s - 1, s // 2, leaf)]:
            self.ell(x + dx - r, ground + dy - r, x + dx + r, ground + dy + r, hexc(col))
        self.ell(x - s // 3 - 1, ground - s - 3, x + 1, ground - s + 1, hexc(leaf_hi))

    def palm(self, x, ground, h=40, lean=8, trunk="#a0703c", ring="#7a5028", frond="#3fae3a", frond_lo="#2a7a2a"):
        T, R = hexc(trunk), hexc(ring)
        top = (x + lean, ground - h)
        for i in range(h):
            t = i / h
            px_ = int(x + lean * (t ** 1.6))
            y = ground - i
            self.rect(px_ - 2, y, px_ + 1, y, T)
            if i % 4 == 0:
                self.rect(px_ - 2, y, px_ + 1, y, R)
        tx, ty = top
        fronds = [(-170, 20), (-145, 22), (-120, 20), (-95, 14), (-65, 20), (-40, 22), (-12, 20), (-200, 15), (18, 15)]
        for ang, ln in fronds:
            a = math.radians(ang)
            for k in range(ln):
                droop = (k / ln) ** 2 * 9
                fx, fy = tx + math.cos(a) * k, ty + math.sin(a) * k + droop
                w = 3 if k < ln * 0.45 else (2 if k < ln * 0.8 else 1)
                self.rect(int(fx) - w // 2, int(fy) - (w > 1), int(fx) + w // 2, int(fy) + 1, hexc(frond))
                if k % 3 == 1 and k < ln - 2:  # leaflets hanging off the rib
                    self.put(int(fx), int(fy) + 2, hexc(frond_lo)); self.put(int(fx), int(fy) + 3, hexc(frond_lo))
        self.ell(tx - 3, ty - 1, tx + 3, ty + 4, hexc("#6a4a20"))  # coconuts

    def house(self, x, ground, w, h, wall, roof, roof_lo, door="#6a4428", window="#bfe6ff", trim="#ffffff"):
        Wc, Rc, Rl = hexc(wall), hexc(roof), hexc(roof_lo)
        self.rect(x, ground - h, x + w, ground, Wc)
        self.rect(x, ground - h, x + w, ground - h + 1, mix(Wc, (255, 255, 255), 0.25))
        self.rect(x + w - 1, ground - h, x + w, ground, mix(Wc, (0, 0, 0), 0.2))
        rh = w // 2 + 2
        self.poly([(x - 3, ground - h), (x + w // 2, ground - h - rh), (x + w + 3, ground - h)], Rl)
        self.poly([(x - 1, ground - h - 1), (x + w // 2, ground - h - rh + 1), (x + w + 1, ground - h - 1)], Rc)
        dw = max(4, w // 5)
        self.rect(x + w // 2 - dw // 2, ground - max(7, h // 2), x + w // 2 + dw // 2, ground, hexc(door))
        for wx in (x + 3, x + w - 7):
            if wx + 4 < x + w:
                self.rect(wx, ground - h + 4, wx + 4, ground - h + 8, hexc(trim))
                self.rect(wx + 1, ground - h + 5, wx + 3, ground - h + 7, hexc(window))

    def fence(self, x0, x1, y, post="#e8dcc0", shade="#b8a888"):
        P, S = hexc(post), hexc(shade)
        self.rect(x0, y - 6, x1, y - 5, P); self.rect(x0, y - 2, x1, y - 1, P)
        self.rect(x0, y - 4, x1, y - 4, S); self.rect(x0, y, x1, y, S)
        for x in range(x0, x1 + 1, 9):
            self.rect(x, y - 9, x + 2, y + 2, P); self.rect(x + 2, y - 9, x + 2, y + 2, S)
            self.put(x + 1, y - 10, P)

    def waves(self, y0, y1, color, every=7, length=(4, 10)):
        c = hexc(color)
        for y in range(y0, y1, 3):
            off = self.r.randint(0, every)
            x = off
            while x < W:
                ln = self.r.randint(*length)
                if self.r.random() < 0.6:
                    self.rect(x, y, x + ln, y, c)
                x += ln + self.r.randint(every, every * 3)

    def save(self, name):
        self.img.save(f"assets/backgrounds/{name}.png")
        print("wrote", name)


# =====================================================================
#  Scenes
# =====================================================================
def farm():
    c = Canvas(3)
    c.bands(0, 92, ["#5aa8e8", "#6cb8f0", "#82c6f4", "#9ed4f6", "#bfe3f8"])
    c.cloud(60, 26, 44); c.cloud(205, 18, 56); c.cloud(290, 40, 30)
    c.hills(78, 7, "#8cc0a0", "#a8d0b4", (0.03, 0.07), 1.0)          # far hills
    c.hills(92, 6, "#6aac5a", "#80c06a", (0.025, 0.06), 2.2)         # near hills
    for x in (20, 34, 270, 284, 300):
        c.tree(x, 96, 11)
    # the barn
    bx, by, bw, bh = 150, 112, 70, 40
    c.rect(bx, by - bh, bx + bw, by, hexc("#c0392b"))
    for x in range(bx + 3, bx + bw, 6):
        c.rect(x, by - bh, x, by, hexc("#a83224"))
    c.poly([(bx - 6, by - bh), (bx + bw // 2, by - bh - 26), (bx + bw + 6, by - bh)], hexc("#5a2a22"))
    c.poly([(bx - 3, by - bh - 1), (bx + bw // 2, by - bh - 23), (bx + bw + 3, by - bh - 1)], hexc("#7a3a2c"))
    c.rect(bx + bw // 2 - 14, by - 26, bx + bw // 2 + 14, by, hexc("#f4efe4"))
    c.rect(bx + bw // 2 - 12, by - 24, bx + bw // 2 + 12, by, hexc("#9a2c20"))
    c.line([(bx + bw // 2 - 12, by - 24), (bx + bw // 2 + 12, by)], hexc("#f4efe4"), 2)
    c.line([(bx + bw // 2 + 12, by - 24), (bx + bw // 2 - 12, by)], hexc("#f4efe4"), 2)
    c.rect(bx + bw // 2 - 5, by - bh - 14, bx + bw // 2 + 5, by - bh - 6, hexc("#f4efe4"))
    c.rect(bx + bw // 2 - 3, by - bh - 12, bx + bw // 2 + 3, by - bh - 8, hexc("#3a2018"))
    # silo
    c.rect(bx + bw + 6, by - 54, bx + bw + 22, by, hexc("#c8ccd2"))
    c.rect(bx + bw + 20, by - 54, bx + bw + 22, by, hexc("#9aa0a8"))
    c.ell(bx + bw + 6, by - 62, bx + bw + 22, by - 46, hexc("#9aa0a8"))
    c.ell(bx + bw + 7, by - 61, bx + bw + 20, by - 48, hexc("#b8bec6"))
    for y in range(by - 50, by, 8):
        c.rect(bx + bw + 6, y, bx + bw + 22, y, hexc("#a8aeb6"))
    # farmhouse
    c.house(70, 112, 40, 26, "#f2e3c4", "#3f6aa8", "#2a4a7a", trim="#ffffff")
    # field and fence
    c.rect(0, 112, W, H, hexc("#5aa84a"))
    c.bands(112, H, ["#62b24e", "#58a446", "#4e963e"])
    c.speckle(0, 113, W, H, ["#76c45e", "#468a38"], 0.06)
    c.tufts(0, 115, W, H - 2, "#3f8034", 70)
    c.fence(0, 64, 118); c.fence(232, W, 118)
    # dirt path to the barn
    c.poly([(176, 112), (194, 112), (226, H), (146, H)], hexc("#c8a070"))
    c.poly([(179, 112), (191, 112), (214, H), (156, H)], hexc("#d8b480"))
    c.speckle(150, 113, 222, H, ["#b08858"], 0.05)
    # hay bales
    for hx, hy in ((112, 124), (126, 126), (240, 128)):
        c.ell(hx - 7, hy - 6, hx + 7, hy + 6, hexc("#d4a838"))
        c.ell(hx - 5, hy - 4, hx + 3, hy + 2, hexc("#ecc85a"))
        c.rect(hx - 1, hy - 6, hx, hy + 6, hexc("#b08828"))
    c.save("farm")


def village():
    c = Canvas(5)
    c.bands(0, 84, ["#58a6e6", "#6ab6ee", "#80c4f2", "#a0d4f6", "#cfe9fa"])
    c.cloud(40, 20, 40); c.cloud(170, 30, 34); c.cloud(270, 16, 50)
    # sea on the horizon
    c.bands(84, 104, ["#3c8ed0", "#3a86c4", "#3a7eb8"])
    c.waves(86, 104, "#8ccaf0", 9, (3, 7))
    # lighthouse on a little rock
    c.ell(268, 92, 312, 108, hexc("#7a7a84")); c.ell(272, 92, 306, 104, hexc("#9a9aa4"))
    c.rect(284, 52, 296, 96, hexc("#f4f0ea"))
    for y in (60, 72, 84):
        c.rect(284, y, 296, y + 5, hexc("#d83a3a"))
    c.rect(282, 46, 298, 52, hexc("#3a3a44")); c.rect(285, 40, 295, 46, hexc("#ffe27a")); c.poly([(282, 40), (290, 32), (298, 40)], hexc("#d83a3a"))
    # the village street
    ground = 132
    c.rect(0, 104, W, ground, hexc("#e6c690"))
    c.speckle(0, 104, W, ground, ["#d6b47c", "#f0d6a6"], 0.08)
    houses = [(4, 40, 34, "#f6e4c8", "#e06a4a", "#b04a34"), (52, 34, 28, "#cfe6f4", "#3f7ac0", "#2a5a96"),
              (98, 46, 38, "#fbe3e8", "#e0a030", "#b07820"), (154, 36, 30, "#e4f2d8", "#4aa05a", "#347a42"),
              (202, 44, 34, "#f6e4c8", "#7a5ac0", "#5a3e96")]
    for x, w, h, wall, roof, lo in houses:
        c.house(x, ground - 6, w, h, wall, roof, lo)
    # the bait shop sign
    c.rect(100, ground - 60, 142, ground - 51, hexc("#5a3a22"))
    c.rect(101, ground - 59, 141, ground - 52, hexc("#f4d27a"))
    for i, x in enumerate(range(106, 138, 6)):
        c.rect(x, ground - 57, x + 3, ground - 54, hexc("#5a3a22") if i % 2 == 0 else hexc("#3a7ab8"))
    # wooden pier into the sea
    c.poly([(246, 104), (262, 104), (268, 132), (238, 132)], hexc("#a0703c"))
    for y in range(106, 132, 4):
        c.rect(240, y, 266, y, hexc("#7a5028"))
    c.rect(232, 100, 250, 104, hexc("#e8e0d0"))  # little boat
    c.poly([(230, 100), (252, 100), (248, 106), (234, 106)], hexc("#d84a3a"))
    c.line([(241, 100), (241, 88)], hexc("#6a4428")); c.poly([(242, 89), (242, 99), (250, 99)], hexc("#ffffff"))
    # street lamp + flower boxes
    for lx in (44, 146, 196):
        c.rect(lx, ground - 26, lx + 1, ground - 6, hexc("#3a3a44")); c.rect(lx - 2, ground - 30, lx + 3, ground - 26, hexc("#ffe27a"))
    # cobbles in front
    c.rect(0, ground - 6, W, H, hexc("#c8a878"))
    for y in range(ground - 4, H, 5):
        off = (y // 5) % 2 * 5
        for x in range(-off, W, 10):
            c.rect(x + 1, y, x + 8, y + 3, hexc("#d8bc8c"))
    c.save("village")


def beach():
    c = Canvas(7)
    c.bands(0, 78, ["#4aa0ea", "#5cb0f0", "#74c0f4", "#94d0f6", "#c2e6fa"])
    c.sun(262, 24, 12)
    c.cloud(70, 22, 50); c.cloud(170, 14, 36)
    # sea: deep to shallow, sparkles, foam line
    c.bands(78, 118, ["#2f7fc8", "#3a90d4", "#48a4dc", "#5cbae4"])
    c.waves(80, 116, "#a8dcf6", 8, (3, 9))
    for _ in range(30):
        x, y = c.r.randint(0, W), c.r.randint(80, 114)
        c.put(x, y, hexc("#ffffff"))
    for x in range(W):  # wavy foam
        y = 118 + int(2 * math.sin(x * 0.12))
        c.rect(x, y - 1, x, y + 1, hexc("#ffffff"))
    # sand
    c.bands(120, H, ["#f4dca0", "#ecd090", "#e2c27e"])
    for x in range(W):
        y = 118 + int(2 * math.sin(x * 0.12))
        c.rect(x, y + 2, x, 121, hexc("#d8c08a"))
    c.speckle(0, 122, W, H, ["#d8b878", "#fff0c8"], 0.07)
    # palm, umbrella, volleyball net, shells
    c.palm(36, 150, 64, 14)
    c.palm(296, 152, 54, -12)
    ux, uy = 214, 138
    c.line([(ux, uy - 34), (ux + 2, uy + 6)], hexc("#7a5028"), 2)
    for i, col in enumerate(["#e84a4a", "#ffffff", "#e84a4a", "#ffffff", "#e84a4a"]):
        a0 = -180 + i * 36
        c.d.pieslice([ux - 26, uy - 48, ux + 26, uy - 20], a0, a0 + 36, fill=hexc(col))
    c.rect(ux - 26, uy - 34, ux + 26, uy - 33, hexc("#b03030"))
    c.rect(ux - 14, uy + 2, ux + 10, uy + 6, hexc("#3a9ad8")); c.rect(ux - 14, uy + 2, ux + 10, uy + 3, hexc("#6ab8ec"))  # towel
    nx = 118
    for px_ in (nx, nx + 60):
        c.rect(px_, 104, px_ + 1, 140, hexc("#6a4428"))
    c.rect(nx, 104, nx + 61, 105, hexc("#ffffff"))
    for y in range(106, 118, 3):
        c.rect(nx + 1, y, nx + 60, y, hexc("#e8e8e8"))
    for x in range(nx + 3, nx + 60, 4):
        c.rect(x, 106, x, 117, hexc("#e8e8e8"))
    c.ell(150, 128, 158, 136, hexc("#ffffff")); c.rect(151, 131, 157, 131, hexc("#3a7ab8")); c.rect(153, 128, 154, 136, hexc("#f2c037"))  # ball
    for sx, sy in ((80, 160), (184, 166), (262, 158)):
        c.ell(sx - 2, sy - 2, sx + 2, sy + 1, hexc("#f4b8c8")); c.put(sx, sy - 1, hexc("#ffffff"))
    c.save("beach")


def sunset():
    c = Canvas(9)
    c.bands(0, 96, ["#2a2058", "#4a2a72", "#7a3a80", "#b04a7a", "#e0606a", "#f8865a", "#ffb058"])
    for _ in range(26):  # first stars
        x, y = c.r.randint(0, W), c.r.randint(0, 34)
        c.put(x, y, hexc("#fff2c8"))
    # big setting sun, cut by the horizon
    c.sun(160, 98, 26, core="#fff0b0", mid="#ffd070", rim="#ff9a4a")
    for y, w in ((80, 60), (86, 64), (91, 62)):  # banded stripes through the sun
        c.rect(160 - w // 2, y, 160 + w // 2, y + 1, hexc("#f8865a"))
    c.cloud(60, 52, 52, "#f8a070", "#c8607a"); c.cloud(258, 44, 60, "#f8a070", "#c8607a")
    # sea with the sun's reflection
    c.bands(98, 132, ["#5a3a7a", "#4a3070", "#3a2862"])
    for y in range(100, 132, 3):
        w = 60 - (y - 100)
        if w > 4:
            x0 = 160 - w // 2 + c.r.randint(-3, 3)
            c.rect(x0, y, x0 + w, y, hexc("#ffc070" if y < 116 else "#f08a5a"))
    c.waves(100, 130, "#7a5aa0", 10, (3, 8))
    # Sunset Stadium on the right: silhouette with lights
    D, D2, L = hexc("#1e1838"), hexc("#2e2852"), hexc("#ffd070")
    # bowl: curved rim rising toward the right, tiers of lit windows
    for x in range(214, W):
        t = (x - 214) / (W - 214)
        top = int(98 - 30 * math.sin(t * math.pi * 0.62) - 4 * t)
        c.rect(x, top, x, 98, D)
        c.put(x, top, D2); c.put(x, top + 1, D2)
    for row, y in enumerate((82, 88)):
        for x in range(224 + row * 3, W - 2, 7):
            t = (x - 214) / (W - 214)
            top = int(98 - 30 * math.sin(t * math.pi * 0.62) - 4 * t)
            if y > top + 4:
                c.rect(x, y, x + 3, y + 2, L)
    for x in range(222, W, 14):  # arches at the base
        c.rect(x, 92, x + 5, 98, hexc("#140f28")); c.rect(x + 1, 91, x + 4, 91, hexc("#140f28"))
    for lx in (232, 306):  # floodlights
        c.rect(lx, 36, lx + 1, 80, D)
        c.rect(lx - 5, 31, lx + 6, 36, D)
        c.rect(lx - 4, 32, lx + 5, 34, hexc("#fff2c8"))
    c.rect(254, 50, 290, 60, D); c.rect(256, 52, 288, 58, hexc("#ff9a4a"))  # sign
    for x in range(259, 286, 5):
        c.rect(x, 54, x + 2, 56, D)
    c.rect(271, 60, 272, 68, D)
    # dark beach + palm silhouettes in front
    c.bands(132, H, ["#3a2440", "#2e1c34", "#24162a"])
    for x in range(W):
        y = 132 + int(2 * math.sin(x * 0.1))
        c.rect(x, y - 1, x, y, hexc("#e08a6a"))
    c.palm(24, 160, 70, 16, trunk="#1a1028", ring="#1a1028", frond="#1a1028", frond_lo="#120a1e")
    c.palm(86, 150, 46, 10, trunk="#1a1028", ring="#1a1028", frond="#1a1028", frond_lo="#120a1e")
    c.save("sunset")


SCENES = {"farm": farm, "village": village, "beach": beach, "sunset": sunset}
if __name__ == "__main__":
    for name in (sys.argv[1:] or SCENES):
        SCENES[name]()
