"""Graph Builder for converting structured Building Data to BuildingGraph.

Calculates Euclidean distances for same-floor paths, 3D multi-floor transitions,
validates connectivity, and sets up transition metadata.
"""

import math
import logging
from typing import Dict, Any, Optional, Union
from evacuation.config import EvacuationConfig, DEFAULT_CONFIG
from evacuation.graph.graph import BuildingGraph
from evacuation.graph.node import Node
from evacuation.models.building import (
    BuildingData,
    NodeData,
    ConnectionData,
    NodeType,
    TransitionType,
)

logger = logging.getLogger(__name__)


class GraphBuilder:
    """Constructs and validates a BuildingGraph from structured data."""

    def __init__(self, config: Optional[EvacuationConfig] = None):
        self.config: EvacuationConfig = config or DEFAULT_CONFIG

    def build_from_building_data(self, data: BuildingData) -> BuildingGraph:
        """Construct BuildingGraph from a validated BuildingData model."""
        graph = BuildingGraph(building_id=data.id or "building_default")

        # 1. Add all nodes
        nodes = data.get_all_nodes()
        if not nodes:
            logger.warning("BuildingData has no nodes defined.")

        for node_data in nodes:
            node = Node(
                node_id=node_data.id,
                node_type=node_data.type,
                x=node_data.x,
                y=node_data.y,
                floor=node_data.floor,
                z=node_data.z,
                name=node_data.name,
                metadata=dict(node_data.metadata),
            )
            graph.add_node(node)

        # 2. Add all connections
        connections = data.get_all_connections()
        for conn in connections:
            self._add_connection_to_graph(graph, conn)

        logger.info(
            f"Successfully built BuildingGraph '{graph.building_id}' with "
            f"{graph.node_count} nodes and {len(graph.get_all_edges())} directed edges."
        )
        return graph

    def build_from_dict(self, data_dict: Dict[str, Any]) -> BuildingGraph:
        """Construct BuildingGraph from raw dictionary / JSON."""
        building_data = BuildingData.model_validate(data_dict)
        return self.build_from_building_data(building_data)

    def _calculate_distance_and_cost(
        self,
        node_a: Node,
        node_b: Node,
        conn: ConnectionData,
    ) -> tuple[float, float, TransitionType]:
        """Compute physical distance, base traversal cost, and transition type between two nodes."""
        dx = node_b.x - node_a.x
        dy = node_b.y - node_a.y
        floor_diff = abs(node_b.floor - node_a.floor)

        # Determine transition type
        transition_type = conn.transition_type
        if floor_diff > 0 and transition_type == TransitionType.HORIZONTAL:
            # Auto-detect stairs if connecting across floors
            if node_a.type == NodeType.ELEVATOR or node_b.type == NodeType.ELEVATOR:
                transition_type = TransitionType.ELEVATOR
            elif node_a.type == NodeType.RAMP or node_b.type == NodeType.RAMP:
                transition_type = TransitionType.RAMP
            else:
                transition_type = TransitionType.STAIRS

        # Calculate physical distance
        if conn.distance is not None and conn.distance > 0:
            distance = float(conn.distance)
        elif floor_diff == 0:
            # Same floor 2D Euclidean distance
            distance = math.sqrt(dx * dx + dy * dy)
            if distance == 0.0:
                distance = 1.0  # minimal step distance
        else:
            # Multi-floor 3D Euclidean distance
            dz = floor_diff * self.config.floor_height_meters
            if node_a.z is not None and node_b.z is not None:
                dz = abs(node_b.z - node_a.z)
            distance = math.sqrt(dx * dx + dy * dy + dz * dz)
            if distance == 0.0:
                distance = floor_diff * self.config.stairs_floor_distance_equivalent_meters

        # Calculate base cost with transition penalties
        base_cost = distance * self.config.base_cost_per_meter
        if transition_type == TransitionType.STAIRS:
            base_cost += self.config.stairs_transition_cost * max(1, floor_diff)
        elif transition_type == TransitionType.ELEVATOR:
            base_cost += self.config.elevator_transition_cost * max(1, floor_diff)
        elif transition_type == TransitionType.RAMP:
            base_cost += self.config.ramp_transition_cost * max(1, floor_diff)

        return distance, base_cost, transition_type

    def _add_connection_to_graph(self, graph: BuildingGraph, conn: ConnectionData) -> None:
        """Validate and insert edge into graph."""
        if not graph.has_node(conn.source):
            raise ValueError(f"Cannot add connection: source node '{conn.source}' not found in graph.")
        if not graph.has_node(conn.target):
            raise ValueError(f"Cannot add connection: target node '{conn.target}' not found in graph.")

        node_a = graph.get_node(conn.source)
        node_b = graph.get_node(conn.target)
        if node_a is None or node_b is None:
            return

        distance, base_cost, transition_type = self._calculate_distance_and_cost(node_a, node_b, conn)

        graph.add_edge(
            source=conn.source,
            target=conn.target,
            distance=distance,
            base_cost=base_cost,
            transition_type=transition_type,
            bidirectional=conn.bidirectional,
            is_blocked=conn.is_blocked,
            metadata=conn.metadata,
        )
