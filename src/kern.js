// Einstellungen und kleine Helfer
const S = Spicetify;
const VERSION = '__VERSION__';
const SPEICHER = 'lyrisma';
const ANDROID = __ANDROID__; // die App läuft in einer WebView, bruecke.js spielt dort Spicetify
const STANDARD = {
  stil: 'wort', groesse: 100, dicke: 700, schrift: 'inter', farbe: 'album', eigeneFarbe: '#ffb199', position: 'mitte', ansicht: 'voll',
  hervorheben: true, canvas: true, bewegung: 'sanft', grund: 'schwarz', hinterLyrics: 30,
  pausenCover: true, uhr: true, vollbild: true,
  rand: true, randArt: 'takt', randDicke: 40, randGlut: 40, randFarben: 'album', rand1: '#ff5a4a', rand2: '#ffc2a8',
  thema: true, unschaerfe: 28, deckkraft: 34,
  spotify: true, lrclib: true, lrcred: true, genius: true, geniusSchluessel: '',
  lyricsAn: true, versatz: {},
};
if (ANDROID) Object.assign(STANDARD, { canvas: false, vollbild: false, thema: false, spotify: false, randArt: 'ruhig' }); // gibt Spotify am Handy nicht heraus
const E = { ...STANDARD };
try { Object.assign(E, JSON.parse(S.LocalStorage.get(SPEICHER) || S.LocalStorage.get('glasklang') || '{}')); } catch { /* kaputte Werte: Standard behalten */ } // bis 1.1.0 hieß es Glasklang
const beobachter = new Set();
function setze(name, wert) {
  E[name] = wert;
  S.LocalStorage.set(SPEICHER, JSON.stringify(E));
  beobachter.forEach(f => f(name));
}

const klemme = (x, a, b) => Math.min(b, Math.max(a, x));
const warte = ms => new Promise(r => setTimeout(r, ms));
const zeit = ms => { const s = Math.max(0, Math.floor(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
function el(art, klasse, inhalt) {
  const e = document.createElement(art);
  if (klasse) e.className = klasse;
  if (inhalt !== undefined) e.append(inhalt);
  return e;
}
const SYMBOLE = __SYMBOLE__;
function symbol(name, klasse = 'gk-sym') {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('viewBox', '0 0 256 256'); s.setAttribute('class', klasse); s.setAttribute('aria-hidden', 'true');
  const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  p.setAttribute('d', SYMBOLE[name]); s.append(p);
  return s;
}

const bildUrl = u => (u || '').replace('spotify:image:', 'https://i.scdn.co/image/');
function lied(item = S.Player.data?.item) {
  if (!item?.uri) return null;
  const m = item.metadata || {}, name = item.name || m.title || '', lokal = item.uri.startsWith('spotify:local:');
  return {
    uri: item.uri, id: item.uri.split(':')[2], istLied: lokal || item.uri.startsWith('spotify:track:'),
    titel: lokal ? name.replace(/^0\d[ ._-]+/, '') : name, // Dateien heißen oft "01 Titel"
    kuenstler: (item.artists || [item.show || {}]).map(a => a.name).filter(Boolean), album: item.album?.name || m.album_title || '',
    dauer: item.duration?.milliseconds || +m.duration || 0, bild: bildUrl(item.images?.at(-1)?.url || m.image_xlarge_url || m.image_url),
    canvas: m['canvas.fileId'] ? { fileId: m['canvas.fileId'], type: m['canvas.type'], url: m['canvas.url'] } : undefined,
  };
}
// Beim Kaltstart hat Spotify noch keinen Zustand, dann werfen Spicetifys eigene Abfragen einen Fehler
const zustand = () => S.Player.origin?._state;
const laeuft = () => !!zustand() && S.Player.isPlaying();
const stelle = () => (zustand() && S.Player.getProgress()) || 0;
const laenge = () => (zustand() && S.Player.getDuration()) || 0;
const token = async () => (await S.Platform.AuthorizationAPI.getState()).token.accessToken;
async function hole(url, opt) {
  const r = await fetch(url, { signal: AbortSignal.timeout(9000), ...opt });
  if (!r.ok) throw new Error(`${r.status} ${new URL(url).host}`);
  return r;
}
