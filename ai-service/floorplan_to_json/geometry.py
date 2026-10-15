"""Reusable 2D Geometry Operations for Floorplan Processing.

Provides spatial distance, bounding box calculations, line segment intersections,
wall collision detection, and nearest-neighbor spatial queries.
"""

import math
from typing import List, Optional, Tuple
from floorplan_to_json.schema import Point2D, BoundingBox, FloorplanElement, ElementType


def calculate_bbox_center(bbox: BoundingBox) -> Point2D:
    """Compute center point of a bounding box."""
    return bbox.center


def euclidean_distance_2d(p1: Point2D, p2: Point2D) -> float:
    """Calculate Euclidean distance between two 2D points."""
    dx = p2.x - p1.x
    dy = p2.y - p1.y
    return math.sqrt(dx * dx + dy * dy)


def point_in_bbox(point: Point2D, bbox: BoundingBox, margin: float = 0.0) -> bool:
    """Check if a point is located within bounding box bounds with optional margin."""
    min_x = min(bbox.x1, bbox.x2) - margin
    max_x = max(bbox.x1, bbox.x2) + margin
    min_y = min(bbox.y1, bbox.y2) - margin
    max_y = max(bbox.y1, bbox.y2) + margin
    return min_x <= point.x <= max_x and min_y <= point.y <= max_y


def bbox_overlap(b1: BoundingBox, b2: BoundingBox, margin: float = 0.0) -> bool:
    """Check if two bounding boxes overlap or touch within margin."""
    b1_min_x, b1_max_x = min(b1.x1, b1.x2) - margin, max(b1.x1, b1.x2) + margin
    b1_min_y, b1_max_y = min(b1.y1, b1.y2) - margin, max(b1.y1, b1.y2) + margin

    b2_min_x, b2_max_x = min(b2.x1, b2.x2) - margin, max(b2.x1, b2.x2) + margin
    b2_min_y, b2_max_y = min(b2.y1, b2.y2) - margin, max(b2.y1, b2.y2) + margin

    if b1_max_x < b2_min_x or b1_min_x > b2_max_x:
        return False
    if b1_max_y < b2_min_y or b1_min_y > b2_max_y:
        return False
    return True


def _ccw(A: Point2D, B: Point2D, C: Point2D) -> bool:
    """Test whether three points are listed in counterclockwise order."""
    return (C.y - A.y) * (B.x - A.x) > (B.y - A.y) * (C.x - A.x)


def segments_intersect(p1: Point2D, p2: Point2D, p3: Point2D, p4: Point2D) -> bool:
    """Determine whether line segment (p1, p2) intersects segment (p3, p4)."""
    return (
        _ccw(p1, p3, p4) != _ccw(p2, p3, p4)
        and _ccw(p1, p2, p3) != _ccw(p1, p2, p4)
    )


def line_intersects_bbox(p1: Point2D, p2: Point2D, bbox: BoundingBox) -> bool:
    """Check if a line segment (p1, p2) intersects or crosses a bounding box."""
    # Corners of bounding box
    tl = Point2D(x=bbox.x1, y=bbox.y1)
    tr = Point2D(x=bbox.x2, y=bbox.y1)
    br = Point2D(x=bbox.x2, y=bbox.y2)
    bl = Point2D(x=bbox.x1, y=bbox.y2)

    # If either point is strictly inside, line crosses bbox
    if point_in_bbox(p1, bbox) or point_in_bbox(p2, bbox):
        return True

    # Test against all 4 edges
    if segments_intersect(p1, p2, tl, tr):
        return True
    if segments_intersect(p1, p2, tr, br):
        return True
    if segments_intersect(p1, p2, br, bl):
        return True
    if segments_intersect(p1, p2, bl, tl):
        return True

    return False


def line_intersects_wall(
    p1: Point2D,
    p2: Point2D,
    wall: FloorplanElement,
    allowed_door_proximity: float = 5.0,
) -> bool:
    """Check whether a line between two points crosses a structural wall."""
    if wall.type != ElementType.WALL:
        return False

    # Polygon wall
    if wall.polygon and len(wall.polygon) >= 2:
        poly = wall.polygon
        for i in range(len(poly)):
            w1 = poly[i]
            w2 = poly[(i + 1) % len(poly)]
            if segments_intersect(p1, p2, w1, w2):
                return True
        return False

    # BoundingBox wall
    if wall.bbox is not None:
        # Check if wall is a thin segment vs a box
        return line_intersects_bbox(p1, p2, wall.bbox)

    return False


def find_nearest_elements(
    target_point: Point2D,
    elements: List[FloorplanElement],
    max_radius: Optional[float] = None,
    element_type: Optional[ElementType] = None,
) -> List[Tuple[FloorplanElement, float]]:
    """Find and rank elements by distance to target point."""
    results: List[Tuple[FloorplanElement, float]] = []

    for elem in elements:
        if element_type is not None and elem.type != element_type:
            continue

        center = elem.get_center()
        dist = euclidean_distance_2d(target_point, center)

        if max_radius is None or dist <= max_radius:
            results.append((elem, dist))

    results.sort(key=lambda item: item[1])
    return results
