"""EvacuAI AI Service - FastAPI Application Entry Point.

Serves independent AI microservices including the Evacuation Engine,
Floorplan AI, Fire/Smoke Detection, and Occupancy Monitoring.
"""

import logging
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from api.routes.evacuation import router as evacuation_router
from api.routes.floorplan import router as floorplan_router

# Configure logging format
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger("evacuai")

app = FastAPI(
    title="EvacuAI Core AI Service",
    description="Emergency Evacuation Engine, Graph Routing, Floorplan Processing, and Digital Twin Intelligence.",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
)

# Enable CORS for cross-origin requests from frontend and express backend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register routers
app.include_router(evacuation_router)
app.include_router(floorplan_router)


@app.get("/", tags=["Health"])
async def root():
    """Root status endpoint."""
    return {
        "service": "EvacuAI AI Service",
        "status": "online",
        "version": "1.0.0",
        "modules": ["evacuation", "floorplan", "graph", "hazards", "routing"],
    }


@app.get("/health", tags=["Health"])
async def health_check():
    """Service health check endpoint."""
    return {
        "status": "healthy",
        "service": "evacuai-ai-service",
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("api.main:app", host="0.0.0.0", port=8000, reload=True)
