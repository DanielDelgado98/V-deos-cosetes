"""Dibuja, uno debajo de otro, el espectrograma y la curva de tono de varios clips de voz.

Uso: python3 scripts/panel_voz.py salida.png "Etiqueta A=a.wav" "Etiqueta B=b.wav" ...
Sirve para comparar visualmente la entonación (curva naranja) y el timbre/artefactos
(espectrograma) de distintas voces sobre la misma frase.
"""
import sys

import librosa
import librosa.display
import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np

SR = 22050


def main():
    salida, clips = sys.argv[1], [a.split("=", 1) for a in sys.argv[2:]]
    fig, ejes = plt.subplots(len(clips), 1, figsize=(12, 3.2 * len(clips)), squeeze=False)
    for eje, (nombre, ruta) in zip(ejes[:, 0], clips):
        audio, _ = librosa.load(ruta, sr=SR, mono=True)
        audio, _ = librosa.effects.trim(audio, top_db=35)
        espectro = librosa.amplitude_to_db(np.abs(librosa.stft(audio, n_fft=1024, hop_length=256)), ref=np.max)
        librosa.display.specshow(espectro, sr=SR, hop_length=256, x_axis="time", y_axis="log", ax=eje,
                                 cmap="magma", vmin=-80)
        f0, sonoro, _ = librosa.pyin(audio, fmin=60, fmax=400, sr=SR, frame_length=2048, hop_length=256)
        t = librosa.times_like(f0, sr=SR, hop_length=256)
        eje.plot(t, f0, color="#00e5ff", linewidth=2.5)
        validos = f0[~np.isnan(f0)]
        rango = 12 * np.log2(np.percentile(validos, 95) / np.percentile(validos, 5)) if len(validos) > 10 else 0
        eje.set_title(f"{nombre}  ·  {len(audio) / SR:.1f} s  ·  rango de tono {rango:.1f} semitonos", fontsize=11)
        eje.set_ylim(50, 8000)
        eje.set_ylabel("Hz")
    plt.tight_layout()
    plt.savefig(salida, dpi=80)
    print("ok", salida)


if __name__ == "__main__":
    main()
