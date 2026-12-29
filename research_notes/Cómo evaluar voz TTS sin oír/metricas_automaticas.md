# Métricas automáticas y herramientas para evaluar voz TTS sin oírla (es-ES, vídeos quiz de 60 s)

Contexto: el asistente no oye; solo lee texto y ve imágenes. Ya usa Whisper (inteligibilidad) y numpy (loudness/picos). Entorno: contenedor Linux CPU, 4 núcleos, 15 GB RAM. Verificado en este contenedor (29-dic-2026): torch 2.16.0+cpu, torchaudio 2.11.1+cpu, librosa 1.1.0, faster-whisper 1.2.1, transformers 4.57.3 ya instalados; `torchaudio.pipelines.SQUIM_OBJECTIVE/SQUIM_SUBJECTIVE` siguen disponibles en torchaudio 2.11.1 (comprobado ejecutando el import).

## 1. Predictores no intrusivos de MOS / naturalidad

### Takeaway
Hay varios predictores gratuitos que corren en CPU y permiten uso comercial (UTMOSv2 y UTMOS22 vía SpeechMOS: MIT; Audiobox Aesthetics: CC-BY 4.0; Distill-MOS: MIT según setup.py; DNSMOS: CC-BY 4.0; Squim-objective), pero NISQA (pesos) y Squim-subjective (pesos) son **no comerciales**. Todos están entrenados sobre todo con inglés/japonés y, sobre TTS moderno de alta calidad, se saturan o correlacionan mal con los oyentes humanos: sirven como alarma de fallos gordos y para comparar tomas de la misma voz, no como juez fino de "qué voz gusta más".

### Cited Findings

**UTMOSv2 (sarulab-speech)**
- Licencia del código: MIT — [GitHub LICENSE](https://github.com/sarulab-speech/UTMOSv2/blob/main/LICENSE). Los pesos en Hugging Face también están marcados `license: mit` — [HF sarulab-speech/UTMOSv2](https://huggingface.co/sarulab-speech/UTMOSv2).
- Instalación: `pip install git+https://github.com/sarulab-speech/UTMOSv2.git`; uso `utmosv2.create_model(pretrained=True).predict(input_path="x.wav")`, acepta también arrays en memoria (sr por defecto 16 kHz) y carpetas enteras — [README UTMOSv2](https://github.com/sarulab-speech/UTMOSv2).
- Es el sistema T05 del VoiceMOS Challenge 2024 Track 1 ("zoomed-in", es decir, solo sistemas TTS de alta calidad): 1.º en 7 de 16 métricas y 2.º en las otras 9; enfoque de transferencia desde un clasificador de imágenes (espectrogramas) + SSL — [README UTMOSv2](https://github.com/sarulab-speech/UTMOSv2); [paper arXiv 2409.09305](http://arxiv.org/abs/2409.09305).
- Peso: el repo de HF contiene 5 checkpoints (5 folds) de ~818 MB cada uno (~4,1 GB en total) — [HF metadata](https://huggingface.co/sarulab-speech/UTMOSv2). (Implica descarga grande y ejecución lenta en CPU si se usan los 5 folds.)
- En el benchmark TTSDS2 (TTS modernos: F5-TTS, E2-TTS, XTTS, etc.), UTMOSv2 tuvo correlación de Spearman con MOS humano de solo 0,39 (Clean), 0,34 (Noisy), 0,16 (Wild), 0,05 (Kids); con CMOS 0,25 y SMOS 0,09 en Clean — [TTSDS2, ICLR 2026](https://proceedings.iclr.cc/paper_files/paper/2026/file/31888563b194f9bb33ce1aebc7e1551c-Paper-Conference.pdf); [arXiv 2506.19441](https://arxiv.org/html/2506.19441v1).

**UTMOS22 "strong" vía SpeechMOS (tarepan)**
- Uso en 2 líneas con `torch.hub.load("tarepan/SpeechMOS:v1.2.0", "utmos22_strong", trust_repo=True)`; solo requiere torch y torchaudio; es el único predictor del paquete — [SpeechMOS README](https://github.com/tarepan/SpeechMOS).
- En TTSDS2, UTMOS (v1) correlaciona 0,51 con MOS Clean pero −0,12 en Wild y −0,02 en Kids — [TTSDS2](https://arxiv.org/html/2506.19441v1).
- En TTSDS v1 (TTS Arena), "UTMOS predice correctamente el mejor sistema, pero las demás puntuaciones de los predictores MOS muestran poca o ninguna correlación con los ratings Elo"; p. ej. StyleTTS 2 UTMOS 4,36 vs XTTSv2 3,89 vs OpenVoice v2 4,29, todos en rango alto y estrecho — [TTSDS arXiv 2407.12707](https://arxiv.org/html/2407.12707v3).
- Licencia de SpeechMOS: no verificada en esta sesión (ver Gaps).

**NISQA / NISQA-TTS (Gabriel Mittag)**
- Código MIT, pero los **pesos (nisqa.tar, nisqa_mos_only.tar, nisqa_tts.tar) están bajo CC BY-NC-SA 4.0 → NO comercial** — [NISQA README](https://github.com/gabrielmittag/NISQA); [LICENSE_model_weights](https://github.com/gabrielmittag/NISQA/blob/master/weights/LICENSE_model_weights).
- Corpus NISQA: >14.000 muestras con degradaciones simuladas (códecs, pérdida de paquetes, ruido) y reales (telefonía) — [speechhome](https://speechhome.com/share/datasets/1481182406479319040); el dataset solo está disponible para investigación no comercial — [NISQA wiki](https://github.com/gabrielmittag/NISQA/wiki/NISQA-Corpus).
- En TTSDS2, NISQA correlaciona ~0 o negativo con MOS humano de TTS modernos (0,05 Clean; −0,32 Wild; −0,64 en SMOS Wild) — [TTSDS2](https://proceedings.iclr.cc/paper_files/paper/2026/file/31888563b194f9bb33ce1aebc7e1551c-Paper-Conference.pdf).

**DNSMOS P.835 (Microsoft)**
- Predice SIG (calidad de la señal de voz), BAK (ruido de fondo) y OVRL (global) según el marco ITU-T P.835; pensado para supresores de ruido — [DNS-Challenge](https://github.com/microsoft/dns-challenge); [arXiv 2110.01763](https://arxiv.org/html/2110.01763v4).
- El repositorio DNS-Challenge (que contiene los modelos ONNX de DNSMOS) tiene licencia CC-BY-4.0 según GitHub — [GitHub API vía repo microsoft/DNS-Challenge](https://github.com/microsoft/DNS-Challenge); un port en HF advierte que "los pesos originales pertenecen a Microsoft y siguen sujetos a su licencia" — [rziga/DNSMOSp835](https://huggingface.co/rziga/DNSMOSp835).
- En TTSDS2: 0,41 (Clean MOS), 0,57 (Noisy MOS), 0,35 (Wild), 0,31 (Kids) — mejor que UTMOS/UTMOSv2/NISQA en ese benchmark — [TTSDS2](https://arxiv.org/html/2506.19441v1).

**TorchAudio-Squim**
- Squim-objective estima sin referencia PESQ (wideband), STOI y SI-SDR; Squim-subjective estima MOS usando una **referencia no emparejada** (cualquier voz limpia, no tiene que decir lo mismo). Solo admite 16 kHz — [tutorial torchaudio Squim](https://docs.pytorch.org/audio/main/tutorials/squim_tutorial.html).
- Los pesos de **SQUIM_SUBJECTIVE están bajo CC BY-NC 4.0 (no comercial)**; entrenado en BVCC y DAPS (docstring de `torchaudio.pipelines.SQUIM_SUBJECTIVE`, leído en el contenedor; enlace a la licencia: [zenodo 4660670](https://zenodo.org/record/4660670)).
- En TTSDS2, "de las redes de predicción MOS, solo SQUIM MOS funciona bien, con una correlación media de 0,57" — [TTSDS2](https://arxiv.org/html/2506.19441v1).

**Meta Audiobox Aesthetics**
- 4 ejes en escala ~1–10: CE (Content Enjoyment), CU (Content Usefulness), PC (Production Complexity), PQ (Production Quality); ejemplo de salida `{"CE": 5.146, "CU": 5.779, "PC": 2.148, "PQ": 7.220}` — [README](https://github.com/facebookresearch/audiobox-aesthetics).
- Instalación `pip install audiobox_aesthetics`; CLI `audio-aes input.jsonl`; API Python acepta tensores; permite puntuar por segmentos (start_time/end_time); requiere Python ≥3.9 y PyTorch ≥2.2 — [README](https://github.com/facebookresearch/audiobox-aesthetics).
- Licencia: "la mayor parte" bajo CC-BY 4.0; partes derivadas de microsoft/unilm bajo su propia licencia — [README](https://github.com/facebookresearch/audiobox-aesthetics); un mirror GGUF resume "pesos CC-BY 4.0, uso comercial permitido con atribución" — [vokra/audiobox-aesthetics](https://huggingface.co/vokra/audiobox-aesthetics/blob/39ed36136989ec253f33418094535b5e943438c7/README.md).
- Datos de evaluación anotados incluyen LibriTTS, Common Voice 13, EARS, MUSDB18, MusicCaps, AudioSet, PAM (10 anotadores por muestra) — [README](https://github.com/facebookresearch/audiobox-aesthetics).
- En TTSDS2: AE-CE 0,60 / AE-CU 0,49 / AE-PQ 0,49 en MOS Clean, pero caen a ~0 o negativo en dominio Kids — [TTSDS2](https://proceedings.iclr.cc/paper_files/paper/2026/file/31888563b194f9bb33ce1aebc7e1551c-Paper-Conference.pdf).

**Distill-MOS (Microsoft)**
- Modelo compacto de calidad de voz destilado de un modelo SSL; `pip install distillmos` — [GitHub microsoft/Distill-MOS](https://github.com/microsoft/Distill-MOS); [Microsoft Research](https://www.microsoft.com/en-us/research/publication/distill-mos-a-compact-speech-quality-assessment-model/).
- `setup.py` declara `license="MIT"` e incluye los pesos en el paquete — [setup.py](https://github.com/microsoft/Distill-MOS/blob/main/setup.py); sin embargo GitHub clasifica la licencia del repo como "Other/NOASSERTION" — [repo metadata](https://github.com/microsoft/Distill-MOS). **Conflicto: revisar el fichero LICENSE antes de uso comercial.**
- No confundir con DistilMOS (BaleYang, 2026, auto-destilación por capas para TTS/VC) — [arXiv 2601.13700](https://arxiv.org/html/2601.13700v1); [GitHub](https://github.com/BaleYang/DistilMOS).

**VERSA (WAVLab, CMU)**
- Toolkit unificado de evaluación de voz, audio y música: el paper habla de 65 métricas con 729 variantes; el README actual dice "más de 90"; incluye métricas de señal, perceptuales aprendidas y de modelos audio-lenguaje — [ACL Anthology NAACL 2025 demo](https://aclanthology.org/2025.naacl-demo.19/); [README](https://github.com/wavlab-speech/versa/blob/main/README.md).
- Licencia: el README indica MIT pero la barra lateral de GitHub muestra Apache-2.0 (ambas permisivas, compatibles con uso comercial; **pero cada métrica que envuelve conserva la licencia de su modelo**, p. ej. NISQA sigue siendo NC) — [GitHub versa](https://github.com/wavlab-speech/versa).

**Saturación en TTS modernos / VoiceMOS**
- VoiceMOS Challenge 2024: los mejores sistemas alcanzaron correlaciones muy altas en conjunto (0,939 y 0,979 en dos tracks), pero los hablantes y sistemas no vistos son más difíciles; en el subconjunto "zoomed-in" del 12 % mejor, la mayoría de sistemas (incluido el baseline) no lograban ordenar los sistemas, salvo T03 y T06 — [VMC 2024 arXiv 2409.07001](https://arxiv.org/html/2409.07001v1).
- "MOS es cada vez menos útil a medida que la voz real y la sintética se acercan en calidad" — [TTSDS](https://arxiv.org/html/2407.12707v3). Los predictores MOS aprendidos "muestran fuertes caídas de correlación fuera de dominio" — [resumen TTSDS2 en emergentmind](https://www.emergentmind.com/topics/text-to-speech-distribution-score-2-ttsds2-c95f1406-cbc2-4610-ac2d-f36b2ff50aa8).
- TTSDS (v1) obtuvo mejor correlación combinando factores (General, Environment, Intelligibility, Prosody, Speaker) que los predictores MOS; los factores Prosodia y Hablante correlacionan bien con Elo de TTS Arena — [TTSDS](https://arxiv.org/html/2407.12707v3). TTSDS2 obtiene ~0,49–0,70 en todos los dominios — [TTSDS2](https://proceedings.iclr.cc/paper_files/paper/2026/file/31888563b194f9bb33ce1aebc7e1551c-Paper-Conference.pdf).

### Inferences
- Recomendación práctica: usar como "semáforo" barato UTMOS22 (SpeechMOS, ligero) + DNSMOS (SIG/BAK/OVRL) + Audiobox Aesthetics (PQ/CE); UTMOSv2 si se tolera la descarga de ~4 GB. Squim-objective es útil y ya está instalado; Squim-subjective y NISQA solo para pruebas internas no comerciales (si el canal es monetizado, mejor evitarlos).
- Ninguno está entrenado en español de España; los modelos basados en SSL multilingüe (UTMOS, UTMOSv2, Distill-MOS) probablemente generalizan algo mejor que NISQA, pero no hay evidencia publicada específica para es-ES encontrada. Usar las puntuaciones de forma **relativa** (toma A vs. toma B de la misma voz y texto), no absoluta.
- Lo que no capturan: adecuación de la entonación al sentido (pregunta vs. afirmación), énfasis en la palabra correcta, acento castellano vs. latino, "energía" apropiada para un quiz, errores de pronunciación de nombres propios. Un 4,3 en UTMOS no garantiza que la voz "enganche".
- Para TTS comerciales de alta calidad lo esperable es que todos den valores altos y casi iguales (saturación); diferencias <0,1–0,2 probablemente no son significativas.

### Gaps
- Velocidad real en CPU (segundos por clip de 60 s) de cada predictor: no encontré cifras publicadas; conviene medirlo en el contenedor.
- Licencia exacta de SpeechMOS (tarepan) y de los pesos UTMOS22 que descarga: no verificada.
- No encontré estudios de correlación de estos predictores con oyentes hispanohablantes.
- Fichero LICENSE de Distill-MOS no leído (conflicto MIT vs "Other").

## 2. Métricas de inteligibilidad y pronunciación (WER/CER, fonemas, alineamiento forzado)

### Takeaway
WER/CER con Whisper detecta palabras ininteligibles pero correlaciona débilmente con la preferencia humana; para localizar palabras mal pronunciadas en español conviene añadir alineamiento forzado (MFA con modelo español CC-BY 4.0, o alineamiento CTC con wav2vec2/MMS en torchaudio) y un reconocedor de fonemas (wav2vec2-xlsr-53-espeak-cv-ft, Apache-2.0) para comparar fonemas esperados vs. reconocidos.

### Cited Findings
- En TTSDS2 el WER correlaciona negativamente pero débilmente con MOS (−0,19 Clean, −0,45 Kids); "no es suficiente para predecir de forma consistente las valoraciones subjetivas" — [TTSDS2](https://arxiv.org/html/2506.19441v1).
- Whisper tiene sesgos de acento en español: por ejemplo, en un estudio con Alexa y Whisper, el acento del sur de España obtiene tasas de error superiores a las de Spain Central/Northern en varias condiciones — [MDPI Applied Sciences 2024](https://www.mdpi.com/2076-3417/14/11/4734).
- `facebook/wav2vec2-xlsr-53-espeak-cv-ft`: reconocimiento multilingüe de fonemas (salida IPA estilo eSpeak), licencia Apache-2.0; existe versión ONNX — [HF model card](https://huggingface.co/facebook/wav2vec2-xlsr-53-espeak-cv-ft); [ONNX](https://huggingface.co/qnighy/wav2vec2-xlsr-53-espeak-cv-ft-ONNX).
- Montreal Forced Aligner: modelo acústico español MFA v2.0.0, GMM-HMM, MFCC+pitch, licencia CC BY 4.0, entrenado con Common Voice es v8 (671 h), MLS español (938 h), M-AILABS y Google i18n de Chile/Colombia/Perú/Puerto Rico/Venezuela; "Dialect: N/A" — [mfa-models docs](https://mfa-models.readthedocs.io/en/latest/acoustic/Spanish/Spanish%20MFA%20acoustic%20model%20v2_0_0.html). También en HF — [MontrealCorpusTools/spanish_mfa](https://huggingface.co/MontrealCorpusTools/spanish_mfa).
- torchaudio ofrece una API de alineamiento forzado con un modelo Wav2Vec2 multilingüe preentrenado — [tutorial torchaudio 2.9](https://docs.pytorch.org/audio/2.9.0/tutorials/forced_alignment_for_multilingual_data_tutorial.html).
- Trabajo reciente propone evaluar prosodia e inteligibilidad mediante predicción condicional de tokens discretos, como alternativa a WER — [arXiv 2509.20485](https://arxiv.org/html/2509.20485v2).

### Inferences
- Flujo propuesto: (1) Whisper/faster-whisper con `word_timestamps=True` → WER/CER contra el guion normalizado (minúsculas, sin puntuación, números a palabras); (2) para cada palabra con discrepancia, recortar ese tramo y pasarlo por el reconocedor de fonemas; comparar con la transcripción fonética esperada (eSpeak-ng `es` genera IPA castellano con distinción /θ/ vs /s/); (3) alineamiento forzado (MFA o CTC) para obtener tiempos por fonema/palabra y marcar en el gráfico.
- La distinción /θ/–/s/ (ceceo/seseo) en el reconocedor de fonemas podría usarse como indicador indirecto de acento castellano (palabras como "cinco", "hacer"), aunque no está validado.
- WER = 0 no implica buena pronunciación: Whisper corrige con su modelo de lenguaje y "entiende" pronunciaciones raras.
- Los modelos de MFA son GMM-HMM, rápidos en CPU; MFA se instala habitualmente vía conda (no verificado aquí).

### Gaps
- No encontré herramientas listas y validadas de "pronunciation scoring" (GOP) para español con licencia comercial.
- No verifiqué la licencia del software MFA en sí (solo la del modelo español) ni el método de instalación actual.
- Licencia de Whisper (MIT según conocimiento previo) no verificada en esta sesión.

## 3. Análisis de prosodia y expresividad (F0, rango, velocidad, pausas, energía, monotonía)

### Takeaway
Las medidas de prosodia se extraen fácilmente con librosa (pyin), Praat/parselmouth u openSMILE, pero ojo a licencias: **parselmouth es GPLv3** (válido para uso interno como herramienta; problemático solo si se distribuye software que lo incluya) y **openSMILE es "solo investigación/uso personal"; uso en producto comercial requiere licencia de audEERING**. No existe una métrica estándar y validada de "monotonía" para TTS; la literatura usa sobre todo F0-RMSE contra una referencia, y desviación típica de F0 en semitonos y velocidad (sílabas/s) como descriptores.

### Cited Findings
- `praat-parselmouth` 0.4.7: License GPLv3 (clasificador "GPLv3 or later"), solo depende de numpy (metadatos del wheel descargado de PyPI en el contenedor; proyecto: [PyPI praat-parselmouth](https://pypi.org/project/praat-parselmouth/)).
- openSMILE: gratuito para investigación y uso personal bajo licencia source-available; para uso comercial hay que comprar licencia a audEERING — [Wikipedia openSMILE](https://en.wikipedia.org/wiki/OpenSMILE); "si un producto resulta de la investigación, exigimos comprar una licencia de desarrollo comercial" — [About openSMILE](https://audeering.github.io/opensmile/about.html); [LICENSE](https://github.com/audeering/opensmile/blob/master/LICENSE); la versión 3.0 mantiene la misma licencia — [audEERING](https://www.audeering.com/introducing-opensmile-3-0/).
- El wheel de Python `opensmile` 2.6.0 muestra un clasificador "MIT License" pero el campo License dice "openSMILE" (metadatos del wheel en PyPI, [PyPI opensmile](https://pypi.org/project/opensmile/)) → el wrapper puede ser MIT pero el binario incluido está bajo la licencia openSMILE; tratarlo como no comercial.
- Revisión sistemática de evaluación de prosodia en síntesis: F0-RMSE es la métrica objetiva más usada (40 estudios); también GPE, FFE, MCD, DTW; los estudios de "expresividad" usan métricas basadas en F0 por su reproducibilidad — [JBCS, revisión sistemática](https://journals-sol.sbc.org.br/index.php/jbcs/article/download/5468/3317).
- Tahon et al. (2017) describe corpus expresivos con media y desviación típica de F0 en semitonos y velocidad en sílabas por segundo — [HAL univ-lemans](https://univ-lemans.hal.science/hal-01623916/document).
- Las mediciones automáticas de F0 contienen errores de seguimiento (saltos de octava, etc.) difíciles de corregir — [PMC 2025](https://pmc.ncbi.nlm.nih.gov/articles/PMC12337113/).
- "F0-corr" contra referencia funciona algo mejor pero de forma inconsistente entre datasets al correlacionarse con MOS y Elo de TTS Arena — [arXiv 2509.20485](https://arxiv.org/html/2509.20485v2).
- Existe un marco reciente, lingüísticamente motivado y semiautomático, para evaluar prosodia de TTS de forma interpretable — [arXiv 2511.02104](https://arxiv.org/html/2511.02104v1).
- El factor "Prosodia" de TTSDS (distribuciones de pitch, duración/ritmo comparadas con voz real) correlaciona bien con Elo de TTS Arena — [TTSDS](https://arxiv.org/html/2407.12707v3).

### Inferences
- Métricas propuestas (todas con librosa/numpy, licencia permisiva): F0 con `librosa.pyin` (fmin≈65, fmax≈400 Hz) → convertir a semitonos relativos a la mediana del hablante; desviación típica de F0 (st), rango p5–p95 (st), pendiente final de cada frase (subida en preguntas "¿…?" esperada en español en preguntas absolutas); velocidad = sílabas / tiempo de habla (sílabas contadas del guion o de la alineación); pausas = tramos con RMS < umbral y duración >150 ms, contrastadas con la puntuación del guion; contorno de energía (RMS en dB) y su variabilidad.
- "Monotonía" operativa (no validada): SD de F0 < ~2 st por frase y rango p5–p95 < ~4–5 st sugieren entonación plana; comparar siempre contra una referencia humana de locución de quiz en es-ES y entre tomas, no usar umbrales absolutos.
- Para un quiz de 60 s rápido y enérgico, la velocidad típica de locución española suele rondar 5–7 sílabas/s (cifra de conocimiento general, no verificada en esta sesión).
- Lo que no capturan: si el énfasis cae en la palabra correcta, si la intención (sorpresa, suspense antes de la respuesta) se transmite, ni la calidad tímbrica. F0 con errores de octava puede inflar la "expresividad"; conviene ver el gráfico.

### Gaps
- No encontré una métrica publicada y validada específicamente de "monotonía" o "expresividad" sin referencia para TTS.
- Licencia de librosa (ISC según conocimiento previo) no verificada en esta sesión.
- No hay normas publicadas encontradas de velocidad/rango tonal para locución de vídeos cortos en es-ES.

## 4. Representaciones visuales interpretables por un modelo de visión

### Takeaway
Los espectrogramas son el formato con más respaldo indirecto: UTMOSv2 —el mejor predictor de calidad de TTS de alta gama en VMC 2024— funciona precisamente tratando espectrogramas como imágenes, lo que confirma que contienen la información visual relevante. No encontré estudios sobre cómo de bien un LLM multimodal lee espectrogramas; las recomendaciones concretas de tipos de gráfico son inferencias.

### Cited Findings
- UTMOSv2 usa "transfer learning desde un clasificador de imágenes profundo" sobre espectrogramas para predecir naturalidad de voz sintética de alta calidad — [arXiv 2409.09305](http://arxiv.org/abs/2409.09305); [README](https://github.com/sarulab-speech/UTMOSv2).
- El tutorial de Squim muestra el patrón estándar de forma de onda + espectrograma (`specgram`) en 2 paneles con matplotlib para comparar voz limpia vs. ruidosa — [tutorial torchaudio Squim](https://docs.pytorch.org/audio/main/tutorials/squim_tutorial.html).

### Inferences
- Panel recomendado por clip (una imagen PNG ancha, p. ej. 2000×1200 px, con eje de tiempo compartido): (a) forma de onda con líneas rojas en ±0 dBFS para ver clipping; (b) mel-espectrograma 0–8 kHz (o lineal 0–11 kHz) en dB con colormap perceptual (magma/viridis) y rango dinámico fijo (p. ej. 80 dB) para que sea comparable entre tomas; (c) contorno de F0 en semitonos con las palabras alineadas (de Whisper word timestamps) escritas debajo y sombreado de pausas; (d) energía RMS en dB.
- Qué buscar visualmente: zumbido metálico/robótico = bandas horizontales periódicas o armónicos demasiado rígidos y regulares; clics = líneas verticales finas de banda ancha; respiraciones = manchas difusas de ruido sin estructura armónica entre frases; clipping = forma de onda aplanada en los topes y energía extendida en altas frecuencias; entonación plana = contorno de F0 casi horizontal; "s" sibilantes excesivas = energía fuerte por encima de 5–6 kHz; cortes bruscos al principio/final = ausencia de fade.
- Hacer zoom (ventanas de 3–5 s) para artefactos finos: un espectrograma de 60 s comprimido en 2000 px pierde clics de milisegundos. Complementar con detectores numéricos: conteo de muestras con |x|≥0,999, detección de discontinuidades (diferencia entre muestras), planitud espectral.
- Comparar lado a lado dos tomas con el mismo rango de color ayuda más que mirar una sola.

### Gaps
- No encontré evaluaciones publicadas de la capacidad de modelos de visión/LLM multimodales para diagnosticar artefactos de audio a partir de espectrogramas.
- No encontré fuentes que validen cuál de los tipos de gráfico (mel vs. lineal vs. CQT) funciona mejor para un modelo de visión.

## 5. Consistencia de hablante y comprobación de acento (castellano vs. latinoamericano)

### Takeaway
Para consistencia de voz entre líneas hay embeddings de hablante gratuitos y comerciales (SpeechBrain ECAPA-TDNN, Apache-2.0); la similitud coseno entre tomas detecta cambios de voz. Para acento existe un clasificador de acento español de 6 clases que incluye "Spain" (CommonAccent, MIT), pero su precisión es modesta (68,5 % en test) y no está validado con voces sintéticas.

### Cited Findings
- `speechbrain/spkrec-ecapa-voxceleb`: embeddings ECAPA-TDNN entrenados en VoxCeleb, licencia Apache-2.0, ~83 MB, métrica EER — [HF](https://huggingface.co/speechbrain/spkrec-ecapa-voxceleb).
- `microsoft/wavlm-base-plus-sv` (WavLMForXVector, ~400 MB, cargable con transformers `AutoModelForAudioXVector`): la ficha de HF no declara licencia — [HF](https://huggingface.co/microsoft/wavlm-base-plus-sv).
- TTSDS usa un factor "Speaker" y la similitud de hablante (SMOS) como dimensión separada de la calidad; los predictores MOS correlacionan muy mal con SMOS (UTMOSv2 0,09 en Clean) — [TTSDS2](https://arxiv.org/html/2506.19441v1).
- CommonAccent español: 6 acentos (México, Chile, Caribe, Rioplatense, Andino, España), entrenado en Common Voice, accuracy 64,2 % dev / 68,5 % test — [arXiv 2305.18283](https://arxiv.org/html/2305.18283v1). Modelo `Jzuluaga/accent-id-commonaccent_xlsr-es-spanish` (SpeechBrain + XLSR wav2vec2, ~1,26 GB), licencia MIT, uso con `foreign_class(...).classify_file(wav)` — [HF](https://huggingface.co/Jzuluaga/accent-id-commonaccent_xlsr-es-spanish).

### Inferences
- Consistencia: calcular embedding ECAPA de cada línea y la similitud coseno con una "toma de referencia" aprobada; valores sensiblemente más bajos que la media del resto indican deriva de timbre (habitual en TTS con clonación o con ciertas etiquetas emocionales). El umbral se debe calibrar con las propias tomas (no hay un valor universal para TTS).
- Acento: usar el clasificador CommonAccent solo como indicio (p. ej. probabilidad de "Spain" media sobre todas las frases) y combinar con la pista fonética /θ/ (sección 2). Con 68,5 % de precisión y entrenamiento en voz humana de Common Voice, no debe usarse como veredicto.
- Lo que no capturan: si el acento "suena natural" para un espectador español, modismos o elecciones léxicas (vosotros/ustedes), ni la sensación subjetiva de "voz de IA".

### Gaps
- Licencia de WavLM-base-plus-sv no confirmada (la ficha no la declara).
- No encontré otros modelos abiertos de identificación de dialecto español (p. ej. España vs. Latinoamérica binario) con licencia comercial clara, ni evaluaciones de CommonAccent sobre voz sintética.
- No encontré umbrales publicados de similitud coseno para "misma voz" en TTS.
