import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

const asset = name => readFile(new URL('../../book/' + name, import.meta.url), 'utf8');
const css = await asset('reading.css');
const script = await asset('appearance.js');
const palette = new Map(Array.from(
  css.matchAll(/--([\w-]+): light-dark\((#[\da-f]{6}), (#[\da-f]{6})\)/gi),
  ([, name, light, dark]) => [name, [light, dark]],
));

function luminance(hex) {
  const values = hex.slice(1).match(/../g).map(c => parseInt(c, 16) / 255)
    .map(c => c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return values[0] * 0.2126 + values[1] * 0.7152 + values[2] * 0.0722;
}

for (const [index, theme] of ['light', 'dark'].entries()) {
  test(theme + ' palette contrast', t => {
    const score = (a, b) => {
      const pair = [a, b].map(k => luminance(palette.get(k)[index]) + 0.05);
      return Math.max(...pair) / Math.min(...pair);
    };
    const types = [
      ['text', 4.5, {
        ink: ['page', 'paper', 'wash', 'receipt', 'warning'],
        green: ['page', 'paper', 'wash', 'receipt'],
        rust: ['warning'], muted: ['page'], 'mark-ink': ['mark'],
        'block-ink': ['block'], 'block-label': ['block'], 'block-accent': ['block'],
      }],
      ['essential graphics and control states', 3, {
        edge: ['page', 'paper', 'receipt', 'wash'], rust: ['page', 'wash'],
        ink: ['paper', 'wash', 'receipt'], 'mark-ink': ['mark'], green: ['wash', 'page'],
      }],
    ];
    for (const [type, threshold, combinations] of types) {
      let lowest = Infinity;
      for (const [a, backgrounds] of Object.entries(combinations)) {
        for (const b of backgrounds) {
          const ratio = score(a, b);
          assert.ok(ratio >= threshold, a + ' against ' + b + ' only ' + ratio);
          lowest = Math.min(lowest, ratio);
        }
      }
      t.diagnostic(type + ' minimum ' + lowest.toFixed(2) + ':1');
    }
  });
}

// Simulate only preference storage. The site suite tests rendered CSS and native controls.
function preferences(storage) {
  const listeners = {};
  const radios = Array.from({ length: 3 }, () => ['system', 'light', 'dark'].map(value => ({
    value, checked: value === 'system',
    addEventListener(name, callback) { this[name] = callback; },
  }))).flat();
  runInNewContext(script, {
    document: { querySelectorAll: () => radios },
    window: { addEventListener: (name, callback) => { listeners[name] = callback; } },
    localStorage: storage,
  });
  return {
    choose(value) {
      const radio = radios.find(r => r.value === value);
      radio.checked = true;
      radio.change();
    },
    expect(value) {
      assert.deepEqual(radios.filter(r => r.checked).map(r => r.value), [value, value, value]);
    },
    listeners,
  };
}

test('remember manual preferences and synchronize the three offline editions', () => {
  const data = new Map([['jf.book.appearance', 'invalid'], ['jf.lesson', 'J04']]);
  const storage = { getItem: key => data.get(key), setItem: (key, value) => data.set(key, value) };
  const doc = preferences(storage);
  doc.expect('system');
  doc.choose('dark');
  doc.expect('dark');
  const reload = preferences(storage);
  reload.expect('dark');
  reload.choose('light');
  doc.listeners.pageshow({ persisted: true });
  doc.expect('light');
  doc.listeners.storage({ key: 'jf.book.appearance', newValue: 'system' });
  doc.expect('system');
  assert.equal(data.get('jf.lesson'), 'J04');
});

test('blocked storage keeps manual controls usable', () => {
  const blocked = () => { throw Error('Storage disabled'); };
  const doc = preferences({ getItem: blocked, setItem: blocked });
  for (const mode of ['dark', 'light', 'system']) {
    doc.choose(mode);
    doc.expect(mode);
  }
});
