const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');

test('visit pages show a photo with alt, width, height and srcset', () => {
  for (const file of ['besok.html', 'en/visit.html']) {
    const html = fs.readFileSync(path.join(root, file), 'utf8');
    const img = (html.match(/<img\s[^>]*>/g) || []).find((tag) => /\ssrc="[^"]*img\/photos\//.test(tag));
    assert.ok(img, `${file}: no photo`);
    assert.match(img, /\salt="[^"]*\S[^"]*"/, file);
    assert.match(img, /\swidth="\d+"/, file);
    assert.match(img, /\sheight="\d+"/, file);
    assert.match(img, /\ssrcset="[^"]+"/, file);
    for (const item of img.match(/\ssrcset="([^"]+)"/)[1].split(',')) {
      const src = item.trim().split(/\s+/)[0];
      assert.ok(fs.existsSync(path.join(root, path.dirname(file), src)), `${file}: ${src}`);
    }
  }
});
