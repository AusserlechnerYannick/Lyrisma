// Start der Android-App
const stil = el('style'), css = __STIL__ + `
html, body { margin: 0; height: 100%; background: #000; overflow: hidden; -webkit-tap-highlight-color: transparent; }
.gk-knoepfe { gap: max(1.7vh, 10px); }
.gk button.gk-k { min-width: 42px; min-height: 42px; }
.gk-start { position: absolute; inset: 0; z-index: 4; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 18px; padding: 0 max(8vw, 28px); text-align: center; background: #000; font-size: 16px; font-weight: 500; line-height: 1.45; color: rgb(255 255 255 / .74); text-wrap: balance; }
.gk-start h1 { margin: 0; font-size: 28px; font-weight: 700; letter-spacing: -.02em; color: #fff; }
.gk-start p { margin: 0; max-width: 34em; }
.gk .gk-start button { padding: 14px 26px; border-radius: 99px; background: #fff; color: #000; font-weight: 700; }
.gk .gk-start button.leise { background: rgb(255 255 255 / .13); color: #fff; }
`;
stil.textContent = `@font-face{font-family:"Glasklang Inter";font-weight:400 900;src:url(data:font/woff2;base64,__SCHRIFT__) format("woff2")}\n${css}`;
document.head.append(stil); document.body.append(linsen);
thema.wende = thema.cover = () => {}; // ein Spotify zum Umfärben gibt es hier nicht
buehne.baue(); einstellungen.baue();
beobachter.add(name => buehne.wende(name));
S.Player.addEventListener('songchange', () => {
  const l = lied();
  if (l?.uri !== aktuell?.uri) buehne.lied(l);
  else if (l && l.bild !== aktuell.bild) { aktuell.bild = l.bild; const w = aktuell; buehne.cover(w, () => aktuell === w && w.bild === l.bild); } // Cover kommt oft erst nach dem Titel
});
S.Player.addEventListener('onplaypause', () => { if (buehne.spielt !== laeuft()) buehne.zustand(); });

const tafel = el('div', 'gk-start'); buehne.w.append(tafel);
const taste = (text, tun, klasse) => { const b = el('button', klasse, text); b.type = 'button'; b.addEventListener('click', tun); return b; };
window.gkStart = (art) => { // 'zugriff' | 'leer' | ''
  tafel.hidden = !art;
  if (art === 'zugriff') tafel.replaceChildren(el('h1', '', 'Einmal erlauben, dann läuft es'),
    el('p', '', 'Damit die App sieht, was Spotify gerade spielt, braucht sie den „Benachrichtigungszugriff“. Deine Benachrichtigungen liest sie nicht.'),
    taste('Zugriff erlauben', () => Handy.erlaube()),
    el('p', '', 'Der Schalter ist grau? Öffne die App-Info, tippe oben rechts auf ⋮ und dann auf „Eingeschränkte Einstellungen zulassen“.'),
    taste('App-Info öffnen', () => Handy.appInfo(), 'leise'));
  else if (art === 'leer') tafel.replaceChildren(el('h1', '', 'Spotify spielt gerade nichts'), el('p', '', 'Starte einen Song und komm hierher zurück.'), taste('Spotify öffnen', () => Handy.spotify()));
};
window.gkZurueck = () => { if (!einstellungen.offen) return false; einstellungen.schalte(false); return true; };
buehne.wende(); buehne.lied(null); buehne.oeffne();
Handy.bereit();
