// Einstellungen als Glas-Fenster rechts in der Anzeige
const einstellungen = {
  offen: false,
  baue() {
    const p = this.p = el('div', 'gk-ein'); p.inert = true; p.setAttribute('role', 'group'); p.setAttribute('aria-label', 'Einstellungen');
    const kopf = el('div', 'gk-einkopf'); kopf.append(el('h2', '', 'Einstellungen'), buehne.knopf('Einstellungen schließen', 'x', () => this.schalte(false), 'mini'));
    const rolle = this.rolle = el('div', 'gk-einrolle');
    p.append(kopf, rolle);
    this.fuelle();
    buehne.w.append(p);
    glas(p, { saum: 26, staerke: 40, unschaerfe: 14 });
  },
  schalte(an = !this.offen) { this.offen = an; this.p.classList.toggle('offen', an); this.p.inert = !an; buehne.w.classList.toggle('mitein', an); if (an) this.fuelle(); buehne.wecke(); if (!an && this.p.contains(document.activeElement)) buehne.einKnopf.focus(); },
  fuelle() {
    const oben = this.rolle.scrollTop;
    this.rolle.replaceChildren(...[
      this.gruppe('Lyrics',
        this.wahl('Stil', 'stil', { wort: 'Wort für Wort', ...(!ANDROID && { plakat: 'Plakat' }), liste: 'Liste' }),
        this.wahl('Ansicht', 'ansicht', { voll: 'Volles Bild', seite: 'Neben dem Cover' }),
        this.regler('Größe', 'groesse', 40, 220, 5, v => `${v} %`),
        E.stil !== 'plakat' && this.regler('Dicke', 'dicke', 400, 900, 50, v => v),
        this.liste('Schrift', 'schrift', { inter: 'Inter (wie im Video)', spotify: 'Spotify', serife: 'Serifen', mono: 'Schreibmaschine' }),
        this.wahl('Farbe', 'farbe', { album: 'Album', weiss: 'Weiß', eigene: 'Eigene' }),
        E.farbe === 'eigene' && this.farbe('Lyrics-Farbe', 'eigeneFarbe'),
        E.stil !== 'plakat' && this.wahl('Position', 'position', { oben: 'Oben', mitte: 'Mitte', unten: 'Unten' }),
        E.stil === 'wort' && this.wahl('Einflug', 'flug', { gerade: 'Gerade', bogen: 'Im Bogen', raum: 'Aus der Tiefe' }),
        E.stil === 'wort' && E.flug !== 'gerade' && this.regler('Flugweite', 'flugWeite', 25, 200, 5, v => `${v} %`),
        E.stil === 'wort' && this.schalter('Wörter hervorheben', 'hervorheben'),
        aktuell && this.versatz()),
      this.gruppe('Bild',
        this.schalter('Canvas-Videos', 'canvas', 'Kurze Videos, wenn der Song eines hat'),
        this.wahl('Bewegung', 'bewegung', { aus: 'Aus', sanft: 'Sanft', lebendig: 'Lebendig' }),
        this.regler('Bild hinter den Lyrics', 'hinterLyrics', 0, 100, 5, v => `${v} %`),
        this.wahl('Hintergrund', 'grund', { schwarz: 'Schwarz', farbig: 'Farbig' }),
        this.schalter('Cover in Gesangspausen', 'pausenCover'),
        this.schalter('Uhr', 'uhr'),
        !ANDROID && this.schalter('Beim Öffnen Vollbild', 'vollbild')),
      this.gruppe('Leuchtrand',
        this.schalter('Leuchtrand', 'rand'),
        E.rand && this.wahl('Animation', 'randArt', { takt: 'Im Takt', ruhig: 'Ruhig', fest: 'Fest' }),
        E.rand && this.regler('Stärke', 'randDicke', 0, 100, 5, v => `${v} %`),
        E.rand && this.regler('Leuchten', 'randGlut', 0, 100, 5, v => `${v} %`),
        E.rand && this.wahl('Farben', 'randFarben', { album: 'Album', eigene: 'Eigene' }),
        E.rand && E.randFarben === 'eigene' && this.farbe('Erste Farbe', 'rand1'),
        E.rand && E.randFarben === 'eigene' && this.farbe('Zweite Farbe', 'rand2')),
      this.gruppe(ANDROID ? 'Oberfläche' : 'Spotify',
        !ANDROID && this.schalter('Ganzes Spotify im Glas-Look', 'thema'),
        E.thema && this.regler('Unschärfe', 'unschaerfe', 0, 60, 2, v => `${v} px`),
        E.thema && this.regler('Dunkelheit der Flächen', 'deckkraft', 0, 90, 2, v => `${v} %`)),
      this.gruppe('Lyrics-Quellen',
        this.quellenzeile = el('p', 'gk-hinweis'),
        this.schalter('Spotify', 'spotify'), this.schalter('LRCLIB', 'lrclib', 'Oft mit Zeit für jedes Wort'), this.schalter('lrc.red', 'lrcred', 'Oft mit Zeit für jedes Wort'),
        this.schalter('Genius', 'genius', 'Springt ein, wenn sonst nichts passt'),
        E.genius && this.schluessel()),
      this.gruppe('', this.zurueck())].filter(Boolean));
    this.quelle(); this.rolle.scrollTop = oben;
  },
  quelle() { if (this.quellenzeile) this.quellenzeile.textContent = aktuell ? `Gerade: ${buehne.quelleText || '–'}` : 'Titel, Interpret, Album und Länge gehen beim Suchen an diese Dienste.'; },
  gruppe(name, ...teile) { const g = el('section', 'gk-gruppe'); if (name) g.append(el('h3', '', name)); const k = el('div', 'gk-kasten'); k.append(...teile.filter(Boolean)); g.append(k); return g; },
  zeile(name, feld, hinweis) { const z = el('label', 'gk-z'), t = el('span', 'gk-name', name); if (hinweis) t.append(el('small', '', hinweis)); z.append(t, feld); return z; },
  schalter(name, k, hinweis) {
    const i = el('input', 'gk-schalter'); i.type = 'checkbox'; i.checked = E[k]; i.setAttribute('role', 'switch');
    i.addEventListener('change', () => { setze(k, i.checked); if (['rand', 'thema', 'genius'].includes(k)) this.fuelle(); });
    return this.zeile(name, i, hinweis);
  },
  regler(name, k, min, max, schritt, text, wert = E[k], tun = v => setze(k, v)) {
    const i = el('input', 'gk-lauf'), a = el('output', '', String(text(wert)));
    Object.assign(i, { type: 'range', min, max, step: schritt, value: wert });
    const mal = () => i.style.setProperty('--w', (i.value - min) / (max - min));
    i.addEventListener('input', () => { a.textContent = text(+i.value); mal(); tun(+i.value); }); mal();
    const z = this.zeile(name, i); z.classList.add('hoch'); z.firstChild.append(a);
    return z;
  },
  wahl(name, k, werte) {
    const r = el('div', 'gk-wahl'); r.setAttribute('role', 'radiogroup'); r.setAttribute('aria-label', name); r.style.setProperty('--n', Object.keys(werte).length);
    Object.entries(werte).forEach(([w, t]) => {
      const l = el('label'), i = el('input'); i.type = 'radio'; i.name = `gk-${k}`; i.checked = E[k] === w;
      i.addEventListener('change', () => { setze(k, w); if (['stil', 'farbe', 'randFarben', 'flug'].includes(k)) this.fuelle(); });
      l.append(i, el('span', '', t)); r.append(l);
    });
    const z = el('div', 'gk-z hoch'); z.append(el('span', 'gk-name', name), r); return z;
  },
  liste(name, k, werte) { const s = el('select'); for (const [w, t] of Object.entries(werte)) s.append(new Option(t, w, false, E[k] === w)); s.addEventListener('change', () => setze(k, s.value)); return this.zeile(name, s); },
  farbe(name, k) { const i = el('input', 'gk-farbe'); i.type = 'color'; i.value = E[k]; i.addEventListener('input', () => setze(k, i.value)); return this.zeile(name, i); },
  versatz() {
    const uri = aktuell.uri;
    return this.regler('Zeitversatz (nur dieser Song)', '', -3000, 3000, 50, v => `${v > 0 ? '+' : ''}${(v / 1000).toFixed(2).replace('.', ',')} s`, E.versatz[uri] || 0,
      v => { const alle = { ...E.versatz }; if (v) alle[uri] = v; else delete alle[uri]; setze('versatz', alle); });
  },
  schluessel() {
    const i = el('input', 'gk-text-feld'); Object.assign(i, { type: 'password', value: E.geniusSchluessel, placeholder: 'Client Access Token', autocomplete: 'off', spellcheck: false });
    const stand = el('p', 'gk-hinweis'); stand.setAttribute('role', 'status');
    i.addEventListener('change', async () => {
      const k = i.value.trim(); setze('geniusSchluessel', k);
      if (!k) return;
      // Einen falschen Schlüssel meldet Genius dem Browser nur als Ladefehler, deshalb gleich hier ausprobieren
      stand.textContent = 'Prüfe Schlüssel …';
      const gut = await hole(`https://api.genius.com/search?${new URLSearchParams({ q: 'test', access_token: k })}`).then(() => true, () => false);
      stand.textContent = gut ? 'Schlüssel funktioniert.' : 'Genius nimmt diesen Schlüssel nicht an.';
    });
    const z = this.zeile('Genius-Schlüssel', i, 'Kostenlos: genius.com/api-clients, dann „Generate Access Token“'); z.classList.add('hoch');
    const a = el('a', 'gk-verweis', 'Schlüssel holen'); a.href = 'https://genius.com/api-clients'; a.target = '_blank'; a.rel = 'noopener noreferrer';
    z.append(stand, a); return z;
  },
  zurueck() {
    const b = el('button', 'gk-zurueck', 'Alles auf Standard zurücksetzen'); b.type = 'button';
    b.addEventListener('click', () => { const { geniusSchluessel } = E; for (const k in STANDARD) E[k] = STANDARD[k]; setze('geniusSchluessel', geniusSchluessel); beobachter.forEach(f => ['stil', 'thema', 'canvas'].forEach(k => f(k))); this.fuelle(); });
    return b;
  },
};
