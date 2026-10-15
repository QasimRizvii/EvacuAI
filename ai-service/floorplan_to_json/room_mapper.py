"""Room and Architectural Element Mapper for Floorplan Conversion.

Transforms normalized detection elements (rooms, doors, corridors, stairs, exits)
into strongly validated NodeData and RoomData models compatible with the Evacuation Engine.
"""

from typing import List, Dict, Any, Tuple
from evacuation.models.building import (
    NodeData,
    RoomData,
    NodeType,
)
from floorplan_to_json.schema import FloorplanElement, ElementType
from floorplan_to_json.coordinate_mapper import CoordinateMapper


class RoomMapper:
    """Converts detected 2D floorplan elements into Evacuation NodeData representations."""

    def __init__(self, coord_mapper: CoordinateMapper):
        self.coord_mapper: CoordinateMapper = coord_mapper

    def map_elements_to_nodes(
        self,
        elements: List[FloorplanElement],
        floor: int = 1,
    ) -> Tuple[List[NodeData], List[RoomData]]:
        """Extract nodes and structured room metadata from detected elements."""
        nodes: List[NodeData] = []
        rooms: List[RoomData] = []

        for elem in elements:
            # Walls and Windows are structural constraints, not traversal nodes
            if elem.type in (ElementType.WALL, ElementType.WINDOW, ElementType.TEXT_LABEL):
                continue

            node_type = self._convert_element_type_to_node_type(elem.type)
            center_px = elem.get_center()
            x_m, y_m = self.coord_mapper.pixel_to_building(center_px.x, center_px.y)

            # Metadata preserving source 2D floorplan detection info for 2D/3D visual overlay
            metadata: Dict[str, Any] = {
                "source_detection_id": elem.id,
                "original_type": elem.type.value,
                "confidence": elem.confidence,
                "source_center_px": {"x": center_px.x, "y": center_px.y},
            }
            if elem.bbox is not None:
                metadata["source_bbox"] = {
                    "x1": elem.bbox.x1,
                    "y1": elem.bbox.y1,
                    "x2": elem.bbox.x2,
                    "y2": elem.bbox.y2,
                }
            if elem.polygon is not None:
                metadata["source_polygon"] = [{"x": p.x, "y": p.y} for p in elem.polygon]
            metadata.update(elem.metadata)

            node_name = elem.label
            if not node_name:
                node_name = f"{node_type.value.capitalize()} ({elem.id})"

            node = NodeData(
                id=elem.id,
                type=node_type,
                x=x_m,
                y=y_m,
                floor=elem.floor if elem.floor else floor,
                name=node_name,
                metadata=metadata,
            )
            nodes.append(node)

            # If room, also produce RoomData structure
            if node_type == NodeType.ROOM:
                width_m = None
                height_m = None
                if elem.bbox:
                    width_m = self.coord_mapper.distance_px_to_m(elem.bbox.width)
                    height_m = self.coord_mapper.distance_px_to_m(elem.bbox.height)

                rooms.append(
                    RoomData(
                        id=elem.id,
                        name=node_name,
                        type="room",
                        floor=node.floor,
                        x=x_m,
                        y=y_m,
                        width=width_m,
                        height=height_m,
                    )
                )

        return nodes, rooms

    def _convert_element_type_to_node_type(self, elem_type: ElementType) -> NodeType:
        """Map detection ElementType to graph NodeType."""
        mapping = {
            ElementType.ROOM: NodeType.ROOM,
            ElementType.CORRIDOR: NodeType.CORRIDOR,
            ElementType.DOOR: NodeType.DOOR,
            ElementType.STAIR: NodeType.STAIR,
            ElementType.ELEVATOR: NodeType.ELEVATOR,
            ElementType.RAMP: NodeType.RAMP,
            ElementType.EXIT: NodeType.EXIT,
            ElementType.JUNCTION: NodeType.JUNCTION,
            ElementType.OTHER: NodeType.OTHER,
        }
        return mapping.get(elem_type, NodeType.CORRIDOR)
