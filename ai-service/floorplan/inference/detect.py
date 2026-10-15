"""Floorplan Detection Interface.

Provides abstract interface for future machine learning detectors (e.g. CubiCasa5K / YOLO)
and mock detection providers for deterministic testing.
"""

from abc import ABC, abstractmethod
from typing import Optional, Union, Dict, Any
from floorplan_to_json.schema import FloorplanDetection, MultiFloorFloorplanDetection


class BaseFloorplanDetector(ABC):
    """Abstract interface for floorplan detection models."""

    @abstractmethod
    def detect(
        self,
        image_input: Any,
        floor: int = 1,
        **kwargs,
    ) -> FloorplanDetection:
        """Process floorplan image and return structured FloorplanDetection."""
        pass


class MockFloorplanDetector(BaseFloorplanDetector):
    """Fixture-based mock detector returning predefined or configured FloorplanDetection."""

    def __init__(self, predefined_detection: Optional[Union[FloorplanDetection, Dict[str, Any]]] = None):
        if isinstance(predefined_detection, dict):
            self.detection: Optional[FloorplanDetection] = FloorplanDetection.model_validate(predefined_detection)
        else:
            self.detection = predefined_detection

    def detect(
        self,
        image_input: Any,
        floor: int = 1,
        **kwargs,
    ) -> FloorplanDetection:
        if self.detection is not None:
            return self.detection
        return FloorplanDetection(
            building_id="mock_bldg",
            floor=floor,
            image_width=1000.0,
            image_height=1000.0,
            scale_pixels_per_meter=20.0,
            elements=[],
        )
