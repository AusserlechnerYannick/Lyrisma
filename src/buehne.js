// Die Anzeige: Cover/Video, Lyrics, Uhr, Knöpfe
const versatz = () => E.versatz[aktuell?.uri] || 0, wenigBewegung = matchMedia('(prefers-reduced-motion: reduce)');
let aktuell = null;
const STILE = { wort: WortStil, ...(!ANDROID && { plakat: PlakatStil }), liste: ListenStil }; // Reihenfolge des Knopfs „Lyrics-Stil wechseln“

const buehne = {
  offen: false, spielt: false, lyr: null, quelleText: '',
  baue() {
    const w = this.w = el('div', 'gk'); w.hidden = true; w.setAttribute('role', 'dialog'); w.setAttribute('aria-label', 'Lyrisma'); w.setAttribute('aria-modal', 'true'); w.tabIndex = -1;
    this.bild = el('canvas', 'gk-bild'); this.randFl = el('canvas', 'gk-rand');
    this.rahmen = el('div', 'gk-rahmen');
    this.uhr = el('div', 'gk-uhr'); this.uhr.append(this.datum = el('div', 'gk-datum'), this.stunde = el('div', 'gk-stunde'));
    this.text = el('div', 'gk-text');
    this.zettel = el('div', 'gk-zettel');
    this.fuss = this.baueFuss();
    w.append(this.bild, this.rahmen, this.text, this.uhr, this.zettel, this.fuss, this.randFl);
    document.body.append(w);
    this.stile = {};
    w.addEventListener('pointermove', e => { if (Math.abs(e.movementX) + Math.abs(e.movementY) > 1) this.wecke(); });
    w.addEventListener('pointerdown', () => this.wecke());
    w.addEventListener('focusin', () => this.wecke());
    // Spotifys React-Aria merkt sich an body jedes Element mit laufendem Übergang, entfernte Buchstaben gäbe es nie wieder frei
    w.addEventListener('transitionrun', e => e.stopPropagation());
    // Nach einem Mausklick soll die Leertaste pausieren und nicht den letzten Knopf wiederholen (detail = 0 bei Tastatur)
    w.addEventListener('click', e => { if (e.detail && e.target.closest('button, input:not(.gk-text-feld, [type=color])')) w.focus(); });
    addEventListener('keydown', e => this.taste(e), true);
    document.addEventListener('visibilitychange', () => { if (this.gb) this.gb.frisch = true; });
    document.addEventListener('fullscreenchange', () => { if (this.offen && this.voll && !document.fullscreenElement) this.schliesse(); this.voll = !!document.fullscreenElement; });
  },
  knopf(name, sym, tun, klasse = '') {
    const b = el('button', `gk-k ${klasse}`); b.type = 'button'; b.setAttribute('aria-label', name); b.title = name;
    if (sym) b.append(symbol(sym)); else b.append(name);
    b.addEventListener('click', tun);
    return b;
  },
  baueFuss() {
    const f = el('div', 'gk-fuss');
    this.titel = el('div', 'gk-titel'); this.wer = el('div', 'gk-wer');
    this.lauf = el('input', 'gk-lauf'); Object.assign(this.lauf, { type: 'range', min: 0, max: 1000, value: 0 }); this.lauf.setAttribute('aria-label', 'Stelle im Lied');
    this.lauf.addEventListener('input', () => { this.zieht = true; });
    this.lauf.addEventListener('change', () => { S.Player.seek(this.lauf.value / 1000 * laenge()); this.zieht = false; });
    this.links = el('span', 'gk-zeit', '0:00'); this.rechts = el('span', 'gk-zeit', '0:00');
    const lauf = el('div', 'gk-laufzeile'); lauf.append(this.links, this.lauf, this.rechts);
    const eins = el('div', 'gk-knoepfe'), zwei = el('div', 'gk-knoepfe klein');
    eins.append(this.knopf('10 Sekunden zurück', 'clock-counter-clockwise', () => this.springe(-10e3)), this.knopf('Voriges Lied', 'rewind', () => S.Player.back()),
      this.play = this.knopf('Abspielen', 'play', () => S.Player.togglePlay(), 'gross'),
      this.knopf('Nächstes Lied', 'fast-forward', () => S.Player.next()), this.knopf('10 Sekunden vor', 'clock-clockwise', () => this.springe(10e3)));
    zwei.append(this.lyKnopf = this.knopf('Lyrics ein/aus', 'microphone-stage', () => setze('lyricsAn', !E.lyricsAn)),
      this.knopf('Lyrics-Stil wechseln', 'text-aa', () => { const n = Object.keys(STILE); setze('stil', n[(n.indexOf(E.stil) + 1) % n.length]); }),
      this.knopf('Lyrics neben dem Cover', 'neben', () => setze('ansicht', E.ansicht === 'seite' ? 'voll' : 'seite')),
      this.einKnopf = this.knopf('Einstellungen', null, () => einstellungen.schalte(), 'pille'));
    if (!ANDROID) zwei.append(this.knopf('Vollbild', 'corners-out', () => this.vollbild(!document.fullscreenElement)));
    zwei.append(this.knopf('Schließen', 'x', () => this.schliesse()));
    f.append(this.titel, this.wer, lauf, eins, zwei);
    f.querySelectorAll('.gk-k').forEach(b => glas(b, { saum: 12, staerke: 16, unschaerfe: 1.5 }));
    return f;
  },
  springe(ms) { S.Player.seek(klemme(stelle() + ms, 0, (laenge() || 1e9) - 500)); },
  taste(e) {
    if (!this.offen) { if (e.altKey && e.code === 'KeyG') { e.preventDefault(); this.oeffne(); } return; }
    const feld = e.target.matches?.('input:not([type=range]):not([type=checkbox]), select, textarea');
    if (e.key === 'Escape') { if (einstellungen.offen) einstellungen.schalte(false); else this.schliesse(); }
    else if (feld) { e.stopPropagation(); return; }
    else if (e.key === ' ' && !e.target.matches?.('button, input')) S.Player.togglePlay();
    else if (/^Arrow(Left|Right)$/.test(e.key) && (e.target === this.lauf || !e.target.matches?.('input'))) this.springe(e.key === 'ArrowLeft' ? -5e3 : 5e3);
    else if (e.key === 'f') this.vollbild(!document.fullscreenElement);
    else if (e.altKey && e.code === 'KeyG') this.schliesse();
    else { e.stopPropagation(); return; } // Spotifys eigene Tasten sollen hinter der Anzeige nichts auslösen
    e.preventDefault(); e.stopPropagation();
  },
  // Verlässt Esc das Vollbild, schließt sich auch die Anzeige. Knopf und F verlassen nur das Vollbild.
  vollbild(an) { if (!an) this.voll = false; return (an ? document.documentElement.requestFullscreen() : document.exitFullscreen()).catch(() => {}); },
  wecke() {
    this.w.classList.remove('ruhe');
    clearTimeout(this.ruheUhr);
    this.ruheUhr = setTimeout(() => { if (!einstellungen.offen && this.spielt && !this.fuss.matches(':has(:focus-visible)')) this.w.classList.add('ruhe'); }, 2800);
  },
  // Verdecktes ganz ausblenden (stil.css), sonst rechnet der Browser es bei jedem Bild mit
  dahinter(aus) { document.documentElement.classList.toggle('gk-zu', aus); const m = document.querySelector('#main'); if (m) m.inert = aus; },
  verloren() { return this.gb.gl.g.isContextLost() || this.gr.g.isContextLost(); },
  // Zeichenflächen anlegen. Nach einem Grafik-Neustart (Ruhezustand, Treiber-Update) neue nehmen, die alten bleiben schwarz
  grafik() {
    if (this.gr && !this.verloren()) return;
    if (this.gr) for (const n of ['bild', 'randFl']) { const neu = this[n].cloneNode(); this[n].replaceWith(neu); this[n] = neu; }
    this.gb = new Bildflaeche(this.bild); this.gr = new Gl(this.randFl, RAND, { alpha: true, premultipliedAlpha: true }); this.randBild = '';
  },
  oeffne() {
    if (this.offen) return;
    try { this.grafik(); } catch (e) { S.showNotification(`Lyrisma: Grafik nicht verfügbar (${e.message})`, true); return; }
    this.offen = true; this.w.hidden = false; this.voll = false;
    this.vorherFokus = document.activeElement; this.w.focus();
    setTimeout(() => this.dahinter(this.offen), 600); // erst nach dem Einblenden, kostet kurz Rechenzeit
    requestAnimationFrame(() => this.w.classList.add('offen'));
    this.gb.hell = 0; this.gb.karte = 1;
    if (E.vollbild) this.vollbild(true);
    this.wende(); this.zustand(); this.wecke();
    this.ladeText();
    if (this.motiv) this.motivZeigen();
    this.vorher = performance.now(); clearTimeout(this.pausenUhr); this.schleife();
  },
  schliesse() {
    if (!this.offen) return;
    this.offen = false; einstellungen.schalte(false);
    this.dahinter(false); this.vorherFokus?.focus?.({ preventScroll: true });
    this.w.classList.remove('offen', 'ruhe');
    if (document.fullscreenElement) this.vollbild(false);
    this.gb.video?.pause();
    setTimeout(() => { if (this.offen) return; this.w.hidden = true; for (const g of [this.gb.gl, this.gr]) g.groesse(1, 1); }, 420); // gibt den Grafikspeicher frei
  },
  // Ein Video ohne Seite liefe sonst unsichtbar in Endlosschleife weiter
  weg() {
    const v = this.motiv?.video;
    if (!v) return;
    this.motiv = { bild: this.motiv.bild };
    if (this.gb?.video === v) this.gb.video = null;
    v.pause(); v.removeAttribute('src'); v.load();
  },
  // Neues Lied: alles laden, Veraltetes verwerfen
  async lied(l) {
    aktuell = l; this.abbruch?.abort();
    const ab = this.abbruch = new AbortController(), gilt = () => !ab.signal.aborted;
    this.weg();
    this.lyr = null; this.textUri = null; this.quelleText = ''; this.setzeLyrics();
    this.titel.textContent = l?.titel || 'Nichts läuft'; this.wer.textContent = l?.kuenstler.join(', ') || '';
    this.zettel.textContent = l ? [l.titel, l.kuenstler.join(', ')].filter(Boolean).join(' · ') : '';
    if (einstellungen.offen) einstellungen.fuelle(); // Zeitversatz gehört zum Lied
    if (!l) return;
    if (this.offen) this.ladeText();
    await this.cover(l, gilt);
    if (gilt() && this.offen) this.ladeVideo(l, ab.signal);
  },
  async cover(l, gilt) {
    const c = await ladeCover(l.bild).catch(e => { console.debug('[Lyrisma] Cover', e.message); return ohneCover(l); });
    if (!gilt()) return;
    this.farben = c.farben; this.motiv = { bild: c.klein, gross: c.gross }; this.wende(); thema.cover(c.klein, c.farben.hell);
    if (this.offen) this.motivZeigen();
  },
  // Lyrics und Beat erst holen, wenn die Anzeige offen ist: vorher geht kein Titel an fremde Dienste
  ladeText(versuch = 0) {
    const l = aktuell;
    if (!l || (this.textUri === l.uri && !versuch)) return;
    this.textUri = l.uri; this.lyr = null; this.quelleText = 'Suche Lyrics …'; this.setzeLyrics();
    if (!versuch) takt.lade(l);
    lyricsFuer(l).then(r => {
      if (aktuell !== l) return;
      this.lyr = r; this.quelleText = !r ? 'Keine Lyrics gefunden' : r.art === 'instrumental' ? `Instrumental (${r.quelle})` : `Lyrics von ${r.quelle}`; this.setzeLyrics();
      const n = lied(S.Player.data?.nextItems?.[0]); if (n) lyricsFuer(n).catch(() => {}); // nächstes Lied schon vorbereiten
    }).catch(e => {
      if (aktuell !== l) return;
      this.quelleText = e.message; einstellungen.quelle?.();
      if (versuch < 3) setTimeout(() => { if (this.offen && aktuell === l && !this.lyr) this.ladeText(versuch + 1); }, 6000 * (versuch + 1));
    });
  },
  // Das große Cover erst laden, wenn man es sieht
  schaerfe({ bild, gross } = this.motiv) {
    this.motiv.gross = null;
    gross?.().then(g => { if (g && this.motiv.bild === bild) { this.motiv.bild = g; if (this.offen && !this.gb.video) this.gb.zeige(g, true); } });
  },
  motivZeigen() { this.schaerfe(); this.gb.zeige(this.motiv.video || this.motiv.bild); if (this.motiv.video) this.motiv.video.play().catch(() => {}); else if (aktuell) this.ladeVideo(aktuell, this.abbruch.signal); },
  ladeVideo(l, signal) {
    if (!E.canvas || this.motiv?.video || this.laedt === l.uri) return;
    this.laedt = l.uri;
    ladeCanvas(l, signal).then(v => { if (!v || signal.aborted) return; this.motiv = { ...this.motiv, video: v }; if (this.offen) this.gb.zeige(v); })
      .catch(e => { if (!signal.aborted) console.debug('[Lyrisma] Canvas', e.message); }).finally(() => { if (this.laedt === l.uri) this.laedt = null; });
  },
  setzeLyrics() {
    const mit = this.lyr && this.lyr.zeilen.length, art = this.lyr?.art === 'ohne' ? 'liste' : E.stil;
    this.stil = this.stile[art] ??= new STILE[art](this.text);
    this.stil.setze(mit ? this.lyr : null);
    this.lyKnopf.classList.toggle('leer', !mit); this.lyKnopf.title = this.quelleText || 'Lyrics ein/aus';
    einstellungen.quelle?.();
  },
  zustand() { // spielt oder Pause
    this.spielt = laeuft();
    this.play.replaceChildren(symbol(this.spielt ? 'pause' : 'play')); this.play.setAttribute('aria-label', this.spielt ? 'Pause' : 'Abspielen'); this.play.title = this.play.getAttribute('aria-label');
    if (!this.spielt) this.w.classList.remove('ruhe'); else this.wecke();
    if (this.offen && this.gb.video) { if (this.spielt) this.gb.video.play().catch(() => {}); else this.gb.video.pause(); }
  },
  wende(name) { // Einstellungen auf die Anzeige übertragen
    const f = this.farben || { akzent: [0.93, 0.9, 0.87], rand1: [0.62, 0.66, 0.74], rand2: [0.96, 0.93, 0.9] };
    this.rand1 = E.randFarben === 'album' ? f.rand1 : ausHex(E.rand1); this.rand2 = E.randFarben === 'album' ? f.rand2 : ausHex(E.rand2);
    const text = { album: hex(f.akzent), weiss: '#ffffff', eigene: E.eigeneFarbe }[E.farbe], w = document.documentElement.style;
    w.setProperty('--gk-akzent', hex(f.akzent)); w.setProperty('--gk-farbe1', hex(f.rand1)); w.setProperty('--gk-farbe2', hex(f.rand2));
    const s = this.w.style;
    s.setProperty('--text', text); s.setProperty('--gr', E.groesse / 100); s.setProperty('--dicke', E.dicke);
    s.setProperty('--schrift', { inter: '"Lyrisma Inter"', spotify: 'var(--encore-title-font-stack, SpotifyMixUITitle)', serife: 'ui-serif, "Iowan Old Style", Georgia, "Noto Serif", serif', mono: 'ui-monospace, "JetBrains Mono", Consolas, monospace' }[E.schrift]);
    this.w.dataset.position = E.position; this.w.dataset.farbe = E.farbe;
    this.lyKnopf.classList.toggle('an', E.lyricsAn);
    this.uhr.hidden = !E.uhr;
    if (['stil', 'groesse', 'dicke', 'schrift', 'hervorheben', 'position', 'ansicht'].includes(name)) this.setzeLyrics();
    if (['flug', 'flugWeite'].includes(name)) this.stil.neu(); // die Zeile fliegt zum Ansehen gleich noch einmal ein
    if (['spotify', 'lrclib', 'lrcred', 'genius', 'geniusSchluessel'].includes(name)) { lyricsLager.clear(); this.textUri = null; if (this.offen) this.ladeText(); }
    if (name === 'canvas' && aktuell) { if (E.canvas) this.ladeVideo(aktuell, this.abbruch.signal); else if (this.motiv?.video) { this.weg(); if (this.offen) this.gb.zeige(this.motiv.bild); } }
    if (['thema', 'unschaerfe', 'deckkraft'].includes(name)) thema.wende();
  },
  // Wo das Cover als Karte liegt. Einheit ist die Fensterhöhe, 0/0 die Mitte; hoehe bekommt das Seitenverhältnis des Bildes
  platz(seite, br, ho) {
    const frei = einstellungen.offen && br > 700 ? br - Math.min(402, br * 0.4) : br, b = frei / ho, ruhe = this.w.classList.contains('ruhe');
    const flach = ho < 500; // Handy quer: die Knöpfe brauchen einen größeren Teil der Höhe
    if (!seite) return { frei, ort: [0, flach ? -0.2 : -0.135], hoehe: v => Math.min(flach ? 0.37 : v < 0.8 ? 0.47 : 0.4, br / ho * 0.86 / v) };
    if (br / ho < 0.8) { const h = v => Math.min(0.36, b * 0.78 / v); return { frei, ort: [0, h(this.gb.a.v) / 2 - 0.43], hoehe: h }; }
    return { frei, ort: [b * 0.735 - br / ho / 2, ruhe ? -0.045 : flach ? -0.23 : -0.14], hoehe: v => Math.min((v < 0.8 ? 0.68 : 0.6) - (ruhe ? 0 : flach ? 0.24 : 0.1), b * 0.4 / v) };
  },
  schleife() {
    if (!this.offen) return;
    // In der Pause treibt nur der Leuchtrand langsam weiter, dafür reichen 30 Bilder pro Sekunde
    const weiter = () => requestAnimationFrame(() => this.schleife());
    if (!this.spielt && this.gb.ruht) this.pausenUhr = setTimeout(weiter, 28); else weiter();
    const jetzt = performance.now(), dt = (jetzt - this.vorher) / 1000, unscharf = this.gb.weich > 1.5;
    if (dt < (unscharf ? 0.0155 : 0.0095)) return; // höchstens rund 100 Bilder pro Sekunde, hinter Lyrics 60. Die Wörter bewegt der Browser selbst
    this.vorher = jetzt;
    if (this.verloren()) { try { this.grafik(); if (this.motiv) this.motivZeigen(); } catch { this.vorher = jetzt + 500; } return; }
    const ms = stelle(), t = ms + versatz(), dauer = laenge() || 1;
    const b = takt.bei(ms, this.spielt), ruhig = wenigBewegung.matches;
    // Regie: Pause = Karte, Gesang = Lyrics, lange Pause im Gesang = Cover
    const mitText = E.lyricsAn && !!this.lyr?.zeilen.length;
    const seite = E.ansicht === 'seite' && mitText, br = innerWidth, ho = innerHeight; // neben dem Cover bleibt der Text auch in Pausen stehen
    const lyrics = seite || (mitText && this.spielt && !(E.pausenCover && this.stil.still(t)));
    const platz = this.platz(seite, br, ho), kh = platz.hoehe(this.gb.a.v), kb = kh * this.gb.a.v;
    if (this.kh !== kh || this.kb !== kb) { this.kh = kh; this.kb = kb; this.rahmen.style.setProperty('--kh', kh); this.rahmen.style.setProperty('--kb', kb); }
    this.w.classList.toggle('seite', seite);
    if (seite) { // Text, Titel und Knöpfe folgen dem gleitenden Cover
      const lage = [br / 2 + this.gb.ox * ho, (0.5 + this.gb.oy + (this.gb.a.k || kh) / 2) * ho, platz.frei].map(x => `${x.toFixed(1)}px`), s = this.w.style;
      if (this.lage !== lage.join()) { this.lage = lage.join(); s.setProperty('--kx', lage[0]); s.setProperty('--ku', lage[1]); s.setProperty('--frei', lage[2]); }
    }
    this.w.classList.toggle('karte', !this.spielt); this.w.classList.toggle('lyrics', lyrics);
    if (mitText) this.stil.takt(t, dauer);
    // Das Plakat braucht ein farbiges Bild über die ganze Breite, helle Cover werden dafür abgedunkelt
    const voll = lyrics && !seite, plakat = voll && this.stil instanceof PlakatStil;
    const hell = !voll ? 1 : plakat ? Math.min(1, klemme(0.53 / (this.farben?.hell || 0.5), 0.4, 1) * E.hinterLyrics / 30) : E.hinterLyrics / 100;
    const dpr = Math.min(devicePixelRatio, 1.25) * (unscharf ? 0.5 : 1), karte = seite || !this.spielt, farbig = E.grund === 'farbig', steht = karte || ruhig || E.bewegung === 'aus'; // unscharf reicht die halbe Auflösung
    if (this.gb.gl.groesse(Math.round(br * dpr), Math.round(ho * dpr))) this.gb.frisch = true;
    this.gb.male(Math.min(dt, 0.1), { ...platz, karte: karte ? 1 : 0, hinter: seite ? E.hinterLyrics / 100 : 0, hell, weich: plakat ? 1.6 : voll ? 3.4 : 0, fuell: plakat ? 1 : 0, boden: plakat && this.w.classList.contains('ruhe') ? 0.35 : 0.93, farbig: farbig ? (this.spielt ? 1 : 0.7) : 0 },
      { zeit: jetzt / 1000 % 3600, puls: b.puls, energie: b.energie, beweg: ruhig ? 0 : { aus: 0, sanft: 1, lebendig: 2 }[E.bewegung], f1: this.rand1, f2: this.rand2 },
      steht ? (seite || farbig ? 0.06 : Infinity) : unscharf ? 0.031 : 0); // die Karte steht still, höchstens der Grund dahinter treibt
    this.randFl.hidden = !E.rand;
    if (E.rand) {
      const k = 0.5 * Math.min(devicePixelRatio, 1.5), fest = E.randArt === 'fest', puls = E.randArt === 'takt' && !ruhig ? b.puls : 0;
      this.gr.groesse(Math.round(br * k), Math.round(ho * k));
      this.randZeit = (this.randZeit || 0) + (fest || ruhig ? 0 : dt * (this.spielt ? 1 + b.energie * 0.8 : 0.4));
      const werte = { mass: [this.gr.c.width, this.gr.c.height], zeit: this.randZeit, dicke: (2 + E.randDicke * 0.26) * k, glut: (4 + E.randGlut * 0.9) * k, puls, energie: E.randArt === 'takt' ? b.energie : 0.5, stark: this.spielt ? 1 : 0.6, radius: (ANDROID ? window.gkEcke ?? 34 : document.fullscreenElement ? 28 : 20) * k, f1: this.rand1, f2: this.rand2 };
      const neu = Object.values(werte).join();
      if (neu !== this.randBild) { this.randBild = neu; this.gr.setze(werte); this.gr.male(); }
    }
    const sek = Math.floor(ms / 1000);
    if (sek !== this.sek) {
      this.sek = sek;
      this.links.textContent = zeit(ms); this.rechts.textContent = zeit(dauer);
      const d = new Date();
      this.stunde.textContent = d.toLocaleTimeString('de', { hour: 'numeric', minute: '2-digit' }); this.datum.textContent = d.toLocaleDateString('de', { weekday: 'long', day: 'numeric', month: 'long' });
    }
    const weit = this.zieht ? +this.lauf.value : Math.round(ms / dauer * 1000);
    if (weit !== this.weit) { this.weit = weit; this.lauf.value = weit; this.lauf.style.setProperty('--w', weit / 1000); }
  },
};
