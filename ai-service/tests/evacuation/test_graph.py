"""Unit tests for BuildingGraph and GraphBuilder."""

import pytest
import math
from evacuation.models.building import (
    BuildingData,
    NodeData,
    ConnectionData,
    NodeType,
    TransitionType,
)
from evacuation.graph.node import Node
from evacuation.graph.graph import BuildingGraph, Edge
from evacuation.graph.builder import GraphBuilder


def test_node_creation():
    """Test node initialization and property tracking."""
    node = Node(
        node_id="room_101",
        node_type=NodeType.ROOM,
        x=10.5,
        y=20.5,
        floor=2,
        z=7.0,
        name="Conference Room",
    )
    assert node.id == "room_101"
    assert node.type == NodeType.ROOM
    assert node.floor == 2
    assert node.x == 10.5
    assert node.y == 20.5
    assert node.z == 7.0
    assert not node.is_blocked
    assert node.total_node_cost == 0.0


def test_graph_add_nodes_and_edges():
    """Test adding nodes and bidirectional edges in BuildingGraph."""
    graph = BuildingGraph("test_bldg")
    n1 = Node("n1", NodeType.ROOM, 0, 0, 1)
    n2 = Node("n2", NodeType.CORRIDOR, 10, 0, 1)
    graph.add_node(n1)
    graph.add_node(n2)

    edge = graph.add_edge("n1", "n2", distance=10.0, bidirectional=True)
    assert edge.source == "n1"
    assert edge.target == "n2"
    assert edge.distance == 10.0

    # Test reverse direction exists
    rev_edge = graph.get_edge("n2", "n1")
    assert rev_edge is not None
    assert rev_edge.distance == 10.0

    neighbors_n1 = graph.get_neighbors("n1")
    assert len(neighbors_n1) == 1
    assert neighbors_n1[0][0].id == "n2"


def test_graph_builder_euclidean_distance(graph_builder, simple_building):
    """Test automatic Euclidean distance calculation between coordinates."""
    graph = graph_builder.build_from_building_data(simple_building)
    assert graph.node_count == 3

    # Check edges
    edge_1 = graph.get_edge("room_101", "corridor_01")
    assert edge_1 is not None
    assert edge_1.distance == 10.0

    edge_2 = graph.get_edge("corridor_01", "exit_01")
    assert edge_2 is not None
    assert edge_2.distance == 15.0


def test_graph_builder_multi_floor_stairs(graph_builder, multi_floor_building):
    """Test stair transition cost and vertical distance between floors."""
    graph = graph_builder.build_from_building_data(multi_floor_building)
    assert graph.node_count == 6

    # Stair transition edge
    stair_edge = graph.get_edge("stair_2f", "stair_1f")
    assert stair_edge is not None
    assert stair_edge.transition_type == TransitionType.STAIRS
    # Base cost should include stairs transition cost penalty
    assert stair_edge.base_cost > stair_edge.distance


def test_graph_builder_rejects_missing_node_connections(graph_builder):
    """Test that GraphBuilder raises ValueError when a connection references non-existent node."""
    bldg = BuildingData(
        nodes=[NodeData(id="n1", type=NodeType.ROOM)],
        connections=[ConnectionData(source="n1", target="non_existent_node")],
    )
    with pytest.raises(ValueError, match="not found in graph"):
        graph_builder.build_from_building_data(bldg)


def test_graph_clone_independence(graph_builder, simple_building):
    """Test that cloning graph produces deep independent copy."""
    graph = graph_builder.build_from_building_data(simple_building)
    cloned = graph.clone()

    # Modify cloned graph
    node = cloned.get_node("room_101")
    node.is_blocked = True

    # Original should be unmodified
    assert not graph.get_node("room_101").is_blocked
    assert cloned.get_node("room_101").is_blocked
