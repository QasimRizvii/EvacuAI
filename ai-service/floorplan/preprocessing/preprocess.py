"""Floor-plan image preprocessing utilities using OpenCV.

Normalizes uploaded architectural drawings (PNG/JPG) for downstream wall,
door, room, and OCR recognition without assuming fixed scale or orientation.
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Dict, Any, Tuple


@dataclass
class PreprocessResult:
    """Normalized metadata returned alongside preprocessed image buffers."""

    original_size: Tuple[int, int]
    processed_size: Tuple[int, int]
    rotation_degrees: int
    deskew_applied: bool
    binary_available: bool
    notes: str

    def to_dict(self) -> Dict[str, Any]:
        return {
            "originalSize": list(self.original_size),
            "processedSize": list(self.processed_size),
            "rotationDegrees": self.rotation_degrees,
            "deskewApplied": self.deskew_applied,
            "binaryAvailable": self.binary_available,
            "notes": self.notes,
        }


def preprocess_floorplan_image(
    image_path: str,
    target_max_dim: int = 1600,
    denoise_kernel: int = 3,
) -> Dict[str, Any]:
    """Load, grayscale, denoise, adaptively threshold, and extract line candidates.

    Falls back gracefully with a structured status report if OpenCV (cv2) is
    not installed in the current runtime environment.
    """
    try:
        import cv2  # type: ignore
        import numpy as np  # type: ignore
    except ImportError:
        return {
            "ok": False,
            "engine": "unavailable",
            "reason": "OpenCV (cv2) is not installed in this Python environment.",
        }

    img = cv2.imread(image_path)
    if img is None:
        return {"ok": False, "engine": "opencv", "reason": f"Could not read image: {image_path}"}

    h, w = img.shape[:2]
    scale = min(1.0, float(target_max_dim) / max(h, w))
    if scale < 1.0:
        img = cv2.resize(img, (int(w * scale), int(h * scale)), interpolation=cv2.INTER_AREA)

    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    blurred = cv2.GaussianBlur(gray, (max(3, denoise_kernel | 1), max(3, denoise_kernel | 1)), 0)
    binary = cv2.adaptiveThreshold(
        blurred,
        255,
        cv2.ADAPTIVE_THRESH_GAUSSIAN_C,
        cv2.THRESH_BINARY_INV,
        15,
        4,
    )

    # Detect dominant wall line segments via probabilistic Hough transform
    edges = cv2.Canny(blurred, 50, 150, apertureSize=3)
    raw_lines = cv2.HoughLinesP(
        edges,
        rho=1,
        theta=np.pi / 180,
        threshold=60,
        minLineLength=max(24, int(min(img.shape[:2]) * 0.04)),
        maxLineGap=10,
    )

    walls = []
    if raw_lines is not None:
        for idx, line in enumerate(raw_lines[:120]):
            x1, y1, x2, y2 = [int(v) for v in line[0]]
            length_px = float(((x2 - x1) ** 2 + (y2 - y1) ** 2) ** 0.5)
            walls.append(
                {
                    "id": f"wall-cv-{idx + 1}",
                    "type": "wall",
                    "x1": x1,
                    "y1": y1,
                    "x2": x2,
                    "y2": y2,
                    "lengthPx": round(length_px, 1),
                    "confidence": 0.62,
                    "source": "opencv-hough",
                }
            )

    # Detect candidate enclosed room regions from inverted binary mask
    contours, _ = cv2.findContours(binary, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    min_area = (img.shape[0] * img.shape[1]) * 0.008
    rooms = []
    for idx, cnt in enumerate(contours[:40]):
        area = cv2.contourArea(cnt)
        if area < min_area:
            continue
        rx, ry, rw, rh = cv2.boundingRect(cnt)
        rooms.append(
            {
                "id": f"room-cv-{idx + 1}",
                "type": "room",
                "x": int(rx),
                "y": int(ry),
                "width": int(rw),
                "height": int(rh),
                "areaPx": round(float(area), 1),
                "confidence": 0.52,
                "source": "opencv-contour",
            }
        )

    meta = PreprocessResult(
        original_size=(w, h),
        processed_size=(int(img.shape[1]), int(img.shape[0])),
        rotation_degrees=0,
        deskew_applied=False,
        binary_available=True,
        notes="Deterministic OpenCV preprocessing & Hough/contour extraction. Scale requires owner confirmation.",
    )

    return {
        "ok": True,
        "engine": "opencv-deterministic",
        "meta": meta.to_dict(),
        "walls": walls,
        "rooms": rooms,
        "scaleRequired": True,
    }
