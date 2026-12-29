# Bucle "generar → evaluar → corregir" para locuciones TTS y voces gratuitas en español de España (estado a finales de 2026)

Contexto: un creador en solitario hace quizzes verticales de 60 s en es-ES con Remotion. Una IA que no puede oír genera, evalúa y edita la locución. El creador rechazó Piper (davefx, sharvard), Kokoro em_alex y Qwen3-TTS VoiceDesign por sonar artificiales. Aceptó ElevenLabs "Antonio" (vía vidIQ, de pago). Entorno: contenedor Linux con 4 núcleos, 15 GB de RAM y sin GPU. Investigado el 29-12-2026.

## 1. Best-of-N y selección automática: ¿mejora de verdad la calidad percibida?

### Takeaway
Generar varias tomas por frase y quedarse con una mediante una puntuación automática **sí mejora la fiabilidad del contenido**. Reduce omisiones, repeticiones y alucinaciones, sobre todo con un verificador ASR (WER/CER con Whisper). En cambio, **no hay pruebas sólidas de que mejore la naturalidad percibida entre tomas que ya son limpias**. Los predictores de MOS (UTMOS, DNSMOS, etc.) solo coinciden con los oyentes cuando una de las tomas tiene defectos audibles. El enfoque defendible es este: primero filtros duros (WER/CER, duración, silencios, clipping) para descartar tomas rotas, y después un compuesto de varias métricas, no una sola, para ordenar las que sobreviven. Optimizar contra una sola métrica de MOS provoca "reward hacking".

### Cited Findings
- Best-of-N con un verificador ASR "mejora la consistencia del contenido" en TTS zero-shot. Pero cuál verificador parece mejor depende de la familia de ASR que se use para evaluar (Whisper, wav2vec 2.0 o HuBERT): si verificador y evaluador son de la misma familia, la mejora aparente se infla. Un ensemble de rangos entre familias distintas (rank averaging o max-rank conjuntivo) logra un 12 % de reducción relativa del WER sobre F5-TTS con N=10, sin empeorar las métricas automáticas de similitud ni de calidad. — [Yu et al., arXiv 2607.08256, ICML 2026 workshop](https://arxiv.org/abs/2607.08256)
- Implicación práctica de ese mismo trabajo: si se selecciona con Whisper, conviene evaluar con otro ASR (p. ej. wav2vec2/HuBERT) o combinar rangos de varios. Así se evita que la toma elegida solo "le guste a Whisper". — [arXiv 2607.08256](https://arxiv.org/abs/2607.08256)
- Los predictores sin referencia (UTMOS, DNSMOS, SCOREQ) se probaron en seis corpus puntuados por humanos. Cuando un clip tiene defectos audibles, aciertan con la preferencia de los oyentes. Cuando los dos clips están limpios, ninguno identifica con fiabilidad el preferido, y varios rinden peor que elegir simplemente el clip más largo. El mejor evaluador fue un compuesto calibrado de señales complementarias (incluidos rasgos prosódicos y de procesado de señal), aunque en el audio más limpio solo recupera parte de la distancia al techo humano. — [Asonitis et al., arXiv 2609.13150](https://arxiv.org/abs/2609.13150)
- En ese mismo trabajo, optimizar una única puntuación genera reward hacking: la métrica sube mientras jueces independientes y un test humano empeoran. Un compuesto con pesos iguales resiste mejor. — [arXiv 2609.13150](https://arxiv.org/abs/2609.13150)
- Correlaciones aproximadas en uno de los corpus (tabla de la versión HTML): UTMOS ≈0,89 y UTMOSv2 ≈0,90, frente a DNSMOS ≈0,68 en el corpus más fácil. En corpus de TTS moderno y limpio todas caen a ≈0,50–0,69. — [arXiv 2609.13150 (HTML)](https://arxiv.org/html/2609.13150v1)
- "MOSmaxxing": perturbaciones casi inaudibles (SNR local ≥40 dB) pueden subir el MOS predicho por nueve predictores distintos. Atacar un predictor basado en SSL "sobreoptimiza" también otros predictores construidos sobre el mismo checkpoint SSL. Afinar un modelo para maximizar uno o cinco predictores subió todas las puntuaciones sin mejoras perceptivas significativas en tests humanos. — [arXiv 2612.16096](https://arxiv.org/abs/2612.16096)
- UTMOS se ha atacado con éxito (SLT 2026), lo que refuerza que no debe usarse como juez único. — [arXiv 2606.31105](https://arxiv.org/abs/2606.31105)
- Existe un predictor nuevo, UTMOST, que da MOS de calidad, MOS de similitud emocional, valencia, activación, dominancia y categoría de emoción. Puede servir para comprobar si una toma "suena entusiasta". — [arXiv 2612.00824](https://arxiv.org/abs/2612.00824)
- Herramientas reales de audiolibros ya hacen este bucle. `tts-audiobook-tool` ofrece "detección de errores mediante verificación speech-to-text, con lógica de reintento que conserva la toma más precisa". Además recorta silencios, reduce pausas excesivas, modula las pausas en los límites de segmento según el sentido, nivela la sonoridad por segmento (objetivo estilo ACX o más alto) y admite Chatterbox Multilingual V3, Fish S2-Pro, IndexTTS2, VibeVoice, Qwen3-TTS, Higgs Audio V3, etc. — [GitHub zeropointnine/tts-audiobook-tool](https://github.com/zeropointnine/tts-audiobook-tool)
- Los propios fabricantes miden la estabilidad así. Resemble generó 100 muestras por idioma, las transcribió con `whisper-large-v3` en el idioma objetivo y calculó el CER. Prefieren CER a WER porque detecta mejor las pequeñas malas pronunciaciones y las repeticiones parciales. Advierten de que el CER "no mide prosodia, similitud de hablante ni expresividad". — [Resemble AI, blog Chatterbox Multilingual v3](https://www.resemble.ai/resources/chatterbox-multilingual-v3-tts-with-embedded-watermarking-for-25-languages)
- Investigación relacionada: elegir bien el audio de referencia (prompt) en TTS zero-shot cambia mucho el resultado, y se puede aprender a seleccionarlo a partir de los resultados de síntesis. — [arXiv 2610.40372](https://arxiv.org/abs/2610.40372)

### Inferences
- Pipeline recomendado para una IA que no oye:
  1. Generar N=4–8 tomas por frase (con semillas o temperatura distintas).
  2. Filtro duro: CER de Whisper (es) por debajo de un umbral, más un segundo ASR de otra familia para no sesgar.
  3. Filtros de señal: duración dentro de ±15 % de lo esperado según los caracteres, ninguna pausa interna superior a ~600 ms, sin clipping y sin silencio inicial o final excesivo.
  4. Ordenar por un compuesto de rangos: UTMOS/UTMOSv2 + DNSMOS + varianza de F0 dentro de un rango razonable (ni monótona ni errática) + velocidad de habla en sílabas/s en el rango objetivo.
  5. Desempatar por rango medio, nunca por una sola métrica.
- Lo que este bucle puede prometer: menos errores y menos tomas rotas. Lo que no puede prometer: que la voz suene "más humana" que el techo del modelo. El factor dominante es elegir el modelo y la voz de referencia, y eso exige que **el creador escuche** al menos una muestra de cada candidato.
- Es mejor que el creador valide una vez un "panel" de 3–5 voces y que la IA aplique después el bucle automático con la voz aprobada.

### Gaps
- No encontré estudios que midan específicamente si best-of-N con MOS predicho mejora el MOS **humano** en español, ni en clips cortos de redes sociales.
- No hay datos de qué umbral de CER corresponde a "inaudible" en es-ES.

## 2. Postprocesado: qué mejora la naturalidad percibida con evidencia y qué es folclore

### Takeaway
La evidencia académica sobre postprocesado de TTS es escasa. Lo mejor respaldado: (a) **respiraciones** en lugar de silencios mudos, que según la literatura aumentan la naturalidad percibida; (b) **control de pausas y velocidad**, porque la tasa de habla afecta a la comprensión y a la reacción del oyente; (c) **nivelación de sonoridad y recorte de silencios**, práctica estándar en herramientas de audiolibros. EQ, de-esser, compresión y reverb de sala son práctica de ingeniería de audio sin estudios específicos de TTS que demuestren mejoras de naturalidad; lo mismo vale para el cambio de tono. Hay que tratarlos como "pulido técnico", no como algo que haga humana una voz robótica.

### Cited Findings
- "La respiración no solo aumenta la naturalidad percibida del habla sintética frente a usar pausas en silencio, sino que también divide el mensaje en fragmentos más pequeños." — [Székely et al., ICASSP 2020 (KTH)](https://www.speech.kth.se/connected/papers/2020_ICASSP_Breathing%20and%20speech%20planning%20in%20spontaneous%20speech%20synthesisbreathing.pdf)
- Una estrategia habitual para respiraciones naturales en TTS es detectarlas en los datos de entrenamiento e insertarlas. Existe un detector de respiraciones por tramas para generar marcas de respiración. — [Yang et al., Interspeech 2024 / arXiv 2402.00288](https://arxiv.org/abs/2402.00288)
- La velocidad de habla y las pausas rellenas influyen en cómo reaccionan los oyentes al habla sintética. Velocidades más lentas producen tiempos de reacción más lentos tanto en habla sintética como natural. — [Dall et al., Interspeech 2014](https://www.isca-archive.org/interspeech_2014/dall14b_interspeech.html); [resumen en Semantic Scholar](https://www.semanticscholar.org/paper/The-effect-of-filled-pauses-and-speaking-rate-on-in-Dall-Wester/6bd3f52b28c61a7862afaf0e5bb28fb2832c6770)
- La velocidad de habla afecta al reconocimiento del habla sintética frente a la natural (estudio con oyentes normoyentes y con implante coclear). — [Ji et al., 2013, PMC](https://pmc.ncbi.nlm.nih.gov/articles/PMC3610785/)
- En producción (audiolibros): recorte de silencios, reducción de pausas excesivas, modulación de pausas en límites de segmento "para mejorar la prosodia" y nivelación de sonoridad por segmento para que las líneas casen. — [tts-audiobook-tool](https://github.com/zeropointnine/tts-audiobook-tool)
- Chatterbox Turbo/Nano admiten etiquetas paralingüísticas nativas (`[laugh]`, `[chuckle]`, `[cough]`), es decir, risas o reacciones generadas por el modelo, no pegadas después. Esas variantes son solo en inglés. En la versión multilingüe, los controles documentados son `exaggeration` (por defecto 0,5) y `cfg_weight` (por defecto 0,5). — [GitHub resemble-ai/chatterbox](https://github.com/resemble-ai/chatterbox)
- IndexTTS2/2.5 permite controlar la emoción con audio de referencia emocional, un vector de 8 emociones, `emo_alpha` o una descripción en texto, y también la duración. — [GitHub index-tts](https://github.com/index-tts/index-tts)

### Inferences
- Orden práctico de impacto para quizzes de 60 s:
  1. Elegir modelo y voz de referencia.
  2. Best-of-N con filtro de WER/CER.
  3. Ajustar pausas entre frases: pausas cortas y deliberadas antes de revelar la respuesta; recortar silencios muertos.
  4. Nivelar la sonoridad de todas las líneas para que no "salten".
  5. Pulido ligero: filtro paso alto ~80 Hz, de-esser suave, compresión 2:1–3:1.
- Lo que pertenece al folclore o es arriesgado: añadir reverb a una voz seca puede sonar "a cuarto" o enmascarar artefactos. Subir el tono o acelerar con time-stretch introduce artefactos de fase, así que, si hay que cambiar la velocidad, es mejor que lo haga el modelo (si ofrece control de velocidad o duración, como IndexTTS2) antes que un postproceso.
- Las respiraciones pegadas desde una librería pueden sonar artificiales si no casan con el timbre. Es mejor un modelo que las genere o una muestra de respiración del mismo hablante de referencia.

### Gaps
- No encontré estudios revisados por pares que midan el efecto de EQ, de-esser, compresión o reverb sobre el MOS de naturalidad de TTS.
- No obtuve una fuente primaria sobre el objetivo de sonoridad de YouTube/TikTok (suele citarse −14 LUFS), así que queda sin verificar.
- No hay evidencia específica de la velocidad óptima (sílabas/s) para quizzes en español.

## 3. TTS abiertos/gratuitos con buen español de España y licencia comercial

### Takeaway
**Mejor candidato libre, comercial y viable en CPU: Chatterbox Multilingual V3, pack "es-es" (MIT)**. Es un fine-tune dedicado al español de España, con CER 0,55–0,62 % (medido por el fabricante). Importante: desde agosto de 2026 el repo está **retirado y sin mantenimiento** (sigue bajo MIT) y sus salidas llevan una **marca de agua PerTh** imperceptible. Segunda opción para CPU: **NeuTTS Mini 1** (80 MB, sin PyTorch, español con 22 voces de stock o clonadas; licencia NeuTTS Open License 1.1, gratis para uso comercial **solo si los ingresos anuales son < 1 M USD**). **Fish S2 (OpenAudio), Higgs Audio v3, F5-Spanish, IndexTTS2 y XTTS-v2 NO permiten uso comercial gratis.** Qwen3-TTS es Apache 2.0, pero el creador ya rechazó su VoiceDesign.

### Tabla por candidato

| Modelo | Acento España | CPU (4 núcleos, sin GPU) | Licencia | Expresividad | Rankings |
|---|---|---|---|---|---|
| Chatterbox Multilingual V3 es-es | Sí, pack dedicado es-ES | 0,5B, posible pero lento (sin cifra oficial de CPU para el multilingüe) | MIT ✅ (repo retirado ago-2026; marca de agua PerTh) | exaggeration, cfg_weight; clonación zero-shot | CER es-es 0,55–0,62 % (fabricante) |
| NeuTTS Mini 1 | Español (variante no especificada) | Sí, diseñado para CPU, sin PyTorch, AVX2 | NeuTTS Open License 1.1 ⚠️ (comercial gratis por debajo de 1 M USD/año) | 22 voces + clonación | #1 en el Open TTS Leaderboard (22-12-2026) en sus 9 idiomas por tasa de error |
| Qwen3-TTS (0.6B/1.7B) | Español (no específico de España) | Pesado en CPU | Apache 2.0 ✅ | VoiceDesign/CustomVoice | Ya rechazado por el creador |
| Fun-CosyVoice 3 0.5B | Español entre 9 idiomas | 0,5B, posible y lento | Apache 2.0 declarada (uso comercial "no verificado" según un tercero) | Clonación 3–30 s | — |
| MeloTTS-Spanish | Español | Sí, rápido en CPU | MIT ✅ | Baja | Calidad ★★★ (fuente de terceros) |
| Kokoro-82M (ef_dora, em_alex, em_santa) | Mezcla, sin acento España garantizado | Sí | Apache ✅ | Baja | Rechazado (em_alex) |
| Fish Speech S2-Pro / OpenAudio S2 | Multilingüe | Pesado | Fish Audio Research License ❌ (comercial requiere licencia aparte) | Muy alta | TTS Arena V2 #8 (1562 Elo, versión API) |
| F5-Spanish (jpgallegoar) | Varios dialectos españoles | Lento en CPU | CC-BY-NC-4.0 ❌ (datos Emilia) | Clonación | — |
| XTTS-v2 (Coqui) | Español con clonación | Lento | No comercial ❌ (CPML) | Clonación | — |
| IndexTTS2 / 2.5 | Español soportado en 2.5 | Pesado | bilibili Model Use License ❌/⚠️ (comercial: contactar a bilibili) | Muy alta (vectores de emoción, duración) | — |
| Higgs Audio v3 | Multilingüe | Pesado (4B) | Licencia de investigación y no comercial ❌ | Alta | — |
| VibeVoice (Microsoft) | Principalmente inglés/chino | — | MIT, pero código TTS retirado (sept-2025) ⚠️ | — | — |
| Kyutai TTS 1.6B | Oficialmente inglés y francés | — | CC-BY 4.0 | — | — |
| Orpheus multilingüe | Fine-tunes comunitarios (p. ej. rioplatense, no España) | 3B, pesado | Apache (según la comunidad); base Llama 3.2 | Etiquetas emocionales | — |
| Dia 1.6B | Sin español oficial | — | — | — | — |
| Spark-TTS | No verificado | — | No verificado | — | — |

### Cited Findings
- Chatterbox ofrece un "Single Language Pack" para español de España: `ResembleAI/Chatterbox-Multilingual-es-es`, con locale `es-ES`, optimizado "para el español hablado en España", con TTS expresivo y clonación de voz. El checkpoint T3 pesa ~2,1 GB en float32. — [HF model card es-es](https://huggingface.co/ResembleAI/Chatterbox-Multilingual-es-es); demo: [HF Space](https://huggingface.co/spaces/ResembleAI/Chatterbox-Multilingual-TTS-es-es)
- Chatterbox Multilingual v3 (10-jun-2026) mantiene el backbone Llama de 0,5B bajo MIT. Los packs de dialecto bajan el CER del español de 2,89 % (modelo base) a 0,28–0,55 %. La tabla de la misma página da 0,62 % para es-es. — [Blog Resemble AI](https://www.resemble.ai/resources/chatterbox-multilingual-v3-tts-with-embedded-watermarking-for-25-languages)
- Todas las salidas autoalojadas de v3 llevan la marca de agua neuronal PerTh por defecto, diseñada para sobrevivir a MP3, edición y remuestreo. El detector es público con licencia permisiva. — [Blog Resemble AI](https://www.resemble.ai/resources/chatterbox-multilingual-v3-tts-with-embedded-watermarking-for-25-languages)
- "Desde agosto de 2026, Chatterbox es investigación retirada y ya no se mantiene… El código queda público como archivo bajo licencia MIT, sin soporte ni actualizaciones." Resemble ahora se dedica a detectar deepfakes. — [GitHub resemble-ai/chatterbox](https://github.com/resemble-ai/chatterbox)
- Chatterbox-Nano (110M) corre 3x más rápido que tiempo real en 8 núcleos de CPU, pero es **solo inglés**. Turbo (350M) también es solo inglés. Ajustes recomendados para el multilingüe: `exaggeration=0.5`, `cfg_weight=0.5`. Si la referencia es de otro idioma, poner `cfg_weight=0` para evitar heredar su acento. — [GitHub chatterbox](https://github.com/resemble-ai/chatterbox)
- NeuTTS Mini 1: 80 MB, 9 idiomas (incluido español), 22 voces de stock o clonación con pocos segundos de audio. Corre sin PyTorch ni GPU (requiere AVX2). Fue #1 en el Open TTS Leaderboard del 22-12-2026 en tasa de error media (2,36 % con voces de stock, 1,94 % con clonación). Licencia "NeuTTS Open License 1.1"; NeuTTS-Air y NeuTTS-2E son Apache 2.0, pero solo en inglés. — [GitHub neuphonic/neutts](https://github.com/neuphonic/neutts)
- NeuTTS Open License 1.1: "permite el uso de investigación gratis y un uso comercial limitado, exigiendo licencia de pago para despliegues comerciales de gran facturación". El umbral es de 1.000.000 USD de ingresos anuales. — [LICENSE neutts](https://github.com/neuphonic/neutts/blob/main/LICENSE)
- Existe también `neutts-nano-spanish-q4-gguf`, una variante solo en español que corre en tiempo real en CPU. — [HF neuphonic](https://huggingface.co/neuphonic/neutts-nano-spanish-q4-gguf)
- Open TTS Leaderboard (hf-audio): mide error de inteligibilidad en seis conjuntos multilingües con una pestaña de español. Sirve para la estabilidad, no para la naturalidad. — [HF Space open_tts_leaderboard](https://huggingface.co/spaces/hf-audio/open_tts_leaderboard)
- Fish Audio S2: "el uso de investigación y no comercial es gratuito. El uso comercial requiere una licencia aparte de Fish Audio." S2 es de pesos abiertos, no open source según la OSI. — [fish.audio/s2](https://fish.audio/s2/); [LICENSE s2-pro](https://huggingface.co/fishaudio/s2-pro/blob/main/LICENSE.md); [blog de Fish](https://fish.audio/blog/what-we-mean-by-open-source-for-s2/)
- F5-TTS: código MIT, pero los modelos preentrenados son CC-BY-NC por los datos Emilia. El fine-tune F5-Spanish también es CC-BY-NC-4.0 (218+ h de varios dialectos). — [denoiseai/Spanish-F5](https://github.com/denoiseai/Spanish-F5); [PromptLayer F5-Spanish](https://www.promptlayer.com/models/f5-spanish/); [HF jpgallegoar/F5-Spanish](https://huggingface.co/jpgallegoar/F5-Spanish)
- IndexTTS 2.5 añade español, con control fino de emoción. Licencia "bilibili Model Use License Agreement"; para uso comercial hay que contactar con indexspeech@bilibili.com. — [GitHub index-tts](https://github.com/index-tts/index-tts)
- Higgs Audio v3 se publica bajo la "Boson Higgs Audio v3 Research and Non-Commercial License"; el uso en producción o con ingresos requiere una licencia aparte. — [GitHub boson-ai/higgs-audio](https://github.com/boson-ai/higgs-audio); [LICENSE en HF](https://huggingface.co/onnx-community/higgs-audio-v3-tts-4b/blob/main/LICENSE)
- Fun-CosyVoice 3.0 cubre 9 idiomas, incluido español; clona voces a partir de clips de 3–30 s. Licencia declarada apache-2.0, aunque una revisión de terceros marca el uso comercial como "no verificado". — [GitHub QwenAudio/CosyVoice](https://github.com/QwenAudio/CosyVoice); [ai-game.dev](https://ai-game.dev/packages/aigd.tts-cosyvoice3); [voicestudio.sh](https://voicestudio.sh/library/cosyvoice-3)
- Qwen3-TTS cubre 10 idiomas, incluido español; las variantes derivadas declaran Apache-2.0 heredada. Un usuario lo describe como "probablemente demasiado pesado para solo CPU". — [GitHub QwenLM/Qwen3-TTS](https://github.com/QwenLM/Qwen3-TTS); [HF Arm/qwen3-tts-0-6b](https://huggingface.co/Arm/qwen3-tts-0-6b-custom-voice-mix-precision); [Reddit r/TextToSpeech](https://www.reddit.com/r/TextToSpeech/comments/1x9ms9q/best_opensource_tts_for_spanish_on_cpu_only_no/)
- MeloTTS-Spanish es MIT, gratis para uso comercial. — [HF myshell-ai/MeloTTS-Spanish](https://huggingface.co/myshell-ai/MeloTTS-Spanish)
- VibeVoice salió con licencia MIT (ago-2025), pero Microsoft retiró el código TTS del repositorio el 5-sep-2025 por preocupaciones de mal uso; ahora el repo se centra en ASR. — [GitHub microsoft/VibeVoice](https://github.com/microsoft/VibeVoice); [ai.joaoqueiros.com](https://www.ai.joaoqueiros.com/blog/vibevoice-local-tts-microsoft-removed-code-safe-setup)
- Kyutai TTS 1.6B: la model card indica inglés y francés, con pesos CC-BY 4.0. La web de Kyutai dice que "en abril lo hicimos hablar cinco idiomas más", sin que quede claro si incluye español. — [HF kyutai/tts-1.6b-en_fr](https://huggingface.co/kyutai/tts-1.6b-en_fr); [kyutai.org/tts](https://kyutai.org/tts/)
- Dia-1.6B no admite oficialmente el multilingüe; existe un fork comunitario. — [HF discussion](https://huggingface.co/nari-labs/Dia-1.6B/discussions/19); [fork dia-multilingual](https://github.com/anan235/dia-multilingual)
- Orpheus: Apache, con soporte multilingüe publicado por el equipo. El fine-tune en español que encontré es rioplatense (Argentina/Uruguay), no de España. — [Reddit r/LocalLLaMA](https://www.reddit.com/r/LocalLLaMA/comments/1jw91nh/orpheus_tts_released_multilingual_support/); [HF Orpheus-Rioplatense](https://huggingface.co/marianbasti/Llama-3.2-3B-Orpheus-Rioplatense-1795)
- Tabla comparativa de terceros (Medium): XTTS-v2 = no comercial; Fish Audio = no comercial; MeloTTS = MIT con calidad ★★★; Kokoro = Apache con calidad ★★. Es una fuente secundaria. — [Medium](https://medium.com/@vinodpolinati/chatterbox-the-leading-family-of-open-source-ai-voice-models-thats-changing-the-game-150991d5cf8d)
- TTS Arena V2 (dic-2026, votación ciega A/B): lo encabezan modelos cerrados (Aurora 1694, MiniMax Speech 02 HD 1584, Inworld 1.5 MAX 1583, Gradium 1602). El primer modelo de pesos abiertos visible es OpenAudio S2, #8 con 1562, que es no comercial en autoalojado. Es un ranking mayormente en inglés. — [TTS Arena V2 leaderboard](https://tts-agi-tts-arena-v2.hf.space/leaderboard)
- Artificial Analysis mantiene un "Provider Voice Arena" con Elo por modelo y precio. — [Artificial Analysis TTS leaderboard](https://artificialanalysis.ai/text-to-speech/leaderboard/provider-voice)

### Inferences
- Recomendación práctica: probar primero **Chatterbox Multilingual es-es** con una **voz de referencia sintética o con consentimiento**, del estilo "locutor joven, enérgico, castellano", y aplicar best-of-N. En 4 núcleos de CPU será probablemente más lento que tiempo real (0,5B autorregresivo; el fabricante solo da cifras de GPU H100). Para 60 s de audio con N=4 tomas por frase, cabe esperar decenas de minutos, aceptable en un proceso por lotes. Es una estimación, no un dato medido.
- La voz de referencia determina en gran parte el acento y la energía con Chatterbox. Si la referencia es latinoamericana o inglesa, el resultado heredará ese acento (el fabricante recomienda `cfg_weight=0` en ese caso).
- Al estar retirado Chatterbox, conviene fijar las versiones (pip y hash del checkpoint) y no depender de actualizaciones.
- Una IA que no oye no puede saber si al creador le gustará el timbre. Los modelos con salida "rápida" en CPU (NeuTTS, MeloTTS, Kokoro) tienden a sonar menos expresivos, y es justo lo que el creador rechazó.

### Gaps
- No pude extraer las filas de la pestaña de español del Open TTS Leaderboard (la página se carga de forma dinámica).
- No hay cifras oficiales de RTF en CPU para Chatterbox Multilingual (0,5B) ni para Fun-CosyVoice3.
- Licencia y soporte de español de Spark-TTS: no verificados en esta investigación (de memoria podría ser CC BY-NC-SA, sin confirmar).
- La licencia de XTTS-v2 solo se confirmó por fuente secundaria.
- No encontré rankings de naturalidad específicos de es-ES (los arenas son mayoritariamente en inglés).

## 4. Capas gratuitas de servicios comerciales (es-ES)

### Takeaway
**Google Cloud TTS** ofrece la capa gratuita permanente más generosa: 1 M de caracteres al mes en Chirp 3: HD y Neural2, y 4 M en Standard/WaveNet. 60 s de locución son ~900–1.000 caracteres, así que da para cientos de vídeos al mes, y la capa gratuita no lista restricciones de uso comercial. **Azure** da 0,5 M de caracteres neuronales al mes (capa F0, sin caducidad), con voces es-ES como Elvira o Álvaro. **Amazon Polly** ya no tiene la capa gratuita clásica de 12 meses para cuentas nuevas desde julio de 2025 (ahora son créditos de hasta 200 USD). **El plan gratuito de ElevenLabs NO permite uso comercial y exige atribución**, así que no sirve para un canal monetizado.

### Cited Findings
- Google Cloud TTS: Chirp 3: HD da 0–1 M caracteres gratis y luego 30 USD/M; Neural2 da 0–1 M gratis y luego 16 USD/M. — [Google Cloud pricing](https://cloud.google.com/text-to-speech/pricing)
- Las capas gratuitas de Google son mensuales y acumulables: 4 M Standard, 1 M WaveNet, 1 M Neural2, 1 M Chirp 3 HD y 100 K Studio, más 300 USD de crédito inicial. Es una fuente secundaria. — [texttolab](https://texttolab.com/blog/google-cloud-tts-pricing)
- Cartesia (competidor) resume que la capa gratuita de Google se renueva cada mes y "no lista restricción" de uso comercial; Gemini-TTS no tiene capa gratuita. — [Cartesia](https://www.cartesia.ai/learn/free-text-to-speech-api)
- Azure Speech, capa gratuita (F0): Text to Speech Neural, 0,5 millones de caracteres gratis al mes. De pago: Neural/Neural HD Flash a 15 USD/M; Neural HD a 22 USD/M. — [Azure pricing](https://azure.microsoft.com/en-us/pricing/details/speech/)
- Azure tiene voces HD que "detectan emociones en el texto y ajustan el tono en tiempo real". Hay voces es-ES como Elvira ("brillante y clara", orientada a noticias y educación); en total ~79 voces en español entre todas las variantes. — [Microsoft Learn HD voices](https://learn.microsoft.com/en-us/azure/ai-services/speech-service/high-definition-voices); [json2video Elvira](https://json2video.com/ai-voices/azure/voices/es-es-elviraneural/); [json2video Azure Spanish](https://json2video.com/ai-voices/azure/languages/spanish/)
- Amazon Polly: voces neurales es-ES Lucía (F) y Sergio (M). La lista completa es-ES incluye Conchita, Lucía, Alba, Enrique, Sergio y Raúl. — [AWS neural voices](https://docs.aws.amazon.com/polly/latest/dg/neural-voices.html); [AWS available voices](https://docs.aws.amazon.com/polly/latest/dg/available-voices.html)
- Polly ofrecía 1 M de caracteres neuronales al mes durante los primeros 12 meses. — [AWS Polly pricing (snippet)](https://aws.amazon.com/polly/pricing/). Pero desde el 15-jul-2025, AWS da a los clientes nuevos hasta 200 USD en créditos y un plan gratuito de 6 meses en lugar del modelo de 12 meses. — [AWS What's New](https://aws.amazon.com/about-aws/whats-new/2025/07/aws-free-tier-credits-month-free-plan/); [AWS blog](https://aws.amazon.com/blogs/aws/aws-free-tier-update-new-customers-can-get-started-and-explore-aws-with-up-to-200-in-credits/)
- ElevenLabs: "El plan gratuito **no** incluye licencia comercial y no puede usarse para ningún fin comercial. Si publicas contenido generado en el plan gratuito, debes atribuirlo a ElevenLabs incluyendo 'elevenlabs.io' o '11.ai' en el título." El contenido creado fuera de una suscripción de pago, antes o después de ella, no puede usarse comercialmente. Lo generado en una suscripción de pago puede usarse comercialmente de forma indefinida. — [ElevenLabs Help Center](https://elevenlabs.io/docs/help-center/legal/can-i-publish-the-content-i-generate-on-the-platform)
- Plan gratuito de ElevenLabs: 10.000 créditos al mes; Starter a 6 USD/mes con 30.000 créditos. — [ElevenLabs pricing (snippet)](https://elevenlabs.io/pricing)

### Inferences
- Para quizzes de 60 s (~1.000 caracteres cada uno), 1 M de caracteres de Chirp 3 HD da para ~1.000 vídeos al mes gratis en Google, y 0,5 M de Azure para ~500. Ambos permiten best-of-N (p. ej. 4 tomas = 4.000 caracteres por vídeo → ~250 vídeos/mes en Google), aunque las voces neuronales comerciales tienden a ser deterministas: repetir la misma entrada da casi la misma salida, así que la variación tiene que venir de SSML (rate, pitch, breaks) o de cambiar de voz.
- Hace falta cuenta con tarjeta de facturación en Google y Azure. Hay que vigilar no pasar del umbral gratuito.
- Las voces "Antonio" de ElevenLabs vía vidIQ cuestan créditos de vidIQ. Volver al plan gratuito de ElevenLabs directamente no es una alternativa legal para contenido monetizado.

### Gaps
- No verifiqué la lista exacta de voces Chirp 3: HD es-ES de Google ni las voces Dragon HD es-ES de Azure.
- No revisé las cláusulas específicas de los términos de servicio de Google y Azure sobre publicar audio generado en redes; la fuente secundaria dice que no hay restricción listada.
- No confirmé la capa actual de Polly para cuentas creadas antes de julio de 2025.

## 5. Límites éticos y legales (consentimiento y etiquetado en la UE y España)

### Takeaway
Hay que usar solo voces sintéticas "diseñadas" o voces con consentimiento expreso; nunca clonar a una persona real sin permiso. En la UE, el **art. 50 del Reglamento de IA** aplica desde el **2-ago-2026**. Los **proveedores** de sistemas generativos deben marcar las salidas de forma legible por máquina (Chatterbox ya lo hace con PerTh). Los **responsables del despliegue** solo tienen que **divulgar** cuando se trata de un **deepfake**, es decir, contenido que se parece a personas reales y aparenta ser auténtico. Una voz de narrador sintética genérica en un quiz probablemente no es un deepfake, pero **YouTube exige marcar el contenido realista generado con IA**. En España, el anteproyecto de ley de gobernanza de la IA (aprobado por el Consejo de Ministros en marzo de 2025) prevé multas fuertes por no etiquetar; su estado final de tramitación no está verificado.

### Cited Findings
- Art. 50(2): los proveedores de sistemas que generan audio, imagen, vídeo o texto sintético deben marcar las salidas en formato legible por máquina y hacerlas detectables como generadas por IA. Art. 50(4): los responsables del despliegue que creen deepfakes deben divulgarlo. "Deepfake" (art. 3(60)) es contenido de imagen, audio o vídeo generado o manipulado por IA que se parece a personas, objetos, lugares o eventos existentes y que aparentaría falsamente ser auténtico. Para audio se proponen avisos audibles, y el aviso debe darse como muy tarde en la primera exposición (al inicio del clip). — [artificialintelligenceact.eu – Art. 50](https://artificialintelligenceact.eu/transparency-rules-article-50/)
- Las obligaciones aplican desde el 2-ago-2026. El acuerdo provisional "AI Omnibus" de mayo de 2026 da a los sistemas generativos ya en el mercado antes de esa fecha hasta el 2-dic-2026 para cumplir el marcado del art. 50(2). Se está desarrollando un Código de Práctica y una etiqueta "IA" estandarizada de la UE, con taxonomía "totalmente generado por IA" frente a "asistido por IA". — [artificialintelligenceact.eu](https://artificialintelligenceact.eu/transparency-rules-article-50/); [Comisión Europea – Code of Practice](https://digital-strategy.ec.europa.eu/en/policies/code-practice-ai-generated-content)
- Chatterbox v3 incrusta la marca de agua PerTh "pensando en el art. 50 del AI Act, que exige que el audio generado por IA se marque de forma legible por máquina desde agosto de 2026". — [Resemble AI](https://www.resemble.ai/resources/chatterbox-multilingual-v3-tts-with-embedded-watermarking-for-25-languages)
- España: el 11-mar-2025 el Gobierno aprobó el Anteproyecto de Ley para el Buen Uso y la Gobernanza de la IA, con etiquetado obligatorio de contenidos generados o manipulados con IA y multas de hasta 35 M€ o el 7 % de la facturación. La supervisa la AESIA (A Coruña). — [RTVE](https://www.rtve.es/noticias/20250311/gobierno-da-luz-verde-a-ley-obligara-a-identificar-contenidos-generados-con-ia-establecera-sanciones/16485880.shtml); [next-step.es](https://next-step.es/espana-aprueba-la-nueva-ley-de-gobernanza-de-la-ia-multas-millonarias-por-no-etiquetar-contenidos/); [Cuatrecasas](https://www.cuatrecasas.com/es/spain/propiedad-intelectual/art/anteproyecto-ley-buen-uso-gobernanza-ia)
- La obligación de marcar imágenes, audio y vídeo generados con IA viene del art. 50 del Reglamento y aplica desde el 2-ago-2026. — [Factorial](https://factorial.es/blog/ley-gobernanza-ia/)
- YouTube exige a los creadores divulgar el contenido generado o alterado con IA que parezca realista, mediante el ajuste "AI use" en YouTube Studio. Divulgarlo "no limita la audiencia ni la elegibilidad para monetizar". Para audio que no es música, la etiqueta puede aparecer en la descripción expandida. No divulgar de forma reiterada puede acarrear etiquetado manual, retirada de contenido o suspensión del YouTube Partner Program. No hace falta divulgar el uso de IA para productividad, como guiones o subtítulos. — [YouTube Help](https://support.google.com/youtube/answer/14328491?hl=en); [YouTube blog](https://blog.youtube/news-and-events/disclosing-ai-generated-content/)
- Divulgar en YouTube no da permiso para usar la cara o la voz de otra persona. — [detectvideo.ai](https://detectvideo.ai/youtube-altered-synthetic-content/)
- vidIQ y ElevenLabs piden usar solo voces sobre las que se tengan derechos y nunca la voz de una persona real sin su consentimiento. — [ElevenLabs Help Center](https://elevenlabs.io/docs/help-center/legal/can-i-publish-the-content-i-generate-on-the-platform)

### Inferences
- Con TTS autoalojado (Chatterbox), el creador actúa como responsable del despliegue. Si la voz no imita a nadie real, el art. 50(4) probablemente no le obliga, pero conviene:
  - (a) marcar "AI use: Sí" en YouTube si la voz suena realista;
  - (b) una mención breve en la descripción ("Voz generada con IA");
  - (c) no eliminar la marca de agua PerTh;
  - (d) para clonar, usar como referencia solo una voz propia, una voz sintética diseñada o un dataset con licencia y consentimiento (p. ej. CC-BY con permiso de clonación).
- No usar la voz "Antonio" de ElevenLabs como referencia de clonación en un modelo abierto: sería copiar una voz de un tercero sujeta a sus términos.

### Gaps
- No verifiqué si el anteproyecto español se ha aprobado definitivamente en las Cortes a diciembre de 2026, ni su texto final sobre etiquetado de audio.
- La versión final del Código de Práctica de la UE (prevista para jun-2026) y su etiqueta para audio no se revisaron directamente.
