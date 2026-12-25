const { chromium, webkit } = require(process.env.PW_PATH || 'playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const html = fs.readFileSync(path.join(__dirname, 'sample.html'), 'utf8');
const condition = 'goods < 12000';
assert.equal(html.split(condition).length, 2);
const cases = [
  { variant: 'subtotal < 12000', second: '暮色屿', expected: '¥114', wrong: '¥106' },
  { variant: 'goods <= 12000', second: '泊舟湾', expected: '¥120', wrong: '¥128' }
];

async function measure(browser, rule, second) {
  const page = await browser.newPage({ offline: true });
  try {
    await page.setContent(html.replace(condition, rule));
    for (const name of ['日出岬', second]) {
      await page.getByRole('button', { name: '增加' + name }).click();
    }
    return await page.locator('.total span').textContent();
  } finally {
    await page.close();
  }
}

(async () => {
  const report = [];
  for (const engine of [chromium, webkit]) {
    const browser = await engine.launch();
    try {
      for (const test of cases) {
        const original = await measure(browser, condition, test.second);
        const changed = await measure(browser, test.variant, test.second);
        assert.equal(original, test.expected);
        assert.equal(changed, test.wrong);
        report.push({ engine: engine.name(), rule: test.variant, second: test.second, original, changed });
      }
    } finally {
      await browser.close();
    }
  }
  fs.writeFileSync(path.join(__dirname, 'mutations.json'), JSON.stringify(report, null, 2));
  console.table(report);
})();
