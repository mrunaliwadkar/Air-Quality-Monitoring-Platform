# AeroGuard Release Notes - Version 1.0.0 (v1.0)

We are proud to announce the initial release of **AeroGuard** (Version 1.0.0), a complete, production-ready, full-stack IoT Air Quality Monitoring & Analytics Platform. 

AeroGuard is built from the ground up using modern web frameworks and math-based simulation models to offer real-time telemetry, responsive visualizations, and automated alert dispatch.

---

## 🚀 Key Features

This initial release introduces the following core capabilities:

### 📡 Telemetry Ingestion & Validation
*   **Secure Device API Keys**: Telemetry endpoints are protected by per-device authentication tokens (`X-Device-Token`).
*   **Joi Payload Validation**: Automatic validation of environmental variables (PM2.5, PM10, CO2, Temperature, and Humidity) to ensure sensor accuracy and filter bad requests.
*   **Time-Series Storage**: Chronological tracking of raw readings in MongoDB via Mongoose.

### ⚠️ WebSocket Alerts Dispatch
*   **EPA Breakpoint Calculations**: The backend dynamically evaluates 24-hour rolling averages to trigger warning and critical alerts based on US EPA breakpoints.
*   **ASHRAE Comfort Thresholds**: Real-time evaluation of indoor comfort variables (CO2, Temperature, and Humidity) conforming to ASHRAE 55 and ASHRAE 62.1 standards.
*   **Active Alert Broadcasts**: Emits instant notifications to client dashboards via Socket.io during threshold breaches.
*   **Alerts Manager**: Interactive logs enabling administrators to audit and manually resolve active alerts.

### 📊 Historical Analytics Engine
*   **Statistical Summaries**: Retrieves averages, peaks, diurnal swings, and 90th/95th percentiles.
*   **MongoDB Aggregation Downsampling**: Dynamically aggregates high-frequency data into bucketed intervals (15-minute, 1-hour, 1-day) for historical charts, reducing network load.
*   **Recharts Data Visualizations**: Clean, responsive, interactive charts tracking multi-pollutant graphs on the frontend.

### 🐍 Telemetry Simulation System
*   **Python Simulation Engine**: An environmental simulator modeled on mathematical circadian diurnal rhythms, linear trend drift (HVAC failure), rush-hour commute profiles, localized micro-spikes (cooking events), macro-events (wildfire smoke), and hardware noise (sensor flatlining and packet drops).
*   **Automated Seeding**: Seeding tool that cleans databases, registers defaults, runs the Python simulator, saves files in JSON/CSV formats, and populates MongoDB with 2,016 telemetry entries and historical alerts.

---

## 🛠️ Infrastructure & Verification

*   **Docker Containerization**: Includes multi-stage Dockerfiles for the React app (served via Nginx) and Express API server, as well as a preconfigured `docker-compose.yml` that boots the database, server, and client.
*   **npm Workspaces**: Managed in a monorepo setup, allowing developers to install dependencies across client and server with a single `npm run install:all` command.
*   **Integration Tests**: Includes automated Jest integration tests covering the complete Express router layer, Mongoose models, and alert validations.

---

## ⚠️ Notes & Known Issues

*   **Initial Test Run Timeout**: The Jest test suite uses `mongodb-memory-server` to run tests against a temporary database. On the first run, the test runner will automatically download a MongoDB binary (~480MB). Depending on network speed, this may exceed Jest's default 5-second hook timeout.
    *   *Workaround*: If this happens, run the test runner again once the download is complete or configure a higher timeout value in the test suite hook.
*   **Screenshots Section**: The `README.md` file currently contains placeholder graphics for the dashboard and analytics view, which will be updated with live deployment screenshots.
