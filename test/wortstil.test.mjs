// Prüft Seitenaufteilung und Pausenerkennung des Stils "Wort für Wort"
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const lies = n => readFileSync(new URL(`../src/${n}.js`, import.meta.url), 'utf8');
const W = new Function('E', 'el', 'klemme', `const CJK = /[぀-ヿ㐀-鿿]/;
${lies('woerter')}\n${lies('wortstil')}
return { teileAuf, baueSeiten, betontesWort, flugbahn, WortStil };`)({}, null, (x, a, b) => Math.min(b, Math.max(a, x)));

const zeile = (t0, text, je = 300) => { const worte = text.split(' ').map((t, i) => ({ text: t, t0: t0 + i * je, t1: t0 + (i + 1) * je })); return { t0, t1: worte.at(-1).t1, text, worte }; };
const lang = 'Diese erfundene Zeile ist absichtlich sehr lang damit sie auf mehrere Seiten und Reihen verteilt werden muss ohne ein Wort zu verlieren';

test('kein Wort geht verloren, Reihenfolge bleibt, Reihen bleiben kurz', () => {
  const s = W.baueSeiten([zeile(1000, 'Hallo'), zeile(3000, lang)]);
  assert.equal(s.flatMap(x => x.reihen.flat()).map(w => w.text).join(' '), `Hallo ${lang}`);
  for (const x of s) {
    assert.ok(x.reihen.length <= 3, `${x.reihen.length} Reihen`);
    for (const r of x.reihen) assert.ok(r.length && r.map(w => w.text).join(' ').length <= 34, r.map(w => w.text).join(' '));
  }
  s.forEach((x, i) => { if (s[i + 1]) assert.ok(x.ende <= s[i + 1].t0); });
});
test('Cover erscheint nur in langen Pausen', () => {
  const st = Object.assign(Object.create(W.WortStil.prototype), { seiten: W.baueSeiten([zeile(10000, 'eins zwei drei'), zeile(12000, 'vier fuenf'), zeile(40000, 'sechs sieben')]) });
  assert.equal(st.still(2000), true, 'Vorspiel');
  assert.equal(st.still(9500), false, 'kurz vor dem Einsatz');
  assert.equal(st.still(10300), false, 'mitten im Gesang');
  assert.equal(st.still(11900), false, 'zwischen zwei Zeilen');
  assert.equal(st.still(25000), true, 'lange Pause');
  assert.equal(st.still(60000), true, 'Nachspiel');
});
test('Wörter fliegen aus wechselnden Richtungen ein, weiter bei mehr Flugweite', () => {
  const b = (n, art = 'raum', weite = 1) => Object.fromEntries(Object.entries(W.flugbahn(n, art, weite)).map(([k, v]) => [k, parseFloat(v)])), strecke = f => Math.hypot(f.x, f.y);
  const l = [...Array(12).keys()].map(n => b(n)), viertel = new Set(l.map(f => `${f.x > 0}${f.y > 0}`));
  assert.equal(viertel.size, 4); assert.ok(l.some(f => f.z > 0) && l.some(f => f.z < 0)); assert.equal(b(5, 'bogen').z, 0);
  assert.ok(strecke(b(1, 'raum', 2)) > strecke(b(1)) && b(1, 'raum', 2).dauer > b(1).dauer); assert.ok([...Array(50).keys()].every(n => b(n, 'raum', 2).z < 7), 'nie hinter der Kamera');
});
test('Jeder Knopf hat sein Symbol, keines ist überflüssig', () => {
  const code = ['buehne', 'einstellungen', 'start', 'medien', ...['bauteile', 'seiten', 'gross', 'start'].map(n => `../android/web/${n}`)].map(lies).join('\n'), symbole = Object.keys(JSON.parse(readFileSync(new URL('../src/symbole.json', import.meta.url), 'utf8')));
  for (const [, name] of code.matchAll(/(?:knopf\('[^']+', |symbol\(|SYMBOLE\[)'([a-z-]+)'/g)) assert.ok(symbole.includes(name), name);
  for (const name of symbole) assert.ok(code.includes(`'${name}'`), `${name} wird nicht gebraucht`);
});
