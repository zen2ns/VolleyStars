# Builds the idle animation sprite sheets for every Star and every recolor.
#
#   python3 tools/make_idle.py            (all Stars)
#   python3 tools/make_idle.py volcobra   (just one)
#
# Each Star gets a "rig" worked out from its base drawing (which rows breathe, which
# pieces float, which pixels are flames or glowing parts). The same rig is then applied
# to the base look and to every recolor, so all skins move exactly alike.
#
# Output: assets/anim/<same path as the picture>.png (one row of FRAMES frames) and
# js/idle.js, which tells the game where each sheet is and how it lines up with the
# trimmed still picture the game already uses.
import json, math, os, re, sys
import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = os.path.normpath(os.path.join(os.path.dirname(__file__), ".."))
FRAMES = 72
COLS = 12          # sheets are a COLS x (FRAMES/COLS) grid (one long strip gets too wide for phones)
MS = 2400 / FRAMES # 30 fps -> 2.4 s loop
TARGET = 260       # each drawing is rendered about this many pixels across, so motion can move by
                   # fractions of an original pixel (the game draws it smoothly scaled down)
MOTION = 2.0       # overall strength of the breathing / sway / floating
TAU = 2 * math.pi

# kind:  breathe  - feet stay planted, body rises/falls a little, top sways
#        serpent  - like breathe, with a bigger S-shaped sway that lags down the body
#        float    - hovers: the whole body bobs, with a slight breath
#        hang     - the body stays still; only a hanging tail and a top fin sway (fractions of the drawing box)
#        pieces   - separate floating parts bob out of step
#                   (main_breathe: the biggest part stays on its feet and breathes instead)
# A = rise (fraction of height), S = sway (fraction of width)
# flame: pixels that flicker (component numbers, biggest = 0, or a colour rule)
# glow:  pixels that pulse brighter (colour rule)
# tail:  the end of the sprite on one side swishes up and down (start = fraction of width where it begins)
RIGS = {
    "embake":      dict(kind="serpent", A=0.035, S=0.045, flame=[1]),
    "obsision":    dict(kind="pieces", A=0.03, S=0.012),
    "carabix":     dict(kind="breathe", A=0.024, S=0.02),
    "ripplet":     dict(kind="breathe", A=0.022, S=0.014),
    "drylion":     dict(kind="breathe", A=0.028, S=0.015),
    "felimelon":   dict(kind="breathe", A=0.03, S=0.022),
    "moofle":      dict(kind="breathe", A=0.03, S=0.02),
    "toxipine":    dict(kind="breathe", A=0.026, S=0.012),
    "snumpkin":    dict(kind="serpent", A=0.03, S=0.03),
    "desacti":     dict(kind="breathe", A=0.024, S=0.014),
    "volcobra":    dict(kind="serpent", A=0.022, S=0.028, flame=[1], glow="lava"),
    "aquero":      dict(kind="float", A=0.035, S=0.012),
    # body locked in place; the hanging tail (lower left) swings, the back fin (top) sways a little
    "aquivern":    dict(kind="hang", hang_tail=dict(x_max=0.44, y_from=0.52, S=0.05), hang_fins=dict(y_to=0.27, S=0.011)),
    "bramblet":    dict(kind="breathe", A=0.022, S=0.010),
    "bramblehorn": dict(kind="breathe", A=0.02, S=0.008),
    "rokanock":    dict(kind="serpent", A=0.03, S=0.04),
    "frillet":     dict(kind="breathe", A=0.035, S=0.025),
    "malull":      dict(kind="breathe", A=0.05, S=0.035, seam=0.0, sway_seam=0.0),
    "frostone":    dict(kind="breathe", A=0.03, S=0.015),
    "cryolith":    dict(kind="pieces", A=0.045, S=0.016, fixed_bottom=2, split=[1, 11]),
    "timbolt":     dict(kind="pieces", A=0.035, S=0.015, glow="bolt"),
    "thundroak":   dict(kind="pieces", A=0.035, S=0.016, glow="bolt"),
    "stook":       dict(kind="breathe", A=0.04, S=0.02),
    "arbur":       dict(kind="pieces", A=0.03, S=0.012, flame="red", flame_not_main=True, glow="red"),
    "lochlo":      dict(kind="serpent", A=0.03, S=0.035),
    "zaplet":      dict(kind="breathe", A=0.032, S=0.02),
    "zigazolt":    dict(kind="breathe", A=0.026, S=0.016),
    "rexlet":      dict(kind="breathe", A=0.03, S=0.015),
    "skippet":     dict(kind="breathe", A=0.035, S=0.02),
    "punchimp":    dict(kind="breathe", A=0.03, S=0.015),
    "flarrow":     dict(kind="float", A=0.035, S=0.012),
    "amethrax":    dict(kind="breathe", A=0.028, S=0.014),
    "jackonda":    dict(kind="serpent", A=0.03, S=0.035, tail=dict(side="right", start=0.5, A=0.035)),  # whole tail (past the grounded loop) swishes gently
    "papillon":    dict(kind="float", A=0.04, S=0.012),
    "blubrus":     dict(kind="breathe", A=0.03, S=0.012, glow="bolt"),  # stripes pulse
    "hamflap":     dict(kind="float", A=0.045, S=0.015),  # flapping along
    "glacirus":    dict(kind="breathe", A=0.025, S=0.012, glow="bolt"),  # ice patches pulse
    "squirk":      dict(kind="breathe", A=0.03, S=0.02),
    "vampyrix":    dict(kind="float", A=0.035, S=0.012, glow="vampink"),  # hovering; the pink markings pulse
    "nibbat":      dict(kind="float", A=0.045, S=0.015),  # a little bat bobbing in the air
    "batrix":      dict(kind="float", A=0.04, S=0.012),  # hovering on his wings
    "turtillery":  dict(kind="breathe", A=0.02, S=0.012, glow="cannonred"),  # heavy, slow breathing; the cannon's lamps glow
    "divot":       dict(kind="breathe", A=0.025, S=0.015, glow="visor"),  # slow diver's breathing; the porthole glass glints
    "zappelope":   dict(kind="breathe", A=0.03, S=0.02, glow="spark"),
    "finnip":      dict(kind="breathe", A=0.04, S=0.03),
    "cindroar":    dict(kind="breathe", A=0.03, S=0.02, glow="manerim", glow_tiers=[("manerim", 1.0), ("manemid", 0.45), ("manedark", 0.15)], tier_up_rimless=True),  # his mane pulses like Volcobra's magma: rim bright, middle less, inside barely
    "baboom":      dict(kind="breathe", A=0.03, S=0.02),  # lightning on the antlers / tail pulses
    "ringraff":    dict(kind="breathe", A=0.03, S=0.02, sway_seam=0.55),
    "obsiblade":   dict(kind="pieces", A=0.03, S=0.018, main_breathe=dict(A=0.02, S=0.01)),  # body planted and breathing, shards drift
}

DEFAULT_RIG = dict(kind="breathe", A=0.028, S=0.014)

def smooth(v):
    v = np.clip(v, 0, 1)
    return v * v * (3 - 2 * v)

def split_touching(comp, ncomp, it):
    """Pieces that only touch along a thin edge (shrinking by `it` pixels pulls them apart)
    become separate pieces; every pixel goes to the nearest shrunken part."""
    out = np.full(comp.shape, -1, int)
    n = 0
    for k in range(ncomp):
        m = comp == k
        lab, nl = ndimage.label(ndimage.binary_erosion(m, iterations=it), structure=np.ones((3, 3)))
        sizes = np.bincount(lab.ravel())[1:] if nl else []
        keep = [j + 1 for j, sz in enumerate(sizes) if sz >= 0.05 * m.sum()]
        if len(keep) < 2:
            out[m] = n; n += 1; continue
        seeds = np.isin(lab, keep)
        _, (iy, ix) = ndimage.distance_transform_edt(~seeds, return_indices=True)
        near = lab[iy, ix]
        ids = []
        for j in keep:
            out[m & (near == j)] = n; ids.append(n); n += 1
        # tidy the cut: any loose bit of a new piece (a sliver of outline left on the wrong
        # side) goes to the piece it touches most, so nothing floats off on its own
        for _ in range(4):
            moved = False
            for i in ids:
                lab, nl = ndimage.label(out == i, structure=np.ones((3, 3)))
                if nl < 2: continue
                big = np.argmax(np.bincount(lab.ravel())[1:]) + 1
                for f in range(1, nl + 1):
                    if f == big: continue
                    frag = lab == f
                    ring = ndimage.binary_dilation(frag, structure=np.ones((3, 3))) & ~frag
                    owners = out[ring & m & (out != i)]
                    owners = owners[owners >= 0]
                    if owners.size:
                        out[frag] = np.bincount(owners).argmax(); moved = True
            if not moved: break
    return out, n

def follow_art(comp, orig, canvas):
    """Make a split follow the drawing: each patch of colour between outlines moves with the piece
    that holds most of it, and each outline pixel with the nearest coloured patch."""
    out = comp.copy()
    lum = canvas[:, :, :3].astype(int).sum(2) / 3
    for o in np.unique(orig[orig >= 0]):
        m = orig == o
        pieces = np.unique(comp[m])
        if len(pieces) < 2: continue
        fill = m & (lum >= 30)
        lab, nl = ndimage.label(fill)  # 4-connected, so outlines separate patches
        for f in range(1, nl + 1):
            pm = lab == f
            out[pm] = np.bincount(comp[pm]).argmax()
        line = m & ~fill
        if fill.any() and line.any():
            _, (iy, ix) = ndimage.distance_transform_edt(~fill, return_indices=True)
            out[line] = out[iy, ix][line]
        # any loose speck joins the piece it touches most
        for i in pieces:
            lab, nl = ndimage.label(out == i, structure=np.ones((3, 3)))
            if nl < 2: continue
            big = np.argmax(np.bincount(lab.ravel())[1:]) + 1
            for f in range(1, nl + 1):
                if f == big: continue
                frag = lab == f
                ring = ndimage.binary_dilation(frag, structure=np.ones((3, 3))) & ~frag & m
                owners = out[ring]; owners = owners[(owners >= 0) & (owners != i)]
                if owners.size: out[frag] = np.bincount(owners).argmax()
    return out

def load_trimmed(path, ss=1):
    """Crop to the drawing exactly like the game's trimSprite (alpha > 20, 1px border), then scale by ss."""
    im = np.array(Image.open(os.path.join(ROOT, path)).convert("RGBA"))
    ys, xs = np.where(im[:, :, 3] > 20)
    x0, y0, x1, y1 = xs.min(), ys.min(), xs.max(), ys.max()
    out = np.zeros((y1 - y0 + 3, x1 - x0 + 3, 4), np.uint8)
    out[1:-1, 1:-1] = im[y0:y1 + 1, x0:x1 + 1]
    if ss > 1:
        out = np.repeat(np.repeat(out, ss, axis=0), ss, axis=1)
    return out, (int(x0), int(y0), int(x1), int(y1))

def hsv(img):
    rgb = img[:, :, :3].astype(float) / 255
    mx, mn = rgb.max(2), rgb.min(2)
    d = mx - mn
    h = np.zeros_like(mx)
    r, g, b = rgb[:, :, 0], rgb[:, :, 1], rgb[:, :, 2]
    m = d > 1e-6
    rm = m & (mx == r); gm = m & (mx == g) & ~rm; bm = m & ~rm & ~gm
    h[rm] = ((g - b)[rm] / d[rm]) % 6
    h[gm] = (b - r)[gm] / d[gm] + 2
    h[bm] = (r - g)[bm] / d[bm] + 4
    h = h / 6
    s = np.where(mx > 0, d / np.maximum(mx, 1e-6), 0)
    return h, s, mx

def colour_mask(img, rule):
    h, s, v = hsv(img)
    a = img[:, :, 3] > 20
    if rule in ("red", "lava"):
        return a & (s > 0.55) & (v > 0.45) & ((h < 0.07) | (h > 0.95))
    if rule == "bolt":
        return a & (s > 0.45) & (v > 0.5) & (h > 0.5) & (h < 0.7)
    if rule == "vampink":   # Vampyrix's hot-pink markings
        return a & (s > 0.4) & (v > 0.75) & (h > 0.88) & (h < 0.98)
    if rule == "cannonred": # Turtillery's red cannon lamps
        return a & (s > 0.5) & (v > 0.6) & ((h < 0.04) | (h > 0.96))
    if rule == "visor":     # Divot's porthole glass (cyan)
        return a & (s > 0.4) & (v > 0.75) & (h > 0.48) & (h < 0.56)
    if rule == "manemid":   # Cindroar's middle mane red
        return a & (v > 0.7) & (v <= 0.88) & (s > 0.5) & ((h < 0.06) | (h > 0.93))
    if rule == "manedark":  # the deep red inside his mane
        return a & (v > 0.3) & (v <= 0.7) & (s > 0.5) & ((h < 0.06) | (h > 0.93))
    if rule == "manerim":   # the bright pink-red rim of Cindroar's mane (his accent colour, like Volcobra's magma)
        return a & (v > 0.88) & (s > 0.3) & ((h < 0.06) | (h > 0.93))
    if rule == "mane":   # Cindroar's red / pink flame mane (any red-ish, fairly saturated pixel)
        return a & (s > 0.35) & (v > 0.35) & ((h < 0.06) | (h > 0.93))
    if rule == "spark":  # bright yellow (or any recolour's) lightning: very saturated, very bright
        return a & (s > 0.6) & (v > 0.85)
    return np.zeros_like(a)

def components(alpha):
    lab, n = ndimage.label(alpha, structure=np.ones((3, 3)))
    sizes = np.bincount(lab.ravel())
    order = [i for i in np.argsort(-sizes) if i != 0 and sizes[i] > 0]
    big = [i for i in order if sizes[i] > 30] or order[:1]
    # specks join the nearest big piece
    if len(big) < len(order):
        dist, (iy, ix) = ndimage.distance_transform_edt(~np.isin(lab, big), return_indices=True)
        lab = np.where(np.isin(lab, big) | (lab == 0), lab, lab[iy, ix])
    remap = np.zeros(lab.max() + 1, int) - 1
    for k, i in enumerate(big): remap[i] = k
    out = np.where(lab > 0, remap[lab], -1)
    return out, len(big)

def _fire_shade(rgb, k):
    """k > 0: towards white-hot; k < 0: towards dark. Works on any skin's colours."""
    rgb = rgb.astype(float)
    up = rgb + (255 - rgb) * np.clip(k, 0, None)[..., None]
    dn = rgb * (1 + np.clip(k, None, 0))[..., None]
    return np.where((k > 0)[..., None], up, dn).clip(0, 255).astype(np.uint8)

class Rig:
    def __init__(self, star, base_img, ss=1):
        self.ss = ss
        cfg = RIGS.get(star, DEFAULT_RIG)   # new Stars get a gentle breathing idle until they get their own rig
        self.cfg = cfg
        H0, W0 = base_img.shape[:2]
        self.pad = P = max(5 * ss, int(round(0.15 * max(H0, W0))))
        self.H, self.W = H0 + 2 * P, W0 + 2 * P
        canvas = self.place(base_img)
        alpha = canvas[:, :, 3] > 20
        ys, xs = np.where(alpha)
        self.top, self.bot = ys.min(), ys.max()
        self.left, self.right = xs.min(), xs.max()
        self.hgt = max(1, self.bot - self.top)
        self.wid = max(1, self.right - self.left)
        self.comp, self.ncomp = components(alpha)
        if cfg.get("split"):
            orig = self.comp.copy()
            for it in (cfg["split"] if isinstance(cfg["split"], list) else [cfg["split"]]):
                self.comp, self.ncomp = split_touching(self.comp, self.ncomp, it)
            self.comp = follow_art(self.comp, orig, canvas)
        fl = cfg.get("flame")
        if isinstance(fl, list):
            self.flame = np.isin(self.comp, fl)
        elif isinstance(fl, str):
            self.flame = colour_mask(canvas, fl)
            if cfg.get("flame_not_main"):
                sizes = [(self.comp == k).sum() for k in range(self.ncomp)]
                self.flame &= self.comp != int(np.argmax(sizes))
        else:
            self.flame = np.zeros_like(alpha)
        self.glow = colour_mask(canvas, cfg["glow"]) if cfg.get("glow") else np.zeros_like(alpha)
        # "glow_tiers": several parts glow, each with its own strength (outer rim bright, inner parts fainter)
        self.glow_w = None
        if cfg.get("glow_tiers"):
            w = np.zeros(alpha.shape, float)
            for rule, wt in cfg["glow_tiers"]:
                m = colour_mask(canvas, rule)
                lab, nl = ndimage.label(m, structure=np.ones((3, 3)))   # no specks (eyes)
                if nl:
                    sizes = np.bincount(lab.ravel()); keep = sizes >= 12; keep[0] = False; m = keep[lab]
                w[m] = np.maximum(w[m], wt)
            # parts with no bright rim of their own (Cindroar's tail flame) move up a tier,
            # so their outer red shimmers like the mane's rim and their inside like its middle
            if cfg.get("tier_up_rimless"):
                tiers = sorted({wt for _, wt in cfg["glow_tiers"]}, reverse=True)
                lab, nl = ndimage.label(w > 0, structure=np.ones((3, 3)))
                for i in range(1, nl + 1):
                    part = lab == i
                    if part.sum() >= 12 and w[part].max() < tiers[0]:
                        for k in range(1, len(tiers)):
                            w[part & (w == tiers[k])] = tiers[k - 1]
            self.glow = w > 0
            self.glow_w = w
        if cfg.get("glow_sweep") and self.glow.any():   # no specks (eyes) in the shine
            lab, ng = ndimage.label(self.glow, structure=np.ones((3, 3)))
            sizes = np.bincount(lab.ravel()); keep = sizes >= max(12, 0.04 * sizes[1:].sum()); keep[0] = False
            self.glow = keep[lab]
        # "firecycle": fire that flickers by COLOUR only (nothing moves, so black outlines stay crisp).
        # Bright tongues run outward from the body to the tips of the flames.
        fc = cfg.get("firecycle")
        if fc:
            self.fire = colour_mask(canvas, fc)
            lab, nf = ndimage.label(self.fire, structure=np.ones((3, 3)))   # drop little specks (eyes etc.)
            if nf:
                sizes = np.bincount(lab.ravel()); keep = sizes >= max(12, 0.04 * sizes[1:].sum()); keep[0] = False
                self.fire = keep[lab]
            body = alpha & ~self.fire
            Db = ndimage.distance_transform_edt(~body)      # distance out from the body
            rng = np.random.default_rng(7)
            noise = ndimage.gaussian_filter(rng.standard_normal((self.H, self.W)), 3 * ss)
            noise = noise / (np.abs(noise).max() or 1)
            self.fire_phase = Db / (4.0 * ss) + noise * 2.2
            self.fire_edge = np.clip(Db / (12.0 * ss), 0, 1)  # tips flicker more than the roots
        if self.flame.any():
            fy, fx = np.where(self.flame)
            self.flame_anchor = (fy.mean(), fx.mean())
            # flicker size from the typical flame, and the free end (far from the body) moves most
            lab, nf = ndimage.label(self.flame, structure=np.ones((3, 3)))
            ext = [max(np.ptp(np.where(lab == k)[0]), np.ptp(np.where(lab == k)[1])) for k in range(1, nf + 1)]
            ext = [e for e in ext if e >= 3] or [6]
            self.flame_amp = max(1.2 * ss, 0.13 * float(np.median(ext)))
            D = ndimage.distance_transform_edt(~(alpha & ~self.flame))
            ref = max(2.0, float(np.percentile(D[self.flame], 90)))
            self.flame_w = np.clip(D / ref, 0, 1) * 0.8 + 0.2
            # which end of the flame is free: the side farthest from the body
            body = alpha & ~self.flame
            by, bx = np.where(body)
            self.flame_dir = np.sign(fx.mean() - bx.mean()) or 1
        # phases for floating pieces
        self.piece_phase = []
        for k in range(self.ncomp):
            py, px = np.where(self.comp == k)
            self.piece_phase.append(0.9 * (py.mean() - self.top) / self.hgt * TAU / 2 + 0.6 * (px.mean() - self.left) / self.wid)
        # "feet": the N pieces that reach lowest (ignoring specks) stay planted
        self.fixed = set()
        nf = cfg.get("fixed_bottom", 0)
        if nf:
            sizes = [(self.comp == k).sum() for k in range(self.ncomp)]
            big = [k for k in range(self.ncomp) if sizes[k] >= 0.01 * alpha.sum()]
            low = sorted(big, key=lambda k: -np.where(self.comp == k)[0].max())
            self.fixed = set(low[:nf])

    def place(self, img):
        c = np.zeros((self.H, self.W, 4), np.uint8)
        P = self.pad
        c[P:P + img.shape[0], P:P + img.shape[1]] = img
        return c

    def body_shift(self, y, t, cfg=None):
        """Row displacement (dx, dy) for the breathing/swaying body at canvas row y."""
        cfg = cfg or self.cfg
        kind = cfg["kind"]
        A, S = MOTION * cfg["A"] * self.hgt, MOTION * cfg["S"] * self.wid
        h = smooth((self.bot - y) / self.hgt)          # 0 at the feet, 1 at the top
        up = (self.bot - y) / self.hgt
        if kind == "serpent" and self.hgt / self.ss < 70:
            kind = "breathe"                            # small sprites: keep faces in one piece
        if kind == "breathe":
            # the upper body moves as one solid block; only a short "belly" zone flexes,
            # so eyes and faces never get split
            seam = cfg.get("seam", 0.28)          # where the body flexes (fraction of height from the feet)
            hb = smooth((up - seam) / 0.2)
            hs = smooth((up - max(seam, cfg.get("sway_seam", 0.45))) / 0.22)
            dy = -A * hb * (1 - math.cos(t)) / 2
            dx = S * hs * math.sin(t - 0.6)
        elif kind == "serpent":
            dy = -A * h * (1 - math.cos(t)) / 2
            dx = S * h ** 1.6 * math.sin(t - (1 - h) * 1.6)
        elif kind == "float":
            dy = -A * (1 - math.cos(t)) / 2 - 0.4 * A * h * math.sin(t)
            dx = S * h * math.sin(t - 0.8)
        else:
            dy = dx = 0.0
        return dx, dy

    def fire_colours(self, src, t):
        m = self.fire & (src[:, :, 3] > 20)
        if not m.any(): return src
        # a travelling wave (loops cleanly: whole numbers of cycles per animation), stepped for a pixel-art look
        w = np.sin(self.fire_phase - 3 * t) * 0.6 + np.sin(self.fire_phase * 1.7 + 2 * t) * 0.4
        steps = np.round(w * 2) / 2                       # -1, -0.5, 0, 0.5, 1
        k = steps * (0.14 + 0.32 * self.fire_edge)          # roots change a little, tips flare
        out = src.copy()
        out[:, :, :3][m] = _fire_shade(src[:, :, :3][m], k[m])
        return out

    def frame(self, skin, n):
        t = TAU * n / FRAMES
        src = self.place(skin)
        if self.cfg.get("firecycle"):
            src = self.fire_colours(src, t)
        out = np.zeros_like(src)
        kind = self.cfg["kind"]
        body = src.copy()
        body[self.flame] = 0
        if kind == "pieces":
            offs = self.piece_offsets(t)
            mb = self.cfg.get("main_breathe")
            sizes = [(self.comp == k).sum() for k in range(self.ncomp)]
            main = int(np.argmax(sizes))
            for k in sorted(range(self.ncomp), key=lambda k: -(self.comp == k).sum()):
                if mb and k == main:          # the body: planted feet, gentle breathing
                    bcfg = dict(kind="breathe", **mb)
                    mbody = body.copy(); mbody[self.comp != main] = 0
                    for y in range(self.H):
                        dx, dy = self.body_shift(y, t, bcfg)
                        sy = int(round(y - dy))
                        if not 0 <= sy < self.H: continue
                        sx = int(round(dx)); row = mbody[sy]
                        if sx > 0: src_row = np.concatenate([np.zeros_like(row[:sx]), row[:self.W - sx]])
                        elif sx < 0: src_row = np.concatenate([row[-sx:], np.zeros_like(row[:(-sx)])])
                        else: src_row = row
                        on = src_row[:, 3] > 0
                        out[y][on] = src_row[on]
                    continue
                ox, oy = offs[k]
                m = (self.comp == k) & ~self.flame
                ys, xs = np.where(m)
                ty, tx = ys + oy, xs + ox
                ok = (ty >= 0) & (ty < self.H) & (tx >= 0) & (tx < self.W)
                out[ty[ok], tx[ok]] = src[ys[ok], xs[ok]]
        elif kind == "hang":
            out = body.copy()
            def sway(y, x0, x1, dx):
                sx = int(round(dx))
                if not sx: return
                seg = body[y, x0:x1].copy()
                out[y, x0:x1] = 0
                lo, hi = max(0, x0 + sx), min(self.W, x1 + sx)
                piece = seg[lo - (x0 + sx): hi - (x0 + sx)]
                on = piece[:, 3] > 0
                out[y, lo:hi][on] = piece[on]
            tl = self.cfg.get("hang_tail")
            if tl:   # rows below y_from, left of x_max: swing more toward the tip, a wave running down it
                y0 = self.top + tl["y_from"] * self.hgt; xc = int(self.left + tl["x_max"] * self.wid)
                S = MOTION * tl["S"] * self.wid
                for y in range(int(y0), self.bot + 1):
                    w = max(0.0, (y - y0) / max(1, self.bot - y0))
                    sway(y, 0, xc, S * w ** 1.5 * math.sin(t - 1.6 * w))
            fn = self.cfg.get("hang_fins")
            if fn:   # rows above y_to: sway more toward the top
                y1 = self.top + fn["y_to"] * self.hgt
                S = MOTION * fn["S"] * self.wid
                for y in range(self.top, int(y1)):
                    w = max(0.0, (y1 - y) / max(1, y1 - self.top))
                    sway(y, 0, self.W, S * w * math.sin(t + 1.0))
        else:
            for y in range(self.H):
                dx, dy = self.body_shift(y, t)
                sy = int(round(y - dy))
                if not 0 <= sy < self.H:
                    continue
                sx = int(round(dx))
                row = body[sy]
                if sx > 0:
                    out[y, sx:] = row[:self.W - sx]
                elif sx < 0:
                    out[y, :sx] = row[-sx:]
                else:
                    out[y] = row
        # tail: columns past `start` swing up and down, more toward the tip, with a wave running out to it
        tl = self.cfg.get("tail")
        if tl:
            x0 = self.left + tl["start"] * self.wid
            amp = MOTION * tl["A"] * self.hgt
            moved = np.zeros_like(out)
            for x in range(self.W):
                f = (x - x0) / max(1, self.right - x0) if tl["side"] == "right" else (x0 - x) / max(1, x0 - self.left)
                if f <= 0:
                    moved[:, x] = out[:, x]; continue
                w = smooth(min(1.0, f))
                dy = int(round(amp * w * w * math.sin(t - 1.2 * w)))
                if dy > 0: moved[dy:, x] = out[:-dy, x]
                elif dy < 0: moved[:dy, x] = out[-dy:, x]
                else: moved[:, x] = out[:, x]
            out = moved
        # flames flicker on top, carried along with the body. Drawn by looking up where each
        # pixel came from (inverse mapping) so the flame never tears or leaves holes.
        if self.flame.any():
            F = src.copy()
            F[~self.flame] = 0
            amp, w = self.flame_amp, self.flame_w
            yy, xx = np.mgrid[0:self.H, 0:self.W]
            if kind == "pieces":
                offs = self.piece_offsets(t)
                # every flame belongs to the piece it touches; move the whole flame with that piece
                lab, nf = ndimage.label(self.flame, structure=np.ones((3, 3)))
                bdx = np.zeros((self.H, self.W)); bdy = np.zeros((self.H, self.W))
                near = self.comp.copy()
                for k in range(1, nf + 1):
                    m = lab == k
                    grown = ndimage.binary_dilation(m, iterations=3)
                    owners = near[grown & ~self.flame & (near >= 0)]
                    pk = np.bincount(owners).argmax() if owners.size else 0
                    reg = ndimage.binary_dilation(m, iterations=int(amp) + 3)
                    bdx[reg] = offs[pk][0]; bdy[reg] = offs[pk][1]
            else:
                bdx, bdy = self.body_shift(int(self.flame_anchor[0]), t)
            dx = bdx + amp * w * np.sin(2 * t + yy / (5.0 * self.ss))
            dy = bdy - amp * 0.7 * w * (0.5 + 0.5 * np.sin(2 * t + xx / (6.0 * self.ss) + 1))
            sy = np.clip(np.round(yy - dy).astype(int), 0, self.H - 1)
            sx = np.clip(np.round(xx - dx).astype(int), 0, self.W - 1)
            warped = F[sy, sx]
            on = warped[:, :, 3] > 0
            out[on] = warped[on]
        # glowing parts pulse brighter (follows wherever the pixel moved: re-detect in out by index map)
        if self.glow.any():
            gmask = self.moved_mask(self.glow, t)
            gc = self.cfg
            if gc.get("glow_sweep"):
                # a narrow band of shine sweeping diagonally across (tail -> head), like light catching scales
                yy, xx = np.mgrid[0:self.H, 0:self.W]
                d = (xx + yy) / (gc.get("glow_scale", 8.0) * self.ss)
                k = (0.5 + 0.5 * np.sin(t * 2 - d)) ** gc.get("glow_sharp", 8) * gc.get("glow_strength", 0.55)
            else:
                yy = np.arange(self.H)[:, None]
                k = (0.5 + 0.5 * np.sin(t * 2 - yy / (14.0 * self.ss))) ** 3 * 0.45
            rgb = out[:, :, :3].astype(float)
            target = np.array([255, 245, 200], float)
            if self.glow_w is not None:   # each part glows by its own strength (moved along with the body)
                k = k * self.moved_weight(t)
            mixed = rgb + (target - rgb) * k[..., None]
            out[:, :, :3] = np.where(gmask[..., None], mixed, rgb).astype(np.uint8)
        return out

    def moved_weight(self, t):
        # the per-pixel glow strengths, carried along with the body's motion (nearest strength under each moved glow pixel)
        wm = np.zeros((self.H, self.W), float)
        for wt in sorted(set(np.unique(self.glow_w)) - {0.0}):
            wm[self.moved_mask(self.glow_w == wt, t)] = wt
        return wm

    def piece_offsets(self, t):
        A, S = MOTION * self.cfg["A"] * self.hgt, MOTION * self.cfg["S"] * self.wid
        sizes = [(self.comp == k).sum() for k in range(self.ncomp)]
        main = int(np.argmax(sizes))
        offs = []
        for k in range(self.ncomp):
            if k in self.fixed:
                offs.append((0, 0))
                continue
            ph = self.piece_phase[k]
            big = k == main
            oy = int(round(-(A * (0.55 if big else 1.0)) * (1 - math.cos(t - ph)) / 2))
            ox = int(round(S * (0.4 if big else 1.0) * math.sin(t - ph - 0.5)))
            offs.append((ox, oy))
        return offs

    def moved_mask(self, mask, t):
        """Where the pixels of `mask` end up in this frame."""
        img = np.zeros((self.H, self.W, 4), np.uint8)
        img[..., 3] = 0
        P = self.pad
        tmp = np.zeros((self.H - 2 * P, self.W - 2 * P, 4), np.uint8)
        full = np.zeros((self.H, self.W, 4), np.uint8)
        full[mask] = (255, 255, 255, 255)
        # run the same motion on a white-on-clear copy
        saved = self.glow
        self.glow = np.zeros_like(mask)
        res = self.frame(full[P:self.H - P, P:self.W - P], int(round(t / TAU * FRAMES)))
        self.glow = saved
        return res[:, :, 3] > 0

def skins_of(star, src):
    m = re.search(r'\n    id: "%s", name: "[^"]*", looks: \["([^"]+)"\](.*?)\n  \}' % star, src, re.S)
    look = m.group(1)
    recs = re.findall(r'img: "([^"]+)"', m.group(2))
    return [look] + recs

def build(star, src, meta):
    skins = skins_of(star, src)
    native, _ = load_trimmed(skins[0])
    ss = int(min(4, max(1, round(TARGET / max(native.shape[:2])))))
    base, bb = load_trimmed(skins[0], ss)
    rig = Rig(star, base, ss)
    for path in skins:
        img, bb2 = load_trimmed(path, ss)
        if img.shape != base.shape:
            print("  !! layout differs, skipping", path)
            continue
        frames = [rig.frame(img, n) for n in range(FRAMES)]
        rows = [np.concatenate(frames[r * COLS:(r + 1) * COLS], axis=1) for r in range(FRAMES // COLS)]
        sheet = np.concatenate(rows, axis=0)
        out = os.path.join("assets/anim", os.path.relpath(path, "assets"))
        os.makedirs(os.path.join(ROOT, os.path.dirname(out)), exist_ok=True)
        Image.fromarray(sheet).save(os.path.join(ROOT, out), optimize=True)
        # w/h/pad in the still picture's own pixels (the sheet may be drawn at 2x)
        # ?v= changes whenever the sheet changes, so browsers never mix an old sheet with new settings
        import hashlib
        ver = hashlib.md5(sheet.tobytes()).hexdigest()[:8]
        meta[path] = {"sheet": out + "?v=" + ver, "n": FRAMES, "cols": COLS, "ms": round(MS, 3), "w": int(native.shape[1]), "h": int(native.shape[0]), "pad": rig.pad / ss}
        clipped = any((f[0, :, 3] > 0).any() or (f[-1, :, 3] > 0).any() or (f[:, 0, 3] > 0).any() or (f[:, -1, 3] > 0).any() for f in frames)
        if clipped: print("  ! touches frame edge:", path)
    return rig, skins

if __name__ == "__main__":
    src = open(os.path.join(ROOT, "js/creatures.js")).read()
    meta_path = os.path.join(ROOT, "tools/idle_meta.json")
    meta = json.load(open(meta_path)) if os.path.exists(meta_path) else {}
    stars = sys.argv[1:] or re.findall(r'\n    id: "(\w+)", name:', src)
    for s in stars:
        build(s, src, meta)
        print("done", s)
    meta = {k: v for k, v in meta.items() if os.path.exists(os.path.join(ROOT, k))}  # drop deleted pictures
    json.dump(meta, open(meta_path, "w"), indent=0, sort_keys=True)
    with open(os.path.join(ROOT, "js/idle.js"), "w") as f:
        f.write("// Made by tools/make_idle.py - idle animation sprite sheets for every Star look and recolor.\n")
        f.write("// w/h: size of the trimmed still picture; pad: extra space around it in each frame.\n")
        f.write("const IDLE_ANIM = " + json.dumps(meta, sort_keys=True) + ";\n")
    print(len(meta), "sheets")
