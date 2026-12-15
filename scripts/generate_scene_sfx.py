import math
import os
import random
import struct
import wave

SAMPLE_RATE = 44100
OUT_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "assets", "audio")
os.makedirs(OUT_DIR, exist_ok=True)


def save_wav(filename: str, samples: list[float], peak: float = 0.72) -> None:
    max_val = max((abs(s) for s in samples), default=1.0)
    scale = (peak / max_val) if max_val > 1e-6 else 1.0
    path = os.path.join(OUT_DIR, filename)
    with wave.open(path, "w") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(SAMPLE_RATE)
        frames = bytearray()
        for s in samples:
            v = max(-1.0, min(1.0, s * scale))
            frames += struct.pack("<h", int(v * 32767))
        wf.writeframes(frames)
    print(f"[SFX] {filename} ({len(samples)/SAMPLE_RATE:.2f}s)")


def lowpass(samples: list[float], cutoff_hz: float) -> list[float]:
    rc = 1.0 / (2.0 * math.pi * cutoff_hz)
    dt = 1.0 / SAMPLE_RATE
    alpha = dt / (rc + dt)
    out = []
    prev = 0.0
    for s in samples:
        prev = prev + alpha * (s - prev)
        out.append(prev)
    return out


def highpass(samples: list[float], cutoff_hz: float) -> list[float]:
    rc = 1.0 / (2.0 * math.pi * cutoff_hz)
    dt = 1.0 / SAMPLE_RATE
    alpha = rc / (rc + dt)
    out = []
    prev_out = 0.0
    prev_in = 0.0
    for s in samples:
        cur = alpha * (prev_out + s - prev_in)
        out.append(cur)
        prev_out = cur
        prev_in = s
    return out


def synth_burung_pagi():
    # Sweet, gentle 3-note Indonesian morning birdsong
    dur = 1.25
    n = int(dur * SAMPLE_RATE)
    buf = [0.0] * n
    chirps = [
        (0.06, 0.19, 1780.0, 2450.0, 0.6),
        (0.29, 0.17, 2100.0, 2720.0, 0.55),
        (0.54, 0.34, 1950.0, 2600.0, 0.72),
    ]
    for start, length, f0, f1, amp in chirps:
        i0 = int(start * SAMPLE_RATE)
        cnt = int(length * SAMPLE_RATE)
        phase = 0.0
        for k in range(cnt):
            if i0 + k >= n:
                break
            p = k / max(1, cnt - 1)
            # Smooth bell-shaped frequency & amplitude curve
            freq = f0 + (f1 - f0) * math.sin(p * math.pi * 0.85) + 45.0 * math.sin(p * 26.0)
            env = math.sin(p * math.pi) ** 1.3
            phase += 2.0 * math.pi * freq / SAMPLE_RATE
            buf[i0 + k] += amp * env * (0.85 * math.sin(phase) + 0.15 * math.sin(phase * 2.0))
    save_wav("sfx_burung_pagi.wav", lowpass(buf, 4200.0), peak=0.58)


def synth_langkah_hutan():
    # Gentle leafy forest rustle + soft airy movement
    random.seed(42)
    dur = 1.15
    n = int(dur * SAMPLE_RATE)
    raw = [random.uniform(-1.0, 1.0) for _ in range(n)]
    filtered = highpass(lowpass(raw, 1850.0), 340.0)
    buf = []
    for i, s in enumerate(filtered):
        t = i / SAMPLE_RATE
        # Two gentle rustling swells
        env1 = math.exp(-((t - 0.32) ** 2) / 0.035)
        env2 = 0.8 * math.exp(-((t - 0.74) ** 2) / 0.045)
        fade = min(1.0, t / 0.08) * min(1.0, (dur - t) / 0.12)
        buf.append(s * (env1 + env2) * fade)
    save_wav("sfx_langkah_hutan.wav", buf, peak=0.48)


def synth_sulur_tumbuh():
    # Organic leafy rustle + rising warm wooden kalimba notes (curling growing vines!)
    random.seed(108)
    dur = 1.35
    n = int(dur * SAMPLE_RATE)
    raw = [random.uniform(-1.0, 1.0) for _ in range(n)]
    leaf = highpass(lowpass(raw, 2100.0), 380.0)
    buf = [0.0] * n
    for i in range(n):
        t = i / SAMPLE_RATE
        sw = math.sin(min(1.0, t / dur) * math.pi)
        buf[i] += leaf[i] * 0.32 * sw

    notes = [
        (0.08, 392.0),  # G4
        (0.22, 493.88), # B4
        (0.36, 587.33), # D5
        (0.50, 783.99), # G5
        (0.66, 987.77), # B5
    ]
    for start, freq in notes:
        i0 = int(start * SAMPLE_RATE)
        cnt = int(0.45 * SAMPLE_RATE)
        for k in range(cnt):
            if i0 + k >= n:
                break
            t = k / SAMPLE_RATE
            env = math.exp(-t * 7.5) * min(1.0, t / 0.008)
            buf[i0 + k] += 0.38 * env * (
                0.75 * math.sin(2 * math.pi * freq * t)
                + 0.25 * math.sin(2 * math.pi * freq * 2.0 * t)
            )
    save_wav("sfx_sulur_tumbuh.wav", lowpass(buf, 4500.0), peak=0.62)


def synth_bambu_tumbuh():
    # Authentic crisp hollow bamboo / angklung knocks rising rapidly
    random.seed(77)
    dur = 1.35
    n = int(dur * SAMPLE_RATE)
    buf = [0.0] * n
    # Gentle upward bamboo wind rustle
    raw = [random.uniform(-1.0, 1.0) for _ in range(n)]
    breeze = highpass(lowpass(raw, 2300.0), 420.0)
    for i in range(n):
        t = i / SAMPLE_RATE
        buf[i] += breeze[i] * 0.22 * math.sin(min(1.0, t / dur) * math.pi)

    # Pentatonic bamboo knocks (hollow woody resonant tones)
    knocks = [
        (0.05, 523.25), # C5
        (0.16, 587.33), # D5
        (0.27, 659.25), # E5
        (0.38, 783.99), # G5
        (0.50, 880.00), # A5
        (0.64, 1046.5), # C6
        (0.76, 1046.5), # quick angklung shimmer repeat
    ]
    for start, freq in knocks:
        i0 = int(start * SAMPLE_RATE)
        cnt = int(0.28 * SAMPLE_RATE)
        for k in range(cnt):
            if i0 + k >= n:
                break
            t = k / SAMPLE_RATE
            env = math.exp(-t * 16.0) * min(1.0, t / 0.004)
            # Hollow bamboo resonance = fundamental + 2.75x woody overtone
            tone = (
                0.78 * math.sin(2 * math.pi * freq * t)
                + 0.22 * math.sin(2 * math.pi * freq * 2.76 * t) * math.exp(-t * 24.0)
            )
            buf[i0 + k] += 0.45 * env * tone
    save_wav("sfx_bambu_tumbuh.wav", lowpass(buf, 5200.0), peak=0.65)


def synth_hujan_lembut():
    # Cozy soft rain shower + delicate water droplet plinks (zero harsh thunder)
    random.seed(314)
    dur = 1.65
    n = int(dur * SAMPLE_RATE)
    raw = [random.uniform(-1.0, 1.0) for _ in range(n)]
    rain = highpass(lowpass(raw, 2600.0), 380.0)
    buf = [0.0] * n
    for i in range(n):
        t = i / SAMPLE_RATE
        env = min(1.0, t / 0.22) * min(1.0, (dur - t) / 0.35)
        buf[i] += rain[i] * 0.42 * env

    # Delicate musical raindrops
    drops = [
        (0.18, 1180.0),
        (0.34, 1460.0),
        (0.52, 1320.0),
        (0.71, 1580.0),
        (0.92, 1240.0),
        (1.12, 1490.0),
    ]
    for start, f0 in drops:
        i0 = int(start * SAMPLE_RATE)
        cnt = int(0.09 * SAMPLE_RATE)
        phase = 0.0
        for k in range(cnt):
            if i0 + k >= n:
                break
            p = k / max(1, cnt - 1)
            freq = f0 * (1.0 + 0.35 * p)
            phase += 2 * math.pi * freq / SAMPLE_RATE
            env = math.sin(p * math.pi) * math.exp(-p * 3.5)
            buf[i0 + k] += 0.22 * env * math.sin(phase)
    save_wav("sfx_hujan_lembut.wav", buf, peak=0.52)


def synth_uap_hangat():
    # Cozy steaming porridge puff + tiny cheerful bubble pops
    random.seed(55)
    dur = 1.25
    n = int(dur * SAMPLE_RATE)
    raw = [random.uniform(-1.0, 1.0) for _ in range(n)]
    steam = highpass(lowpass(raw, 1900.0), 460.0)
    buf = [0.0] * n
    for i in range(n):
        t = i / SAMPLE_RATE
        env = math.sin(min(1.0, t / dur) * math.pi) ** 1.2
        buf[i] += steam[i] * 0.36 * env

    pops = [(0.16, 420.0), (0.38, 520.0), (0.62, 460.0), (0.86, 580.0)]
    for start, f0 in pops:
        i0 = int(start * SAMPLE_RATE)
        cnt = int(0.08 * SAMPLE_RATE)
        phase = 0.0
        for k in range(cnt):
            if i0 + k >= n:
                break
            p = k / max(1, cnt - 1)
            freq = f0 * (1.0 + 0.75 * p)
            phase += 2 * math.pi * freq / SAMPLE_RATE
            env = math.sin(p * math.pi)
            buf[i0 + k] += 0.28 * env * math.sin(phase)
    save_wav("sfx_uap_hangat.wav", lowpass(buf, 3200.0), peak=0.54)


def synth_gong_bijak():
    # Warm calm Indonesian kenong/bronze chime (dignified & child-gentle)
    dur = 1.75
    n = int(dur * SAMPLE_RATE)
    buf = [0.0] * n
    f0 = 329.63  # E4 warm bronze note
    for i in range(n):
        t = i / SAMPLE_RATE
        attack = min(1.0, t / 0.015)
        env = attack * math.exp(-t * 2.1)
        shimmer = 1.0 + 0.08 * math.sin(2 * math.pi * 3.8 * t)
        s = (
            0.70 * math.sin(2 * math.pi * f0 * t)
            + 0.24 * math.sin(2 * math.pi * f0 * 2.0 * t) * math.exp(-t * 1.4)
            + 0.12 * math.sin(2 * math.pi * f0 * 3.0 * t) * math.exp(-t * 3.0)
        )
        buf[i] = s * env * shimmer
    save_wav("sfx_gong_bijak.wav", lowpass(buf, 3200.0), peak=0.56)


def synth_sayap_burung():
    # Soft airy wing-flutter double swoosh + radiant rising golden chord (Cendrawasih!)
    random.seed(99)
    dur = 1.45
    n = int(dur * SAMPLE_RATE)
    raw = [random.uniform(-1.0, 1.0) for _ in range(n)]
    air = highpass(lowpass(raw, 1400.0), 220.0)
    buf = [0.0] * n
    for i in range(n):
        t = i / SAMPLE_RATE
        flap1 = math.exp(-((t - 0.18) ** 2) / 0.014)
        flap2 = 0.85 * math.exp(-((t - 0.44) ** 2) / 0.016)
        buf[i] += air[i] * 0.45 * (flap1 + flap2)

    chord = [
        (0.32, 659.25), # E5
        (0.44, 830.61), # G#5
        (0.56, 987.77), # B5
        (0.70, 1318.5), # E6
    ]
    for start, freq in chord:
        i0 = int(start * SAMPLE_RATE)
        cnt = int(0.65 * SAMPLE_RATE)
        for k in range(cnt):
            if i0 + k >= n:
                break
            t = k / SAMPLE_RATE
            env = min(1.0, t / 0.012) * math.exp(-t * 4.5)
            buf[i0 + k] += 0.30 * env * (
                0.8 * math.sin(2 * math.pi * freq * t)
                + 0.2 * math.sin(2 * math.pi * freq * 2.0 * t)
            )
    save_wav("sfx_sayap_burung.wav", lowpass(buf, 5400.0), peak=0.62)


if __name__ == "__main__":
    synth_burung_pagi()
    synth_langkah_hutan()
    synth_sulur_tumbuh()
    synth_bambu_tumbuh()
    synth_hujan_lembut()
    synth_uap_hangat()
    synth_gong_bijak()
    synth_sayap_burung()
    print("ALL_8_SFX_GENERATED_OK")
