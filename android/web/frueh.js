// Läuft vor Spotifys eigenem Code: Androids WebView kennt keine Mediensteuerung, der Webplayer meldet Lied und Tasten aber genau dort
(() => {
  if (window.gkFrueh) return;
  const tun = {}, zugang = {};
  window.gkFrueh = { tun, zugang };
  window.MediaMetadata = class { constructor(d) { Object.assign(this, { title: '', artist: '', album: '', artwork: [] }, d); } };
  Object.defineProperty(navigator, 'mediaSession', { configurable: true, value: { metadata: null, playbackState: 'none', setPositionState() {}, setActionHandler(name, f) { if (f) tun[name] = f; else delete tun[name]; } } });
  // Den Zugang der angemeldeten Seite mitlesen, für Bibliothek, Lyrics und Canvas. Er geht nur an Spotify zurück.
  const alt = window.fetch;
  window.fetch = function (ziel, opt) {
    try {
      const k = new Headers(opt?.headers || (ziel instanceof Request ? ziel.headers : undefined));
      if (k.get('authorization') && /(^|\.)spotify\.com$/.test(new URL(ziel.url || ziel, location).hostname)) for (const n of ['authorization', 'client-token']) if (k.get(n)) zugang[n] = k.get(n);
    } catch { /* fremde Aufrufformen gehen uns nichts an */ }
    return alt.apply(this, arguments);
  };
})();
