"""Dijkstra Shortest Path Algorithm for Building Graph.

Operates directly on the BuildingGraph abstraction.
Used as baseline algorithm, benchmark reference for A*, and multi-target solver.
"""

import heapq
import logging
from typing import Dict, List, Optional, Set, Tuple
from evacuation.graph.graph import BuildingGraph, Edge

logger = logging.getLogger(__name__)


def dijkstra_search(
    graph: BuildingGraph,
    start_node_id: str,
    target_node_id: Optional[str] = None,
    target_node_ids: Optional[Set[str]] = None,
) -> Dict[str, Tuple[List[str], float, float]]:
    """Execute Dijkstra's algorithm from a start node.

    Args:
        graph: The building graph.
        start_node_id: Starting node ID.
        target_node_id: Optional single target node ID (terminates early when found).
        target_node_ids: Optional set of target node IDs (terminates when all are reached).

    Returns:
        Dictionary mapping reached target_id -> (node_path, total_cost, total_distance).
    """
    start_node = graph.get_node(start_node_id)
    if start_node is None or start_node.is_blocked:
        logger.debug(f"Start node '{start_node_id}' is missing or blocked.")
        return {}

    targets_to_find: Set[str] = set()
    if target_node_id:
        targets_to_find.add(target_node_id)
    if target_node_ids:
        targets_to_find.update(target_node_ids)

    # Priority queue: entries are (cost, tie_breaker_counter, node_id)
    counter = 0
    pq: List[Tuple[float, int, str]] = [(0.0, counter, start_node_id)]

    best_costs: Dict[str, float] = {start_node_id: 0.0}
    predecessors: Dict[str, Tuple[Optional[str], Optional[Edge]]] = {
        start_node_id: (None, None)
    }
    results: Dict[str, Tuple[List[str], float, float]] = {}

    while pq:
        current_cost, _, current_id = heapq.heappop(pq)

        if current_cost > best_costs.get(current_id, float("inf")):
            continue

        # Check if current node is a target
        if current_id in targets_to_find:
            path, dist = _reconstruct_path(predecessors, current_id)
            results[current_id] = (path, current_cost, dist)
            if len(results) == len(targets_to_find):
                break  # Found all requested targets

        # Explore neighbors
        for neighbor_node, edge in graph.get_neighbors(current_id):
            if neighbor_node.is_blocked or edge.is_blocked:
                continue

            edge_cost = edge.compute_effective_cost(neighbor_node)
            if math_is_inf(edge_cost):
                continue

            new_cost = current_cost + edge_cost

            if new_cost < best_costs.get(neighbor_node.id, float("inf")):
                best_costs[neighbor_node.id] = new_cost
                predecessors[neighbor_node.id] = (current_id, edge)
                counter += 1
                heapq.heappush(pq, (new_cost, counter, neighbor_node.id))

    return results


def find_route_dijkstra(
    graph: BuildingGraph,
    start_node_id: str,
    target_node_id: str,
) -> Optional[Tuple[List[str], float, float]]:
    """Convenience helper to find single route using Dijkstra.

    Returns:
        (node_path, total_cost, total_distance) or None if unreachable.
    """
    res = dijkstra_search(graph, start_node_id, target_node_id=target_node_id)
    return res.get(target_node_id)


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


def math_is_inf(val: float) -> bool:
    """Helper to check infinity."""
    return val == float("inf") or val != val
