import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const html = readFileSync(new URL("../nabd-hope.html", import.meta.url), "utf8");
const giveStart = html.indexOf('<section class="section donate" id="give"');
const giveEnd = html.indexOf("</section>", giveStart);
assert.notEqual(giveStart, -1, "donation information section must remain available");
assert.notEqual(giveEnd, -1, "donation information section must be closed");
const give = html.slice(giveStart, giveEnd);

test("inactive NABD Hope page exposes no unverified payment destination", () => {
  assert.match(give, /data-t="giveText"/);
  assert.match(give, /data-t="warning"/);
  assert.match(give, /data-t="qrText"/);
  assert.match(html, /<span data-t="giveTag">/);
  assert.match(html, /<a href="#give" data-t="giveButton">/);
  assert.doesNotMatch(html, /data-hope="sticky(Label|Cta)"/);
  assert.doesNotMatch(html, /TMcYCsXodV13piF7CgCX3VJgaqLezm1hEZ/);
  assert.doesNotMatch(html, /hopeWalletQR|hopeCopyButton|hopeWalletAddress|hopeCopyStatus/);
  assert.doesNotMatch(give, /USDT|TRC20|Binance|wallet|deposit address/i);
});

test("scholarship application and public metrics modules remain connected", () => {
  assert.match(html, /assets\/js\/nabd-hope-applications\.js/);
  assert.match(html, /assets\/js\/nabd-hope-public-metrics\.js/);
  assert.match(html, /id="hope-applications"/);
  assert.match(html, /id="hope-metrics"/);
});
