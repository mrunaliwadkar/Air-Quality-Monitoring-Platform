# AeroGuard: Air Quality Monitoring & Analytics Platform

AeroGuard is a portfolio-ready, enterprise-grade IoT environmental monitoring and analytics platform. Built as an Express and React monorepo using npm workspaces, it ingests real-time sensor telemetry, evaluates air quality thresholds against EPA and ASHRAE guidelines, fires instant WebSocket alert notifications, and compiles downsampled trend metrics for interactive visualizations.

The platform includes a mathematical environmental sensor simulator that generates realistic sensor readings, simulating phenomena such as diurnal cycles, peak commute spikes, wildfire smoke intrusions, HVAC failures, and sensor malfunctions (flatlines/dropouts).

---

## 📖 Table of Contents
1. [Key Features](#-key-features)
2. [System Architecture](#%EF%B8%8F-system-architecture)
3. [Technology Stack](#-technology-stack)
4. [Folder Structure](#-folder-structure)
5. [Installation & Setup](#-installation--setup)
6. [Database Seeding & Telemetry Simulation](#-database-seeding--telemetry-simulation)
7. [API Overview](#-api-overview)
8. [Screenshots](#-screenshots)
9. [Future Improvements](#-future-improvements)
10. [License & Author](#-license--author)

---

## ✨ Key Features

*   **Real-Time Ingestion**: Robust JSON telemetry ingestion protected by per-device secure API tokens. Includes schema validation via Joi.
*   **Threshold Alerts**: Multi-level warning and critical alert system mapping raw particulate values (PM2.5, PM10) to EPA Breakpoints and comfort parameters (CO2, Temperature, Humidity) to ASHRAE 55/62.1 standards.
*   **WebSockets Alerts**: Instant notification system broadcasting active alerts from backend ingestion services to connected dashboards.
*   **Analytics Engine**: Dynamic time-series downsampling into intervals (15m, 1h, 1d) using MongoDB aggregation pipelines, alongside statistical summaries (average, peak, diurnal swing).
*   **Mathematical Simulator**: High-fidelity Python simulator modeling environmental telemetry via diurnal cycle calculations, cross-variable correlation, and AR(1) short-term autoregressive noise.
*   **Responsive UI**: Modern dashboard built with Tailwind CSS and Lucide React featuring real-time charts (Recharts), device status manager, and active alert resolution controls.

---

## 🛠️ System Architecture

AeroGuard uses a decoupled microservices-ready architecture within a single monorepo:

```mermaid
graph TD
    Sim[Python Sensor Simulator] -->|HTTPS POST + Ingestion Token| Ingest[Express Telemetry Ingestion Endpoint]
    Ingest -->|Joi Validator Middleware| Valid[Valid Payload]
    Valid -->|Mongoose Save| DB[(MongoDB Time-Series / Readings)]
    Valid -->|Alert Evaluation Service| AlertService[Alert Service]
    AlertService -->|Threshold Breach?| AlertDB[(Alert Database)]
    AlertService -->|Socket.io Broadcast| ClientWS[React Client WS Alert Listener]
    ClientWS -->|Toast Alert + UI Update| UI[Dashboard Interface]
    
    UI -->|HTTPS Request| ExpressAPI[Express REST Endpoints]
    ExpressAPI -->|Aggregation Pipeline| DB
```

### Key Subsystems:
1.  **Backend (Express / Mongoose)**: Decoupled Controller-Service-Repository architecture. Handled in `server/`.
2.  **Frontend (React / Vite)**: Single Page Application powered by Context API, custom hooks, and Tailwind CSS. Handled in `client/`.
3.  **Sensor Simulator (Python)**: Mathematical model of sensor telemetry that outputs JSON/CSV formats and seeds the database. Handled in `scripts/`.

---

## 💻 Technology Stack

*   **Frontend**: React 19 (TypeScript), Vite, Tailwind CSS, Recharts, Socket.io-client, Lucide Icons.
*   **Backend**: Node.js, Express, MongoDB & Mongoose, Socket.io, Joi (validation), bcryptjs (auth), jsonwebtoken.
*   **Testing & CI**: Jest, Supertest, MongoDB Memory Server.
*   **Simulator**: Python 3.x (Standard Libraries: math, csv, json, random, datetime).
*   **Containerization**: Docker, Docker Compose (multi-container configuration).

---

## 📂 Folder Structure

```
Air Quality Monitoring Platform/
├── client/                     # Frontend SPA React codebase
│   ├── src/
│   │   ├── components/         # Reusable layouts (Header, Sidebar, PageShell)
│   │   ├── context/            # Auth and Socket state management
│   │   ├── pages/              # Views (Dashboard, Analytics, Device Manager, Alerts)
│   │   ├── types/              # TS definitions
│   │   ├── App.tsx             # Main router & page structure
│   │   └── index.css           # Global styles & Tailwind config
│   ├── Dockerfile
│   └── package.json
├── server/                     # Express API Backend
│   ├── src/
│   │   ├── config/             # DB & Socket configuration
│   │   ├── controllers/        # Route logic handlers
│   │   ├── middlewares/        # Auth guards, validation, error handler
│   │   ├── models/             # Mongoose schemas (User, Device, Reading, Alert)
│   │   ├── routes/             # REST route mapping
│   │   ├── services/           # Core business logic (Alerts, Analytics)
│   │   ├── tests/              # API Integration tests
│   │   └── dev-server.js       # Starts local in-memory Mongo test DB
│   ├── Dockerfile
│   └── package.json
├── scripts/                    # Utilities and simulator scripts
│   ├── sensor_simulator.py     # Generates realistic environmental telemetry
│   ├── seed.js                 # Populates database with simulated telemetry
│   └── check-db.js             # Basic DB status verification script
├── data/                       # Cached simulation outputs (CSV & JSON)
├── docs/                       # Technical design specs and API contracts
│   ├── openapi.json            # Swagger/OpenAPI v3 schema contract
│   └── sensor_simulation_system.md # Mathematical simulator specification
├── docker-compose.yml          # Local multi-container deployment configuration
└── package.json                # Root workspaces project config
```

---

## 🚀 Installation & Setup

### Prerequisites
*   [Node.js (v18.x or v20.x)](https://nodejs.org/)
*   [MongoDB (v6.x or newer)](https://www.mongodb.com/) (Optional: Only if running server locally without the in-memory database server)
*   [Python (3.x)](https://www.python.org/) (Required for running the telemetry simulator)

---

### Local Development Setup

1.  **Clone the Repository**:
    ```bash
    git clone https://github.com/your-username/air-quality-monitoring-platform.git
    cd "Air Quality Monitoring Platform"
    ```

2.  **Install Monorepo Dependencies**:
    Install all dependencies across the frontend, backend, and root workspace using the root workspace wrapper:
    ```bash
    npm run install:all
    ```
    *Note: If NPM complains about React 19 vs peer conflicts, run with `--legacy-peer-deps`.*

3.  **Environment Variables Configuration**:
    Create a `.env` file inside the `server/` directory:
    ```bash
    cp server/.env.example server/.env   # Create if it doesn't exist
    ```
    Configure the file with the following variables:
    ```env
    PORT=5000
    NODE_ENV=development
    MONGODB_URI=mongodb://127.0.0.1:27017/air-quality-monitoring
    JWT_SECRET=super-secret-key-air-quality-2026-internship-portfolio-project
    JWT_EXPIRES_IN=7d
    ```

---

### Running the Services

#### Option A: Running with In-Memory MongoDB (Recommended for Quick Testing)
This starts the backend with a dynamically generated MongoDB database (using `mongodb-memory-server`), which does not require a local MongoDB server installation.

1.  **Start Backend with In-Memory DB**:
    ```bash
    npm run dev:mem --prefix server
    ```
2.  **Seed the Data**:
    In a new terminal window, seed the in-memory database with simulated readings:
    ```bash
    npm run seed
    ```
3.  **Start Frontend**:
    ```bash
    npm run dev:client
    ```

---

#### Option B: Running with a Local MongoDB Instance
1.  **Ensure MongoDB is active** on `mongodb://127.0.0.1:27017`.
2.  **Start Backend**:
    ```bash
    npm run dev:server
    ```
3.  **Seed the Local Database**:
    ```bash
    npm run seed
    ```
4.  **Start Frontend**:
    ```bash
    npm run dev:client
    ```

---

#### Option C: Concurrently Start Frontend & Backend (Local Mongo)
You can launch both frontend and backend concurrently in one terminal shell:
```bash
npm run dev
```

---

#### Option D: Docker Compose Containerization
To spin up the entire application stack (MongoDB container, Backend Server container, Nginx Front-end container) inside a production-like environment:
```bash
docker-compose up --build
```
*   **React Dashboard**: Access at [http://localhost:8080](http://localhost:8080)
*   **Express API Server**: Access at [http://localhost:5000/api/v1](http://localhost:5000/api/v1)

---

## 📈 Database Seeding & Telemetry Simulation

The telemetry dataset matches a real 7-day environmental telemetry simulation (recorded at 5-minute intervals) which is managed through `scripts/sensor_simulator.py`.

### Running the Simulator Alone
You can trigger the standalone telemetry simulator directly:
```bash
python scripts/sensor_simulator.py
```
This saves datasets to `data/sample_sensor_data.json` and `data/sample_sensor_data.csv`.

### Seeding the App Database
The database seeding utility (`npm run seed`) automates:
1.  Running the simulator to generate the latest sample data.
2.  Clearing existing collections in the target MongoDB database.
3.  Registering a default administrator user (`admin@aeroguard.com` / `Password123`).
4.  Registering a default sensor device (`SN-ENV-301X`, located in Conference Room East, token: `sec_tok_snenv301x`).
5.  Ingesting 2,016 chronological telemetry entries into the readings database.
6.  Evaluating alert thresholds for all raw data, generating historical alert items, and marking older logs as resolved.

---

## 🔌 API Overview

All API request bodies expect JSON. Path prefix is `/api/v1`.

### 🔐 Authentication

| Method | Endpoint | Description | Auth Required |
| :--- | :--- | :--- | :--- |
| **POST** | `/auth/register` | Register a new administrator user. | None |
| **POST** | `/auth/login` | Authenticate administrator user and retrieve JWT. | None |

### 📟 Device Management

| Method | Endpoint | Description | Auth Required |
| :--- | :--- | :--- | :--- |
| **POST** | `/devices` | Register a new device node. Returns secret API key. | JWT (Bearer) |
| **GET** | `/devices` | List all devices belonging to the user. | JWT (Bearer) |

### 📥 Telemetry Ingestion

| Method | Endpoint | Description | Headers |
| :--- | :--- | :--- | :--- |
| **POST** | `/ingest` | Ingest sensor data payload (PM2.5, PM10, CO2, Temp, Hum). | `X-Device-Token` |

### 📊 Metrics & Analytics

| Method | Endpoint | Description | Auth Required |
| :--- | :--- | :--- | :--- |
| **GET** | `/metrics/:deviceId` | Retrieve chronological readings for a device. Query params: `range=24h/7d/30d`. | JWT (Bearer) |
| **GET** | `/analytics/:deviceId/summary` | Get statistical summary: mean, max, diurnal swing, percentiles. | JWT (Bearer) |
| **GET** | `/analytics/:deviceId/trends` | Downsampled time-series data for charting. Query params: `range`, `interval=15m/1h/1d`. | JWT (Bearer) |

### ⚠️ Alerts Manager

| Method | Endpoint | Description | Auth Required |
| :--- | :--- | :--- | :--- |
| **GET** | `/alerts` | Query active and resolved alert logs. Query param: `resolved=true/false`. | JWT (Bearer) |
| **PATCH** | `/alerts/:alertId/resolve` | Mark an active alert incident as manually resolved. | JWT (Bearer) |

---

## 🖼️ Screenshots

> [!NOTE]
> High-quality screenshots of the working AeroGuard Web Dashboard, historical analytics charts, and active alert logs will be placed here prior to release.

| Live Dashboard View | Historical Analytics Charts |
| :---: | :---: |
| *(Placeholder: Live Dashboard Map & Current Readout)* | *(Placeholder: 7-day pollutant line charts & downsampled grids)* |

---

## 🔮 Future Improvements

1.  **Auto-resolution Engine**: Implement automatic resolving of alerts once readings remain below thresholds for a continuous 30-minute cooling window.
2.  **Interactive Alert Webhooks**: Integrate Slack, Microsoft Teams, or email notification integrations inside `alert.service.js`.
3.  **Advanced Geolocation Clustering**: Add Mapbox or Leaflet coordinates view on the React dashboard for monitoring wide-area city sensor deployment node clusters.
4.  **Hardware Ingestion Testing**: Dockerized broker integration using an MQTT (Eclipse Mosquitto) queue to ingest live ESP32 micro-telemetry payloads.

---

## 📄 License & Author

### License
This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

### Author
Designed and maintained by an IoT & Full-Stack Data Engineer. For comments, issues, or contributions, please open a pull request or submit a ticket.
