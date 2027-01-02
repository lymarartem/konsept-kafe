'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

// Посторонний человек, открывший сразу эту страницу, не понял, что это кафе.
test('visit pages say that this is a cafe', () => {
  for (const [file, word] of [['besok.html', /kafé/i], [path.join('en', 'visit.html'), /café/i]]) {
    const html = fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
    const main = html.slice(html.indexOf('<main'), html.indexOf('</main>'));
    assert.match(main, word, file);
  }
});
