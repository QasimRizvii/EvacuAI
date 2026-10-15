"""Floorplan detection and conversion package."""

# Clean package exports without circular dependency
from floorplan_to_json.schema import (
    ElementType,
    FloorplanElement,
    FloorplanDetection,
    MultiFloorFloorplanDetection,
    BoundingBox,
    Point2D,
)

__all__ = [
    "ElementType",
    "FloorplanElement",
    "FloorplanDetection",
    "MultiFloorFloorplanDetection",
    "BoundingBox",
    "Point2D",
]
