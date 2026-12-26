import assert from 'node:assert/strict';
import { chapters, levels, perspectives } from '../../_book/catalogue.mjs';

export async function checkBookmarks(page, base) {
  page.setDefaultTimeout(5000);
  for (const [from, to] of [
    ['?lang=de', 'de/'],
    ['?lang=ru&level=0&lesson=J04', 'practice.html?lang=ru&level=0&lesson=J04'],
    ['index.html?lang=en&level=2&case=6', 'practice.html?lang=en&level=2&case=6'],
  ]) {
    await page.goto(base + from);
    await page.waitForURL(base + to);
  }
  await page.locator('.brand').click();
  assert.equal(page.url(), base);
  await page.close();
  console.log('PASS language and exercise query links under the new project path');
}

const pathFor = (base, lang) => {
  const home = base + (lang === 'en' ? '' : lang + '/');
  return [home, home + 'java-backend/', home + 'java-backend/zero/', base + `book/hello-money/${lang}.html`];
};

export async function checkPath(page, base, lang, remember = false) {
  const errors = [];
  const track = response => { if (!response.ok()) errors.push(response.url()); };
  page.setDefaultTimeout(5000);
  page.on('response', track);
  page.on('pageerror', error => errors.push(error.message));
  const path = pathFor(base, lang);
  const other = { en: 'ru', ru: 'de', de: 'en' }[lang];
  const nextPath = pathFor(base, other);
  const fits = async () => assert.ok(await page.evaluate(() =>
    document.documentElement.scrollWidth <= innerWidth), 'Overflow at ' + page.url());
  const links = selector => page.locator(selector).evaluateAll(list => list.map(a => a.href));

  await page.goto(path[0]);
  assert.equal(await page.title(), 'Fintech from Zero');
  assert.equal(await page.locator('h1').textContent(), 'Fintech from Zero');
  if (remember) await page.locator('.appearance [value="dark"] + span').click();
  for (const [index, url] of path.entries()) {
    await page.waitForLoadState();
    assert.equal(page.url(), url);
    assert.equal(await page.locator('html').getAttribute('lang'), lang);
    assert.equal(await page.locator('h1').count(), 1);
    assert.deepEqual(await links('.crumbs a'), path.slice(0, index));
    assert.deepEqual(await links('.wordmark'), [path[0]]);
    assert.equal(await page.locator('.languages [aria-current]').getAttribute('hreflang'), lang);
    assert.ok(await page.locator('img').evaluateAll(imgs => imgs.every(img => img.naturalWidth)));
    assert.equal(await page.locator('script[src]').count(), 1);
    if (remember) assert.ok(await page.locator('.appearance [value="dark"]').isChecked());
    await fits();
    if (index === 0) {
      await page.locator('summary').press('Enter');
      assert.equal(await page.locator('.perspectives dt:visible').count(), perspectives.length);
      await fits();
    }
    if (index === 1) assert.equal(await page.locator('.later dt').count(), levels.length - 1);
    if (index === 2) {
      // Local amounts must keep their currency symbols even on narrow screens.
      if (lang !== 'en') {
        const prices = await page.locator('.introduction .lead').textContent();
        assert.equal(prices.match(/\d\u00a0[₽€]/g)?.length, 2);
      }
      assert.equal(await page.locator('.later dt').count(), chapters.filter(c => !c.published).length);
      assert.equal(await page.locator('.entry').count(), chapters.filter(c => c.published).length);
    }
    await page.locator(`.languages [hreflang="${other}"]`).click();
    await page.waitForURL(nextPath[index], { waitUntil: 'load' });
    assert.equal(page.url(), nextPath[index]);
    await page.reload();
    await fits();
    await page.goBack();
    assert.equal(page.url(), url);
    if (index < 3) await page.locator('.entry').first().press('Enter');
  }
  await page.locator('footer a').first().click();
  assert.equal(page.url(), path[2]);
  await page.locator('.crumbs a').last().click();
  assert.equal(page.url(), path[1]);
  await page.locator('.wordmark').click();
  await page.waitForURL(path[0], { waitUntil: 'load' });
  assert.equal(page.url(), path[0]);
  assert.deepEqual(errors, []);
  page.off('response', track);
  console.log(`PASS home → profession → level → lesson and back, ${lang}, ${page.viewportSize().width}px`);
}
