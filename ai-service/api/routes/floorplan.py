"""Floorplan Processing API Router.

Converts 2D floorplan detection structures into BuildingData models
directly consumable by the Evacuation Engine.
"""

import logging
from fastapi import APIRouter, status
from fastapi.responses import JSONResponse
from api.schemas.floorplan_schema import FloorplanParseRequest, FloorplanParseResponse
from floorplan_to_json.parser import FloorplanParser

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/v1/floorplan", tags=["Floorplan"])


@router.post(
    "/parse",
    response_model=FloorplanParseResponse,
    summary="Parse floorplan detection to BuildingData",
    description="Transforms single or multi-floor floorplan element detections into structured BuildingData graph models.",
)
async def parse_floorplan(payload: FloorplanParseRequest):
    """Execute FloorplanParser to generate BuildingData."""
    try:
        parser = FloorplanParser()
        if payload.scale_pixels_per_meter:
            parser.default_scale = payload.scale_pixels_per_meter

        if payload.multi_floor_detection:
            building_data = parser.parse_detection(payload.multi_floor_detection)
        elif payload.detection:
            building_data = parser.parse_detection(payload.detection)
        else:
            return JSONResponse(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                content={"detail": "Must provide either 'detection' or 'multiFloorDetection'."},
            )

        all_nodes = building_data.get_all_nodes()
        all_conns = building_data.get_all_connections()

        return JSONResponse(
            status_code=status.HTTP_200_OK,
            content={
                "success": True,
                "building": building_data.model_dump(by_alias=True, exclude_none=True),
                "nodeCount": len(all_nodes),
                "connectionCount": len(all_conns),
                "floorsCount": max(1, len(building_data.floors)),
                "metadata": building_data.metadata,
            },
        )
    except Exception as exc:
        logger.error(f"Error parsing floorplan: {exc}", exc_info=True)
        return JSONResponse(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            content={"success": False, "error": {"message": f"Floorplan parsing failed: {str(exc)}"}},
        )
