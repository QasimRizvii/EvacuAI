"""Floor-plan recognition evaluation and benchmark harness scaffold.

Supports evaluating segmentation / detection outputs against annotated ground
truth from legally accessible architectural datasets:
  - CubiCasa5K (vector SVG walls, rooms, doors, windows, stairs)
  - RPLAN (residential layout masks; check dataset license terms)
  - Structured3D (rich 3D indoor layouts & semantics)

NOTE: This module does NOT claim any model has achieved target accuracy until
actual training and evaluation runs are executed and saved under `runs/`.
"""

from __future__ import annotations

from typing import Dict, List, Any


DATASET_CATALOG: List[Dict[str, str]] = [
    {
        "name": "CubiCasa5K",
        "modality": "2D SVG floor plans + raster PNG",
        "elements": "Walls, rooms, doors, windows, stairs, icons",
        "status": "local_copy_detected_in_workspace",
    },
    {
        "name": "RPLAN",
        "modality": "2D pixel-labeled residential layouts",
        "elements": "Rooms, walls, doors, front entrance",
        "status": "planned_evaluation",
    },
    {
        "name": "Structured3D",
        "modality": "Synthetic 3D indoor scenes + floor layouts",
        "elements": "3D walls, doors, windows, room semantics",
        "status": "planned_evaluation",
    },
]


def compute_precision_recall(tp: int, fp: int, fn: int) -> Dict[str, float]:
    """Compute standard precision, recall, and F1 metrics safely."""
    precision = tp / (tp + fp) if (tp + fp) > 0 else 0.0
    recall = tp / (tp + fn) if (tp + fn) > 0 else 0.0
    f1 = (2 * precision * recall / (precision + recall)) if (precision + recall) > 0 else 0.0
    return {
        "precision": round(precision, 4),
        "recall": round(recall, 4),
        "f1": round(f1, 4),
    }


def evaluate_predictions(ground_truth: List[Dict[str, Any]], predictions: List[Dict[str, Any]]) -> Dict[str, Any]:
    """Compare element counts by class as a lightweight baseline sanity check."""
    gt_counts: Dict[str, int] = {}
    pred_counts: Dict[str, int] = {}
    for item in ground_truth:
        key = str(item.get("type", "unknown"))
        gt_counts[key] = gt_counts.get(key, 0) + 1
    for item in predictions:
        key = str(item.get("type", "unknown"))
        pred_counts[key] = pred_counts.get(key, 0) + 1

    classes = sorted(set(gt_counts.keys()) | set(pred_counts.keys()))
    per_class = {}
    total_tp = total_fp = total_fn = 0

    for cls in classes:
        g = gt_counts.get(cls, 0)
        p = pred_counts.get(cls, 0)
        tp = min(g, p)
        fp = max(0, p - g)
        fn = max(0, g - p)
        total_tp += tp
        total_fp += fp
        total_fn += fn
        per_class[cls] = {"gt": g, "pred": p, **compute_precision_recall(tp, fp, fn)}

    return {
        "method": "class_count_baseline",
        "overall": compute_precision_recall(total_tp, total_fp, total_fn),
        "perClass": per_class,
        "datasets": DATASET_CATALOG,
        "note": "Use IoU matching from validation split once trained weights are evaluated.",
    }
