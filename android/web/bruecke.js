// Spielt Spicetify, damit die gemeinsame Anzeige unverändert läuft. Lied und Stelle kommen aus dem Zustandsspeicher von Spotifys Webplayer.
const { tun, zugang } = window.gkFrueh;
function findeSpeicher(wurzel = document.getElementById('main')) {
  const k = wurzel && Object.keys(wurzel).find(n => n.startsWith('__reactContainer$')), offen = k ? [wurzel[k]] : [];
  for (let i = 0; offen.length && i < 5000; i++) {
    const f = offen.pop(), s = f.memoizedProps?.store;
    if (s?.getState?.().playback) return s;
    if (f.sibling) offen.push(f.sibling);
    if (f.child) offen.push(f.child);
  }
  return null;
}
const PFADE = { canvas: '575138ab27cd5c1b3e54da54d0a7cc8d85485402de26340c2145f0f6bb5e7a9f', libraryV3: '83c39c86ce0bd2f045ba068154ef1bf7a75483951fa1c7f1bf28a77b9540f38c' };
async function frageSpotify(name, variables) {
  const r = await fetch('https://api-partner.spotify.com/pathfinder/v2/query', { method: 'POST', headers: { ...zugang, accept: 'application/json', 'content-type': 'application/json;charset=UTF-8' },
    body: JSON.stringify({ variables, operationName: name, extensions: { persistedQuery: { version: 1, sha256Hash: PFADE[name] } } }) });
  if (!r.ok) throw new Error(`${r.status} von Spotify`);
  return r.json();
}
const Spicetify = (() => {
  const horcher = {}, melde = n => (horcher[n] || []).forEach(f => f());
  const z = { item: null, spielt: false, ms: 0, seit: 0, dauer: 0, wartet: false };
  const lied = t => t && { uri: t.uri, name: t.name, artists: t.artists, show: t.show, album: { name: t.album?.name }, duration: { milliseconds: t.duration_ms }, images: [...(t.album?.images || t.images || [])].sort((a, b) => (a.width || 0) - (b.width || 0)) };
  const getProgress = () => klemme(z.ms + (z.spielt && !z.wartet ? performance.now() - z.seit : 0), 0, z.dauer || Infinity);
  let alt = null;
  function lies(p) {
    if (!!p.isBuffering !== z.wartet) { z.ms = getProgress(); z.seit = performance.now(); z.wartet = !!p.isBuffering; } // beim Nachladen steht die Musik
    if (p.current === alt) return;
    alt = p.current;
    const t = alt?.track_window?.current_track;
    z.item = lied(t) || null; z.naechste = lied(alt?.track_window?.next_tracks?.[0]);
    z.spielt = !!t && !alt.paused; z.ms = alt?.position || 0; z.seit = performance.now(); z.dauer = alt?.duration || t?.duration_ms || 0;
    melde('songchange'); melde('onplaypause');
  }
  const Player = {
    origin: { _state: z }, get data() { return { item: z.item, nextItems: z.naechste ? [z.naechste] : [] }; },
    getProgress, getDuration: () => z.dauer, isPlaying: () => z.spielt,
    seek(ms) { if (!tun.seekto) return; z.ms = ms; z.seit = performance.now(); tun.seekto({ action: 'seekto', seekTime: ms / 1000 }); },
    togglePlay() { const n = z.spielt ? 'pause' : 'play'; tun[n]?.({ action: n }); },
    next: () => tun.nexttrack?.({ action: 'nexttrack' }), back: () => tun.previoustrack?.({ action: 'previoustrack' }),
    addEventListener: (n, f) => (horcher[n] ??= []).push(f),
  };
  return {
    Player, verbinde(speicher) { speicher.subscribe(() => lies(speicher.getState().playback)); lies(speicher.getState().playback); },
    LocalStorage: { get: k => localStorage.getItem(k), set: (k, v) => localStorage.setItem(k, v) },
    Platform: { AuthorizationAPI: { getState: async () => ({ token: { accessToken: (zugang.authorization || '').replace('Bearer ', '') } }) } },
    GraphQL: { Definitions: { canvas: 'canvas' }, Request: frageSpotify },
    getAudioData: uri => fetch(`https://spclient.wg.spotify.com/audio-attributes/v1/audio-analysis/${uri.split(':')[2]}?format=json`, { headers: { ...zugang, accept: 'application/json' } }).then(r => (r.ok ? r.json() : null)),
    showNotification: t => Handy.hinweis(t),
  };
})();
