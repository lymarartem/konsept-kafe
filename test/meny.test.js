const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
const main = (file) => read(file).match(/<main[\s\S]*<\/main>/)[0];

const menus = [
  ['meny.html', ['Kaffe og te', 'Fra ovnen', 'Til lunsj'],
    'Prisene står på tavla over disken.', 'Spør oss om allergener.'],
  ['en/menu.html', ['Coffee and tea', 'From the oven', 'For lunch'],
    'Prices are on the board above the counter.', 'Ask us about allergens.'],
];

const counts = (file) => (main(file).match(/<section[\s\S]*?<\/section>/g) || [])
  .map((section) => (section.match(/<li>/g) || []).length);

test('menu pages have the three sections in order', () => {
  for (const [file, names] of menus) {
    const headings = [...main(file).matchAll(/<h2[^>]*>([^<]+)<\/h2>/g)].map((m) => m[1]);
    assert.deepStrictEqual(headings, names, file);
  }
});

test('each section has five or six items, the same number in both languages', () => {
  const nb = counts('meny.html');
  assert.strictEqual(nb.length, 3);
  assert.ok(nb.every((n) => n === 5 || n === 6), String(nb));
  assert.deepStrictEqual(counts('en/menu.html'), nb);
});

test('menu pages say where the prices are and how to ask about allergens', () => {
  for (const [file, , prices, allergens] of menus) {
    assert.ok(main(file).includes(prices), file);
    assert.ok(main(file).includes(allergens), file);
  }
});

test('menu pages show no prices', () => {
  for (const [file] of menus) {
    const html = main(file);
    // Tags are dropped so that <h1> and photo sizes do not count; alt texts are read aloud, so they do.
    const alts = [...html.matchAll(/\salt="([^"]*)"/g)].map((m) => m[1]);
    const words = [html.replace(/<[^>]*>/g, ' '), ...alts].join(' ');
    assert.doesNotMatch(words, /\bkr\b|\bNOK\b|\d/i, file);
  }
});

test('menu pages have three complete images with different alt texts', () => {
  for (const [file] of menus) {
    const images = read(file).match(/<img\s[^>]*>/g) || [];
    assert.strictEqual(images.length, 3, file);
    const alts = images.map((img) => {
      for (const name of ['alt', 'width', 'height', 'srcset', 'sizes']) {
        assert.match(img, new RegExp(`\\s${name}="[^"]+"`), `${file}: ${name}`);
      }
      return img.match(/\salt="([^"]*)"/)[1];
    });
    assert.strictEqual(new Set(alts).size, 3, file);
  }
});
