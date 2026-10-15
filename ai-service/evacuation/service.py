"""Evacuation Service Facade for EvacuAI.

High-level interface connecting Graph Construction, Hazard Mapping,
Risk Evaluation, and Route Calculation.
"""

import logging
from typing import List, Optional, Union, Dict, Any
from evacuation.config import EvacuationConfig, DEFAULT_CONFIG
from evacuation.graph.builder import GraphBuilder
from evacuation.hazards.hazard_mapper import HazardMapper
from evacuation.models.building import BuildingData
from evacuation.models.hazard import HazardData, OccupancyData
from evacuation.models.route import (
    ErrorCode,
    EvacuationError,
    EvacuationResult,
)
from evacuation.routing.route_engine import RouteEngine

logger = logging.getLogger(__name__)


class EvacuationService:
    """Core Evacuation Service orchestrating the complete pipeline."""

    def __init__(self, config: Optional[EvacuationConfig] = None):
        self.config: EvacuationConfig = config or DEFAULT_CONFIG
        self.builder: GraphBuilder = GraphBuilder(self.config)
        self.hazard_mapper: HazardMapper = HazardMapper(self.config)
        self.route_engine: RouteEngine = RouteEngine(self.config)

    def calculate_evacuation(
        self,
        building: Union[BuildingData, Dict[str, Any]],
        start_node: str,
        exits: List[str],
        hazards: Optional[List[HazardData]] = None,
        occupancy: Optional[List[OccupancyData]] = None,
        algorithm: str = "astar",
    ) -> EvacuationResult:
        """Run complete evacuation route pipeline.

        Pipeline stages:
        1. Validate building data & build BuildingGraph.
        2. Apply dynamic hazards & occupancy congestion penalties.
        3. Execute multi-exit routing (A* or Dijkstra).
        4. Generate waypoints, steps, and explanations.
        """
        logger.info(f"Evacuation calculation requested for start_node='{start_node}' to exits={exits}.")

        # 1. Build Graph
        try:
            if isinstance(building, dict):
                graph = self.builder.build_from_dict(building)
            else:
                graph = self.builder.build_from_building_data(building)
        except Exception as exc:
            logger.error(f"Failed to build graph from building data: {exc}", exc_info=True)
            return EvacuationResult(
                success=False,
                error=EvacuationError(
                    code=ErrorCode.INVALID_BUILDING_DATA,
                    message=f"Invalid building data layout: {str(exc)}",
                ),
            )

        # 2. Apply Hazards & Occupancy
        try:
            self.hazard_mapper.apply_hazards_and_occupancy(
                graph=graph,
                hazards=hazards,
                occupancy=occupancy,
            )
        except Exception as exc:
            logger.error(f"Failed to apply hazards/occupancy: {exc}", exc_info=True)
            return EvacuationResult(
                success=False,
                error=EvacuationError(
                    code=ErrorCode.CALCULATION_ERROR,
                    message=f"Error applying dynamic hazards: {str(exc)}",
                ),
            )

        # 3. Calculate Route
        try:
            result = self.route_engine.find_route(
                graph=graph,
                start_node_id=start_node,
                destination_nodes=exits,
                algorithm=algorithm,
                hazards=hazards,
            )
            return result
        except Exception as exc:
            logger.error(f"Unexpected routing engine failure: {exc}", exc_info=True)
            return EvacuationResult(
                success=False,
                error=EvacuationError(
                    code=ErrorCode.CALCULATION_ERROR,
                    message=f"Routing calculation failed: {str(exc)}",
                ),
            )
