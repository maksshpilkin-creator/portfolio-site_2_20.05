import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { siteContentByLocale } from '../data/site-content.js';
import { calculateImpact } from '../scripts/components/impact.js';

test('all traffic settings round to whole events and use the actual projected visit count', () => {
  for (let growth = 0; growth <= 100; growth++) {
    const { stages, orders, revenue, averageOrder } = calculateImpact(growth);
    assert.deepEqual(stages.map(stage => stage.before), [1247, 586, 67, 29]);
    for (const stage of stages) {
      assert.equal(stage.after, Math.round(stage.before * (100 + growth) / 100));
      assert.equal(stage.gain, stage.after - stage.before);
      assert.equal(stage.rate, stage.after / stages[0].after);
    }
    assert.equal(orders, stages[3].after - 29);
    assert.equal(averageOrder, 7183);
    assert.equal(revenue, orders * averageOrder);
  }
});

test('static comparison matches the initial slider value and has both translations', async () => {
  const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  const section = html.split('id="impact"')[1].split('</section>')[0];
  const growth = Number(section.match(/type="range"[^>]+value="(\d+)"/)[1]);
  const { stages, orders, revenue, averageOrder } = calculateImpact(growth);
  assert.equal(growth, 43);
  assert.match(section, /step="1"/);
  const percent = rate => (rate * 100).toLocaleString('ru', { maximumFractionDigits: 1 }) + '%';
  assert.deepEqual(Array.from(section.matchAll(/<small>(.*?)<\/small>/g), m => m[1]), stages.map(stage => percent(stage.rate)));
  assert.ok(section.includes(`data-paid-share>${percent(stages[3].after / stages[2].after)}<`));
  assert.ok(section.replace(/\s/g, '').includes(`data-average-order>${averageOrder}₽<`));
  const cells = Array.from(section.matchAll(/<td>(.*?)<\/td>/g), m => Number(m[1].replace(/\s/g, '')));
  assert.deepEqual(cells, stages.flatMap(stage => [stage.before, stage.after, stage.gain]));
  assert.ok(section.includes(`data-extra-orders>+${orders}<`));
  assert.ok(section.replace(/\s/g, '').includes(`data-extra-revenue>+${revenue}₽<`));
  for (const [, key, fallback] of section.matchAll(/data-i18n="(\w+)">([^<]+)/g)) {
    assert.equal(siteContentByLocale.ru.static[key], fallback);
    assert.ok(siteContentByLocale.en.static[key], key);
  }
});
