"""Three extra battle themes for Meowzart's music shop (Free Play), rendered with numpy.
  surf     -> assets/music/battle_surf.ogg     "Surf's Up Spike": surf rock, E major, 172 bpm
  neon     -> assets/music/battle_neon.ogg     "Neon Rally": synthwave, A minor, 118 bpm
  thunder  -> assets/music/battle_thunder.ogg  "Thunder Court": epic drums and brass, D minor, 136 bpm
Each is three 8-bar sections, rendered twice and the second pass kept, so it loops seamlessly.
Run: python3 tools/make_battle_themes.py [surf] [neon] [thunder]"""
import sys, subprocess, tempfile, wave
import numpy as np
sys.path.insert(0, "tools")
from make_menu_theme import SR, band, noise
from make_scene_music import Mix, marimba, clap, shaker
from make_eclipse_theme import saw, env, lowpass, bass, arp, stab, pad, lead, kick, snare, hat, crash, tom

rng = np.random.default_rng(31)
hz = lambda m: 440 * 2 ** ((m - 69) / 12)


def pluck(m, dur, vel, cut=3800):
    """twangy surf guitar: bright saw with a fast decay and a little spring wobble"""
    n = int((dur + 0.3) * SR); t = np.arange(n) / SR; f = hz(m)
    vib = 1 + 0.004 * np.sin(2 * np.pi * 6 * t)
    ph = 2 * np.pi * np.cumsum(f * vib) / SR
    x = sum(np.sin(h * ph) / h for h in range(1, int(7000 / f)))
    x = lowpass(x * 0.5, cut) * (np.exp(-t / 0.35) * 0.8 + 0.2 * np.exp(-t / 1.2))
    x = np.tanh(2.0 * x) / np.tanh(2.0)
    return x * env(n, 0.002, 0.5, 0.6, dur, 0.06) * vel


def organ(notes, dur, vel):
    """short, punchy combo-organ chord for the off-beat skank"""
    n = int((dur + 0.08) * SR); t = np.arange(n) / SR; x = np.zeros(n)
    for m in notes:
        f = hz(m)
        for h, a in ((1, 1), (2, 0.6), (3, 0.35), (4, 0.2)): x += a * np.sin(2 * np.pi * f * h * t)
    return x * env(n, 0.003, 0.05, 0.4, dur, 0.03) * vel / len(notes)


def pump_pad(notes, beat, vel, cut=2000):
    """synthwave pad that 'ducks' on every beat, like it's sidechained to the kick"""
    n = int(beat * SR); t = np.arange(n) / SR; x = np.zeros(n)
    for m in notes:
        for d in (-10, 0, 10): x += saw(hz(m), n, d)
    duck = 1 - 0.85 * np.exp(-t / (beat * 0.22))
    return lowpass(x, cut) * duck * vel / len(notes)


def brass(notes, dur, vel):
    """big low brass hit: detuned saws with a filter that swells open"""
    n = int((dur + 0.35) * SR); t = np.arange(n) / SR; x = np.zeros(n)
    for m in notes:
        for d in (-6, 0, 7): x += saw(hz(m), n, d)
    sw = np.minimum(1, t / 0.06)
    x = lowpass(x, 900) * (1 - sw) + lowpass(x, 2600) * sw
    x = np.tanh(1.4 * x / len(notes)) / np.tanh(1.4)
    return x * env(n, 0.02, 0.25, 0.65, dur, 0.12) * vel


def taiko(vel, low=True):
    n = int(0.7 * SR); t = np.arange(n) / SR
    f = (62 if low else 110) * (1 + 0.6 * np.exp(-t / 0.03))
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / (0.35 if low else 0.18))
    x += band(noise(n), 300, 2500) * np.exp(-t / 0.02) * 0.5   # the stick on the skin
    return np.tanh(1.8 * x) * vel


def write(out, path):
    with tempfile.NamedTemporaryFile(suffix=".wav") as f:
        with wave.open(f.name, "wb") as w:
            w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
            w.writeframes((out * 32767).astype("<i2").tobytes())
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", f.name, "-c:a", "libvorbis", "-q:a", "5", path], check=True)


def melody(mx, line, t0, B, fn, vel, pan=0.1, rev=0.3, legato=0.95):
    for b, m, ln in line:
        mx.add(fn(m, ln * B * legato, vel), t0 + b * B, pan=pan, rev=rev)


# ================================================================ Surf's Up Spike (E major, 172 bpm)
def surf():
    BPM = 172; B = 60 / BPM
    CH = {"E": ([64, 68, 71], 40), "A": ([64, 69, 73], 45), "B": ([66, 71, 75], 47), "C#m": ([64, 68, 73], 37),
          "G#m": ([63, 68, 71], 44), "F#m": ([66, 69, 73], 42)}
    PROG = ["E", "E", "A", "A", "B", "A", "E", "B",
            "C#m", "A", "E", "B", "C#m", "A", "F#m", "B",
            "E", "G#m", "A", "B", "E", "G#m", "A", "B"]
    # the surf lead: a galloping hook, a call and answer, then the big climb
    L1 = [[(0, 76, .5), (.5, 76, .5), (1, 80, .5), (1.5, 83, 1), (3, 80, .5), (3.5, 83, .5)], [(0, 88, 2), (2, 85, 1), (3, 83, 1)],
          [(0, 81, .5), (.5, 81, .5), (1, 85, .5), (1.5, 88, 1), (3, 85, .5), (3.5, 81, .5)], [(0, 83, 3), (3, 80, 1)],
          [(0, 78, .5), (.5, 78, .5), (1, 83, .5), (1.5, 87, 1), (3, 83, 1)], [(0, 85, 1), (1, 83, 1), (2, 81, 1), (3, 80, 1)],
          [(0, 76, .5), (.5, 80, .5), (1, 83, .5), (1.5, 88, 1.5), (3, 87, 1)], [(0, 83, 2), (2, 78, 1), (3, 75, 1)]]
    L2 = [[(0, 80, 1.5), (1.5, 76, .5), (2, 80, 1), (3, 81, 1)], [(0, 85, 3), (3, 81, 1)],
          [(0, 83, 1.5), (1.5, 80, .5), (2, 76, 1), (3, 80, 1)], [(0, 78, 3), (3, 75, 1)],
          [(0, 80, 1.5), (1.5, 76, .5), (2, 80, 1), (3, 85, 1)], [(0, 88, 2), (2, 85, 1), (3, 81, 1)],
          [(0, 81, 1), (1, 85, 1), (2, 88, 1), (3, 90, 1)], [(0, 87, 3), (3, 83, 1)]]
    L3 = [[(0, 88, .5), (.5, 87, .5), (1, 88, .5), (1.5, 83, .5), (2, 80, 1), (3, 83, 1)], [(0, 80, 2), (2, 83, 1), (3, 87, 1)],
          [(0, 88, .5), (.5, 87, .5), (1, 88, .5), (1.5, 85, .5), (2, 81, 1), (3, 85, 1)], [(0, 87, 2), (2, 90, 2)],
          [(0, 88, .5), (.5, 87, .5), (1, 88, .5), (1.5, 83, .5), (2, 80, 1), (3, 83, 1)], [(0, 80, 2), (2, 83, 1), (3, 87, 1)],
          [(0, 88, 1), (1, 90, 1), (2, 92, 1), (3, 90, .5), (3.5, 87, .5)], [(0, 88, 2), (2, 83, 1), (3, 87, 1)]]
    bars = len(PROG); LOOP = bars * 4 * B
    mx = Mix(2 * LOOP)
    for rep in range(2):
        for bar, name in enumerate(PROG):
            t0 = (rep * bars + bar) * 4 * B; sec, inbar = divmod(bar, 8)
            notes, root = CH[name]
            # galloping surf bass: root-root-fifth-octave in eighths
            for k, off in enumerate((0, 0, 7, 12, 0, 0, 7, 10)):
                mx.add(bass(root + off, 0.45 * B, 0.48), t0 + k / 2 * B, rev=0.03)
            # the off-beat organ skank
            for b in (0.5, 1.5, 2.5, 3.5):
                mx.add(organ(notes, 0.3 * B, 0.3), t0 + b * B, pan=-0.35, rev=0.2)
            # marimba sparkle in the middle section
            if sec == 1:
                for k in range(8): mx.add(marimba(notes[k % 3] + 12, 0.4 * B, 0.12), t0 + k / 2 * B, pan=0.45, rev=0.3)
            line = (L1, L2, L3)[sec][inbar]
            melody(mx, line, t0, B, pluck, 0.32, pan=0.15, rev=0.45)
            # drums: driving surf beat, double-time snare in the last section
            for b in (0, 1.5, 2, 2.75): mx.add(kick(0.75 if b in (0, 2) else 0.5), t0 + b * B, rev=0.03)
            for b in ((1, 3) if sec < 2 else (1, 2.5, 3)):
                if not (inbar == 7 and b == 3): mx.add(snare(0.5), t0 + b * B, rev=0.35)
            for b in (1, 3): mx.add(clap(0.3), t0 + b * B, pan=0.2, rev=0.3)
            for k in range(16): mx.add(shaker(0.11 if k % 2 else 0.17), t0 + k / 4 * B, pan=0.4, rev=0.05)
            for k in range(4): mx.add(hat(0.08, open_=True), t0 + (k + 0.5) * B, pan=-0.3, rev=0.1)
            if inbar == 0: mx.add(crash(0.2), t0, pan=-0.3, rev=0.3)
            if inbar == 7:  # surf tom roll into the next section
                for i, m in enumerate((55, 52, 48, 45, 43, 40)): mx.add(tom(m, 0.55), t0 + (2.5 + i / 4) * B, pan=-0.4 + 0.15 * i, rev=0.3)
    return mx.finish(LOOP, verb_secs=1.6, verb_tau=0.4, wet=0.7, drive=1.5), LOOP


# ================================================================ Neon Rally (A minor, 118 bpm)
def neon():
    BPM = 118; B = 60 / BPM
    CH = {"Am": ([57, 60, 64], 33), "F": ([57, 60, 65], 29), "C": ([55, 60, 64], 36), "G": ([55, 59, 62], 31),
          "E": ([56, 59, 64], 28), "Dm": ([57, 62, 65], 38)}
    PROG = ["Am", "Am", "F", "F", "C", "C", "G", "E",
            "Am", "F", "C", "G", "Am", "F", "Dm", "E",
            "F", "G", "Am", "Am", "F", "G", "E", "E"]
    LA = [[(0, 76, 1), (1, 72, .5), (1.5, 74, .5), (2, 76, 1.5), (3.5, 79, .5)], [(0, 77, 2), (2, 76, 1), (3, 74, 1)],
          [(0, 72, 1), (1, 74, 1), (2, 77, 1.5), (3.5, 76, .5)], [(0, 74, 3), (3, 72, 1)],
          [(0, 76, 1), (1, 72, .5), (1.5, 74, .5), (2, 76, 1.5), (3.5, 79, .5)], [(0, 81, 2), (2, 79, 1), (3, 76, 1)],
          [(0, 74, 1), (1, 76, 1), (2, 79, 1), (3, 83, 1)], [(0, 80, 4)]]
    LB = [[(0, 81, 1.5), (1.5, 84, .5), (2, 83, 1), (3, 81, 1)], [(0, 77, 3), (3, 76, 1)],
          [(0, 79, 1.5), (1.5, 84, .5), (2, 83, 1), (3, 79, 1)], [(0, 79, 2), (2, 83, 2)],
          [(0, 81, 1.5), (1.5, 84, .5), (2, 86, 1), (3, 84, 1)], [(0, 81, 2), (2, 77, 2)],
          [(0, 77, 1), (1, 81, 1), (2, 86, 1), (3, 84, 1)], [(0, 83, 2), (2, 80, 2)]]
    LC = [[(0, 84, .5), (.5, 81, .5), (1, 77, .5), (1.5, 81, .5), (2, 84, 1), (3, 86, 1)], [(0, 86, .5), (.5, 83, .5), (1, 79, .5), (1.5, 83, .5), (2, 86, 2)],
          [(0, 88, 1.5), (1.5, 84, .5), (2, 81, 2)], [(0, 76, 1), (1, 79, 1), (2, 81, 1), (3, 84, 1)],
          [(0, 84, .5), (.5, 81, .5), (1, 77, .5), (1.5, 81, .5), (2, 84, 1), (3, 86, 1)], [(0, 86, .5), (.5, 83, .5), (1, 79, .5), (1.5, 83, .5), (2, 86, 2)],
          [(0, 88, 2), (2, 83, 2)], [(0, 80, 2), (2, 83, 1), (3, 88, 1)]]
    bars = len(PROG); LOOP = bars * 4 * B
    mx = Mix(2 * LOOP)
    for rep in range(2):
        for bar, name in enumerate(PROG):
            t0 = (rep * bars + bar) * 4 * B; sec, inbar = divmod(bar, 8)
            notes, root = CH[name]
            # octave-bouncing sixteenth bass
            for k in range(16):
                mx.add(bass(root + (12 if k % 2 else 0), 0.22 * B, 0.42 if k % 4 == 0 else 0.3), t0 + k / 4 * B, rev=0.02)
            # pumping pad on every beat
            for b in range(4): mx.add(pump_pad([n + 12 for n in notes], B, 0.16, cut=1400 + 900 * sec), t0 + b * B, pan=-0.1, rev=0.35)
            # arpeggio, opening up across each section
            for k in range(16):
                m = [notes[0], notes[1], notes[2], notes[0] + 12][k % 4] + 12
                mx.add(arp(m, 0.18 * B, 0.1 if k % 4 else 0.14, 1500 + 3000 * inbar / 7), t0 + k / 4 * B, pan=(0.55 if k % 2 else -0.55), rev=0.4)
            melody(mx, (LA, LB, LC)[sec][inbar], t0, B, lead, 0.27 if sec else 0.22, pan=0.05, rev=0.55)
            # four on the floor, a big gated snare on 2 and 4
            for b in range(4): mx.add(kick(0.9), t0 + b * B, rev=0.02)
            for b in (1, 3): mx.add(snare(0.5), t0 + b * B, rev=0.8); mx.add(clap(0.25), t0 + b * B, rev=0.6)
            for k in range(8): mx.add(hat(0.12 if k % 2 else 0.07, open_=(k % 2 == 1)), t0 + k / 2 * B, pan=0.3, rev=0.1)
            if inbar == 0: mx.add(crash(0.2), t0, rev=0.4)
            if inbar == 7:
                for k in range(8): mx.add(snare(0.15 + 0.05 * k), t0 + (2 + k / 4) * B, rev=0.5)  # snare build
    return mx.finish(LOOP, verb_secs=2.4, verb_tau=0.6, wet=0.8, drive=1.4), LOOP


# ================================================================ Thunder Court (D minor, 136 bpm)
def thunder():
    BPM = 136; B = 60 / BPM
    CH = {"Dm": ([62, 65, 69], 38), "Bb": ([62, 65, 70], 34), "C": ([60, 64, 67], 36), "A": ([61, 64, 69], 33),
          "F": ([60, 65, 69], 41), "Gm": ([62, 67, 70], 31)}
    PROG = ["Dm", "Dm", "Bb", "C", "Dm", "Dm", "Bb", "A",
            "Dm", "Bb", "F", "C", "Gm", "Bb", "A", "A",
            "Bb", "C", "Dm", "Dm", "Bb", "C", "A", "A"]
    LB = [[(0, 74, 1.5), (1.5, 77, .5), (2, 81, 2)], [(0, 79, 1), (1, 77, 1), (2, 76, 1), (3, 74, 1)],
          [(0, 77, 1.5), (1.5, 74, .5), (2, 70, 2)], [(0, 72, 1), (1, 76, 1), (2, 79, 2)],
          [(0, 74, 1.5), (1.5, 77, .5), (2, 81, 2)], [(0, 86, 2), (2, 84, 1), (3, 81, 1)],
          [(0, 82, 1.5), (1.5, 81, .5), (2, 79, 1), (3, 77, 1)], [(0, 76, 3), (3, 73, 1)]]
    LC = [[(0, 82, 2), (2, 81, 1), (3, 79, 1)], [(0, 79, 2), (2, 84, 2)],
          [(0, 86, 2), (2, 84, 1), (3, 81, 1)], [(0, 81, 2), (2, 77, 1), (3, 81, 1)],
          [(0, 82, 1.5), (1.5, 84, .5), (2, 86, 2)], [(0, 88, 1.5), (1.5, 86, .5), (2, 84, 2)],
          [(0, 85, 2), (2, 88, 2)], [(0, 89, 3), (3, 88, 1)]]
    bars = len(PROG); LOOP = bars * 4 * B
    mx = Mix(2 * LOOP)
    for rep in range(2):
        for bar, name in enumerate(PROG):
            t0 = (rep * bars + bar) * 4 * B; sec, inbar = divmod(bar, 8)
            notes, root = CH[name]
            # pounding low string ostinato
            for k in range(8):
                mx.add(bass(root + (7 if k in (3, 6) else 0), 0.42 * B, 0.45), t0 + k / 2 * B, rev=0.05)
            # brass hits: sparse in section A, then full chords
            hits = (0, 2.5) if sec == 0 else (0, 1.5, 3)
            for b in hits: mx.add(brass([n - 12 for n in notes] + [notes[0]], 0.8 * B, 0.42), t0 + b * B, pan=-0.2, rev=0.45)
            if sec > 0: mx.add(pad(notes + [notes[0] + 12], 4 * B, 0.08), t0, pan=0.15, rev=0.6)
            if sec == 0:  # the intro: a low heroic motif on the brass
                for b, m, ln in ((0, 50, 1.5), (1.5, 53, .5), (2, 57, 1), (3, 55, 1)) if inbar % 2 == 0 else ((0, 53, 2), (2, 52, 2)):
                    mx.add(brass([m, m + 12], ln * B * 0.9, 0.35), t0 + b * B, pan=0.2, rev=0.4)
            else:
                melody(mx, (LB if sec == 1 else LC)[inbar], t0, B, lead, 0.3, pan=0.1, rev=0.5)
            # taiko pattern, a war-drum feel
            for b, low in ((0, True), (0.75, False), (1.5, True), (2, True), (2.75, False), (3.25, False), (3.5, True)):
                mx.add(taiko(0.55 if low else 0.35, low), t0 + b * B, pan=(-0.25 if low else 0.3), rev=0.35)
            for b in (1, 3):
                if not (inbar == 7 and b == 3): mx.add(snare(0.45), t0 + b * B, rev=0.55)
            mx.add(kick(0.8), t0, rev=0.03); mx.add(kick(0.6), t0 + 2 * B, rev=0.03)
            for k in range(8): mx.add(hat(0.07), t0 + k / 2 * B, pan=0.35, rev=0.1)
            if inbar == 0: mx.add(crash(0.26), t0, pan=-0.2, rev=0.5)
            if inbar == 7:  # thunder roll
                for k in range(8): mx.add(taiko(0.25 + 0.06 * k, k % 2 == 0), t0 + (2 + k / 4) * B, pan=-0.3 + 0.08 * k, rev=0.4)
    return mx.finish(LOOP, verb_secs=2.6, verb_tau=0.65, wet=0.85, drive=1.6), LOOP


THEMES = {"surf": (surf, "assets/music/battle_surf.ogg"), "neon": (neon, "assets/music/battle_neon.ogg"),
          "thunder": (thunder, "assets/music/battle_thunder.ogg")}

if __name__ == "__main__":
    for name in (sys.argv[1:] or list(THEMES)):
        fn, path = THEMES[name]
        out, loop = fn()
        write(out, path)
        print(f"wrote {path}  loop {loop:.1f}s  rms {np.sqrt(np.mean(out ** 2)):.3f}")
