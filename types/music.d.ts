// Specto Play — the music plugin contract, protocol 1.
//
// Link it from the top of api.js and your editor suggests the calls and the
// fields, and underlines mistakes before anything runs:
//
//   // @ts-check
//   /// <reference path="../../types/music.d.ts" />
//
// The full description is docs/music-api.md.

/** The answer to `open`, and to any call with nothing else to return. */
interface Ok {
  ok: boolean;
}

/** What the app passes to `open`. */
interface OpenSettings {
  /** The app's language: `en`, `ru`. */
  locale: string;
  /** The listener's country: `US`, `AM`. */
  region: string;
  /** The values of manifest.settings, by key. Always strings. */
  settings: Record<string, string>;
}

/**
 * A track. `id` is only `A-Z a-z 0-9 _ -`: the app names files by it.
 * What is unknown is `null`, not left out.
 */
interface Track {
  id: string;
  title: string;
  /** An empty list when the artist is unknown. */
  artists: string[];
  album: string | null;
  /** Seconds. `null` for a broadcast. */
  duration: number | null;
  /** The cover's address; `null` and the app draws its own. */
  artwork: string | null;
  /** Who uploaded it, where that is not the artist (video sites). */
  uploader: string | null;
  /** The uploader's channel id; a broadcast needs it for `onAir`. */
  uploaderId?: string | null;
  /** The plugin knows whether this is music: `false` is dropped when the manifest says `metadata: raw`. */
  music?: boolean | null;
  /** A broadcast: `duration` is `null` then. */
  live?: boolean;
}

/** A handful of something and the cursor to the next; `cursor: null` means nothing more. */
interface Page<T> {
  items: T[];
  cursor: string | null;
}

/** Search's answer: tracks and, on the first page, sections over them. */
interface SearchPage extends Page<Track> {
  sections?: Section[];
}

interface SearchOptions {
  /** `null` on the first page. */
  cursor: string | null;
  /** Only when declared in capabilities.search.sort. */
  sort?: string;
  /** Only when declared in capabilities.search.since. */
  since?: string;
  /** The «Live» tab: capabilities.search.live. */
  live?: boolean;
  /** The length tabs: capabilities.search.duration. */
  duration?: 'short' | 'medium' | 'long';
  /** The «Playlists» tab: answer `items: []` and a `playlists` section. */
  playlists?: boolean;
}

interface CursorOptions {
  cursor: string | null;
}

/** A playlist, album or artist: a card in a row. */
interface Collection {
  /** Opened with `playlist(id)` (or `artist(id)` for an artist, with capabilities.artist). */
  id: string;
  title: string;
  subtitle?: string | null;
  artwork?: string | null;
  /** `#RRGGBB`: a card without a picture is this colour. */
  color?: string | null;
  /** The card opens a whole row of collections, `sectionPage(page)`, rather than `playlist(id)`: an archive of chats, say. */
  page?: string | null;
}

/** What a tap does: opens `playlist(id)` or starts `radio(seed)`. */
type Open = { playlist: string; title?: string } | { radio: string; title?: string };

/** A pick: a genre, a mood. */
interface PickItem {
  title: string;
  open: Open;
  artwork?: string | null;
  color?: string | null;
}

/** A row of tracks; `layout: 'list'` is a list down the screen that goes on through `playlist(more.playlist, { cursor })`. */
interface TracksSection {
  type: 'tracks';
  title: string;
  items: Track[];
  layout?: 'list';
  cursor?: string | null;
  more?: Open;
}

/** A row of playlists, or of artists' round faces; «All» calls `sectionPage(more.page)`. */
interface CollectionsSection {
  type: 'playlists' | 'artists';
  /** Optional with `mine` and `name`: a row alone under a tab of that name. */
  title?: string;
  items: Collection[];
  more?: { page: string };
  /**
   * Every playlist of the account, unpicked: the listener ticks which the
   * home shows, in the plugin's settings («<title> on Home»). `true`: an
   * untouched one shows when its name looks like music's; `'all'`: every one.
   */
  mine?: boolean | 'all';
  /**
   * With `mine`: an extension (in manifest.extensions) the listener searches
   * to add more to the row, `(query) => ({ items: Collection[] })`, cards with
   * the same ids as the row's. The app keeps what was added, first in the row.
   */
  pick?: string;
  /** With `mine` and no `title`: what the settings call the row. */
  name?: string;
  /** `list`: lines down the screen, the picture beside the words; `grid`: a grid down the screen, as the library's own playlists. */
  layout?: 'list' | 'grid';
}

/** Picks: small or large tiles. */
interface PicksSection {
  type: 'picks';
  title: string;
  size?: 'compact' | 'large';
  items: PickItem[];
}

/** A row of filters over part of a tab; a tap calls `tab(id, { filter })`, whose answer replaces what is under the row. */
interface FiltersSection {
  type: 'filters';
  title?: string;
  items: { id: string; title: string; selected?: boolean }[];
}

/** A search field in its place on a tab; sending calls `tab(id, { query })`, whose answer replaces everything under it. */
interface SearchSection {
  type: 'search';
  hint: string;
}

/** A section of home, a tab, an artist page or search. A type the app does not know is skipped. */
type Section = TracksSection | CollectionsSection | PicksSection | FiltersSection | SearchSection;

/** home's answer: the sections and, with tabs, the first tab's sections; the rest come through `tab`. */
interface Home {
  sections: Section[];
  /** The plugin's tabs; `sections` is the first of them (capabilities.tabs). */
  tabs?: { id: string; title: string }[];
  /** Where the first tab goes on from. */
  cursor?: string | null;
  /**
   * `'search'`: one more page before the tabs, a magnifier its tab. The app
   * calls `tab('mine')`, which starts with a `search` section, and with the
   * words `tab('mine', { query })`. The first tab is still the one opened.
   */
  mine?: 'search';
  /** The service's own endless mix, in place of the app's «Random mix» card. */
  mix?: MixCard | null;
}

interface MixCard {
  /** In the app's language: «Play My Mix». */
  title: string;
  subtitle?: string | null;
  /** Handed to `radio`. */
  seed: string;
  /** A tuning button on the card: `mixTune(seed)` gives the groups, `radio` gets what was chosen. */
  tunable?: boolean;
}

/** One group of a mix's tuning («Mood»), of which one option, or none, is chosen. */
interface TuneGroup {
  id: string;
  title: string;
  options: { id: string; title: string }[];
}

interface PlayedInfo {
  event: 'start' | 'end';
  /** Seconds the track played, for `end`. */
  listened?: number;
  /** For `end`: the next button, the back button, the track ran out, another was started, the player closed. */
  reason?: 'next' | 'prev' | 'auto' | 'new' | 'stop';
}

interface RadioOptions extends CursorOptions {
  /** The mix's tuning chosen in the app: a group's id to the option chosen in it. */
  tune?: Record<string, string>;
}

interface TabOptions {
  cursor?: string | null;
  /** One of a `filters` section's ids. */
  filter?: string | null;
  /** What was sent from a `search` section. */
  query?: string | null;
}

/** A tab's handful. */
interface TabPage {
  sections: Section[];
  cursor: string | null;
}

/** A musician's page (capabilities.artist). In later handfuls only `sections` and `cursor` count. */
interface ArtistPage {
  title: string;
  /** The wide picture over the page, cut to the screen's shape. */
  artwork?: string | null;
  subtitle?: string | null;
  /** What ▶ by the name plays: the musician's best-known, as a rule. */
  play?: Open | null;
  sections: Section[];
  cursor?: string | null;
}

/** An endless selection. */
interface Radio extends Page<Track> {
  title?: string | null;
  subject?: string | null;
}

/** One way to play a track. The best first. */
interface Format {
  url: string;
  mime: string | null;
  bitrate: number | null;
  size: number | null;
  /** The header's byte range: for playback.proxy `chunked` only. */
  init: { start: number; end: number } | null;
  /** The byte range of the index of pieces: for `chunked` only. */
  index: { start: number; end: number } | null;
  /** Headers the app adds to its requests for the sound. */
  headers: Record<string, string>;
}

interface Stream {
  /** The track as the service sees it now: this goes into the history. */
  track: Track;
  formats: Format[];
  /** Unix seconds when the link must be asked for again; `null` means never. */
  expires: number | null;
}

/** What `match` looks for: a record from someone else's playlist or a chart. */
interface MatchRecord {
  title: string;
  artist: string | null;
  duration: number | null;
}

/**
 * Error codes. Throw `Object.assign(new Error('for the logs'), { code })`:
 * the app decides by the code what to show.
 */
type ErrorCode =
  | 'not_found'
  | 'unavailable'
  | 'no_radio'
  | 'rate_limited'
  | 'auth_required'
  | 'captcha'
  | 'network'
  | 'unsupported'
  | 'internal';

interface PluginError extends Error {
  code: ErrorCode;
  /** For `captcha`: the check page. */
  url?: string;
  /** For `captcha`: where the check page goes back to once passed, for a check without a token. */
  back?: string;
  /** For `captcha`: an unknown answer; the listener looks at `url` and taps «Done». */
  manual?: boolean;
}

/**
 * A music plugin: what goes into `globalThis.source`. `open`, `search` and
 * `stream` are required; the rest only together with the same name in
 * manifest.capabilities, or the app does not call them.
 */
interface MusicSource {
  /** The first call after the page starts, and again when the language or a setting changes. */
  open(settings: OpenSettings): Promise<Ok>;
  /** Only what can be played, and only music. */
  search(query: string, options: SearchOptions): Promise<SearchPage>;
  /** How to play a track; asked before playing and again when the link has expired. */
  stream(trackId: string): Promise<Stream>;

  /** capabilities.suggest: what to add to what is being typed. */
  suggest?(query: string): Promise<{ suggestions: { text: string; note?: string | null }[] }>;
  /** capabilities.home: the service's home screen, as data; the app draws it. */
  home?(): Promise<Home>;
  /** One of home's tabs (and `'mine'`, for home's `mine: 'search'`), a handful at a time; with a filter or a query, as those show it. Asked of any home that gives tabs. */
  tab?(id: string, options: TabOptions): Promise<TabPage>;
  /** capabilities.artist: a musician's page, by the id of their card in an `artists` row. */
  artist?(id: string, options: CursorOptions): Promise<ArtistPage>;
  /** capabilities.playlist: a playlist, album, artist or genre, by id. */
  playlist?(id: string, options: CursorOptions): Promise<Page<Track> & { title?: string | null }>;
  /** capabilities.radio: a selection around a track, or around a seed of the plugin's own from `home`. */
  radio?(seed: string, options: RadioOptions): Promise<Radio>;
  /** capabilities.played: a track started or ended, for the service's own history. Not waited for. */
  played?(trackId: string, info: PlayedInfo): Promise<Ok>;
  /** For a `home().mix` that is `tunable`: how it can be tuned. */
  mixTune?(seed: string): Promise<{ title?: string | null; groups: TuneGroup[] }>;
  /** capabilities.match: up to five candidates, the best first. */
  match?(record: MatchRecord): Promise<{ tracks: Track[] }>;
  /** «All» on a row of playlists or artists, and a card with `page`. Needed by any plugin that gives either. */
  sectionPage?(cursor: string): Promise<Page<Collection>>;
  /** capabilities.onAir: what a station broadcasts now. */
  onAir?(trackId: string, channelId: string | null): Promise<{ track: Track | null }>;
  /**
   * capabilities.download: your leave to keep a track on the phone, and
   * where from — a `Stream`, downloaded the way it plays (`playback.proxy`).
   * Throw `unavailable` for one that may not be kept. Without it the app
   * downloads nothing of this plugin.
   */
  download?(trackId: string): Promise<Stream>;
  /**
   * Plugins with a sign-in: whether the listener is signed in, and as whom.
   * A plugin that keeps several accounts also gives them all, the active one
   * marked, and whether one more can be added (extensions useAccount and addAccount).
   */
  session?(): Promise<{ signedIn: boolean; name?: string | null; accounts?: { id: string; name: string; active?: boolean }[]; canAdd?: boolean }>;
  /** Plugins with a sign-in: sign out, and say where the listener is after it. */
  signOut?(): Promise<{ signedIn: boolean }>;
  /** The answer to a `captcha` error: the token from the check page, or an empty string. */
  captcha?(token: string): Promise<Ok>;
  /**
   * The plugin's own calls, named in manifest.extensions: a `list` setting's
   * `source`, a row's `pick`, `thumb` and `bytes` for `bot://` addresses.
   */
  [extension: string]: ((...args: any[]) => Promise<unknown>) | undefined;
}

/** Where a music plugin puts itself: `globalThis.source = { … }`. */
declare var source: MusicSource;
