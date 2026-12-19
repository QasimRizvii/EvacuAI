from pathlib import Path
from PIL import Image
import numpy as np
import yaml

SRC = Path(r"datasets\evacuai_floorplan")
DST = Path(r"datasets\evacuai_floorplan_tiles")

TILE = 1024
STRIDE = 768
MIN_AREA = 0.5  # pixel^2

def clean_polygon(poly):
    """Remove consecutive duplicate points."""
    if len(poly) < 3:
        return poly

    out = [poly[0]]
    for p in poly[1:]:
        if not np.allclose(p, out[-1], atol=1e-6):
            out.append(p)

    if len(out) > 1 and np.allclose(out[0], out[-1], atol=1e-6):
        out.pop()

    return np.asarray(out, dtype=np.float32)

def polygon_area(poly):
    if len(poly) < 3:
        return 0.0
    x = poly[:, 0]
    y = poly[:, 1]
    return abs(0.5 * np.sum(x * np.roll(y, -1) - y * np.roll(x, -1)))

def clip_edge(poly, axis, value, keep_greater):
    if len(poly) == 0:
        return poly

    result = []

    def inside(p):
        return p[axis] >= value if keep_greater else p[axis] <= value

    for i in range(len(poly)):
        current = poly[i]
        previous = poly[i - 1]

        cur_in = inside(current)
        prev_in = inside(previous)

        if cur_in and prev_in:
            result.append(current)

        elif prev_in and not cur_in:
            d = current - previous
            if abs(d[axis]) > 1e-12:
                t = (value - previous[axis]) / d[axis]
                result.append(previous + t * d)

        elif not prev_in and cur_in:
            d = current - previous
            if abs(d[axis]) > 1e-12:
                t = (value - previous[axis]) / d[axis]
                result.append(previous + t * d)
            result.append(current)

    return np.asarray(result, dtype=np.float32)

def clip_polygon(poly, xmin, ymin, xmax, ymax):
    poly = clip_edge(poly, 0, xmin, True)
    poly = clip_edge(poly, 0, xmax, False)
    poly = clip_edge(poly, 1, ymin, True)
    poly = clip_edge(poly, 1, ymax, False)
    return clean_polygon(poly)

def positions(length):
    if length <= TILE:
        return [0]

    vals = list(range(0, length - TILE + 1, STRIDE))
    last = length - TILE

    if vals[-1] != last:
        vals.append(last)

    return vals

def load_annotations(label_path, W, H):
    anns = []

    if not label_path.exists():
        return anns

    for raw in label_path.read_text(errors="ignore").splitlines():
        parts = raw.split()

        if len(parts) < 7:
            continue

        try:
            cls = int(float(parts[0]))
            coords = np.asarray(
                [float(x) for x in parts[1:]],
                dtype=np.float32
            ).reshape(-1, 2)
        except Exception:
            continue

        if len(coords) < 3:
            continue

        # Normalized YOLO polygon -> source image pixels.
        coords[:, 0] *= W
        coords[:, 1] *= H

        anns.append((cls, coords))

    return anns

def make_split(split):
    src_images = SRC / "images" / split
    src_labels = SRC / "labels" / split
    dst_images = DST / "images" / split
    dst_labels = DST / "labels" / split

    image_files = sorted(src_images.glob("*.png"))

    total_tiles = 0
    total_labels = 0
    clipped_labels = 0
    dropped_fragments = 0

    for n, img_path in enumerate(image_files, 1):
        label_path = src_labels / f"{img_path.stem}.txt"

        with Image.open(img_path) as im:
            im = im.convert("RGB")
            W, H = im.size

            anns = load_annotations(label_path, W, H)

            xs = positions(W)
            ys = positions(H)

            for tx in xs:
                for ty in ys:
                    tx2 = min(tx + TILE, W)
                    ty2 = min(ty + TILE, H)

                    tile_w = tx2 - tx
                    tile_h = ty2 - ty

                    out_lines = []

                    for cls, poly in anns:
                        before_area = polygon_area(poly)

                        clipped = clip_polygon(
                            poly,
                            tx, ty, tx2, ty2
                        )

                        if len(clipped) < 3:
                            continue

                        area = polygon_area(clipped)

                        if area <= MIN_AREA:
                            dropped_fragments += 1
                            continue

                        was_clipped = (
                            len(clipped) != len(poly)
                            or not np.allclose(clipped, poly, atol=1e-5)
                        )

                        if was_clipped:
                            clipped_labels += 1

                        # Convert clipped polygon to tile-normalized coordinates.
                        norm = clipped.copy()
                        norm[:, 0] = (norm[:, 0] - tx) / tile_w
                        norm[:, 1] = (norm[:, 1] - ty) / tile_h

                        norm = np.clip(norm, 0.0, 1.0)

                        values = [str(cls)]
                        for x, y in norm:
                            values.append(f"{x:.8f}")
                            values.append(f"{y:.8f}")

                        out_lines.append(" ".join(values))

                    # Don't create completely empty tiles.
                    if not out_lines:
                        continue

                    tile_name = f"{img_path.stem}__x{tx}_y{ty}"

                    # Crop tile.
                    tile_img = im.crop((tx, ty, tx2, ty2))

                    # Keep all tiles at 1024x1024 by padding edge tiles.
                    if tile_w != TILE or tile_h != TILE:
                        padded = Image.new("RGB", (TILE, TILE), (255, 255, 255))
                        padded.paste(tile_img, (0, 0))
                        tile_img = padded

                    tile_img.save(dst_images / f"{tile_name}.png")
                    (dst_labels / f"{tile_name}.txt").write_text(
                        "\n".join(out_lines) + "\n"
                    )

                    total_tiles += 1
                    total_labels += len(out_lines)

        if n % 100 == 0 or n == len(image_files):
            print(
                f"{split}: {n}/{len(image_files)} source images | "
                f"tiles={total_tiles:,} | labels={total_labels:,}"
            )

    return {
        "source_images": len(image_files),
        "tiles": total_tiles,
        "labels": total_labels,
        "clipped": clipped_labels,
        "dropped_fragments": dropped_fragments,
    }

print("=" * 70)
print("CREATING TILED EVACUAI DATASET")
print(f"Tile: {TILE}x{TILE}")
print(f"Stride: {STRIDE}")
print("=" * 70)

train_stats = make_split("train")
val_stats = make_split("val")

dataset_yaml = {
    "path": str(DST.resolve()).replace("\\", "/"),
    "train": "images/train",
    "val": "images/val",
    "names": {
        0: "wall",
        1: "room",
        2: "door",
        3: "window",
        4: "stair",
    },
}

(DST / "dataset.yaml").write_text(
    yaml.safe_dump(dataset_yaml, sort_keys=False)
)

print()
print("=" * 70)
print("TILED DATASET COMPLETE")
print("=" * 70)

for split, stats in [("TRAIN", train_stats), ("VAL", val_stats)]:
    print(split)
    for k, v in stats.items():
        print(f"  {k}: {v:,}")

print()
print("dataset.yaml:")
print(DST / "dataset.yaml")
