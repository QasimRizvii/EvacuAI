"""Integration tests for the Evacuation REST API."""

import pytest
from fastapi.testclient import TestClient
from api.main import app
from tests.evacuation.fixtures.sample_buildings import create_fork_dual_exit_building


@pytest.fixture
def client():
    return TestClient(app)


def test_api_health_check(client):
    """Test /health endpoint."""
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json()["status"] == "healthy"


def test_api_calculate_route_success(client):
    """Test POST /api/v1/evacuation/route returns 200 with valid route."""
    building = create_fork_dual_exit_building()
    payload = {
        "building": building.model_dump(),
        "startNode": "room_101",
        "exits": ["exit_a", "exit_b"],
        "hazards": [
            {
                "type": "fire",
                "nodeId": "corridor_a",
                "severity": 0.95,
                "confidence": 0.9,
                "active": True,
            }
        ],
        "algorithm": "astar",
    }

    response = client.post("/api/v1/evacuation/route", json=payload)
    assert response.status_code == 200
    data = response.json()

    assert data["success"] is True
    assert data["selectedExit"] == "exit_b"
    assert "recommendedRoute" in data
    assert data["recommendedRoute"]["exitNode"] == "exit_b"
    assert len(data["recommendedRoute"]["nodes"]) > 0
    assert len(data["recommendedRoute"]["waypoints"]) > 0
    assert len(data["recommendedRoute"]["steps"]) > 0


def test_api_calculate_route_blocked_failure(client):
    """Test POST /api/v1/evacuation/route returns structured error when no safe route exists."""
    building = create_fork_dual_exit_building()
    payload = {
        "building": building.model_dump(),
        "startNode": "room_101",
        "exits": ["exit_a", "exit_b"],
        "hazards": [
            {"type": "blocked_corridor", "nodeId": "corridor_main", "active": True},
        ],
        "algorithm": "astar",
    }

    response = client.post("/api/v1/evacuation/route", json=payload)
    assert response.status_code == 200
    data = response.json()

    assert data["success"] is False
    assert data["error"]["code"] == "NO_SAFE_ROUTE"
