"""Floorplan Detection Fixtures for Deterministic Pipeline Testing.

Contains realistic single-floor, multi-room, multi-floor, and fire hazard
architectural detection fixtures with bounding boxes, walls, doors, stairs, and OCR labels.
"""

from floorplan_to_json.schema import (
    FloorplanDetection,
    MultiFloorFloorplanDetection,
    FloorplanElement,
    ElementType,
    BoundingBox,
    Point2D,
    OCRResult,
)


def create_fixture_a_simple_building() -> FloorplanDetection:
    """Fixture A: Simple single-floor building:
    Room 101 (left) & Room 102 (right) -> Doors -> Corridor -> Exit A.
    Scale: 20 pixels = 1 meter (1000x1000 px image).
    """
    elements = [
        # Room 101: 100,100 -> 300,300 (center 200, 200)
        FloorplanElement(
            id="room_101",
            type=ElementType.ROOM,
            bbox=BoundingBox(x1=100, y1=100, x2=300, y2=300),
            label="Room 101",
            floor=1,
        ),
        # Door 101: 300, 200 (on right wall of Room 101)
        FloorplanElement(
            id="door_101",
            type=ElementType.DOOR,
            bbox=BoundingBox(x1=290, y1=180, x2=310, y2=220),
            floor=1,
        ),
        # Room 102: 500,100 -> 700,300 (center 600, 200)
        FloorplanElement(
            id="room_102",
            type=ElementType.ROOM,
            bbox=BoundingBox(x1=500, y1=100, x2=700, y2=300),
            label="Room 102",
            floor=1,
        ),
        # Door 102: 500, 200 (on left wall of Room 102)
        FloorplanElement(
            id="door_102",
            type=ElementType.DOOR,
            bbox=BoundingBox(x1=490, y1=180, x2=510, y2=220),
            floor=1,
        ),
        # Central Corridor: 320,100 -> 480,400 (center 400, 250)
        FloorplanElement(
            id="corridor_main",
            type=ElementType.CORRIDOR,
            bbox=BoundingBox(x1=320, y1=100, x2=480, y2=400),
            label="Central Corridor",
            floor=1,
        ),
        # Emergency Exit A: 400, 420 (within 170px of corridor center)
        FloorplanElement(
            id="exit_A",
            type=ElementType.EXIT,
            bbox=BoundingBox(x1=370, y1=400, x2=430, y2=440),
            label="Emergency Exit South",
            floor=1,
        ),
        # Structural Wall separating Room 101 and Room 102
        FloorplanElement(
            id="wall_01",
            type=ElementType.WALL,
            bbox=BoundingBox(x1=305, y1=230, x2=315, y2=350),
            floor=1,
        ),
    ]

    return FloorplanDetection(
        building_id="fixture_a_simple",
        building_name="Simple Dual-Office Building",
        floor=1,
        image_width=1000.0,
        image_height=1000.0,
        scale_pixels_per_meter=20.0,
        elements=elements,
    )


def create_fixture_b_multi_room_with_ocr() -> FloorplanDetection:
    """Fixture B: Multi-room office (Rooms 101, 102, 103, Corridor, Doors, Exit) with detached OCR labels."""
    elements = [
        FloorplanElement(id="room_A", type=ElementType.ROOM, bbox=BoundingBox(x1=50, y1=50, x2=250, y2=250), floor=1),
        FloorplanElement(id="door_A", type=ElementType.DOOR, bbox=BoundingBox(x1=240, y1=130, x2=260, y2=170), floor=1),
        FloorplanElement(id="room_B", type=ElementType.ROOM, bbox=BoundingBox(x1=50, y1=300, x2=250, y2=500), floor=1),
        FloorplanElement(id="door_B", type=ElementType.DOOR, bbox=BoundingBox(x1=240, y1=380, x2=260, y2=420), floor=1),
        FloorplanElement(id="room_C", type=ElementType.ROOM, bbox=BoundingBox(x1=550, y1=50, x2=750, y2=250), floor=1),
        FloorplanElement(id="door_C", type=ElementType.DOOR, bbox=BoundingBox(x1=540, y1=130, x2=560, y2=170), floor=1),
        FloorplanElement(id="corridor_main", type=ElementType.CORRIDOR, bbox=BoundingBox(x1=280, y1=50, x2=520, y2=500), floor=1),
        FloorplanElement(id="exit_east", type=ElementType.EXIT, bbox=BoundingBox(x1=550, y1=130, x2=600, y2=170), floor=1),
    ]

    # OCR text detections that should be associated automatically
    ocr_labels = [
        OCRResult(id="ocr_1", text="Executive Suite 101", center=Point2D(x=150, y=150), floor=1),
        OCRResult(id="ocr_2", text="Conference Room 102", center=Point2D(x=150, y=400), floor=1),
        OCRResult(id="ocr_3", text="Breakroom 103", center=Point2D(x=650, y=150), floor=1),
        OCRResult(id="ocr_4", text="East Emergency Exit", center=Point2D(x=580, y=150), floor=1),
    ]

    return FloorplanDetection(
        building_id="fixture_b_multi_room",
        building_name="Corporate Office Suite",
        floor=1,
        image_width=1000.0,
        image_height=1000.0,
        scale_pixels_per_meter=20.0,
        elements=elements,
        ocr_labels=ocr_labels,
    )


def create_fixture_c_multi_floor() -> MultiFloorFloorplanDetection:
    """Fixture C: Multi-Floor building (Floor 2: Room 201 -> Corridor 2F -> Stair 2F; Floor 1: Stair 1F -> Corridor 1F -> Exit)."""
    floor2_elements = [
        FloorplanElement(
            id="room_201",
            type=ElementType.ROOM,
            bbox=BoundingBox(x1=100, y1=100, x2=300, y2=300),
            label="Room 201 (2nd Floor)",
            floor=2,
        ),
        FloorplanElement(
            id="door_201",
            type=ElementType.DOOR,
            bbox=BoundingBox(x1=290, y1=180, x2=310, y2=220),
            floor=2,
        ),
        FloorplanElement(
            id="corridor_2f",
            type=ElementType.CORRIDOR,
            bbox=BoundingBox(x1=330, y1=100, x2=450, y2=300),
            label="Floor 2 Hallway",
            floor=2,
        ),
        FloorplanElement(
            id="stair_2f",
            type=ElementType.STAIR,
            bbox=BoundingBox(x1=470, y1=150, x2=550, y2=250),
            label="Main Stairwell",
            floor=2,
        ),
    ]

    floor1_elements = [
        FloorplanElement(
            id="stair_1f",
            type=ElementType.STAIR,
            bbox=BoundingBox(x1=470, y1=150, x2=550, y2=250),
            label="Main Stairwell",
            floor=1,
        ),
        FloorplanElement(
            id="corridor_1f",
            type=ElementType.CORRIDOR,
            bbox=BoundingBox(x1=330, y1=100, x2=450, y2=300),
            label="Ground Floor Hallway",
            floor=1,
        ),
        FloorplanElement(
            id="exit_ground",
            type=ElementType.EXIT,
            bbox=BoundingBox(x1=200, y1=150, x2=280, y2=250),
            label="Ground Exit",
            floor=1,
        ),
    ]

    return MultiFloorFloorplanDetection(
        building_id="fixture_c_multi_floor",
        building_name="Two-Storey Multi-Floor Digital Twin",
        floors=[
            FloorplanDetection(
                building_id="fixture_c_multi_floor",
                floor=2,
                image_width=1000.0,
                image_height=1000.0,
                scale_pixels_per_meter=20.0,
                elements=floor2_elements,
            ),
            FloorplanDetection(
                building_id="fixture_c_multi_floor",
                floor=1,
                image_width=1000.0,
                image_height=1000.0,
                scale_pixels_per_meter=20.0,
                elements=floor1_elements,
            ),
        ],
    )


def create_fixture_d_fire_evacuation() -> FloorplanDetection:
    """Fixture D: Fork layout for fire evacuation:
    Room 101 -> Door -> Junction
       ├── Corridor North -> Exit North (Closer, but will have active fire)
       └── Corridor East -> Exit East (Farther, but safe)
    """
    elements = [
        FloorplanElement(id="room_101", type=ElementType.ROOM, bbox=BoundingBox(x1=50, y1=250, x2=170, y2=350), floor=1, label="Room 101"),
        FloorplanElement(id="door_101", type=ElementType.DOOR, bbox=BoundingBox(x1=170, y1=280, x2=190, y2=320), floor=1),
        # Junction at (260, 300)
        FloorplanElement(id="junction_main", type=ElementType.JUNCTION, bbox=BoundingBox(x1=230, y1=280, x2=290, y2=320), floor=1, label="Main Junction"),
        # North Corridor at (260, 160) -> 140px from junction
        FloorplanElement(id="corridor_north", type=ElementType.CORRIDOR, bbox=BoundingBox(x1=230, y1=130, x2=290, y2=190), floor=1, label="North Corridor"),
        # Exit North at (260, 30) -> 130px from corridor_north, 270px from junction
        FloorplanElement(id="exit_north", type=ElementType.EXIT, bbox=BoundingBox(x1=230, y1=10, x2=290, y2=50), floor=1, label="Exit North"),
        # East Corridor at (400, 300) -> 140px from junction
        FloorplanElement(id="corridor_east", type=ElementType.CORRIDOR, bbox=BoundingBox(x1=370, y1=280, x2=430, y2=320), floor=1, label="East Corridor"),
        # Exit East at (540, 300) -> 140px from corridor_east, 280px from junction
        FloorplanElement(id="exit_east", type=ElementType.EXIT, bbox=BoundingBox(x1=510, y1=280, x2=570, y2=320), floor=1, label="Exit East"),
    ]

    return FloorplanDetection(
        building_id="fixture_d_fire_scenario",
        building_name="Emergency Scenario Layout",
        floor=1,
        image_width=1000.0,
        image_height=1000.0,
        scale_pixels_per_meter=20.0,
        elements=elements,
    )
