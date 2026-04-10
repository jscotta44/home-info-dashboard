import { config } from "./config.js";
import { createScreenManager } from "./screen-manager.js";
import { createScheduler } from "./scheduler.js";
import { createWeatherService } from "./services/weather-service.js";
import { createClockModule } from "./modules/clock.js";
import { createDateModule } from "./modules/date.js";
import { createWeatherModule } from "./modules/weather.js";
import { createSailingRezModule } from "./modules/sailing-rez.js";
import { createPlaceholderModule } from "./modules/placeholder.js";
import { mainScreen } from "./screens/main-screen.js";
import { nightScreen } from "./screens/night-screen.js";

function merge(base, extra) {
  const output = {};
  const source = base || {};
  const override = extra || {};

  for (const key in source) {
    output[key] = source[key];
  }

  for (const key in override) {
    output[key] = override[key];
  }

  return output;
}

function bootstrap() {
  const rootEl = document.getElementById("screen-root");
  const navEl = document.getElementById("manual-nav");

  if (!rootEl || !navEl) {
    return;
  }

  const weatherService = createWeatherService(config.weather);

  const moduleRegistry = {
    clock: function clock(override) {
      return createClockModule(merge(config.clock, override));
    },
    date: function date(override) {
      return createDateModule(merge(config.date, override));
    },
    weather: function weather(override) {
      return createWeatherModule(
        merge(
          {
            enabled: config.weather.enabled,
            units: config.weather.units,
            refreshIntervalMinutes: config.weather.refreshIntervalMinutes,
            weatherService: weatherService
          },
          override
        )
      );
    },
    sailingRez: function sailingRez(override) {
      return createSailingRezModule(
        merge(
          {
            enabled: config.weather.enabled,
            units: config.weather.units,
            refreshIntervalMinutes: config.weather.refreshIntervalMinutes,
            weatherService: weatherService
          },
          merge(config.sailingRez, override)
        )
      );
    },
    placeholder: function placeholder(override) {
      return createPlaceholderModule(merge(config.placeholderPanel, override));
    }
  };

  const screenContext = {
    config: config,
    moduleRegistry: moduleRegistry,
    services: {
      weatherService: weatherService
    }
  };

  const screenManager = createScreenManager({
    rootEl: rootEl,
    context: screenContext,
    onChange: onScreenChanged
  });

  const allScreens = [mainScreen, nightScreen];
  screenManager.registerMany(allScreens);
  screenManager.setEnabledScreens(config.screens.enabled || []);

  const scheduler = createScheduler({
    screenManager: screenManager,
    config: config
  });

  renderManualNav(navEl, screenManager, scheduler, allScreens);

  const defaultId = pickInitialScreenId(screenManager, config);
  screenManager.switchScreen(defaultId, { reason: "initial" });

  scheduler.start();

  window.addEventListener("beforeunload", function handleUnload() {
    scheduler.stop();
    screenManager.destroy();
  });

  function onScreenChanged(change) {
    updateNavActive(navEl, change.id);
  }
}

function pickInitialScreenId(screenManager, appConfig) {
  const enabled = screenManager.getEnabledScreenIds();

  if (enabled.length === 0) {
    return "main";
  }

  if (enabled.indexOf(appConfig.screens.defaultScreenId) !== -1) {
    return appConfig.screens.defaultScreenId;
  }

  return enabled[0];
}

function renderManualNav(navEl, screenManager, scheduler, allScreens) {
  navEl.innerHTML = "";

  if (!config.screens.manualNavVisible) {
    navEl.classList.add("is-hidden");
    return;
  }

  navEl.classList.remove("is-hidden");

  const enabled = screenManager.getEnabledScreenIds();

  for (let i = 0; i < enabled.length; i += 1) {
    const id = enabled[i];
    const screenMeta = findScreenById(allScreens, id);

    const button = document.createElement("button");
    button.type = "button";
    button.className = "nav-dot";
    button.setAttribute("data-screen-id", id);
    button.setAttribute("title", screenMeta ? screenMeta.label : id);
    button.setAttribute("aria-label", "Switch to " + (screenMeta ? screenMeta.label : id) + " screen");

    button.addEventListener("click", function onClick() {
      screenManager.switchScreen(id, { reason: "manual" });
      scheduler.onManualScreenChange();
    });

    navEl.appendChild(button);
  }
}

function updateNavActive(navEl, activeId) {
  const dots = navEl.querySelectorAll(".nav-dot");

  for (let i = 0; i < dots.length; i += 1) {
    const dot = dots[i];
    const dotId = dot.getAttribute("data-screen-id");

    if (dotId === activeId) {
      dot.classList.add("is-active");
    } else {
      dot.classList.remove("is-active");
    }
  }
}

function findScreenById(screens, id) {
  for (let i = 0; i < screens.length; i += 1) {
    if (screens[i].id === id) {
      return screens[i];
    }
  }

  return null;
}

bootstrap();
