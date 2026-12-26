import assert from 'node:assert/strict';

const lunch = {
  ru: ['Сэндвич 300 ₽', 'Кофе 300 ₽', '400 - 300', 'Сколько у меня денег?'],
  en: ['Sandwich $7.50', 'Coffee $7.50', '10.00 - 7.50', 'How much money do I have?'],
  de: ['Sandwich 7,50 €', 'Kaffee 7,50 €', '10,00 - 7,50', 'Wie viel Geld habe ich?'],
};

export async function checkChapter(page, base, lang) {
  const url = locale => base + `book/hello-money/${locale}.html`;
  const [receipt, coffee, expression, nextTitle] = lunch[lang];
  const print = value => `System.out.println("${value}");`;
  const other = { en: 'ru', ru: 'de', de: 'en' }[lang];
  const errors = [];
  page.on('response', r => { if (!r.ok()) errors.push(r.url()); });
  page.on('requestfailed', r => errors.push(`${r.failure().errorText} ${r.url()}`));
  page.setDefaultTimeout(5000);

  await page.goto(url(lang));
  assert.equal(await page.locator('html').getAttribute('lang'), lang);
  assert.equal(await page.locator('h1').textContent(), 'Hello, Money!');
  assert.equal(await page.locator('article script, form, textarea, iframe, article input').count(), 0);
  assert.equal(await page.locator('script').count(), 1);
  assert.equal(await page.locator('script').getAttribute('src'), '../appearance.js');
  assert.equal(await page.getByRole('radio').count(), 3);
  assert.ok(await page.locator('.appearance legend').textContent());
  assert.deepEqual(await page.locator('.appearance span').allTextContents(), {
    ru: ['Авто', 'Светлая', 'Тёмная'],
    en: ['System', 'Light', 'Dark'],
    de: ['System', 'Hell', 'Dunkel'],
  }[lang]);
  assert.equal(await page.locator('a[aria-current="page"]').getAttribute('hreflang'), lang);
  assert.doesNotMatch(await page.locator('body').textContent(), /\bJ\d+\b/);
  assert.equal(await page.locator('article img').count(), 3);
  assert.ok(await page.locator('article img').evaluateAll(images =>
    images.every(img => img.naturalWidth && img.alt.trim())));
  assert.ok(await page.locator('.comparison').getAttribute('aria-label'));
  assert.equal(await page.locator('figcaption:visible').count(), 2);
  assert.equal(await page.locator('article code').first().textContent(), print('Hello, Money'));
  const pieces = await page.locator('.fragments div span').allTextContents();
  assert.equal(pieces.join(''), 'hello, world!');
  assert.equal(await page.locator('.sources a[href^="https://"]').count(), 2);
  assert.equal(await page.locator('.source code').textContent(), print(receipt));
  assert.deepEqual(await page.locator('.pair code').allTextContents(), [print('Hello, Money!'), print(expression)]);
  assert.deepEqual(await page.locator('samp').allTextContents(), [
    'Hello, Money', 'hello, world!', 'Hello, Money!', receipt, expression, 'Hello, Money\n' + receipt,
  ]);
  assert.equal(await page.locator('.example .tag:visible').count(), 2);
  assert.deepEqual(await page.locator('.example code').allTextContents(), [
    print(coffee), `System.out.println("${receipt});`,
  ]);
  assert.deepEqual(await page.locator('pre b').allTextContents(), [print('Hello, Money'), print(receipt)]);
  assert.deepEqual(await page.locator('aside code').allTextContents(), ['Lunch.java', 'java Lunch.java']);
  assert.equal(await page.locator('.next h2').textContent(), nextTitle);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));

  // The actual chapter and controls must work even when scripts are disabled.
  await checkPalettes(page);
  const nextLanguage = page.locator(`nav a[hreflang="${other}"]`);
  await nextLanguage.press('Enter');
  await page.waitForURL(url(other), { waitUntil: 'load' });
  assert.equal(page.url(), url(other));
  await page.reload();
  assert.equal(await page.locator('html').getAttribute('lang'), other);
  await page.goBack();
  assert.equal(page.url(), url(lang));
  assert.deepEqual(errors, []);
  console.log(`PASS Hello, Money! ${lang}, ${page.viewportSize().width}px: text, output, illustrations, language links`);
}

const pageColor = page => page.locator('html').evaluate(el => getComputedStyle(el).backgroundColor);
const choice = (page, value) => page.locator(`.appearance input[value="${value}"]`);
const selectTheme = (page, value) => page.locator(`.appearance input[value="${value}"] + span`).click();

async function checkPalettes(page) {
  await page.emulateMedia({ colorScheme: 'light' });
  assert.ok(await choice(page, 'system').isChecked());
  const light = await pageColor(page);
  await page.emulateMedia({ colorScheme: 'dark' });
  const dark = await pageColor(page);
  assert.notEqual(dark, light);
  await choice(page, 'system').focus();
  await page.keyboard.press('ArrowRight');
  assert.ok(await choice(page, 'light').isChecked());
  assert.equal(await pageColor(page), light);
  await page.keyboard.press('ArrowRight');
  assert.ok(await choice(page, 'dark').isChecked());
  await page.emulateMedia({ colorScheme: 'light' });
  assert.equal(await pageColor(page), dark);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  assert.ok(await page.locator('article img').evaluateAll(imgs => imgs.every(img => {
    const ref = img.style.clipPath.match(/#([\w-]+)/)?.[1];
    return ref && document.getElementById(ref)?.querySelector('path');
  })));
  await page.emulateMedia({ media: 'print' });
  assert.equal(await pageColor(page), light);
  assert.ok(await page.locator('.appearance').isHidden());
  await page.emulateMedia({ media: 'screen' });
  await selectTheme(page, 'system');
  assert.equal(await pageColor(page), light);
}

export async function checkAppearance(page, base) {
  await page.goto(base + 'book/hello-money/ru.html');
  await checkPalettes(page);
  await selectTheme(page, 'dark');
  const dark = await pageColor(page);
  await page.locator('nav a[hreflang="en"]').click();
  await page.reload();
  assert.ok(await choice(page, 'dark').isChecked());
  assert.equal(await pageColor(page), dark);
  await page.goBack();
  assert.ok(await choice(page, 'dark').isChecked());
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      get() { throw new DOMException('Storage disabled', 'SecurityError'); },
    });
  });
  await page.goto(base + 'book/hello-money/de.html');
  await checkPalettes(page);
  console.log('PASS system changes, keyboard, manual override, print, language, reload and blocked storage');
}
