"""Unit and integration tests for FloorplanParser with realistic fixtures."""

import pytest
from floorplan_to_json.parser import FloorplanParser
from evacuation.graph.builder import GraphBuilder
from tests.floorplan.fixtures.sample_floorplan_detections import (
    create_fixture_a_simple_building,
    create_fixture_b_multi_room_with_ocr,
    create_fixture_c_multi_floor,
    create_fixture_d_fire_evacuation,
)


def test_parser_fixture_a_simple_building():
    """Test parsing Fixture A produces valid BuildingData."""
    parser = FloorplanParser()
    fixture = create_fixture_a_simple_building()
    bldg = parser.parse_detection(fixture)

    assert bldg.id == "fixture_a_simple"
    nodes = bldg.get_all_nodes()
    conns = bldg.get_all_connections()

    assert len(nodes) >= 5  # room_101, room_102, door_101, door_102, corridor_main, exit_A
    assert len(conns) >= 4

    # GraphBuilder should be able to build this directly
    builder = GraphBuilder()
    graph = builder.build_from_building_data(bldg)
    assert graph.node_count == len(nodes)


def test_parser_fixture_b_ocr_labels():
    """Test parsing Fixture B integrates OCR text labels onto rooms."""
    parser = FloorplanParser()
    fixture = create_fixture_b_multi_room_with_ocr()
    bldg = parser.parse_detection(fixture)

    nodes = bldg.get_all_nodes()
    room_a_node = next(n for n in nodes if n.id == "room_A")
    assert room_a_node.name == "Executive Suite 101"

    room_b_node = next(n for n in nodes if n.id == "room_B")
    assert room_b_node.name == "Conference Room 102"


def test_parser_fixture_c_multi_floor():
    """Test parsing multi-floor Fixture C produces multi-floor nodes & stair connections."""
    parser = FloorplanParser()
    fixture = create_fixture_c_multi_floor()
    bldg = parser.parse_detection(fixture)

    assert len(bldg.floors) == 2
    nodes = bldg.get_all_nodes()
    conns = bldg.get_all_connections()

    floor2_nodes = [n for n in nodes if n.floor == 2]
    floor1_nodes = [n for n in nodes if n.floor == 1]
    assert len(floor2_nodes) >= 4
    assert len(floor1_nodes) >= 3

    # Check stair connection exists
    stair_conn = next(
        (c for c in conns if ("stair_2f" in (c.source, c.target) and "stair_1f" in (c.source, c.target))),
        None
    )
    assert stair_conn is not None
    assert stair_conn.transition_type.value == "stairs"
