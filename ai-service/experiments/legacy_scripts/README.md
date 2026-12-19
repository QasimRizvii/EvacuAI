# Legacy Training & Tiling Experiment Scripts

These 9 scripts were relocated from `ai-service/` root to keep production inference (`api/`, `evacuation/`, `floorplan_to_json/`) cleanly separated from historical YOLO segmentation experiments.

## Running Them
Run from inside `ai-service/` so relative `datasets/` and `runs/` paths resolve as originally written:

```powershell
cd ai-service
python experiments/legacy_scripts/summarize_runs.py
python experiments/legacy_scripts/verify_tiles.py
```

| Script | Purpose |
| --- | --- |
| `create_tiles.py` / `create_tiles_v2.py` | Slice floor-plan images + polygons into 1024px tiles |
| `verify_tiles.py` | Validate tiled image/label counts, sizes, and coordinates |
| `train_1280.py` | Fine-tune YOLO segmentation at 1280px |
| `train_tiles.py` | Fine-tune YOLO segmentation on tiled v2 dataset (1024px) |
| `train_tiles_896.py` / `train_tiles_clean_896.py` | Resume/clean YOLO training runs at 896px |
| `train_tiles_fast_optimized.py` | Memory-tuned 768px batch-2 training run |
| `summarize_runs.py` | Aggregate `results.csv` metrics across `runs/` |

> **Note:** No active application code imports these scripts; they are preserved for training reproducibility only.
