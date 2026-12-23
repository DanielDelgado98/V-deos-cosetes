"""Genera la locución del quiz y calcula los tiempos del vídeo.

Motores (variable MOTOR_VOZ): archivos (por defecto: public/voz-lineas, voz
"Antonio" generada con vidIQ), kokoro (voz em_alex), piper o elevenlabs.

Uso: python3 scripts/generar_voz.py
Lee src/quiz/contenido.json y escribe:
  - public/quiz-voz.wav  (pista de voz completa)
  - src/quiz/tiempos.json (duración de cada parte, en fotogramas)

Requiere `pip install piper-tts`. La voz (es_ES sharvard, locutora femenina) se
descarga de Hugging Face la primera vez y se guarda en ~/.cache/piper-voces.
Licencia del conjunto de datos: CC BY 3.0 (SHARVARD, University of Edinburgh);
hay que citarlo al publicar el vídeo.
"""
import json
import math
import os
import subprocess
import sys
import tempfile
import urllib.request
import wave
from pathlib import Path

import numpy as np

RAIZ = Path(__file__).resolve().parent.parent
FPS = 30
VOZ = "es_ES-sharvard-medium"
LOCUTOR = "1"  # 0 = masculina, 1 = femenina
URL = "https://huggingface.co/rhasspy/piper-voices/resolve/main/es/es_ES/sharvard/medium/"
CACHE = Path.home() / ".cache" / "piper-voces"

# Márgenes en segundos
PAUSA_INICIO = 0.3  # antes de que empiece a hablar en cada parte
CUENTA_MIN = 5  # segundos mínimos de cuenta atrás
TRAS_PREGUNTA = 1.2  # segundos de cuenta atrás tras terminar de leer
TRAS_RESPUESTA = 0.6
REVELADO_MIN = 2.5


def modelo():
    CACHE.mkdir(parents=True, exist_ok=True)
    onnx = CACHE / f"{VOZ}.onnx"
    for ext in (".onnx", ".onnx.json"):
        destino = CACHE / f"{VOZ}{ext}"
        if not destino.exists():
            print("Descargando", destino.name)
            urllib.request.urlretrieve(URL + f"{VOZ}{ext}", destino)
    return onnx


# --- ElevenLabs ---
# MOTOR_VOZ=elevenlabs usa la API de ElevenLabs con la voz ELEVENLABS_VOICE_ID.
# La clave va en ELEVENLABS_API_KEY; en Claude Code en la nube puede guardarse
# como "network secret" del host api.elevenlabs.io (cabecera xi-api-key) y aquí
# basta un valor cualquiera, porque el proxy pone la clave real.
MOTOR = os.environ.get("MOTOR_VOZ", "archivos")
EL_VOZ = os.environ.get("ELEVENLABS_VOICE_ID", "")
EL_MODELO = os.environ.get("ELEVENLABS_MODEL", "eleven_multilingual_v2")
EL_SR = 24000


def elevenlabs(texto):
    if not EL_VOZ:
        sys.exit("Falta ELEVENLABS_VOICE_ID (usa scripts/buscar_voces_elevenlabs.py)")
    cuerpo = json.dumps({
        "text": texto,
        "model_id": EL_MODELO,
        "language_code": "es",
        "voice_settings": {"stability": 0.4, "similarity_boost": 0.8, "style": 0.45, "use_speaker_boost": True},
    }).encode()
    peticion = urllib.request.Request(
        f"https://api.elevenlabs.io/v1/text-to-speech/{EL_VOZ}?output_format=pcm_{EL_SR}",
        data=cuerpo,
        headers={
            "xi-api-key": os.environ.get("ELEVENLABS_API_KEY", "placeholder"),
            "Content-Type": "application/json",
        },
    )
    with urllib.request.urlopen(peticion, timeout=120) as r:
        pcm = r.read()
    return np.frombuffer(pcm, dtype=np.int16).astype(np.float32) / 32768, EL_SR


# --- Kokoro (por defecto) ---
# Modelo abierto Kokoro-82M (Apache 2.0) vía kokoro-onnx. Voz em_alex (masculina).
# Requiere `pip install kokoro-onnx soundfile`; el modelo se descarga de Hugging Face.
KOKORO_VOZ = os.environ.get("KOKORO_VOZ", "em_alex")
KOKORO_VELOCIDAD = float(os.environ.get("KOKORO_VELOCIDAD", "1.12"))
KOKORO_URL = "https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX/resolve/main/"
KOKORO_CACHE = Path.home() / ".cache" / "kokoro"
_kokoro = None


def kokoro(texto):
    global _kokoro
    if _kokoro is None:
        from kokoro_onnx import Kokoro

        KOKORO_CACHE.mkdir(parents=True, exist_ok=True)
        modelo_onnx = KOKORO_CACHE / "model.onnx"
        if not modelo_onnx.exists():
            print("Descargando modelo Kokoro")
            urllib.request.urlretrieve(KOKORO_URL + "onnx/model.onnx", modelo_onnx)
        voces = {}
        for v in ("ef_dora", "em_alex", "em_santa"):
            fichero = KOKORO_CACHE / f"{v}.bin"
            if not fichero.exists():
                urllib.request.urlretrieve(KOKORO_URL + f"voices/{v}.bin", fichero)
            voces[v] = np.fromfile(fichero, dtype=np.float32).reshape(-1, 1, 256)
        np.savez(KOKORO_CACHE / "voces-es.npz", **voces)
        _kokoro = Kokoro(str(modelo_onnx), str(KOKORO_CACHE / "voces-es.npz"))
    audio, sr = _kokoro.create(texto, voice=KOKORO_VOZ, speed=KOKORO_VELOCIDAD, lang="es")
    return np.asarray(audio, dtype=np.float32), sr


# --- Archivos ya grabados (por ejemplo, la locución de vidIQ) ---
# MOTOR_VOZ=archivos lee public/voz-lineas/NN.wav en este orden:
# 00 portada, 01/02 pregunta y respuesta 1, ..., 09/10 pregunta y respuesta 5, 11 cierre.
LINEAS = RAIZ / "public" / "voz-lineas"


def archivo(nombre):
    if nombre == "portada":
        n = 0
    elif nombre == "cierre":
        n = 11
    else:
        i = int(nombre[1:])
        n = 1 + 2 * i + (1 if nombre[0] == "r" else 0)
    with wave.open(str(LINEAS / f"{n:02d}.wav")) as w:
        sr = w.getframerate()
        datos = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32768
    return datos, sr


def sintetizar(onnx, texto, carpeta, nombre):
    if MOTOR == "archivos":
        return archivo(nombre)
    if MOTOR == "elevenlabs":
        return elevenlabs(texto)
    if MOTOR == "kokoro":
        return kokoro(texto)
    return sintetizar_piper(onnx, texto, carpeta, nombre)


def sintetizar_piper(onnx, texto, carpeta, nombre):
    salida = Path(carpeta) / f"{nombre}.wav"
    subprocess.run(
        [sys.executable, "-m", "piper", "-m", str(onnx), "-f", str(salida), "-s", LOCUTOR, "--length-scale", "0.92"],
        input=texto.encode(),
        check=True,
        capture_output=True,
    )
    with wave.open(str(salida)) as w:
        sr = w.getframerate()
        datos = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32768
    return datos, sr


def fotogramas(segundos):
    return int(math.ceil(segundos * FPS))


def main():
    contenido = json.loads((RAIZ / "src/quiz/contenido.json").read_text())
    onnx = modelo() if MOTOR == "piper" else None
    clips = []  # (segundo de inicio, audio)
    tiempos = {"fps": FPS, "preguntas": []}
    sr = 22050

    with tempfile.TemporaryDirectory() as tmp:
        t = 0.0
        voz, sr = sintetizar(onnx, contenido["portada"]["voz"], tmp, "portada")
        clips.append((t + PAUSA_INICIO, voz))
        portada = max(3.0, PAUSA_INICIO + len(voz) / sr + 0.4)
        tiempos["portada"] = fotogramas(portada)
        t = tiempos["portada"] / FPS

        for i, p in enumerate(contenido["preguntas"]):
            vp, _ = sintetizar(onnx, p["vozPregunta"], tmp, f"p{i}")
            vr, _ = sintetizar(onnx, p["vozRespuesta"], tmp, f"r{i}")
            # Cuenta atrás en segundos enteros para que el número cuadre con el tic-tac
            cuenta = max(CUENTA_MIN, math.ceil(PAUSA_INICIO + len(vp) / sr + TRAS_PREGUNTA))
            revelado = max(REVELADO_MIN, len(vr) / sr + TRAS_RESPUESTA + 0.2)
            clips.append((t + PAUSA_INICIO, vp))
            clips.append((t + cuenta + 0.2, vr))
            total = fotogramas(cuenta + revelado)
            tiempos["preguntas"].append({"inicio": fotogramas(t), "cuenta": cuenta * FPS, "duracion": total})
            t = (fotogramas(t) + total) / FPS

        vc, _ = sintetizar(onnx, contenido["cierre"]["voz"], tmp, "cierre")
        clips.append((t + PAUSA_INICIO, vc))
        tiempos["cierre"] = {"inicio": fotogramas(t), "duracion": fotogramas(PAUSA_INICIO + len(vc) / sr + 1.2)}

    total = tiempos["cierre"]["inicio"] + tiempos["cierre"]["duracion"]
    tiempos["total"] = total
    pista = np.zeros(int(total / FPS * sr) + sr)
    tiempos["voz"] = []
    for inicio, audio in clips:
        a = int(inicio * sr)
        pista[a : a + len(audio)] += audio
        tiempos["voz"].append([round(inicio, 3), round(inicio + len(audio) / sr, 3)])
    pista = pista[: int(total / FPS * sr)]
    pista /= max(1e-6, np.max(np.abs(pista))) / 0.9

    with wave.open(str(RAIZ / "public/quiz-voz.wav"), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(sr)
        w.writeframes((pista * 32767).astype(np.int16).tobytes())
    (RAIZ / "src/quiz/tiempos.json").write_text(json.dumps(tiempos, indent=2) + "\n")
    print(f"ok: {total} fotogramas ({total / FPS:.1f} s)")


if __name__ == "__main__":
    main()
