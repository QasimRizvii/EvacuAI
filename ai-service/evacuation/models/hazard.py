"""Hazard and Occupancy Data Models for Evacuation Engine.

Supports fire, smoke, blocked passages/doors/exits, crowd congestion,
and generic hazards with severity and confidence metrics.
"""

from enum import Enum
from typing import Any, Dict, Optional
from pydantic import BaseModel, Field, ConfigDict


class HazardType(str, Enum):
    """Types of hazards that can impact route safety."""
    FIRE = "fire"
    SMOKE = "smoke"
    BLOCKED_DOOR = "blocked_door"
    BLOCKED_CORRIDOR = "blocked_corridor"
    BLOCKED_EXIT = "blocked_exit"
    BLOCKED_PASSAGE = "blocked_passage"
    HIGH_OCCUPANCY = "high_occupancy"
    STRUCTURAL_DAMAGE = "structural_damage"
    CHEMICAL_SPILL = "chemical_spill"
    UNKNOWN_HAZARD = "unknown_hazard"


class HazardData(BaseModel):
    """Structured representation of an active hazard."""
    model_config = ConfigDict(populate_by_name=True)

    type: HazardType = Field(..., description="Hazard classification")
    node_id: Optional[str] = Field(default=None, alias="nodeId", description="Target node ID where hazard is located")
    edge_source: Optional[str] = Field(default=None, alias="edgeSource", description="Optional edge source ID")
    edge_target: Optional[str] = Field(default=None, alias="edgeTarget", description="Optional edge target ID")
    severity: float = Field(
        default=1.0,
        ge=0.0,
        le=1.0,
        description="Hazard severity from 0.0 (minimal) to 1.0 (critical/lethal)"
    )
    confidence: float = Field(
        default=1.0,
        ge=0.0,
        le=1.0,
        description="Detection confidence from 0.0 to 1.0"
    )
    active: bool = Field(
        default=True,
        description="Whether the hazard is currently active"
    )
    radius: float = Field(
        default=0.0,
        ge=0.0,
        description="Hazard spread radius in meters (e.g. for smoke diffusion)"
    )
    source: Optional[str] = Field(
        default="manual",
        description="Source of report (e.g., cctv, manual, sensor)"
    )
    metadata: Dict[str, Any] = Field(default_factory=dict)


class OccupancyData(BaseModel):
    """Occupancy count for a specific room or corridor node."""
    model_config = ConfigDict(populate_by_name=True)

    node_id: str = Field(..., alias="nodeId", description="Node identifier")
    person_count: int = Field(default=0, alias="personCount", ge=0, description="Estimated number of people")
    density: Optional[float] = Field(default=None, ge=0.0, description="People per square meter")
    confidence: float = Field(default=1.0, ge=0.0, le=1.0)
    metadata: Dict[str, Any] = Field(default_factory=dict)
