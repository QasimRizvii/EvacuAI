"""A* Shortest Path Algorithm with 3D Spatial Admissible Heuristic.

Operates on the BuildingGraph abstraction. Guarantees optimal pathfinding
when non-negative costs and admissible spatial heuristics are employed.
"""

import math
import heapq
import logging
from typing import Dict, List, Optional, Tuple
from evacuation.config import EvacuationConfig, DEFAULT_CONFIG
from evacuation.graph.graph import BuildingGraph, Edge
from evacuation.graph.node import Node

logger = logging.getLogger(__name__)


def calculate_heuristic(
    node_a: Node,
    node_b: Node,
    config: Optional[EvacuationConfig] = None,
) -> float:
    """Calculate admissible 3D Euclidean spatial heuristic between two nodes.

    Mathematical explanation:
    -------------------------
    h(n) = sqrt((x_b - x_a)^2 + (y_b - y_a)^2 + (z_b - z_a)^2) * base_cost_per_meter

    Because any physical route in the building graph consists of discrete segments
    whose lengths sum to >= straight-line Euclidean distance, and all edge weights
    and transition costs are >= base_cost_per_meter * distance, h(n) is strictly
    admissible (never overestimates true cost) and monotonic/consistent.
    """
    cfg = config or DEFAULT_CONFIG
    dx = node_b.x - node_a.x
    dy = node_b.y - node_a.y
    floor_diff = abs(node_b.floor - node_a.floor)

    if node_a.z is not None and node_b.z is not None:
        dz = abs(node_b.z - node_a.z)
    else:
        dz = floor_diff * cfg.floor_height_meters

    euclidean_3d = math.sqrt(dx * dx + dy * dy + dz * dz)
    return euclidean_3d * cfg.base_cost_per_meter * min(1.0, max(0.0, cfg.heuristic_weight))


def find_route_astar(
    graph: BuildingGraph,
    start_node_id: str,
    target_node_id: str,
    config: Optional[EvacuationConfig] = None,
) -> Optional[Tuple[List[str], float, float]]:
    """Execute A* pathfinding between start_node_id and target_node_id.

    Args:
        graph: The building graph.
        start_node_id: Source waypoint.
        target_node_id: Goal waypoint.
        config: Evacuation configuration.

    Returns:
        (node_path, total_cost, total_distance) if reachable, or None.
    """
    start_node = graph.get_node(start_node_id)
    target_node = graph.get_node(target_node_id)

    if start_node is None or start_node.is_blocked:
        logger.debug(f"Start node '{start_node_id}' is invalid or blocked.")
        return None
    if target_node is None or target_node.is_blocked:
        logger.debug(f"Target node '{target_node_id}' is invalid or blocked.")
        return None

    cfg = config or DEFAULT_CONFIG

    # Priority queue entries: (f_score, g_score, tie_breaker, node_id)
    counter = 0
    start_h = calculate_heuristic(start_node, target_node, cfg)
    pq: List[Tuple[float, float, int, str]] = [(start_h, 0.0, counter, start_node_id)]

    g_scores: Dict[str, float] = {start_node_id: 0.0}
    predecessors: Dict[str, Tuple[Optional[str], Optional[Edge]]] = {
        start_node_id: (None, None)
    }
    visited: set[str] = set()

    while pq:
        _, current_g, _, current_id = heapq.heappop(pq)

        if current_id in visited:
            continue
        visited.add(current_id)

        # Goal check
        if current_id == target_node_id:
            path, total_dist = _reconstruct_path(predecessors, target_node_id)
            return path, current_g, total_dist

        current_node = graph.get_node(current_id)
        if current_node is None:
            continue

        for neighbor_node, edge in graph.get_neighbors(current_id):
            if neighbor_node.is_blocked or edge.is_blocked:
                continue

            edge_cost = edge.compute_effective_cost(neighbor_node)
            if edge_cost == float("inf"):
                continue

            tentative_g = current_g + edge_cost

            if tentative_g < g_scores.get(neighbor_node.id, float("inf")):
                g_scores[neighbor_node.id] = tentative_g
                predecessors[neighbor_node.id] = (current_id, edge)
                h_cost = calculate_heuristic(neighbor_node, target_node, cfg)
                f_cost = tentative_g + h_cost
                counter += 1
                heapq.heappush(pq, (f_cost, tentative_g, counter, neighbor_node.id))

    return None


def _reconstruct_path(
    predecessors: Dict[str, Tuple[Optional[str], Optional[Edge]]],
    target_id: str,
) -> Tuple[List[str], float]:
    """Reconstruct path from predecessor map."""
    path = []
    total_dist = 0.0
    curr: Optional[str] = target_id

    while curr is not None:
        path.append(curr)
        prev_node, edge = predecessors[curr]
        if edge is not None:
            total_dist += edge.distance
        curr = prev_node

    path.reverse()
    return path, round(total_dist, 4)
