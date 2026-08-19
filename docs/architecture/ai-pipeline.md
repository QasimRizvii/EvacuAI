# EvacuAI AI Pipeline

## 1. Overview

The EvacuAI AI system is responsible for three primary computer-vision tasks:

1. **Floor-plan understanding**
2. **Fire and smoke detection**
3. **Occupancy detection**

The AI system is implemented as a separate Python service and communicates with the main Node.js/Express backend through APIs.

The overall architecture is:

```text
                         EVACUAI AI SYSTEM
                                │
             ┌──────────────────┼──────────────────┐
             │                  │                  │
             ▼                  ▼                  ▼
       FLOOR PLAN AI       FIRE/SMOKE AI     OCCUPANCY AI
             │                  │                  │
             ▼                  ▼                  ▼
       FloorPlan JSON       Fire Events       People Count
             │                  │                  │
             └──────────────────┼──────────────────┘
                                ▼
                         NODE/EXPRESS
                                │
                                ▼
                         EVACUATION ENGINE
```

---

# 2. AI Design Philosophy

EvacuAI should **not train every model from scratch**.

The project should use:

* Pretrained models where suitable
* Fine-tuning where project-specific data is required
* Traditional computer vision where it is more appropriate
* OCR for text extraction
* Deterministic algorithms for navigation

The AI system should provide structured information to the application rather than directly controlling the entire application.

---

# 3. AI Services

The Python AI service contains three main AI modules:

```text id="f0e6pj"
ai-service/
│
├── floorplan/
│
├── fire/
│
└── occupancy/
```

Each module has its own:

* Models
* Datasets
* Training code where required
* Inference code
* Configuration

---

# 4. Floor Plan AI

## Objective

The Floor Plan AI converts an uploaded 2D architectural floor plan into structured building information.

Input:

```text id="8bknz6"
2D Floor Plan
```

Output:

```text id="v5f8kh"
Rooms
Walls
Doors
Windows
Stairs
Elevators
Exits
Labels
Dimensions
```

The output is eventually converted into `FloorPlan JSON`.

---

# 5. Floor Plan AI Pipeline

```text id="m3xj87"
                 2D FLOOR PLAN
                       │
                       ▼
              Image Preprocessing
                       │
                       ▼
              Computer Vision
                       │
       ┌───────────────┼───────────────┐
       ▼               ▼               ▼
     Walls           Objects          Lines
       │               │               │
       ▼               ▼               ▼
     Geometry       Detection      Processing
                       │
            ┌──────────┼──────────┐
            ▼          ▼          ▼
          Door       Window      Stair
            │          │          │
            └──────────┼──────────┘
                       ▼
                      OCR
                       │
                       ▼
                 Room Labels
                       │
                       ▼
              Geometry Processing
                       │
                       ▼
                FloorPlan JSON
```

---

# 6. Floor Plan Image Preprocessing

Before inference, the uploaded image can be processed using OpenCV.

Possible operations include:

* Resize
* Grayscale conversion
* Noise reduction
* Contrast enhancement
* Thresholding
* Line enhancement
* Rotation correction

The goal is to make architectural structures easier for the detection pipeline to process.

The preprocessing stage must preserve spatial relationships.

---

# 7. Floor Plan Detection

The floor-plan detection model may be fine-tuned to recognize architectural objects.

Potential classes:

```text id="q7l8zn"
door
window
stair
elevator
exit
```

Walls and room boundaries may be handled using a combination of:

* Computer vision
* Segmentation
* Line detection
* Geometry processing

The exact model architecture should be selected after evaluating the available floor-plan dataset.

---

# 8. Floor Plan OCR

OCR is used to extract text written on the floor plan.

Examples:

```text id="9by6az"
Bedroom
Kitchen
Bathroom
Office
Lobby
Server Room
Meeting Room
Storage
```

The OCR output is associated with detected room geometry.

Example:

```text id="8l5wcu"
OCR:
"Server Room"

        ↓

Detected room boundary:
x = 20
y = 15
width = 8
height = 5

        ↓

Room:
Server Room
```

---

# 9. Room Mapping

The AI system must associate text labels with the correct room boundaries.

The process is:

```text id="5lwxk3"
Detected Room
      +
OCR Label
      ↓
Spatial Matching
      ↓
Room Object
```

Example:

```json id="7lq3p2"
{
  "id": "room_203",
  "name": "Washroom 203",
  "type": "washroom",
  "x": 10,
  "y": 20,
  "width": 5,
  "height": 4
}
```

If a room cannot be confidently identified, it should be marked for owner verification.

---

# 10. FloorPlan JSON

The AI pipeline should eventually produce a structured representation.

Example:

```json id="w5j3q8"
{
  "floorId": "floor_002",
  "rooms": [],
  "walls": [],
  "doors": [],
  "windows": [],
  "stairs": [],
  "exits": []
}
```

This JSON becomes the interface between:

```text id="6f5h0s"
AI Service
    ↓
Node Backend
    ↓
Owner Verification
    ↓
3D Generator
    ↓
Navigation Generator
```

---

# 11. Owner Verification

AI predictions must not automatically become the final building structure.

The workflow is:

```text id="v4gq5f"
AI Prediction
      ↓
Confidence / Detection Results
      ↓
Owner Verification
      ↓
Corrections
      ↓
Verified FloorPlan JSON
```

The owner may:

* Add missing rooms
* Remove incorrect rooms
* Rename rooms
* Correct room boundaries
* Add doors
* Remove false doors
* Add windows
* Correct stairs
* Add emergency exits

---

# 12. Floor Plan Model Strategy

The project should initially use a pretrained computer-vision model and fine-tune it for floor-plan-specific objects where necessary.

The target model should eventually support:

```text id="wzj1xv"
Door
Window
Stair
Elevator
Exit
```

The system should not assume that one model must solve every floor-plan problem.

A hybrid approach is preferred:

```text id="j2a5km"
Object Detection
       +
OpenCV
       +
OCR
       +
Geometry Processing
       ↓
FloorPlan JSON
```

---

# 13. Fire and Smoke AI

The fire/smoke system analyzes CCTV frames.

It should detect:

```text id="5pn4fa"
🔥 Fire
💨 Smoke
```

The initial implementation should use pretrained models where possible.

The project should evaluate the pretrained fire model before deciding whether fine-tuning is necessary.

---

# 14. Fire Detection Pipeline

```text id="r0y2gt"
CCTV Feed
    ↓
Frame Extraction
    ↓
Image Preprocessing
    ↓
Fire Detection Model
    ↓
Confidence Check
    ↓
Fire Detected?
    │
    ├── NO → Continue Monitoring
    │
    └── YES
          ↓
      Fire Event
          ↓
      Camera ID
          ↓
      Building Location
          ↓
      Node/Express Backend
```

---

# 15. Smoke Detection Pipeline

```text id="w9b8lr"
CCTV Feed
    ↓
Frame Extraction
    ↓
Smoke Detection Model
    ↓
Confidence
    ↓
Smoke Event
    ↓
Camera Location
    ↓
Backend
```

Fire and smoke detections can be processed independently or by a combined model depending on the selected implementation.

---

# 16. Fire Model Strategy

The project should initially evaluate an existing pretrained fire-detection model.

The model may be stored as:

```text id="6t5p0g"
ai-service/
└── fire/
    └── models/
        └── fire_model.pt
```

The `.pt` file must contain actual trained model weights.

An empty placeholder file must never be treated as a model.

---

# 17. Smoke Model Strategy

The smoke model may be:

1. A pretrained fire/smoke model
2. A fine-tuned model
3. A separately trained model

Target location:

```text id="0kmqk4"
ai-service/
└── fire/
    └── models/
        ├── fire_model.pt
        └── smoke_model.pt
```

The exact model format depends on the selected framework.

---

# 18. Fire Detection Output

The AI service should return structured results.

Example:

```json id="c7p0ae"
{
  "fireDetected": true,
  "confidence": 0.94,
  "detections": [
    {
      "class": "fire",
      "confidence": 0.94,
      "bbox": [100, 120, 400, 500]
    }
  ]
}
```

The AI service should not directly decide the evacuation route.

It only reports the detection.

---

# 19. Camera-to-Location Mapping

A camera detection is useful only if the system knows where the camera is located.

Each camera should therefore be associated with:

```text id="s7m7r5"
Building
Floor
Room / Area
3D Coordinates
```

Example:

```json id="4sk0h2"
{
  "cameraId": "camera_007",
  "buildingId": "building_001",
  "floorId": "floor_002",
  "roomId": "server_room",
  "position": {
    "x": 12.5,
    "y": 8.2,
    "z": 3
  }
}
```

Therefore:

```text id="2m9q7a"
CCTV
 ↓
Camera ID
 ↓
Camera Configuration
 ↓
Building Location
 ↓
Fire Event
```

---

# 20. Manual Fire Reporting

Manual fire reporting is **not an AI model**.

It exists because CCTV cannot cover every building location.

For example:

```text id="jz2e5r"
No CCTV in Washroom
        ↓
Admin sees fire
        ↓
Admin selects:
Floor 2 → Washroom 203
        ↓
Manual Fire Event
```

The resulting event enters the same emergency pipeline as an AI-detected fire.

```text id="u2v8m1"
CCTV AI ───────┐
               │
               ▼
          Fire Event
               ▲
               │
Manual Report ──┘
```

---

# 21. Occupancy AI

Occupancy detection estimates the number of people in monitored areas.

A pretrained person detector should initially be used.

The project does not need to train a custom person detector for the MVP.

Pipeline:

```text id="8y4g2v"
CCTV
 ↓
Person Detection
 ↓
Object Tracking
 ↓
Counting
 ↓
Room Mapping
 ↓
Occupancy
```

---

# 22. Person Detection

The detector identifies people in each frame.

Example:

```text id="ph1m8k"
Person
Person
Person
Person
```

The output may contain bounding boxes and confidence values.

---

# 23. Tracking

Frame-by-frame detection alone can count the same person multiple times.

Tracking associates detections across frames.

```text id="px1r7k"
Frame 1
Person A

Frame 2
Person A

Frame 3
Person A
```

The tracking system maintains a consistent temporary identity.

---

# 24. Occupancy Calculation

The system calculates:

```text id="s0cz9n"
Room Occupancy
      ↓
Floor Occupancy
      ↓
Building Occupancy
```

Example:

```json id="r2m5lk"
{
  "buildingId": "building_001",
  "totalOccupancy": 127,
  "floors": [
    {
      "floorId": "floor_001",
      "occupancy": 43
    },
    {
      "floorId": "floor_002",
      "occupancy": 52
    }
  ]
}
```

---

# 25. AI Service Architecture

The Python service exposes APIs to the Node backend.

```text id="a8q1vv"
                 Python AI Service
                         │
       ┌─────────────────┼─────────────────┐
       │                 │                 │
       ▼                 ▼                 ▼
   Floor Plan        Fire/Smoke        Occupancy
       │                 │                 │
       ▼                 ▼                 ▼
 FloorPlan JSON       Detection        People Count
       │                 │                 │
       └─────────────────┼─────────────────┘
                         ▼
                    FastAPI
                         │
                         ▼
                  Node/Express
```

---

# 26. AI API Endpoints

## Floor Plan

```http id="7a3t5m"
POST /ai/floorplan/analyze
```

## Fire

```http id="8e4xka"
POST /ai/fire/detect
```

## Smoke

```http id="w7m8s1"
POST /ai/smoke/detect
```

## Occupancy

```http id="u6p4vy"
POST /ai/occupancy/detect
```

---

# 27. AI Service Directory

```text id="v8h5n2"
ai-service/
│
├── floorplan/
│   ├── models/
│   ├── datasets/
│   ├── preprocessing/
│   ├── training/
│   ├── inference/
│   └── ocr/
│
├── fire/
│   ├── models/
│   ├── datasets/
│   ├── training/
│   └── inference/
│
├── occupancy/
│   ├── models/
│   └── inference/
│
├── floorplan_to_json/
│
├── api/
│   ├── routes/
│   └── schemas/
│
├── utils/
│
├── main.py
└── requirements.txt
```

---

# 28. Model Storage

Model weights should be kept outside source-code logic.

Example:

```text id="o2h8i1"
ai-service/
├── floorplan/
│   └── models/
│       └── floorplan_detector.pt
│
├── fire/
│   └── models/
│       ├── fire_model.pt
│       └── smoke_model.pt
│
└── occupancy/
    └── models/
        └── person_detector.pt
```

Large model files should not be committed to Git if repository size becomes an issue.

Use external model storage or Git LFS when appropriate.

---

# 29. Dataset Strategy

The AI project should maintain separate datasets.

```text id="7m0q3q"
datasets/
├── floorplan/
├── fire-smoke/
└── occupancy/
```

Datasets should not automatically be copied into production deployments.

Training datasets are used for:

* Training
* Validation
* Testing
* Evaluation

---

# 30. Floor Plan Dataset

The floor-plan dataset should contain annotated examples.

Potential annotations:

```text id="x0d4v6"
Door
Window
Stair
Elevator
Exit
```

Depending on the selected approach, walls and room regions may require segmentation or geometry annotations.

The exact dataset and model should be selected after evaluating available training data.

---

# 31. Fire/Smoke Dataset

The fire/smoke dataset should contain examples of:

```text id="g4d1js"
Fire
Smoke
Normal Scene
```

The dataset should include different environments where possible:

* Offices
* Homes
* Corridors
* Industrial environments
* Kitchens
* Server rooms
* Outdoor scenes

The project should test the model against CCTV-style footage rather than relying only on clean training images.

---

# 32. Model Evaluation

Models must be evaluated before deployment.

Relevant metrics include:

### Object Detection

* Precision
* Recall
* mAP
* IoU

### Classification

* Accuracy
* Precision
* Recall
* F1-score

For fire detection, recall is especially important because missing a real fire can be more serious than generating a false alarm.

However, the system should not rely on model confidence alone to make safety-critical claims.

---

# 33. Confidence Thresholds

Each detection model should use configurable confidence thresholds.

Example:

```text id="8n6g7k"
Fire confidence = 0.94
Threshold = 0.70

0.94 > 0.70
      ↓
Potential fire event
```

Thresholds must be experimentally evaluated.

They should not be treated as universally correct values.

---

# 34. AI-to-Backend Fire Flow

```text id="m7t3b8"
CCTV Frame
     ↓
Python Fire Model
     ↓
Fire Detected
     ↓
Confidence
     ↓
Camera ID
     ↓
Python API
     ↓
Node/Express
     ↓
FireAlert
     ↓
Navigation Engine
```

---

# 35. AI-to-Backend Floor Plan Flow

```text id="l9s8q4"
Owner Upload
     ↓
Node/Express
     ↓
Python AI
     ↓
Detection
     ↓
OCR
     ↓
Geometry Processing
     ↓
FloorPlan JSON
     ↓
Node/Express
     ↓
Owner Verification
```

---

# 36. AI-to-3D Flow

The AI does not directly create the final 3D model.

```text id="x9h7l3"
Floor Plan AI
      ↓
FloorPlan JSON
      ↓
Owner Verification
      ↓
Verified JSON
      ↓
3D Generator
      ↓
GLB
```

This separation is a core architectural rule.

---

# 37. AI-to-Evacuation Flow

The AI detects hazards and people.

The backend determines routes.

```text id="u8j4x2"
Fire AI
   ↓
Fire Location
   │
   ├───────────────┐
   │               │
   ▼               ▼
FireAlert      Navigation Graph
                   │
                   ▼
              A* / Dijkstra
                   │
                   ▼
              Safe Route
```

Occupancy information can additionally be used to improve emergency analytics and future route scoring.

---

# 38. What Requires Training

The project should distinguish between **AI training** and **software development**.

## Requires training/fine-tuning

Potentially:

```text id="5v0p7a"
Floor Plan Object Detection
Fire Detection
Smoke Detection
```

depending on the availability and performance of pretrained models.

## Does not require custom training

```text id="3v5x0p"
Person Detection
OCR
3D Generation
Navigation
A*
Dijkstra
Fire Avoidance
Route Rendering
Voice Guidance
```

Pretrained tools/models should be preferred where appropriate.

---

# 39. Development Strategy

The AI system should be developed incrementally.

## Phase 1

Use existing pretrained models.

Focus on:

* API integration
* Inference
* Data flow
* Fire event creation

## Phase 2

Build floor-plan processing.

Focus on:

* Detection
* OCR
* Geometry
* FloorPlan JSON

## Phase 3

Fine-tune models where baseline performance is insufficient.

## Phase 4

Integrate AI with the complete digital twin and evacuation system.

---

# 40. Error Handling

AI failures must not corrupt building data.

### Floor-plan AI failure

```text id="1g8m7p"
Analysis Failed
     ↓
Notify Owner
     ↓
Retry
```

The uploaded floor plan must remain available.

### Fire AI failure

The system should continue monitoring when possible.

AI failure must not disable manual fire reporting.

### Occupancy AI failure

Building emergency functionality must remain available even if occupancy detection is temporarily unavailable.

---

# 41. Human-in-the-Loop Safety

The system should not depend exclusively on AI.

For fire detection:

```text id="x8u6ra"
AI Detection
       +
Manual Fire Report
```

For floor-plan understanding:

```text id="v2f7ke"
AI Detection
       +
Owner Verification
```

This makes the architecture more robust.

---

# 42. Important Rule for Manual Fire Reporting

Manual fire reporting must always remain available regardless of CCTV coverage or AI availability.

Example:

```text id="e7t1q8"
No Camera
   ↓
Admin detects fire
   ↓
Select Washroom 203
   ↓
Manual FireAlert
   ↓
Evacuation Engine
```

The evacuation system must not require CCTV confirmation before calculating a route.

---

# 43. AI Pipeline and Digital Twin

The AI pipeline ultimately contributes to a persistent digital twin:

```text id="x7r5n2"
                  FLOOR PLAN
                      │
                      ▼
                  FLOORPLAN AI
                      │
                      ▼
                STRUCTURED DATA
                      │
                      ▼
              OWNER VERIFICATION
                      │
                      ▼
                 DIGITAL TWIN
                      │
       ┌──────────────┼──────────────┐
       ▼              ▼              ▼
   Navigation       CCTV           Rooms
       │              │              │
       ▼              ▼              ▼
   Evacuation      Fire/Smoke     Occupancy
```

---

# 44. Definition of Done

The AI pipeline is considered complete only when:

### Floor Plan AI

* Floor plan can be submitted.
* AI inference runs successfully.
* Relevant objects are detected.
* OCR can extract supported room labels.
* Geometry is converted into structured data.
* Owner can verify the result.

### Fire/Smoke AI

* Model loads successfully.
* CCTV frames can be processed.
* Fire detection works.
* Smoke detection works where supported.
* Detection confidence is returned.
* Camera location can be mapped.
* Fire events reach the backend.

### Occupancy AI

* Person detection works.
* Tracking works where implemented.
* People counts are generated.
* Counts can be associated with building locations.

### Integration

* AI service communicates with Node/Express.
* AI failures are handled.
* Manual fire reporting remains available.
* Fire events can trigger evacuation calculations.

Only mark individual capabilities as completed after implementation and testing.
