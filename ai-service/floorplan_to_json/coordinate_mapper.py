"""Coordinate Mapper for converting 2D Pixel coordinates to Physical Building Coordinates.

Supports forward (pixel -> building meter) and reverse (building meter -> pixel)
conversions for 2D floorplan overlay rendering.
"""

from typing import Tuple, Optional
from floorplan_to_json.schema import Point2D, BoundingBox


class CoordinateMapper:
    """Handles scaling and coordinate system transformations between image pixels and building meters."""

    def __init__(
        self,
        scale_pixels_per_meter: float = 20.0,
        origin_x_px: float = 0.0,
        origin_y_px: float = 0.0,
    ):
        if scale_pixels_per_meter <= 0:
            raise ValueError("scale_pixels_per_meter must be strictly positive.")
        self.scale: float = float(scale_pixels_per_meter)
        self.origin_x_px: float = float(origin_x_px)
        self.origin_y_px: float = float(origin_y_px)

    def pixel_to_building(self, x_px: float, y_px: float) -> Tuple[float, float]:
        """Convert pixel coordinates (X, Y) to physical building coordinates (meters)."""
        x_m = (x_px - self.origin_x_px) / self.scale
        y_m = (y_px - self.origin_y_px) / self.scale
        return round(x_m, 3), round(y_m, 3)

    def pixel_point_to_building(self, point: Point2D) -> Point2D:
        """Convert a Point2D in pixels to Point2D in meters."""
        x_m, y_m = self.pixel_to_building(point.x, point.y)
        return Point2D(x=x_m, y=y_m)

    def building_to_pixel(self, x_m: float, y_m: float) -> Tuple[float, float]:
        """Reverse convert physical building coordinates (meters) to image pixel coordinates."""
        x_px = (x_m * self.scale) + self.origin_x_px
        y_px = (y_m * self.scale) + self.origin_y_px
        return round(x_px, 2), round(y_px, 2)

    def building_point_to_pixel(self, point: Point2D) -> Point2D:
        """Convert a Point2D in meters to Point2D in pixels."""
        x_px, y_px = self.building_to_pixel(point.x, point.y)
        return Point2D(x=x_px, y=y_px)

    def distance_px_to_m(self, dist_px: float) -> float:
        """Convert pixel distance to meters."""
        return round(dist_px / self.scale, 3)

    def distance_m_to_px(self, dist_m: float) -> float:
        """Convert meter distance to pixels."""
        return round(dist_m * self.scale, 2)

    def bbox_to_building(self, bbox: BoundingBox) -> Tuple[float, float, float, float]:
        """Convert a bounding box in pixels to building coordinates: (center_x, center_y, width_m, height_m)."""
        cx, cy = self.pixel_to_building(bbox.center.x, bbox.center.y)
        width_m = self.distance_px_to_m(bbox.width)
        height_m = self.distance_px_to_m(bbox.height)
        return cx, cy, width_m, height_m
