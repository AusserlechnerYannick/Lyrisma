// Prüft die Brücke der Android-App: Spotifys Zustandsspeicher rein, Mediensteuerung raus, dazu die Einträge der Bibliothek
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const lies = n => readFileSync(new URL(`../android/web/${n}.js`, import.meta.url), 'utf8');
const befehle = [], tun = Object.fromEntries(['play', 'pause', 'seekto', 'nexttrack'].map(n => [n, d => befehle.push([n, d.seekTime])]));
let jetzt = 0, playback = { current: null }, ruf;
const S = new Function('window', 'performance', 'klemme', 'document', `${lies('bruecke')}\nreturn Spicetify;`)({ gkFrueh: { tun, zugang: {} } }, { now: () => jetzt }, (x, a, b) => Math.min(b, Math.max(a, x)), {});
const { eintrag, pfadVon } = new Function(`${lies('bibliothek')}\nreturn { eintrag, pfadVon };`)();
const setze = p => { playback = { ...playback, ...p }; ruf(); };
const stand = (position, paused = false) => ({ paused, position, duration: 60000, track_window: { current_track: { uri: 'spotify:track:abc', name: 'Probe', artists: [{ name: 'Eins' }], album: { name: 'A', images: [{ url: 'gross', width: 640 }, { url: 'klein', width: 64 }] }, duration_ms: 60000 }, next_tracks: [] } });
S.verbinde({ getState: () => ({ playback }), subscribe: f => { ruf = f; } });

test('Stelle läuft mit, hält in der Pause und beim Nachladen und endet am Songende', () => {
  setze({ current: stand(1000) }); jetzt += 500; assert.equal(S.Player.getProgress(), 1500);
  setze({ isBuffering: true }); jetzt += 900; assert.equal(S.Player.getProgress(), 1500);
  setze({ isBuffering: false }); jetzt += 100; assert.equal(S.Player.getProgress(), 1600);
  jetzt += 1e6; assert.equal(S.Player.getProgress(), 60000);
  setze({ current: stand(2000, true) }); jetzt += 500; assert.equal(S.Player.getProgress(), 2000);
});
test('Lied kommt mit Bildern von klein nach groß an, ohne Lied ist es leer', () => {
  assert.equal(S.Player.data.item.uri, 'spotify:track:abc');
  assert.deepEqual(S.Player.data.item.images.map(b => b.url), ['klein', 'gross']);
  setze({ current: null }); assert.equal(S.Player.data.item, null);
});
test('Befehle gehen an die Mediensteuerung, die Stelle in Sekunden', () => {
  setze({ current: stand(0, true) }); S.Player.togglePlay(); S.Player.seek(1500); S.Player.next(); S.Player.back();
  assert.deepEqual(befehle, [['play', undefined], ['seekto', 1.5], ['nexttrack', undefined]]);
});
test('Bibliothek: Einträge und ihre Seiten, Unbekanntes fällt weg', () => {
  const e = d => eintrag({ item: { data: d } });
  assert.equal(e({ __typename: 'PseudoPlaylist', uri: 'spotify:user:x:collection', count: 3 }).name, 'Lieblingssongs');
  assert.equal(e({ __typename: 'Album', uri: 'spotify:album:1', name: 'B', artists: { items: [{ profile: { name: 'C' } }] } }).zusatz, 'Album · C');
  assert.equal(e({ __typename: 'Folder', uri: 'spotify:user:x:folder:1', name: 'D' }).ordner, true);
  assert.equal(e({ __typename: 'Neu', uri: 'x' }), null); assert.equal(eintrag({}), null);
  assert.deepEqual(['spotify:playlist:a1', 'spotify:user:x:collection', 'spotify:folder:1'].map(pfadVon), ['/playlist/a1', '/collection/tracks', null]);
});
