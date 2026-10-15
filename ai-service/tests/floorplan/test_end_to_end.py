"""End-to-End Pipeline Integration Test.

Tests the full pipeline from 2D Floorplan Detection Fixture -> FloorplanParser
-> BuildingData -> EvacuationService -> Hazard Avoidance -> Safe Evacuation Route.
"""

import pytest
from floorplan_to_json.parser import FloorplanParser
from evacuation.service import EvacuationService
from evacuation.models.hazard import HazardData, HazardType
from tests.floorplan.fixtures.sample_floorplan_detections import (
    create_fixture_a_simple_building,
    create_fixture_c_multi_floor,
    create_fixture_d_fire_evacuation,
)


def test_end_to_end_single_floor_evacuation():
    """Test Fixture A -> BuildingData -> EvacuationService calculates safe route."""
    fixture = create_fixture_a_simple_building()
    parser = FloorplanParser()
    building_data = parser.parse_detection(fixture)

    service = EvacuationService()
    result = service.calculate_evacuation(
        building=building_data,
        start_node="room_101",
        exits=["exit_A"],
        algorithm="astar",
    )

    assert result.success
    assert result.recommended_route is not None
    assert result.selected_exit == "exit_A"
    assert "room_101" in result.recommended_route.nodes
    assert "exit_A" in result.recommended_route.nodes
    assert len(result.recommended_route.steps) >= 3


def test_end_to_end_multi_floor_stair_evacuation():
    """Test Fixture C (Multi-Floor) -> BuildingData -> EvacuationService routes via stairs."""
    fixture = create_fixture_c_multi_floor()
    parser = FloorplanParser()
    building_data = parser.parse_detection(fixture)

    service = EvacuationService()
    result = service.calculate_evacuation(
        building=building_data,
        start_node="room_201",
        exits=["exit_ground"],
        algorithm="astar",
    )

    assert result.success
    assert result.recommended_route is not None
    assert result.selected_exit == "exit_ground"
    # Route must use stairs
    assert "stair_2f" in result.recommended_route.nodes
    assert "stair_1f" in result.recommended_route.nodes


def test_end_to_end_fire_hazard_avoidance():
    """Test Fixture D: Fire on North Corridor diverts evacuation through East Corridor to Exit East."""
    fixture = create_fixture_d_fire_evacuation()
    parser = FloorplanParser()
    building_data = parser.parse_detection(fixture)

    # Active fire on closer north corridor
    fire_hazard = HazardData(
        type=HazardType.FIRE,
        node_id="corridor_north",
        severity=1.0,
        confidence=0.95,
        active=True,
    )

    service = EvacuationService()
    result = service.calculate_evacuation(
        building=building_data,
        start_node="room_101",
        exits=["exit_north", "exit_east"],
        hazards=[fire_hazard],
        algorithm="astar",
    )

    assert result.success
    assert result.recommended_route is not None
    # Fire on north corridor must be avoided, selecting exit_east
    assert result.selected_exit == "exit_east"
    assert "corridor_north" not in result.recommended_route.nodes
    assert "exit_north" not in result.recommended_route.nodes
    assert "corridor_east" in result.recommended_route.nodes
    assert "fire at node corridor_north" in result.recommended_route.hazards_avoided
