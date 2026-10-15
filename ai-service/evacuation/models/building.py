"""3D-Ready Building Data Models for Evacuation Engine.

Represents structured building data including floors, rooms, corridors,
doors, stairs, exits, junctions, and connections.
"""

from enum import Enum
from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field, ConfigDict


class NodeType(str, Enum):
    """Standard supported node types in a building."""
    ROOM = "room"
    CORRIDOR = "corridor"
    DOOR = "door"
    STAIR = "stair"
    ELEVATOR = "elevator"
    RAMP = "ramp"
    EXIT = "exit"
    JUNCTION = "junction"
    HALLWAY = "hallway"
    LOBBY = "lobby"
    OTHER = "other"


class TransitionType(str, Enum):
    """Types of inter-floor or structural transitions."""
    HORIZONTAL = "horizontal"
    STAIRS = "stairs"
    ELEVATOR = "elevator"
    RAMP = "ramp"


class NodeData(BaseModel):
    """Node representing a discrete point or area in the building."""
    model_config = ConfigDict(populate_by_name=True)

    id: str = Field(..., description="Unique node identifier")
    type: NodeType = Field(default=NodeType.CORRIDOR, description="Type of node")
    x: float = Field(default=0.0, description="X coordinate in meters or grid units")
    y: float = Field(default=0.0, description="Y coordinate in meters or grid units")
    floor: int = Field(default=1, description="Floor index or level (1, 2, ...)")
    z: Optional[float] = Field(default=None, description="Optional absolute Z elevation in meters")
    name: Optional[str] = Field(default=None, description="Human readable name (e.g., Room 101)")
    metadata: Dict[str, Any] = Field(default_factory=dict, description="Arbitrary metadata")


class ConnectionData(BaseModel):
    """Connection/Edge between two nodes."""
    model_config = ConfigDict(populate_by_name=True)

    source: str = Field(..., description="Source node ID")
    target: str = Field(..., description="Target node ID")
    distance: Optional[float] = Field(default=None, description="Optional manual distance in meters")
    bidirectional: bool = Field(default=True, description="Whether traversal is allowed both ways")
    transition_type: TransitionType = Field(
        default=TransitionType.HORIZONTAL,
        description="Transition type (stairs, elevator, ramp, horizontal)"
    )
    is_blocked: bool = Field(default=False, description="Initial static blockage flag")
    metadata: Dict[str, Any] = Field(default_factory=dict, description="Edge metadata")


class RoomData(BaseModel):
    """Structured room information from floorplan."""
    model_config = ConfigDict(populate_by_name=True)

    id: str
    name: Optional[str] = None
    type: Optional[str] = "room"
    floor: int = 1
    x: float = 0.0
    y: float = 0.0
    width: Optional[float] = None
    height: Optional[float] = None
    connected_doors: List[str] = Field(default_factory=list)


class FloorData(BaseModel):
    """Floor-level metadata and structured objects."""
    model_config = ConfigDict(populate_by_name=True)

    floor_number: int = Field(default=1, alias="floorNumber")
    floor_id: Optional[str] = Field(default=None, alias="floorId")
    name: Optional[str] = None
    height: float = Field(default=3.5, description="Floor ceiling height in meters")
    nodes: List[NodeData] = Field(default_factory=list)
    connections: List[ConnectionData] = Field(default_factory=list)


class BuildingData(BaseModel):
    """Full building structured model, supporting both flat and floor-grouped schemas."""
    model_config = ConfigDict(populate_by_name=True)

    id: Optional[str] = Field(default="building_default", description="Building identifier")
    name: Optional[str] = Field(default="EvacuAI Facility", description="Building name")
    floors: List[FloorData] = Field(default_factory=list, description="Floor-level structures")
    nodes: List[NodeData] = Field(default_factory=list, description="Flat list of all nodes")
    connections: List[ConnectionData] = Field(default_factory=list, description="Flat list of all connections")
    metadata: Dict[str, Any] = Field(default_factory=dict)

    def get_all_nodes(self) -> List[NodeData]:
        """Aggregate nodes from both top-level and floor-level definitions."""
        node_map: Dict[str, NodeData] = {}
        for floor in self.floors:
            for node in floor.nodes:
                if node.floor == 1 and floor.floor_number != 1 and "floor" not in node.model_fields_set:
                    node.floor = floor.floor_number
                node_map[node.id] = node
        for node in self.nodes:
            node_map[node.id] = node
        return list(node_map.values())

    def get_all_connections(self) -> List[ConnectionData]:
        """Aggregate connections from both top-level and floor-level definitions."""
        conns: List[ConnectionData] = []
        for floor in self.floors:
            conns.extend(floor.connections)
        conns.extend(self.connections)
        return conns
