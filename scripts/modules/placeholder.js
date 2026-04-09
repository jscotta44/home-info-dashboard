export function createPlaceholderModule(options) {
  const config = options || {};

  function render(container) {
    const root = document.createElement("section");
    root.className = "module module-panel";
    root.setAttribute("aria-label", "Info panel");

    const title = document.createElement("div");
    title.className = "module-panel__title";
    title.textContent = config.title || "Info Panel";

    const body = document.createElement("div");
    body.className = "module-panel__body";

    const lines = Array.isArray(config.bodyLines) ? config.bodyLines : [];
    if (lines.length === 0) {
      body.textContent = "Reserved for future module";
    } else {
      for (let i = 0; i < lines.length; i += 1) {
        const line = document.createElement("div");
        line.textContent = lines[i];
        body.appendChild(line);
      }
    }

    root.appendChild(title);
    root.appendChild(body);

    container.appendChild(root);
  }

  return {
    render,
    start: function start() {},
    stop: function stop() {}
  };
}
