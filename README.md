# 👁 BrailleVision AI

**Real-time Braille reader powered by Computer Vision and AI**

Turn physical Braille into speech instantly — using your camera or uploaded images.

---

## ✨ Features

| Feature | Technology | Cost |
|---|---|---|
| Live camera Braille reading | OpenCV + HoughCircles | Free |
| Dot detection & cell grouping | NumPy pattern matching | Free |
| AI text correction | Groq API (LLaMA 3) | Free tier |
| Text-to-speech | Web Speech API (browser) | Free |
| Multi-language translation | MyMemory API | Free |
| PDF/DOCX export | ReportLab / python-docx | Free |
| Scan history | SQLite | Free |
| Braille learning tutor | Custom React | Free |

---

## 🗂 Project Structure

```
braillevision/
├── backend/
│   ├── main.py              ← FastAPI server (all routes)
│   ├── braille_recognizer.py← OpenCV recognition pipeline
│   ├── corrector.py         ← Groq LLM correction & summarize
│   ├── translator.py        ← MyMemory translation
│   ├── exporter.py          ← PDF/DOCX/TXT export
│   ├── db.py                ← SQLite database
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── App.jsx          ← Main app with routing
│   │   ├── App.css          ← Global styles
│   │   ├── components/
│   │   │   ├── Navbar.jsx
│   │   │   ├── TTSPlayer.jsx← Browser speech player
│   │   │   └── ResultPanel.jsx
│   │   └── pages/
│   │       ├── HomePage.jsx
│   │       ├── CameraPage.jsx
│   │       ├── UploadPage.jsx
│   │       ├── TutorPage.jsx
│   │       └── HistoryPage.jsx
│   ├── package.json
│   └── vite.config.js
├── models/
│   └── braille_patterns.json← Braille lookup table
├── .env.example
└── README.md
```

---

## 🚀 Setup Guide (Step by Step)

### Step 1: Install Required Software

1. **Python 3.10+** — https://www.python.org/downloads/
   - During install, check ✅ "Add Python to PATH"

2. **Node.js 18+** — https://nodejs.org/
   - Download LTS version

3. **VS Code** — https://code.visualstudio.com/
   - After install, open Extensions and install:
     - Python (by Microsoft)
     - ES7+ React/Redux/React-Native Snippets
     - Prettier

4. **Git** — https://git-scm.com/downloads

---

### Step 2: Get Free API Keys

#### Groq API (for AI correction) — FREE
1. Go to https://console.groq.com
2. Sign up (free, no credit card)
3. Click "API Keys" → "Create API Key"
4. Copy the key (starts with `gsk_...`)

#### Google Cloud Vision (optional, improves accuracy)
1. Go to https://console.cloud.google.com
2. Create a project
3. Enable "Cloud Vision API"
4. Create credentials → API Key
5. You get $300 free credit

---

### Step 3: Clone and Configure

```bash
# Open a terminal (VS Code → Terminal → New Terminal)

# 1. Clone your repository
git clone https://github.com/YOUR_USERNAME/braillevision.git
cd braillevision

# 2. Create .env file from template
cp .env.example .env
```

Open `.env` in VS Code and fill in:
```
GROQ_API_KEY=gsk_your_key_here
GOOGLE_CLOUD_VISION_API_KEY=optional
```

---

### Step 4: Set Up Backend (Python)

```bash
# From the braillevision folder:
cd backend

# Create virtual environment
python -m venv venv

# Activate it:
# Windows:
venv\Scripts\activate
# Mac/Linux:
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Start the server
python main.py
```

You should see:
```
✅ BrailleVision AI backend started
INFO: Uvicorn running on http://0.0.0.0:8000
```

---

### Step 5: Set Up Frontend (React)

Open a **second terminal** in VS Code:

```bash
# From the braillevision folder:
cd frontend

# Install Node packages
npm install

# Start development server
npm run dev
```

You should see:
```
VITE v5.x.x  ready in 300 ms
➜  Local:   http://localhost:3000/
```

---

### Step 6: Open the App

Go to **http://localhost:3000** in your browser.

---

## 📷 How to Test

1. **Upload Mode**: Click "Upload Image" → upload any Braille image
2. **Camera Mode**: Click "Start Live Camera" → point at Braille text
3. **Learn Mode**: Click "Learn Braille" → interactive alphabet tutor

Test images: Search "Braille worksheet printable" on Google Images.

---

## 🐙 Push to GitHub

```bash
# 1. Create a new repo at github.com (click + → New repository)
# 2. Name it "braillevision-ai", set to Public
# 3. Don't initialize with README (we have one)

# In your terminal:
git init
git add .
git commit -m "Initial commit - BrailleVision AI"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/braillevision-ai.git
git push -u origin main
```

---

## 🌐 Free Deployment

### Deploy Backend (Railway — free)
1. Go to https://railway.app
2. Connect GitHub → select your repo
3. Set root directory to `backend`
4. Add environment variables from your `.env`
5. Railway auto-detects Python and deploys

### Deploy Frontend (Vercel — free)
1. Go to https://vercel.com
2. Connect GitHub → select repo
3. Set root to `frontend`
4. Set framework to Vite
5. Add env variable: `VITE_API_URL=https://your-railway-url.up.railway.app`

---

## 📡 API Endpoints

| Method | Route | Description |
|---|---|---|
| POST | /api/recognize | Upload image → get Braille text |
| POST | /api/recognize-frame | Live camera frame (base64) |
| POST | /api/translate | Translate to any language |
| POST | /api/correct | AI correction via Groq |
| POST | /api/summarize | Summarize long documents |
| POST | /api/ask | Q&A about a document |
| GET  | /api/history | Get scan history |
| DELETE | /api/history/{id} | Delete a scan |
| POST | /api/export/pdf | Export as PDF |
| POST | /api/export/txt | Export as text |
| POST | /api/export/docx | Export as Word doc |
| GET  | /api/analytics | Usage statistics |

---

## 🏆 Hackathon Presentation Tips

**What makes this unique:**
- Real OpenCV computer vision pipeline (not just Unicode Braille)
- Works offline — critical for rural accessibility
- Braille learning tutor with gamification
- Emergency one-tap mode for elderly users
- Multi-language including Indian languages (Hindi, Tamil, Bengali)

**Live demo flow:**
1. Show the homepage
2. Upload a test Braille image
3. Watch it detect and speak the text
4. Show AI correction
5. Translate to Hindi
6. Show the Braille tutor
7. Show scan history

---

## 🙏 Acknowledgements

- OpenCV for image processing
- Groq for free LLaMA 3 API access
- MyMemory for free translation
- Web Speech API for free TTS
- FastAPI for the Python backend
- React + Vite for the frontend
