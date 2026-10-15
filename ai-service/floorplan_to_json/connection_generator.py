"""Spatial Connection Generator with Wall Constraint Validation.

Connects rooms to doors, doors to corridors, corridors to exits, and stairwells across floors
while rejecting connections that intersect solid structural walls.
"""

import math
from typing import List, Dict, Tuple, Optional, Set
from evacuation.models.building import ConnectionData, TransitionType
from floorplan_to_json.schema import FloorplanElement, ElementType, Point2D
from floorplan_to_json.coordinate_mapper import CoordinateMapper
from floorplan_to_json.geometry import (
    euclidean_distance_2d,
    line_intersects_wall,
    find_nearest_elements,
    point_in_bbox,
)


class ConnectionGenerator:
    """Generates physically valid navigable connections between detected architectural elements."""

    def __init__(
        self,
        coord_mapper: CoordinateMapper,
        max_door_room_distance_px: float = 160.0,
        max_corridor_link_distance_px: float = 220.0,
        max_stair_alignment_distance_px: float = 120.0,
    ):
        self.coord_mapper: CoordinateMapper = coord_mapper
        self.max_door_dist: float = max_door_room_distance_px
        self.max_corridor_dist: float = max_corridor_link_distance_px
        self.max_stair_dist: float = max_stair_alignment_distance_px

    def generate_connections(
        self,
        elements: List[FloorplanElement],
        explicit_connections: Optional[List[ConnectionData]] = None,
    ) -> List[ConnectionData]:
        """Generate all validated traversable connections for a single or multi-floor floorplan."""
        connections: List[ConnectionData] = []
        created_pairs: Set[Tuple[str, str]] = set()

        def add_conn(
            src: str,
            tgt: str,
            trans_type: TransitionType = TransitionType.HORIZONTAL,
            dist_m: Optional[float] = None,
        ):
            if src == tgt:
                return
            pair_key = (min(src, tgt), max(src, tgt))
            if pair_key in created_pairs:
                return
            created_pairs.add(pair_key)
            connections.append(
                ConnectionData(
                    source=src,
                    target=tgt,
                    transition_type=trans_type,
                    distance=round(dist_m, 2) if dist_m is not None else None,
                    bidirectional=True,
                )
            )

        # 1. Include explicit connections if supplied
        if explicit_connections:
            for exp in explicit_connections:
                add_conn(exp.source, exp.target, exp.transition_type, exp.distance)

        # Separate elements by type
        rooms = [e for e in elements if e.type == ElementType.ROOM]
        doors = [e for e in elements if e.type == ElementType.DOOR]
        corridors = [e for e in elements if e.type in (ElementType.CORRIDOR, ElementType.JUNCTION)]
        exits = [e for e in elements if e.type == ElementType.EXIT]
        stairs = [e for e in elements if e.type == ElementType.STAIR]
        walls = [e for e in elements if e.type == ElementType.WALL]

        # 2. Connect Rooms <-> Doors
        for door in doors:
            door_center = door.get_center()

            # Find nearest rooms on same floor
            candidate_rooms = [r for r in rooms if r.floor == door.floor]
            for room in candidate_rooms:
                room_center = room.get_center()
                dist_px = euclidean_distance_2d(door_center, room_center)

                # Proximity check or point-in-room-bbox
                is_close = dist_px <= self.max_door_dist
                is_inside = room.bbox is not None and point_in_bbox(door_center, room.bbox, margin=20.0)

                if is_close or is_inside:
                    # Validate line from door to room does not cross intervening unrelated walls
                    if not self._is_blocked_by_wall(door_center, room_center, walls, door.floor):
                        dist_m = self.coord_mapper.distance_px_to_m(dist_px)
                        add_conn(room.id, door.id, dist_m=dist_m)

            # 3. Connect Doors <-> Corridors / Exits
            candidate_halls = [c for c in (corridors + exits + stairs) if c.floor == door.floor]
            for hall in candidate_halls:
                hall_center = hall.get_center()
                dist_px = euclidean_distance_2d(door_center, hall_center)
                if dist_px <= self.max_door_dist:
                    if not self._is_blocked_by_wall(door_center, hall_center, walls, door.floor):
                        dist_m = self.coord_mapper.distance_px_to_m(dist_px)
                        add_conn(door.id, hall.id, dist_m=dist_m)

        # 4. Connect Corridors <-> Corridors / Junctions / Exits / Stairs on same floor
        walkable_nodes = corridors + exits + stairs
        for i in range(len(walkable_nodes)):
            n1 = walkable_nodes[i]
            p1 = n1.get_center()
            for j in range(i + 1, len(walkable_nodes)):
                n2 = walkable_nodes[j]
                if n1.floor != n2.floor:
                    continue

                p2 = n2.get_center()
                dist_px = euclidean_distance_2d(p1, p2)
                if dist_px <= self.max_corridor_dist:
                    if not self._is_blocked_by_wall(p1, p2, walls, n1.floor):
                        dist_m = self.coord_mapper.distance_px_to_m(dist_px)
                        add_conn(n1.id, n2.id, dist_m=dist_m)

        # 5. Connect Multi-Floor Stairs across Floors
        # Link stairs with matching labels/IDs or vertically aligned spatial coordinates on adjacent floors
        for i in range(len(stairs)):
            s1 = stairs[i]
            p1 = s1.get_center()
            for j in range(i + 1, len(stairs)):
                s2 = stairs[j]
                floor_diff = abs(s1.floor - s2.floor)
                if floor_diff == 1:
                    # Spatial alignment check or matching stairwell label
                    dist_px = euclidean_distance_2d(p1, s2.get_center())
                    same_label = bool(s1.label and s2.label and s1.label.strip().lower() == s2.label.strip().lower())

                    if dist_px <= self.max_stair_dist or same_label:
                        dist_m = max(5.0, self.coord_mapper.distance_px_to_m(dist_px))
                        add_conn(s1.id, s2.id, trans_type=TransitionType.STAIRS, dist_m=dist_m)

        return connections

    def _is_blocked_by_wall(
        self,
        p1: Point2D,
        p2: Point2D,
        walls: List[FloorplanElement],
        floor: int,
    ) -> bool:
        """Check if any wall on the specified floor intersects segment (p1, p2)."""
        for wall in walls:
            if wall.floor != floor:
                continue
            if line_intersects_wall(p1, p2, wall):
                return True
        return False
