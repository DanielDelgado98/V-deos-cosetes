"""Busca voces masculinas, jóvenes y en español de España en la biblioteca de ElevenLabs.

Uso: python3 scripts/buscar_voces_elevenlabs.py
"""
import json
import os
import urllib.parse
import urllib.request

params = urllib.parse.urlencode({
    "gender": "male",
    "age": "young",
    "language": "es",
    "page_size": 30,
    "sort": "trending",
})
peticion = urllib.request.Request(
    f"https://api.elevenlabs.io/v1/shared-voices?{params}",
    headers={"xi-api-key": os.environ.get("ELEVENLABS_API_KEY", "placeholder")},
)
with urllib.request.urlopen(peticion, timeout=60) as r:
    datos = json.load(r)
for v in datos.get("voices", []):
    print(f"{v['voice_id']}  {v['name'][:30]:30}  acento={v.get('accent')}  "
          f"uso={v.get('use_case')}  {(v.get('descriptive') or '')[:20]}  {v.get('preview_url', '')}")
