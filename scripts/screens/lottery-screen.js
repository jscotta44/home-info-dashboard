export const lotteryScreen = {
  id: "lottery",
  label: "Lottery",
  build: function buildLotteryScreen(context) {
    const moduleRegistry = context.moduleRegistry;
    const navigation = context.navigation || {};

    const root = document.createElement("section");
    root.className = "screen screen-detail screen-lottery-detail";

    const header = buildDetailHeader("Lottery Jackpots", navigation);
    const content = document.createElement("div");
    content.className = "screen-detail__content";

    const lotteryRegion = document.createElement("div");
    lotteryRegion.className = "screen-detail__module screen-detail__module--lottery";

    root.appendChild(header);
    root.appendChild(content);
    content.appendChild(lotteryRegion);

    const lottery = moduleRegistry.lottery({
      mode: "detail"
    });
    lottery.render(lotteryRegion);
    lottery.start();

    return {
      element: root,
      teardown: function teardown() {
        lottery.stop();
      }
    };
  }
};

function buildDetailHeader(titleText, navigation) {
  const header = document.createElement("div");
  header.className = "screen-detail__header";

  const title = document.createElement("div");
  title.className = "screen-detail__title";
  title.textContent = titleText;

  const menuButton = document.createElement("button");
  menuButton.type = "button";
  menuButton.className = "screen-detail__menu-button";
  menuButton.textContent = "Pages";
  menuButton.setAttribute("aria-label", "Open page menu");
  menuButton.addEventListener("click", function onClick() {
    if (typeof navigation.openPageMenu === "function") {
      navigation.openPageMenu();
    }
  });

  header.appendChild(title);
  header.appendChild(menuButton);

  return header;
}
