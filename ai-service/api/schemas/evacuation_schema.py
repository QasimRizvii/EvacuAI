"""API Request and Response Schemas for Evacuation Endpoints.

Provides validation, serialization, and OpenAPI documentation for evacuation requests.
"""

from typing import List, Optional, Dict, Any
from pydantic import BaseModel, Field, ConfigDict
from evacuation.config import EvacuationConfig
from evacuation.models.building import BuildingData
from evacuation.models.hazard import HazardData, OccupancyData
from evacuation.models.route import (
    EvacuationRoute,
    RouteAlternative,
    EvacuationError,
    EvacuationResult,
)


class EvacuationCalculateRequest(BaseModel):
    """Request payload for emergency evacuation calculation."""
    model_config = ConfigDict(
        populate_by_name=True,
        json_schema_extra={
            "example": {
                "startNode": "room_101",
                "exits": ["exit_01", "exit_02"],
                "hazards": [
                    {
                        "type": "fire",
                        "nodeId": "corridor_02",
                        "severity": 0.95,
                        "confidence": 0.90,
                        "active": True
                    }
                ],
                "occupancy": [
                    {
                        "nodeId": "corridor_01",
                        "personCount": 5
                    }
                ],
                "algorithm": "astar",
                "building": {
                    "id": "bldg_01",
                    "nodes": [
                        {"id": "room_101", "type": "room", "x": 0.0, "y": 0.0, "floor": 1},
                        {"id": "corridor_01", "type": "corridor", "x": 10.0, "y": 0.0, "floor": 1},
                        {"id": "corridor_02", "type": "corridor", "x": 20.0, "y": 0.0, "floor": 1},
                        {"id": "exit_01", "type": "exit", "x": 30.0, "y": 0.0, "floor": 1},
                        {"id": "exit_02", "type": "exit", "x": 10.0, "y": 20.0, "floor": 1}
                    ],
                    "connections": [
                        {"source": "room_101", "target": "corridor_01", "distance": 10.0},
                        {"source": "corridor_01", "target": "corridor_02", "distance": 10.0},
                        {"source": "corridor_02", "target": "exit_01", "distance": 10.0},
                        {"source": "corridor_01", "target": "exit_02", "distance": 20.0}
                    ]
                }
            }
        }
    )

    building: BuildingData = Field(..., description="Structured building model")
    start_node: str = Field(..., alias="startNode", description="Current user or sensor location node ID")
    exits: List[str] = Field(..., description="List of target emergency exit node IDs")
    hazards: List[HazardData] = Field(default_factory=list, description="Active fire, smoke, and blockage threats")
    occupancy: List[OccupancyData] = Field(default_factory=list, description="Crowd and people counts across nodes")
    algorithm: str = Field(
        default="astar",
        pattern="^(astar|dijkstra)$",
        description="Pathfinding algorithm: 'astar' (spatial heuristic) or 'dijkstra' (uniform-cost)"
    )
    config: Optional[EvacuationConfig] = Field(
        default=None,
        description="Optional custom parameter weights overriding defaults"
    )


class EvacuationCalculateResponse(BaseModel):
    """Successful evacuation calculation response."""
    model_config = ConfigDict(populate_by_name=True)

    success: bool = True
    recommended_route: Optional[EvacuationRoute] = Field(default=None, alias="recommendedRoute")
    alternative_routes: List[RouteAlternative] = Field(default_factory=list, alias="alternativeRoutes")
    selected_exit: Optional[str] = Field(default=None, alias="selectedExit")
    reason: Optional[str] = Field(default=None)
    metadata: Dict[str, Any] = Field(default_factory=dict)


class EvacuationErrorResponse(BaseModel):
    """Standardized failure response."""
    model_config = ConfigDict(populate_by_name=True)

    success: bool = False
    error: EvacuationError
    metadata: Dict[str, Any] = Field(default_factory=dict)
