"""
BrailleVision AI - Train ML Classifier
Uses scikit-learn MLP on 28x28 or 50x50 Braille cell images.

Usage:
    python train_model.py --data_dir "path/to/dataset"

Dataset folder structure expected:
    dataset/
        a/  image1.png  image2.png ...
        b/  ...
        c/  ...
    OR flat with filename starting with the letter:
        a_whs_01.png, b_rot_03.png ...
"""

import os, sys, argparse, json
import numpy as np
import cv2
from pathlib import Path

def load_images(data_dir, img_size=50):
    X, y = [], []
    data_dir = Path(data_dir)

    # Try folder-per-letter structure first
    folder_mode = any(
        (data_dir / letter).is_dir()
        for letter in "abcdefghijklmnopqrstuvwxyz"
    )

    if folder_mode:
        print("📁 Folder-per-letter mode detected")
        for letter in "abcdefghijklmnopqrstuvwxyz":
            folder = data_dir / letter
            if not folder.exists():
                folder = data_dir / letter.upper()
            if not folder.exists():
                continue
            for img_path in folder.glob("*.*"):
                img = cv2.imread(str(img_path), cv2.IMREAD_GRAYSCALE)
                if img is None:
                    continue
                img = cv2.resize(img, (img_size, img_size))
                _, binary = cv2.threshold(img, 0, 255,
                    cv2.THRESH_BINARY_INV + cv2.THRESH_OTSU)
                X.append(binary.flatten())
                y.append(letter.lower())
    else:
        print("📄 Flat file mode detected (filename starts with letter)")
        for img_path in data_dir.glob("**/*.*"):
            name = img_path.stem.lower()
            if not name or not name[0].isalpha():
                continue
            letter = name[0]
            img = cv2.imread(str(img_path), cv2.IMREAD_GRAYSCALE)
            if img is None:
                continue
            img = cv2.resize(img, (img_size, img_size))
            _, binary = cv2.threshold(img, 0, 255,
                cv2.THRESH_BINARY_INV + cv2.THRESH_OTSU)
            X.append(binary.flatten())
            y.append(letter)

    return np.array(X, dtype=np.float32), np.array(y)


def train(data_dir, out_path, img_size=50, augment=2):
    print(f"📦 Loading images from: {data_dir}")
    X, y = load_images(data_dir, img_size)

    if len(X) == 0:
        print("❌ No images found. Check --data_dir path.")
        sys.exit(1)

    print(f"✅ Loaded {len(X)} images, {len(set(y))} classes")

    from sklearn.neural_network import MLPClassifier
    from sklearn.preprocessing import StandardScaler, LabelEncoder
    from sklearn.model_selection import train_test_split
    from sklearn.metrics import accuracy_score
    import joblib

    le = LabelEncoder()
    y_enc = le.fit_transform(y)

    X_train, X_test, y_train, y_test = train_test_split(
        X, y_enc, test_size=0.15, random_state=42, stratify=y_enc
    )

    scaler = StandardScaler()
    X_train = scaler.fit_transform(X_train)
    X_test  = scaler.transform(X_test)

    print("🧠 Training MLP classifier (this takes ~1 minute)...")
    clf = MLPClassifier(
        hidden_layer_sizes=(1024, 512, 256),
        activation="relu",
        max_iter=200,
        random_state=42,
        verbose=True,
        early_stopping=True,
        validation_fraction=0.1
    )
    clf.fit(X_train, y_train)

    acc = accuracy_score(y_test, clf.predict(X_test))
    print(f"✅ Test accuracy: {acc*100:.1f}%")

    bundle = {
        "clf": clf,
        "scaler": scaler,
        "label_encoder": le,
        "img_size": img_size,
        "classes": le.classes_.tolist(),
        "accuracy": acc
    }

    out_path = Path(out_path)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    joblib.dump(bundle, out_path)
    print(f"💾 Model saved to: {out_path}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--data_dir", required=True,
                        help="Path to dataset folder")
    parser.add_argument("--out", default="../models/braille_classifier.pkl",
                        help="Output path for model")
    parser.add_argument("--size", type=int, default=50,
                        help="Image resize dimension (default 50)")
    args = parser.parse_args()

    train(args.data_dir, args.out, args.size)
