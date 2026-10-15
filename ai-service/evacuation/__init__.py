"""EvacuAI Evacuation Engine Package.

Provides high-performance, explainable 3D-ready emergency evacuation routing.
"""

from evacuation.config import EvacuationConfig, DEFAULT_CONFIG
from evacuation.graph import Node, Edge, BuildingGraph, GraphBuilder
from evacuation.hazards import HazardMapper, RiskScorer
from evacuation.routing import dijkstra_search, find_route_dijkstra, find_route_astar, RouteEngine
from evacuation.service import EvacuationService
from evacuation.models import (
    BuildingData,
    FloorData,
    NodeData,
    ConnectionData,
    NodeType,
    TransitionType,
    HazardType,
    HazardData,
    OccupancyData,
    ErrorCode,
    RouteStep,
    NodePoint,
    EvacuationRoute,
    RouteAlternative,
    EvacuationError,
    EvacuationResult,
)

__all__ = [
    "EvacuationConfig",
    "DEFAULT_CONFIG",
    "Node",
    "Edge",
    "BuildingGraph",
    "GraphBuilder",
    "HazardMapper",
    "RiskScorer",
    "dijkstra_search",
    "find_route_dijkstra",
    "find_route_astar",
    "RouteEngine",
    "EvacuationService",
    "BuildingData",
    "FloorData",
    "NodeData",
    "ConnectionData",
    "NodeType",
    "TransitionType",
    "HazardType",
    "HazardData",
    "OccupancyData",
    "ErrorCode",
    "RouteStep",
    "NodePoint",
    "EvacuationRoute",
    "RouteAlternative",
    "EvacuationError",
    "EvacuationResult",
]
