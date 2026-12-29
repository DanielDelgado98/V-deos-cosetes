"""Locución gratuita con Qwen3-TTS (Apache 2.0, uso comercial permitido).

Genera public/voz-lineas/NN.wav (00 portada, 01-10 preguntas y respuestas, 11 cierre)
a partir de src/quiz/contenido.json. Después: python3 scripts/generar_voz.py
y python3 scripts/generar_audio_quiz.py public/quiz-audio.wav.

La voz no es de ninguna persona real: se diseña con una descripción de texto
(modelo VoiceDesign) y esa grabación de referencia se reutiliza con el modelo
Base para que suene igual en todas las frases. La referencia se guarda en
public/voz-referencia.wav; bórrala para diseñar una voz nueva.

Requisitos (CPU): pip install torch --index-url https://download.pytorch.org/whl/cpu
                  apt-get install sox libsox-dev && pip install qwen-tts
Primera ejecución: descarga unos 8 GB de modelos de Hugging Face.
"""
import json
import subprocess
from pathlib import Path

import numpy as np
import soundfile as sf
import torch
from qwen_tts import Qwen3TTSModel

RAIZ = Path(__file__).resolve().parent.parent
SALIDA = RAIZ / "public" / "voz-lineas"
REFERENCIA = RAIZ / "public" / "voz-referencia.wav"

DESCRIPCION = (
    "Voz masculina joven, de unos 25 años, con acento de España (castellano peninsular). "
    "Tono enérgico, alegre y cercano, como un creador de vídeos cortos presentando un concurso. "
    "Ritmo ágil y claro."
)
TEXTO_REFERENCIA = (
    "¡Hola a todos! Hoy os traigo un reto de cultura general. "
    "A ver cuántas preguntas acertáis, ¡vamos allá!"
)


def guardar(ruta, audio, sr):
    """Guarda en mono, 44,1 kHz y 16 bits, como espera generar_voz.py."""
    temporal = ruta.with_suffix(".tmp.wav")
    sf.write(temporal, np.asarray(audio, dtype=np.float32), sr)
    subprocess.run(
        ["npx", "remotion", "ffmpeg", "-y", "-loglevel", "error", "-i", str(temporal),
         "-ac", "1", "-ar", "44100", "-sample_fmt", "s16", str(ruta)],
        check=True, cwd=RAIZ,
    )
    temporal.unlink()


def main():
    torch.set_num_threads(max(1, torch.get_num_threads()))
    torch.manual_seed(7)
    SALIDA.mkdir(parents=True, exist_ok=True)

    if not REFERENCIA.exists():
        diseno = Qwen3TTSModel.from_pretrained(
            "Qwen/Qwen3-TTS-12Hz-1.7B-VoiceDesign", device_map="cpu", dtype=torch.float32
        )
        audio, sr = diseno.generate_voice_design(
            text=TEXTO_REFERENCIA, instruct=DESCRIPCION, language="Spanish"
        )
        sf.write(REFERENCIA, audio[0], sr)
        del diseno
        print("voz de referencia diseñada:", REFERENCIA)

    base = Qwen3TTSModel.from_pretrained(
        "Qwen/Qwen3-TTS-12Hz-1.7B-Base", device_map="cpu", dtype=torch.float32
    )
    prompt = base.create_voice_clone_prompt(ref_audio=str(REFERENCIA), ref_text=TEXTO_REFERENCIA)

    contenido = json.loads((RAIZ / "src" / "quiz" / "contenido.json").read_text())
    lineas = [contenido["portada"]["voz"]]
    for p in contenido["preguntas"]:
        lineas += [p["vozPregunta"], p["vozRespuesta"]]
    lineas.append(contenido["cierre"]["voz"])

    for i, texto in enumerate(lineas):
        audio, sr = base.generate_voice_clone(text=texto, language="Spanish", voice_clone_prompt=prompt)
        guardar(SALIDA / f"{i:02d}.wav", audio[0], sr)
        print(f"{i:02d} {len(audio[0]) / sr:.1f} s  {texto}")


if __name__ == "__main__":
    main()
