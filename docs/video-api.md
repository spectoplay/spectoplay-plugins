# Video API

A video plugin (`"kind": "video"`) puts an object into `globalThis.source`. `open`, `search` and `stream` are required; every other call is declared in `capabilities` ([manifest.md](manifest.md#what-it-can-do)). A plugin with both halves (`sections` in the manifest) puts these calls under a `video.` prefix: `source['video.search']`.

Types for the editor: [types/video.d.ts](../types/video.d.ts). The strict shape of the answers: [schemas/video-sections.schema.json](../schemas/video-sections.schema.json). A plugin that shows every kind of section: [examples/video-showcase](../examples/video-showcase/api.js).

- [Data](#data): Video, sections, layout and shape
- Required: [open](#open) · [search](#search) · [stream](#stream)
- Screens: [home](#home) · [tab](#tab) · [page](#page) · [mine](#mine) · [playlist](#playlist) · [details](#details) · [channel](#channel) · [about](#about)
- Search: [searchFilters](#searchfilters) · [suggest](#suggest)
- Keeping: [download](#download)
- Account: [like](#like) · [save](#save) · [subscribe](#subscribe) · [session, signOut, captcha](#session-signout-captcha)

## Data

### Video

```json
{
  "id": "v123",
  "title": "Video title",
  "channel": "Channel Name",
  "channelId": "c456",
  "channelArtwork": "https://…/avatar.jpg",
  "duration": 213,
  "artwork": "https://…/thumb.jpg",
  "views": "1.7M views",
  "published": "2 years ago",
  "live": false
}
```

| Field | | |
|---|---|---|
| `id`, `title` | required | |
| `channel` | | The channel's name |
| `channelId` | | What `channel(id)` opens; a tap on the channel in the player goes there when you have `channel` |
| `channelArtwork` | | The channel's round picture. In full-width lists it stands before the title, and a tap opens the channel. Without it, the first letter of the channel is drawn |
| `duration` | | Seconds; `null` for a broadcast |
| `artwork` | | The picture |
| `views`, `published` | | As the service writes them («1.7M views», «2 years ago»), or a number and an ISO date, and the app writes them its own way |
| `live` | | A broadcast |
| `short` | | A Short: the app opens it in its own Shorts player — full screen, looping. What plays after it is `playlist('SHORTS:<id>')`. The app does not guess Shorts from the length or the picture |

### Sections

The plugin does not draw anything. It describes what to show, and the app draws it its own way. Each section has three independent properties: what is inside (`type`), how it is laid out (`layout`) and the shape of its cards (`shape`).

```json
{ "type": "playlists", "title": "Series", "layout": "grid", "shape": "poster", "items": [ /* … */ ], "more": { "page": "series" } }
```

| `type` | Contents | A tap | `layout` / `shape` |
|---|---|---|---|
| `videos` | `Video` | Plays | yes |
| `playlists` | `{ id, title, subtitle?, artwork?, page?, channel? }` (`subtitle`: the number of videos or episodes; words that are not a number are shown as they are) | `playlist(id)`; with `page`, the screen [`page(page)`](#page); with `channel`, the channel [`channel(channel)`](#channel) | yes |
| `channels` | `{ id, title, artwork?, subtitle? }` (`subtitle`: subscribers) | `channel(id)` | no: always lines |
| `links` | `{ title, kind, playlist }` or `{ title, kind, page }`, `kind`: `later`, `liked`, `history`, `videos`, `archive` or `link` (the icon) | `playlist(playlist)`; with `page`, the screen [`page(page)`](#page) — a list that is not of videos | no: always lines |
| `filters` | `{ id, title, selected? }` | See [Filters](#filters) | no: always a row |
| `search` | `items: []`, `hint` | See [A search field](#a-search-field) | no: always a field |

| `layout` | | `shape` | |
|---|---|---|---|
| `row` (default) | One row sideways | `wide` (default) | A 16:9 picture, the words under it |
| `list` | Down the screen, one by one | `poster` | An upright 2:3 poster: films, series |
| `grid` | Columns: two on a phone, more on a wide screen | `vertical` | Upright 2:3 like a poster, for Shorts: the title and views on the picture |
| `feature` | Large full-width cards, even where lists are lines: the main video of a channel | `round` | A round picture with the words beside it — a chat, a person. `playlists` in a `list` only; elsewhere it is `wide` |

Any layout goes with any shape. A value the app does not know is read as the default (`row`, `wide`), and a section of an unknown `type` is skipped, so new values never break older versions of the app.

`title` goes over the section: a `row` always needs one, a list or a grid may go without.

`"joined": true` on a row of videos: the row is part of the list around it, not a shelf of its own — no line over it, its title on one line, and the list's own gap above and below. An album among a chat's videos, say.

**The account's own: `mine`, `pick`, `name`.** `"mine": true` or `"all"` on `playlists`: the account's own playlists. The plugin's page in Settings gets «<title> on Home», where the listener ticks which the home shows, with a search; `"all"` shows every one until unticked, `true` only those whose titles look like music. `"pick": "<extension>"` lets the listener search for more to add — the extension answers `{ items: [ /* playlist */ ] }` with the same ids — and `"name"` names a row with no `title` in the settings. As for music: see [music-api.md](music-api.md#sections).

**«All».** `more` on a section:

- `{ "playlist": id }`: opens `playlist(id)`;
- `{ "search": "words" }`: a search for these words;
- `{ "page": id }`: a screen of its own, [`page(id)`](#page): the whole list a row shows the start of (every playlist of a channel, «My playlists»).

### Filters

A `filters` section is a row inside a page (Cartoons · Films · Blogs), not a tab. A tap calls the same call as the page with `{ filter: id }`: `tab(tabId, { filter })` on a tab, `channel(id, { filter })` on a channel, `page(id, { filter })` on an «All» screen. The answer replaces the part of the page under the row: from the row to the next row of filters, or to the end. Everything above stays.

The answer may start with the same row with a new `selected`; if it does not, the app marks the tapped filter itself. The answer's `cursor` becomes the page's cursor, so a filter that does not reach the end of the page returns no cursor.

### A search field

A `search` section is a field in its place on a page. What is sent from it:

- on a tab, on the home or on «Mine»: [`search(query)`](#search) — the videos found first, then its sections;
- on a channel (its search before its playlists, say): `channel(id, { query })`.

The answer replaces everything under the field to the end of the page, and its `cursor` becomes the page's cursor. Clearing the field brings the page back as it was. An «All» screen has nowhere to send it.

### Tabs and filters are different levels

Tabs (`tabs` in `home`) are pages: one row, at the top, swiped between, each with its own scroll. Filters are part of a page. There is nothing deeper: no tabs inside tabs, no filters inside filters. When a site shows something like tabs, decide yourself: a separate feed is a tab; replacing a part of a page is a filter.

## open

`open({ locale, region, settings }) → { ok: true }`. See [Calls and answers](how-it-works.md#calls-and-answers).

## search

`search(query, { cursor, filters? }) → { items: Video[], sections?, cursor }`

The videos are `items`. Channels and playlists found beside them are `channels` and `playlists` sections in `sections`: the app puts them above the videos. A continuation by `cursor` may bring sections too: a list of channels or a grid of playlists grows like a page.

`filters` is what is chosen in [`searchFilters`](#searchfilters): `{ <group>: <option> }`. Groups on their first option, and groups that mean nothing with what else is chosen, are not sent. With a cursor no filters are sent: the cursor remembers them.

## searchFilters

`searchFilters() → { groups: [{ id, title, quick?, only?, options: [{ id, title }] }] }`

`capabilities.searchFilters`: how a search can be narrowed.

```json
{
  "groups": [
    { "id": "type", "title": "Type", "quick": true,
      "options": [{ "id": "all", "title": "All" }, { "id": "video", "title": "Videos" }, { "id": "channel", "title": "Channels" }, { "id": "live", "title": "Live" }] },
    { "id": "duration", "title": "Duration", "only": { "type": ["all", "video"] },
      "options": [{ "id": "any", "title": "Any" }, { "id": "short", "title": "Under 4 minutes" }, { "id": "long", "title": "Over 20 minutes" }] }
  ]
}
```

- The first option of a group means «nothing chosen».
- `quick: true`: the group is also a row of chips under the search field. Every group is in the «Filters» sheet behind the button by the field.
- `only`: the group means something only when another group has one of these options; otherwise it is greyed out in the sheet and not sent.

## stream

`stream(id, { tv? }) → { video, formats, expires, storyboard? }`

```json
{
  "video": { /* Video */ },
  "formats": [
    { "kind": "video", "url": "https://…", "mime": "video/mp4; codecs=\"avc1.4d401f\"", "width": 1280, "height": 720,
      "bitrate": 1500000, "size": 48000000, "init": { "start": 0, "end": 740 }, "index": { "start": 741, "end": 2100 }, "headers": {} },
    { "kind": "audio", "url": "https://…", "mime": "audio/mp4; codecs=\"mp4a.40.2\"", "bitrate": 130000,
      "size": 3400000, "init": { "start": 0, "end": 631 }, "index": { "start": 632, "end": 1015 }, "headers": {} },
    { "kind": "hls", "url": "https://…/master.m3u8" },
    { "kind": "muxed", "url": "https://…/video-480.mp4", "height": 480, "mime": "video/mp4" }
  ],
  "expires": 1767225600
}
```

Formats, the best first, each with a `kind`:

| `kind` | |
|---|---|
| `video`, `audio` | Picture and sound separately, with `init` and `index` byte ranges, `width`, `height`, `bitrate`, `size`, and `mime` with `codecs`. The app builds its own HLS from them on its local proxy (a playlist for each height and one for the sound) and fetches the pieces from the service in bounded ranges. Needs `playback.proxy: segments`. For iPhone: H.264 (`avc1`) and AAC |
| `hls` | The service's own HLS, handed to the player as it is |
| `muxed` | One file with picture and sound |

The app tries its own HLS first (if there are both picture and sound in pieces), then `hls`, then `muxed`, until one plays.

**Several soundtracks.** One `audio` format per voice-over, the original first, each with `voice: { id, name, original }`. `name` is what the service calls it, in the session's language («English (original)»). The app plays the first, and the player menu gets «Audio» with all of them when there is more than one. Works through the app's own HLS only.

**`storyboard`** — frames over the timeline while it is dragged: sheets of pictures `sheets`, each a grid of `columns × rows` frames of `width × height` pixels, `count` frames in all, one every `interval` milliseconds.

```json
"storyboard": { "width": 160, "height": 90, "columns": 10, "rows": 10, "count": 214, "interval": 2000, "sheets": ["https://…/sb0.jpg", "https://…/sb1.jpg", "https://…/sb2.jpg"] }
```

**`savable`**: the heights [`download`](#download) may save, `[360, 720]`. The app shows it beside the choice of quality — «Can be downloaded» — and offers to save again in another height when that one is in the list. Without it no height is marked, and «Download» saves what `download` gives.

**A file with no address.** Where the video has no link — it comes in pieces through the service's own protocol — give one `muxed` format with `url: "bot://bytes/<anything of yours>"` and its `size`. The app plays it as a file with seeking, asking your [`bytes`](how-it-works.md#extensions) extension for each range.

**`tv: true`**: the video is for an AirPlay television, which fetches it by itself and cannot reach the app's proxy on the phone. Return formats the television can play directly: `hls` or `muxed`.

`expires`: Unix seconds when the links must be asked for again; `null` for links that do not expire.

## home

`home() → { sections, tabs?, cursor? }`

The plugin's home screen. With `capabilities.tabs`, `tabs: [{ id, title }]` and `cursor`: `sections` is then the first tab, the others come from [`tab`](#tab).

Tabs may depend on sign-in: the app asks `home()` again when the listener signs in or out.

The app asks `tab` of any home that gives tabs; `capabilities.tabs` only says so in advance.

**«Mine» as a search.** `"mine": "search"` in the answer, with `capabilities.mine`: «Mine» becomes a magnifier. Its page — your [`mine()`](#mine) — starts with a `search` section, and what is sent there goes to `search(query)`. Put under the field what belongs to the account (an archive, saved things).

## tab

`tab(id, { cursor?, filter?, query? }) → { sections, cursor }`

A tab, a handful at a time, or what a filter or search field on it shows.

A tab with a cursor is endless («For you»): the app asks for more at the end of the scroll. The next handful is added to the last section if that is a `list` or `grid` of the same `type`, `shape` and title; otherwise it is put after it as the next section. A handful without a single video is the end, whatever the cursor says.

## page

`page(id, { cursor?, filter? }) → { title?, sections, cursor }`

The «All» screen of a section with `more: { page: id }`: the whole list a row shows the start of. A playlist card or a link with `page` opens it too: a screen of chats, say. `title` is the screen's title. Handfuls are added as on a tab. It needs no capability, only the function.

## mine

`mine() → { sections }`

`capabilities.mine`: the account's own things: history, «Watch later», «Liked», playlists. The app puts «Mine» as the first tab, pinned on the left. Not signed in: throw `auth_required`, and the app offers «Sign in».

## playlist

`playlist(id, { cursor, tab?, query? }) → { title?, items: Video[], cursor, tabs?, search? }`

When the playlist has videos but none of them plays here (region), throw `unavailable`: the app writes «Not available in your region» instead of showing an empty list. Better still, leave such playlists out of your sections.

**Parts and a search.** The first answer — without `tab` and `query` — may bring `tabs: [{ id, title }]` and `search` (the hint of a field). The app then puts a search field under the header and, with more than one part, a row of chips; `items` of the first answer are the first part. A part tapped is asked with `{ tab }`, words sent with `{ query }` and the open part; the answer replaces the list, and clearing the field asks `{ tab }` again. **The cursor goes on by itself**: the player's queue asks for the next handful with `{ cursor }` alone, so keep the part and the words in it. A chat, say: «Videos · GIFs · Pinned» and a search through it.

`SHORTS:<id>`: what to play after the Short `<id>`, an endless feed. `<id>` itself is not repeated in it. Its videos may come with only `id`, `artwork` and `short: true`: the player fills them in by itself as it opens them.

## details

`details(id) → { video, related, jam? }`

A video's page: description, channel and what to watch next.

```json
{
  "video": {
    "id": "v123", "title": "…", "channel": "…", "channelId": "c456",
    "description": "The whole description, with links.",
    "channelArtwork": "https://…", "subscribers": "1.2M subscribers",
    "date": "2024-05-01", "viewCount": 1734002, "likes": 48210
  },
  "related": [ /* Video */ ],
  "jam": { "id": "mix:v123", "title": "Mix · Video title" }
}
```

Under the title the app writes only the views and the date. The channel, the description and «About this video» are behind «more»: `date` (an ISO date or as the service writes it), and `viewCount` and `likes` as exact numbers.

`jam`: a selection around this video. The app puts it first in «Up next»; a tap opens `playlist(jam.id)` as the queue, and «next» goes along it. Its cursor continues it.

## channel

`channel(id, { cursor?, filter?, query?, tab? }) → { channel?, sections, cursor }`

A channel as a page. The first handful comes with the header:

```json
{
  "channel": {
    "id": "c456", "title": "Channel Name",
    "artwork": "https://…/avatar.jpg", "banner": "https://…/banner.jpg",
    "subtitle": "@channel\n16.9M subscribers · 712 videos",
    "description": "About the channel.",
    "tabs": [{ "id": "home", "title": "Home" }, { "id": "videos", "title": "Videos" }, { "id": "playlists", "title": "Playlists" }],
    "search": "Search the channel"
  },
  "sections": [ /* … */ ],
  "cursor": "…"
}
```

- `subtitle` may have several lines, split with `\n`; the app shows them as they are.
- `description`: the app shows two lines and «more».
- Without `tabs`, the channel is one page: what is live now, a row of playlists with `more: { page }`, the videos as a list. `cursor` continues the videos.
- With `tabs`, the app draws them under the header and asks each tab by itself: `{ tab }` for its sections, `{ tab, cursor }` for more, `{ tab, filter }` for its filters. First it asks `{ tab: "home" }`, and the header comes with it. A channel without a home page answers with its first tab.
- `search` in the header: the hint of the channel's search. The app's first tab is then a magnifier with only the field; what it finds is `channel(id, { query })`.
- A playlist card with `channel` opens the channel rather than a list of videos, and stays a poster on the way: a series with its poster, description and episodes, a show. Give its videos the same `channelId`, and the series' name under a playing episode opens it too.

## about

`about(channelId) → { description, links, country, subscribers, views, videos, joined, url }`

`capabilities.about`: «more» on a channel, in a sheet: the whole description, its links (`[{ title, url }]`, `url` may be without `https://`), and the facts. Numbers and dates come without words around them («4.42M», «Aug 22, 2018»): the app gives the labels. `url` is only shown, so give it readably: `youtube.com/@name`, not percent-encoded. Everything but `links` may be `null`. Without `about`, the sheet shows the header's description.

## suggest

`suggest(query) → { suggestions: [{ text }] }`. What to add to what is being typed.

## download

`download(id) → { video, formats, expires }`

`capabilities.download`: your leave to keep a video on the phone, and what to keep, in the shape of `stream`. The app saves a `muxed` format — the highest, or the height chosen — and without one an `hls` one joined into a single file (Android). What may not be kept, answer with `unavailable`. Without `capabilities.download` your videos have no «Download».

## like

`capabilities.like`: the account's like, as a button with a number on the video's page.

- `liked(id) → { liked }`
- `like(id, on) → {}`

## save

`capabilities.save`: «Save» on the video's page, to the account's playlists.

- `lists(id) → { lists: [{ id, title, has, artwork?, note? }] }`: the account's playlists («Watch later» among them); `has`: the video is already there; `note`: a line under the title in the service's words («Private»).
- `keep(id, listId, on) → {}`: put it in or take it out.

## subscribe

`capabilities.subscribe`: a button under the channel's header.

- `subscribed(channelId) → { subscribed }`
- `subscribe(channelId, on) → {}`

Like, save and subscribe are shown only when the listener is signed in (`session().signedIn`). When one fails, with any error, the app quietly puts the button back as it was.

## session, signOut, captcha

As for music: see [Sign-in](how-it-works.md#sign-in) and [Errors](how-it-works.md#errors).
