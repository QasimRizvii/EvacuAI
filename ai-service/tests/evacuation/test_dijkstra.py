"""Unit tests for Dijkstra pathfinding."""

import pytest
from evacuation.routing.dijkstra import find_route_dijkstra, dijkstra_search


def test_dijkstra_simple_path(graph_builder, simple_building):
    """Test standard linear pathfinding with Dijkstra."""
    graph = graph_builder.build_from_building_data(simple_building)
    res = find_route_dijkstra(graph, "room_101", "exit_01")
    assert res is not None
    path, cost, dist = res
    assert path == ["room_101", "corridor_01", "exit_01"]
    assert dist == 25.0
    assert cost == 25.0


def test_dijkstra_shortest_path_selection(graph_builder, fork_building):
    """Test Dijkstra selects the lowest-cost path among branches."""
    graph = graph_builder.build_from_building_data(fork_building)
    # Path to exit_a: 10 + 10 + 10 + 10 = 40
    # Path to exit_b: 10 + 10 + 20 + 20 = 60
    res_a = find_route_dijkstra(graph, "room_101", "exit_a")
    res_b = find_route_dijkstra(graph, "room_101", "exit_b")

    assert res_a is not None and res_b is not None
    assert res_a[1] < res_b[1]


def test_dijkstra_blocked_node_returns_none(graph_builder, simple_building):
    """Test Dijkstra handles blocked node along the path."""
    graph = graph_builder.build_from_building_data(simple_building)
    graph.get_node("corridor_01").is_blocked = True

    res = find_route_dijkstra(graph, "room_101", "exit_01")
    assert res is None


def test_dijkstra_blocked_edge_returns_none(graph_builder, simple_building):
    """Test Dijkstra handles blocked edge."""
    graph = graph_builder.build_from_building_data(simple_building)
    edge = graph.get_edge("room_101", "corridor_01")
    edge.is_blocked = True

    res = find_route_dijkstra(graph, "room_101", "exit_01")
    assert res is None


def test_dijkstra_multi_target_search(graph_builder, fork_building):
    """Test multi-target Dijkstra search terminates with both targets."""
    graph = graph_builder.build_from_building_data(fork_building)
    results = dijkstra_search(graph, "room_101", target_node_ids={"exit_a", "exit_b"})

    assert "exit_a" in results
    assert "exit_b" in results
    assert results["exit_a"][0] == ["room_101", "corridor_main", "junction_01", "corridor_a", "exit_a"]
