from ultralytics import YOLO

model = YOLO(r"runs\segment\runs\finetune_1024_smallobj\run1\weights\best.pt")

model.train(
    data=r"datasets\evacuai_floorplan_tiles_v2\dataset.yaml",
    epochs=10,
    imgsz=896,
    batch=1,
    device=0,
    workers=0,
    amp=True,
    optimizer="auto",
    lr0=0.001,
    lrf=0.01,
    patience=10,
    project=r"runs\finetune_tiles",
    name="clean_896",
    exist_ok=False,
    pretrained=True,
    seed=0,
    deterministic=True,
    plots=True,
    val=True,
)
