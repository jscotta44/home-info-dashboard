const GAMES = [
  {
    id: "powerball",
    name: "Powerball",
    sourceUrl: "https://www.mslottery.com/games/powerball/"
  },
  {
    id: "mega-millions",
    name: "Mega Millions",
    sourceUrl: "https://www.mslottery.com/games/mega-millions/"
  }
];

const FEDERAL_2026 = {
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
};

export default async function lotteryJackpots(request) {
  if (request.method !== "GET") {
    return jsonResponse({ ok: false, message: "Method not allowed" }, 405);
  }

  const fetchedAt = new Date();
  const games = await Promise.all(
    GAMES.map(async function fetchGame(game) {
      try {
        const response = await fetch(game.sourceUrl, {
          headers: {
            "user-agent": "home-info-dashboard/1.0"
          }
        });

        if (!response.ok) {
          throw new Error("Lottery source returned " + response.status);
        }

        const html = await response.text();
        return parseLotteryPage(html, {
          id: game.id,
          name: game.name,
          sourceUrl: game.sourceUrl,
          fetchedAt: fetchedAt.toISOString()
        });
      } catch (error) {
        return {
          id: game.id,
          name: game.name,
          sourceUrl: game.sourceUrl,
          fetchedAt: fetchedAt.toISOString(),
          error: error instanceof Error ? error.message : "Unable to fetch lottery data"
        };
      }
    })
  );

  const ok = games.every(function isComplete(game) {
    return typeof game.jackpotAmount === "number" && typeof game.cashValueAmount === "number";
  });

  return jsonResponse({
    ok,
    source: "Mississippi Lottery",
    fetchedAt: fetchedAt.toISOString(),
    games
  });
}

export function parseLotteryPage(html, meta) {
  const text = normalizeText(html);
  const jackpotMatch = text.match(/Next Est\. Jackpot:\s*\$([\d,.]+)\s*(thousand|million|billion)?/i);
  const cashMatch = text.match(/Cash Value:\s*\$([\d,.]+)\s*(thousand|million|billion)?/i);
  const nextDrawMatch = text.match(/Next Draw:\s*(.*?)(?:All numbers are unofficial|→|How to Play|Available Now!)/i);

  if (!jackpotMatch) {
    throw new Error("Unable to parse jackpot amount");
  }

  const jackpotAmount = parseAmount(jackpotMatch[1], jackpotMatch[2]);
  const cashValueAmount = cashMatch ? parseAmount(cashMatch[1], cashMatch[2]) : null;
  const nextDrawText = nextDrawMatch ? nextDrawMatch[1].trim() : "";

  return {
    id: meta.id,
    name: meta.name,
    sourceUrl: meta.sourceUrl,
    fetchedAt: meta.fetchedAt,
    jackpotAmount,
    jackpotText: formatMoneyShort(jackpotAmount),
    cashValueAmount,
    cashValueText: cashValueAmount === null ? "" : formatMoneyShort(cashValueAmount),
    nextDrawText
  };
}

export function estimateTakeHome(cashValueAmount, options) {
  const config = options || {};
  const filingStatus = config.filingStatus || "single";
  const federalConfig = FEDERAL_2026[filingStatus] || FEDERAL_2026.single;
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

export function calculateProgressiveTax(taxableIncome, brackets) {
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

function parseAmount(value, unit) {
  const number = Number(String(value).replace(/,/g, ""));
  const normalizedUnit = String(unit || "").toLowerCase();

  if (!Number.isFinite(number)) {
    return null;
  }

  if (normalizedUnit === "billion") {
    return number * 1000000000;
  }

  if (normalizedUnit === "million") {
    return number * 1000000;
  }

  if (normalizedUnit === "thousand") {
    return number * 1000;
  }

  return number;
}

function normalizeText(html) {
  return String(html || "")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&#8211;|&ndash;/gi, "-")
    .replace(/&amp;/gi, "&")
    .replace(/\s+/g, " ")
    .trim();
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

function jsonResponse(body, status) {
  return new Response(JSON.stringify(body), {
    status: status || 200,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "public, max-age=900"
    }
  });
}
