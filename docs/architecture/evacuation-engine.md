# EvacuAI Evacuation Engine

## 1. Overview

The evacuation engine calculates a safe, explainable route from a person's current location to an available emergency exit. It uses the building's verified floor-plan data and navigation graph, then updates its decision whenever a fire, smoke, blockage, or relevant occupancy condition changes.

The engine is deterministic. AI services report hazards and occupancy estimates; they do not choose routes directly.

```text
Verified FloorPlan JSON
          +
Navigation Graph
          +
Active hazards / blocked areas
          +
Occupancy estimates
          +
Visitor location
          |
          v
   Evacuation Engine
          |
          v
Safe route + instructions + route metadata
```

The primary objective is not merely to find the shortest path. It is to find the safest viable path to an emergency exit using the information currently available.

---

## 2. Responsibilities and Boundaries

The evacuation engine is responsible for:

* Building and maintaining the navigation graph from verified building data.
* Resolving a user's location to a graph node.
* Excluding blocked, unsafe, or inaccessible graph elements.
* Selecting a suitable emergency exit.
* Calculating, explaining, and returning the recommended route.
* Recalculating routes when emergency state changes.
* Producing data for 3D route rendering and voice guidance.

It is not responsible for:

* Detecting fire, smoke, or people from video.
* Deciding that an emergency exists.
* Replacing fire alarms, emergency personnel, building procedures, or accessibility plans.
* Generating the 3D model or modifying owner-verified building geometry.

---

## 3. Inputs and Outputs

### Inputs

| Input | Source | Purpose |
| --- | --- | --- |
| Verified rooms, doors, corridors, stairs, exits | Building/floor-plan verification | Creates the graph topology. |
| Current location | Visitor selection, QR, or future indoor positioning | Defines the starting node. |
| Fire/smoke alerts | Manual reporting or CCTV AI | Marks hazard sources and affected areas. |
| Blockages and exit availability | Operator input or incident processing | Removes unusable routes or exits. |
| Occupancy estimates | Occupancy service | Penalizes congested route segments where reliable. |
| Accessibility preferences | Visitor profile or request | Avoids unsuitable paths, such as stairs. |

### Output

```json
{
  "evacuationId": "evac_001",
  "buildingId": "building_001",
  "status": "route_available",
  "startNodeId": "room_203_door",
  "exitId": "exit_b",
  "hazardVersion": 12,
  "totalDistanceMeters": 46.8,
  "estimatedDurationSeconds": 54,
  "nodes": ["room_203_door", "corridor_2a", "stair_1", "lobby", "exit_b"],
  "segments": [
    {
      "fromNodeId": "room_203_door",
      "toNodeId": "corridor_2a",
      "floorId": "floor_002",
      "distanceMeters": 5.2,
      "instruction": "Leave Washroom 203 and turn left into the corridor."
    }
  ],
  "warnings": ["Avoid the east corridor due to an active fire alert."],
  "calculatedAt": "2026-08-19T10:30:00Z"
}
```

`hazardVersion` lets the client determine whether a displayed route was calculated against the current emergency state.

---

## 4. Navigation Graph

Each published building has a navigation graph generated from its verified floor-plan data. The graph is versioned with the building layout; it must be regenerated after owner-approved geometry or connectivity changes.

```text
Room A -- Door -- Corridor -- Stair -- Lobby -- Exit A
                         |
                       Exit B
```

### Nodes

Nodes represent meaningful walkable decision points, such as:

* Room-door connections
* Corridor intersections
* Stairs and elevator entrances
* Floor transitions
* Entrances and emergency exits
* Explicit waypoints required for unambiguous guidance

Node example:

```json
{
  "id": "corridor_2a",
  "buildingId": "building_001",
  "floorId": "floor_002",
  "type": "corridor_intersection",
  "position": { "x": 14.2, "y": 8.7, "z": 3 },
  "accessible": true
}
```

### Edges

Edges represent walkable connections between nodes. They are normally bidirectional, except where building rules require a direction.

```json
{
  "id": "edge_corridor_2a_stair_1",
  "fromNodeId": "corridor_2a",
  "toNodeId": "stair_1_floor_2",
  "type": "corridor",
  "distanceMeters": 11.4,
  "baseTravelSeconds": 13,
  "widthMeters": 1.8,
  "accessible": true,
  "status": "available"
}
```

Stairs are represented by linked nodes across floors. Elevators may exist in the normal navigation graph, but must be disabled during evacuation unless the building's approved emergency procedure explicitly permits their use.

---

## 5. Graph Generation and Validation

The graph generator runs only on verified building data.

```text
Verified FloorPlan JSON
        |
        v
Extract walkable areas and connections
        |
        v
Create nodes and weighted edges
        |
        v
Validate exits, connectivity, and floor transitions
        |
        v
Persist versioned navigation graph
```

Validation must confirm that:

* Every published room has a path to at least one emergency exit.
* Every exit connects to the graph and has an explicit availability state.
* Floor transitions connect their corresponding levels correctly.
* No edge crosses a wall or an unverified boundary.
* Node coordinates can be rendered consistently in the 3D model.

A building or affected floor must be flagged for correction if this validation fails. The engine must not fabricate connections to compensate for incomplete source data.

---

## 6. Hazard Model

All emergency sources are normalized into a location-based hazard record. This ensures that CCTV detections and manual reports enter the same routing pipeline.

```json
{
  "id": "alert_042",
  "buildingId": "building_001",
  "floorId": "floor_002",
  "roomId": "server_room",
  "source": "cctv",
  "type": "fire",
  "severity": "high",
  "confidence": 0.94,
  "status": "active",
  "createdAt": "2026-08-19T10:25:00Z"
}
```

When a hazard is created, updated, or resolved, the incident processor derives its effect on the graph:

* Hazard-origin nodes and edges are blocked.
* Nearby nodes and edges receive an avoidance penalty or are blocked according to the incident policy.
* An affected exit is marked unavailable.
* The building emergency-state version is incremented.

The exact hazard radius and severity policy must be configurable per building or deployment and validated with qualified safety stakeholders. The engine must retain the reason for every blocked or penalized graph element.

### Multiple hazards

All active hazards are applied together. A route is valid only when every segment remains available after the complete hazard overlay is applied.

```text
Start -- Corridor A -- Fire -- Exit A
   |
Corridor B ------------------- Exit B
```

In this example, the engine excludes the fire-affected branch and routes to Exit B when it remains available.

---

## 7. Route Selection

The engine evaluates available exits and uses A* as the default pathfinding algorithm. Dijkstra is suitable when no useful heuristic is available or when calculating all reachable paths for operator views.

### Route cost

Each edge receives a dynamic cost:

```text
edge cost = base travel time
          + congestion penalty
          + turn / complexity penalty
          + accessibility penalty
          + hazard proximity penalty
```

Blocked edges and nodes are excluded rather than assigned a very large cost. This makes the result easier to explain and prevents unsafe paths from being selected when no safe alternative is available.

The engine should consider:

* Distance and expected travel time
* Active hazards and configured avoidance zones
* Exit availability
* Stairs and other floor transitions
* Congestion where occupancy estimates are current and reliable
* Accessibility constraints
* Route simplicity, including unnecessary turns

Occupancy is advisory: unreliable, stale, or missing occupancy data must not prevent a route from being calculated.

### Exit selection

For each eligible emergency exit, the engine calculates the lowest-cost valid path. It returns the route with the lowest safe cost and identifies the selected exit. If no path exists, it returns `no_safe_route` and immediately instructs the client to show the building's approved emergency fallback guidance rather than inventing a route.

---

## 8. Dynamic Recalculation

Routes are recalculated when the user's start location, active hazards, edge/exit status, relevant occupancy state, or accessibility request changes.

```text
Fire alert changes
      |
      v
Update hazard overlay and increment version
      |
      v
Recalculate affected active routes
      |
      v
Publish route update to clients
      |
      v
3D viewer and voice guidance update
```

The backend should push emergency-state and route updates through WebSocket or Server-Sent Events. Clients must treat an updated route as authoritative only when its `hazardVersion` matches the latest received emergency-state version.

To avoid instability, the engine should not replace a current safe route merely because of a negligible cost change. Route-switch thresholds and update debouncing should be configurable, while any newly unsafe segment triggers an immediate recalculation.

---

## 9. Instructions and 3D Rendering

The engine returns ordered route segments, not presentation-specific markup. This keeps one route result usable by the web viewer, mobile/PWA clients, and voice guidance.

The frontend uses each segment's node coordinates to render a highlighted path over the existing GLB model. It also displays:

* Current-location marker
* Active-hazard and blocked-area markers
* Recommended exit marker
* The selected route and immediate next instruction

Instruction generation should translate graph transitions into short, actionable steps. For example:

```text
Leave Meeting Room 2.
Turn right into the main corridor.
Use Stair A to reach the ground floor.
Continue to Emergency Exit B.
```

The system should use browser or device text-to-speech for the initial implementation. Instructions must be regenerated when the route changes.

---

## 10. Backend Interface

Suggested API endpoints:

```http
POST /api/buildings/:id/navigation/generate
GET  /api/buildings/:id/navigation
POST /api/evacuation/calculate
GET  /api/evacuation/:id
POST /api/fire/manual
POST /api/fire/:id/resolve
GET  /api/fire/active
```

Route calculation request:

```json
{
  "buildingId": "building_001",
  "start": {
    "floorId": "floor_002",
    "roomId": "room_203"
  },
  "accessibility": {
    "avoidStairs": false
  }
}
```

The backend resolves a room or coordinate to a graph node, loads the current graph and emergency state, calculates the route, stores an auditable evacuation result when appropriate, and returns the response schema described above.

---

## 11. Persistence and Auditability

The system should persist the following separately:

* Versioned navigation graphs
* Navigation nodes and edges
* Active and historical fire/hazard alerts
* Exit and edge availability changes
* Evacuation calculations and route versions
* Operator actions and manual overrides

An evacuation record should capture the graph version, hazard version, start location, selected exit, route, calculation time, and any warnings. This supports incident review without claiming that the system's recommendation replaces official investigation or emergency procedures.

---

## 12. Failure Handling

| Condition | Engine behavior |
| --- | --- |
| No graph for the building | Return `navigation_unavailable`; do not calculate from raw geometry. |
| Start location cannot be resolved | Request a valid room/location selection. |
| Selected exit is blocked | Exclude it and evaluate remaining exits. |
| No safe path exists | Return `no_safe_route` with approved fallback guidance. |
| AI confidence is below alert policy | Preserve the detection for review; do not create a route-changing hazard unless policy allows it. |
| Occupancy data is stale | Ignore its penalty and calculate from the base graph plus hazards. |
| Graph validation fails | Prevent publication/use of the affected graph version. |

---

## 13. Testing Requirements

The evacuation engine requires automated tests for:

* Graph construction from verified floor-plan data
* Single-floor and multi-floor pathfinding
* Exit selection among multiple candidates
* Fire, smoke, and manually blocked edges
* Multiple simultaneous hazards
* Hazard-proximity penalties
* Unavailable exits and no-safe-route responses
* Accessibility constraints
* Route updates after hazard-state changes
* Coordinate-to-node resolution
* Consistent route segment ordering for 3D and voice clients

Scenario tests should cover a building where the shortest path becomes unsafe and the engine chooses a longer safe alternative.

---

## 14. Safety Requirements

EvacuAI provides evacuation assistance and visualization only. It must never be represented as a certified replacement for fire alarms, emergency services, building regulations, professional evacuation plans, fire-safety engineers, or emergency personnel.

During an emergency, the interface must prominently instruct occupants to follow official alarm systems, signage, trained staff, and emergency-service directions. The engine should expose uncertainty and unavailable-route states clearly; it must not imply safety when the required building or incident data is incomplete.
