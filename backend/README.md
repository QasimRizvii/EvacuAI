# EvacuAI Backend API

An intelligent emergency evacuation system gateway built with **Node.js** and **Express.js**, seamlessly integrated with the high-performance **Python AI Service** (FastAPI, Graph Engine, $A^*$, Dijkstra, 3D spatial risk scoring, and Floorplan AI).

---

## Architecture: Express Gateway + Python AI Engine

```text
                    CLIENT / FRONTEND (Three.js / Web)
                                  |
                                  ▼
                     EXPRESS BACKEND (Port 5000)
                     ├── Controllers (Evacuation, Buildings, Floorplan, Hazards)
                     ├── In-Memory Repository & Storage
                     ├── ai-building.mapper.js
                     └── ai.service.js (HTTP Client)
                                  |
                                  | Internal HTTP / JSON
                                  ▼
                   PYTHON AI SERVICE (Port 8000)
                   ├── FastAPI Service
                   ├── Floorplan → BuildingData Pipeline
                   ├── 3D Spatial BuildingGraph Builder
                   ├── Hazard Diffusion & Dynamic Risk Scorer
                   └── A* / Dijkstra Pathfinding Engines
```

---

## Table of Contents

- [Features](#features)
- [Technology Stack](#technology-stack)
- [Project Architecture](#project-architecture)
- [Directory Structure](#directory-structure)
- [Environment Configuration](#environment-configuration)
- [Running the Services](#running-the-services)
- [REST API Documentation](#rest-api-documentation)
  - [Health API](#health-api)
  - [Buildings API](#buildings-api)
  - [Floors API](#floors-api)
  - [Hazards API](#hazards-api)
  - [Evacuation API](#evacuation-api)
  - [Floorplan API](#floorplan-api)
- [Testing](#testing)


---

## Features

- **Multi-Floor Graph Representation**: Models buildings, floors, rooms, corridors, staircases, elevators, and exits as a navigable weighted graph.
- **Dynamic Hazard Routing**: Real-time integration of hazards (fires, smoke, blockages, structural damage) into edge weight and traversal logic.
- **Pluggable Pathfinding Algorithms**: Supports both Dijkstra and A* pathfinding with 3D spatial heuristics.
- **Multi-Exit Optimization**: Evaluates all candidate building exits and selects the safest, lowest-cost exit automatically.
- **Inter-Floor Stair Navigation**: Routes users across multiple floors via stairwells when higher floors need evacuation.
- **Frontend-Ready 3D Coordinates**: Returns rich route node details (`x`, `y`, `z`, `floorId`, `type`) for seamless 3D floor plan visualization.
- **Centralized Validation & Error Middleware**: Robust request validation and consistent JSON error payloads.

---

## Technology Stack

- **Runtime**: Node.js
- **Framework**: Express.js (v4.19+)
- **Environment & Utilities**: `dotenv`, `cors`
- **Testing**: Jest, Supertest
- **Development**: Nodemon

---

## Project Architecture

The application strictly enforces layered separation of concerns:

```text
HTTP Request
     │
     ▼
[Express Routes] (URL routing & Validation Middleware)
     │
     ▼
[Controllers] (HTTP parsing, responses, delegates to services)
     │
     ▼
[Evacuation / Building / Hazard Services] (Business logic & data orchestration)
     │
     ▼
[Graph Service & Algorithms] (Dijkstra, A*, Hazard Costing, Route Risk)
     │
     ▼
[In-Memory Data Store] (State storage seeded with multi-floor demo building)
```

---

## Directory Structure

```text
backend/
├── src/
│   ├── app.js                          # Express application config & middleware
│   ├── server.js                       # Server entrypoint
│   │
│   ├── routes/                         # Express API route modules
│   │   ├── building.routes.js          # Building & Floor endpoints
│   │   ├── evacuation.routes.js        # Evacuation calculation endpoints
│   │   ├── hazard.routes.js            # Hazard management endpoints
│   │   └── health.routes.js            # Health check endpoint
│   │
│   ├── controllers/                    # Route handlers
│   │   ├── building.controller.js
│   │   ├── evacuation.controller.js
│   │   ├── hazard.controller.js
│   │   └── health.controller.js
│   │
│   ├── services/                       # Core business logic layer
│   │   ├── building.service.js
│   │   ├── evacuation.service.js
│   │   ├── hazard.service.js
│   │   └── graph.service.js            # Dynamic graph building & cost calculations
│   │
│   ├── algorithms/                     # Graph pathfinding & risk algorithms
│   │   ├── dijkstra.js                 # Dijkstra's shortest path
│   │   ├── a-star.js                   # A* with 3D Euclidean heuristic
│   │   └── route-risk.js               # Route risk classifier
│   │
│   ├── models/                         # Domain data models
│   │   ├── building.model.js
│   │   ├── floor.model.js
│   │   ├── node.model.js
│   │   ├── edge.model.js
│   │   ├── hazard.model.js
│   │   └── exit.model.js
│   │
│   ├── data/                           # Data storage & seeding
│   │   ├── store.js                    # In-memory store repository
│   │   └── sampleData.js               # Pre-loaded multi-floor demo dataset
│   │
│   ├── middleware/                     # Express middleware
│   │   ├── error.middleware.js         # Centralized error handler
│   │   └── validation.middleware.js    # Schema & parameter validators
│   │
│   └── utils/                          # Helper utilities
│       ├── response.js                 # Response formatters
│       └── logger.js                   # Console logging utility
│
├── tests/                              # Automated Jest test suites
│   ├── evacuation.test.js              # 7 core evacuation scenarios
│   ├── graph.test.js                   # Graph service & penalty tests
│   └── building.test.js                # Building & Hazard API integration tests
│
├── .env                                # Local environment variables (gitignored)
├── .env.example                        # Template for environment variables
├── .gitignore
├── package.json
└── README.md
```

---

## Environment Configuration

Create a `.env` file in the root of `backend/` (or copy `.env.example`):

```env
PORT=5000
CLIENT_URL=http://localhost:3000
NODE_ENV=development
```

---

## Installation & Setup

Ensure you have Node.js (v18+) installed.

```bash
# Navigate to the backend directory
cd backend

# Install dependencies
npm install
```

---

## Running the Server

### Development Mode (with hot-reload via Nodemon)
```bash
npm run dev
```

### Production Mode
```bash
npm start
```

The server will start on `http://localhost:5000`.

---

## Data Models

### Building
```json
{
  "id": "building-1",
  "name": "Demo Building",
  "floors": ["floor-1", "floor-2"]
}
```

### Floor
```json
{
  "id": "floor-1",
  "buildingId": "building-1",
  "name": "Ground Floor",
  "level": 1,
  "nodes": [],
  "edges": []
}
```

### Node
Types: `room`, `corridor`, `junction`, `staircase`, `elevator`, `exit`.
```json
{
  "id": "room-101",
  "floorId": "floor-1",
  "type": "room",
  "name": "Room 101",
  "x": 10,
  "y": 10,
  "z": 0
}
```

### Edge
```json
{
  "id": "edge-101a",
  "from": "room-101",
  "to": "corridor-1a",
  "distance": 10,
  "travelTime": 8,
  "blocked": false,
  "bidirectional": true
}
```

### Exit
```json
{
  "id": "exit-1",
  "nodeId": "exit-node-1a",
  "type": "main_exit",
  "floorId": "floor-1"
}
```

### Hazard
Types: `fire`, `smoke`, `blocked_path`, `structural_damage`, `other`.
Severities: `low`, `medium`, `high`, `critical`.
```json
{
  "id": "hazard-1",
  "buildingId": "building-1",
  "floorId": "floor-1",
  "nodeId": "corridor-1a",
  "type": "fire",
  "severity": "high",
  "active": true
}
```

---

## Graph Engine & Evacuation Algorithms

### Cost Model
Edge weights are calculated dynamically according to physical distance and hazard severity:

$$\text{Total Cost} = \text{Distance} + \text{Hazard Penalty}$$

- **Blocked Edge / `blocked_path` Hazard / `critical` Severity**: $\text{Cost} = \infty$ (Traversable: False)
- **High Severity Hazard**: Penalty = $+500$
- **Medium Severity Hazard**: Penalty = $+150$
- **Low Severity Hazard**: Penalty = $+30$

### Dijkstra Algorithm
Computes the exact shortest weighted path from `startNodeId` to any accessible exit node. Ensures that paths through active hazards are heavily penalized or bypassed.

### A* Algorithm
Uses a 3D Euclidean distance heuristic $h(n)$ from a candidate node to target exits:

$$h(n) = \min_{\text{exit}} \sqrt{(x_n - x_e)^2 + (y_n - y_e)^2 + (z_n - z_e)^2}$$

Combined with $g(n)$ (accumulated hazard-weighted edge cost), A* efficiently finds optimal routes.

### Route Risk Assessment
Analyzes nodes along the selected route against active building hazards and returns a risk score:
- `'low'`: No active hazards along the route.
- `'medium'`: Route passes adjacent to low/medium severity hazards.
- `'high'`: Route passes near high-severity hazards.
- `'critical'`: High exposure or severe hazard proximity.

---

## REST API Documentation

### Health API

#### `GET /api/health`
Check backend operational status.

**Response (200 OK)**:
```json
{
  "success": true,
  "message": "EvacuAI backend is running"
}
```

---

### Buildings API

#### `GET /api/buildings`
Retrieve all registered buildings.

#### `GET /api/buildings/:id`
Retrieve a single building by ID.

#### `POST /api/buildings`
Create a new building.
**Request Body**:
```json
{
  "name": "Innovation Center"
}
```

#### `PUT /api/buildings/:id`
Update building details.

#### `DELETE /api/buildings/:id`
Delete a building.

---

### Floors API

#### `GET /api/buildings/:buildingId/floors`
Retrieve all floors for a specific building.

#### `GET /api/floors/:id`
Retrieve a floor by ID.

#### `POST /api/buildings/:buildingId/floors`
Create a floor under a building.

---

### Hazards API

#### `GET /api/hazards`
List all recorded hazards.

#### `GET /api/hazards/:id`
Get hazard details by ID.

#### `POST /api/hazards`
Create a new hazard.
**Request Body**:
```json
{
  "buildingId": "building-1",
  "floorId": "floor-1",
  "nodeId": "corridor-1a",
  "type": "fire",
  "severity": "high",
  "active": true
}
```

#### `PATCH /api/hazards/:id`
Update an existing hazard (e.g. change severity or deactivate).

#### `DELETE /api/hazards/:id`
Delete a hazard.

---

### Evacuation API

#### `POST /api/evacuation/calculate`
Calculate the safest evacuation route from a starting location.

**Request Body**:
```json
{
  "buildingId": "building-1",
  "startNodeId": "room-101",
  "algorithm": "dijkstra",
  "hazards": [
    {
      "nodeId": "corridor-1a",
      "type": "fire",
      "severity": "high"
    }
  ]
}
```

**Response (200 OK)**:
```json
{
  "success": true,
  "data": {
    "route": [
      {
        "nodeId": "room-101",
        "floorId": "floor-1",
        "type": "room",
        "name": "Room 101",
        "x": 10,
        "y": 10,
        "z": 0
      },
      {
        "nodeId": "corridor-1b",
        "floorId": "floor-1",
        "type": "corridor",
        "name": "Ground Corridor B",
        "x": 30,
        "y": 30,
        "z": 0
      },
      {
        "nodeId": "junction-1",
        "floorId": "floor-1",
        "type": "junction",
        "name": "Ground Central Junction",
        "x": 50,
        "y": 20,
        "z": 0
      },
      {
        "nodeId": "exit-node-1a",
        "floorId": "floor-1",
        "type": "exit",
        "name": "Main Ground Exit A",
        "x": 70,
        "y": 10,
        "z": 0
      }
    ],
    "nodeIds": ["room-101", "corridor-1b", "junction-1", "exit-node-1a"],
    "distance": 60,
    "estimatedTime": 45,
    "risk": "low",
    "exit": "exit-1",
    "exitNodeId": "exit-node-1a",
    "algorithm": "dijkstra"
  }
}
```

#### `POST /api/evacuation/recalculate`
Recalculate route using active persistent hazards stored in the database.

---

## Standardized API Response Format

### Success Response
```json
{
  "success": true,
  "data": {}
}
```

### Error Response
```json
{
  "success": false,
  "error": {
    "code": "ROUTE_NOT_FOUND",
    "message": "No safe evacuation route is available"
  }
}
```

---

## Error Handling

HTTP status codes used:
- `200 OK`: Request succeeded.
- `201 Created`: Resource created.
- `400 Bad Request`: Validation failure or missing payload parameters.
- `404 Not Found`: Resource, start node, or route not found (`ROUTE_NOT_FOUND`).
- `500 Internal Server Error`: Server processing error.

---

## Testing & Verification

You can verify that all API endpoints are working properly using 3 convenient methods:

### Method 1: Automated Live API Verification Runner (Recommended)
Run the automated API test script that spins up a test instance and executes live HTTP requests across every endpoint:

```bash
npm run test:api
```

**Output**:
```text
==================================================
🚀 Starting EvacuAI API Verification Test Runner
==================================================

 ✅ PASS: [GET] /api/health - Health Check
 ✅ PASS: [GET] /api/buildings - Get All Buildings
 ✅ PASS: [GET] /api/buildings/building-1 - Get Building by ID
 ✅ PASS: [POST] /api/buildings - Create Building
 ✅ PASS: [GET] /api/buildings/building-1/floors - Get Building Floors
 ✅ PASS: [GET] /api/floors/floor-1 - Get Floor by ID
 ✅ PASS: [GET] /api/hazards - Get All Hazards
 ✅ PASS: [POST] /api/hazards - Create Hazard
 ✅ PASS: [GET] /api/hazards/:id - Get Hazard by ID
 ✅ PASS: [PATCH] /api/hazards/:id - Update Hazard
 ✅ PASS: [DELETE] /api/hazards/:id - Delete Hazard
 ✅ PASS: [POST] /api/evacuation/calculate - Calculate Route (Dijkstra)
 ✅ PASS: [POST] /api/evacuation/calculate - Calculate Route (A*)
 ✅ PASS: [POST] /api/evacuation/calculate - Calculate Route under Active Hazard
 ✅ PASS: [POST] /api/evacuation/calculate - Calculate Route (No Exit Available Error)

==================================================
📊 Test Summary: 15 Passed, 0 Failed
==================================================
```

---

### Method 2: Jest Test Suite
Run the unit and integration test suite:

```bash
npm test
```

Covered scenarios (15 tests total across 3 suites):
1. **Basic route**: Valid path generated from starting room to exit.
2. **Shortest path**: Evaluates lowest cost path between choices.
3. **Blocked path**: Avoids blocked corridor and selects alternative route.
4. **Hazard avoidance**: Bypasses high-severity fire corridor.
5. **No route**: Returns `ROUTE_NOT_FOUND` when all exits are blocked.
6. **Multiple floors**: Routes users across floors via stairwells.
7. **Multiple exits**: Dynamically selects best accessible exit.

---

### Method 3: PowerShell / Terminal Testing Commands

> **Note for Windows PowerShell Users**: In Windows PowerShell, `curl` is an alias for `Invoke-WebRequest`. Use `curl.exe` (with `.exe`) or `Invoke-RestMethod`.

First, start the server in Terminal 1:
```bash
cd backend
npm run dev
```

Then in Terminal 2 (PowerShell):

#### 1. Health Check
```powershell
curl.exe http://localhost:5000/api/health
```
*Or using PowerShell `Invoke-RestMethod`:*
```powershell
Invoke-RestMethod -Uri http://localhost:5000/api/health
```

#### 2. Get All Buildings
```powershell
curl.exe http://localhost:5000/api/buildings
```

#### 3. Calculate Evacuation Route (Dijkstra)
```powershell
curl.exe -X POST http://localhost:5000/api/evacuation/calculate `
  -H "Content-Type: application/json" `
  -d '{"buildingId":"building-1","startNodeId":"room-101","algorithm":"dijkstra"}'
```
*Or using PowerShell `Invoke-RestMethod`:*
```powershell
Invoke-RestMethod -Uri http://localhost:5000/api/evacuation/calculate -Method POST -ContentType "application/json" -Body '{"buildingId":"building-1","startNodeId":"room-101","algorithm":"dijkstra"}'
```

#### 4. Calculate Evacuation Route under Fire Hazard
```powershell
curl.exe -X POST http://localhost:5000/api/evacuation/calculate `
  -H "Content-Type: application/json" `
  -d '{"buildingId":"building-1","startNodeId":"room-101","algorithm":"dijkstra","hazards":[{"nodeId":"corridor-1a","type":"fire","severity":"high"}]}'
```

#### 5. Add a Dynamic Hazard
```powershell
curl.exe -X POST http://localhost:5000/api/hazards `
  -H "Content-Type: application/json" `
  -d '{"buildingId":"building-1","floorId":"floor-1","nodeId":"corridor-1a","type":"blocked_path","severity":"critical","active":true}'
```

---

## 3D Frontend Integration Guide

When connecting a 3D floor planner or digital twin frontend:

1. **Building Graph**: Fetch building structure via `GET /api/buildings/:id` and `GET /api/buildings/:id/floors`.
2. **Calculate Route**: Send `POST /api/evacuation/calculate` with `{ buildingId, startNodeId, algorithm }`.
3. **3D Path Rendering**: Use the returned `route` array (`x`, `y`, `z`, `floorId`) to draw waypoints or highlight 3D floor corridors.
4. **Real-time Hazards**: Listen for camera/sensor fire events, register hazards via `POST /api/hazards`, and re-fetch routes via `POST /api/evacuation/recalculate`.
