# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Build & Run Commands

### Frontend (SvelteKit + Vite)
```bash
cd frontend
npm install          # Install dependencies
npm run dev          # Dev server at http://localhost:5173 (proxies /api to backend:8000)
npm run build        # Production build → frontend/dist
npm run preview      # Preview production build
```

### Backend (FastAPI)
```bash
cd backend
pip install -r requirements.txt
uvicorn app.main:app --host 0.0.0.0 --port 8000
```

### Docker (Full Stack)
```bash
docker-compose up              # Start at http://localhost:3000
docker-compose up --build      # Rebuild and start
```

## Architecture

**Full-stack animation editor** using Stable Diffusion + ComfyUI + AnimateDiff + ControlNet for character animation generation:
- **Frontend**: Svelte 5 (runes) + Vite + Pixi.js 8 canvas + TypeScript
- **Backend**: FastAPI + httpx + Pillow + websockets, async throughout
- **Deployment**: Docker multi-stage build, nginx + supervisord

### Two-Phase Generation Workflow

```
Phase 1: Base Image                Phase 2: Animation
┌─────────────────────┐           ┌──────────────────────────────┐
│ Upload image        │           │ Select motion preset         │
│   OR                │    ──→    │ AnimateDiff + ControlNet     │
│ SD txt2img generate │           │ OpenPose pose sequence       │
│   + img2img edit    │           │ Output animation frames      │
└─────────────────────┘           └──────────────────────────────┘
```

### Frontend (`frontend/src/lib/`)

**State management**: Svelte 5 runes-based modular stores (`$state`/`$derived`). Each store exports getter functions and mutation functions — no classes.

```
stores/
├── canvasStore.svelte.ts      # Canvas settings, drag/resize
├── layerStore.svelte.ts       # Layers and assets
├── boneStore.svelte.ts        # 2D skeletal animation
├── timelineStore.svelte.ts    # Timeline/keyframes
├── aiStore.svelte.ts          # Provider availability + settings
└── workflowStore.svelte.ts    # Two-phase workflow state (base image → animation)
```

**Components** organized by domain: `canvas/`, `panels/`, `timeline/`, `workflow/`, `ai/`, `export/`, `layout/`. Props use Svelte 5 style (not `export let`), events as callback props (e.g. `onselect`).

**Workflow components** (`components/workflow/`):
- `WorkflowPanel` — Left panel container, switches content by workflow phase
- `BaseImageStep` — Upload or SD txt2img generation
- `ImageEditStep` — img2img editing with denoise control
- `AnimationStep` — Motion preset selection + AnimateDiff parameters
- `AnimationProgress` — Generation progress with cancel
- `MotionPresetSelector` — Visual preset grid

**API Client** (`utils/apiClient.ts`): Centralized typed fetch wrapper at `/api/v1` base. Service layer (`services/aiService.ts`) orchestrates the two-phase workflow.

### Backend (`backend/app/`)

**Provider pattern**: Abstract `GenerationProvider` base class with factory (`provider_factory.py`). Three implementations:
- `ComfyUIProvider` — Local ComfyUI with WebSocket progress (primary)
- `ReplicateProvider` — Replicate API cloud fallback
- `RunPodProvider` — RunPod Serverless cloud fallback

**API routes** (`/api/v1`):
- `GET /health` — provider availability + capabilities
- `POST /generate/image` — Phase 1: txt2img or img2img (BackgroundTasks)
- `POST /generate/animation` — Phase 2: AnimateDiff + ControlNet
- `GET /generate/{job_id}` — poll job status
- `DELETE /generate/{job_id}` — cancel job
- `GET /motion-presets` — list available motion presets
- `GET /motion-presets/{id}` — preset details + keypoints
- `POST /images/upload` / `GET /images/{id}` — image storage
- `GET|PUT /settings` — runtime provider config

**Job storage** is in-memory (single-user deployment). Generation uses polling (frontend polls every 2s).

### ComfyUI Workflow Templates (`backend/app/workflows/`)

JSON templates for ComfyUI node graphs, with parameter injection:
- `txt2img.json` — Text-to-image generation
- `img2img.json` — Image-to-image editing
- `animatediff_controlnet.json` — AnimateDiff + ControlNet animation
- `workflow_builder.py` — Template loader + parameter injection

### Motion Preset System (`backend/app/motion_presets/`)

OpenPose COCO-18 keypoint sequences for ControlNet pose conditioning:
- `preset_manager.py` — Load presets, interpolate keypoints, render on demand
- `renderer.py` — Keypoints → pose images (PIL, black background + colored skeleton)
- `presets/{action}/metadata.json` — Name, description, default frame count
- `presets/{action}/keypoints.json` — 18-point normalized [x,y] per frame

**Available presets**: walk_cycle (8f), run_cycle (6f), idle (4f), attack (6f), jump (5f), death (4f)

## Key Conventions

- **Store pattern**: `let x = $state(...)` + `export function getX()` + `export function setX()`
- **File naming**: Components PascalCase `.svelte`, stores camelCase `.svelte.ts`, types/utils camelCase `.ts`
- **Backend config**: Pydantic `BaseSettings` loading from `.env` file
- **Workflow phases**: `idle` → `base_image` → `editing` → `animation` → `preview`

## Environment Configuration

Copy `.env.example` to `.env`. Key variables:
- `DEFAULT_PROVIDER` — `comfyui` | `replicate` | `runpod`
- `COMFYUI_BASE_URL` — Local ComfyUI instance (default: `http://localhost:8188`)
- `REPLICATE_API_TOKEN` — Replicate API token (cloud fallback)
- `RUNPOD_API_KEY` / `RUNPOD_ENDPOINT_ID` — RunPod Serverless (cloud fallback)
