// Cover, Canvas-Video und Beat-Daten laden
// Am Handy kommt das Cover nur klein an, die Adresse des großen nennt Spotifys öffentliche Einbett-Auskunft
const grosseAdresse = uri => (/^spotify:track:\w{22}$/.test(uri) ? hole(`https://open.spotify.com/oembed?url=${uri}`).then(r => r.json()).then(d => d.thumbnail_url || '') : Promise.resolve(''));
async function ladeCover(url, uri) {
  const laden = async (u, opt) => createImageBitmap(await hole(u).then(r => r.blob()), opt);
  if (!url.startsWith('https:')) throw new Error('nicht erreichbar'); // Bilder lokaler Dateien gibt Spotify nicht heraus
  const klein = await laden(url);
  // Spotify hält viele Cover auch in Originalgröße vor
  const adresse = ANDROID ? grosseAdresse(uri) : Promise.resolve(url);
  const gross = adresse.then(u => (/ab67616d0000(?:b273|1e02)/.test(u) ? laden(u.replace(/^.*ab67616d0000(?:b273|1e02)/, 'https://i.scdn.co/image/ab67616d000082c1'), { resizeWidth: 1400, resizeHeight: 1400, resizeQuality: 'high' }) : null)).catch(() => null);
  return { url, klein, gross, farben: farbenVon(klein) };
}
function farbenVon(bild) {
  const x = new OffscreenCanvas(44, 44).getContext('2d', { willReadFrequently: true });
  x.drawImage(bild, 0, 0, 44, 44);
  return farbenAus(x.getImageData(0, 0, 44, 44).data);
}
// Ohne Cover: Schallplatte auf einem Farbverlauf, jedes Album in seiner eigenen Farbe
async function ohneCover(l) {
  const c = el('canvas'), x = c.getContext('2d'); c.width = c.height = 640;
  const h = [...(l.album || l.titel)].reduce((s, z) => (s * 31 + z.codePointAt(0)) % 360, 7), v = x.createLinearGradient(0, 0, 640, 640);
  v.addColorStop(0, `hsl(${h} 48% 40%)`); v.addColorStop(1, `hsl(${h + 50} 54% 12%)`);
  x.fillStyle = v; x.fillRect(0, 0, 640, 640);
  x.translate(96, 96); x.scale(1.75, 1.75); x.fillStyle = 'rgb(255 255 255 / .2)'; x.fill(new Path2D(SYMBOLE['vinyl-record']));
  return { url: c.toDataURL('image/jpeg'), klein: await createImageBitmap(c), farben: farbenVon(c) };
}

async function canvasInfo(l) {
  if (l.canvas) return l.canvas;
  if (!l.uri.startsWith('spotify:track:')) return null;
  const r = await S.GraphQL.Request(S.GraphQL.Definitions.canvas, { trackUri: l.uri, uri: l.uri });
  return r?.data?.trackUnion?.canvas || null;
}
// Spielt das Canvas als WebM über MediaSource. H.264 kann Spotify unter Linux nicht.
async function ladeCanvas(l, signal) {
  const c = await canvasInfo(l);
  if (!c?.fileId || !/^VIDEO/.test(c.type || '')) return null;
  const m = await hole(`https://spclient.wg.spotify.com/manifests/v9/json/sources/${c.fileId}/options/supports_drm`, { headers: { authorization: `Bearer ${await token()}` } }).then(r => r.json());
  const inhalt = m.contents[0];
  if (inhalt.encryption_infos?.length) return null;
  const profil = inhalt.profiles.filter(p => p.file_type === 'webm' && p.video_codec && p.video_height <= 1300).sort((a, b) => b.video_height - a.video_height)[0];
  if (!profil || signal.aborted) return null;
  const adresse = (vorlage, t) => m.base_urls[0] + vorlage.replace('{{profile_id}}', profil.id).replace('{{file_type}}', profil.file_type).replace('{{segment_timestamp}}', t);
  const stueck = u => hole(u, { signal }).then(r => r.arrayBuffer());
  const anzahl = Math.ceil((inhalt.end_time_millis - (inhalt.start_time_millis || 0)) / 1000 / inhalt.segment_length);
  const teile = await Promise.all([stueck(adresse(m.initialization_template)), ...Array.from({ length: anzahl }, (_, i) => stueck(adresse(m.segment_template, i * inhalt.segment_length)))]);
  const quelle = new MediaSource(), v = el('video');
  v.muted = v.loop = v.playsInline = true;
  v.src = URL.createObjectURL(quelle);
  await new Promise(r => quelle.addEventListener('sourceopen', r, { once: true }));
  URL.revokeObjectURL(v.src);
  const puffer = quelle.addSourceBuffer(`${profil.mime_type}; codecs="${profil.video_codec}"`);
  for (const t of teile) { puffer.appendBuffer(t); await new Promise(r => puffer.addEventListener('updateend', r, { once: true })); }
  quelle.endOfStream();
  await v.play();
  if (signal.aborted) { v.pause(); return null; }
  return v;
}

// Beat und Lautstärke aus Spotifys Analyse
const takt = {
  daten: null, energie: 0.4,
  async lade(l) {
    this.daten = null;
    if (!l.uri.startsWith('spotify:track:')) return;
    const a = await S.getAudioData(l.uri).catch(() => null);
    if (a?.beats?.length && S.Player.data?.item?.uri === l.uri) this.daten = { beats: a.beats, takte: a.bars || [], segmente: a.segments || [] };
  },
  letzter(liste, t) { let a = 0, b = liste.length - 1; while (a < b) { const m = (a + b + 1) >> 1; if (liste[m].start <= t) a = m; else b = m - 1; } return liste[a]; },
  bei(ms, spielt) {
    const t = ms / 1000;
    if (!this.daten || !spielt) { this.energie += ((spielt ? 0.45 + 0.15 * Math.sin(t * 0.9) : 0.22) - this.energie) * 0.04; return { puls: 0, energie: this.energie }; }
    const b = this.letzter(this.daten.beats, t), s = this.letzter(this.daten.segmente, t), eins = this.letzter(this.daten.takte, t);
    const seit = Math.max(0, t - b.start);
    const laut = klemme(((s?.loudness_max ?? -20) + 32) / 30, 0, 1);
    this.energie += (laut - this.energie) * 0.08;
    const betont = eins && Math.abs(eins.start - b.start) < 0.06 ? 1 : 0.62;
    return { puls: t < b.start ? 0 : Math.exp(-seit * 6.5) * betont * (0.45 + 0.55 * b.confidence) * this.energie, energie: this.energie };
  },
};
