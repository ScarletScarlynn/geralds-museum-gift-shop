import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const shopFloor = readFileSync(new URL('../src/shop-floor.js', import.meta.url), 'utf8');

test('shop canvas shell is present with fixed layout and jar counter', () => {
  assert.match(html, /<canvas[^>]*id="shop"/);
  assert.match(html, /width="960"/);
  assert.match(html, /height="540"/);
  assert.match(html, /id="jar-counter"/);
  assert.match(html, /Jar: 0/);
});

test('shop floor wires pointer, keyboard, and animation input', () => {
  assert.match(shopFloor, /addEventListener\('pointerdown'/);
  assert.match(shopFloor, /addEventListener\('pointermove'/);
  assert.match(shopFloor, /addEventListener\('keydown'/);
  assert.match(shopFloor, /requestAnimationFrame/);
  assert.match(shopFloor, /let jarEntries = 0/);
});
