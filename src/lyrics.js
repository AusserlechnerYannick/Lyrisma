// Lyrics: Quellen abfragen und in ein gemeinsames Format bringen
// { art: 'wort' | 'zeile' | 'ohne' | 'instrumental', quelle, zeilen: [{ t0, t1, text, worte: [{ text, t0, t1 }] }] }   Zeiten in ms

const nurNoten = t => !t || /^[♪♫🎵\s]+$/u.test(t);
const vergleichbar = s => (s || '').normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const kernTitel = s => vergleichbar((s || '').replace(/\s*[[(](?:feat|ft|with|mit|prod)\b[^)\]]*[\])]/gi, '')
  .replace(/\s+-\s+.*(?:remaster|version|edit|mix|live|mono|stereo|deluxe).*$/i, '').replace(/\s+(?:feat|ft)\.?\s.*$/i, ''));

const CJK = /[぀-ヿ㐀-鿿豈-﫿]/;
const zerlege = text => CJK.test(text) && !/\s/.test(text.trim())
  ? [...new Intl.Segmenter('ja', { granularity: 'word' }).segment(text)].map(s => s.segment).filter(s => s.trim())
  : text.split(/\s+/).filter(Boolean);
function silben(wort) {
  const m = wort.toLowerCase().match(/[aeiouyäöüàáâãåæèéêëìíîïòóôõøœùúûýаеёиоуыэюя]+/g);
  return m ? m.length : Math.max(1, Math.ceil(wort.length / 3));
}
// Kennt die Quelle nur Zeilen-Zeiten, werden die Wörter nach Silben über die Zeile verteilt
function schaetzeWorte(text, t0, t1) {
  const teile = zerlege(text);
  const gewicht = teile.map(w => silben(w) + 0.35 + (/[,.!?;:]$/.test(w) ? 0.5 : 0));
  const summe = gewicht.reduce((a, b) => a + b, 0);
  const dauer = Math.min((t1 - t0) * 0.92, summe * 330); // nicht über lange Pausen strecken
  let t = t0;
  return teile.map((text, i) => { const d = dauer * gewicht[i] / summe; const w = { text, t0: t, t1: t + d }; t += d; return w; });
}
// Silben zusammensetzen: "e" + "nough " wird "enough"
function fuegeSilben(teile) {
  const aus = [];
  let offen = null;
  for (const w of teile) {
    if (offen && !/^\s/.test(w.text)) { offen.text += w.text; offen.t1 = w.t1; } else aus.push(offen = { ...w });
    if (/\s$/.test(w.text)) offen = null;
  }
  return aus.map(w => ({ ...w, text: w.text.trim() })).filter(w => w.text);
}
function fertig(art, roh, dauer) {
  const zeilen = [];
  roh.sort((a, b) => a.t0 - b.t0).forEach((z, i) => {
    const text = (z.text || '').replace(/\s+/g, ' ').trim();
    if (nurNoten(text)) return;
    const naechste = roh.slice(i + 1).find(n => n.t0 > z.t0)?.t0 ?? Math.max(dauer, z.t0 + 4000);
    // Viele Dateien nennen nur Wortanfänge: Ende = nächstes Wort, aber nicht über Pausen gestreckt
    z.worte?.forEach((w, k) => { w.t1 ??= Math.min(z.worte[k + 1]?.t0 ?? z.t1 ?? Infinity, w.t0 + 280 + 320 * silben(w.text)); });
    const worte = z.worte?.length ? fuegeSilben(z.worte) : schaetzeWorte(text, z.t0, naechste);
    if (worte.length) zeilen.push({ t0: z.t0, t1: Math.max(z.t1 || 0, worte.at(-1).t1), text, worte });
  });
  return zeilen.length ? { art, zeilen } : null;
}

function ausLrc(lrc, dauer) {
  const roh = [];
  for (const zeile of lrc.split('\n')) {
    const text = zeile.replace(/\[[^\]]*\]/g, '').replace(/<[^>]*>/g, '');
    for (const m of zeile.matchAll(/\[(\d+):(\d+(?:\.\d+)?)\]/g)) roh.push({ t0: (+m[1] * 60 + +m[2]) * 1000, text });
  }
  return fertig('zeile', roh, dauer);
}
function yamlText(s) {
  s = s.trim();
  if (s[0] === '"') { try { return JSON.parse(s); } catch { return s.slice(1, -1); } }
  return s[0] === "'" ? s.slice(1, -1).replace(/''/g, "'") : s;
}
// Liest nur den Block "lines:" des Lyricsfile-Formats (LRCLIB, lrc.red), kein allgemeiner YAML-Leser
function ausLyricsfile(yaml, dauer) {
  if (/^\s+instrumental:\s*true/m.test(yaml)) return { art: 'instrumental', zeilen: [] };
  const roh = [];
  let ebene = -1, imBlock = false;
  for (const zeile of yaml.split(/\r?\n/)) {
    if (/^[^\s-]/.test(zeile)) { imBlock = zeile.startsWith('lines:'); continue; }
    const m = imBlock && zeile.match(/^(\s*)(- )?(\w+):\s?(.*)$/);
    if (!m) continue;
    const tiefe = m[1].length - (m[2] ? 0 : 2);
    if (ebene < 0) ebene = tiefe;
    if (m[2]) { if (tiefe === ebene) roh.push({ worte: [] }); else roh.at(-1).worte.push({}); }
    const ziel = tiefe === ebene ? roh.at(-1) : roh.at(-1)?.worte.at(-1);
    if (!ziel) continue;
    if (m[3] === 'text') ziel.text = yamlText(m[4]);
    else if (m[3] === 'start_ms') ziel.t0 = +m[4];
    else if (m[3] === 'end_ms') ziel.t1 = +m[4];
  }
  const gueltig = roh.filter(z => z.text && Number.isFinite(z.t0));
  for (const z of gueltig) if (z.worte.some(w => !w.text || !Number.isFinite(w.t0)) || z.worte.map(w => w.text).join('').trim() !== z.text.trim()) z.worte = [];
  const mitWorten = gueltig.filter(z => z.worte.length).length;
  return fertig(mitWorten > gueltig.length / 2 ? 'wort' : 'zeile', gueltig, dauer);
}
function ausText(text) {
  const zeilen = text.split('\n').map(t => t.trim()).filter(t => !/^\[.*\]$/.test(t)).map(text => ({ text }));
  while (zeilen.length && !zeilen[0].text) zeilen.shift();
  while (zeilen.length && !zeilen.at(-1).text) zeilen.pop();
  return zeilen.some(z => z.text) ? { art: 'ohne', zeilen } : null;
}
// Antwort von genius.com/songs/<id>/embed.js: HTML steckt als JSON-Text in JSON.parse('…'). Wird gelesen, nie ausgeführt.
function ausGenius(js) {
  const m = js.match(/JSON\.parse\('((?:\\[\s\S]|[^'\\])*)'\)/);
  if (!m) return null;
  const html = JSON.parse(m[1].replace(/\\([\s\S])/g, (_, c) => (c === 'n' ? '\n' : c)));
  const koerper = html.match(/rg_embed_body[^>]*>([\s\S]*?)<\/div>/)?.[1];
  if (!koerper) return null;
  const zeichen = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
  return ausText(koerper.replace(/\n/g, '').replace(/<br\s*\/?>/gi, '\n').replace(/<\/p>/gi, '\n\n').replace(/<[^>]+>/g, '')
    .replace(/&(?:#(x?)([0-9a-f]+)|(\w+));/gi, (alles, hex, zahl, name) => (zahl ? String.fromCodePoint(parseInt(zahl, hex ? 16 : 10)) : zeichen[name] ?? alles)));
}

// Wort-Zeiten an Spotifys eigene Zeilen angleichen; null, wenn sie zu einer anderen Fassung gehören
function gleicheAn(fein, grob) {
  const erste = l => { const k = new Map(); for (const z of l.zeilen) { const n = vergleichbar(z.text).slice(0, 20); if (!k.has(n)) k.set(n, z.t0); } return k; };
  const a = erste(fein), b = erste(grob);
  const d = [...a].filter(([k]) => b.has(k)).map(([k, t]) => b.get(k) - t).sort((x, y) => x - y);
  if (d.length < 4) return fein;
  const mitte = d[d.length >> 1];
  if (d.filter(x => Math.abs(x - mitte) < 900).length < d.length * 0.6) return null;
  if (Math.abs(mitte) < 250) return fein;
  const v = x => ({ ...x, t0: x.t0 + mitte, t1: x.t1 + mitte });
  return { ...fein, zeilen: fein.zeilen.map(z => ({ ...v(z), worte: z.worte.map(v) })) };
}

const NAMEN = { spotify: 'Spotify', lrclib: 'LRCLIB', lrcred: 'lrc.red', genius: 'Genius' };
const passt = (l, titel, kuenstler, sekunden) => kernTitel(titel) === kernTitel(l.titel)
  // Lokale Dateien haben oft keinen Interpreten, dann muss die Länge genauer stimmen
  && (!l.kuenstler.length || l.kuenstler.some(k => ` ${vergleichbar(kuenstler)} `.includes(` ${vergleichbar(k)} `))) && Math.abs(sekunden - l.dauer / 1000) <= (l.kuenstler.length ? 4 : 2);
const QUELLEN = {
  async spotify(l) {
    if (!l.uri.startsWith('spotify:track:')) return null;
    const r = await hole(`https://spclient.wg.spotify.com/color-lyrics/v2/track/${l.id}?format=json&vocalRemoval=false&market=from_token`,
      { headers: { authorization: `Bearer ${await token()}`, 'app-platform': 'WebPlayer', accept: 'application/json' } });
    const { lyrics } = await r.json();
    if (!lyrics?.lines?.length) return null;
    if (lyrics.syncType === 'UNSYNCED') return ausText(lyrics.lines.map(z => z.words).join('\n'));
    return fertig('zeile', lyrics.lines.map(z => ({ t0: +z.startTimeMs, t1: +z.endTimeMs, text: z.words })), l.dauer);
  },
  async lrclib(l) {
    const von = l.kuenstler[0], frage = new URLSearchParams({ track_name: l.titel, ...(von && { artist_name: von }) });
    let d = von && await hole(`https://lrclib.net/api/get?${frage}&album_name=${encodeURIComponent(l.album)}&duration=${Math.round(l.dauer / 1000)}`).then(r => r.json()).catch(() => null);
    if (!d) {
      const liste = await hole(`https://lrclib.net/api/search?${frage}`).then(r => r.json());
      d = liste.filter(x => passt(l, x.trackName, x.artistName, x.duration)).sort((a, b) => !!b.syncedLyrics - !!a.syncedLyrics)[0];
    }
    if (!d) return null;
    if (d.instrumental) return { art: 'instrumental', zeilen: [] };
    return (d.lyricsfile && ausLyricsfile(d.lyricsfile, l.dauer)) || (d.syncedLyrics && ausLrc(d.syncedLyrics, l.dauer)) || (d.plainLyrics && ausText(d.plainLyrics)) || null;
  },
  async lrcred(l) {
    const { hits = [] } = await hole(`https://lrc.red/search.json?q=${encodeURIComponent(`${l.titel} ${l.kuenstler[0] || ''}`)}`).then(r => r.json());
    const h = hits.filter(x => passt(l, x.title, x.artist, x.duration)).sort((a, b) => (vergleichbar(b.album) === vergleichbar(l.album)) - (vergleichbar(a.album) === vergleichbar(l.album)))[0];
    return h ? ausLyricsfile(await hole(`https://lrc.red/s/${encodeURIComponent(h.isrc)}.lyricsfile.yaml`).then(r => r.text()), l.dauer) : null;
  },
  // Offizieller Weg: Suche über die Genius-API (eigener kostenloser Schlüssel), Text über das Einbett-Skript
  async genius(l) {
    if (!E.geniusSchluessel || !l.kuenstler.length) return null; // ohne Interpret und Länge wäre es geraten
    const frage = new URLSearchParams({ q: `${kernTitel(l.titel)} ${l.kuenstler[0] || ''}`, access_token: E.geniusSchluessel });
    const { response } = await hole(`https://api.genius.com/search?${frage}`).then(r => r.json());
    const name = vergleichbar(l.kuenstler[0]);
    const h = response.hits.map(x => x.result).find(x => kernTitel(x.title) === kernTitel(l.titel) && vergleichbar(x.primary_artist?.name + ' ' + (x.artist_names || '')).includes(name));
    return h ? ausGenius(await hole(`https://genius.com/songs/${h.id}/embed.js`).then(r => r.text())) : null;
  },
};
const RANG = { wort: 4, zeile: 3, instrumental: 2, ohne: 1 };
const lyricsLager = new Map();
async function sucheLyrics(l) {
  let gestoert = false;
  const frage = name => (E[name] ? QUELLEN[name](l).then(r => r && { ...r, quelle: NAMEN[name] }) : Promise.resolve(null))
    .catch(e => { console.debug('[Glasklang]', NAMEN[name], e.message); gestoert ||= !e.message.startsWith('404'); return null; });
  const [sp, lib, red] = await Promise.all([frage('spotify'), frage('lrclib'), frage('lrcred')]);
  const wahl = [sp, ...[lib, red].map(x => (x?.art === 'wort' && sp?.art === 'zeile' ? gleicheAn(x, sp) : x))].filter(Boolean).sort((a, b) => RANG[b.art] - RANG[a.art]);
  if (wahl[0] && wahl[0].art !== 'ohne') return wahl[0];
  const r = (await frage('genius')) || wahl[0] || null;
  if (!r && gestoert) throw new Error('Lyrics-Dienste antworten gerade nicht');
  return r;
}
function lyricsFuer(l) {
  if (!l?.istLied) return Promise.resolve(null);
  if (!lyricsLager.has(l.uri)) {
    const p = sucheLyrics(l);
    p.catch(() => lyricsLager.delete(l.uri)); // Ausfall nicht als "keine Lyrics" merken
    lyricsLager.set(l.uri, p);
    if (lyricsLager.size > 60) lyricsLager.delete(lyricsLager.keys().next().value);
  }
  return lyricsLager.get(l.uri);
}
