"""EvacuAI Complete Floorplan Dataset Generator.

Parses CubiCasa5K model.svg files to extract rich polygon segmentation annotations
for 5 target classes:
    0: wall
    1: room
    2: door
    3: window
    4: stair

Generates a standardized dataset structure with:
    - COCO Segmentation JSON (annotations/train.json, val.json, test.json)
    - YOLOv8-seg Normalized Polygon Labels (labels/train/, val/, test/)
    - Training Images (images/train/, val/, test/)
    - dataset.yaml configuration
    - conversion_report.json quality audit
"""

import os
import re
import json
import shutil
import xml.etree.ElementTree as ET
from typing import Dict, List, Tuple, Any, Optional
from collections import defaultdict
from PIL import Image


CLASS_MAPPING = {
    0: 'wall',
    1: 'room',
    2: 'door',
    3: 'window',
    4: 'stair',
}

CLASS_NAME_TO_ID = {v: k for k, v in CLASS_MAPPING.items()}


def parse_svg_points(pts_str: str) -> List[Tuple[float, float]]:
    """Parse SVG polygon points string into a list of (x, y) float coordinates."""
    tokens = re.findall(r'[-+]?(?:\d*\.\d+|\d+)', pts_str)
    coords = [float(t) for t in tokens]
    return list(zip(coords[0::2], coords[1::2]))


def calculate_polygon_area(pts: List[Tuple[float, float]]) -> float:
    """Calculate 2D polygon area using the Shoelace formula."""
    if len(pts) < 3:
        return 0.0
    n = len(pts)
    area = 0.0
    for i in range(n):
        j = (i + 1) % n
        area += pts[i][0] * pts[j][1]
        area -= pts[j][0] * pts[i][1]
    return abs(area) / 2.0


def calculate_bbox_from_points(pts: List[Tuple[float, float]]) -> Tuple[float, float, float, float]:
    """Calculate [x_min, y_min, width, height] from a list of points."""
    xs = [p[0] for p in pts]
    ys = [p[1] for p in pts]
    x_min, x_max = min(xs), max(xs)
    y_min, y_max = min(ys), max(ys)
    return x_min, y_min, max(0.0, x_max - x_min), max(0.0, y_max - y_min)


class FloorplanDatasetGenerator:
    """Extracts 5-class polygon annotations from CubiCasa5K SVGs into training formats."""

    def __init__(
        self,
        source_cubicasa_dir: str,
        output_dataset_dir: str,
        use_scaled_images: bool = False,
    ):
        self.source_dir = os.path.abspath(source_cubicasa_dir)
        self.output_dir = os.path.abspath(output_dataset_dir)
        self.use_scaled_images = use_scaled_images

        self.report = {
            'total_buildings_processed': 0,
            'total_floor_images_generated': 0,
            'annotations_by_split': defaultdict(int),
            'annotations_by_class': defaultdict(int),
            'images_by_split': defaultdict(int),
            'invalid_polygons_discarded': 0,
            'missing_image_files': 0,
            'parsing_failures': 0,
            'failed_files': []
        }

    def setup_directories(self):
        """Create clean target dataset directories."""
        for split in ['train', 'val', 'test']:
            os.makedirs(os.path.join(self.output_dir, 'images', split), exist_ok=True)
            os.makedirs(os.path.join(self.output_dir, 'labels', split), exist_ok=True)
            os.makedirs(os.path.join(self.output_dir, 'annotations'), exist_ok=True)

    def classify_element(self, cls: str) -> Optional[int]:
        """Classify SVG class attribute into EvacuAI class ID."""
        if not cls:
            return None
        if cls == 'Wall' or cls.startswith('Wall ') or ' Wall ' in cls:
            return 0  # wall
        if cls.startswith('Space ') or cls == 'Space':
            return 1  # room
        if cls.startswith('Door ') or cls == 'Door' or cls == 'Doors':
            return 2  # door
        if cls.startswith('Window ') or cls == 'Window':
            return 3  # window
        if cls.startswith('Stairs') or cls.startswith('Flight') or cls.startswith('Steps') or 'Stair' in cls:
            return 4  # stair
        return None

    def extract_floor_polygons(
        self,
        floor_elem: ET.Element,
        img_w: float,
        img_h: float,
        svg_w: float,
        svg_h: float,
    ) -> List[Dict[str, Any]]:
        """Extract validated polygons for a specific floor group."""
        annotations = []
        
        # Scaling ratios between SVG coordinate system and target image
        scale_x = img_w / svg_w if svg_w > 0 else 1.0
        scale_y = img_h / svg_h if svg_h > 0 else 1.0

        for elem in floor_elem.iter():
            cls = elem.attrib.get('class', '')
            class_id = self.classify_element(cls)
            if class_id is None:
                continue

            for poly in elem.iter('{http://www.w3.org/2000/svg}polygon'):
                pts_raw = parse_svg_points(poly.attrib.get('points', ''))
                if len(pts_raw) < 3:
                    self.report['invalid_polygons_discarded'] += 1
                    continue

                # Scale coordinates to image pixel dimensions
                pts_scaled = [(p[0] * scale_x, p[1] * scale_y) for p in pts_raw]

                # Validate area
                area = calculate_polygon_area(pts_scaled)
                if area < 1.0:
                    self.report['invalid_polygons_discarded'] += 1
                    continue

                # Clip slightly out-of-bounds coordinates to image boundaries
                pts_clipped = [
                    (max(0.0, min(img_w, p[0])), max(0.0, min(img_h, p[1])))
                    for p in pts_scaled
                ]

                x, y, w, h = calculate_bbox_from_points(pts_clipped)
                if w < 1.0 or h < 1.0:
                    self.report['invalid_polygons_discarded'] += 1
                    continue

                flat_poly = [coord for pt in pts_clipped for coord in pt]
                norm_poly = [
                    (pt[0] / img_w, pt[1] / img_h)
                    for pt in pts_clipped
                ]

                annotations.append({
                    'class_id': class_id,
                    'class_name': CLASS_MAPPING[class_id],
                    'polygon': flat_poly,
                    'normalized_polygon': norm_poly,
                    'bbox': [round(x, 2), round(y, 2), round(w, 2), round(h, 2)],
                    'area': round(area, 2)
                })

        return annotations

    def process_building(
        self,
        building_rel_path: str,
        split: str,
        coco_records: Dict[str, Any],
        global_ann_id: int,
    ) -> int:
        """Process a single building directory and generate image and label records."""
        clean_rel = building_rel_path.strip().strip('/\\')
        bldg_dir = os.path.join(self.source_dir, clean_rel)

        if not os.path.exists(bldg_dir):
            self.report['missing_image_files'] += 1
            return global_ann_id

        svg_path = os.path.join(bldg_dir, 'model.svg')
        if not os.path.exists(svg_path):
            return global_ann_id

        try:
            tree = ET.parse(svg_path)
            root = tree.getroot()
        except Exception as exc:
            self.report['parsing_failures'] += 1
            self.report['failed_files'].append({'path': svg_path, 'error': str(exc)})
            return global_ann_id

        # Determine SVG dimensions from viewBox or width/height
        vb = root.attrib.get('viewBox', '').split()
        if len(vb) >= 4:
            svg_w, svg_h = float(vb[2]), float(vb[3])
        else:
            svg_w = float(root.attrib.get('width', 1000.0))
            svg_h = float(root.attrib.get('height', 1000.0))

        # Find all Floor groups
        floor_groups = {}
        for g in root.iter('{http://www.w3.org/2000/svg}g'):
            cls = g.attrib.get('class', '')
            if 'Floorplan Floor-' in cls:
                f_num = cls.split('Floorplan Floor-')[-1].strip()
                floor_groups[f_num] = g

        if not floor_groups:
            # Single floor default
            floor_groups['1'] = root

        # Match floor images (F1_original.png, F2_original.png, ...)
        building_id = os.path.basename(clean_rel)

        for f_num, f_elem in floor_groups.items():
            img_filename = f"F{f_num}_{'scaled' if self.use_scaled_images else 'original'}.png"
            src_img_path = os.path.join(bldg_dir, img_filename)

            if not os.path.exists(src_img_path):
                # Fallback to F1_original if naming differs
                fallback_name = 'F1_original.png' if not self.use_scaled_images else 'F1_scaled.png'
                src_img_path = os.path.join(bldg_dir, fallback_name)
                if not os.path.exists(src_img_path):
                    continue

            # Read image dimensions
            try:
                with Image.open(src_img_path) as im:
                    img_w, img_h = im.size
            except Exception:
                continue

            # Target output file names
            sample_id = f"{building_id}_F{f_num}"
            dst_img_name = f"{sample_id}.png"
            dst_img_path = os.path.join(self.output_dir, 'images', split, dst_img_name)
            dst_txt_path = os.path.join(self.output_dir, 'labels', split, f"{sample_id}.txt")

            # Copy image file
            if not os.path.exists(dst_img_path):
                shutil.copyfile(src_img_path, dst_img_path)

            # Extract annotations
            anns = self.extract_floor_polygons(f_elem, img_w, img_h, svg_w, svg_h)
            if not anns:
                continue

            # 1. Write YOLO segmentation label file
            with open(dst_txt_path, 'w') as f_txt:
                for a in anns:
                    poly_str = ' '.join(f"{p[0]:.6f} {p[1]:.6f}" for p in a['normalized_polygon'])
                    f_txt.write(f"{a['class_id']} {poly_str}\n")

            # 2. Add to COCO records
            img_id = len(coco_records['images']) + 1
            coco_records['images'].append({
                'id': img_id,
                'file_name': dst_img_name,
                'width': img_w,
                'height': img_h,
                'building_id': building_id,
                'floor': int(f_num) if f_num.isdigit() else 1
            })

            for a in anns:
                global_ann_id += 1
                coco_records['annotations'].append({
                    'id': global_ann_id,
                    'image_id': img_id,
                    'category_id': a['class_id'],
                    'segmentation': [a['polygon']],
                    'bbox': a['bbox'],
                    'area': a['area'],
                    'iscrowd': 0
                })
                self.report['annotations_by_split'][split] += 1
                self.report['annotations_by_class'][a['class_name']] += 1

            self.report['images_by_split'][split] += 1
            self.report['total_floor_images_generated'] += 1

        self.report['total_buildings_processed'] += 1
        return global_ann_id

    def generate(self, max_per_split: Optional[int] = None):
        """Execute full dataset generation across train, val, and test splits."""
        self.setup_directories()

        categories = [
            {'id': cid, 'name': cname, 'supercategory': 'architectural'}
            for cid, cname in CLASS_MAPPING.items()
        ]

        splits = {'train': 'train.txt', 'val': 'val.txt', 'test': 'test.txt'}
        global_ann_id = 0

        for split_name, split_filename in splits.items():
            split_file_path = os.path.join(self.source_dir, split_filename)
            if not os.path.exists(split_file_path):
                continue

            with open(split_file_path, 'r') as f:
                bldg_paths = [line.strip() for line in f if line.strip()]

            if max_per_split:
                bldg_paths = bldg_paths[:max_per_split]

            print(f"Generating {split_name} split ({len(bldg_paths)} buildings)...")

            coco_records = {
                'info': {'description': 'EvacuAI CubiCasa5K 5-Class Floorplan Segmentation Dataset', 'version': '1.0'},
                'licenses': [],
                'images': [],
                'annotations': [],
                'categories': categories
            }

            for idx, bldg_path in enumerate(bldg_paths):
                global_ann_id = self.process_building(
                    building_rel_path=bldg_path,
                    split=split_name,
                    coco_records=coco_records,
                    global_ann_id=global_ann_id
                )
                if (idx + 1) % 500 == 0:
                    print(f"  Processed {idx + 1}/{len(bldg_paths)} buildings in {split_name}...")

            # Save COCO JSON for split
            coco_out_path = os.path.join(self.output_dir, 'annotations', f"{split_name}.json")
            with open(coco_out_path, 'w') as f_json:
                json.dump(coco_records, f_json)

            print(f"  Saved {coco_out_path} ({len(coco_records['images'])} images, {len(coco_records['annotations'])} annotations)")

        # 3. Create dataset.yaml configuration for training
        dataset_yaml_content = f"""# EvacuAI Floorplan Segmentation Dataset
path: {self.output_dir.replace('\\', '/')}
train: images/train
val: images/val
test: images/test

# 5 Target Architectural Classes
names:
  0: wall
  1: room
  2: door
  3: window
  4: stair
"""
        with open(os.path.join(self.output_dir, 'dataset.yaml'), 'w') as f_yaml:
            f_yaml.write(dataset_yaml_content)

        # 4. Save Conversion Report
        report_path = os.path.join(self.output_dir, 'conversion_report.json')
        with open(report_path, 'w') as f_rep:
            json.dump(self.report, f_rep, indent=2)

        print("\n=== Dataset Generation Complete ===")
        print(f"Total floor images: {self.report['total_floor_images_generated']}")
        print(f"Total annotations: {sum(self.report['annotations_by_class'].values())}")
        print(f"Class distribution: {dict(self.report['annotations_by_class'])}")
        return self.report


if __name__ == '__main__':
    source = os.path.join(os.path.dirname(__file__), '..', '..', 'datasets', 'cubicasa5k', 'cubicasa5k', 'cubicasa5k')
    output = os.path.join(os.path.dirname(__file__), '..', '..', 'datasets', 'evacuai_floorplan')
    generator = FloorplanDatasetGenerator(source_cubicasa_dir=source, output_dataset_dir=output)
    generator.generate()
