import assert from "node:assert/strict";
import { estimateTakeHome, parseLotteryPage } from "../netlify/functions/lottery-jackpots.mjs";

const powerballHtml = `
  <main>
    <p>Next Est. Jackpot:</p>
    <h1>$20</h1>
    <p>million</p>
    <p>Cash Value: $9.1 million</p>
    <p>Next Draw: Sat, May 2 at 9:59 p.m. CT</p>
    <p>All numbers are unofficial until certified by the Mississippi Lottery Corporation.</p>
  </main>
`;

const megaMillionsHtml = `
  <main>
    <p>Next Est. Jackpot:</p>
    <h1>$178</h1>
    <p>million</p>
    <p>Cash Value: $79.6 million</p>
    <p>Next Draw: Fri, May 1 at 10 p.m. CT</p>
    <p>All numbers are unofficial until certified by the Mississippi Lottery Corporation.</p>
  </main>
`;

const powerball = parseLotteryPage(powerballHtml, {
  id: "powerball",
  name: "Powerball",
  sourceUrl: "https://www.mslottery.com/games/powerball/",
  fetchedAt: "2026-04-30T12:00:00.000Z"
});

assert.equal(powerball.jackpotAmount, 20000000);
assert.equal(powerball.cashValueAmount, 9100000);
assert.equal(powerball.nextDrawText, "Sat, May 2 at 9:59 p.m. CT");

const megaMillions = parseLotteryPage(megaMillionsHtml, {
  id: "mega-millions",
  name: "Mega Millions",
  sourceUrl: "https://www.mslottery.com/games/mega-millions/",
  fetchedAt: "2026-04-30T12:00:00.000Z"
});

assert.equal(megaMillions.jackpotAmount, 178000000);
assert.equal(megaMillions.cashValueAmount, 79600000);
assert.equal(megaMillions.nextDrawText, "Fri, May 1 at 10 p.m. CT");

assert.throws(function parseMissingMarkup() {
  parseLotteryPage("<main>No jackpot here</main>", {
    id: "powerball",
    name: "Powerball",
    sourceUrl: "",
    fetchedAt: "2026-04-30T12:00:00.000Z"
  });
}, /Unable to parse jackpot amount/);

const smallEstimate = estimateTakeHome(20000, {
  filingStatus: "single",
  mississippiRate: 0.04
});

assert.equal(smallEstimate.federalTax, 390);
assert.equal(smallEstimate.mississippiTax, 400);
assert.equal(smallEstimate.takeHome, 19210);

const largeEstimate = estimateTakeHome(10000000, {
  filingStatus: "single",
  mississippiRate: 0.04
});

assert.ok(largeEstimate.federalTax > 3400000);
assert.ok(largeEstimate.mississippiTax > 399000);
assert.ok(largeEstimate.effectiveTaxRate > 0.37);
assert.ok(largeEstimate.takeHome < 6200000);

console.log("Lottery parser and tax tests passed");
