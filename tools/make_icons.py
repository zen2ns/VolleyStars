# Pixel-art UI icons (replace emojis in the game's text).
#   python3 tools/make_icons.py   ->  assets/ui/icons/<name>.png
# Some are the 16x16 team logos recoloured; the rest are drawn here as 12x12 grids.
import os
from PIL import Image

ROOT = os.path.join(os.path.dirname(__file__), "..")
OUT = os.path.join(ROOT, "assets/ui/icons")
os.makedirs(OUT, exist_ok=True)

def hx(h): return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5)) + (255,)

# ---- recoloured logos: white -> main, light grey -> shade, dark -> outline ----
LOGO = {
    "trophy":  ("trophy",    "#ffd23a", "#c98a10", "#3a2400"),
    "crown":   ("crown",     "#ffd23a", "#c98a10", "#3a2400"),
    "star":    ("star",      "#ffd23a", "#c98a10", "#3a2400"),
    "bolt":    ("bolt",      "#ffe94a", "#d8a800", "#3a2a00"),
    "fire":    ("flame",     "#ff9a2a", "#ff4a1a", "#4a0a00"),
    "ice":     ("snowflake", "#e8faff", "#7ad4ff", "#1a5aa0"),
    "chaos":   ("spiral",    "#c78dff", "#8a4ae0", "#20083a"),
    "poison":  ("skull",     "#9aff5a", "#4ac020", "#0a2a04"),
    "curse":   ("skull",     "#e0c8ff", "#9a6ad8", "#1a0a2a"),
}
for name, (src, main, shade, line) in LOGO.items():
    im = Image.open(os.path.join(ROOT, f"assets/logos/{src}.png")).convert("RGBA")
    px = im.load()
    for y in range(im.height):
        for x in range(im.width):
            r, g, b, a = px[x, y]
            if not a: continue
            px[x, y] = hx(main) if (r, g, b) == (255, 255, 255) else hx(line) if r < 80 else hx(shade)
    im.save(os.path.join(OUT, f"{name}.png"))

# the ball icon is the game's own volleyball sprite, in its own colours
Image.open(os.path.join(ROOT, "assets/volleyball.png")).convert("RGBA").save(os.path.join(OUT, "ball.png"))

# ---- hand-drawn 12x12 ----
PAL = {
    "k": "#1a1a2e", "w": "#ffffff", "W": "#c8d0dc", "g": "#9aa4b4", "G": "#5a6478",
    "y": "#c98a10", "Y": "#ffd23a", "v": "#fff3a8",
    "r": "#e8303a", "R": "#a01020", "b": "#8a5a2a", "B": "#c08a4a",
    "c": "#3aa8ff", "C": "#9ad8ff", "p": "#c060ff", "n": "#45d483", "o": "#ff8a1a", "K": "#a04a00",
}
ART = {
    "coin": """
....kkkk....
..kkYYYYkk..
.kYYvvYYYYk.
.kYvYYYYYyk.
kYvYYkkYYYyk
kYYYkYYkYYyk
kYYYkYYkYYyk
kYYYYkkYYYyk
.kYYYYYYYyk.
.kyYYYYYyyk.
..kkyyyykk..
....kkkk....""",
    "dice": """
.kkkkkkkkkk.
kwwwwwwwwwWk
kwkkwwwwwwWk
kwkkwwwwwwWk
kwwwwkkwwwWk
kwwwwkkwwwWk
kwwwwwwkkwWk
kwwwwwwkkwWk
kwwwwwwwwwWk
kWWWWWWWWWWk
.kkkkkkkkkk.
............""",
    "lock": """
....kkkk....
...kgggGk...
..kgk..kGk..
..kgk..kGk..
..kgk..kGk..
.kkkkkkkkkk.
.kYYYYYYYyk.
.kYYYkkYYyk.
.kYYYkkYYyk.
.kYYYYkYYyk.
.kyyyyyyyyk.
.kkkkkkkkkk.""",
    "bag": """
....kkkk....
...kk..kk...
..kkkkkkkk..
.kBBBBBBBBk.
.kBBBBBBBbk.
.kbkkkkkkbk.
.kbkBBBBkbk.
.kbkBYYBkbk.
.kbkBBBBkbk.
.kbkkkkkkbk.
.kbbbbbbbbk.
..kkkkkkkk..""",
    "sparkle": """
.....k......
....kYk.....
....kYk.....
..kkYvYkk...
.kYYvwvYYk..
..kkYvYkk.k.
....kYk..kYk
....kYk.kYvY
.....k...kYk
..k.......k.
.kYk........
..k.........""",
    "timer": """
....kkkk....
.....kk.....
...kkkkkk...
..kwwwwwwk..
.kwwwkwwwWk.
.kwwwkwwwWk.
.kwwwkkkwWk.
.kwwwwwwwWk.
.kWwwwwwwWk.
..kWWWWWWk..
...kkkkkk...
............""",
    "cart": """
kk..........
kgk.........
.kkkkkkkkkk.
.kwwwwwwwWk.
.kwwwwwwwWk.
..kwwwwwWk..
..kWWWWWWk..
...kkkkkkk..
...kg....k..
..kgGk.kgGk.
..kkkk.kkkk.
............""",
    "dumbbell": """
............
............
.kk......kk.
kggk....kggk
kgGk....kgGk
kgGkkkkkkgGk
kgGgggggggGk
kgGkkkkkkgGk
kgGk....kgGk
kggk....kggk
.kk......kk.
............""",
    "gift": """
..kk...kk...
.kYYk.kYYk..
..kkYkYkk...
.kkkkYkkkkk.
.krrrYYrrRk.
.krrrYYrrRk.
.kkkkYYkkkk.
.krrrYYrrRk.
.krrrYYrrRk.
.kRRRYYRRRk.
.kkkkkkkkkk.
............""",
    "fountain": """
.....cc.....
....cCCc....
...c.CC.c...
..c..CC..c..
.c...cc...c.
.kkkkkkkkkk.
kCCCCCCCCCCk
kcccccccccck
.kkkkkkkkkk.
..kggggggk..
..kgggggGk..
.kkkkkkkkkk.""",
    "party": """
.......k.r..
..Y.......c.
.....n......
........Y.r.
..c...kk....
.....kYYk.n.
....kYrrk...
...kYrrYk.Y.
..kYYrrk....
.kYrrYk..c..
kkkkkk......
............""",
    "hammer": """
..kkkkkkk...
.kgggggggk..
.kwggggGGk..
.kgggggGGk..
..kkkkkkk...
.....kbk....
.....kBk....
.....kbk....
.....kBk....
.....kbk....
.....kkk....
............""",
    "shower": """
.......kk...
......kgGk..
...kkkkgGk..
..kgggggk...
.kgggggGk...
.kkkkkkkk...
............
..c..c..c...
.c..c..c....
..c..c..c...
.c..c..c....
............""",
    "gi": """
............
............
kkkkkkkkkkkk
kooooooooook
kbbbbkkbbbbk
kkkkkooKkkkk
....kooKk...
...kokkoKk..
..kok..kokk.
..kok...kok.
..kkk...kkk.
............""",
    "telescope": """
.........kk.
.......kkcck
.....kkccCk.
...kkccCkk..
.kkccCkk....
kcCckk......
.kkkkk......
...k.k......
..k...k.....
.k.....k....
k.......k...
............""",
    "wind": """
............
.kkkkkkk....
.wwwwwwwk...
.kkkkkkwk...
.....kkk....
............
.kkkkkkkkk..
.wwwwwwwwwk.
.kkkkkkkkwk.
......kkk...
............
............""",
    "refresh": """
...kkkkk....
..kccccck.k.
.kck...kckck
.kck....kcck
.kck...kccck
..k....kkkk.
.kkkk....k..
.kccck...kck
.kcck....kck
.kckck...kck
..k.kccccck.
.....kkkkk..""",
}
for name, grid in ART.items():
    rows = [r for r in grid.strip("\n").split("\n")]
    im = Image.new("RGBA", (12, 12), (0, 0, 0, 0))
    for y, row in enumerate(rows[:12]):
        for x, ch in enumerate(row[:12]):
            if ch != ".": im.putpixel((x, y), hx(PAL[ch]))
    im.save(os.path.join(OUT, f"{name}.png"))
print(len(LOGO) + len(ART), "icons")
