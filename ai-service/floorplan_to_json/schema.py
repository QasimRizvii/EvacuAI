"""Normalized Floorplan Detection Schemas.

Defines strongly-typed representations of detected architectural elements
(rooms, walls, doors, windows, corridors, stairs, exits, OCR labels)
from floorplan images or detection fixtures.
"""

from enum import Enum
from typing import Any, Dict, List, Optional, Tuple
from pydantic import BaseModel, Field, ConfigDict


class ElementType(str, Enum):
    """Supported detection element types."""
    ROOM = "room"
    WALL = "wall"
    DOOR = "door"
    WINDOW = "window"
    CORRIDOR = "corridor"
    STAIR = "stair"
    ELEVATOR = "elevator"
    RAMP = "ramp"
    EXIT = "exit"
    JUNCTION = "junction"
    TEXT_LABEL = "text_label"
    OTHER = "other"


class Point2D(BaseModel):
    """2D coordinate point."""
    model_config = ConfigDict(populate_by_name=True)

    x: float
    y: float


class BoundingBox(BaseModel):
    """Axis-aligned bounding box representation in pixel coordinates."""
    model_config = ConfigDict(populate_by_name=True)

    x1: float = Field(..., description="Top-left X coordinate")
    y1: float = Field(..., description="Top-left Y coordinate")
    x2: float = Field(..., description="Bottom-right X coordinate")
    y2: float = Field(..., description="Bottom-right Y coordinate")

    @property
    def width(self) -> float:
        return abs(self.x2 - self.x1)

    @property
    def height(self) -> float:
        return abs(self.y2 - self.y1)

    @property
    def center(self) -> Point2D:
        return Point2D(x=(self.x1 + self.x2) / 2.0, y=(self.y1 + self.y2) / 2.0)


class OCRResult(BaseModel):
    """Detected OCR text label on floorplan."""
    model_config = ConfigDict(populate_by_name=True)

    id: Optional[str] = None
    text: str = Field(..., description="Extracted text label (e.g. 'Room 101')")
    bbox: Optional[BoundingBox] = None
    center: Optional[Point2D] = None
    confidence: float = Field(default=1.0, ge=0.0, le=1.0)
    floor: int = 1


class FloorplanElement(BaseModel):
    """Individual detected structural or architectural element."""
    model_config = ConfigDict(populate_by_name=True)

    id: str = Field(..., description="Unique element detection ID")
    type: ElementType = Field(..., description="Element type classification")
    bbox: Optional[BoundingBox] = None
    polygon: Optional[List[Point2D]] = Field(default=None, description="Detailed polygon vertices if available")
    center: Optional[Point2D] = Field(default=None, description="Explicit center point if known")
    floor: int = Field(default=1, description="Floor index")
    confidence: float = Field(default=1.0, ge=0.0, le=1.0, description="Detection confidence")
    label: Optional[str] = Field(default=None, description="Human readable label or room name")
    metadata: Dict[str, Any] = Field(default_factory=dict, description="Arbitrary detection metadata")

    def get_center(self) -> Point2D:
        """Calculate effective center point from center, polygon, or bbox."""
        if self.center is not None:
            return self.center
        if self.bbox is not None:
            return self.bbox.center
        if self.polygon and len(self.polygon) > 0:
            avg_x = sum(p.x for p in self.polygon) / len(self.polygon)
            avg_y = sum(p.y for p in self.polygon) / len(self.polygon)
            return Point2D(x=avg_x, y=avg_y)
        return Point2D(x=0.0, y=0.0)


class FloorplanDetection(BaseModel):
    """Complete detection output for a single floor."""
    model_config = ConfigDict(populate_by_name=True)

    building_id: Optional[str] = Field(default="building_01", alias="buildingId")
    building_name: Optional[str] = Field(default="Smart Building", alias="buildingName")
    floor: int = Field(default=1, description="Floor level index")
    floor_id: Optional[str] = Field(default=None, alias="floorId")
    image_width: float = Field(default=1000.0, alias="imageWidth", description="Source image width in pixels")
    image_height: float = Field(default=1000.0, alias="imageHeight", description="Source image height in pixels")
    scale_pixels_per_meter: float = Field(
        default=20.0,
        alias="scalePixelsPerMeter",
        description="Scaling factor: pixels corresponding to 1 physical meter"
    )
    elements: List[FloorplanElement] = Field(default_factory=list, description="Detected architectural elements")
    ocr_labels: List[OCRResult] = Field(default_factory=list, alias="ocrLabels", description="OCR text extractions")
    metadata: Dict[str, Any] = Field(default_factory=dict)


class MultiFloorFloorplanDetection(BaseModel):
    """Multi-floor aggregated detection container."""
    model_config = ConfigDict(populate_by_name=True)

    building_id: str = Field(default="building_01", alias="buildingId")
    building_name: Optional[str] = Field(default="Multi-Floor Facility", alias="buildingName")
    floors: List[FloorplanDetection] = Field(default_factory=list, description="Detections per floor")
    metadata: Dict[str, Any] = Field(default_factory=dict)
