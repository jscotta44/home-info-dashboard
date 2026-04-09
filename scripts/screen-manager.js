export function createScreenManager(options) {
  const rootEl = options.rootEl;
  const context = options.context;
  const onChange = options.onChange;

  const registry = {};
  let enabledScreenIds = [];
  let activeScreenId = null;
  let activeInstance = null;

  function register(screen) {
    if (!screen || !screen.id || typeof screen.build !== "function") {
      return;
    }

    registry[screen.id] = screen;
  }

  function registerMany(screens) {
    for (let i = 0; i < screens.length; i += 1) {
      register(screens[i]);
    }
  }

  function setEnabledScreens(ids) {
    enabledScreenIds = [];

    for (let i = 0; i < ids.length; i += 1) {
      if (registry[ids[i]]) {
        enabledScreenIds.push(ids[i]);
      }
    }
  }

  function getEnabledScreenIds() {
    return enabledScreenIds.slice();
  }

  function getActiveScreenId() {
    return activeScreenId;
  }

  function teardownActive() {
    if (activeInstance && typeof activeInstance.teardown === "function") {
      activeInstance.teardown();
    }

    activeInstance = null;
    if (rootEl) {
      rootEl.innerHTML = "";
    }
  }

  function buildFallbackScreen(message) {
    const root = document.createElement("section");
    root.className = "screen";

    const panel = document.createElement("div");
    panel.className = "module module-panel";
    panel.style.margin = "24px";

    const title = document.createElement("div");
    title.className = "module-panel__title";
    title.textContent = "Display Error";

    const body = document.createElement("div");
    body.className = "module-panel__body";
    body.textContent = message;

    panel.appendChild(title);
    panel.appendChild(body);
    root.appendChild(panel);

    return {
      element: root,
      teardown: function teardown() {}
    };
  }

  function switchScreen(nextId, meta) {
    if (!nextId || !registry[nextId]) {
      return false;
    }

    if (nextId === activeScreenId) {
      return true;
    }

    teardownActive();

    let instance;

    try {
      instance = registry[nextId].build(context);
      if (!instance || !instance.element) {
        throw new Error("Screen did not return a valid instance");
      }
    } catch (error) {
      instance = buildFallbackScreen("Unable to load screen: " + nextId);
    }

    rootEl.appendChild(instance.element);
    activeInstance = instance;
    activeScreenId = nextId;

    if (typeof onChange === "function") {
      onChange({
        id: nextId,
        meta: meta || {}
      });
    }

    return true;
  }

  function destroy() {
    teardownActive();
    activeScreenId = null;
  }

  return {
    register,
    registerMany,
    setEnabledScreens,
    getEnabledScreenIds,
    getActiveScreenId,
    switchScreen,
    destroy
  };
}
