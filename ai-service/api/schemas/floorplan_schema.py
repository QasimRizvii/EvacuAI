"""API Schemas for Floorplan Parsing and Analysis Endpoints.

Provides request and response models for converting FloorplanDetections into BuildingData.
"""

from typing import Dict, Any, Optional, Union, List
from pydantic import BaseModel, Field, ConfigDict
from floorplan_to_json.schema import FloorplanDetection, MultiFloorFloorplanDetection
from evacuation.models.building import BuildingData


class FloorplanParseRequest(BaseModel):
    """Request payload for parsing floorplan detection data into BuildingData."""
    model_config = ConfigDict(populate_by_name=True)

    detection: Optional[FloorplanDetection] = Field(default=None, description="Single-floor detection payload")
    multi_floor_detection: Optional[MultiFloorFloorplanDetection] = Field(
        default=None,
        alias="multiFloorDetection",
        description="Multi-floor detection payload"
    )
    scale_pixels_per_meter: Optional[float] = Field(
        default=None,
        alias="scalePixelsPerMeter",
        description="Optional override scale factor in pixels per meter"
    )


class FloorplanParseResponse(BaseModel):
    """Response containing parsed BuildingData."""
    model_config = ConfigDict(populate_by_name=True)

    success: bool = True
    building: BuildingData = Field(..., description="Parsed BuildingData model")
    node_count: int = Field(..., alias="nodeCount")
    connection_count: int = Field(..., alias="connectionCount")
    floors_count: int = Field(..., alias="floorsCount")
    metadata: Dict[str, Any] = Field(default_factory=dict)
