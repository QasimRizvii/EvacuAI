# EvacuAI 3D Pipeline

## 1. Overview

The EvacuAI 3D pipeline converts a building owner's verified 2D floor-plan data into a persistent, interactive 3D representation of the building.

The pipeline is intentionally divided into two major stages:

```text
2D Floor Plan
      ↓
AI Floor Plan Analysis
      ↓
Owner Verification
      ↓
Structured FloorPlan JSON
      ↓
Procedural 3D Generation
      ↓
GLB Model
      ↓
Persistent Object Storage
      ↓
React Three Fiber
      ↓
Interactive 3D Digital Twin
```

The AI is responsible for understanding the floor plan.

The 3D generator is responsible for constructing the building.

This separation avoids treating 3D generation as an uncontrolled end-to-end generative AI problem.

---

# 2. Design Principle

The core design principle is:

> **AI understands the building; the 3D engine constructs the building.**

The AI should extract structured information such as:

* Rooms
* Walls
* Doors
* Windows
* Stairs
* Elevators
* Exits
* Room labels
* Dimensions where available

The procedural generator then converts this information into deterministic 3D geometry.

---

# 3. Complete Pipeline

```text
                   OWNER UPLOADS
                   2D FLOOR PLAN
                         │
                         ▼
                ┌─────────────────┐
                │ Image Processing│
                └────────┬────────┘
                         │
                         ▼
                ┌─────────────────┐
                │ Floor Plan AI   │
                └────────┬────────┘
                         │
            ┌────────────┼────────────┐
            ▼            ▼            ▼
          Rooms        Walls       Objects
            │            │            │
            └────────────┼────────────┘
                         ▼
                       OCR
                         │
                         ▼
                 FloorPlan JSON
                         │
                         ▼
                OWNER VERIFICATION
                         │
                         ▼
                VERIFIED FLOORPLAN
                         │
                         ▼
               3D GEOMETRY GENERATOR
                         │
        ┌────────────────┼────────────────┐
        ▼                ▼                ▼
      Walls           Floors            Rooms
        │                │                │
        ▼                ▼                ▼
      Doors           Windows           Stairs
        │                │                │
        └────────────────┼────────────────┘
                         ▼
                  Complete 3D Scene
                         │
                         ▼
                    GLB Export
                         │
                         ▼
                 Object Storage
                         │
                         ▼
                  MongoDB URL
                         │
                         ▼
                Visitor Requests Model
                         │
                         ▼
                  GLB Download
                         │
                         ▼
                React Three Fiber
                         │
                         ▼
                 Interactive 3D Twin
```

---

# 4. Stage 1 — Floor Plan Input

The building owner uploads a floor plan for a specific floor.

Initial supported formats:

```text
PNG
JPG
JPEG
```

PDF support can be added later.

The uploaded file is stored persistently.

Example:

```text
storage/
└── floorplans/
    └── building_001/
        ├── floor_001.png
        ├── floor_002.png
        └── floor_003.png
```

Each uploaded floor plan is associated with:

```text
Building
    ↓
Floor
    ↓
FloorPlan
```

---

# 5. Stage 2 — Image Preprocessing

Before AI inference, the floor-plan image may require preprocessing.

Possible operations:

* Resize
* Noise removal
* Contrast adjustment
* Grayscale conversion
* Thresholding
* Rotation correction
* Line enhancement

Pipeline:

```text
Original Image
      ↓
Resize
      ↓
Noise Removal
      ↓
Contrast / Threshold
      ↓
Processed Floor Plan
```

The preprocessing stage should preserve the geometry of the original floor plan.

---

# 6. Stage 3 — AI Floor Plan Analysis

The Python AI service analyzes the processed floor plan.

Potential detection classes include:

```text
wall
door
window
stair
elevator
exit
```

Room labels can be extracted separately using OCR.

Example:

```text
             FLOOR PLAN
                  │
                  ▼
           Object Detector
                  │
       ┌──────────┼──────────┐
       ▼          ▼          ▼
     Doors      Windows     Stairs
                  │
                  ▼
                 OCR
                  │
                  ▼
            Room Labels
```

---

# 7. Stage 4 — Geometry Extraction

Detected objects need to be converted from image coordinates into building coordinates.

For example:

```text
Image coordinates

(0,0) ───────────────────► X
  │
  │
  │
  ▼
  Y
```

A coordinate-mapping layer converts these coordinates into the internal building coordinate system.

Example:

```json
{
  "x": 12.5,
  "y": 8.2,
  "width": 5.0,
  "height": 4.0
}
```

The coordinate system must remain consistent between:

* 2D floor plan
* FloorPlan JSON
* 3D model
* Navigation graph
* 3D emergency markers

---

# 8. Stage 5 — FloorPlan JSON

The AI output is converted into a structured representation.

Example:

```json
{
  "buildingId": "building_001",
  "floorId": "floor_002",
  "rooms": [
    {
      "id": "room_203",
      "name": "Washroom 203",
      "type": "washroom",
      "x": 10,
      "y": 20,
      "width": 5,
      "height": 4
    }
  ],
  "walls": [
    {
      "x": 0,
      "y": 0,
      "width": 20,
      "height": 0.2
    }
  ],
  "doors": [],
  "windows": [],
  "stairs": [],
  "exits": []
}
```

This JSON is the primary input to the 3D generation stage.

---

# 9. Stage 6 — Owner Verification

The generated FloorPlan JSON must not immediately become the final building.

The owner first verifies the AI interpretation.

The verification interface allows:

```text
Add
Delete
Move
Resize
Rename
Correct
```

For example:

```text
AI:
Room = "Office"

Owner:
Rename → "Server Room"
```

or:

```text
AI:
Door detected

Owner:
Delete → Incorrect detection
```

After verification:

```text
AI FloorPlan
     ↓
Owner Corrections
     ↓
Verified FloorPlan
```

Only the verified representation is passed to the 3D generator.

---

# 10. Stage 7 — Procedural 3D Generation

The 3D generator converts verified 2D geometry into 3D geometry.

It should generate the building programmatically.

## Basic conversion

A 2D room:

```text
┌─────────────┐
│             │
│   BEDROOM   │
│             │
└─────────────┘
```

becomes a 3D space:

```text
       ┌─────────────┐
      /│            /│
     / │           / │
    ┌─────────────┐  │
    │  │          │  │
    │  └──────────│──┘
    │ /           │ /
    │/            │/
    └─────────────┘
```

---

# 11. Wall Generation

Walls are generated from the verified wall geometry.

Inputs:

```text
x
y
length
thickness
height
```

The generator creates 3D wall meshes.

Example:

```text
2D wall
──────────────

        ↓

3D wall

        ┌──────────────┐
        │              │
        │              │
        │              │
        └──────────────┘
```

Default values such as wall height and thickness should be configurable.

If exact architectural dimensions are available from the floor plan, those values should take precedence.

---

# 12. Floor Generation

Each floor receives a horizontal floor plane based on its building geometry.

Example:

```text
Floor 1
──────────────

Floor 2
──────────────

Floor 3
──────────────
```

For multi-floor buildings, each floor is placed at a consistent vertical offset.

Example:

```text
Floor 3
   ↑
Floor 2
   ↑
Floor 1
```

---

# 13. Room Generation

Rooms are represented using their verified boundaries.

Each room should have:

* Unique ID
* Name
* Type
* Floor ID
* Geometry
* Position

The room ID is important because other systems depend on it.

For example:

```text
room_203
```

can be referenced by:

* FireAlert
* Camera
* NavigationNode
* Occupancy
* 3D selection
* Evacuation routing

---

# 14. Door Generation

Doors should be generated at their verified positions.

The door geometry should preserve the connection between adjacent spaces.

This is especially important for the navigation graph.

Example:

```text
Room A
   │
 [Door]
   │
Corridor
```

The same door therefore has two purposes:

1. 3D visualization
2. Navigation connectivity

---

# 15. Window Generation

Windows are generated based on detected/verified window positions.

Initially, windows can use a basic reusable 3D asset.

Later versions may support:

* Window types
* Glass materials
* Frames
* Opening direction
* Real dimensions

---

# 16. Stair Generation

Stairs are especially important because they connect different floors.

Example:

```text
Floor 2
   │
   │ Stairs
   ▼
Floor 1
```

Each staircase should have a unique ID and should connect corresponding navigation nodes.

---

# 17. Exit Generation

Emergency exits are represented as dedicated objects.

Example:

```text
🚪 Emergency Exit A
```

Each exit should contain:

```json
{
  "id": "exit_001",
  "floorId": "floor_001",
  "roomId": "lobby",
  "type": "emergency"
}
```

Exit objects become both:

* 3D markers
* Navigation graph destinations

---

# 18. Building Coordinate System

The same coordinate system must be used throughout the application.

```text
Floor Plan
    ↓
Internal Coordinates
    ↓
3D Coordinates
    ↓
Navigation Coordinates
```

A transformation layer should handle differences between:

* Image X/Y
* Building X/Y
* Three.js X/Y/Z

Example conceptual mapping:

```text
2D:

X → X
Y → Z

3D:

X → X
Y → Z
Height → Y
```

The exact convention must remain consistent throughout the project.

---

# 19. Multi-Floor Buildings

Each floor is independently represented.

```text
Building
│
├── Floor 1
│
├── Floor 2
│
├── Floor 3
│
└── Floor 4
```

The 3D model combines the floors into one building.

Vertical connections include:

* Stairs
* Elevators
* Other verified vertical paths

---

# 20. GLB Generation

After all geometry has been created, the scene is exported as GLB.

Pipeline:

```text
Verified FloorPlan JSON
        ↓
Geometry Generation
        ↓
Scene Construction
        ↓
Materials / Assets
        ↓
GLB Export
```

The generated file should follow a predictable naming/versioning strategy.

Example:

```text
building_001_v1.glb
building_001_v2.glb
```

---

# 21. Persistent Storage

The GLB file should be stored in persistent object storage.

MongoDB should store metadata.

Example:

```text
MongoDB

BuildingModel
├── buildingId
├── version
├── fileUrl
├── createdAt
└── status
```

Object storage:

```text
generated-models/
└── building_001/
    ├── building_v1.glb
    └── building_v2.glb
```

---

# 22. Model Versioning

A building can have multiple model versions.

Example:

```text
Version 1
    ↓
Owner changes floor plan
    ↓
Version 2
```

The previous version should not automatically be deleted.

The active version should be identified in the database.

Example:

```json
{
  "buildingId": "building_001",
  "activeModelVersion": 2
}
```

---

# 23. Visitor 3D Loading

Visitors should not regenerate the building.

The visitor workflow is:

```text
Search Building
      ↓
Get Building
      ↓
Get Active BuildingModel
      ↓
Get GLB URL
      ↓
Load GLB
      ↓
React Three Fiber
```

---

# 24. React Three Fiber Pipeline

The frontend uses React Three Fiber to render the persistent GLB.

```text
GLB URL
  ↓
GLTF Loader
  ↓
Three.js Scene
  ↓
React Three Fiber
  ↓
Camera Controls
  ↓
Interactive Building
```

The viewer should support:

* Rotation
* Zoom
* Pan
* Floor selection
* Room selection
* Object selection

---

# 25. Semantic 3D Objects

3D objects should retain their application IDs where possible.

For example:

```text
room_203
door_17
exit_02
stair_04
```

This allows the frontend to connect visual objects with backend data.

Example:

```text
3D Object
   ↓
room_203
   ↓
MongoDB Room
```

This is essential for emergency functionality.

---

# 26. Fire Marker Integration

A fire event can be displayed directly in the 3D model.

Example:

```text
FireAlert
    ↓
roomId = room_203
    ↓
Find room_203 in 3D scene
    ↓
Place FireMarker
```

The system therefore does not need to guess where to place a fire marker.

---

# 27. Manual Fire Selection in 3D

Administrators can select a room directly from the 3D model.

```text
Admin
  ↓
Emergency Mode
  ↓
Report Fire
  ↓
Click Room
  ↓
Room ID
  ↓
POST /api/fire/manual
  ↓
FireAlert
```

Example:

```text
room_203
```

becomes:

```text
🔥 Fire Active
```

---

# 28. Navigation Integration

The same verified building geometry is used to construct the navigation graph.

```text
FloorPlan JSON
      │
      ├───────────────┐
      ▼               ▼
3D Generator     Navigation Generator
      │               │
      ▼               ▼
    GLB         Navigation Graph
```

This prevents the 3D model and navigation system from using unrelated representations of the building.

---

# 29. Emergency Route Visualization

The evacuation engine returns a sequence of navigation nodes.

Example:

```json
{
  "nodes": [
    "room_201",
    "corridor_12",
    "stairs_02",
    "lobby",
    "exit_002"
  ]
}
```

The frontend maps those nodes onto the 3D scene.

```text
Navigation Nodes
       ↓
3D Coordinates
       ↓
Line / Path Geometry
       ↓
3D Evacuation Route
```

---

# 30. Fire-Aware 3D Visualization

During an emergency:

```text
             3D DIGITAL TWIN

        🔥 Fire Location
              │
              X  Blocked Area
              │
              │
              └──────🟢 Safe Route
                         │
                         ▼
                        🚪
                       EXIT
```

The viewer should clearly distinguish:

* Active fire
* Blocked areas
* Safe routes
* Emergency exits
* Current location

---

# 31. Performance Considerations

3D models should be optimized for browser rendering.

Possible optimization techniques:

* Reuse geometry
* Reuse materials
* Use instancing where appropriate
* Reduce unnecessary polygon count
* Compress textures
* Keep furniture models lightweight
* Lazy-load floors where appropriate

The generated GLB should remain practical for normal desktop and mobile browsers.

---

# 32. Model Regeneration Rules

The system should regenerate the 3D model only when necessary.

Regeneration triggers:

```text
Owner changes floor plan
        OR
Owner changes verified geometry
        OR
Owner explicitly requests regeneration
```

Normal visitor access must never trigger regeneration.

---

# 33. Error Handling

Possible failures include:

### AI analysis failure

```text
Floor Plan
    ↓
AI Analysis
    ↓
FAILED
```

The owner should receive an error and be able to retry.

### Invalid floor plan

The system should inform the owner that the uploaded file could not be processed.

### 3D generation failure

The verified FloorPlan JSON should remain available so that generation can be retried without repeating AI analysis.

### GLB upload failure

The generated model should not be marked as active until persistent storage succeeds.

---

# 34. Data Flow

```text
                   FLOOR PLAN
                       │
                       ▼
                 AI SERVICE
                       │
                       ▼
                 FLOORPLAN JSON
                       │
                       ▼
                 OWNER VERIFY
                       │
                       ▼
               VERIFIED FLOORPLAN
                       │
             ┌─────────┴─────────┐
             ▼                   ▼
       3D GENERATOR       NAVIGATION GENERATOR
             │                   │
             ▼                   ▼
            GLB             GRAPH DATABASE
             │                   │
             ▼                   │
      OBJECT STORAGE             │
             │                   │
             └─────────┬─────────┘
                       ▼
                BUILDING DIGITAL TWIN
                       │
          ┌────────────┼────────────┐
          ▼            ▼            ▼
       Visitor       Fire        Navigation
                       │
                       ▼
                  Evacuation
```

---

# 35. Directory Responsibilities

The 3D-related implementation is primarily distributed across:

```text
frontend/src/components/three/
```

Responsible for rendering and interaction.

```text
backend/src/services/modelGenerationService.js
```

Responsible for coordinating 3D model generation.

```text
model-generator/
```

Responsible for procedural geometry and GLB generation.

```text
shared/schemas/
```

Contains common building and floor-plan schemas.

```text
storage/generated-models/
```

Development/local location for generated GLB files.

Production should use persistent object storage.

---

# 36. Development Sequence

The recommended implementation order is:

```text
1. FloorPlan JSON schema
       ↓
2. Basic 2D geometry parser
       ↓
3. Wall generator
       ↓
4. Floor generator
       ↓
5. Room generator
       ↓
6. Door/window generator
       ↓
7. Stair generator
       ↓
8. Exit generator
       ↓
9. GLB export
       ↓
10. GLB storage
       ↓
11. React Three Fiber viewer
       ↓
12. Room selection
       ↓
13. Fire markers
       ↓
14. Navigation route rendering
```

---

# 37. Important Architectural Rule

The 3D model must always correspond to the **verified building representation**.

Do not generate the 3D model directly from raw AI predictions.

Correct:

```text
Raw Floor Plan
      ↓
AI
      ↓
Owner Verification
      ↓
Verified Data
      ↓
3D
```

Incorrect:

```text
Raw Floor Plan
      ↓
AI
      ↓
3D
```

This ensures that building owners remain responsible for confirming the structural information used by the digital twin.

---

# 38. Definition of Done

The 3D pipeline is complete when:

* A floor plan can be uploaded.
* Floor-plan data can be represented as structured JSON.
* The owner can verify the data.
* Verified data can generate a 3D building.
* The 3D building can be exported as GLB.
* The GLB can be persistently stored.
* The stored GLB can be retrieved.
* Visitors can load the GLB.
* Floors can be switched.
* Rooms can be selected.
* Fire markers can be placed using room IDs.
* Evacuation routes can be rendered on the 3D model.

Only mark individual capabilities as completed after they are implemented and tested.
