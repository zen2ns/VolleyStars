"""Story scene music for VolleyStars, rendered with numpy (same instruments as the menu theme).
  cheerful  -> assets/music/scene_cheerful.ogg   bouncy, sunny; the default for story scenes
  mystery   -> assets/music/scene_mystery.ogg    tense, minor; Team Eclipse / night scenes
Each loop is seamless (two passes rendered, the second kept).
Run: python3 tools/make_scene_music.py [cheerful] [mystery]"""
import sys, subprocess, tempfile, wave
import numpy as np
sys.path.insert(0, "tools")
from make_menu_theme import SR, epiano, bell, bass, pad, kick, rim, hat, band, noise, env_adsr, release
from scipy.signal import fftconvolve, butter, sosfilt

rng = np.random.default_rng(11)


def marimba(m, dur, vel):
    f = 440 * 2 ** ((m - 69) / 12); n = int((dur + 0.5) * SR); t = np.arange(n) / SR
    x = np.sin(2 * np.pi * f * t + 1.1 * np.exp(-t / 0.03) * np.sin(2 * np.pi * f * 4 * t))
    x += 0.18 * np.sin(2 * np.pi * f * 4 * t) * np.exp(-t / 0.05)
    return release(x * env_adsr(n, 0.002, 0.32) * vel)


def clap(vel):
    n = int(0.25 * SR); t = np.arange(n) / SR; x = band(noise(n), 900, 3500)
    e = np.exp(-t / 0.06)
    for k in (0.0, 0.011, 0.022):  # a clap is a few quick slaps
        i = int(k * SR); e[i:i + int(0.006 * SR)] += 0.8
    return x * e * vel


def shaker(vel):
    n = int(0.07 * SR); t = np.arange(n) / SR
    return band(noise(n), 4500, 11000) * np.minimum(1, t / 0.01) * np.exp(-t / 0.025) * vel


class Mix:
    def __init__(self, seconds):
        self.n = int(seconds * SR) + SR * 4
        self.L = np.zeros(self.n); self.R = np.zeros(self.n); self.send = np.zeros(self.n)

    def add(self, x, start, pan=0.0, rev=0.25):
        i = int(start * SR)
        if i >= self.n: return
        x = x[: self.n - i]
        self.L[i:i + len(x)] += x * (1 - pan) ** 0.5
        self.R[i:i + len(x)] += x * (1 + pan) ** 0.5
        self.send[i:i + len(x)] += x * rev

    def finish(self, loop, verb_secs=2.2, verb_tau=0.55, wet=0.9, drive=1.3):
        n = int(verb_secs * SR); t = np.arange(n) / SR
        lp = butter(2, 5000, fs=SR, output="sos")
        for ch in (self.L, self.R):
            ir = sosfilt(lp, rng.standard_normal(n) * np.exp(-t / verb_tau)); ir /= np.sqrt(np.sum(ir ** 2))
            ch += fftconvolve(self.send, ir)[: self.n] * wet
        a, b = int(loop * SR), int(2 * loop * SR)
        out = np.stack([self.L[a:b], self.R[a:b]], axis=1)
        out = sosfilt(butter(1, 30, btype="high", fs=SR, output="sos"), out, axis=0)
        out = np.tanh(out / np.max(np.abs(out)) * drive) / np.tanh(drive) * 0.9
        return out


# ---------------------------------------------------------------- cheerful (F major, 112 bpm)
def cheerful():
    BPM = 112; B = 60 / BPM; BARS = 16; LOOP = BARS * 4 * B
    V = {"F": ([60, 65, 69], 41), "Dm": ([62, 65, 69], 38), "Bb": ([62, 65, 70], 46), "C": ([60, 64, 67], 48), "Am": ([60, 64, 69], 45)}
    PROG = ["F", "Dm", "Bb", "C", "F", "Dm", "Bb", "C", "Bb", "C", "Am", "Dm", "Bb", "C", "F", "C"]
    MEL = [
        [(0, 72, .5), (.5, 74, .5), (1, 77, 1), (2, 76, .5), (2.5, 74, .5), (3, 72, 1)],
        [(0, 74, 1.5), (1.5, 72, .5), (2, 69, 2)],
        [(0, 70, .5), (.5, 72, .5), (1, 74, 1), (2, 77, 1), (3, 74, 1)],
        [(0, 72, 2), (2.5, 67, .5), (3, 69, .5), (3.5, 70, .5)],
        [(0, 72, .5), (.5, 74, .5), (1, 77, 1), (2, 79, .5), (2.5, 77, .5), (3, 76, 1)],
        [(0, 77, 1), (1, 74, 1), (2, 72, 1.5), (3.5, 74, .5)],
        [(0, 74, 1), (1, 72, .5), (1.5, 70, .5), (2, 69, 1), (3, 67, 1)],
        [(0, 64, 1), (1, 67, 1), (2, 72, 2)],
        [(0, 77, 1.5), (1.5, 74, .5), (2, 70, 1), (3, 74, 1)],
        [(0, 76, 1.5), (1.5, 72, .5), (2, 67, 2)],
        [(0, 69, .5), (.5, 72, .5), (1, 76, 1), (2, 81, 1), (3, 79, 1)],
        [(0, 77, 2), (2, 74, 1), (3, 72, 1)],
        [(0, 74, .5), (.5, 77, .5), (1, 82, 1), (2, 81, .5), (2.5, 79, .5), (3, 77, 1)],
        [(0, 79, 1), (1, 76, 1), (2, 72, 1), (3, 74, 1)],
        [(0, 77, 1.5), (1.5, 76, .5), (2, 72, 1), (3, 69, 1)],
        [(0, 67, 1), (1, 69, .5), (1.5, 70, .5), (2, 72, 1), (3, 74, .5), (3.5, 76, .5)],
    ]
    mx = Mix(2 * LOOP)
    for rep in range(2):
        for bar, name in enumerate(PROG):
            t0 = (rep * BARS + bar) * 4 * B
            notes, root = V[name]
            for b in (0.5, 1.5, 2.5, 3.5):  # bouncy off-beat piano stabs
                for k, m in enumerate(notes):
                    mx.add(epiano(m, 0.22 * B, 0.33 * (0.9 + 0.2 * rng.random())), t0 + b * B + k * 0.004, pan=-0.3 + 0.2 * k, rev=0.2)
            mx.add(pad(notes, 4 * B, 0.05), t0, pan=0.1, rev=0.4)
            for b, off, ln in ((0, 0, .8), (1, 7, .8), (2, 12, .8), (3, 7, .5), (3.5, 5 if bar % 2 else 7, .45)):
                mx.add(bass(root + off, ln * B, 0.42), t0 + b * B, rev=0.04)
            for b in (0, 2): mx.add(kick(0.7), t0 + b * B, rev=0.04)
            mx.add(kick(0.3), t0 + 2.5 * B, rev=0.04)
            for b in (1, 3): mx.add(clap(0.3), t0 + b * B, pan=-0.1, rev=0.3)
            for k in range(16):
                mx.add(shaker((0.09 if k % 2 == 0 else 0.05) * (0.8 + 0.4 * rng.random())), t0 + k / 4 * B, pan=0.4, rev=0.1)
            for b, m, ln in MEL[bar]:
                mx.add(marimba(m, ln * B, 0.42), t0 + b * B, pan=0.15, rev=0.3)
                mx.add(bell(m + 12, ln * B, 0.06), t0 + b * B, pan=0.3, rev=0.4)  # a little sparkle on top
    return mx.finish(LOOP, verb_secs=1.6, verb_tau=0.4, wet=0.7), LOOP


# ---------------------------------------------------------------- mystery (D minor, 76 bpm)
def mystery():
    BPM = 76; B = 60 / BPM; BARS = 16; LOOP = BARS * 4 * B
    V = {"Dm": ([57, 62, 65], 38), "Bb": ([58, 62, 65], 34), "A": ([57, 61, 64], 33), "Gm": ([55, 58, 62], 31)}
    PROG = ["Dm", "Dm", "Bb", "A", "Dm", "Dm", "Gm", "A", "Bb", "Bb", "Gm", "A", "Dm", "Bb", "Gm", "A"]
    MEL = [
        [(0, 74, 2), (2, 77, 1), (3, 76, 1)], [(0, 74, 3)], [(0, 77, 1), (1, 74, 1), (2, 70, 2)], [(0, 73, 3), (3, 76, 1)],
        [(0, 74, 2), (2, 81, 1), (3, 79, 1)], [(0, 77, 1.5), (1.5, 76, .5), (2, 74, 2)], [(0, 70, 1), (1, 74, 1), (2, 79, 1), (3, 77, 1)], [(0, 76, 2), (2, 73, 2)],
        [(0, 82, 2), (2, 81, 1), (3, 77, 1)], [(0, 74, 3)], [(0, 79, 1), (1, 77, 1), (2, 74, 1), (3, 70, 1)], [(0, 69, 2), (2, 73, 1), (3, 76, 1)],
        [(0, 74, 1), (1, 77, 1), (2, 81, 2)], [(0, 82, 1.5), (1.5, 81, .5), (2, 77, 2)], [(0, 79, 1), (1, 77, 1), (2, 74, 1), (3, 73, 1)], [(0, 74, 2), (2, 76, 1), (3, 73, 1)],
    ]
    mx = Mix(2 * LOOP)
    for rep in range(2):
        for bar, name in enumerate(PROG):
            t0 = (rep * BARS + bar) * 4 * B
            notes, root = V[name]
            mx.add(pad(notes, 4 * B, 0.11), t0, pan=-0.1, rev=0.6)                   # dark swell
            mx.add(pad([root + 12], 4 * B, 0.08), t0, rev=0.3)                       # low drone
            mx.add(bass(root + 12, 3.6 * B, 0.36), t0, rev=0.1)
            for k in range(8):                                                      # ticking pulse
                mx.add(bell(root + 36, 0.2 * B, 0.035 if k % 2 else 0.05), t0 + k / 2 * B, pan=-0.35, rev=0.3)
            mx.add(kick(0.55), t0, rev=0.1); mx.add(kick(0.32), t0 + 0.75 * B, rev=0.1)  # heartbeat
            for k in range(8):
                mx.add(hat(0.035 * (0.8 + 0.4 * rng.random())), t0 + k / 2 * B, pan=0.4, rev=0.3)
            if bar % 4 == 3: mx.add(rim(0.12), t0 + 3 * B, pan=0.2, rev=0.6)
            for b, m, ln in MEL[bar]:
                mx.add(bell(m, ln * B + 0.4, 0.2), t0 + b * B, pan=0.25, rev=0.65)  # celesta, far away
    return mx.finish(LOOP, verb_secs=3.2, verb_tau=0.9, wet=1.0, drive=1.2), LOOP


SONGS = {"cheerful": cheerful, "mystery": mystery}

if __name__ == "__main__":
    for name in (sys.argv[1:] or SONGS):
        out, loop = SONGS[name]()
        with tempfile.NamedTemporaryFile(suffix=".wav") as f:
            with wave.open(f.name, "wb") as w:
                w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
                w.writeframes((out * 32767).astype("<i2").tobytes())
            subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", f.name, "-c:a", "libvorbis", "-q:a", "5", f"assets/music/scene_{name}.ogg"], check=True)
        print(f"wrote assets/music/scene_{name}.ogg  loop {loop:.1f}s  rms {np.sqrt(np.mean(out ** 2)):.3f}")
