import { config } from "./config.js";
import { createScreenManager } from "./screen-manager.js";
import { createScheduler } from "./scheduler.js";
import { createWeatherService } from "./services/weather-service.js";
import { createLotteryService } from "./services/lottery-service.js";
import { createClockModule } from "./modules/clock.js";
import { createDateModule } from "./modules/date.js";
import { createWeatherModule } from "./modules/weather.js";
import { createSailingRezModule } from "./modules/sailing-rez.js";
import { createLotteryModule } from "./modules/lottery.js";
import { createPlaceholderModule } from "./modules/placeholder.js";
import { mainScreen } from "./screens/main-screen.js";
import { lotteryScreen } from "./screens/lottery-screen.js";
import { weatherScreen } from "./screens/weather-screen.js";
import { sailingScreen } from "./screens/sailing-screen.js";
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
  const appEl = document.getElementById("app");
  const rootEl = document.getElementById("screen-root");
  const navEl = document.getElementById("manual-nav");

  if (!appEl || !rootEl || !navEl) {
    return;
  }

  const weatherService = createWeatherService(config.weather);
  const lotteryService = createLotteryService(config.lottery);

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
    lottery: function lottery(override) {
      return createLotteryModule(
        merge(
          {
            enabled: config.lottery.enabled,
            games: config.lottery.games,
            refreshIntervalMinutes: config.lottery.refreshIntervalMinutes,
            lotteryService: lotteryService
          },
          override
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
      weatherService: weatherService,
      lotteryService: lotteryService
    },
    navigation: null
  };

  const screenManager = createScreenManager({
    rootEl: rootEl,
    context: screenContext,
    onChange: onScreenChanged
  });

  const allScreens = [mainScreen, lotteryScreen, weatherScreen, sailingScreen, nightScreen];
  screenManager.registerMany(allScreens);
  screenManager.setEnabledScreens(config.screens.enabled || []);

  const scheduler = createScheduler({
    screenManager: screenManager,
    config: config
  });

  const pageMenu = createPageMenu({
    appEl: appEl,
    screenManager: screenManager,
    scheduler: scheduler
  });

  screenContext.navigation = {
    switchTo: function switchTo(id, meta) {
      const didSwitch = screenManager.switchScreen(id, meta || { reason: "card" });
      if (didSwitch) {
        scheduler.onManualScreenChange();
      }
      return didSwitch;
    },
    openPageMenu: pageMenu.open
  };

  renderManualNav(navEl, screenManager, scheduler, allScreens);
  attachSwipeNavigation(appEl, screenManager, scheduler, pageMenu);

  const defaultId = pickInitialScreenId(screenManager, config);
  screenManager.switchScreen(defaultId, { reason: "initial" });

  scheduler.start();

  window.addEventListener("beforeunload", function handleUnload() {
    pageMenu.destroy();
    scheduler.stop();
    screenManager.destroy();
  });

  function onScreenChanged(change) {
    updateNavActive(navEl, change.id);
    pageMenu.update();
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
      dot.setAttribute("aria-current", "page");
    } else {
      dot.classList.remove("is-active");
      dot.removeAttribute("aria-current");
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

function attachSwipeNavigation(appEl, screenManager, scheduler, pageMenu) {
  let startX = 0;
  let startY = 0;
  let tracking = false;

  function beginSwipe(x, y) {
    if (pageMenu.isOpen()) {
      tracking = false;
      return;
    }

    startX = x;
    startY = y;
    tracking = true;
  }

  function finishSwipe(x, y) {
    if (!tracking) {
      return;
    }

    const deltaX = x - startX;
    const deltaY = y - startY;
    const absX = Math.abs(deltaX);
    const absY = Math.abs(deltaY);

    tracking = false;

    if (absX < 70 || absX < absY * 1.25) {
      return;
    }

    const didSwitch =
      deltaX < 0
        ? screenManager.switchNext({ reason: "swipe" })
        : screenManager.switchPrevious({ reason: "swipe" });

    if (didSwitch) {
      scheduler.onManualScreenChange();
    }
  }

  if (window.PointerEvent) {
    appEl.addEventListener(
      "pointerdown",
      function onPointerDown(event) {
        if (event.isPrimary === false) {
          tracking = false;
          return;
        }

        beginSwipe(event.clientX, event.clientY);
      },
      { passive: true }
    );

    appEl.addEventListener(
      "pointerup",
      function onPointerUp(event) {
        if (event.isPrimary === false) {
          tracking = false;
          return;
        }

        finishSwipe(event.clientX, event.clientY);
      },
      { passive: true }
    );

    appEl.addEventListener("pointercancel", function onPointerCancel() {
      tracking = false;
    });

    return;
  }

  appEl.addEventListener(
    "touchstart",
    function onTouchStart(event) {
      if (!event.touches || event.touches.length !== 1) {
        tracking = false;
        return;
      }

      beginSwipe(event.touches[0].clientX, event.touches[0].clientY);
    },
    { passive: true }
  );

  appEl.addEventListener(
    "touchend",
    function onTouchEnd(event) {
      if (!event.changedTouches || event.changedTouches.length !== 1) {
        tracking = false;
        return;
      }

      finishSwipe(event.changedTouches[0].clientX, event.changedTouches[0].clientY);
    },
    { passive: true }
  );
}

function createPageMenu(options) {
  const appEl = options.appEl;
  const screenManager = options.screenManager;
  const scheduler = options.scheduler;

  const overlay = document.createElement("div");
  overlay.className = "page-menu";
  overlay.setAttribute("aria-hidden", "true");

  const panel = document.createElement("section");
  panel.className = "page-menu__panel";
  panel.setAttribute("role", "dialog");
  panel.setAttribute("aria-modal", "true");
  panel.setAttribute("aria-label", "Page menu");

  const title = document.createElement("div");
  title.className = "page-menu__title";
  title.textContent = "Pages";

  const list = document.createElement("div");
  list.className = "page-menu__list";

  panel.appendChild(title);
  panel.appendChild(list);
  overlay.appendChild(panel);
  appEl.appendChild(overlay);

  overlay.addEventListener("click", function onOverlayClick(event) {
    if (event.target === overlay) {
      close();
    }
  });

  document.addEventListener("keydown", onKeyDown);

  function onKeyDown(event) {
    if (event.key === "Escape" && isOpen()) {
      close();
    }
  }

  function render() {
    const enabled = screenManager.getEnabledScreenIds();
    const activeId = screenManager.getActiveScreenId();

    list.innerHTML = "";

    for (let i = 0; i < enabled.length; i += 1) {
      const id = enabled[i];
      const meta = screenManager.getScreenMeta(id);
      const button = document.createElement("button");
      button.type = "button";
      button.className = "page-menu__item";
      button.textContent = meta ? meta.label : id;
      button.setAttribute("data-screen-id", id);
      button.setAttribute("aria-label", "Open " + (meta ? meta.label : id) + " page");

      if (id === activeId) {
        button.classList.add("is-active");
        button.setAttribute("aria-current", "page");
      }

      button.addEventListener("click", function onClick() {
        const didSwitch = screenManager.switchScreen(id, { reason: "page-menu" });
        if (didSwitch) {
          scheduler.onManualScreenChange();
        }
        close();
      });

      list.appendChild(button);
    }
  }

  function open() {
    render();
    overlay.classList.add("is-open");
    overlay.setAttribute("aria-hidden", "false");

    const activeButton = list.querySelector(".page-menu__item.is-active");
    const firstButton = list.querySelector(".page-menu__item");
    const target = activeButton || firstButton;
    if (target) {
      target.focus();
    }
  }

  function close() {
    overlay.classList.remove("is-open");
    overlay.setAttribute("aria-hidden", "true");
  }

  function isOpen() {
    return overlay.classList.contains("is-open");
  }

  function destroy() {
    document.removeEventListener("keydown", onKeyDown);
    overlay.remove();
  }

  return {
    open,
    close,
    isOpen,
    update: render,
    destroy
  };
}

bootstrap();
