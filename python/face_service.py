"""Minimal face verification microservice.

Run:
  source ../.venv/bin/activate
  pip install -r requirements.txt
  python face_service.py
"""

import base64
import json
import os
from typing import Dict, List

import cv2
import face_recognition
import numpy as np
from flask import Flask, jsonify, request

app = Flask(__name__)

ENC_FILE = os.getenv("ENC_FILE", "encodings.json")
TOLERANCE = float(os.getenv("FACE_TOLERANCE", "0.5"))


def load_store() -> Dict[str, List[np.ndarray]]:
    if not os.path.exists(ENC_FILE):
        return {}
    with open(ENC_FILE, "r") as f:
        data = json.load(f)
    return {k: [np.array(v, dtype=np.float32) for v in encs] for k, encs in data.items()}


def save_store(store: Dict[str, List[np.ndarray]]) -> None:
    serial = {k: [enc.tolist() for enc in encs] for k, encs in store.items()}
    with open(ENC_FILE, "w") as f:
        json.dump(serial, f)


store = load_store()


def decode_image(data_url: str) -> np.ndarray:
    # Strip header if present
    payload = data_url.split(",", 1)[1] if "," in data_url else data_url
    img_bytes = base64.b64decode(payload)
    arr = np.frombuffer(img_bytes, np.uint8)
    bgr = cv2.imdecode(arr, cv2.IMREAD_COLOR)
    if bgr is None:
        raise ValueError("Unable to decode image")
    return cv2.cvtColor(bgr, cv2.COLOR_BGR2RGB)


def get_encoding(rgb: np.ndarray):
    boxes = face_recognition.face_locations(rgb, model="hog")
    if not boxes:
        return None, "No face detected"
    encs = face_recognition.face_encodings(rgb, boxes)
    if not encs:
        return None, "Failed to compute encoding"
    return encs[0], None


@app.post("/register")
def register():
    payload = request.get_json(force=True)
    name = payload.get("name", f"user-{len(store)+1}")
    image = payload.get("image")
    if not image:
        return jsonify({"error": "image required"}), 400
    try:
        rgb = decode_image(image)
        enc, err = get_encoding(rgb)
        if err:
            return jsonify({"error": err}), 400
        store.setdefault(name, []).append(enc)
        save_store(store)
        return jsonify({"ok": True, "name": name, "count": len(store[name])})
    except Exception as exc:
        return jsonify({"error": str(exc)}), 400


@app.post("/verify")
def verify():
    payload = request.get_json(force=True)
    image = payload.get("image")
    if not image:
        return jsonify({"error": "image required"}), 400
    if not store:
        return jsonify({"error": "no registered faces"}), 400
    try:
        rgb = decode_image(image)
        enc, err = get_encoding(rgb)
        if err:
          return jsonify({"error": err}), 400
        names = []
        distances = []
        for person, encs in store.items():
            matches = face_recognition.compare_faces(encs, enc, tolerance=TOLERANCE)
            dists = face_recognition.face_distance(encs, enc)
            if any(matches):
                names.append(person)
                distances.append(float(np.min(dists)))
        if not names:
            return jsonify({"match": None, "distance": None}), 404
        best_idx = int(np.argmin(distances))
        return jsonify({"match": names[best_idx], "distance": distances[best_idx]})
    except Exception as exc:
        return jsonify({"error": str(exc)}), 400


@app.get("/health")
def health():
    return jsonify({"status": "ok"})


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=8000, debug=False)
