// Zwei bis drei Leitfarben aus dem Cover ziehen (k-Means in OKLab)
const zuLinear = v => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const zuRgb = v => klemme(v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055, 0, 1);
function oklab(r, g, b) {
  [r, g, b] = [r, g, b].map(zuLinear);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}
function ausOklch(L, C, H) {
  const a = C * Math.cos(H), b = C * Math.sin(H);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s].map(zuRgb);
}
const hex = rgb => '#' + rgb.map(v => Math.round(v * 255).toString(16).padStart(2, '0')).join('');
const ausHex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);

function farbenAus(pixel) { // RGBA-Bytes
  const punkte = [];
  for (let i = 0; i < pixel.length; i += 4) punkte.push(oklab(pixel[i] / 255, pixel[i + 1] / 255, pixel[i + 2] / 255));
  const hell = punkte.reduce((s, p) => s + p[0], 0) / punkte.length;
  const abstand = (a, b) => (a[0] - b[0]) ** 2 * 0.6 + (a[1] - b[1]) ** 2 * 3 + (a[2] - b[2]) ** 2 * 3;
  let mitten = [punkte[0]];
  while (mitten.length < 6) mitten.push(punkte.reduce((best, p) => { const d = Math.min(...mitten.map(m => abstand(p, m))); return d > best[0] ? [d, p] : best; }, [-1, punkte[0]])[1]);
  let gruppen;
  for (let k = 0; k < 7; k++) {
    gruppen = mitten.map(() => [0, 0, 0, 0]);
    for (const p of punkte) {
      let n = 0, d = Infinity;
      mitten.forEach((m, i) => { const x = abstand(p, m); if (x < d) { d = x; n = i; } });
      const g = gruppen[n]; g[0] += p[0]; g[1] += p[1]; g[2] += p[2]; g[3]++;
    }
    mitten = gruppen.map((g, i) => (g[3] ? [g[0] / g[3], g[1] / g[3], g[2] / g[3]] : mitten[i]));
  }
  const farben = mitten.map((m, i) => ({ L: m[0], C: Math.hypot(m[1], m[2]), H: Math.atan2(m[2], m[1]), n: gruppen[i][3] / punkte.length }))
    .filter(f => f.n > 0.012).map(f => ({ ...f, wert: f.n ** 0.45 * (f.C + 0.008) * (f.L < 0.18 ? 0.35 : 1) })).sort((a, b) => b.wert - a.wert);
  const haupt = farben[0];
  if (!haupt || haupt.C < 0.022) return { hell, akzent: [0.93, 0.9, 0.87], rand1: [0.62, 0.66, 0.74], rand2: [0.96, 0.93, 0.9] };
  const winkel = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
  const zweit = farben.slice(1).find(f => f.C > 0.045 && winkel(f.H, haupt.H) > 0.5);
  return {
    hell, akzent: ausOklch(0.81, klemme(haupt.C * 1.05, 0.045, 0.125), haupt.H),
    rand1: ausOklch(klemme(haupt.L + 0.08, 0.6, 0.72), klemme(haupt.C * 1.5, 0.1, 0.22), haupt.H),
    rand2: zweit ? ausOklch(klemme(zweit.L + 0.1, 0.66, 0.82), klemme(zweit.C * 1.35, 0.09, 0.19), zweit.H) : ausOklch(0.8, klemme(haupt.C * 1.1, 0.08, 0.13), haupt.H + 0.35),
  };
}
