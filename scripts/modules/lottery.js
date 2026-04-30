export function createLotteryModule(options) {
  const config = options || {};
  const lotteryService = config.lotteryService;
  const mode = config.mode || "compact";

  let rootEl = null;
  let stateEl = null;
  let gameEls = {};
  let refreshTimerId = null;

  function render(container) {
    rootEl = document.createElement("section");
    rootEl.className = "module module-panel module-lottery module-lottery--" + mode;
    rootEl.setAttribute("aria-label", mode === "detail" ? "Lottery jackpots" : "Lottery jackpot panel");

    if (mode === "compact" && typeof config.onActivate === "function") {
      rootEl.classList.add("module--interactive");
      rootEl.setAttribute("role", "button");
      rootEl.setAttribute("tabindex", "0");
      rootEl.setAttribute("aria-label", config.activateLabel || "Open lottery page");
      rootEl.addEventListener("click", config.onActivate);
      rootEl.addEventListener("keydown", function onKeyDown(event) {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          config.onActivate(event);
        }
      });
    }

    const title = document.createElement("div");
    title.className = "module-panel__title module-lottery__title";
    title.textContent = "Lottery Jackpots";
    rootEl.appendChild(title);

    const body = document.createElement("div");
    body.className = "module-lottery__body";

    const games = Array.isArray(config.games) ? config.games : [];
    for (let i = 0; i < games.length; i += 1) {
      const card = buildGameCard(games[i]);
      gameEls[games[i].id] = card.refs;
      body.appendChild(card.el);
    }

    rootEl.appendChild(body);

    stateEl = document.createElement("div");
    stateEl.className = "module-panel__state module-lottery__state";
    stateEl.textContent = "Waiting for update";
    rootEl.appendChild(stateEl);

    container.appendChild(rootEl);
  }

  function buildGameCard(game) {
    const card = document.createElement("article");
    card.className = "module-lottery__game";

    const header = document.createElement("div");
    header.className = "module-lottery__game-header";

    const logo = document.createElement("img");
    logo.className = "module-lottery__logo";
    logo.src = game.logoSrc || "";
    logo.alt = game.logoAlt || game.name || "";
    logo.loading = "lazy";

    const name = document.createElement("div");
    name.className = "module-lottery__name";
    name.textContent = game.name || "";

    header.appendChild(logo);
    header.appendChild(name);

    const jackpot = document.createElement("div");
    jackpot.className = "module-lottery__jackpot";
    jackpot.textContent = "--";

    const nextDraw = document.createElement("div");
    nextDraw.className = "module-lottery__next";
    nextDraw.textContent = "Next draw --";

    card.appendChild(header);
    card.appendChild(jackpot);
    card.appendChild(nextDraw);

    const refs = {
      jackpot,
      nextDraw
    };

    if (mode === "detail") {
      const facts = document.createElement("div");
      facts.className = "module-lottery__facts";

      refs.cash = addFact(facts, "Cash value", "--");
      refs.federalTax = addFact(facts, "Est. federal tax", "--");
      refs.mississippiTax = addFact(facts, "Est. Mississippi tax", "--");
      refs.takeHome = addFact(facts, "Projected take-home", "--", "module-lottery__fact--takehome");
      refs.effectiveRate = addFact(facts, "Effective tax rate", "--");

      const note = document.createElement("p");
      note.className = "module-lottery__note";
      note.textContent =
        "Estimate only. Real tax liability can vary with filing status, deductions, other income, withholding, debts, and claim structure.";

      card.appendChild(facts);
      card.appendChild(note);
    }

    return {
      el: card,
      refs
    };
  }

  function addFact(parent, labelText, valueText, extraClass) {
    const row = document.createElement("div");
    row.className = "module-lottery__fact" + (extraClass ? " " + extraClass : "");

    const label = document.createElement("span");
    label.className = "module-lottery__fact-label";
    label.textContent = labelText;

    const value = document.createElement("span");
    value.className = "module-lottery__fact-value";
    value.textContent = valueText;

    row.appendChild(label);
    row.appendChild(value);
    parent.appendChild(row);

    return value;
  }

  function setUnavailable(message) {
    const ids = Object.keys(gameEls);
    for (let i = 0; i < ids.length; i += 1) {
      const refs = gameEls[ids[i]];
      refs.jackpot.textContent = "--";
      refs.nextDraw.textContent = "Next draw --";

      if (refs.cash) {
        refs.cash.textContent = "--";
        refs.federalTax.textContent = "--";
        refs.mississippiTax.textContent = "--";
        refs.takeHome.textContent = "--";
        refs.effectiveRate.textContent = "--";
      }
    }

    stateEl.textContent = message || "Lottery unavailable";
  }

  function applyLottery(data, message) {
    const games = data && Array.isArray(data.games) ? data.games : [];

    for (let i = 0; i < games.length; i += 1) {
      const game = games[i];
      const refs = gameEls[game.id];

      if (!refs) {
        continue;
      }

      refs.jackpot.textContent = game.jackpotText || formatMoney(game.jackpotAmount, true) || "--";
      refs.nextDraw.textContent = game.nextDrawText ? "Next draw " + game.nextDrawText : "Next draw --";

      if (refs.cash) {
        const estimate = game.taxEstimate;
        refs.cash.textContent = formatMoney(game.cashValueAmount, false) || "--";
        refs.federalTax.textContent = estimate ? formatMoney(estimate.federalTax, false) : "--";
        refs.mississippiTax.textContent = estimate ? formatMoney(estimate.mississippiTax, false) : "--";
        refs.takeHome.textContent = estimate ? formatMoney(estimate.takeHome, false) : "--";
        refs.effectiveRate.textContent = estimate ? Math.round(estimate.effectiveTaxRate * 1000) / 10 + "%" : "--";
      }
    }

    if (data && data.updatedAt instanceof Date) {
      stateEl.textContent =
        (message || "Source: " + (data.source || "Mississippi Lottery")) +
        " · Updated " +
        data.updatedAt.toLocaleTimeString();
    } else {
      stateEl.textContent = message || "Source: Mississippi Lottery";
    }
  }

  async function refresh() {
    if (!lotteryService || typeof lotteryService.fetchJackpots !== "function") {
      setUnavailable("Lottery unavailable");
      return;
    }

    const result = await lotteryService.fetchJackpots();
    if (!result || !result.ok || !result.data) {
      setUnavailable((result && result.message) || "Lottery unavailable");
      return;
    }

    applyLottery(result.data, result.message);
  }

  function start() {
    stop();

    if (!config.enabled) {
      setUnavailable("Lottery disabled");
      return;
    }

    refresh();

    const refreshMinutes = Number(config.refreshIntervalMinutes) || 60;
    refreshTimerId = window.setInterval(function onInterval() {
      refresh();
    }, refreshMinutes * 60 * 1000);
  }

  function stop() {
    if (refreshTimerId !== null) {
      window.clearInterval(refreshTimerId);
      refreshTimerId = null;
    }
  }

  return {
    render,
    start,
    stop,
    refresh
  };
}

function formatMoney(amount, compact) {
  if (typeof amount !== "number" || !Number.isFinite(amount)) {
    return "";
  }

  if (compact && amount >= 1000000) {
    if (amount >= 1000000000) {
      return "$" + trimDecimal(amount / 1000000000) + " Billion";
    }

    return "$" + trimDecimal(amount / 1000000) + " Million";
  }

  return "$" + Math.round(amount).toLocaleString("en-US");
}

function trimDecimal(value) {
  return value.toFixed(value >= 100 ? 0 : 1).replace(/\.0$/, "");
}
