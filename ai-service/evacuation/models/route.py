"""Route and Evacuation Response Models for Evacuation Engine.

Strongly typed representations of evacuation results, waypoints,
alternative routes, and structured error payloads.
"""

from enum import Enum
from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field, ConfigDict


class ErrorCode(str, Enum):
    """Standard error codes returned by the Evacuation Engine."""
    INVALID_START_NODE = "INVALID_START_NODE"
    INVALID_EXITS = "INVALID_EXITS"
    INVALID_BUILDING_DATA = "INVALID_BUILDING_DATA"
    START_NODE_BLOCKED = "START_NODE_BLOCKED"
    NO_SAFE_ROUTE = "NO_SAFE_ROUTE"
    ALL_EXITS_BLOCKED = "ALL_EXITS_BLOCKED"
    CALCULATION_ERROR = "CALCULATION_ERROR"


class RouteStep(BaseModel):
    """Step-by-step instruction along an evacuation route."""
    model_config = ConfigDict(populate_by_name=True)

    step_index: int = Field(..., alias="stepIndex")
    from_node: str = Field(..., alias="fromNode")
    to_node: str = Field(..., alias="toNode")
    instruction: str = Field(..., description="Actionable human instruction e.g. 'Proceed down corridor to Staircase 1'")
    floor: int = Field(default=1)
    distance: float = Field(default=0.0, description="Step distance in meters")
    transition_type: str = Field(default="horizontal", alias="transitionType")


class NodePoint(BaseModel):
    """Spatial coordinate representation of a path waypoint for 3D rendering."""
    model_config = ConfigDict(populate_by_name=True)

    id: str
    x: float
    y: float
    floor: int
    z: Optional[float] = None
    type: str = "corridor"


class EvacuationRoute(BaseModel):
    """Calculated safe evacuation route."""
    model_config = ConfigDict(populate_by_name=True)

    nodes: List[str] = Field(..., description="Ordered list of node IDs along path")
    waypoints: List[NodePoint] = Field(default_factory=list, description="Ordered 3D-ready coordinate waypoints")
    distance: float = Field(..., description="Total physical distance in meters")
    cost: float = Field(..., description="Total risk-adjusted dynamic cost")
    risk_score: float = Field(..., alias="riskScore", description="Normalized risk score [0.0 (safe) - 1.0 (critical)]")
    steps: List[RouteStep] = Field(default_factory=list, description="Turn-by-turn navigation instructions")
    exit_node: str = Field(..., alias="exitNode", description="Target exit node reached")
    hazards_avoided: List[str] = Field(default_factory=list, alias="hazardsAvoided", description="Hazards bypassed by this route")


class RouteAlternative(BaseModel):
    """Alternative evacuation route."""
    model_config = ConfigDict(populate_by_name=True)

    route_index: int = Field(..., alias="routeIndex")
    route: EvacuationRoute
    reason: str = Field(..., description="Why this alternative is provided and how it differs")


class EvacuationError(BaseModel):
    """Structured error information."""
    model_config = ConfigDict(populate_by_name=True)

    code: ErrorCode
    message: str
    details: Optional[Dict[str, Any]] = None


class EvacuationResult(BaseModel):
    """Full response returned by the evacuation service."""
    model_config = ConfigDict(populate_by_name=True)

    success: bool
    recommended_route: Optional[EvacuationRoute] = Field(default=None, alias="recommendedRoute")
    alternative_routes: List[RouteAlternative] = Field(default_factory=list, alias="alternativeRoutes")
    selected_exit: Optional[str] = Field(default=None, alias="selectedExit")
    reason: Optional[str] = Field(default=None, description="Explanation of why this route was selected")
    error: Optional[EvacuationError] = None
    metadata: Dict[str, Any] = Field(default_factory=dict)
