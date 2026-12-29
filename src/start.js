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
console.info(`[Glasklang] ${VERSION} bereit`);
