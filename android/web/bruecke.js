// Spielt Spicetify, damit die Anzeige am Handy unverändert läuft. Daten und Befehle gehen über Androids Mediensteuerung (Anzeige.java).
const Spicetify = (() => {
  const horcher = {}, melde = n => (horcher[n] || []).forEach(f => f());
  const z = { item: null, spielt: false, ms: 0, seit: 0, tempo: 1, dauer: 0 };
  window.gkZustand = n => { // von Java: { lied: {…}|null, spielt, ms, tempo }
    z.spielt = n.spielt; z.ms = n.ms; z.tempo = n.tempo || 1; z.seit = performance.now(); z.dauer = n.lied?.dauer || 0;
    const l = n.lied, uri = l && (l.id.startsWith('spotify:') ? l.id : `spotify:track:${l.titel}|${l.wer}`);
    z.item = l && { uri, name: l.titel, artists: l.wer.split(/, | & /).map(name => ({ name })), album: { name: l.album }, duration: { milliseconds: l.dauer }, images: [{ url: l.bild }] };
    melde('songchange'); melde('onplaypause');
  };
  const Player = {
    origin: { _state: z }, get data() { return { item: z.item }; },
    getProgress: () => Math.min(z.ms + (z.spielt ? (performance.now() - z.seit) * z.tempo : 0), z.dauer || Infinity),
    getDuration: () => z.dauer, isPlaying: () => z.spielt,
    seek(ms) { z.ms = ms; z.seit = performance.now(); Handy.befehl('stelle', Math.round(ms)); },
    togglePlay: () => Handy.befehl(z.spielt ? 'pause' : 'spiele', 0), next: () => Handy.befehl('weiter', 0), back: () => Handy.befehl('zurueck', 0),
    addEventListener: (n, f) => (horcher[n] ??= []).push(f),
  };
  return { Player, LocalStorage: { get: k => localStorage.getItem(k), set: (k, v) => localStorage.setItem(k, v) }, getAudioData: async () => null, showNotification: t => Handy.hinweis(t) };
})();
