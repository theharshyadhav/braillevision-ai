"""
BrailleVision AI - AI Correction & Summarization
Uses Groq API (free tier) with LLaMA 3 for text correction and summarization
Falls back to simple rule-based correction if API unavailable
"""

import os
import re
import requests

GROQ_API_KEY = os.getenv("GROQ_API_KEY", "")
GROQ_URL = "https://api.groq.com/openai/v1/chat/completions"
GROQ_MODEL = "llama3-8b-8192"   # free on Groq


def _call_groq(system_prompt: str, user_prompt: str) -> str:
    """Call Groq API with LLaMA 3"""
    if not GROQ_API_KEY:
        return ""

    headers = {
        "Authorization": f"Bearer {GROQ_API_KEY}",
        "Content-Type": "application/json"
    }
    payload = {
        "model": GROQ_MODEL,
        "messages": [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_prompt}
        ],
        "max_tokens": 512,
        "temperature": 0.2
    }
    try:
        resp = requests.post(GROQ_URL, json=payload, headers=headers, timeout=15)
        data = resp.json()
        return data["choices"][0]["message"]["content"].strip()
    except Exception as e:
        print(f"Groq API error: {e}")
        return ""


def ai_correct_text(text: str) -> str:
    """
    Attempt to fix OCR-style recognition errors in Braille-decoded text.
    First tries Groq LLM, falls back to simple heuristics.
    """
    if not text.strip():
        return text

    # Try LLM correction
    result = _call_groq(
        system_prompt=(
            "You are a proofreader for Braille OCR output. "
            "The input text may have recognition errors: missing spaces, wrong characters, garbled words. "
            "Correct the text to make grammatical English. "
            "Return ONLY the corrected text, nothing else. Do not add explanations."
        ),
        user_prompt=text
    )

    if result:
        return result

    # Fallback: simple heuristics
    corrected = text
    corrected = re.sub(r'\s+', ' ', corrected).strip()
    corrected = re.sub(r'([a-z])([A-Z])', r'\1 \2', corrected)
    corrected = corrected.replace("?? ", " ").replace(" ??", " ")
    return corrected


def ai_summarize(text: str) -> str:
    """Summarize a long Braille document"""
    if not text.strip():
        return "No content to summarize."

    result = _call_groq(
        system_prompt=(
            "You summarize documents for visually impaired users. "
            "Given Braille-decoded text, provide: "
            "1) A 2-sentence summary "
            "2) 3-5 key bullet points "
            "Keep language simple and clear."
        ),
        user_prompt=f"Document text:\n{text[:2000]}"
    )

    return result or f"Document contains approximately {len(text.split())} words."


def ai_answer_question(text: str, question: str) -> str:
    """Answer user question about a scanned document"""
    if not text.strip():
        return "No document content available to answer from."

    result = _call_groq(
        system_prompt=(
            "You help visually impaired users understand documents scanned via Braille reader. "
            "Answer the user's question based only on the provided document. "
            "Keep answers concise and clear."
        ),
        user_prompt=f"Document:\n{text[:2000]}\n\nQuestion: {question}"
    )

    return result or "I could not find an answer in this document."
