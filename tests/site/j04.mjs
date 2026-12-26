import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium, firefox, webkit, devices } from 'playwright';
import { serve } from './serve.mjs';

const read = async path => (await readFile(new URL('../j04/' + path, import.meta.url), 'utf8')).trim();
const starter = await read('starter/BudgetAlert.java');
const reference = await read('reference/BudgetAlert.java');
const fixtures = (await read('cases.csv')).split(/\r?\n/).slice(1).map(row => row.split(','));
const cdn = 'https://cdn.jsdelivr.net/npm/@browserrun/java@0.1.0/';
const server = await serve(0);
const url = `http://127.0.0.1:${server.address().port}/fintech-from-zero/practice.html?lang=en&level=0&case=1`;

async function check(browser, phone) {
  const page = await browser.newPage(phone || { viewport: { width: 1366, height: 900 } });
  const click = id => phone ? page.tap(id) : page.click(id);
  const code = page.locator('#code');
  const output = page.locator('#output');
  const status = page.locator('#console');
  const requests = [];
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('request', r => requests.push(r.method() + ' ' + r.url()));
  await page.goto(url);
  assert.equal(await code.inputValue(), starter);
  assert.ok(requests.every(r => !/java-(runner|worker)|jsdelivr/.test(r)), 'Premature Java download');

  // Measure the form submit through the DOM update, excluding Playwright polling and clicks.
  await page.evaluate(() => {
    const panel = document.querySelector('#console');
    document.querySelector('#exercise').addEventListener('submit', () => {
      const start = performance.now();
      window.timing = {};
      const observer = new MutationObserver(() => {
        const { state } = panel.dataset;
        window.timing[state] = Math.round(performance.now() - start);
        if (!['loading', 'compiling', 'running'].includes(state)) observer.disconnect();
      });
      observer.observe(panel, { attributes: true });
    }, true);
  });
  async function run(expected = 'done') {
    await click('#run');
    await page.waitForFunction(waitForLoop => {
      const { state } = document.querySelector('#console').dataset;
      return !['loading', 'compiling'].includes(state) && (waitForLoop || state !== 'running');
    }, expected === 'running', { timeout: 50000 });
    assert.equal(await status.getAttribute('data-state'), expected, await status.innerText());
    return output.textContent();
  }

  assert.equal(await run(), 'true\n');
  const cold = await page.evaluate(() => window.timing);
  const bytes = await page.evaluate(prefix => performance.getEntriesByType('resource')
    .filter(r => r.name.startsWith(prefix)).reduce((total, r) => total + r.encodedBodySize, 0), cdn);
  const downloads = requests.filter(r => r.includes('jsdelivr'));
  assert.equal(downloads.length, 4);
  assert.ok(downloads.every(r => r.startsWith('GET ' + cdn) && !r.includes('?')));
  const count = requests.length;
  const frame = page.frameLocator('iframe[sandbox]').locator('html');
  assert.equal(await frame.evaluate(() => {
    try { return localStorage.getItem('jf.language'); } catch (e) { return e.name; }
  }), 'SecurityError');

  const repeat = [];
  for (const source of [reference, starter]) {
    await code.fill(source);
    for (const [, spent, budget, expected] of fixtures) {
      await page.fill('#spent', spent);
      await page.fill('#budget', budget);
      const actual = await run();
      const wrongEquality = source === starter && spent === budget;
      assert.equal(actual, (wrongEquality ? 'true' : expected) + '\n', spent + '/' + budget);
      if (source === reference) repeat.push(await page.evaluate(() => window.timing.done));
    }
  }
  console.log('J04 ms', { cold, repeat, bytes });
  await page.fill('#spent', '842');
  await page.fill('#budget', '850');
  await code.fill(starter.replace('return spentCents >= budgetCents;',
    'System.out.println(spentCents - budgetCents); return spentCents != budgetCents;'));
  assert.equal(await run(), '-8\ntrue\n');
  await page.selectOption('#lang', 'ru');
  assert.equal(await output.textContent(), '-8\ntrue\n');
  assert.match(await code.inputValue(), /!=/);
  assert.equal(await page.inputValue('#spent'), '842');
  await code.fill(reference.replace('> budgetCents', '> '));
  await run('compileError');
  assert.match(await status.innerText(), /BudgetAlert\.java:3\s+illegal start of expression/);
  assert.equal(await output.textContent(), '');

  const loop = starter.replace(/return .*;/, 'while (true) {}');
  await code.fill(loop);
  await run('running');
  const worker = page.workers().at(-1);
  const stopAt = Date.now();
  const closed = new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Worker still alive after Stop')), 6000);
    worker.once('close', () => { clearTimeout(timer); resolve(); });
  });
  await Promise.all([click('#stop'), closed]);
  console.log('Stop to worker close (ms)', Date.now() - stopAt);
  assert.equal(await status.getAttribute('data-state'), 'stopped');
  await code.fill(reference);
  assert.equal(await run(), 'false\n');
  await code.fill(loop);
  await run('timeout');
  await code.fill(loop.replace('{}', '{ System.out.println(1); }'));
  assert.equal((await run('limit')).length, 4096);
  await click('#reset');
  assert.equal(await code.inputValue(), starter);
  assert.equal(await page.inputValue('#spent'), '1000');
  assert.equal(await page.inputValue('#budget'), '1000');
  assert.equal(await status.getAttribute('data-state'), 'idle');
  assert.equal(await output.textContent(), '');
  assert.equal(await run(), 'true\n');
  assert.deepEqual(requests.slice(count).filter(r => !r.includes('blob:')), []);

  await page.reload();
  await page.selectOption('#lang', 'de');
  await code.fill(reference);
  await page.route(cdn + 'compiler.wasm', route => route.abort(), { times: 1 });
  await run('unavailable');
  assert.equal(await page.innerText('#run'), 'Erneut versuchen');
  await click('#traceTitle');
  assert.match(await page.innerText('#traceText'), /1000 >= 1000/);
  assert.equal(await output.textContent(), '');
  assert.equal(await code.inputValue(), reference);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  assert.equal(await run(), 'false\n');
  assert.equal(await page.isVisible('#trace'), false);
  assert.deepEqual(errors, []);
  console.log('PASS fixtures, edit, diagnostic, Stop, recovery, timeout, output cap, Reset and Retry');
  await page.close();
}

const names = process.argv.slice(2);
try {
  for (const name of names.length ? names : ['chromium']) {
    const engine = { chromium, chrome: chromium, firefox, webkit }[name];
    const browser = await engine.launch(name === 'chrome' ? { channel: 'chrome' } : {});
    try {
      const phone = engine === webkit ? devices['iPhone 13'] : engine === chromium ? devices['Pixel 7']
        : { viewport: { width: 390, height: 844 }, hasTouch: true };
      for (const profile of [null, phone]) {
        console.log(name, browser.version(), profile?.viewport || 'laptop');
        await check(browser, profile);
      }
    } finally {
      await browser.close();
    }
  }
} finally {
  server.close();
}
