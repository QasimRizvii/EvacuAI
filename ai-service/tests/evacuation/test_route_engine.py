"""Comprehensive RouteEngine and EvacuationService Test Suite.

Verifies the 10 core specification test scenarios along with alternative route
discovery, turn-by-turn guidance, and 3D coordinate waypoints.
"""

import pytest
from evacuation.service import EvacuationService
from evacuation.models.hazard import HazardData, HazardType, OccupancyData
from evacuation.models.route import ErrorCode


@pytest.fixture
def service():
    return EvacuationService()


# ============================================================================
# Scenario 1: Simple route (Room -> Corridor -> Exit)
# ============================================================================
def test_scenario_1_simple_route(service, simple_building):
    """Test 1: Simple linear route returns valid path and steps."""
    result = service.calculate_evacuation(
        building=simple_building,
        start_node="room_101",
        exits=["exit_01"],
    )
    assert result.success
    assert result.recommended_route is not None
    assert result.recommended_route.nodes == ["room_101", "corridor_01", "exit_01"]
    assert result.recommended_route.distance == 25.0
    assert result.selected_exit == "exit_01"
    assert len(result.recommended_route.steps) == 2
    assert len(result.recommended_route.waypoints) == 3


# ============================================================================
# Scenario 2: Shortest route selection
# ============================================================================
def test_scenario_2_shortest_route(service, fork_building):
    """Test 2: When two routes are safe, the lower-cost path is selected."""
    result = service.calculate_evacuation(
        building=fork_building,
        start_node="room_101",
        exits=["exit_a", "exit_b"],
    )
    assert result.success
    assert result.recommended_route is not None
    # Exit A is 40m total, Exit B is 60m total
    assert result.selected_exit == "exit_a"
    assert result.recommended_route.nodes == [
        "room_101",
        "corridor_main",
        "junction_01",
        "corridor_a",
        "exit_a",
    ]


# ============================================================================
# Scenario 3: Blocked corridor avoidance
# ============================================================================
def test_scenario_3_blocked_corridor(service, fork_building):
    """Test 3: When Corridor A has active fire, route diverts through Corridor B."""
    fire = HazardData(
        type=HazardType.FIRE,
        node_id="corridor_a",
        severity=1.0,
        confidence=0.95,
        active=True,
    )
    result = service.calculate_evacuation(
        building=fork_building,
        start_node="room_101",
        exits=["exit_a", "exit_b"],
        hazards=[fire],
    )
    assert result.success
    assert result.recommended_route is not None
    # Corridor A is avoided, route takes Corridor B to Exit B
    assert result.selected_exit == "exit_b"
    assert "corridor_a" not in result.recommended_route.nodes
    assert "corridor_b" in result.recommended_route.nodes


# ============================================================================
# Scenario 4: Closest exit is dangerous
# ============================================================================
def test_scenario_4_closest_exit_is_dangerous(service, fork_building):
    """Test 4: Closer exit (Exit A) is hazardous, so farther safe exit (Exit B) is chosen."""
    smoke = HazardData(
        type=HazardType.SMOKE,
        node_id="exit_a",
        severity=0.9,
        confidence=1.0,
        active=True,
    )
    result = service.calculate_evacuation(
        building=fork_building,
        start_node="room_101",
        exits=["exit_a", "exit_b"],
        hazards=[smoke],
    )
    assert result.success
    assert result.selected_exit == "exit_b"


# ============================================================================
# Scenario 5: All exits blocked
# ============================================================================
def test_scenario_5_all_exits_blocked(service, fork_building):
    """Test 5: When all available exits are compromised, returns NO_SAFE_ROUTE or ALL_EXITS_BLOCKED."""
    block_a = HazardData(
        type=HazardType.BLOCKED_EXIT,
        node_id="exit_a",
        active=True,
    )
    block_b = HazardData(
        type=HazardType.BLOCKED_EXIT,
        node_id="exit_b",
        active=True,
    )
    result = service.calculate_evacuation(
        building=fork_building,
        start_node="room_101",
        exits=["exit_a", "exit_b"],
        hazards=[block_a, block_b],
    )
    assert not result.success
    assert result.error is not None
    assert result.error.code in (ErrorCode.NO_SAFE_ROUTE, ErrorCode.ALL_EXITS_BLOCKED)


# ============================================================================
# Scenario 6: Multiple floors
# ============================================================================
def test_scenario_6_multiple_floors(service, multi_floor_building):
    """Test 6: Multi-floor routing from Floor 2 through staircase down to Floor 1 exit."""
    result = service.calculate_evacuation(
        building=multi_floor_building,
        start_node="room_201",
        exits=["exit_ground"],
    )
    assert result.success
    assert result.recommended_route is not None
    assert result.recommended_route.nodes == [
        "room_201",
        "corridor_2f",
        "stair_2f",
        "stair_1f",
        "corridor_1f",
        "exit_ground",
    ]
    # Check that staircase step has transition_type == "stairs"
    stair_step = next(s for s in result.recommended_route.steps if s.from_node == "stair_2f")
    assert stair_step.transition_type == "stairs"
    assert "stairs" in stair_step.instruction.lower() or "descend" in stair_step.instruction.lower()


# ============================================================================
# Scenario 7: A* vs Dijkstra Equivalence
# ============================================================================
def test_scenario_7_astar_vs_dijkstra(service, fork_building):
    """Test 7: A* and Dijkstra produce equivalent optimal cost and path."""
    res_astar = service.calculate_evacuation(
        building=fork_building,
        start_node="room_101",
        exits=["exit_a", "exit_b"],
        algorithm="astar",
    )
    res_dijkstra = service.calculate_evacuation(
        building=fork_building,
        start_node="room_101",
        exits=["exit_a", "exit_b"],
        algorithm="dijkstra",
    )
    assert res_astar.success and res_dijkstra.success
    assert res_astar.recommended_route.cost == res_dijkstra.recommended_route.cost
    assert res_astar.recommended_route.nodes == res_dijkstra.recommended_route.nodes


# ============================================================================
# Scenario 8: Blocked door
# ============================================================================
def test_scenario_8_blocked_door(service, complex_office_building):
    """Test 8: Blocked door stops evacuation through that room."""
    door_block = HazardData(
        type=HazardType.BLOCKED_DOOR,
        node_id="door_A",
        active=True,
    )
    result = service.calculate_evacuation(
        building=complex_office_building,
        start_node="room_A",
        exits=["exit_north", "exit_east", "exit_south"],
        hazards=[door_block],
    )
    # Since door_A is the only exit from room_A, no safe route is possible
    assert not result.success
    assert result.error.code == ErrorCode.NO_SAFE_ROUTE


# ============================================================================
# Scenario 9: High occupancy
# ============================================================================
def test_scenario_9_high_occupancy_influences_route(service, complex_office_building):
    """Test 9: High crowd occupancy adds congestion penalty and redirects traffic."""
    # North and East exits have similar distances from junction
    # Heavy crowd in North hallway
    crowd = OccupancyData(
        node_id="hall_north",
        person_count=60,
        confidence=1.0,
    )
    result = service.calculate_evacuation(
        building=complex_office_building,
        start_node="room_A",
        exits=["exit_north", "exit_east", "exit_south"],
        occupancy=[crowd],
    )
    assert result.success
    # Should avoid congested hall_north and choose East or South exit
    assert "hall_north" not in result.recommended_route.nodes
    assert result.selected_exit in ("exit_east", "exit_south")


# ============================================================================
# Scenario 10: Inactive hazard
# ============================================================================
def test_scenario_10_inactive_hazard_ignored(service, fork_building):
    """Test 10: An inactive hazard on corridor_a does not divert the route."""
    inactive_fire = HazardData(
        type=HazardType.FIRE,
        node_id="corridor_a",
        severity=1.0,
        active=False,
    )
    result = service.calculate_evacuation(
        building=fork_building,
        start_node="room_101",
        exits=["exit_a", "exit_b"],
        hazards=[inactive_fire],
    )
    assert result.success
    # Still selects closest Exit A
    assert result.selected_exit == "exit_a"
    assert "corridor_a" in result.recommended_route.nodes


# ============================================================================
# Alternative routes discovery
# ============================================================================
def test_alternative_routes_generation(service, fork_building):
    """Test that alternative routes are returned when multiple viable paths exist."""
    result = service.calculate_evacuation(
        building=fork_building,
        start_node="room_101",
        exits=["exit_a", "exit_b"],
    )
    assert result.success
    assert len(result.alternative_routes) >= 1
    alt = result.alternative_routes[0]
    assert alt.route.nodes != result.recommended_route.nodes
    assert alt.route.exit_node == "exit_b"
