"""High-Level Evacuation Route Engine.

Orchestrates multi-exit pathfinding, candidate exit evaluation,
alternative route generation with edge-penalty diversity, waypoint generation,
and turn-by-turn navigation guidance.
"""

import logging
from typing import List, Optional, Dict, Any, Tuple
from evacuation.config import EvacuationConfig, DEFAULT_CONFIG
from evacuation.graph.graph import BuildingGraph
from evacuation.graph.node import Node
from evacuation.hazards.risk_scorer import RiskScorer
from evacuation.models.hazard import HazardData
from evacuation.models.route import (
    ErrorCode,
    EvacuationError,
    EvacuationResult,
    EvacuationRoute,
    NodePoint,
    RouteAlternative,
    RouteStep,
)
from evacuation.routing.astar import find_route_astar
from evacuation.routing.dijkstra import find_route_dijkstra

logger = logging.getLogger(__name__)


class RouteEngine:
    """Core routing engine for EvacuAI."""

    def __init__(self, config: Optional[EvacuationConfig] = None):
        self.config: EvacuationConfig = config or DEFAULT_CONFIG
        self.risk_scorer: RiskScorer = RiskScorer(self.config)

    def find_route(
        self,
        graph: BuildingGraph,
        start_node_id: str,
        destination_nodes: List[str],
        algorithm: str = "astar",
        hazards: Optional[List[HazardData]] = None,
    ) -> EvacuationResult:
        """Find the optimal safe evacuation route to the best available exit.

        Args:
            graph: Prepared BuildingGraph with dynamic edge costs.
            start_node_id: Starting location waypoint.
            destination_nodes: List of valid exit node IDs.
            algorithm: Algorithm to use ('astar' or 'dijkstra').
            hazards: List of active hazards (for risk evaluation and explanation).

        Returns:
            EvacuationResult containing recommended route, alternatives, and explanations.
        """
        logger.info(
            f"Routing started: from '{start_node_id}' to exits {destination_nodes} "
            f"using algorithm '{algorithm}'."
        )

        # 1. Validate Start Node
        start_node = graph.get_node(start_node_id)
        if start_node is None:
            logger.error(f"Start node '{start_node_id}' does not exist in graph.")
            return EvacuationResult(
                success=False,
                error=EvacuationError(
                    code=ErrorCode.INVALID_START_NODE,
                    message=f"Starting location '{start_node_id}' does not exist in building layout.",
                ),
            )

        if start_node.is_blocked:
            logger.warning(f"Start node '{start_node_id}' is directly blocked by hazards.")
            return EvacuationResult(
                success=False,
                error=EvacuationError(
                    code=ErrorCode.START_NODE_BLOCKED,
                    message=f"Starting location '{start_node_id}' is directly compromised or blocked.",
                ),
            )

        # 2. Validate Destinations (Exits)
        if not destination_nodes:
            return EvacuationResult(
                success=False,
                error=EvacuationError(
                    code=ErrorCode.INVALID_EXITS,
                    message="No emergency exit nodes provided.",
                ),
            )

        valid_destinations = [d for d in destination_nodes if graph.has_node(d)]
        if not valid_destinations:
            return EvacuationResult(
                success=False,
                error=EvacuationError(
                    code=ErrorCode.INVALID_EXITS,
                    message="None of the specified emergency exit nodes exist in building layout.",
                ),
            )

        available_destinations = [
            d for d in valid_destinations if not graph.get_node(d).is_blocked
        ]
        if not available_destinations:
            return EvacuationResult(
                success=False,
                error=EvacuationError(
                    code=ErrorCode.ALL_EXITS_BLOCKED,
                    message="All emergency exits are currently blocked or hazardous.",
                ),
            )

        # 3. Calculate candidate routes to each available exit
        solver = find_route_astar if algorithm.lower() == "astar" else find_route_dijkstra
        candidate_paths: List[Dict[str, Any]] = []
        rejected_exits_info: List[Dict[str, Any]] = []

        for dest_id in available_destinations:
            if algorithm.lower() == "astar":
                route_res = find_route_astar(graph, start_node_id, dest_id, self.config)
            else:
                route_res = find_route_dijkstra(graph, start_node_id, dest_id)

            if route_res is not None:
                path, cost, dist = route_res
                candidate_paths.append({
                    "exit": dest_id,
                    "path": path,
                    "cost": cost,
                    "distance": dist,
                })
            else:
                rejected_exits_info.append({
                    "exit": dest_id,
                    "reason": "Unreachable due to path blockages",
                })

        # Check for blocked exits in rejected info
        for dest_id in valid_destinations:
            if dest_id not in available_destinations:
                rejected_exits_info.append({
                    "exit": dest_id,
                    "reason": "Exit is directly blocked by active hazard",
                })

        if not candidate_paths:
            logger.warning(f"No safe route found from '{start_node_id}' to any exit.")
            return EvacuationResult(
                success=False,
                error=EvacuationError(
                    code=ErrorCode.NO_SAFE_ROUTE,
                    message="No safe evacuation route is currently available to any exit.",
                ),
            )

        # 4. Rank candidates by lowest dynamic cost (safest & most efficient)
        candidate_paths.sort(key=lambda c: c["cost"])
        best_candidate = candidate_paths[0]

        # 5. Build Recommended EvacuationRoute object
        recommended_route = self._build_evacuation_route(
            graph,
            best_candidate["path"],
            best_candidate["cost"],
            best_candidate["distance"],
            best_candidate["exit"],
            hazards,
        )

        # 6. Generate Alternative Routes
        alternative_routes = self._generate_alternatives(
            graph=graph,
            start_node_id=start_node_id,
            recommended_path=best_candidate["path"],
            other_candidates=candidate_paths[1:],
            algorithm=algorithm,
            hazards=hazards,
        )

        # 7. Generate explanation and result
        reason = self.risk_scorer.generate_explanation(
            graph=graph,
            recommended_exit=recommended_route.exit_node,
            recommended_distance=recommended_route.distance,
            recommended_risk=recommended_route.risk_score,
            avoided_hazards=recommended_route.hazards_avoided,
            rejected_exits_info=rejected_exits_info,
        )

        logger.info(
            f"Routing complete. Exit: '{recommended_route.exit_node}', "
            f"Distance: {recommended_route.distance}m, Cost: {recommended_route.cost:.2f}, "
            f"Risk: {recommended_route.risk_score:.2f}."
        )

        return EvacuationResult(
            success=True,
            recommended_route=recommended_route,
            alternative_routes=alternative_routes,
            selected_exit=recommended_route.exit_node,
            reason=reason,
        )

    def _build_evacuation_route(
        self,
        graph: BuildingGraph,
        path: List[str],
        cost: float,
        distance: float,
        exit_node_id: str,
        hazards: Optional[List[HazardData]] = None,
    ) -> EvacuationRoute:
        """Construct a complete EvacuationRoute model with waypoints, steps, and risk."""
        waypoints: List[NodePoint] = []
        for node_id in path:
            node = graph.get_node(node_id)
            if node:
                waypoints.append(
                    NodePoint(
                        id=node.id,
                        x=node.x,
                        y=node.y,
                        floor=node.floor,
                        z=node.z,
                        type=node.type.value,
                    )
                )

        steps = self._generate_turn_by_turn_steps(graph, path)
        risk_score = self.risk_scorer.calculate_route_risk(graph, path, distance, cost)
        hazards_avoided = self.risk_scorer.identify_avoided_hazards(graph, path, hazards)

        return EvacuationRoute(
            nodes=path,
            waypoints=waypoints,
            distance=round(distance, 2),
            cost=round(cost, 2),
            risk_score=risk_score,
            steps=steps,
            exit_node=exit_node_id,
            hazards_avoided=hazards_avoided,
        )

    def _generate_turn_by_turn_steps(
        self,
        graph: BuildingGraph,
        path: List[str],
    ) -> List[RouteStep]:
        """Generate human-readable navigational instructions along the node path."""
        steps: List[RouteStep] = []
        if len(path) < 2:
            return steps

        for i in range(len(path) - 1):
            src_id = path[i]
            tgt_id = path[i + 1]
            src_node = graph.get_node(src_id)
            tgt_node = graph.get_node(tgt_id)
            edge = graph.get_edge(src_id, tgt_id)

            if not src_node or not tgt_node:
                continue

            step_dist = edge.distance if edge else 0.0
            trans_type = edge.transition_type.value if edge else "horizontal"

            # Instruction synthesis
            src_name = src_node.name or f"{src_node.type.value.capitalize()} ({src_node.id})"
            tgt_name = tgt_node.name or f"{tgt_node.type.value.capitalize()} ({tgt_node.id})"

            if trans_type == "stairs":
                if tgt_node.floor < src_node.floor:
                    instruction = f"Descend stairs from Floor {src_node.floor} to Floor {tgt_node.floor} ({tgt_name})."
                else:
                    instruction = f"Take stairs to Floor {tgt_node.floor} ({tgt_name})."
            elif trans_type == "elevator":
                instruction = f"Take elevator to Floor {tgt_node.floor} ({tgt_name})."
            elif tgt_node.type.value == "exit":
                instruction = f"Proceed directly to Emergency Exit: {tgt_name}."
            elif tgt_node.type.value == "door":
                instruction = f"Pass through door leading to {tgt_name}."
            else:
                instruction = f"Continue from {src_name} along path to {tgt_name}."

            steps.append(
                RouteStep(
                    step_index=i + 1,
                    from_node=src_id,
                    to_node=tgt_id,
                    instruction=instruction,
                    floor=src_node.floor,
                    distance=round(step_dist, 2),
                    transition_type=trans_type,
                )
            )

        return steps

    def _generate_alternatives(
        self,
        graph: BuildingGraph,
        start_node_id: str,
        recommended_path: List[str],
        other_candidates: List[Dict[str, Any]],
        algorithm: str,
        hazards: Optional[List[HazardData]] = None,
    ) -> List[RouteAlternative]:
        """Find genuinely diverse alternative routes to exits."""
        alternatives: List[RouteAlternative] = []
        seen_paths = [recommended_path]

        # 1. Add candidates leading to alternative exits
        for cand in other_candidates:
            if len(alternatives) >= self.config.max_alternative_routes:
                break
            if cand["path"] not in seen_paths:
                route_obj = self._build_evacuation_route(
                    graph,
                    cand["path"],
                    cand["cost"],
                    cand["distance"],
                    cand["exit"],
                    hazards,
                )
                alternatives.append(
                    RouteAlternative(
                        route_index=len(alternatives) + 1,
                        route=route_obj,
                        reason=f"Alternative route leading to emergency exit '{cand['exit']}'.",
                    )
                )
                seen_paths.append(cand["path"])

        # 2. If fewer than max alternatives, perform edge-penalty diversity search to same exit
        if len(alternatives) < self.config.max_alternative_routes and len(recommended_path) > 2:
            cloned_graph = graph.clone()
            # Penalize edges used in recommended route
            for u, v in zip(recommended_path[:-1], recommended_path[1:]):
                e1 = cloned_graph.get_edge(u, v)
                if e1:
                    e1.hazard_penalty += e1.distance * self.config.alternative_route_penalty_factor
                    e1.current_cost = e1.compute_effective_cost(cloned_graph.get_node(v))
                e2 = cloned_graph.get_edge(v, u)
                if e2:
                    e2.hazard_penalty += e2.distance * self.config.alternative_route_penalty_factor
                    e2.current_cost = e2.compute_effective_cost(cloned_graph.get_node(u))

            target_exit = recommended_path[-1]
            if algorithm.lower() == "astar":
                alt_res = find_route_astar(cloned_graph, start_node_id, target_exit, self.config)
            else:
                alt_res = find_route_dijkstra(cloned_graph, start_node_id, target_exit)

            if alt_res is not None:
                alt_path, _, alt_dist = alt_res
                if alt_path not in seen_paths:
                    # Calculate true cost on original unpenalized graph
                    orig_cost = self._compute_original_graph_cost(graph, alt_path)
                    route_obj = self._build_evacuation_route(
                        graph,
                        alt_path,
                        orig_cost,
                        alt_dist,
                        target_exit,
                        hazards,
                    )
                    alternatives.append(
                        RouteAlternative(
                            route_index=len(alternatives) + 1,
                            route=route_obj,
                            reason=f"Secondary route path reaching exit '{target_exit}'.",
                        )
                    )

        return alternatives

    def _compute_original_graph_cost(self, graph: BuildingGraph, path: List[str]) -> float:
        """Compute true dynamic cost along a path using the original graph."""
        total = 0.0
        for u, v in zip(path[:-1], path[1:]):
            edge = graph.get_edge(u, v)
            target = graph.get_node(v)
            if edge:
                total += edge.compute_effective_cost(target)
        return total
