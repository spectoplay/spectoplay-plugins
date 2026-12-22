# Music API

A music plugin (`"kind": "music"`) puts an object into `globalThis.source`. `open`, `search` and `stream` are required; every other call is declared in `capabilities` ([manifest.md](manifest.md#what-it-can-do)). Types for the editor: [types/music.d.ts](../types/music.d.ts). A plugin that uses all of it: [examples/music-showcase](../examples/music-showcase/api.js).

- [Data](#data): Track, Page, Collection, Open, Stream
- Required: [open](#open) · [search](#search) · [stream](#stream)
- Screens: [home](#home) · [sections](#sections) · [tab](#tab) · [sectionPage](#sectionpage) · [playlist](#playlist) · [artist](#artist)
- Playing: [radio](#radio) · [mixTune](#mixtune) · [match](#match) · [played](#played) · [onAir](#onair)
- Keeping: [download](#download)
- Typing: [suggest](#suggest)
- Account: [session, signOut](#session-signout) · [captcha](#captcha)
- [What the app does without a call](#what-the-app-does-without-a-call)

## Data

### Track

```json
{
  "id": "a1b2c3",
  "title": "Song Title",
  "artists": ["Artist One", "Artist Two"],
  "album": "Album Name",
  "duration": 213,
  "artwork": "https://cdn.example.com/covers/a1b2c3.jpg",
  "uploader": null
}
```

| Field | | |
|---|---|---|
| `id` | required | Unique within your `catalog`. Only `A-Z a-z 0-9 _ -` |
| `title` | required | |
| `artists` | required | An empty list when unknown |
| `album` | required | or `null` |
| `duration` | required | Seconds, or `null` |
| `artwork` | required | A square cover, or `null`: the app draws one |
| `uploader` | required | Who uploaded it, on sites where that is not the artist; or `null` |
| `uploaderId` | | The uploader's channel id; broadcasts need it for `onAir` |
| `music` | | `true` or `false` when the service itself knows whether this is music. With `metadata: raw` the app drops `false` |
| `live` | | A broadcast: `duration` is `null` |

What is unknown is `null`, not left out. The app adds which plugin and catalog a track came from by itself.

### Page

```json
{ "items": [ /* … */ ], "cursor": "2" }
```

`cursor: null`: nothing more. See [Cursors](how-it-works.md#calls-and-answers).

### Collection

A card in a row of playlists or artists:

```json
{ "id": "list:42", "title": "Late Night Drive", "subtitle": "24 tracks", "artwork": "https://…", "color": "#6D28D9" }
```

`id` opens `playlist(id)`, or `artist(id)` for an artist when you declare `artist`. A card without `artwork` is drawn in `color`.

`page`: the card opens a whole row of collections instead of tracks — [`sectionPage(page)`](#sectionpage), drawn as round faces like a row's «All». An archive of chats, say:

```json
{ "id": "archive", "title": "Archive", "page": "archive:0" }
```

### Open (what a tap does)

What a tap does, on a pick, on `more`, on an artist page's ▶:

```json
{ "playlist": "genre:jazz", "title": "Jazz" }
{ "radio": "genre:jazz", "title": "Jazz Radio" }
```

### Stream

```json
{
  "track": { /* Track */ },
  "formats": [
    {
      "url": "https://audio.example.com/a1b2c3.m4a",
      "mime": "audio/mp4",
      "bitrate": 130000,
      "size": 3459012,
      "init": { "start": 0, "end": 631 },
      "index": { "start": 632, "end": 1015 },
      "headers": { "Referer": "https://www.example.com/" }
    }
  ],
  "expires": 1767225600
}
```

| Field | |
|---|---|
| `track` | The track as the service sees it at the moment of playing: this goes into the history |
| `formats` | The best first. On iPhone the app takes the first `audio/mp4` |
| `mime`, `bitrate`, `size` | or `null` |
| `init`, `index` | The byte ranges of the file's header and of its index of pieces: for `playback.proxy: chunked` only, `null` otherwise |
| `headers` | What the app adds to its requests for the sound: a `Referer`, an `Authorization` |
| `expires` | Unix seconds when the link must be asked for again; `null` for a link that does not expire |

A broadcast (`live` track) returns one format, the service's HLS (`mime: "application/x-mpegURL"`). The app hands it to the player as it is and asks for a new stream when it fails.

**A file with no address.** Where the sound has no link to fetch — it comes in pieces through the service's own protocol — the format's `url` is `bot://bytes/<anything of yours>`, with its `size`. The app's proxy then asks your [`bytes`](how-it-works.md#extensions) extension for it range by range as the player plays and seeks.

## open

`open({ locale, region, settings }) → { ok: true }`

The first call, and again when the app's language or a setting changes. See [Calls and answers](how-it-works.md#calls-and-answers).

## search

`search(query, options) → { items: Track[], cursor, sections? }`

```json
{ "cursor": null, "sort": "popularity", "since": "year" }
```

Only what can be played, and only music. Filtering out what is not (clips, podcasts, things too long) is the plugin's job.

| Option | Sent when | |
|---|---|---|
| `cursor` | always | `null` for the first page |
| `sort` | `capabilities.search.sort` lists values | One of them |
| `since` | `capabilities.search.since` lists values | One of them |
| `live` | `capabilities.search.live` | The «Live» tab: what is on the air now, tracks with `live: true` and `duration: null`. Not filtered as music |
| `duration` | `capabilities.search.duration` | The length tabs: `short`, `medium`, `long` (under 3 minutes, 3–20, over 20) |
| `playlists` | `capabilities.search.playlists` | The «Playlists» tab: answer `items: []` and a `playlists` section, going on by `cursor` |

Every tab is a search of its own with its own cursor. «All» is asked at once, the others when their tab is first opened.

On the first page, search may also return `sections`, as `home` does: artists, albums, playlists. The app puts them above the tracks.

**What a tap on a found track plays.** By default, the track alone, with the app's own mix grown around it. With `capabilities.search.queue: "list"`, the results of that tab are the queue, from the tapped track on, going on with the next page of the same search.

## stream

`stream(trackId) → Stream`

How to play a track. Called before playing and again when the link has expired (`expires`) or failed.

## home

`home() → { sections, tabs?, cursor?, mix? }`

The plugin's home screen, as data: the app draws every section its own way. A section of a type the app does not know is skipped.

```json
{
  "sections": [
    { "type": "tracks", "title": "New", "items": [ /* Track */ ], "more": { "playlist": "new" } },
    { "type": "picks", "title": "Genres", "size": "compact",
      "items": [{ "title": "Jazz", "color": "#1D4ED8", "open": { "radio": "genre:jazz", "title": "Jazz Radio" } }] },
    { "type": "artists", "title": "Artists", "items": [ /* Collection */ ] },
    { "type": "playlists", "title": "Collections", "items": [ /* Collection */ ], "more": { "page": "4" } }
  ]
}
```

The app puts its own sections — «Now playing», the listener's library — before the plugin's, and a «Random mix» card first in the plugin's part when the plugin has `radio`. The plugin neither sees them nor decides where they go.

**Tabs.** With `capabilities.tabs`, `home` may return `tabs: [{ id, title }]` and a `cursor`: `sections` is then the first tab, and the others come from [`tab`](#tab). Tabs are a row under the header, swiped between, each with its own scroll. The app's own sections are on the first tab only.

**A search before the tabs.** `"mine": "search"` in a `home` with tabs adds one more page before them, with a magnifier for its tab. The app calls `tab("mine")`, whose answer starts with a `search` section; the listener's words go to `tab("mine", { query })`. The first of your tabs is still the one opened; the magnifier is a swipe away. Put under the field what belongs to the account — an archive, saved things — and answer the query with what matches.

**The service's own mix.** `mix: { title, subtitle, seed, tunable }` replaces the app's «Random mix» card with the service's endless mix: its words on the card (in the language from `open`), `radio(seed)` on a tap. With `tunable: true`, the card has a tuning button: see [`mixTune`](#mixtune).

## Sections

| `type` | Contents | |
|---|---|---|
| `tracks` | `items: Track[]` | A row sideways. `layout: "list"`: a list down the screen that goes on as it scrolls, through `playlist(more.playlist, { cursor })` from the section's `cursor`. `more` (an [Open](#open-what-a-tap-does)): «All» |
| `playlists` | `items: Collection[]` | A row of cards. `more: { page }`: «All», through [`sectionPage`](#sectionpage). `layout: "list"`: lines down the screen, the picture beside the words; `layout: "grid"`: a grid down the screen, like the library's own playlists. `mine`, `pick`, `name`: see below |
| `artists` | `items: Collection[]` | A row of round faces. Opens `playlist(id)` as the artist's tracks, or `artist(id)` with `capabilities.artist` |
| `picks` | `items: [{ title, open, artwork?, color? }]` | Tiles: genres, moods. `size`: `compact` or `large` |
| `filters` | `items: [{ id, title, selected? }]` | A row of filters over part of a tab. See below |
| `search` | `hint` | A search field in its place on a tab. See below |

Every section has a `title`, except `filters`, `search`, and a `mine` row with a `name`.

**The account's own: `mine`, `pick`, `name`.** `"mine": true` on `playlists` says these are all the account's playlists, unpicked. The listener chooses which the home shows: the plugin's page in Settings gets «<title> on Home» — a screen with a search and a tick by each. A playlist nobody touched is shown when its title looks like music; with `"mine": "all"`, every one is, whatever its title (chats named after people, say). One unticked is not hidden: it still opens from search and by link. You keep nothing of the choice: the app does.

- `"pick": "<extension>"` beside `mine`: how to find more to add. The app calls that extension (listed in the manifest's `extensions`) with the words searched — an empty string for none — and expects `{ items: [ /* Collection */ ] }`, cards with the same ids your row would give. What the listener adds, the app puts first in the row from then on, whether your next answer brings it or not, and opens it as any other: `playlist(id)`. Without `pick`, the search is only over what the row brought.
- `"name": "…"` beside `mine`, for a row with no `title`: what the settings call it («<name> on Home») — a row alone under a tab of that name.

```json
{ "type": "playlists", "name": "Chats", "layout": "grid", "mine": "all", "pick": "chatsToPick", "items": [ /* Collection */ ] }
```

**Filters.** A tap on a filter calls `tab(tabId, { filter: id })`. The answer replaces what is under the row: from the row to the next row of filters, or to the end. The answer may start with the same row with a new `selected`; its `cursor` becomes the tab's cursor.

**A search field.** Sending calls `tab(tabId, { query })`. The answer replaces everything under the field, and its `cursor` becomes the tab's cursor. Clearing the field brings the tab back as it was. While the listener types, the field shows [`suggest`](#suggest), if declared.

## tab

`tab(id, { cursor?, filter?, query? }) → { sections, cursor }`

One of home's tabs, a handful at a time — and `"mine"`, for a home with `mine: "search"`. With `filter` or `query`, what that filter or search field shows. The app asks it of any home that gives tabs; `capabilities.tabs` only says so in advance.

A tab with a cursor goes on at the end of its scroll. The next handful is added to the last `tracks` section with `layout: "list"` and the same title, or else put after it as the next section. A handful without a single track is the end.

## sectionPage

`sectionPage(cursor) → { items: Collection[], cursor }`

The next handful of a row of playlists or artists, for its «All». The row has `more: { page: cursor }`; the app passes that cursor here, then the cursor of each answer. A card with `page` opens the same way.

## playlist

`playlist(id, { cursor }) → { title?, items: Track[], cursor }`

A playlist, album, chart, genre: anything with an id that is a list of tracks. A playlist opened from anywhere plays only itself.

## artist

`artist(id, { cursor }) → { title, artwork?, subtitle?, play?, sections, cursor? }`

A musician's page (`capabilities.artist`): a round card from an `artists` row opens it instead of a list of tracks. At the top, the wide `artwork` with `title` on it and a ▶ that does `play` (an [Open](#open-what-a-tap-does)). Below, `sections`, as on a tab. With a cursor the page goes on; in later handfuls only `sections` and `cursor` count.

```json
{
  "title": "Artist One",
  "artwork": "https://…/banner.jpg",
  "subtitle": "1.2M listeners",
  "play": { "playlist": "artist:one:top", "title": "Popular" },
  "sections": [
    { "type": "tracks", "title": "Popular", "items": [ /* … */ ], "more": { "playlist": "artist:one:top" } },
    { "type": "playlists", "title": "Albums", "items": [ /* … */ ] }
  ],
  "cursor": "1"
}
```

## radio

`radio(seed, { cursor, tune? }) → { title?, subject?, items: Track[], cursor }`

An endless selection: around a track (its id is the seed), or around a seed of the plugin's own from `home` (a genre, a mood, the `mix`). `cursor` continues the same selection; a plugin without a cursor goes on from the last track. The tapped track need not be in the answer: the app puts it first itself. A track without a radio: throw `no_radio`.

```json
{ "title": "Like “Song Title”", "subject": "Artist One", "items": [ /* … */ ], "cursor": "1" }
```

## mixTune

`mixTune(seed) → { title?, groups: [{ id, title, options: [{ id, title }] }] }`

For a `home().mix` with `tunable: true`: how the mix can be tuned («Mood», «Era»…). In each group the listener chooses one option or none. The app keeps the choice and passes it to `radio(seed, { tune: { <group>: <option> } })`; keep it in your cursor from there.

## match

`match({ title, artist, duration }) → { tracks: Track[] }`

«Find this exact record»: up to five candidates, the best first. The app uses it to play tracks that came from somewhere else through your plugin: a playlist made with another plugin, a chart that comes as names.

## played

`played(trackId, { event, listened?, reason? }) → { ok: true }`

`capabilities.played`: a track of yours started (`event: "start"`) or ended (`event: "end"`, after `listened` seconds). `reason` is `next`, `prev`, `auto` (it played to the end), `new` (another was started) or `stop` (the player was closed). For the service's own history and counts: tell the service what its own player would. The app does not wait for the answer and only logs a failure.

## onAir

`onAir(trackId, channelId) → { track: Track | null }`

`capabilities.onAir`: what a station the listener saved is broadcasting now. Return the `trackId` itself if that broadcast is still on; otherwise what the channel `channelId` broadcasts now; otherwise `null`, the station is off the air. The app saves the track you find in place of the old one.

## download

`download(trackId) → Stream`

`capabilities.download`: your leave to keep a track on the phone, and where from. The answer is a [Stream](#stream), as `stream` gives, and the app saves its first format the way it plays (`playback.proxy`: one file, pieces or HLS) — it may be a different file from the one that plays. What may not be kept, answer with `unavailable`. A broadcast is never downloaded.

Without `capabilities.download` the app never calls it and shows no «Download» for your tracks; what is cached while playing is never kept. It is your decision and your responsibility.

## suggest

`suggest(query) → { suggestions: [{ text, note? }] }`

What to add to what the listener is typing. Asked after a short pause in typing. A failure is not an error: the app shows no suggestions.

## session, signOut

`session() → { signedIn, name?, accounts?, canAdd? }`, `signOut() → { signedIn }`. For plugins with `auth`. See [Sign-in](how-it-works.md#sign-in), and [Several accounts](how-it-works.md#several-accounts).

## captcha

`captcha(token) → { ok: true }`. See [Errors](how-it-works.md#errors).

## What the app does without a call

| Missing | The app |
|---|---|
| `radio` | No mix around a track for this plugin |
| `playlist` | Never asks for a list by id. Declare it whenever your answers contain something that opens one: `more: { playlist }`, picks with `open.playlist`, playlist and artist cards |
| `match` | Tracks from elsewhere do not play through this plugin |
| `search.sort`, `search.since` | Searches that need them are made without them |
| `search.live`, `search.duration`, `search.playlists` | No such tab in search |
| `artists` in tracks | With `metadata: raw`, the app takes the artist from the title |
