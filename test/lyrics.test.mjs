// Prüft Lyrics-Leser und Seitenaufbau. Alle Texte sind erfunden.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const lies = n => readFileSync(new URL(`../src/${n}.js`, import.meta.url), 'utf8');
const E = { spotify: true, lrclib: true, lrcred: true, genius: true, geniusSchluessel: '' };
const antworten = new Map(), abgefragt = [];
const hole = async url => {
  abgefragt.push(url);
  for (const [k, v] of antworten) if (url.includes(k)) { if (v instanceof Error) throw v; return { json: async () => v, text: async () => v }; }
  throw new Error('404 test');
};
const L = new Function('E', 'hole', 'token', 'console', `${lies('lyrics')}
return { ausLrc, ausLyricsfile, ausText, ausGenius, gleicheAn, kernTitel, passt, schaetzeWorte, lyricsFuer, lyricsLager };`)(E, hole, async () => 'x', { debug() {} });

const heil = l => l.zeilen.every(z => Number.isFinite(z.t0) && Number.isFinite(z.t1) && z.t1 >= z.t0 && z.worte.every(w => w.text && Number.isFinite(w.t0) && Number.isFinite(w.t1) && w.t1 >= w.t0));
const datei = ende => `version: '1.0'
metadata:
  title: Probe
  instrumental: false
lines:
- text: "Der Mond: blau"
  start_ms: 1000
  end_ms: 3000
  words:
  - text: "Der "
    start_ms: 1000${ende ? '\n    end_ms: 1200' : ''}
  - text: 'Mond: '
    start_ms: 1300${ende ? '\n    end_ms: 1800' : ''}
  - text: blau
    start_ms: 2000${ende ? '\n    end_ms: 2900' : ''}
- text: Kater tanzen
  start_ms: 9000
  end_ms: 9900
  words:
  - text: "Ka"
    start_ms: 9000
  - text: "ter "
    start_ms: 9200
  - text: tanzen
    start_ms: 9400
`;

test('Lyricsfile mit und ohne Wortenden', () => {
  for (const ende of [true, false]) {
    const l = L.ausLyricsfile(datei(ende), 12000);
    assert.equal(l.art, 'wort');
    assert.ok(heil(l), `ende=${ende}`);
    assert.deepEqual(l.zeilen[0].worte.map(w => w.text), ['Der', 'Mond:', 'blau']);
    assert.deepEqual(l.zeilen[1].worte.map(w => w.text), ['Kater', 'tanzen']);
    assert.ok(l.zeilen[0].t1 >= 2900 && l.zeilen[0].t1 <= 3000);
  }
});
test('Instrumental und Wörter, die nicht zur Zeile passen', () => {
  assert.equal(L.ausLyricsfile('metadata:\n  instrumental: true\n', 1000).art, 'instrumental');
  const l = L.ausLyricsfile("lines:\n- text: Eins zwei\n  start_ms: 0\n  words:\n  - text: ganz anders\n    start_ms: 0\n", 5000);
  assert.equal(l.art, 'zeile');
  assert.deepEqual(l.zeilen[0].worte.map(w => w.text), ['Eins', 'zwei']);
});
test('LRC: mehrere Zeiten je Zeile, Notenzeilen fallen weg', () => {
  const l = L.ausLrc('[00:10.50][00:20.00]Hallo du\n[00:12.00]♪\n[00:15.00]Und weiter', 30000);
  assert.deepEqual(l.zeilen.map(z => [z.t0, z.text]), [[10500, 'Hallo du'], [15000, 'Und weiter'], [20000, 'Hallo du']]);
  assert.ok(heil(l));
  assert.ok(l.zeilen[0].t1 <= 12000, 'Zeile endet vor der nächsten');
});
test('geschätzte Wörter bleiben in der Zeile und strecken sich nicht über Pausen', () => {
  const w = L.schaetzeWorte('Kurze Zeile', 0, 60000);
  assert.ok(w.at(-1).t1 < 3000);
  assert.ok(L.schaetzeWorte('Viele viele kleine Wörter', 0, 800).at(-1).t1 <= 800);
});
test('Genius-Einbettung wird gelesen, nicht ausgeführt', () => {
  const html = '<div class=\\"rg_embed_body\\"><p>[Strophe 1]<br/>\\nKatz &amp; Maus<br/>\\n<a href=\\"x\\">Es\\\'s <i>sp&auml;t</i></a></p></div>'.replace('sp&auml;t', 'sp&#228;t');
  const l = L.ausGenius(`document.write(JSON.parse('${JSON.stringify('X').replace('X', html.replace(/\\"/g, '\\\\\\"').replace(/\\n/g, '\\\\n'))}'))`);
  assert.equal(l.art, 'ohne');
  assert.deepEqual(l.zeilen.map(z => z.text), ['Katz & Maus', "Es's spät"]);
  assert.equal(L.ausGenius('nichts'), null);
});
test('Titelvergleich', () => {
  assert.equal(L.kernTitel('Blau (feat. Wer) - Remastered 2011'), L.kernTitel('blau'));
  const l = { titel: 'Blau', kuenstler: ['Ka'], dauer: 100000 };
  assert.ok(L.passt(l, 'BLAU', 'Ka & Bo', 102));
  assert.ok(!L.passt(l, 'BLAU', 'Kai', 102));
  assert.ok(!L.passt(l, 'Blau', 'Ka', 130));
});
test('Wortzeiten einer anderen Fassung werden verschoben oder verworfen', () => {
  const texte = ['eins a', 'zwei b', 'drei c', 'vier d', 'fuenf e'];
  const bau = f => ({ art: 'wort', zeilen: texte.map((text, i) => { const t0 = f(i); return { t0, t1: t0 + 900, text, worte: [{ text, t0, t1: t0 + 900 }] }; }) });
  const grob = { ...bau(i => i * 3000), art: 'zeile' };
  const v = L.gleicheAn(bau(i => i * 3000 + 1500), grob);
  assert.equal(v.zeilen[2].t0, 6000);
  assert.equal(v.zeilen[2].worte[0].t0, 6000);
  assert.equal(L.gleicheAn(bau(i => i * 5000), grob), null);
});
test('Ausfall wird nicht als "keine Lyrics" gemerkt, 404 schon', async () => {
  const l = { uri: 'spotify:track:a', id: 'a', istLied: true, titel: 'Blau', kuenstler: ['Ka'], album: 'X', dauer: 60000 };
  antworten.set('lrclib.net/api/search', new Error('429 lrclib.net'));
  await assert.rejects(L.lyricsFuer(l));
  assert.equal(L.lyricsLager.has(l.uri), false);
  antworten.set('lrclib.net/api/search', []); antworten.set('lrc.red/search', { hits: [] });
  assert.equal(await L.lyricsFuer(l), null);
  assert.equal(L.lyricsLager.has(l.uri), true);
});
test('Genius nur mit Schlüssel und nur, wenn sonst nichts da ist', async () => {
  const l = { uri: 'spotify:track:b', id: 'b', istLied: true, titel: 'Blau', kuenstler: ['Ka'], album: 'X', dauer: 60000 };
  assert.ok(!abgefragt.some(u => u.includes('genius')));
  E.geniusSchluessel = 'k';
  antworten.set('api.genius.com/search', { response: { hits: [{ result: { id: 7, title: 'Blau', primary_artist: { name: 'Ka' } } }] } });
  antworten.set('genius.com/songs/7/embed.js', `JSON.parse('"<div class=\\\\"rg_embed_body\\\\">Nur ein Satz</div>"')`);
  const r = await L.lyricsFuer(l);
  assert.equal(r.quelle, 'Genius');
  assert.equal(r.zeilen[0].text, 'Nur ein Satz');
});

test('Lokale Datei ohne Interpret: Titel plus genaue Länge, Genius wird nicht geraten', async () => {
  const l = { uri: 'spotify:local:::Probe:185', istLied: true, titel: 'Probe', kuenstler: [], album: '', dauer: 185000 };
  assert.ok(L.passt(l, 'Probe', 'Irgendwer', 186)); assert.ok(!L.passt(l, 'Probe', 'Irgendwer', 188)); assert.ok(!L.passt(l, 'Andere', 'Irgendwer', 185));
  assert.ok(L.passt({ ...l, kuenstler: ['Irgendwer'] }, 'Probe', 'Irgendwer', 188));
  antworten.clear(); abgefragt.length = 0; L.lyricsLager.clear(); E.geniusSchluessel = 'x';
  antworten.set('lrclib.net/api/search', [{ trackName: 'Probe', artistName: 'Falsch', duration: 201, syncedLyrics: '[00:01.00] falsch' }, { trackName: 'Probe', artistName: 'Richtig', duration: 185, syncedLyrics: '[00:01.00] richtig erfunden' }]);
  const r = await L.lyricsFuer(l); E.geniusSchluessel = '';
  assert.equal(r.zeilen[0].text, 'richtig erfunden');
  assert.ok(!abgefragt.some(u => u.includes('api/get') || u.includes('artist_name') || u.includes('genius')), abgefragt.join('\n'));
});
