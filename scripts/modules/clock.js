import { formatTime } from "../utils/format.js";
import { msUntilNextMinute, msUntilNextSecond } from "../utils/time.js";

export function createClockModule(options) {
  const config = options || {};
  let rootEl = null;
  let timeEl = null;
  let timerId = null;
  let lastRendered = "";

  function render(container) {
    rootEl = document.createElement("section");
    rootEl.className = "module module-clock" + (config.variantClass ? " " + config.variantClass : "");
    rootEl.setAttribute("aria-label", "Current time");

    timeEl = document.createElement("div");
    timeEl.className = "module-clock__time";

    rootEl.appendChild(timeEl);
    container.appendChild(rootEl);
  }

  function buildDisplay(date) {
    const text = formatTime(date, {
      mode: config.mode,
      showSeconds: config.showSeconds
    });

    if (!config.blinkColon) {
      return text;
    }

    const evenSecond = date.getSeconds() % 2 === 0;
    if (evenSecond) {
      return text;
    }

    return text.replace(/:/g, " ");
  }

  function update() {
    if (!timeEl) {
      return;
    }

    const text = buildDisplay(new Date());
    if (text !== lastRendered) {
      timeEl.textContent = text;
      lastRendered = text;
    }
  }

  function scheduleNextTick() {
    const needsSecondTick = Boolean(config.showSeconds || config.blinkColon);
    const delay = needsSecondTick ? msUntilNextSecond() : msUntilNextMinute();

    timerId = window.setTimeout(function onTick() {
      update();
      scheduleNextTick();
    }, delay);
  }

  function start() {
    stop();
    update();
    scheduleNextTick();
  }

  function stop() {
    if (timerId !== null) {
      window.clearTimeout(timerId);
      timerId = null;
    }
  }

  return {
    render,
    start,
    stop,
    update
  };
}
