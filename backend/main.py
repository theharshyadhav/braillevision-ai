"""
BrailleVision AI - FastAPI Backend
Handles Braille recognition, translation, history, export
"""

from fastapi import FastAPI, File, UploadFile, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
import uvicorn
import os
import json
import base64
import sqlite3
import datetime
import tempfile
from pathlib import Path

from braille_recognizer import BrailleRecognizer
from translator import translate_text
from corrector import ai_correct_text, ai_summarize, ai_answer_question
from exporter import export_to_pdf, export_to_docx, export_to_txt
from db import init_db, save_scan, get_history, delete_scan

app = FastAPI(
    title="BrailleVision AI API",
    description="Real-time Braille recognition and translation API",
    version="1.0.0"
)

# Allow React frontend to connect
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

recognizer = BrailleRecognizer()

# ─── DATABASE INIT ─────────────────────────────────────────────────────────────
@app.on_event("startup")
async def startup_event():
    init_db()
    print("✅ BrailleVision AI backend started")

# ─── HEALTH CHECK ──────────────────────────────────────────────────────────────
@app.get("/")
def root():
    return {
        "status": "ok",
        "app": "BrailleVision AI",
        "version": "1.0.0"
    }

# ─── MAIN: RECOGNIZE BRAILLE FROM IMAGE ────────────────────────────────────────
@app.post("/api/recognize")
async def recognize_braille(file: UploadFile = File(...)):
    """
    Accept an image, run Braille recognition pipeline,
    return detected text + confidence + cell data
    """
    if not file.content_type.startswith("image/"):
        raise HTTPException(400, "Only image files are accepted")

    contents = await file.read()

    try:
        result = recognizer.recognize(contents)

        # Save to history
        scan_id = save_scan(
            filename=file.filename,
            recognized_text=result["text"],
            confidence=result["confidence"],
            cell_count=len(result["cells"]),
            language="en"
        )
        result["scan_id"] = scan_id

        return result

    except Exception as e:
        raise HTTPException(500, f"Recognition failed: {str(e)}")


# ─── RECOGNIZE FROM BASE64 (for live camera) ───────────────────────────────────
@app.post("/api/recognize-frame")
async def recognize_frame(payload: dict):
    """
    Accept base64-encoded image frame from live camera.
    Returns fast recognition result for real-time use.
    """
    try:
        b64 = payload.get("image", "")
        if "," in b64:
            b64 = b64.split(",")[1]
        image_bytes = base64.b64decode(b64)

        result = recognizer.recognize(image_bytes)
        return result

    except Exception as e:
        raise HTTPException(500, f"Frame recognition failed: {str(e)}")


# ─── TRANSLATE TEXT ────────────────────────────────────────────────────────────
@app.post("/api/translate")
async def translate(payload: dict):
    """Translate recognized text to target language"""
    text = payload.get("text", "")
    target_lang = payload.get("target", "hi")   # default Hindi

    if not text:
        raise HTTPException(400, "Text is required")

    translated = translate_text(text, target_lang)
    return {"original": text, "translated": translated, "language": target_lang}


# ─── AI CORRECTION ─────────────────────────────────────────────────────────────
@app.post("/api/correct")
async def correct(payload: dict):
    """Use LLM to fix recognition errors"""
    text = payload.get("text", "")
    if not text:
        raise HTTPException(400, "Text is required")

    corrected = ai_correct_text(text)
    return {"original": text, "corrected": corrected}


# ─── AI SUMMARIZE ──────────────────────────────────────────────────────────────
@app.post("/api/summarize")
async def summarize(payload: dict):
    """Summarize long Braille document content"""
    text = payload.get("text", "")
    if not text:
        raise HTTPException(400, "Text is required")

    summary = ai_summarize(text)
    return {"summary": summary}


# ─── AI QUESTION ANSWERING ─────────────────────────────────────────────────────
@app.post("/api/ask")
async def ask_about_document(payload: dict):
    """Answer user questions about recognized document"""
    text = payload.get("text", "")
    question = payload.get("question", "")

    if not text or not question:
        raise HTTPException(400, "Both text and question are required")

    answer = ai_answer_question(text, question)
    return {"question": question, "answer": answer}


# ─── READING HISTORY ───────────────────────────────────────────────────────────
@app.get("/api/history")
def get_scan_history(limit: int = 50):
    """Get past scans"""
    records = get_history(limit)
    return {"history": records}


@app.delete("/api/history/{scan_id}")
def delete_scan_record(scan_id: int):
    """Delete a scan from history"""
    delete_scan(scan_id)
    return {"deleted": scan_id}


# ─── EXPORT ────────────────────────────────────────────────────────────────────
@app.post("/api/export/pdf")
async def export_pdf(payload: dict):
    """Export recognized text as PDF"""
    text = payload.get("text", "")
    title = payload.get("title", "BrailleVision Export")

    path = export_to_pdf(text, title)
    return FileResponse(path, media_type="application/pdf", filename="braillevision_export.pdf")


@app.post("/api/export/txt")
async def export_txt(payload: dict):
    """Export recognized text as plain text file"""
    text = payload.get("text", "")
    path = export_to_txt(text)
    return FileResponse(path, media_type="text/plain", filename="braillevision_export.txt")


@app.post("/api/export/docx")
async def export_docx_file(payload: dict):
    """Export recognized text as Word document"""
    text = payload.get("text", "")
    title = payload.get("title", "BrailleVision Export")
    path = export_to_docx(text, title)
    return FileResponse(
        path,
        media_type="application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        filename="braillevision_export.docx"
    )


# ─── ANALYTICS ─────────────────────────────────────────────────────────────────
@app.get("/api/analytics")
def get_analytics():
    """Return usage analytics"""
    conn = sqlite3.connect("braillevision.db")
    c = conn.cursor()

    c.execute("SELECT COUNT(*) FROM scans")
    total_scans = c.fetchone()[0]

    c.execute("SELECT AVG(confidence) FROM scans")
    avg_confidence = c.fetchone()[0] or 0

    c.execute("SELECT SUM(cell_count) FROM scans")
    total_cells = c.fetchone()[0] or 0

    c.execute("SELECT COUNT(DISTINCT language) FROM scans")
    languages_used = c.fetchone()[0]

    conn.close()

    return {
        "total_scans": total_scans,
        "average_confidence": round(avg_confidence, 2),
        "total_cells_recognized": total_cells,
        "languages_used": languages_used
    }


if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
