# EvacuAI API Documentation

## Overview

The EvacuAI backend exposes REST APIs for:

* Authentication
* Building management
* Floor management
* Floor-plan upload and analysis
* 3D model generation and retrieval
* Fire detection and manual fire reporting
* CCTV management
* Occupancy monitoring
* Evacuation route calculation

### Base URL

```text
/api
```

Development server:

```text
http://localhost:5000/api
```

---

# 1. Authentication

Authentication APIs manage building owners, administrators and visitors.

## Register

```http
POST /api/auth/register
```

### Request

```json
{
  "name": "Affan Ali",
  "email": "owner@example.com",
  "password": "password123",
  "role": "owner"
}
```

### Response

```json
{
  "success": true,
  "message": "User registered successfully",
  "user": {
    "id": "user_001",
    "name": "Affan Ali",
    "email": "owner@example.com",
    "role": "owner"
  }
}
```

---

## Login

```http
POST /api/auth/login
```

### Request

```json
{
  "email": "owner@example.com",
  "password": "password123"
}
```

### Response

```json
{
  "success": true,
  "token": "JWT_TOKEN",
  "user": {
    "id": "user_001",
    "name": "Affan Ali",
    "role": "owner"
  }
}
```

---

# 2. Building APIs

## Create Building

```http
POST /api/buildings
```

### Authentication

Required.

### Request

```json
{
  "name": "ABC Business Complex",
  "address": "Prayagraj, Uttar Pradesh",
  "description": "Commercial office building",
  "numberOfFloors": 4
}
```

### Response

```json
{
  "success": true,
  "building": {
    "id": "building_001",
    "name": "ABC Business Complex",
    "numberOfFloors": 4,
    "ownerId": "user_001"
  }
}
```

---

## Get Buildings

```http
GET /api/buildings
```

Returns buildings available to the authenticated user or public buildings, depending on implementation.

### Response

```json
{
  "success": true,
  "buildings": []
}
```

---

## Search Buildings

```http
GET /api/buildings/search?q=ABC
```

### Response

```json
{
  "success": true,
  "buildings": [
    {
      "id": "building_001",
      "name": "ABC Business Complex",
      "address": "Prayagraj, Uttar Pradesh"
    }
  ]
}
```

---

## Get Building

```http
GET /api/buildings/:id
```

### Response

```json
{
  "success": true,
  "building": {
    "id": "building_001",
    "name": "ABC Business Complex",
    "address": "Prayagraj, Uttar Pradesh",
    "numberOfFloors": 4
  }
}
```

---

# 3. Floor APIs

## Create Floor

```http
POST /api/buildings/:id/floors
```

### Request

```json
{
  "floorNumber": 1,
  "name": "Ground Floor"
}
```

### Response

```json
{
  "success": true,
  "floor": {
    "id": "floor_001",
    "buildingId": "building_001",
    "floorNumber": 1,
    "name": "Ground Floor"
  }
}
```

---

## Get Building Floors

```http
GET /api/buildings/:id/floors
```

### Response

```json
{
  "success": true,
  "floors": []
}
```

---

# 4. Floor Plan APIs

## Upload Floor Plan

```http
POST /api/floors/:id/upload
```

### Content-Type

```text
multipart/form-data
```

### Form Data

```text
floorPlan: <file>
```

Supported initial formats:

```text
PNG
JPG
JPEG
```

PDF support may be added later.

### Response

```json
{
  "success": true,
  "message": "Floor plan uploaded successfully",
  "floorPlan": {
    "id": "plan_001",
    "floorId": "floor_001",
    "url": "https://storage.example.com/floorplans/plan_001.png",
    "status": "uploaded"
  }
}
```

---

# 5. AI Floor Plan Analysis

## Analyze Floor Plan

```http
POST /api/floors/:id/analyze
```

The backend sends the uploaded floor plan to the Python AI service.

### Processing Pipeline

```text
Floor Plan
    ↓
Python AI Service
    ↓
Wall Detection
    ↓
Door Detection
    ↓
Window Detection
    ↓
Stair Detection
    ↓
Exit Detection
    ↓
OCR
    ↓
Room Mapping
    ↓
FloorPlan JSON
```

### Response

```json
{
  "success": true,
  "status": "completed",
  "analysis": {
    "rooms": [],
    "walls": [],
    "doors": [],
    "windows": [],
    "stairs": [],
    "exits": []
  }
}
```

---

# 6. Floor Plan Verification

## Verify Floor Plan

```http
POST /api/floors/:id/verify
```

The owner submits the corrected AI interpretation.

### Request

```json
{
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

### Response

```json
{
  "success": true,
  "message": "Floor plan verified successfully",
  "status": "verified"
}
```

---

# 7. 3D Model APIs

## Generate 3D Model

```http
POST /api/buildings/:id/models/generate
```

This endpoint uses the verified floor-plan data to generate the building's 3D model.

### Pipeline

```text
Verified FloorPlan JSON
        ↓
3D Geometry Generator
        ↓
Walls
Rooms
Doors
Windows
Stairs
Exits
        ↓
GLB
        ↓
Object Storage
        ↓
MongoDB
```

### Response

```json
{
  "success": true,
  "model": {
    "id": "model_001",
    "buildingId": "building_001",
    "url": "https://storage.example.com/models/building_001.glb",
    "version": 1,
    "status": "ready"
  }
}
```

---

## Get Building Models

```http
GET /api/buildings/:id/models
```

### Response

```json
{
  "success": true,
  "models": [
    {
      "id": "model_001",
      "version": 1,
      "url": "https://storage.example.com/models/building_001.glb",
      "status": "ready"
    }
  ]
}
```

The visitor loads the existing GLB instead of regenerating it.

---

# 8. Camera APIs

## Add CCTV Camera

```http
POST /api/buildings/:id/cameras
```

### Request

```json
{
  "name": "Camera 07",
  "floorId": "floor_002",
  "roomId": "room_203",
  "location": {
    "x": 12.5,
    "y": 8.2,
    "z": 3
  },
  "streamUrl": "RTSP_OR_STREAM_URL"
}
```

### Response

```json
{
  "success": true,
  "camera": {
    "id": "camera_007",
    "name": "Camera 07",
    "status": "active"
  }
}
```

---

## Get Building Cameras

```http
GET /api/buildings/:id/cameras
```

### Response

```json
{
  "success": true,
  "cameras": []
}
```

---

# 9. CCTV Fire Detection

## Submit CCTV Detection

```http
POST /api/fire/cctv
```

The Python AI service or CCTV processing system sends detected events to the backend.

### Request

```json
{
  "buildingId": "building_001",
  "floorId": "floor_002",
  "cameraId": "camera_007",
  "type": "fire",
  "confidence": 0.94
}
```

### Response

```json
{
  "success": true,
  "fireAlert": {
    "id": "fire_001",
    "source": "cctv",
    "type": "fire",
    "confidence": 0.94,
    "status": "active"
  }
}
```

---

# 10. Manual Fire Reporting

Manual fire reporting is required for locations without CCTV coverage.

## Report Fire Manually

```http
POST /api/fire/manual
```

### Request

```json
{
  "buildingId": "building_001",
  "floorId": "floor_002",
  "roomId": "room_203",
  "type": "fire",
  "severity": "high",
  "description": "Fire reported in Washroom 203"
}
```

### Response

```json
{
  "success": true,
  "fireAlert": {
    "id": "fire_002",
    "source": "manual",
    "buildingId": "building_001",
    "floorId": "floor_002",
    "roomId": "room_203",
    "type": "fire",
    "severity": "high",
    "status": "active"
  }
}
```

### Important

A manually reported fire and an AI-detected fire must both create the same type of internal `FireAlert`.

The evacuation engine should not care whether the event came from:

```text
CCTV AI
```

or:

```text
Admin
```

It only needs the fire's location and status.

---

# 11. Active Fire Alerts

## Get Active Fires

```http
GET /api/fire/active?buildingId=building_001
```

### Response

```json
{
  "success": true,
  "fires": [
    {
      "id": "fire_001",
      "floorId": "floor_002",
      "roomId": "room_203",
      "source": "manual",
      "type": "fire",
      "severity": "high",
      "status": "active"
    }
  ]
}
```

---

# 12. Resolve Fire Alert

```http
POST /api/fire/:id/resolve
```

### Request

```json
{
  "resolutionNote": "Fire extinguished and area inspected."
}
```

### Response

```json
{
  "success": true,
  "message": "Fire alert resolved",
  "status": "resolved"
}
```

---

# 13. Evacuation APIs

## Calculate Evacuation Route

```http
POST /api/evacuation/calculate
```

### Request

```json
{
  "buildingId": "building_001",
  "floorId": "floor_002",
  "currentLocation": {
    "roomId": "room_201"
  }
}
```

The server obtains all active fire locations and calculates the safest available route.

### Processing

```text
Current Location
       ↓
Navigation Graph
       ↓
Active Fire Locations
       ↓
Block / Penalize Dangerous Nodes
       ↓
A* / Dijkstra
       ↓
Available Exits
       ↓
Safest Route
```

### Response

```json
{
  "success": true,
  "route": {
    "exitId": "exit_002",
    "distance": 84.5,
    "estimatedTime": 165,
    "nodes": [
      "room_201",
      "corridor_12",
      "stairs_02",
      "lobby",
      "exit_002"
    ],
    "instructions": [
      "Leave the room",
      "Turn right into the corridor",
      "Take Stairway B",
      "Proceed to the lobby",
      "Exit through Emergency Exit B"
    ]
  }
}
```

---

# 14. Multiple Fire Locations

The evacuation engine must support multiple active fires.

Example:

```json
{
  "activeFires": [
    {
      "floor": 1,
      "room": "Kitchen"
    },
    {
      "floor": 2,
      "room": "Server Room"
    },
    {
      "floor": 3,
      "room": "Washroom 303"
    }
  ]
}
```

All active hazardous nodes should be considered by the route engine.

---

# 15. Occupancy APIs

## Get Building Occupancy

```http
GET /api/occupancy/building/:id
```

### Response

```json
{
  "success": true,
  "occupancy": {
    "total": 127,
    "floors": [
      {
        "floor": 1,
        "count": 43
      },
      {
        "floor": 2,
        "count": 52
      },
      {
        "floor": 3,
        "count": 32
      }
    ]
  }
}
```

---

## Get Floor Occupancy

```http
GET /api/occupancy/floor/:id
```

### Response

```json
{
  "success": true,
  "floor": 2,
  "occupancy": {
    "total": 52,
    "rooms": [
      {
        "roomId": "room_201",
        "count": 12
      }
    ]
  }
}
```

---

# 16. AI Service API

The main backend communicates with the Python AI service.

## Floor Plan Analysis

```http
POST /ai/floorplan/analyze
```

Input:

```text
Floor-plan image
```

Output:

```json
{
  "rooms": [],
  "walls": [],
  "doors": [],
  "windows": [],
  "stairs": [],
  "exits": []
}
```

---

## Fire Detection

```http
POST /ai/fire/detect
```

Input:

```text
Image / video frame
```

Output:

```json
{
  "fireDetected": true,
  "confidence": 0.94,
  "detections": [
    {
      "class": "fire",
      "confidence": 0.94,
      "bbox": [100, 120, 400, 500]
    }
  ]
}
```

---

## Smoke Detection

```http
POST /ai/smoke/detect
```

### Response

```json
{
  "smokeDetected": true,
  "confidence": 0.88
}
```

---

## Occupancy Detection

```http
POST /ai/occupancy/detect
```

### Response

```json
{
  "peopleCount": 8,
  "detections": []
}
```

---

# 17. HTTP Status Codes

The API should use standard HTTP status codes.

| Code  | Meaning                 |
| ----- | ----------------------- |
| `200` | Request successful      |
| `201` | Resource created        |
| `400` | Invalid request         |
| `401` | Authentication required |
| `403` | Permission denied       |
| `404` | Resource not found      |
| `409` | Resource conflict       |
| `422` | Validation error        |
| `500` | Internal server error   |
| `503` | AI service unavailable  |

---

# 18. Authentication

Protected endpoints should use JWT authentication.

Example:

```http
Authorization: Bearer <JWT_TOKEN>
```

Owner-only operations must verify that the authenticated user owns or manages the requested building.

---

# 19. Standard Response Format

Successful response:

```json
{
  "success": true,
  "data": {}
}
```

Error response:

```json
{
  "success": false,
  "message": "Building not found"
}
```

Validation error:

```json
{
  "success": false,
  "message": "Validation failed",
  "errors": [
    {
      "field": "name",
      "message": "Building name is required"
    }
  ]
}
```

---

# 20. API Security

The backend should implement:

* JWT authentication
* Password hashing
* Role-based authorization
* Input validation
* File type validation
* File size limits
* Secure upload handling
* Environment variables for secrets
* CORS configuration
* Error handling
* Request logging

AI endpoints should not be publicly exposed without authentication or controlled backend access.

---

# 21. File Upload Rules

Floor-plan uploads should:

* Validate MIME type
* Validate extension
* Limit file size
* Generate unique filenames
* Store files outside the source-code directory
* Never trust the original filename

Example storage:

```text
storage/
├── floorplans/
│   └── building_001/
│       ├── floor_001.png
│       └── floor_002.png
│
└── generated-models/
    └── building_001/
        └── building_v1.glb
```

---

# 22. Fire Event Lifecycle

```text
DETECTED
   ↓
ACTIVE
   ↓
UNDER_RESPONSE
   ↓
RESOLVED
```

A fire event must not be permanently deleted during normal operation.

Historical emergency events should be retained for auditing.

---

# 23. API Development Rules

1. Keep controllers thin.
2. Put business logic in services.
3. Keep database models inside `models/`.
4. Keep routing inside `routes/`.
5. Keep navigation algorithms inside `algorithms/`.
6. Keep AI inference inside the Python AI service.
7. Validate all incoming data.
8. Protect owner/admin endpoints.
9. Never expose database credentials.
10. Test every endpoint before marking it complete.
11. Update this document when APIs change.
12. Do not document endpoints that do not actually exist in the implementation.

---

# 24. API Development Status

| API                  | Status |
| -------------------- | ------ |
| Register             | ⏳      |
| Login                | ⏳      |
| Create Building      | ⏳      |
| Get Buildings        | ⏳      |
| Search Buildings     | ⏳      |
| Get Building         | ⏳      |
| Create Floor         | ⏳      |
| Upload Floor Plan    | ⏳      |
| Analyze Floor Plan   | ⏳      |
| Verify Floor Plan    | ⏳      |
| Generate 3D Model    | ⏳      |
| Retrieve GLB         | ⏳      |
| Add CCTV Camera      | ⏳      |
| CCTV Fire Detection  | ⏳      |
| Manual Fire Report   | ⏳      |
| Active Fire Alerts   | ⏳      |
| Resolve Fire         | ⏳      |
| Calculate Evacuation | ⏳      |
| Building Occupancy   | ⏳      |
| Floor Occupancy      | ⏳      |

`⏳` means planned/not yet verified as implemented.

Only change a status after the corresponding endpoint exists and has been tested.
