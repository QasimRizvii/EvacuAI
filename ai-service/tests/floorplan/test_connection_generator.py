"""Unit tests for ConnectionGenerator and wall constraint avoidance."""

import pytest
from floorplan_to_json.schema import FloorplanElement, ElementType, BoundingBox
from floorplan_to_json.coordinate_mapper import CoordinateMapper
from floorplan_to_json.connection_generator import ConnectionGenerator
from evacuation.models.building import TransitionType


def test_doors_connect_adjacent_rooms_and_corridors():
    """Test door creates connections to room and corridor."""
    coord_mapper = CoordinateMapper(scale_pixels_per_meter=20.0)
    conn_gen = ConnectionGenerator(coord_mapper)

    elements = [
        FloorplanElement(id="room_1", type=ElementType.ROOM, bbox=BoundingBox(x1=100, y1=100, x2=300, y2=300), floor=1),
        FloorplanElement(id="door_1", type=ElementType.DOOR, bbox=BoundingBox(x1=290, y1=180, x2=310, y2=220), floor=1),
        FloorplanElement(id="corridor_1", type=ElementType.CORRIDOR, bbox=BoundingBox(x1=330, y1=100, x2=450, y2=300), floor=1),
    ]

    conns = conn_gen.generate_connections(elements)
    # Should have room_1 <-> door_1 and door_1 <-> corridor_1
    conn_pairs = [(c.source, c.target) for c in conns]

    has_room_door = any(
        ("room_1" in (c.source, c.target) and "door_1" in (c.source, c.target))
        for c in conns
    )
    has_door_corridor = any(
        ("door_1" in (c.source, c.target) and "corridor_1" in (c.source, c.target))
        for c in conns
    )
    assert has_room_door
    assert has_door_corridor


def test_wall_blocks_direct_connection():
    """Test that a solid wall blocks room from directly connecting to a corridor without a door."""
    coord_mapper = CoordinateMapper(scale_pixels_per_meter=20.0)
    conn_gen = ConnectionGenerator(coord_mapper)

    elements = [
        FloorplanElement(id="room_1", type=ElementType.ROOM, bbox=BoundingBox(x1=100, y1=100, x2=300, y2=300), floor=1),
        # Solid wall between room_1 and corridor_1
        FloorplanElement(id="wall_1", type=ElementType.WALL, bbox=BoundingBox(x1=310, y1=50, x2=320, y2=350), floor=1),
        FloorplanElement(id="corridor_1", type=ElementType.CORRIDOR, bbox=BoundingBox(x1=340, y1=100, x2=450, y2=300), floor=1),
    ]

    conns = conn_gen.generate_connections(elements)
    # Without a door, no connection should be made
    assert len(conns) == 0


def test_multi_floor_stair_connection():
    """Test connecting stairwell elements across Floor 2 and Floor 1."""
    coord_mapper = CoordinateMapper(scale_pixels_per_meter=20.0)
    conn_gen = ConnectionGenerator(coord_mapper)

    elements = [
        FloorplanElement(id="stair_2f", type=ElementType.STAIR, bbox=BoundingBox(x1=400, y1=400, x2=450, y2=450), floor=2, label="Stairwell A"),
        FloorplanElement(id="stair_1f", type=ElementType.STAIR, bbox=BoundingBox(x1=400, y1=400, x2=450, y2=450), floor=1, label="Stairwell A"),
    ]

    conns = conn_gen.generate_connections(elements)
    assert len(conns) == 1
    assert conns[0].transition_type == TransitionType.STAIRS
    assert "stair_2f" in (conns[0].source, conns[0].target)
    assert "stair_1f" in (conns[0].source, conns[0].target)
