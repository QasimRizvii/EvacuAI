# EvacuAI — Canonical Repository Structure

**Canonical Git repository root:** `EvacuAI/` *(open this folder directly in VS Code / your IDE — any outer wrapper directory is not part of the Git repository).*

Every tracked directory in this repository contains **active, non-empty, working code, tests, documentation, or runtime `.gitkeep` anchors**. All 160+ empty legacy scaffold files (`frontend/src/**/*.jsx` stubs, empty `scripts/`, `shared/`, `model-generator/`, `ai-service/fire/`, `ai-service/occupancy/`, `ai-service/utils/`, and empty `ai-service/` stubs) and the redundant `backend/.gitignore` have been removed.

```text
EvacuAI/                          # Canonical Git repository root (ONE .gitignore, ONE .gitattributes)
├── .env.example                  # Consolidated environment variable reference
├── .gitattributes                # Consistent LF line endings & binary rules
├── .gitignore                    # Single canonical ignore file for all services
├── docker-compose.yml            # Multi-service local development reference
├── package.json                  # Workspace convenience scripts
├── PROJECT_SPECIFICATION.md
├── README.md
│
├── frontend/                     # Active React 18 + TypeScript + Vite + Tailwind + Three.js (R3F) app
│   ├── .env.example              # Optional VITE_API_BASE_URL placeholder
│   ├── vercel.json               # Vercel SPA rewrite configuration (root dir: frontend)
│   ├── package.json              # Independent deployable manifest & lockfile
│   ├── public/assets/            # Bespoke homepage & card renders (hero, 3D overview, corridor, steps)
│   ├── src/
│   │   ├── components/
│   │   │   ├── layout/           # EvacuLogo, Navbar, Footer
│   │   │   ├── three/            # BuildingScene3D, GeneratedBuilding3D, FloorPlan2D, rails/minimap
│   │   │   └── ui/               # WatchDemoModal
│   │   ├── context/              # ThemeContext, EvacuContext (SSE + simulation + routing state)
│   │   ├── data/                 # 6-level college digital twin & hazard scenarios
│   │   ├── pages/                # HomePage, Demo3DPage, LiveNavigationPage, RoutesPage,
│   │   │                         # DashboardPage, BuildingsPage, OwnerPortalPage
│   │   ├── services/             # routingEngine (A*/Dijkstra), apiClient, platformClient
│   │   └── types/                # evacuation.ts, platform.ts
│   └── tests/                    # routing.test.ts (6/6 passing)
│
├── backend/                      # Active Node.js + Express API gateway (port 5000)
│   ├── .env.example              # Backend environment template
│   ├── package.json              # Independent deployable manifest & lockfile
│   ├── scripts/                  # test-all-apis.js, test-ai-integration.js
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
│   └── tests/                    # Jest/Supertest suites
│
├── ai-service/                   # Active Python FastAPI service & ML pipeline (port 8000)
│   ├── requirements.txt
│   ├── api/                      # FastAPI main.py, evacuation & floorplan routes/schemas
│   ├── evacuation/               # Graph builder, hazard scoring, A*/Dijkstra engine
│   ├── floorplan_to_json/        # Detection -> BuildingData parser & geometry mappers
│   ├── floorplan/
│   │   ├── preprocessing/        # OpenCV preprocessing & Hough/contour extraction (preprocess.py)
│   │   ├── inference/            # detect.py
│   │   ├── ocr/                  # room_labels.py
│   │   └── training/             # dataset_generator.py, validate_dataset.py, train_segmentation.py, evaluate.py
│   ├── experiments/
│   │   └── legacy_scripts/       # Relocated historical YOLO tiling & training scripts (+ README)
│   └── tests/                    # pytest suites (64/64 passing)
│
├── storage/                      # Canonical runtime upload & export dirs (.gitkeep tracked; contents gitignored)
│   ├── floorplans/
│   └── generated-models/
│
└── docs/                         # Architecture, API & deployment documentation
    ├── api/API.md
    ├── architecture/
    └── deployment/DEPLOYMENT.md
```

## Notes on Ignored Local ML Assets
The following heavy/sensitive assets remain safely **ignored by Git** and untouched on disk:
- `backend/.env`
- `ai-service/.venv-gpu/` *(do NOT move the repo root folder without recreating this venv, as Windows venv scripts hardcode absolute paths)*
- `ai-service/datasets/`, `ai-service/runs/`, `ai-service/weights/`, `ai-service/*.pt`
- `frontend/node_modules/`, `frontend/dist/`, `backend/node_modules/`
