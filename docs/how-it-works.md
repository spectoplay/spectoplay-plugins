# How it works

- [The plugin's page](#the-plugins-page)
- [Calls and answers](#calls-and-answers)
- [Network and permissions](#network-and-permissions)
- [Sign-in](#sign-in)
- [Settings](#settings)
- [Extensions](#extensions)
- [Errors](#errors)
- [One plugin, music and video](#one-plugin-music-and-video)
- [Packaging and installation](#packaging-and-installation)
- [Updates](#updates)
- [Verified, not verified, private](#verified-not-verified-private)
- [Limits](#limits)

## The plugin's page

A plugin runs as a hidden web page inside the app, one page per plugin. The app makes the page when the plugin is first needed, gives it the address `runtime.origin` from the manifest, and loads `runtime.files` into it in order. The address is only the page's identity: nothing is downloaded from it, and the files come from the plugin itself.

Because the page lives at `runtime.origin`, it is that site as far as the browser is concerned. Its requests to that site are same-origin and carry the site's cookies. A plugin for a service usually takes the service's own address as its origin.

The page is the plugin's only part. When the plugin's code has run, it must have put an object into `globalThis.source`, and that object's functions are the plugin. See [Calls and answers](#calls-and-answers).

What the page has is an ordinary mobile browser: `fetch`, `XMLHttpRequest`, `WebSocket`, `crypto.subtle`, `localStorage`, `IndexedDB`, `setTimeout`, workers, and so on. What it does not have:

- **no navigation**: the page cannot go to another address, open windows or show frames;
- **no code from an address**: `<script src>` is never loaded, and `eval` or `new Function` only with the `eval` permission;
- **no WebRTC**;
- **no network beyond the manifest**: see [Network and permissions](#network-and-permissions);
- **no screen**: nobody sees the page. It answers calls and the app draws everything.

`console.log` and errors on the page go to the app's log.

The page can be started again at any time: after the app is restarted, when the system takes the page's memory back, or when the plugin is updated. Keep what matters between calls in the cursor you return (see [Calls and answers](#calls-and-answers)), or in `localStorage`, rather than only in variables.

**Android only.** Every plugin installed from a file gets a storage of its own on Android: its own cookies, `localStorage` and sign-in, which no other plugin sees. The app cannot give a plugin that on iPhone, so plugins from files run on Android only.

**One origin, one author.** Two plugins of the same author may share an origin, and then they share the sign-in on it. A plugin whose origin is already used by another author's plugin does not start.

## Calls and answers

The app calls a function of `globalThis.source` by name with JSON arguments and waits for its promise. The answer must be plain JSON: objects, arrays, strings, numbers, booleans and `null`.

```js
globalThis.source = {
  async open(settings) { … },
  async search(query, options) { … },
  async stream(id) { … },
  // …the calls your capabilities declare
};
```

Every plugin answers `open`, `search` and `stream`. Every other call is declared in the manifest's `capabilities`: what is not declared there, the app neither calls nor shows. The calls are listed in [music-api.md](music-api.md) and [video-api.md](video-api.md).

**`open` comes first.** The app calls `open({ locale, region, settings })` before anything else, and again when the app's language or one of the plugin's settings changes. `locale` is the app's language (`en`, `ru`); answer in it where the service can. `region` is the listener's country (`US`, `AM`).

**Cursors.** Anything that goes on — search results, a playlist, a feed, radio — comes a handful at a time with a `cursor`: a string of your own that the app hands back to get the next handful. `cursor: null` means there is nothing more. What is inside is up to you: a page number, a token of the service, a small JSON. The app never reads it.

**Ids.** Every id you return — of a track, a video, a playlist, a channel — comes back to you unchanged in later calls. Track ids may contain only `A-Z a-z 0-9 _ -`, because the app names files by them; encode anything more complicated (base64url, for example).

**Return only what plays.** Search and lists should not contain things that cannot be played here: a music plugin returns music only, and a list of videos returns no video that is blocked in the listener's region.

## Network and permissions

The page may reach its own `runtime.origin` and the places listed in `permissions.domains`, and nothing else. This is a Content-Security-Policy that the app writes into the page before the plugin's code, and the plugin cannot remove it. It covers `fetch`, `XMLHttpRequest`, `WebSocket`, `sendBeacon`, pictures, sound and fonts on the page. A blocked request appears in the log.

```json
"permissions": {
  "domains": ["api.example.com", "*.cdn.example.com", "http://192.168.1.64:8080"]
}
```

- A name without a scheme means `https://`. A scheme names one: `http://`, and `wss://` or `ws://` for a WebSocket.
- `*` is allowed only as the first part: `*.example.com` is every name under `example.com`, but not `example.com` itself.
- Requests to another site follow the browser's usual rules: the site has to allow them (CORS). Requests to the page's own origin do not.

Addresses that your answers contain — covers, audio, video — are fetched by the app, not by the page, and this rule does not cover them. You may list their hosts in `domains` as well, so that whoever checks a plugin sees in one place where it goes; nothing breaks without them.

A picture can also come with no address at all: a `data:` URL, or `bot://<plugin id>/thumb/<anything of yours>`, which the app asks of your `thumb` [extension](#extensions) as the picture comes into view, once, and keeps. Sound and video without an address are `bot://bytes/…`: see [music-api.md](music-api.md#stream) and [video-api.md](video-api.md#stream).

Permissions beyond the network are asked for with a reason, which is shown to whoever checks the plugin:

```json
"permissions": {
  "domains": ["www.example.com"],
  "eval": "The service's player script builds its decoder with new Function",
  "wasm": "Decoding the audio with a WebAssembly library",
  "browser": "The service's anti-bot check inspects the whole browser"
}
```

| Permission | Allows |
|---|---|
| `eval` | `eval`, `new Function` and WebAssembly |
| `wasm` | WebAssembly only |
| `browser` | The page's browser left as it is: frames of the allowed places, `window.open`, WebRTC. The network list still applies |

When a new version of a plugin asks for a place or a permission that the installed version did not have, the app asks the listener before updating.

## Sign-in

A plugin for a service with accounts signs in on the service's own page, shown to the listener as it is. The sign-in stays in the plugin's cookies; the app never sees the password.

```json
"auth": {
  "type": "webview",
  "login": "https://www.example.com/login",
  "logout": "https://www.example.com/logout",
  "optional": true,
  "browser": true
}
```

| Field | Meaning |
|---|---|
| `type` | `none`, or `webview` for a sign-in page |
| `login` | The page the listener signs in on. It opens in the plugin's own storage |
| `optional` | The plugin works without signing in, and signing in adds the listener's own things. The app shows «Works without signing in» and offers «Sign in» |
| `browser` | The sign-in page passes for the phone's own browser rather than an app's page. Some services, Google among them, refuse sign-in in an embedded page |
| `logout` | A page the app opens when the listener signs out, before `signOut()`: for services whose sign-in lives beyond the service itself, so that the next sign-in does not silently reuse the old account |

A plugin with sign-in answers two more calls:

- `session() → { signedIn, name }`: whether the listener is signed in, and as whom. The app asks after every page of the sign-in window and closes it once `signedIn` is `true`.
- `signOut() → { signedIn }`: the plugin signs out of the service itself, and says where the listener ended up. Still `true` means it did not work, and the app says so.

A plugin without `optional` throws `auth_required` from its calls until the listener signs in.

### Several accounts

A plugin that keeps several accounts at once answers `session()` with all of them as well: `accounts: [{ id, name, active }]`, `active` on the one in use, and `canAdd`, whether one more may be added. The plugin's page then shows a line for each account: a tick and «Sign out» by the active one, and a tap on another calls your `useAccount(id)` extension. Under them, «Add account» while `canAdd`: your `addAccount() → { previous }` extension moves the plugin to an empty account, and the app runs the usual sign-in; a sign-in given up calls `useAccount(previous)` again. `signOut` signs out of the active account, and the plugin moves on to the next one signed in, so `session` after it may still say `signedIn`. Both extensions go in the manifest's `extensions`.

While the listener signs in, the app checks every page against the plugin's own site (`runtime.origin` and its subdomains), the `login` address and `domains`. A page anywhere else is marked over it as a place the plugin did not name.

## Settings

A plugin can ask the listener for a few things. The app draws them on the plugin's page in Settings, keeps the values, and passes them to `open({ settings })` as strings. After a change the plugin is opened again.

```json
"settings": [
  { "key": "country", "type": "choice", "title": { "en": "Search country", "ru": "Страна поиска" },
    "default": "", "options": [{ "value": "", "label": "Any" }, { "value": "AM", "label": { "en": "Armenia", "ru": "Армения" } }] },
  { "key": "explicit", "type": "toggle", "title": "Show explicit tracks", "default": "true" },
  { "key": "server", "type": "text", "title": "Server address", "note": "For example https://music.example.com" },
  { "key": "token", "type": "secret", "title": "API key" }
]
```

| Type | Value |
|---|---|
| `choice` | One of `options[].value` |
| `toggle` | `"true"` or `"false"` |
| `text` | Free text: an address, a name |
| `secret` | A password, token or key: typed hidden, kept in the phone's secure storage, never shown again and never put in a backup. A `secret` has no `default` |

Texts are a string, or a map by language. A setting of an unknown type is skipped. A `choice` with ten options or more opens as a screen with a search rather than a sheet, by itself.

**`list`: a choice out of what the plugin itself gives**, on a screen with a search:

```json
{ "key": "folders", "type": "list", "many": true, "source": "foldersToPick", "title": { "en": "Folders", "ru": "Папки" } }
```

`source` is one of your [extensions](#extensions): the app calls it with the words searched — `foldersToPick("films")`, an empty string for none — and expects `{ items: [{ value, label, subtitle?, artwork? }] }` (`artwork` is drawn round). Without `many`, one is chosen and the value is its `value`; with `"many": true`, several, and the value is a JSON array of their values (`'["12","77"]'`), saved when the listener leaves the screen.

A plugin of both halves may also have settings in each section ([One plugin, music and video](#one-plugin-music-and-video)); they come to `open` with the shared ones.

## Extensions

Calls of the plugin's own, beyond the contract, are named in the manifest:

```json
"extensions": ["foldersToPick", "chatsToPick", "thumb"]
```

The app calls an extension only when something names it and it knows why. It is called by its own name, without the `video.` prefix, on the plugin's page. What the app knows:

| Extension | Named by | Called |
|---|---|---|
| any | a `list` setting's `source` | `(query) → { items: [{ value, label, subtitle?, artwork? }] }` |
| any | a row's `pick` | `(query) → { items: [ /* card */ ] }` — see `mine` in [music-api.md](music-api.md#sections) |
| `thumb` | a `bot://<plugin id>/thumb/…` picture | `(url) → { data }`: the picture's bytes in base64 |
| `bytes` | a `bot://bytes/…` format | `(url, offset, length) → { data }`: that many bytes from that offset, in base64; up to half a megabyte is asked at a time |
| `useAccount`, `addAccount` | [Several accounts](#several-accounts) | as there |

An extension missing from the manifest's `extensions` is never called, whatever names it.

## Errors

A call that fails throws an `Error` with a `code`. The app decides by the code what to show; the message goes to the log only.

```js
const fail = (code, message) => Object.assign(new Error(message), { code });

throw fail('not_found', 'no track ' + id);
```

| Code | Means | The app |
|---|---|---|
| `not_found` | No such track, video or playlist | Removes it from the queue |
| `unavailable` | It exists but cannot play here now (region, restrictions) | Skips the track; for a video playlist, shows «Not available in your region» |
| `no_radio` | This track has no radio | Does not offer one, without an error |
| `rate_limited` | The service asks to wait | Tries again later |
| `auth_required` | Sign-in needed, or it has expired | Shows the sign-in |
| `captcha` | The service wants an «I am not a robot» check | See below |
| `network` | The network | Offers «Retry» |
| `unsupported` | The plugin has no such call | Treated as an error of the app |
| `internal` | Anything else | Writes it to the log and shows a general error |

A `fetch` that never reached the network becomes `network` by itself, and anything thrown without a known code becomes `internal`.

**`captcha`.** When the service asks for a check, throw `captcha` with `url`, the check page. The app shows that page over everything, in the plugin's storage; the listener passes it, the app takes the `success_token` the page produces and calls `captcha(token)`, then repeats the failed call once.

- `back`: where the check page goes once passed, for a check that sets a cookie instead of giving a token. Reaching it counts as passed, and `captcha('')` is called.
- `manual: true`: the service answered something you do not recognise. `url` is a page of the service; the listener looks at it and taps «Done», which calls `captcha('')` and repeats the call once.

Calls the app makes in the background (`played`) never open a check; their failures are only logged.

## One plugin, music and video

A plugin for a service with both music and video can serve both halves of the app and stay one plugin: one id, one version, one sign-in, one set of shared settings. Instead of `kind`, its manifest has `sections`, each with its own name, capabilities and playback:

```json
"name": "Example",
"runtime": { "type": "webview", "files": ["music.js", "video.js"], "origin": "https://www.example.com" },
"auth": { "type": "webview", "login": "https://www.example.com/login", "optional": true },
"sections": {
  "music": { "name": "Example Music", "capabilities": { "search": {}, "home": true }, "metadata": "clean", "playback": { "proxy": "whole" } },
  "video": { "name": "Example Video", "capabilities": { "search": {}, "home": true, "details": true }, "playback": { "proxy": "none" } }
}
```

The music calls keep their names. The video calls get a `video.` prefix: `source['video.search']`, `source['video.home']`. `open`, `session` and `signOut` are shared and have no prefix.

When the two halves cannot live on one page — the service gives music and video different sessions on different sites — a section can have a `runtime` of its own: its own origin and files, on a page beside the first. That section answers its calls without the prefix, as a plugin of its own, but shares the plugin's id, version and cookies. Every file of every section must be in the plugin's `runtime.files`.

## Packaging and installation

1. **The author packs the plugin** with `spectoplay pack` ([spectoplay-cli](https://github.com/spectoplay/spectoplay-cli)). The folder (manifest and files) becomes one file, `name.mpspkg`. The code is encrypted with the **plugin key** and the package is signed with the **author key**. The manifest stays readable, so the server can check it, but nobody without the plugin key can read the code, Specto Play's server included. The tool prints the plugin key (`MPK1.…`); it is the same for every version of the plugin. The author key is made on the first `pack` and kept in `~/.mpsp/author.json`. Every new version must be signed with the same author key. **A lost author key means a new plugin:** there is no way to move a plugin to another key.
2. **The author shares the package and the plugin key** wherever they like: a website, a channel, by hand. Specto Play has no store.
3. **The listener copies their phone's key** in the app: Plugins › Install a New Plugin › Device Key.
4. **The listener sends the key and the package to [@spectoplay_bot](https://t.me/spectoplay_bot)** and pays 75 Telegram Stars. Before asking for payment, the server checks the author's signature, the manifest and the phone's key. Then it prepares an installation file, `name.mpsi`, for that one phone. Nothing is stored: the package and the file are deleted once sent.
5. **The listener opens the `.mpsi`** in the app: Plugins › Install from a File. The app asks for the plugin key once.

The installation file works only on the phone it was made for, only with that author's key, and only with the exact code that was packed. On the phone the code stays encrypted on disk.

A plugin with an id that is already installed from another author is not installed.

## Updates

Put the addresses of your packages in the manifest:

```json
"downloads": ["https://example.com/plugins/my_music.mpspkg", "https://github.com/me/my_music/releases/latest/download/my_music.mpspkg"]
```

Up to five `https://` links, so that one that stops working is not the end. Each must answer with the package itself, not with a page about it.

The app learns once a day that a newer version of an installed plugin exists. The listener sees «Update» on the plugin's page. When they tap it, the phone downloads the package from the first link that gives one, and the server prepares it for that phone free of charge. The installed version's licence is the proof that the plugin is already there. The new version is accepted only from the same author and only with a higher `version`.

The old version is removed only after the new one has started; if it does not start, the old one stays.

Without `downloads`, or when no link works, the listener installs the new version through the Telegram bot like a new plugin.

## Verified, not verified, private

The app labels every plugin, and the label is in the installation file's licence, so a plugin cannot claim it about itself.

- **Not verified**: the default for every package.
- **Verified**: this exact code was checked for passing the listener's data to third parties, logins, passwords and cookies among them. A changed code with the same version number is not verified any more. The content and its sources are not checked.
- **Private**: made by the author only for the phones they named.

Ordering a review and private plugins are not open to authors yet.

When the installed version was verified and the new one is not, the app asks the listener before updating.

## Limits

| | |
|---|---|
| One file of a plugin | 5 MB |
| A whole plugin, unpacked | 25 MB |
| A package downloaded for an update | 5 MB |
| `downloads` | up to 5 links |
| Connecting to a stream's server through the app's proxy | 15 seconds |
