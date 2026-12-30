// Daten von Spotify: Token aus Java, Abfragen mit Zwischenspeicher, alle Geräte des Kontos (Spotify Connect)
const HASH = {
  home: 'b15801631eddd11480e2ffff75f2e7e68678c3f2fa4e9893829ee6b7dff1ff0b', browseStart: '23b772ee070689321f9ecad2bafb5190ad2409b8f8013dd4cba4ad85ebec6696', browse: '117e7411bca7fde1466d9e925f53f958e9fe7cf3ed58c6b11602352586f76300',
  searchDesktop: 'dd4baf2c2759133c5422531bda654eadd8363589991778e0496abb8b9d9a40bc', fetchPlaylist: '5c94045b048151be305a86df3e5c339309cbe07082e2f7975dbf14b055b06e6b', getAlbum: '0b6ce3511e1b02e4a40fa95440f992acbe85080eb308af9194322d708fc1914f',
  queryArtistOverview: 'eafb1620d783ece118e72fbfede2b0064483e029d3c1aafafa1c2de0e25a89e7', queryArtistDiscographyAll: '5e07d323febb57b4a56a42abbf781490e58764aa45feb6e3dc0591564fc56599', queryNpvArtist: '79984b3f170e702f3bcb165fd9a615909969bf765c16d5cbed2a85ee8cc5abfa',
  queryShowMetadataV2: '7bf63b90dd8f0390e0973bf9ad40ee340732153ee45d942d251183aaa35d4714', queryPodcastEpisodes: '3539d746cf882f3909660de40b4ef472b3f5893a0761d617c282541de5d412c5', canvas: '575138ab27cd5c1b3e54da54d0a7cc8d85485402de26340c2145f0f6bb5e7a9f',
  libraryV3: '83c39c86ce0bd2f045ba068154ef1bf7a75483951fa1c7f1bf28a77b9540f38c', fetchLibraryTracks: '087278b20b743578a6262c2b0b4bcd20d879c503cc359a2285baf083ef944240', lookup: 'cf5d2e94ffd82788470788ae1f6090cc3e9e774fb8fd383580634c6e6f50f7be',
  profileAttributes: '08ffb4730af3746e04a8301396f20875dbbce10c75243803091a9274eacc8ac0', accountAttributes: '01805c22bd969e0b50158df8de742772f9f6b8c8dc8fd3ba874431f153acec0c', userTopContent: '61b7353d3625780022dbc63d459eb64cd609e7e5e2a820f9160d65030efe2e15', recents: '94be830be40f0f3759ef83a4ea6e4dd1bef1f6108f7502c11ee1fa7fb1bb1658',
  areEntitiesInLibrary: '134337999233cc6fdd6b1e6dbf94841409f04a946c5c7b744b09ba0dfe5a85ed', addToLibrary: '896ebcb47815681340860d121cb5d494e157e2a78d3950385cd54e0393c67148', removeFromLibrary: '896ebcb47815681340860d121cb5d494e157e2a78d3950385cd54e0393c67148',
  isCurated: 'e4ed1f91a2cc5415befedb85acf8671dc1a4bf3ca1a5b945a6386101a22e28a6', editablePlaylists: 'd5c4b8096437dcc2ac9528c91dfcd299e35b747cda2f8f75d28f41f49c5092ba', addToPlaylist: 'b907ad6b088d5bf7680fa81198996d58398c2d55dfcdf59fcc959e0be98a418a', removeFromPlaylist: 'b907ad6b088d5bf7680fa81198996d58398c2d55dfcdf59fcc959e0be98a418a', applyCurations: '05b739a3a73091c213385233b9d3ed8a857c2ca29d2eebadb3d04ed12e288697',
};
const NAME = { lookup: 'fetchEntitiesForRecentlyPlayed' };
// Für Fehlerberichte, in den Einstellungen kopierbar. Hier landen nie Token.
const protokoll = [];
const notiere = text => { protokoll.push(`${new Date().toLocaleTimeString('de')} ${text}`); if (protokoll.length > 80) protokoll.shift(); };

const zugang = JSON.parse(Handy.zugang());
let wartend = null;
function holeZugang(neu) {
  if (!neu && zugang.auth && Date.now() - zugang.seit < 50 * 60e3) return Promise.resolve(zugang);
  if (!navigator.onLine) return Promise.reject(new Error('Kein Internet'));
  return wartend ??= new Promise((gut, schlecht) => {
    const beginn = performance.now(), fertig = z => { clearTimeout(uhr); wartend = null; notiere(z ? `Zugang nach ${Math.round(performance.now() - beginn)} ms` : 'Zugang fehlgeschlagen'); if (z) gut(Object.assign(zugang, z)); else schlecht(new Error('Spotify antwortet nicht')); };
    const uhr = setTimeout(() => fertig(null), 28000);
    window.gkZugang = z => { if (wartend) fertig(z); };
    Handy.neuerZugang();
  });
}
async function mitToken(url, opt = {}, noch = true) {
  const z = await holeZugang();
  const r = await fetch(url, { signal: AbortSignal.timeout(15000), ...opt, headers: { authorization: z.auth, 'client-token': z.client, accept: 'application/json', 'app-platform': 'WebPlayer', ...(opt.body && { 'content-type': 'application/json;charset=UTF-8' }), ...opt.headers } });
  if (r.status === 401 && noch) { await holeZugang(true); return mitToken(url, opt, false); }
  if (!r.ok) { notiere(`${r.status} ${new URL(url).pathname.replace(/[0-9a-f]{40}/g, '…').slice(0, 90)}`); throw Object.assign(new Error(r.status === 429 ? 'Zu viele Anfragen, gleich nochmal' : `Fehler ${r.status} von Spotify`), { status: r.status }); }
  return r;
}
async function frage(name, variables, noch = true) {
  const r = await mitToken('https://api-partner.spotify.com/pathfinder/v2/query', { method: 'POST', headers: { 'accept-language': 'de' }, body: JSON.stringify({ variables, operationName: NAME[name] || name, extensions: { persistedQuery: { version: 1, sha256Hash: HASH[name] } } }) });
  const a = await r.json();
  if (a.errors?.length) notiere(`${name}: ${a.errors[0].message}`);
  if (/not authorized/i.test(a.errors?.[0]?.message)) { // kommt mit Status 200
    if (zugang.an && noch) { await holeZugang(true); return frage(name, variables, false); }
    throw new Error('Spotify hat dich abgemeldet. Melde dich in den Einstellungen ab und wieder an.');
  }
  if (!a.data) throw new Error(a.errors?.[0]?.message || 'Leere Antwort');
  return a.data;
}
const dienst = (pfad, opt) => mitToken(`https://spclient.wg.spotify.com/${pfad}`, opt).then(r => r.text()).then(t => (t ? JSON.parse(t) : null));

// Zwischenspeicher: Seiten erscheinen sofort aus dem letzten Stand und auch ohne Internet
const lager = {
  db: new Promise(ok => { const r = indexedDB.open('lyrisma', 1); r.onupgradeneeded = () => r.result.createObjectStore('a'); r.onsuccess = () => ok(r.result); r.onerror = () => ok(null); }),
  async tu(art, f) { const db = await this.db; if (!db) return null; return new Promise(ok => { const r = f(db.transaction('a', art).objectStore('a')); r.onsuccess = () => ok(r.result); r.onerror = () => ok(null); }); },
  lies(k) { return this.tu('readonly', a => a.get(k)); },
  schreib(k, v) { return this.tu('readwrite', a => a.put({ t: Date.now(), v }, k)); },
  leere() { return this.tu('readwrite', a => a.clear()); },
  async raeume() { // was 45 Tage niemand gebraucht hat
    const db = await this.db, grenze = Date.now() - 45 * 864e5; if (!db) return;
    db.transaction('a', 'readwrite').objectStore('a').openCursor().onsuccess = e => { const c = e.target.result; if (!c) return; if (c.value.t < grenze) c.delete(); c.continue(); };
  },
};
/** Ruft male(daten) mit dem alten Stand und nochmal, wenn der neue anders ist. */
async function mitLager(name, v, male, hole = () => frage(name, v)) {
  const k = `${name}${JSON.stringify(v)}`, alt = await lager.lies(k);
  if (alt) male(alt.v);
  if (alt && (Date.now() - alt.t < 45e3 || !navigator.onLine)) return;
  try {
    const neu = await hole(), gleich = JSON.stringify(neu) === JSON.stringify(alt?.v);
    lager.schreib(k, neu);
    if (!gleich) male(neu);
  } catch (e) { if (!alt) throw e; notiere(`${name}: ${e.message}`); }
}

const zufall = n => [...crypto.getRandomValues(new Uint8Array(n / 2))].map(b => b.toString(16).padStart(2, '0')).join('');
// Spotify Connect: sieht alle Geräte des Kontos und schickt ihnen Befehle, wie die Geräteauswahl in Spotify
const verbund = {
  id: localStorage.gkGeraet ||= zufall(40), geraete: {}, aktiv: '', stand: null, an: false, ws: null,
  hier() { // das Spotify auf diesem Handy
    const [modell, name] = Handy.geraet().split('\n').map(x => x.toLowerCase()), l = Object.values(this.geraete).filter(g => /smartphone/i.test(g.device_type));
    return l.find(g => g.device_id === localStorage.gkHier) || l.find(g => [g.model, g.name].some(x => x && (x.toLowerCase() === modell || x.toLowerCase() === name))) || (l.length === 1 ? l[0] : null);
  },
  async verbinde() {
    if (this.ws || !zugang.an || !navigator.onLine || document.hidden) return;
    this.ws = true;
    try {
      const z = await holeZugang(), ws = this.ws = new WebSocket(`wss://dealer.g2.spotify.com/?access_token=${encodeURIComponent(z.auth.replace('Bearer ', ''))}`);
      const puls = setInterval(() => { if (ws.readyState === 1) ws.send('{"type":"ping"}'); }, 30000);
      ws.onmessage = m => {
        const d = JSON.parse(m.data), nr = d.headers?.['Spotify-Connection-Id'];
        if (nr) this.trageEin(nr).catch(e => { notiere(`Geräte: ${e.message}`); ws.close(); });
        else if (/connect-state\/v1\/cluster$/.test(d.uri || '') && d.payloads?.[0]?.cluster) this.nimm(d.payloads[0].cluster);
      };
      ws.onclose = () => { clearInterval(puls); if (this.ws === ws) { this.ws = null; this.an = false; this.aktiv = ''; spieler.mische(); setTimeout(() => this.verbinde(), 6000); } };
    } catch (e) { this.ws = null; notiere(`Geräte: ${e.message}`); }
  },
  trenne() { const ws = this.ws; this.ws = null; this.an = false; this.aktiv = ''; ws?.close?.(); },
  async trageEin(nr) {
    const c = await dienst(`connect-state/v1/devices/${`hobs_${this.id}`.slice(0, 40)}`, { method: 'PUT', headers: { 'x-spotify-connection-id': nr }, body: JSON.stringify({ member_type: 'CONNECT_STATE', device: { device_info: { capabilities: { can_be_player: false, hidden: true, needs_full_player_state: true } } } }) });
    this.an = true; notiere(`Geräte: ${Object.values(c?.devices || {}).map(g => `${g.device_type}/${g.model || '?'}`).join(', ') || 'keine'}`);
    if (c) this.nimm(c);
  },
  nimm(c) {
    this.geraete = c.devices || {}; this.aktiv = c.active_device_id || ''; this.stand = c.player_state || null;
    for (const [k, g] of Object.entries(this.geraete)) g.device_id ||= k;
    const h = this.hier(); if (h) localStorage.gkHier = h.device_id;
    spieler.mische(); this.beiWechsel?.(); offline.nimm(this.stand);
  },
  sende(ziel, command) { return dienst(`connect-state/v1/player/command/from/${this.id}/to/${ziel}`, { method: 'POST', body: JSON.stringify({ command: { logging_params: { command_id: zufall(32) }, ...command } }) }); },
  uebergib(ziel) { return dienst(`connect-state/v1/connect/transfer/from/${this.id}/to/${ziel}`, { method: 'POST', body: JSON.stringify({ transfer_options: { restore_paused: 'restore' } }) }); },
};
