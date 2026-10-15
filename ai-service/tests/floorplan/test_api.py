"""Integration tests for the Floorplan REST API."""

import pytest
from fastapi.testclient import TestClient
from api.main import app
from tests.floorplan.fixtures.sample_floorplan_detections import create_fixture_a_simple_building


@pytest.fixture
def client():
    return TestClient(app)


def test_api_parse_floorplan_success(client):
    """Test POST /api/v1/floorplan/parse returns BuildingData."""
    fixture = create_fixture_a_simple_building()
    payload = {
        "detection": fixture.model_dump(by_alias=True),
        "scalePixelsPerMeter": 20.0,
    }

    response = client.post("/api/v1/floorplan/parse", json=payload)
    assert response.status_code == 200
    data = response.json()

    assert data["success"] is True
    assert "building" in data
    assert data["nodeCount"] >= 5
    assert data["connectionCount"] >= 4
    assert data["floorsCount"] == 1


def test_api_parse_floorplan_missing_payload(client):
    """Test POST /api/v1/floorplan/parse returns 422 when neither detection nor multiFloorDetection is provided."""
    response = client.post("/api/v1/floorplan/parse", json={})
    assert response.status_code == 422
