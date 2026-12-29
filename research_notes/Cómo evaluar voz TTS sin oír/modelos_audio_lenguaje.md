# Audio-language models (LALMs) as "ears" for judging Spanish TTS voiceovers (state as of late Dec 2026)

Context: a text-and-image-only assistant wants to send each synthetic Spanish (Spain) voiceover clip to a model that listens and returns a text judgment covering naturalness, robotic artifacts, prosody, emotion and energy, Castilian vs Latin American accent, mispronunciations, pacing, and voice/music balance. The target hardware is a Linux container with 4 CPU cores, 15 GB RAM and no GPU. Free options that allow commercial use come first.

Research date: 2026-12-29. The model landscape has moved fast. Gemini is now on 3.x/4.x and OpenAI's audio-understanding model is "GPT-6.3 Astra". Information older than 2026 is marked as such.

---

## Q1. Open-weight models runnable locally on CPU (4 cores, 15 GB RAM, no GPU)

### Takeaway
The only realistic CPU route is **llama.cpp (GGUF)**. It officially supports audio input for **Qwen2.5-Omni 3B/7B, Qwen3-Omni-30B-A3B, Gemma 4 E2B/E4B, Voxtral Mini 3B, Ultravox 0.5 and Qwen3-ASR**. Of these, the best balance of licence, size and "listening" ability for 15 GB RAM is probably **Qwen2.5-Omni-7B (Apache-2.0)** or **Gemma 4 E4B (Apache-2.0, clips ≤30 s)**. Their quality as judges of subtle TTS artifacts is weak, and no source documents it for Spanish. The open model with the strongest published paralinguistic scores (**Step-Audio 2 mini**, Apache-2.0) has no llama.cpp support, so on CPU it would need slow PyTorch inference. **Audio Flamingo 3 is non-commercial**, and so is **Qwen2.5-Omni-3B** (qwen-research licence).

### Cited Findings

**CPU runtime support (llama.cpp)**
- The current llama.cpp multimodal doc lists these audio-capable GGUFs: Ultravox 0.5 (Llama-3.2-1B and 3.1-8B), Voxtral-Mini-3B-2507, Qwen3-ASR 0.6B/1.7B, Qwen2.5-Omni 3B/7B (audio and vision), Qwen3-Omni-30B-A3B Instruct and Thinking (audio and vision), and Gemma 4 E2B/E4B (audio and vision). It also says of Qwen2-Audio and SeaLLM-Audio: "no pre-quantized GGUF this model, as they have very poor result". — [llama.cpp docs/multimodal.md](https://raw.githubusercontent.com/ggml-org/llama.cpp/master/docs/multimodal.md)
- A maintainer called llama.cpp audio input "highly experimental" when it was introduced in May 2025. Known problem: Ultravox "can hallucinate on long audio input". — [llama.cpp discussion #13759](https://github.com/ggml-org/llama.cpp/discussions/13759)
- `llama-server` exposes audio through the OpenAI-compatible `/chat/completions` API, so a local pipeline can send a base64 WAV as `input_audio`. — [llama.cpp multimodal.md](https://raw.githubusercontent.com/ggml-org/llama.cpp/master/docs/multimodal.md); example request in [llama.cpp discussion #21334](https://github.com/ggml-org/llama.cpp/discussions/21334)
- Conflict, now resolved: in April 2026 a user reported that "llama-cpp does not support gemma 4 audio" ([discussion #21334](https://github.com/ggml-org/llama.cpp/discussions/21334)). The current multimodal.md does list Gemma 4 E2B/E4B with audio input ([multimodal.md](https://raw.githubusercontent.com/ggml-org/llama.cpp/master/docs/multimodal.md)), so support was added later.
- Open bug: with Qwen2.5-Omni audio in llama.cpp, "clips are padded to 30 s and the encoder does not use 2 s windows". — [llama.cpp issue #31796](https://github.com/ggml-org/llama.cpp/issues/31796)
- A third-party benchmark page shows Gemma-4 E2B audio and Qwen3-Omni-30B audio running CPU-only through `llama-mtmd-cli` on AMD EPYC, Intel Xeon, Neoverse-V2 and Apple M5. It quotes ~9.5× real-time for Gemma-4 E2B on Apple M5 Max (cpu + accel). Those are much stronger machines than 4 container cores. — [daslang.io dasllama](https://daslang.io/dasllama.html)

**Per-model licence, size and Spanish support**

| Model | Licence (commercial?) | Params (HF safetensors) | Spanish listed? | llama.cpp audio? | Source |
|---|---|---|---|---|---|
| Qwen2.5-Omni-7B | Apache-2.0 → **commercial OK** | 10.7 B total (incl. talker and vision) | card lists only "en" (Qwen multilingual LLM underneath) | Yes | [HF hub data](https://huggingface.co/Qwen/Qwen2.5-Omni-7B) |
| Qwen2.5-Omni-3B | **qwen-research licence → NON-COMMERCIAL** | 5.5 B | "en" | Yes | [HF](https://huggingface.co/Qwen/Qwen2.5-Omni-3B) |
| Qwen3-Omni-30B-A3B (Instruct / Thinking / Captioner) | Apache-2.0 → commercial OK | 35.3 B total, ~3 B active (MoE) | card "en" | Yes (Instruct/Thinking) | [HF](https://huggingface.co/Qwen/Qwen3-Omni-30B-A3B-Instruct); [Tech report](https://arxiv.org/abs/2509.17765) |
| Gemma 4 E4B-it | Apache-2.0 (Gemma 4 licence link) → commercial OK | 8.0 B (effective-4B architecture) | multilingual ASR claimed | Yes | [HF](https://huggingface.co/google/gemma-4-E4B-it); [Gemma audio docs](https://gemma.ai/get-started/capabilities/audio/) |
| Gemma 3n E4B-it (2025) | "gemma" licence, gated | 7.8 B | — | not listed | [HF](https://huggingface.co/google/gemma-3n-E4B-it) |
| Voxtral-Mini-3B-2507 | Apache-2.0 → commercial OK | 4.7 B | **yes (es)** | Yes | [HF](https://huggingface.co/mistralai/Voxtral-Mini-3B-2507) |
| Voxtral-Small-24B-2507 | Apache-2.0 | 24.3 B (too big for 15 GB) | yes (es) | not listed | [HF](https://huggingface.co/mistralai/Voxtral-Small-24B-2507) |
| Kimi-Audio-7B-Instruct | MIT → commercial OK | 9.8 B | card "en, zh" | not listed | [HF](https://huggingface.co/moonshotai/Kimi-Audio-7B-Instruct) |
| Step-Audio-2-mini | Apache-2.0 → commercial OK | 8.3 B | card "en, zh" | not listed | [HF](https://huggingface.co/stepfun-ai/Step-Audio-2-mini) |
| Phi-4-multimodal-instruct | MIT → commercial OK | 5.6 B | es among listed languages | not listed | [HF](https://huggingface.co/microsoft/Phi-4-multimodal-instruct) |
| Qwen2-Audio-7B-Instruct (2024) | Apache-2.0 | 8.4 B | card "en" | GGUF gives "very poor result" | [HF](https://huggingface.co/Qwen/Qwen2-Audio-7B-Instruct); [llama.cpp doc](https://raw.githubusercontent.com/ggml-org/llama.cpp/master/docs/multimodal.md) |
| Audio Flamingo 3 | **NVIDIA OneWay Noncommercial → NON-COMMERCIAL** (code MIT, weights non-commercial) | built on Qwen-2.5 7B | — | no | [HF card](https://huggingface.co/nvidia/audio-flamingo-3); [GitHub](https://github.com/NVIDIA/audio-flamingo) |
| Audio Flamingo 2 | licence "other" (NVIDIA) | — | — | no | [HF](https://huggingface.co/nvidia/audio-flamingo-2) |

- Gemma 4 audio: each second of audio is 25 tokens, the **maximum clip length is 30 seconds**, input is 16 kHz, and E2B, E4B and 12B accept audio. The documented uses are ASR, speech translation and "general speech understanding". — [Gemma docs: Audio understanding](https://gemma.ai/get-started/capabilities/audio/); [HF gemma-4-E4B-it card](https://huggingface.co/google/gemma-4-E4B-it)
- A third-party architecture write-up says Gemma 4 E4B's "audio support is trained around speech recognition and speech-to-text translation". — [frisson-labs](https://www.frisson-labs.com/gemma4-e4b-architecture)
- Qwen3-Omni-30B-A3B-Captioner is fine-tuned to produce "detailed, low-hallucination captions for arbitrary audio inputs" and is Apache-2.0. — [HF Captioner card](https://huggingface.co/Qwen/Qwen3-Omni-30B-A3B-Captioner); [Qwen3-Omni report](https://arxiv.org/abs/2509.17765)

**Evidence of paralinguistic, emotion and quality judgment (beyond transcription)**
- StepEval-Audio-Paralinguistic (11 dimensions: gender, age, timbre, scenario, event, emotion, pitch, rhythm, speed, style, vocal), average accuracy: **Step-Audio 2 83.09; Step-Audio 2 mini 80.00**; Kimi-Audio 49.64; Qwen-Omni 44.18; GPT-4o Audio 43.45. Emotion: Step-Audio 2 mini 82, Qwen-Omni 76, Kimi-Audio 66. Speed: mini 74, Qwen-Omni 50. Rhythm: mini 68, Qwen-Omni 54. This is the vendor's own benchmark. — [Step-Audio2 GitHub](https://github.com/stepfun-ai/Step-Audio2); [Step-Audio 2 Technical Report](https://arxiv.org/html/2507.16632v3)
- Audio-understanding averages (MMAU-style, sound/speech/music): Step-Audio 2 78.0, Step-Audio 2 mini 73.2, Qwen2.5-Omni 71.5, Kimi-Audio 69.6. — [Step-Audio2 GitHub](https://github.com/stepfun-ai/Step-Audio2)
- As an automatic judge of paralinguistic speech output (S2S-Arena), **Qwen2.5-Omni reached only κ = 0.47 (73.15% agreement) with humans**, against Gemini 2.5-Pro at κ = 0.66 (82.87%). The authors therefore used Gemini as the judge. — [S2S-Arena, ACL 2026](https://aclanthology.org/2026.acl-long.1615.pdf)
- The Kimi-Audio report mentions an evaluation of speech-conversation control "on emotion, speed, and accent". — [Kimi-Audio Technical Report](https://raw.githubusercontent.com/MoonshotAI/Kimi-Audio/master/assets/kimia_report.pdf)

### Inferences
- **RAM fit (estimate, not measured):** Q4_K_M GGUFs take roughly 0.6 bytes per parameter. Qwen2.5-Omni-7B is ~5–6 GB for the thinker plus the mmproj, Gemma 4 E4B ~5 GB, and Voxtral Mini ~3 GB. All fit in 15 GB. Qwen3-Omni-30B-A3B at Q4 would be ~18–20 GB and **does not fit in 15 GB** except at very aggressive quantization (Q2/Q3), which hurts quality. Its 3 B active parameters would make it fast if it fitted.
- **Speed on 4 cores (estimate):** a 30 s clip is ~750 audio tokens (Gemma 4 at 25 tok/s). For a 7–8 B model on 4 cores, prompt processing plus a ~300-token critique probably takes **about 1–3 minutes per clip**. A 3–4 B model would be roughly 2× faster. That is fine for batch-checking a few quiz clips but too slow for interactive iteration. Benchmark it in the container before relying on it.
- **Quality expectation:** open 3–8 B models are at best moderate judges. The best-measured open judge, Qwen2.5-Omni, got κ ≈ 0.47. No source tests Castilian vs Latin American accent detection or Spanish TTS artifacts for any open model. Treat local verdicts as a coarse filter: obvious glitches, wrong emotion, pacing far off. They are not a reliable naturalness score.
- **Commercial use:** Qwen2.5-Omni-7B, Qwen3-Omni, Gemma 4, Voxtral, Kimi-Audio, Step-Audio-2-mini and Phi-4-mm all carry permissive licences. Avoid Qwen2.5-Omni-**3B** (research licence) and Audio Flamingo 2/3.
- **Practical recommendation:** for a no-cost local "ear", try **Qwen2.5-Omni-7B Q4 via llama-server** first (Apache-2.0, general audio understanding, Spanish-capable LLM underneath). Use **Gemma 4 E4B** as a lighter alternative, cutting clips to ≤30 s. Quiz voiceovers are usually short, so the 30 s limit should rarely bind. Step-Audio-2-mini scores best on paralinguistics but would need PyTorch on CPU at fp32/bf16 (~17–33 GB RAM for 8.3 B params), which **likely exceeds 15 GB** unless quantized.

### Gaps
- No source measured CPU-only speed for any of these models on a 4-core, 15 GB machine. All speed figures above are estimates.
- No source evaluates Spanish (Spain) speech-quality, accent or mispronunciation judgment for any open model.
- I did not verify SALMONN's licence or CPU feasibility. It does not appear in llama.cpp's supported list.
- I did not verify which audio languages Phi-4-multimodal supports. The HF language list may refer to text only.
- I did not check whether the Gemma 3n "gemma" licence still applies or has been superseded. Gemma 4 is Apache-2.0.

---

## Q2. Hosted APIs that accept audio input: pricing, free tier, commercial terms

### Takeaway
**Google Gemini** is the clear choice for zero or near-zero cost. Its general Flash models (3.5 Flash-Lite, 3.6 Flash, 3.8 Flash) have a **free tier** on the Gemini Developer API. Paid audio input on Gemini 3.5 Flash-Lite costs $0.30 per 1M tokens, which at 25 tokens/s works out to **≈ $0.00045 per minute of audio**. The catch: **free-tier content "is used to improve our products"**, while paid-tier content is not. OpenAI's audio understanding works only with GPT-6.3 Astra (≈ $0.0096/min input, no free tier found). Mistral's Voxtral Small API costs $0.004/min with no free allowance found.

### Cited Findings

**Google Gemini (Developer API, AI Studio): official pricing page, read 2026-12-29**
- Gemini 3.5 Flash-Lite: Free tier "Free of charge". Paid input $0.30 per 1M tokens "(text / image / video / audio)", output $2.50. "Used to improve our products": Free = Yes, Paid = No. — [Gemini API pricing](https://aistudio.google.com/docs/pricing)
- Gemini 3.1 Flash-Lite: free tier available. Paid audio input $0.50 per 1M tokens. — [Gemini API pricing](https://aistudio.google.com/docs/pricing)
- Gemini 3.8 Flash and 3.6 Flash: free tier available. Paid input $0.75 per 1M through 31 Dec 2026, rising to $1.50 from 1 Jan 2027. Output $3.75, rising to $7.50. — [Gemini API pricing](https://aistudio.google.com/docs/pricing)
- The pricing page converts audio at **25 audio tokens per second** (for example for Gemini Transcribe 1 and Live Translate). — [Gemini API pricing](https://aistudio.google.com/docs/pricing)
- Top models (Gemini Carbon, Neon, 3.1 Pro Preview) are "Not available" on the free tier. — [Gemini API pricing](https://aistudio.google.com/docs/pricing)
- A third-party analysis says free-tier rate limits are not published on the pricing page and that Google uses free-tier prompts and responses to improve its products. — [flexprice.io](https://flexprice.io/pricing-index/google-gemini-api)
- An aggregator notes Gemini 2.5 Flash is deprecated and "routes to 3.5 Flash-Lite since Dec 1, 2026". This is a secondary source and unverified. — [geotoolbox.ai](https://geotoolbox.ai/blog/gemini-api-pricing)
- Gemini 3.6 Flash is already used as an LALM judge of TTS expressiveness in a 2026 benchmark (ExpressTTS-Bench). — [ExpressTTS-Bench (OpenReview)](https://openreview.net/pdf?id=DhxJIGGMHg)

**OpenAI**
- "Only GPT-6.3 Astra currently supports audio understanding in the Responses API." Recordings can be up to 20 min, 100 MiB uploaded or 50 MiB inline. Formats: wav, mp3, m4a, webm, ogg, pcm. Billing counts 1,200 input tokens per minute, a figure that already includes the 2× audio multiplier. — [OpenAI Audio understanding guide](https://developers.openai.com/api/docs/guides/audio-understanding)
- The pricing page says audio understanding bills "20 input tokens per second, or 1,200 per minute" at the standard short-context text rate. — [OpenAI pricing](https://developers.openai.com/api/docs/pricing)
- A secondary source puts GPT-6.3 Astra input at $8 per 1M tokens, "about $0.58 for an hour of audio" (≈ $0.0096/min). — [justinmckelvey.com (Dec 2026)](https://justinmckelvey.com/blog/openai-api-pricing). I did not read the Astra price on OpenAI's own page.
- Realtime models charge audio input at $32 per 1M tokens (gpt-realtime-2.1) or $10 per 1M (gpt-realtime-2.1-mini). — [OpenAI pricing](https://developers.openai.com/api/docs/pricing)
- I found no OpenAI free tier for audio.

**Mistral Voxtral**
- Official pricing: Voxtral Small input **$0.004/min**, output $0.3 per 1M tokens. Voxtral Small Transcribe 3/3.1 cost $0.004/min. — [Mistral docs pricing](https://docs.mistral.ai/inference/pricing)
- On OpenRouter, Voxtral Small 24B audio input costs $0.006/min ("$100 per million seconds"). — [OpenRouter](https://openrouter.ai/mistralai/voxtral-small-24b-2507)
- "There's no free Voxtral allowance listed." The Pro plan ($14.99/mo) includes $25.5 of API credit. Secondary source. — [eesel.ai](https://www.eesel.ai/blog/voxtral-3-pricing)
- A Reddit thread mentions a Mistral free API tier limited to 1 request/s. It is unverified whether that tier covers Voxtral. — [Reddit r/MistralAI](https://www.reddit.com/r/MistralAI/comments/1rc8rwf/mistral_api_quota_and_rate_limits_pools_analysis/)
- Voxtral weights are Apache-2.0, so the same model can also be self-hosted. — [HF](https://huggingface.co/mistralai/Voxtral-Small-24B-2507)

### Inferences
- **Cost for this use case:** a 30–60 s quiz voiceover is 750–1,500 audio tokens on Gemini. Even on the paid 3.5 Flash-Lite tier that is about $0.0002–0.0005 per clip of input, plus ~$0.001 for a 400-token critique. Hundreds of judgments per month would cost well under $1. On the free tier the cost is $0, in exchange for Google using the data.
- **Commercial use and privacy:** the voiceovers are synthetic and will be published on YouTube anyway, so the free-tier data-use clause probably matters little here. Still, someone should read the Gemini API terms (linked from the pricing page) to confirm commercial use is allowed on the free tier. I did not read them.
- Published evidence on agreement with humans favours Gemini (S2S-Arena κ 0.66 with Gemini 2.5-Pro; AudioJudge 0.85–0.91 with Gemini-2.5-Flash). That makes Gemini the most defensible "ear" today, and the free tier fits the user's "no cost" constraint.

### Gaps
- I did not obtain the free-tier requests-per-day limits for Gemini 3.5/3.6/3.8 Flash. The pricing page does not publish them.
- I did not read the Gemini API Terms or the OpenAI and Mistral commercial terms directly.
- I did not confirm the GPT-6.3 Astra per-token price on OpenAI's official page.
- No source tests any API model on Castilian vs Latin American accent identification.

---

## Q3. Benchmarks and papers: how well do LALMs judge TTS quality compared with humans?

### Takeaway
With careful prompting (pairwise comparison, concatenated audio, in-context examples), frontier LALMs reach **system-level Spearman ρ ≈ 0.85–0.93** with human preferences. **Example-level** accuracy on naturalness and artifacts is much weaker: about 71% pairwise on SOMOS TTS naturalness, below specialized MOS predictors in-domain. LALMs are notably **insensitive to acoustic degradation** and show **positional and verbosity biases**. A 2026 dimension-level study finds that both MOS predictors and Audio-LLM judges miss many perceptual dimensions. Audio-LLM judges are "selective, prompt-dependent".

### Cited Findings
- **AudioJudge** (EACL 2026; arXiv 2507.12705) uses GPT-4o-Audio, Gemini-1.5/2.0/2.5-Flash and others:
  - With prompt engineering it reaches up to **0.93 Spearman on ChatbotArena-Spoken and 0.91 on SpeakBench** (system ranking). That is "a similar correlation level to AlpacaEval". — [arXiv HTML v1](https://arxiv.org/html/2507.12705v1)
  - Table on the PDF: AudioJudge correlation on SpeakBench (multi-aspect) is 0.731 with GPT-4o and 0.846 with Gemini-2.5. On ChatbotArena-Spoken (lexical) it is 0.902 with GPT-4o and 0.805 with Gemini-2.5. — [arXiv PDF](https://arxiv.org/pdf/2507.12705)
  - Speech-quality pairwise accuracy (4-shot, examples and test concatenated) against specialized MOS models. SOMOS (English TTS naturalness): AudioJudge 71.0 vs UTMOS 77.5, MOSANET+ 85.0, SALMONN-FT 82.0. TMHINT-Q: 74.5 vs 71.5/77.5/61.0. ThaiMOS (out-of-domain, pronunciation): **AudioJudge 64.0**, beating UTMOS 53.5, MOSANET+ 62.5 and SALMONN-FT 58.5. Specialized models win in-domain but degrade out of domain. — [arXiv HTML](https://arxiv.org/html/2507.12705v1)
  - Limitations: "LAM performance on paralinguistic tasks remains significantly worse than human annotators", with large gaps in speaking-rate detection (77.8% human vs 55.3% LAM) and speaker identification (83.0% vs 70.0%). — [arXiv HTML](https://arxiv.org/html/2507.12705v1)
  - Robustness: LAMs barely change their verdicts "under complete audio corruption, indicating strong resistance to acoustic noise… LAMs are likely optimized for content extraction". — [arXiv HTML](https://arxiv.org/html/2507.12705v1)
  - Verbosity bias: "all models exhibit a preference for longer speech responses", significant at p < 0.01. — [arXiv HTML](https://arxiv.org/html/2507.12705v1)
  - Positional bias: Gemini-2.5-Flash and GPT-4o-Audio stay stable when order is swapped on 87.4% and 89.8% of items. Gemini-1.5-Flash shows an 18.3% first-position bias and 76.6% stability. "In non-lexical evaluation, positional effects are even more pronounced for speaking rate, speech quality, and SpeakBench." — [arXiv HTML](https://arxiv.org/html/2507.12705v1)
- **"Beyond Naturalness: Probing Automated TTS Evaluators on Linguistically Grounded Dimensions"** (arXiv 2608.09930, Aug 2026) tested 4 MOS predictors and 4 Audio-LLM judges against human labels on 10 aspects. "Neither class aligns reliably with human judgments… quality degradations in many dimensions go unnoticed." MOS predictors track signal-level artifacts but fail on phonetic accuracy, lexical stress and prosodic boundary placement. "Audio-LLMs judges show selective, prompt-dependent" sensitivity. The paper also mentions "prediction collapse" degrading output reliability. — [arXiv 2608.09930](https://arxiv.org/html/2608.09930v1)
- **S2S-Arena** (ACL 2026), LALM judge of paralinguistic speech against humans: Gemini 2.5-Pro κ = 0.6553 (82.87% agreement); Qwen2.5-Omni κ = 0.4667 (73.15%). — [ACL Anthology](https://aclanthology.org/2026.acl-long.1615.pdf)
- **EmergentTTS-Eval** (NeurIPS 2025) uses an LALM judge to score TTS on "expressed emotion, prosodic, intonational, and pronunciation accuracy". — [NeurIPS 2025 poster](https://neurips.cc/virtual/2025/poster/121670)
- **ExpressTTS-Bench** (2026) uses Gemini-3.6-Flash as the LALM judge, breaking expressiveness into 9 sub-dimensions with mode-specific rubrics. — [OpenReview](https://openreview.net/pdf?id=DhxJIGGMHg)
- **LALM-as-a-Judge** (arXiv 2602.04796) is a benchmark of 24,000 spoken dialogues focused on safety, which is less relevant to TTS. — [arXiv](https://arxiv.org/html/2602.04796v2)
- An OpenReview paper titled "LLMs as speech quality judges" exists; I did not read it. — [OpenReview](https://openreview.net/pdf?id=hAbpnKE1g0)

### Inferences
- In this pipeline the LALM is good at **content-level checks**: wrong or missing words, a word read wrongly, unmistakably wrong emotion or energy. It is weak at **fine acoustic artifacts** (metallic or robotic timbre, glitches, clicks) and at **precise speaking rate**. "Robust to noise" in the paper means the model may ignore degradations a human would notice.
- Pair the LALM with cheap objective tools for the dimensions it misses. Use an ASR word-error check for mispronunciation and omissions, a measured syllables-per-second or words-per-minute rate for pacing, and LUFS or dB measurements of the voice vs music stems for balance. A neural MOS predictor (e.g. UTMOS) can give a signal-level artifact score. This hybrid approach is my inference from the complementary blind spots reported in 2608.09930 and AudioJudge.
- Absolute scores (1–10 naturalness) from one call should not be trusted. Relative judgments between versions of the same line are much more reliable.

### Gaps
- No study found evaluates LALM judges on **Spanish** TTS, or on Castilian vs Latin American accent identification.
- I found no study of how well LALMs judge **voice/music mix balance**.
- I could not read MMAU and VoiceBench numbers for the specific models above in primary sources, beyond Step-Audio's own comparison tables.

---

## Q4. Practical prompting tips for reliable audio judgments

### Takeaway
Use **pairwise A/B comparison** rather than absolute scores. **Concatenate audio** into one stream (examples and test pair) with clear boundaries, and add a few **in-context reference examples**. **Swap the A/B order and run both**, and **split the rubric into separate single-aspect judges** (content, speech quality, paralinguistics). Ask for timestamps and quotes so claims can be checked.

### Cited Findings
- "Pairwise evaluation provides consistently more reliable results than pointwise evaluation." — [AudioJudge, Appendix E](https://arxiv.org/html/2507.12705v1)
- "Audio concatenation combined with in-context learning significantly improves performance across both audio characteristic detection and human preference simulation." The best setting is "Examples & Test Concatenation", where segments are merged into one continuous stream with pauses or boundary tones between them, because "LAMs may better comprehend continuous audio streams than fragmented, alternating audio–text contexts". — [AudioJudge](https://arxiv.org/html/2507.12705v1)
- A multi-aspect ensemble, with separate judges for lexical content, speech quality and paralinguistic features, reached ρ = 0.91 on system ranking. The concatenation and ensemble methods "impose substantial cost". — [AudioJudge](https://arxiv.org/html/2507.12705v1); code at [github.com/Woodygan/AudioJudge](https://github.com/Woodygan/AudioJudge)
- Position bias is especially strong for speaking rate and speech quality, so run both orders. — [AudioJudge](https://arxiv.org/html/2507.12705v1)
- The general LLM-judge guidance agrees: randomize position, average both orderings, and measure the flip rate (>5% means real bias). Instructing the judge to "consider both equally" has roughly zero measured effect. — [futureagi.com (2026)](https://futureagi.com/blog/evaluating-llm-judge-bias-mitigation-2026/)
- Rubrics should be specific to each expression mode and give "concrete, audible" criteria per sub-dimension. — [ExpressTTS-Bench](https://openreview.net/pdf?id=DhxJIGGMHg)
- Dimension-specific evaluation is needed because "naturalness cannot be treated as a single scalar construct". — [arXiv 2608.09930](https://arxiv.org/html/2608.09930v1)
- OpenAI's guide recommends asking for timestamps relative to the clip and quotes of what was said, then checking the recording at that time before citing it. It also recommends marking uncertain items as unknown, and resending the segment itself rather than a summary when checking tone of voice. — [OpenAI Audio understanding guide](https://developers.openai.com/api/docs/guides/audio-understanding)
- Gemini's free and paid models accept audio inline. For local llama-server, audio goes in as base64 `input_audio`. — [llama.cpp discussion #21334](https://github.com/ggml-org/llama.cpp/discussions/21334)

### Inferences (suggested workflow for the quiz-voiceover editor)
1. **Fix the reference text.** Always pass the exact script, so the judge checks mispronunciations and omissions against it, and state the target: "castellano peninsular, tono de presentador de quiz, energía alta".
2. **Use A/B pairs.** Generate two variants of each line (different voice, speed or SSML) and ask "¿cuál suena más natural/castellano/enérgica y por qué?". Run A-B and B-A, and accept a verdict only when both orders agree.
3. **Add reference anchors.** Concatenate one known-good Castilian human or TTS clip and one known-bad (Latin American or robotic) clip before the test clip as few-shot anchors, with a short beep or silence between segments.
4. **Use one aspect per call.** Make separate calls for (a) words and pronunciation against the script, (b) accent (Castilian markers such as distinción /θ/ and "vosotros" intonation, and so on), (c) emotion, energy and prosody, (d) artifacts and robotic quality, (e) mix balance. Ask for timestamps for every issue.
5. **Prefer structured output.** Request JSON with per-aspect verdicts, confidence and timestamps, and treat low-confidence items as "needs human check".
6. **Measure objectively where possible.** Use ASR or WER for words, a syllables-per-second count for pace, and LUFS of the voice vs music stems for balance (target the voice ~10–15 dB above the music; a common mixing rule of thumb, not from the sources above). The LALM is weakest on these dimensions per AudioJudge.
7. **Spot-check calibration.** Occasionally have the human user rate a few clips, to check that the LALM's preferences match theirs.

### Gaps
- I found no published Spanish-language prompt templates for TTS judging.
- I found no evidence on whether prompting in Spanish or in English gives better audio judgments.
- I did not quantify the effect of Gemini "thinking" levels on audio judgment accuracy.
