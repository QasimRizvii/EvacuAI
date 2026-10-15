"""Unit tests for CoordinateMapper."""

import pytest
from floorplan_to_json.coordinate_mapper import CoordinateMapper
from floorplan_to_json.schema import BoundingBox, Point2D


def test_pixel_to_building_and_reverse():
    """Test forward and reverse coordinate scaling."""
    mapper = CoordinateMapper(scale_pixels_per_meter=20.0)

    # 100px -> 5.0m
    x_m, y_m = mapper.pixel_to_building(100.0, 200.0)
    assert x_m == 5.0
    assert y_m == 10.0

    # Reverse 5.0m -> 100px
    x_px, y_px = mapper.building_to_pixel(x_m, y_m)
    assert x_px == 100.0
    assert y_px == 200.0


def test_distance_conversions():
    """Test pixel <-> meter distance conversion."""
    mapper = CoordinateMapper(scale_pixels_per_meter=50.0)
    assert mapper.distance_px_to_m(150.0) == 3.0
    assert mapper.distance_m_to_px(3.0) == 150.0


def test_bbox_to_building():
    """Test converting bounding box to building coordinates."""
    mapper = CoordinateMapper(scale_pixels_per_meter=20.0)
    bbox = BoundingBox(x1=200.0, y1=100.0, x2=400.0, y2=300.0)
    # Center = (300, 200) -> (15.0m, 10.0m)
    # Width = 200px -> 10.0m
    # Height = 200px -> 10.0m
    cx, cy, w, h = mapper.bbox_to_building(bbox)
    assert cx == 15.0
    assert cy == 10.0
    assert w == 10.0
    assert h == 10.0


def test_invalid_scale_rejected():
    """Test non-positive scale throws ValueError."""
    with pytest.raises(ValueError):
        CoordinateMapper(scale_pixels_per_meter=0.0)
    with pytest.raises(ValueError):
        CoordinateMapper(scale_pixels_per_meter=-10.0)
