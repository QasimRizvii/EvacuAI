"""Unit tests for A* pathfinding and heuristic."""

import pytest
from evacuation.routing.astar import find_route_astar, calculate_heuristic
from evacuation.graph.node import Node
from evacuation.models.building import NodeType


def test_astar_simple_path(graph_builder, simple_building):
    """Test standard linear pathfinding with A*."""
    graph = graph_builder.build_from_building_data(simple_building)
    res = find_route_astar(graph, "room_101", "exit_01")
    assert res is not None
    path, cost, dist = res
    assert path == ["room_101", "corridor_01", "exit_01"]
    assert dist == 25.0
    assert cost == 25.0


def test_astar_blocked_node_returns_none(graph_builder, simple_building):
    """Test A* returns None when path is blocked."""
    graph = graph_builder.build_from_building_data(simple_building)
    graph.get_node("corridor_01").is_blocked = True

    res = find_route_astar(graph, "room_101", "exit_01")
    assert res is None


def test_astar_admissible_heuristic(config):
    """Verify that heuristic never overestimates straight-line Euclidean distance."""
    n1 = Node("n1", NodeType.ROOM, x=0, y=0, floor=1)
    n2 = Node("n2", NodeType.EXIT, x=30, y=40, floor=1)  # Euclidean = 50.0

    h = calculate_heuristic(n1, n2, config)
    assert h == 50.0

    # Multi-floor
    n3 = Node("n3", NodeType.EXIT, x=0, y=0, floor=3)  # 2 floors diff
    h_floor = calculate_heuristic(n1, n3, config)
    assert h_floor == 2 * config.floor_height_meters
