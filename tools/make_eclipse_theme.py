"""Team Eclipse battle theme: dark, driving, intense (C minor, 148 bpm).
Distorted bass, pulsing arpeggios, string stabs, a menacing synth lead, a dark pad and hard drums.
Three sections (riff / lead / climb), rendered twice and the second pass kept, so it loops seamlessly.
Writes assets/music/eclipse.ogg.   Run: python3 tools/make_eclipse_theme.py"""
import sys, subprocess, tempfile, wave
import numpy as np
sys.path.insert(0, "tools")
from make_menu_theme import SR, band, noise, release
from make_scene_music import Mix
from scipy.signal import butter, sosfilt

rng = np.random.default_rng(23)
BPM = 148; B = 60 / BPM
hz = lambda m: 440 * 2 ** ((m - 69) / 12)


def lowpass(x, f, order=2): return sosfilt(butter(order, min(f, SR / 2 - 100), fs=SR, output="sos"), x)


def saw(f, n, detune=0.0, phase=None):
    t = np.arange(n) / SR; x = np.zeros(n); f = f * 2 ** (detune / 1200)
    ph = rng.random() * 6.28 if phase is None else phase
    for h in range(1, max(2, int(9000 / f))):
        x += np.sin(2 * np.pi * f * h * t + ph * h) / h
    return x * 0.6


def env(n, a, d, s, r_at=None, r=0.05):
    t = np.arange(n) / SR
    e = np.where(t < a, t / max(a, 1e-4), s + (1 - s) * np.exp(-(t - a) / d))
    if r_at is not None:
        ri = int(r_at * SR)
        if ri < n: e[ri:] *= np.exp(-np.arange(n - ri) / SR / r)
    return e


def bass(m, dur, vel):
    n = int((dur + 0.08) * SR); f = hz(m)
    x = saw(f, n) + 0.8 * np.sin(2 * np.pi * f * np.arange(n) / SR)
    k = np.exp(-np.arange(n) / SR / 0.05)          # bright pluck at the start, then dark
    x = lowpass(x, 1600) * k + lowpass(x, 700) * (1 - k)
    x = np.tanh(2.2 * x) / np.tanh(2.2)
    return x * env(n, 0.003, 0.15, 0.6, dur, 0.03) * vel


def arp(m, dur, vel, cut=2600):
    n = int((dur + 0.15) * SR); x = saw(hz(m), n) + saw(hz(m), n, 9)
    return lowpass(x, cut) * env(n, 0.002, 0.06, 0.0) * vel


def stab(notes, dur, vel):
    n = int((dur + 0.3) * SR); x = np.zeros(n)
    for m in notes:
        for d in (-8, 0, 8): x += saw(hz(m), n, d)
    return lowpass(x, 2200) * env(n, 0.004, 0.09, 0.25, dur, 0.06) * vel / len(notes)


def pad(notes, dur, vel):
    n = int((dur + 0.8) * SR); x = np.zeros(n)
    for m in notes:
        for d in (-12, -4, 5, 13): x += saw(hz(m), n, d)
    t = np.arange(n) / SR
    a = np.minimum(1, t / 0.5) * np.clip((dur + 0.8 - t) / 0.8, 0, 1)
    return lowpass(x, 1500) * a * vel / len(notes)


def lead(m, dur, vel):
    n = int((dur + 0.25) * SR); t = np.arange(n) / SR; f = hz(m)
    vib = 1 + 0.006 * np.sin(2 * np.pi * 5.5 * t) * np.minimum(1, t / 0.25)
    ph = 2 * np.pi * np.cumsum(f * vib) / SR
    x = np.zeros(n)
    for h in range(1, int(8000 / f)):
        x += (np.sin(h * ph) + np.sin(h * ph * 1.004)) / h
    x = lowpass(x * 0.4, 3200)
    x = np.tanh(1.6 * x) / np.tanh(1.6)
    return x * env(n, 0.012, 0.3, 0.7, dur, 0.08) * vel


def kick(vel):
    n = int(0.4 * SR); t = np.arange(n) / SR
    f = 45 + 110 * np.exp(-t / 0.03)
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.16)
    x += band(noise(n), 2000, 8000) * np.exp(-t / 0.004) * 0.4  # beater click
    return np.tanh(1.5 * x) * vel


def snare(vel):
    n = int(0.35 * SR); t = np.arange(n) / SR
    x = band(noise(n), 1200, 7000) * np.exp(-t / 0.09) + np.sin(2 * np.pi * 185 * t) * np.exp(-t / 0.05) * 0.8
    return x * vel


def hat(vel, open_=False):
    n = int((0.25 if open_ else 0.06) * SR); t = np.arange(n) / SR
    return band(noise(n), 7000, 15000) * np.exp(-t / (0.08 if open_ else 0.015)) * vel


def crash(vel):
    n = int(1.8 * SR); t = np.arange(n) / SR
    return band(noise(n), 4000, 16000) * np.exp(-t / 0.5) * vel


def tom(m, vel):
    n = int(0.3 * SR); t = np.arange(n) / SR; f = hz(m) * (1 + 0.5 * np.exp(-t / 0.02))
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.12) * vel


CH = {"Cm": ([60, 63, 67], 36), "Ab": ([60, 63, 68], 44), "Bb": ([62, 65, 70], 46), "Eb": ([63, 67, 70], 39),
      "Fm": ([60, 65, 68], 41), "G": ([59, 62, 67], 43)}
A = ["Cm", "Cm", "Ab", "Bb", "Cm", "Cm", "Ab", "G"]
Bs = ["Cm", "Ab", "Eb", "Bb", "Cm", "Ab", "Fm", "G"]
C = ["Ab", "Bb", "Cm", "Cm", "Ab", "Bb", "G", "G"]
PROG = A + Bs + C
LEAD_B = [
    [(0, 72, 1.5), (1.5, 75, .5), (2, 79, 1), (3, 77, .5), (3.5, 75, .5)], [(0, 75, 1), (1, 72, 1), (2, 68, 2)],
    [(0, 70, 1.5), (1.5, 74, .5), (2, 75, 1), (3, 79, 1)], [(0, 77, 3), (3, 74, 1)],
    [(0, 72, 1.5), (1.5, 75, .5), (2, 79, 1), (3, 84, 1)], [(0, 82, 1), (1, 80, 1), (2, 79, 1), (3, 75, 1)],
    [(0, 77, 1.5), (1.5, 80, .5), (2, 84, 1), (3, 80, 1)], [(0, 79, 2), (2, 83, 1), (3, 86, 1)],
]
LEAD_C = [
    [(0, 84, 1), (1, 82, .5), (1.5, 80, .5), (2, 79, 1), (3, 80, 1)], [(0, 82, 2), (2, 77, 1), (3, 79, 1)],
    [(0, 84, 1.5), (1.5, 82, .5), (2, 79, 1), (3, 75, 1)], [(0, 79, 3), (3, 72, .5), (3.5, 75, .5)],
    [(0, 80, 1), (1, 79, 1), (2, 77, 1), (3, 75, 1)], [(0, 77, 1), (1, 79, 1), (2, 82, 2)],
    [(0, 83, 2), (2, 86, 2)], [(0, 79, 1), (1, 83, 1), (2, 86, .5), (2.5, 83, .5), (3, 86, .5), (3.5, 83, .5)],
]
# low menacing motif under the riff in the second half of section A
MOTIF = [(0, 48, .5), (.75, 48, .25), (1.5, 51, .5), (2.5, 50, .5), (3, 46, 1)]


def render():
    bars = len(PROG); LOOP = bars * 4 * B
    mx = Mix(2 * LOOP)
    for rep in range(2):
        for bar, name in enumerate(PROG):
            t0 = (rep * bars + bar) * 4 * B
            sec = bar // 8; inbar = bar % 8
            notes, root = CH[name]
            # bass: driving eighths with octave kicks
            for k in range(8):
                off = 12 if k in (3, 7) else 0
                mx.add(bass(root + off, 0.42 * B, 0.5), t0 + k / 2 * B, rev=0.02)
            # arpeggio: sixteenths up and down the chord, a filter that opens across each section
            pat = [0, 1, 2, 1, 2, 0, 1, 2]
            cut = 1600 + 2600 * (inbar / 7)
            for k in range(16):
                m = notes[pat[k % 8]] + 12
                mx.add(arp(m, 0.2 * B, 0.12 if k % 4 else 0.17, cut), t0 + k / 4 * B, pan=(-0.5 if k % 2 else 0.5), rev=0.25)
            # string stabs on the off-beats (syncopated push)
            for b in ((1.5, 3.5) if sec == 0 else (0, 1.5, 3)):
                mx.add(stab([n - 12 for n in notes] + notes, 0.35 * B, 0.33), t0 + b * B, pan=-0.15, rev=0.3)
            if sec > 0:
                mx.add(pad([n + 12 for n in notes], 4 * B, 0.09), t0, pan=0.1, rev=0.5)
            if sec == 0 and inbar >= 4:
                for b, m, ln in MOTIF: mx.add(stab([m, m + 12], ln * B, 0.42), t0 + b * B, rev=0.25)
            leadline = LEAD_B if sec == 1 else LEAD_C if sec == 2 else None
            if leadline:
                for b, m, ln in leadline[inbar]:
                    mx.add(lead(m, ln * B * 0.95, 0.3), t0 + b * B, pan=0.1, rev=0.35)
            # drums
            if sec == 2:
                for b in range(4): mx.add(kick(0.85), t0 + b * B, rev=0.03)          # four on the floor
            else:
                for b in (0, 1.75, 2, 2.5): mx.add(kick(0.85 if b in (0, 2) else 0.55), t0 + b * B, rev=0.03)
            last_bar = inbar == 7
            for b in (1, 3):
                if not (last_bar and b == 3): mx.add(snare(0.55), t0 + b * B, pan=0.05, rev=0.4)
            sub = 16 if sec > 0 else 8
            for k in range(sub):
                mx.add(hat((0.13 if k % 2 == 0 else 0.08) * (0.85 + 0.3 * rng.random()), open_=(sub == 8 and k % 4 == 2)), t0 + k * 4 / sub * B, pan=0.35, rev=0.1)
            if inbar == 0: mx.add(crash(0.22), t0, pan=-0.3, rev=0.3)
            if last_bar:  # fill into the next section
                for i, (b, m) in enumerate(((3, 57), (3.25, 52), (3.5, 48), (3.75, 43))):
                    mx.add(tom(m, 0.6), t0 + b * B, pan=-0.4 + 0.25 * i, rev=0.3)
                for k in range(4): mx.add(snare(0.25 + 0.1 * k), t0 + (3 + k / 4) * B, rev=0.3)
    return mx.finish(LOOP, verb_secs=1.8, verb_tau=0.45, wet=0.6, drive=1.6), LOOP


if __name__ == "__main__":
    out, loop = render()
    with tempfile.NamedTemporaryFile(suffix=".wav") as f:
        with wave.open(f.name, "wb") as w:
            w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
            w.writeframes((out * 32767).astype("<i2").tobytes())
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", f.name, "-c:a", "libvorbis", "-q:a", "5", "assets/music/eclipse.ogg"], check=True)
    print(f"wrote assets/music/eclipse.ogg  loop {loop:.1f}s  rms {np.sqrt(np.mean(out ** 2)):.3f}")
