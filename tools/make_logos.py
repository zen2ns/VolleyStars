# Team logos: 24x24 pixel icons in assets/logos (white, with light-grey shading and a dark outline;
# the logo card behind them takes the team colour).
#   python3 tools/make_logos.py
# Each logo is drawn as shapes on a 24x24 mask (no anti-aliasing): BODY (white), SHADE (grey), LINE (dark detail).
# Then every logo gets the same finish: a dark outline all round, and a soft grey rim on its lower-right
# edge so it looks lit from the top-left.
import math, os
from PIL import Image, ImageDraw

OUT = os.path.join(os.path.dirname(__file__), "..", "assets/logos")
N = 24
BODY, LINE, SHADE = 1, 2, 3
COL = {BODY: (255, 255, 255, 255), SHADE: (196, 208, 228, 255), LINE: (26, 26, 46, 255)}

def star_pts(cx, cy, R, r, n=5, rot=-90):
    pts = []
    for i in range(n * 2):
        a = math.radians(rot + i * 180 / n)
        rad = R if i % 2 == 0 else r
        pts.append((cx + rad * math.cos(a), cy + rad * math.sin(a)))
    return pts

def rot_ellipse(cx, cy, a, b, ang, steps=48):
    t = math.radians(ang)
    return [(cx + a * math.cos(s) * math.cos(t) - b * math.sin(s) * math.sin(t),
             cy + a * math.cos(s) * math.sin(t) + b * math.sin(s) * math.cos(t)) for s in (2 * math.pi * k / steps for k in range(steps))]

def L(d, pts, w=1, c=LINE): d.line(pts, fill=c, width=w)

LOGOS = {}
def logo(fn): LOGOS[fn.__name__] = fn; return fn

@logo
def star(d):
    d.polygon(star_pts(11.5, 12.6, 11.2, 4.8), fill=BODY)

@logo
def flame(d):
    d.polygon([(12, 1), (15, 6), (18, 5), (20, 11), (21, 15), (19, 20), (15, 22), (9, 22), (5, 20), (3, 15), (4, 10), (7, 12), (8, 7), (10, 5)], fill=BODY)
    d.polygon([(12, 10), (15, 14), (16, 18), (13, 21), (10, 21), (8, 18), (9, 15), (11, 15)], fill=SHADE)

@logo
def wave(d):
    for row, y0 in enumerate((5, 11, 17)):
        pts = [(x, y0 + 1.6 * math.sin(x / 2.4 + row * 1.2)) for x in range(2, 22)]
        L(d, pts, 2, BODY)

@logo
def bolt(d):
    d.polygon([(15, 0), (4, 13), (10, 13), (7, 23), (20, 9), (13, 9), (17, 0)], fill=BODY)

@logo
def leaf(d):
    d.polygon(rot_ellipse(13, 10, 10, 5.5, -45), fill=BODY)
    L(d, [(4, 21), (17, 6)])
    L(d, [(9, 15), (7, 11)]); L(d, [(12, 12), (11, 8)]); L(d, [(10, 14), (14, 15)]); L(d, [(13, 11), (17, 12)])
    L(d, [(2, 22), (5, 19)], 2, BODY)

@logo
def crown(d):
    d.polygon([(2, 7), (7, 13), (12, 3), (17, 13), (22, 7), (20, 19), (4, 19)], fill=BODY)
    d.rectangle((4, 17, 20, 20), fill=SHADE)
    for x in (7, 12, 17): d.rectangle((x - 1, 17, x, 18), fill=LINE)
    for x, y in ((2, 6), (12, 2), (22, 6)): d.rectangle((x - 1, y - 1, x, y), fill=BODY)

@logo
def skull(d):
    d.ellipse((3, 1, 20, 17), fill=BODY)
    d.rectangle((7, 13, 16, 21), fill=BODY)
    d.ellipse((6, 7, 10, 12), fill=LINE); d.ellipse((13, 7, 17, 12), fill=LINE)
    d.polygon([(11, 12), (12, 12), (13, 15), (10, 15)], fill=LINE)
    for x in (9, 12, 15): L(d, [(x - 1, 18), (x - 1, 21)])

@logo
def sun(d):
    for k in range(8):
        a = math.radians(k * 45)
        x1, y1 = 11.5 + 7 * math.cos(a), 11.5 + 7 * math.sin(a)
        x2, y2 = 11.5 + 11 * math.cos(a), 11.5 + 11 * math.sin(a)
        L(d, [(x1, y1), (x2, y2)], 3, BODY)
    d.ellipse((5, 5, 18, 18), fill=BODY)
    d.ellipse((8, 8, 15, 15), fill=SHADE)

@logo
def moon(d):
    d.ellipse((2, 2, 21, 21), fill=BODY)
    d.ellipse((8, -1, 24, 16), fill=0)
    d.rectangle((6, 11, 7, 12), fill=SHADE); d.rectangle((9, 16, 10, 17), fill=SHADE)
    for x, y in ((18, 18), (20, 14)): d.rectangle((x, y, x, y), fill=BODY)

@logo
def heart(d):
    d.ellipse((1, 3, 12, 14), fill=BODY); d.ellipse((11, 3, 22, 14), fill=BODY)
    d.polygon([(2, 11), (21, 11), (11.5, 21)], fill=BODY)
    d.rectangle((5, 6, 6, 7), fill=SHADE)

@logo
def shield(d):
    d.polygon([(3, 2), (20, 2), (20, 12), (17, 17), (12, 21), (11, 21), (6, 17), (3, 12)], fill=BODY)
    d.polygon([(12, 2), (20, 2), (20, 11), (12, 11)], fill=SHADE)
    d.polygon([(3, 11), (11, 11), (11, 21), (6, 17), (3, 12)], fill=SHADE)
    L(d, [(11, 3), (11, 20)]); L(d, [(4, 11), (19, 11)])

@logo
def snowflake(d):
    for k in range(3):
        a = math.radians(90 + k * 60)
        L(d, [(11.5 - 10 * math.cos(a), 11.5 - 10 * math.sin(a)), (11.5 + 10 * math.cos(a), 11.5 + 10 * math.sin(a))], 2, BODY)
    for k in range(6):
        a = math.radians(90 + k * 60)
        mx, my = 11.5 + 6 * math.cos(a), 11.5 + 6 * math.sin(a)
        for s in (-1, 1):
            b = a + s * math.radians(45)
            L(d, [(mx, my), (mx + 3 * math.cos(b), my + 3 * math.sin(b))], 1, BODY)
    d.ellipse((9, 9, 14, 14), fill=BODY)


@logo
def beetle(d):
    d.ellipse((5, 6, 18, 22), fill=BODY)
    d.ellipse((8, 2, 15, 9), fill=BODY)
    L(d, [(11.5, 8), (11.5, 21)])
    L(d, [(6, 9), (17, 9)])
    for x, y in ((8, 12), (14, 12), (8, 17), (14, 17)): d.ellipse((x - 1, y - 1, x + 1, y + 1), fill=SHADE)
    for y in (11, 15, 19):
        L(d, [(5, y), (2, y - 1)], 1, BODY); L(d, [(18, y), (21, y - 1)], 1, BODY)
    L(d, [(10, 3), (8, 0)], 1, BODY); L(d, [(13, 3), (15, 0)], 1, BODY)

@logo
def castle(d):
    d.rectangle((3, 8, 20, 22), fill=BODY)
    for x in (3, 8, 13, 18): d.rectangle((x, 4, x + 2, 8), fill=BODY)
    d.rectangle((9, 14, 14, 22), fill=LINE); d.ellipse((9, 12, 14, 17), fill=LINE)
    d.rectangle((5, 11, 6, 13), fill=LINE); d.rectangle((17, 11, 18, 13), fill=LINE)
    d.rectangle((3, 19, 8, 22), fill=SHADE); d.rectangle((15, 19, 20, 22), fill=SHADE)

@logo
def drop(d):
    d.ellipse((4, 8, 19, 23), fill=BODY)
    d.polygon([(11.5, 0), (4.5, 14), (18.5, 14)], fill=BODY)
    d.rectangle((7, 13, 8, 17), fill=SHADE); d.rectangle((9, 18, 10, 19), fill=SHADE)

@logo
def eye(d):
    d.polygon([(1, 12), (5, 7), (11, 5), (17, 7), (22, 12), (17, 17), (11, 19), (5, 17)], fill=BODY)
    d.ellipse((7, 7, 16, 16), fill=SHADE)
    d.ellipse((9, 9, 14, 14), fill=LINE)
    d.rectangle((10, 9, 11, 10), fill=BODY)

@logo
def fish(d):
    d.ellipse((2, 5, 17, 19), fill=BODY)
    d.polygon([(15, 12), (22, 5), (22, 19)], fill=BODY)
    d.polygon([(7, 5), (11, 2), (13, 6)], fill=BODY)
    d.ellipse((5, 9, 8, 12), fill=LINE)
    d.arc((7, 7, 15, 17), 300, 60, fill=LINE)
    for x in (11, 13): d.rectangle((x, 14, x, 15), fill=SHADE)

@logo
def fox(d):
    d.polygon([(2, 1), (8, 6), (15, 6), (21, 1), (21, 10), (18, 16), (12, 21), (11, 21), (5, 16), (2, 10)], fill=BODY)
    d.polygon([(4, 3), (7, 6), (4, 8)], fill=SHADE); d.polygon([(19, 3), (16, 6), (19, 8)], fill=SHADE)
    d.polygon([(2, 12), (8, 14), (11, 20), (5, 16)], fill=SHADE); d.polygon([(21, 12), (15, 14), (12, 20), (18, 16)], fill=SHADE)
    d.rectangle((7, 10, 8, 11), fill=LINE); d.rectangle((15, 10, 16, 11), fill=LINE)
    d.polygon([(10, 16), (13, 16), (11.5, 18)], fill=LINE)

@logo
def mountain(d):
    d.polygon([(1, 21), (9, 6), (13, 12), (16, 8), (22, 21)], fill=SHADE)
    d.polygon([(9, 6), (12, 11), (10, 10), (8, 12), (6.5, 10.5)], fill=BODY)
    d.polygon([(16, 8), (19, 13.5), (17, 12.5), (15, 13.5), (14, 11.5)], fill=BODY)
    d.polygon([(1, 21), (9, 6), (6, 14), (4, 21)], fill=BODY)

@logo
def mushroom(d):
    d.pieslice((1, 2, 22, 22), 180, 360, fill=BODY)
    d.rectangle((1, 11, 22, 12), fill=BODY)
    d.rectangle((8, 12, 15, 21), fill=BODY)
    d.rectangle((8, 12, 15, 13), fill=SHADE)
    for x, y, r in ((6, 7, 2), (12, 4, 1), (17, 8, 2)): d.ellipse((x - r, y - r, x + r, y + r), fill=SHADE)

@logo
def paw(d):
    d.ellipse((5, 11, 18, 21), fill=BODY)
    for x, y in ((3, 7), (8, 2), (15, 2), (20, 7)): d.ellipse((x - 2.5, y - 3, x + 2.5, y + 3), fill=BODY)
    d.ellipse((8, 15, 15, 19), fill=SHADE)

@logo
def pumpkin(d):
    d.ellipse((1, 5, 13, 22), fill=BODY); d.ellipse((10, 5, 22, 22), fill=BODY); d.ellipse((6, 5, 17, 22), fill=BODY)
    L(d, [(7, 8), (6, 13), (7, 19)], 1, SHADE); L(d, [(16, 8), (17, 13), (16, 19)], 1, SHADE)
    d.rectangle((10, 1, 12, 5), fill=SHADE); d.rectangle((13, 1, 15, 2), fill=SHADE)
    d.polygon([(6, 11), (9, 11), (7.5, 9)], fill=LINE); d.polygon([(14, 11), (17, 11), (15.5, 9)], fill=LINE)
    d.polygon([(6, 15), (17, 15), (15, 18), (8, 18)], fill=LINE); d.rectangle((10, 15, 11, 16), fill=BODY)

@logo
def spiral(d):
    pts = []
    for k in range(140):
        t = k / 140 * 4.4 * math.pi
        r = 0.6 + t * 0.74
        pts.append((11.5 + r * math.cos(t), 11.5 + r * math.sin(t)))
    L(d, pts, 3, BODY)

@logo
def trophy(d):
    d.polygon([(5, 2), (18, 2), (18, 8), (15, 13), (8, 13), (5, 8)], fill=BODY)
    d.arc((0, 3, 8, 11), 90, 270, fill=BODY, width=2); d.arc((15, 3, 23, 11), 270, 90, fill=BODY, width=2)
    d.rectangle((10, 13, 13, 17), fill=BODY)
    d.rectangle((6, 18, 17, 21), fill=BODY)
    d.rectangle((14, 3, 17, 8), fill=SHADE)
    d.rectangle((9, 19, 14, 20), fill=SHADE)

@logo
def anchor(d):
    d.ellipse((8, 0, 15, 7), fill=BODY); d.ellipse((10, 2, 13, 5), fill=0)
    d.rectangle((10, 6, 13, 21), fill=BODY)
    d.rectangle((5, 8, 18, 10), fill=BODY)
    d.arc((1, 6, 22, 23), 20, 160, fill=BODY, width=3)
    d.polygon([(0, 13), (5, 13), (2, 17)], fill=BODY); d.polygon([(23, 13), (18, 13), (21, 17)], fill=BODY)

@logo
def wing(d):
    d.polygon([(2, 21), (4, 12), (9, 5), (16, 1), (22, 1), (21, 6), (17, 8), (21, 9), (18, 13), (14, 14), (17, 16), (13, 19), (8, 20)], fill=BODY)
    L(d, [(6, 19), (14, 6)], 1, SHADE); L(d, [(8, 18), (17, 9)], 1, SHADE); L(d, [(9, 19), (15, 14)], 1, SHADE)

@logo
def rocket(d):
    d.polygon([(11.5, 0), (16, 6), (16, 17), (7, 17), (7, 6)], fill=BODY)
    d.polygon([(7, 11), (2, 18), (7, 17)], fill=SHADE); d.polygon([(16, 11), (21, 18), (16, 17)], fill=SHADE)
    d.ellipse((9, 6, 14, 11), fill=LINE); d.ellipse((10, 7, 13, 10), fill=SHADE)
    d.polygon([(9, 18), (14, 18), (11.5, 23)], fill=SHADE)

@logo
def clover(d):
    for x, y in ((8, 6), (15, 6), (8, 13), (15, 13)): d.ellipse((x - 4.5, y - 4.5, x + 4.5, y + 4.5), fill=BODY)
    L(d, [(11.5, 2), (11.5, 17)], 1, SHADE); L(d, [(4, 9.5), (19, 9.5)], 1, SHADE)
    L(d, [(12, 16), (13, 19), (16, 22)], 2, BODY)

@logo
def gem(d):
    d.polygon([(6, 3), (17, 3), (22, 9), (11.5, 22), (1, 9)], fill=BODY)
    d.polygon([(1, 9), (22, 9), (11.5, 22)], fill=SHADE)
    L(d, [(1, 9), (22, 9)]); L(d, [(6, 3), (9, 9), (11.5, 22)]); L(d, [(17, 3), (14, 9), (11.5, 22)])
    L(d, [(9, 9), (11.5, 3), (14, 9)])

def finish(mask):
    w, h = mask.size
    m = mask.load()
    out = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    o = out.load()
    filled = lambda x, y: 0 <= x < w and 0 <= y < h and m[x, y] != 0
    for y in range(h):
        for x in range(w):
            v = m[x, y]
            if v == 0:
                # outline: any empty pixel touching the logo (4 directions)
                if any(filled(x + dx, y + dy) for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))): o[x, y] = COL[LINE]
                continue
            c = COL[v]
            # lit from the top-left: the body's lower-right rim falls into soft shade
            if v == BODY and (not filled(x + 1, y + 1) or not filled(x + 1, y) and not filled(x, y + 1)): c = COL[SHADE]
            o[x, y] = c
    return out

if __name__ == "__main__":
    for name, fn in LOGOS.items():
        mask = Image.new("L", (N, N), 0)
        fn(ImageDraw.Draw(mask))
        finish(mask).save(os.path.join(OUT, f"{name}.png"))
    # the Ball logo is the game's own volleyball sprite, in the logo colours: panels white / grey, seams dark
    ball = Image.open(os.path.join(os.path.dirname(__file__), "..", "assets/volleyball.png")).convert("RGBA")
    px = ball.load()
    for y in range(ball.height):
        for x in range(ball.width):
            r, g, b, a = px[x, y]
            if not a: continue
            lum = (r + g + b) / 3
            px[x, y] = COL[LINE] if lum < 70 else COL[SHADE] if b > r + 40 or lum < 225 and b < 100 and r < 240 else COL[BODY]
    ball.save(os.path.join(OUT, "ball.png"))
    print(len(LOGOS), "logos:", " ".join(LOGOS))
