/// <reference path="../../types/video.d.ts" />

// Video Showcase: every kind of section a video plugin can hand the app,
// each drawn the app's way — docs/video-api.md and
// schemas/video-sections.schema.json. Nothing is asked of any service: the
// pages are written out here, and the videos are the Blender Foundation's
// open films, with pictures out of the films themselves. Read it while
// writing your own plugin: every pair of layout and shape is on it.

/// The videos, each with what plays it, and pictures out of the film itself
/// — stills from the Blender Studio's own pages — so a card shows what
/// plays. Plain files on Blender's own server, not streams in pieces: the
/// app takes the frame over the line of time out of a plain file itself,
/// and the server answers a frame in about a second. Checked 2026-10-31: all
/// answer.
///
/// The pictures came from Wikimedia Commons until 2026-12-01, which answers
/// a phone asking for a page of them at once with 429 for ten minutes.
const STUDIO = 'https://studio.blender.org/files/public/thumbnail/';
const BLENDER = 'https://download.blender.org/';

const CLIPS = [
  {
    id: 'tos',
    title: 'Tears of Steel',
    channel: 'Blender Foundation',
    duration: 734,
    about: 'The Blender Foundation’s 2012 science fiction short, live action with computer graphics: a future Amsterdam, robots, and one attempt to undo a mistake of the past.',
    stills: ['3c/83/3c833d978e7de4b58eaa1a12be541664_m.webp', '0d/4b/0d4beb382f57cec10fa3e54c13c5c02e24e53f02_m.webp'],
    poster: '3c/83/3c833d978e7de4b58eaa1a12be541664_m.webp',
    formats: [{ kind: 'muxed', url: BLENDER + 'demo/movies/ToS/tears_of_steel_720p.mov', height: 720, mime: 'video/quicktime' }],
  },
  {
    id: 'ed',
    title: 'Elephants Dream',
    channel: 'Blender Foundation',
    duration: 658,
    about: 'The Blender Foundation’s first open movie (2006): old Proog leads young Emo through the endless Machine, sure that he knows how it works.',
    stills: ['04/77/0477dfea1d88a94ba1a75f99f433b8f6_m.webp', 'f6/d6/f6d66663d511c54caa25595e189768f77ebab3a9_m.webp'],
    poster: 'f6/d6/f6d66663d511c54caa25595e189768f77ebab3a9_m.webp',
    formats: [
      { kind: 'muxed', url: BLENDER + 'ED/elephantsdream-1024-h264-st-aac.mov', height: 576, mime: 'video/quicktime' },
      { kind: 'muxed', url: BLENDER + 'ED/elephantsdream-480-h264-st-aac.mov', height: 270, mime: 'video/quicktime' },
    ],
  },
  {
    id: 'sintel',
    title: 'Sintel — Trailer',
    channel: 'Blender Foundation',
    duration: 52,
    about: 'The trailer of Sintel, the Blender Foundation’s third open movie (2010): a girl searches for the baby dragon she once nursed back to health.',
    stills: ['03/f7/03f7b0d15c55b428680d4c6bb313f742_m.webp', '47/a9/47a954682dbd4f064da7e78ad6c2d32f044a3e85_m.webp'],
    poster: '03/f7/03f7b0d15c55b428680d4c6bb313f742_m.webp',
    formats: [
      { kind: 'muxed', url: BLENDER + 'durian/trailer/sintel_trailer-1080p.mp4', height: 1080, mime: 'video/mp4' },
      { kind: 'muxed', url: BLENDER + 'durian/trailer/sintel_trailer-720p.mp4', height: 720, mime: 'video/mp4' },
      { kind: 'muxed', url: BLENDER + 'durian/trailer/sintel_trailer-480p.mp4', height: 480, mime: 'video/mp4' },
    ],
  },
];

/// The picture of the [at]th video: a still of its film — the copies of
/// one film go round its stills — or the film's poster for a poster card.
/// The same video has the same picture wherever it is shown.
function picture(at, poster) {
  const clip = CLIPS[at % CLIPS.length];
  if (poster) return STUDIO + clip.poster;
  return STUDIO + clip.stills[Math.floor(at / CLIPS.length) % clip.stills.length];
}

/// One of [CLIPS] as the contract's Video. The films go round: the [at]th
/// is a scene of one of them — its still is the picture and its number is
/// in the name, so a long list is still a list of things that play, each
/// looking like what it is.
///
/// [mark] goes on the end of the id for what the video's page is to know
/// about where it was found: `jam` — it has a Jam.
function video(at, poster, mark) {
  const clip = CLIPS[at % CLIPS.length];
  const scene = (Math.floor(at / CLIPS.length) % clip.stills.length) + 1;
  return {
    id: clip.id + ':' + at + (mark ? ':' + mark : ''),
    title: scene === 1 ? clip.title : clip.title + ' · Scene ' + scene,
    channel: clip.channel,
    duration: clip.duration,
    artwork: picture(at, poster),
    views: String(1000 * (at + 3) * (at + 7)),
    published: new Date(Date.UTC(2026, 9, 1) - at * 86400000).toISOString(),
    live: false,
  };
}

const videos = (from, count, poster, mark) =>
  Array.from({ length: count }, (_, i) => video(from + i, poster, mark));

/// What a playlist is about, and so which films are in it: its name says
/// what plays in it.
const THEMES = [
  { key: 'all', title: 'Blender Open Movies', films: ['tos', 'ed', 'sintel'] },
  { key: 'tos', title: 'Tears of Steel', films: ['tos'] },
  { key: 'ed', title: 'Elephants Dream', films: ['ed'] },
  { key: 'sintel', title: 'Sintel', films: ['sintel'] },
  { key: 'anim', title: 'Blender Animation', films: ['ed', 'sintel'] },
];

/// The places of [count] videos of the theme [key], from [start] on.
function placesOf(key, start, count) {
  const films = (THEMES.find((theme) => theme.key === key) || THEMES[0]).films;
  const out = [];
  for (let at = start; out.length < count; at++) {
    if (films.includes(CLIPS[at % CLIPS.length].id)) out.push(at);
  }
  return out;
}

/// A playlist's id: its theme, where its videos start and how many there
/// are — `list:tos:300:12`.
const listId = (key, start, count) => 'list:' + key + ':' + start + ':' + count;

function parseList(id) {
  const [, key, start, count] = String(id).split(':');
  return { key, start: Number(start) || 0, count: Number(count) || 6 };
}

/// A playlist card; [playlist] opens it as so many videos of its theme, its
/// cover the picture of the first of them, as on YouTube.
function collection(at, poster) {
  const theme = THEMES[at % THEMES.length];
  const start = 300 + at * 7;
  const count = 4 + ((at * 5) % 23);
  return {
    id: listId(theme.key, start, count),
    title: theme.title,
    subtitle: String(count),
    artwork: picture(placesOf(theme.key, start, 1)[0], poster),
  };
}

const collections = (from, count, poster) => Array.from({ length: count }, (_, i) => collection(from + i, poster));

// --- the pages -----------------------------------------------------------------

/// What each pair is called: names a service would give its shelves, so
/// that a screenshot reads as an app, not as a table of layouts.
const NAMES = {
  videos: {
    'row wide': 'Trending',
    'row poster': 'Featured',
    'list wide': 'Recommended',
    'list poster': 'Recently Added',
    'grid wide': 'Popular This Week',
    'grid poster': 'Top Picks',
  },
  playlists: {
    'row wide': 'Collections',
    'row poster': 'Series',
    'list wide': 'Staff Picks',
    'list poster': 'Made for You',
    'grid wide': 'Your Playlists',
    'grid poster': 'Binge-worthy',
  },
};

/// Every pair, for [type]: a row, a list and a grid, each wide and poster.
function everyPair(type) {
  const make = type === 'videos' ? videos : collections;
  const kind = type === 'videos' ? 'videos' : 'playlists';
  const out = [];
  for (const layout of ['row', 'list', 'grid']) {
    for (const shape of ['wide', 'poster']) {
      const name = NAMES[kind][layout + ' ' + shape];
      // Only the videos of the wide list («Recommended») have a Jam: the
      // one place to see it first in «Up next», and the rest of the page
      // without.
      const mark = type === 'videos' && layout === 'list' && shape === 'wide' ? 'jam' : undefined;
      out.push({ type, title: name, layout, shape, items: make(out.length * 10, layout === 'row' ? 8 : 4, shape === 'poster', mark) });
    }
  }
  return out;
}

/// «Filters»: a row of filters over a grid of posters, and lower down a
/// second row over a list of its own — each replaces only what is under it.
const FILTERS = {
  top: [
    { id: 'top:all', title: 'All' },
    { id: 'top:short', title: 'Short' },
    { id: 'top:long', title: 'Long' },
  ],
  low: [
    { id: 'low:new', title: 'New' },
    { id: 'low:popular', title: 'Popular' },
  ],
};

function filterRow(row, chosen) {
  return {
    type: 'filters',
    title: '',
    items: FILTERS[row].map((f) => ({ id: f.id, title: f.title, selected: f.id === chosen })),
  };
}

/// What the filter [id] shows under its row.
function filtered(id) {
  const seed = { 'top:all': 0, 'top:short': 20, 'top:long': 40, 'low:new': 60, 'low:popular': 80 }[id] || 0;
  if (id.startsWith('top:')) {
    return [{ type: 'playlists', title: 'Playlists', layout: 'grid', shape: 'poster', items: collections(seed, 6, true) }];
  }
  return [{ type: 'videos', title: 'Videos', layout: 'list', shape: 'wide', items: videos(seed, 3) }];
}

const TABS = [
  { id: 'videos', title: 'Videos' },
  { id: 'playlists', title: 'Playlists' },
  { id: 'filters', title: 'Filters' },
  { id: 'feed', title: 'Feed' },
];

/// How many handfuls «Feed» goes on for.
const FEED_PAGES = 5;

function page(id, options) {
  const cursor = options && options.cursor;
  const filter = options && options.filter;

  if (id === 'videos') return { sections: everyPair('videos'), cursor: null };

  if (id === 'playlists') {
    return {
      sections: [
        {
          type: 'links',
          title: 'Library',
          items: [
            { title: 'Watch later', kind: 'later', playlist: listId('tos', 700, 5) },
            { title: 'Liked videos', kind: 'liked', playlist: listId('anim', 720, 8) },
            { title: 'History', kind: 'history', playlist: listId('all', 740, 12) },
            { title: 'Saved', kind: 'link', playlist: listId('ed', 760, 3) },
          ],
        },
        ...everyPair('playlists'),
      ],
      cursor: null,
    };
  }

  if (id === 'filters') {
    // A filter tapped: its row again, the new one marked, and what it
    // shows. The app puts it in place of what is under that row only.
    if (filter) {
      const row = filter.startsWith('top:') ? 'top' : 'low';
      return { sections: [filterRow(row, filter), ...filtered(filter)], cursor: null };
    }
    return {
      sections: [
        { type: 'videos', title: 'Continue Watching', layout: 'row', items: videos(100, 6) },
        filterRow('top', 'top:all'),
        ...filtered('top:all'),
        filterRow('low', 'low:new'),
        ...filtered('low:new'),
      ],
      cursor: null,
    };
  }

  if (id === 'feed') {
    // The same list going on: each handful is added to the end of the last.
    const at = Number(cursor) || 0;
    return {
      sections: [{ type: 'videos', title: '', layout: 'list', items: videos(200 + at * 8, 8) }],
      cursor: at + 1 < FEED_PAGES ? String(at + 1) : null,
    };
  }

  return { sections: [], cursor: null };
}

// --- the contract --------------------------------------------------------------

/** An error with a code from the contract: the app decides by the code what to show. */
function fail(/** @type {ErrorCode} */ code, /** @type {string} */ message) {
  return Object.assign(new Error(message), { code });
}

globalThis.source = {
  async open() {
    return { ok: true };
  },

  async home() {
    return { tabs: TABS, ...page(TABS[0].id) };
  },

  async tab(id, options) {
    return page(id, options);
  },

  /// A playlist is so many videos of its theme, ten at a time.
  async playlist(id, options) {
    const { key, start, count } = parseList(id);
    const from = Number(options && options.cursor) || 0;
    const upto = Math.min(count, from + 10);
    return {
      title: null,
      items: placesOf(key, start, upto).slice(from).map((at) => video(at)),
      cursor: upto < count ? String(upto) : null,
    };
  },

  /// A video's page: the description and the exact figures behind «more»,
  /// the next dozen as «Up next», and — for a video of «Recommended» — a
  /// Jam of fifteen: every part of a video's page the app draws.
  async details(id) {
    const [name, number, mark] = String(id).split(':');
    const at = Number(number) || 0;
    const clip = CLIPS.find((c) => c.id === name);
    if (!clip) throw fail('not_found', 'no such video: ' + id);
    const base = video(at);
    return {
      video: {
        ...base,
        description: clip.about,
        subscribers: '128K subscribers',
        date: base.published,
        viewCount: Number(base.views),
        likes: 37 * (at + 11),
      },
      related: videos(at + 1, 12),
      // From the next video on: the Jam goes on from this one.
      jam: mark === 'jam' ? { id: listId('all', at + 1, 15), title: 'Jam · ' + clip.title } : undefined,
    };
  },

  /// The four, and their numbered copies, whose names have the words in them.
  async search(query) {
    const words = String(query || '').toLowerCase().split(/\s+/).filter(Boolean);
    const all = videos(0, 24);
    const items = words.length ? all.filter((v) => words.every((w) => v.title.toLowerCase().includes(w))) : all;
    return { items: items.length ? items : all.slice(0, 8), cursor: null };
  },

  async stream(id) {
    const at = Number(String(id).split(':')[1]) || 0;
    const clip = CLIPS.find((c) => c.id === String(id).split(':')[0]);
    if (!clip) throw fail('not_found', 'no such video: ' + id);
    return {
      video: video(at),
      formats: clip.formats.map((format) => ({ ...format, headers: {} })),
      expires: null,
      // Every height may be kept: shown beside each in the choice of quality.
      savable: clip.formats.map((format) => format.height),
    };
  },

  /// capabilities.download: the open movies may be kept — the same files
  /// that play. A service whose content may not be kept leaves this out,
  /// and the app shows no «Download».
  async download(id) {
    return this.stream(id);
  },
};
