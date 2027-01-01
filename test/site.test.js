const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const site = 'https://lymarartem.github.io/konsept-kafe/';
const pairs = [
  ['index.html', 'en/index.html'],
  ['meny.html', 'en/menu.html'],
  ['besok.html', 'en/visit.html'],
];
const pages = pairs.flat();
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
const all = (html, re) => [...html.matchAll(re)].map((m) => m[1]);

function assertLocal(from, url) {
  if (/^(https?:|mailto:|tel:)/.test(url)) return;
  const [target, hash] = url.split('#');
  const file = !target ? path.join(root, from)
    : target.startsWith('/konsept-kafe/') ? path.join(root, target.slice('/konsept-kafe/'.length))
    : path.resolve(root, path.dirname(from), target);
  assert.ok(fs.existsSync(file), `${from}: ${url} does not exist`);
  if (hash) assert.ok(fs.readFileSync(file, 'utf8').includes(`id="${hash}"`), `${from}: no #${hash}`);
}

test('every page has title, description, one h1, lang and the concept note', () => {
  for (const [nb, en] of pairs) {
    for (const [file, lang, note] of [
      [nb, 'nb', 'Konsept — fiktivt merke, laget av Artem Lymar'],
      [en, 'en', 'Concept — fictional brand, made by Artem Lymar'],
    ]) {
      const html = read(file);
      assert.match(html, /<title>[^<]+<\/title>/, file);
      assert.match(html, /<meta name="description" content="[^"]+">/, file);
      assert.strictEqual(all(html, /<(h1)[\s>]/g).length, 1, file);
      assert.ok(html.includes(`<html lang="${lang}">`), file);
      assert.ok(html.includes(note), file);
      assert.ok(html.includes(`hreflang="nb" href="${site}${nb}"`), file);
      assert.ok(html.includes(`hreflang="en" href="${site}${en}"`), file);
    }
  }
});

test('titles and descriptions are unique', () => {
  for (const re of [/<title>([^<]+)<\/title>/g, /name="description" content="([^"]+)"/g]) {
    const values = [...pages, '404.html'].flatMap((file) => all(read(file), re));
    assert.strictEqual(new Set(values).size, pages.length + 1);
  }
});

test('local links and files exist', () => {
  for (const file of [...pages, '404.html']) {
    const html = read(file);
    all(html, /\s(?:href|src)="([^"]*)"/g).forEach((url) => {
      assert.ok(url && url !== '#', `${file}: empty link`);
      assertLocal(file, url);
    });
    all(html, /\ssrcset="([^"]*)"/g)
      .flatMap((set) => set.split(','))
      .forEach((item) => assertLocal(file, item.trim().split(/\s+/)[0]));
  }
  all(read('css/styles.css'), /url\("([^"]+)"\)/g).forEach((url) => assertLocal('css/styles.css', url));
});

test('home pages have a complete image and the photo credit', () => {
  for (const file of pairs[0]) {
    const html = read(file);
    const img = html.match(/<img\s[^>]*>/)[0];
    for (const name of ['width', 'height', 'alt', 'srcset', 'sizes']) {
      assert.match(img, new RegExp(`\\s${name}="[^"]+"`), `${file}: ${name}`);
    }
    assert.match(html, /Foto: <a href="https:\/\/pixabay\.com\/photos\/[^"]+">Engin Akyurt<\/a> \/ <a href="https:\/\/pixabay\.com">Pixabay<\/a>/);
  }
});

test('CSS respects reduced motion and CSS with JS stays under 60 KB', () => {
  const css = read('css/styles.css');
  assert.ok(css.includes('prefers-reduced-motion'));
  assert.ok(Buffer.byteLength(css) <= 60 * 1024);
});

test('404 sets a base only under the GitHub Pages path', () => {
  const script = read('404.html').match(/<script>([\s\S]*?)<\/script>/)[1];
  for (const [pathname, expected] of [['/konsept-kafe/en/missing', ['/konsept-kafe/']], ['/404.html', []]]) {
    const added = [];
    const document = { createElement: () => ({}), head: { appendChild: (el) => added.push(el.href) } };
    vm.runInNewContext(script, { document, location: { pathname } });
    assert.deepStrictEqual([...added], expected, pathname);
  }
});
