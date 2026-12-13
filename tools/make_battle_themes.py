"""Three extra battle themes for Meowzart's music shop (Free Play), rendered with numpy.
  surf     -> assets/music/battle_surf.ogg     "Surf's Up Spike": surf rock, E major, 172 bpm
  neon     -> assets/music/battle_neon.ogg     "Neon Rally": synthwave, A minor, 118 bpm
  thunder  -> assets/music/battle_thunder.ogg  "Thunder Court": epic drums and brass, D minor, 136 bpm
  arcade   -> assets/music/battle_arcade.ogg   "Arcade Smash": 8-bit chiptune, C major, 160 bpm
  lava     -> assets/music/battle_lava.ogg     "Lava Riff": heavy rock, E minor, 150 bpm
  tiki     -> assets/music/battle_tiki.ogg     "Tiki Bump": tropical steel drums, F major, 104 bpm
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


# ---------------------------------------------------------------- extra instruments
def pulse(m, dur, vel, duty=0.25, slide=0.0):
    """NES-style pulse wave (band-limited), with an optional little pitch slide into the note"""
    n = int((dur + 0.02) * SR); t = np.arange(n) / SR; f = hz(m) * (1 - slide * np.exp(-t / 0.03))
    ph = 2 * np.pi * np.cumsum(f) / SR; x = np.zeros(n)
    for h in range(1, int(9000 / hz(m))):
        x += np.sin(np.pi * h * duty) / h * np.cos(h * ph)
    x *= 1.2
    e = np.ones(n); off = int(dur * SR); e[off:] = 0; e[:int(0.002 * SR)] = np.linspace(0, 1, int(0.002 * SR))
    return x * e * vel


def tri(m, dur, vel):
    """NES triangle bass"""
    n = int(dur * SR); t = np.arange(n) / SR; f = hz(m)
    x = 2 * np.abs(2 * ((f * t) % 1) - 1) - 1
    x = np.round(x * 8) / 8                                      # the 4-bit staircase
    e = np.ones(n); e[-int(0.004 * SR):] = np.linspace(1, 0, int(0.004 * SR))
    return x * e * vel


def nes_noise(vel, length=0.08, bright=True):
    n = int(length * SR); t = np.arange(n) / SR
    x = np.sign(rng.standard_normal(n // 8 + 1)).repeat(8)[:n]   # chunky lo-fi noise
    if not bright: x = lowpass(x, 2500)
    return x * np.exp(-t / (length / 3)) * vel


def guitar(notes, dur, vel, mute=False):
    """distorted power-chord guitar (two detuned layers, hard-clipped, then darkened)"""
    n = int((dur + (0.05 if mute else 0.25)) * SR); x = np.zeros(n)
    for m in notes:
        for d in (-7, 6): x += saw(hz(m), n, d)
    x = np.tanh(6 * x / len(notes))
    x = lowpass(x, 1400 if mute else 3200)
    t = np.arange(n) / SR
    e = env(n, 0.003, 0.08 if mute else 0.6, 0.1 if mute else 0.75, dur, 0.04)
    return x * e * vel


def steel(m, dur, vel):
    """steel drum: FM with an inharmonic ring"""
    n = int((dur + 0.6) * SR); t = np.arange(n) / SR; f = hz(m)
    x = np.sin(2 * np.pi * f * t + 1.4 * np.exp(-t / 0.12) * np.sin(2 * np.pi * f * 2.03 * t))
    x += 0.3 * np.sin(2 * np.pi * f * 3.98 * t) * np.exp(-t / 0.09)
    return x * env(n, 0.002, 0.45, 0.0) * vel


def conga(vel, high=True):
    n = int(0.3 * SR); t = np.arange(n) / SR; f = (330 if high else 220) * (1 + 0.25 * np.exp(-t / 0.01))
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.09) * vel


# ================================================================ Arcade Smash (C major, 160 bpm)
def arcade():
    BPM = 160; B = 60 / BPM
    CH = {"C": ([60, 64, 67], 36), "G": ([59, 62, 67], 43), "Am": ([60, 64, 69], 45), "F": ([60, 65, 69], 41),
          "Em": ([59, 64, 67], 40), "D": ([62, 66, 69], 38), "Dm": ([62, 65, 69], 38)}
    PROG = ["C", "G", "Am", "F", "C", "G", "F", "G",
            "Am", "Em", "F", "C", "Dm", "G", "C", "C",
            "F", "G", "Em", "Am", "F", "G", "D", "G"]
    L1 = [[(0, 79, .5), (.5, 79, .5), (1, 76, .5), (1.5, 79, .5), (2, 84, 1), (3, 79, 1)], [(0, 83, 1), (1, 81, .5), (1.5, 79, .5), (2, 74, 2)],
          [(0, 76, .5), (.5, 76, .5), (1, 72, .5), (1.5, 76, .5), (2, 81, 1), (3, 76, 1)], [(0, 77, 1), (1, 76, .5), (1.5, 74, .5), (2, 72, 2)],
          [(0, 79, .5), (.5, 79, .5), (1, 76, .5), (1.5, 79, .5), (2, 84, 1), (3, 88, 1)], [(0, 86, 1), (1, 83, 1), (2, 79, 2)],
          [(0, 81, .5), (.5, 84, .5), (1, 81, .5), (1.5, 77, .5), (2, 76, .5), (2.5, 77, .5), (3, 79, 1)], [(0, 74, .5), (.5, 79, .5), (1, 83, .5), (1.5, 86, .5), (2, 91, 2)]]
    L2 = [[(0, 76, 1.5), (1.5, 72, .5), (2, 69, 1), (3, 72, 1)], [(0, 71, 2), (2, 67, 2)],
          [(0, 72, 1.5), (1.5, 69, .5), (2, 65, 1), (3, 69, 1)], [(0, 67, 3), (3, 64, 1)],
          [(0, 74, 1.5), (1.5, 77, .5), (2, 81, 1), (3, 77, 1)], [(0, 79, 1), (1, 77, 1), (2, 74, 1), (3, 71, 1)],
          [(0, 72, .5), (.5, 76, .5), (1, 79, .5), (1.5, 84, .5), (2, 88, 1.5), (3.5, 86, .5)], [(0, 84, 4)]]
    L3 = [[(0, 81, .25), (.25, 84, .25), (.5, 89, .5), (1, 88, .5), (1.5, 84, .5), (2, 81, 1), (3, 84, 1)], [(0, 83, .25), (.25, 86, .25), (.5, 91, .5), (1, 89, .5), (1.5, 86, .5), (2, 83, 2)],
          [(0, 79, .5), (.5, 83, .5), (1, 88, 1), (2, 86, 1), (3, 83, 1)], [(0, 81, 1), (1, 84, 1), (2, 88, 2)],
          [(0, 81, .25), (.25, 84, .25), (.5, 89, .5), (1, 88, .5), (1.5, 84, .5), (2, 81, 1), (3, 84, 1)], [(0, 83, .25), (.25, 86, .25), (.5, 91, .5), (1, 89, .5), (1.5, 86, .5), (2, 83, 2)],
          [(0, 86, .5), (.5, 85, .5), (1, 86, .5), (1.5, 90, .5), (2, 93, 2)], [(0, 91, .5), (.5, 86, .5), (1, 83, .5), (1.5, 79, .5), (2, 74, .5), (2.5, 79, .5), (3, 83, .5), (3.5, 86, .5)]]
    bars = len(PROG); LOOP = bars * 4 * B
    mx = Mix(2 * LOOP)
    for rep in range(2):
        for bar, name in enumerate(PROG):
            t0 = (rep * bars + bar) * 4 * B; sec, inbar = divmod(bar, 8)
            notes, root = CH[name]
            # triangle bass: root / octave bounce
            for k in range(8):
                mx.add(tri(root + (12 if k % 2 else 0), 0.45 * B, 0.42), t0 + k / 2 * B, rev=0.0)
            # second pulse: fast arpeggiated chords (the classic chiptune trick)
            for k in range(16):
                mx.add(pulse(notes[k % 3] + 12, 0.24 * B, 0.07, duty=0.125), t0 + k / 4 * B, pan=-0.3, rev=0.05)
            # lead pulse with a little slide on the long notes
            for b, m, ln in (L1, L2, L3)[sec][inbar]:
                mx.add(pulse(m, ln * B * 0.88, 0.14, duty=0.5 if sec == 1 else 0.25, slide=0.03 if ln >= 1 else 0), t0 + b * B, pan=0.15, rev=0.12)
                if sec == 2: mx.add(pulse(m, ln * B * 0.88, 0.05, duty=0.25), t0 + (b + 0.25) * B, pan=-0.4, rev=0.12)  # echo
            # noise-channel drums
            for b in (0, 1.5, 2, 2.5): mx.add(tri(28, 0.12, 0.6), t0 + b * B)                  # kick blip
            for b in (1, 3): mx.add(nes_noise(0.45, 0.14, bright=False), t0 + b * B, rev=0.1)  # snare
            for k in range(8): mx.add(nes_noise(0.12 if k % 2 else 0.18, 0.04), t0 + k / 2 * B, pan=0.3)
            if inbar == 7:
                for k in range(4): mx.add(nes_noise(0.3, 0.06, bright=False), t0 + (3 + k / 4) * B)
    return mx.finish(LOOP, verb_secs=0.8, verb_tau=0.2, wet=0.3, drive=1.2), LOOP


# ================================================================ Lava Riff (E minor, 150 bpm)
def lava():
    BPM = 150; B = 60 / BPM
    PC = lambda r: [r, r + 7, r + 12]                    # power chord
    CH = {"E": 40, "G": 43, "A": 45, "C": 48, "D": 50, "B": 47}
    PROG = ["E", "E", "G", "A", "E", "E", "C", "B",
            "E", "D", "C", "B", "E", "D", "C", "B",
            "A", "C", "D", "E", "A", "C", "D", "B"]
    # the main riff (palm mutes on the low E, chord stabs on top)
    RIFF = [(0, 0, .5, 1), (.5, 0, .5, 1), (1, 0, .5, 1), (1.5, 3, .5, 0), (2, 0, .5, 1), (2.5, 0, .5, 1), (3, 5, .5, 0), (3.5, 6, .5, 0)]
    LB = [[(0, 76, 1.5), (1.5, 79, .5), (2, 83, 2)], [(0, 81, 1), (1, 79, 1), (2, 76, 2)],
          [(0, 79, 1.5), (1.5, 81, .5), (2, 83, 1), (3, 86, 1)], [(0, 83, 3), (3, 78, 1)],
          [(0, 76, 1.5), (1.5, 79, .5), (2, 83, 2)], [(0, 86, 1), (1, 83, 1), (2, 81, 2)],
          [(0, 79, 1), (1, 81, 1), (2, 83, 1), (3, 88, 1)], [(0, 87, 4)]]
    LC = [[(0, 88, .5), (.5, 86, .5), (1, 83, .5), (1.5, 81, .5), (2, 83, 1), (3, 86, 1)], [(0, 84, 2), (2, 88, 2)],
          [(0, 86, .5), (.5, 84, .5), (1, 81, .5), (1.5, 79, .5), (2, 81, 1), (3, 84, 1)], [(0, 83, 2), (2, 88, 2)],
          [(0, 88, .5), (.5, 86, .5), (1, 83, .5), (1.5, 81, .5), (2, 83, 1), (3, 86, 1)], [(0, 84, 2), (2, 91, 2)],
          [(0, 90, 1), (1, 88, 1), (2, 86, 1), (3, 90, 1)], [(0, 87, 2), (2, 83, 1), (3, 86, 1)]]
    bars = len(PROG); LOOP = bars * 4 * B
    mx = Mix(2 * LOOP)
    for rep in range(2):
        for bar, name in enumerate(PROG):
            t0 = (rep * bars + bar) * 4 * B; sec, inbar = divmod(bar, 8)
            r = CH[name]
            if sec == 0:
                for b, off, ln, mute in RIFF:
                    if mute: mx.add(guitar(PC(r), ln * B * 0.6, 0.5, mute=True), t0 + b * B, pan=-0.45, rev=0.05)
                    else: mx.add(guitar(PC(r + off), ln * B * 0.9, 0.45), t0 + b * B, pan=-0.45, rev=0.1)
            else:  # big ringing chords, double-tracked left and right
                for b, ln in ((0, 1.5), (1.5, 1), (2.5, 1.5)):
                    mx.add(guitar(PC(r), ln * B * 0.95, 0.4), t0 + b * B, pan=-0.6, rev=0.15)
                    mx.add(guitar(PC(r), ln * B * 0.95, 0.4), t0 + (b + 0.01) * B, pan=0.6, rev=0.15)
                for b, m, ln in (LB if sec == 1 else LC)[inbar]:
                    mx.add(lead(m, ln * B * 0.95, 0.3), t0 + b * B, pan=0.1, rev=0.4)
            for k in range(8): mx.add(bass(r - 12 + 12 * (sec == 0 and k % 4 == 3), 0.45 * B, 0.5), t0 + k / 2 * B, rev=0.02)
            # rock drums: double kicks in the chorus
            kicks = (0, 2, 2.5) if sec == 0 else (0, .5, 1.5, 2, 2.5, 3.5)
            for b in kicks: mx.add(kick(0.85), t0 + b * B, rev=0.03)
            for b in (1, 3):
                if not (inbar == 7 and b == 3): mx.add(snare(0.6), t0 + b * B, rev=0.35)
            for k in range(8): mx.add(hat(0.1 if k % 2 else 0.14, open_=(sec > 0 and k % 2 == 0)), t0 + k / 2 * B, pan=0.35, rev=0.1)
            if inbar in (0, 4) and sec > 0: mx.add(crash(0.24), t0, pan=-0.3, rev=0.3)
            if inbar == 7:
                for i, m in enumerate((57, 55, 52, 50, 47, 45, 43, 40)): mx.add(tom(m, 0.6), t0 + (2 + i / 4) * B, pan=-0.45 + 0.12 * i, rev=0.25)
    return mx.finish(LOOP, verb_secs=1.5, verb_tau=0.35, wet=0.5, drive=1.25), LOOP


# ================================================================ Tiki Bump (F major, 104 bpm)
def tiki():
    BPM = 104; B = 60 / BPM
    CH = {"F": ([65, 69, 72], 41), "Bb": ([65, 70, 74], 46), "C": ([64, 67, 72], 36), "Dm": ([62, 65, 69], 38),
          "Gm": ([62, 67, 70], 43), "Am": ([64, 69, 72], 45)}
    PROG = ["F", "F", "Bb", "C", "F", "Dm", "Bb", "C",
            "Dm", "Am", "Bb", "F", "Gm", "C", "F", "C",
            "Bb", "C", "Am", "Dm", "Bb", "C", "F", "F"]
    LA = [[(0, 77, .75), (.75, 81, .75), (1.5, 84, .5), (2, 81, 1), (3, 79, 1)], [(0, 77, 2), (2, 72, 2)],
          [(0, 74, .75), (.75, 77, .75), (1.5, 82, .5), (2, 81, 1), (3, 79, 1)], [(0, 79, 3), (3, 76, 1)],
          [(0, 77, .75), (.75, 81, .75), (1.5, 84, .5), (2, 86, 1), (3, 84, 1)], [(0, 81, 2), (2, 77, 2)],
          [(0, 82, .75), (.75, 81, .75), (1.5, 79, .5), (2, 77, 1), (3, 74, 1)], [(0, 76, 2), (2, 79, 2)]]
    LB = [[(0, 81, 1), (1, 77, .5), (1.5, 74, .5), (2, 77, 2)], [(0, 76, 1), (1, 72, .5), (1.5, 76, .5), (2, 79, 2)],
          [(0, 82, 1), (1, 77, .5), (1.5, 74, .5), (2, 77, 1), (3, 81, 1)], [(0, 84, 4)],
          [(0, 82, 1), (1, 79, .5), (1.5, 74, .5), (2, 79, 2)], [(0, 79, 1), (1, 76, .5), (1.5, 72, .5), (2, 76, 2)],
          [(0, 77, .75), (.75, 81, .75), (1.5, 84, 1.5), (3, 89, 1)], [(0, 88, 4)]]
    LC = [[(0, 86, .5), (.5, 84, .5), (1, 82, .5), (1.5, 84, .5), (2, 86, 1), (3, 89, 1)], [(0, 88, 2), (2, 84, 2)],
          [(0, 84, .5), (.5, 81, .5), (1, 76, .5), (1.5, 81, .5), (2, 84, 2)], [(0, 86, 2), (2, 81, 2)],
          [(0, 86, .5), (.5, 84, .5), (1, 82, .5), (1.5, 84, .5), (2, 86, 1), (3, 89, 1)], [(0, 88, 2), (2, 91, 2)],
          [(0, 89, .75), (.75, 88, .75), (1.5, 84, .5), (2, 81, 1), (3, 79, 1)], [(0, 77, 4)]]
    bars = len(PROG); LOOP = bars * 4 * B
    mx = Mix(2 * LOOP)
    for rep in range(2):
        for bar, name in enumerate(PROG):
            t0 = (rep * bars + bar) * 4 * B; sec, inbar = divmod(bar, 8)
            notes, root = CH[name]
            # bouncy island bass: 3-3-2 groove
            for b, off in ((0, 0), (0.75, 0), (1.5, 7), (2, 12), (2.75, 7), (3.5, 0)):
                mx.add(bass(root + off, 0.4 * B, 0.5), t0 + b * B, rev=0.03)
            # off-beat strums on the steel drum chords
            for b in (0.5, 1.5, 2.5, 3.5):
                for i, m in enumerate(notes): mx.add(steel(m, 0.3 * B, 0.1), t0 + (b + i * 0.02) * B, pan=-0.35, rev=0.3)
            if sec > 0: mx.add(pad([n - 12 for n in notes], 4 * B, 0.05), t0, rev=0.5)
            # the steel drum melody, doubled an octave up in the last section
            for b, m, ln in (LA, LB, LC)[sec][inbar]:
                mx.add(steel(m, ln * B, 0.3), t0 + b * B, pan=0.15, rev=0.4)
                if sec == 2: mx.add(steel(m + 12, ln * B, 0.09), t0 + b * B, pan=0.45, rev=0.4)
            # dembow-ish beat: kick on every beat, snare/clap on the 3-3-2 pushes
            for b in range(4): mx.add(kick(0.8), t0 + b * B, rev=0.02)
            for b in (0.75, 1.5, 2.75, 3.5): mx.add(clap(0.25), t0 + b * B, pan=0.1, rev=0.3)
            for b in (1, 3): mx.add(snare(0.3), t0 + b * B, rev=0.3)
            for k in range(16): mx.add(shaker(0.1 if k % 2 else 0.15), t0 + k / 4 * B, pan=0.4, rev=0.05)
            for b, hi in ((0.5, True), (1, False), (2.5, True), (3, True), (3.25, False)): mx.add(conga(0.25, hi), t0 + b * B, pan=-0.2, rev=0.2)
            if inbar == 0: mx.add(crash(0.15), t0, rev=0.3)
            if inbar == 7:
                for k in range(6): mx.add(conga(0.25, k % 2 == 0), t0 + (2.5 + k / 4) * B, pan=-0.4 + 0.15 * k, rev=0.2)
    return mx.finish(LOOP, verb_secs=1.8, verb_tau=0.45, wet=0.7, drive=1.4), LOOP


THEMES = {"surf": (surf, "assets/music/battle_surf.ogg"), "neon": (neon, "assets/music/battle_neon.ogg"),
          "thunder": (thunder, "assets/music/battle_thunder.ogg"), "arcade": (arcade, "assets/music/battle_arcade.ogg"),
          "lava": (lava, "assets/music/battle_lava.ogg"), "tiki": (tiki, "assets/music/battle_tiki.ogg")}

if __name__ == "__main__":
    for name in (sys.argv[1:] or list(THEMES)):
        fn, path = THEMES[name]
        out, loop = fn()
        write(out, path)
        print(f"wrote {path}  loop {loop:.1f}s  rms {np.sqrt(np.mean(out ** 2)):.3f}")
