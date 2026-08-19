# EvacuAI

## AI-Powered Smart Building 3D Digital Twin & Emergency Evacuation Platform

EvacuAI is an AI-powered smart building platform that converts a building owner's **2D floor plan into a verified, persistent 3D digital representation of the building**.

The generated 3D building can then be used for:

* Interactive building visualization
* Building search and visitor access
* Indoor navigation
* Fire and smoke detection through CCTV
* Manual fire reporting by administrators
* Occupancy monitoring
* Dynamic evacuation route calculation
* 3D emergency route visualization
* Voice-based evacuation guidance

The core concept is:

```text
2D Floor Plan
      ↓
AI Floor Plan Analysis
      ↓
Owner Verification
      ↓
Structured Floor Plan
      ↓
3D Building Generation
      ↓
GLB Model
      ↓
Persistent Storage
      ↓
Building Search / Visitor Access
      ↓
Fire Detection / Manual Fire Report
      ↓
Evacuation Graph
      ↓
Safe Route Calculation
      ↓
3D + Voice Guidance
```

---

# Product Vision

EvacuAI aims to create a **digital twin of a building from its existing floor plan** and use that digital representation as the foundation for smart building safety.

The system separates the problem into three major areas:

1. **Building Understanding**
2. **3D Digital Twin Generation**
3. **Emergency Intelligence**

The AI does not directly generate an uncontrolled 3D model.

Instead:

```text
Floor Plan
    ↓
AI detects building elements
    ↓
Structured Floor Plan JSON
    ↓
Owner verifies/corrects detections
    ↓
Procedural 3D generation
    ↓
GLB
```

This makes the generated building editable, reproducible and suitable for navigation.

---

# Main Features

## 1. Building Owner Registration

Building owners can:

* Register/login
* Create buildings
* Add building information
* Add multiple floors
* Upload floor plans
* Manage rooms
* Manage exits
* Configure CCTV cameras

---

## 2. 2D Floor Plan Upload

The owner can upload a floor plan.

Initial supported formats:

* PNG
* JPG/JPEG
* PDF

The MVP should initially prioritize PNG/JPG floor plans before expanding PDF processing.

---

## 3. AI Floor Plan Analysis

The AI analyzes the uploaded floor plan and attempts to identify:

* Walls
* Rooms
* Room labels
* Doors
* Windows
* Stairs
* Elevators
* Entrances
* Emergency exits
* Dimensions where available

The system should produce a structured representation rather than directly producing a 3D model.

Example:

```json
{
  "floor": 1,
  "rooms": [],
  "walls": [],
  "doors": [],
  "windows": [],
  "stairs": [],
  "exits": []
}
```

---

# 4. Owner Verification

AI-generated floor-plan interpretation must be verified by the building owner.

The owner should be able to:

* Rename rooms
* Move detected objects
* Resize room boundaries
* Add missing doors
* Delete incorrect detections
* Add missing windows
* Add exits
* Correct floor information

Only after verification should the system generate the 3D model.

---

# 5. 3D Building Generation

The verified floor-plan representation is converted into a 3D building.

The system generates:

* Floors
* Walls
* Rooms
* Doors
* Windows
* Stairs
* Exits
* Basic furniture/fixtures where supported

The generated model is exported as a GLB file.

Three.js and React Three Fiber are used for browser-based 3D visualization.

---

# 6. Persistent 3D Model

A building's 3D model should be generated once and reused.

Correct workflow:

```text
Owner uploads floor plan
        ↓
AI analysis
        ↓
Owner verification
        ↓
3D generation
        ↓
GLB storage
        ↓
MongoDB stores model URL
        ↓
Visitor searches building
        ↓
Existing GLB is loaded
```

The system must not regenerate the model every time a visitor searches for the building.

Regeneration should only happen when:

* The owner changes the floor plan
* The owner changes building data
* The owner explicitly requests regeneration

---

# 7. Building Search

Visitors can search for registered buildings by name.

The visitor can:

* Search a building
* View building information
* Load its existing 3D model
* Select a floor
* Explore the building
* Select their current location
* Enter emergency mode when an emergency is active

---

# 8. CCTV Fire and Smoke Detection

CCTV cameras can provide live or recorded video streams to the AI service.

The AI service analyzes frames and detects:

* Fire
* Smoke

Initially, the system should use pretrained models where appropriate.

The project should not require training every computer-vision model from scratch.

The fire detection pipeline is:

```text
CCTV
  ↓
AI Fire/Smoke Detection
  ↓
Detection Confidence
  ↓
Camera ID
  ↓
Building/Floor/Room Mapping
  ↓
Fire Event
```

---

# 9. Manual Fire Reporting

CCTV cannot cover every location.

Therefore, administrators/operators can manually report a fire.

For example:

```text
Floor: 2
Room: Washroom 203
Type: Fire
Severity: High
Source: Manual
```

The administrator can select the fire location from:

* A room list
* The 2D floor plan
* The interactive 3D building

The manually reported fire must be treated as a normal fire event by the evacuation engine.

```text
CCTV Fire
     │
     ├─────────┐
     │         │
Manual Fire    │
     │         │
     └────┬────┘
          ↓
     Fire Event
          ↓
  Evacuation Engine
```

---

# 10. Occupancy Detection

The system can use CCTV to estimate the number of people in monitored areas.

The occupancy pipeline is:

```text
CCTV
 ↓
Person Detection
 ↓
Object Tracking
 ↓
People Count
 ↓
Room/Floor Occupancy
```

A pretrained person-detection model can initially be used instead of training a custom person detector.

---

# 11. Navigation Graph

The building is represented as a navigation graph.

Possible nodes include:

* Rooms
* Corridors
* Stairs
* Elevators where appropriate
* Entrances
* Emergency exits

Connections between nodes form navigation edges.

Example:

```text
Room
  ↓
Corridor
  ↓
Stairs
  ↓
Lobby
  ↓
Emergency Exit
```

---

# 12. Dynamic Evacuation Routing

Evacuation routes are calculated using graph algorithms such as:

* A*
* Dijkstra

When a fire is detected or manually reported, dangerous locations are blocked or heavily penalized.

Example:

```text
Room A
   ↓
Corridor
   ↓
🔥 Fire
   ↓
Exit A
```

The route engine finds an alternative:

```text
Room A
   ↓
Corridor B
   ↓
Stairs B
   ↓
Exit B
```

The route is recalculated whenever active emergency conditions change.

---

# 13. Multiple Fire Locations

The system should support multiple simultaneous fire locations.

Example:

```text
🔥 Server Room
🔥 Washroom
🔥 Kitchen
```

The navigation engine must avoid all active fire locations when calculating routes.

This feature is planned for expansion beyond the basic MVP.

---

# 14. 3D Emergency Visualization

During an emergency, the 3D model becomes an emergency visualization interface.

It can display:

* Fire locations
* Smoke/fire alerts
* Emergency exits
* Current visitor location
* Recommended evacuation route
* Blocked areas
* Floor information

Example:

```text
             3D BUILDING

       🔥 Fire Location
              ↓
        ─────────────
        │           │
        │   FIRE    │
        │           │
        └─────┬─────┘
              │
              │ 🟢 SAFE ROUTE
              ↓
            🚪 EXIT
```

---

# 15. Voice Guidance

The system can provide voice-based evacuation instructions.

Example:

```text
"Move straight for 20 meters.
Turn left at the corridor.
Take the stairs to the ground floor.
Exit through Emergency Exit B."
```

Voice guidance should be based on the currently calculated safe route.

---

# Technology Stack

## Frontend

* React
* Vite
* Tailwind CSS
* React Router
* Three.js
* React Three Fiber
* @react-three/drei

## Main Backend

* Node.js
* Express.js
* MongoDB
* Mongoose

## AI Service

* Python
* FastAPI
* YOLO / Computer Vision
* OpenCV
* OCR

## 3D

* Three.js
* React Three Fiber
* GLB/GLTF

## Storage

* MongoDB for application metadata
* Persistent object storage for floor plans and generated GLB models

---

# System Architecture

```text
                         EVACUAI
                            │
        ┌───────────────────┼───────────────────┐
        │                   │                   │
        ▼                   ▼                   ▼
    FRONTEND             BACKEND            AI SERVICE
    React                 Node.js             Python
    Three.js              Express             FastAPI
        │                   │                   │
        │                   │             ┌─────┼─────┐
        │                   │             │     │     │
        │                   │          Floor  Fire  Occupancy
        │                   │          Plan   AI      AI
        │                   │             │     │     │
        │                   ▼             └─────┼─────┘
        │                MongoDB               │
        │                   │                  │
        └───────────────────┼──────────────────┘
                            │
                            ▼
                    3D DIGITAL TWIN
                            │
                    ┌───────┴────────┐
                    │                │
                    ▼                ▼
                  GLB          Navigation Graph
                                      │
                                  A* / Dijkstra
                                      │
                                      ▼
                               EVACUATION ROUTE
                                      │
                                      ▼
                             3D + VOICE GUIDANCE
```

---

# Project Structure

```text
EvacuAI/
│
├── frontend/
├── backend/
├── ai-service/
├── model-generator/
├── shared/
├── storage/
├── datasets/
├── scripts/
├── docs/
│
├── README.md
├── PROJECT_SPECIFICATION.md
├── docker-compose.yml
└── package.json
```

---

# MVP

The MVP is complete when the following workflow works end-to-end:

```text
Building Owner
      ↓
Create Building
      ↓
Upload 2D Floor Plan
      ↓
AI Floor Plan Analysis
      ↓
Owner Verification
      ↓
Generate 3D Building
      ↓
Persist GLB
      ↓
Visitor Searches Building
      ↓
Existing GLB Loads
      ↓
Visitor Selects Current Location
      ↓
Admin/Operator Reports Fire
      ↓
Evacuation Engine Calculates Route
      ↓
3D Safe Route Is Displayed
```

CCTV fire/smoke detection should be integrated after this foundation is stable.

---

# Development Philosophy

The project should follow these principles:

1. Do not regenerate persistent building models unnecessarily.
2. Do not mark features complete before testing them.
3. Use pretrained AI models where appropriate.
4. Fine-tune/train models only where project-specific data is required.
5. Keep AI services separate from the main Node/Express backend.
6. Keep evacuation routing deterministic and explainable.
7. Allow human verification of AI-generated floor-plan data.
8. Treat manual fire reports and AI fire detections as equivalent fire events.
9. Keep the README synchronized with the actual project state.
10. Never remove working functionality without explicit approval.

---

# Safety Disclaimer

EvacuAI is an evacuation-assistance and visualization platform.

It is **not a certified replacement** for:

* Fire alarms
* Emergency services
* Professional fire-safety planning
* Building codes
* Emergency personnel

Users must always follow official emergency alarms and instructions.

---

# Development Status

This project is currently in the architecture/MVP planning stage.

Features should only be marked as completed after implementation and testing.

### Current Priority

```text
1. Frontend foundation
2. Backend foundation
3. Building creation
4. Floor-plan upload
5. Floor-plan AI pipeline
6. Owner verification
7. 3D generation
8. Persistent GLB storage
9. Visitor 3D viewer
10. Navigation graph
11. Manual fire reporting
12. Dynamic evacuation
13. CCTV fire/smoke detection
14. Occupancy monitoring
15. Voice guidance
```