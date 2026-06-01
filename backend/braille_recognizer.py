"""
BrailleVision AI - Recognition Engine v5
Root-cause fix: use nearest-neighbour distance to estimate dot spacing,
never rely on radius alone (radius can be tiny on digital/printed images).
"""

import cv2
import numpy as np
import json, os, time, base64, requests, math
from pathlib import Path
from scipy.spatial.distance import cdist

PATTERNS_PATH = Path(__file__).parent.parent / "models" / "braille_patterns.json"
with open(PATTERNS_PATH) as f:
    PATTERNS = json.load(f)

MODEL_PATH = Path(__file__).parent.parent / "models" / "braille_classifier.pkl"


class BrailleRecognizer:
    def __init__(self):
        self.patterns = PATTERNS
        self.google_api_key = os.getenv("GOOGLE_CLOUD_VISION_API_KEY", "")
        self.ml_clf = self.ml_scaler = self.ml_le = None
        self.ml_img_size = 50
        self._load_ml_model()
        print("✅ BrailleRecognizer initialized")

    def _load_ml_model(self):
        if MODEL_PATH.exists():
            try:
                import joblib
                bundle = joblib.load(MODEL_PATH)
                self.ml_clf     = bundle["clf"]
                self.ml_scaler  = bundle["scaler"]
                self.ml_le      = bundle["label_encoder"]
                self.ml_img_size= bundle.get("img_size", 50)
                acc = bundle.get("accuracy", 0)
                print(f"✅ ML model loaded — accuracy {acc*100:.1f}%")
            except Exception as e:
                print(f"⚠️  ML model load failed: {e}")

    # ── Public entry ──────────────────────────────────────────────────────────
    def recognize(self, image_bytes: bytes) -> dict:
        start = time.time()
        nparr = np.frombuffer(image_bytes, np.uint8)
        img   = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
        if img is None:
            return {"text":"","confidence":0,"cells":[],"error":"Cannot decode image"}

        gray, binary = self._preprocess(img)
        dots = self._find_dots(binary)

        if len(dots) < 1:
            return {"text":"","confidence":0,"cells":[],"dot_count":0,
                    "cell_count":0,"processing_ms":0,"words":0}

        # Single-cell ML path
        if len(dots) <= 6 and self.ml_clf is not None:
            text, conf = self._ml_single_cell(gray)
            if text:
                ms = round((time.time()-start)*1000)
                return {"text":text,"confidence":conf,"cells":[],
                        "dot_count":len(dots),"cell_count":1,
                        "processing_ms":ms,"words":1}

        cells  = self._extract_cells(dots)
        text, confidence, cell_results = self._decode(cells)

        ms = round((time.time()-start)*1000)
        return {
            "text": text,
            "confidence": round(confidence, 3),
            "cells": cell_results,
            "dot_count": len(dots),
            "cell_count": len(cells),
            "processing_ms": ms,
            "words": len(text.split()) if text.strip() else 0
        }

    # ── Preprocessing ─────────────────────────────────────────────────────────
    def _preprocess(self, img):
        # Auto-crop to the largest bright (paper/white) region if image is large
        # This handles screenshots where the dark UI surrounds the Braille paper
        img = self._autocrop_paper(img)

        gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
        clahe = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8, 8))
        enhanced = clahe.apply(gray)
        blur = cv2.GaussianBlur(enhanced, (3, 3), 0)
        _, binary = cv2.threshold(blur, 0, 255,
                                  cv2.THRESH_BINARY_INV + cv2.THRESH_OTSU)
        k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2, 2))
        binary = cv2.morphologyEx(binary, cv2.MORPH_OPEN, k)
        return gray, binary

    def _autocrop_paper(self, img):
        """
        If the image contains a bright white paper region surrounded by dark UI,
        crop to just the paper. Skips if image is already a clean document scan.
        """
        h, w = img.shape[:2]
        gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)

        # Find bright regions (paper is typically >200 brightness)
        _, bright = cv2.threshold(gray, 200, 255, cv2.THRESH_BINARY)
        contours, _ = cv2.findContours(bright, cv2.RETR_EXTERNAL,
                                        cv2.CHAIN_APPROX_SIMPLE)
        if not contours:
            return img

        largest = max(contours, key=cv2.contourArea)
        area = cv2.contourArea(largest)

        # Only crop if the bright region is:
        # - At least 5% of image (real paper, not a dot)
        # - At most 90% of image (not the whole image already)
        img_area = h * w
        if not (img_area * 0.05 < area < img_area * 0.90):
            return img

        x, y, bw, bh = cv2.boundingRect(largest)
        # Add small padding
        pad = 10
        x1 = max(0, x - pad)
        y1 = max(0, y - pad)
        x2 = min(w, x + bw + pad)
        y2 = min(h, y + bh + pad)
        return img[y1:y2, x1:x2]

    # ── Dot detection ─────────────────────────────────────────────────────────
    def _find_dots(self, binary):
        contours, _ = cv2.findContours(binary, cv2.RETR_EXTERNAL,
                                       cv2.CHAIN_APPROX_SIMPLE)
        if not contours:
            return []

        blobs = []
        for cnt in contours:
            area = cv2.contourArea(cnt)
            if area < 3:
                continue
            perim = cv2.arcLength(cnt, True)
            if perim == 0:
                continue
            circ = (4 * math.pi * area) / (perim ** 2)
            if circ < 0.25:
                continue
            M = cv2.moments(cnt)
            if M["m00"] == 0:
                continue
            cx = int(M["m10"] / M["m00"])
            cy = int(M["m01"] / M["m00"])
            blobs.append((cx, cy, area))

        if not blobs:
            return []

        med = np.median([b[2] for b in blobs])
        dots = [(b[0], b[1], math.sqrt(b[2]/math.pi))
                for b in blobs if med * 0.15 <= b[2] <= med * 6.0]
        return dots

    # ── KEY FIX: estimate spacing from nearest-neighbour distances ────────────
    def _estimate_dot_spacing(self, dots):
        """
        Compute median nearest-neighbour distance among all dots.
        This is robust regardless of dot radius.
        Works for both tiny digital dots and large embossed dots.
        """
        if len(dots) < 2:
            return 15.0   # safe fallback

        pts = np.array([[d[0], d[1]] for d in dots], dtype=float)
        # pairwise distances
        D = cdist(pts, pts)
        np.fill_diagonal(D, np.inf)
        nn_dists = D.min(axis=1)   # nearest neighbour for each dot

        # The median NN distance ≈ intra-cell dot spacing
        spacing = float(np.median(nn_dists))
        # Safety clamp
        return max(spacing, 5.0)

    # ── Cell extraction ───────────────────────────────────────────────────────
    def _extract_cells(self, dots):
        if not dots:
            return []

        # Estimate spacing from actual dot positions (not from radius!)
        spacing = self._estimate_dot_spacing(dots)

        # Cluster tolerance = 60% of spacing
        # (dots within same row/col will be < spacing apart;
        #  dots in next row will be ~spacing apart → use 0.75*spacing as cut)
        tol = spacing * 0.75

        ys = np.array([d[1] for d in dots], dtype=float)
        xs = np.array([d[0] for d in dots], dtype=float)

        # ── Cluster Y → dot-rows ──
        y_labels = self._cluster_1d(ys, tol)
        n_yrows  = max(y_labels) + 1

        row_mean_y = {}
        for i, lbl in enumerate(y_labels):
            row_mean_y.setdefault(lbl, []).append(ys[i])
        row_mean_y = {k: float(np.mean(v)) for k, v in row_mean_y.items()}
        sorted_yrows = sorted(row_mean_y, key=lambda r: row_mean_y[r])

        # ── Split Y-rows into Braille text lines ──
        # Inter-line gap is typically ≥ 2.5× intra-cell spacing
        braille_lines = []
        cur = [sorted_yrows[0]]
        for i in range(1, len(sorted_yrows)):
            gap = row_mean_y[sorted_yrows[i]] - row_mean_y[sorted_yrows[i-1]]
            if gap > spacing * 2.2:
                braille_lines.append(cur)
                cur = [sorted_yrows[i]]
            else:
                cur.append(sorted_yrows[i])
        braille_lines.append(cur)

        all_cells = []

        for line_rows in braille_lines:
            # Dots in this Braille line
            line_idx = [i for i, lbl in enumerate(y_labels) if lbl in line_rows]
            if not line_idx:
                continue

            lxs = xs[line_idx]
            lys = ys[line_idx]

            # Local row labels (0=top,1=mid,2=bot) within this line
            local_y_lbl = self._cluster_1d(lys, tol)
            unique_ly   = sorted(set(local_y_lbl))
            remap       = {old: new for new, old in enumerate(unique_ly)}
            local_rows  = [remap[local_y_lbl[i]] for i in range(len(line_idx))]

            # Cluster X → dot-columns
            x_labels = self._cluster_1d(lxs, tol)
            col_mean_x = {}
            for i, lbl in enumerate(x_labels):
                col_mean_x.setdefault(lbl, []).append(lxs[i])
            col_mean_x = {k: float(np.mean(v)) for k, v in col_mean_x.items()}
            sorted_xcols = sorted(col_mean_x, key=lambda c: col_mean_x[c])

            # ── Group X-columns into Braille cells (2 columns per cell) ──
            # Inter-cell X gap > 2× intra-cell X gap
            cell_groups = []
            cur_grp = [sorted_xcols[0]]
            for i in range(1, len(sorted_xcols)):
                gap = col_mean_x[sorted_xcols[i]] - col_mean_x[sorted_xcols[i-1]]
                if gap > spacing * 2.0:
                    cell_groups.append(cur_grp)
                    cur_grp = [sorted_xcols[i]]
                else:
                    cur_grp.append(sorted_xcols[i])
            cell_groups.append(cur_grp)

            # ── Build 6-bit pattern per cell ──
            for grp in cell_groups:
                left_col  = grp[0] if len(grp) >= 1 else None
                right_col = grp[1] if len(grp) >= 2 else None

                def has(row, col):
                    if col is None:
                        return False
                    return any(local_rows[i] == row and x_labels[i] == col
                               for i in range(len(line_idx)))

                bits = [
                    int(has(0, left_col)),
                    int(has(1, left_col)),
                    int(has(2, left_col)),
                    int(has(0, right_col)),
                    int(has(1, right_col)),
                    int(has(2, right_col)),
                ]
                pattern = "".join(str(b) for b in bits)

                cxv = [lxs[i] for i in range(len(line_idx)) if x_labels[i] in grp]
                cyv = [lys[i] for i in range(len(line_idx)) if x_labels[i] in grp]
                cx  = int(min(cxv)) if cxv else 0
                cy  = int(min(cyv)) if cyv else 0

                all_cells.append({"x": cx, "y": cy, "pattern": pattern, "dots": []})

        all_cells.sort(key=lambda c: (c["y"], c["x"]))
        return all_cells

    # ── 1-D clustering ────────────────────────────────────────────────────────
    def _cluster_1d(self, coords, tolerance):
        if len(coords) == 0:
            return []
        order  = np.argsort(coords)
        labels = np.zeros(len(coords), dtype=int)
        cluster = 0
        for k in range(1, len(order)):
            if coords[order[k]] - coords[order[k-1]] > tolerance:
                cluster += 1
            labels[order[k]] = cluster
        return labels.tolist()

    # ── ML single-cell path ───────────────────────────────────────────────────
    def _ml_single_cell(self, gray):
        try:
            h, w   = gray.shape
            my, mx = int(h*0.1), int(w*0.1)
            crop   = gray[my:h-my, mx:w-mx]
            rsz    = cv2.resize(crop, (self.ml_img_size, self.ml_img_size))
            _, bin_= cv2.threshold(rsz, 0, 255,
                                   cv2.THRESH_BINARY_INV + cv2.THRESH_OTSU)
            flat   = bin_.flatten().astype(float).reshape(1, -1)
            scaled = self.ml_scaler.transform(flat)
            enc    = self.ml_clf.predict(scaled)[0]
            char   = self.ml_le.inverse_transform([enc])[0]
            prob   = float(self.ml_clf.predict_proba(scaled).max())
            return str(char).lower(), prob
        except Exception:
            return "", 0.0

    # ── Pattern decode ────────────────────────────────────────────────────────
    def _decode(self, cells):
        if not cells:
            return "", 0.0, []

        letters      = self.patterns["letters"]
        numbers      = self.patterns["numbers"]
        punctuation  = self.patterns["punctuation"]
        contractions = self.patterns["contractions"]

        chars, results = [], []
        matched = 0
        capital_next = False
        number_mode  = False

        for cell in cells:
            p = cell["pattern"]

            if p == "000000":
                chars.append(" ")
                results.append({"pattern":p,"char":" ","confidence":1.0,
                                 "x":cell["x"],"y":cell["y"]})
                continue
            if p == "000001":
                capital_next = True; matched += 1
                results.append({"pattern":p,"char":"[CAP]","confidence":1.0,
                                 "x":cell["x"],"y":cell["y"]})
                continue
            if p == "001111":
                number_mode = True; matched += 1
                results.append({"pattern":p,"char":"[NUM]","confidence":1.0,
                                 "x":cell["x"],"y":cell["y"]})
                continue

            char, conf = "?", 0.1

            if number_mode and p in numbers:
                char, conf = numbers[p], 0.95
            elif p in letters:
                char, conf = letters[p], 0.92
                if capital_next:
                    char = char.upper()
                    capital_next = False
                    number_mode  = False
            elif p in contractions:
                char, conf = contractions[p], 0.88
            elif p in punctuation:
                char, conf = punctuation[p], 0.90
                number_mode = False

            if char != "?":
                matched += 1

            chars.append(char)
            results.append({"pattern":p,"char":char,"confidence":conf,
                             "x":cell["x"],"y":cell["y"]})

        text = "".join(chars).strip()
        overall = matched / len(cells) if cells else 0.0
        return text, overall, results