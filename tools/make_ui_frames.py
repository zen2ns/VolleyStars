"""9x9 pixel frames for CSS border-image (slice 3). '.' clear, O outline, L light bevel, D dark bevel, F fill."""
from PIL import Image
SHAPE = """
.OOOOOOO.
OLLLLLLDO
OLFFFFFDO
OLFFFFFDO
OLFFFFFDO
OLFFFFFDO
OLFFFFFDO
ODDDDDDDO
.OOOOOOO.
""".split()
# pressed: bevel flipped
PRESSED = """
.OOOOOOO.
ODDDDDDLO
ODFFFFFLO
ODFFFFFLO
ODFFFFFLO
ODFFFFFLO
ODFFFFFLO
OLLLLLLLO
.OOOOOOO.
""".split()
def hexc(h): h = h.lstrip('#'); return tuple(int(h[i:i+2], 16) for i in (0, 2, 4)) + (255,)
def frame(name, fill, light, dark, outline, shape=SHAPE):
    im = Image.new('RGBA', (9, 9), (0, 0, 0, 0))
    col = {'O': hexc(outline), 'L': hexc(light), 'D': hexc(dark), 'F': hexc(fill)}
    for y, row in enumerate(shape):
        for x, ch in enumerate(row):
            if ch in col: im.putpixel((x, y), col[ch])
    im.save(f'assets/ui/{name}.png')
F = [
  ('panel',      '#1c2230', '#2e3850', '#11151f', '#06080d'),
  ('panel2',     '#252d3e', '#38435c', '#181e2a', '#06080d'),
  ('menu',       '#18204a', '#34418a', '#0c1230', '#05070f'),
  ('menu_hover', '#222c60', '#4a5ab0', '#101840', '#ffffff'),
  ('menu_gold',  '#18204a', '#34418a', '#0c1230', '#ffcc33'),
  ('btn',        '#ffcc33', '#fff1a8', '#c9860f', '#2a1800'),
  ('btn_hover',  '#ffd95c', '#ffffff', '#d99a1f', '#2a1800'),
  ('btn2',       '#2e3850', '#4a5878', '#1a2133', '#06080d'),
  ('btn2_hover', '#3a4664', '#5c6c92', '#222b42', '#06080d'),
  ('tag_you',    '#1f63c9', '#5c9cff', '#123c80', '#05132e'),
  ('tag_cpu',    '#c92a3a', '#ff6a78', '#7c1420', '#2a0508'),
  ('abil',       '#7a3cc4', '#c592ff', '#4a2080', '#1a0633'),
  ('abil_ready', '#7a3cc4', '#c592ff', '#4a2080', '#f2dcff'),
  ('court',      '#1b2436', '#2c3a56', '#0f1420', '#05070c'),
  ('bar',        '#0d1119', '#0d1119', '#0d1119', '#05070c'),
]
for f in F: frame(*f)
frame('btn_pressed', '#f0bb22', '#fff1a8', '#a86e08', '#2a1800', PRESSED)
frame('menu_pressed', '#141a3e', '#34418a', '#0a0f28', '#ffffff', PRESSED)
print('frames:', len(F) + 2)

# thin 5x5 frames (slice 2) for the small name tags and ability buttons
THIN = """
.OOO.
OLLDO
OLFDO
ODDDO
.OOO.
""".split()
def thin(name, fill, light, dark, outline):
    im = Image.new('RGBA', (5, 5), (0, 0, 0, 0))
    col = {'O': hexc(outline), 'L': hexc(light), 'D': hexc(dark), 'F': hexc(fill)}
    for y, row in enumerate(THIN):
        for x, ch in enumerate(row):
            if ch in col: im.putpixel((x, y), col[ch])
    im.save(f'assets/ui/{name}.png')
thin('tag_you_s',  '#1f63c9', '#5c9cff', '#123c80', '#05132e')
thin('tag_cpu_s',  '#c92a3a', '#ff6a78', '#7c1420', '#2a0508')
thin('abil_s',     '#7a3cc4', '#c592ff', '#4a2080', '#1a0633')
thin('abil_ready_s', '#9a5ae4', '#e6c8ff', '#4a2080', '#f2dcff')
thin('abil_armed_s', '#ffcc33', '#fff1a8', '#c9860f', '#2a1800')
print('thin frames: 5')
