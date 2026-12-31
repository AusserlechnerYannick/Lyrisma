// Bausteine der Oberfläche: Einträge aus Spotifys Antworten, Zeilen, Karten, Blätter von unten, Hinweise
const taste = (inhalt, tut, klasse, name) => { const b = el('button', klasse); b.type = 'button'; b.append(...[inhalt].flat().filter(Boolean)); if (name) b.setAttribute('aria-label', name); b.addEventListener('click', tut); return b; };
const zeichen = (name, tut, sym, klasse = '') => taste(symbol(sym), tut, `ly-zeichen ${klasse}`, name);
const zahl = n => Number(n || 0).toLocaleString('de');
const beste = (quellen, breit = 300) => { const l = (quellen || []).filter(q => q?.url), w = q => q.width || q.maxWidth || 300; return (l.filter(q => w(q) >= breit).sort((a, b) => w(a) - w(b))[0] || l.at(-1))?.url || ''; };
const ohneMarken = t => new DOMParser().parseFromString(t || '', 'text/html').body.textContent.trim();
const ARTNAMEN = { ALBUM: 'Album', SINGLE: 'Single', EP: 'EP', COMPILATION: 'Zusammenstellung' };

/** Macht aus jeder Verpackung, die Spotify kennt, einen Eintrag: { uri, art, name, zusatz, bild, … } */
function ding(e, uid) {
  if (!e || typeof e !== 'object') return null;
  uid = e.uid || uid;
  if (e.identityTrait) { // neue Form, etwa bei "Zuletzt gehört"
    const i = e.identityTrait, q = e.visualIdentityTrait?.squareCoverImage?.image?.data?.sources, k = (i.contributors?.items || []).map(a => ({ name: a.name, uri: a.uri })), art = e.uri?.split(':')[1];
    return e.uri && i.name ? { uri: e.uri, uid, art, name: i.name, kuenstler: k, zusatz: k.map(a => a.name).join(', ') || { playlist: 'Playlist', artist: 'Künstler' }[art] || '', bild: beste(q, 200), bildGross: beste(q, 600), rund: art === 'artist', album: i.contentHierarchyParent && { uri: i.contentHierarchyParent.uri, name: i.contentHierarchyParent.identityTrait?.name } } : null;
  }
  if (!e.name && !e.profile) {
    const innen = e.itemV2 || e.content || e.entity || e.item || e.track || e.releases?.items?.[0];
    return innen ? ding(innen, uid) : e.data ? ding({ ...e.data, uri: e._uri || e.uri || e.data.uri }, uid) : null;
  }
  const uri = e.uri || e._uri; if (!uri) return null;
  const art = /:collection(:tracks)?$/.test(uri) ? 'mag' : /your-episodes/.test(uri) ? 'episoden' : /:folder:/.test(uri) ? 'ordner' : uri.split(':')[1];
  const kuenstler = (e.artists?.items || []).map(a => ({ name: a.profile?.name, uri: a.uri })).filter(a => a.name), wer = kuenstler.map(a => a.name).join(', '), cover = (e.albumOfTrack?.coverArt || e.coverArt || e.images?.items?.[0] || e.image || e.visuals?.avatarImage || e.avatar)?.sources;
  return {
    uri, uid, art, kuenstler, name: art === 'mag' ? 'Lieblingssongs' : art === 'episoden' ? 'Meine Folgen' : e.name || e.profile?.name, bild: beste(cover, 200), bildGross: beste(cover, 600), rund: art === 'artist' || art === 'user',
    zusatz: { track: wer, album: [ARTNAMEN[e.type] || 'Album', wer || e.date?.year].filter(Boolean).join(' · '), artist: 'Künstler', playlist: ['Playlist', e.ownerV2?.data?.name].filter(Boolean).join(' · '), show: ['Podcast', e.publisher?.name].filter(Boolean).join(' · '), episode: e.podcastV2?.data?.name || 'Folge', mag: `Playlist${e.count ? ` · ${zahl(e.count)} Songs` : ''}`, episoden: 'Playlist', ordner: `Ordner${e.playlistCount ? ` · ${e.playlistCount} Playlists` : ''}`, user: 'Profil' }[art] || '',
    text: ohneMarken(e.description), album: e.albumOfTrack && { uri: e.albumOfTrack.uri, name: e.albumOfTrack.name }, dauer: e.duration?.totalMilliseconds || e.trackDuration?.totalMilliseconds || 0, explizit: e.contentRating?.label === 'EXPLICIT', abrufe: e.playcount,
  };
}
const spielbar = d => d.art === 'track' || d.art === 'episode';
/** Wohin eine Fingerbewegung führt: 48 Pixel reichen, bei Schwung auch 18. Eher senkrecht zählt nicht. */
const wischZiel = (dx, dy, ms) => { const x = Math.abs(dx); return x > Math.abs(dy) && (x > 48 || (x > 18 && x / Math.max(ms, 1) > .3)) ? (dx < 0 ? 'weiter' : 'zurueck') : ''; };

function bildchen(d, klasse = '') {
  const h = el('span', `ly-bild ${klasse}${d.rund ? ' rund' : ''}${d.art === 'mag' ? ' mag' : ''}`);
  const ersatz = () => h.replaceChildren(symbol({ mag: 'heart', 'offline-backup': 'arrow-circle-down', ordner: 'ordner', artist: 'user', user: 'user' }[d.art] || 'music-notes'));
  if (!d.bild || d.art === 'mag') { ersatz(); return h; }
  const i = el('img'); i.loading = 'lazy'; i.decoding = 'async'; i.alt = ''; i.src = d.bild; i.addEventListener('error', ersatz); h.append(i);
  return h;
}
/** Zeile in Listen. Song: spielt ab hier, alles andere öffnet seine Seite. Lange drücken öffnet das Menü. */
function zeile(d, { kontext, tippe, nummer, ohneBild, menue = {}, rechts, zusatz } = {}) {
  const z = el('div', 'ly-zeile'), t = el('span', 'ly-text'), unter = el('small');
  z.dataset.uri = d.uri; z.setAttribute('role', 'button'); z.tabIndex = 0;
  if (d.explizit) unter.append(el('i', 'ly-e', 'E'));
  unter.append(zusatz ?? d.zusatz); t.append(el('b', '', d.name), unter);
  if (nummer) z.append(el('span', 'ly-nr', String(nummer)));
  if (!ohneBild) z.append(bildchen(d));
  z.append(t);
  const los = tippe || (() => (spielbar(d) ? spieler.spiele(kontext || d.uri, { uri: d.uri, uid: d.uid }) : oeffne(d)));
  if (rechts) z.append(rechts); else if (spielbar(d)) z.append(zeichen(`Mehr zu ${d.name}`, e => { e.stopPropagation(); menueFuer(d, menue); }, 'dots-three-vertical'));
  z.addEventListener('click', los); z.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target === z) los(); });
  if (spielbar(d) || istListe(d.uri)) langeDruecken(z, () => menueFuer(d, menue));
  z.classList.toggle('laeuft', spieler.item?.uri === d.uri);
  return z;
}
function langeDruecken(e, tut) {
  let uhr, lang = false; const weg = () => clearTimeout(uhr);
  e.addEventListener('touchstart', () => { weg(); lang = false; uhr = setTimeout(() => { lang = true; tut(); }, 480); }, { passive: true });
  e.addEventListener('touchend', x => { if (lang && x.cancelable) x.preventDefault(); }); // sonst trifft das Loslassen als Tippen das neue Menü
  for (const n of ['touchend', 'touchmove', 'touchcancel']) e.addEventListener(n, weg, { passive: true });
  e.addEventListener('contextmenu', x => x.preventDefault());
}
function karte(d) {
  const k = taste([bildchen(d), el('b', '', d.name), el('small', '', d.art === 'playlist' && d.text ? d.text : d.art === 'album' && d.kuenstler.length ? d.kuenstler.map(a => a.name).join(', ') : d.zusatz)], () => (spielbar(d) ? spieler.spiele(d.uri) : oeffne(d)), `ly-karte${d.rund ? ' rund' : ''}`);
  if (spielbar(d) || istListe(d.uri)) langeDruecken(k, () => menueFuer(d));
  k.dataset.uri = d.uri; k.classList.toggle('laeuft', spieler.item?.uri === d.uri); return k;
}
function regal(titel, dinge, mehr) { // waagrechte Reihe
  const r = el('section', 'ly-regal'), kopf = el('div', 'ly-regalkopf'), z = el('div', 'ly-reihe');
  kopf.append(el('h2', '', titel)); if (mehr) kopf.append(taste('Alle', mehr, 'ly-mehr'));
  z.append(...dinge.map(karte)); r.append(kopf, z); return r;
}
const chips = (werte, an, tut) => { const c = el('div', 'ly-chips'); for (const [k, n] of werte) { const b = taste(n, () => { c.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); tut(k); }); b.setAttribute('aria-pressed', k === an); c.append(b); } return c; };
const leer = (text, ...mehr) => { const l = el('div', 'ly-leer', el('p', '', text)); l.append(...mehr); return l; };
const lader = () => { const l = el('div', 'ly-lader'); l.setAttribute('aria-label', 'Lädt'); l.append(...Array.from({ length: 7 }, () => el('i'))); return l; };
const fehler = (e, nochmal) => leer(navigator.onLine ? e.message : 'Kein Internet. Diese Seite ist noch nicht gespeichert.', taste('Nochmal versuchen', nochmal, 'ly-haupt'));
/** Füllt ein Feld aus dem Zwischenspeicher und dann neu. Fehler werden dort angezeigt, wo der Inhalt fehlt. */
function fuelle(feld, name, v, male, hole) {
  let da = false; if (!feld.children.length) feld.append(lader());
  return mitLager(name, v, d => { da = true; male(d); }, hole).catch(e => { notiere(`${name}: ${e.message}`); if (!da) feld.replaceChildren(fehler(e, () => { feld.replaceChildren(); fuelle(feld, name, v, male, hole); })); });
}

// Hinweis über der Leiste
const hinweisfeld = el('div', 'ly-hinweis'); hinweisfeld.setAttribute('role', 'status');
let hinweisUhr;
function melde(text, knopf, tut) {
  hinweisfeld.replaceChildren(el('span', '', text)); if (knopf) hinweisfeld.append(taste(knopf, () => { hinweisfeld.classList.remove('da'); tut(); }));
  hinweisfeld.classList.add('da'); clearTimeout(hinweisUhr); hinweisUhr = setTimeout(() => hinweisfeld.classList.remove('da'), knopf ? 6000 : 3200);
}

// Blatt, das von unten hereinfährt
const blatt = {
  offen: false,
  baue() {
    this.w = el('div', 'ly-blattgrund'); this.w.hidden = true; this.b = el('div', 'ly-blatt'); this.b.setAttribute('role', 'dialog'); this.b.setAttribute('aria-modal', 'true'); this.b.tabIndex = -1;
    this.w.append(this.b); this.w.addEventListener('click', e => { if (e.target === this.w) this.schliesse(); }); document.body.append(this.w);
    ziehZu(this.b, () => this.schliesse(), () => this.rolle?.scrollTop || 0);
  },
  zeige(titel, ...inhalt) {
    const r = this.rolle = el('div', 'ly-rolle'); r.append(...inhalt.filter(Boolean)); this.b.setAttribute('aria-label', typeof titel === 'string' ? titel : 'Menü');
    this.b.replaceChildren(el('i', 'ly-griff'), typeof titel === 'string' ? el('h2', '', titel) : titel, r); this.b.style.transform = '';
    this.offen = true; this.w.hidden = false; requestAnimationFrame(() => this.w.classList.add('da')); this.b.focus({ preventScroll: true });
    return r;
  },
  schliesse() { if (!this.offen) return; this.offen = false; this.b.style.transform = ''; this.w.classList.remove('da'); setTimeout(() => { if (!this.offen) this.w.hidden = true; }, 260); },
};
/** Nach unten ziehen schließt, aber nur wenn der Inhalt ganz oben steht. */
function ziehZu(e, zu, oben) {
  let a = null, y = 0;
  e.addEventListener('touchstart', t => { a = t.touches.length === 1 && oben() <= 0 && !t.target.closest('input') ? [t.touches[0].clientX, t.touches[0].clientY] : null; y = 0; }, { passive: true });
  e.addEventListener('touchmove', t => { if (!a) return; const dx = t.touches[0].clientX - a[0]; y = t.touches[0].clientY - a[1]; if (y < 0 || (Math.abs(dx) > y && y < 20)) { a = null; e.style.transform = e.style.transition = ''; return; } if (t.cancelable && y > 4) t.preventDefault(); e.style.transition = 'none'; e.style.transform = `translateY(${y}px)`; }, { passive: false });
  for (const n of ['touchend', 'touchcancel']) e.addEventListener(n, () => { if (!a) return; a = null; e.style.transition = ''; e.style.transform = ''; if (y > 110) zu(); }, { passive: true });
}
/** Zu lange Titel laufen durch wie in Spotify, kurze stehen still. Gemessen wird auch beim Einblenden und Drehen. */
function messe(e) {
  e.classList.remove('rollt'); if (e.scrollWidth <= e.clientWidth) return;
  e.style.setProperty('--dauer', `${Math.round((e.scrollWidth + 48) / 28)}s`); e.classList.add('rollt');
}
const messer = new ResizeObserver(l => l.forEach(x => messe(x.target)));
function laufschrift(e, text) {
  if (e.firstChild?.dataset.text === text) return;
  const s = el('span', '', text); s.dataset.text = text; e.replaceChildren(s); messe(e); messer.observe(e);
}
/** Waagrecht wischen wechselt den Song. Die Teile folgen dem Finger und kommen mit dem neuen Song von der anderen Seite herein. */
function wische(flaeche, teile) {
  let a = null, nr = 0, gewischt = -1e9;
  const lege = (x, dauer) => teile.forEach(t => Object.assign(t.style, { transition: dauer ? `translate ${dauer}ms ease-out, opacity ${dauer}ms` : 'none', translate: x ? `${x}px` : '', opacity: 1 - Math.min(1, Math.abs(x) / flaeche.offsetWidth) }));
  flaeche.addEventListener('pointerdown', e => { if (!e.isPrimary || !spieler.item) return; nr++; gewischt = -1e9; a = { x: e.clientX, y: e.clientY, t: e.timeStamp }; });
  flaeche.addEventListener('pointermove', e => {
    if (!a || !e.isPrimary) return; const dx = e.clientX - a.x;
    if (!a.quer && Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(e.clientY - a.y)) { a.quer = true; flaeche.setPointerCapture(e.pointerId); }
    if (a.quer) lege(dx);
  });
  // touch-action allein reicht nicht: Während der Song wechselt, hält Chromium manchen Wischer für Scrollen und bricht ihn ab
  flaeche.addEventListener('touchmove', e => { if (a?.quer && e.cancelable) e.preventDefault(); }, { passive: false });
  flaeche.addEventListener('pointerup', async e => {
    if (!a || !e.isPrimary) return;
    const dx = e.clientX - a.x, ziel = wischZiel(dx, e.clientY - a.y, e.timeStamp - a.t), weit = Math.sign(dx) * flaeche.offsetWidth, n = nr, uri = spieler.item?.uri; if (a.quer || ziel) gewischt = e.timeStamp; a = null;
    if (!ziel) return lege(0, 160);
    lege(weit, 130); spieler.tue(ziel);
    await warte(130); await bis(() => n !== nr || spieler.item?.uri !== uri, 900);
    if (n !== nr) return; // schon die nächste Berührung
    lege(-weit); flaeche.getBoundingClientRect(); lege(0, 200);
  });
  flaeche.addEventListener('pointercancel', () => { a = null; lege(0, 160); });
  flaeche.addEventListener('click', e => { if (e.timeStamp - gewischt < 300) e.stopPropagation(); }, true); // ein schneller Wischer kommt manchmal zusätzlich als Tippen an
}
const punkt = (sym, text, tut, zusatz) => { const t = el('span', 'ly-text'); t.append(el('b', '', text)); if (zusatz) t.append(el('small', '', zusatz)); return taste([symbol(sym), t], tut, 'ly-punkt'); };
const kopfVon = d => { const k = el('div', 'ly-blattkopf'), t = el('span', 'ly-text'); t.append(el('b', '', d.name), el('small', '', d.zusatz || '')); k.append(bildchen(d), t); return k; };
const linkVon = uri => `https://open.spotify.com/${uri.split(':').slice(1).join('/')}`;

function menueFuer(d, { playlist, beimEntfernen } = {}) {
  const zu = f => () => { blatt.schliesse(); f(); };
  blatt.zeige(kopfVon(d),
    !istListe(d.uri) && punkt('plus-circle', 'Zur Playlist hinzufügen', () => hinzufuegen(d)),
    playlist && punkt('trash', 'Aus dieser Playlist entfernen', zu(async () => { try { await frage('removeFromPlaylist', { playlistUri: playlist, uids: [d.uid] }); spieler.geaendert(d.uri, false); beimEntfernen(); melde('Entfernt'); } catch (e) { melde(`Ging nicht: ${e.message}`); } })),
    punkt('queue', 'In die Warteschlange', zu(() => einreihen(d.uri).then(t => melde(t), e => melde(`Ging nicht: ${e.message}`)))),
    d.album?.uri && punkt('vinyl-record', 'Zum Album', zu(() => oeffne({ uri: d.album.uri, name: d.album.name, bild: d.bild }))),
    ...(d.kuenstler || []).filter(a => a.uri).slice(0, 4).map(a => punkt('user', d.kuenstler.length > 1 ? `Zu ${a.name}` : 'Zum Künstler', zu(() => oeffne({ uri: a.uri, name: a.name })))),
    punkt('share-network', 'Teilen', zu(() => Handy.teile(linkVon(d.uri)))));
}

/** Auswahl der Playlists mit Haken, wie in Spotify. Lieblingssongs stehen oben. */
async function hinzufuegen(d) {
  if (!/^spotify:(track|episode):\w{22}$/.test(d?.uri || '')) return melde('Diesen Song kennt Spotify online nicht.');
  if (!zugang.an) return melde('Dafür musst du angemeldet sein.', 'Anmelden', () => Handy.anmelden());
  const feld = el('input', 'ly-feld'); Object.assign(feld, { type: 'search', placeholder: 'Playlist suchen', enterKeyHint: 'search' });
  const liste = el('div', '', lader()), haken = new Map(); let ordner = null;
  const reihe = (x, an, stelle) => {
    const h = el('span', 'ly-haken'), z = zeile(x, { rechts: h, tippe: async () => {
      const neu = !haken.get(x.uri); setzeAn(neu);
      try { await stelle(neu); spieler.geaendert(d.uri, neu); melde(neu ? `Zu „${x.name}“ hinzugefügt` : `Aus „${x.name}“ entfernt`); } catch (e) { setzeAn(!neu); notiere(`Playlist: ${e.message}`); melde(navigator.onLine ? `Ging nicht: ${e.message}` : 'Dafür brauchst du Internet.'); }
    } });
    const setzeAn = v => { haken.set(x.uri, v); h.replaceChildren(symbol(v ? 'check-circle' : 'plus-circle')); h.classList.toggle('an', v); z.setAttribute('aria-pressed', v); };
    setzeAn(an); return z;
  };
  const neu = punkt('plus', 'Neue Playlist', () => {
    const f = el('input', 'ly-feld'); Object.assign(f, { type: 'text', placeholder: 'Name der Playlist', maxLength: 100 });
    const los = async () => { const name = f.value.trim(); if (!name) return; try { const p = await mitToken('https://api.spotify.com/v1/me/playlists', { method: 'POST', body: JSON.stringify({ name, public: false }) }).then(r => r.json()); await inPlaylist(p.uri, d.uri); spieler.geaendert(d.uri, true); blatt.schliesse(); melde(`Zu „${name}“ hinzugefügt`); } catch (e) { melde(`Ging nicht: ${e.message}`); } };
    f.addEventListener('keydown', e => { if (e.key === 'Enter') los(); }); blatt.zeige('Neue Playlist', f, taste('Erstellen', los, 'ly-haupt')); f.focus();
  });
  blatt.zeige('Zur Playlist hinzufügen', kopfVon(d), feld, neu, liste);
  const lade = async () => {
    const text = feld.value.trim();
    try {
      const [a, [mag]] = await Promise.all([frage('editablePlaylists', { offset: 0, limit: 100, textFilter: text, folderUri: ordner, uris: [d.uri] }), text || ordner ? [false] : inBibliothek([d.uri])]);
      if (feld.value.trim() !== text) return;
      const alle = (a.me?.editablePlaylists?.items || []).map(i => ({ d: ding(i.item), an: i.curates })).filter(x => ['playlist', 'ordner'].includes(x.d?.art));
      liste.replaceChildren(...(text || ordner ? [] : [reihe({ uri: 'spotify:collection:tracks', art: 'mag', name: 'Lieblingssongs', zusatz: 'Playlist' }, mag, v => merke(d.uri, v))]),
        ...alle.map(x => x.d.art === 'ordner' ? zeile(x.d, { rechts: el('span'), tippe: () => { ordner = x.d.uri; feld.value = ''; liste.replaceChildren(lader()); lade(); } }) : reihe(x.d, !!x.an, v => (v ? inPlaylist : ausPlaylist)(x.d.uri, d.uri))));
      if (!liste.children.length) liste.append(leer('Keine Playlist gefunden.'));
    } catch (e) { notiere(`Playlists: ${e.message}`); liste.replaceChildren(fehler(e, lade)); }
  };
  let uhr; feld.addEventListener('input', () => { clearTimeout(uhr); uhr = setTimeout(lade, 250); }); lade();
}
/** Plus-Knopf in App und Widget: öffnet gleich die Auswahl der Playlists. */
function plus() {
  const i = spieler.item; if (!i) return melde('Es läuft kein Song.');
  hinzufuegen(infos.get(i.uri) || { uri: i.uri, art: 'track', name: i.name, zusatz: i.artists.map(a => a.name).join(', '), bild: i.images[0].url });
}

function geraeteWahl() {
  const male = () => {
    const l = Object.values(verbund.geraete), hier = verbund.hier()?.device_id;
    r.replaceChildren(...(l.length ? l.map(g => { const p = punkt(/smartphone|tablet/i.test(g.device_type) ? 'device-mobile' : /computer/i.test(g.device_type) ? 'desktop' : 'speaker-high', g.device_id === hier ? 'Dieses Handy' : g.name, async () => { blatt.schliesse(); try { await verbund.uebergib(g.device_id); } catch (e) { melde(`Ging nicht: ${e.message}`); } }, g.device_id === verbund.aktiv ? 'Hier läuft es gerade' : ''); p.classList.toggle('an', g.device_id === verbund.aktiv); return p; }) : [leer(navigator.onLine ? 'Suche Geräte …' : 'Kein Internet')]), punkt('users-three', 'Jam', jam, 'Gemeinsam hören'));
  };
  const r = blatt.zeige('Verbinden'); male(); verbund.beiWechsel = () => { if (blatt.offen && blatt.rolle === r) male(); }; verbund.verbinde(); if (!verbund.hier()) Handy.wecke();
}
/** Ein Jam läuft in der Spotify-App: Lyrisma startet ihn dort oder gibt den Einladungslink weiter und zeigt dann, was spielt. */
function jam() {
  const f = el('input', 'ly-feld'); Object.assign(f, { type: 'url', placeholder: 'Jam-Link einfügen' });
  const los = () => { const u = f.value.match(/https:\/\/(?:open\.spotify\.com|spotify\.link|spotify\.app\.link)\/\S+/)?.[0]; if (u) { blatt.schliesse(); Handy.inSpotify(u); } else melde('Das ist kein Link von Spotify.'); };
  f.addEventListener('keydown', e => { if (e.key === 'Enter') los(); });
  blatt.zeige('Jam', punkt('users-three', 'Jam erstellen', () => { blatt.schliesse(); Handy.inSpotify('https://open.spotify.com/jam'); }, 'Startet in der Spotify-App, dort lädst du Freunde ein. Danach kannst du hierher zurück.'),
    el('p', 'ly-klein', 'Oder einem Jam beitreten:'), f, taste('Beitreten', los, 'ly-haupt'));
}
async function schlange() {
  const r = blatt.zeige('Warteschlange', lader()), n = (verbund.stand?.next_tracks || []).filter(t => /^spotify:(track|episode):/.test(t.uri) && t.metadata?.hidden !== 'true').slice(0, 50);
  try {
    if (n.length && navigator.onLine) { const l = await holeInfos(n.map(t => t.uri)); r.replaceChildren(...l.flatMap((d, i) => (d ? [zeile(d, { tippe: () => { blatt.schliesse(); verbund.sende(verbund.aktiv, { endpoint: 'skip_next', track: { uri: n[i].uri, uid: n[i].uid, provider: n[i].provider } }).catch(e => melde(`Ging nicht: ${e.message}`)); } })] : []))); }
    else { const l = JSON.parse(Handy.schlange()); r.replaceChildren(...l.map(q => zeile({ uri: q.uri, art: 'track', name: q.name, zusatz: q.zusatz }, { rechts: el('span'), tippe: () => { blatt.schliesse(); Handy.befehl('schlange', q.nr); } }))); }
  } catch (e) { r.replaceChildren(fehler(e, schlange)); }
  if (!r.children.length) r.append(leer('Danach kommt nichts mehr.'));
}
