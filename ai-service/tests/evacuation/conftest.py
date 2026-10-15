"""Pytest fixtures and test configuration for evacuation tests."""

import sys
import os
import pytest

# Ensure ai-service root and tests root are in sys.path
ai_service_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), "../.."))
if ai_service_dir not in sys.path:
    sys.path.insert(0, ai_service_dir)

from evacuation.config import EvacuationConfig
from evacuation.graph.builder import GraphBuilder
from tests.evacuation.fixtures.sample_buildings import (
    create_simple_building,
    create_fork_dual_exit_building,
    create_multi_floor_building,
    create_complex_office_building,
)


@pytest.fixture
def config():
    """Default evacuation configuration fixture."""
    return EvacuationConfig()


@pytest.fixture
def graph_builder(config):
    """GraphBuilder fixture."""
    return GraphBuilder(config)


@pytest.fixture
def simple_building():
    return create_simple_building()


@pytest.fixture
def fork_building():
    return create_fork_dual_exit_building()


@pytest.fixture
def multi_floor_building():
    return create_multi_floor_building()


@pytest.fixture
def complex_office_building():
    return create_complex_office_building()
