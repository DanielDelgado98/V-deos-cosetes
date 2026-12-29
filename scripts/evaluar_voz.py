"""Evalúa tomas de voz sin oírlas y las compara con una voz de referencia.

Uso:
  python3 scripts/evaluar_voz.py --guion lineas.json --referencia "public/voz-lineas/*.wav" \
      --tomas "carpeta/*.wav" --salida informe.json

`lineas.json` es una lista con el texto de cada frase (índice = NN del archivo).
Las tomas se emparejan con su frase por el primer número de dos cifras del nombre
(p. ej. m1_03_2.wav → frase 3).

Por cada clip mide:
  - cer: errores de caracteres de la transcripción de Whisper frente al guion (0 = perfecto)
  - tono_rango_st: rango de tono en semitonos (p95 - p5); bajo = monótono
  - tono_desv_st: desviación típica del tono en semitonos
  - silabas_s: velocidad (sílabas del guion / segundo de habla)
  - pausas_pct: % de silencio interno
  - energia_desv_db: variación de volumen entre palabras
  - stoi, pesq, si_sdr: calidad estimada sin referencia (TorchAudio Squim, objetivo)
Y la distancia de cada toma al perfil medio de la referencia (en desviaciones típicas).
Ninguna métrica sustituye a escuchar: sirven para descartar tomas rotas y ordenar.
"""
import argparse
import glob
import json
import re
import unicodedata

import librosa
import numpy as np
import soundfile as sf
import torch
import torchaudio
from faster_whisper import WhisperModel
from num2words import num2words

SR = 16000
PROSODIA = ["tono_rango_st", "tono_desv_st", "silabas_s", "pausas_pct", "energia_desv_db"]


def cargar(ruta):
    audio, sr = sf.read(ruta, dtype="float32")
    if audio.ndim > 1:
        audio = audio.mean(axis=1)
    return librosa.resample(audio, orig_sr=sr, target_sr=SR) if sr != SR else audio


def normalizar(texto):
    texto = re.sub(r"\d+(?:[.,]\d+)?", lambda m: num2words(int(re.sub(r"[.,]", "", m.group())), lang="es"), texto)
    texto = unicodedata.normalize("NFD", texto.lower())
    texto = "".join(c for c in texto if unicodedata.category(c) != "Mn")
    return re.sub(r"[^a-zñ ]+", " ", texto).split()


def cer(ref, hip):
    a, b = " ".join(normalizar(ref)), " ".join(normalizar(hip))
    d = np.arange(len(b) + 1)
    for i, ca in enumerate(a, 1):
        prev, d[0] = d.copy(), i
        for j, cb in enumerate(b, 1):
            d[j] = min(prev[j] + 1, d[j - 1] + 1, prev[j - 1] + (ca != cb))
    return d[len(b)] / max(1, len(a))


def silabas(texto):
    return sum(len(re.findall(r"[aeiouáéíóúü]+", p)) for p in normalizar(texto)) or 1


def prosodia(audio, texto):
    recorte, _ = librosa.effects.trim(audio, top_db=35)
    f0, sonoro, _ = librosa.pyin(recorte, fmin=60, fmax=400, sr=SR, frame_length=1024)
    f0 = f0[sonoro & ~np.isnan(f0)]
    st = 12 * np.log2(f0 / np.median(f0)) if len(f0) > 10 else np.array([0.0])
    rms = librosa.feature.rms(y=recorte, frame_length=512, hop_length=160)[0]
    db = 20 * np.log10(rms + 1e-6)
    habla = db > db.max() - 35
    return {
        "tono_rango_st": float(np.percentile(st, 95) - np.percentile(st, 5)),
        "tono_desv_st": float(np.std(st)),
        "silabas_s": silabas(texto) / (len(recorte) / SR),
        "pausas_pct": float(100 * (1 - habla.mean())),
        "energia_desv_db": float(np.std(db[habla])),
    }


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--guion", required=True)
    ap.add_argument("--referencia", required=True)
    ap.add_argument("--tomas", required=True)
    ap.add_argument("--salida", required=True)
    args = ap.parse_args()

    lineas = json.load(open(args.guion))
    whisper = WhisperModel("small", device="cpu", compute_type="int8")
    squim = torchaudio.pipelines.SQUIM_OBJECTIVE.get_model().eval()

    def medir(ruta):
        n = int(re.search(r"(\d{2})", ruta.split("/")[-1]).group(1))
        audio = cargar(ruta)
        segs, _ = whisper.transcribe(audio, language="es", beam_size=5)
        texto = " ".join(s.text.strip() for s in segs)
        with torch.no_grad():
            stoi, pesq, si_sdr = squim(torch.from_numpy(audio)[None])
        r = {"archivo": ruta, "frase": n, "transcripcion": texto, "cer": cer(lineas[n], texto),
             "stoi": float(stoi), "pesq": float(pesq), "si_sdr": float(si_sdr)}
        r.update(prosodia(audio, lineas[n]))
        return r

    ref = [medir(r) for r in sorted(glob.glob(args.referencia))]
    # Desviación con suelo (15 % de la media) para que pocas muestras no inflen la distancia
    perfil = {}
    for k in PROSODIA:
        valores = [r[k] for r in ref]
        media = float(np.mean(valores))
        perfil[k] = (media, max(float(np.std(valores)), 0.15 * abs(media), 1e-3))
    tomas = [medir(t) for t in sorted(glob.glob(args.tomas))]
    for t in tomas:
        t["distancia_ref"] = float(np.sqrt(np.mean([((t[k] - perfil[k][0]) / perfil[k][1]) ** 2 for k in PROSODIA])))
    json.dump({"perfil_referencia": {k: v[0] for k, v in perfil.items()}, "referencia": ref, "tomas": tomas},
              open(args.salida, "w"), ensure_ascii=False, indent=1)
    print("ok", args.salida)


if __name__ == "__main__":
    main()
