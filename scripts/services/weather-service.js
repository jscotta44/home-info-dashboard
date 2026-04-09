function buildMockWeather(units) {
  const now = new Date();
  const hour = now.getHours();
  const shift = ((hour % 6) - 2) * 0.7;

  const baseF = {
    temperature: 72,
    high: 76,
    low: 63,
    feelsLike: 74
  };

  const baseC = {
    temperature: 22,
    high: 24,
    low: 17,
    feelsLike: 23
  };

  const base = units === "metric" ? baseC : baseF;

  return {
    temperature: base.temperature + shift,
    condition: "Partly Cloudy",
    high: base.high + shift,
    low: base.low + shift,
    humidity: 48,
    wind: units === "metric" ? "13 km/h NE" : "8 mph NE",
    feelsLike: base.feelsLike + shift,
    precipitationChance: 15,
    updatedAt: now
  };
}

async function fetchFromOpenMeteo(location, units) {
  if (!location || typeof location.latitude !== "number" || typeof location.longitude !== "number") {
    throw new Error("Missing coordinates for weather provider");
  }

  const tempUnit = units === "metric" ? "celsius" : "fahrenheit";
  const windUnit = units === "metric" ? "kmh" : "mph";
  const query = [
    "latitude=" + encodeURIComponent(location.latitude),
    "longitude=" + encodeURIComponent(location.longitude),
    "current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m",
    "daily=temperature_2m_max,temperature_2m_min",
    "timezone=auto",
    "temperature_unit=" + tempUnit,
    "wind_speed_unit=" + windUnit
  ].join("&");

  const url = "https://api.open-meteo.com/v1/forecast?" + query;
  const response = await fetch(url, { method: "GET" });

  if (!response.ok) {
    throw new Error("Weather request failed with status " + response.status);
  }

  const json = await response.json();

  const code = json.current && typeof json.current.weather_code === "number" ? json.current.weather_code : -1;

  return {
    temperature: json.current ? json.current.temperature_2m : NaN,
    condition: weatherCodeToLabel(code),
    high: json.daily && json.daily.temperature_2m_max ? json.daily.temperature_2m_max[0] : NaN,
    low: json.daily && json.daily.temperature_2m_min ? json.daily.temperature_2m_min[0] : NaN,
    humidity: json.current ? json.current.relative_humidity_2m : NaN,
    wind: json.current ? Math.round(json.current.wind_speed_10m) + " " + (units === "metric" ? "km/h" : "mph") : "--",
    feelsLike: json.current ? json.current.apparent_temperature : NaN,
    precipitationChance: null,
    updatedAt: new Date()
  };
}

function weatherCodeToLabel(code) {
  if (code === 0) {
    return "Clear";
  }

  if (code === 1 || code === 2) {
    return "Mostly Clear";
  }

  if (code === 3) {
    return "Overcast";
  }

  if (code === 45 || code === 48) {
    return "Fog";
  }

  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) {
    return "Rain";
  }

  if ((code >= 71 && code <= 77) || (code >= 85 && code <= 86)) {
    return "Snow";
  }

  if (code >= 95) {
    return "Storm";
  }

  return "Conditions Unavailable";
}

export function createWeatherService(weatherConfig) {
  const config = weatherConfig || {};

  async function fetchWeather() {
    if (!config.enabled) {
      return {
        ok: false,
        message: "Weather disabled",
        data: null
      };
    }

    try {
      if (config.provider === "open-meteo") {
        const liveData = await fetchFromOpenMeteo(config.location, config.units);
        return {
          ok: true,
          message: "ok",
          data: liveData
        };
      }

      const mockData = buildMockWeather(config.units);
      return {
        ok: true,
        message: "ok",
        data: mockData
      };
    } catch (error) {
      return {
        ok: false,
        message: "Weather unavailable",
        data: null,
        error: error
      };
    }
  }

  return {
    fetchWeather
  };
}
