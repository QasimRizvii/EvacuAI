"""Dataset Visualizer.

Renders colored polygon segmentation overlays on top of floorplan images
for visual inspection and quality validation across train, validation, and test splits.
"""

import os
import json
from typing import Dict, List, Tuple
from PIL import Image, ImageDraw, ImageFont


CLASS_COLORS = {
    0: (255, 59, 48, 120),    # wall: Red
    1: (0, 122, 255, 60),     # room: Soft Blue
    2: (52, 199, 89, 180),    # door: Bright Green
    3: (90, 200, 250, 160),   # window: Cyan
    4: (255, 149, 0, 180),    # stair: Amber Orange
}

CLASS_OUTLINES = {
    0: (255, 59, 48, 255),
    1: (0, 122, 255, 200),
    2: (52, 199, 89, 255),
    3: (90, 200, 250, 255),
    4: (255, 149, 0, 255),
}

CLASS_NAMES = {
    0: 'wall',
    1: 'room',
    2: 'door',
    3: 'window',
    4: 'stair'
}


def render_overlay(
    image_path: str,
    annotations: List[Dict],
    output_path: str,
):
    """Render semi-transparent polygon segmentation masks onto floorplan image."""
    base_im = Image.open(image_path).convert('RGBA')
    overlay = Image.new('RGBA', base_im.size, (0, 0, 0, 0))
    draw = ImageDraw.Draw(overlay)

    for ann in annotations:
        cid = ann['category_id']
        fill_col = CLASS_COLORS.get(cid, (200, 200, 200, 100))
        outline_col = CLASS_OUTLINES.get(cid, (255, 255, 255, 255))

        for seg in ann['segmentation']:
            if len(seg) >= 6:
                pts = list(zip(seg[0::2], seg[1::2]))
                draw.polygon(pts, fill=fill_col, outline=outline_col)

    # Composite overlay onto base image
    combined = Image.alpha_composite(base_im, overlay).convert('RGB')
    combined.save(output_path)


def generate_visualizations(
    dataset_dir: str,
    train_count: int = 5,
    val_count: int = 3,
    test_count: int = 3,
):
    """Generate visual overlay samples for train, val, and test splits."""
    vis_dir = os.path.join(dataset_dir, 'visualizations')
    os.makedirs(vis_dir, exist_ok=True)

    counts = {'train': train_count, 'val': val_count, 'test': test_count}
    generated = 0

    for split, target_num in counts.items():
        ann_file = os.path.join(dataset_dir, 'annotations', f"{split}.json")
        img_dir = os.path.join(dataset_dir, 'images', split)

        if not os.path.exists(ann_file):
            continue

        with open(ann_file, 'r') as f:
            coco = json.load(f)

        # Group annotations by image
        img_anns = {}
        for a in coco['annotations']:
            img_anns.setdefault(a['image_id'], []).append(a)

        # Select samples that contain multiple classes (including stairs/doors)
        sorted_imgs = sorted(
            coco['images'],
            key=lambda im: len(set(a['category_id'] for a in img_anns.get(im['id'], []))),
            reverse=True
        )

        for im_info in sorted_imgs[:target_num]:
            src_p = os.path.join(img_dir, im_info['file_name'])
            dst_p = os.path.join(vis_dir, f"{split}_{im_info['file_name']}")
            anns = img_anns.get(im_info['id'], [])

            if os.path.exists(src_p):
                render_overlay(src_p, anns, dst_p)
                generated += 1
                classes_present = sorted(list(set(CLASS_NAMES[a['category_id']] for a in anns)))
                print(f"Rendered [{split}] {im_info['file_name']} -> {dst_p} (Classes: {classes_present})")

    print(f"\nGenerated {generated} visual overlay samples under {vis_dir}")
    return generated


if __name__ == '__main__':
    dataset_path = os.path.join(os.path.dirname(__file__), '..', '..', 'datasets', 'evacuai_floorplan')
    generate_visualizations(dataset_path)
