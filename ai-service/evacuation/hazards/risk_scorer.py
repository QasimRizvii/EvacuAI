"""Deterministic Risk Scoring and Route Explanation for EvacuAI.

Calculates normalized safety risk scores [0.0 - 1.0] and produces
clear, transparent natural language explanations for evacuation route selections.
"""

import math
from typing import List, Optional, Dict, Any
from evacuation.config import EvacuationConfig, DEFAULT_CONFIG
from evacuation.graph.graph import BuildingGraph
from evacuation.models.hazard import HazardData, HazardType


class RiskScorer:
    """Evaluates route risk and generates explainable selection rationale."""

    def __init__(self, config: Optional[EvacuationConfig] = None):
        self.config: EvacuationConfig = config or DEFAULT_CONFIG

    def calculate_route_risk(
        self,
        graph: BuildingGraph,
        node_path: List[str],
        base_distance: float,
        total_cost: float,
    ) -> float:
        """Compute normalized route risk score from 0.0 (safe) to 1.0 (critical).

        The score is derived from the proportion of hazard and congestion penalties
        relative to the physical traversal baseline.
        """
        if not node_path:
            return 1.0

        for node_id in node_path:
            node = graph.get_node(node_id)
            if node and node.is_blocked:
                return 1.0

        # Excess dynamic penalty above pure physical baseline
        excess_cost = max(0.0, total_cost - base_distance)
        if excess_cost <= 0.001:
            return 0.0

        # Asymptotic normalization to [0.0, 1.0]
        # At excess_cost = 200 (moderate smoke / crowd), risk is ~0.5
        # At excess_cost >= 1000 (near fire), risk approaches 0.95+
        normalized_risk = 1.0 - math.exp(-excess_cost / 300.0)
        return round(float(min(1.0, max(0.0, normalized_risk))), 4)

    def identify_avoided_hazards(
        self,
        graph: BuildingGraph,
        chosen_path: List[str],
        all_hazards: Optional[List[HazardData]] = None,
    ) -> List[str]:
        """Identify hazardous locations that the route successfully navigated around."""
        if not all_hazards:
            return []

        path_set = set(chosen_path)
        avoided: List[str] = []

        for hazard in all_hazards:
            if not hazard.active:
                continue
            if hazard.node_id and hazard.node_id not in path_set:
                avoided.append(f"{hazard.type.value} at node {hazard.node_id}")
            elif hazard.edge_source and hazard.edge_target:
                edge_tuple = (hazard.edge_source, hazard.edge_target)
                if edge_tuple not in zip(chosen_path[:-1], chosen_path[1:]):
                    avoided.append(f"{hazard.type.value} on path {hazard.edge_source}->{hazard.edge_target}")

        return list(dict.fromkeys(avoided))  # preserve order & unique

    def generate_explanation(
        self,
        graph: BuildingGraph,
        recommended_exit: str,
        recommended_distance: float,
        recommended_risk: float,
        avoided_hazards: List[str],
        rejected_exits_info: Optional[List[Dict[str, Any]]] = None,
    ) -> str:
        """Produce a human-readable, deterministic explanation for why the route was chosen."""
        parts = []

        # Base recommendation statement
        exit_node = graph.get_node(recommended_exit)
        exit_label = exit_node.name if (exit_node and exit_node.name) else recommended_exit

        parts.append(
            f"Recommended path leads to '{exit_label}' (total distance: {recommended_distance:.1f}m, "
            f"risk rating: {'minimal' if recommended_risk < 0.15 else 'moderate' if recommended_risk < 0.5 else 'elevated'})."
        )

        if avoided_hazards:
            hazard_summary = ", ".join(avoided_hazards[:2])
            if len(avoided_hazards) > 2:
                hazard_summary += f" and {len(avoided_hazards) - 2} other hazardous zones"
            parts.append(f"Successfully bypassed active threat(s): {hazard_summary}.")

        if rejected_exits_info:
            for rej in rejected_exits_info:
                if rej.get("reason"):
                    parts.append(f"Exit '{rej.get('exit')}' was bypassed: {rej.get('reason')}.")

        return " ".join(parts)
