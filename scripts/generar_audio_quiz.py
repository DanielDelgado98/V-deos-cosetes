"""Genera la música y los efectos originales del quiz (120 BPM).

Uso: python3 scripts/generar_audio_quiz.py public/quiz-audio.wav
Ejecutar después de scripts/generar_voz.py: lee src/quiz/tiempos.json para
colocar el tic-tac, los sonidos de acierto y bajar la música bajo la voz.
"""
import json
import sys
import wave
from pathlib import Path

import numpy as np

TIEMPOS = json.loads((Path(__file__).resolve().parent.parent / "src/quiz/tiempos.json").read_text())
FPS = TIEMPOS["fps"]
SR = 44100
DUR = TIEMPOS["total"] / FPS
N = int(SR * DUR)
BEAT = 0.5  # 120 BPM
CIERRE = TIEMPOS["cierre"]["inicio"] / FPS
rng = np.random.default_rng(3)


def midi(n):
    return 440.0 * 2 ** ((n - 69) / 12)


def s(t):
    return int(t * SR)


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


def tono(freq, dur, decay, forma="sine"):
    n = s(dur)
    t = np.arange(n) / SR
    if forma == "saw":
        w = 2 * ((t * freq) % 1) - 1
    elif forma == "tri":
        w = 2 * np.abs(2 * ((t * freq) % 1) - 1) - 1
    else:
        w = np.sin(2 * np.pi * freq * t)
    return w * np.exp(-t * decay)


def kick():
    n = s(0.25)
    t = np.arange(n) / SR
    f = 50 + 80 * np.exp(-t * 35)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 12)


def ruido(dur, decay, corte):
    n = s(dur)
    t = np.arange(n) / SR
    x = rng.uniform(-1, 1, n)
    x = x - lowpass(x, corte)
    return x * np.exp(-t * decay)


# --- Música de fondo ---
musica = np.zeros(N)
acordes = [[60, 64, 67], [55, 59, 62], [57, 60, 64], [53, 57, 60]]  # Do Sol Lam Fa
raices = [36, 43, 45, 41]
num_beats = int(CIERRE / BEAT)
for b in range(num_beats):
    t0 = s(b * BEAT)
    compas = (b // 4) % 4
    add(musica, kick() * 0.7, t0)
    add(musica, ruido(0.05, 80, 7000) * 0.18, s(b * BEAT + BEAT / 2))
    if b % 4 in (1, 3):
        add(musica, ruido(0.15, 25, 1200) * 0.35, t0)
    # Bajo en corcheas
    for k in (0, 0.5):
        add(musica, lowpass(tono(midi(raices[compas]), 0.22, 10, "saw"), 500) * 0.35, s(b * BEAT + k * BEAT))
    # Arpegio
    notas = acordes[compas]
    for k in range(2):
        nota = notas[(b * 2 + k) % 3] + 12
        add(musica, tono(midi(nota), 0.25, 14, "tri") * 0.12, s(b * BEAT + k * BEAT / 2))
# Acorde final
for nota in [60, 64, 67, 72]:
    add(musica, tono(midi(nota), 3.0, 1.2, "tri") * 0.15, s(CIERRE))
add(musica, kick() * 0.8, s(CIERRE))

efectos = np.zeros(N)
# Golpe inicial
add(efectos, ruido(1.2, 3, 2500) * 0.4, 0)

def en_voz(t):
    return any(a - 0.05 <= t <= b + 0.05 for a, b in TIEMPOS["voz"])


for p in TIEMPOS["preguntas"]:
    inicio = p["inicio"] / FPS
    cuenta = p["cuenta"] / FPS
    # Barrido al entrar cada pregunta
    n = s(0.4)
    tt = np.linspace(0, 1, n)
    barrido = lowpass(rng.uniform(-1, 1, n), 3000) * 3 * np.sin(np.pi * tt) ** 2
    add(efectos, barrido * 0.35, s(max(0, inicio - 0.2)))
    # Tic-tac de la cuenta atrás (más fuerte los últimos 3 segundos;
    # más suave si coincide con la voz, para no taparla)
    for k in range(int(cuenta)):
        fuerte = k >= int(cuenta) - 3
        suave = 0.4 if en_voz(inicio + k) else 1.0
        add(efectos, tono(1800 if fuerte else 1200, 0.06, 60) * (0.4 if fuerte else 0.15) * suave, s(inicio + k))
        add(efectos, tono(900, 0.05, 70) * 0.1 * (0.4 if en_voz(inicio + k + 0.5) else 1.0), s(inicio + k + 0.5))
    # Sonido de acierto: dos notas ascendentes (suaves: la voz entra 0,2 s después)
    r = inicio + cuenta
    add(efectos, tono(midi(84), 0.5, 6) * 0.22, s(r))
    add(efectos, tono(midi(91), 0.8, 4) * 0.22, s(r + 0.12))
    add(efectos, ruido(0.6, 6, 6000) * 0.08, s(r))

# La música baja mientras habla la voz (con transiciones suaves)
volumen = np.ones(N)
for a, b in TIEMPOS["voz"]:
    volumen[s(a - 0.1) : s(b + 0.15)] = 0.28
suavizado = int(0.15 * SR)
volumen = np.convolve(volumen, np.ones(suavizado) / suavizado, mode="same")
musica *= volumen

mezcla = musica * 0.5 + efectos
fade = s(1.0)
mezcla[-fade:] *= np.linspace(1, 0, fade)
mezcla = np.tanh(mezcla * 1.3)
mezcla /= np.max(np.abs(mezcla)) * 1.05
estereo = (np.stack([mezcla, mezcla], axis=1) * 32767).astype(np.int16)
with wave.open(sys.argv[1], "wb") as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes(estereo.tobytes())
print("ok", sys.argv[1])
