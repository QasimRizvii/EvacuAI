"""OCR Room Label Extractor and Spatial Associator.

Associates extracted text labels with detected rooms and structural spaces
based on spatial containment and proximity.
"""

from typing import List, Optional, Tuple
from floorplan_to_json.schema import FloorplanElement, OCRResult, ElementType
from floorplan_to_json.geometry import point_in_bbox, euclidean_distance_2d


class RoomLabelAssociator:
    """Associates OCR text extractions with nearest or containing room elements."""

    def __init__(self, max_association_distance_px: float = 150.0):
        self.max_dist: float = max_association_distance_px

    def associate_labels_with_elements(
        self,
        elements: List[FloorplanElement],
        ocr_labels: List[OCRResult],
    ) -> List[FloorplanElement]:
        """Attach OCR labels to the appropriate room or space elements."""
        if not ocr_labels:
            return elements

        room_elements = [e for e in elements if e.type in (ElementType.ROOM, ElementType.EXIT, ElementType.CORRIDOR)]

        for ocr in ocr_labels:
            if not ocr.text or not ocr.text.strip():
                continue

            ocr_center = ocr.center or (ocr.bbox.center if ocr.bbox else None)
            if not ocr_center:
                continue

            # 1. First priority: Check if OCR center is inside a room's bounding box
            matched_element: Optional[FloorplanElement] = None
            for elem in room_elements:
                if elem.floor == ocr.floor and elem.bbox is not None:
                    if point_in_bbox(ocr_center, elem.bbox):
                        matched_element = elem
                        break

            # 2. Second priority: Find closest room element within max_dist
            if matched_element is None:
                best_dist = float("inf")
                for elem in room_elements:
                    if elem.floor == ocr.floor:
                        center = elem.get_center()
                        dist = euclidean_distance_2d(ocr_center, center)
                        if dist < best_dist and dist <= self.max_dist:
                            best_dist = dist
                            matched_element = elem

            # 3. Assign label if element found and doesn't already have a higher-confidence label
            if matched_element is not None:
                if not matched_element.label:
                    matched_element.label = ocr.text.strip()
                    matched_element.metadata["ocr_confidence"] = ocr.confidence
                    matched_element.metadata["ocr_id"] = ocr.id

        return elements
