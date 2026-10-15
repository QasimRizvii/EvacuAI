"""Weighted Graph Data Structure for Evacuation Routing.

Supports dynamic edge costs, blocked transitions, inter-floor connections,
and full graph traversal queries.
"""

from typing import Dict, List, Optional, Tuple, Any
from evacuation.graph.node import Node
from evacuation.models.building import NodeType, TransitionType


class Edge:
    """Graph edge representing a physical corridor or transition."""

    def __init__(
        self,
        source: str,
        target: str,
        distance: float,
        base_cost: Optional[float] = None,
        transition_type: TransitionType = TransitionType.HORIZONTAL,
        is_blocked: bool = False,
        metadata: Optional[Dict[str, Any]] = None,
    ):
        self.source: str = str(source)
        self.target: str = str(target)
        self.distance: float = max(0.0, float(distance))
        self.base_cost: float = float(base_cost) if base_cost is not None else self.distance
        self.current_cost: float = self.base_cost
        self.transition_type: TransitionType = (
            transition_type if isinstance(transition_type, TransitionType)
            else TransitionType(str(transition_type).lower())
        )
        self.is_blocked: bool = bool(is_blocked)
        self.hazard_penalty: float = 0.0
        self.transition_cost: float = 0.0
        self.metadata: Dict[str, Any] = metadata or {}

    def reset_dynamic_state(self) -> None:
        """Reset dynamic hazard and cost state back to base cost."""
        self.is_blocked = False
        self.hazard_penalty = 0.0
        self.transition_cost = 0.0
        self.current_cost = self.base_cost

    def compute_effective_cost(self, target_node: Optional[Node] = None) -> float:
        """Calculate total traversal cost including distance, transition, edge hazard, and target node penalties."""
        if self.is_blocked:
            return float("inf")
        if target_node is not None and target_node.is_blocked:
            return float("inf")

        node_penalty = target_node.total_node_cost if target_node is not None else 0.0
        total = self.distance + self.transition_cost + self.hazard_penalty + node_penalty
        return max(0.0, total)

    def __repr__(self) -> str:
        return (
            f"Edge({self.source} -> {self.target}, dist={self.distance:.2f}, "
            f"cost={self.current_cost:.2f}, blocked={self.is_blocked})"
        )


class BuildingGraph:
    """Graph representation of a building layout for evacuation analysis."""

    def __init__(self, building_id: str = "building_default"):
        self.building_id: str = building_id
        self._nodes: Dict[str, Node] = {}
        # Adjacency map: source_id -> {target_id: Edge}
        self._adjacency: Dict[str, Dict[str, Edge]] = {}

    def add_node(self, node: Node) -> None:
        """Add a node to the building graph."""
        self._nodes[node.id] = node
        if node.id not in self._adjacency:
            self._adjacency[node.id] = {}

    def get_node(self, node_id: str) -> Optional[Node]:
        """Retrieve a node by its ID."""
        return self._nodes.get(node_id)

    def has_node(self, node_id: str) -> bool:
        """Check if a node ID exists in graph."""
        return node_id in self._nodes

    @property
    def nodes(self) -> Dict[str, Node]:
        """Dictionary of all nodes in graph."""
        return self._nodes

    @property
    def node_count(self) -> int:
        return len(self._nodes)

    def add_edge(
        self,
        source: str,
        target: str,
        distance: float,
        base_cost: Optional[float] = None,
        transition_type: TransitionType = TransitionType.HORIZONTAL,
        bidirectional: bool = True,
        is_blocked: bool = False,
        metadata: Optional[Dict[str, Any]] = None,
    ) -> Edge:
        """Add a directed or bidirectional edge between two nodes."""
        if source not in self._nodes:
            raise ValueError(f"Source node '{source}' does not exist in graph.")
        if target not in self._nodes:
            raise ValueError(f"Target node '{target}' does not exist in graph.")

        forward_edge = Edge(
            source=source,
            target=target,
            distance=distance,
            base_cost=base_cost,
            transition_type=transition_type,
            is_blocked=is_blocked,
            metadata=metadata or {},
        )
        self._adjacency[source][target] = forward_edge

        if bidirectional:
            backward_edge = Edge(
                source=target,
                target=source,
                distance=distance,
                base_cost=base_cost,
                transition_type=transition_type,
                is_blocked=is_blocked,
                metadata=metadata or {},
            )
            self._adjacency[target][source] = backward_edge

        return forward_edge

    def get_edge(self, source: str, target: str) -> Optional[Edge]:
        """Retrieve the edge between source and target if it exists."""
        return self._adjacency.get(source, {}).get(target)

    def get_neighbors(self, node_id: str) -> List[Tuple[Node, Edge]]:
        """Return list of (neighbor_node, connecting_edge) for a given node."""
        if node_id not in self._adjacency:
            return []

        neighbors: List[Tuple[Node, Edge]] = []
        for target_id, edge in self._adjacency[node_id].items():
            target_node = self._nodes.get(target_id)
            if target_node is not None:
                neighbors.append((target_node, edge))
        return neighbors

    def get_all_edges(self) -> List[Edge]:
        """Return a flat list of all directed edges in the graph."""
        edges: List[Edge] = []
        for src, targets in self._adjacency.items():
            for tgt, edge in targets.items():
                edges.append(edge)
        return edges

    def reset_dynamic_costs(self) -> None:
        """Reset all node and edge dynamic modifiers to default baseline."""
        for node in self._nodes.values():
            node.reset_dynamic_state()
        for edge in self.get_all_edges():
            edge.reset_dynamic_state()

    def clone(self) -> "BuildingGraph":
        """Create an independent copy of the graph with all current node/edge states."""
        cloned = BuildingGraph(building_id=self.building_id)
        for node in self._nodes.values():
            new_node = Node(
                node_id=node.id,
                node_type=node.type,
                x=node.x,
                y=node.y,
                floor=node.floor,
                z=node.z,
                name=node.name,
                metadata=dict(node.metadata),
            )
            new_node.is_blocked = node.is_blocked
            new_node.hazard_penalty = node.hazard_penalty
            new_node.congestion_penalty = node.congestion_penalty
            new_node.hazard_types = list(node.hazard_types)
            cloned.add_node(new_node)

        for edge in self.get_all_edges():
            new_edge = Edge(
                source=edge.source,
                target=edge.target,
                distance=edge.distance,
                base_cost=edge.base_cost,
                transition_type=edge.transition_type,
                is_blocked=edge.is_blocked,
                metadata=dict(edge.metadata),
            )
            new_edge.hazard_penalty = edge.hazard_penalty
            new_edge.transition_cost = edge.transition_cost
            new_edge.current_cost = edge.current_cost
            cloned._adjacency[edge.source][edge.target] = new_edge

        return cloned
