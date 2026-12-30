// Stil "Wort für Wort": Buchstaben fliegen ein, die Reihe wandert mit und bleibt mittig
const VORLAUF = 110; // ms: so früh startet die Bewegung, damit das Wort im Moment des Singens steht
const zerlegbar = /^[\p{Script=Latin}\p{Script=Cyrillic}\p{Script=Greek}\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}\p{N}\p{P}\p{S}\p{M}]+$/u;
const zeichenVon = text => (zerlegbar.test(text) ? [...new Intl.Segmenter().segment(text)].map(s => s.segment) : [text]);

function teileAuf(worte, n) { // möglichst gleich lange Gruppen
  const lang = w => w.text.length + 1, gesamt = worte.reduce((s, w) => s + lang(w), 0), aus = [[]];
  let s = 0;
  for (const w of worte) {
    if (aus.at(-1).length && aus.length < n && s + lang(w) / 2 > gesamt * aus.length / n) aus.push([]);
    aus.at(-1).push(w); s += lang(w);
  }
  return aus;
}
function baueSeiten(zeilen) {
  const seiten = [];
  for (const z of zeilen) {
    for (const teil of teileAuf(z.worte, Math.ceil(z.text.length / 54))) {
      const zeichen = teil.reduce((s, w) => s + w.text.length + 1, 0);
      seiten.push({ t0: teil[0].t0, t1: teil.at(-1).t1, reihen: teileAuf(teil, Math.max(1, Math.round(zeichen / 19))) });
    }
  }
  seiten.forEach((s, i) => { s.ende = Math.min(s.t1 + 2200, seiten[i + 1]?.t0 ?? Infinity); });
  return seiten;
}
const DERB = /fuck|shit|bitch|nigg|puss(?:y|ies)|dick|cunt|slut|whore|^hoes?$|^ass(?:es)?$|fick|schei(?:ß|ss)|fotze|hure|nutte|schlampe|wichs|arsch/;
// Je Seite höchstens ein Wort im Farbkasten: lang gesungen, kein Füllwort, nicht auf jeder Seite
function betontesWort(seite, nr) {
  if (nr % 5 === 1 || nr % 5 === 4) return null;
  const wahl = seite.reihen.flat().filter(w => { const r = w.text.toLowerCase().replace(/[^\p{L}]/gu, ''); return r.length > 3 && r.length < 13 && !FUELLWOERTER.has(r) && !DERB.test(r); });
  return wahl.sort((a, b) => (b.t1 - b.t0) - (a.t1 - a.t0))[0] || null;
}

/** Woher das n-te Wort kommt: jedes aus einer anderen Richtung, gedreht, und bei 'raum' von vorne oder aus der Ferne. */
function flugbahn(n, art, weite) {
  const w = n * 2.4, x = Math.cos(w), y = Math.sin(w), raum = art === 'raum', d = (raum ? 1.4 : 1.7) * weite, grad = (g, max) => `${klemme(g * weite, -max, max).toFixed(1)}deg`;
  return { x: `${(x * d).toFixed(2)}em`, y: `${(y * d * 0.8).toFixed(2)}em`, z: raum ? `${n % 3 === 2 ? (-5 * weite).toFixed(2) : Math.min(5.2, 4.1 * weite).toFixed(2)}em` : '0em', rx: grad(-y * 38, 58), ry: grad(x * 44, 58), rz: grad((x < 0 ? -1 : 1) * (14 + n * 7 % 18), 70), dauer: `${(0.5 + 0.2 * weite).toFixed(2)}s` };
}

// Ein Wort aus einzelnen Buchstaben, die nacheinander kommen
function baueWort(w) {
  const s = el('span', 'gk-wort' + (CJK.test(w.text) ? ' eng' : '')), zeichen = zeichenVon(w.text);
  s.style.setProperty('--takt', `${klemme((w.t1 - w.t0) / zeichen.length * 0.55, 10, 42)}ms`);
  zeichen.forEach((z, i) => { const b = el('span', 'b', z); b.style.setProperty('--i', i); s.append(b); });
  return s;
}

class WortStil {
  constructor(flaeche) { this.f = flaeche; this.setze(null); }
  setze(lyr) { this.f.replaceChildren(); this.f.className = 'gk-text gk-wortstil'; this.seiten = lyr ? baueSeiten(lyr.zeilen) : []; this.i = -1; this.s = null; this.letzte = -1e9; }
  neu() { this.raus(true); this.i = -1; }
  // true in langen Pausen: dann darf das Cover zurück
  still(t) {
    const i = this.seiten.findIndex(s => s.ende > t);
    if (i < 0) return true;
    return this.seiten[i].t0 - t > 1000 && this.seiten[i].t0 - (this.seiten[i - 1]?.ende ?? -1e9) > 3500;
  }
  get vorlauf() { return VORLAUF + (E.flug === 'gerade' ? 0 : 1.3 * E.flugWeite); } // ein weiter Flug startet früher
  takt(t) {
    t += this.vorlauf;
    const sprung = Math.abs(t - this.letzte) > 1200;
    this.letzte = t;
    let i = this.seiten.length - 1;
    while (i >= 0 && this.seiten[i].t0 > t) i--;
    if (i >= 0 && t > this.seiten[i].ende) i = -1;
    if (i !== this.i || (sprung && i >= 0)) { this.raus(sprung); this.i = i; if (i >= 0) this.rein(this.seiten[i], i); }
    const s = this.s;
    while (s && s.n < s.worte.length && s.worte[s.n].w.t0 <= t) this.decke(s.worte[s.n++], sprung);
  }
  raus(sofort) {
    const alt = this.s?.e; this.s = null;
    if (!alt) return;
    if (sofort) return alt.remove();
    alt.classList.add('aus');
    setTimeout(() => alt.remove(), 340);
  }
  rein(seite, nr) {
    const e = el('div', 'gk-seite'), worte = [], betont = E.hervorheben && betontesWort(seite, nr);
    for (const reihe of seite.reihen) {
      const r = el('div', 'gk-reihe');
      for (const w of reihe) {
        const s = baueWort(w);
        if (w === betont) s.classList.add('kasten');
        if (E.flug !== 'gerade') { s.classList.add('flug'); for (const [k, v] of Object.entries(flugbahn(nr * 7 + worte.length, E.flug, E.flugWeite / 100))) s.style.setProperty(`--f-${k}`, v); }
        r.append(s); worte.push({ w, s, r });
      }
      e.append(r);
    }
    this.f.append(e);
    // Zu breite Seiten verkleinern, Mitte jeder Reihe merken
    const platz = this.f.clientWidth * 0.92, breite = Math.max(...[...e.children].map(r => r.scrollWidth));
    if (breite > platz) e.style.fontSize = `${platz / breite}em`;
    for (const r of e.children) r.ganz = r.offsetWidth;
    this.s = { e, worte, n: 0 };
  }
  decke({ s, r }, sofort) {
    const links = E.ansicht === 'seite', sichtbar = s.offsetLeft + s.offsetWidth, x = links ? 0 : (r.ganz - sichtbar) / 2;
    if (sofort) s.classList.add('sofort');
    if (!r.an || sofort) { r.style.transition = 'none'; r.style.transform = `translateX(${x + (sofort || links ? 0 : s.offsetWidth * 0.12)}px)`; r.offsetWidth; r.style.transition = ''; r.an = true; }
    r.style.transform = `translateX(${x}px)`;
    s.classList.add('an');
  }
}
