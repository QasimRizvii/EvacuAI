"""Node representation for the Evacuation Graph.

Each node stores 3D-ready spatial coordinates, floor information,
node classification, dynamic hazard and congestion penalties, and blockage states.
"""

from typing import Any, Dict, Optional
from evacuation.models.building import NodeType


class Node:
    """Graph node representing a physical location/waypoint."""

    def __init__(
        self,
        node_id: str,
        node_type: NodeType = NodeType.CORRIDOR,
        x: float = 0.0,
        y: float = 0.0,
        floor: int = 1,
        z: Optional[float] = None,
        name: Optional[str] = None,
        metadata: Optional[Dict[str, Any]] = None,
    ):
        self.id: str = str(node_id)
        self.type: NodeType = node_type if isinstance(node_type, NodeType) else NodeType(str(node_type).lower())
        self.x: float = float(x)
        self.y: float = float(y)
        self.floor: int = int(floor)
        self.z: Optional[float] = float(z) if z is not None else None
        self.name: Optional[str] = name
        self.metadata: Dict[str, Any] = metadata or {}

        # Dynamic state
        self.is_blocked: bool = False
        self.hazard_penalty: float = 0.0
        self.congestion_penalty: float = 0.0
        self.hazard_types: list[str] = []

    def reset_dynamic_state(self) -> None:
        """Reset dynamic hazard and congestion modifiers."""
        self.is_blocked = False
        self.hazard_penalty = 0.0
        self.congestion_penalty = 0.0
        self.hazard_types.clear()

    @property
    def total_node_cost(self) -> float:
        """Sum of dynamic penalties on this node."""
        if self.is_blocked:
            return float("inf")
        return self.hazard_penalty + self.congestion_penalty

    def __repr__(self) -> str:
        return f"Node(id='{self.id}', type='{self.type.value}', floor={self.floor}, x={self.x}, y={self.y}, blocked={self.is_blocked})"
