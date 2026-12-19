# EvacuAI Repository Structure

This document summarizes the active, verified repository layout after cleanup and AI/ML separation. Top-level service roots (`frontend/`, `backend/`, `ai-service/`) were intentionally preserved so existing Vercel settings, documentation links, Python virtual environments (`.venv-gpu/`), datasets, and model weights remain intact without destructive re-rooting.

```text
EvacuAI/
├── frontend/                     # Active React 18 + TypeScript + Vite + Tailwind + Three.js (R3F) app
│   ├── public/assets/            # Bespoke homepage & card imagery (hero, 3D overview, corridor, steps)
│   ├── src/
│   │   ├── components/
│   │   │   ├── layout/           # EvacuLogo, Navbar, Footer
│   │   │   ├── three/            # BuildingScene3D, GeneratedBuilding3D, FloorPlan2D, rails/minimap
│   │   │   └── ui/               # WatchDemoModal
│   │   ├── context/              # ThemeContext, EvacuContext (SSE + simulation + routing state)
│   │   ├── data/                 # 6-level college digital twin definition & hazard scenarios
│   │   ├── pages/                # HomePage, Demo3DPage, LiveNavigationPage, RoutesPage,
│   │   │                         # DashboardPage, BuildingsPage, OwnerPortalPage
│   │   ├── services/             # routingEngine (A*/Dijkstra), apiClient, platformClient
│   │   └── types/                # evacuation.ts, platform.ts
│   ├── tests/                    # routing.test.ts (6/6 passing)
│   ├── vercel.json               # Vercel SPA rewrite configuration (root dir: frontend)
│   └── package.json
│
├── backend/                      # Active Node.js + Express gateway API (port 5000)
│   ├── src/
│   │   ├── algorithms/           # Dijkstra, A*, route-risk
│   │   ├── controllers/          # building, evacuation, floorplan, hazard, health
│   │   ├── data/                 # sampleData, in-memory store
│   │   ├── middleware/           # validation, error handling
│   │   ├── models/               # building, floor, node, edge, exit, hazard
│   │   ├── routes/               # health, building, hazard, evacuation, floorplan,
│   │   │                         # owner (auth/upload/verify/audit), public (search), realtime (SSE)
│   │   ├── services/             # evacuation, graph, ai, auth, audit, ownerBuilding, realtime
│   │   └── utils/                # logger, response helpers
│   └── tests/                    # Jest/Supertest suites (owner-platform, building, evacuation, graph, ai-integration)
│
├── ai-service/                   # Python FastAPI service & ML pipelines (port 8000)
│   ├── api/                      # FastAPI entrypoint, routes, schemas
│   ├── evacuation/               # Graph builder, hazard scoring, A*/Dijkstra engine
│   ├── floorplan_to_json/        # Detection -> BuildingData parser & geometry mappers
│   ├── floorplan/
│   │   ├── preprocessing/        # OpenCV preprocessing & Hough/contour extraction (preprocess.py)
│   │   ├── inference/            # Inference adapters (detect.py; remaining files are planned stubs)
│   │   ├── ocr/                  # Room label OCR (room_labels.py)
│   │   └── training/             # CubiCasa5K dataset generator, validator, trainer, evaluate.py
│   ├── fire/                     # Planned CCTV fire/smoke detection module (stubs)
│   ├── occupancy/                # Planned occupancy counting module (stubs)
│   ├── experiments/
│   │   └── legacy_scripts/       # Relocated historical YOLO tiling & training scripts
│   ├── tests/                    # pytest suites for evacuation & floorplan_to_json
│   └── weights/                  # Gitignored model weights (.pt)
│
├── model-generator/              # Planned standalone GLB generator package (stubs documented)
├── shared/                       # Planned cross-service schemas/constants/types (stubs)
├── storage/                      # Runtime storage dirs (.gitkeep tracked; uploads gitignored)
├── scripts/                      # Planned utility scripts (stubs)
├── docs/                         # Architecture, API, and deployment guides
├── docker-compose.yml            # Multi-service local compose reference
└── package.json                  # Workspace convenience scripts
```

## Module Status Legend
- **Active & Tested**: `frontend/`, `backend/`, `ai-service/evacuation/`, `ai-service/floorplan_to_json/`, `ai-service/api/`, `ai-service/floorplan/preprocessing/preprocess.py`.
- **Historical Experiments**: `ai-service/experiments/legacy_scripts/`.
- **Planned / Scaffold Stubs (0-byte placeholders)**: `ai-service/fire/`, `ai-service/occupancy/`, `model-generator/src/`, `shared/`, `scripts/`. Kept cleanly documented without claiming unimplemented functionality.
