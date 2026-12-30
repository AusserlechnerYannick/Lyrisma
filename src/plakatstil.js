// Stil "Plakat": riesige, schräge Blockbuchstaben fliegen einzeln ein, eine Kamera fährt mit, am Ende wischt alles weg
const RANDZEICHEN = /^[^\p{L}\p{N}'’&$#]+|[^\p{L}\p{N}\p{M}'’!?%$]+$/gu;
const laengeVon = worte => worte.reduce((s, w) => s + w.text.length + 1, -1);
const derb = w => DERB.test(w.text.toLowerCase());
const stark = w => { const r = w.text.toLowerCase().replace(/[^\p{L}\p{N}]/gu, ''); return r.length > 2 && !FUELLWOERTER.has(r) && !derb(w); };
// Genau n Gruppen, ähnlich lang und möglichst mit einem starken Wort am Ende
function teileStark(worte, n) {
  const soll = laengeVon(worte) / n, preis = g => (laengeVon(g) / soll - 1) ** 2 + (stark(g.at(-1)) ? 0 : 0.5);
  const suche = (rest, k) => {
    if (k === 1) return [preis(rest), [rest]];
    let best = [Infinity];
    for (let i = 1; i <= rest.length - k + 1; i++) { const [p, g] = suche(rest.slice(i), k - 1), summe = p + preis(rest.slice(0, i)); if (summe < best[0]) best = [summe, [rest.slice(0, i), ...g]]; }
    return best;
  };
  return suche(worte, n)[1];
}
function bauePlakate(zeilen) {
  const seiten = zeilen.flatMap(z => {
    const worte = z.worte.map(w => ({ ...w, text: w.text.replace(/["“”„«»()[\]]/g, '').replace(RANDZEICHEN, '') })).filter(w => w.text), l = laengeVon(worte);
    if (!worte.length) return [];
    // Schnell Gesungenes bleibt auf einer Seite, sonst wechselt sie zu oft
    const n = klemme(Math.floor((z.t1 - z.t0) / 1300), Math.ceil(l / 44), Math.ceil(l / 26));
    return teileStark(worte, Math.min(n, worte.length)).map(g => ({ t0: g[0].t0, t1: g.at(-1).t1, worte: g }));
  });
  // Eine Seite geht kurz vor der nächsten, außer ihr letztes Wort kommt gerade erst
  seiten.forEach((s, i) => { const t = seiten[i + 1]?.t0 ?? Infinity; s.ende = Math.min(s.t1 + 2200, t, Math.max(t - 300, s.worte.at(-1).t0 + 350)); });
  return seiten;
}
const grossesWort = reihe => reihe.findLast(stark) || reihe.toSorted((a, b) => derb(a) - derb(b) || b.text.length - a.text.length)[0];

linsen.insertAdjacentHTML('beforeend', [['x', '55 0'], ['y', '0 55']].map(([n, s]) => `<filter id="gk-wisch-${n}" x="-.3" y="-.3" width="1.6" height="1.6"><feGaussianBlur stdDeviation="${s}"/></filter>`).join(''));

class PlakatStil extends WortStil {
  get vorlauf() { return 190; }
  setze(lyr) { super.setze(null); this.f.className = 'gk-text gk-plakat'; this.seiten = lyr ? bauePlakate(lyr.zeilen) : []; }
  takt(t) {
    super.takt(t);
    if (this.s?.mass && this.s.mass !== `${this.s.e.clientWidth} ${this.s.e.clientHeight}`) this.kamera(); // Knöpfe erschienen, Fenster verändert
  }
  raus(sofort) { this.s?.e.classList.add(this.i % 2 ? 'nachoben' : 'nachlinks'); super.raus(sofort); }
  rein(seite, nr) {
    const e = el('div', 'gk-blatt'), k = el('div', 'gk-kamera'), worte = [], teile = [];
    e.append(k); this.f.append(e);
    const breit = klemme(8.3 * e.clientWidth / e.clientHeight, 8, 15); // Breite des Plakats in kleinen Schriftgrößen
    const reihen = teileStark(seite.worte, Math.min(klemme(Math.ceil(laengeVon(seite.worte) / breit), 1, 3), seite.worte.length));
    let y = 0, vorher;
    reihen.forEach((reihe, i) => {
      const hoch = (i + (nr % 3 === 2)) % 2 === 0, gross = grossesWort(reihe), j = reihe.indexOf(gross), r = el('div', `gk-band ${hoch ? 'hoch' : 'quer'}`);
      for (const [art, gruppe] of [['klein', reihe.slice(0, j)], ['gross', [gross]], ['klein', reihe.slice(j + 1)]]) {
        if (!gruppe.length) continue;
        const teil = el('div', `gk-teil ${art}${gruppe.some(w => /\p{M}/u.test(w.text.normalize('NFD'))) ? ' punkte' : ''}`);
        for (const w of gruppe) { const s = baueWort(w); teil.append(s, ' '); worte.push({ w, s, teil: teile.length }); }
        r.append(teil); teile.push(teil);
      }
      k.append(r);
      // Großes Wort auf die Breite des Plakats bringen (1em = 100px, die Kamera vergrößert später)
      const g = r.querySelector('.gross');
      g.style.fontSize = `${klemme((hoch ? breit * 56 : breit * 82 - r.offsetWidth + g.offsetWidth) / g.offsetWidth, 1.3, 3)}em`;
      // So nah an die Reihe darüber, dass sich die schrägen Teile gerade nicht berühren
      const steigung = hoch ? -0.14 : 0.123, bh = r.offsetHeight / 2, bb = r.offsetWidth / 2;
      const stuecke = [...r.children].map(t => ({ l: t.offsetLeft - bb, r: t.offsetLeft + t.offsetWidth - bb, o: t.offsetTop - bh, u: t.offsetTop + t.offsetHeight - bh }));
      for (const p of vorher?.stuecke || []) for (const q of stuecke) {
        const l = Math.max(p.l, q.l), re = Math.min(p.r, q.r);
        if (l < re) for (const x of [l, re]) y = Math.max(y, vorher.y + p.u + x * vorher.steigung - q.o - x * steigung + 30);
      }
      r.style.transform = `translate(-50%, -50%) translateY(${y}px) rotate(${Math.atan(steigung)}rad)`;
      vorher = { y, steigung, stuecke };
    });
    const o = k.getBoundingClientRect(), bis = []; // Ausschnitt, der alle Teile bis zum n-ten zeigt
    for (const t of teile) { const b = t.getBoundingClientRect(), v = bis.at(-1) || [Infinity, Infinity, -Infinity, -Infinity]; bis.push([Math.min(v[0], b.left - o.left), Math.min(v[1], b.top - o.top), Math.max(v[2], b.right - o.left), Math.max(v[3], b.bottom - o.top)]); }
    this.s = { e, k, worte, bis, teil: 0, n: 0, hoechstes: Math.max(...teile.map(t => t.offsetHeight)) };
  }
  kamera(sofort) {
    const { e, k, bis, teil, hoechstes } = this.s, b = e.clientWidth, h = e.clientHeight, [l, o, r, u] = bis[teil], [L, O, R, U] = bis.at(-1);
    const ganz = Math.min(b / (R - L), h / (U - O)), grund = Math.min(ganz, Math.min(ganz * 0.94, h * 0.4 / hoechstes) * E.groesse / 100);
    const s = Math.min(grund * (1 + 0.7 * (1 - (teil + 1) / bis.length) ** 2), b / (r - l), h / (u - o)), mitte = (a, c) => a + (c - a) * 0.6; // schaut auf das Gesungene, behält aber das ganze Plakat im Blick
    const x = klemme(b / 2 - mitte((L + R) / 2, (l + r) / 2) * s, -l * s, b - r * s), y = klemme(h / 2 - mitte((O + U) / 2, (o + u) / 2) * s, -o * s, h - u * s);
    this.s.mass = `${b} ${h}`;
    if (sofort) k.style.transition = 'none';
    k.style.transform = `translate(${x}px, ${y}px) scale(${s})`;
    if (sofort) { k.offsetWidth; k.style.transition = ''; }
  }
  decke({ s, teil }, sofort) {
    const erstes = !this.s.mass;
    if (sofort) s.classList.add('sofort');
    if (erstes || sofort || teil !== this.s.teil) { this.s.teil = teil; this.kamera(sofort || erstes); }
    s.classList.add('an');
  }
}
