from pathlib import Path
from PIL import Image

p = Path("datasets/evacuai_floorplan_tiles_v2")
print("YAML exists:", (p / "dataset.yaml").exists())

for split in ["train", "val"]:
    d = p / "images" / split
    l = p / "labels" / split
    ims = list(d.glob("*.png"))
    labs = list(l.glob("*.txt"))

    image_stems = {x.stem for x in ims}
    label_stems = {x.stem for x in labs}

    badsize = badcoord = badclass = 0

    for im in ims:
        try:
            with Image.open(im) as z:
                if z.size != (1024, 1024):
                    badsize += 1
        except Exception:
            badsize += 1

    for f in labs:
        for line in f.read_text().splitlines():
            try:
                v = line.split()
                nums = list(map(float, v))
                c = nums[0]
                coords = nums[1:]

                if c not in range(5):
                    badclass += 1

                if len(coords) < 6 or len(coords) % 2 or any(
                    x < 0 or x > 1 for x in coords
                ):
                    badcoord += 1
            except Exception:
                badcoord += 1

    print(
        split,
        "images=", len(ims),
        "labels=", len(labs),
        "missing_labels=", len(image_stems - label_stems),
        "orphan_labels=", len(label_stems - image_stems),
        "bad_image_size=", badsize,
        "bad_class=", badclass,
        "bad_coordinates_or_lines=", badcoord,
    )
