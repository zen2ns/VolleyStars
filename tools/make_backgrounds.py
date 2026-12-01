"""Pixel-art backgrounds for story scenes (assets/backgrounds/<name>.png, 480x270).
Run: python3 tools/make_backgrounds.py [name ...]
The dialogue box covers roughly the bottom quarter, so the interesting bits sit higher up."""
import math, random, sys
from PIL import Image, ImageDraw

W, H = 480, 270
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
        m = Image.new("1", (W, H), 0); md = ImageDraw.Draw(m)
        x = cx - w // 2 + h // 2
        k = 0
        while x <= cx + w // 2 - h // 2:
            r = h if k % 2 else int(h * 0.7)        # alternate big/small puffs
            if abs(x - cx) < w // 5: r = int(h * 1.15)  # tallest in the middle
            md.ellipse([x - r, cy - r, x + r, cy + r], fill=1)
            x += max(3, int(h * 0.8)); k += 1
        md.rectangle([cx - w // 2, cy - h // 3, cx + w // 2, cy + h // 2], fill=1)
        base = cy + h // 2
        mp = m.load()
        for yy in range(max(0, cy - 2 * h), min(H, base + 1)):
            for xx in range(max(0, cx - w // 2 - h), min(W, cx + w // 2 + h)):
                if mp[xx, yy]:
                    self.px[xx, yy] = S if yy > base - 3 else L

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

    def speckle(self, x0, y0, x1, y1, colors, density=0.08, only=None):
        cols = [hexc(c) for c in colors]
        keep = {hexc(o) for o in only} if only else None
        for y in range(max(0, y0), min(H, y1)):
            for x in range(max(0, x0), min(W, x1)):
                if keep and self.px[x, y] not in keep:
                    continue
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
def barn(c, bx, by, bw=70, bh=40):
    c.rect(bx, by - bh, bx + bw, by, hexc("#c0392b"))
    for x in range(bx + 3, bx + bw, 6):
        c.rect(x, by - bh, x, by, hexc("#a83224"))
    c.rect(bx + bw - 2, by - bh, bx + bw, by, hexc("#9a2c20"))
    c.poly([(bx - 6, by - bh), (bx + bw // 2, by - bh - 26), (bx + bw + 6, by - bh)], hexc("#5a2a22"))
    c.poly([(bx - 3, by - bh - 1), (bx + bw // 2, by - bh - 23), (bx + bw + 3, by - bh - 1)], hexc("#7a3a2c"))
    m = bx + bw // 2
    c.rect(m - 14, by - 26, m + 14, by, hexc("#f4efe4"))
    c.rect(m - 12, by - 24, m + 12, by, hexc("#9a2c20"))
    c.line([(m - 12, by - 24), (m + 12, by)], hexc("#f4efe4"), 2)
    c.line([(m + 12, by - 24), (m - 12, by)], hexc("#f4efe4"), 2)
    c.rect(m - 5, by - bh - 14, m + 5, by - bh - 6, hexc("#f4efe4"))
    c.rect(m - 3, by - bh - 12, m + 3, by - bh - 8, hexc("#3a2018"))


def silo(c, sx0, by, w=16, h=52):
    sx1, stop = sx0 + w, by - h
    c.rect(sx0, stop, sx1, by, hexc("#c4c9d0"))
    c.rect(sx0, stop, sx0 + 2, by, hexc("#dde1e6"))
    c.rect(sx1 - 4, stop, sx1, by, hexc("#a4aab2"))
    for y in range(stop + 8, by - 2, 9):
        c.rect(sx0, y, sx1, y, hexc("#9aa0a8"))
    c.d.pieslice([sx0, stop - 9, sx1, stop + 9], 180, 360, fill=hexc("#8a3a2c"))
    c.d.pieslice([sx0 + 2, stop - 7, sx1 - 4, stop + 5], 180, 360, fill=hexc("#a84a38"))
    c.rect(sx0, stop, sx1, stop, hexc("#6a2a20"))


def farm():
    c = Canvas(3)
    G = 168  # ground line
    c.bands(0, 140, ["#5aa8e8", "#6cb8f0", "#82c6f4", "#9ed4f6", "#bfe3f8"])
    c.cloud(70, 34, 46); c.cloud(230, 22, 58); c.cloud(380, 44, 38); c.cloud(450, 18, 30)
    c.hills(124, 9, "#8cc0a0", "#a8d0b4", (0.02, 0.05), 1.0)
    c.hills(142, 7, "#6aac5a", "#80c06a", (0.018, 0.045), 2.2)
    for x in (24, 40, 56, 400, 416, 440, 462):
        c.tree(x, 150 + (x % 3), 11)
    c.house(120, G, 40, 26, "#f2e3c4", "#3f6aa8", "#2a4a7a")
    barn(c, 205, G)
    silo(c, 281, G)
    c.bands(G, H, ["#62b24e", "#58a446", "#4e963e"])
    c.speckle(0, G + 1, W, H, ["#76c45e", "#468a38"], 0.06)
    c.tufts(0, G + 3, W, H - 2, "#3f8034", 110)
    c.fence(0, 112, G + 6); c.fence(312, W, G + 6)
    m = 240
    c.poly([(m - 9, G), (m + 9, G), (m + 60, H), (m - 60, H)], hexc("#c8a070"))
    c.poly([(m - 6, G), (m + 6, G), (m + 44, H), (m - 44, H)], hexc("#d8b480"))
    c.speckle(m - 60, G + 1, m + 60, H, ["#b08858"], 0.04, only=["#c8a070", "#d8b480"])
    c.save("farm")


def cottage(c, x, ground, w, h, wall, roof, chimney=True, r=None):
    """Front-gable cottage with a shaded side, shingle rows and flower boxes."""
    Wc, Rc = hexc(wall), hexc(roof)
    Rd, Rl = mix(Rc, (0, 0, 0), 0.28), mix(Rc, (255, 255, 255), 0.22)
    side = max(4, w // 5)
    c.rect(x + w, ground - h + 2, x + w + side, ground, mix(Wc, (0, 0, 0), 0.22))  # side wall
    c.rect(x, ground - h, x + w, ground, Wc)
    c.rect(x, ground - 2, x + w + side, ground, mix(Wc, (0, 0, 0), 0.35))        # foundation
    rh = w // 2 + 3
    peak = (x + w // 2, ground - h - rh)
    c.poly([(x + w // 2, ground - h - rh), (x + w + side + 2, ground - h - rh + 3), (x + w + side + 2, ground - h + 1), (x + w + 2, ground - h + 1)], Rd)
    if chimney:
        cx = x + w + side - 4
        c.rect(cx, ground - h - rh - 4, cx + 3, ground - h - rh + 6, hexc("#8a5a4a"))
        c.rect(cx - 1, ground - h - rh - 5, cx + 4, ground - h - rh - 4, hexc("#6a4034"))
    c.poly([(x - 3, ground - h + 1), peak, (x + w + 3, ground - h + 1)], Rd)
    c.poly([(x - 1, ground - h), (peak[0], peak[1] + 2), (x + w + 1, ground - h)], Rc)
    for yy in range(ground - h - 3, peak[1] + 3, -3):  # shingle rows
        half = int((yy - peak[1]) / rh * (w // 2 + 1))
        c.rect(peak[0] - half + 1, yy, peak[0] + half - 1, yy, Rd)
    c.line([(peak[0], peak[1] + 2), (x, ground - h)], Rl)
    dw = max(5, w // 4)
    dx = x + w // 2 - dw // 2
    c.rect(dx - 1, ground - 12, dx + dw + 1, ground - 2, hexc("#f4efe4"))
    c.rect(dx, ground - 11, dx + dw, ground - 2, hexc("#6a4428"))
    c.put(dx + dw - 2, ground - 7, hexc("#f2c037"))
    for wx in (x + 3, x + w - 9):
        if wx + 6 <= x + w and (wx + 6 < dx - 1 or wx > dx + dw + 1):
            wy = ground - h + 5
            c.rect(wx, wy, wx + 6, wy + 6, hexc("#f4efe4"))
            c.rect(wx + 1, wy + 1, wx + 5, wy + 5, hexc("#9fd4f4"))
            c.rect(wx + 1, wy + 1, wx + 2, wy + 2, hexc("#dff2ff"))
            c.rect(wx + 3, wy + 1, wx + 3, wy + 5, hexc("#f4efe4"))
            c.rect(wx, wy + 7, wx + 6, wy + 8, hexc("#7a5028"))
            for fx in range(wx, wx + 7, 2):
                c.put(fx, wy + 6, hexc(c.r.choice(["#e84a6a", "#f2c037", "#ffffff"])))


def boat(c, x, y, hull, sail=True):
    H_ = hexc(hull)
    c.poly([(x, y), (x + 26, y), (x + 22, y + 6), (x + 4, y + 6)], H_)
    c.rect(x + 1, y, x + 25, y, mix(H_, (255, 255, 255), 0.35))
    c.rect(x + 4, y + 6, x + 22, y + 6, mix(H_, (0, 0, 0), 0.35))
    c.rect(x + 3, y + 7, x + 23, y + 7, hexc("#2a6aa8"))  # waterline shadow
    if sail:
        c.rect(x + 12, y - 22, x + 12, y - 1, hexc("#6a4428"))
        c.poly([(x + 13, y - 21), (x + 13, y - 2), (x + 24, y - 2)], hexc("#ffffff"))
        c.poly([(x + 11, y - 17), (x + 11, y - 2), (x + 4, y - 2)], hexc("#e8eef4"))


def village():
    c = Canvas(5)
    HZ = 112
    c.bands(0, HZ, ["#58a6e6", "#6ab6ee", "#80c4f2", "#a0d4f6", "#cfe9fa"])
    c.cloud(330, 30, 54); c.cloud(220, 56, 34); c.cloud(440, 20, 36)
    # sea + a far island
    c.ell(300, HZ - 7, 380, HZ + 7, hexc("#8ab4c4")); c.rect(300, HZ, 380, HZ + 7, hexc("#3c8ed0"))
    c.bands(HZ, H, ["#4a9ad8", "#3c8ed0", "#3684c4", "#2f78b6"])
    c.waves(HZ + 2, H, "#8ccaf0", 10, (3, 8))
    for _ in range(40):
        c.put(c.r.randint(0, W - 1), c.r.randint(HZ + 2, H - 1), hexc("#ffffff"))
    # the hill the town climbs, falling toward the harbor
    hy = lambda x: int(58 + (x / 300) ** 1.7 * 150)
    for x in range(0, 300):
        y = hy(x)
        c.rect(x, y, x, H, hexc("#6aac5a"))
        c.put(x, y, hexc("#86c46e")); c.put(x, y + 1, hexc("#86c46e"))
    for x in range(0, 300):  # sand + foam where the hill meets the water
        y = hy(x)
        if y > HZ - 4:
            for k in range(1, 6):
                c.put(x + k, y, hexc("#e6cf98"))
            c.put(x + 6, y, hexc("#ffffff")); c.put(x + 7, y + 1, hexc("#cfe9fa"))
    c.speckle(0, 50, 300, H, ["#5a9a4c", "#7aba62"], 0.05, only=["#6aac5a"])
    for x in (14, 34):
        c.tree(x, hy(x) + 14, 10)
    # terraces, back to front: stone wall + a row of cottages on each
    rows = [
        (96, 0, 150, [(6, 30, 22, "#f6e4c8", "#e06a4a"), (46, 26, 20, "#cfe6f4", "#3f7ac0"), (84, 32, 24, "#fbe3e8", "#e0a030")]),
        (136, 0, 222, [(10, 34, 24, "#e4f2d8", "#7a5ac0"), (58, 28, 22, "#f6e4c8", "#3f9a8a"), (100, 36, 26, "#fff2d0", "#d84a4a"), (150, 30, 22, "#cfe6f4", "#e08a3a")]),
        (180, 0, 280, [(4, 38, 26, "#fbe3e8", "#3f7ac0"), (60, 34, 24, "#f6e4c8", "#4aa05a"), (114, 40, 28, "#e8e4f6", "#c04a6a"), (172, 32, 24, "#fff2d0", "#5a6ac0"), (220, 30, 22, "#e4f2d8", "#e06a4a")]),
    ]
    for g, x0, x1, houses in rows:
        x1 = min(x1, next(x for x in range(W) if hy(x) > g) + 8)
        c.rect(x0, g, x1, g + 5, hexc("#9a9a8a"))
        for xx in range(x0, x1, 6):
            c.rect(xx, g + 2, xx, g + 5, hexc("#7a7a6c"))
        c.rect(x0, g, x1, g, hexc("#c4c4b0"))
        c.rect(x0, g + 6, x1, g + 7, hexc("#4e8a42"))
        for hx, w, h, wall, roof in houses:
            cottage(c, hx, g, w, h, wall, roof)
    # harbor dock + moored boats
    D = 200
    c.rect(250, D, W, D + 5, hexc("#a0703c"))
    c.rect(250, D, W, D, hexc("#c08a50"))
    for x in range(252, W, 4):
        c.rect(x, D + 1, x, D + 5, hexc("#7a5028"))
    for x in range(256, W, 22):
        c.rect(x, D - 4, x + 2, D + 14, hexc("#6a4428")); c.rect(x, D - 5, x + 2, D - 5, hexc("#8a6038"))
    boat(c, 296, D - 14, "#d84a3a"); boat(c, 352, D - 12, "#f2c037", False); boat(c, 404, D - 15, "#3f7ac0")
    # lighthouse on a rocky point
    c.ell(400, 140, 480, 176, hexc("#6a6a74")); c.ell(410, 140, 476, 166, hexc("#8a8a94")); c.ell(418, 142, 446, 152, hexc("#a4a4ae"))
    lx = 436
    c.poly([(lx, 70), (lx + 16, 70), (lx + 19, 150), (lx - 3, 150)], hexc("#f4f0ea"))
    for y in (82, 102, 122):
        c.poly([(lx - 1 + (y - 70) // 27, y), (lx + 17 - (y - 70) // 27 + 1, y), (lx + 18 - (y - 70) // 27 + 1, y + 9), (lx - 2 + (y - 70) // 27, y + 9)], hexc("#d83a3a"))
    c.rect(lx + 13, 70, lx + 19, 150, hexc("#c8c0b4"))
    c.rect(lx - 3, 64, lx + 19, 70, hexc("#3a3a44"))
    c.rect(lx + 1, 54, lx + 15, 64, hexc("#ffe27a")); c.rect(lx + 7, 54, lx + 8, 64, hexc("#3a3a44"))
    c.poly([(lx - 2, 54), (lx + 8, 44), (lx + 18, 54)], hexc("#d83a3a"))
    c.rect(lx + 8, 40, lx + 8, 44, hexc("#3a3a44"))
    # boardwalk along the bottom (under the dialogue box)
    c.rect(0, 222, W, H, hexc("#b0804a"))
    for y in range(224, H, 6):
        c.rect(0, y, W, y, hexc("#8a6038"))
        off = (y // 6) % 3 * 13
        for x in range(off, W, 40):
            c.rect(x, y + 1, x, y + 5, hexc("#8a6038"))
    c.rect(0, 222, W, 223, hexc("#d0a06a"))
    c.save("village")


def beach():
    c = Canvas(7)
    HZ = 118
    c.bands(0, HZ, ["#4aa0ea", "#5cb0f0", "#74c0f4", "#94d0f6", "#c2e6fa"])
    c.sun(392, 36, 13)
    c.cloud(90, 32, 54); c.cloud(250, 22, 40); c.cloud(460, 52, 30)
    c.bands(HZ, 178, ["#2f7fc8", "#3a90d4", "#48a4dc", "#5cbae4"])
    c.waves(HZ + 2, 170, "#a8dcf6", 9, (3, 9))
    for _ in range(45):
        c.put(c.r.randint(0, W - 1), c.r.randint(HZ + 2, 168), hexc("#ffffff"))
    S = 174
    for x in range(W):
        y = S + int(2 * math.sin(x * 0.1))
        c.rect(x, y - 1, x, y + 1, hexc("#ffffff"))
    c.bands(S + 2, H, ["#f4dca0", "#ecd090", "#e2c27e"])
    for x in range(W):
        y = S + int(2 * math.sin(x * 0.1))
        if y + 2 <= S + 3:
            c.rect(x, y + 2, x, S + 3, hexc("#d8c08a"))
    c.speckle(0, S + 4, W, H, ["#d8b878", "#fff0c8"], 0.07)
    c.palm(48, 222, 74, 16); c.palm(84, 214, 50, 8)
    c.palm(440, 224, 66, -14)
    ux, uy = 330, 206
    c.line([(ux, uy - 34), (ux + 2, uy + 6)], hexc("#7a5028"), 2)
    for i, col in enumerate(["#e84a4a", "#ffffff", "#e84a4a", "#ffffff", "#e84a4a"]):
        a0 = -180 + i * 36
        c.d.pieslice([ux - 26, uy - 48, ux + 26, uy - 20], a0, a0 + 36, fill=hexc(col))
    c.rect(ux - 26, uy - 34, ux + 26, uy - 33, hexc("#b03030"))
    c.rect(ux - 14, uy + 2, ux + 10, uy + 6, hexc("#3a9ad8")); c.rect(ux - 14, uy + 2, ux + 10, uy + 3, hexc("#6ab8ec"))
    nx = 186
    for px_ in (nx, nx + 70):
        c.rect(px_, 156, px_ + 1, 202, hexc("#6a4428"))
    c.rect(nx, 156, nx + 71, 157, hexc("#ffffff"))
    for y in range(158, 172, 3):
        c.rect(nx + 1, y, nx + 70, y, hexc("#e8e8e8"))
    for x in range(nx + 3, nx + 70, 4):
        c.rect(x, 158, x, 171, hexc("#e8e8e8"))
    for sx, sy in ((130, 236), (270, 246), (390, 238)):
        c.ell(sx - 2, sy - 2, sx + 2, sy + 1, hexc("#f4b8c8")); c.put(sx, sy - 1, hexc("#ffffff"))
    c.save("beach")


def sunset():
    c = Canvas(9)
    HZ = 146
    c.bands(0, HZ, ["#2a2058", "#4a2a72", "#7a3a80", "#b04a7a", "#e0606a", "#f8865a", "#ffb058"])
    for _ in range(40):
        c.put(c.r.randint(0, W - 1), c.r.randint(0, 50), hexc("#fff2c8"))
    c.sun(240, HZ, 28, core="#fff0b0", mid="#ffd070", rim="#ff9a4a")
    for y, w in ((126, 62), (132, 66), (138, 66), (143, 68)):
        c.rect(240 - w // 2, y, 240 + w // 2, y + 1, hexc("#f8865a"))
    c.cloud(80, 66, 60, "#f8a070", "#d0707a"); c.cloud(380, 54, 70, "#f8a070", "#d0707a"); c.cloud(220, 34, 36, "#f8a070", "#d0707a")
    c.bands(HZ, 196, ["#5a3a7a", "#4a3070", "#3a2862"])
    for y in range(HZ + 2, 196, 3):
        w = 64 - (y - HZ) * 1.1
        if w > 4:
            x0 = int(240 - w // 2 + c.r.randint(-3, 3))
            c.rect(x0, y, x0 + int(w), y, hexc("#ffc070" if y < HZ + 18 else "#f08a5a"))
    c.waves(HZ + 2, 194, "#7a5aa0", 10, (3, 8))
    # Sunset Stadium: a low bowl on the far shore with lit tiers
    D, D2, L = hexc("#1e1838"), hexc("#2e2852"), hexc("#ffd070")
    x0, x1 = 330, W
    top = lambda x: int(HZ - 28 * math.sin((x - x0) / (x1 - x0) * math.pi * 0.62) - 4 * (x - x0) / (x1 - x0))
    for x in range(x0, x1):
        c.rect(x, top(x), x, HZ, D); c.put(x, top(x), D2); c.put(x, top(x) + 1, D2)
    for row, y in enumerate((HZ - 16, HZ - 10)):
        for x in range(x0 + 10 + row * 3, x1 - 2, 7):
            if y > top(x) + 4:
                c.rect(x, y, x + 3, y + 2, L)
    for x in range(x0 + 8, x1, 14):
        c.rect(x, HZ - 6, x + 5, HZ, hexc("#140f28")); c.rect(x + 1, HZ - 7, x + 4, HZ - 7, hexc("#140f28"))
    c.bands(196, H, ["#3a2440", "#2e1c34", "#24162a"])
    for x in range(W):
        y = 196 + int(2 * math.sin(x * 0.08))
        c.rect(x, y - 1, x, y, hexc("#e08a6a"))
    sil = dict(trunk="#1a1028", ring="#1a1028", frond="#1a1028", frond_lo="#120a1e")
    c.palm(36, 236, 92, 18, **sil); c.palm(110, 226, 60, 10, **sil); c.palm(452, 240, 80, -14, **sil)
    c.save("sunset")


SCENES = {"farm": farm, "village": village, "beach": beach, "sunset": sunset}
if __name__ == "__main__":
    for name in (sys.argv[1:] or SCENES):
        SCENES[name]()
