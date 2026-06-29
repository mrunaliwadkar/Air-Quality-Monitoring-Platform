# Visual Assets Capture Plan & Naming Convention

This document provides a technical specification and roadmap for capturing visual assets for the **AeroGuard: Air Quality Monitoring Platform**. These assets will populate the user-facing documentation, developer guides, repository homepages, portfolio presentations, and professional posts.

---

## 1. Directory Structure & Naming Conventions

All assets are standardized as compressed `.png` (or `.webp` for web-optimized delivery) and organized under the `/docs/images/` path.

```text
/docs/
└── images/
    ├── auth-login.png
    ├── auth-register.png
    ├── dashboard-full.png
    ├── widget-aqi-gauge.png
    ├── widget-metrics-cards.png
    ├── widget-realtime-chart.png
    ├── device-manager-list.png
    ├── alerts-active.png
    ├── analytics-composer-chart.png
    ├── analytics-filters.png
    └── dashboard-mobile.png
```

---

## 2. Complete Screenshot Capture Plan

Below is the capture specification for the 11 key screenshots required for a professional project showcase.

### 1. Login Page
* **Target File**: [Login.tsx](file:///d:/antigravity/Air%20Quality%20Monitoring%20Platform/client/src/pages/Login.tsx)
* **Page URL**: `/login`
* **Browser Size**: `1440x900px` (Desktop)
* **Required Seed Data**: None required (fields populated with placeholder text: email `you@example.com`, password `••••••••`).
* **UI State**: Light/Dark mode toggled to Dark. The glassmorphic card container is centered with ambient background glowing blobs in the top-left (primary/20) and bottom-right (indigo-500/10). Focus on the "Sign In" button hovering state.
* **Caption**: *"Glassmorphic authentication portal showcasing AeroGuard session entrance."*

### 2. Register Page
* **Target File**: [Register.tsx](file:///d:/antigravity/Air%20Quality%20Monitoring%20Platform/client/src/pages/Register.tsx)
* **Page URL**: `/register`
* **Browser Size**: `1440x900px` (Desktop)
* **Required Seed Data**: None required.
* **UI State**: Dark mode. Registration fields empty to showcase text placeholders. Create Account button should show gradient from sky-400 to indigo-500.
* **Caption**: *"User registration form with strict client-side validations for password integrity."*

### 3. Dashboard Overview
* **Target File**: [Dashboard.tsx](file:///d:/antigravity/Air%20Quality%20Monitoring%20Platform/client/src/pages/Dashboard.tsx)
* **Page URL**: `/`
* **Browser Size**: `1920x1080px` (Widescreen Desktop)
* **Required Seed Data**:
  * Active device registered (e.g. `SN-ENV-301X`, Display Name: `Conference Room East`).
  * Live sensor simulator active, sending healthy telemetry packet (e.g., AQI: `42` [Good], PM2.5: `12.5 µg/m³`, PM10: `22.4 µg/m³`, CO₂: `420 ppm`, Temp: `21.5°C`, Humidity: `48%`).
  * Real-time telemetry buffer populated with at least 30 consecutive points to feed the AreaChart.
  * No active alerts (to show the "All Clear" status).
* **UI State**: Sidebar active route highlighted. Header displaying "Telemetry Dashboard" and "Live Sync" connected status indicator.
* **Caption**: *"AeroGuard main dashboard representing live environment streaming, circular AQI visualization, metrics cards, and a dual-axis buffer graph."*

### 4. AQI Gauge
* **Target File**: [Dashboard.tsx](file:///d:/antigravity/Air%20Quality%20Monitoring%20Platform/client/src/pages/Dashboard.tsx#L281-L330)
* **Page URL**: `/` (Component Zoom / Crop)
* **Browser Size**: `500x500px`
* **Required Seed Data**:
  * Live sensor data packet with moderate/elevated AQI to show color transition: e.g. AQI = `125` (label: `Unhealthy for Sensitive`, indicator color: Orange `#F97316`, bg: `bg-orange-500/10`).
* **UI State**: Circular progress indicator highlighting the corresponding stroke-dashoffset on the radius arc. Centered large font value and threshold severity badge.
* **Caption**: *"Circular progress gauge mapping AQI scale to standard US EPA colors dynamically."*

### 5. Live Metrics Cards
* **Target File**: [Dashboard.tsx](file:///d:/antigravity/Air%20Quality%20Monitoring%20Platform/client/src/pages/Dashboard.tsx#L332-L471)
* **Page URL**: `/` (Component Zoom / Crop)
* **Browser Size**: `900x450px`
* **Required Seed Data**:
  * Simulating threshold breaches:
    * `pm25` = `42.5 µg/m³` (exceeds threshold `35.4`).
    * `co2` = `1150 ppm` (exceeds threshold `1000.0`).
  * Connection state: `isConnected = true` (Sync status card shows pulsing green dot with "ONLINE").
* **UI State**: Soft-red glowing borders and tinted crimson backgrounds on PM2.5 and CO2 cards, displaying the violation state. Healthy cards remain standard border.
* **Caption**: *"Component grid representing live telemetries with conditional formatting triggering warning glows on safe limit violations."*

### 6. Real-Time Chart
* **Target File**: [Dashboard.tsx](file:///d:/antigravity/Air%20Quality%20Monitoring%20Platform/client/src/pages/Dashboard.tsx#L474-L564)
* **Page URL**: `/` (Component Zoom / Crop)
* **Browser Size**: `900x500px`
* **Required Seed Data**:
  * Telemetry buffer with 50 data points, showing variance peaks/troughs.
* **UI State**: Interactive tooltip visible by hovering the cursor over a peak in the chart area, detailing the specific timestamp, AQI index, and CO₂ concentration.
* **Caption**: *"Real-Time Ingestion Analytics AreaChart plotting the live memory buffer with separate axes for AQI index and CO₂ content."*

### 7. Device Manager
* **Target File**: [DeviceManager.tsx](file:///d:/antigravity/Air%20Quality%20Monitoring%20Platform/client/src/pages/DeviceManager.tsx)
* **Page URL**: `/devices`
* **Browser Size**: `1920x1080px` (Widescreen Desktop)
* **Required Seed Data**:
  * 3 registered nodes showing different operational states:
    1. `SN-ENV-301X` (Name: "Conference Room East", Status: `active`)
    2. `SN-ENV-302Y` (Name: "Warehouse Loading Bay", Status: `maintenance`)
    3. `SN-ENV-303Z` (Name: "Server Room A", Status: `inactive`)
* **UI State**: "Devices" active route highlighted in the sidebar. One device card has the secret ingestion key toggled to visible (X-Device-Token). Another card should have the "Configure Thresholds" configure modal overlay active in the center.
* **Caption**: *"Device Manager grid showcasing node monitoring, security ingestion tokens, and threshold configuration overlays."*

### 8. Alert Management
* **Target File**: [Alerts.tsx](file:///d:/antigravity/Air%20Quality%20Monitoring%20Platform/client/src/pages/Alerts.tsx)
* **Page URL**: `/alerts`
* **Browser Size**: `1920x1080px`
* **Required Seed Data**:
  * Multi-device incident logs:
    1. An active critical PM2.5 violation from device `SN-ENV-302Y` (value `56.2 µg/m³`).
    2. An active warning CO2 violation from device `SN-ENV-301X` (value `1210 ppm`).
* **UI State**: "Alerts Center" active route highlighted. Tab selection on "Active Incidents". Incident listing cards display warning icons, custom warning limits, severity badges, and the green action button "Resolve Incident".
* **Caption**: *"Alerts Incident Center highlighting warning lists and administrative resolution controls."*

### 9. Analytics Dashboard
* **Target File**: [Analytics.tsx](file:///d:/antigravity/Air%20Quality%20Monitoring%20Platform/client/src/pages/Analytics.tsx)
* **Page URL**: `/analytics`
* **Browser Size**: `1920x1080px`
* **Required Seed Data**:
  * Downsampled reading records spanning 7 Days in the database.
  * Selected options: Node = `SN-ENV-301X`, Historical Window = `7d` (7 Days), Interval = `1h` (1 Hour).
* **UI State**: "Analytics" active route highlighted. Composed chart fully populated displaying three lines: AQI Average (Area curve), CO₂ Average (Line), and Temperature Average (Line). Legend showing keys.
* **Caption**: *"Historical Analytics view demonstrating time-window downsampling, CSV exports, and multi-metric corelations."*

### 10. Historical Trends
* **Target File**: [Analytics.tsx](file:///d:/antigravity/Air%20Quality%20Monitoring%20Platform/client/src/pages/Analytics.tsx#L231-L349)
* **Page URL**: `/analytics` (Component Zoom / Crop)
* **Browser Size**: `1000x550px`
* **Required Seed Data**:
  * Downsampled data for 30 Days with daily sampling intervals, highlighting significant shifts and average limits.
* **UI State**: Hover state active on a specific day, demonstrating tooltips with detailed averages for all 6 metrics (AQI, PM2.5, PM10, CO2, Temp, Humidity).
* **Caption**: *"30-day downsampled analytical visualization detailing historical trends."*

### 11. Mobile Responsive View
* **Target File**: [PageShell.tsx](file:///d:/antigravity/Air%20Quality%20Monitoring%20Platform/client/src/components/layout/PageShell.tsx) / [Dashboard.tsx](file:///d:/antigravity/Air%20Quality%20Monitoring%20Platform/client/src/pages/Dashboard.tsx)
* **Page URL**: `/`
* **Browser Size**: `375x812px` (Mobile Screen - iPhone XS height)
* **Required Seed Data**: Same as Dashboard Overview.
* **UI State**: Sidebar collapsed into responsive toggle drawers. Grid elements (AQI gauge, metrics cards, chart widget) collapsed into a single column.
* **Caption**: *"Mobile responsiveness demonstrating adaptive layouts and viewport optimization."*

---

## 3. README Image Placement Guide

To build a professional repository homepage, place these screenshots in strategic sections of [README.md](file:///d:/antigravity/Air%20Quality%20Monitoring%20Platform/client/README.md) to maximize readability.

### Hero Header
* **Image**: `dashboard-full.png`
* **Placement**: Immediately below the main title `# AeroGuard - Air Quality Monitoring Platform`.
* **Markdown Code**:
  ```markdown
  # AeroGuard - Air Quality Monitoring Platform

  ![AeroGuard Dashboard Hero](docs/images/dashboard-full.png)
  ```

### Authentication / Verification Flow
* **Images**: `auth-login.png` / `auth-register.png`
* **Placement**: Inside the "Getting Started" or "Usage Guide" section under a collapsed `<details>` tab to preserve document flow.
* **Markdown Code**:
  ```markdown
  ### Access Control
  <details>
    <summary>View Authentication Screens</summary>
    
    | Sign In | Sign Up |
    |---|---|
    | ![Sign In](docs/images/auth-login.png) | ![Sign Up](docs/images/auth-register.png) |
  </details>
  ```

### Real-Time Telemetry & Alerting
* **Images**: `widget-aqi-gauge.png`, `widget-metrics-cards.png`, `alerts-active.png`
* **Placement**: In the "Key Features" section under "Real-Time Telemetry" and "Incident Center".
* **Markdown Code**:
  ```markdown
  ### Key Features

  #### 1. Ingestion Telemetry
  The main dashboard parses high-frequency sensor readings, updating metrics widgets and the AQI gauge immediately.
  
  ![AQI Gauge and Metrics Details](docs/images/widget-metrics-cards.png)
  
  #### 2. Live Incident Alerts
  When telemetry metrics breach custom safe-limit thresholds, a soft-red warning border highlights the offending card, and an anomaly log is created in the alerts center.
  
  ![Active Alert Incidents](docs/images/alerts-active.png)
  ```

### Advanced Historical Reporting
* **Image**: `analytics-composer-chart.png`
* **Placement**: Under the "Analytics & Downsampling" section, describing how database engines process high-frequency read streams.
* **Markdown Code**:
  ```markdown
  #### 3. Time-Series Downsampling & Historical Reporting
  For long-term monitoring, the server downsamples telemetry readings to 15-minute, hourly, or daily intervals.
  
  ![Historical Analytics Chart](docs/images/analytics-composer-chart.png)
  ```

### Mobile Optimization
* **Image**: `dashboard-mobile.png`
* **Placement**: At the bottom of the "Features" list to validate mobile support.
* **Markdown Code**:
  ```markdown
  #### 4. Responsive Layout
  Designed for desktop and mobile viewports.
  
  <p align="center">
    <img src="docs/images/dashboard-mobile.png" width="350" alt="Mobile Dashboard" />
  </p>
  ```

---

## 4. Visual Storytelling Sequence

For portfolio presentations and GitHub readmes, arrange the visuals in a logical sequence to tell a cohesive product story.

```mermaid
graph TD
    A["1. The Problem<br>Unseen environmental hazards / complex telemetry data"] --> B["2. Monitoring<br>Live dashboard, gauges, and status sync"]
    B --> C["3. Alerts<br>Anomaly detection and incident management logs"]
    C --> D["4. Analytics<br>Downsampled historical trends and csv reports"]
    D --> E["5. Architecture<br>IoT device tokens, REST APIs, and WebSockets"]
```

### Step 1: The Problem (The Trigger)
* **Visual Representation**: `auth-login.png` or `device-manager-list.png` (focusing on an empty state or maintenance state).
* **Narrative**: Industrial spaces, laboratories, and server rooms require strict environmental control, yet telemetry data is often trapped in localized log files without real-time visualization or warning triggers.

### Step 2: Real-Time Monitoring (The Solution)
* **Visual Representation**: `dashboard-full.png` alongside focused crops of `widget-aqi-gauge.png`.
* **Narrative**: AeroGuard acts as a centralized visual gateway. WebSockets stream telemetry packages to update custom-colored widgets and a high-frequency circular AQI gauge, giving immediate visibility.

### Step 3: Anomaly & Alert Management (The Response)
* **Visual Representation**: `widget-metrics-cards.png` (with warning glows) and `alerts-active.png`.
* **Narrative**: If parameters exceed safety thresholds (e.g. CO2 exceeding 1000 ppm), the client UI immediately highlights the specific metric and registers an incident in the Alert Center. Administrators can review anomalies and log a resolution event directly.

### Step 4: Long-Term Analytics (The Trend)
* **Visual Representation**: `analytics-composer-chart.png` with `analytics-filters.png`.
* **Narrative**: Temporary fluctuations are separated from long-term trends. By downsampling time-series readings, administrators can track weekly or monthly averages (AQI, CO2, Temp) on a double-axis ComposedChart, isolating system-wide degradation or improvements and exporting raw datasets to CSV.

### Step 5: System Architecture & Provisioning (The Core)
* **Visual Representation**: Ingestion token section from `device-manager-list.png` and a Mermaid system architecture diagram.
* **Narrative**: To secure ingestion channels, devices register inside the Device Manager, generating unique API keys (`X-Device-Token`) used to sign environmental payload transmissions.

---

## 5. Distribution Matrix: Maximum Impact Channel Selection

Use this guide to determine which assets to deploy across various channels.

| Platform / Channel | Key Media Assets | Target Audience | Primary Focus | Best Practices |
| :--- | :--- | :--- | :--- | :--- |
| **GitHub README.md** | `dashboard-full.png`<br>`widget-metrics-cards.png`<br>`alerts-active.png`<br>`analytics-composer-chart.png` | Open Source Developers, System Architects | Technical depth, feature list, developer onboarding | Use relative links, add alt tags, group secondary screens inside details tags. |
| **GitHub Project Page** | `dashboard-full.png` (as repository social preview image) | General Visitors, Recruiters | Clean first-impression, visual validation | 1280x640px dimension, dark-themed hero visual. |
| **Portfolio Showcase** | All screenshots, plus structured walkthrough descriptions | Engineering Managers, Potential Clients | Software engineering problem solving, UI polish | Embed animations or GIFs showing WebSocket changes. Use interactive carousels. |
| **LinkedIn Project Post** | `dashboard-full.png`<br>`alerts-active.png`<br>`dashboard-mobile.png` | Professional Network, Tech Recruiters | UX design, technical stack completion, impact | Use a PDF carousel or a structured text post with attached graphics. |

---

## 6. Portfolio Showcase Recommendations

To elevate your project showcase beyond a basic README, incorporate these premium elements:

1. **Simulated Live Stream Mockups**:
   * Instead of static pngs, capture **GIFs** or **MP4 videos** of the dashboard updating live. Highlight the transition when the simulator switches from healthy metrics to warning states (showing the real-time card outline transition to red).
2. **Architecture Diagram Integration**:
   * Include a high-quality database-to-client flowchart showing telemetry transit:
     `Simulated Sensor Node` ──[HTTP Post with Key]──> `Express API` ──[Mongoose Save]──> `MongoDB` ──[Socket.io Broadcast]──> `React Client` (triggering dashboard re-renders).
3. **Downsampling Demonstration**:
   * Include side-by-side snippets comparing the raw high-frequency JSON payload with the downsampled hourly metrics returned by the MongoDB aggregation pipeline. This highlights technical expertise in data engineering.
