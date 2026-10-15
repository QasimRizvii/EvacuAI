# EvacuAI — AI Service & Evacuation Engine

The **EvacuAI AI Service** provides emergency navigation intelligence, dynamic risk-adjusted routing, digital twin graph transformations, and computer-vision interfaces for smart buildings.

The core component is the **Evacuation Engine**, a high-performance algorithmic routing system designed to find the safest evacuation paths during emergencies.

---

## 1. Purpose

During emergencies (fire, smoke, structural blockages, overcrowding), static exit maps can direct building occupants directly into hazardous zones. EvacuAI continuously computes the **safest, dynamic evacuation route** based on structured digital twin layouts, active sensor feeds, manual threat reports, and CCTV occupancy levels.

The evacuation engine operates purely on graph abstractions with spatial coordinates `(x, y, floor, z)`, guaranteeing 3D-readiness without depending on 3D graphics rendering engines, ML model weights, or external databases.

---

## 2. Architecture & Pipeline

```text
       STRUCTURED DIGITAL TWIN DATA (Floors, Rooms, Corridors, Stairs, Exits)
                                   |
                                   v
                        ┌────────────────────┐
                        │   Graph Builder    │
                        └─────────┬──────────┘
                                  |
                                  v
                        ┌────────────────────┐
                        │   Building Graph   │
                        └─────────┬──────────┘
                                  |
         ┌────────────────────────┼────────────────────────┐
         v                        v                        v
    Fire / Smoke             Blockages             Crowd Congestion
    Threat Events            (Doors/Exits)         Occupancy Counts
         │                        │                        │
         └────────────────────────┼────────────────────────┘
                                  v
                        ┌────────────────────┐
                        │ Hazard & Risk      │
                        │ Scoring Engine     │
                        └─────────┬──────────┘
                                  |
                                  v
                        ┌────────────────────┐
                        │ Dynamic Edge       │
                        │ Weight Calculation │
                        └─────────┬──────────┘
                                  |
                    ┌─────────────┴─────────────┐
                    v                           v
             A* Search (Spatial)         Dijkstra (Uniform)
                    \                           /
                     \                         /
                      v                       v
                        ┌────────────────────┐
                        │    Route Engine    │
                        │  (Ranking & Alts)  │
                        └─────────┬──────────┘
                                  |
                                  v
                        ┌────────────────────┐
                        │ Evacuation Result  │
                        │ & Explanations     │
                        └─────────┬──────────┘
                                  |
             ┌────────────────────┴────────────────────┐
             v                                         v
     Express Backend API                       3D Digital Twin UI
     (Navigation Guidance)                     (Waypoint Visualization)
```

---

## 3. Directory Structure

```text
ai-service/
├── api/
│   ├── routes/
│   │   ├── evacuation.py         # REST endpoints for evacuation routing
│   │   ├── fire.py               # (Reserved for future Fire AI endpoints)
│   │   ├── floorplan.py          # (Reserved for future Floorplan AI endpoints)
│   │   └── occupancy.py          # (Reserved for future Occupancy AI endpoints)
│   │
│   ├── schemas/
│   │   ├── evacuation_schema.py  # Request & Response Pydantic v2 validation models
│   │   ├── detection_schema.py
│   │   ├── fire_schema.py
│   │   └── floorplan_schema.py
│   │
│   └── main.py                   # FastAPI application entrypoint & CORS middleware
│
├── evacuation/
│   ├── __init__.py               # Package public API exports
│   ├── config.py                 # Centralized penalty weights, multipliers, thresholds
│   │
│   ├── graph/
│   │   ├── __init__.py
│   │   ├── node.py               # Node entity with spatial coordinates & dynamic state
│   │   ├── graph.py              # Edge & BuildingGraph data structures with clone support
│   │   └── builder.py            # GraphBuilder (Euclidean 2D/3D & staircase transitions)
│   │
│   ├── hazards/
│   │   ├── __init__.py
│   │   ├── hazard_mapper.py      # Dynamic hazard & crowd mapping with proximity diffusion
│   │   └── risk_scorer.py        # Risk score calculation [0.0 - 1.0] & natural language explanations
│   │
│   ├── models/
│   │   ├── __init__.py
│   │   ├── building.py           # 3D-ready BuildingData, FloorData, NodeData, ConnectionData
│   │   ├── hazard.py             # HazardData, HazardType enum, OccupancyData
│   │   └── route.py              # EvacuationRoute, RouteStep, NodePoint, EvacuationResult
│   │
│   ├── routing/
│   │   ├── __init__.py
│   │   ├── astar.py              # Production A* with 3D admissible spatial Euclidean heuristic
│   │   ├── dijkstra.py           # Production Dijkstra baseline & multi-target solver
│   │   └── route_engine.py       # High-level engine: multi-exit ranking & diverse alternatives
│   │
│   └── service.py                # EvacuationService facade orchestrator
│
├── tests/
│   └── evacuation/
│       ├── fixtures/
│       │   ├── __init__.py
│       │   └── sample_buildings.py # Test building definitions (single-floor, multi-floor, office)
│       ├── conftest.py           # Pytest fixtures and environment setup
│       ├── test_api.py           # API endpoint integration tests
│       ├── test_astar.py         # A* pathfinding & heuristic tests
│       ├── test_dijkstra.py      # Dijkstra pathfinding & multi-target tests
│       ├── test_equivalence.py   # A* vs Dijkstra cost equivalence verification
│       ├── test_graph.py         # GraphBuilder, Node, Edge, and coordinate tests
│       ├── test_hazards.py       # Fire, smoke diffusion, door blockages & occupancy tests
│       └── test_route_engine.py  # 10 core specification scenarios + alternative routes
│
├── requirements.txt              # Minimal production dependencies
└── README.md                     # Complete service documentation
```

---

## 4. Building Data Models & 3D Readiness

Every waypoint retains full spatial metadata:

* `x` (float): X coordinate in meters
* `y` (float): Y coordinate in meters
* `floor` (int): Floor index (e.g. `1`, `2`, `3`)
* `z` (float, optional): Exact vertical elevation in meters

### Supported Node Types
* `room`: Individual room or office space
* `corridor`: Walkable hallway segment
* `door`: Room entry/exit portal
* `stair`: Stairwell entrance or transition landing
* `elevator`: Elevator cab or elevator bank
* `ramp`: Accessible ramp
* `exit`: Final emergency exterior exit
* `junction`: Hallway crossroads or intersection
* `lobby`: Reception or atrium area

### Supported Transitions
* `horizontal`: Normal flat traversal on same floor
* `stairs`: Inter-floor vertical stairs
* `elevator`: Vertical elevator shaft
* `ramp`: Inclined wheelchair ramp

---

## 5. Mathematical Formulations

### 5.1 Dynamic Edge Cost Formula
The engine does not calculate physical distance alone. Traversal cost is dynamic:

$$\text{Final Cost} = \text{Distance Cost} + \text{Hazard Penalty} + \text{Congestion Penalty} + \text{Transition Cost}$$

Where:
* $\text{Distance Cost} = d(u, v) \times W_{\text{base}}$
* $\text{Hazard Penalty} = P_{\text{fire/smoke}} \times \text{Severity} \times \text{Confidence} + P_{\text{proximity}}$
* $\text{Congestion Penalty} = N_{\text{people}} \times W_{\text{occupancy}} + P_{\text{high\_occupancy}}$
* $\text{Transition Cost} = C_{\text{stairs}} \times |\Delta \text{floor}|$

### 5.2 3D Admissible Heuristic ($A^*$)
For $A^*$ pathfinding, the heuristic $h(u, \text{goal})$ represents the straight-line 3D Euclidean distance:

$$h(u, v) = \sqrt{(x_v - x_u)^2 + (y_v - y_u)^2 + (\Delta \text{floor} \cdot H_{\text{floor}})^2} \times W_{\text{base}}$$

Because physical graph paths are bounded below by Euclidean distance and all edge costs are non-negative, $h(u, v)$ is **strictly admissible** and **consistent** ($h(u) \le c(u, w) + h(w)$), guaranteeing optimal route selection.

### 5.3 Normalized Risk Score
Route risk is normalized into $[0.0, 1.0]$:

$$\text{Risk} = 1.0 - \exp\left(-\frac{\max(0, \text{Cost} - \text{Distance})}{300.0}\right)$$

* $\text{Risk} < 0.15$: Minimal / Safe
* $0.15 \le \text{Risk} < 0.50$: Moderate risk (minor smoke or crowd delay)
* $\text{Risk} \ge 0.50$: Elevated risk (near active fire or high congestion)
* $\text{Risk} = 1.0$: Blocked / Lethal

---

## 6. Centralized Configuration

All penalty weights, thresholds, and transition penalties reside in `evacuation/config.py`:

| Parameter | Default | Description |
| :--- | :--- | :--- |
| `base_cost_per_meter` | `1.0` | Base cost per physical meter |
| `fire_base_penalty` | `10000.0` | Cost added to edges entering active fire zones |
| `fire_block_severity_threshold` | `0.8` | Severity above which fire strictly blocks a node |
| `smoke_base_penalty` | `300.0` | Base penalty for smoke presence |
| `smoke_proximity_penalty` | `100.0` | Penalty applied to 1-hop neighbor nodes of fire/smoke |
| `occupancy_cost_multiplier` | `5.0` | Cost per person in corridor/room |
| `high_occupancy_threshold` | `20` | Occupancy count triggering extra crowd penalty |
| `high_occupancy_extra_penalty` | `50.0` | Flat penalty applied when occupancy > threshold |
| `stairs_transition_cost` | `15.0` | Base exertion/delay penalty for using stairs |
| `floor_height_meters` | `3.5` | Standard ceiling height for 3D calculations |
| `heuristic_weight` | `1.0` | A* heuristic multiplier ($\le 1.0$ for admissibility) |
| `alternative_route_penalty_factor` | `1.5` | Edge penalty multiplier for alternative route diversity |

---

## 7. API Contract

### Endpoint: `POST /api/v1/evacuation/route`

#### Request Payload
```json
{
  "startNode": "room_101",
  "exits": ["exit_01", "exit_02"],
  "algorithm": "astar",
  "hazards": [
    {
      "type": "fire",
      "nodeId": "corridor_02",
      "severity": 0.95,
      "confidence": 0.90,
      "active": true
    }
  ],
  "occupancy": [
    {
      "nodeId": "corridor_01",
      "personCount": 12
    }
  ],
  "building": {
    "id": "bldg_hq",
    "name": "Headquarters Facility",
    "nodes": [
      {"id": "room_101", "type": "room", "x": 0.0, "y": 0.0, "floor": 1, "name": "Office 101"},
      {"id": "corridor_01", "type": "corridor", "x": 10.0, "y": 0.0, "floor": 1, "name": "Main Hall"},
      {"id": "corridor_02", "type": "corridor", "x": 20.0, "y": 0.0, "floor": 1, "name": "East Hall"},
      {"id": "exit_01", "type": "exit", "x": 30.0, "y": 0.0, "floor": 1, "name": "East Exit"},
      {"id": "exit_02", "type": "exit", "x": 10.0, "y": 20.0, "floor": 1, "name": "North Exit"}
    ],
    "connections": [
      {"source": "room_101", "target": "corridor_01", "distance": 10.0},
      {"source": "corridor_01", "target": "corridor_02", "distance": 10.0},
      {"source": "corridor_02", "target": "exit_01", "distance": 10.0},
      {"source": "corridor_01", "target": "exit_02", "distance": 20.0}
    ]
  }
}
```

#### Success Response (`HTTP 200`)
```json
{
  "success": true,
  "recommendedRoute": {
    "nodes": [
      "room_101",
      "corridor_01",
      "exit_02"
    ],
    "waypoints": [
      {"id": "room_101", "x": 0.0, "y": 0.0, "floor": 1, "z": null, "type": "room"},
      {"id": "corridor_01", "x": 10.0, "y": 0.0, "floor": 1, "z": null, "type": "corridor"},
      {"id": "exit_02", "x": 10.0, "y": 20.0, "floor": 1, "z": null, "type": "exit"}
    ],
    "distance": 30.0,
    "cost": 90.0,
    "riskScore": 0.1813,
    "steps": [
      {
        "stepIndex": 1,
        "fromNode": "room_101",
        "toNode": "corridor_01",
        "instruction": "Continue from Office 101 along path to Main Hall.",
        "floor": 1,
        "distance": 10.0,
        "transitionType": "horizontal"
      },
      {
        "stepIndex": 2,
        "fromNode": "corridor_01",
        "toNode": "exit_02",
        "instruction": "Proceed directly to Emergency Exit: North Exit.",
        "floor": 1,
        "distance": 20.0,
        "transitionType": "horizontal"
      }
    ],
    "exitNode": "exit_02",
    "hazardsAvoided": [
      "fire at node corridor_02"
    ]
  },
  "alternativeRoutes": [],
  "selectedExit": "exit_02",
  "reason": "Recommended path leads to 'North Exit' (total distance: 30.0m, risk rating: moderate). Successfully bypassed active threat(s): fire at node corridor_02. Exit 'exit_01' was bypassed: Exit is directly blocked by active hazard."
}
```

#### Structured Error Response (`HTTP 200` with `success: false`)
```json
{
  "success": false,
  "error": {
    "code": "NO_SAFE_ROUTE",
    "message": "No safe evacuation route is currently available to any exit."
  }
}
```

---

## 8. Running Locally & Testing

### 8.1 Install Dependencies
```bash
cd ai-service
pip install -r requirements.txt
```

### 8.2 Start AI Service Server
```bash
python -m uvicorn api.main:app --host 0.0.0.0 --port 8000 --reload
```
Interactive OpenAPI documentation will be accessible at `http://localhost:8000/docs`.

### 8.3 Run Test Suite
```bash
python -m pytest -v
```

All 59 unit, integration, geometry, and end-to-end test cases will execute across evacuation routing and floorplan conversion pipelines.

---

## 9. Floorplan → BuildingData Pipeline

The **Floorplan Pipeline** bridges 2D floorplan detections (from future ML models or detection fixtures) with the Evacuation Engine's graph representation:

```text
2D Floorplan Detection (BBoxes, Polygons, Walls, Doors, OCR)
                           |
                           v
                ┌─────────────────────┐
                │   FloorplanParser   │
                └──────────┬──────────┘
                           |
          ┌────────────────┼────────────────┐
          v                v                v
    CoordinateMapper    Geometry       RoomLabelAssociator
   (Pixel <-> Meter)  (Wall Collision) (OCR -> Room Text)
          \                |                /
           └───────────────┼───────────────┘
                           v
                ┌─────────────────────┐
                │ ConnectionGenerator │
                │  (Spatial & Stairs) │
                └──────────┬──────────┘
                           v
                     BuildingData
                           |
                           v
               Existing Evacuation Engine
```

### 9.1 Normalized Detection Schema (`floorplan_to_json/schema.py`)
* `ElementType`: `ROOM`, `WALL`, `DOOR`, `WINDOW`, `CORRIDOR`, `STAIR`, `ELEVATOR`, `RAMP`, `EXIT`, `JUNCTION`, `TEXT_LABEL`.
* `FloorplanElement`: `id`, `type`, `bbox` (x1, y1, x2, y2), `polygon`, `center`, `floor`, `confidence`, `label`, `metadata`.
* `OCRResult`: `id`, `text`, `bbox`, `center`, `confidence`, `floor`.
* `FloorplanDetection` & `MultiFloorFloorplanDetection`: Aggregated detection payload per floor with image dimensions and scale factor (`scale_pixels_per_meter`).

### 9.2 Geometry & Wall Constraint Avoidance (`floorplan_to_json/geometry.py`)
* `line_intersects_wall(p1, p2, wall)`: Prevents direct room-to-room or room-to-corridor traversal across solid structural walls without intermediate doors.
* `segments_intersect`, `point_in_bbox`, `bbox_overlap`, and `find_nearest_elements`.

### 9.3 Coordinate Transformations (`floorplan_to_json/coordinate_mapper.py`)
* **Forward**: Image pixels $\to$ Physical building meters ($x_m = x_{px} / \text{scale}$).
* **Reverse**: Building meters $\to$ Image pixels ($x_{px} = x_m \cdot \text{scale}$).
* Preserves 2D bounding boxes and pixel centers in `NodeData.metadata` for 2D frontend overlays.

### 9.4 Spatial Connection Generation (`floorplan_to_json/connection_generator.py`)
* Automatically creates traversable edges between:
  - Rooms $\leftrightarrow$ Doors (within proximity, unblocked by walls).
  - Doors $\leftrightarrow$ Corridors / Junctions / Exits.
  - Corridors $\leftrightarrow$ Corridors / Exits on the same floor.
  - Multi-floor Stairwells $\leftrightarrow$ Stairwells across floors with `TransitionType.STAIRS`.

### 9.5 Floorplan API Endpoint: `POST /api/v1/floorplan/parse`

#### Request Payload
```json
{
  "scalePixelsPerMeter": 20.0,
  "detection": {
    "buildingId": "bldg_01",
    "floor": 1,
    "elements": [
      {
        "id": "room_101",
        "type": "room",
        "bbox": {"x1": 100, "y1": 100, "x2": 300, "y2": 300},
        "label": "Conference Room"
      },
      {
        "id": "door_101",
        "type": "door",
        "bbox": {"x1": 290, "y1": 180, "x2": 310, "y2": 220}
      },
      {
        "id": "corridor_01",
        "type": "corridor",
        "bbox": {"x1": 330, "y1": 100, "x2": 450, "y2": 300}
      },
      {
        "id": "exit_01",
        "type": "exit",
        "bbox": {"x1": 470, "y1": 180, "x2": 530, "y2": 220}
      }
    ],
    "ocrLabels": [
      {"id": "ocr_1", "text": "Conference Room 101", "center": {"x": 200, "y": 200}}
    ]
  }
}
```

#### Response (`HTTP 200 OK`)
```json
{
  "success": true,
  "building": {
    "id": "bldg_01",
    "nodes": [...],
    "connections": [...]
  },
  "nodeCount": 4,
  "connectionCount": 3,
  "floorsCount": 1
}
```

---

## 10. Future Integration Roadmap

### 10.1 Express Backend Integration
When the Node.js / Express backend is connected:
1. Express queries MongoDB for verified building models and active alerts (`FireAlert`, CCTV occupancy).
2. Express sends a single HTTP `POST` to `/api/v1/evacuation/route`.
3. EvacuAI responds with `recommendedRoute`, 3D `waypoints`, turn-by-turn `steps`, and explainable `reason`.
4. Express broadcasts the evacuation result via WebSockets / Server-Sent Events to connected mobile/web visitors.

### 10.2 Computer Vision / ML Integration
* **Floorplan AI (CubiCasa5K / YOLO)** $\to$ Generates `FloorplanDetection` JSON.
* **CCTV Fire AI** $\to$ Supplies real-time `HazardData` (`fire`, `smoke`).
* **Occupancy AI (YOLO/ByteTrack)** $\to$ Supplies real-time `OccupancyData` (`personCount`).
* **3D Frontend (Three.js / React Three Fiber)** $\to$ Renders `waypoints` directly as glowing 3D escape paths in the digital twin.

