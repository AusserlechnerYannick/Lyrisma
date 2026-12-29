// Baut dist/glasklang.js aus src/. Aufruf: node bau.mjs
import fs from 'node:fs';
const lies = (n, art = 'utf8') => fs.readFileSync(new URL(`src/${n}`, import.meta.url), art);
const { version } = JSON.parse(fs.readFileSync(new URL('package.json', import.meta.url)));
const teile = ['kern', 'lyrics', 'farben', 'medien', 'grafik', 'woerter', 'wortstil', 'listenstil', 'glas', 'buehne', 'einstellungen', 'start'].map(n => `// ---- ${n}.js\n${lies(`${n}.js`)}`).join('\n');
const werte = { __VERSION__: version, __SYMBOLE__: lies('symbole.json').trim(), __SCHRIFT__: lies('inter.woff2', 'base64'), __STIL__: JSON.stringify(lies('stil.css')), __THEMA__: JSON.stringify(lies('thema.css')) };
const kopf = `// NAME: Glasklang
// AUTHOR: AusserlechnerYannick
// VERSION: ${version}
// DESCRIPTION: Vollbild-Anzeige mit bewegtem Cover, animierten Lyrics und Liquid-Glass-Look für Spotify.
// Enthält Inter (SIL OFL 1.1) und Symbole aus Phosphor (MIT), siehe Ordner lizenzen.
`;
const code = `${kopf}(async () => {
'use strict';
while (!(globalThis.Spicetify?.Player && Spicetify.Platform?.PlayerAPI && Spicetify.Platform.AuthorizationAPI && Spicetify.LocalStorage && Spicetify.Playbar && document.querySelector('.Root__now-playing-bar') && document.querySelector('.Root__main-view'))) await new Promise(r => setTimeout(r, 200));
if (document.getElementById('gk-stil')) return; // schon geladen
${teile.replace(/__(VERSION|SYMBOLE|SCHRIFT|STIL|THEMA)__/g, m => werte[m])}
})();
`;
new Function(code); // Syntaxprüfung
fs.mkdirSync(new URL('dist', import.meta.url), { recursive: true });
fs.writeFileSync(new URL('dist/glasklang.js', import.meta.url), code);
console.log(`dist/glasklang.js ${version}, ${(code.length / 1024).toFixed(0)} KB`);
