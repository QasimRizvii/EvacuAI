"""Sample Building Fixtures for Evacuation Tests.

Contains realistic single-floor, multi-floor, multi-exit, and blocked scenario layouts.
"""

from evacuation.models.building import BuildingData, NodeData, ConnectionData, NodeType, TransitionType


def create_simple_building() -> BuildingData:
    """Simple linear layout: Room 101 -> Corridor 01 -> Exit 01."""
    return BuildingData(
        id="simple_building",
        name="Simple Single-Room Facility",
        nodes=[
            NodeData(id="room_101", type=NodeType.ROOM, x=0.0, y=0.0, floor=1, name="Room 101"),
            NodeData(id="corridor_01", type=NodeType.CORRIDOR, x=10.0, y=0.0, floor=1, name="Main Corridor"),
            NodeData(id="exit_01", type=NodeType.EXIT, x=25.0, y=0.0, floor=1, name="Emergency Exit North"),
        ],
        connections=[
            ConnectionData(source="room_101", target="corridor_01", distance=10.0),
            ConnectionData(source="corridor_01", target="exit_01", distance=15.0),
        ],
    )


def create_fork_dual_exit_building() -> BuildingData:
    """Fork layout with two possible exits:
    Room 101 -> Corridor Main -> Junction
       ├── Corridor A (10m) -> Exit A (North Exit, total dist 35m)
       └── Corridor B (30m) -> Exit B (South Exit, total dist 55m)
    """
    return BuildingData(
        id="dual_exit_building",
        name="Dual Exit Facility",
        nodes=[
            NodeData(id="room_101", type=NodeType.ROOM, x=0.0, y=0.0, floor=1, name="Room 101"),
            NodeData(id="corridor_main", type=NodeType.CORRIDOR, x=10.0, y=0.0, floor=1, name="Central Corridor"),
            NodeData(id="junction_01", type=NodeType.JUNCTION, x=20.0, y=0.0, floor=1, name="Hall Junction"),
            NodeData(id="corridor_a", type=NodeType.CORRIDOR, x=20.0, y=10.0, floor=1, name="Corridor Alpha"),
            NodeData(id="exit_a", type=NodeType.EXIT, x=20.0, y=20.0, floor=1, name="Exit A (North)"),
            NodeData(id="corridor_b", type=NodeType.CORRIDOR, x=40.0, y=0.0, floor=1, name="Corridor Beta"),
            NodeData(id="exit_b", type=NodeType.EXIT, x=60.0, y=0.0, floor=1, name="Exit B (East)"),
        ],
        connections=[
            ConnectionData(source="room_101", target="corridor_main", distance=10.0),
            ConnectionData(source="corridor_main", target="junction_01", distance=10.0),
            ConnectionData(source="junction_01", target="corridor_a", distance=10.0),
            ConnectionData(source="corridor_a", target="exit_a", distance=10.0),
            ConnectionData(source="junction_01", target="corridor_b", distance=20.0),
            ConnectionData(source="corridor_b", target="exit_b", distance=20.0),
        ],
    )


def create_multi_floor_building() -> BuildingData:
    """Two-floor building:
    Floor 2:
      Room 201 (x=0, y=0, floor=2)
         ↓
      Corridor 2F (x=10, y=0, floor=2)
         ↓
      Staircase 2F (x=20, y=0, floor=2)
         │
         │ (Stair transition across floors)
         ↓
    Floor 1:
      Staircase 1F (x=20, y=0, floor=1)
         ↓
      Corridor 1F (x=30, y=0, floor=1)
         ↓
      Exit 01 (x=45, y=0, floor=1)
    """
    return BuildingData(
        id="multi_floor_building",
        name="Two-Storey Multi-Floor Facility",
        nodes=[
            # Floor 2 Nodes
            NodeData(id="room_201", type=NodeType.ROOM, x=0.0, y=0.0, floor=2, name="Room 201"),
            NodeData(id="corridor_2f", type=NodeType.CORRIDOR, x=10.0, y=0.0, floor=2, name="2nd Floor Corridor"),
            NodeData(id="stair_2f", type=NodeType.STAIR, x=20.0, y=0.0, floor=2, name="East Stairwell 2F"),
            # Floor 1 Nodes
            NodeData(id="stair_1f", type=NodeType.STAIR, x=20.0, y=0.0, floor=1, name="East Stairwell 1F"),
            NodeData(id="corridor_1f", type=NodeType.CORRIDOR, x=30.0, y=0.0, floor=1, name="Ground Floor Corridor"),
            NodeData(id="exit_ground", type=NodeType.EXIT, x=45.0, y=0.0, floor=1, name="Ground Emergency Exit"),
        ],
        connections=[
            ConnectionData(source="room_201", target="corridor_2f", distance=10.0),
            ConnectionData(source="corridor_2f", target="stair_2f", distance=10.0),
            # Inter-floor staircase transition
            ConnectionData(
                source="stair_2f",
                target="stair_1f",
                transition_type=TransitionType.STAIRS,
                distance=12.0,
            ),
            ConnectionData(source="stair_1f", target="corridor_1f", distance=10.0),
            ConnectionData(source="corridor_1f", target="exit_ground", distance=15.0),
        ],
    )


def create_complex_office_building() -> BuildingData:
    """Complex multi-room grid office with doors, corridors, and 3 exits."""
    nodes = [
        NodeData(id="room_A", type=NodeType.ROOM, x=0.0, y=0.0, floor=1, name="Office A"),
        NodeData(id="door_A", type=NodeType.DOOR, x=5.0, y=0.0, floor=1, name="Door A"),
        NodeData(id="room_B", type=NodeType.ROOM, x=0.0, y=20.0, floor=1, name="Office B"),
        NodeData(id="door_B", type=NodeType.DOOR, x=5.0, y=20.0, floor=1, name="Door B"),
        NodeData(id="hall_west", type=NodeType.CORRIDOR, x=10.0, y=10.0, floor=1, name="West Hallway"),
        NodeData(id="junction_center", type=NodeType.JUNCTION, x=25.0, y=10.0, floor=1, name="Central Junction"),
        NodeData(id="hall_north", type=NodeType.CORRIDOR, x=25.0, y=30.0, floor=1, name="North Hallway"),
        NodeData(id="exit_north", type=NodeType.EXIT, x=25.0, y=45.0, floor=1, name="Exit 1 (North)"),
        NodeData(id="hall_east", type=NodeType.CORRIDOR, x=45.0, y=10.0, floor=1, name="East Hallway"),
        NodeData(id="exit_east", type=NodeType.EXIT, x=60.0, y=10.0, floor=1, name="Exit 2 (East)"),
        NodeData(id="hall_south", type=NodeType.CORRIDOR, x=25.0, y=-10.0, floor=1, name="South Hallway"),
        NodeData(id="exit_south", type=NodeType.EXIT, x=25.0, y=-25.0, floor=1, name="Exit 3 (South)"),
    ]

    connections = [
        ConnectionData(source="room_A", target="door_A", distance=5.0),
        ConnectionData(source="door_A", target="hall_west", distance=10.0),
        ConnectionData(source="room_B", target="door_B", distance=5.0),
        ConnectionData(source="door_B", target="hall_west", distance=10.0),
        ConnectionData(source="hall_west", target="junction_center", distance=15.0),
        ConnectionData(source="junction_center", target="hall_north", distance=20.0),
        ConnectionData(source="hall_north", target="exit_north", distance=15.0),
        ConnectionData(source="junction_center", target="hall_east", distance=20.0),
        ConnectionData(source="hall_east", target="exit_east", distance=15.0),
        ConnectionData(source="junction_center", target="hall_south", distance=20.0),
        ConnectionData(source="hall_south", target="exit_south", distance=15.0),
    ]

    return BuildingData(
        id="complex_office",
        name="Corporate Tech Headquarters",
        nodes=nodes,
        connections=connections,
    )
