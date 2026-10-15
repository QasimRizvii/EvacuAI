"""Unit tests for HazardMapper and RiskScorer."""

import pytest
from evacuation.hazards.hazard_mapper import HazardMapper
from evacuation.hazards.risk_scorer import RiskScorer
from evacuation.models.hazard import HazardData, HazardType, OccupancyData


def test_fire_blocks_node_above_threshold(graph_builder, simple_building, config):
    """Test that fire severity >= threshold sets is_blocked=True on target node."""
    graph = graph_builder.build_from_building_data(simple_building)
    mapper = HazardMapper(config)

    fire_hazard = HazardData(
        type=HazardType.FIRE,
        node_id="corridor_01",
        severity=0.9,  # >= 0.8 default threshold
        confidence=1.0,
        active=True,
    )

    mapper.apply_hazards_and_occupancy(graph, hazards=[fire_hazard])
    node = graph.get_node("corridor_01")
    assert node.is_blocked
    assert node.total_node_cost == float("inf")


def test_fire_penalizes_node_below_threshold(graph_builder, simple_building, config):
    """Test that low-severity fire adds high cost penalty without strictly blocking node."""
    graph = graph_builder.build_from_building_data(simple_building)
    mapper = HazardMapper(config)

    fire_hazard = HazardData(
        type=HazardType.FIRE,
        node_id="corridor_01",
        severity=0.5,  # < 0.8
        confidence=1.0,
        active=True,
    )

    mapper.apply_hazards_and_occupancy(graph, hazards=[fire_hazard])
    node = graph.get_node("corridor_01")
    assert not node.is_blocked
    assert node.hazard_penalty > 0.0


def test_smoke_proximity_diffusion(graph_builder, simple_building, config):
    """Test smoke hazard applies penalty to target node and diffuses to neighbors."""
    graph = graph_builder.build_from_building_data(simple_building)
    mapper = HazardMapper(config)

    smoke_hazard = HazardData(
        type=HazardType.SMOKE,
        node_id="corridor_01",
        severity=0.8,
        confidence=1.0,
        active=True,
    )

    mapper.apply_hazards_and_occupancy(graph, hazards=[smoke_hazard])

    # Target node has smoke penalty
    target_node = graph.get_node("corridor_01")
    assert target_node.hazard_penalty > 0.0

    # Neighbor nodes have proximity diffusion penalty
    room_node = graph.get_node("room_101")
    assert room_node.hazard_penalty > 0.0


def test_blocked_door_hazard(graph_builder, complex_office_building, config):
    """Test blocked door hazard blocks door node."""
    graph = graph_builder.build_from_building_data(complex_office_building)
    mapper = HazardMapper(config)

    blockage = HazardData(
        type=HazardType.BLOCKED_DOOR,
        node_id="door_A",
        active=True,
    )

    mapper.apply_hazards_and_occupancy(graph, hazards=[blockage])
    assert graph.get_node("door_A").is_blocked


def test_occupancy_congestion_penalties(graph_builder, simple_building, config):
    """Test crowd occupancy increases node congestion penalty."""
    graph = graph_builder.build_from_building_data(simple_building)
    mapper = HazardMapper(config)

    occ = OccupancyData(
        node_id="corridor_01",
        person_count=25,  # Exceeds high_occupancy_threshold (20)
        confidence=1.0,
    )

    mapper.apply_hazards_and_occupancy(graph, occupancy=[occ])
    node = graph.get_node("corridor_01")

    expected_cost = (25 * config.occupancy_cost_multiplier) + config.high_occupancy_extra_penalty
    assert node.congestion_penalty == expected_cost


def test_inactive_hazard_is_ignored(graph_builder, simple_building, config):
    """Test inactive hazard does not modify node/edge penalties."""
    graph = graph_builder.build_from_building_data(simple_building)
    mapper = HazardMapper(config)

    inactive_fire = HazardData(
        type=HazardType.FIRE,
        node_id="corridor_01",
        severity=1.0,
        active=False,
    )

    mapper.apply_hazards_and_occupancy(graph, hazards=[inactive_fire])
    node = graph.get_node("corridor_01")
    assert not node.is_blocked
    assert node.hazard_penalty == 0.0
