// Spielt Spicetify, damit Lyrics-Anzeige und Einstellungen vom PC unverändert laufen. Dahinter steht spieler.js.
const Spicetify = {
  Player: {
    origin: { _state: {} }, get data() { return { item: spieler.item, nextItems: spieler.naechste ? [spieler.naechste] : [] }; },
    getProgress: () => spieler.stelle(), getDuration: () => spieler.dauer, isPlaying: () => spieler.spielt,
    seek: ms => spieler.tue('stelle', Math.round(ms)), togglePlay: () => spieler.tue(spieler.spielt ? 'pause' : 'spiele'), next: () => spieler.tue('weiter'), back: () => spieler.tue('zurueck'),
  },
  LocalStorage: { get: k => localStorage.getItem(k), set: (k, v) => localStorage.setItem(k, v) },
  Platform: { AuthorizationAPI: { getState: async () => ({ token: { accessToken: (await holeZugang()).auth.replace('Bearer ', '') } }) } },
  GraphQL: { Definitions: { canvas: 'canvas' }, Request: async (name, v) => ({ data: await frage(name, v) }) },
  getAudioData: uri => dienst(`audio-attributes/v1/audio-analysis/${uri.split(':')[2]}?format=json`),
  showNotification: t => melde(t),
};
