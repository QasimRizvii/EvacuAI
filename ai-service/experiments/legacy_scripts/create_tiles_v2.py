from pathlib import Path
from PIL import Image
import numpy as np
import yaml

SRC = Path("datasets/evacuai_floorplan")
DST = Path("datasets/evacuai_floorplan_tiles_v2")
TILE = 1024
STRIDE = 768
MIN_AREA = 0.5

def polygon_area(poly):
    if len(poly) < 3:
        return 0.0
    x, y = poly[:, 0], poly[:, 1]
    return abs(0.5 * np.sum(x * np.roll(y, -1) - y * np.roll(x, -1)))

def clean_polygon(poly):
    if len(poly) < 3:
        return poly
    out = [poly[0]]
    for p in poly[1:]:
        if not np.allclose(p, out[-1], atol=1e-6):
            out.append(p)
    if len(out) > 1 and np.allclose(out[0], out[-1], atol=1e-6):
        out.pop()
    return np.asarray(out, dtype=np.float32)

def clip_edge(poly, axis, value, greater):
    if len(poly) == 0:
        return poly
    result = []

    def inside(p):
        return p[axis] >= value if greater else p[axis] <= value

    for i in range(len(poly)):
        cur, prev = poly[i], poly[i - 1]
        ci, pi = inside(cur), inside(prev)
        if ci and pi:
            result.append(cur)
        elif pi and not ci:
            d = cur - prev
            if abs(d[axis]) > 1e-12:
                t = (value - prev[axis]) / d[axis]
                result.append(prev + t * d)
        elif not pi and ci:
            d = cur - prev
            if abs(d[axis]) > 1e-12:
                t = (value - prev[axis]) / d[axis]
                result.append(prev + t * d)
            result.append(cur)
    return np.asarray(result, dtype=np.float32)

def clip_polygon(poly, x1, y1, x2, y2):
    poly = clip_edge(poly, 0, x1, True)
    poly = clip_edge(poly, 0, x2, False)
    poly = clip_edge(poly, 1, y1, True)
    poly = clip_edge(poly, 1, y2, False)
    return clean_polygon(poly)

def positions(length):
    if length <= TILE:
        return [0]
    vals = list(range(0, length - TILE + 1, STRIDE))
    last = length - TILE
    if vals[-1] != last:
        vals.append(last)
    return vals

def load_annotations(path, w, h):
    anns = []
    if not path.exists():
        return anns
    for raw in path.read_text(errors="ignore").splitlines():
        parts = raw.split()
        if len(parts) < 7:
            continue
        try:
            cls = int(float(parts[0]))
            coords = np.asarray(
                [float(v) for v in parts[1:]], dtype=np.float32
            ).reshape(-1, 2)
        except Exception:
            continue
        if len(coords) < 3:
            continue
        coords[:, 0] *= w
        coords[:, 1] *= h
        anns.append((cls, coords))
    return anns

def make_split(split):
    src_images = SRC / "images" / split
    src_labels = SRC / "labels" / split
    dst_images = DST / "images" / split
    dst_labels = DST / "labels" / split
    dst_images.mkdir(parents=True, exist_ok=True)
    dst_labels.mkdir(parents=True, exist_ok=True)

    images = sorted(src_images.glob("*.png"))
    tiles = labels_total = clipped_count = 0

    for n, image_path in enumerate(images, 1):
        label_path = src_labels / f"{image_path.stem}.txt"
        with Image.open(image_path) as im:
            im = im.convert("RGB")
            w, h = im.size
            anns = load_annotations(label_path, w, h)

            for tx in positions(w):
                for ty in positions(h):
                    tx2, ty2 = min(tx + TILE, w), min(ty + TILE, h)
                    out_lines = []

                    for cls, poly in anns:
                        clipped = clip_polygon(poly, tx, ty, tx2, ty2)
                        if len(clipped) < 3 or polygon_area(clipped) <= MIN_AREA:
                            continue

                        if len(clipped) != len(poly) or not np.allclose(
                            clipped, poly, atol=1e-5
                        ):
                            clipped_count += 1

                        # Normalize against the final 1024x1024 padded canvas.
                        norm = clipped.copy()
                        norm[:, 0] = (norm[:, 0] - tx) / TILE
                        norm[:, 1] = (norm[:, 1] - ty) / TILE
                        norm = np.clip(norm, 0.0, 1.0)

                        vals = [str(cls)]
                        for x, y in norm:
                            vals.extend((f"{x:.8f}", f"{y:.8f}"))
                        out_lines.append(" ".join(vals))

                    if not out_lines:
                        continue

                    name = f"{image_path.stem}__x{tx}_y{ty}"
                    crop = im.crop((tx, ty, tx2, ty2))
                    if crop.size != (TILE, TILE):
                        canvas = Image.new("RGB", (TILE, TILE), (255, 255, 255))
                        canvas.paste(crop, (0, 0))
                        crop = canvas

                    crop.save(dst_images / f"{name}.png")
                    (dst_labels / f"{name}.txt").write_text(
                        "\n".join(out_lines) + "\n"
                    )
                    tiles += 1
                    labels_total += len(out_lines)

        if n % 100 == 0 or n == len(images):
            print(f"{split}: {n}/{len(images)} images; {tiles} tiles")

    return len(images), tiles, labels_total, clipped_count

print("Building corrected tiles in:", DST.resolve())
train_stats = make_split("train")
val_stats = make_split("val")

config = {
    "path": str(DST.resolve()).replace("\\", "/"),
    "train": "images/train",
    "val": "images/val",
    "names": {
        0: "wall", 1: "room", 2: "door", 3: "window", 4: "stair"
    },
}
(DST / "dataset.yaml").write_text(yaml.safe_dump(config, sort_keys=False))

print("\nDONE")
print("Train (source images, tiles, annotations, clipped):", train_stats)
print("Val   (source images, tiles, annotations, clipped):", val_stats)
print("YAML:", DST / "dataset.yaml")
