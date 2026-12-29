// Prüft die Brücke der Android-App zwischen Mediensteuerung und Anzeige
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const befehle = [], fenster = {};
let jetzt = 0;
const S = new Function('window', 'Handy', 'localStorage', 'performance', `${readFileSync(new URL('../android/web/bruecke.js', import.meta.url), 'utf8')}\nreturn Spicetify;`)(fenster, { befehl: (...a) => befehle.push(a) }, {}, { now: () => jetzt });
const lied = { id: '', titel: 'Probe', wer: 'Eins, Zwei', album: 'A', dauer: 60000, bild: 'https://x/1' };

test('Stelle läuft mit, hält in der Pause und endet am Songende', () => {
  fenster.gkZustand({ lied, spielt: true, ms: 1000, tempo: 1 }); jetzt += 500;
  assert.equal(S.Player.getProgress(), 1500);
  jetzt += 1e6; assert.equal(S.Player.getProgress(), 60000);
  fenster.gkZustand({ lied, spielt: false, ms: 2000 }); jetzt += 500;
  assert.equal(S.Player.getProgress(), 2000);
});
test('Lied ohne Spotify-Kennung bekommt eine eigene, Interpreten werden getrennt', () => {
  assert.equal(S.Player.data.item.uri, 'spotify:track:Probe|Eins, Zwei');
  assert.deepEqual(S.Player.data.item.artists.map(a => a.name), ['Eins', 'Zwei']);
  fenster.gkZustand({ lied: null, spielt: false, ms: 0 }); assert.equal(S.Player.data.item, null);
});
test('Befehle gehen an die Mediensteuerung, die Stelle als ganze Zahl', () => {
  S.Player.togglePlay(); S.Player.seek(1234.6); S.Player.next();
  assert.deepEqual(befehle, [['spiele', 0], ['stelle', 1235], ['weiter', 0]]);
});
