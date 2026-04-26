export const sailingScreen = {
  id: "sailing",
  label: "Sailing",
  build: function buildSailingScreen(context) {
    const moduleRegistry = context.moduleRegistry;
    const navigation = context.navigation || {};

    const root = document.createElement("section");
    root.className = "screen screen-detail screen-sailing-detail";

    const header = buildDetailHeader("Sailing on the Rez", navigation);
    const content = document.createElement("div");
    content.className = "screen-detail__content";

    const sailingRegion = document.createElement("div");
    sailingRegion.className = "screen-detail__module screen-detail__module--sailing";

    root.appendChild(header);
    root.appendChild(content);
    content.appendChild(sailingRegion);

    const sailing = moduleRegistry.sailingRez();
    sailing.render(sailingRegion);
    sailing.start();

    return {
      element: root,
      teardown: function teardown() {
        sailing.stop();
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
