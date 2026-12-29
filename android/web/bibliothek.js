// Bibliothek: Im Handy-Webplayer ist der Tab nur Werbung für die Spotify-App, hier zeigt er Playlists, Alben, Künstler und Podcasts
const ARTEN = [['', 'Alles'], ['Playlists', 'Playlists'], ['Albums', 'Alben'], ['Artists', 'Künstler'], ['Podcasts & Shows', 'Podcasts']];
function eintrag(e) { // Antwort von Spotify in { uri, name, zusatz, bild, rund, ordner }
  const d = e?.item?.data, bild = q => q?.sources?.find(s => (s.width || 300) >= 160)?.url || q?.sources?.[0]?.url;
  if (!d?.uri) return null;
  const namen = l => (l?.items || []).map(a => a.profile?.name).filter(Boolean).join(', ');
  switch (d.__typename) {
    case 'Playlist': return { uri: d.uri, name: d.name, zusatz: ['Playlist', d.ownerV2?.data?.name].filter(Boolean).join(' · '), bild: bild(d.images?.items?.[0]) };
    case 'PseudoPlaylist': return { uri: d.uri, name: d.uri.endsWith(':collection') || /collection:tracks$/.test(d.uri) ? 'Lieblingssongs' : d.name, zusatz: d.count ? `${d.count} Titel` : 'Playlist', bild: bild(d.image) };
    case 'Album': return { uri: d.uri, name: d.name, zusatz: ['Album', namen(d.artists)].filter(Boolean).join(' · '), bild: bild(d.coverArt) };
    case 'Artist': return { uri: d.uri, name: d.profile?.name, zusatz: 'Künstler', bild: bild(d.visuals?.avatarImage), rund: true };
    case 'Podcast': case 'Audiobook': return { uri: d.uri, name: d.name, zusatz: [d.__typename === 'Podcast' ? 'Podcast' : 'Hörbuch', d.publisher?.name].filter(Boolean).join(' · '), bild: bild(d.coverArt) };
    case 'Folder': return { uri: d.uri, name: d.name, zusatz: `Ordner${d.playlistCount ? ` · ${d.playlistCount} Playlists` : ''}`, ordner: true };
    default: return null;
  }
}
function pfadVon(uri) { // spotify:playlist:x wird /playlist/x
  if (/:collection(:tracks)?$/.test(uri)) return '/collection/tracks';
  if (/your-episodes/.test(uri)) return '/collection/your-episodes';
  const m = uri.match(/^spotify:(playlist|album|artist|show|episode|track):(\w+)$/);
  return m ? `/${m[1]}/${m[2]}` : null;
}
const bibliothek = {
  offen: false, art: '', ordner: [], nr: 0,
  baue() {
    const w = this.w = el('section', 'gk-bib'); w.hidden = true; w.setAttribute('aria-label', 'Bibliothek'); w.tabIndex = -1;
    this.kopf = el('header', 'gk-bibkopf'); this.liste = el('div', 'gk-bibliste'); w.append(this.kopf, this.liste);
    this.liste.addEventListener('scroll', () => { if (this.mehr && this.liste.scrollTop + this.liste.clientHeight > this.liste.scrollHeight - 900) this.lade(this.mehr); }, { passive: true });
    document.body.append(w);
  },
  schalte(an = !this.offen) {
    if (an === this.offen) return;
    this.offen = an; document.documentElement.classList.toggle('gk-mitbib', an);
    if (an) { this.w.hidden = false; this.zeige(); this.w.focus({ preventScroll: true }); } else this.w.hidden = true;
  },
  zeige() {
    const o = this.ordner.at(-1), titel = el('h1', '', o ? o.name : 'Bibliothek'), oben = el('div', 'gk-bibtitel');
    if (o) oben.append(taste('', () => { this.ordner.pop(); this.zeige(); }, 'gk-bibzurueck', 'pfeil-links', 'Zurück'));
    oben.append(titel);
    const chips = el('div', 'gk-chips');
    if (!o) for (const [k, n] of ARTEN) { const c = taste(n, () => { this.art = k; this.zeige(); }); c.setAttribute('aria-pressed', this.art === k); chips.append(c); }
    this.kopf.replaceChildren(oben, chips); this.liste.replaceChildren(); this.liste.scrollTop = 0;
    this.lade(0);
  },
  zurueck() { if (this.ordner.length) { this.ordner.pop(); this.zeige(); } else this.schalte(false); },
  meldung(text, knopf) { const m = el('div', 'gk-bibmeldung', el('p', '', text)); if (knopf) m.append(knopf); this.liste.replaceChildren(m); },
  async lade(ab) {
    const nr = ++this.nr; this.mehr = 0;
    if (gast()) return this.meldung('Melde dich an, dann siehst du hier deine Playlists, Alben und Künstler.', taste('Anmelden', melde, 'gk-haupt'));
    try {
      const { data, errors } = await frageSpotify('libraryV3', { filters: this.art ? [this.art] : [], order: null, textFilter: '', features: ['LIKED_SONGS', 'YOUR_EPISODES_V2'], limit: 50, offset: ab, flatten: false, expandedFolders: [], folderUri: this.ordner.at(-1)?.uri || null, includeFoldersWhenFlattening: true });
      if (nr !== this.nr) return;
      const b = data?.me?.libraryV3;
      if (!b?.items) throw new Error(errors?.[0]?.message || 'leere Antwort');
      const neu = b.items.map(eintrag).filter(Boolean);
      if (!ab && !neu.length) return this.meldung('Hier ist noch nichts.');
      this.liste.append(...neu.map(x => this.zeile(x)));
      if (ab + b.items.length < (b.totalCount || 0) && b.items.length) this.mehr = ab + b.items.length;
    } catch (e) {
      console.warn('[Lyrisma] Bibliothek', e.message);
      if (nr === this.nr && !ab) this.meldung('Die Bibliothek lädt gerade nicht.', taste('Nochmal versuchen', () => this.zeige(), 'gk-haupt'));
    }
  },
  zeile(x) {
    const z = taste('', () => { if (x.ordner) { this.ordner.push(x); this.zeige(); return; } const p = pfadVon(x.uri); if (p) { this.schalte(false); gehe(p); } }, `gk-bibzeile${x.rund ? ' rund' : ''}`);
    let b;
    if (x.bild) { b = el('img'); b.loading = 'lazy'; b.alt = ''; b.src = x.bild; } else b = el('span', 'gk-bibersatz', symbol(x.ordner ? 'ordner' : 'vinyl-record'));
    const t = el('span', 'gk-bibtext'); t.append(el('b', '', x.name || 'Ohne Namen'), el('small', '', x.zusatz));
    z.append(b, t); return z;
  },
};
