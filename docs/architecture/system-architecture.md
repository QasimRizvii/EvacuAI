# EvacuAI System Architecture

## 1. Overview

EvacuAI is a smart-building digital-twin platform that turns a verified 2D floor plan into a persistent 3D building model and uses that model for navigation and emergency evacuation assistance.

The architecture separates machine-learning inference, deterministic building generation, business workflows, and presentation. This keeps safety-critical route selection explainable and allows each part of the platform to evolve independently.

```text
                         BUILDING OWNER / OPERATOR / VISITOR
                                         |
                                         v
                         React + Vite Web Application
                                         |
                              HTTPS REST / realtime updates
                                         |
                                         v
                              Node.js + Express Backend
                   _____________|___________|______________
                  |             |           |              |
                  v             v           v              v
             MongoDB       Object Storage  Python AI    Model Generator
              metadata     plans + GLB     FastAPI       procedural GLB
                                            |
                                  CCTV frames / floor plans
```

The backend is the system of record and orchestration boundary. Frontend clients do not directly access internal AI inference or model-generation services.

---

## 2. Architectural Principles

1. **Verified data is authoritative.** AI floor-plan output is a draft; owner-approved floor-plan data drives the 3D model and navigation graph.
2. **Use AI for perception, deterministic software for decisions.** Models detect floor-plan features, fire/smoke, and occupancy. Procedural 3D generation, route calculation, and incident processing remain deterministic.
3. **Generate once, reuse many times.** A GLB model is persisted and served to visitors; it is regenerated only after an approved source change or explicit request.
4. **Keep safety state explainable.** A route must be traceable to a graph version, hazard state, and the availability of its selected exit.
5. **Design for incomplete data.** The system must show unavailable or uncertain states rather than inventing building connections, hazards, or safe routes.
6. **Protect service boundaries.** Authentication, authorization, validation, and audit logging are enforced by the backend at every state-changing boundary.

---

## 3. Logical Components

| Component | Technology / location | Responsibility |
| --- | --- | --- |
| Web application | `frontend/` | Owner, operator, and visitor interfaces; 3D viewing; route and alert presentation. |
| API and orchestration | `backend/` | Authentication, authorization, domain workflows, persistence, service coordination, and API responses. |
| AI service | `ai-service/` | Floor-plan inference, fire/smoke detection, and occupancy inference through a Python/FastAPI interface. |
| Model generator | `model-generator/` | Converts verified FloorPlan JSON into deterministic 3D geometry and exports GLB. |
| Evacuation engine | `backend/src/algorithms/` and services | Builds navigation graphs and calculates dynamic safe evacuation routes. |
| MongoDB | Database | Stores domain records, graph data, alerts, model metadata, and audit history. |
| Object storage | `storage/` in development or a managed provider | Stores uploaded floor plans and generated GLB assets. |
| Shared contracts | `shared/` | Canonical constants, JSON schemas, and cross-service data types. |

---

## 4. Frontend Architecture

The React/Vite frontend serves distinct workflows for three roles.

| Role | Primary workflow |
| --- | --- |
| Building owner | Create a building, manage floors, upload a floor plan, verify AI results, configure rooms/exits/cameras, and request model generation. |
| Administrator/operator | Monitor alerts and CCTV information, submit manual incident reports, manage emergency state, and review evacuation information. |
| Visitor | Search a published building, load the existing GLB model, choose a location, and receive emergency route guidance. |

The frontend contains feature-oriented components for building management, floor-plan verification, CCTV, occupancy, emergency views, and 3D rendering. React Three Fiber and Three.js render the persisted GLB model and overlays such as current location, active fires, exits, and route segments.

Client state should be scoped by concern:

* Authentication and role state
* Selected building and floor
* Floor-plan editing state before verification
* Active emergency state and current route
* Viewer-only state such as selected room or camera angle

The frontend must treat the backend as authoritative for building metadata, active alerts, route results, and model URLs.

---

## 5. Backend Architecture

The Node.js/Express backend exposes the public application API and coordinates domain services.

```text
HTTP request
    |
    v
Route -> authentication / role middleware -> controller
    |
    v
Domain service -> validation -> persistence / internal service call
    |
    v
Standard response + audit record where required
```

Key backend areas include:

* `controllers/` — translates HTTP requests into domain operations.
* `services/` — implements building, floor-plan, AI, model, fire, occupancy, navigation, evacuation, notification, and storage workflows.
* `models/` — MongoDB entities and relationships.
* `algorithms/` — A*, Dijkstra, graph construction, hazard avoidance, and route scoring.
* `middleware/` — JWT authentication, owner authorization, upload handling, and error mapping.
* `routes/` — stable REST resource boundaries.

Internal service calls should use authenticated, time-limited HTTP requests with request IDs. The backend validates all AI and model-generator responses before storing or exposing them.

---

## 6. AI Service Architecture

The Python/FastAPI service provides bounded inference APIs. It does not own building state, user identity, evacuation policy, or persistence of final building data.

```text
                    Python AI Service
                          |
        +-----------------+-----------------+
        |                 |                 |
        v                 v                 v
  Floor-plan AI     Fire / smoke AI     Occupancy AI
        |                 |                 |
        +-----------------+-----------------+
                          |
                          v
                   Structured response
                          |
                          v
                    Node.js backend
```

### Floor-plan analysis

Floor-plan analysis combines preprocessing, computer vision, OCR, and geometry processing. It returns candidate rooms, walls, doors, windows, stairs, elevators, exits, labels, dimensions, and confidence data. Results remain editable until owner verification.

### Fire and smoke detection

The service analyzes CCTV frames or supplied media and returns detections with confidence and bounding boxes. The backend maps a camera ID to a configured building location before it can create a `FireAlert`.

### Occupancy detection

The service uses person detection, tracking, and counting to produce occupancy estimates. These estimates can inform route scoring, but stale or uncertain estimates must not block calculation of an otherwise valid route.

---

## 7. 3D Model Generation Architecture

The model generator accepts verified FloorPlan JSON, transforms plan coordinates into a shared 3D coordinate system, builds deterministic geometry, and exports a GLB artifact.

```text
Verified FloorPlan JSON
          |
          v
Coordinate transformation
          |
          v
Floors + walls + rooms + doors + windows + stairs + exits
          |
          v
GLB export
          |
          v
Object storage + BuildingModel metadata
```

The generator is deliberately separate from AI inference. It must never generate a building from unverified detections. Its output includes the model location and enough coordinate metadata for the navigation graph and 3D overlays to align with the GLB scene.

---

## 8. Data Architecture

MongoDB holds structured domain data; object storage holds large binary assets.

```text
User
  |
Building
  +-- Floor
  |     +-- Rooms / Doors / Windows / Exits
  |     +-- Floor-plan source and verified representation
  |
  +-- Camera
  +-- BuildingModel -> GLB object URL
  +-- NavigationNode / NavigationEdge
  +-- FireAlert
  +-- EvacuationEvent
  +-- AuditLog
```

### Data ownership

| Data | Authoritative store |
| --- | --- |
| Accounts, roles, buildings, floors, verified features, cameras, and alerts | MongoDB through the backend |
| Original floor-plan uploads and generated GLB files | Object storage |
| AI inference results before owner confirmation | Backend-managed analysis record / working state |
| Navigation graph and its version | MongoDB through the backend |
| Shared schema definitions | `shared/schemas/` |

The database stores object URLs and metadata, not GLB or image binaries. Models and uploaded files must be access-controlled and should use signed or authenticated URLs in production.

---

## 9. Core Data Flows

### 9.1 Building creation and publication

```text
Owner -> Frontend -> Backend -> MongoDB
Owner uploads floor plan -> Backend -> Object storage
Backend -> AI service -> candidate FloorPlan JSON
Owner verification -> Backend -> verified building data
Backend -> Model generator -> GLB -> Object storage
Backend -> MongoDB BuildingModel record
Published building -> searchable by visitors
```

The backend creates a new layout/model version when verified source geometry changes. A previously published model remains available until a replacement is successfully generated and validated.

### 9.2 Visitor model viewing

```text
Visitor search -> Backend building query -> MongoDB
Visitor opens building -> Backend model metadata -> Object storage URL
Frontend -> load persisted GLB -> render interactive viewer
```

Visitors load the existing model; viewing a building never invokes floor-plan analysis or model generation.

### 9.3 Emergency detection and routing

```text
Manual report or CCTV detection
          |
          v
Backend creates / updates FireAlert
          |
          v
Hazard overlay updates navigation graph state
          |
          v
Evacuation engine calculates safe route
          |
          v
Route + hazard version sent to client
          |
          v
3D route overlay + written / voice guidance
```

Manual fire reports and camera detections are normalized to the same location-based alert model. Multiple active alerts are applied together before a route is selected.

---

## 10. API and Integration Boundaries

The frontend communicates only with the backend's `/api` endpoints. The backend communicates with internal services using service-specific APIs.

| Consumer | Provider | Example responsibility |
| --- | --- | --- |
| Frontend | Backend | Authentication, building management, model metadata, alerts, evacuation routes. |
| Backend | AI service | Analyze a floor plan; detect fire/smoke; estimate occupancy. |
| Backend | Model generator | Generate a GLB from verified FloorPlan JSON. |
| Backend | Object storage | Store and retrieve uploads and generated models. |
| Backend | MongoDB | Persist domain and audit records. |

Suggested internal AI endpoints are:

```http
POST /ai/floorplan/analyze
POST /ai/fire/detect
POST /ai/smoke/detect
POST /ai/occupancy/detect
```

The backend API includes resource groups for authentication, buildings, floors, floor plans, models, fire alerts, evacuation, occupancy, and CCTV configuration. Requests and responses should conform to the schemas in `shared/` wherever a contract is shared across services.

---

## 11. Emergency-State Updates

Emergency data changes faster than general building data. The system should use realtime delivery—WebSocket or Server-Sent Events—for active alerts, changed route state, and emergency-mode notifications.

Each update includes:

* Building ID and affected floor/location
* Alert and emergency-state version
* Changed hazard or exit status
* Route identifier and route hazard version, where relevant
* Timestamp and source

Clients must discard stale updates. A displayed route is current only when its route hazard version matches the latest emergency state known by the client.

---

## 12. Security and Authorization

* Use authenticated sessions or JWTs for all owner and operator actions.
* Enforce ownership before a user can alter a building, floor plan, model, exit, camera, or emergency configuration.
* Limit manual incident reporting and incident resolution to authorized roles.
* Validate file types, sizes, and upload ownership before storing floor plans or media.
* Keep AI/model-generator services private to the backend network where deployed.
* Store secrets in environment configuration, never source control.
* Record sensitive operations—verification, publication, model regeneration, fire reports, state changes, and route-related overrides—in `AuditLog`.

Read-only visitor access should be limited to published building metadata and assets permitted by the owner or platform policy.

---

## 13. Reliability and Failure Handling

| Failure | Expected behavior |
| --- | --- |
| AI service unavailable | Preserve the upload; mark analysis pending/failed and allow retry. Do not create verified data automatically. |
| Model generation fails | Keep the prior published model; expose generation failure to the owner. |
| Object storage unavailable | Do not persist incomplete model metadata; retry safely or report failure. |
| Fire inference unavailable | Manual reporting remains available; clearly show the monitoring limitation. |
| Navigation graph missing/invalid | Do not return a fabricated route; return navigation unavailable. |
| No safe route | Return an explicit `no_safe_route` state and show approved emergency fallback guidance. |
| Occupancy data stale | Ignore occupancy penalties and calculate with the current graph and hazard overlay. |

Long-running analysis and model-generation operations should be asynchronous jobs in a production deployment. Their status should be persisted so the frontend can resume after refresh and safely retry failed work.

---

## 14. Deployment Topology

For local development, the services may run through the repository's Compose configuration. A production deployment should isolate the public web/API edge from private inference and generation workers.

```text
Internet
   |
CDN / reverse proxy
   +-- Frontend static application
   +-- Backend API and realtime gateway
            |
            +-- MongoDB
            +-- Object storage
            +-- Private AI service
            +-- Private model-generation worker
```

Model weights, training datasets, and temporary processing files are deployment concerns and should not be exposed through the public application or committed to the main source repository.

---

## 15. Observability and Testing

Every service should emit structured logs with a correlation/request ID. Important signals include:

* API failures and latency
* Upload, AI analysis, and model-generation status
* Active alerts and their source/confidence
* Navigation graph validation failures
* Route calculation outcomes and recalculation events
* Storage failures and unavailable dependencies

Testing spans the boundaries:

* Frontend component and workflow tests
* Backend route, authorization, and service tests
* Shared-schema validation tests
* AI inference contract and model evaluation tests
* Model-generation geometry/export tests
* End-to-end flows from upload through verified model viewing
* Evacuation scenarios involving multiple exits, hazards, and no-safe-route conditions

---

## 16. Safety Boundary

EvacuAI is an evacuation-assistance and visualization system. It must not be presented as a substitute for certified fire-alarm systems, building regulations, emergency services, professional evacuation planning, fire-safety engineers, or emergency personnel.

Emergency views must instruct people to follow official alarms, signage, trained staff, and emergency-service directions. The system must make uncertainty, unavailable integrations, and no-safe-route outcomes visible rather than presenting unsupported safety claims.
