"""Limpia y da cuerpo a una pista de voz sintética.

Uso: python3 scripts/limpiar_voz.py entrada.wav salida.wav
Cadena: filtro de graves, ecualización (cuerpo, presencia, menos sibilancia y
menos zumbido metálico), compresión suave y una sala corta muy discreta.
No convierte una voz sintética en humana: suaviza los defectos más audibles.
"""
import sys
import wave

import numpy as np

SR_SALIDA = 44100


def leer(ruta):
    with wave.open(ruta) as w:
        sr, canales = w.getframerate(), w.getnchannels()
        datos = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float64) / 32768
    if canales > 1:
        datos = datos.reshape(-1, canales).mean(axis=1)
    return datos, sr


def remuestrear(x, sr, nuevo):
    if sr == nuevo:
        return x
    n = int(len(x) * nuevo / sr)
    return np.interp(np.linspace(0, len(x) - 1, n), np.arange(len(x)), x)


def ecualizar(x, sr):
    espectro = np.fft.rfft(x)
    f = np.fft.rfftfreq(len(x), 1 / sr)
    g_db = np.zeros_like(f)

    def campana(centro, ganancia, ancho_oct):
        return ganancia * np.exp(-0.5 * (np.log2(np.maximum(f, 1) / centro) / (ancho_oct / 2)) ** 2)

    g_db += campana(180, 2.5, 1.2)  # cuerpo y calidez
    g_db += campana(450, -1.5, 1.0)  # menos sonido "de caja"
    g_db += campana(3000, 2.0, 1.2)  # presencia e inteligibilidad
    g_db += campana(6500, -3.5, 0.8)  # sibilancia y brillo metálico
    g_db += campana(9500, -2.0, 1.0)  # artefactos agudos del modelo
    ganancia = 10 ** (g_db / 20)
    ganancia *= 1 / (1 + (70 / np.maximum(f, 1)) ** 4)  # quita graves por debajo de ~70 Hz
    return np.fft.irfft(espectro * ganancia, n=len(x))


def comprimir(x, sr, umbral_db=-20, ratio=3.0):
    ventana = int(0.01 * sr)
    energia = np.sqrt(np.convolve(x**2, np.ones(ventana) / ventana, mode="same") + 1e-12)
    nivel_db = 20 * np.log10(energia)
    exceso = np.maximum(0, nivel_db - umbral_db)
    reduccion_db = exceso * (1 - 1 / ratio)
    suave = int(0.03 * sr)
    reduccion_db = np.convolve(reduccion_db, np.ones(suave) / suave, mode="same")
    return x * 10 ** (-reduccion_db / 20)


def sala(x, sr, mezcla=0.07):
    n = int(0.25 * sr)
    t = np.arange(n) / sr
    rng = np.random.default_rng(1)
    ir = rng.standard_normal(n) * np.exp(-t * 18)
    ir[: int(0.012 * sr)] = 0  # primera reflexión a ~12 ms
    ir /= np.sqrt(np.sum(ir**2))
    largo = len(x) + n - 1
    eco = np.fft.irfft(np.fft.rfft(x, largo) * np.fft.rfft(ir, largo), n=largo)[: len(x)]
    return x * (1 - mezcla) + eco * mezcla


def main():
    x, sr = leer(sys.argv[1])
    x = remuestrear(x, sr, SR_SALIDA)
    x = ecualizar(x, SR_SALIDA)
    x = comprimir(x, SR_SALIDA)
    x = sala(x, SR_SALIDA)
    x = np.tanh(x / np.max(np.abs(x)) * 1.2) / np.tanh(1.2) * 0.9
    with wave.open(sys.argv[2], "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR_SALIDA)
        w.writeframes((x * 32767).astype(np.int16).tobytes())
    print("ok", sys.argv[2])


if __name__ == "__main__":
    main()
