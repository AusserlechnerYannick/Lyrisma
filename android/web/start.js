// Start der Android-App: baut die Oberfläche, verbindet sich mit Spotify und nimmt die Aufrufe von Java entgegen
const stil = el('style'); stil.id = 'gk-stil';
stil.textContent = `@font-face{font-family:"Lyrisma Inter";font-weight:400 900;src:url(data:font/woff2;base64,__SCHRIFT__) format("woff2")}\n` + __STIL__ + __HANDY__;
document.head.append(stil);

thema.start = () => { thema.grund.append(el('i')); document.body.prepend(thema.grund); thema.wende(); };
thema.wende = () => { const w = document.documentElement.style; w.setProperty('--gk-unschaerfe', `${E.unschaerfe}px`); w.setProperty('--gk-deck', E.deckkraft / 100); };
document.body.append(linsen);
const wurzel = document.getElementById('main'), ohneNetz = el('div', 'ly-netz', 'Kein Internet. Heruntergeladenes spielt trotzdem.');
leiste.baue(); wurzel.append(ohneNetz, seitenfeld, leiste.w); konto.baue(); gross.baue(); blatt.baue(); buehne.baue(); einstellungen.baue(); thema.start();
beobachter.add(name => buehne.wende(name)); buehne.wende(); buehne.lied(null);

// ---- Lyrics-Anzeige: Java blendet die Systemleisten aus und hält den Bildschirm an
const { oeffne: buehneAuf, schliesse: buehneZu } = buehne;
buehne.oeffne = function () { buehneAuf.call(this); if (this.offen) Handy.anzeige(true); };
buehne.schliesse = function () { if (this.offen) Handy.anzeige(false); buehneZu.call(this); };
buehne.dahinter = aus => { gross.w.inert = aus; wurzel.inert = aus || gross.offen; };
let zug = null; // nach unten wischen schließt, außer in der Liste und in den Einstellungen
buehne.w.addEventListener('touchstart', e => { zug = e.touches.length === 1 && !e.target.closest('.gk-liste, .gk-ein, .gk-lauf') ? [e.touches[0].clientX, e.touches[0].clientY] : null; }, { passive: true });
buehne.w.addEventListener('touchend', e => { const t = e.changedTouches[0]; if (zug && t.clientY - zug[1] > 110 && Math.abs(t.clientX - zug[0]) < 70) buehne.schliesse(); zug = null; }, { passive: true });

// ---- Einrichten: was noch fehlt, steht der Reihe nach auf einem Bildschirm
const tor = el('div', 'ly-tor');
function pruefeTor() {
  const da = Handy.spotifyDa(), an = Handy.zugriff(), schritte = [
    [zugang.an, 'user', 'Bei Spotify anmelden', 'Am besten mit E-Mail und Passwort oder Code', () => Handy.anmelden()],
    [da, 'arrow-square-out', 'Spotify-App installieren', 'Sie spielt den Ton im Hintergrund, mit deinen Downloads und deiner Tonqualität', () => Handy.imBrowser('https://play.google.com/store/apps/details?id=com.spotify.music')],
    [an, 'speaker-high', 'Zugriff erlauben', 'Schalter bei Lyrisma einschalten. Android nennt das „Benachrichtigungszugriff“, gelesen wird keine Benachrichtigung', () => Handy.zugriffOeffnen()]];
  if (schritte.every(x => x[0]) || tor.spaeter) { tor.remove(); return; }
  tor.replaceChildren(symbol('sparkle'), el('h1', '', 'Lyrisma'), ...schritte.map(([fertig, sym, t, zusatz, tut]) => { const p = punkt(fertig ? 'check-circle' : sym, t, tut, zusatz); p.disabled = fertig; p.classList.toggle('an', fertig); return p; }),
    ...(!an ? [taste('Schalter ist grau?', () => { melde('App-Info: oben rechts ⋮, dann „Eingeschränkte Einstellungen zulassen“'); Handy.appInfo(); }, 'ly-leise')] : []), taste('Später', () => { tor.spaeter = true; tor.remove(); }, 'ly-leise'));
  if (!tor.isConnected) document.body.append(tor);
}

// ---- Aufrufe von Java
Object.assign(window, {
  gkZustand: z => spieler.vomHandy(z),
  gkZugriff: () => { pruefeTor(); Handy.wecke(); },
  gkGingNicht: () => melde('Spotify läuft gerade nicht. Starte zuerst einen Song.'),
  gkRaender(oben, unten, ecke, tippt) { const w = document.documentElement; w.classList.toggle('ly-tippt', !!tippt); w.style.setProperty('--gk-himmel', `${oben}px`); w.style.setProperty('--gk-ufer', `${unten}px`); window.gkEcke = ecke; },
  gkOeffne() { tor.remove(); buehne.oeffne(); },
  gkGross() { if (!buehne.offen) gross.oeffne(); },
  gkDazu() { const i = spieler.item; if (!i) return melde('Es läuft kein Song.'); hinzufuegen(infos.get(i.uri) || { uri: i.uri, art: 'track', name: i.name, zusatz: i.artists.map(a => a.name).join(', '), bild: i.images[0].url }); },
  gkDa(da) { if (!da) { verbund.trenne(); return; } pruefeTor(); verbund.verbinde(); if (Date.now() - geladen > 10 * 60e3) frisch(); },
  gkZurueck() {
    if (einstellungen.offen) einstellungen.schalte(false); else if (buehne.offen) buehne.schliesse(); else if (blatt.offen) blatt.schliesse(); else if (konto.offen) konto.schliesse(); else if (gross.offen) gross.schliesse(); else return zurueckSeite();
    return true;
  },
});
let geladen = Date.now();
const frisch = () => { geladen = Date.now(); for (const t of ['start', 'bibliothek']) wege[t][0]?.neu?.(); };
const netz = () => { document.documentElement.classList.toggle('ly-offline', !navigator.onLine); if (navigator.onLine) { verbund.verbinde(); konto.lade().catch(e => notiere(`Konto: ${e.message}`)); } else verbund.trenne(); };
addEventListener('online', () => { netz(); frisch(); }); addEventListener('offline', netz);
setInterval(() => oberflaeche.takt(), 250);
zeigeTab('start'); oberflaeche.lied(); oberflaeche.stand(); pruefeTor(); Handy.bereit(); netz(); setTimeout(() => lager.raeume(), 8000);
notiere(`Bereit nach ${Math.round(performance.now())} ms`);
