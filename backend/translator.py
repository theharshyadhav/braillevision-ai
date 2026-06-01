"""
BrailleVision AI - Translation Module
Uses MyMemory free API (no key needed, 5000 words/day free)
"""

import requests

MYMEMORY_URL = "https://api.mymemory.translated.net/get"

LANG_CODES = {
    "hindi": "hi",
    "spanish": "es",
    "french": "fr",
    "german": "de",
    "arabic": "ar",
    "english": "en",
    "bengali": "bn",
    "tamil": "ta",
    "telugu": "te",
    "marathi": "mr"
}


def translate_text(text: str, target_lang: str) -> str:
    """
    Translate text using MyMemory free API.
    No API key required. 5000 words/day limit.
    """
    if not text.strip():
        return text

    target = LANG_CODES.get(target_lang.lower(), target_lang)

    # Split long text into chunks (MyMemory has 500 char limit per request)
    chunks = _split_text(text, 450)
    translated_chunks = []

    for chunk in chunks:
        try:
            params = {
                "q": chunk,
                "langpair": f"en|{target}"
            }
            resp = requests.get(MYMEMORY_URL, params=params, timeout=10)
            data = resp.json()

            if data.get("responseStatus") == 200:
                translated_chunks.append(data["responseData"]["translatedText"])
            else:
                translated_chunks.append(chunk)   # keep original if fail

        except Exception:
            translated_chunks.append(chunk)

    return " ".join(translated_chunks)


def _split_text(text: str, chunk_size: int) -> list:
    """Split text into chunks at sentence/word boundaries"""
    if len(text) <= chunk_size:
        return [text]

    chunks = []
    while len(text) > chunk_size:
        # Find last space before chunk_size
        split_at = text.rfind(" ", 0, chunk_size)
        if split_at == -1:
            split_at = chunk_size
        chunks.append(text[:split_at].strip())
        text = text[split_at:].strip()

    if text:
        chunks.append(text)

    return chunks
