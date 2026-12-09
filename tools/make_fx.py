# =====================================================================
#  VolleyStars pixel effects generator.
#  Run:  python3 tools/make_fx.py   (needs Pillow)  -> writes assets/fx/*.png
#  Every effect is a horizontal sprite sheet (frames side by side) drawn on
#  the same 2-pixel grid as the creature art (the game scales them up crisply).
# =====================================================================
import math, random, os
from PIL import Image

OUT = os.path.join(os.path.dirname(__file__), "..", "assets", "fx")
os.makedirs(OUT, exist_ok=True)

# 5-color palettes, dark edge -> hot center
PAL = {
    "fire":    ["#7a160c", "#d4301b", "#ff7a1a", "#ffc83a", "#fff4c2"],
    "hot":     ["#d4301b", "#ff7a1a", "#ffc83a", "#fff4c2", "#ffffff"],
    "shadow":  ["#2a0a4a", "#5a1a9a", "#8b3fe0", "#c58bff", "#f0dcff"],
    "tidal":   ["#0a3a8a", "#1a6aff", "#3fa8ff", "#8fd8ff", "#e8f8ff"],
    "toxic":   ["#3a0a5a", "#7a2ad8", "#4fc93a", "#9dff5a", "#eaffc4"],
    "seed":    ["#1f5a1f", "#2e9e3a", "#5fd35f", "#b6ff9c", "#f0ffe0"],
    "lantern": ["#6a1a00", "#d45a00", "#ff8c1a", "#ffc84a", "#fff2c0"],
    "dust":    ["#5a4028", "#8a6440", "#b08a5a", "#d8b888", "#f2e2c4"],
    "gold":    ["#8a5a00", "#d49a00", "#ffcc33", "#ffe88a", "#ffffff"],
    "ice":     ["#1a3a6a", "#3f7fd0", "#8fd0ff", "#dff4ff", "#ffffff"],
    "volt":    ["#2a2a8a", "#3f7bff", "#7ad8ff", "#fff27a", "#ffffff"],
}
SMOKE = {
    "gray":   ((150, 138, 136, 255), (104, 94, 94, 255), (58, 50, 52, 255)),
    "purple": ((140, 90, 190, 255), (90, 50, 140, 255), (40, 18, 70, 255)),
    "dust":   ((216, 184, 136, 255), (176, 138, 90, 255), (110, 80, 50, 255)),
}

def rgb(h): return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5)) + (255,)

def hsh(x, y, k, s=0):
    v = math.sin(x * 12.9898 + y * 78.233 + k * 37.719 + s * 11.13) * 43758.5453
    return v - math.floor(v)

def quant(heat, pal, cut=0.12):
    if heat < cut: return None
    idx = 0
    for i, t in enumerate([0.12, 0.3, 0.5, 0.72, 0.9]):
        if heat >= t: idx = i
    return rgb(pal[idx])

def sheet(frames, w, h=None):
    return Image.new("RGBA", (w * frames, h or w), (0, 0, 0, 0))

# ---------------------------------------------------------------- flame ring
def flame_ring(pal, size, length, frames=8, rb=11.5, seed=1):
    rnd = random.Random(seed)
    sh = sheet(frames, size)
    c = (size - 1) / 2
    sparks = [(rnd.uniform(0, 2 * math.pi), rnd.uniform(0, 1)) for _ in range(7)]
    for f in range(frames):
        ph = 2 * math.pi * f / frames
        im = Image.new("RGBA", (size, size)); px = im.load()
        for y in range(size):
            for x in range(size):
                dx, dy = x - c, y - c
                r = math.hypot(dx, dy)
                if r < rb - 1.5: continue
                th = math.atan2(dy, dx)
                up = max(0.0, -math.sin(th))
                L = (length + 3.4 * (0.5 + 0.5 * math.sin(5 * th + ph)) + 1.8 * (0.5 + 0.5 * math.sin(8 * th - 2 * ph + 1.3))
                     + 1.2 * (0.5 + 0.5 * math.sin(3 * th + 3 * ph + 2.1))) * (1 + 0.9 * up)
                v = 1 - (r - (rb - 1.5)) / L
                col = quant(v + (hsh(x, y, f) - 0.5) * 0.07, pal)
                if col: px[x, y] = col
        for i, (a, off) in enumerate(sparks):
            t = (f / frames + off) % 1
            sx = int(round(c + math.cos(a) * (rb + 2) + math.sin(t * 6 + i) * 1.5))
            sy = int(round(c - (rb + 3) - t * (length + 5)))
            if 0 <= sx < size and 0 <= sy < size and t < 0.85:
                px[sx, sy] = rgb(pal[4 if t < 0.4 else 3])
        sh.paste(im, (f * size, 0))
    return sh

# ---------------------------------------------------------------- explosions
def draw_puff(px, size, cx, cy, r, light, dark, outline):
    for y in range(int(cy - r - 2), int(cy + r + 2)):
        for x in range(int(cx - r - 2), int(cx + r + 2)):
            if not (0 <= x < size and 0 <= y < size): continue
            d = math.hypot(x - cx, y - cy)
            if d <= r:
                px[x, y] = light if (x - cx) + (y - cy) < -r * 0.3 else dark
            elif d <= r + 1 and px[x, y][3] == 0:
                px[x, y] = outline

def burst(pal, size=64, frames=10, seed=3, smoke="gray", ember_pal=None, scale=1.0, n_embers=16, n_puffs=7):
    rnd = random.Random(seed)
    sh = sheet(frames, size)
    c = (size - 1) / 2
    ph = [rnd.uniform(0, 6.28) for _ in range(2)]
    R = [r * scale for r in [5, 10, 15, 19, 21, 20, 17, 13, 8, 0]]
    T = [1.35, 1.3, 1.15, 1.0, 0.85, 0.7, 0.55, 0.45, 0.35, 0]
    ember_pal = ember_pal or pal
    embers = [(rnd.uniform(0, 2 * math.pi), rnd.uniform(0.9, 1.6)) for _ in range(n_embers)]
    puffs = [(rnd.uniform(0, 2 * math.pi), rnd.uniform(6, 13) * scale, rnd.uniform(3.5, 5.5) * max(0.6, scale)) for _ in range(n_puffs)]
    for f in range(frames):
        im = Image.new("RGBA", (size, size)); px = im.load()
        cy = c + 4 * scale - f * 0.8 * scale
        if smoke and f >= 4:
            k = (f - 4) / (frames - 4)
            for a, dist, r0 in puffs:
                r = r0 * (0.7 + 0.8 * math.sin(math.pi * min(1, k * 1.1)))
                if f == frames - 1: r *= 0.6
                draw_puff(px, size, c + math.cos(a) * dist * (1 + k * 0.6), cy + math.sin(a) * dist * (0.6 + k * 0.4) - k * 8 * scale, r, *SMOKE[smoke])
        if R[f] > 0:
            for y in range(size):
                for x in range(size):
                    dx, dy = x - c, y - cy
                    d = math.hypot(dx, dy)
                    th = math.atan2(dy, dx)
                    rr = R[f] * (1 + 0.2 * math.sin(5 * th + ph[0]) + 0.1 * math.sin(9 * th + ph[1] + f * 0.7) + 0.3 * max(0, -math.sin(th)))
                    if d > rr: continue
                    v = 1 - d / rr
                    col = quant((v * 0.85 + 0.2) * T[f] + (hsh(x, y, f, 7) - 0.5) * 0.06, pal)
                    if col: px[x, y] = col
        for a, sp in embers:
            dist = 4 * scale + f * 3.2 * sp * scale
            ex = int(round(c + math.cos(a) * dist))
            ey = int(round(cy + math.sin(a) * dist + 0.15 * f * f * scale))
            if 0 <= ex < size and 0 <= ey < size and 1 <= f < frames - 1:
                px[ex, ey] = rgb(ember_pal[4 if f < 4 else 3 if f < 7 else 2])
                if f < 5 and ey + 1 < size: px[ex, ey + 1] = rgb(ember_pal[2])
        sh.paste(im, (f * size, 0))
    return sh

# ---------------------------------------------------------------- water splash
def splash(size=64, frames=10, seed=5, scale=1.0):
    pal = PAL["tidal"]
    rnd = random.Random(seed)
    sh = sheet(frames, size)
    c = (size - 1) / 2
    base = c + 14 * scale
    drops = [(rnd.uniform(-1, 1), rnd.uniform(1.6, 3.2)) for _ in range(22)]
    for f in range(frames):
        im = Image.new("RGBA", (size, size)); px = im.load()
        t = f / (frames - 1)
        # crown: a burst of water that rises then collapses
        h = 30 * scale * math.sin(math.pi * min(1, t * 1.3))
        w = (9 + 13 * t) * scale
        for y in range(size):
            for x in range(size):
                dx = (x - c) / max(1, w)
                dy = (base - y) / max(1, h) if h > 0.5 else 9
                if 0 <= dy <= 1 and abs(dx) <= 1:
                    edge = abs(dx) ** 2 + (dy ** 3) * 0.8
                    if edge <= 1:
                        heat = 1 - edge + (hsh(x, y, f, 3) - 0.5) * 0.08
                        col = quant(heat * (1.2 - 0.6 * t), pal)
                        if col: px[x, y] = col
        # flat ring on the floor
        rr = (6 + 22 * t) * scale
        for x in range(size):
            for y in range(size):
                e = ((x - c) / rr) ** 2 + ((y - base) / (rr * 0.33)) ** 2
                if 0.75 <= e <= 1.0 and t < 0.95:
                    px[x, y] = rgb(pal[3 if t < 0.5 else 2])
        # droplets arcing out and falling
        for vx, vy in drops:
            tt = t * 3
            dxp = c + vx * 18 * scale * tt
            dyp = base - (vy * 9 * tt - 4.5 * tt * tt) * scale
            ix, iy = int(round(dxp)), int(round(dyp))
            if 0 <= ix < size - 1 and 0 <= iy < size - 1 and iy <= base and 0 < f < frames - 1:
                px[ix, iy] = px[ix + 1, iy] = rgb(pal[4])
                px[ix, iy + 1] = px[ix + 1, iy + 1] = rgb(pal[2])
        sh.paste(im, (f * size, 0))
    return sh

# ---------------------------------------------------------------- floor shockwave
def wave(color, w=64, h=24, frames=6):
    sh = Image.new("RGBA", (w * frames, h))
    cx, cy = (w - 1) / 2, (h - 1) / 2
    for f in range(frames):
        im = Image.new("RGBA", (w, h)); px = im.load()
        t = (f + 1) / frames
        rx, ry = (w / 2 - 1) * t, (h / 2 - 1) * t
        thick = 0.22 if f < 3 else 0.14
        for y in range(h):
            for x in range(w):
                e = math.hypot((x - cx) / max(rx, 1), (y - cy) / max(ry, 1))
                if 1 - thick <= e <= 1:
                    if f < frames - 1 or (x + y) % 2 == 0:
                        px[x, y] = rgb(color)
        sh.paste(im, (f * w, 0))
    return sh

# ---------------------------------------------------------------- horn wall shield
def shield(w=14, h=44, frames=4):
    sh = Image.new("RGBA", (w * frames, h))
    pal = ["#8a4a00", "#d48a1a", "#ffcf7a", "#fff0c4"]
    for f in range(frames):
        im = Image.new("RGBA", (w, h)); px = im.load()
        for y in range(h):
            for x in range(w):
                e = ((x - (w - 1) / 2) / (w / 2)) ** 2 + ((y - (h - 1) / 2) / (h / 2)) ** 2
                if e > 1: continue
                if e > 0.78: px[x, y] = rgb(pal[1])
                else:
                    band = (y + f * 3) % 12
                    if band < 2: px[x, y] = rgb(pal[3])
                    elif (x + y) % 3 == 0: px[x, y] = rgb(pal[2])[:3] + (170,)
                    else: px[x, y] = rgb(pal[2])[:3] + (90,)
        sh.paste(im, (f * w, 0))
    return sh

# ---------------------------------------------------------------- spark star
def sparkle(size=24, frames=6):
    pal = PAL["gold"]
    sh = sheet(frames, size)
    c = (size - 1) / 2
    for f in range(frames):
        im = Image.new("RGBA", (size, size)); px = im.load()
        L = [3, 7, 10, 11, 9, 5][f]
        for i in range(-L, L + 1):
            for (x, y) in [(c + i, c), (c, c + i)]:
                col = pal[4] if abs(i) < 2 else pal[3] if abs(i) < L * 0.6 else pal[2]
                px[int(x), int(y)] = rgb(col)
            if abs(i) < L * 0.55:
                for (x, y) in [(c + i, c + i), (c + i, c - i)]:
                    px[int(x), int(y)] = rgb(pal[2])
        sh.paste(im, (f * size, 0))
    return sh

# ---------------------------------------------------------------- one small flickering flame
def small_flame(pal, w=14, h=20, frames=6):
    sh = Image.new("RGBA", (w * frames, h))
    cx = (w - 1) / 2
    for f in range(frames):
        ph = 2 * math.pi * f / frames
        im = Image.new("RGBA", (w, h)); px = im.load()
        top = 2 + 2 * (0.5 + 0.5 * math.sin(ph))
        sway = 1.4 * math.sin(ph + 1)
        for y in range(h):
            for x in range(w):
                ty = (y - top) / (h - 1 - top)            # 0 at the tip, 1 at the base
                if ty < 0: continue
                half = (w / 2 - 1) * (math.sin(ty * math.pi * 0.62) ** 1.3)
                if ty > 0.8: half *= 1 - ((ty - 0.8) / 0.2) ** 2 * 0.55  # rounded bottom
                dx = x - (cx + sway * (1 - ty))
                if abs(dx) > half: continue
                heat = (1 - abs(dx) / max(half, 0.5)) * 0.7 + ty * 0.45
                col = quant(heat + (hsh(x, y, f) - 0.5) * 0.05, pal, cut=0.1)
                if col: px[x, y] = col
        sh.paste(im, (f * w, 0))
    return sh


# ---------------------------------------------------------------- water: a swirling current around the ball
WATER = ["#082a6a", "#1450c8", "#2f8cff", "#7fd0ff", "#eaf8ff"]
def put(px, size, x, y, col, h=None):
    x, y = int(round(x)), int(round(y))
    if 0 <= x < size and 0 <= y < (h or size): px[x, y] = col
def water_ring(size, length, frames=8, rb=11.5, seed=1):
    rnd = random.Random(seed)
    sh = sheet(frames, size)
    c = (size - 1) / 2
    T = 2.5 + length * 0.75                       # how thick the water band is
    drops = [(rnd.uniform(0, 2 * math.pi), rnd.uniform(0, 1)) for _ in range(5 + int(length))]
    for f in range(frames):
        ph = 2 * math.pi * f / frames
        im = Image.new("RGBA", (size, size)); px = im.load()
        for y in range(size):
            for x in range(size):
                dx, dy = x - c, y - c
                r = math.hypot(dx, dy)
                if r < rb - 3: continue                                     # tucks just under the ball's edge: no gap
                th = math.atan2(dy, dx)
                rout = rb + T * (0.78 + 0.16 * math.sin(4 * th - ph) + 0.08 * math.sin(7 * th + 2 * ph))
                if r > rout: continue
                depth = (r - (rb - 3)) / max(1, rout - (rb - 3))          # 0 inner .. 1 outer edge
                flow = math.sin(3 * th - 2 * ph + depth * 3.2)            # spiralling currents
                lit = -(dx + dy) / (r + 0.01) * 0.5                        # light from the top-left
                v = 0.45 + 0.25 * flow + 0.25 * lit - 0.2 * depth
                idx = 0 if v < 0.2 else 1 if v < 0.45 else 2 if v < 0.7 else 3
                if depth > 0.82: idx = max(idx, 3) if flow > 0.3 else 1   # bright crest on the swell, darker trough
                if flow > 0.86 and depth > 0.35: idx = 4                  # foam streaks
                if r < rb + 0.6: idx = max(idx, 2)                         # bright water right against the ball
                px[x, y] = rgb(WATER[idx])
        # droplets flung off the spin
        for i, (a, off) in enumerate(drops):
            t = (f / frames + off) % 1
            ang = a + ph * 0.5 + t * 0.8
            rr = rb + T + 1 + t * (length * 1.6 + 4)
            dx, dy = math.cos(ang) * rr, math.sin(ang) * rr + t * t * 4
            if t < 0.8:
                put(px, size, c + dx, c + dy, rgb(WATER[4]))
                put(px, size, c + dx + 1, c + dy, rgb(WATER[3]))
                put(px, size, c + dx, c + dy + 1, rgb(WATER[2]))
        sh.paste(im, (f * size, 0))
    return sh

# ---------------------------------------------------------------- electricity: crackling bolts
VOLT = ["#1a2a9a", "#3f7bff", "#8fe0ff", "#fff27a", "#ffffff"]
def bolt(px, size, x, y, ang, length, rnd, fork=True, width=1):
    pts = [(x, y)]
    step = 1.6
    n = max(2, int(length / step))
    for i in range(n):
        ang += rnd.uniform(-0.6, 0.6)
        x += math.cos(ang) * step; y += math.sin(ang) * step
        pts.append((x, y))
        if fork and i == n // 2 and rnd.random() < 0.6:
            bolt(px, size, x, y, ang + rnd.choice((-0.9, 0.9)), length * 0.45, rnd, fork=False)
    # fill in the path pixel by pixel so the bolt is one solid line
    line = []
    for k in range(len(pts) - 1):
        (ax, ay), (bx, by) = pts[k], pts[k + 1]
        m = max(1, int(max(abs(bx - ax), abs(by - ay)) * 2))
        for j in range(m): line.append((ax + (bx - ax) * j / m, ay + (by - ay) * j / m, k))
    for bx, by, k in line:                                   # blue glow round a white-hot core
        for ox, oy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            xx, yy = int(round(bx + ox)), int(round(by + oy))
            if 0 <= xx < size and 0 <= yy < size and px[xx, yy][3] == 0: px[xx, yy] = rgb(VOLT[1 if k > n * 0.7 else 2])
    for bx, by, k in line:
        put(px, size, bx, by, rgb(VOLT[4] if k < n * 0.6 else VOLT[3]))
        if width > 1: put(px, size, bx + 1, by, rgb(VOLT[4]))
def volt_ring(size, length, frames=8, rb=11.5, seed=1):
    sh = sheet(frames, size)
    c = (size - 1) / 2
    nb = 2 + int(length / 2.5)
    for f in range(frames):
        rnd = random.Random(seed * 100 + f)
        im = Image.new("RGBA", (size, size)); px = im.load()
        # a thin crackling halo hugging the ball
        for y in range(size):
            for x in range(size):
                r = math.hypot(x - c, y - c)
                if rb - 1.2 <= r <= rb + 1.6:
                    th = math.atan2(y - c, x - c)
                    w = math.sin(9 * th + f * 2.1) + math.sin(13 * th - f * 1.3)
                    if w > -0.6: px[x, y] = rgb(VOLT[2] if w > 0.8 else VOLT[1])
        for b in range(nb):                                  # bolts jumping off it, new ones every frame
            a = rnd.uniform(0, 2 * math.pi)
            bolt(px, size, c + math.cos(a) * (rb + 1), c + math.sin(a) * (rb + 1), a, rnd.uniform(0.9, 1.6) * (length + 3), rnd, fork=length > 4)
        for _ in range(3):                                   # loose sparks
            a = rnd.uniform(0, 2 * math.pi); rr = rb + rnd.uniform(2, length + 6)
            put(px, size, c + math.cos(a) * rr, c + math.sin(a) * rr, rgb(VOLT[3]))
        sh.paste(im, (f * size, 0))
    return sh

def volt_boom(size=64, frames=10, seed=29, scale=1.0):
    sh = sheet(frames, size)
    c = (size - 1) / 2
    core = [3, 7, 9, 8, 6, 4, 2, 0, 0, 0]
    reach = [0, 12, 20, 26, 28, 24, 18, 0, 0, 0]
    for f in range(frames):
        rnd = random.Random(seed * 37 + f)
        im = Image.new("RGBA", (size, size)); px = im.load()
        R = core[f] * scale
        if R > 0:
            for y in range(size):
                for x in range(size):
                    d = math.hypot(x - c, y - c)
                    if d <= R: px[x, y] = rgb(VOLT[4] if d < R * 0.5 else VOLT[3] if d < R * 0.8 else VOLT[2])
        L = reach[f] * scale
        if L > 0:
            for b in range(8):
                a = b * math.pi / 4 + rnd.uniform(-0.35, 0.35)
                bolt(px, size, c + math.cos(a) * R * 0.8, c + math.sin(a) * R * 0.8, a, L * rnd.uniform(0.7, 1.0), rnd, fork=True, width=2 if f < 3 and scale >= 1 else 1)
        if f >= 3:                                            # sparks scattering as it fades
            for k in range(14):
                a = k * 2 * math.pi / 14 + seed
                rr = (8 + (f - 3) * 4.5) * scale * (0.8 + 0.4 * ((k * 7) % 5) / 5)
                if f < frames - 1:
                    put(px, size, c + math.cos(a) * rr, c + math.sin(a) * rr + (f - 3) * 0.8, rgb(VOLT[3] if f < 7 else VOLT[2]))
        sh.paste(im, (f * size, 0))
    return sh

# ---------------------------------------------------------------- water: a crown splash
def crown_splash(size=64, frames=10, seed=5, scale=1.0):
    """A crown splash seen from the side: a ring wall of water flaring up and out with spiky
    foam tips, then a jet shooting up the middle, droplets everywhere and ripples on the floor."""
    rnd = random.Random(seed)
    sh = sheet(frames, size)
    c = (size - 1) / 2
    base = c + 16 * scale
    spikes = [(k * 2 * math.pi / 9 + rnd.uniform(-0.2, 0.2), rnd.uniform(0.6, 1.0)) for k in range(9)]
    drops = [(rnd.uniform(-1, 1), rnd.uniform(1.8, 3.4), rnd.choice((1, 2))) for _ in range(16)]
    def seg(px, x0, y0, x1, y1, cols, th=1):
        m = max(1, int(max(abs(x1 - x0), abs(y1 - y0)) * 2))
        for j in range(m + 1):
            f_ = j / m
            col = cols[min(len(cols) - 1, int(f_ * len(cols)))]
            for o in range(th): put(px, size, x0 + (x1 - x0) * f_ + o, y0 + (y1 - y0) * f_, rgb(col))
    for f in range(frames):
        im = Image.new("RGBA", (size, size)); px = im.load()
        t = f / (frames - 1)
        H = 18 * scale * math.sin(math.pi * min(1, t * 1.5))       # rim height
        Rb = (5 + 10 * t) * scale                                   # wall foot radius
        Rr = (8 + 16 * t) * scale                                   # rim radius (flares out)
        if H > 1:
            # walls: back half first (darker), then the front half over it (lighter)
            for front in (False, True):
                for k in range(160):
                    a = 2 * math.pi * k / 160
                    if (math.sin(a) > 0) != front: continue
                    spk = 0
                    for sa, sl in spikes:
                        d = abs((a - sa + math.pi) % (2 * math.pi) - math.pi)
                        if d < 0.22: spk = max(spk, (1 - d / 0.22) * sl * 6 * scale * min(1, t * 2.5))
                    x0, y0 = c + math.cos(a) * Rb, base + math.sin(a) * Rb * 0.3
                    x1, y1 = c + math.cos(a) * Rr, base - H + math.sin(a) * Rr * 0.3 - spk
                    lit = -math.cos(a) * 0.5
                    cols = ([WATER[1], WATER[2], WATER[3]] if front else [WATER[0], WATER[1], WATER[2]])
                    if lit > 0.2 and front: cols = [WATER[2], WATER[3], WATER[3]]
                    seg(px, x0, y0, x1, y1, cols + [WATER[4]])
        # the jet: a column of water that shoots up the middle once the crown falls back
        if 0.35 < t < 0.95:
            jt = (t - 0.35) / 0.6
            jh = 24 * scale * math.sin(math.pi * jt)
            jw = max(1, int(2 * scale))
            cx0 = int(c)
            for y in range(int(base - jh), int(base)):
                for o in range(-jw, jw + 1):
                    px[cx0 + o, y] = rgb(WATER[4] if o == -jw else WATER[3] if o <= 0 else WATER[2])
            top = int(base - jh) - 3
            for o in range(-jw - 1, jw + 2):                       # a fat drop on top
                for oy in range(0, 3):
                    if 0 <= top + oy < size: px[cx0 + o, top + oy] = rgb(WATER[4] if o < 0 and oy == 0 else WATER[3])
        # ripple rings spreading on the floor
        for delay in (0.0, 0.3):
            tt = t - delay
            if tt <= 0 or tt > 0.95: continue
            rr = (6 + 24 * tt) * scale
            for x in range(size):
                for y in range(size):
                    e = ((x - c) / rr) ** 2 + ((y - base) / (rr * 0.3)) ** 2
                    if 0.78 <= e <= 1.0 and px[x, y][3] == 0: px[x, y] = rgb(WATER[3 if tt < 0.5 else 2])
        # chunky droplets arcing out
        for vx, vy, sz in drops:
            tt = t * 3
            dxp = c + vx * 20 * scale * tt
            dyp = base - 10 * scale - (vy * 9 * tt - 4.5 * tt * tt) * scale
            if 0 < f < frames - 1 and dyp <= base:
                for ox in range(sz + 1):
                    for oy in range(sz + 1):
                        put(px, size, dxp + ox, dyp + oy, rgb(WATER[4] if ox + oy == 0 else WATER[2] if ox + oy < sz + 1 else WATER[1]))
        sh.paste(im, (f * size, 0))
    return sh

# ---------------------------------------------------------------- little status badges: a water drop, a spark
def small_drop(w=14, h=20, frames=6):
    sh = Image.new("RGBA", (w * frames, h))
    cx = (w - 1) / 2
    for f in range(frames):
        im = Image.new("RGBA", (w, h)); px = im.load()
        bob = round(1.5 * math.sin(2 * math.pi * f / frames))
        for y in range(h):
            for x in range(w):
                yy = y - 3 - bob
                if yy < 0: continue
                # teardrop: a point on top, round below
                r = 5.2
                cy = 10
                if yy < cy: half = r * (yy / cy) ** 1.2
                else: half = math.sqrt(max(0, r * r - (yy - cy) ** 2))
                dx = x - cx
                if abs(dx) > half: continue
                v = 0.55 - dx / 10 - (yy - 8) / 22
                idx = 3 if v > 0.75 else 2 if v > 0.45 else 1
                px[x, y] = rgb(WATER[idx])
        put(px, w, cx - 2, 10 + bob, rgb(WATER[4])); put(px, w, cx - 2, 11 + bob, rgb(WATER[4]))
        sh.paste(im, (f * w, 0))
    return sh
def small_spark(w=14, h=20, frames=6):
    sh = Image.new("RGBA", (w * frames, h))
    for f in range(frames):
        rnd = random.Random(500 + f)
        im = Image.new("RGBA", (w, h)); px = im.load()
        # a zig-zag bolt that re-strikes every frame
        x, y = w / 2 + rnd.uniform(-2, 2), 1
        pts = []
        while y < h - 2:
            pts.append((x, y))
            x += rnd.choice((-2, 2)) * 0.8; y += 2.2
        for bx, by in pts:
            for ox, oy in ((1, 0), (-1, 0)): put(px, w, bx + ox, by, rgb(VOLT[1]))
        for k in range(len(pts) - 1):
            (ax, ay), (bx, by) = pts[k], pts[k + 1]
            for s_ in range(4):
                put(px, w, ax + (bx - ax) * s_ / 4, ay + (by - ay) * s_ / 4, rgb(VOLT[4] if f % 2 == 0 else VOLT[3]))
        sh.paste(im, (f * w, 0))
    return sh

# ---------------------------------------------------------------- ability buffs drawn on the court
def net_thorns(w=16, h=96, frames=4):
    """Thorny vines winding up the net (Thorn Wall)."""
    G = ["#123d14", "#1f6a22", "#2f9a34", "#5fd35f"]
    sh = Image.new("RGBA", (w * frames, h))
    for f in range(frames):
        im = Image.new("RGBA", (w, h)); px = im.load()
        for strand, ph0 in enumerate((0.0, 2.6)):
            pts = []
            for y in range(h):
                x = w / 2 + (w / 2 - 3) * math.sin(y / 7.0 + ph0 + f * 0.35)
                pts.append((x, y))
            for y, (x, _) in enumerate(pts):
                put(px, w, x - 1, y, rgb(G[0]), h); put(px, w, x, y, rgb(G[1 + strand]), h); put(px, w, x + 1, y, rgb(G[0]), h)
            for y in range(4 + strand * 5, h - 2, 9):                     # thorns
                x = pts[y][0]
                side = 1 if (y // 9) % 2 else -1
                put(px, w, x + side * 2, y - 1, rgb("#e8e0b0"), h); put(px, w, x + side * 3, y - 2, rgb("#fff8d8"), h)
            for y in range(8 + strand * 3, h - 4, 17):                    # little leaves
                x = pts[y][0]
                for dx, dy in ((2, 0), (3, 0), (3, -1), (4, -1), (2, 1)):
                    put(px, w, x - dx if strand else x + dx, y + dy, rgb(G[3] if dx < 4 else G[2]), h)
        sh.paste(im, (f * w, 0))
    return sh

def net_ice(w=20, h=96, frames=4, frost=False):
    """A wall of ice along the net (Glacier) / a crust of frost crystals (Cold Snap)."""
    I = ["#2a5aa0", "#6ab0f0", "#bfe8ff", "#ffffff"]
    rnd = random.Random(31 if not frost else 37)
    cx = (w - 1) / 2
    core = 3.2 if not frost else 1.2                       # half-width of the solid ice column
    shards = []
    y = 2
    while y < h - 2:
        side = rnd.choice((-1, 1))
        shards.append((y, side, rnd.uniform(3, w / 2 - 1) if not frost else rnd.uniform(2, w / 2 - 2), rnd.uniform(1.5, 3) if not frost else 1.0))
        y += rnd.randint(3, 6) if not frost else rnd.randint(2, 4)
    sh = Image.new("RGBA", (w * frames, h))
    for f in range(frames):
        im = Image.new("RGBA", (w, h)); px = im.load()
        for y in range(h):                                  # the column
            wob = core + 0.8 * math.sin(y / 5.0)
            for x in range(w):
                dx = x - cx
                if abs(dx) <= wob:
                    px[x, y] = rgb(I[3] if dx < -wob + 1 else I[2] if dx < 0 else I[1])
        for y0, side, L, thick in shards:                  # crystals sticking out, pointing up and away
            for k in range(int(L)):
                x = cx + side * (core + k)
                yy = y0 - k * 0.6
                t = thick * (1 - k / L)
                for oy in range(-int(t) - 1, int(t) + 1):
                    col = I[0] if oy == -int(t) - 1 or oy == int(t) else (I[3] if oy < 0 else I[2])
                    put(px, w, x, yy + oy, rgb(col), h)
        for x in range(w):                                  # dark outline left/right edges
            for y in range(h):
                if px[x, y][3] and (x == 0 or not px[x - 1, y][3] or x == w - 1 or not px[x + 1, y][3]):
                    px[x, y] = rgb(I[0])
        gy = (f * h // frames + 10) % h                     # a glint sliding down
        for y in range(gy, min(h, gy + 3)):
            for x in range(w):
                if px[x, y][3] and px[x, y][:3] != rgb(I[0])[:3]: px[x, y] = rgb(I[3])
        sh.paste(im, (f * w, 0))
    return sh

def snow_pile(w=64, h=18, frames=4):
    """A snowdrift across a row (Snowdrift)."""
    S = ["#6a88b8", "#a8c8ec", "#e4f2ff", "#ffffff"]
    rnd = random.Random(41)
    bumps = [(rnd.uniform(4, w - 4), rnd.uniform(4, 7)) for _ in range(7)]
    sh = Image.new("RGBA", (w * frames, h))
    for f in range(frames):
        im = Image.new("RGBA", (w, h)); px = im.load()
        for x in range(w):
            top = h - 3 - max([b[1] * math.exp(-((x - b[0]) / 7) ** 2) for b in bumps] + [0]) - 2 * math.sin(math.pi * x / (w - 1))
            for y in range(int(top), h):
                d = y - top
                px[x, y] = rgb(S[0] if y >= h - 2 else S[3] if d < 1.5 else S[2] if d < 4 else S[1])
        for k in range(3):                                                  # twinkles
            x = int((k * 23 + f * 7) % (w - 6)) + 3
            top = min(y for y in range(h) if px[x, y][3]) if any(px[x, y][3] for y in range(h)) else h - 4
            put(px, w, x, top + 1, rgb("#bff0ff"))
        sh.paste(im, (f * w, 0))
    return sh

def volt_tile(seed, w=56, h=56):
    """A tile of little floor sparks for Rising Voltage (two tiles flicker in turn)."""
    rnd = random.Random(seed)
    im = Image.new("RGBA", (w, h)); px = im.load()
    for _ in range(2):
        x, y = rnd.uniform(6, w - 12), rnd.uniform(6, h - 10)
        pts = [(x, y)]
        for k in range(5):  # a short zig-zag along the floor
            x += rnd.uniform(2, 4); y += rnd.choice([-3, 3]) * rnd.uniform(0.6, 1)
            pts.append((x, y))
        for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
            n = int(max(abs(x1 - x0), abs(y1 - y0)) * 2) + 1
            for i in range(n + 1):
                xx, yy = int(round(x0 + (x1 - x0) * i / n)) % w, int(round(y0 + (y1 - y0) * i / n)) % h
                for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    q = ((xx + dx) % w, (yy + dy) % h)
                    if px[q][3] == 0: px[q] = (255, 200, 40, 110)
                px[xx, yy] = rgb("#fffbe0")
    return im

def ice_floe(w=44, h=16, frames=4):
    """A slab of ice floating on the court (Ice Floe)."""
    I = ["#2a5aa0", "#6ab0f0", "#bfe8ff", "#ffffff"]
    sh = Image.new("RGBA", (w * frames, h))
    for f in range(frames):
        im = Image.new("RGBA", (w, h)); px = im.load()
        bob = 1 if f in (1, 2) else 0
        cx, cy = (w - 1) / 2, 6 + bob
        for y in range(h):
            for x in range(w):
                e = ((x - cx) / (w / 2 - 1)) ** 2 + ((y - cy) / 4.5) ** 2
                if e <= 1: px[x, y] = rgb(I[3] if e < 0.25 and x < cx else I[2] if e < 0.7 else I[1])
                elif ((x - cx) / (w / 2 - 1)) ** 2 + ((y - cy - 2.5) / 4.5) ** 2 <= 1 and y > cy: px[x, y] = rgb(I[0])
        for y in range(h):                                                  # ripples around it
            for x in range(w):
                e = ((x - cx) / (w / 2 + 1)) ** 2 + ((y - cy - 3) / 5.5) ** 2
                if 0.92 <= e <= 1.08 and px[x, y][3] == 0 and (x + f) % 3: px[x, y] = rgb("#4fc3ff")
        sh.paste(im, (f * w, 0))
    return sh

def hypno(size=24, frames=8):
    """A spinning hypnotic spiral (Hypnotic Wings)."""
    P = ["#3a0a6a", "#8a3ae0", "#d08aff", "#ffffff"]
    sh = sheet(frames, size)
    c = (size - 1) / 2
    for f in range(frames):
        im = Image.new("RGBA", (size, size)); px = im.load()
        for y in range(size):
            for x in range(size):
                dx, dy = x - c, y - c
                r = math.hypot(dx, dy)
                if r > c: continue
                a = math.atan2(dy, dx) + 2 * math.pi * f / frames
                band = (r * 0.55 - a / math.pi) % 2
                px[x, y] = rgb(P[2] if band < 0.9 else P[1]) if r < c - 1 else rgb(P[0])
        sh.paste(im, (f * size, 0))
    return sh

def spiral(frames=4):
    """A tiny spinning spiral that drifts off a mesmerized blocker (Hypnotic Wings)."""
    A = ["..#####..",
         ".#.....#.",
         "#..###..#",
         "#.#...#.#",
         "#.#.#.#.#",
         "#.#..##.#",
         "#..#....#",
         ".#..####.",
         "..#......"]
    n = len(A); sh = sheet(frames, n)
    base = Image.new("RGBA", (n, n)); px = base.load()
    for y, row in enumerate(A):
        for x, ch in enumerate(row):
            if ch == "#": px[x, y] = rgb("#c46aff" if (x + y) % 3 else "#f4dcff")
    for y in range(n):  # baked dark outline (cheaper than a CSS drop-shadow on every spiral)
        for x in range(n):
            if px[x, y][3] == 0 and any(0 <= x + dx < n and 0 <= y + dy < n and A[y + dy][x + dx] == "#" for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                px[x, y] = rgb("#3a0a6a")
    for f in range(frames):
        im = base.rotate(-90 * f)
        sh.paste(im, (f * n, 0))
    return sh

def save(img, name): img.save(os.path.join(OUT, name + ".png"))

if __name__ == "__main__":
    # flame rings: one per ability color, 3 sizes (momentum tiers)
    for name in ["fire", "hot", "shadow", "toxic", "seed", "lantern", "ice"]:
        for tier, (size, length) in enumerate([(48, 3.2), (60, 6.0), (72, 8.6)], start=1):
            save(flame_ring(PAL[name], size, length, seed=tier), f"ring_{name}_{tier}")
    # water swirls and crackling electricity instead of blue flames
    for tier, (size, length) in enumerate([(48, 3.2), (60, 6.0), (72, 8.6)], start=1):
        save(water_ring(size, length, seed=tier), f"ring_tidal_{tier}")
        save(volt_ring(size, length, seed=tier), f"ring_volt_{tier}")
    # big impacts
    save(burst(PAL["fire"], smoke="gray"), "boom_fire")
    save(burst(PAL["shadow"], smoke="purple", seed=7), "boom_shadow")
    save(burst(PAL["toxic"], smoke="purple", ember_pal=PAL["toxic"], seed=11), "boom_toxic")
    save(burst(PAL["seed"], smoke=None, seed=13, n_embers=24), "boom_seed")
    save(burst(PAL["lantern"], smoke="purple", ember_pal=PAL["shadow"], seed=17), "boom_lantern")
    save(crown_splash(), "boom_tidal")
    save(burst(PAL["ice"], smoke=None, ember_pal=PAL["ice"], seed=23, n_embers=22), "boom_ice")
    save(volt_boom(), "boom_volt")
    save(sparkle(), "sparkle")
    # small bursts for ability activations, digs and blocks (32px)
    for name, pal, smk in [("fire", "fire", "gray"), ("shadow", "shadow", "purple"), ("toxic", "toxic", "purple"),
                           ("seed", "seed", None), ("lantern", "lantern", None), ("ghost", "shadow", None),
                           ("dust", "dust", "dust"), ("gold", "gold", None), ("ice", "ice", None)]:
        save(burst(PAL[pal], size=32, scale=0.5, smoke=smk, n_embers=8, n_puffs=4, seed=21), f"puff_{name}")
    save(crown_splash(size=32, scale=0.5), "puff_tidal")
    save(volt_boom(size=32, scale=0.5), "puff_volt")
    # floor shockwaves
    for name, col in [("white", "#ffffff"), ("gold", "#ffcc33"), ("orange", "#ff7a1a"), ("purple", "#b14dff"),
                      ("blue", "#4fc3ff"), ("green", "#5fd35f"), ("toxic", "#9dff5a")]:
        save(wave(col), f"wave_{name}")
    save(shield(), "shield")
    for name in ["fire", "shadow", "toxic", "seed", "lantern", "gold", "ice"]:
        save(small_flame(PAL[name]), f"flame_{name}")
    save(small_drop(), "flame_tidal")
    # ability buffs on the court
    save(net_thorns(), "buff_thorns")
    save(net_ice(), "buff_glacier")
    save(net_ice(w=14, frost=True), "buff_frost")
    save(snow_pile(), "buff_snow")
    save(snow_pile(frames=1), "buff_snow_tile")
    save(ice_floe(), "buff_floe")
    save(hypno(), "buff_hypno")
    save(spiral(), "buff_spiral")
    save(small_spark(), "flame_volt")
    save(volt_tile(7), "buff_volt_a")
    save(volt_tile(23), "buff_volt_b")
    print("done", len(os.listdir(OUT)), "files")
