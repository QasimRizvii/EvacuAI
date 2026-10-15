"""Equivalence tests comparing A* and Dijkstra algorithms.

Guarantees that A* and Dijkstra always produce identical optimal route costs
across various graph structures with non-negative edge costs.
"""

import pytest
import random
from evacuation.graph.graph import BuildingGraph
from evacuation.graph.node import Node
from evacuation.models.building import NodeType
from evacuation.routing.astar import find_route_astar
from evacuation.routing.dijkstra import find_route_dijkstra


def test_astar_dijkstra_equivalence_simple(graph_builder, simple_building):
    """Test A* and Dijkstra produce identical cost and path on simple building."""
    graph = graph_builder.build_from_building_data(simple_building)
    astar_res = find_route_astar(graph, "room_101", "exit_01")
    dijkstra_res = find_route_dijkstra(graph, "room_101", "exit_01")

    assert astar_res is not None and dijkstra_res is not None
    assert astar_res[0] == dijkstra_res[0]  # Exact path
    assert pytest.approx(astar_res[1], rel=1e-4) == dijkstra_res[1]  # Exact cost
    assert pytest.approx(astar_res[2], rel=1e-4) == dijkstra_res[2]  # Exact distance


def test_astar_dijkstra_equivalence_complex_office(graph_builder, complex_office_building):
    """Test equivalence on complex office layout for all exits."""
    graph = graph_builder.build_from_building_data(complex_office_building)
    exits = ["exit_north", "exit_east", "exit_south"]

    for ex in exits:
        astar_res = find_route_astar(graph, "room_A", ex)
        dijkstra_res = find_route_dijkstra(graph, "room_A", ex)

        assert (astar_res is None) == (dijkstra_res is None)
        if astar_res and dijkstra_res:
            assert pytest.approx(astar_res[1], rel=1e-4) == dijkstra_res[1]


def test_astar_dijkstra_equivalence_randomized_grid_graphs():
    """Generate 20 randomized grid graphs with dynamic weights and verify cost equivalence."""
    random.seed(42)

    for run_idx in range(20):
        graph = BuildingGraph(f"random_grid_{run_idx}")
        grid_size = 5

        # Create grid nodes with spatial coordinates
        for x in range(grid_size):
            for y in range(grid_size):
                nid = f"n_{x}_{y}"
                graph.add_node(Node(nid, NodeType.CORRIDOR, x=x * 10.0, y=y * 10.0, floor=1))

        # Add random weighted edges
        for x in range(grid_size):
            for y in range(grid_size):
                curr = f"n_{x}_{y}"
                if x + 1 < grid_size:
                    neighbor = f"n_{x+1}_{y}"
                    dist = 10.0
                    weight = dist + random.uniform(0.0, 50.0)
                    graph.add_edge(curr, neighbor, distance=dist, base_cost=weight, bidirectional=True)
                if y + 1 < grid_size:
                    neighbor = f"n_{x}_{y+1}"
                    dist = 10.0
                    weight = dist + random.uniform(0.0, 50.0)
                    graph.add_edge(curr, neighbor, distance=dist, base_cost=weight, bidirectional=True)

        # Random start and goal
        start_id = "n_0_0"
        goal_id = f"n_{grid_size-1}_{grid_size-1}"

        astar_res = find_route_astar(graph, start_id, goal_id)
        dijkstra_res = find_route_dijkstra(graph, start_id, goal_id)

        assert astar_res is not None
        assert dijkstra_res is not None
        # A* and Dijkstra must find the exact same minimal cost
        assert pytest.approx(astar_res[1], rel=1e-4) == dijkstra_res[1]
