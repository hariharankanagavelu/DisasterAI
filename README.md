# DisasterAI — Agentic AI-Powered Disaster Assessment and Emergency Response System

> **From Disaster Images to Intelligent Emergency Decisions.**

DisasterAI is a full-stack emergency intelligence command-centre prototype built with **React, Vite, Tailwind CSS, React Leaflet, Node.js, Express, and Google Gemini (`@google/genai`)**. It analyses satellite, UAV/drone, and ground disaster imagery through a **five-stage coordinated Agentic AI pipeline** to identify visible objects and infrastructure damage, integrate optional or EXIF geographic coordinates with OpenStreetMap context, prioritise affected zones, generate explainable decision-support recommendations, and export structured **CSV** and **GeoJSON** reports.

> **Decision-Support Safeguard:** DisasterAI is a human-in-the-loop decision-support prototype. It never fabricates AI outputs when the Gemini API fails, never invents real-world coordinates from image pixels, never claims 10-metre positional accuracy without ground-truth validation, never claims people are trapped or injured from ambiguous visual evidence, and requires human verification before any real-world action.

---

## Architecture Overview

### 5-Stage Coordinated Agentic Workflow

```text
Image Upload ─▶ Agent 1: Image Intelligence ─▶ Agent 2: Damage Assessment ─▶ Agent 3: Geospatial Intelligence ─▶ Agent 4: Risk Prioritisation ─▶ Agent 5: Emergency Response Planning ─▶ Final Report
```

1. **Agent 1 — Image Intelligence Agent** (`server/agents/agent1ImageIntelligence.js`): Uses Gemini multimodal vision with structured JSON output to detect disaster type, visible objects (with normalized bounding boxes), buildings, vehicles, distinguishable people, flooded zones, infrastructure damage, blocked roads, confidence, uncertainty, and per-finding evidence.
2. **Agent 2 — Damage Assessment Agent** (`server/agents/agent2DamageAssessment.js`): Evaluates visible infrastructure damage conservatively (`low`, `moderate`, `high`, or `unknown`) with explicit visual evidence and limitations.
3. **Agent 3 — Geospatial Intelligence Agent** (`server/agents/agent3GeospatialIntelligence.js`): Resolves `USER_SUPPLIED` or `EXIF_METADATA` coordinates (distinguishing them from `UNAVAILABLE`), queries real nearby emergency facilities (hospitals, clinics, fire stations, police) and named roads via the **OpenStreetMap Overpass API**, and avoids guessing coordinates from pixels.
4. **Agent 4 — Risk Prioritisation Agent** (`server/agents/agent4RiskPrioritisation.js`): Combines damage observations and geospatial context to rank affected locations, justify priority scores, and highlight missing information.
5. **Agent 5 — Emergency Response Planning Agent** (`server/agents/agent5EmergencyResponse.js`): Produces explainable resource categories, access concerns (`UNVERIFIED_FIELD_CONFIRMATION_REQUIRED`), and a mandatory human verification checklist.

---

## Project Structure

```text
disaster-ai/
├── server/
│   ├── index.js                 # Express app, CORS, error handling
│   ├── routes/apiRoutes.js      # REST & streaming endpoints
│   ├── controllers/             # Analysis & export controllers
│   ├── agents/                  # 5 specialized agents + orchestrator
│   ├── services/                # Gemini SDK & Overpass OSM integration
│   ├── utils/                   # Validation, EXIF/multer handling, geo, CSV/GeoJSON
│   ├── .env.example
│   └── package.json
├── src/
│   ├── components/              # Sidebar, TopNav, StatCards, Charts, Uploader, Map, Pipeline, Exports
│   ├── pages/                   # 7 Command Centre views
│   ├── hooks/                   # Central workspace state
│   ├── services/                # Backend REST & NDJSON stream client
│   ├── data/                    # Clearly labelled DEMO DATA scenarios
│   ├── utils/                   # Formatting & download helpers
│   ├── App.jsx
│   ├── App.css
│   ├── index.css
│   └── main.jsx
├── .env.example
├── package.json
├── tailwind.config.js
└── vite.config.js
```

---

## Installation & Execution

### 1. Prerequisites
- **Node.js** v18+ (tested on Node v24)
- A **Google Gemini API Key** from Google AI Studio

### 2. Install Dependencies
```bash
# Install root/frontend dependencies
npm install

# Install backend server dependencies
cd server
npm install
cd ..
```

### 3. Configure Environment Variables
Edit `server/.env` (created from `server/.env.example`):
```env
PORT=5000
CLIENT_ORIGIN=http://localhost:5173
GEMINI_API_KEY=your_actual_gemini_api_key
GEMINI_MODEL=gemini-2.5-flash
MAX_UPLOAD_MB=10
OVERPASS_TIMEOUT_MS=8000
```
> Keep `GEMINI_API_KEY` exclusively in `server/.env`. Never expose it in frontend code.

### 4. Run the Application
Run both the Vite frontend (`http://localhost:5173`) and Express backend (`http://localhost:5000`) concurrently:
```bash
npm run dev
```

Or run them separately:
```bash
# Terminal 1 - Backend
npm run server

# Terminal 2 - Frontend
npm run client
```

### 5. Build Frontend for Production
```bash
npm run build
```

---

## REST API Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Backend health & Gemini API configuration status |
| `POST` | `/api/analyze` | Multipart image upload + full 5-agent JSON response |
| `POST` | `/api/analyze/stream` | Multipart image upload + real-time NDJSON stage stream |
| `POST` | `/api/agents/run` | Re-run downstream agents (Stages 3–5) from structured outputs |
| `POST` | `/api/location/analyze` | Attach/update manual lat/lng and re-run geospatial & response stages |
| `POST` | `/api/recommendations` | Generate Agent 5 emergency response recommendations |
| `POST` | `/api/export/csv` | Export structured observations to CSV |
| `POST` | `/api/export/geojson` | Export georeferenced records to GeoJSON `FeatureCollection` |

---

## Demonstration Mode

DisasterAI includes a **Sample Demonstration Mode** (`DEMO DATA`) toggle in the top navigation bar and Settings page so judges can explore the entire dashboard, interactive map, 5-agent pipeline inspector, emergency verification workflow, and CSV/GeoJSON exports without an uploaded image. Demo records are strictly isolated from Live AI records and prominently tagged `DEMO DATA`.
