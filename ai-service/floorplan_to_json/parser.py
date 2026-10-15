"""High-Level Floorplan Parser.

Transforms raw or structured FloorplanDetection results into a validated
BuildingData model directly consumable by the EvacuAI Evacuation GraphBuilder.
"""

import logging
from typing import Dict, Any, List, Optional, Union
from evacuation.models.building import (
    BuildingData,
    FloorData,
    NodeData,
    ConnectionData,
)
from floorplan_to_json.schema import (
    FloorplanDetection,
    MultiFloorFloorplanDetection,
    FloorplanElement,
)
from floorplan_to_json.coordinate_mapper import CoordinateMapper
from floorplan_to_json.room_mapper import RoomMapper
from floorplan_to_json.connection_generator import ConnectionGenerator
from floorplan.ocr.room_labels import RoomLabelAssociator

logger = logging.getLogger(__name__)


class FloorplanParser:
    """Orchestrates coordinate mapping, OCR label association, room mapping, and spatial connection generation."""

    def __init__(
        self,
        default_scale_pixels_per_meter: float = 20.0,
        door_connection_radius_px: float = 160.0,
        corridor_connection_radius_px: float = 220.0,
    ):
        self.default_scale: float = default_scale_pixels_per_meter
        self.door_radius: float = door_connection_radius_px
        self.corridor_radius: float = corridor_connection_radius_px

    def parse_detection(
        self,
        detection_input: Union[FloorplanDetection, MultiFloorFloorplanDetection, Dict[str, Any]],
    ) -> BuildingData:
        """Convert a single or multi-floor floorplan detection into a BuildingData model."""
        # 1. Parse and validate input into standard models
        if isinstance(detection_input, dict):
            if "floors" in detection_input and isinstance(detection_input["floors"], list):
                multi_detection = MultiFloorFloorplanDetection.model_validate(detection_input)
            else:
                single_det = FloorplanDetection.model_validate(detection_input)
                multi_detection = MultiFloorFloorplanDetection(
                    building_id=single_det.building_id or "building_01",
                    building_name=single_det.building_name or "Smart Facility",
                    floors=[single_det],
                    metadata=single_det.metadata,
                )
        elif isinstance(detection_input, FloorplanDetection):
            multi_detection = MultiFloorFloorplanDetection(
                building_id=detection_input.building_id or "building_01",
                building_name=detection_input.building_name or "Smart Facility",
                floors=[detection_input],
                metadata=detection_input.metadata,
            )
        elif isinstance(detection_input, MultiFloorFloorplanDetection):
            multi_detection = detection_input
        else:
            raise ValueError("Unsupported floorplan detection input type.")

        building_id = multi_detection.building_id
        building_name = multi_detection.building_name or "Smart Facility"

        all_elements: List[FloorplanElement] = []
        floors_data: List[FloorData] = []
        all_nodes: List[NodeData] = []

        # 2. Process each floor
        for floor_det in multi_detection.floors:
            scale = floor_det.scale_pixels_per_meter or self.default_scale
            coord_mapper = CoordinateMapper(scale_pixels_per_meter=scale)
            label_associator = RoomLabelAssociator()
            room_mapper = RoomMapper(coord_mapper)

            # Associate OCR labels
            elements_with_labels = label_associator.associate_labels_with_elements(
                elements=floor_det.elements,
                ocr_labels=floor_det.ocr_labels,
            )
            all_elements.extend(elements_with_labels)

            # Map to nodes
            nodes, _ = room_mapper.map_elements_to_nodes(
                elements=elements_with_labels,
                floor=floor_det.floor,
            )
            all_nodes.extend(nodes)

            floors_data.append(
                FloorData(
                    floor_number=floor_det.floor,
                    floor_id=floor_det.floor_id or f"floor_{floor_det.floor:02d}",
                    name=f"Floor {floor_det.floor}",
                    nodes=nodes,
                    connections=[],
                )
            )

        # 3. Generate Spatial Connections across all elements (including multi-floor stairs)
        global_scale = multi_detection.floors[0].scale_pixels_per_meter if multi_detection.floors else self.default_scale
        global_coord_mapper = CoordinateMapper(scale_pixels_per_meter=global_scale)
        conn_generator = ConnectionGenerator(
            coord_mapper=global_coord_mapper,
            max_door_room_distance_px=self.door_radius,
            max_corridor_link_distance_px=self.corridor_radius,
        )

        all_connections = conn_generator.generate_connections(all_elements)

        # 4. Construct BuildingData
        building_data = BuildingData(
            id=building_id,
            name=building_name,
            floors=floors_data,
            nodes=all_nodes,
            connections=all_connections,
            metadata=multi_detection.metadata,
        )

        logger.info(
            f"Successfully parsed FloorplanDetection into BuildingData '{building_data.id}' "
            f"with {len(all_nodes)} nodes and {len(all_connections)} connections across {len(floors_data)} floor(s)."
        )
        return building_data
