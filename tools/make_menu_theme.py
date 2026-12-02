"""Menu theme for VolleyStars: a cozy lo-fi loop (electric piano, soft bass, light drums,
bell melody, reverb). Rendered with numpy, written to assets/music/menu.ogg.
The loop is seamless: two passes are rendered and the second is kept, so the reverb
tail of the last bar flows into the first.
Run: python3 tools/make_menu_theme.py"""
import numpy as np, subprocess, tempfile, wave
from scipy.signal import fftconvolve, butter, sosfilt

SR = 44100
BPM = 92
BEAT = 60 / BPM
BARS = 16
LOOP = BARS * 4 * BEAT
rng = np.random.default_rng(7)


def hz(m): return 440 * 2 ** ((m - 69) / 12)


def env_adsr(n, a, d_tau):
    t = np.arange(n) / SR
    e = np.exp(-t / d_tau)
    ai = int(a * SR)
    if ai > 0: e[:ai] *= np.linspace(0, 1, ai)
    return e


def release(x, r=0.04):
    ri = min(len(x), int(r * SR))
    x[-ri:] *= np.linspace(1, 0, ri)
    return x


# ---------- instruments ----------
def epiano(m, dur, vel):
    f = hz(m); n = int((dur + 1.2) * SR); t = np.arange(n) / SR
    idx = 1.8 * np.exp(-t / 0.25) + 0.25                     # bright attack, mellow body
    mod = np.sin(2 * np.pi * f * t)
    car = np.sin(2 * np.pi * f * t + idx * mod)
    tine = 0.12 * np.sin(2 * np.pi * f * 7 * t) * np.exp(-t / 0.05)
    trem = 1 + 0.06 * np.sin(2 * np.pi * 4.5 * t)
    e = env_adsr(n, 0.004, 1.1)
    held = np.ones(n); off = int(dur * SR); held[off:] = np.exp(-np.arange(n - off) / SR / 0.12)
    return release((car + tine) * e * held * trem * vel)


def bell(m, dur, vel):
    f = hz(m); n = int((dur + 1.6) * SR); t = np.arange(n) / SR
    x = np.sin(2 * np.pi * f * t + 0.6 * np.exp(-t / 0.4) * np.sin(2 * np.pi * f * 3.5 * t))
    x += 0.25 * np.sin(2 * np.pi * f * 2 * t) * np.exp(-t / 0.3)
    return release(x * env_adsr(n, 0.003, 0.9) * vel)


def bass(m, dur, vel):
    f = hz(m); n = int(dur * SR); t = np.arange(n) / SR
    x = np.sin(2 * np.pi * f * t) + 0.25 * np.sin(2 * np.pi * 2 * f * t) + 0.08 * np.sin(2 * np.pi * 3 * f * t)
    x = np.tanh(1.4 * x) / np.tanh(1.4)
    return release(x * env_adsr(n, 0.006, 0.9) * vel, 0.05)


def pad(notes, dur, vel):
    n = int((dur + 0.6) * SR); t = np.arange(n) / SR; x = np.zeros(n)
    for m in notes:
        for det in (-0.12, 0.12):
            f = hz(m + det)
            for h in range(1, 6):                              # soft saw: few harmonics, falling fast
                x += np.sin(2 * np.pi * f * h * t + rng.random() * 6.28) / h ** 1.8
    a = np.minimum(1, t / 0.6); r = np.clip((dur + 0.6 - t) / 0.6, 0, 1)
    return x * a * r * vel / len(notes)


def kick(vel):
    n = int(0.35 * SR); t = np.arange(n) / SR
    f = 50 + 70 * np.exp(-t / 0.04)
    ph = 2 * np.pi * np.cumsum(f) / SR
    return np.sin(ph) * np.exp(-t / 0.12) * vel


def noise(n): return rng.standard_normal(n)


def band(x, lo, hi, order=2):
    return sosfilt(butter(order, [lo, hi], btype="band", fs=SR, output="sos"), x)


def rim(vel):
    n = int(0.18 * SR); t = np.arange(n) / SR
    x = band(noise(n), 1200, 4000) * np.exp(-t / 0.035) * 0.8 + np.sin(2 * np.pi * 220 * t) * np.exp(-t / 0.03) * 0.6
    return x * vel


def hat(vel):
    n = int(0.08 * SR); t = np.arange(n) / SR
    return band(noise(n), 6000, 14000) * np.exp(-t / 0.018) * vel


# ---------- the tune (D major, 92 bpm) ----------
CH = {
    "Gmaj7": ([55, 59, 62, 66], 43), "F#m7": ([54, 57, 61, 64], 42), "Em7": ([52, 55, 59, 62], 40),
    "A7": ([55, 57, 61, 64], 45), "Bm7": ([57, 59, 62, 66], 47),
}
PROG = ["Gmaj7", "F#m7", "Em7", "A7", "Gmaj7", "F#m7", "Em7", "A7",
        "Bm7", "Gmaj7", "Em7", "A7", "Bm7", "Gmaj7", "Em7", "A7"]
MEL = [
    [(0, 78, 1.5), (1.5, 81, .5), (2, 83, 1), (3, 81, 1)],
    [(0, 78, 1), (1, 76, 1), (2, 73, 2)],
    [(0, 74, 1.5), (1.5, 76, .5), (2, 78, 1), (3, 83, 1)],
    [(0, 81, 3), (3.5, 79, .5)],
    [(0, 78, 1.5), (1.5, 81, .5), (2, 83, 1), (3, 86, 1)],
    [(0, 85, 1), (1, 83, 1), (2, 81, 1.5), (3.5, 78, .5)],
    [(0, 79, 1), (1, 78, 1), (2, 76, 1), (3, 74, 1)],
    [(0, 76, 2), (2, 73, 1), (3, 76, 1)],
    [(0, 74, 1), (1, 78, 1), (2, 81, 2)],
    [(0, 83, 1.5), (1.5, 81, .5), (2, 78, 2)],
    [(0, 79, 1), (1, 78, 1), (2, 76, 1), (3, 78, 1)],
    [(0, 76, 3)],
    [(0, 74, 1), (1, 78, 1), (2, 81, 1), (3, 86, 1)],
    [(0, 85, 1.5), (1.5, 83, .5), (2, 81, 2)],
    [(0, 79, 1), (1, 81, 1), (2, 79, 1), (3, 76, 1)],
    [(0, 73, 1), (1, 76, 1), (2, 79, 2)],
]


def render():
    total = int(2 * LOOP * SR) + SR * 3
    L = np.zeros(total); R = np.zeros(total)
    send = np.zeros(total)

    def add(x, start, pan=0.0, rev=0.25):
        i = int(start * SR); x = x[: total - i]
        L[i:i + len(x)] += x * (1 - pan) ** 0.5
        R[i:i + len(x)] += x * (1 + pan) ** 0.5
        send[i:i + len(x)] += x * rev

    swing = lambda b: b + (0.06 * BEAT if (b * 2) % 2 == 1 else 0)  # lazy off-beats
    for rep in range(2):
        for bar, name in enumerate(PROG):
            t0 = (rep * BARS + bar) * 4 * BEAT
            notes, root = CH[name]
            # electric piano comping: 1, the "and" of 2, 4
            for b, ln, v in ((0, 1.4, .55), (1.5, .45, .4), (3, .9, .45)):
                for k, m in enumerate(notes):
                    add(epiano(m, ln * BEAT, v * (0.9 + 0.2 * rng.random())), t0 + swing(b) * BEAT + k * 0.006, pan=-0.25 + 0.15 * k, rev=0.3)
            add(pad(notes, 4 * BEAT, 0.08), t0, pan=0.1, rev=0.5)
            # bass: root, fifth, octave walk
            for b, off, ln in ((0, 0, 1.4), (1.5, 0, .45), (2, 7, .9), (3, 12, .5), (3.5, 10 if name == "A7" else 7, .45)):
                add(bass(root + off - 12 + 12, ln * BEAT, 0.42), t0 + swing(b) * BEAT, rev=0.05)
            # drums
            for b in (0, 2): add(kick(0.75), t0 + b * BEAT, rev=0.05)
            add(kick(0.35), t0 + swing(2.5) * BEAT, rev=0.05)
            for b in (1, 3): add(rim(0.26), t0 + b * BEAT, pan=0.15, rev=0.2)
            for k in range(8):
                b = k / 2
                add(hat((0.09 if k % 2 == 0 else 0.055) * (0.8 + 0.4 * rng.random())), t0 + swing(b) * BEAT, pan=0.35, rev=0.15)
            # bell melody (second pass and first: same tune, so the loop is seamless)
            for b, m, ln in MEL[bar]:
                add(bell(m, ln * BEAT, 0.26), t0 + b * BEAT, pan=0.2, rev=0.45)

    # reverb: a soft stereo hall made from decaying noise
    n = int(2.2 * SR); t = np.arange(n) / SR
    irL = rng.standard_normal(n) * np.exp(-t / 0.55); irR = rng.standard_normal(n) * np.exp(-t / 0.55)
    lp = butter(2, 5000, fs=SR, output="sos")
    irL = sosfilt(lp, irL); irR = sosfilt(lp, irR)
    irL /= np.sqrt(np.sum(irL ** 2)); irR /= np.sqrt(np.sum(irR ** 2))
    L += fftconvolve(send, irL)[:total] * 0.9
    R += fftconvolve(send, irR)[:total] * 0.9

    # keep the second pass: its start already carries the first pass's reverb tail
    a, b = int(LOOP * SR), int(2 * LOOP * SR)
    out = np.stack([L[a:b], R[a:b]], axis=1)
    out = sosfilt(butter(1, 30, btype="high", fs=SR, output="sos"), out, axis=0)  # clear rumble
    out = np.tanh(out / np.max(np.abs(out)) * 1.3) / np.tanh(1.3) * 0.9            # gentle glue
    rms = np.sqrt(np.mean(out ** 2))
    print(f"loop {LOOP:.1f}s, rms {rms:.3f}")
    return out


if __name__ == "__main__":
    out = render()
    with tempfile.NamedTemporaryFile(suffix=".wav") as f:
        with wave.open(f.name, "wb") as w:
            w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
            w.writeframes((out * 32767).astype("<i2").tobytes())
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", f.name, "-c:a", "libvorbis", "-q:a", "5", "assets/music/menu.ogg"], check=True)
    print("wrote assets/music/menu.ogg")
