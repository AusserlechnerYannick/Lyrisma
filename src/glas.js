// Liquid Glass: Linse aus SVG-Verschiebung, die den Hintergrund am Rand bricht
const NS = 'http://www.w3.org/2000/svg';
const linsen = document.createElementNS(NS, 'svg');
linsen.setAttribute('width', 0); linsen.setAttribute('height', 0); linsen.style.position = 'absolute'; linsen.id = 'gk-linsen'; linsen.setAttribute('aria-hidden', 'true');
let linsenNr = 0;

function linsenBild(b, h, r, saum) { // Rot = Verschiebung in x, Grün = in y, 128 = keine
  const c = new OffscreenCanvas(b, h), x = c.getContext('2d'), d = x.createImageData(b, h);
  for (let j = 0, k = 0; j < h; j++) {
    for (let i = 0; i < b; i++, k += 4) {
      const px = i + 0.5 - b / 2, py = j + 0.5 - h / 2, qx = Math.abs(px) - b / 2 + r, qy = Math.abs(py) - h / 2 + r;
      const ex = Math.max(qx, 0), ey = Math.max(qy, 0), l = Math.hypot(ex, ey);
      const tief = r - l - Math.min(Math.max(qx, qy), 0);
      let nx = 0, ny = 0;
      if (l > 0) { nx = ex / l * Math.sign(px); ny = ey / l * Math.sign(py); } else if (qx > qy) nx = Math.sign(px); else ny = Math.sign(py);
      const s = klemme(1 - tief / saum, 0, 1) ** 2.2;
      d.data[k] = 128 - nx * s * 127; d.data[k + 1] = 128 - ny * s * 127; d.data[k + 2] = 128; d.data[k + 3] = 255;
    }
  }
  x.putImageData(d, 0, 0);
  return c.convertToBlob().then(blob => new Promise(res => { const f = new FileReader(); f.onload = () => res(f.result); f.readAsDataURL(blob); }));
}
// Gibt dem Element Glas mit echter Brechung. Passt sich bei Größenänderung an.
function glas(e, { saum = 14, staerke = 26, unschaerfe = 2.5 } = {}) {
  const id = `gk-l${++linsenNr}`, f = document.createElementNS(NS, 'filter');
  f.id = id;
  for (const [k, w] of Object.entries({ filterUnits: 'userSpaceOnUse', primitiveUnits: 'userSpaceOnUse', 'color-interpolation-filters': 'sRGB', x: 0, y: 0 })) f.setAttribute(k, w);
  f.innerHTML = `<feImage x="0" y="0" preserveAspectRatio="none" result="m"/><feGaussianBlur in="SourceGraphic" stdDeviation="${unschaerfe}" result="w"/><feDisplacementMap in="w" in2="m" scale="${staerke * 2}" xChannelSelector="R" yChannelSelector="G"/>`;
  linsen.append(f);
  let alt = '';
  const passeAn = async () => {
    const b = Math.round(e.offsetWidth), h = Math.round(e.offsetHeight), r = Math.min(parseFloat(getComputedStyle(e).borderRadius) || 0, b / 2, h / 2);
    const mass = `${b},${h},${r}`;
    if (!b || !h || alt === mass) return;
    alt = mass;
    const bild = await linsenBild(b, h, r, Math.min(saum, h / 2));
    if (alt !== mass) return; // Größe hat sich inzwischen wieder geändert
    for (const x of [f, f.firstChild]) { x.setAttribute('width', b); x.setAttribute('height', h); }
    f.firstChild.setAttribute('href', bild);
    e.style.backdropFilter = `url(#${id}) saturate(1.5) brightness(1.08)`;
  };
  const w = new ResizeObserver(passeAn);
  w.observe(e);
  return () => { w.disconnect(); f.remove(); e.style.backdropFilter = ''; };
}

// Glas-Look für das ganze Spotify: Farbgrund aus dem Cover, darüber durchsichtige Flächen (thema.css)
const thema = {
  grund: el('div', 'gk-grund'), leiste: null,
  start() {
    document.body.prepend(this.grund); this.wende();
    // Genug Platz: Leiste nur unter dem Inhalt, Seitenspalten bis ganz unten
    new ResizeObserver(([e]) => document.documentElement.classList.toggle('gk-breit', E.thema && e.contentRect.width >= 960)).observe(document.querySelector('.Root__main-view'));
  },
  wende() {
    const w = document.documentElement;
    w.classList.toggle('gk-thema', E.thema); w.classList.toggle('gk-breit', E.thema && document.querySelector('.Root__main-view').clientWidth >= 960);
    w.style.setProperty('--gk-deck', E.deckkraft / 100);
    const bar = document.querySelector('.Root__now-playing-bar');
    if (E.thema && bar && !this.leiste) this.leiste = glas(bar, { saum: 24, staerke: 34, unschaerfe: 9 });
    if (!E.thema && this.leiste) { this.leiste(); this.leiste = null; }
    this.male();
  },
  // Der Weichzeichner läuft einmal je Lied. Als CSS-Filter müsste ihn die Grafik bei jedem Schritt neu rechnen
  male() {
    if (!this.bild) return;
    const [mass, weich, satt] = ANDROID ? [26, 0.34, 1.8] : [24, 0.32, 1.7], dpr = Math.min(devicePixelRatio, 2);
    const c = this.grund.lastChild, x = c.getContext('2d'), { width, height } = this.bild, q = Math.min(width, height);
    const b = Math.round(mass / 100 * Math.max(innerWidth, innerHeight) * dpr), r = E.unschaerfe * weich * dpr, saum = Math.ceil(r * 3);
    c.width = c.height = b + 2 * saum; c.style.width = `${mass * c.width / b}vmax`;
    x.filter = `blur(${r}px) saturate(${satt}) brightness(${this.hell})`;
    x.drawImage(this.bild, (width - q) / 2, (height - q) / 2, q, q, saum, saum, b, b);
  },
  cover(bild, hell) { // helle Cover stärker abdunkeln, sonst wird weiße Schrift unlesbar
    const neu = el('canvas'); this.bild = bild; this.hell = klemme(0.4 / hell, 0.4, 1).toFixed(2);
    this.grund.append(neu); this.male();
    requestAnimationFrame(() => requestAnimationFrame(() => neu.classList.add('da')));
    setTimeout(() => { while (this.grund.children.length > 1) this.grund.firstChild.remove(); }, 1800);
  },
};
let grundUhr;
addEventListener('resize', () => { clearTimeout(grundUhr); grundUhr = setTimeout(() => thema.male(), 300); });
