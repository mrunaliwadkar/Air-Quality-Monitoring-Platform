/**
 * Calculates US EPA AQI for PM2.5.
 */
function calculateAqiPm25(val) {
  if (val < 0) return 0;
  // Piecewise linear breakpoints: (C_low, C_high, I_low, I_high)
  const breakpoints = [
    [0.0, 12.0, 0, 50],
    [12.1, 35.4, 51, 100],
    [35.5, 55.4, 101, 150],
    [55.5, 150.4, 151, 200],
    [150.5, 250.4, 201, 300],
    [250.5, 350.4, 301, 400],
    [350.5, 500.4, 401, 500],
  ];
  for (const [c_low, c_high, i_low, i_high] of breakpoints) {
    if (val >= c_low && val <= c_high) {
      return Math.round(((i_high - i_low) / (c_high - c_low)) * (val - c_low) + i_low);
    }
  }
  if (val > 500.4) return 500;
  return 0;
}

/**
 * Calculates US EPA AQI for PM10.
 */
function calculateAqiPm10(val) {
  if (val < 0) return 0;
  // Piecewise linear breakpoints: (C_low, C_high, I_low, I_high)
  const breakpoints = [
    [0, 54, 0, 50],
    [55, 154, 51, 100],
    [155, 254, 101, 150],
    [255, 354, 151, 200],
    [355, 424, 201, 300],
    [425, 504, 301, 400],
    [505, 604, 401, 500],
  ];
  for (const [c_low, c_high, i_low, i_high] of breakpoints) {
    if (val >= c_low && val <= c_high) {
      return Math.round(((i_high - i_low) / (c_high - c_low)) * (val - c_low) + i_low);
    }
  }
  if (val > 604) return 500;
  return 0;
}

/**
 * Calculates overall AQI from PM2.5 and PM10 values.
 */
function calculateOverallAqi(pm25, pm10) {
  const aqiPm25 = calculateAqiPm25(pm25);
  const aqiPm10 = calculateAqiPm10(pm10);
  return Math.max(aqiPm25, aqiPm10);
}

module.exports = {
  calculateAqiPm25,
  calculateAqiPm10,
  calculateOverallAqi,
};
