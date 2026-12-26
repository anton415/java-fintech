// Run node _book/build.mjs after changing the catalogue or templates.
// Serve plain HTML on Pages so reading and language changes need no scripts.
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { dirname, relative } from 'node:path/posix';
import { languages, levels, chapters, profession, perspectives } from './catalogue.mjs';
import { labels } from './labels.mjs';

const root = new URL('../', import.meta.url);
const brand = 'Fintech from Zero';
const locales = { en: 'English', ru: 'Русский', de: 'Deutsch' };
const places = ['home', 'profession', 'level', 'lesson'];
const beginner = levels[0];
const arrow = '<svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12h17m-7-7 7 7-7 7"/></svg>';
const icons = {
  home: 'M8 7l-6 5 6 5m8-10 6 5-6 5M14 4l-4 16',
  profession: 'M12 21V11m0 3C5 14 3 10 3 6c6 0 9 2 9 8Zm0-3c0-6 4-9 10-9 0 6-4 9-10 9ZM6 21h12',
  level: 'M12 6C9 4 5 4 2 4v15c3 0 7 0 10 2 3-2 7-2 10-2V4c-3 0-7 0-10 2v15',
};

function route(page, lang, chapter) {
  const prefix = lang === 'en' ? '' : lang + '/';
  const role = prefix + profession.slug + '/';
  if (page === 'home') return prefix + 'index.html';
  if (page === 'profession') return role + 'index.html';
  if (page === 'level') return role + beginner.slug + '/index.html';
  return `book/${chapter.slug}/${lang}.html`;
}

async function emit(file, html) {
  const url = new URL(file, root);
  if (process.argv.includes('--check')) {
    if (await readFile(url, 'utf8') !== html) throw new Error(`Rebuild ${file} with node _book/build.mjs`);
    return;
  }
  await mkdir(new URL('.', url), { recursive: true });
  await writeFile(url, html);
}

// Preserve old case and runner bookmarks at this deployment's root.
// No exercise code or saved progress is loaded on a normal visit.
const oldLinks = `  <script>
    const params = new URLSearchParams(location.search);
    if (['level', 'case', 'lesson'].some(key => params.has(key))) {
      location.replace('./practice.html' + location.search + location.hash);
    } else if (['ru', 'de'].includes(params.get('lang'))) {
      location.replace('./' + params.get('lang') + '/' + location.hash);
    }
  </script>
`;

async function render(page, lang, chapter) {
  const file = route(page, lang, chapter);
  const local = path => {
    const rel = relative(dirname(file), path);
    return rel.startsWith('.') ? rel : './' + rel;
  };
  const href = (kind, locale = lang, item = chapter) =>
    local(route(kind, locale, item)).replace(/index\.html$/, '');
  const t = labels[lang];
  const tr = values => values[languages.indexOf(lang)];
  const names = { home: t.home, profession: tr(profession.title), level: tr(beginner.title), lesson: chapter && tr(chapter.title) };
  const descriptions = { home: t.invitation, profession: t.description, level: t.story };
  const title = page === 'home' ? brand : names[page] + ' — ' + brand;
  const paths = places.slice(0, places.indexOf(page));
  const crumbs = paths.length ? `
  <nav class="crumbs" aria-label="${t.path}">
    ${paths.map(kind => `<a href="${href(kind)}">${names[kind]}</a>`).join('<span aria-hidden="true">/</span>')}
    <span aria-hidden="true">/</span><span aria-current="page">${names[page]}</span>
  </nav>` : '';
  const header = `  <header class="masthead">
    <a class="wordmark" lang="en" href="${href('home')}"><img src="${local('book/mark.svg')}" width="38" height="38" alt="">${brand}</a>
    <nav class="languages" aria-label="${t.language}">
      ${languages.map(l => `<a href="${href(page,l)}" lang="${l}" hreflang="${l}" aria-label="${locales[l]}"${lang === l ? ' aria-current="page"' : ''}><span>${locales[l]}</span><abbr aria-hidden="true">${l.toUpperCase()}</abbr></a>`).join('\n      ')}
    </nav>
    <fieldset class="appearance">
      <legend>${t.theme}</legend>
      ${['system', 'light', 'dark'].map((value, i) => `<label title="${t.themes[i]}"><input type="radio" name="theme-${lang}" value="${value}"${i === 0 ? ' checked' : ''}><span>${t.themes[i]}</span></label>`).join('\n      ')}
    </fieldset>
  </header>${crumbs}`;

  if (chapter) {
    // Update only the book navigation. The lesson text and illustrations stay
    // directly editable in the three HTML files.
    const source = await readFile(new URL(file, root), 'utf8');
    const next = chapters.slice(chapters.indexOf(chapter) + 1).find(item => item.published);
    const footer = `  <footer>
    <a href="${href('level')}">← ${t.fullList}</a>
    ${next ? `<a href="${href('lesson', lang, next)}">${tr(next.title)} →</a>` : `<a href="#top">↑ ${t.top}</a>`}
  </footer>`;
    const html = source.replace(/<title>.*?<\/title>/, `<title>${title}</title>`)
      .replace(/  <link rel="(?:icon|stylesheet)"[\s\S]*?(?=  <script)/, `  <link rel="icon" href="../mark.svg">
  <link rel="stylesheet" href="../reading.css">
  <link rel="stylesheet" href="../navigation.css">
`)
      .replace(/  <header class="masthead">[\s\S]*?(?=  <main>)/, header + '\n')
      .replace(/  <footer>[\s\S]*?<\/footer>/, footer);
    return emit(file, html);
  }

  function active(item, link, action) {
    return `<a class="entry" href="${link}">
        <svg class="symbol" width="36" height="36" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[page]}"/></svg>
        <span class="entry-copy"><strong>${tr(item.title)}</strong><span>${tr(item.summary)}</span></span>
        <span class="action">${action} ${arrow}</span>
      </a>`;
  }
  function planned(title, items) {
    if (!items.length) return '';
    return `<h3 class="subheading">${title}</h3>
      <dl class="later">
        ${items.map(item => `<div><dt>${tr(item.title)}</dt><dd>${tr(item.summary)}</dd></div>`).join('\n        ')}
      </dl>`;
  }

  let body;
  if (page === 'home') {
    body = `<div class="cover">
      <div>
        <p class="kicker">${t.intro}</p>
        <h1 lang="en">Fintech <em>from <span>Zero</span></em></h1>
        <p class="lead">${t.invitation}</p>
      </div>
      <img src="${local('book/cover.webp')}" width="1080" height="720" fetchpriority="high" alt="${t.cover}">
    </div>
    <section class="directory">
      <h2>${t.choose}</h2>
      ${active(profession, href('profession'), t.start)}
      <details class="perspectives">
        <summary>${t.other}</summary>
        <p>${t.perspectives}</p>
        <dl class="later">
          ${perspectives.map(([role, question]) => `<div><dt>${tr(role)}</dt><dd>${tr(question)}</dd></div>`).join('\n          ')}
        </dl>
      </details>
    </section>`;
  } else if (page === 'profession') {
    const chapterPage = await readFile(new URL(route('lesson', lang, chapters[0]), root), 'utf8');
    const cutout = chapterPage.match(/<clipPath id="frame-terminal-[\s\S]*?<\/clipPath>/)[0];
    body = `<div class="introduction">
      <div>
        <p class="kicker">${t.profession}</p>
        <h1>${names.profession}</h1>
        <p class="lead">${t.description}</p>
      </div>
      <div class="terminal">
        <svg class="cutouts" aria-hidden="true" width="0" height="0"><defs>${cutout}</defs></svg>
        <img style="clip-path:url(#frame-terminal-${lang})" src="${local('book/hello-money/terminal.webp')}" width="960" height="640" alt="${t.terminal}">
      </div>
    </div>
    <section class="directory">
      <h2>${t.chooseLevel}</h2>
      ${active(beginner, href('level'), t.open)}
      ${planned(t.later, levels.slice(1))}
    </section>`;
  } else {
    body = `<div class="introduction">
      <div>
        <p class="kicker">${t.level} · ${names.level}</p>
        <h1>${t.beginner}</h1>
        <p class="lead">${t.story}</p>
      </div>
      <dl class="bill">
        ${[0,2,4].map(i => `<div><dt>${t.slip[i]}</dt><dd>${t.slip[i+1]}</dd></div>`).join('\n        ')}
      </dl>
    </div>
    <section class="directory">
      <h2>${t.lessons}</h2>
      ${chapters.filter(c => c.published).map(c => active(c, href('lesson', lang, c), t.read)).join('\n      ')}
      ${planned(t.planned, chapters.filter(c => !c.published))}
    </section>`;
  }

  await emit(file, `<!doctype html>
<!-- Generated by node _book/build.mjs -->
<html lang="${lang}">
<head>
  <meta charset="utf-8">
  <meta name="color-scheme" content="light dark">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="description" content="${descriptions[page]}">
  <title>${title}</title>
${file === 'index.html' ? oldLinks : ''}  ${languages.map(l => `<link rel="alternate" hreflang="${l}" href="${href(page,l)}">`).join('\n  ')}
  <link rel="icon" href="${local('book/mark.svg')}">
  <link rel="stylesheet" href="${local('book/reading.css')}">
  <link rel="stylesheet" href="${local('book/navigation.css')}">
  <script defer src="${local('book/appearance.js')}"></script>
</head>
<body id="top" class="guide">
${header}
  <main>
    ${body}
  </main>
  <footer>
    <span>${t.note}</span>
    <a href="https://github.com/anton415/fintech-from-zero">${t.project} ↗</a>
  </footer>
</body>
</html>
`);
}

for (const lang of languages) {
  for (const page of ['home', 'profession', 'level']) await render(page, lang);
  for (const chapter of chapters.filter(c => c.published)) await render('lesson', lang, chapter);
}
