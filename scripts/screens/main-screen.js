export const mainScreen = {
  id: "main",
  label: "Main",
  build: function buildMainScreen(context) {
    const moduleRegistry = context.moduleRegistry;

    const root = document.createElement("section");
    root.className = "screen screen-main";
    const navigation = context.navigation || {};

    const topRegion = document.createElement("div");
    topRegion.className = "region-top";

    const header = document.createElement("div");
    header.className = "screen-header";
    header.textContent = "WALL DASHBOARD";

    const clockRegion = document.createElement("div");
    clockRegion.className = "region-clock";

    const dateRegion = document.createElement("div");
    dateRegion.className = "region-date";

    const weatherRegion = document.createElement("div");
    weatherRegion.className = "region-weather";

    const placeholderRegion = document.createElement("div");
    placeholderRegion.className = "region-placeholder";

    const lotteryRegion = document.createElement("div");
    lotteryRegion.className = "region-lottery";

    topRegion.appendChild(header);
    topRegion.appendChild(clockRegion);
    topRegion.appendChild(dateRegion);

    root.appendChild(topRegion);
    root.appendChild(weatherRegion);
    root.appendChild(placeholderRegion);
    root.appendChild(lotteryRegion);

    const instances = [
      moduleRegistry.clock({
        onActivate: navigation.openPageMenu,
        activateLabel: "Open page menu"
      }),
      moduleRegistry.date(),
      moduleRegistry.weather({
        onActivate: function openWeather() {
          if (typeof navigation.switchTo === "function") {
            navigation.switchTo("weather", { reason: "card" });
          }
        },
        activateLabel: "Open weather page"
      }),
      moduleRegistry.sailingRez({
        onActivate: function openSailing() {
          if (typeof navigation.switchTo === "function") {
            navigation.switchTo("sailing", { reason: "card" });
          }
        },
        activateLabel: "Open sailing page"
      }),
      moduleRegistry.lottery({
        mode: "compact",
        onActivate: function openLottery() {
          if (typeof navigation.switchTo === "function") {
            navigation.switchTo("lottery", { reason: "card" });
          }
        },
        activateLabel: "Open lottery page"
      })
    ];

    instances[0].render(clockRegion);
    instances[1].render(dateRegion);
    instances[2].render(weatherRegion);
    instances[3].render(placeholderRegion);
    instances[4].render(lotteryRegion);

    for (let i = 0; i < instances.length; i += 1) {
      if (instances[i] && typeof instances[i].start === "function") {
        instances[i].start();
      }
    }

    return {
      element: root,
      teardown: function teardown() {
        for (let i = 0; i < instances.length; i += 1) {
          if (instances[i] && typeof instances[i].stop === "function") {
            instances[i].stop();
          }
        }
      }
    };
  }
};
