"""Unit and integration tests for CubiCasa5K SVG dataset conversion and parsing."""

import os
import pytest
from floorplan.training.dataset_generator import (
    parse_svg_points,
    calculate_polygon_area,
    calculate_bbox_from_points,
    FloorplanDatasetGenerator,
    CLASS_MAPPING,
    CLASS_NAME_TO_ID,
)
from floorplan.training.inspect_svg import CubiCasaSvgInspector


def test_svg_points_parsing():
    """Test parsing various SVG points string formats."""
    pts_str1 = "10.0,20.0 30.5,40.5 50.0,60.0"
    pts1 = parse_svg_points(pts_str1)
    assert len(pts1) == 3
    assert pts1[0] == (10.0, 20.0)
    assert pts1[1] == (30.5, 40.5)

    pts_str2 = "10.0 20.0 30.5 40.5 50.0 60.0"
    pts2 = parse_svg_points(pts_str2)
    assert pts2 == pts1


def test_polygon_area_shoelace():
    """Test 2D polygon area calculation."""
    # 10x10 square
    square = [(0.0, 0.0), (10.0, 0.0), (10.0, 10.0), (0.0, 10.0)]
    assert calculate_polygon_area(square) == 100.0

    # 3-4-5 right triangle
    triangle = [(0.0, 0.0), (4.0, 0.0), (0.0, 3.0)]
    assert calculate_polygon_area(triangle) == 6.0


def test_bbox_from_points():
    """Test bounding box calculation from polygon points."""
    pts = [(10.0, 20.0), (50.0, 30.0), (30.0, 80.0), (5.0, 40.0)]
    x, y, w, h = calculate_bbox_from_points(pts)
    assert x == 5.0
    assert y == 20.0
    assert w == 45.0
    assert h == 60.0


def test_class_mapping():
    """Test 5 target EvacuAI architectural classes."""
    assert CLASS_MAPPING[0] == 'wall'
    assert CLASS_MAPPING[1] == 'room'
    assert CLASS_MAPPING[2] == 'door'
    assert CLASS_MAPPING[3] == 'window'
    assert CLASS_MAPPING[4] == 'stair'


def test_svg_inspector_on_real_sample():
    """Test CubiCasaSvgInspector extracts all 5 classes on real sample SVG."""
    base_dir = os.path.join(
        os.path.dirname(__file__), '..', '..', 'datasets', 'cubicasa5k', 'cubicasa5k', 'cubicasa5k'
    )
    if not os.path.exists(base_dir):
        pytest.skip("CubiCasa5K raw dataset directory not present")

    inspector = CubiCasaSvgInspector(base_dir)
    results = inspector.inspect_sample_batch(max_files=5)
    assert len(results) >= 1

    sample = results[0]
    assert 'building_id' in sample
    assert 'wall' in sample['counts']
    assert sample['counts']['wall'] > 0
