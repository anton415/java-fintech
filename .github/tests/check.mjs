import assert from 'node:assert/strict';
import { readdir } from 'node:fs/promises';
import { chromium } from 'playwright';

const site = new URL('../../_site/', import.meta.url);
const base = 'https://reader.test/fintech-from-zero/';
const pages = ['', 'java-backend/', 'java-backend/zero/', 'book/hello-money/'];
const prices = { en: 'Sandwich $7.50', ru: 'Сэндвич 300 ₽', de: 'Sandwich 7,50 €' };
const files = await readdir(site, { recursive: true });
assert.deepEqual(files.filter(f => f.endsWith('.html')).sort(), pages.map(p => p + 'index.html').sort());

const browser = await chromium.launch();
try {
  for (const width of [320, 390, 1366]) {
    const page = await browser.newPage({ javaScriptEnabled: false, viewport: { width, height: 900 } });
    page.setDefaultTimeout(5000);
    // Serve only the pages and CSS that GitHub Pages built, under the project prefix.
    await page.route('**/*', async route => {
      const url = route.request().url();
      const path = url.slice(base.length);
      if (!url.startsWith(base) || !(pages.includes(path) || path === 'styles.css')) return route.abort();
      const file = path === 'styles.css' ? path : path + 'index.html';
      await route.fulfill({ path: new URL(file, site).pathname });
    });
    const visible = page.locator('article:visible');
    await page.goto(base);
    assert.equal(await visible.getAttribute('lang'), 'en');
    for (const [lang, price] of Object.entries(prices)) {
      const url = index => base + pages[index] + '#' + lang;
      await page.goto(url(0));
      for (const [index, path] of pages.entries()) {
        await page.waitForURL(url(index));
        assert.equal(await visible.getAttribute('lang'), lang);
        assert.equal(await visible.locator('h1').count(), 1);
        assert.equal(await visible.locator('.languages [aria-current]').getAttribute('hreflang'), lang);
        assert.equal(await page.locator('script,form,button,input,textarea,iframe,details').count(), 0);
        const parents = await visible.locator('.path a').evaluateAll(links => links.map(a => a.href));
        assert.deepEqual(parents, pages.slice(0, index).map((_, i) => url(i)));
        const empty = await visible.locator('h1,h2,h3,p,a,dt,dd,code,samp,strong').evaluateAll(elements =>
          elements.filter(el => !el.textContent.trim()).map(el => el.outerHTML));
        assert.deepEqual(empty, [], page.url());
        const colors = new Set();
        for (const colorScheme of ['light', 'dark']) {
          await page.emulateMedia({ colorScheme });
          colors.add(await page.locator('body').evaluate(body => getComputedStyle(body).backgroundColor));
          assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), page.url());
        }
        assert.equal(colors.size, 2, 'The palette should follow the system setting');
        const other = { en: 'ru', ru: 'de', de: 'en' }[lang];
        await visible.locator(`[hreflang="${other}"]`).click();
        assert.equal(await visible.getAttribute('lang'), other);
        assert.equal(page.url(), base + path + '#' + other);
        await page.reload();
        assert.equal(await visible.getAttribute('lang'), other);
        await page.goBack();
        assert.equal(await visible.getAttribute('lang'), lang);
        if (index < pages.length - 1) await visible.locator('.next').press('Enter');
      }
      assert.equal(await visible.locator('mark').innerText(), price);
      assert.ok((await visible.locator('pre').textContent()).includes(`System.out.println("${price}");`));
      assert.equal(await visible.locator('samp').last().innerText(), 'Hello, Money\n' + price);
      await visible.locator('footer a').first().click();
      await page.waitForURL(url(2));
      await visible.locator('.brand').click();
      await page.waitForURL(url(0));
      console.log(`PASS ${lang} at ${width}px, all four pages, both palettes, JavaScript disabled`);
    }
    await page.close();
  }
} finally {
  await browser.close();
}
