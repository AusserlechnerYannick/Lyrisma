// Prüft die Aufteilung des Stils "Plakat"
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const lies = n => readFileSync(new URL(`../src/${n}.js`, import.meta.url), 'utf8');
const P = new Function('E', 'el', 'klemme', 'linsen', `const CJK = /[぀-ヿ㐀-鿿]/;
${lies('woerter')}\n${lies('wortstil')}\n${lies('plakatstil')}
return { teileStark, bauePlakate, grossesWort };`)({}, null, (x, a, b) => Math.min(b, Math.max(a, x)), { insertAdjacentHTML() {} });

const zeile = (t0, text, je = 300) => { const worte = text.split(' ').map((t, i) => ({ text: t, t0: t0 + i * je, t1: t0 + (i + 1) * je })); return { t0, t1: worte.at(-1).t1, text, worte }; };
const texte = g => g.map(w => w.text).join(' ');

test('Reihen enden mit einem starken Wort, das groß wird', () => {
  const r = P.teileStark(zeile(0, 'and we paint it over slowly').worte, 2);
  assert.deepEqual(r.map(texte), ['and we paint', 'it over slowly']);
  assert.deepEqual(r.map(x => P.grossesWort(x).text), ['paint', 'slowly']);
  assert.equal(P.grossesWort(zeile(0, 'light up the').worte).text, 'light');
  assert.equal(P.grossesWort(zeile(0, 'is it so').worte).text, 'is', 'ohne starkes Wort das längste');
  assert.equal(P.grossesWort(zeile(0, 'your fucking').worte).text, 'your', 'Derbes nur, wenn sonst nichts da ist');
});
test('kein Wort geht verloren, Satzzeichen am Rand schon, leere Zeilen stören nicht', () => {
  const lang = 'Diese erfundene Zeile ist absichtlich sehr lang damit sie auf mehrere Seiten verteilt werden muss ohne ein Wort zu verlieren';
  const s = P.bauePlakate([zeile(0, '♪'), zeile(1000, '(Hallo, „du“!)'), zeile(5000, "don't – stop..."), zeile(9000, lang)]);
  assert.equal(s.flatMap(x => x.worte).map(w => w.text).join(' '), `Hallo du! don't stop ${lang}`);
  for (const x of s) assert.ok(x.worte.length && texte(x.worte).length <= 44, texte(x.worte));
  s.forEach((x, i) => { assert.ok(x.ende > x.worte.at(-1).t0, 'letztes Wort ist zu sehen'); if (s[i + 1]) assert.ok(x.ende <= s[i + 1].t0); });
});
test('schnell Gesungenes bleibt länger auf einer Seite', () => {
  const text = 'every little shadow has another colour';
  assert.equal(P.bauePlakate([zeile(0, text, 150)]).length, 1);
  assert.equal(P.bauePlakate([zeile(0, text, 700)]).length, 2);
});
