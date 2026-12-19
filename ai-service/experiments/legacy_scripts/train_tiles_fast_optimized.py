from ultralytics import YOLO
import torch

if __name__ == "__main__":
    if torch.cuda.is_available():
        torch.backends.cudnn.benchmark = True

    checkpoint = r"runs\segment\runs\finetune_1024_smallobj\run1\weights\best.pt"
    model = YOLO(checkpoint)

    model.train(
        data=r"datasets\evacuai_floorplan_tiles_v2\dataset.yaml",
        epochs=30,

        # GPU memory
        imgsz=768,
        batch=2,

        # CPU/RAM
        workers=4,
        cache=False,

        # Training
        amp=True,

        # Segmentation
        mask_ratio=2,
        overlap_mask=True,

        optimizer="AdamW",
        lr0=0.001,
        lrf=0.01,
        patience=15,

        project=r"runs\finetune_tiles",
        name="stable_768",
        exist_ok=True,

        pretrained=True,
        seed=42,
        deterministic=False,
        plots=True,
        val=True,
    )