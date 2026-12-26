import assert from 'node:assert/strict';
import { readdir } from 'node:fs/promises';
import { chromium } from 'playwright';

const site = new URL('../../_site/', import.meta.url);
const base = 'https://reader.test/fintech-from-zero/';
const pages = ['', 'java-backend/', 'java-backend/zero/', 'book/hello-money/'];
const prices = { en: 'Sandwich $7.50', ru: 'Сэндвич 300 ₽', de: 'Sandwich 7,50 €' };
const labels = { en: ['System', 'Light', 'Dark'], ru: ['Авто', 'Светлая', 'Тёмная'], de: ['System', 'Hell', 'Dunkel'] };
const files = await readdir(site, { recursive: true });
assert.deepEqual(files.filter(f => f.endsWith('.html')).sort(), pages.map(p => p + 'index.html').sort());

const browser = await chromium.launch();
const background = page => page.locator('html').evaluate(el => getComputedStyle(el).backgroundColor);
const fits = async page => assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), page.url());

async function preview(width, javaScriptEnabled) {
  const page = await browser.newPage({ javaScriptEnabled, viewport: { width, height: 900 } });
  page.setDefaultTimeout(5000);
  // Only serve the actual Pages build, including the project prefix.
  await page.route('**/*', async route => {
    const url = route.request().url();
    const path = url.slice(base.length);
    const file = pages.includes(path) ? path + 'index.html' : path;
    if (!url.startsWith(base) || !files.includes(file)) return route.abort();
    await route.fulfill({ path: new URL(file, site).pathname });
  });
  return page;
}

async function checkPages(width) {
  const page = await preview(width, false);
  const visible = page.locator('.edition:visible');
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
      assert.equal(await page.locator('form,button,textarea,iframe,input:not(.appearance input)').count(), 0);
      assert.deepEqual(await visible.locator('.appearance span').allTextContents(), labels[lang]);
      const parents = await visible.locator('.crumbs a').evaluateAll(links => links.map(a => a.href));
      assert.deepEqual(parents, pages.slice(0, index).map((_, i) => url(i)));
      const empty = await visible.locator('h1,h2,h3,p,a,dt,dd,code,samp,strong,legend,figcaption,.action').evaluateAll(elements =>
        elements.filter(el => !el.textContent.trim()).map(el => el.outerHTML));
      assert.deepEqual(empty, [], page.url());

      const images = visible.locator('img');
      assert.equal(await images.count(), [2, 2, 1, 4][index]);
      assert.ok(await images.evaluateAll(items => items.every(img => {
        if (!img.naturalWidth) return false;
        if (img.closest('.wordmark')) return img.alt === '';
        if (!img.alt.trim()) return false;
        if (img.closest('.cover')) return true;
        const id = img.style.clipPath.match(/#([\w-]+)/)?.[1];
        return id && document.getElementById(id)?.querySelector('path');
      })), 'Missing image, alt text or clipping path on ' + page.url());
      if (index === 0) {
        await visible.locator('summary').press('Enter');
        assert.equal(await visible.locator('.later dt:visible').count(), 7);
      }
      if (index === 2) {
        assert.equal(await visible.locator('.bill dd').count(), 3);
        assert.equal(await visible.locator('.bill dd').last().innerText(), { en: '$2.50', ru: '100 ₽', de: '2,50 €' }[lang]);
      }
      const colors = new Set();
      for (const colorScheme of ['light', 'dark']) {
        await page.emulateMedia({ colorScheme });
        colors.add(await background(page));
        await fits(page);
      }
      assert.equal(colors.size, 2, 'The palette should follow the system setting');
      // Override the dark system theme with the keyboard, even without JavaScript.
      await visible.locator('[value="system"]').press('ArrowRight');
      assert.equal(await background(page), [...colors][0]);
      await visible.locator('[value="light"]').press('ArrowLeft');
      const other = { en: 'ru', ru: 'de', de: 'en' }[lang];
      await visible.locator(`[hreflang="${other}"]`).click();
      assert.equal(await visible.getAttribute('lang'), other);
      assert.equal(page.url(), base + path + '#' + other);
      await page.reload();
      assert.equal(await visible.getAttribute('lang'), other);
      await page.goBack();
      assert.equal(await visible.getAttribute('lang'), lang);
      if (index < pages.length - 1) await visible.locator('.entry').press('Enter');
    }
    assert.equal(await visible.locator('mark').innerText(), price);
    assert.equal(await visible.locator('.paper samp').innerText(), price);
    assert.ok((await visible.locator('pre').textContent()).includes(`System.out.println("${price}");`));
    assert.equal(await visible.locator('samp').last().innerText(), 'Hello, Money\n' + price);
    await visible.locator('footer a').first().click();
    await page.waitForURL(url(2));
    await visible.locator('.wordmark').click();
    await page.waitForURL(url(0));
    console.log(`PASS ${lang} at ${width}px, all four pages, artwork and both palettes without scripts`);
  }
  await page.close();
}

async function checkPreference() {
  const page = await preview(390, true);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const visible = page.locator('.edition:visible');
  const select = mode => visible.locator(`[value="${mode}"] + span`).click();
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto(base);
  const light = await background(page);
  await select('dark');
  const dark = await background(page);
  assert.notEqual(dark, light);
  for (const [index, lang] of ['ru', 'de', 'en', 'ru'].entries()) {
    await visible.locator(`[hreflang="${lang}"]`).click();
    await page.locator(`html[lang="${lang}"]`).waitFor();
    assert.equal(await background(page), dark);
    await page.reload();
    assert.ok(await visible.locator('[value="dark"]').isChecked());
    assert.equal(await background(page), dark);
    await fits(page);
    if (index < 3) await visible.locator('.entry').click();
  }
  await page.emulateMedia({ media: 'print' });
  assert.equal(await background(page), 'rgb(255, 255, 255)');
  assert.ok(await visible.locator('.appearance').isHidden());
  await page.emulateMedia({ media: 'screen' });
  await select('system');
  await page.emulateMedia({ colorScheme: 'dark' });
  assert.equal(await background(page), dark);
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('Blocked', 'SecurityError'); } });
  });
  await page.reload();
  await select('light');
  assert.equal(await background(page), 'rgb(255, 255, 255)');
  await visible.locator('[hreflang="de"]').click();
  assert.ok(await visible.locator('[value="light"]').isChecked());
  assert.deepEqual(errors, []);
  console.log('PASS theme across pages, languages, reload, print and blocked storage');
  await page.close();
}

try {
  for (const width of [320, 390, 1366]) await checkPages(width);
  await checkPreference();
} finally {
  await browser.close();
}
