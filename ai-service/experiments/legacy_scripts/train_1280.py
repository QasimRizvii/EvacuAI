from ultralytics import YOLO

model = YOLO(r"runs\segment\runs\finetune_1024_smallobj\run1\weights\best.pt")

model.train(
    data=r"datasets\evacuai_floorplan\dataset.yaml",
    epochs=30,
    imgsz=1280,
    batch=1,
    device=0,
    workers=0,
    amp=True,
    optimizer="auto",
    lr0=0.002,
    lrf=0.01,
    patience=100,
    project=r"runs\finetune_1280",
    name="run2",
    exist_ok=False,
    pretrained=True,
    seed=0,
    deterministic=True,
    plots=True,
    val=True
)
