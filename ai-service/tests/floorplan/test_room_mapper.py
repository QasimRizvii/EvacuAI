"""Unit tests for RoomMapper and OCR label association."""

import pytest
from floorplan_to_json.schema import FloorplanElement, ElementType, BoundingBox, OCRResult, Point2D
from floorplan_to_json.coordinate_mapper import CoordinateMapper
from floorplan_to_json.room_mapper import RoomMapper
from floorplan.ocr.room_labels import RoomLabelAssociator
from evacuation.models.building import NodeType


def test_room_mapper_converts_elements():
    """Test converting detected elements to NodeData and RoomData."""
    coord_mapper = CoordinateMapper(scale_pixels_per_meter=20.0)
    mapper = RoomMapper(coord_mapper)

    elements = [
        FloorplanElement(
            id="room_101",
            type=ElementType.ROOM,
            bbox=BoundingBox(x1=100.0, y1=100.0, x2=300.0, y2=300.0),
            label="Main Lab",
            floor=1,
        ),
        FloorplanElement(
            id="door_01",
            type=ElementType.DOOR,
            bbox=BoundingBox(x1=290.0, y1=190.0, x2=310.0, y2=210.0),
            floor=1,
        ),
        FloorplanElement(
            id="wall_01",
            type=ElementType.WALL,
            bbox=BoundingBox(x1=300.0, y1=0.0, x2=310.0, y2=500.0),
            floor=1,
        ),
    ]

    nodes, rooms = mapper.map_elements_to_nodes(elements, floor=1)
    # Walls are not nodes
    assert len(nodes) == 2
    assert len(rooms) == 1

    room_node = next(n for n in nodes if n.id == "room_101")
    assert room_node.type == NodeType.ROOM
    assert room_node.x == 10.0  # 200px / 20
    assert room_node.y == 10.0
    assert room_node.name == "Main Lab"
    assert "source_bbox" in room_node.metadata


def test_ocr_label_association():
    """Test associating detached OCR label to enclosing room."""
    elements = [
        FloorplanElement(
            id="room_A",
            type=ElementType.ROOM,
            bbox=BoundingBox(x1=50.0, y1=50.0, x2=250.0, y2=250.0),
            floor=1,
        ),
    ]
    ocr_labels = [
        OCRResult(id="ocr_1", text="Conference Room 101", center=Point2D(x=150.0, y=150.0), floor=1),
    ]

    associator = RoomLabelAssociator()
    updated_elements = associator.associate_labels_with_elements(elements, ocr_labels)

    assert updated_elements[0].label == "Conference Room 101"
    assert updated_elements[0].metadata.get("ocr_id") == "ocr_1"
