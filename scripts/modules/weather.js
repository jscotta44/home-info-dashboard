import { formatTemperature } from "../utils/format.js";

export function createWeatherModule(options) {
  const config = options || {};
  const weatherService = config.weatherService;

  let rootEl = null;
  let stateEl = null;
  let valueEls = {};
  let refreshTimerId = null;

  function render(container) {
    rootEl = document.createElement("section");
    rootEl.className = "module module-panel";
    rootEl.setAttribute("aria-label", "Weather panel");

    if (typeof config.onActivate === "function") {
      rootEl.classList.add("module--interactive");
      rootEl.setAttribute("role", "button");
      rootEl.setAttribute("tabindex", "0");
      rootEl.setAttribute("aria-label", config.activateLabel || "Open weather page");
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
    title.textContent = "Weather";
    rootEl.appendChild(title);

    const body = document.createElement("div");
    body.className = "module-panel__body";

    valueEls.temperature = addRow(body, "Now", "--");
    valueEls.condition = addRow(body, "Condition", "--");
    valueEls.highLow = addRow(body, "High / Low", "--");
    valueEls.humidity = addRow(body, "Humidity", "--");
    valueEls.wind = addRow(body, "Wind", "--");

    rootEl.appendChild(body);

    stateEl = document.createElement("div");
    stateEl.className = "module-panel__state";
    stateEl.textContent = "Waiting for update";
    rootEl.appendChild(stateEl);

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

  function setUnavailable(message) {
    valueEls.temperature.textContent = "--";
    valueEls.condition.textContent = "Unavailable";
    valueEls.highLow.textContent = "--";
    valueEls.humidity.textContent = "--";
    valueEls.wind.textContent = "--";
    stateEl.textContent = message || "Weather unavailable";
  }

  function applyWeather(weather) {
    const units = config.units;

    valueEls.temperature.textContent = formatTemperature(weather.temperature, units);
    valueEls.condition.textContent = weather.condition || "--";
    valueEls.highLow.textContent =
      formatTemperature(weather.high, units) + " / " + formatTemperature(weather.low, units);
    valueEls.humidity.textContent =
      typeof weather.humidity === "number" ? Math.round(weather.humidity) + "%" : "--";
    valueEls.wind.textContent = weather.wind || "--";

    if (weather.updatedAt instanceof Date) {
      stateEl.textContent = "Updated " + weather.updatedAt.toLocaleTimeString();
    } else {
      stateEl.textContent = "Updated";
    }
  }

  async function refresh() {
    if (!weatherService || typeof weatherService.fetchWeather !== "function") {
      setUnavailable("Weather unavailable");
      return;
    }

    const result = await weatherService.fetchWeather();

    if (!result || !result.ok || !result.data) {
      setUnavailable((result && result.message) || "Weather unavailable");
      return;
    }

    applyWeather(result.data);
  }

  function start() {
    stop();

    if (!config.enabled) {
      setUnavailable("Weather disabled");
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
