# EvacuAI Deployment Guide

## 1. Purpose and Current Status

This document describes the intended deployment topology and the operational requirements for EvacuAI.

The repository is currently in its architecture/MVP planning stage. At the time this document was written, the root `docker-compose.yml`, package manifests, environment-example files, Python requirements file, and Dockerfiles are empty or absent. Therefore, the commands and production topology below are the deployment contract to implement; they are not evidence that the application can already be deployed end-to-end.

Do not mark a deployment as complete until services start successfully, required workflows are tested, and the verification checklist in this document passes.

---

## 2. Deployment Scope

EvacuAI consists of these deployable concerns:

| Service / dependency | Purpose | Publicly accessible? |
| --- | --- | --- |
| Frontend | React/Vite web application for owners, operators, and visitors | Yes |
| Backend API | Node.js/Express API, orchestration, authentication, and evacuation logic | Yes, through a reverse proxy |
| AI service | Python/FastAPI floor-plan, fire/smoke, and occupancy inference | No; backend-only |
| Model generator | Procedural 3D/GLB generation worker | No; backend-only |
| MongoDB | Application metadata, alerts, graph data, and audit records | No |
| Object storage | Floor-plan uploads and generated GLB files | Private; delivered through controlled URLs |
| Reverse proxy / TLS | Routes public traffic and terminates HTTPS | Yes |

```text
Internet
   |
   v
Reverse proxy / TLS
   +-------------------------+
   |                         |
   v                         v
Frontend                 Backend API
                              |
          +-------------------+-------------------+
          |                   |                   |
          v                   v                   v
       MongoDB         Object storage       Private workers
                                                  +-- AI service
                                                  +-- Model generator
```

---

## 3. Deployment Principles

* The frontend must call the backend API, never MongoDB or private worker services directly.
* AI inference and model-generation services must not be exposed to the public internet.
* MongoDB and object storage must persist independently of application-container lifecycle.
* Generated GLB models are persisted and reused; a viewer request must not trigger model generation.
* All external traffic uses HTTPS in production.
* Production secrets are injected through the deployment environment or a secret manager, never committed to Git.
* Model weights, datasets, CCTV credentials, uploads, and generated assets must be excluded from source control.

---

## 4. Required Configuration

Create separate environment files or secret-manager entries for the backend, frontend, and AI service. Keep actual values out of `.env.example` files.

### Backend

| Variable | Purpose |
| --- | --- |
| `NODE_ENV` | `development`, `test`, or `production` runtime mode. |
| `PORT` | HTTP port for the Express service. |
| `MONGODB_URI` | MongoDB connection string. |
| `JWT_SECRET` | Strong, unique secret for signed authentication tokens. |
| `JWT_EXPIRES_IN` | Authentication-token lifetime. |
| `FRONTEND_ORIGIN` | Allowed browser origin for CORS. |
| `AI_SERVICE_URL` | Private base URL of the FastAPI service. |
| `MODEL_GENERATOR_URL` | Private endpoint or worker configuration for GLB generation. |
| `STORAGE_PROVIDER` | Storage implementation selection. |
| `STORAGE_BUCKET` | Bucket/container for persistent uploads and GLB assets. |
| `STORAGE_*` | Provider credentials and endpoint configuration. |
| `LOG_LEVEL` | Structured log verbosity. |

### Frontend

| Variable | Purpose |
| --- | --- |
| `VITE_API_BASE_URL` | Public HTTPS base URL for the backend API. |
| `VITE_REALTIME_URL` | Public WebSocket/SSE endpoint, if configured separately. |

Only non-sensitive values may be placed in Vite variables because they are embedded into the built client application.

### AI service

| Variable | Purpose |
| --- | --- |
| `AI_PORT` | FastAPI listening port. |
| `MODEL_DIR` | Mounted read-only path to validated model weights. |
| `TEMP_DIR` | Writable path for short-lived inference files. |
| `LOG_LEVEL` | Inference-service log verbosity. |
| `BACKEND_SHARED_SECRET` | Optional internal service authentication secret. |
| `FIRE_CONFIDENCE_THRESHOLD` | Configurable detection policy threshold. |
| `SMOKE_CONFIDENCE_THRESHOLD` | Configurable detection policy threshold. |

Do not treat empty `.pt` files as deployed models. Model weights must be real, versioned artifacts and must pass validation before production use.

---

## 5. Persistent Storage

### MongoDB

MongoDB stores application records, including users, buildings, floors, verified features, cameras, fire alerts, navigation nodes/edges, evacuation events, model metadata, and audit logs.

Production requirements:

* Use a managed MongoDB service or a replica set with backups.
* Require authentication and TLS.
* Restrict network access to the backend and approved administrative networks.
* Schedule backups and regularly test restoration.
* Use database migrations or explicit versioning when schemas change.

### Object storage

Object storage stores original floor-plan uploads and generated GLB assets. MongoDB stores only the object reference and metadata.

Recommended object layout:

```text
floorplans/{buildingId}/{floorId}/{version}/source.{png|jpg|pdf}
models/{buildingId}/{modelVersion}/building.glb
```

Production requirements:

* Use private buckets/containers.
* Grant write access only to the backend and model-generation process.
* Serve browser downloads through short-lived signed URLs or an authenticated proxy.
* Enable lifecycle policies for temporary analysis files only; do not expire published models unintentionally.
* Back up or version owner-uploaded source plans and published GLB artifacts.

---

## 6. Containerization Contract

Before Compose or production deployment can be used, add and test the following artifacts:

```text
frontend/Dockerfile
backend/Dockerfile
ai-service/Dockerfile
model-generator/Dockerfile
docker-compose.yml
backend/package.json
frontend/package.json
model-generator/package.json
ai-service/requirements.txt
backend/.env.example
frontend/.env.example
ai-service/.env.example
```

Each service image should:

* Use a pinned, supported base image.
* Run as a non-root user where possible.
* Install only production dependencies in the final image.
* Expose only the service port it needs.
* Include a health check.
* Receive configuration at runtime rather than baking secrets into the image.

The model-generator may run as a request-driven private service or an asynchronous worker. For production-scale generation, use a durable job queue and a worker process rather than keeping an API request open until large GLB generation completes.

---

## 7. Local Development Deployment

### Prerequisites

* Node.js LTS and npm (or the repository's selected package manager)
* Python 3.11+ and `pip`/virtual environments for the AI service
* Docker Desktop and Docker Compose for containerized local dependencies
* A MongoDB instance, local or containerized
* Valid model weights only for the AI capabilities being tested

### Expected local service ports

These are suggested defaults; use the configured values if the project later defines different ports.

| Service | Suggested host port | Exposure |
| --- | --- | --- |
| Frontend dev server | `5173` | Local browser |
| Backend API | `5000` | Local browser/frontend |
| AI service | `8000` | Backend only; optionally localhost for debugging |
| MongoDB | `27017` | Local development only |

### Setup sequence

1. Copy each service's `.env.example` file to a local untracked `.env` file and supply development values.
2. Start MongoDB and object-storage emulation or configure development equivalents.
3. Install dependencies from the completed package manifests and Python requirements file.
4. Start the AI service and confirm its health endpoint responds.
5. Start the backend and confirm it can connect to MongoDB, object storage, and the AI service.
6. Start the frontend with its API base URL pointing to the backend.
7. Test the workflow in Section 11 before treating the environment as usable.

Once the required manifests and Compose definition exist, the expected orchestration command is:

```bash
docker compose up --build
```

Do not run this command until `docker-compose.yml` and the referenced Dockerfiles have been implemented and reviewed.

---

## 8. Production Deployment Procedure

### 1. Provision infrastructure

Provision a domain, TLS certificates, a private network, persistent MongoDB, object storage, a container runtime or managed application platform, and centralized logging/monitoring.

### 2. Create production secrets

Create strong unique JWT and internal-service secrets. Configure MongoDB and storage credentials with least privilege. Store all values in the platform's secret manager.

### 3. Build immutable artifacts

Build and scan versioned images for the frontend, backend, AI service, and model generator. Pin images by immutable digest in production deployment configuration.

### 4. Deploy dependencies first

Confirm MongoDB availability, backup configuration, storage access, and private DNS/network routing before deploying application services.

### 5. Deploy private workers

Deploy the AI service and model generator on the private network. Mount model weights read-only and configure resource limits appropriate to CPU/GPU inference. Verify health checks from the backend network.

### 6. Deploy backend API

Inject production configuration, run any approved database migrations, enable health checks, and verify connections to MongoDB, storage, and private workers. Configure CORS for the exact frontend origin.

### 7. Deploy frontend and TLS edge

Build the frontend using the production API/realtime URL. Configure the reverse proxy to serve the static application, proxy API and realtime traffic, enforce HTTPS, and set security headers.

### 8. Publish only after verification

Complete the checks in Section 11, record deployed image versions and configuration revision, and keep a known-good previous release available for rollback.

---

## 9. Networking and Security

| Connection | Requirement |
| --- | --- |
| Browser -> frontend/backend | HTTPS only in production. |
| Frontend -> backend | Public API origin allowed by explicit CORS policy. |
| Backend -> MongoDB | Private network, TLS, authenticated credentials. |
| Backend -> AI/model generator | Private network and service authentication. |
| Backend -> object storage | Least-privilege credentials, encrypted transport. |
| AI service -> model files | Read-only local volume or protected artifact store. |

Configure request-size limits for floor-plan uploads and media. Validate upload format before storage and scanning. Do not log JWTs, storage credentials, CCTV stream URLs, uploaded sensitive plans, or unredacted emergency data.

Rate-limit public authentication and search endpoints. Apply authorization checks to every owner/operator route, particularly floor-plan verification, model generation, camera configuration, fire reporting, and incident resolution.

---

## 10. Monitoring, Backups, and Operations

Monitor at minimum:

* Service health, restarts, CPU/memory/GPU use, and disk capacity
* API error rate, latency, and authentication failures
* MongoDB health, replica/backup status, and storage growth
* Object-storage availability and failed uploads/downloads
* AI inference latency, model-load failures, and detection pipeline failures
* Model-generation job status and failed exports
* Active fire alerts, emergency-state changes, and route calculation failures

Use correlated structured logs with a request ID across frontend-facing backend requests and internal service calls. Protect logs because they can contain building and incident metadata.

Back up MongoDB and the object-storage prefixes containing owner floor plans and published models. Test restoration periodically into a separate environment.

### Rollback

Rollback application images/configuration to the prior known-good release. Do not roll back database data blindly; use an approved, tested migration strategy. Preserve incident and audit data. If a newly generated model is invalid, keep the previous published model active and mark the new generation as failed.

---

## 11. Deployment Verification Checklist

### Platform checks

* [ ] TLS certificate is valid and HTTP redirects to HTTPS.
* [ ] Frontend loads from the production domain.
* [ ] Backend health check responds without exposing secrets.
* [ ] Backend connects to MongoDB and object storage.
* [ ] AI and model-generation services are reachable only on the private network.
* [ ] MongoDB and object storage backups are configured.
* [ ] Logs, metrics, and alerts are visible to operators.

### Functional smoke tests

* [ ] An owner can authenticate and create a building.
* [ ] A valid floor plan can be uploaded and is stored persistently.
* [ ] Floor-plan analysis returns a structured draft; it is not auto-published.
* [ ] An owner can verify building data.
* [ ] A GLB model can be generated, persisted, and loaded by a visitor without regeneration.
* [ ] A manual fire report creates an active alert at the selected building location.
* [ ] The evacuation engine avoids the affected location and returns a current route when one exists.
* [ ] The client displays an explicit no-safe-route state when no valid route exists.
* [ ] Only authorized roles can alter buildings, models, cameras, or fire-alert state.

### AI readiness checks

* [ ] Deployed model files are actual validated weights, not placeholders.
* [ ] Confidence thresholds have been evaluated against representative data.
* [ ] Camera-to-building-location mapping is configured before CCTV alerts can affect routing.
* [ ] Manual reporting works if CCTV/AI inference is unavailable.

---

## 12. Safety Notice

EvacuAI is an evacuation-assistance and visualization platform. Deployment does not certify it as a replacement for fire alarms, emergency services, building codes, professional evacuation planning, fire-safety engineers, or emergency personnel.

Production UI and operating procedures must tell occupants to follow official alarms, signage, trained staff, and emergency-service directions. If model, graph, alert, or route data is unavailable or uncertain, the system must display that state clearly and must not claim that a route is safe.
