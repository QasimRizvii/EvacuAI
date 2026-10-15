"""Hazards package."""

from evacuation.hazards.hazard_mapper import HazardMapper
from evacuation.hazards.risk_scorer import RiskScorer

__all__ = [
    "HazardMapper",
    "RiskScorer",
]
