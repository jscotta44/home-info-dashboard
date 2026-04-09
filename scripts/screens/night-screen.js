export const nightScreen = {
  id: "night",
  label: "Night",
  build: function buildNightScreen(context) {
    const moduleRegistry = context.moduleRegistry;

    const root = document.createElement("section");
    root.className = "screen screen-night";

    const center = document.createElement("div");
    center.className = "night-center";

    const clock = moduleRegistry.clock({ variantClass: "module-clock--night" });
    const date = moduleRegistry.date({ variantClass: "module-date--night" });

    clock.render(center);
    date.render(center);

    const caption = document.createElement("div");
    caption.className = "night-caption";
    caption.textContent = "Night Clock";

    root.appendChild(center);
    root.appendChild(caption);

    clock.start();
    date.start();

    return {
      element: root,
      teardown: function teardown() {
        clock.stop();
        date.stop();
      }
    };
  }
};
