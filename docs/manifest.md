# The manifest

`manifest.json` lies beside the plugin's files and tells the app who the plugin is, where it may go and what it can do. Add the `$schema` line, and VS Code suggests the fields and underlines mistakes:

```json
{
  "$schema": "https://raw.githubusercontent.com/spectoplay/spectoplay-plugins/main/schemas/manifest.schema.json",
  "id": "0b5a3f4e-6c1d-4c8e-9a51-2f7d8e3b9c10",
  "handle": "my_music",
  "name": "My Music",
  "description": "Music from example.com: search, charts and your playlists.",
  "author": "Jane Doe",
  "color": "#E8590C",
  "catalog": "example",
  "version": "1.2.0",
  "protocol": 1,
  "kind": "music",
  "downloads": ["https://example.com/my_music.mpspkg"],
  "permissions": { "domains": ["cdn.example.com"] },
  "runtime": { "type": "webview", "files": ["api.js"], "origin": "https://www.example.com" },
  "capabilities": { "search": { "playlists": true }, "suggest": true, "home": true, "playlist": true, "radio": true },
  "metadata": "clean",
  "playback": { "proxy": "whole" },
  "auth": { "type": "webview", "login": "https://www.example.com/login", "optional": true },
  "settings": []
}
```

## Who the plugin is

| Field | | Meaning |
|---|---|---|
| `id` | required | The plugin's permanent id: a UUID you make once (`uuidgen`). Tracks and videos remember by it which plugin brought them, and updates find the installed plugin by it. **Never change it**, and never reuse another plugin's |
| `handle` | required | A readable name for logs: `a-z 0-9 _` |
| `name` | required | What the listener sees |
| `description` | | A couple of sentences on the plugin's page in the app |
| `author` | | Who wrote it |
| `color` | | `#RRGGBB`: the plugin's colour in the app |
| `version` | required | `major.minor.patch`. Every new package must have a higher version, or it is not installed as an update |
| `protocol` | required | The contract's version: `1`. A plugin of a protocol the app does not know is shown as needing a newer app |
| `kind` | | `music` or `video`: which half of the app the plugin serves. A plugin for both has `sections` instead ([below](#both-halves-sections)) |
| `catalog` | | Where the content really comes from: `example`, `jamendo`. Two plugins with one catalog understand each other's ids: when a plugin is removed, its saved tracks play through another plugin of the same catalog. Without one, through `match` |
| `downloads` | | Up to five `https://` links to the plugin's package, for the «Update» button. See [Updates](how-it-works.md#updates) |

## How it runs

```json
"runtime": { "type": "webview", "files": ["engine.js", "api.js"], "origin": "https://www.example.com", "agent": "browser" }
```

| Field | Meaning |
|---|---|
| `type` | `webview`: the only kind there is |
| `files` | The plugin's files, in the order they load. All of the plugin's code |
| `origin` | The page's address: an `https://` site whose requests are the page's own, with that site's cookies. See [The plugin's page](how-it-works.md#the-plugins-page) |
| `agent` | Who the page says it is. `browser`: the phone's own browser (Safari on iPhone, Chrome on Android), the same one `auth.browser` shows the sign-in in, so the service sees one browser from sign-in on. `desktop`: Safari on a Mac, for a service that gives phones less (lower quality, say). Without it: an app's embedded page |

## What it may do

```json
"permissions": { "domains": ["api.example.com", "*.cdn.example.com"], "eval": "reason" }
```

`domains` are the places the page may reach besides its origin; `eval`, `wasm` and `browser` are permissions given with a reason. See [Network and permissions](how-it-works.md#network-and-permissions).

## What it can do

`capabilities` lists the calls beyond `open`, `search` and `stream`. What is not here, the app neither calls nor shows. Each is described in [music-api.md](music-api.md) or [video-api.md](video-api.md).

**Music:**

| Capability | Call |
|---|---|
| `search` | An object: `sort` and `since` (lists of values your search takes), `live` («Live» tab), `duration` (length tabs), `playlists` («Playlists» tab), `queue: "list"` (a found track plays with the results as its queue) |
| `suggest` | `suggest(query)` |
| `home` | `home()` |
| `tabs` | `tab(id, options)` |
| `playlist` | `playlist(id, options)` |
| `artist` | `artist(id, options)` |
| `radio` | `radio(seed, options)` |
| `match` | `match(record)` |
| `played` | `played(trackId, info)` |
| `onAir` | `onAir(trackId, channelId)` |
| `download` | `download(trackId)`: your leave to keep tracks on the phone. Without it there is no «Download» |

`sectionPage`, `mixTune`, `session`, `signOut` and `captcha` need no capability: they are called when your answers or your `auth` make them needed. Nor, in truth, does `tab`: a home that gives tabs is asked it all the same.

**Video:**

| Capability | Call |
|---|---|
| `search` | `{}` |
| `searchFilters` | `searchFilters()` |
| `suggest` | `suggest(query)` |
| `home` | `home()` |
| `tabs` | `tab(id, options)` |
| `mine` | `mine()` |
| `playlist` | `playlist(id, options)` |
| `details` | `details(id)` |
| `channel` | `channel(id, options)` |
| `about` | `about(channelId)` |
| `like` | `liked(id)`, `like(id, on)` |
| `save` | `lists(id)`, `keep(id, listId, on)` |
| `subscribe` | `subscribed(channelId)`, `subscribe(channelId, on)` |
| `download` | `download(id)`: your leave to keep videos on the phone. Without it there is no «Download» |

`page` needs no capability: it is called for sections with `more: { page }`, and cards and links with `page`.

## Extensions

```json
"extensions": ["foldersToPick", "thumb"]
```

The plugin's own calls beyond the contract, which the app calls when something names them: a `list` setting's `source`, a row's `pick`, `thumb` and `bytes` for `bot://` addresses, `useAccount` and `addAccount` for several accounts. One missing from this list is never called. See [Extensions](how-it-works.md#extensions).

## Music: titles and sound

| Field | Meaning |
|---|---|
| `metadata` | `clean`: titles, artists and covers are right as they are, and the app leaves them alone. `raw`: they are upload titles like «Artist - Song (Official Video) [HD]». The app tidies them, takes the artist from the title when `artists` is empty, and drops tracks marked `music: false` |
| `playback.proxy` | How the sound reaches the player. `whole`: through the app's local proxy as one file. `chunked`: through the proxy in ranged pieces, for servers that throttle long downloads; formats need `init` and `index`. `hls`: an HLS playlist through the proxy, its pieces and keys cached as they are. `none`: the link goes to the player as it is. Only through the proxy is a track cached and can be saved to the phone |

## Video: playback

| `playback.proxy` | For |
|---|---|
| `segments` | Formats of separate picture and sound (`kind: video` and `audio`) with byte ranges: the app builds its own HLS from them and fetches the pieces itself |
| `none` | HLS playlists of the service (`kind: hls`) or single files (`kind: muxed`), played as they are |

## Sign-in

`auth`: `type` (`none` or `webview`), `login`, `logout`, `optional`, `browser`. See [Sign-in](how-it-works.md#sign-in).

## Settings

`settings`: what the plugin asks the listener — `choice`, `toggle`, `text`, `secret`, and `list`, a choice out of what the plugin gives. See [Settings](how-it-works.md#settings).

## Both halves: `sections`

A plugin for music and video at once has `sections` instead of `kind`, and inside each section the fields that differ per half:

| Field in a section | |
|---|---|
| `name`, `description` | What the half is called on its own |
| `color` | The half's colour, `#RRGGBB`: give the halves different ones, so the app's bar tells music from video by the cover |
| `capabilities` | The half's calls |
| `metadata`, `playback` | As above |
| `settings` | The half's own settings, beside the plugin's shared ones |
| `runtime` | A page of the half's own, when it cannot share the plugin's |
| `auth` | The half's own sign-in, for a half on a page of its own |

See [One plugin, music and video](how-it-works.md#one-plugin-music-and-video).

## Two plugins, one card: `service`, `partOf`

Two separate plugins of one service can be shown as one card: `"service": "Example"` in both, and `"partOf": "<id of the first>"` in the second. Each keeps its own id, version, page and cookies, so the second does not see the first one's sign-in. For one service, one plugin with `sections` is usually better.
