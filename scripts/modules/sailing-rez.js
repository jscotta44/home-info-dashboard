const VERDICTS = {
  GREAT: "Great for Beginner Sailing",
  GOOD: "Good, but Watch Conditions",
  NOT_IDEAL: "Not Ideal for a Beginner",
  ASHORE: "Stay Ashore"
};

export function createSailingRezModule(options) {
  const config = options || {};
  const weatherService = config.weatherService;

  let rootEl = null;
  let verdictEl = null;
  let explanationEl = null;
  let valueEls = {};
  let refreshTimerId = null;

  function render(container) {
    rootEl = document.createElement("section");
    rootEl.className = "module module-panel module-sailing";
    rootEl.setAttribute("aria-label", "Sailing recommendation panel");

    if (typeof config.onActivate === "function") {
      rootEl.classList.add("module--interactive");
      rootEl.setAttribute("role", "button");
      rootEl.setAttribute("tabindex", "0");
      rootEl.setAttribute("aria-label", config.activateLabel || "Open sailing page");
      rootEl.addEventListener("click", config.onActivate);
      rootEl.addEventListener("keydown", function onKeyDown(event) {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          config.onActivate(event);
        }
      });
    }

    const title = document.createElement("div");
    title.className = "module-panel__title";
    title.textContent = config.title || "Sailing on the Rez";
    rootEl.appendChild(title);

    const subtitle = document.createElement("div");
    subtitle.className = "module-sailing__subtitle";
    subtitle.textContent = config.subtitle || "Beginner Helmsman · Pleasure Sailing";
    rootEl.appendChild(subtitle);

    verdictEl = document.createElement("div");
    verdictEl.className = "module-sailing__verdict";
    rootEl.appendChild(verdictEl);

    explanationEl = document.createElement("div");
    explanationEl.className = "module-sailing__explanation";
    rootEl.appendChild(explanationEl);

    const body = document.createElement("div");
    body.className = "module-panel__body module-sailing__body";

    valueEls.wind = addRow(body, "Wind", "--");
    valueEls.gusts = addRow(body, "Gusts", "--");
    valueEls.water = addRow(body, "Water", "--");
    valueEls.storms = addRow(body, "Storms", "--");
    valueEls.bestWindow = addRow(body, "Best Window", "--");

    rootEl.appendChild(body);
    container.appendChild(rootEl);
  }

  function addRow(parent, labelText, valueText) {
    const row = document.createElement("div");
    row.className = "module-panel__row";

    const label = document.createElement("span");
    label.className = "module-panel__label";
    label.textContent = labelText;

    const value = document.createElement("span");
    value.className = "module-panel__value";
    value.textContent = valueText;

    row.appendChild(label);
    row.appendChild(value);
    parent.appendChild(row);

    return value;
  }

  function setDecision(decision) {
    const verdict = decision && decision.verdict ? decision.verdict : VERDICTS.ASHORE;
    const explanation =
      decision && decision.explanation ? decision.explanation : "Conditions are not beginner-friendly right now.";
    const stateClass = verdictToClass(verdict);
    const supporting = (decision && decision.supporting) || {};

    verdictEl.textContent = verdict;
    verdictEl.className = "module-sailing__verdict " + stateClass;
    explanationEl.textContent = explanation;

    valueEls.wind.textContent = supporting.wind || "--";
    valueEls.gusts.textContent = supporting.gusts || "--";
    valueEls.water.textContent = supporting.water || "--";
    valueEls.storms.textContent = supporting.storms || "--";
    valueEls.bestWindow.textContent = supporting.bestWindow || "None today";
  }

  function setUnavailable(message) {
    setDecision({
      verdict: VERDICTS.ASHORE,
      explanation: message || "Weather data unavailable. Use caution and recheck before heading out.",
      supporting: {
        wind: "--",
        gusts: "--",
        water: "--",
        storms: "Unknown",
        bestWindow: "None today"
      }
    });
  }

  async function refresh() {
    if (!weatherService || typeof weatherService.fetchWeather !== "function") {
      setUnavailable("Weather data unavailable.");
      return;
    }

    const result = await weatherService.fetchWeather();

    if (!result || !result.ok || !result.data) {
      setUnavailable("Weather data unavailable.");
      return;
    }

    setDecision(buildDecision(result.data, config.units));
  }

  function start() {
    stop();

    if (!config.enabled) {
      setUnavailable("Weather is disabled.");
      return;
    }

    refresh();

    const refreshMinutes = Number(config.refreshIntervalMinutes) || 15;
    refreshTimerId = window.setInterval(function onInterval() {
      refresh();
    }, refreshMinutes * 60 * 1000);
  }

  function stop() {
    if (refreshTimerId !== null) {
      window.clearInterval(refreshTimerId);
      refreshTimerId = null;
    }
  }

  return {
    render,
    start,
    stop,
    refresh
  };
}

function buildDecision(weather, fallbackUnits) {
  const windKts = resolveWindKnots(weather, fallbackUnits);
  const gustKts = resolveGustKnots(weather, windKts, fallbackUnits);
  const gustDelta = gustKts - windKts;
  const stormRisk = deriveStormRisk(weather);
  const water = deriveWaterState(windKts, gustKts);
  const bestWindow = pickBestWindow(weather, fallbackUnits);

  let verdict = VERDICTS.NOT_IDEAL;
  let explanation = "Usable in spots, but not very forgiving for a new helm.";

  if (stormRisk.level === "high") {
    verdict = VERDICTS.ASHORE;
    explanation = "Storm risk or squalls make this a poor beginner day.";
  } else if (windKts < 4) {
    verdict = VERDICTS.NOT_IDEAL;
    explanation = "Very light wind may leave long lulls and difficult steering practice.";
  } else if (windKts >= 6 && windKts <= 11 && gustKts <= 14 && gustDelta <= 4 && stormRisk.level === "low") {
    verdict = VERDICTS.GREAT;
    explanation = "Steady breeze and light chop.";
  } else if (
    windKts >= 5 &&
    windKts <= 13 &&
    gustKts <= 17 &&
    gustDelta <= 6 &&
    stormRisk.level !== "high"
  ) {
    verdict = VERDICTS.GOOD;
    explanation = "Workable wind, but gusts may make the helm less forgiving.";
  } else if (
    windKts > 16 ||
    gustKts > 22 ||
    gustDelta > 9 ||
    stormRisk.level === "medium" ||
    water === "Choppy"
  ) {
    verdict = VERDICTS.ASHORE;
    explanation = "Wind, chop, or weather risk is too demanding for a beginner outing.";
  } else {
    verdict = VERDICTS.NOT_IDEAL;
    explanation = "Conditions are manageable for experts, but not beginner-friendly.";
  }

  return {
    verdict: verdict,
    explanation: explanation,
    supporting: {
      wind: formatKnots(windKts),
      gusts: formatKnots(gustKts),
      water: water,
      storms: stormRisk.label,
      bestWindow: bestWindow
    }
  };
}

function resolveWindKnots(weather, fallbackUnits) {
  if (typeof weather.windSpeedKts === "number") {
    return safeKnots(weather.windSpeedKts);
  }

  if (typeof weather.windSpeed === "number") {
    const sourceUnit = fallbackUnits === "metric" ? "kmh" : "mph";
    return safeKnots(speedToKnots(weather.windSpeed, sourceUnit));
  }

  const parsed = parseSpeed(weather.wind);
  if (parsed) {
    return safeKnots(speedToKnots(parsed.value, parsed.unit));
  }

  return 0;
}

function resolveGustKnots(weather, windKts, fallbackUnits) {
  if (typeof weather.windGustKts === "number") {
    return safeKnots(weather.windGustKts);
  }

  if (typeof weather.windGust === "number") {
    const sourceUnit = fallbackUnits === "metric" ? "kmh" : "mph";
    return safeKnots(speedToKnots(weather.windGust, sourceUnit));
  }

  const parsed = parseSpeed(weather.windGustText || "");
  if (parsed) {
    return safeKnots(speedToKnots(parsed.value, parsed.unit));
  }

  const estimated = windKts + estimateGustDelta(weather.condition);
  return safeKnots(estimated);
}

function estimateGustDelta(condition) {
  const normalized = String(condition || "").toLowerCase();

  if (normalized.indexOf("storm") !== -1 || normalized.indexOf("thunder") !== -1) {
    return 10;
  }

  if (normalized.indexOf("rain") !== -1 || normalized.indexOf("showers") !== -1) {
    return 6;
  }

  if (normalized.indexOf("overcast") !== -1 || normalized.indexOf("cloud") !== -1) {
    return 4;
  }

  return 3;
}

function deriveWaterState(windKts, gustKts) {
  const effective = Math.max(windKts, gustKts - 2);

  if (effective <= 8) {
    return "Light chop";
  }

  if (effective <= 12) {
    return "Moderate chop";
  }

  if (effective <= 16) {
    return "Building chop";
  }

  return "Choppy";
}

function deriveStormRisk(weather) {
  const code = typeof weather.weatherCode === "number" ? weather.weatherCode : -1;
  const condition = String(weather.condition || "").toLowerCase();
  const precipChance = Number(weather.precipitationChance);

  if (
    code >= 95 ||
    condition.indexOf("storm") !== -1 ||
    condition.indexOf("thunder") !== -1 ||
    precipChance >= 65
  ) {
    return {
      level: "high",
      label: "Storm risk today"
    };
  }

  if (
    (code >= 80 && code <= 82) ||
    (code >= 51 && code <= 67) ||
    condition.indexOf("rain") !== -1 ||
    precipChance >= 35
  ) {
    return {
      level: "medium",
      label: "Chance of showers or storms"
    };
  }

  return {
    level: "low",
    label: "None expected"
  };
}

function pickBestWindow(weather, fallbackUnits) {
  const hourly = weather && weather.hourly;

  if (
    !hourly ||
    !Array.isArray(hourly.time) ||
    !Array.isArray(hourly.windSpeed) ||
    hourly.time.length === 0 ||
    hourly.windSpeed.length === 0
  ) {
    return "None today";
  }

  const now = new Date();
  const todayY = now.getFullYear();
  const todayM = now.getMonth();
  const todayD = now.getDate();
  const candidates = [];
  const length = Math.min(hourly.time.length, hourly.windSpeed.length);

  for (let i = 0; i < length; i += 1) {
    const time = new Date(hourly.time[i]);
    if (
      time.getFullYear() !== todayY ||
      time.getMonth() !== todayM ||
      time.getDate() !== todayD ||
      time.getHours() < 7 ||
      time.getHours() > 19
    ) {
      continue;
    }

    const windRaw = Number(hourly.windSpeed[i]);
    const gustRaw =
      hourly.windGust && typeof hourly.windGust[i] !== "undefined" ? Number(hourly.windGust[i]) : windRaw + 4;
    const code = hourly.weatherCode && typeof hourly.weatherCode[i] === "number" ? hourly.weatherCode[i] : -1;
    const precip =
      hourly.precipitationChance && typeof hourly.precipitationChance[i] !== "undefined"
        ? Number(hourly.precipitationChance[i])
        : 0;

    const sourceUnit = detectSourceUnit(hourly.windUnit, fallbackUnits);
    const windKts = safeKnots(speedToKnots(windRaw, sourceUnit));
    const gustKts = safeKnots(speedToKnots(gustRaw, sourceUnit));
    const score = scoreHour(windKts, gustKts, code, precip);

    candidates.push({
      time: time,
      score: score
    });
  }

  if (candidates.length === 0) {
    return "None today";
  }

  let bestStart = -1;
  let bestEnd = -1;
  let bestAvg = -Infinity;

  for (let start = 0; start < candidates.length; start += 1) {
    for (let end = start; end < candidates.length && end <= start + 2; end += 1) {
      if (!isContiguous(candidates, start, end)) {
        break;
      }

      let sum = 0;
      let minScore = Infinity;

      for (let i = start; i <= end; i += 1) {
        sum += candidates[i].score;
        if (candidates[i].score < minScore) {
          minScore = candidates[i].score;
        }
      }

      const avg = sum / (end - start + 1);
      if (minScore >= 55 && avg > bestAvg) {
        bestAvg = avg;
        bestStart = start;
        bestEnd = end;
      }
    }
  }

  if (bestStart === -1 || bestEnd === -1) {
    return "None today";
  }

  const startTime = candidates[bestStart].time;
  const endTime = new Date(candidates[bestEnd].time.getTime());
  endTime.setHours(endTime.getHours() + 1);

  return formatWindow(startTime, endTime);
}

function scoreHour(windKts, gustKts, weatherCode, precipChance) {
  let score = 100;
  const gustDelta = gustKts - windKts;

  if (windKts < 4) {
    score -= 35;
  } else if (windKts < 6) {
    score -= 15;
  } else if (windKts > 13 && windKts <= 16) {
    score -= 20;
  } else if (windKts > 16) {
    score -= 45;
  }

  if (gustDelta > 4 && gustDelta <= 6) {
    score -= 14;
  } else if (gustDelta > 6 && gustDelta <= 9) {
    score -= 26;
  } else if (gustDelta > 9) {
    score -= 40;
  }

  if (gustKts > 18) {
    score -= 25;
  }

  if (weatherCode >= 95) {
    score -= 80;
  } else if ((weatherCode >= 80 && weatherCode <= 82) || (weatherCode >= 51 && weatherCode <= 67)) {
    score -= 20;
  }

  if (precipChance >= 35 && precipChance < 60) {
    score -= 20;
  } else if (precipChance >= 60) {
    score -= 45;
  }

  return score;
}

function isContiguous(candidates, start, end) {
  for (let i = start; i < end; i += 1) {
    const current = candidates[i].time.getTime();
    const next = candidates[i + 1].time.getTime();
    if (next - current !== 60 * 60 * 1000) {
      return false;
    }
  }

  return true;
}

function formatWindow(start, end) {
  if (!(start instanceof Date) || !(end instanceof Date)) {
    return "None today";
  }

  const startLabel = formatHour(start);
  const endLabel = formatHour(end);
  return startLabel + "\u2013" + endLabel;
}

function formatHour(date) {
  return date.toLocaleTimeString([], {
    hour: "numeric"
  });
}

function formatKnots(value) {
  return Math.round(safeKnots(value)) + " kt";
}

function verdictToClass(verdict) {
  if (verdict === VERDICTS.GREAT) {
    return "is-great";
  }

  if (verdict === VERDICTS.GOOD) {
    return "is-good";
  }

  if (verdict === VERDICTS.NOT_IDEAL) {
    return "is-not-ideal";
  }

  return "is-ashore";
}

function parseSpeed(input) {
  const text = String(input || "").toLowerCase();
  const match = text.match(/(\d+(\.\d+)?)/);

  if (!match) {
    return null;
  }

  let unit = "kt";
  if (text.indexOf("km/h") !== -1 || text.indexOf("kmh") !== -1) {
    unit = "kmh";
  } else if (text.indexOf("mph") !== -1) {
    unit = "mph";
  } else if (text.indexOf("kt") !== -1 || text.indexOf("knot") !== -1) {
    unit = "kt";
  }

  return {
    value: Number(match[1]),
    unit: unit
  };
}

function detectSourceUnit(hourlyUnit, fallbackUnits) {
  const unit = String(hourlyUnit || "").toLowerCase();
  if (unit === "kmh" || unit === "km/h") {
    return "kmh";
  }
  if (unit === "mph") {
    return "mph";
  }
  if (unit === "kt" || unit === "kts" || unit === "kn") {
    return "kt";
  }

  return fallbackUnits === "metric" ? "kmh" : "mph";
}

function speedToKnots(value, unit) {
  const speed = Number(value);

  if (!Number.isFinite(speed)) {
    return 0;
  }

  if (unit === "mph") {
    return speed * 0.868976;
  }

  if (unit === "kmh" || unit === "km/h") {
    return speed * 0.539957;
  }

  return speed;
}

function safeKnots(value) {
  if (!Number.isFinite(value) || value < 0) {
    return 0;
  }

  return value;
}
