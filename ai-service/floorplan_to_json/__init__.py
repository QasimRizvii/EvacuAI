"""Floorplan to JSON package for EvacuAI."""

from floorplan_to_json.schema import (
    ElementType,
    Point2D,
    BoundingBox,
    OCRResult,
    FloorplanElement,
    FloorplanDetection,
    MultiFloorFloorplanDetection,
)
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
from floorplan_to_json.coordinate_mapper import CoordinateMapper
from floorplan_to_json.room_mapper import RoomMapper
from floorplan_to_json.connection_generator import ConnectionGenerator
from floorplan_to_json.parser import FloorplanParser

__all__ = [
    "ElementType",
    "Point2D",
    "BoundingBox",
    "OCRResult",
    "FloorplanElement",
    "FloorplanDetection",
    "MultiFloorFloorplanDetection",
    "calculate_bbox_center",
    "euclidean_distance_2d",
    "point_in_bbox",
    "bbox_overlap",
    "segments_intersect",
    "line_intersects_bbox",
    "line_intersects_wall",
    "find_nearest_elements",
    "CoordinateMapper",
    "RoomMapper",
    "ConnectionGenerator",
    "FloorplanParser",
]
