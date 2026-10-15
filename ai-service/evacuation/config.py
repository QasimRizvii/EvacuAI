"""EvacuAI Evacuation Engine Configuration.

Centralized configuration for weights, penalties, hazard severity mappings,
occupancy congestion scaling, vertical transition costs, and heuristic factors.
"""

from pydantic import BaseModel, Field


class EvacuationConfig(BaseModel):
    """Central configuration for risk scoring, graph weights, and routing."""

    # Base cost per meter traveled on same floor
    base_cost_per_meter: float = Field(
        default=1.0,
        description="Base traversal cost per meter of physical Euclidean distance."
    )

    # Hazard penalty multipliers & thresholds
    fire_base_penalty: float = Field(
        default=10000.0,
        description="Base penalty added to edges directly intersecting or entering active fire zones."
    )
    fire_block_severity_threshold: float = Field(
        default=0.8,
        description="Severity threshold above which a fire node/edge is strictly blocked (impassable)."
    )

    smoke_base_penalty: float = Field(
        default=300.0,
        description="Penalty multiplier for smoke presence (scaled by severity and confidence)."
    )
    smoke_proximity_penalty: float = Field(
        default=100.0,
        description="Penalty applied to immediate 1-hop neighbor nodes of fire/smoke zones (smoke diffusion)."
    )

    blocked_passage_penalty: float = Field(
        default=float("inf"),
        description="Cost representing blocked corridor, door, or exit."
    )

    unknown_hazard_penalty: float = Field(
        default=250.0,
        description="Penalty for unverified or generic active hazards."
    )

    # Occupancy / Congestion multipliers
    occupancy_cost_multiplier: float = Field(
        default=5.0,
        description="Cost added per person occupying a corridor or room node."
    )
    high_occupancy_threshold: int = Field(
        default=20,
        description="Threshold of person count above which an additional congestion penalty applies."
    )
    high_occupancy_extra_penalty: float = Field(
        default=50.0,
        description="Extra congestion penalty applied when occupancy exceeds the high occupancy threshold."
    )

    # Multi-floor / Transition costs
    stairs_transition_cost: float = Field(
        default=15.0,
        description="Base traversal cost penalty for using stairs (simulates physical exertion/delay)."
    )
    stairs_floor_distance_equivalent_meters: float = Field(
        default=10.0,
        description="Physical equivalent distance in meters per floor level traversed via stairs."
    )
    elevator_transition_cost: float = Field(
        default=30.0,
        description="Base cost for elevator (discouraged during fire emergencies)."
    )
    ramp_transition_cost: float = Field(
        default=10.0,
        description="Base cost for accessibility ramp transition between levels."
    )

    # Heuristic scaling for A*
    heuristic_weight: float = Field(
        default=1.0,
        description="Weight multiplier for A* heuristic. Must be <= 1.0 to guarantee admissibility."
    )
    floor_height_meters: float = Field(
        default=3.5,
        description="Standard floor-to-floor vertical distance in meters for multi-floor 3D heuristic."
    )

    # Alternative routes generation
    alternative_route_penalty_factor: float = Field(
        default=1.5,
        description="Penalty multiplier applied to edges of previously chosen routes to discover diverse alternatives."
    )
    max_alternative_routes: int = Field(
        default=3,
        description="Maximum number of alternative evacuation routes to return."
    )


# Global default configuration instance
DEFAULT_CONFIG = EvacuationConfig()
