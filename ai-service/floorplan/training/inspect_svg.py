"""CubiCasa5K SVG Inspection and Parsing Prototype.

Read-only inspection tool for analyzing the underlying XML/SVG hierarchy
in CubiCasa5K model.svg files to identify semantic architectural objects:
walls, rooms (spaces), doors, windows, and stairs.
"""

import os
import xml.etree.ElementTree as ET
from typing import Dict, List, Any, Optional
from collections import defaultdict


class CubiCasaSvgInspector:
    """Parses and inspects CubiCasa5K model.svg floorplan files."""

    NS = {'svg': 'http://www.w3.org/2000/svg'}

    def __init__(self, base_dataset_path: str):
        self.base_path = base_dataset_path

    def inspect_file(self, svg_path: str) -> Dict[str, Any]:
        """Inspect a single model.svg file and extract semantic objects and geometry types."""
        tree = ET.parse(svg_path)
        root = tree.getroot()

        rel_path = os.path.relpath(svg_path, self.base_path)
        building_parts = rel_path.replace('\\', '/').split('/')
        building_id = building_parts[-2] if len(building_parts) >= 2 else rel_path

        # 1. Detect floors
        floors = []
        for g in root.iter('{http://www.w3.org/2000/svg}g'):
            cls = g.attrib.get('class', '')
            if 'Floorplan Floor-' in cls:
                floor_id = cls.split('Floorplan ')[-1].strip()
                floors.append(floor_id)
        if not floors:
            floors = ['Floor-1']

        # 2. Extract semantic objects
        objects_by_class = defaultdict(list)
        geometry_by_class = defaultdict(set)

        for elem in root.iter():
            tag = elem.tag.split('}')[-1]
            cls = elem.attrib.get('class', '')
            if not cls:
                continue

            # Classify semantic category
            category = None
            if cls == 'Wall' or cls.startswith('Wall ') or ' Wall ' in cls:
                category = 'wall'
            elif cls.startswith('Space ') or cls == 'Space':
                category = 'room'
            elif cls.startswith('Door ') or cls == 'Door' or cls == 'Doors':
                category = 'door'
            elif cls.startswith('Window ') or cls == 'Window':
                category = 'window'
            elif cls.startswith('Stairs') or cls.startswith('Flight') or cls.startswith('Steps') or 'Stair' in cls:
                category = 'stair'

            if category:
                # Find geometry
                geom_type = tag
                geom_info = {'tag': tag, 'class': cls, 'id': elem.attrib.get('id', '')}
                
                # Check for polygon points or path data
                if 'points' in elem.attrib:
                    geom_info['points'] = elem.attrib['points']
                    geom_type = 'polygon'
                elif 'd' in elem.attrib:
                    geom_info['d'] = elem.attrib['d']
                    geom_type = 'path'
                elif tag == 'g':
                    # Look at child elements for polygon/path
                    child_tags = []
                    for child in elem:
                        c_tag = child.tag.split('}')[-1]
                        child_tags.append(c_tag)
                        if 'points' in child.attrib:
                            geom_type = 'polygon (child)'
                        elif 'd' in child.attrib:
                            geom_type = 'path (child)'
                    if not geom_type or geom_type == 'g':
                        geom_type = f"g ({', '.join(set(child_tags)) if child_tags else 'empty'})"

                geometry_by_class[category].add(geom_type)
                objects_by_class[category].append(geom_info)

        return {
            'building_id': building_id,
            'rel_path': rel_path,
            'floors': sorted(list(set(floors))),
            'counts': {cat: len(objs) for cat, objs in objects_by_class.items()},
            'geometry_types': {cat: sorted(list(geoms)) for cat, geoms in geometry_by_class.items()}
        }

    def inspect_sample_batch(self, max_files: int = 15) -> List[Dict[str, Any]]:
        """Find and inspect up to max_files model.svg files across the dataset."""
        svg_files = []
        for root, _, files in os.walk(self.base_path):
            if 'model.svg' in files:
                svg_files.append(os.path.join(root, 'model.svg'))
                if len(svg_files) >= max_files:
                    break

        results = []
        for svg_path in svg_files:
            try:
                res = self.inspect_file(svg_path)
                results.append(res)
            except Exception as exc:
                results.append({
                    'building_id': 'error',
                    'rel_path': svg_path,
                    'error': str(exc)
                })

        return results


def run_inspection(base_path: Optional[str] = None):
    """Run inspector prototype and display structured results."""
    if base_path is None:
        base_path = os.path.join(os.path.dirname(__file__), '..', '..', 'datasets', 'cubicasa5k', 'cubicasa5k', 'cubicasa5k')
    
    base_path = os.path.abspath(base_path)
    inspector = CubiCasaSvgInspector(base_path)
    results = inspector.inspect_sample_batch(max_files=15)

    print(f"=== CubiCasa5K SVG Inspection ({len(results)} files) ===\n")
    
    class_file_counts = defaultdict(int)
    failures = 0

    for r in results:
        if 'error' in r:
            failures += 1
            print(f"FAILED: {r['rel_path']} - {r['error']}")
            continue

        print(f"Building ID: {r['building_id']} ({r['rel_path']})")
        print(f"  Floors: {', '.join(r['floors'])}")
        print(f"  Detected Classes & Counts: {r['counts']}")
        print(f"  Geometry Types: {r['geometry_types']}")
        print("-" * 60)

        for cat, cnt in r['counts'].items():
            if cnt > 0:
                class_file_counts[cat] += 1

    print("\n=== SUMMARY METRICS ===")
    print(f"Total Files Inspected: {len(results)}")
    print(f"Parsing Failures: {failures}")
    for cat in ['wall', 'room', 'door', 'window', 'stair']:
        print(f"  {cat:<8}: present in {class_file_counts[cat]}/{len(results)} files")

    return results


if __name__ == '__main__':
    run_inspection()
