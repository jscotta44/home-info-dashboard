export function createLotteryService(lotteryConfig) {
  const config = lotteryConfig || {};
  let cachedData = null;

  async function fetchJackpots() {
    if (!config.enabled) {
      return {
        ok: false,
        message: "Lottery disabled"
      };
    }

    try {
      const response = await fetch(config.endpoint || "/.netlify/functions/lottery-jackpots", {
        headers: {
          accept: "application/json"
        }
      });

      if (!response.ok) {
        throw new Error("Lottery endpoint returned " + response.status);
      }

      const json = await response.json();
      if (!json || !Array.isArray(json.games)) {
        throw new Error("Lottery endpoint returned an invalid response");
      }

      const data = normalizeLotteryData(json, config);
      cachedData = data;
      const hasCompleteGame = data.games.some(function hasJackpot(game) {
        return typeof game.jackpotAmount === "number" && typeof game.cashValueAmount === "number";
      });

      return {
        ok: hasCompleteGame,
        data,
        message: json.ok === false ? "Lottery data incomplete" : ""
      };
    } catch (error) {
      if (cachedData) {
        return {
          ok: true,
          data: cachedData,
          message: "Using last lottery update"
        };
      }

      return {
        ok: false,
        message: "Lottery unavailable"
      };
    }
  }

  return {
    fetchJackpots
  };
}

export function estimateTakeHome(cashValueAmount, options) {
  const config = options || {};
  const filingStatus = config.filingStatus || "single";
  const federalConfig = getFederalTaxConfig(config.taxYear, filingStatus);
  const mississippiRate = typeof config.mississippiRate === "number" ? config.mississippiRate : 0.04;

  const federalTaxable = Math.max(0, cashValueAmount - federalConfig.standardDeduction);
  const federalTax = calculateProgressiveTax(federalTaxable, federalConfig.brackets);
  const mississippiTaxable = Math.max(0, cashValueAmount - 10000);
  const mississippiTax = mississippiTaxable * mississippiRate;
  const totalTax = federalTax + mississippiTax;
  const takeHome = Math.max(0, cashValueAmount - totalTax);

  return {
    filingStatus,
    federalTax,
    mississippiTax,
    totalTax,
    takeHome,
    effectiveTaxRate: cashValueAmount > 0 ? totalTax / cashValueAmount : 0
  };
}

function normalizeLotteryData(json, config) {
  const gamesConfig = Array.isArray(config.games) ? config.games : [];
  const games = [];

  for (let i = 0; i < json.games.length; i += 1) {
    const game = json.games[i];
    const gameConfig = findGameConfig(gamesConfig, game.id);
    const cashValueAmount = typeof game.cashValueAmount === "number" ? game.cashValueAmount : null;
    const taxEstimate =
      cashValueAmount === null
        ? null
        : estimateTakeHome(cashValueAmount, {
            taxYear: config.taxYear,
            filingStatus: config.filingStatus,
            mississippiRate: config.mississippiRate
          });

    games.push({
      id: game.id,
      name: game.name || (gameConfig && gameConfig.name) || game.id,
      logoSrc: gameConfig ? gameConfig.logoSrc : "",
      logoAlt: gameConfig ? gameConfig.logoAlt : "",
      sourceUrl: game.sourceUrl || (gameConfig && gameConfig.sourceUrl) || "",
      jackpotAmount: game.jackpotAmount,
      jackpotText: game.jackpotText || formatMoneyShort(game.jackpotAmount),
      cashValueAmount,
      cashValueText: game.cashValueText || formatMoneyShort(cashValueAmount),
      nextDrawText: game.nextDrawText || "",
      fetchedAt: game.fetchedAt ? new Date(game.fetchedAt) : null,
      taxEstimate,
      error: game.error || ""
    });
  }

  return {
    source: json.source || "Mississippi Lottery",
    updatedAt: json.fetchedAt ? new Date(json.fetchedAt) : new Date(),
    games
  };
}

function findGameConfig(games, id) {
  for (let i = 0; i < games.length; i += 1) {
    if (games[i].id === id) {
      return games[i];
    }
  }

  return null;
}

function getFederalTaxConfig(taxYear, filingStatus) {
  const status = filingStatus || "single";
  const year = String(taxYear || 2026);
  const configs = {
    "2026": {
      single: {
        standardDeduction: 16100,
        brackets: [
          { over: 0, rate: 0.1 },
          { over: 12400, rate: 0.12 },
          { over: 50400, rate: 0.22 },
          { over: 105700, rate: 0.24 },
          { over: 201775, rate: 0.32 },
          { over: 256225, rate: 0.35 },
          { over: 640600, rate: 0.37 }
        ]
      }
    }
  };

  return (configs[year] && configs[year][status]) || configs["2026"].single;
}

function calculateProgressiveTax(taxableIncome, brackets) {
  let tax = 0;

  for (let i = 0; i < brackets.length; i += 1) {
    const current = brackets[i];
    const next = brackets[i + 1];
    const upper = next ? next.over : Infinity;
    const taxableAtRate = Math.max(0, Math.min(taxableIncome, upper) - current.over);

    tax += taxableAtRate * current.rate;
  }

  return tax;
}

function formatMoneyShort(amount) {
  if (typeof amount !== "number" || !Number.isFinite(amount)) {
    return "";
  }

  if (amount >= 1000000000) {
    return "$" + trimDecimal(amount / 1000000000) + " Billion";
  }

  if (amount >= 1000000) {
    return "$" + trimDecimal(amount / 1000000) + " Million";
  }

  if (amount >= 1000) {
    return "$" + trimDecimal(amount / 1000) + " Thousand";
  }

  return "$" + Math.round(amount).toLocaleString("en-US");
}

function trimDecimal(value) {
  return value.toFixed(value >= 100 ? 0 : 1).replace(/\.0$/, "");
}
