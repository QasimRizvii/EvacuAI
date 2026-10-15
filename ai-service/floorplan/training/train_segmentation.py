"""EvacuAI Floorplan Segmentation Training Pipeline.

Trains / evaluates a YOLO segmentation model (e.g. YOLOv8-seg / YOLO11-seg)
on the 5-class EvacuAI floorplan dataset (wall, room, door, window, stair).
"""

import os
import argparse
from typing import Optional, List
import torch
from ultralytics import YOLO


def get_default_device() -> str:
    """Automatically select CUDA GPU if available, else CPU."""
    return "0" if torch.cuda.is_available() else "cpu"


def train_floorplan_segmentation(
    dataset_yaml_path: Optional[str] = None,
    model_name: str = "yolov8n-seg.pt",
    epochs: int = 10,
    imgsz: int = 640,
    batch: int = 4,
    device: Optional[str] = None,
    workers: int = 0,
    project: Optional[str] = None,
    name: str = "baseline_10ep",
    plots: bool = True,
):
    """Execute training for floorplan segmentation."""
    if dataset_yaml_path is None:
        dataset_yaml_path = os.path.abspath(
            os.path.join(os.path.dirname(__file__), "..", "..", "datasets", "evacuai_floorplan", "dataset.yaml")
        )

    if project is None:
        project = os.path.abspath(
            os.path.join(os.path.dirname(__file__), "..", "..", "runs", "floorplan_segmentation")
        )

    if device is None:
        device = get_default_device()

    print(f"=== Starting Floorplan Segmentation Training ===")
    print(f"Model:        {model_name}")
    print(f"Dataset YAML: {dataset_yaml_path}")
    print(f"Device:       {device} ({'GPU' if device != 'cpu' else 'CPU'})")
    print(f"Epochs:       {epochs}")
    print(f"Image Size:   {imgsz}")
    print(f"Batch Size:   {batch}")
    print(f"Workers:      {workers}")
    print(f"Output Dir:   {project}/{name}\n")

    # 1. Load Pretrained Model
    model = YOLO(model_name)

    # 2. Execute Training
    results = model.train(
        data=dataset_yaml_path,
        epochs=epochs,
        imgsz=imgsz,
        batch=batch,
        device=device,
        workers=workers,
        project=project,
        name=name,
        plots=plots,
        save=True,
        verbose=True,
    )

    exp_dir = os.path.join(project, name)
    best_weights = os.path.join(exp_dir, "weights", "best.pt")

    print("\n=== Training Completed Successfully ===")
    print(f"Best checkpoint: {best_weights}")

    # 3. Post-Training Validation & Prediction on 5 Unseen Validation Samples
    run_validation_and_predictions(
        best_weights_path=best_weights,
        dataset_yaml_path=dataset_yaml_path,
        output_pred_dir=os.path.join(exp_dir, "predictions"),
        device=device,
        imgsz=imgsz,
        num_samples=5,
    )

    return results


def run_validation_and_predictions(
    best_weights_path: str,
    dataset_yaml_path: str,
    output_pred_dir: str,
    device: str = "cpu",
    imgsz: int = 640,
    num_samples: int = 5,
):
    """Run inference on sample validation images and save predictions."""
    if not os.path.exists(best_weights_path):
        print(f"Warning: Best weights not found at {best_weights_path}")
        return

    print("\n=== Running Validation & Inference on Validation Images ===")
    model = YOLO(best_weights_path)

    # Find validation images
    val_img_dir = os.path.join(
        os.path.dirname(dataset_yaml_path), "images", "val"
    )
    if not os.path.exists(val_img_dir):
        print(f"Validation image directory not found: {val_img_dir}")
        return

    os.makedirs(output_pred_dir, exist_ok=True)
    val_imgs = [os.path.join(val_img_dir, f) for f in os.listdir(val_img_dir) if f.endswith(('.png', '.jpg'))]
    sample_imgs = val_imgs[:num_samples]

    print(f"Predicting on {len(sample_imgs)} validation images...")
    for idx, img_path in enumerate(sample_imgs):
        results = model.predict(
            source=img_path,
            imgsz=imgsz,
            device=device,
            save=False,
            conf=0.25,
            verbose=False,
        )
        for r in results:
            out_fn = os.path.join(output_pred_dir, f"pred_{os.path.basename(img_path)}")
            r.save(filename=out_fn)
            print(f"  [{idx+1}/{len(sample_imgs)}] Saved prediction to {out_fn}")

    print(f"All predictions saved to: {output_pred_dir}")


def main():
    parser = argparse.ArgumentParser(description="Train EvacuAI Floorplan Segmentation Model")
    parser.add_argument("--data", type=str, default=None, help="Path to dataset.yaml")
    parser.add_argument("--model", type=str, default="yolov8n-seg.pt", help="Pretrained model name/weights")
    parser.add_argument("--epochs", type=int, default=10, help="Number of training epochs")
    parser.add_argument("--imgsz", type=int, default=640, help="Image resolution")
    parser.add_argument("--batch", type=int, default=4, help="Batch size")
    parser.add_argument("--device", type=str, default=None, help="Device ('cpu', '0', '1', etc.)")
    parser.add_argument("--workers", type=int, default=0, help="DataLoader worker processes")
    parser.add_argument("--project", type=str, default=None, help="Project directory")
    parser.add_argument("--name", type=str, default="baseline_10ep", help="Experiment name")

    args = parser.parse_args()

    train_floorplan_segmentation(
        dataset_yaml_path=args.data,
        model_name=args.model,
        epochs=args.epochs,
        imgsz=args.imgsz,
        batch=args.batch,
        device=args.device,
        workers=args.workers,
        project=args.project,
        name=args.name,
    )


if __name__ == "__main__":
    main()
