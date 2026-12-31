// Prüft die Android-App ohne Handy: wer den Stand bestimmt, welcher Weg einen Song startet und wie Spotifys Antworten gelesen werden
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const lies = n => readFileSync(new URL(`../android/web/${n}.js`, import.meta.url), 'utf8');
const ID = 'spotify:track:4uLU6hMCjMI75M1A2tKUQC', ZWEI = 'spotify:track:0Fusk8kkbsfbjUmHIB4Yie', LISTE = 'spotify:playlist:37i9dQZF1DXcBWIGoYBM5M';
/** Spieler mit nachgestelltem Handy, Connect und Uhr. */
function baue({ hier = true, wirkt = true } = {}) {
  const w = { uhr: 0, handy: [], fern: [], gesucht: [], hinweise: [], fenster: {}, listen: new Set(), titel: [] };
  const Handy = { wach() {}, gemerkt: (titel, an) => { w.widget = an ? titel : ''; }, wecke: () => w.handy.push('wecke'), spotifyDa: () => true, befehl: (n, x) => w.handy.push([n, x]), spieleUri: u => { w.handy.push(['uri', u]); w.fenster.gkWeg('app'); }, inSpotify() {} };
  const verbund = { stand: null, aktiv: '', an: true, geraete: {}, hier: () => (hier ? { device_id: 'ich' } : null), verbinde() {}, async sende(ziel, b) { w.fern.push([ziel, b.endpoint, b.context?.uri, b.options?.skip_to?.track_uri, b.value]); if (b.endpoint === 'play' && wirkt) { this.aktiv = ziel; this.stand = { context_uri: b.context.uri, track: { uri: b.options.skip_to?.track_uri || ID }, is_playing: true, timestamp: Date.now(), position_as_of_timestamp: 0, duration: 1000 }; w.spieler.mische(); } } };
  const frage = async (name, v) => { if (w.daten?.[name]) return w.daten[name]; if (name === 'lookup') { if (w.kaputt) throw new Error('weg'); w.gesucht.push(...v.uris); return { lookup: v.uris.map(u => ({ _uri: u, data: { name: `Song ${u.slice(-4)}`, artists: { items: [{ uri: 'spotify:artist:x', profile: { name: 'Wer' } }] }, albumOfTrack: { uri: 'spotify:album:x', name: 'Album', coverArt: { sources: [{ url: 'https://b', width: 640 }] } }, duration: { totalMilliseconds: 1000 } } })) }; } return { lookup: v.uris.map(u => ({ data: { isCurated: w.listen.has(u) } })) }; };
  const el = () => ({ body: null }), DOMParser = class { parseFromString(t) { return { body: { textContent: t.replace(/<[^>]+>/g, '') } }; } };
  const kopf = lies('bauteile').split('\nfunction bildchen')[0].split('\n').filter(z => !/^const (taste|zeichen) /.test(z)).join('\n');
  const kern = readFileSync(new URL('../src/kern.js', import.meta.url), 'utf8').split('\n').find(z => z.startsWith('const bildUrl'));
  const r = new Function('window', 'performance', 'klemme', 'warte', 'Handy', 'verbund', 'frage', 'oberflaeche', 'melde', 'notiere', 'zugang', 'navigator', 'DOMParser', 'el', 'lager', `${kern}\n${kopf}\n${lies('spieler')}\nreturn { spieler, ding, infos, wischZiel, offline, einreihen };`)(w.fenster, { now: () => w.uhr }, (x, a, b) => Math.min(b, Math.max(a, x)), async ms => { w.uhr += ms; }, Handy, verbund, frage, { lied() { w.titel.push(w.spieler.item?.name); }, cover() {}, stand() {} }, t => w.hinweise.push(t), () => {}, { an: true }, { onLine: true }, DOMParser, el, { lies: async k => w.lager?.[k] && { v: w.lager[k] }, schreib: async (k, v) => { w.lager = { ...w.lager, [k]: v }; } });
  return Object.assign(w, r, { verbund });
}
const ruhe = () => new Promise(r => setTimeout(r, 5));
const lied = (mehr = {}) => ({ da: true, id: ID, titel: 'Probe', wer: 'Eins, Zwei', album: 'A', bild: 'https://c', dauer: 60000, ms: 1000, spielt: true, ...mehr });

test('Stelle läuft mit, hält in der Pause und endet am Songende', () => {
  const w = baue(); w.spieler.vomHandy(lied()); w.uhr += 500; assert.equal(w.spieler.stelle(), 1500);
  w.uhr += 1e6; assert.equal(w.spieler.stelle(), 60000);
  w.spieler.vomHandy(lied({ spielt: false, ms: 2000 })); w.uhr += 500; assert.equal(w.spieler.stelle(), 2000);
});
test('Unbekannte Songs werden einmal gesucht und nie in einer Endlosschleife', async () => {
  const w = baue(); w.spieler.vomHandy(lied({ id: '', titel: 'Eigene Datei' })); await ruhe();
  assert.match(w.spieler.item.uri, /^spotify:local:Eigene Datei/); assert.deepEqual(w.gesucht, []); assert.equal(w.spieler.item.artists.length, 2);
  w.spieler.vomHandy(lied()); await ruhe(); w.spieler.vomHandy(lied()); await ruhe(); assert.deepEqual(w.gesucht, [ID]); assert.equal(w.spieler.item.artists[0].uri, 'spotify:artist:x');
});
test('Läuft ein anderes Gerät, gilt dessen Stand und Befehle gehen dorthin', async () => {
  const w = baue(); w.spieler.vomHandy(lied()); Object.assign(w.verbund, { aktiv: 'pc', stand: { track: { uri: ZWEI }, is_playing: true, timestamp: Date.now(), position_as_of_timestamp: 5, duration: 1000 } }); w.spieler.mische(); await ruhe();
  assert.equal(w.spieler.item.uri, ZWEI); w.spieler.tue('pause'); await ruhe(); assert.deepEqual(w.fern, [['pc', 'pause', undefined, undefined, undefined]]); assert.deepEqual(w.handy, []);
  Object.assign(w.verbund, { aktiv: '', stand: null }); w.spieler.mische(); w.spieler.tue('weiter'); assert.equal(w.spieler.item.uri, ID); assert.deepEqual(w.handy, [['weiter', 0]]);
});
test('Song aus einer Playlist startet über Connect, sonst über die Spotify-App', async () => {
  const w = baue(); await w.spieler.spiele(LISTE, { uri: ZWEI }); assert.deepEqual(w.fern, [['ich', 'play', LISTE, ZWEI, undefined]]); assert.deepEqual(w.handy, []); assert.equal(w.spieler.laedt, '');
  const ohne = baue({ hier: false }); await ohne.spieler.spiele(LISTE, { uri: ZWEI }); assert.deepEqual(ohne.handy, ['wecke', ['uri', ZWEI]]); assert.ok(ohne.uhr < 9000);
  const taub = baue({ wirkt: false }); await taub.spieler.spiele(LISTE, { uri: ZWEI }); assert.deepEqual(taub.handy, [['uri', ZWEI]]); await ruhe(); assert.equal(taub.spieler.laedt, '');
});
test('Läuft schon etwas und der neue Song startet nicht, greift der Ersatzweg. Eine andere Fassung gilt als gestartet', async () => {
  const w = baue({ wirkt: false }); w.spieler.vomHandy(lied()); await w.spieler.spiele(ZWEI); assert.deepEqual(w.handy, [['uri', ZWEI]]); await ruhe(); assert.equal(w.spieler.laedt, '');
  const n = baue({ wirkt: false }), sende = n.verbund.sende; n.spieler.vomHandy(lied()); n.verbund.sende = async (...a) => { await sende.apply(n.verbund, a); n.spieler.vomHandy(lied({ id: 'spotify:track:1111111111111111111111' })); };
  await n.spieler.spiele(LISTE, { uri: ZWEI }); assert.deepEqual(n.handy, []); assert.equal(n.spieler.laedt, '');
});
test('Einträge aus allen Verpackungen, Unbekanntes fällt weg', () => {
  const { ding } = baue(), t = { __typename: 'Track', uri: ID, name: 'T', artists: { items: [{ uri: 'a', profile: { name: 'C' } }] } };
  for (const e of [{ itemV2: { data: t }, uid: 'u' }, { track: { _uri: ID, data: { ...t, uri: undefined } }, uid: 'u' }, { track: t, uid: 'u' }]) { const d = ding(e); assert.deepEqual([d.uri, d.uid, d.name, d.zusatz], [ID, 'u', 'T', 'C']); }
  assert.equal(ding({ item: { data: { uri: 'spotify:user:x:collection', name: 'Liked', count: 1234 } } }).zusatz, 'Playlist · 1.234 Songs');
  assert.equal(ding({ content: { data: { uri: 'spotify:album:1', name: 'B', type: 'EP', artists: { items: [{ profile: { name: 'C' } }] } } } }).zusatz, 'EP · C');
  assert.equal(ding({ item: { data: { uri: 'spotify:user:x:folder:1', name: 'D', playlistCount: 2 } } }).art, 'ordner');
  assert.equal(ding({ entity: { _uri: ID, data: { uri: ID, identityTrait: { name: 'N', contributors: { items: [{ name: 'C' }] } } } } }).zusatz, 'C');
  assert.equal(ding({ content: { data: { __typename: 'NotFound' } } }), null); assert.equal(ding(null), null);
});
test('Wischen: kurzer Schwung und langsames Ziehen wechseln den Song, Tippen und Senkrechtes nicht', () => {
  const { wischZiel } = baue();
  assert.equal(wischZiel(-60, 40, 600), 'weiter'); assert.equal(wischZiel(60, 0, 600), 'zurueck'); assert.equal(wischZiel(-25, 10, 60), 'weiter');
  for (const x of [[-25, 0, 600], [-5, 0, 5], [-60, 80, 100], [0, 0, 0]]) assert.equal(wischZiel(...x), '');
});
test('Haken statt Plus, solange der Song in irgendeiner Playlist ist, auch im Widget', async () => {
  const w = baue(), sieht = () => [w.spieler.gemerkt, w.widget]; w.listen.add(ID);
  w.spieler.vomHandy(lied()); await ruhe(); const titel = w.spieler.item.name; assert.deepEqual(sieht(), [true, titel]);
  w.spieler.geaendert(ID, false); await ruhe(); assert.deepEqual(sieht(), [true, titel]); // noch in einer anderen
  w.listen.clear(); w.spieler.geaendert(ID, false); await ruhe(); assert.deepEqual(sieht(), [false, '']);
  w.spieler.geaendert(ZWEI, true); assert.deepEqual(sieht(), [false, '']); // ein anderer als der laufende
  w.spieler.geaendert(ID, true); assert.deepEqual(sieht(), [true, titel]);
  w.spieler.vomHandy(lied({ id: ZWEI, titel: 'Zwei' })); await ruhe(); assert.deepEqual(sieht(), [false, '']);
});
test('Titel vom anderen Gerät kommt nach und bleibt nicht auf dem Platzhalter stehen', async () => {
  const fern = uri => ({ aktiv: 'pc', stand: { track: { uri }, is_playing: true, timestamp: Date.now(), position_as_of_timestamp: 5, duration: 1000 } });
  const w = baue(); Object.assign(w.verbund, fern(ZWEI)); w.spieler.mische(); await ruhe();
  assert.deepEqual(w.titel, ['Titel wird geladen', `Song ${ZWEI.slice(-4)}`]);
  const k = baue(); k.kaputt = true; const uhr = globalThis.setTimeout, spaeter = []; globalThis.setTimeout = (f, ms) => (ms >= 2000 ? spaeter.push(f) : uhr(f, ms));
  try { Object.assign(k.verbund, fern(ZWEI)); k.spieler.mische(); await ruhe(); k.kaputt = false; assert.equal(spaeter.length, 1); spaeter[0](); await ruhe(); } finally { globalThis.setTimeout = uhr; }
  assert.equal(k.spieler.item.name, `Song ${ZWEI.slice(-4)}`);
  const e = baue(); Object.assign(e.verbund, fern('spotify:local:Wer:Album:Mein+Lied%21:200')); e.spieler.mische(); assert.equal(e.spieler.item.name, 'Mein Lied!');
});
test('Offline-Backup merkt sich seine Songs beim Abspielen, ohne Warteschlange und andere Listen', async () => {
  const { offline } = baue(), s = (uri, provider = 'context') => ({ uri, provider }), DREI = 'spotify:track:1111111111111111111111', da = async () => (await offline.lies()).map(d => d.uri);
  await offline.nimm({ context_uri: LISTE, track: s(ID) }); assert.deepEqual(await da(), []);
  await offline.nimm({ context_uri: offline.d.uri, track: s(ID), next_tracks: [s(DREI, 'queue'), s('spotify:delimiter'), s(ZWEI)] }); assert.deepEqual(await da(), [ID, ZWEI]);
  await offline.nimm({ context_uri: offline.d.uri, track: s(DREI), next_tracks: [s(ID)] }); assert.deepEqual(await da(), [DREI, ID, ZWEI]);
  for (const t of ['offline', 'Offline Backup', 'heruntergeladen']) assert.ok(offline.gesucht(t)); for (const t of ['', 'off', 'back in black', 'Autofahrt']) assert.ok(!offline.gesucht(t));
});
test('Album und Playlist kommen hinter schon eingereihte Songs, vor den Rest. Ein Song allein geht den einfachen Weg', async () => {
  const lied = n => ({ track: { uri: `spotify:track:${String(n).repeat(22)}`, name: `L${n}`, artists: { items: [] } } }), t = (uri, provider) => ({ uri, provider }), ALBUM = 'spotify:album:1111111111111111111111';
  const start = (wirkt = true) => { const w = baue(), b = w.befehle = []; w.daten = { getAlbum: { albumUnion: { tracksV2: { totalCount: 2, items: [lied(1), lied(2)] } } }, fetchPlaylist: { playlistV2: { content: { totalCount: 312, items: [{ itemV2: { data: lied(3).track } }, { itemV2: { data: lied(4).track } }, { itemV2: { data: { uri: 'spotify:local:a:b:c:1', name: 'Eigene' } } }] } } } };
    Object.assign(w.verbund, { aktiv: 'pc', stand: { queue_revision: '1', prev_tracks: [t(ID, 'context')], next_tracks: [t(ID, 'queue'), t(ZWEI, 'context')] }, async sende(ziel, x) { b.push([ziel, x.endpoint, x.queue_revision]); if (x.endpoint === 'set_queue' && wirkt) this.stand = { ...this.stand, queue_revision: `${+x.queue_revision + 1}`, next_tracks: x.next_tracks }; } }); return w; };
  const w = start(), folge = () => w.verbund.stand.next_tracks.map(x => `${x.uri.slice(-1)}${x.provider[0]}`);
  assert.equal(await w.einreihen(ALBUM), '2 Songs in der Warteschlange'); assert.deepEqual(folge(), ['Cq', '1q', '2q', 'ec']); assert.equal(w.verbund.stand.prev_tracks.length, 1);
  assert.equal(await w.einreihen(LISTE), 'Die ersten 2 von 312 Songs sind in der Warteschlange, mehr passen nicht hinein'); assert.deepEqual(folge(), ['Cq', '1q', '2q', '3q', '4q', 'ec']);
  assert.equal(await w.einreihen(ID), 'In der Warteschlange'); assert.deepEqual(w.befehle, [['pc', 'set_queue', '1'], ['pc', 'set_queue', '2'], ['pc', 'add_to_queue', undefined]]);
  await assert.rejects(start(false).einreihen(ALBUM), /nicht übernommen/); const leer = start(); leer.verbund.stand = null; await assert.rejects(leer.einreihen(ALBUM), /Starte zuerst/); assert.deepEqual(leer.befehle, []);
  // Spotify behält 100 und zeigt 80: Alte Songs dürfen nie verdrängt werden
  const viele = n => Array.from({ length: n }, () => t(ID, 'queue')), fast = start(), voll = start(); fast.verbund.stand.next_tracks = viele(79); fast.daten.getAlbum.albumUnion.tracksV2 = { totalCount: 30, items: Array.from({ length: 30 }, () => lied(1)) };
  assert.equal(await fast.einreihen(ALBUM), 'Die ersten 21 von 30 Songs sind in der Warteschlange, mehr passen nicht hinein'); assert.equal(fast.verbund.stand.next_tracks.length, 100);
  voll.verbund.stand.next_tracks = viele(80); await assert.rejects(voll.einreihen(ALBUM), /voll/); assert.deepEqual(voll.befehle, []);
  const zwei = start(); await Promise.all([zwei.einreihen(ALBUM), zwei.einreihen(LISTE)]); assert.equal(zwei.verbund.stand.next_tracks.length, 6); assert.deepEqual(zwei.befehle.map(x => x[2]), ['1', '2']);
  // Stand noch alt: Spotify lehnt mit 403 ab, der neue kommt gleich nach
  const spaet = start(), sende = spaet.verbund.sende; let abgelehnt = 0; spaet.verbund.sende = async function (z, x) { if (x.queue_revision === '1') { abgelehnt++; this.stand = { ...this.stand, queue_revision: '7' }; throw Object.assign(new Error('Fehler 403'), { status: 403 }); } return sende.call(this, z, x); };
  assert.equal(await spaet.einreihen(ALBUM), '2 Songs in der Warteschlange'); assert.equal(abgelehnt, 1); assert.deepEqual(spaet.befehle, [['pc', 'set_queue', '7']]);
});
