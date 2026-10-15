"""Evacuation API Router.

Exposes REST endpoints for the Evacuation Engine.
Can be queried directly or integrated downstream by the Express backend.
"""

import logging
from fastapi import APIRouter, status
from fastapi.responses import JSONResponse
from api.schemas.evacuation_schema import (
    EvacuationCalculateRequest,
    EvacuationCalculateResponse,
    EvacuationErrorResponse,
)
from evacuation.service import EvacuationService

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/v1/evacuation", tags=["Evacuation"])


@router.post(
    "/route",
    response_model=EvacuationCalculateResponse,
    responses={
        200: {"model": EvacuationCalculateResponse, "description": "Safe route calculated successfully."},
        400: {"model": EvacuationErrorResponse, "description": "Route could not be calculated due to hazard or configuration."},
    },
    summary="Calculate safest emergency evacuation route",
    description=(
        "Computes the optimal evacuation route from a start node to available building exits, "
        "taking into account active hazards (fire, smoke, blockages) and crowd occupancy."
    ),
)
@router.post("/calculate", response_model=EvacuationCalculateResponse, include_in_schema=False)
async def calculate_route(payload: EvacuationCalculateRequest):
    """Execute evacuation routing algorithm."""
    try:
        service = EvacuationService(config=payload.config)
        result = service.calculate_evacuation(
            building=payload.building,
            start_node=payload.start_node,
            exits=payload.exits,
            hazards=payload.hazards,
            occupancy=payload.occupancy,
            algorithm=payload.algorithm,
        )

        if not result.success:
            return JSONResponse(
                status_code=status.HTTP_200_OK,  # Structured domain response
                content=result.model_dump(by_alias=True, exclude_none=True),
            )

        return JSONResponse(
            status_code=status.HTTP_200_OK,
            content=result.model_dump(by_alias=True, exclude_none=True),
        )

    except Exception as exc:
        logger.error(f"Unhandled exception in /route endpoint: {exc}", exc_info=True)
        return JSONResponse(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            content={
                "success": False,
                "error": {
                    "code": "INTERNAL_SERVICE_ERROR",
                    "message": "An unexpected error occurred during evacuation calculation.",
                },
            },
        )
