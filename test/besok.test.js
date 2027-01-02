const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
const files = ['besok.html', 'en/visit.html'];

test('visit pages show the four placeholders as plain text', () => {
  for (const file of files) {
    const list = read(file).match(/<dl[\s\S]*?<\/dl>/)[0];
    const values = [...list.matchAll(/<dd>([^<]*)<\/dd>/g)].map((m) => m[1]);
    assert.deepStrictEqual(values, ['[ADRESSE]', '[ÅPNINGSTIDER]', '[TELEFON]', '[E-POST]'], file);
  }
});

test('visit pages have no phone or mail links', () => {
  for (const file of files) assert.doesNotMatch(read(file), /(tel|mailto):/i, file);
});

test('visit pages show the map with alt, width and height', () => {
  for (const [file, word] of [[files[0], /stilisert/i], [files[1], /stylised/i]]) {
    const img = read(file).match(/<img\s[^>]*>/)[0];
    const src = img.match(/\ssrc="([^"]+)"/)[1];
    assert.strictEqual(path.join(path.dirname(file), src), path.join('img', 'kart.svg'), file);
    assert.match(img.match(/\salt="([^"]+)"/)[1], word, file);
    assert.match(img, /\swidth="800"/, file);
    assert.match(img, /\sheight="600"/, file);
  }
});

test('visit pages show a photo of the room with alt, size and srcset', () => {
  for (const file of files) {
    const img = (read(file).match(/<img\s[^>]*>/g) || []).find((tag) => /\ssrc="[^"]*img\/photos\//.test(tag));
    assert.ok(img, `${file}: no photo`);
    for (const name of ['alt', 'width', 'height', 'srcset']) {
      assert.match(img, new RegExp(`\\s${name}="[^"]+"`), `${file}: ${name}`);
    }
  }
});

test('the map is a small self-contained drawing without text', () => {
  const svg = read('img/kart.svg');
  assert.ok(Buffer.byteLength(svg) <= 40 * 1024);
  assert.match(svg, /viewBox="0 0 800 600"/);
  assert.doesNotMatch(svg, /<(script|image|text)[\s>/]/i);
  // The xmlns namespace is a name, not a link, so only references are checked.
  assert.doesNotMatch(svg, /(href\s*=\s*["']|url\(\s*["']?|@import\s+["'])\s*(https?:)?\/\//i);
});

const pages = ['index.html', 'meny.html', 'besok.html', 'en/index.html', 'en/menu.html', 'en/visit.html'];

test('every page with its largest images weighs under 1.5 MB', () => {
  const size = (file) => fs.statSync(path.join(root, file)).size;
  for (const file of pages) {
    const assets = [...read(file).matchAll(/<(?:img|script)\s[^>]*?src="([^"]+)"/g)]
      .map((m) => path.join(path.dirname(file), m[1]));
    const total = [file, 'css/styles.css', 'fonts/familjen-grotesk.woff2', 'favicon.svg', ...assets]
      .reduce((sum, item) => sum + size(item), 0);
    assert.ok(total < 1.5e6, `${file}: ${total}`);
  }
});

test('text colour pairs used by the pages pass WCAG AA', () => {
  const css = read('css/styles.css');
  const colour = (name) => css.match(new RegExp(`--${name}: (#[0-9a-f]{6});`))[1];
  const luminance = (hex) => [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
    .reduce((sum, c, i) => sum + c * [0.2126, 0.7152, 0.0722][i], 0);
  for (const [text, back] of [
    ['text', 'bg'], ['text', 'surface'], ['muted', 'bg'], ['muted', 'surface'],
    ['accent', 'bg'], ['accent', 'surface'], ['accent-deep', 'bg'], ['accent-deep', 'surface-blue'],
    ['surface', 'accent'], ['surface', 'accent-deep'],
  ]) {
    const [light, dark] = [colour(text), colour(back)].map(luminance).sort((a, b) => b - a);
    assert.ok((light + 0.05) / (dark + 0.05) >= 4.5, `${text} on ${back}`);
  }
});
