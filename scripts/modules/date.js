import { formatDate } from "../utils/format.js";
import { msUntilNextMinute } from "../utils/time.js";

export function createDateModule(options) {
  const config = options || {};
  let rootEl = null;
  let textEl = null;
  let timerId = null;
  let lastRendered = "";

  function render(container) {
    rootEl = document.createElement("section");
    rootEl.className = "module module-date" + (config.variantClass ? " " + config.variantClass : "");
    rootEl.setAttribute("aria-label", "Current date");

    textEl = document.createElement("div");
    textEl.className = "module-date__text";

    rootEl.appendChild(textEl);
    container.appendChild(rootEl);
  }

  function update() {
    if (!textEl) {
      return;
    }

    const text = formatDate(new Date(), config.formatStyle || "long");

    if (text !== lastRendered) {
      textEl.textContent = text;
      lastRendered = text;
    }
  }

  function scheduleNextTick() {
    timerId = window.setTimeout(function onTick() {
      update();
      scheduleNextTick();
    }, msUntilNextMinute());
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
