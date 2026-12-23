"""Transcribe WAVs con Whisper para comprobar la pronunciación.

Uso: python3 scripts/comprobar_voz.py public/quiz-voz.wav
Requiere `pip install faster-whisper soundfile`.
"""
import sys
import numpy as np
import soundfile as sf
from faster_whisper import WhisperModel

m = WhisperModel("small", device="cpu", compute_type="int8")
for f in sys.argv[1:]:
    a, sr = sf.read(f, dtype="float32")
    if a.ndim > 1:
        a = a.mean(axis=1)
    n = int(len(a) * 16000 / sr)
    a = np.interp(np.linspace(0, len(a) - 1, n), np.arange(len(a)), a).astype(np.float32)
    segs, _ = m.transcribe(a, language="es")
    print(f.split("/")[-1], "→", " ".join(s.text.strip() for s in segs))
