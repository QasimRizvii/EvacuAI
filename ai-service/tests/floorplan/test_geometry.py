"""Unit tests for floorplan 2D geometry operations."""

import pytest
from floorplan_to_json.schema import Point2D, BoundingBox, FloorplanElement, ElementType
from floorplan_to_json.geometry import (
    calculate_bbox_center,
    euclidean_distance_2d,
    point_in_bbox,
    bbox_overlap,
    segments_intersect,
    line_intersects_bbox,
    line_intersects_wall,
    find_nearest_elements,
)


def test_bbox_center_and_distance():
    """Test bounding box center and 2D Euclidean distance."""
    bbox = BoundingBox(x1=100.0, y1=100.0, x2=300.0, y2=200.0)
    center = calculate_bbox_center(bbox)
    assert center.x == 200.0
    assert center.y == 150.0
    assert bbox.width == 200.0
    assert bbox.height == 100.0

    p1 = Point2D(x=0.0, y=0.0)
    p2 = Point2D(x=3.0, y=4.0)
    assert euclidean_distance_2d(p1, p2) == 5.0


def test_point_in_bbox():
    """Test point in bounding box containment."""
    bbox = BoundingBox(x1=10.0, y1=10.0, x2=50.0, y2=50.0)
    assert point_in_bbox(Point2D(x=25.0, y=25.0), bbox)
    assert not point_in_bbox(Point2D(x=5.0, y=25.0), bbox)
    # With margin
    assert point_in_bbox(Point2D(x=5.0, y=25.0), bbox, margin=10.0)


def test_bbox_overlap():
    """Test bounding box overlap logic."""
    b1 = BoundingBox(x1=0.0, y1=0.0, x2=100.0, y2=100.0)
    b2 = BoundingBox(x1=50.0, y1=50.0, x2=150.0, y2=150.0)
    b3 = BoundingBox(x1=200.0, y1=200.0, x2=300.0, y2=300.0)

    assert bbox_overlap(b1, b2)
    assert not bbox_overlap(b1, b3)


def test_segment_intersection():
    """Test line segment intersection."""
    # Crossing lines
    p1 = Point2D(x=0.0, y=0.0)
    p2 = Point2D(x=10.0, y=10.0)
    p3 = Point2D(x=0.0, y=10.0)
    p4 = Point2D(x=10.0, y=0.0)
    assert segments_intersect(p1, p2, p3, p4)

    # Parallel lines
    p5 = Point2D(x=0.0, y=5.0)
    p6 = Point2D(x=10.0, y=15.0)
    assert not segments_intersect(p1, p2, p5, p6)


def test_line_intersects_wall():
    """Test wall blocking detection."""
    wall = FloorplanElement(
        id="wall_01",
        type=ElementType.WALL,
        bbox=BoundingBox(x1=50.0, y1=0.0, x2=55.0, y2=100.0),
        floor=1,
    )
    # Line passing through the wall
    p_left = Point2D(x=10.0, y=50.0)
    p_right = Point2D(x=90.0, y=50.0)
    assert line_intersects_wall(p_left, p_right, wall)

    # Line not crossing the wall
    p_top = Point2D(x=10.0, y=-20.0)
    p_top_right = Point2D(x=90.0, y=-20.0)
    assert not line_intersects_wall(p_top, p_top_right, wall)
