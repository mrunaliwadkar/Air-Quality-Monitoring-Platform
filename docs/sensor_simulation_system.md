# Environmental Sensor Simulation System: Engineering Documentation
**Document Version:** 1.0.0  
**Author:** IoT & Data Engineering Specialist  
**Status:** Released  
**Target Platform:** Air Quality Monitoring Platform

---

## 1. Mathematical Model

To simulate environmental sensor telemetry realistically, the system models physical quantities as a combination of deterministic environmental patterns, correlations between variables, short-term autoregressive noise, activity-driven spikes, and persistent abnormal events.

A given environmental parameter $X(t)$ at time $t$ is expressed as:

$$X(t) = X_{\text{base}} + f_{\text{diurnal}}(t) + f_{\text{trend}}(t) + f_{\text{spikes}}(t) + f_{\text{anomaly}}(t) + \eta(t)$$

### 1.1 Additive Components

#### 1. Baseline ($X_{\text{base}}$)
The stationary long-term average value for the sensor variable under ideal, unpolluted, and temperate conditions.

#### 2. Diurnal Cycle ($f_{\text{diurnal}}(t)$)
Simulates natural circadian rhythms (day/night changes) caused by solar heating and human activity cycles. It is modeled using a primary 24-hour cycle and a secondary 12-hour harmonic (representing twice-daily commuter rush hours for pollutants):

$$f_{\text{diurnal}}(t) = A_1 \cos\left(\frac{2\pi(t - \phi_1)}{24}\right) + A_2 \cos\left(\frac{4\pi(t - \phi_2)}{24}\right)$$

Where:
* $A_1, A_2$ are the amplitudes of the primary and secondary cycles.
* $\phi_1, \phi_2$ are the phase shifts (times of peak values, in hours).
* $t$ is the current time of day in decimal hours.

#### 3. Linear Trend ($f_{\text{trend}}(t)$)
Models gradual long-term shifts in weather (e.g., a cold front moving in) or accumulation effects (e.g., CO2 building up in an unventilated room):

$$f_{\text{trend}}(t) = \gamma \cdot t$$

Where $\gamma$ is the drift coefficient per hour.

#### 4. Spontaneous Spikes ($f_{\text{spikes}}(t)$)
Models localized micro-events (e.g., cooking, cleaning, a vehicle idling near a window, or localized dust movement). These are modeled as Gaussian-shaped pulses:

$$f_{\text{spikes}}(t) = \sum_{i} S_i \exp\left( -\frac{(t - \tau_i)^2}{2 w_i^2} \right)$$

Where:
* $S_i$ is the peak amplitude of spike $i$.
* $\tau_i$ is the time of occurrence of the peak.
* $w_i$ represents the temporal width (duration) of the spike.

#### 5. Persistent Anomalous Events ($f_{\text{anomaly}}(t)$)
Models severe macro-events such as regional wildfires or HVAC system ventilation failures. These represent rapid transitions to a high-pollution or high-temperature state, followed by slow exponential decay once the event resolves:

$$f_{\text{anomaly}}(t) = A_{\text{anom}} \cdot \text{step}(t, t_{\text{start}}, t_{\text{end}}) \cdot \left( 1 - \exp\left(-\frac{t - t_{\text{start}}}{\tau_{\text{rise}}}\right) \right) \cdot \exp\left(-\frac{\max(0, t - t_{\text{end}})}{\tau_{\text{decay}}}\right)$$

#### 6. Autoregressive Noise ($\eta(t)$)
Physical systems display temporal continuity; measurements do not fluctuate as independent white noise. We model sensor noise as an **Autoregressive Process of Order 1 (AR(1))** to ensure short-term correlation:

$$\eta(t) = \phi \cdot \eta(t - \Delta t) + \sqrt{1 - \phi^2} \cdot \sigma_w \cdot Z_t$$

Where:
* $\phi \in [0, 1)$ is the autocorrelation coefficient (typically $0.90 \le \phi \le 0.99$ for slow-changing variables).
* $\sigma_w$ is the target stationary standard deviation of the noise.
* $Z_t \sim \mathcal{N}(0, 1)$ is standard Gaussian white noise.
* The term $\sqrt{1 - \phi^2}$ scales the noise input to guarantee that the stationary variance of $\eta(t)$ remains exactly $\sigma_w^2$ regardless of the value of $\phi$.

---

### 1.2 Cross-Variable Correlations

Sensors do not operate in isolation; physical dependencies exist between environmental variables:

1. **PM2.5 vs PM10 (Coarse vs Fine Dust)**:
   PM2.5 particles are a subset of PM10. Therefore, PM10 is modeled as a scaled function of PM2.5 with independent coarse dust noise:
   $$\text{PM10}(t) = \alpha(t) \cdot \text{PM2.5}(t) + \eta_{\text{coarse}}(t)$$
   where $\alpha(t) \approx 1.4 + 0.2 \sin(2\pi t / 24)$ represents a time-varying ratio, and PM10 is strictly bounded to be greater than PM2.5 ($\text{PM10} \ge \text{PM2.5} + 1.0$).

2. **Temperature vs Relative Humidity**:
   Relative humidity ($H$) is thermodynamically linked to temperature ($T$). As temperature rises during the day, relative humidity drops, and vice versa:
   $$H(t) = H_{\text{base}} - \beta \cdot (T(t) - T_{\text{mean}}) + \eta_H(t)$$
   where $\beta \approx 1.5 - 2.5 \% / ^\circ\text{C}$ is the temperature coefficient of humidity.

---

## 2. Data Generation Strategy

The simulation engine is designed to execute as a state-based pipeline to generate high-fidelity, minute-by-minute or hourly IoT telemetry.

```mermaid
graph TD
    A[Start: Define Simulation Window & Time Step] --> B[Initialize AR1 Noise States]
    B --> C[Compute Time-Step Variables: Hour, Day Index]
    C --> D[Evaluate Diurnal Cycles for all variables]
    D --> E[Compute Correlations: PM10 from PM2.5, Humidity from Temp]
    E --> F[Inject Spikes & Macro-Events: Wildfire, Cooking, HVAC Failure]
    F --> G[Apply Sensor Glitches: Flatlines, Outliers, Packet Loss]
    G --> H{Is Packet Lost?}
    H -- Yes --> I[Skip Recording: Network Dropout]
    H -- No --> J[Calculate AQI Sub-Indices & Overall AQI]
    J --> K[Format Telemetry JSON/CSV & Save to Database]
    K --> L[Increment Time Step]
    L --> C
```

### 2.1 State Management & Step Flow
1. **State Initialization**: Seed the AR(1) state variables ($\eta_i(0) = 0$). Set the starting timestamp.
2. **Iteration Step**: Increments the simulation clock by $\Delta t$ (e.g., 5-minute intervals).
3. **Noise Step**: Solves the AR(1) recurrence relation for each variable.
4. **Physical Physics Step**: Calculates diurnal shifts and correlates variables.
5. **Event Injector**: Checks current day index against scheduled micro/macro events and adds step changes.
6. **Sensor Hardware Simulation**:
   * *Packet Loss*: Randomly drops transmission frames to simulate network degradation.
   * *Frozen Value (Flatline)*: Holds the previous state value constant for a duration.
   * *Sensor Saturation / Spike*: Replaces valid readings with max values (e.g., $999.9$) to simulate hardware failures.
7. **Validation and Bounding**: Clamps values to physical constraints (e.g., Relative Humidity $\in [10\%, 95\%]$, $\text{PM2.5} \ge 1.0$).
8. **Sub-Index & AQI Calculation**: Executes breakpoint conversions.

---

## 3. Analytics Calculations

Historical analytics aggregations are computed on the generated data using the following mathematical formulations.

### 3.1 Simple Moving Average (SMA)
For a smoothing window of $N$ periods:

$$\text{SMA}(t) = \frac{1}{N} \sum_{i=0}^{N-1} X(t - i)$$

Used to calculate the standard 24-hour rolling average for particulate matter (PM2.5 and PM10) to determine compliance with daily EPA guidelines.

### 3.2 Exponential Moving Average (EMA)
For real-time dashboard visualization to reduce high-frequency noise while maintaining responsiveness:

$$\text{EMA}(t) = \alpha \cdot X(t) + (1 - \alpha) \cdot \text{EMA}(t - 1)$$

Where the smoothing factor $\alpha$ is:

$$\alpha = \frac{2}{N + 1}$$

### 3.3 Rolling Standard Deviation (Volatility)
Used to identify abnormal rate-of-change events (sudden transitions):

$$\sigma_{\text{rolling}}(t) = \sqrt{\frac{1}{N} \sum_{i=0}^{N-1} \left( X(t - i) - \text{SMA}(t) \right)^2}$$

### 3.4 Trend Direction (Sliding-Window Linear Regression Slope)
To predict short-term threshold breaches, a simple linear regression is calculated over a sliding window ($n$ data points):

$$\text{Slope} = \frac{n \sum (t_i \cdot X_i) - \sum t_i \sum X_i}{n \sum (t_i^2) - (\sum t_i)^2}$$

* A positive slope indicates a buildup of pollutants or heat (e.g., ventilation failure).
* A negative slope indicates dissipation or clean-up.

---

## 4. Alert Thresholds

Alerts are categorized by severity levels (Warning and Critical). Indoor comfort limits are defined by ASHRAE 55 and ASHRAE 62.1 standards, while particulate boundaries conform to US EPA limits.

| Parameter | Normal Range | Warning Threshold (Orange) | Critical Threshold (Red) | Technical Basis |
| :--- | :--- | :--- | :--- | :--- |
| **PM2.5** | $0.0 - 12.0\ \mu\text{g/m}^3$ | $> 35.4\ \mu\text{g/m}^3$ (24h avg) | $> 55.4\ \mu\text{g/m}^3$ (24h avg) | US EPA National Ambient Air Quality Standards (NAAQS) |
| **PM10** | $0.0 - 54.0\ \mu\text{g/m}^3$ | $> 154.0\ \mu\text{g/m}^3$ (24h avg) | $> 254.0\ \mu\text{g/m}^3$ (24h avg) | US EPA NAAQS standards for coarse particulates |
| **CO2** | $400 - 800\text{ ppm}$ | $> 1000\text{ ppm}$ | $> 2000\text{ ppm}$ | ASHRAE 62.1 Indoor Ventilation & OSHA limits |
| **Temperature** | $18.0 - 24.0\ ^\circ\text{C}$ | $< 18.0\ ^\circ\text{C}$ or $> 26.0\ ^\circ\text{C}$ | $< 15.0\ ^\circ\text{C}$ or $> 30.0\ ^\circ\text{C}$ | ASHRAE 55 Thermal Environmental Comfort Limits |
| **Humidity** | $30.0 - 50.0\%$ | $< 30\%$ or $> 60\%$ | $< 20\%$ or $> 75\%$ | EPA Mold Growth Prevention & respiratory comfort |

---

## 5. AQI Categorization Logic

The Air Quality Index (AQI) is calculated using the US EPA standard. The index converts raw pollutant concentrations into a uniform scale from 0 to 500.

### 5.1 EPA Breakpoint Equation
The AQI index value $I$ for a specific pollutant concentration $C$ is calculated using piecewise linear interpolation:

$$I = \frac{I_{\text{high}} - I_{\text{low}}}{C_{\text{high}} - C_{\text{low}}} \cdot (C - C_{\text{low}}) + I_{\text{low}}$$

Where:
* $C$ is the rounded pollutant concentration.
* $C_{\text{low}}, C_{\text{high}}$ are the concentration breakpoints matching the range containing $C$.
* $I_{\text{low}}, I_{\text{high}}$ are the AQI breakpoints matching the concentration range.

### 5.2 Breakpoint Tables

#### PM2.5 Breakpoints (24-Hour Average, $\mu\text{g/m}^3$)
* **0.0 – 12.0**: AQI 0 – 50 (Good)
* **12.1 – 35.4**: AQI 51 – 100 (Moderate)
* **35.5 – 55.4**: AQI 101 – 150 (Unhealthy for Sensitive Groups)
* **55.5 – 150.4**: AQI 151 – 200 (Unhealthy)
* **150.5 – 250.4**: AQI 201 – 300 (Very Unhealthy)
* **250.5 – 500.4**: AQI 301 – 500 (Hazardous)

#### PM10 Breakpoints (24-Hour Average, $\mu\text{g/m}^3$)
* **0 – 54**: AQI 0 – 50 (Good)
* **55 – 154**: AQI 51 – 100 (Moderate)
* **155 – 254**: AQI 101 – 150 (Unhealthy for Sensitive Groups)
* **255 – 354**: AQI 151 – 200 (Unhealthy)
* **355 – 424**: AQI 201 – 300 (Very Unhealthy)
* **425 – 604**: AQI 301 – 500 (Hazardous)

### 5.3 Overall AQI Formulation
The overall station Air Quality Index is determined by the maximum sub-index of the active pollutants:

$$\text{AQI}_{\text{overall}} = \max(\text{AQI}_{\text{PM2.5}}, \text{AQI}_{\text{PM10}})$$

---

## 6. Reporting Metrics

To support historical dashboards and operational reports, the system calculates the following aggregates over daily, weekly, and monthly periods.

### 6.1 Daily Summary Metrics
* **Average Concentration**: Arithmetic mean representing the baseline exposure.
* **Peak Concentration**: Maximum value recorded (identifies momentary spills/spikes).
* **Diurnal Swing**: Difference between the daily maximum and daily minimum ($X_{\text{max}} - X_{\text{min}}$).
* **Percentiles (90th/95th)**: Represents peak persistent conditions, filtering out isolated hardware sensor noise.

### 6.2 Environmental Exposure & Health Metrics
* **Exceedance Hours ($E_h$)**: The cumulative time during which a pollutant concentration exceeded safety standards:
  $$E_h = \sum_{t=1}^{T} \mathbb{I}(X_t > \theta_{\text{threshold}}) \cdot \Delta t$$
  where $\mathbb{I}$ is the indicator function and $\Delta t$ is the time step.
* **Time-Weighted Average (TWA) Exposure**:
  $$\text{TWA} = \frac{\sum (X_t \cdot \Delta t)}{\text{Total Time}}$$
* **AQI Class Distribution**: Percentage of the day spent in each of the 6 AQI categories.

### 6.3 Sensor Quality of Service (QoS) & Health Metrics
* **Telemetry Reporting Rate (Packet Success)**: Percentage of expected telemetry packets received:
  $$\text{QoS}_{\text{packet}} = \frac{N_{\text{received}}}{N_{\text{expected}}} \times 100\%$$
* **Out-of-Bounds Rate**: Percentage of readings outside physical plausibility limits (indicates hardware damage).
* **Rate-of-Change Anomalies**: Frequency of step changes that exceed thermodynamic boundaries (e.g., temperature changes $> 2.0\ ^\circ\text{C}$ in 5 minutes).

---

## 7. Sample Datasets

The simulation has been executed for 7 days at 5-minute intervals. Below are representative telemetry snippets for the simulated environmental conditions. The datasets are saved in the project directory:
* CSV Format: [sample_sensor_data.csv](file:///d:/antigravity/Air%20Quality%20Monitoring%20Platform/data/sample_sensor_data.csv)
* JSON Format: [sample_sensor_data.json](file:///d:/antigravity/Air%20Quality%20Monitoring%20Platform/data/sample_sensor_data.json)

### 7.1 Scenario 1: Normal Diurnal Cycle (Day 1)
Characterized by low particulate matter, low background CO2, and inverse temperature-humidity oscillations.

```json
[
  {
    "timestamp": "2026-06-01T00:00:00Z",
    "sensor_id": "SN-ENV-301X",
    "pm2_5": 9.5,
    "pm10": 13.3,
    "co2": 429,
    "temperature": 17.8,
    "humidity": 44.9,
    "aqi_pm25": 40,
    "aqi_pm10": 12,
    "aqi": 40,
    "status": "NORMAL"
  },
  {
    "timestamp": "2026-06-01T15:00:00Z",
    "sensor_id": "SN-ENV-301X",
    "pm2_5": 11.2,
    "pm10": 17.6,
    "co2": 448,
    "temperature": 25.4,
    "humidity": 35.8,
    "aqi_pm25": 47,
    "aqi_pm10": 16,
    "aqi": 47,
    "status": "NORMAL"
  }
]
```

### 7.2 Scenario 2: Cooking Event / Local Micro-Event (Day 3)
A sudden, high-magnitude spike in particulate matter (PM2.5/PM10) that decays rapidly over a few hours.

```json
[
  {
    "timestamp": "2026-06-03T19:15:00Z",
    "sensor_id": "SN-ENV-301X",
    "pm2_5": 129.2,
    "pm10": 194.2,
    "co2": 421,
    "temperature": 22.1,
    "humidity": 42.1,
    "aqi_pm25": 189,
    "aqi_pm10": 120,
    "aqi": 189,
    "status": "ANOMALOUS_EVENT"
  },
  {
    "timestamp": "2026-06-03T20:15:00Z",
    "sensor_id": "SN-ENV-301X",
    "pm2_5": 61.1,
    "pm10": 98.4,
    "co2": 420,
    "temperature": 21.8,
    "humidity": 42.8,
    "aqi_pm25": 154,
    "aqi_pm10": 72,
    "aqi": 154,
    "status": "ANOMALOUS_EVENT"
  }
]
```

### 7.3 Scenario 3: Wildfire Smoke Intrusion (Day 5 - Day 6)
A massive, sustained increase in PM2.5 and PM10 values pushing the overall AQI into the "Very Unhealthy" category.

```json
[
  {
    "timestamp": "2026-06-05T12:00:00Z",
    "sensor_id": "SN-ENV-301X",
    "pm2_5": 162.4,
    "pm10": 268.1,
    "co2": 435,
    "temperature": 21.3,
    "humidity": 39.8,
    "aqi_pm25": 212,
    "aqi_pm10": 157,
    "aqi": 212,
    "status": "ANOMALOUS_EVENT"
  }
]
```

### 7.4 Scenario 4: HVAC Ventilation Failure (Day 6)
Steady linear accumulation of CO2 over a 12-hour occupancy window, accompanied by a hot and humid comfort degradation, followed by rapid recovery once ventilation is restored.

```json
[
  {
    "timestamp": "2026-06-06T18:00:00Z",
    "sensor_id": "SN-ENV-301X",
    "pm2_5": 11.4,
    "pm10": 17.1,
    "co2": 1520,
    "temperature": 27.2,
    "humidity": 58.4,
    "aqi_pm25": 48,
    "aqi_pm10": 16,
    "aqi": 48,
    "status": "ANOMALOUS_EVENT"
  }
]
```

### 7.5 Scenario 5: Sensor hardware flatline and dropout (Day 4)
Telemetry shows repeated identical values, followed by transmission gaps (missing timestamps), and outlier voltage spikes.

```json
[
  {
    "timestamp": "2026-06-04T10:30:00Z",
    "sensor_id": "SN-ENV-301X",
    "pm2_5": 11.2,
    "pm10": 16.8,
    "co2": 455,
    "temperature": 22.1,
    "humidity": 42.5,
    "aqi_pm25": 47,
    "aqi_pm10": 15,
    "aqi": 47,
    "status": "ANOMALOUS_GLITCH"
  },
  {
    "timestamp": "2026-06-04T12:05:00Z",
    "sensor_id": "SN-ENV-301X",
    "pm2_5": 999.9,
    "pm10": 1500.0,
    "co2": 5000,
    "temperature": 21.2,
    "humidity": 40.5,
    "aqi_pm25": 500,
    "aqi_pm10": 500,
    "aqi": 500,
    "status": "ANOMALOUS_GLITCH"
  }
]
```
