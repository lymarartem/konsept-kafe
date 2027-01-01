const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
const attr = (tag, name) => (tag.match(new RegExp(`\\s${name}="([^"]*)"`)) || [])[1];

const homes = [
  ['index.html', ['Tidlig', 'Formiddag', 'Ettermiddag']],
  ['en/index.html', ['Early', 'Late morning', 'Afternoon']],
];

test('home pages tell the day in three parts, each with its own lazy photo', () => {
  for (const [file, names] of homes) {
    const parts = read(file).match(/<article[\s\S]*?<\/article>/g) || [];
    assert.deepStrictEqual(parts.map((part) => part.match(/<h3>([^<]+)<\/h3>/)[1]), names, file);
    const alts = parts.map((part) => {
      const img = part.match(/<img\s[^>]*>/)[0];
      for (const name of ['alt', 'width', 'height', 'srcset', 'sizes']) assert.ok(attr(img, name), `${file}: ${name}`);
      assert.strictEqual(attr(img, 'loading'), 'lazy', file);
      return attr(img, 'alt');
    });
    assert.strictEqual(new Set(alts).size, 3, file);
  }
});

test('home pages keep the address and opening hours placeholders', () => {
  for (const [file] of homes) {
    const html = read(file);
    assert.ok(html.includes('[ADRESSE]'), file);
    assert.ok(html.includes('[ÅPNINGSTIDER]'), file);
  }
});

test('all six pages have the phone bar with two working links', () => {
  for (const [file, menu, visit] of [
    ['index.html', 'meny.html', 'besok.html'],
    ['meny.html', 'meny.html', 'besok.html'],
    ['besok.html', 'meny.html', 'besok.html'],
    ['en/index.html', 'menu.html', 'visit.html'],
    ['en/menu.html', 'menu.html', 'visit.html'],
    ['en/visit.html', 'menu.html', 'visit.html'],
  ]) {
    const dock = read(file).match(/<nav class="dock"[\s\S]*?<\/nav>/);
    assert.ok(dock, `${file}: no bar`);
    const links = dock[0].match(/<a\s[^>]*>/g);
    assert.deepStrictEqual(links.map((a) => attr(a, 'href')), [menu, visit], file);
    for (const a of links) {
      const href = attr(a, 'href');
      assert.ok(fs.existsSync(path.join(root, path.dirname(file), href)), `${file}: ${href}`);
      assert.strictEqual(attr(a, 'aria-current'), href === path.basename(file) ? 'page' : undefined, file);
    }
  }
});
