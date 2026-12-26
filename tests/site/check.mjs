import { checkPath, checkBookmarks } from './navigation.mjs';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { checkChapter, checkAppearance } from './book.mjs';
import { serve } from './serve.mjs';
import { checkDefinitions, checkLesson, checkNavigation } from './lessons.mjs';

const languages = [
  ['en', 'Java through finance', 'A transfer that survives a retry'],
  ['ru', 'Java в мире финансов', 'Перевод с безопасным повтором'],
  ['de', 'Java in der Finanzwelt', 'Eine Überweisung sicher wiederholen'],
];

async function check(page, base, lang, courseTitle, bankTitle) {
  const entry = base + `practice.html?lang=${lang}&level=0&case=1`;
  const course = base + `practice.html?lang=${lang}&level=2&case=6`;
  const bank = base + `bank.html?lang=${lang}&level=2`;
  const errors = [];
  const loaded = new Set();
  page.setDefaultTimeout(5000);
  page.on('pageerror', error => errors.push(error.message));
  page.on('requestfailed', request => errors.push(`${request.failure().errorText} ${request.url()}`));
  page.on('response', response => {
    if (response.ok()) loaded.add(response.url());
    else errors.push(`${response.status()} ${response.url()}`);
  });

  async function verify(url, title, level) {
    await page.waitForLoadState();
    assert.deepEqual(errors, []);
    assert.equal(page.url(), url);
    assert.equal(await page.locator('html').getAttribute('lang'), lang);
    assert.equal(await page.locator('#heading').innerText(), title);
    assert.equal(await page.locator('#levels button').nth(level).getAttribute('aria-pressed'), 'true');
  }

  await page.goto(entry);
  await verify(entry, courseTitle, 0);
  assert.equal(await page.locator('#number').innerText(), 'F01');
  for (const asset of ['styles.css', 'cases.js', 'lessons.js', 'course.js']) {
    assert.ok(loaded.has(base + asset), `Missing asset: ${base}${asset}`);
  }

  await page.goto(course);
  await verify(course, courseTitle, 2);
  await page.reload();
  await verify(course, courseTitle, 2);
  assert.equal(await page.locator('#number').innerText(), 'F06');

  await page.locator('#lab').click();
  await verify(bank, bankTitle, 2);
  await page.reload();
  await verify(bank, bankTitle, 2);
  await page.goBack();
  await verify(course, courseTitle, 2);
  await page.goForward();
  await verify(bank, bankTitle, 2);

  // Saved preferences could mask missing parameters on the return link.
  const back = page.locator('#back');
  assert.equal(await back.evaluate(link => link.href), base + `practice.html?lang=${lang}&level=2`);
  await back.click();
  await verify(course, courseTitle, 2);
  console.log(`PASS ${lang}: ${entry} → ${course} ⇄ ${bank}`);
}

const server = await serve(0, process.argv[2]);
const base = `http://127.0.0.1:${server.address().port}/fintech-from-zero/`;
let browser;
try {
  browser = await chromium.launch();
  await checkBookmarks(await browser.newPage(), base);
  const appearance = await browser.newPage({ viewport: { width: 320, height: 800 } });
  await checkAppearance(appearance, base);
  await appearance.close();
  for (const language of languages) {
    const page = await browser.newPage();
    await check(page, base, ...language);
    if (language[0] === 'en') await checkDefinitions(page);
    await page.close();
    for (const [profile, viewport] of [['desktop', { width: 1366, height: 900 }], ['phone', { width: 390, height: 844 }]]) {
      const chapter = await browser.newPage({ viewport, javaScriptEnabled: false });
      await checkPath(chapter, base, language[0]);
      await checkChapter(chapter, base, language[0]);
      await chapter.close();
      const lesson = await browser.newPage({ viewport, isMobile: profile === 'phone', hasTouch: profile === 'phone' });
      await checkLesson(lesson, base, language[0], profile);
      await lesson.close();
    }
  }
  for (const [lang] of languages) {
    const phone = await browser.newPage({ viewport: { width: 320, height: 720 } });
    await checkPath(phone, base, lang, true);
    await phone.close();
  }
  await checkNavigation(await browser.newPage(), base);
} finally {
  server.close();
  await browser?.close();
}
