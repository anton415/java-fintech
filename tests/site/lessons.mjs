import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

function validate({ lessonPath, lessonText, glossary }) {
  function translated(key, value) {
    const parts = value?.split('|');
    assert.ok(parts?.length === 3 && parts.every(text => text.trim()), `Missing EN/RU/DE text: ${key}`);
  }
  for (const [key, text] of Object.entries(lessonText)) translated(key, text);
  for (const [key, entry] of Object.entries(glossary)) {
    translated(key, entry.term);
    translated(key, entry.definition);
  }
  const earlier = new Set();
  for (const lesson of lessonPath) {
    const { id, prerequisites = [] } = lesson;
    assert.match(id, /^J[0-9]+$/);
    assert.ok(!earlier.has(id), `Duplicate lesson: ${id}`);
    translated(id + '.title', lesson.title);
    // A prerequisite must be a known earlier topic, even when it is still planned.
    for (const required of prerequisites) {
      assert.ok(earlier.has(required), `Invalid prerequisite: ${id} → ${required}`);
    }
    earlier.add(id);
    if (lesson.planned) continue;
    assert.ok(Array.isArray(lesson.prerequisites) && lesson.file && lesson.starter && lesson.method);
    for (const field of ['objective', 'rule', 'explanation']) translated(id + '.' + field, lesson[field]);
    for (const field of ['inputs', 'steps', 'checks', 'hints', 'terms']) {
      assert.ok(lesson[field]?.length, `Missing ${id}.${field}`);
    }
    for (const input of lesson.inputs) translated(id + '.' + input.id, input.label);
    for (const step of lesson.steps) translated(id + '.step', step.text);
    for (const hint of lesson.hints) translated(id + '.hint', hint);
    for (const key of lesson.terms) assert.ok(glossary[key], `Unknown glossary term: ${key}`);
  }
}

export async function checkDefinitions(page) {
  const data = await page.evaluate(() => ({ lessonPath, lessonText, glossary }));
  validate(data);
  const j04 = data.lessonPath.find(item => item.id === 'J04');
  const read = async file => (await readFile(new URL('../j04/' + file, import.meta.url), 'utf8')).trim();
  assert.equal(j04.starter, await read('starter/BudgetAlert.java'));
  const guided = (await read('cases.csv')).split(/\r?\n/).filter(line => line.startsWith('guided,'));
  assert.deepEqual(j04.checks.map(({ inputs, expected }) => ['guided', ...inputs, expected].join(',')), guided);

  // Corrupt only the copy returned by Playwright.
  const original = j04.objective;
  j04.objective = 'Compare| |Vergleichen';
  assert.throws(() => validate(data), /Missing EN\/RU\/DE text: J04.objective/);
  j04.objective = original;
  for (const id of ['F01', 'J04', 'J05', 'J99']) {
    j04.prerequisites = [id];
    assert.throws(() => validate(data), /Invalid prerequisite/);
  }
  console.log('PASS lesson translations, prerequisites, negative cases and J04 fixtures');
}

export async function checkLesson(page, base, lang, profile) {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.setDefaultTimeout(5000);
  const url = locale => base + `practice.html?lang=${locale}&level=0&lesson=J04`;
  const other = { en: 'ru', ru: 'de', de: 'en' }[lang];
  const code = page.locator('#code');
  const starter = await readFile(new URL('../j04/starter/BudgetAlert.java', import.meta.url), 'utf8');
  const edited = starter.trim().replace('>=', '>');
  const next = page.locator('#stepNext');
  const fits = () => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
  await page.goto(url(lang));
  assert.equal(await page.getAttribute('html', 'lang'), lang);
  assert.equal(await page.innerText('#lessonTitle'), {
    en: 'Compare amounts', ru: 'Сравнение сумм', de: 'Beträge vergleichen',
  }[lang]);
  assert.equal(await code.inputValue(), starter.trim());
  assert.equal(await page.locator('#path li').count(), await page.evaluate(() => lessonPath.length));
  assert.doesNotMatch(await page.locator('#path').textContent(), /\bJ[0-9]+\b/);
  const chapter = base + `book/hello-money/${lang}.html`;
  assert.equal(await page.locator('#book').evaluate(link => link.href), chapter);
  assert.deepEqual(await page.locator('#path a').evaluateAll(links => links.map(a => a.href)), [chapter, url(lang)]);
  assert.ok(await page.isHidden('#nextLesson'));
  assert.ok(await fits());
  if (process.env.LESSON_PREVIEWS) {
    await page.screenshot({ path: join(process.env.LESSON_PREVIEWS, `j04-${lang}-${profile}.png`), fullPage: true });
  }
  await code.focus();
  await page.keyboard.press('Tab');
  assert.ok(await page.locator('#spent:focus-visible').count());
  await next.press('Enter');
  assert.equal(await page.innerText('#stepCode'), '1000 >= 1000');
  await page.locator('#glossaryTitle').press('Space');
  assert.ok(await page.isVisible('#glossary'));
  const term = await page.innerText('#glossary');
  await page.locator('#checksTitle').click();
  assert.equal(await page.locator('#checks tr').count(), 4);
  assert.ok(await fits());
  await page.selectOption('#lang', other);
  assert.equal(page.url(), url(other));
  assert.notEqual(await page.innerText('#glossary'), term);
  assert.equal(await page.innerText('#stepCount'), '2 / 3');
  await page.locator('#stepBack').press('Space');
  assert.equal(await page.innerText('#stepCount'), '1 / 3');
  await next.click();
  await code.fill(edited);
  await page.fill('#spent', '842');
  await page.fill('#budget', '850');
  await page.selectOption('#lang', lang);
  async function verifyDraft() {
    assert.equal(page.url(), url(lang));
    assert.equal(await code.inputValue(), edited);
    assert.equal(await page.inputValue('#spent'), '842');
    assert.equal(await page.inputValue('#budget'), '850');
    assert.equal(await page.innerText('#stepCount'), '2 / 3');
    assert.ok(await next.isDisabled());
    assert.ok(await page.isHidden('#stepCode'));
  }
  await verifyDraft();
  await page.reload();
  await verifyDraft();
  await page.click('#relatedCase');
  assert.equal(await page.innerText('#number'), 'F01');
  assert.equal(await code.inputValue(), starter.trim());
  await page.click('#learn');
  await verifyDraft();
  await page.click('#reset');
  assert.equal(await page.innerText('#stepCount'), '1 / 3');
  await page.reload();
  assert.equal(await code.inputValue(), starter.trim());
  assert.ok(await next.isEnabled());
  if (!(await page.isVisible('#levels'))) await page.click('#pathTitle');
  await page.locator('#levels button').nth(2).click();
  assert.equal(page.url(), base + `practice.html?lang=${lang}&level=2&lesson=J04`);
  await page.click('#project');
  assert.equal(page.url(), base + `bank.html?lang=${lang}&level=2`);
  await page.goBack();
  await page.click('#catalogue');
  assert.equal(await page.innerText('#number'), 'F05');
  assert.deepEqual(errors, []);
  console.log(`PASS J04 ${lang} ${profile}: keyboard, language, resume, F01, bank and catalogue`);
}

export async function checkNavigation(page, base) {
  // A second fixture exists only in this browser to exercise both directions.
  await page.route('**/lessons.js', async route => {
    const response = await route.fetch();
    const body = await response.text() + `
      lessonPath[5] = { ...lessonPath[3], id: 'J06', project: undefined };
    `;
    await route.fulfill({ response, body });
  });
  await page.goto(base + 'practice.html?lang=en&level=0&lesson=J04');
  await page.click('#nextLesson');
  assert.match(page.url(), /lesson=J06$/);
  assert.ok(await page.isHidden('#project'));
  await page.click('#previousLesson');
  assert.match(page.url(), /lesson=J04$/);
  await page.goto(base + 'practice.html?lang=en&level=0&lesson=J05');
  assert.ok(await page.isHidden('#lessonIntro'));
  assert.equal(await page.innerText('#number'), 'F01');
  console.log('PASS previous and next skip planned topics, unavailable URLs fall back to cases');
}
