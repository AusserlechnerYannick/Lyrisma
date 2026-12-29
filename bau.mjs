// Baut dist/lyrisma.js aus src/. Aufruf: node bau.mjs
import fs from 'node:fs';
const lies = (n, art = 'utf8') => fs.readFileSync(new URL(`src/${n}`, import.meta.url), art);
const { version } = JSON.parse(fs.readFileSync(new URL('package.json', import.meta.url)));
const module = ['kern', 'lyrics', 'farben', 'medien', 'grafik', 'woerter', 'wortstil', 'listenstil', 'glas', 'buehne', 'einstellungen'];
const teile = (...namen) => namen.map(n => `// ---- ${n}.js\n${lies(`${n}.js`)}`).join('\n');
const werte = { VERSION: version, SYMBOLE: lies('symbole.json').trim(), SCHRIFT: lies('inter.woff2', 'base64'), STIL: JSON.stringify(lies('stil.css')), THEMA: JSON.stringify(lies('thema.css')), HANDY: JSON.stringify(lies('../android/web/handy.css')) };
const setzeEin = (code, android) => code.replace(/__(VERSION|SYMBOLE|SCHRIFT|STIL|THEMA|HANDY|ANDROID)__/g, (_, k) => (k === 'ANDROID' ? android : werte[k]));
const kopf = `// NAME: Lyrisma
// AUTHOR: AusserlechnerYannick
// VERSION: ${version}
// DESCRIPTION: Vollbild-Anzeige mit bewegtem Cover, animierten Lyrics und Liquid-Glass-Look für Spotify.
// Enthält Inter (SIL OFL 1.1) und Symbole aus Phosphor (MIT), siehe Ordner lizenzen.
`;
const code = `${kopf}(async () => {
'use strict';
while (!(globalThis.Spicetify?.Player && Spicetify.Platform?.PlayerAPI && Spicetify.Platform.AuthorizationAPI && Spicetify.LocalStorage && Spicetify.Playbar && document.querySelector('.Root__now-playing-bar') && document.querySelector('.Root__main-view'))) await new Promise(r => setTimeout(r, 200));
if (document.getElementById('gk-stil')) return; // schon geladen
${setzeEin(teile(...module, 'start'), false)}
})();
`;
// Android-App: läuft in Spotifys Handy-Webplayer, frueh.js vor dessen eigenem Code
const frueh = lies('../android/web/frueh.js');
const app = `(async () => {
'use strict';
if (window.gkApp || !window.gkFrueh) return; window.gkApp = true;
${setzeEin(teile('../android/web/bruecke', ...module, '../android/web/bibliothek', '../android/web/start'), true)}
})().catch(e => { console.error('[Lyrisma]', e); Handy.bereit(); });
`;
for (const c of [code, frueh, app]) new Function(c); // Syntaxprüfung
fs.mkdirSync(new URL('dist/android', import.meta.url), { recursive: true });
fs.writeFileSync(new URL('dist/android/app.js', import.meta.url), app);
fs.writeFileSync(new URL('dist/android/frueh.js', import.meta.url), frueh);
fs.rmSync(new URL('dist/android/index.html', import.meta.url), { force: true });
fs.writeFileSync(new URL('dist/lyrisma.js', import.meta.url), code);
console.log(`dist/lyrisma.js ${version}, ${(code.length / 1024).toFixed(0)} KB`);
