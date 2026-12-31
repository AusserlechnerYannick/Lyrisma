// Seiten und Navigation: jeder Tab hat seinen eigenen Stapel, wie in Spotify
const wege = { start: [], suche: [], bibliothek: [] };
let tab = 'start';
const seitenfeld = el('main', 'ly-seiten');
const obenauf = () => wege[tab].at(-1);
function zeigeTab(neu) {
  if (neu === tab && wege[tab].length) { if (wege[tab].length > 1) wege[tab].splice(1).forEach(s => s.w.remove()); else obenauf().w.scrollTo({ top: 0, behavior: 'smooth' }); }
  tab = neu;
  if (!wege[tab].length) lege({ start: startSeite, suche: suchSeite, bibliothek: bibliothekSeite }[tab]()); else sichtbar();
  leiste.wende();
}
function sichtbar() { for (const s of Object.values(wege).flat()) s.w.hidden = s !== obenauf(); }
function lege(s) { wege[tab].push(s); seitenfeld.append(s.w); sichtbar(); if (wege[tab].length > 1) s.w.classList.add('neu'); }
function zurueckSeite() { if (wege[tab].length > 1) { wege[tab].pop().w.remove(); sichtbar(); return true; } if (tab !== 'start') { zeigeTab('start'); return true; } return false; }
/** Rahmen einer Seite. Mit Titel bekommt sie eine Kopfzeile mit Zurück, deren Titel beim Scrollen erscheint. */
function seite(klasse, titel) {
  const w = el('section', `ly-seite ${klasse}`), f = el('div', 'ly-inhalt'); let kopf = null;
  if (titel !== undefined) {
    kopf = el('header', 'ly-kopf'); const t = el('b', '', titel); kopf.append(zeichen('Zurück', () => zurueckSeite(), 'pfeil-links'), t); w.append(kopf);
    w.addEventListener('scroll', () => kopf.classList.toggle('fest', w.scrollTop > 150), { passive: true }); kopf.titel = x => { t.textContent = x; };
  }
  w.append(f); return { w, f, kopf };
}
function oeffne(d) { // passende Seite zu einem Eintrag
  gross.schliesse(); blatt.schliesse();
  const art = ding({ name: '-', ...d, uri: d.uri })?.art || d.uri.split(':')[1];
  if (art === 'ordner') lege(ordnerSeite(d)); else if (art === 'offline-backup') lege(offlineSeite()); else if (art === 'mag' || art === 'playlist') lege(playlistSeite(d, art === 'mag')); else if (art === 'album') lege(albumSeite(d)); else if (art === 'artist') lege(kuenstlerSeite(d)); else if (art === 'show') lege(podcastSeite(d)); else if (art === 'page' || art === 'genre' || art === 'section') lege(genreSeite(d)); else Handy.inSpotify(d.uri);
}

// ---- Start
const gruss = () => { const h = new Date().getHours(); return h < 5 ? 'Gute Nacht' : h < 11 ? 'Guten Morgen' : h < 18 ? 'Guten Tag' : 'Guten Abend'; };
const kontoKnopf = () => { const b = taste('', () => konto.zeige(), 'ly-konto', 'Konto'); konto.bild(b); return b; };
function startSeite() {
  const s = seite('start'), kopf = el('div', 'ly-startkopf'), feld = el('div'); let art = '';
  const wahl = chips([['', 'Alle'], ['music-chip', 'Musik'], ['podcasts-chip', 'Podcasts']], '', k => { art = k; feld.replaceChildren(); lade(); });
  kopf.append(kontoKnopf(), wahl); s.f.append(kopf, feld);
  const lade = () => { const jetzt = art; return fuelle(feld, 'home', { homeEndUserIntegration: 'INTEGRATION_WEB_PLAYER', timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone, sp_t: '', facet: art, sectionItemsLimit: 12, includeEpisodeContentRatingsV2: false }, d => {
    if (jetzt !== art) return;
    const teile = [];
    for (const r of d.home?.sectionContainer?.sections?.items || []) {
      const l = (r.sectionItems?.items || []).map(i => ding(i.content || i)).filter(Boolean), titel = r.data?.title?.transformedLabel;
      if (!l.length) continue;
      if (r.data?.__typename === 'HomeShortsSectionData') { const g = el('div', 'ly-kacheln'); g.append(...l.slice(0, 8).map(x => { const k = taste([bildchen(x), el('b', '', x.name)], () => (spielbar(x) ? spieler.spiele(x.uri) : oeffne(x)), 'ly-kachel'); k.dataset.uri = x.uri; return k; })); teile.unshift(g); }
      else teile.push(regal(titel || 'Für dich', l));
    }
    if (!teile.some(t => t.className === 'ly-kacheln')) teile.unshift(el('h1', '', gruss()));
    feld.replaceChildren(...(teile.length > 1 ? teile : [leer('Hier ist gerade nichts.')]));
  }); };
  lade(); s.neu = lade; return s;
}

// ---- Suche
const ARTEN = [['alles', 'Alles'], ['tracksV2', 'Songs'], ['artists', 'Künstler'], ['albumsV2', 'Alben'], ['playlists', 'Playlists'], ['podcasts', 'Podcasts'], ['episodes', 'Folgen']];
function suchSeite() {
  const s = seite('suche'), kopf = el('div', 'ly-suchkopf'), titel = el('div', 'ly-startkopf'), feld = el('input', 'ly-feld'), treffer = el('div'); let wahl = 'alles', daten = null, uhr;
  Object.assign(feld, { type: 'search', placeholder: 'Was möchtest du hören?', enterKeyHint: 'search', autocomplete: 'off' });
  titel.append(kontoKnopf(), el('h1', '', 'Suche')); kopf.append(titel, feld); s.f.append(kopf, treffer);
  const letzte = () => JSON.parse(localStorage.gkGesucht || '[]');
  const merkeTreffer = d => { localStorage.gkGesucht = JSON.stringify([d, ...letzte().filter(x => x.uri !== d.uri)].slice(0, 20)); };
  const reihe = d => zeile(d, { zusatz: spielbar(d) ? `Song · ${d.zusatz}` : d.zusatz, tippe: () => { merkeTreffer(d); if (spielbar(d)) spieler.spiele(d.uri); else oeffne(d); } });
  const male = () => {
    const l = k => (daten[k]?.items || []).map(x => ding(x)).filter(Boolean), c = chips(ARTEN, wahl, k => { wahl = k; male(); }), oben = (daten.topResultsV2?.itemsV2 || []).map(x => ding(x)).filter(Boolean);
    const backup = offline.gesucht(feld.value.trim()) ? [offline.d] : [];
    if (wahl !== 'alles') { const e = [...(wahl === 'playlists' ? backup : []), ...l(wahl)]; treffer.replaceChildren(c, ...(e.length ? e.map(reihe) : [leer('Nichts gefunden.')])); return; }
    const songs = l('tracksV2').filter(d => !oben.some(o => o.uri === d.uri)).slice(0, 12), teile = [...backup, ...oben, ...songs].map(reihe);
    for (const [k, n] of ARTEN.slice(2)) { const e = l(k); if (e.length) teile.push(regal(n, e.slice(0, 10))); }
    treffer.replaceChildren(c, ...(teile.length ? teile : [leer('Nichts gefunden.')]));
  };
  const genres = () => {
    treffer.replaceChildren(); const alt = letzte();
    if (alt.length) { const k = el('div', 'ly-regalkopf'); k.append(el('h2', '', 'Letzte Suchen'), taste('Löschen', () => { delete localStorage.gkGesucht; genres(); }, 'ly-mehr')); treffer.append(k, ...alt.slice(0, 6).map(reihe)); }
    const g = el('div'); treffer.append(g);
    fuelle(g, 'browseStart', { pagePagination: { limit: 10, offset: 0 }, sectionPagination: { limit: 99, offset: 0 } }, d => {
      const gitter = el('div', 'ly-genres');
      for (const x of (d.browseStart?.sections?.items || []).flatMap(r => r.sectionItems?.items || [])) { const c = x.content?.data?.data?.cardRepresentation; if (!c) continue; const name = c.title?.transformedLabel, b = taste(el('b', '', name), () => oeffne({ uri: x.uri, name }), 'ly-genre'), bild = beste(c.artwork?.sources, 200); b.style.setProperty('--f', c.backgroundColor?.hex || '#444'); if (bild) { const i = el('img'); i.loading = 'lazy'; i.alt = ''; i.src = bild; b.append(i); } gitter.append(b); }
      g.replaceChildren(el('h2', '', 'Alles durchsuchen'), gitter);
    });
  };
  const suche = () => {
    const t = feld.value.trim(); if (!t) { daten = null; genres(); return; }
    treffer.replaceChildren();
    fuelle(treffer, 'searchDesktop', { searchTerm: t, offset: 0, limit: 30, numberOfTopResults: 5, includeAudiobooks: false, includeArtistHasConcertsField: false, includePreReleases: false, includeLocalConcertsField: false, includeAuthors: false, includeEpisodeContentRatingsV2: false, includeAlbumPreReleases: false }, d => { if (feld.value.trim() === t) { daten = d.searchV2; male(); } }).then(() => { if (feld.value.trim() === t && offline.gesucht(t) && !treffer.querySelector(`[data-uri="${offline.d.uri}"]`)) treffer.prepend(reihe(offline.d)); }); // auch ohne Internet
  };
  feld.addEventListener('input', () => { clearTimeout(uhr); uhr = setTimeout(suche, 280); }); feld.addEventListener('keydown', e => { if (e.key === 'Enter') { clearTimeout(uhr); suche(); feld.blur(); } });
  genres(); return s;
}
function genreSeite(d) {
  const s = seite('genre', d.name || ''), feld = el('div'); s.f.append(el('h1', '', d.name || ''), feld);
  fuelle(feld, 'browse', { uri: d.uri, pagePagination: { offset: 0, limit: 10 }, sectionPagination: { offset: 0, limit: 12 } }, a => {
    const teile = (a.browse?.sections?.items || []).map(r => [r.data?.title?.transformedLabel, (r.sectionItems?.items || []).map(i => ding(i.content || i)).filter(Boolean)]).filter(([, l]) => l.length).map(([t, l]) => regal(t || d.name, l));
    feld.replaceChildren(...(teile.length ? teile : [leer('Das gibt es nur in der Spotify-App.', taste('In Spotify öffnen', () => Handy.inSpotify(d.uri), 'ly-haupt'))]));
  });
  return s;
}

// ---- Bibliothek
const FILTER = [['', 'Alles'], ['Playlists', 'Playlists'], ['Albums', 'Alben'], ['Artists', 'Künstler'], ['Podcasts & Shows', 'Podcasts']];
function bibliothekListe(feld, ordner) {
  const fest = zeile(offline.d, { rechts: el('span') }); // eigene Zeile über der Liste, weil Spotifys Server das Backup nicht mitschickt
  let art = '', text = '', mehr = 0, nr = 0;
  const lade = async ab => {
    const n = ++nr, v = { filters: art ? [art] : [], order: null, textFilter: text, features: ['LIKED_SONGS', 'YOUR_EPISODES_V2'], limit: 50, offset: ab, flatten: false, expandedFolders: [], folderUri: ordner, includeFoldersWhenFlattening: true };
    fest.hidden = !!ordner || !['', 'Playlists'].includes(art) || !passtZu(offline.d, text);
    if (!zugang.an) return feld.replaceChildren(leer('Melde dich an, dann siehst du hier deine Playlists, Alben und Künstler.', taste('Bei Spotify anmelden', () => Handy.anmelden(), 'ly-haupt')));
    const male = a => {
      const b = a.me?.libraryV3; if (n !== nr || !b?.items) return;
      const l = b.items.map(x => ding(x)).filter(Boolean).map(d => zeile(d, { rechts: el('span') })); mehr = ab + b.items.length < b.totalCount && b.items.length ? ab + b.items.length : 0;
      if (ab) { feld.querySelectorAll(`[data-ab="${ab}"]`).forEach(x => x.remove()); l.forEach(x => { x.dataset.ab = ab; }); feld.append(...l); } else feld.replaceChildren(...(l.length ? l : text && !fest.hidden ? [] : [leer(text ? 'Nichts gefunden.' : 'Hier ist noch nichts.')]));
    };
    if (ab) mitLager('libraryV3', v, male).catch(e => notiere(e.message)); else { feld.replaceChildren(); fuelle(feld, 'libraryV3', v, male); }
  };
  return { fest, lade: () => lade(0), art: k => { art = k; lade(0); }, text: t => { text = t; lade(0); }, weiter: w => { if (mehr && w.scrollTop + w.clientHeight > w.scrollHeight - 900) { const m = mehr; mehr = 0; lade(m); } } };
}
function bibliothekSeite() {
  const s = seite('bibliothek'), kopf = el('div', 'ly-suchkopf'), oben = el('div', 'ly-startkopf'), feld = el('div'), suche = el('input', 'ly-feld'), l = bibliothekListe(feld, null); let uhr;
  Object.assign(suche, { type: 'search', placeholder: 'In Bibliothek suchen', hidden: true });
  oben.append(kontoKnopf(), el('h1', '', 'Bibliothek'), zeichen('In Bibliothek suchen', () => { suche.hidden = !suche.hidden; if (suche.hidden) { suche.value = ''; l.text(''); } else suche.focus(); }, 'magnifying-glass'));
  suche.addEventListener('input', () => { clearTimeout(uhr); uhr = setTimeout(() => l.text(suche.value.trim()), 250); });
  kopf.append(oben, suche, chips(FILTER, '', k => l.art(k))); s.f.append(kopf, l.fest, feld); s.w.addEventListener('scroll', () => l.weiter(s.w), { passive: true });
  l.lade(); s.neu = l.lade; return s;
}
function ordnerSeite(d) { const s = seite('ordner', d.name), feld = el('div'), l = bibliothekListe(feld, d.uri); s.f.append(el('h1', '', d.name), feld); s.w.addEventListener('scroll', () => l.weiter(s.w), { passive: true }); l.lade(); return s; }

// ---- Kopf mit Bild und Knöpfen für Playlist, Album und Podcast
function grosserKopf(d) {
  const k = el('div', 'ly-gross-kopf'), b = el('div', 'ly-titelbild'), h = el('h1', '', d.name || ''), u = el('p', 'ly-klein'), p = el('p', 'ly-klein');
  b.append(bildchen({ ...d, bild: d.bildGross || d.bild })); k.append(b, h, p, u);
  return { k, setze(n) { h.textContent = n.name; if (n.bild && b.dataset.b !== n.bild) { b.dataset.b = n.bild; b.replaceChildren(bildchen(n)); } p.textContent = n.text || ''; u.textContent = n.zeile || ''; } };
}
/** Knopfreihe: merken, mischen, abspielen. Der große Knopf zeigt Pause, wenn genau das hier läuft. */
function knopfreihe(uri, { merkbar = true, mischbar = true, teilbar = true, mehr } = {}) {
  const r = el('div', 'ly-knopfreihe'); let da = false;
  const m = zeichen('In Bibliothek', async () => { setzeDa(!da); try { await merke(uri, da); melde(da ? 'In deiner Bibliothek' : 'Aus deiner Bibliothek entfernt'); } catch (e) { setzeDa(!da); melde(`Ging nicht: ${e.message}`); } }, 'plus-circle');
  const setzeDa = v => { da = v; m.replaceChildren(symbol(v ? 'check-circle' : 'plus-circle')); m.classList.toggle('an', v); m.setAttribute('aria-pressed', v); };
  const x = zeichen('Zufallswiedergabe', () => spieler.tue('mischen', !spieler.mischen), 'shuffle', 'ly-misch'), p = taste(symbol('play'), () => { if (spieler.kontext === kontextVon(uri)) spieler.tue(spieler.spielt ? 'pause' : 'spiele'); else spieler.spiele(kontextVon(uri)); }, 'ly-start', 'Abspielen');
  p.dataset.kontext = kontextVon(uri); if (merkbar) r.append(m); if (teilbar) r.append(zeichen('Teilen', () => Handy.teile(linkVon(uri)), 'share-network')); if (mehr) r.append(zeichen('Mehr', mehr, 'dots-three-vertical')); r.append(el('span', 'ly-luft')); if (mischbar) r.append(x); r.append(p); oberflaeche.stand();
  return { r, setzeDa };
}
const kontextVon = uri => (/:collection(:tracks)?$/.test(uri) ? `spotify:user:${konto.kennung}:collection` : uri);

// ---- Playlist mit Suche und Sortierung
const ORDNUNG = { eigen: ['Eigene Reihenfolge'], titel: ['Titel', (a, b) => a.name.localeCompare(b.name, 'de')], wer: ['Künstler', (a, b) => a.zusatz.localeCompare(b.zusatz, 'de')], album: ['Album', (a, b) => (a.album?.name || '').localeCompare(b.album?.name || '', 'de')], neu: ['Zuletzt hinzugefügt', (a, b) => (b.seit || '').localeCompare(a.seit || '')] };
const passtZu = (d, text) => { const heu = `${d.name} ${d.zusatz} ${d.album?.name || ''}`.toLocaleLowerCase('de'); return text.toLocaleLowerCase('de').split(/\s+/).every(w => heu.includes(w)); };
function playlistSeite(d, mag) {
  if (mag) d = { ...d, art: 'mag', name: 'Lieblingssongs', bild: '' };
  const s = seite('playlist', d.name), kopf = grosserKopf(d), reihe = knopfreihe(d.uri, { merkbar: !mag, mehr: () => menueFuer(d) }), suche = el('div', 'ly-listensuche'), feld = el('input', 'ly-feld'), stand = el('p', 'ly-klein'), liste = el('div'), ende = el('div', 'ly-ende');
  Object.assign(feld, { type: 'search', placeholder: mag ? 'In Lieblingssongs suchen' : 'In Playlist suchen', enterKeyHint: 'search' });
  suche.append(feld, zeichen('Sortieren', () => blatt.zeige('Sortieren nach', ...Object.entries(ORDNUNG).map(([k, [n]]) => { const p = punkt(k === ordnung ? 'check-circle' : 'sort-ascending', n, () => { blatt.schliesse(); ordnung = k; neuZeichnen(); }); p.classList.toggle('an', k === ordnung); return p; })), 'sort-ascending'));
  s.f.append(kopf.k, reihe.r, suche, stand, liste, ende);
  const SEITE = mag ? 50 : 100, teile = []; let gesamt = null, bearbeitbar = false, ordnung = 'eigen', gezeigt = 0, laedt = false, sicht = [];
  const alle = () => teile.flat(), kontext = () => kontextVon(d.uri), text = () => feld.value.trim(), braucheAlle = () => !!text() || ordnung !== 'eigen', fertig = () => gesamt !== null && teile.length * SEITE >= gesamt;
  const mehrZeilen = () => { const bisher = sicht.slice(gezeigt, gezeigt + 60); gezeigt += bisher.length; liste.append(...bisher.map(x => zeile(x, { kontext: kontext(), menue: bearbeitbar ? { playlist: d.uri, beimEntfernen: () => { teile.forEach((t, i) => { teile[i] = t.filter(y => y.uid !== x.uid); }); neuZeichnen(); } } : {} }))); };
  function neuZeichnen() {
    const t = text(); sicht = alle(); if (t) sicht = sicht.filter(x => passtZu(x, t)); if (ORDNUNG[ordnung][1]) sicht = [...sicht].sort(ORDNUNG[ordnung][1]);
    const vorher = gezeigt; gezeigt = 0; liste.replaceChildren(); do mehrZeilen(); while (gezeigt < Math.min(vorher, sicht.length));
    stand.textContent = braucheAlle() && !fertig() && gesamt !== null ? `Durchsuche ${zahl(alle().length)} von ${zahl(gesamt)} Songs …` : '';
    if (!sicht.length && fertig()) liste.replaceChildren(leer(t ? 'Kein Song passt dazu.' : 'Hier ist noch nichts.'));
    if (braucheAlle()) weiter();
  }
  const nimm = (nr, a) => {
    const p = mag ? null : a.playlistV2, c = mag ? a.me?.library?.tracks : p?.content; if (!c?.items) throw new Error('Diese Playlist gibt es nicht mehr.');
    const l = c.items.map(x => { const y = ding(x); return y && { ...y, seit: x.addedAt?.isoString }; }).filter(Boolean); l.forEach(x => { if (!infos.has(x.uri)) infos.set(x.uri, x); });
    gesamt = c.totalCount; const anhang = nr === teile.length && nr > 0 && !braucheAlle(); teile[nr] = l;
    if (!nr && p) { const k = ding(p); bearbeitbar = !!p.currentUserCapabilities?.canEditItems; kopf.setze({ ...k, zeile: [p.ownerV2?.data?.name, `${zahl(gesamt)} Songs`, p.followers > 1 && `${zahl(p.followers)}-mal gespeichert`].filter(Boolean).join(' · ') }); s.kopf.titel(k.name); reihe.setzeDa(!!p.following); }
    if (!nr && mag) kopf.setze({ ...d, zeile: `${zahl(gesamt)} Songs` });
    if (anhang) sicht = alle(); else neuZeichnen();
  };
  const v = nr => (mag ? { offset: nr * SEITE, limit: SEITE } : { uri: d.uri, offset: nr * SEITE, limit: SEITE, enableWatchFeedEntrypoint: false, includeEpisodeContentRatingsV2: false }), name = mag ? 'fetchLibraryTracks' : 'fetchPlaylist';
  async function weiter() { if (laedt || fertig() || !teile.length) return; laedt = true; const nr = teile.length; try { await mitLager(name, v(nr), a => nimm(nr, a)); } catch (e) { stand.textContent = e.message; notiere(e.message); laedt = false; return; } laedt = false; if (braucheAlle()) weiter(); else mehrZeilen(); }
  new IntersectionObserver(([e]) => { if (!e.isIntersecting) return; if (gezeigt < sicht.length) { mehrZeilen(); if (gezeigt > sicht.length - 40) weiter(); } else weiter(); }, { root: s.w, rootMargin: '900px' }).observe(ende);
  let uhr; feld.addEventListener('input', () => { clearTimeout(uhr); uhr = setTimeout(neuZeichnen, 120); }); feld.addEventListener('focus', () => { s.w.scrollTo({ top: suche.offsetTop - 70 }); });
  if (mag && !zugang.an) liste.append(leer('Dafür musst du angemeldet sein.', taste('Bei Spotify anmelden', () => Handy.anmelden(), 'ly-haupt'))); else fuelle(liste, name, v(0), a => nimm(0, a));
  return s;
}

function offlineSeite() {
  const d = offline.d, s = seite('playlist', d.name), kopf = grosserKopf(d), liste = el('div'); s.f.append(kopf.k, knopfreihe(d.uri, { merkbar: false, teilbar: false }).r,
    punkt('arrow-square-out', 'In Spotify öffnen', () => Handy.inSpotify(d.uri), 'Dort steht immer die ganze Liste'), liste);
  const male = offline.beiNeu = () => offline.lies().then(l => { kopf.setze({ ...d, zeile: l.length ? `${zahl(l.length)} Songs, die zuletzt darin waren` : d.zusatz }); liste.replaceChildren(...(l.length ? l.map(x => zeile(x, { kontext: d.uri })) : [leer('Spotify zeigt anderen Apps diese Songs erst, wenn die Liste läuft. Spiel sie einmal mit Internet ab, dann stehen sie hier.')])); });
  male(); return s;
}

// ---- Album, Künstler, Podcast
function albumSeite(d) {
  const s = seite('album', d.name || ''), kopf = grosserKopf(d), reihe = knopfreihe(d.uri, { mehr: () => menueFuer(d) }), liste = el('div'), unten = el('div'); s.f.append(kopf.k, reihe.r, liste, unten);
  fuelle(liste, 'getAlbum', { uri: d.uri, locale: '', offset: 0, limit: 300 }, a => {
    const u = a.albumUnion, n = ding(u); if (!n) throw new Error('Dieses Album gibt es nicht mehr.');
    d = n;
    kopf.setze({ ...n, text: n.kuenstler.map(k => k.name).join(', '), zeile: [ARTNAMEN[u.type] || 'Album', u.date?.isoString?.slice(0, 4), `${u.tracksV2.totalCount} Songs`].join(' · ') }); s.kopf.titel(n.name); reihe.setzeDa(!!u.saved);
    const l = u.tracksV2.items.map(x => ding(x)).filter(Boolean).map(x => ({ ...x, bild: n.bild, bildGross: n.bildGross, album: { uri: n.uri, name: n.name } })); l.forEach(x => infos.set(x.uri, x));
    liste.replaceChildren(...l.map((x, i) => zeile(x, { kontext: d.uri, ohneBild: true, nummer: i + 1 })));
    const m = (u.moreAlbumsByArtist?.items?.[0]?.discography?.popularReleasesAlbums?.items || []).map(x => ding(x)).filter(x => x && x.uri !== n.uri);
    unten.replaceChildren(...n.kuenstler.slice(0, 5).map(k => zeile({ ...k, art: 'artist', rund: true, zusatz: 'Künstler', bild: beste(u.artists.items.find(y => y.uri === k.uri)?.visuals?.avatarImage?.sources, 160) }, { rechts: el('span') })), ...(m.length ? [regal(`Mehr von ${n.kuenstler[0]?.name}`, m)] : []), el('p', 'ly-klein', [u.date?.isoString && new Date(u.date.isoString).toLocaleDateString('de', { day: 'numeric', month: 'long', year: 'numeric' }), u.label].filter(Boolean).join(' · ')));
  });
  return s;
}
function kuenstlerSeite(d) {
  const s = seite('kuenstler', d.name || ''), bild = el('div', 'ly-kopfbild'), name = el('h1', '', d.name || ''), hoerer = el('p', 'ly-klein'), reihe = knopfreihe(d.uri), feld = el('div'); bild.append(name); s.f.append(bild, hoerer, reihe.r, feld);
  fuelle(feld, 'queryArtistOverview', { uri: d.uri, locale: '', preReleaseV2: false }, a => {
    const u = a.artistUnion, n = ding(u); if (!n) throw new Error('Diesen Künstler gibt es nicht mehr.');
    const oben = beste(u.headerImage?.data?.sources, 900) || n.bildGross; if (oben) bild.style.backgroundImage = `url("${oben}")`;
    name.textContent = n.name; s.kopf.titel(n.name); hoerer.textContent = `${zahl(u.stats?.monthlyListeners)} Hörer im Monat`; reihe.setzeDa(!!u.saved);
    const di = u.discography, top = (di?.topTracks?.items || []).map(x => ding(x)).filter(Boolean), l = x => (x?.items || []).map(y => ding(y)).filter(Boolean), songs = el('div');
    const male = n2 => songs.replaceChildren(...top.slice(0, n2).map((x, i) => zeile(x, { kontext: d.uri, nummer: i + 1, zusatz: x.abrufe ? zahl(x.abrufe) : x.zusatz })), ...(n2 < top.length ? [taste('Mehr anzeigen', () => male(10), 'ly-leise')] : [])); male(5);
    const teile = [el('h2', '', 'Beliebt'), songs];
    if (l(di?.popularReleasesAlbums).length) teile.push(regal('Diskografie', l(di.popularReleasesAlbums), () => lege(diskografieSeite(n))));
    for (const [t, x] of [['Alben', di?.albums], ['Singles und EPs', di?.singles], [`Mit ${n.name}`, u.relatedContent?.featuringV2], ['Fans mögen auch', u.relatedContent?.relatedArtists], ['Vertreten auf', u.relatedContent?.appearsOn]]) if (l(x).length) teile.push(regal(t, l(x)));
    if (u.profile?.biography?.text) { const b = el('p', 'ly-bio', ohneMarken(u.profile.biography.text)); b.addEventListener('click', () => b.classList.toggle('ganz')); teile.push(el('h2', '', 'Info'), b); }
    feld.replaceChildren(...teile);
  });
  return s;
}
function diskografieSeite(n) {
  const s = seite('diskografie', n.name), feld = el('div'); s.f.append(el('h1', '', 'Diskografie'), feld);
  fuelle(feld, 'queryArtistDiscographyAll', { uri: n.uri, offset: 0, limit: 100, order: 'DATE_DESC' }, a => feld.replaceChildren(...(a.artistUnion?.discography?.all?.items || []).map(x => ding(x)).filter(Boolean).map(x => zeile(x, { rechts: el('span') }))));
  return s;
}
function podcastSeite(d) {
  const s = seite('podcast', d.name || ''), kopf = grosserKopf(d), reihe = knopfreihe(d.uri, { mischbar: false }), feld = el('div'); s.f.append(kopf.k, reihe.r, feld);
  mitLager('queryShowMetadataV2', { uri: d.uri }, a => { const n = ding(a.podcastUnionV2); if (n) { kopf.setze({ ...n, zeile: n.zusatz }); s.kopf.titel(n.name); reihe.setzeDa(!!a.podcastUnionV2.saved); } }).catch(e => notiere(e.message));
  fuelle(feld, 'queryPodcastEpisodes', { uri: d.uri, offset: 0, limit: 50, includeEpisodeContentRatingsV2: false }, a => feld.replaceChildren(...(a.podcastUnionV2?.episodesV2?.items || []).map(x => [ding(x), x.entity?.data]).filter(([x]) => x).map(([x, r]) => zeile(x, { kontext: d.uri, zusatz: [r.releaseDate?.isoString && new Date(r.releaseDate.isoString).toLocaleDateString('de', { day: 'numeric', month: 'short', year: 'numeric' }), `${Math.round(x.dauer / 60000)} Min.`].filter(Boolean).join(' · ') }))));
  return s;
}

// ---- Konto: Schublade links, zuletzt gehört, Statistik, Abo, Einstellungen
const konto = {
  daten: JSON.parse(localStorage.gkKonto || 'null'), knoepfe: new Set(),
  get kennung() { return this.daten?.kennung || ''; },
  bild(b) { this.knoepfe.add(b); b.replaceChildren(this.daten?.bild ? Object.assign(el('img'), { src: this.daten.bild, alt: '' }) : this.daten?.name ? el('b', '', this.daten.name[0].toUpperCase()) : symbol('user')); },
  async lade() {
    if (!zugang.an) { if (this.daten) { this.daten = null; delete localStorage.gkKonto; } return; }
    const p = (await frage('profileAttributes', {})).me?.profile; if (!p) return;
    this.daten = { name: p.name || p.username, kennung: p.username, bild: beste(p.avatar?.sources, 100) }; localStorage.gkKonto = JSON.stringify(this.daten); this.knoepfe.forEach(b => this.bild(b));
  },
  baue() { this.w = el('div', 'ly-schubgrund'); this.w.hidden = true; this.s = el('nav', 'ly-schub'); this.s.setAttribute('aria-label', 'Konto'); this.w.append(this.s); this.w.addEventListener('click', e => { if (e.target === this.w) this.schliesse(); }); document.body.append(this.w); },
  zeige() {
    const zu = f => () => { this.schliesse(); f(); }, k = el('div', 'ly-schubkopf'), b = el('span', 'ly-konto'), t = el('span', 'ly-text'); this.bild(b); this.knoepfe.delete(b);
    t.append(el('b', '', this.daten?.name || 'Nicht angemeldet'), el('small', '', this.daten ? 'Spotify-Konto' : '')); k.append(b, t);
    this.s.replaceChildren(k, ...(zugang.an ? [punkt('clock', 'Zuletzt gehört', zu(() => lege(zuletztSeite()))), punkt('chart-bar', 'Hörstatistik', zu(() => lege(statistikSeite()))), punkt('crown-simple', 'Dein Abo', zu(() => lege(aboSeite())))] : [punkt('user', 'Bei Spotify anmelden', zu(() => Handy.anmelden()))]),
      punkt('users-three', 'Jam beitreten', zu(jam)), punkt('gear-six', 'Einstellungen', zu(() => lege(einstellungsSeite()))), punkt('arrow-square-out', 'Spotify-App öffnen', zu(() => Handy.inSpotify(''))));
    this.offen = true; this.w.hidden = false; requestAnimationFrame(() => this.w.classList.add('da'));
  },
  schliesse() { this.offen = false; this.w.classList.remove('da'); setTimeout(() => { if (!this.offen) this.w.hidden = true; }, 260); },
};
function zuletztSeite() {
  const s = seite('zuletzt', 'Zuletzt gehört'), feld = el('div'); s.f.append(el('h1', '', 'Zuletzt gehört'), feld);
  const male = l => { let tag = ''; const teile = []; for (const x of l) { const t = x.wann ? new Date(x.wann) : null, name = !t ? '' : t.toDateString() === new Date().toDateString() ? 'Heute' : t.toDateString() === new Date(Date.now() - 864e5).toDateString() ? 'Gestern' : t.toLocaleDateString('de', { weekday: 'long', day: 'numeric', month: 'long' }); if (name !== tag) { tag = name; teile.push(el('h2', '', name)); } teile.push(zeile(x, spielbar(x) ? {} : { rechts: el('span') })); } feld.replaceChildren(...(teile.length ? teile : [leer('Hier ist noch nichts.')])); };
  // Spotifys neue Liste nennt auch einzelne Songs. Fehlt sie, gibt es die ältere mit Playlists und Alben
  fuelle(feld, 'recents', { uris: ['spotify:list:recents:page'], offset: 0, limit: 60 }, male, async () => {
    const l = await frage('recents', { uris: ['spotify:list:recents:page'], offset: 0, limit: 60 }).then(a => (a.lists?.[0]?.items?.items || []).map(x => { const d = ding(x); return d && { ...d, wann: x.addedAt?.isoString || (x.addedAt?.seconds ? x.addedAt.seconds * 1000 : null) }; }).filter(Boolean), e => { notiere(`recents: ${e.message}`); return []; });
    if (l.length) return l;
    const a = await dienst(`recently-played/v3/user/${encodeURIComponent(konto.kennung)}/recently-played?format=json&offset=0&limit=50&filter=default%2Ccollection-new-episodes`), k = a?.playContexts || [], d = await holeInfos(k.map(x => x.uri));
    return d.map((x, i) => x && { ...x, wann: +k[i].lastPlayedTime }).filter(Boolean);
  });
  return s;
}
function statistikSeite() {
  const s = seite('statistik', 'Hörstatistik'), feld = el('div'), zahlen = el('div', 'ly-zahlen'), m = JSON.parse(Handy.gehoert()), seit = tage => { const ab = new Date(Date.now() - (tage - 1) * 864e5).toLocaleDateString('sv'); return Math.round(Object.entries(m).reduce((a, [t, ms]) => a + (t >= ab ? ms : 0), 0) / 60000); };
  for (const [n, t] of [['Heute', 1], ['7 Tage', 7], ['30 Tage', 30]]) { const k = el('div'); k.append(el('b', '', zahl(seit(t))), el('small', '', `Min. · ${n}`)); zahlen.append(k); }
  const lade = zeitraum => { feld.replaceChildren(); fuelle(feld, 'userTopContent', { includeTopArtists: true, topArtistsInput: { offset: 0, limit: 20, sortBy: 'AFFINITY', timeRange: zeitraum }, includeTopTracks: true, topTracksInput: { offset: 0, limit: 30, sortBy: 'AFFINITY', timeRange: zeitraum } }, a => {
    const p = a.me?.profile, k = (p?.topArtists?.items || []).map(x => ding(x)).filter(Boolean), t = (p?.topTracks?.items || []).map(x => ding(x)).filter(Boolean);
    feld.replaceChildren(...(k.length ? [regal('Deine Top-Künstler', k)] : []), ...(t.length ? [el('h2', '', 'Deine Top-Songs'), ...t.map((x, i) => zeile(x, { nummer: i + 1 }))] : []), ...(!k.length && !t.length ? [leer('Für diesen Zeitraum hat Spotify noch keine Statistik.')] : []));
  }); };
  s.f.append(el('h1', '', 'Hörstatistik'), zahlen, el('p', 'ly-klein', 'Minuten zählt Lyrisma auf diesem Handy, seit es installiert ist.'),
    punkt('users-three', 'Mit Freunden vergleichen', () => Handy.inSpotify('https://open.spotify.com/listeningstats'), 'Öffnet die Hörstatistik in der Spotify-App. Nur dort zeigt Spotify die Daten deiner Freunde.'), chips([['SHORT_TERM', '4 Wochen'], ['MID_TERM', '6 Monate'], ['LONG_TERM', '1 Jahr']], 'SHORT_TERM', lade), feld); lade('SHORT_TERM'); return s;
}
function aboSeite() {
  const s = seite('abo', 'Dein Abo'), feld = el('div'); s.f.append(el('h1', '', 'Dein Abo'), feld);
  fuelle(feld, 'accountAttributes', {}, a => {
    const x = a.me?.account || {}, n = x.attributes || {}, plan = String(x.product || '').toLowerCase(), k = el('div', 'ly-abo'), rolle = { PRIMARY: 'Du verwaltest es', MASTER: 'Du verwaltest es', SUB: 'Mitglied', MEMBER: 'Mitglied' }[String(n.multiUserPlanMemberType || '').toUpperCase()];
    k.append(symbol('crown-simple'), el('h2', '', plan ? `Spotify ${plan[0].toUpperCase()}${plan.slice(1)}` : 'Spotify')); for (const t of [n.multiUserPlanCurrentSize > 1 && `Gemeinsames Abo mit ${n.multiUserPlanCurrentSize} Mitgliedern`, rolle, x.country && `Land: ${x.country}`]) if (t) k.append(el('p', 'ly-klein', t));
    feld.replaceChildren(k, punkt('arrow-square-out', 'Abo verwalten', () => Handy.imBrowser('https://www.spotify.com/account/subscription/'), 'Preis, Zahlung und Wechsel im Browser'));
  });
  return s;
}
function einstellungsSeite() {
  const s = seite('einstellung', 'Einstellungen'), an = Handy.zugriff();
  s.f.append(el('h1', '', 'Einstellungen'),
    punkt('text-aa', 'Lyrics-Aussehen', () => { buehne.oeffne(); einstellungen.schalte(true); }, 'Stil, Größe, Schrift, Farben, Leuchtrand und Quellen'),
    punkt('speaker-high', 'Tonqualität und Downloads', () => Handy.inSpotify(''), 'Lossless, Hoch oder Niedrig stellst du in der Spotify-App ein. Sie spielt auch den Ton.'),
    punkt(an ? 'check-circle' : 'plus-circle', 'Zugriff auf die Wiedergabe', () => Handy.zugriffOeffnen(), an ? 'Ist eingeschaltet' : 'Fehlt noch, ohne ihn geht die Steuerung nicht'),
    punkt('trash', 'Zwischenspeicher leeren', async () => { await lager.leere(); melde('Geleert'); }), punkt('link-simple', 'Protokoll kopieren', () => Handy.kopiere(`Lyrisma ${VERSION}, ${navigator.userAgent.match(/Android [\d.]+/)?.[0]}, Zugriff ${an}, angemeldet ${zugang.an}, Connect ${verbund.an}\n${Handy.kann()}\n${protokoll.join('\n')}`), 'Hilft bei der Fehlersuche, enthält keine Zugangsdaten'),
    zugang.an && punkt('sign-out', 'Abmelden', async () => { await lager.leere(); delete localStorage.gkKonto; delete localStorage.gkHier; Handy.abmelden(); }) || '', el('p', 'ly-klein', `Lyrisma ${VERSION}`));
  return s;
}
