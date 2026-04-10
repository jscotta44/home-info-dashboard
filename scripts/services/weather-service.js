function buildMockWeather(units) {
  const now = new Date();
  const hour = now.getHours();
  const shift = ((hour % 6) - 2) * 0.7;
  const windUnit = units === "metric" ? "kmh" : "mph";
  const hourly = buildMockHourly(now, windUnit);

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
    weatherCode: 2,
    high: base.high + shift,
    low: base.low + shift,
    humidity: 48,
    wind: units === "metric" ? "13 km/h NE" : "8 mph NE",
    windSpeed: units === "metric" ? 13 : 8,
    windGust: units === "metric" ? 19 : 12,
    windSpeedKts: units === "metric" ? 7 : 7,
    windGustKts: units === "metric" ? 10 : 10,
    feelsLike: base.feelsLike + shift,
    precipitationChance: 15,
    hourly: hourly,
    updatedAt: now
  };
}

function buildMockHourly(now, windUnit) {
  const time = [];
  const windSpeed = [];
  const windGust = [];
  const weatherCode = [];
  const precipitationChance = [];
  const baseHour = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 6, 0, 0, 0);

  for (let i = 0; i < 16; i += 1) {
    const ts = new Date(baseHour.getTime() + i * 60 * 60 * 1000);
    const bias = Math.sin(i / 2.1) * 1.6;
    const speedKts = 7.5 + bias;
    const gustKts = speedKts + 2.4 + Math.abs(Math.cos(i / 2.7));
    const speed = windUnit === "kmh" ? speedKts / 0.539957 : speedKts / 0.868976;
    const gust = windUnit === "kmh" ? gustKts / 0.539957 : gustKts / 0.868976;

    time.push(formatLocalHourTimestamp(ts));
    windSpeed.push(Math.max(0, Math.round(speed * 10) / 10));
    windGust.push(Math.max(0, Math.round(gust * 10) / 10));
    weatherCode.push(i >= 11 && i <= 12 ? 3 : 2);
    precipitationChance.push(i >= 13 ? 28 : 12);
  }

  return {
    time: time,
    windSpeed: windSpeed,
    windGust: windGust,
    weatherCode: weatherCode,
    precipitationChance: precipitationChance,
    windUnit: windUnit
  };
}

function formatLocalHourTimestamp(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  const hour = String(date.getHours()).padStart(2, "0");
  return year + "-" + month + "-" + day + "T" + hour + ":00";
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
    "current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,wind_gusts_10m",
    "hourly=weather_code,wind_speed_10m,wind_gusts_10m,precipitation_probability",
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
    weatherCode: code,
    high: json.daily && json.daily.temperature_2m_max ? json.daily.temperature_2m_max[0] : NaN,
    low: json.daily && json.daily.temperature_2m_min ? json.daily.temperature_2m_min[0] : NaN,
    humidity: json.current ? json.current.relative_humidity_2m : NaN,
    windSpeed: json.current ? json.current.wind_speed_10m : NaN,
    windGust: json.current ? json.current.wind_gusts_10m : NaN,
    wind: json.current ? Math.round(json.current.wind_speed_10m) + " " + (units === "metric" ? "km/h" : "mph") : "--",
    feelsLike: json.current ? json.current.apparent_temperature : NaN,
    precipitationChance:
      json.hourly &&
      Array.isArray(json.hourly.precipitation_probability) &&
      json.hourly.precipitation_probability.length > 0
        ? Number(json.hourly.precipitation_probability[0])
        : null,
    hourly: {
      time: json.hourly && Array.isArray(json.hourly.time) ? json.hourly.time : [],
      windSpeed:
        json.hourly && Array.isArray(json.hourly.wind_speed_10m) ? json.hourly.wind_speed_10m : [],
      windGust:
        json.hourly && Array.isArray(json.hourly.wind_gusts_10m) ? json.hourly.wind_gusts_10m : [],
      weatherCode: json.hourly && Array.isArray(json.hourly.weather_code) ? json.hourly.weather_code : [],
      precipitationChance:
        json.hourly && Array.isArray(json.hourly.precipitation_probability)
          ? json.hourly.precipitation_probability
          : [],
      windUnit: units === "metric" ? "kmh" : "mph"
    },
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
