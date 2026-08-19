# EvacuAI — Project Specification

# 1. Project Overview

EvacuAI is a smart building platform that creates a persistent digital representation of a building from a 2D floor plan supplied by the building owner.

The platform combines:

* AI-powered floor-plan understanding
* Owner verification
* Procedural 3D building generation
* Persistent 3D model storage
* Building search
* Indoor navigation
* CCTV fire/smoke detection
* Manual fire reporting
* Occupancy detection
* Dynamic evacuation routing
* 3D emergency visualization
* Voice guidance

The system is designed around a central concept:

> **The building's verified 3D digital twin becomes the foundation for navigation and emergency response.**

---

# 2. Problem Statement

Traditional building evacuation systems often rely on static floor plans and signage.

These systems have several limitations:

* Visitors may not understand a 2D floor plan.
* Emergency routes can change when an exit becomes blocked.
* CCTV may not cover every room.
* Fire may occur in areas without cameras.
* Building information may not exist in an interactive digital format.
* Static evacuation plans cannot dynamically respond to fire locations.

EvacuAI addresses these problems by creating an interactive digital representation of the building and connecting it to an emergency routing system.

---

# 3. Objectives

The primary objectives are:

1. Allow building owners to register buildings.
2. Allow owners to upload 2D floor plans.
3. Analyze floor plans using AI/computer vision.
4. Allow owners to verify and correct AI detections.
5. Convert verified floor-plan data into a 3D building.
6. Store the generated 3D model persistently.
7. Allow visitors to search for registered buildings.
8. Allow visitors to load existing 3D models without re-uploading floor plans.
9. Allow visitors to select their current location.
10. Detect fire/smoke using CCTV AI.
11. Allow administrators/operators to manually report fires.
12. Calculate safe evacuation routes.
13. Avoid active fire locations.
14. Display evacuation routes directly on the 3D model.
15. Provide voice-based route instructions.
16. Support occupancy monitoring.

---

# 4. User Roles

## 4.1 Building Owner

The owner can:

* Register/login
* Create buildings
* Add floors
* Upload floor plans
* Review AI detections
* Correct floor-plan information
* Generate 3D models
* Manage rooms
* Configure exits
* Register CCTV cameras
* View building analytics
* Trigger/manual report emergencies where authorized

---

## 4.2 Administrator / Operator

The administrator/operator can:

* Monitor building status
* View CCTV feeds
* View AI fire/smoke detections
* Manually report fire
* Select the fire location
* Set fire severity
* Activate emergency mode
* Monitor evacuation status
* View active fire events

---

## 4.3 Visitor

The visitor can:

* Search buildings
* View building details
* Load the existing 3D model
* Switch floors
* Explore the building
* Select current location
* Receive evacuation instructions
* Follow the recommended route

---

# 5. Core Workflow

```text
Owner
 ↓
Create Building
 ↓
Upload Floor Plan
 ↓
AI Analysis
 ↓
Owner Verification
 ↓
Structured Floor Plan
 ↓
3D Generation
 ↓
GLB Storage
 ↓
Building Published
 ↓
Visitor Search
 ↓
Load Existing GLB
 ↓
Select Current Location
 ↓
Emergency
 ↓
Fire Detection / Manual Report
 ↓
Update Navigation Graph
 ↓
Calculate Safe Route
 ↓
3D Route
 ↓
Voice Guidance
```

---

# 6. Floor Plan AI

## 6.1 Input

The system accepts a building floor plan.

Initial supported formats:

* PNG
* JPG/JPEG

PDF support is planned.

---

## 6.2 Detection Targets

The AI system should attempt to identify:

```text
Wall
Door
Window
Room
Stair
Elevator
Entrance
Emergency Exit
```

---

## 6.3 Room Classification

Room labels should be extracted using OCR where available.

Examples:

```text
Bedroom
Kitchen
Bathroom
Office
Lobby
Corridor
Server Room
Meeting Room
Storage
```

The system should not assume that every room can be correctly classified automatically.

Unknown rooms should be presented to the owner for verification.

---

# 7. Floor Plan Processing Pipeline

```text
Uploaded Image
      ↓
Image Preprocessing
      ↓
Wall Detection
      ↓
Object Detection
      ↓
Door Detection
      ↓
Window Detection
      ↓
Stair/Exit Detection
      ↓
OCR
      ↓
Room Mapping
      ↓
Coordinate Processing
      ↓
FloorPlan JSON
      ↓
Owner Verification
```

---

# 8. Owner Verification System

The verification interface must allow the owner to edit AI-generated results.

The owner should be able to:

* Add objects
* Remove objects
* Move objects
* Resize objects
* Rename rooms
* Change room types
* Add exits
* Correct doors/windows
* Correct dimensions
* Confirm the floor

The 3D model should not be generated from unverified AI results.

---

# 9. FloorPlan JSON

The AI service should return structured data.

Example:

```json
{
  "buildingId": "building_001",
  "floorId": "floor_001",
  "rooms": [
    {
      "id": "room_001",
      "name": "Washroom 203",
      "type": "washroom",
      "x": 10,
      "y": 20,
      "width": 5,
      "height": 4
    }
  ],
  "walls": [],
  "doors": [],
  "windows": [],
  "stairs": [],
  "exits": []
}
```

This JSON becomes the interface between the AI system and the 3D generation system.

---

# 10. 3D Generation

The verified floor-plan JSON is converted into 3D geometry.

## Components

The generator should support:

* Walls
* Floors
* Rooms
* Doors
* Windows
* Stairs
* Exits
* Basic furniture
* Fixtures

The generated building should be exportable to GLB/GLTF.

---

# 11. Persistent Model Storage

Each generated building model should have a persistent record.

Example:

```text
Building
   ↓
BuildingModel
   ↓
GLB URL
   ↓
Object Storage
```

MongoDB stores metadata and the model URL.

Visitors should load the existing model.

A model should only be regenerated when the building owner changes the underlying floor-plan/building information or explicitly requests regeneration.

---

# 12. 3D Viewer

The frontend should use:

* Three.js
* React Three Fiber
* Drei

The viewer should support:

* Orbit controls
* Zoom
* Rotation
* Floor switching
* Room selection
* Exit markers
* Fire markers
* Current-location marker
* Evacuation route visualization

---

# 13. Fire Detection

The fire system has two independent sources.

## 13.1 CCTV AI

```text
CCTV
 ↓
Frame Processing
 ↓
Fire/Smoke Model
 ↓
Detection
 ↓
Confidence
 ↓
Camera Location
 ↓
Fire Event
```

Pretrained models should be preferred initially.

The project does not require training fire detection from scratch.

---

# 14. Manual Fire Reporting

Manual fire reporting is a core safety feature.

It handles locations that have no CCTV coverage.

Example:

```text
Floor: 2
Room: Washroom 203
Source: Manual
Type: Fire
Severity: High
```

The administrator can select a location from:

1. Room list
2. 2D floor plan
3. 3D model

The backend creates a `FireAlert`.

---

# 15. Fire Event Schema

Example:

```json
{
  "buildingId": "building_001",
  "floorId": "floor_002",
  "roomId": "room_203",
  "source": "manual",
  "type": "fire",
  "severity": "high",
  "confidence": null,
  "status": "active",
  "reportedBy": "user_001",
  "createdAt": "2026-08-18T18:43:21Z"
}
```

For CCTV detection:

```json
{
  "source": "cctv",
  "type": "fire",
  "confidence": 0.94,
  "cameraId": "camera_07",
  "status": "active"
}
```

Both events must ultimately map to a building location.

---

# 16. Fire Severity

The system can support:

```text
LOW
MEDIUM
HIGH
CRITICAL
```

Severity can influence emergency visualization and route scoring.

---

# 17. Multiple Fire Locations

The system should support multiple simultaneous fire events.

Example:

```text
🔥 Kitchen
🔥 Server Room
🔥 Washroom
```

The routing engine must avoid all active hazardous locations.

---

# 18. Occupancy Detection

The occupancy system uses CCTV to estimate people counts.

Pipeline:

```text
CCTV
 ↓
Person Detection
 ↓
Tracking
 ↓
Counting
 ↓
Room Mapping
 ↓
Occupancy
```

A pretrained person detector should initially be used.

---

# 19. Navigation Graph

The building is converted into a navigation graph.

## Nodes

Possible nodes:

* Rooms
* Corridors
* Stairs
* Entrances
* Emergency exits

## Edges

Edges represent walkable connections.

Example:

```text
Bedroom
   ↓
Corridor
   ↓
Stair
   ↓
Lobby
   ↓
Exit
```

---

# 20. Evacuation Algorithm

The system can use:

* A*
* Dijkstra

The graph is dynamically modified when hazards appear.

Example:

```text
A ─── B ─── C ─── D
          🔥
```

If C is dangerous:

```text
A ─── B     C 🔥
      │
      E ─── F ─── Exit
```

The algorithm calculates an available alternative route.

---

# 21. Route Scoring

The system can consider:

* Distance
* Number of turns
* Stairs
* Exit availability
* Fire proximity
* Blocked areas
* Crowd/occupancy information

A route should not simply be the shortest route.

It should be the **safest available route**.

---

# 22. Emergency Mode

Emergency mode should display:

```text
Active Fire
Fire Location
Fire Source
Fire Severity
Current Location
Recommended Exit
Safe Route
Blocked Areas
Occupancy
```

The 3D model should visually highlight:

* Fire
* Blocked areas
* Safe route
* Emergency exits

---

# 23. Voice Guidance

The route engine provides navigation instructions.

Example:

```text
Move forward.
Turn right at the corridor.
Take the stairs to the ground floor.
Continue to Emergency Exit B.
```

The system may use browser/device text-to-speech initially.

---

# 24. Backend Architecture

```text
React Frontend
      ↓
Node.js + Express
      ↓
MongoDB
      │
      ├── Users
      ├── Buildings
      ├── Floors
      ├── Rooms
      ├── Cameras
      ├── Fire Alerts
      ├── Navigation Graph
      └── Building Models
```

---

# 25. AI Architecture

```text
Node/Express
      ↓
Python FastAPI
      │
      ├── Floor Plan AI
      │
      ├── Fire/Smoke AI
      │
      └── Occupancy AI
```

The Node backend communicates with the Python AI service through HTTP APIs.

---

# 26. Database Models

Expected models:

```text
User
Building
Floor
Room
Door
Window
Exit
Camera
BuildingModel
FireAlert
NavigationNode
NavigationEdge
EvacuationEvent
AuditLog
```

---

# 27. API Specification

## Authentication

```text
POST /api/auth/register
POST /api/auth/login
```

## Buildings

```text
POST /api/buildings
GET /api/buildings
GET /api/buildings/search
GET /api/buildings/:id
```

## Floors

```text
POST /api/buildings/:id/floors
GET /api/buildings/:id/floors
```

## Floor Plans

```text
POST /api/floors/:id/upload
POST /api/floors/:id/analyze
POST /api/floors/:id/verify
```

## 3D Models

```text
POST /api/buildings/:id/models/generate
GET /api/buildings/:id/models
```

## Fire

```text
POST /api/fire/manual
POST /api/fire/cctv
GET /api/fire/active
POST /api/fire/:id/resolve
```

## Evacuation

```text
POST /api/evacuation/calculate
GET /api/evacuation/:id
```

## Occupancy

```text
GET /api/occupancy/building/:id
GET /api/occupancy/floor/:id
```

---

# 28. AI API

The Python AI service can expose:

```text
POST /ai/floorplan/analyze
POST /ai/fire/detect
POST /ai/smoke/detect
POST /ai/occupancy/detect
```

---

# 29. Project Structure

```text
EvacuAI/
│
├── frontend/
│
├── backend/
│
├── ai-service/
│
├── model-generator/
│
├── shared/
│
├── storage/
│
├── datasets/
│
├── scripts/
│
├── docs/
│
├── README.md
├── PROJECT_SPECIFICATION.md
├── docker-compose.yml
└── package.json
```

---

# 30. AI Model Strategy

The project should use pretrained models whenever practical.

## Fire

Use a pretrained fire-detection model initially.

Fine-tuning can be performed later using project-specific CCTV footage.

## Smoke

Use a pretrained fire/smoke model if available.

Otherwise train/fine-tune a smoke detector.

## Occupancy

Use a pretrained person detector and tracking system.

## Floor Plan

Fine-tune a computer-vision model for floor-plan-specific objects.

Potential classes:

```text
door
window
stair
elevator
exit
```

Walls and room geometry may also use computer vision and geometric processing.

---

# 31. What Does Not Require Machine Learning

The following components should initially be deterministic:

```text
2D → 3D procedural generation
Navigation graph generation
A*
Dijkstra
Fire avoidance
Route scoring
GLB storage
Room selection
Manual fire reporting
Voice instruction generation
Database operations
```

This reduces unnecessary model complexity.

---

# 32. Development Phases

## Phase 1 — Foundation

* React/Vite
* Tailwind
* React Router
* Node.js
* Express.js
* MongoDB
* Authentication

## Phase 2 — Building Management

* Create building
* Building search
* Floors
* Rooms
* Exits

## Phase 3 — Floor Plan

* Upload
* AI analysis
* Owner verification

## Phase 4 — 3D

* Floor-plan JSON
* Procedural geometry
* GLB generation
* GLB storage
* 3D viewer

## Phase 5 — Navigation

* Navigation graph
* Current location
* A*
* Dijkstra
* Exit selection

## Phase 6 — Manual Emergency

* Manual fire selection
* Fire severity
* Fire event
* Emergency mode
* Dynamic route

## Phase 7 — CCTV

* Camera management
* Fire detection
* Smoke detection
* Camera-location mapping

## Phase 8 — Occupancy

* Person detection
* Tracking
* Room occupancy
* Building occupancy

## Phase 9 — Advanced Emergency Features

* Multiple fire locations
* Voice guidance
* QR-based visitor location
* Indoor positioning
* Advanced crowd monitoring
* Emergency notifications
* Mobile/PWA

---

# 33. MVP Definition

The MVP is considered complete when:

```text
Owner
 ↓
Create Building
 ↓
Upload Floor Plan
 ↓
AI Analysis
 ↓
Owner Verification
 ↓
Generate 3D
 ↓
Persist GLB
 ↓
Visitor Searches Building
 ↓
Existing GLB Loads
 ↓
Visitor Selects Current Location
 ↓
Admin Reports Fire
 ↓
Route Engine Calculates Safe Route
 ↓
3D Route Is Displayed
```

CCTV AI is not required for the initial MVP.

---

# 34. Testing Requirements

Every major feature must be tested.

## Frontend

* Application starts
* Routing works
* Building pages load
* Floor-plan upload works
* Verification works
* 3D viewer loads
* Emergency mode works

## Backend

* Authentication
* Building creation
* Floor creation
* Upload API
* Fire API
* Evacuation API
* Database operations

## AI

* Floor-plan inference
* Fire detection
* Smoke detection
* Person detection

## Navigation

* Graph generation
* A*
* Dijkstra
* Fire avoidance
* Multiple fire locations
* Blocked route handling

---

# 35. Safety Requirements

EvacuAI is an evacuation-assistance and visualization system.

It must never be presented as a certified replacement for:

* Fire alarms
* Emergency services
* Building regulations
* Professional evacuation plans
* Fire-safety engineers
* Emergency personnel

The interface should clearly instruct users to follow official emergency procedures.

---

# 36. Development Rules

Before modifying the project:

1. Read `README.md`.
2. Read `PROJECT_SPECIFICATION.md`.
3. Inspect the existing implementation.
4. Inspect relevant `package.json` files.
5. Run the application.
6. Determine what is actually working.
7. Continue from the existing implementation.
8. Do not rebuild completed functionality unnecessarily.
9. Test changes.
10. Update documentation.
11. Record important changed files.
12. Record known issues.
13. Define the next major development task.

Never fabricate completion.

Never mark planned functionality as completed.

Never remove working functionality without explicit approval.

---

# 37. Current Development Priority

The current priority should be:

```text
1. Frontend foundation
2. Backend foundation
3. Authentication
4. Building creation
5. Floor creation
6. Floor-plan upload
7. Floor-plan AI analysis
8. Owner verification
9. FloorPlan JSON
10. 3D generation
11. Persistent GLB storage
12. Visitor 3D viewer
13. Navigation graph
14. Manual fire reporting
15. Dynamic evacuation
16. CCTV fire/smoke detection
17. Occupancy detection
18. Voice guidance
```

---

# 38. Definition of Done

A feature is considered complete only when:

* It is implemented.
* It is integrated with the relevant system.
* It has been tested.
* Known errors are documented.
* The documentation has been updated.

Planned functionality must not be marked as completed.

---

# 39. Long-Term Vision

The long-term goal is to turn EvacuAI into a **smart building digital-twin platform** where the 3D representation is not merely a visualization.

The digital twin can eventually become the central system for:

```text
Building Visualization
        +
Indoor Navigation
        +
Occupancy
        +
CCTV
        +
Fire Detection
        +
Emergency Management
        +
Evacuation
        +
Building Analytics
```

The initial MVP should remain focused on establishing the reliable pipeline:

**2D Floor Plan → AI Understanding → Owner Verification → 3D Digital Twin → Persistent Storage → Emergency Routing.**
