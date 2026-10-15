"""EvacuAI Floorplan Dataset Validator.

Audits the generated dataset for:
- Total images and annotations by split
- Class distribution across all 5 classes (wall, room, door, window, stair)
- Geometry validity (zero-area polygons, out-of-bounds coordinates, invalid points)
- Train/Val/Test data leakage
- Missing images or annotation references
"""

import os
import json
from typing import Dict, Any
from collections import defaultdict
from PIL import Image


class FloorplanDatasetValidator:
    """Performs rigorous verification on the generated EvacuAI floorplan dataset."""

    def __init__(self, dataset_dir: str):
        self.dataset_dir = os.path.abspath(dataset_dir)
        self.results: Dict[str, Any] = {}

    def validate(self) -> Dict[str, Any]:
        """Execute full dataset validation."""
        stats = {
            'splits': {},
            'class_distribution': defaultdict(int),
            'images_containing_class': defaultdict(int),
            'total_images': 0,
            'total_annotations': 0,
            'invalid_polygons': 0,
            'zero_area_polygons': 0,
            'out_of_bounds_coordinates': 0,
            'missing_images': 0,
            'missing_annotations': 0,
            'duplicate_samples': 0,
            'leakage_detected': False,
            'integrity_pass': True
        }

        seen_image_hashes = set()
        building_splits = defaultdict(set)

        for split in ['train', 'val', 'test']:
            ann_file = os.path.join(self.dataset_dir, 'annotations', f"{split}.json")
            img_dir = os.path.join(self.dataset_dir, 'images', split)
            lbl_dir = os.path.join(self.dataset_dir, 'labels', split)

            if not os.path.exists(ann_file):
                continue

            with open(ann_file, 'r') as f:
                coco = json.load(f)

            imgs = coco.get('images', [])
            anns = coco.get('annotations', [])

            split_stats = {
                'images': len(imgs),
                'annotations': len(anns),
                'classes': defaultdict(int)
            }

            img_id_map = {im['id']: im for im in imgs}
            img_classes = defaultdict(set)

            # 1. Verify images on disk
            for im in imgs:
                img_path = os.path.join(img_dir, im['file_name'])
                if not os.path.exists(img_path):
                    stats['missing_images'] += 1
                else:
                    # Check dimensions
                    with Image.open(img_path) as pil_im:
                        w, h = pil_im.size
                        if w != im['width'] or h != im['height']:
                            stats['invalid_polygons'] += 1

                # Check building-level split leakage
                bldg_id = im.get('building_id', '')
                if bldg_id:
                    building_splits[bldg_id].add(split)

            # 2. Verify annotations and geometry
            for ann in anns:
                cat_id = ann.get('category_id')
                cat_name = {0: 'wall', 1: 'room', 2: 'door', 3: 'window', 4: 'stair'}.get(cat_id, 'unknown')
                stats['class_distribution'][cat_name] += 1
                split_stats['classes'][cat_name] += 1

                im_info = img_id_map.get(ann['image_id'])
                if not im_info:
                    stats['missing_annotations'] += 1
                    continue

                img_classes[im_info['id']].add(cat_name)

                # Validate area
                area = ann.get('area', 0)
                if area <= 0:
                    stats['zero_area_polygons'] += 1

                # Validate polygon bounds
                segs = ann.get('segmentation', [])
                for seg in segs:
                    if len(seg) < 6:
                        stats['invalid_polygons'] += 1
                    xs = seg[0::2]
                    ys = seg[1::2]
                    for x in xs:
                        if x < 0 or x > im_info['width']:
                            stats['out_of_bounds_coordinates'] += 1
                    for y in ys:
                        if y < 0 or y > im_info['height']:
                            stats['out_of_bounds_coordinates'] += 1

            for im_id, cls_set in img_classes.items():
                for c in cls_set:
                    stats['images_containing_class'][c] += 1

            stats['splits'][split] = split_stats
            stats['total_images'] += len(imgs)
            stats['total_annotations'] += len(anns)

        # 3. Check Data Leakage across splits
        leakage_buildings = [b for b, splits in building_splits.items() if len(splits) > 1]
        if leakage_buildings:
            stats['leakage_detected'] = True
            stats['integrity_pass'] = False

        if stats['missing_images'] > 0 or stats['zero_area_polygons'] > 0 or stats['invalid_polygons'] > 0:
            stats['integrity_pass'] = False

        self.results = stats
        return stats


def run_validation():
    dataset_path = os.path.join(os.path.dirname(__file__), '..', '..', 'datasets', 'evacuai_floorplan')
    validator = FloorplanDatasetValidator(dataset_path)
    res = validator.validate()

    print("=== EVACUAI DATASET VALIDATION REPORT ===\n")
    print(f"Total Images: {res['total_images']}")
    for split, s in res['splits'].items():
        print(f"  {split.capitalize():<10}: {s['images']} images, {s['annotations']} annotations")
    
    print(f"\nTotal Annotations: {res['total_annotations']}")
    print("\nClass Distribution:")
    for cat in ['wall', 'room', 'door', 'window', 'stair']:
        cnt = res['class_distribution'][cat]
        pct = (cnt / res['total_annotations'] * 100) if res['total_annotations'] else 0
        img_cnt = res['images_containing_class'][cat]
        print(f"  {cat:<8}: {cnt:7d} annotations ({pct:5.2f}%) in {img_cnt} images")

    print("\nIntegrity Checks:")
    print(f"  Invalid Polygons:          {res['invalid_polygons']}")
    print(f"  Zero-Area Polygons:        {res['zero_area_polygons']}")
    print(f"  Out-of-Bounds Coordinates: {res['out_of_bounds_coordinates']}")
    print(f"  Missing Images:            {res['missing_images']}")
    print(f"  Missing Annotations:       {res['missing_annotations']}")
    print(f"  Split Leakage Detected:    {'YES (FAIL)' if res['leakage_detected'] else 'NO (PASS)'}")
    print(f"  Overall Dataset Integrity: {'PASS' if res['integrity_pass'] else 'FAIL'}")

    return res


if __name__ == '__main__':
    run_validation()
