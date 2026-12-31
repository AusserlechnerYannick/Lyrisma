// Stil "Liste": alle Zeilen, die aktuelle leuchtet und füllt sich im Gesang
class ListenStil {
  constructor(flaeche) {
    this.f = flaeche; this.setze(null);
    const schiebe = y => { if (E.stil !== 'liste' && this.lyr?.art !== 'ohne') return; this.hand = (this.hand || 0) + y; this.handBis = performance.now() + 3500; this.i = -2; };
    flaeche.addEventListener('wheel', e => schiebe(-e.deltaY), { passive: true });
    let finger = 0;
    flaeche.addEventListener('touchstart', e => { finger = e.touches[0].clientY; }, { passive: true });
    flaeche.addEventListener('touchmove', e => { const y = e.touches[0].clientY; schiebe(y - finger); finger = y; }, { passive: true });
  }
  setze(lyr) {
    this.f.replaceChildren(); this.f.className = 'gk-text gk-liste' + (lyr?.art === 'ohne' ? ' ohne' : '');
    this.lyr = lyr; this.i = -2; this.hand = 0;
    this.z = (lyr?.zeilen || []).map((z, i) => {
      const e = el('div', 'gk-zeile' + (z.text ? '' : ' leer'));
      if (lyr.art === 'ohne') e.textContent = z.text;
      else {
        z.worte.forEach((w, k) => { if (k && /\s/.test(z.text)) e.append(' '); e.append(el('span', 'w', w.text)); });
        e.addEventListener('click', () => { S.Player.seek(z.t0 - versatz()); this.hand = 0; });
      }
      this.f.append(e);
      return { z, e, i };
    });
  }
  neu() { this.i = -2; }
  still(t) { return this.lyr?.art !== 'ohne' && this.z[0]?.z.t0 - t > 5000; }
  takt(t, dauer) {
    if (!this.z.length) return;
    if (this.hand && performance.now() > this.handBis) { this.hand = 0; this.i = -2; }
    const mitte = this.f.clientHeight * (E.position === 'oben' ? 0.3 : E.position === 'unten' ? 0.62 : 0.44);
    if (this.lyr.art === 'ohne') { // ohne Zeitstempel: gleichmäßig mitlaufen. Fünf Schritte pro Sekunde, dazwischen gleitet der Übergang aus stil.css
      if (this.i !== -2 && Math.abs(t - this.zuletzt) < 200) return;
      this.i = 0; this.zuletzt = t;
      const letzte = this.z.at(-1).e, ganz = letzte.offsetTop + letzte.offsetHeight;
      const y = mitte * 0.8 - klemme((t - 6000) / (dauer - 16000), 0, 1) * Math.max(0, ganz - this.f.clientHeight * 0.45) + this.hand;
      for (const { e } of this.z) e.style.transform = `translateY(${y}px)`;
      return;
    }
    let i = this.z.length - 1;
    while (i >= 0 && this.z[i].z.t0 > t + VORLAUF) i--;
    if (i !== this.i) {
      const a = this.z[Math.max(i, 0)].e, y = mitte - a.offsetTop - a.offsetHeight / 2 + this.hand;
      for (const l of this.z) {
        const d = l.i - i;
        l.e.style.transitionDelay = this.hand ? '0ms' : `${klemme(d + 2, 0, 9) * 32}ms`;
        l.e.style.transform = `translateY(${y}px)`;
        l.e.style.setProperty('--d', this.hand ? 0 : Math.min(Math.abs(d), 5));
        l.e.classList.toggle('an', d === 0); l.e.classList.toggle('war', d < 0);
      }
      this.i = i;
    }
    const akt = this.z[i];
    if (akt) akt.z.worte.forEach((w, k) => { const p = klemme((t - w.t0) / Math.max(60, w.t1 - w.t0), 0, 1).toFixed(3), s = akt.e.children[k].style; if (s.getPropertyValue('--p') !== p) s.setProperty('--p', p); });
  }
}
