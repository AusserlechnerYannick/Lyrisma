// Was läuft und wie es gesteuert wird. Quellen: Androids Mediensteuerung (dieses Handy, auch offline) und Connect (alle Geräte)
const infos = new Map(); // uri → Eintrag mit Bildern, Album und Interpreten
async function holeInfos(uris) {
  const fehlt = [...new Set(uris)].filter(u => /^spotify:(track|episode|playlist|album|artist|show):\w{22}$/.test(u) && !infos.has(u));
  for (let i = 0; i < fehlt.length; i += 50) ((await frage('lookup', { uris: fehlt.slice(i, i + 50) })).lookup || []).forEach((e, k) => { const d = ding(e); infos.set(fehlt[i + k], d); if (d) infos.set(e._uri || d.uri, d); }); // Spotify antwortet der Reihe nach, manchmal mit der Kennung einer anderen Fassung
  return uris.map(u => infos.get(u) || null);
}
const alsItem = d => ({ uri: d.uri, name: d.name, artists: d.kuenstler?.length ? d.kuenstler : [{ name: d.zusatz || '' }], album: d.album || { name: '' }, duration: { milliseconds: d.dauer || 0 }, images: [{ url: d.bildGross || d.bild || '' }] });
/** Titel, solange Spotify zu einer Kennung noch keine Angaben geliefert hat. Eigene Dateien tragen ihn in der Kennung. */
const ersatzTitel = uri => { const t = uri.startsWith('spotify:local:') && uri.split(':')[4]; if (t) try { return decodeURIComponent(t.replace(/\+/g, ' ')); } catch { return t; } return infos.has(uri) ? 'Unbekannter Titel' : 'Titel wird geladen'; };
const bis = async (ob, ms) => { for (const ende = performance.now() + ms; performance.now() < ende; await warte(120)) if (ob()) return true; return !!ob(); };

const spieler = {
  handy: { da: false }, item: null, naechste: null, spielt: false, ms: 0, seit: 0, dauer: 0, mischen: null, wiederholen: 0, kontext: '', kontextName: '', fern: '', laedt: '', gemerkt: false,
  stelle() { return klemme(this.ms + (this.spielt ? performance.now() - this.seit : 0), 0, this.dauer || Infinity); },
  vomHandy(z) { this.handy = { ...z, seit: performance.now() }; this.mische(); },
  // Androids Mediensteuerung nennt die Kennung des Songs nicht immer, dann hilft Connect aus
  kennung(h, t) {
    const m = String(h.id || '').match(/(track|episode)[:/](\w{22})/);
    if (m) return `spotify:${m[1]}:${m[2]}`;
    if (t && (t.metadata?.title === h.titel || infos.get(t.uri)?.name === h.titel)) return t.uri;
    return `spotify:local:${h.titel}|${h.wer}`;
  },
  mische() { // beide Quellen zu einem Stand
    const s = verbund.stand, t = s?.track?.uri ? s.track : null, h = this.handy, hier = verbund.hier()?.device_id;
    this.fern = verbund.aktiv && verbund.aktiv !== hier ? verbund.aktiv : '';
    const vorher = this.item?.uri, nameVorher = this.item?.name, bildVorher = this.item?.images[0].url, spielteVorher = this.spielt, nurHandy = h.titel && !this.fern;
    const uri = nurHandy ? this.kennung(h, t) : t && (this.fern || h.da || verbund.an) ? t.uri : '', d = infos.get(uri);
    this.schlageNach([uri, t?.uri]);
    if (nurHandy) {
      this.item = alsItem({ ...d, uri, name: h.titel, kuenstler: d?.kuenstler || String(h.wer).split(', ').map(name => ({ name })), album: d?.album || { name: h.album }, dauer: h.dauer, bild: (navigator.onLine && d?.bildGross) || h.bild || d?.bildGross });
      this.spielt = h.spielt; this.ms = h.ms; this.seit = h.seit; this.dauer = h.dauer;
    } else if (uri) {
      const m = t.metadata || {};
      this.item = d ? alsItem(d) : alsItem({ uri, name: m.title || (h.titel && this.kennung(h) === uri ? h.titel : ersatzTitel(uri)), zusatz: m.artist_name || (h.titel && this.kennung(h) === uri ? h.wer : ''), album: { name: m.album_title || '' }, bild: bildUrl(m.image_xlarge_url || m.image_url) });
      this.spielt = !!s.is_playing && !s.is_paused; this.dauer = +s.duration || d?.dauer || 0; this.seit = performance.now();
      this.ms = +s.position_as_of_timestamp + (this.spielt ? Math.max(0, Date.now() - s.timestamp) : 0);
    } else { this.item = null; this.spielt = false; this.ms = this.dauer = 0; }
    if (s) {
      const o = s.options || {}; this.mischen = !!o.shuffling_context; this.wiederholen = o.repeating_track ? 2 : o.repeating_context ? 1 : 0;
      this.kontext = s.context_uri || ''; this.kontextName = s.context_metadata?.context_description || '';
      const bald = (s.next_tracks || []).filter(x => /^spotify:(track|episode):/.test(x.uri)).slice(0, 5), n = bald[0], nd = n && infos.get(n.uri);
      this.naechste = nd ? alsItem(nd) : null; this.schlageNach(bald.map(x => x.uri));
    }
    if (this.item?.uri !== vorher) { this.gemerkt = false; Handy.gemerkt('', false); oberflaeche.lied(); this.pruefeGemerkt(); } else if (this.item?.name !== nameVorher) oberflaeche.lied(); else if (this.item && this.item.images[0].url !== bildVorher) oberflaeche.cover();
    if (this.spielt !== spielteVorher || this.item?.uri !== vorher) Handy.wach(this.spielt);
    oberflaeche.stand();
  },
  /** Holt fehlende Angaben und mischt dann neu. Jede Kennung nur einmal, denn manche kennt Spotify nicht. */
  gefragt: new Set(), fehlversuche: 0,
  async schlageNach(uris) {
    const neu = uris.filter(u => u && !infos.has(u) && !this.gefragt.has(u)); if (!neu.length || !navigator.onLine) return;
    neu.forEach(u => this.gefragt.add(u));
    try { await holeInfos(neu); this.fehlversuche = 0; this.mische(); } catch (e) { neu.forEach(u => this.gefragt.delete(u)); notiere(`Angaben: ${e.message}`); setTimeout(() => this.mische(), Math.min(60e3, 2000 * 2 ** this.fehlversuche++)); }
  },
  /** Der Haken statt dem Plus: Song ist in den Lieblingssongs oder in einer eigenen Playlist. */
  setzeGemerkt(an) { this.gemerkt = an; Handy.gemerkt(this.item.name, an); oberflaeche.stand(); },
  geaendert(uri, dazu) { if (this.item?.uri !== uri) return; if (dazu) this.setzeGemerkt(true); else this.pruefeGemerkt(); }, // nach dem Entfernen kann er noch in einer anderen sein
  async pruefeGemerkt() {
    const u = this.item?.uri; if (!/^spotify:(track|episode):\w{22}$/.test(u || '') || !zugang.an) return;
    try { const da = !!(await frage('isCurated', { uris: [u] })).lookup[0]?.data?.isCurated; if (this.item?.uri === u) this.setzeGemerkt(da); } catch (e) { notiere(`gemerkt: ${e.message}`); }
  },
  tue(name, wert = 0) {
    if (name === 'spiele' || name === 'pause') { this.ms = this.stelle(); this.seit = performance.now(); this.spielt = name === 'spiele' && !!this.item; }
    if (name === 'stelle') { this.ms = wert; this.seit = performance.now(); }
    if (name === 'mischen') this.mischen = wert;
    if (name === 'wiederholen') this.wiederholen = wert;
    oberflaeche.stand();
    const ziel = this.fern || (['mischen', 'wiederholen'].includes(name) && verbund.an && verbund.aktiv);
    if (!ziel) { Handy.befehl(name, wert); if (name === 'spiele' && !this.handy.da) this.pruefeStart(); return; }
    const befehle = { spiele: [{ endpoint: 'resume' }], pause: [{ endpoint: 'pause' }], weiter: [{ endpoint: 'skip_next' }], zurueck: [{ endpoint: 'skip_prev' }], stelle: [{ endpoint: 'seek_to', value: wert }], mischen: [{ endpoint: 'set_shuffling_context', value: wert }],
      wiederholen: [{ endpoint: 'set_repeating_context', value: wert === 1 }, { endpoint: 'set_repeating_track', value: wert === 2 }] }[name];
    befehle.reduce((vor, b) => vor.then(() => verbund.sende(ziel, b)), Promise.resolve()).catch(e => { notiere(`${name}: ${e.message}`); melde(`Ging nicht: ${e.message}`); });
  },
  async pruefeStart() { if (!await bis(() => this.spielt, 5000)) melde('Spotify antwortet nicht.', 'Spotify öffnen', () => Handy.inSpotify('')); },
  async ziel() { // aktives Gerät, sonst dieses Handy. Schläft Spotify, wird es geweckt
    if (!zugang.an || !navigator.onLine) return '';
    verbund.verbinde();
    if (!verbund.hier() && !this.handy.da) Handy.wecke();
    await bis(() => verbund.an, 3000);
    if (!verbund.aktiv && !verbund.hier()) { melde('Wecke Spotify …'); await bis(() => verbund.aktiv || verbund.hier(), 4500); }
    return verbund.aktiv || verbund.hier()?.device_id || '';
  },
  /** Spielt eine Playlist, ein Album … ab einem Song. Der Ton kommt immer aus der Spotify-App. */
  async spiele(kontext, { uri = '', uid = '', mischen } = {}) {
    if (!Handy.spotifyDa() && !verbund.aktiv) return melde('Lyrisma braucht die Spotify-App am Handy.');
    const nr = this.auftrag = (this.auftrag || 0) + 1, soll = uri || kontext; this.laedt = soll; oberflaeche.stand();
    // Spotify spielt manchmal eine andere Fassung desselben Songs, darum zählt auch jeder Wechsel
    const vorher = this.item?.uri, laeuftEs = () => this.auftrag !== nr || (this.spielt && (this.item?.uri === soll || this.item?.uri !== vorher || (!uri && this.kontext === kontext)));
    const fertig = () => { if (this.auftrag === nr) { this.laedt = ''; oberflaeche.stand(); } };
    try {
      const ziel = await this.ziel();
      if (this.auftrag !== nr) return;
      if (ziel) {
        await verbund.sende(ziel, { endpoint: 'play', context: { uri: kontext, url: `context://${kontext}`, metadata: {} }, play_origin: { feature_identifier: { playlist: 'playlist', album: 'album', artist: 'artist' }[kontext.split(':')[1]] || 'your_library', feature_version: 'lyrisma' },
          options: { license: 'on-demand', ...(uri && uri !== kontext && { skip_to: { track_uri: uri, ...(uid && { track_uid: uid }) } }), player_options_override: mischen === undefined ? {} : { shuffling_context: mischen } } });
        notiere('Start über Connect angenommen');
        if (await bis(laeuftEs, 5000)) return fertig();
        notiere('Start über Connect ohne Wirkung');
      } else notiere('Start: kein Gerät gefunden');
    } catch (e) { notiere(`Start über Connect: ${e.message}`); }
    if (this.auftrag !== nr) return;
    window.gkWeg = async weg => { notiere(`Start über ${weg || 'nichts'}`); if (weg === 'sitzung' && !await bis(laeuftEs, 5000)) melde('Spotify startet den Song nicht.', 'In Spotify öffnen', () => Handy.inSpotify(soll)); fertig(); };
    Handy.spieleUri(soll);
  },
};
/** Das Offline-Backup baut die Spotify-App selbst am Handy. Der Server kennt es nicht und fremden Apps zeigt sie die Songs erst, wenn es läuft. */
const offline = {
  d: { uri: 'spotify:offline-backup', art: 'offline-backup', name: 'Offline-Backup', zusatz: 'Playlist · auf diesem Handy' },
  gesucht: text => /^(offl|backup|download|herunterg)/i.test(text), zuletzt: '',
  lies: async () => (await lager.lies('offline'))?.v || [],
  /** Merkt sich die Songs, sobald das Backup läuft. shortcut: nur das Stück um den laufenden Song, denn mehr schickt Spotify nicht mit. */
  async nimm(s) {
    if (s?.context_uri !== this.d.uri) return;
    const uris = [...(s.prev_tracks || []), s.track, ...(s.next_tracks || [])].filter(t => /^spotify:track:\w{22}$/.test(t?.uri) && !/queue|autoplay/.test(t.provider)).map(t => t.uri), stand = uris.join();
    if (!uris.length || stand === this.zuletzt) return; this.zuletzt = stand;
    try { const neu = (await holeInfos(uris)).filter(Boolean), alt = await this.lies(); await lager.schreib('offline', [...new Map([...neu, ...alt].map(d => [d.uri, d])).values()].slice(0, 200)); this.beiNeu?.(); } catch (e) { this.zuletzt = ''; notiere(`Offline-Backup: ${e.message}`); }
  },
};
/** Album oder Playlist, auch die Lieblingssongs */
const istListe = uri => /:(album|playlist):|:collection(:tracks)?$/.test(uri);
/** Songs einer Liste, höchstens die ersten 100 wie in Spotify. */
async function songsVon(uri) {
  const v = { uri, offset: 0, limit: 100 }, l = uri.includes(':album:') ? (await frage('getAlbum', { ...v, locale: '' })).albumUnion?.tracksV2
    : uri.includes(':playlist:') ? (await frage('fetchPlaylist', { ...v, enableWatchFeedEntrypoint: false, includeEpisodeContentRatingsV2: false })).playlistV2?.content : (await frage('fetchLibraryTracks', { offset: 0, limit: 100 })).me?.library?.tracks;
  return { uris: (l?.items || []).map(x => ding(x)).filter(d => d && spielbar(d)).map(d => d.uri), gesamt: l?.totalCount || 0 };
}
/** Reiht einen Song oder eine ganze Liste ein, hinter allem, was schon eingereiht ist. Antwortet mit dem Text für den Hinweis. */
async function reiheEin(uri) {
  const z = await spieler.ziel(); if (!z) throw new Error('Spotify ist nicht erreichbar');
  const { uris, gesamt } = istListe(uri) ? await songsVon(uri) : { uris: [uri], gesamt: 1 }, neu = uris.map(u => ({ uri: u, metadata: { is_queued: 'true' }, provider: 'queue' }));
  if (!neu.length) throw new Error('Hier sind keine Songs drin');
  if (neu.length === 1) { await verbund.sende(z, { endpoint: 'add_to_queue', track: neu[0] }); return 'In der Warteschlange'; }
  const passt = await schiebeEin(z, neu);
  return passt < neu.length || gesamt > 100 ? `Die ersten ${passt} von ${zahl(gesamt)} Songs sind in der Warteschlange, mehr passen nicht hinein` : `${passt} Songs in der Warteschlange`;
}
let zuletztEingereiht = Promise.resolve(); // immer nacheinander, sonst überschreibt eine Liste die andere
const einreihen = uri => (zuletztEingereiht = zuletztEingereiht.catch(() => {}).then(() => reiheEin(uri)));
/** Mehrere Songs auf einmal kennt Connect nur als ganze neue Schlange. Spotify behält davon 100 und zeigt 80: Sind alle 80 eingereiht, kämen die unsichtbaren dahinter weg. */
async function schiebeEin(z, neu, noch = true) {
  const s = verbund.stand, da = s?.next_tracks || [], stelle = da.map(t => t.provider).lastIndexOf('queue') + 1, passt = neu.slice(0, 100 - stelle), anders = ms => bis(() => verbund.stand?.queue_revision !== s.queue_revision, ms);
  if (!s?.queue_revision) throw new Error('Starte zuerst einen Song');
  if (stelle >= 80) throw new Error('Die Warteschlange ist voll');
  try { await verbund.sende(z, { endpoint: 'set_queue', next_tracks: [...da.slice(0, stelle), ...passt, ...da.slice(stelle)], prev_tracks: s.prev_tracks || [], queue_revision: s.queue_revision }); } catch (e) {
    if (e.status === 403 && noch && await anders(4000)) return schiebeEin(z, neu, false); // Schlange hat sich gerade geändert, der neue Stand war noch unterwegs
    throw e;
  }
  if (!await anders(5000)) { notiere(`Warteschlange: ${passt.length} Songs ohne Wirkung`); throw new Error('Spotify hat die Songs nicht übernommen'); }
  return passt.length;
}

// Bibliothek und Playlists ändern
const inBibliothek = async uris => (await frage('areEntitiesInLibrary', { uris })).lookup.map(e => !!e.data?.saved);
const merke = (uri, an) => frage(an ? 'addToLibrary' : 'removeFromLibrary', { libraryItemUris: [uri], interactionId: null });
const inPlaylist = (playlist, uri) => frage('addToPlaylist', { playlistUri: playlist, playlistItemUris: [uri], newPosition: { moveType: 'BOTTOM_OF_PLAYLIST', fromUid: null }, interactionId: null });
const ausPlaylist = (playlist, uri) => frage('applyCurations', { input: { curations: [{ contextUri: playlist, curationType: 'UNCURATE' }], itemUris: [uri] } });
