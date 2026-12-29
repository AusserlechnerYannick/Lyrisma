// Einklinken in Spotify
const stil = el('style'); stil.id = 'gk-stil';
stil.textContent = `@font-face{font-family:"Glasklang Inter";font-weight:400 900;src:url(data:font/woff2;base64,__SCHRIFT__) format("woff2")}\n` + __STIL__ + __THEMA__;
document.head.append(stil); document.body.append(linsen);
buehne.baue(); einstellungen.baue(); thema.start();
beobachter.add(name => buehne.wende(name));
const beiLied = () => { const l = lied(); if (l?.uri !== aktuell?.uri) buehne.lied(l); };
const beiZustand = () => buehne.zustand();
S.Player.addEventListener('songchange', beiLied); S.Player.addEventListener('onplaypause', beiZustand);
buehne.wende(); beiLied(); beiZustand();
const zeichen = symbol('sparkle', ''); zeichen.setAttribute('width', 16); zeichen.setAttribute('height', 16); zeichen.setAttribute('fill', 'currentColor');
const knopf = new S.Playbar.Button('Glasklang (Alt+G)', zeichen.outerHTML, () => buehne.oeffne());
knopf.element.setAttribute('aria-label', 'Glasklang öffnen'); knopf.element.id = 'gk-knopf';
// Spicetify meldet das Lied beim Start nicht und hängt den Knopf nur einmal ein. Baut Spotify die Leiste neu auf, wäre er weg.
setInterval(() => {
  if (!knopf.element.isConnected) document.querySelector('.main-nowPlayingBar-right > div')?.prepend(knopf.element);
  beiLied();
  if (buehne.spielt !== laeuft()) beiZustand();
}, 1000);
console.info(`[Glasklang] ${VERSION} bereit`);
