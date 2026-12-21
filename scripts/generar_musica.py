"""Genera la música original del vídeo "Saludo" (15 s, 128 BPM).

Uso: python3 scripts/generar_musica.py public/musica-saludo.wav
Estructura:
  - Tiempos 0-15  (0-7.5 s): tema en La menor
  - Tiempos 16-21 (7.5-10.3 s): tensión creciente
  - Tiempo 22     (10.31 s): golpe (choque de puños)
  - Tiempos 22-31 (10.3-15 s): final alegre en Do mayor
"""
import sys
import wave

import numpy as np

SR = 44100
BPM = 128
BEAT = 60 / BPM
DUR = 15.0
N = int(SR * DUR)
rng = np.random.default_rng(7)


def midi(n):
    return 440.0 * 2 ** ((n - 69) / 12)


def t_of(beat):
    return int(beat * BEAT * SR)


def lowpass(x, cutoff):
    a = np.exp(-2 * np.pi * cutoff / SR)
    y = np.empty_like(x)
    acc = 0.0
    for i in range(len(x)):
        acc = (1 - a) * x[i] + a * acc
        y[i] = acc
    return y


def add(buf, sig, start):
    end = min(len(buf), start + len(sig))
    if start < end:
        buf[start:end] += sig[: end - start]


def env_adsr(n, a=0.01, r=0.08):
    e = np.ones(n)
    na, nr = int(a * SR), int(r * SR)
    na, nr = min(na, n), min(nr, n)
    e[:na] = np.linspace(0, 1, na)
    if nr:
        e[-nr:] *= np.linspace(1, 0, nr)
    return e


def saw(freq, n, detune=0.0):
    t = np.arange(n) / SR
    f = freq * (1 + detune)
    return 2 * ((t * f) % 1) - 1


def square(freq, n, vib=0.0):
    t = np.arange(n) / SR
    phase = np.cumsum(freq * (1 + vib * np.sin(2 * np.pi * 5.5 * t))) / SR
    return np.sign(np.sin(2 * np.pi * phase)) * 0.6 + np.sin(2 * np.pi * phase) * 0.4


# --- Instrumentos de percusión ---
def kick():
    n = int(0.3 * SR)
    t = np.arange(n) / SR
    f = 45 + 90 * np.exp(-t * 30)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 9)


def snare(level=1.0):
    n = int(0.2 * SR)
    t = np.arange(n) / SR
    noise = rng.uniform(-1, 1, n)
    noise = noise - lowpass(noise, 1500)
    tone = np.sin(2 * np.pi * 190 * t)
    return (noise * 0.8 + tone * 0.4) * np.exp(-t * 18) * level


def hat():
    n = int(0.05 * SR)
    t = np.arange(n) / SR
    noise = rng.uniform(-1, 1, n)
    noise = noise - lowpass(noise, 7000)
    return noise * np.exp(-t * 70)


def crash():
    n = int(2.5 * SR)
    t = np.arange(n) / SR
    noise = rng.uniform(-1, 1, n)
    noise = noise - lowpass(noise, 3000)
    boom = np.sin(2 * np.pi * np.cumsum(30 + 60 * np.exp(-t * 8)) / SR) * np.exp(-t * 3)
    return noise * np.exp(-t * 2.2) * 0.6 + boom * 1.2


def whoosh(length=0.6):
    n = int(length * SR)
    t = np.linspace(0, 1, n)
    noise = rng.uniform(-1, 1, n)
    noise = lowpass(noise, 2500) * 3
    return noise * np.sin(np.pi * t) ** 2


drums = np.zeros(N)
# Ritmo base (tiempos 0-16) y final (22-32)
for b in list(range(0, 16)) + list(range(22, 32)):
    if b % 2 == 0:
        add(drums, kick() * 0.9, t_of(b))
    else:
        add(drums, snare(0.55), t_of(b))
for h in np.arange(0, 16, 0.5).tolist() + np.arange(22, 32, 0.5).tolist():
    add(drums, hat() * 0.25, t_of(h))
# Tensión: bombo en negras y redoble que se acelera
for b in range(16, 22):
    add(drums, kick() * 0.8, t_of(b))
roll = np.concatenate([np.arange(16, 19, 0.5), np.arange(19, 21, 0.25), np.arange(21, 22, 0.125)])
for i, r in enumerate(roll):
    add(drums, snare(0.2 + 0.5 * i / len(roll)), t_of(r))
add(drums, crash(), t_of(22))
add(drums, whoosh(0.5) * 0.5, 0)
add(drums, whoosh(0.5) * 0.5, t_of(8) - int(0.2 * SR))

# Subida de ruido antes del golpe
riser_n = t_of(22) - t_of(16)
rt = np.linspace(0, 1, riser_n)
riser = rng.uniform(-1, 1, riser_n)
riser = riser - lowpass(riser, 2000)
add(drums, riser * rt**2 * 0.25, t_of(16))

# --- Armonía ---
# (inicio en tiempos, duración, notas MIDI del acorde, raíz del bajo)
chords = [
    (0, 4, [57, 60, 64], 45),    # Lam
    (4, 4, [53, 57, 60], 41),    # Fa
    (8, 4, [55, 60, 64], 48),    # Do
    (12, 4, [55, 59, 62], 43),   # Sol
    (16, 4, [50, 53, 57], 38),   # Rem
    (20, 2, [52, 56, 59], 40),   # Mi
    (22, 4, [55, 60, 64], 48),   # Do
    (26, 4, [55, 59, 62], 43),   # Sol
    (30, 2, [53, 57, 60], 41),   # Fa
]
pad = np.zeros(N)
bass = np.zeros(N)
for start, length, notes, root in chords:
    n = t_of(start + length) - t_of(start)
    sig = sum(saw(midi(m), n, d) for m in notes for d in (-0.004, 0.004))
    add(pad, sig * env_adsr(n, 0.15, 0.2), t_of(start))
    for k in np.arange(start, start + length, 0.5):
        bn = t_of(0.45)
        add(bass, saw(midi(root), bn) * env_adsr(bn, 0.005, 0.05), t_of(k))
# Cola final del último acorde en Do
tail_n = N - t_of(31)
add(pad, sum(saw(midi(m), tail_n) for m in [60, 64, 67]) * np.linspace(1, 0, tail_n) * 0.5, t_of(31))
pad = lowpass(pad, 1200) * 0.05
bass = lowpass(bass, 400) * 0.35

# --- Melodía (original) ---
melody = [
    (76, 0, 1), (74, 1, .5), (72, 1.5, .5), (69, 2, 1.5), (72, 3.5, .5),
    (74, 4, 1), (72, 5, .5), (69, 5.5, .5), (67, 6, 1), (69, 7, 1),
    (76, 8, .5), (79, 8.5, .5), (81, 9, 1), (79, 10, .5), (76, 10.5, .5), (74, 11, 1),
    (74, 12, .5), (76, 12.5, .5), (74, 13, .5), (71, 13.5, .5), (67, 14, 2),
    (69, 16, 1), (72, 17, 1), (74, 18, 1), (76, 19, 1), (80, 20, .5), (81, 20.5, .5), (83, 21, 1),
    (84, 22, 1.5), (79, 23.5, .5), (76, 24, 1), (79, 25, 1),
    (74, 26, 1.5), (71, 27.5, .5), (74, 28, 1), (79, 29, 1), (84, 30, 2),
]
lead = np.zeros(N)
for note, start, length in melody:
    n = t_of(length) - int(0.02 * SR)
    add(lead, square(midi(note), n, 0.004) * env_adsr(n, 0.01, 0.1), t_of(start))
lead = lowpass(lead, 3500) * 0.12

mix = drums * 0.5 + pad + bass + lead
# Eco sencillo en la melodía para dar amplitud
delay = int(BEAT * 0.75 * SR)
echo = np.zeros(N)
echo[delay:] = lead[:-delay] * 0.35
mix += echo
# Fundido final
fade = int(0.6 * SR)
mix[-fade:] *= np.linspace(1, 0, fade)
mix = np.tanh(mix * 1.4)
mix /= np.max(np.abs(mix)) * 1.05

left = mix
right = np.concatenate([np.zeros(int(0.008 * SR)), mix[: -int(0.008 * SR)]])
stereo = (np.stack([left, right], axis=1) * 32767).astype(np.int16)
with wave.open(sys.argv[1], "wb") as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes(stereo.tobytes())
print("ok", sys.argv[1], f"golpe en {22 * BEAT:.4f} s")
