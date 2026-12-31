// Leiste unten, große Wiedergabe und alles, was sich mit dem laufenden Song ändert
const leiste = {
  baue() {
    const w = this.w = el('footer', 'ly-unten'), m = this.mini = el('div', 'ly-mini'), t = el('div', 'ly-minitext');
    this.bild = el('span', 'ly-bild'); this.titel = el('b'); this.wer = el('small'); t.append(this.titel, this.wer); this.strich = el('i', 'ly-strich');
    this.plus = zeichen('Hinzufügen', plus, 'plus-circle'); this.play = zeichen('Abspielen', () => S.Player.togglePlay(), 'play');
    m.append(this.bild, t, zeichen('Geräte', geraeteWahl, 'devices'), this.plus, this.play, this.strich); m.setAttribute('role', 'button'); m.setAttribute('aria-label', 'Wiedergabe groß zeigen');
    m.addEventListener('click', e => { if (!e.target.closest('button')) gross.oeffne(); });
    const rand = el('div', 'ly-wisch'); rand.append(m); wische(rand, [this.titel, this.wer]);
    const n = el('nav', 'ly-tabs'); this.tabs = Object.fromEntries([['start', 'Start', 'house'], ['suche', 'Suche', 'magnifying-glass'], ['bibliothek', 'Bibliothek', 'books']].map(([k, name, sym]) => { const b = taste([symbol(sym), el('span', '', name)], () => zeigeTab(k)); n.append(b); return [k, b]; }));
    n.append(taste([symbol('users-three'), el('span', '', 'Jam')], jam)); w.append(rand, n); document.body.append(hinweisfeld);
  },
  /** Am Bildschirmrand soll Wischen auf der Leiste den Song wechseln und nicht die Zurück-Geste des Handys auslösen. */
  randfrei() {
    const r = this.mini.getBoundingClientRect(), da = r.height && this.mini.contains(document.elementFromPoint(r.left + 70, r.top + r.height / 2)), neu = da ? [r.top - 6, r.bottom + 3] : [0, 0];
    if (String(neu) !== this.frei) { this.frei = String(neu); Handy.randfrei(...neu); }
  },
  wende() { for (const [k, b] of Object.entries(this.tabs)) if (k === tab) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); },
};
const gross = {
  offen: false, artist: '',
  baue() {
    const w = this.w = el('div', 'ly-gross'); w.hidden = true; w.setAttribute('role', 'dialog'); w.setAttribute('aria-label', 'Wiedergabe'); w.setAttribute('aria-modal', 'true'); w.tabIndex = -1;
    const kopf = el('header', 'ly-grosskopf'), titelzeile = el('div', 'ly-titelzeile'), text = el('div', 'ly-text'), lauf = el('div', 'ly-laufzeile'), knoepfe = el('div', 'ly-knoepfe'), unten = el('div', 'ly-knoepfe klein');
    this.herkunft = el('b'); kopf.append(zeichen('Schließen', () => this.schliesse(), 'caret-down'), this.herkunft, zeichen('Mehr', () => { const i = spieler.item; if (i) menueFuer(infos.get(i.uri) || { uri: i.uri, art: 'track', name: i.name, zusatz: i.artists.map(a => a.name).join(', '), bild: i.images[0].url }); }, 'dots-three-vertical'));
    this.bild = el('div', 'ly-cover'); this.titel = el('h1'); this.wer = taste('', () => { const a = spieler.item?.artists?.[0]; if (a?.uri) oeffne(a); }, 'ly-wer');
    this.plus = zeichen('Hinzufügen', plus, 'plus-circle', 'ly-plus'); text.append(this.titel, this.wer); titelzeile.append(text, this.plus);
    this.lauf = el('input', 'gk-lauf'); Object.assign(this.lauf, { type: 'range', min: 0, max: 1000, value: 0 }); this.lauf.setAttribute('aria-label', 'Stelle im Lied'); this.links = el('span', '', '0:00'); this.rechts = el('span', '', '0:00');
    this.lauf.addEventListener('input', () => { this.zieht = true; this.links.textContent = zeit(this.lauf.value / 1000 * spieler.dauer); this.lauf.style.setProperty('--w', this.lauf.value / 1000); }); this.lauf.addEventListener('change', () => { S.Player.seek(this.lauf.value / 1000 * spieler.dauer); this.zieht = false; });
    const zeiten = el('div', 'ly-zeiten'); zeiten.append(this.links, this.rechts); lauf.append(this.lauf, zeiten);
    this.play = taste(symbol('play'), () => S.Player.togglePlay(), 'ly-start', 'Abspielen'); this.misch = zeichen('Zufallswiedergabe', () => spieler.tue('mischen', !spieler.mischen), 'shuffle', 'ly-misch'); this.wieder = zeichen('Wiederholen', () => spieler.tue('wiederholen', (spieler.wiederholen + 1) % 3), 'repeat');
    knoepfe.append(this.misch, zeichen('Zurück', () => spieler.tue('zurueck'), 'skip-back'), this.play, zeichen('Weiter', () => spieler.tue('weiter'), 'skip-forward'), this.wieder);
    unten.append(this.geraet = taste([symbol('devices'), el('span')], geraeteWahl, 'ly-geraet', 'Geräte und Jam'), zeichen('Jam', jam, 'users-three'), zeichen('Lyrics', () => buehne.oeffne(), 'microphone-stage'), zeichen('Teilen', () => spieler.item && Handy.teile(linkVon(spieler.item.uri)), 'share-network'), zeichen('Warteschlange', schlange, 'queue'));
    this.lyrics = taste([el('h2', '', 'Lyrics'), this.zeilen = el('div', 'ly-verse')], () => buehne.oeffne(), 'ly-karteLyrics', 'Lyrics groß zeigen'); this.info = el('div', 'ly-infos');
    const r = this.rolle = el('div', 'ly-grossrolle'), eins = el('div', 'ly-schirm'); eins.append(this.bild, titelzeile, lauf, knoepfe, unten); r.append(kopf, eins, this.lyrics, this.info); w.append(r); document.body.append(w);
    r.addEventListener('scroll', () => { const f = r.scrollTop > eins.offsetHeight * .6; if (f !== this.fest) { this.fest = f; kopf.classList.toggle('fest', f); this.kopfzeile(); } }, { passive: true });
    ziehZu(w, () => this.schliesse(), () => r.scrollTop);
    wische(this.bild, [this.bild]);
  },
  oeffne() { if (this.offen || !spieler.item) return; this.offen = true; this.w.hidden = false; this.w.style.transform = ''; this.rolle.scrollTop = 0; document.getElementById('main').inert = true; requestAnimationFrame(() => this.w.classList.add('da')); this.w.focus({ preventScroll: true }); this.fuelle(); buehne.ladeText(); },
  kopfzeile() { this.herkunft.textContent = this.fest ? spieler.item?.name || '' : spieler.kontextName || spieler.item?.album?.name || ''; },
  schliesse() { if (!this.offen) return; this.offen = false; this.w.style.transform = ''; this.w.classList.remove('da'); document.getElementById('main').inert = false; setTimeout(() => { if (!this.offen) this.w.hidden = true; }, 340); },
  async fuelle() { // Karten unter der Wiedergabe: Künstler und Mitwirkende
    const i = spieler.item, a = i?.artists?.[0]; if (!this.offen || !a?.uri || this.artist === i.uri) return; this.artist = i.uri; this.info.replaceChildren();
    try {
      await mitLager('queryNpvArtist', { artistUri: a.uri, trackUri: i.uri, contributorsLimit: 10, contributorsOffset: 0, enableRelatedVideos: false, enableRelatedAudioTracks: false }, d => {
        const u = d.artistUnion; if (spieler.item?.uri !== i.uri || !u) return;
        const k = taste([el('h2', '', 'Über den Künstler')], () => oeffne({ uri: a.uri, name: a.name }), 'ly-info kuenstler'), bild = beste(u.visuals?.gallery?.items?.[0]?.sources, 600) || beste(u.visuals?.avatarImage?.sources, 600); if (bild) k.style.backgroundImage = `linear-gradient(rgb(0 0 0 / .28), rgb(0 0 0 / .1) 40%, rgb(0 0 0 / .82)), url("${bild}")`;
        const t = el('div', 'ly-text'); t.append(el('b', '', u.profile?.name || a.name), el('small', '', `${zahl(u.stats?.monthlyListeners)} Hörer im Monat`), el('p', '', ohneMarken(u.profile?.biography?.text).slice(0, 220))); k.append(t);
        const wer = new Map(); for (const x of d.trackUnion?.creditsTrait?.contributors?.items || []) wer.set(x.name, [...(wer.get(x.name) || []), x.role].filter(Boolean));
        const m = [...wer], c = el('div', 'ly-info'); c.append(el('h2', '', 'Mitwirkende'), ...m.slice(0, 6).map(([name, rollen]) => { const z = el('div', 'ly-text'); z.append(el('b', '', name), el('small', '', rollen.join(', '))); return z; }));
        this.info.replaceChildren(k, ...(m.length ? [c] : []));
      });
    } catch (e) { notiere(`Künstlerkarte: ${e.message}`); this.artist = ''; }
  },
  verse(t) { // die Karte zeigt die aktuelle Zeile und die nächsten drei
    const l = buehne.lyr, z = l?.zeilen?.filter(x => x.text) || []; this.lyrics.hidden = !z.length; if (!z.length) return;
    let i = 0; if (l.art !== 'ohne') while (i < z.length - 1 && z[i + 1].t0 <= t + 200) i++;
    const schluessel = `${aktuell?.uri}${i}`; if (this.vers === schluessel) return; this.vers = schluessel; this.zeilen.replaceChildren(...z.slice(i, i + 4).map((x, k) => el('p', k || l.art === 'ohne' ? '' : 'an', x.text)));
  },
};

/** Trägt den Stand des Spielers in alle sichtbaren Teile. */
const schreibe = (e, t) => { if (e.textContent !== t) e.textContent = t; }; // gleicher Text löst sonst trotzdem ein neues Layout aus
const oberflaeche = {
  lied() { // neuer Song
    const i = spieler.item, l = lied(); buehne.textUri = null; buehne.lied(l); document.documentElement.classList.toggle('ly-mitlied', !!i);
    document.querySelectorAll('[data-uri]').forEach(z => z.classList.toggle('laeuft', !!i && z.dataset.uri === i.uri)); this.cover(true); gross.vers = ''; if (gross.offen) { gross.fuelle(); buehne.ladeText(); if (!i) gross.schliesse(); }
  },
  cover(neu) { const l = lied(), b = l?.bild; if (l && !neu) { aktuell.bild = b; buehne.cover(aktuell, () => aktuell?.uri === l.uri); } for (const w of [leiste.bild, gross.bild]) { const leer = () => w.replaceChildren(symbol('music-notes')); if (!b) { leer(); continue; } const i = Object.assign(el('img'), { src: b, alt: '' }); i.addEventListener('error', leer); w.replaceChildren(i); } },
  stand() {
    const i = spieler.item; for (const w of [leiste, gross]) { laufschrift(w.titel, i?.name || ''); laufschrift(w.wer, i?.artists.map(a => a.name).join(', ') || ''); }
    const s = spieler, sym = s.laedt ? 'laedt' : s.spielt ? 'pause' : 'play', name = s.spielt ? 'Pause' : 'Abspielen';
    if (buehne.play && buehne.spielt !== laeuft()) buehne.zustand();
    for (const b of [leiste.play, gross.play]) this.knopf(b, sym, name);
    document.querySelectorAll('.ly-knopfreihe .ly-start').forEach(b => { const hier = s.kontext && b.dataset.kontext === s.kontext; this.knopf(b, s.laedt === b.dataset.kontext ? 'laedt' : hier && s.spielt ? 'pause' : 'play', hier && s.spielt ? 'Pause' : 'Abspielen'); });
    document.querySelectorAll('.ly-misch').forEach(b => { b.classList.toggle('an', !!s.mischen); b.setAttribute('aria-pressed', !!s.mischen); });
    gross.wieder.classList.toggle('an', s.wiederholen > 0); this.knopf(gross.wieder, s.wiederholen === 2 ? 'repeat-once' : 'repeat', ['Wiederholen', 'Playlist wird wiederholt', 'Song wird wiederholt'][s.wiederholen]);
    for (const b of [leiste.plus, gross.plus]) { this.knopf(b, s.gemerkt ? 'check-circle' : 'plus-circle', s.gemerkt ? 'In einer Playlist, Auswahl öffnen' : 'Zur Playlist hinzufügen'); b.classList.toggle('an', s.gemerkt); }
    gross.kopfzeile(); const g = verbund.geraete[s.fern]; gross.geraet.lastChild.textContent = g?.name || ''; gross.geraet.classList.toggle('an', !!g);
  },
  knopf(b, sym, name) { if (b.dataset.sym !== sym) { b.dataset.sym = sym; b.replaceChildren(sym === 'laedt' ? el('i', 'ly-kreis') : symbol(sym)); } b.setAttribute('aria-label', name); },
  takt() { // läuft viermal pro Sekunde
    if (!document.hidden) leiste.randfrei();
    if (document.hidden || !spieler.item) return; const ms = spieler.stelle(), p = ms / (spieler.dauer || 1); leiste.strich.style.setProperty('--w', p);
    if (gross.offen) { if (!gross.zieht) { gross.lauf.value = p * 1000; gross.lauf.style.setProperty('--w', p); schreibe(gross.links, zeit(ms)); } schreibe(gross.rechts, zeit(spieler.dauer)); gross.verse(ms + versatz()); }
  },
};
