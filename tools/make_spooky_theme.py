"""Gloom Marsh scene music: a mischievous Halloween waltz (E minor, 3/4, 138 bpm).
Pizzicato plucks, oom-pah tuba, celesta melody, soft organ, and a wobbly theremin in the middle.
Seamless loop (two passes rendered, the second kept). Writes assets/music/scene_spooky.ogg.
Run: python3 tools/make_spooky_theme.py"""
import sys, subprocess, tempfile, wave
import numpy as np
sys.path.insert(0, "tools")
from make_menu_theme import SR, bell, bass, kick, band, noise, env_adsr, release
from make_scene_music import Mix

rng = np.random.default_rng(31)
BPM = 138; B = 60 / BPM; BEATS = 3
hz = lambda m: 440 * 2 ** ((m - 69) / 12)


def pizz(m, vel):
    f = hz(m); n = int(0.35 * SR); t = np.arange(n) / SR
    x = sum(np.sin(2 * np.pi * f * h * t) * (0.6 ** (h - 1)) * np.exp(-t * (14 + 6 * h)) for h in range(1, 6))
    x += band(noise(n), 1500, 5000) * np.exp(-t / 0.004) * 0.04
    return x * vel


def organ(notes, dur, vel):
    n = int((dur + 0.3) * SR); t = np.arange(n) / SR; x = np.zeros(n)
    for m in notes:
        f = hz(m)
        for h, w in ((1, 1), (2, 0.5), (3, 0.25), (4, 0.15)):
            x += w * np.sin(2 * np.pi * f * h * t)
    trem = 1 + 0.12 * np.sin(2 * np.pi * 5.8 * t)
    a = np.minimum(1, t / 0.15) * np.clip((dur + 0.3 - t) / 0.3, 0, 1)
    return x * trem * a * vel / len(notes)


def theremin(m, dur, vel, prev=None):
    n = int((dur + 0.15) * SR); t = np.arange(n) / SR
    f0 = hz(prev if prev is not None else m - 2); f1 = hz(m)
    glide = f1 + (f0 - f1) * np.exp(-t / 0.05)
    vib = 1 + 0.014 * np.sin(2 * np.pi * 6.2 * t) * np.minimum(1, t / 0.2)
    ph = 2 * np.pi * np.cumsum(glide * vib) / SR
    x = np.sin(ph) + 0.12 * np.sin(2 * ph)
    a = np.minimum(1, t / 0.06) * np.clip((dur + 0.15 - t) / 0.15, 0, 1)
    return x * a * vel


def brush(vel):
    n = int(0.12 * SR); t = np.arange(n) / SR
    return band(noise(n), 2500, 9000) * np.exp(-t / 0.035) * vel


CH = {"Em": ([64, 67, 71], 40), "B7": ([63, 66, 69], 35), "Am": ([64, 69, 72], 45), "C": ([64, 67, 72], 36)}
A_PROG = ["Em", "B7", "Em", "Am", "Em", "C", "B7", "Em"]
B_PROG = ["Am", "Em", "B7", "Em", "Am", "Em", "B7", "B7"]
A_MEL = [
    [(0, 71, 1), (1, 76, 1), (2, 79, 1)], [(0, 78, 1.5), (1.5, 75, .5), (2, 71, 1)],
    [(0, 76, 1), (1, 79, 1), (2, 83, 1)], [(0, 84, 2), (2, 81, 1)],
    [(0, 83, 1), (1, 79, .5), (1.5, 81, .5), (2, 79, 1)], [(0, 76, 1), (1, 72, 1), (2, 76, 1)],
    [(0, 75, 1), (1, 78, 1), (2, 81, 1)], [(0, 79, 2), (2, 76, 1)],
]
A2_MEL = A_MEL[:7] + [[(0, 76, 3)]]
B_MEL = [
    [(0, 81, 2), (2, 84, 1)], [(0, 83, 3)], [(0, 78, 1), (1, 81, 1), (2, 87, 1)], [(0, 88, 3)],
    [(0, 84, 1), (1, 83, 1), (2, 81, 1)], [(0, 79, 2), (2, 76, 1)], [(0, 75, 1), (1, 78, 1), (2, 81, 1)], [(0, 83, 2), (2, 75, 1)],
]
SECTIONS = [(A_PROG, A_MEL, "celesta"), (A_PROG, A2_MEL, "celesta"), (B_PROG, B_MEL, "theremin"), (A_PROG, A_MEL, "celesta")]


def render():
    bars = sum(len(p) for p, _, _ in SECTIONS); LOOP = bars * BEATS * B
    mx = Mix(2 * LOOP)
    for rep in range(2):
        bar_i = rep * bars
        for prog, mel, lead in SECTIONS:
            prev = None
            for k, name in enumerate(prog):
                t0 = bar_i * BEATS * B; bar_i += 1
                notes, root = CH[name]
                mx.add(bass(root, 0.9 * B, 0.5), t0, rev=0.08)                                   # oom
                for b in (1, 2):                                                                 # pah-pah
                    for j, m in enumerate(notes):
                        mx.add(pizz(m, 0.16), t0 + b * B + j * 0.005, pan=-0.3 + 0.25 * j, rev=0.25)
                mx.add(organ([n - 12 for n in notes], BEATS * B, 0.05), t0, pan=0.2, rev=0.5)
                mx.add(kick(0.45), t0, rev=0.05)
                for b in (1, 2): mx.add(brush(0.06), t0 + b * B, pan=0.35, rev=0.2)
                for b, m, ln in mel[k]:
                    if lead == "celesta":
                        mx.add(bell(m, ln * B + 0.2, 0.2), t0 + b * B, pan=0.15, rev=0.45)
                        mx.add(pizz(m - 12, 0.1), t0 + b * B, pan=-0.15, rev=0.3)          # pluck doubling below
                    else:
                        mx.add(theremin(m, ln * B, 0.17, prev), t0 + b * B, pan=0.1, rev=0.55)
                        prev = m
    return mx.finish(LOOP, verb_secs=2.4, verb_tau=0.6, wet=0.85, drive=1.25), LOOP


if __name__ == "__main__":
    out, loop = render()
    with tempfile.NamedTemporaryFile(suffix=".wav") as f:
        with wave.open(f.name, "wb") as w:
            w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
            w.writeframes((out * 32767).astype("<i2").tobytes())
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", f.name, "-c:a", "libvorbis", "-q:a", "5", "assets/music/scene_spooky.ogg"], check=True)
    print(f"wrote assets/music/scene_spooky.ogg  loop {loop:.1f}s  rms {np.sqrt(np.mean(out ** 2)):.3f}")
