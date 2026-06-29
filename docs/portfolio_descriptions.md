# AeroGuard: Portfolio Project Descriptions

These project descriptions can be used on resume profiles, personal portfolios, or LinkedIn posts to showcase the engineering depth of the AeroGuard platform.

---

## 🎯 50-Word Description
AeroGuard is a professional full-stack IoT air quality monitoring platform built with React, Express, and MongoDB. It features secure telemetry ingestion, real-time WebSocket alert dispatching based on EPA and ASHRAE thresholds, and downsampled historical charts. A math-based Python simulator models complex environmental trends, diurnal cycles, and hardware sensor anomalies realistically.

---

## 🚀 100-Word Description
AeroGuard is a high-performance, full-stack IoT environmental analytics platform designed to monitor air quality in real-time. Built with a React frontend and Node.js/Express backend using npm workspaces, it ingests multi-sensor telemetry (PM2.5, PM10, CO2, temperature, and humidity) protected by secure API tokens. The platform automatically calculates EPA breakpoints and ASHRAE comfort indices, instantly dispatching threshold alerts via WebSockets. It downsamples raw readings using MongoDB aggregation pipelines to power interactive Recharts dashboards. A mathematical Python simulator generates realistic, noisy environmental datasets (diurnal rhythms, micro-events, and network dropouts) to stress-test the ingestion and logging services for production-grade reliability in any browser client.

---

## 🏆 250-Word Description
AeroGuard is an end-to-end, enterprise-grade IoT environmental monitoring and analytics platform designed to track and visualizes air quality telemetry. Structured as a clean monorepo leveraging npm workspaces, the codebase divides concerns between a responsive React 19 frontend and a decoupled, robust Node.js/Express and MongoDB/Mongoose API backend. 

The system provides complete CRUD device management and a secure telemetry ingestion pipeline. Telemetry payloads containing particulate matter (PM2.5, PM10), carbon dioxide (CO2), temperature, and relative humidity are authenticated via per-device secure tokens, validated using Joi schemas, and saved as time-series documents. On ingestion, the alert engine dynamically computes daily rolling averages to evaluate environmental parameters against US EPA air quality breakpoints and ASHRAE comfort limits, instantly dispatching warnings and critical alerts to client dashboards over WebSockets (Socket.io). 

To aggregate historical data efficiently, AeroGuard uses optimized MongoDB aggregation pipelines that downsample high-frequency telemetry into bucketed intervals (15-minute, 1-hour, 1-day) on demand. The client-side dashboard renders these downsampled streams using interactive Recharts line and bar graphs, alongside administrative tools for manual alert resolution. 

The project includes an environmental simulation suite written in Python. Using mathematical formulations, the simulator models diurnal circadian oscillations, linear drift trends (such as HVAC system degradation), Gaussian micro-spikes (like localized cooking events), macro-events (regional wildfire smoke intrusions), and hardware failures (sensor flatlining and packet drops). The platform is fully containerized using Docker and Docker Compose, and verified with integration tests using Jest and MongoDB Memory Server, making it a robust, portfolio-ready deployment package.
