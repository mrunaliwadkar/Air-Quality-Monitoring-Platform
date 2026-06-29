import csv
import json
import math
import random
from datetime import datetime, timedelta

# Constants for Sensor Baseline & Ranges
BASELINES = {
    "pm2_5": 10.0,       # ug/m^3
    "pm10": 15.0,        # ug/m^3
    "co2": 420.0,        # ppm (outdoor background is ~410-420)
    "temperature": 21.0, # C
    "humidity": 45.0     # %
}

# Standard deviations for the AR(1) processes
NOISE_SIGMAS = {
    "pm2_5": 1.2,
    "pm10": 1.8,
    "co2": 8.0,
    "temperature": 0.15,
    "humidity": 0.5
}

# Autoregressive coefficients (temporal correlation)
PHI_COEFFS = {
    "pm2_5": 0.95,
    "pm10": 0.95,
    "co2": 0.98,
    "temperature": 0.99,
    "humidity": 0.99
}

def calculate_aqi_pm2_5(val):
    """Calculates US EPA AQI for PM2.5."""
    if val < 0:
        return 0
    # Piecewise linear breakpoints: (C_low, C_high, I_low, I_high)
    breakpoints = [
        (0.0, 12.0, 0, 50),
        (12.1, 35.4, 51, 100),
        (35.5, 55.4, 101, 150),
        (55.5, 150.4, 151, 200),
        (150.5, 250.4, 201, 300),
        (250.5, 350.4, 301, 400),
        (350.5, 500.4, 401, 500)
    ]
    for c_low, c_high, i_low, i_high in breakpoints:
        if c_low <= val <= c_high:
            return round(((i_high - i_low) / (c_high - c_low)) * (val - c_low) + i_low)
    # Out of bounds fallback
    if val > 500.4:
        return 500
    return 0

def calculate_aqi_pm10(val):
    """Calculates US EPA AQI for PM10."""
    if val < 0:
        return 0
    # Piecewise linear breakpoints: (C_low, C_high, I_low, I_high)
    breakpoints = [
        (0, 54, 0, 50),
        (55, 154, 51, 100),
        (155, 254, 101, 150),
        (255, 354, 151, 200),
        (355, 424, 201, 300),
        (425, 504, 301, 400),
        (505, 604, 401, 500)
    ]
    for c_low, c_high, i_low, i_high in breakpoints:
        if c_low <= val <= c_high:
            return round(((i_high - i_low) / (c_high - c_low)) * (val - c_low) + i_low)
    if val > 604:
        return 500
    return 0

def generate_telemetry(days=7, interval_minutes=5):
    """
    Generates a realistic telemetry dataset for a single air quality sensor station.
    Includes diurnal cycles, variables correlation, temporal dependency (AR(1)),
    rush-hour spikes, micro-events (cooking/cleaning), macro-events (wildfire), 
    and sensor glitches.
    """
    start_time = datetime(2026, 6, 1, 0, 0, 0)
    total_steps = int((days * 24 * 60) / interval_minutes)
    
    # Initialize AR(1) state variables (noise components)
    noise_states = {k: 0.0 for k in BASELINES.keys()}
    
    dataset = []
    
    for step in range(total_steps):
        current_time = start_time + timedelta(minutes=step * interval_minutes)
        hour = current_time.hour + current_time.minute / 60.0
        day_of_week = current_time.weekday()
        day_idx = step * interval_minutes / (24 * 60.0) # Continuous day counter
        
        # 1. Update Noise States using AR(1) processes
        for key in BASELINES.keys():
            phi = PHI_COEFFS[key]
            sigma_w = NOISE_SIGMAS[key]
            z = random.gauss(0.0, 1.0)
            # Scaling ensures the stationary variance is sigma_w^2
            noise_states[key] = phi * noise_states[key] + math.sqrt(1 - phi**2) * sigma_w * z

        # 2. Diurnal Cycles
        # Temperature: Peak at 15:00 (3 PM), low at 06:00 (6 AM)
        temp_diurnal = 4.5 * math.cos(2 * math.pi * (hour - 15.0) / 24.0)
        # Humidity: Inversely correlated with temperature. Peak at 06:00, low at 15:00
        hum_diurnal = 12.0 * math.cos(2 * math.pi * (hour - 6.0) / 24.0)
        # CO2: Baseline higher during the day due to human activities (work hours 08:00 - 18:00)
        co2_diurnal = 35.0 * (1.0 + math.sin(2 * math.pi * (hour - 9.0) / 24.0)) if day_of_week < 5 else 10.0
        # PM2.5 Diurnal: Peaks during morning (08:00) and evening (18:00) traffic rush hours
        pm2_5_diurnal = 3.0 * (math.exp(-((hour - 8.0)**2) / 2.0) + math.exp(-((hour - 18.0)**2) / 3.0))

        # 3. Correlation Modeling
        # PM10 is strongly correlated with PM2.5 (PM2.5 is a subset of PM10)
        # PM10 baseline is roughly 1.5x of PM2.5, with some independent coarse dust variation
        pm10_correlation_factor = 1.4 + 0.2 * math.sin(2 * math.pi * hour / 24.0)
        
        # 4. Abnormal and Persistent Events (Macro-events)
        wildfire_factor = 0.0
        hvac_failure_co2 = 0.0
        hvac_failure_temp = 0.0
        hvac_failure_hum = 0.0
        
        # Day 3: A local micro-event (cooking/burning toast) in the evening
        # Starts at 19:15, decays over 3 hours
        cooking_spike = 0.0
        if 2.0 <= day_idx < 3.0:
            # Check if current time matches cooking window
            t_event_start = 2.0 + 19.25/24.0 # Day 3, 19:15
            if day_idx >= t_event_start:
                dt_hours = (day_idx - t_event_start) * 24.0
                cooking_spike = 120.0 * math.exp(-dt_hours / 0.8) # sharp rise, decay with half-life ~35 mins
        
        # Days 5 and 6: Wildfire smoke incident (Macro-event)
        # Sudden rise in PM levels starting at Day 5, 08:00 AM, persisting for 36 hours, then decaying
        if 4.0 <= day_idx < 6.5:
            t_wildfire_start = 4.0 + 8.0/24.0 # Day 5, 08:00
            if day_idx >= t_wildfire_start:
                dt_hours = (day_idx - t_wildfire_start) * 24.0
                if dt_hours <= 36.0:
                    # Gradual build up to full severity in 4 hours, then plateau
                    wildfire_factor = 180.0 * (1.0 - math.exp(-dt_hours / 4.0))
                else:
                    # Dissipation phase after 36 hours
                    dt_decay = dt_hours - 36.0
                    wildfire_factor = 180.0 * math.exp(-dt_decay / 12.0)

        # Day 6: Indoor HVAC Failure (CO2 accumulation)
        # Starts on Day 6, 09:00 AM, when office occupies, and continues till Day 6, 21:00
        if 5.0 <= day_idx < 6.0:
            t_hvac_start = 5.0 + 9.0/24.0 # Day 6, 09:00
            t_hvac_end = 5.0 + 21.0/24.0   # Day 6, 21:00
            if t_hvac_start <= day_idx < t_hvac_end:
                dt_hours = (day_idx - t_hvac_start) * 24.0
                # Linear accumulation of CO2 as fresh air is not recycled
                hvac_failure_co2 = 120.0 * dt_hours
                # Heat accumulation (room gets warmer and stuffier)
                hvac_failure_temp = 0.4 * dt_hours
                hvac_failure_hum = 1.2 * dt_hours
            elif day_idx >= t_hvac_end:
                # Post event decay (HVAC fixed at 21:00)
                dt_decay = (day_idx - t_hvac_end) * 24.0
                hvac_failure_co2 = 1440.0 * math.exp(-dt_decay / 1.5) # decays back to base in ~5 hrs
                hvac_failure_temp = 4.8 * math.exp(-dt_decay / 2.0)
                hvac_failure_hum = 14.4 * math.exp(-dt_decay / 2.0)

        # 5. Assemble Values
        temp_val = BASELINES["temperature"] + temp_diurnal + noise_states["temperature"] + hvac_failure_temp
        hum_val = BASELINES["humidity"] + hum_diurnal + noise_states["humidity"] + hvac_failure_hum
        
        # Keep humidity bounded between 0% and 100%
        hum_val = max(10.0, min(95.0, hum_val))
        
        co2_val = BASELINES["co2"] + co2_diurnal + noise_states["co2"] + hvac_failure_co2
        
        pm2_5_val = BASELINES["pm2_5"] + pm2_5_diurnal + noise_states["pm2_5"] + cooking_spike + wildfire_factor
        pm2_5_val = max(1.0, pm2_5_val) # PM cannot be negative or zero realistically
        
        pm10_val = pm2_5_val * pm10_correlation_factor + noise_states["pm10"] + (cooking_spike * 0.4)
        pm10_val = max(pm2_5_val + 1.0, pm10_val) # PM10 must be strictly greater than PM2.5

        # 6. Apply Sensor Glitches (Anomalies)
        # Day 4: Sensor connection issues (Flatlines, high spikes, and packet loss)
        # Between 10:00 AM and 13:00 PM
        is_glitched = False
        is_packet_lost = False
        
        if 3.0 <= day_idx < 4.0:
            t_glitch_start = 3.0 + 10.0/24.0
            t_glitch_end = 3.0 + 13.0/24.0
            if t_glitch_start <= day_idx <= t_glitch_end:
                # 3 different anomalies in this window
                # Hour 10-11: Data Flatline (frozen reading)
                if hour < 11.0:
                    # Freeze values to the reading at 10:00 AM
                    temp_val, hum_val, co2_val, pm2_5_val, pm10_val = 22.1, 42.5, 455.0, 11.2, 16.8
                    is_glitched = True
                # Hour 11-12: Packet Loss (no sensor reports)
                elif hour < 12.0:
                    is_packet_lost = True
                # Hour 12-13: Random Outlier Spikes (electrical noise)
                else:
                    if random.random() < 0.15: # 15% chance of severe spike
                        pm2_5_val = 999.9
                        pm10_val = 1500.0
                        co2_val = 5000.0
                        is_glitched = True

        if is_packet_lost:
            continue # Skip writing this telemetry entry (simulating network dropout)

        # 7. Calculate AQI Sub-Indices and Overall AQI
        aqi_pm25 = calculate_aqi_pm2_5(pm2_5_val)
        aqi_pm10 = calculate_aqi_pm10(pm10_val)
        aqi_overall = max(aqi_pm25, aqi_pm10)
        
        # Round final physical variables for sensor resolution
        temp_val = round(temp_val, 1)
        hum_val = round(hum_val, 1)
        co2_val = int(round(co2_val))
        pm2_5_val = round(pm2_5_val, 1)
        pm10_val = round(pm10_val, 1)
        
        dataset.append({
            "timestamp": current_time.isoformat() + "Z",
            "sensor_id": "SN-ENV-301X",
            "pm2_5": pm2_5_val,
            "pm10": pm10_val,
            "co2": co2_val,
            "temperature": temp_val,
            "humidity": hum_val,
            "aqi_pm25": aqi_pm25,
            "aqi_pm10": aqi_pm10,
            "aqi": aqi_overall,
            "status": "ANOMALOUS_GLITCH" if is_glitched else ("ANOMALOUS_EVENT" if (wildfire_factor > 10.0 or hvac_failure_co2 > 100.0 or cooking_spike > 20.0) else "NORMAL")
        })
        
    return dataset

def save_datasets(data):
    """Saves the generated dataset to CSV and JSON formats."""
    # Write CSV
    csv_file = "d:/antigravity/Air Quality Monitoring Platform/data/sample_sensor_data.csv"
    keys = data[0].keys()
    with open(csv_file, mode="w", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=keys)
        writer.writeheader()
        writer.writerows(data)
        
    # Write JSON
    json_file = "d:/antigravity/Air Quality Monitoring Platform/data/sample_sensor_data.json"
    with open(json_file, mode="w") as f:
        json.dump(data, f, indent=2)

if __name__ == "__main__":
    import os
    os.makedirs("d:/antigravity/Air Quality Monitoring Platform/data", exist_ok=True)
    print("Generating telemetry data...")
    telemetry_data = generate_telemetry(days=7, interval_minutes=5)
    print(f"Generated {len(telemetry_data)} sensor telemetry reports.")
    save_datasets(telemetry_data)
    print("Datasets saved successfully.")
