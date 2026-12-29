// Start der Android-App: Glas-Look über Spotifys Handy-Webplayer, dazu Bibliothek und Lyrics-Anzeige
const taste = (text, tut, klasse, zeichen, name) => { const b = el('button', klasse, zeichen ? symbol(zeichen) : text); b.type = 'button'; if (name) b.setAttribute('aria-label', name); b.addEventListener('click', tut); return b; };
const finde = n => document.querySelector(`[data-testid="${n}"]`);
const gehe = pfad => { history.pushState({}, '', pfad); dispatchEvent(new PopStateEvent('popstate', { state: history.state })); };
const melde = () => { location.href = `https://accounts.spotify.com/login?continue=${encodeURIComponent('https://open.spotify.com/')}`; };
let speicher = null;
const gast = () => speicher.getState().session?.isAnonymous !== false;

const stil = el('style'); stil.id = 'gk-stil';
stil.textContent = `@font-face{font-family:"Lyrisma Inter";font-weight:400 900;src:url(data:font/woff2;base64,__SCHRIFT__) format("woff2")}\n` + __STIL__ + __HANDY__;
document.head.append(stil);
document.documentElement.classList.add('gk-handy');
while (!(speicher = findeSpeicher()) || !document.querySelector('.bottomFixed')) await warte(80);

// ---- Glas-Look: am Handy trägt ihn handy.css, hier nur Farbgrund und die Brechung an der Leiste
thema.start = () => { thema.grund.append(el('i')); document.body.prepend(thema.grund); thema.wende(); };
thema.wende = () => { const w = document.documentElement; w.classList.toggle('gk-thema', E.thema); w.style.setProperty('--gk-unschaerfe', `${E.unschaerfe}px`); w.style.setProperty('--gk-deck', E.deckkraft / 100); };
document.body.append(linsen);
buehne.baue(); einstellungen.baue(); bibliothek.baue(); thema.start();
beobachter.add(name => buehne.wende(name));

// ---- Anzeige öffnen und schließen: Java blendet die Systemleisten aus und hält den Bildschirm an
const { oeffne, schliesse } = buehne;
buehne.oeffne = function () { bibliothek.schalte(false); oeffne.call(this); if (this.offen) Handy.anzeige(true); };
buehne.schliesse = function () { if (this.offen) Handy.anzeige(false); schliesse.call(this); };
let zug = null; // nach unten wischen schließt, außer in der Liste und in den Einstellungen
buehne.w.addEventListener('touchstart', e => { zug = e.touches.length === 1 && !e.target.closest('.gk-liste, .gk-ein, .gk-lauf') ? [e.touches[0].clientX, e.touches[0].clientY] : null; }, { passive: true });
buehne.w.addEventListener('touchend', e => { const t = e.changedTouches[0]; if (zug && t.clientY - zug[1] > 110 && Math.abs(t.clientX - zug[0]) < 70) buehne.schliesse(); zug = null; }, { passive: true });

// ---- Lied und Zustand an Anzeige und Android weitergeben
const melden = () => {
  const l = lied(), b = [...(S.Player.data.item?.images || [])].at(-1)?.url;
  Handy.zustand(l ? JSON.stringify({ titel: l.titel, wer: l.kuenstler.join(', '), album: l.album, bild: bildUrl(b), dauer: Math.round(laenge()), ms: Math.round(stelle()), spielt: laeuft() }) : '');
};
S.Player.addEventListener('songchange', () => { const l = lied(); if (l?.uri !== aktuell?.uri) { buehne.lied(l); document.documentElement.classList.toggle('gk-mitlied', !!l); } melden(); });
S.Player.addEventListener('onplaypause', () => { if (buehne.spielt !== laeuft()) buehne.zustand(); });
buehne.wende(); buehne.lied(null); S.verbinde(speicher);

// ---- Untere Leiste: Bibliothek statt Werbung, Lyrics statt "App holen"
const lyTab = taste('', () => buehne.oeffne(), 'gk-tab'); lyTab.append(symbol('sparkle'), el('span', '', 'Lyrics'));
const grossKnopf = taste('', () => buehne.oeffne(), 'gk-grossknopf'); grossKnopf.append(symbol('sparkle'), 'Lyrics');
// Auf der Suchseite ist das weiße Feld nur ein Knopf ohne Kennung
const weissesFeld = () => [...document.querySelectorAll('#main :is(a, button, div)')].find(e => e.offsetHeight > 36 && e.offsetHeight < 64 && e.offsetWidth > innerWidth * 0.7 && getComputedStyle(e).backgroundColor === 'rgb(255, 255, 255)');
function richteEin() { // Spotify baut seine Teile bei Bedarf neu, dann kommen unsere wieder dazu
  const tabs = finde('bottom-tab-navigation')?.firstElementChild;
  if (tabs && lyTab.parentNode !== tabs) tabs.append(lyTab);
  const feld = document.querySelector('#main [data-testid="search-input"], #main a[href="/search/recent"], #main form input[type="search"]') || (location.pathname.endsWith('/search') && weissesFeld());
  if (feld) (feld.closest('form') || feld).classList.add('gk-suche');
  const fuss = finde('npv-footer');
  if (fuss && grossKnopf.parentNode !== fuss) fuss.append(grossKnopf);
}
new MutationObserver(richteEin).observe(document.getElementById('main'), { childList: true, subtree: true }); richteEin();
document.addEventListener('click', e => {
  const tab = e.target.closest?.('[data-testid="bottom-tab-navigation"] a');
  if (!tab) return;
  if ([...tab.parentNode.children].indexOf(tab) === 2) { e.preventDefault(); e.stopPropagation(); bibliothek.schalte(true); } else bibliothek.schalte(false);
}, true);

// Spotify lässt beim Seitenwechsel die alte Scrollstelle stehen
const { pushState } = history;
history.pushState = function (...a) { const alt = location.pathname; pushState.apply(this, a); if (location.pathname !== alt) requestAnimationFrame(() => scrollTo(0, 0)); };

// ---- Beim ersten Mal anmelden
const tor = el('div', 'gk-tor');
tor.append(symbol('sparkle'), el('h1', '', 'Lyrisma'), el('p', '', 'Melde dich mit deinem Spotify-Konto an. Danach hast du hier dein ganzes Spotify im Glas-Look, mit Lyrics im Vollbild.'),
  taste('Bei Spotify anmelden', melde, 'gk-haupt'), taste('Erst umsehen', () => tor.remove(), 'gk-leise'));
if (gast() && !sessionStorage.getItem('gkTor')) { document.body.append(tor); sessionStorage.setItem('gkTor', '1'); }

// ---- Aufrufe von Java
window.gkRaender = (oben, unten, ecke, tippt) => { document.documentElement.classList.toggle('gk-tippt', !!tippt); const w = document.documentElement.style; w.setProperty('--gk-himmel', `${oben}px`); w.setProperty('--gk-ufer', `${unten}px`); window.gkEcke = ecke; };
window.gkBefehl = (name, ms) => { if (name === 'stelle') S.Player.seek(ms); else if (name === 'weiter') S.Player.next(); else if (name === 'zurueck') S.Player.back(); else if ((name === 'spiele') !== laeuft()) S.Player.togglePlay(); };
window.gkOeffne = () => { tor.remove(); buehne.oeffne(); };
window.gkZurueck = () => {
  if (einstellungen.offen) einstellungen.schalte(false);
  else if (buehne.offen) buehne.schliesse();
  else if (bibliothek.offen) bibliothek.zurueck();
  else if (speicher.getState().ui.nowPlayingView) speicher.dispatch({ type: 'HIDE_NOW_PLAYING_VIEW' });
  else return false;
  return true;
};
Handy.bereit();
