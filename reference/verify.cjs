const { chromium, webkit } = require(process.env.PW_PATH || 'playwright');
const path = require('node:path');
const fs = require('node:fs');
const { pathToFileURL } = require('node:url');
const assert = require('node:assert/strict');
const file = name => path.join(__dirname, name);
const { products } = require('../input/catalog.json');
const expected = fs.readFileSync(file('answers.csv'), 'utf8').trim().split(/\r?\n/).slice(1)
  .map(row => row.split(',').map(Number));
assert.equal(expected.length, 18);
assert.deepEqual(expected.map(row => row[6]),
  [0,66,80,118,124,182,76,114,120,178,192,250,124,174,188,246,260,318]);

async function replay(engine, width) {
  const browser = await engine.launch();
  try {
    const height = width === 390 ? 844 : 900;
    const page = await browser.newPage({ offline: true, viewport: { width, height } });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('request', r => { if (!r.url().startsWith('file:')) errors.push(r.url()); });
    await page.goto(pathToFileURL(file('sample.html')).href);
    const results = await page.evaluate(({ expected, products }) => {
      const cards = [...document.querySelectorAll('article')];
      const reset = document.querySelector('#reset');
      const amounts = () => [...document.querySelectorAll('#bill span')].map(el => el.textContent);
      const total = () => Number(amounts()[3].slice(1));
      const add = i => cards[i].querySelector('button:last-child').click();
      const remove = i => cards[i].querySelector('button').click();
      const totals = [];
      const expect = (ok, what) => { if (!ok) throw Error(what); };
      for (const row of expected) {
        const [a,b,c,sum,discount,fee,pay] = row;
        const count = a+b+c;
        reset.click();
        cards.forEach((card,i) => {
          const item = products[i];
          for (let j=0; j<row[i]; j++) add(i);
          const [minus, plus] = card.querySelectorAll('button');
          expect(card.querySelector('h2').textContent === item.name, 'product name');
          expect(card.querySelector('small').textContent.includes('¥'+item.priceFen/100), 'price');
          expect(minus.disabled === (row[i]===0), 'lower bound');
          expect(plus.disabled === (row[i]===item.limit), 'upper bound');
          expect(+card.querySelector('.bar span').textContent === row[i], 'quantity');
        });
        const bill = ['¥'+sum, discount ? '−¥'+discount : '¥0', fee ? '¥8' : count ? '包邮' : '¥0', '¥'+pay];
        expect(JSON.stringify(amounts()) === JSON.stringify(bill), 'bill for '+row.join(','));
        const items = products.flatMap((p,i) => row[i] ? [p.name+' × '+row[i]+'¥'+row[i]*p.priceFen/100] : []);
        expect([...document.querySelectorAll('.item')].map(el=>el.textContent).join('/') === items.join('/'), 'bag lines');
        expect(reset.disabled === !count, 'clear button');
        expect(document.querySelector('.bag-link').textContent === '购物袋 · '+count+' 张 · ¥'+pay, 'summary');
        expect(document.documentElement.scrollWidth <= innerWidth, 'width');
        totals.push(total());
      }
      add(0);add(1);add(2);
      const capped = total();
      reset.click();remove(0);remove(1);remove(2);
      expect(total()===0,'empty');
      add(0);add(1);
      const steps = [total()];
      remove(1);steps.push(total());
      add(2);steps.push(total());
      expect(document.querySelector('#note').textContent.includes('¥14'), 'free shipping gap');
      reset.click();steps.push(total());
      return { totals, capped, steps };
    }, {expected, products});
    assert.deepEqual(results.totals, expected.map(row => row[6]));
    assert.equal(results.capped,318);
    assert.deepEqual(results.steps,[120,76,114,0]);
    await page.getByRole('button',{name:'增加日出岬'}).click();
    await page.getByRole('button',{name:'增加泊舟湾'}).press('Space');
    assert.equal(await page.locator('.total span').textContent(),'¥120');
    await page.locator('.bag-link').click();
    await page.locator('.total').waitFor();
    const box = await page.locator('.total').boundingBox();
    assert(box.y >= 0 && box.y+box.height <= height+1);
    if (engine===chromium) {
      await page.evaluate(()=>{ document.activeElement.blur(); window.scrollTo(0,0); });
      await page.screenshot({path:file('store-'+width+'.png'),fullPage:true});
    }
    assert.deepEqual(errors,[]);
    return { browser:engine.name(), version:browser.version(), width, height, ...results, errors };
  } finally { await browser.close(); }
}
(async()=>{
  const report=[];
  for (const engine of [chromium,webkit]) {
    for (const width of [390,1440]) report.push(await replay(engine,width));
  }
  fs.writeFileSync(file('checks.json'),JSON.stringify(report,null,2));
  console.log('PASS: 4 runs × 18 bags, stock limits, swaps, keyboard and summary link');
})();
