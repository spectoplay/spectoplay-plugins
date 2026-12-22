/// <reference path="../../types/music.d.ts" />

// Music Showcase: everything a music plugin can hand the app, each drawn the
// app's way — docs/music-api.md. Nothing is asked of any service: the
// catalogue is written out here, and the music is free to play and keep.
// Read it while writing your own plugin: a real one does the same, only
// with fetch to its service where this one reads its lists.
//
// The music:
// - the soundtracks of two Blender open movies, on Blender's own server —
//   Elephants Dream by Jan Morgenstern (CC BY) and Tears of Steel by Joram
//   Letwory (CC BY-ND 3.0, «(C) Joram Letwory - www.tearsofsteel.org»);
// - SoundHelix's example songs by T. Schürger, which «you may use in any
//   way you like» with credit to SoundHelix and the artist.
// The covers: the films' own stills from the Blender Studio's pages, and
// photos from Lorem Picsum (Unsplash's licence) for SoundHelix's.
//
// Pick hosts that answer fast: the app's proxy gives up on a server that
// takes more than 15 seconds to connect, and a host that rate-limits a page
// of covers at once (HTTP 429) leaves the screen without pictures.
//
// On it: a row of tracks, a list that goes on as it scrolls, playlists with
// «All», round artists, small and large picks, radio from a track and from a
// genre, suggestions, search that goes on by its cursor, with artists and
// playlists over it and a «Playlists» tab, `match`, and two tracks that fail
// on purpose — `unavailable` and `not_found`. The word «error» in search
// answers `rate_limited`.
//
// Lengths and sizes are the files' own, read from them 2026-12-01.

const BLENDER = 'https://download.blender.org/';
const STUDIO = 'https://studio.blender.org/files/public/thumbnail/';
const HELIX = 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-';

/// A Lorem Picsum photo by its id, square.
const photo = (id) => 'https://picsum.photos/id/' + id + '/600/600';

/// The films' stills.
const STILLS = {
  ed: [
    STUDIO + '04/77/0477dfea1d88a94ba1a75f99f433b8f6_m.webp',
    STUDIO + 'f6/d6/f6d66663d511c54caa25595e189768f77ebab3a9_m.webp',
    STUDIO + '63/16/63168cef9ce12a9613cafc9a6732095e6bb6baa1_m.webp',
  ],
  tos: [STUDIO + '3c/83/3c833d978e7de4b58eaa1a12be541664_m.webp', STUDIO + '0d/4b/0d4beb382f57cec10fa3e54c13c5c02e24e53f02_m.webp'],
};

/// What a genre is called, the words search knows it by, and its colour.
const GENRES = {
  cinematic: { title: 'Cinematic', words: ['soundtrack', 'film', 'score'], color: '#1D4ED8' },
  ambient: { title: 'Ambient', words: ['calm'], color: '#0F766E' },
  electronic: { title: 'Electronic', words: ['synth'], color: '#6D28D9' },
  chill: { title: 'Chill-out', words: ['chill', 'lounge'], color: '#B45309' },
};

/// Who plays, with a picture for their round face.
const ARTISTS = {
  morgenstern: { name: 'Jan Morgenstern', picture: BLENDER + 'ED/cover.jpg' },
  letwory: { name: 'Joram Letwory', picture: STILLS.tos[0] },
  schurger: { name: 'T. Schürger', picture: photo(39) },
};

const portrait = (artist) => ARTISTS[artist].picture;

/// Every track: id, title, artist, album, genre, seconds, bytes, file, cover.
const TRACKS = [
  ...[
    ['The Wires', 75, 1810560, '1-TheWires', 'cinematic'],
    ['Typewriter Dance', 71, 1695872, '2-TypewriterDance', 'cinematic'],
    ['The Safest Place', 45, 1085568, '3-TheSafestPlace', 'ambient'],
    ['Emo Creates', 60, 1450112, '4-EmoCreates', 'cinematic'],
    ['End Title', 91, 2193536, '5-EndTitle', 'cinematic'],
    ['Teaser Music', 75, 1798272, '6-TeaserMusic', 'cinematic'],
    ['Ambience', 110, 2633856, '7-Ambience', 'ambient'],
  ].map(([title, duration, size, file, genre], at) => ({
    id: 'ed-' + (at + 1),
    title,
    artist: 'morgenstern',
    album: 'Elephants Dream',
    genre,
    duration,
    size,
    url: BLENDER + 'ED/' + file + '.mp3',
    artwork: STILLS.ed[at % STILLS.ed.length],
  })),
  ...[
    ['40 Years Later', 31, 1246480, '01%2040%20years%20later', 'ambient'],
    ['The Dome', 311, 12446741, '02%20The%20dome', 'cinematic'],
    ['The Battle', 123, 4926611, '03%20The%20battle', 'cinematic'],
    ['End Credits', 103, 4126219, '04%20End%20credits', 'cinematic'],
  ].map(([title, duration, size, file, genre], at) => ({
    id: 'tos-' + (at + 1),
    title,
    artist: 'letwory',
    album: 'Tears of Steel',
    genre,
    duration,
    size,
    url: BLENDER + 'demo/movies/ToS/Tears-Of-Steel-OST/' + file + '.mp3',
    artwork: STILLS.tos[at % STILLS.tos.length],
  })),
  ...[
    [373, 8945229, 39],
    [426, 10222911, 53],
    [344, 8258104, 104],
    [303, 7260626, 110],
    [354, 8495068, 65],
    [280, 6711427, 82],
    [421, 10095020, 83],
    [325, 7807352, 96],
    [389, 9344585, 106],
    [527, 12657318, 57],
    [551, 13225325, 58],
    [514, 12328191, 22],
    [470, 11281203, 29],
    [516, 12389004, 15],
    [438, 10513848, 54],
    [483, 11602841, 76],
    [676, 21627018, 64],
  ].map(([duration, size, cover], at) => ({
    id: 'sh-' + (at + 1),
    title: at === 7 ? 'Spy vs. Spy (Chill-out Acid Squeeze Mix)' : 'SoundHelix Song ' + (at + 1),
    artist: 'schurger',
    album: 'SoundHelix',
    genre: at < 9 ? 'electronic' : 'chill',
    duration,
    size,
    url: HELIX + (at + 1) + '.mp3',
    artwork: photo(cover),
  })),
];

/// Two that fail on purpose: what the app does with each is §4.
const BROKEN = [
  { id: 'broken-unavailable', title: 'Won’t play: unavailable', code: 'unavailable', message: 'unavailable on purpose' },
  { id: 'broken-gone', title: 'Won’t play: not_found', code: 'not_found', message: 'removed on purpose' },
];

const byId = new Map(TRACKS.map((t) => [t.id, t]));

function track(t) {
  return {
    id: t.id,
    title: t.title,
    artists: [ARTISTS[t.artist].name],
    album: t.album,
    duration: t.duration,
    artwork: t.artwork,
    uploader: null,
  };
}

const brokenTrack = (b) => ({ id: b.id, title: b.title, artists: ['Showcase'], album: null, duration: 60, artwork: null, uploader: null });

/// «12 tracks», «1 track».
const tracksWord = (n) => n + (n === 1 ? ' track' : ' tracks');

// --- playlists -----------------------------------------------------------------

/// The playlists, each a rule for which tracks are in it. Two have only a
/// colour, the rest a picture: both ways a card can look.
const LISTS = [
  { key: 'night', title: 'Late Night Drive', artwork: photo(110), has: (t) => t.genre === 'electronic' },
  { key: 'focus', title: 'Deep Focus', artwork: photo(42), has: (t) => t.genre === 'chill' || t.genre === 'ambient' },
  { key: 'film', title: 'Film Scores', artwork: STILLS.tos[0], has: (t) => t.genre === 'cinematic' },
  { key: 'coffee', title: 'Morning Coffee', artwork: photo(49), has: (t) => t.genre === 'chill' && t.duration < 500 },
  { key: 'long', title: 'Long Plays', color: '#6D28D9', has: (t) => t.duration >= 450 },
  { key: 'short', title: 'Short & Sweet', color: '#B45309', has: (t) => t.duration < 100 },
  { key: 'dream', title: 'Dreamscapes', artwork: STILLS.ed[0], has: (t) => t.album === 'Elephants Dream' || t.genre === 'ambient' },
  { key: 'calm', title: 'Calm', artwork: photo(100), has: (t) => t.genre === 'ambient' || (t.genre === 'chill' && t.duration < 450) },
];

function collection(list) {
  return {
    id: 'list:' + list.key,
    title: list.title,
    subtitle: tracksWord(TRACKS.filter(list.has).length),
    artwork: list.artwork || null,
    color: list.color || null,
  };
}

function artistCard(key) {
  return {
    id: 'artist:' + key,
    title: ARTISTS[key].name,
    subtitle: tracksWord(TRACKS.filter((t) => t.artist === key).length),
    artwork: portrait(key),
    color: null,
  };
}

/// The tracks a playlist's id stands for, and its title; null when there is
/// no such playlist.
function listOf(id) {
  const [kind, key] = String(id).split(':');
  if (id === 'all') return { title: 'All Tracks', tracks: TRACKS };
  if (id === 'new') return { title: 'New', tracks: NEW.map((i) => byId.get(i)) };
  if (kind === 'genre' && GENRES[key]) return { title: GENRES[key].title, tracks: TRACKS.filter((t) => t.genre === key) };
  if (kind === 'artist' && ARTISTS[key]) return { title: ARTISTS[key].name, tracks: TRACKS.filter((t) => t.artist === key) };
  const list = kind === 'list' && LISTS.find((l) => l.key === key);
  if (list) return { title: list.title, tracks: TRACKS.filter(list.has) };
  return null;
}

/// [count] of [items] from the cursor on, and the cursor after them.
function pageOf(items, cursor, count) {
  const from = Number(cursor) || 0;
  const upto = from + count;
  return { items: items.slice(from, upto), cursor: upto < items.length ? String(upto) : null };
}

// --- radio -----------------------------------------------------------------------

/// The same order for the same seed, every time: a radio goes on the same
/// way when its cursor comes back.
function shuffled(items, seed) {
  let state = 0;
  for (const ch of seed) state = (state * 31 + ch.charCodeAt(0)) >>> 0;
  const random = () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
  const out = items.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/// No artist twice in a row, where another can go between.
function spread(items) {
  const out = [];
  const rest = items.slice();
  while (rest.length) {
    const last = out[out.length - 1];
    const at = rest.findIndex((t) => !last || t.artist !== last.artist);
    out.push(rest.splice(at < 0 ? 0 : at, 1)[0]);
  }
  return out;
}

const RADIO_PAGE = 10;

// --- search ----------------------------------------------------------------------

const words = (text) => String(text || '').toLowerCase().split(/\s+/).filter(Boolean);

/// What a track can be found by: its name, its artist, its album, its
/// genre's name and the genre's other words.
function haystack(t) {
  const genre = GENRES[t.genre];
  return [t.title, ARTISTS[t.artist].name, t.album, genre.title, ...genre.words].join(' ').toLowerCase();
}

const fits = (text, query) => words(query).every((w) => text.includes(w));

const SEARCH_PAGE = 10;

/// Tracks that look like [record] most, best first.
function closest(record) {
  const title = String(record.title || '').toLowerCase();
  const artist = String(record.artist || '').toLowerCase();
  const scored = TRACKS.map((t) => {
    const name = t.title.toLowerCase();
    let score = name === title ? 4 : title && (name.includes(title) || title.includes(name)) ? 2 : 0;
    // The artist and the length only choose among names that fit.
    if (score && artist && ARTISTS[t.artist].name.toLowerCase().includes(artist)) score += 2;
    if (score && record.duration && Math.abs(record.duration - t.duration) <= 3) score += 1;
    return { t, score };
  });
  return scored
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 5)
    .map((s) => track(s.t));
}

// --- home ----------------------------------------------------------------------------

/// «New»: a few of each, so the row has the films' stills and the photos.
const NEW = ['tos-2', 'sh-8', 'ed-1', 'sh-3', 'tos-3', 'sh-6', 'ed-2', 'sh-4'];

/// How many playlists the row shows; the rest are behind «All».
const LISTS_ON_HOME = 4;

const MOODS = ['focus', 'night', 'calm', 'film'];

/** @returns {Section[]} */
function home() {
  return [
    { type: 'tracks', title: 'New', items: NEW.map((id) => track(byId.get(id))), more: { playlist: 'new' } },
    {
      type: 'picks',
      title: 'Genres',
      size: 'compact',
      items: Object.entries(GENRES).map(([key, g]) => ({
        title: g.title,
        color: g.color,
        open: { radio: 'genre:' + key, title: g.title + ' Radio' },
      })),
    },
    { type: 'artists', title: 'Artists', items: Object.keys(ARTISTS).map(artistCard) },
    {
      type: 'playlists',
      title: 'Collections',
      items: LISTS.slice(0, LISTS_ON_HOME).map(collection),
      more: { page: String(LISTS_ON_HOME) },
    },
    {
      type: 'picks',
      title: 'Moods',
      size: 'large',
      items: MOODS.map((key) => {
        const list = LISTS.find((l) => l.key === key);
        return { title: list.title, color: list.color || null, artwork: list.artwork || null, open: { playlist: 'list:' + key } };
      }),
    },
    {
      type: 'tracks',
      title: 'All Tracks',
      layout: 'list',
      ...pageOf(TRACKS.map(track), null, SEARCH_PAGE),
      more: { playlist: 'all' },
    },
    { type: 'tracks', title: 'Errors on Purpose', items: BROKEN.map(brokenTrack) },
  ];
}

// --- the contract ------------------------------------------------------------------

function fail(code, message) {
  return Object.assign(new Error(message), { code });
}

globalThis.source = {
  /// Nothing to open: no session, and one language.
  async open() {
    return { ok: true };
  },

  async home() {
    return { sections: home() };
  },

  /// The playlists past the row's, four at a time.
  async sectionPage(cursor) {
    return pageOf(LISTS.map(collection), cursor, LISTS_ON_HOME);
  },

  /// A genre, an artist, a playlist, «New» or «All Tracks», by its id.
  async playlist(id, options) {
    const list = listOf(id);
    if (!list) throw fail('not_found', 'no such playlist: ' + id);
    return { title: list.title, ...pageOf(list.tracks.map(track), options && options.cursor, id === 'all' ? SEARCH_PAGE : 20) };
  },

  /// Around a track — its genre, it left out — or around a genre from
  /// «Genres». It never ends: each cursor is the next handful, shuffled anew.
  async radio(seed, options) {
    const round = Number(options && options.cursor) || 0;
    const [kind, key] = String(seed).split(':');
    let pool;
    let title;
    let subject;
    if (kind === 'genre' && GENRES[key]) {
      pool = TRACKS.filter((t) => t.genre === key);
      title = GENRES[key].title + ' Radio';
      subject = GENRES[key].title;
    } else {
      const from = byId.get(seed);
      if (!from) throw fail('no_radio', 'this track has no radio: ' + seed);
      pool = TRACKS.filter((t) => t.genre === from.genre && t.id !== from.id);
      title = 'Like “' + from.title + '”';
      subject = ARTISTS[from.artist].name;
    }
    // A handful never holds a track twice: a genre of eight gives eight, and
    // every round is the whole of it shuffled anew.
    const laps = Math.ceil(pool.length / RADIO_PAGE);
    const size = Math.ceil(pool.length / laps);
    const order = spread(shuffled(pool, seed + '#' + Math.floor(round / laps)));
    const from = (round % laps) * size;
    const items = order.slice(from, from + size).map(track);
    return { title, subject, items, cursor: String(round + 1) };
  },

  /// Tracks whose name, artist, album or genre has every word; on the first
  /// page the artists and playlists that fit, over them. With `playlists`,
  /// the playlists alone, for the «Playlists» tab.
  async search(query, options) {
    if (words(query).includes('error')) throw fail('rate_limited', 'on purpose: «error» in search');

    const lists = LISTS.filter((l) => fits(l.title.toLowerCase(), query) || TRACKS.filter(l.has).some((t) => fits(haystack(t), query)));
    if (options && options.playlists) {
      return { items: [], sections: [{ type: 'playlists', title: 'Playlists', items: lists.map(collection) }], cursor: null };
    }

    const found = TRACKS.filter((t) => fits(haystack(t), query)).map(track);
    const page = pageOf(found, options && options.cursor, SEARCH_PAGE);
    if (options && options.cursor) return page;

    const artists = Object.keys(ARTISTS).filter((key) => fits(ARTISTS[key].name.toLowerCase(), query));
    const sections = [];
    if (artists.length) sections.push({ type: 'artists', title: 'Artists', items: artists.map(artistCard) });
    if (lists.length) sections.push({ type: 'playlists', title: 'Playlists', items: lists.slice(0, 6).map(collection) });
    return { ...page, sections };
  },

  /// Artists and genres first, then track names, eight at most.
  async suggest(query) {
    const q = String(query || '').toLowerCase().trim();
    if (!q) return { suggestions: [] };
    const starts = (text) => text.toLowerCase().split(/\s+/).some((w) => w.startsWith(q)) || text.toLowerCase().startsWith(q);
    const out = [
      ...Object.values(ARTISTS)
        .filter((a) => starts(a.name))
        .map((a) => ({ text: a.name, note: 'Artist' })),
      ...Object.values(GENRES)
        .filter((g) => starts(g.title))
        .map((g) => ({ text: g.title, note: 'Genre' })),
      ...TRACKS.filter((t) => starts(t.title)).map((t) => ({ text: t.title, note: ARTISTS[t.artist].name })),
    ];
    return { suggestions: out.slice(0, 8) };
  },

  async match(record) {
    return { tracks: closest(record || {}) };
  },

  /// The file itself. Neither server's addresses expire.
  async stream(id) {
    const broken = BROKEN.find((b) => b.id === id);
    if (broken) throw fail(broken.code, broken.message);
    const t = byId.get(id);
    if (!t) throw fail('not_found', 'no such track: ' + id);
    return {
      track: track(t),
      formats: [{ url: t.url, mime: 'audio/mpeg', bitrate: null, size: t.size, init: null, index: null, headers: {} }],
      expires: null,
    };
  },

  /// capabilities.download: these tracks may be kept — the same file that
  /// plays. A service whose music may not be kept leaves this out, and the
  /// app shows no «Download».
  async download(id) {
    return this.stream(id);
  },
};
