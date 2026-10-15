"""Hazard and Occupancy Mapping for Evacuation Graph.

Maps active physical hazards (fire, smoke, blockages) and crowd densities
onto graph nodes and edges, calculating direct blockages and proximity effects.
"""

import logging
from typing import List, Optional
from evacuation.config import EvacuationConfig, DEFAULT_CONFIG
from evacuation.graph.graph import BuildingGraph
from evacuation.models.hazard import HazardData, HazardType, OccupancyData

logger = logging.getLogger(__name__)


class HazardMapper:
    """Applies dynamic hazards and occupancy loads to a BuildingGraph."""

    def __init__(self, config: Optional[EvacuationConfig] = None):
        self.config: EvacuationConfig = config or DEFAULT_CONFIG

    def apply_hazards_and_occupancy(
        self,
        graph: BuildingGraph,
        hazards: Optional[List[HazardData]] = None,
        occupancy: Optional[List[OccupancyData]] = None,
    ) -> None:
        """Apply active hazards and crowd density to update dynamic weights across the graph."""
        # 1. Reset dynamic states to pristine base costs
        graph.reset_dynamic_costs()

        # 2. Process Hazards
        if hazards:
            for hazard in hazards:
                if not hazard.active:
                    continue  # Ignore inactive hazards
                self._apply_single_hazard(graph, hazard)

        # 3. Process Occupancy
        if occupancy:
            for occ in occupancy:
                self._apply_single_occupancy(graph, occ)

        # 4. Recalculate all edge current_costs
        for edge in graph.get_all_edges():
            target_node = graph.get_node(edge.target)
            edge.current_cost = edge.compute_effective_cost(target_node)

        logger.debug("Applied dynamic hazards and occupancy to building graph.")

    def _apply_single_hazard(self, graph: BuildingGraph, hazard: HazardData) -> None:
        """Apply a single active hazard to target node or edge, including proximity diffusion."""
        severity = max(0.0, min(1.0, hazard.severity))
        confidence = max(0.0, min(1.0, hazard.confidence))
        effective_weight = severity * confidence

        # Edge-level hazard
        if hazard.edge_source and hazard.edge_target:
            edge = graph.get_edge(hazard.edge_source, hazard.edge_target)
            if edge:
                self._apply_edge_hazard(edge, hazard, effective_weight)
            # Also apply to reverse direction if bidirectional
            reverse_edge = graph.get_edge(hazard.edge_target, hazard.edge_source)
            if reverse_edge:
                self._apply_edge_hazard(reverse_edge, hazard, effective_weight)
            return

        # Node-level hazard
        if not hazard.node_id:
            return

        node = graph.get_node(hazard.node_id)
        if node is None:
            logger.warning(f"Hazard specified for unknown node_id '{hazard.node_id}'.")
            return

        node.hazard_types.append(hazard.type.value)

        # Structural / passage blockages
        if hazard.type in (
            HazardType.BLOCKED_DOOR,
            HazardType.BLOCKED_CORRIDOR,
            HazardType.BLOCKED_EXIT,
            HazardType.BLOCKED_PASSAGE,
            HazardType.STRUCTURAL_DAMAGE,
        ):
            node.is_blocked = True
            logger.info(f"Node '{node.id}' blocked by hazard '{hazard.type.value}'.")
            return

        # Fire Hazard
        if hazard.type == HazardType.FIRE:
            if severity >= self.config.fire_block_severity_threshold:
                node.is_blocked = True
                logger.info(f"Node '{node.id}' blocked due to severe fire (severity={severity:.2f}).")
            else:
                penalty = self.config.fire_base_penalty * effective_weight
                node.hazard_penalty += penalty

            # 1-hop proximity smoke/heat diffusion
            for neighbor_node, _ in graph.get_neighbors(node.id):
                if not neighbor_node.is_blocked:
                    neighbor_node.hazard_penalty += (
                        self.config.smoke_proximity_penalty * effective_weight
                    )

        # Smoke Hazard
        elif hazard.type == HazardType.SMOKE:
            penalty = self.config.smoke_base_penalty * effective_weight
            node.hazard_penalty += penalty

            # 1-hop proximity smoke diffusion
            for neighbor_node, _ in graph.get_neighbors(node.id):
                if not neighbor_node.is_blocked:
                    neighbor_node.hazard_penalty += (
                        (self.config.smoke_base_penalty * 0.3) * effective_weight
                    )

        # Generic / Unknown Hazard
        else:
            penalty = self.config.unknown_hazard_penalty * effective_weight
            node.hazard_penalty += penalty

    def _apply_edge_hazard(self, edge, hazard: HazardData, effective_weight: float) -> None:
        """Apply hazard directly to an edge."""
        if hazard.type in (
            HazardType.BLOCKED_DOOR,
            HazardType.BLOCKED_CORRIDOR,
            HazardType.BLOCKED_EXIT,
            HazardType.BLOCKED_PASSAGE,
            HazardType.STRUCTURAL_DAMAGE,
        ) or (hazard.type == HazardType.FIRE and hazard.severity >= self.config.fire_block_severity_threshold):
            edge.is_blocked = True
        elif hazard.type == HazardType.FIRE:
            edge.hazard_penalty += self.config.fire_base_penalty * effective_weight
        elif hazard.type == HazardType.SMOKE:
            edge.hazard_penalty += self.config.smoke_base_penalty * effective_weight
        else:
            edge.hazard_penalty += self.config.unknown_hazard_penalty * effective_weight

    def _apply_single_occupancy(self, graph: BuildingGraph, occ: OccupancyData) -> None:
        """Apply occupancy/congestion penalty to node."""
        node = graph.get_node(occ.node_id)
        if node is None:
            return

        count = max(0, occ.person_count)
        penalty = count * self.config.occupancy_cost_multiplier * occ.confidence

        if count >= self.config.high_occupancy_threshold:
            penalty += self.config.high_occupancy_extra_penalty * occ.confidence

        node.congestion_penalty += penalty
