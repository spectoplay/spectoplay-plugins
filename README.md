# Specto Play plugins

[Specto Play](https://spectoplay.com) is a music and video player for Android. It has no catalogue of its own: everything beyond the phone's own files comes from **plugins**. A plugin is a manifest and a few JavaScript files. The app runs them on the listener's phone, calls their functions, and draws what they return in its own interface, so every plugin looks like the same player.

This repository is the plugin contract: the documentation, type definitions for your editor, JSON schemas, and two complete example plugins.

| | |
|---|---|
| [docs/how-it-works.md](docs/how-it-works.md) | How the app runs a plugin: the page, the network, sign-in, settings, errors, limits, packaging and installation |
| [docs/manifest.md](docs/manifest.md) | Every field of `manifest.json` |
| [docs/music-api.md](docs/music-api.md) | The music calls: search, streams, home screen, playlists, radio, artists… |
| [docs/video-api.md](docs/video-api.md) | The video calls: sections, tabs, video pages, channels, streams… |
| [types/](types) | `music.d.ts` and `video.d.ts`: hints and checks in VS Code |
| [schemas/](schemas) | `manifest.schema.json` and `video-sections.schema.json` |
| [examples/music-showcase](examples/music-showcase) | A music plugin that uses every music feature |
| [examples/video-showcase](examples/video-showcase) | A video plugin that uses every kind of video section |

Protocol version: **1**.

## A plugin in two files

`manifest.json`:

```json
{
  "$schema": "../../schemas/manifest.schema.json",
  "id": "0b5a3f4e-6c1d-4c8e-9a51-2f7d8e3b9c10",
  "handle": "my_music",
  "name": "My Music",
  "version": "0.1.0",
  "protocol": 1,
  "kind": "music",
  "permissions": { "domains": [] },
  "runtime": { "type": "webview", "files": ["api.js"], "origin": "https://api.example.com" },
  "capabilities": { "search": {} },
  "metadata": "clean",
  "playback": { "proxy": "whole" },
  "auth": { "type": "none" }
}
```

`api.js`:

```js
/// <reference path="../../types/music.d.ts" />

const fail = (code, message) => Object.assign(new Error(message), { code });

globalThis.source = {
  async open({ locale, region, settings }) {
    return { ok: true };
  },

  async search(query, { cursor }) {
    const page = Number(cursor) || 0;
    const response = await fetch(`https://api.example.com/search?q=${encodeURIComponent(query)}&page=${page}`);
    if (response.status === 429) throw fail('rate_limited', 'search: 429');
    const json = await response.json();
    return {
      items: json.results.map((t) => ({
        id: String(t.id),
        title: t.title,
        artists: [t.artist],
        album: t.album ?? null,
        duration: t.seconds ?? null,
        artwork: t.cover ?? null,
        uploader: null,
      })),
      cursor: json.hasMore ? String(page + 1) : null,
    };
  },

  async stream(id) {
    const response = await fetch(`https://api.example.com/tracks/${id}`);
    if (response.status === 404) throw fail('not_found', 'no track ' + id);
    const t = await response.json();
    return {
      track: { id, title: t.title, artists: [t.artist], album: null, duration: t.seconds, artwork: t.cover, uploader: null },
      formats: [{ url: t.mp3, mime: 'audio/mpeg', bitrate: null, size: null, init: null, index: null, headers: {} }],
      expires: null,
    };
  },
};
```

The plugin's page lives at `runtime.origin`, so its requests to `api.example.com` are the site's own: no CORS, and the site's cookies go with them.

That is a working plugin: search in the app finds tracks, and a tap plays them. Every other screen — a home page, playlists, radio, artists, suggestions — is one more function and one more word in `capabilities`. The examples show all of them.

## Where to start

1. Read [docs/how-it-works.md](docs/how-it-works.md) once: it is short, and it explains the rules the phone enforces.
2. Open the example closest to your plugin in VS Code. The `/// <reference>` line at the top gives hints for every call and field.
3. Write your own, with [music-api.md](docs/music-api.md) or [video-api.md](docs/video-api.md) open beside it.

## Getting a plugin onto a phone

Install the author's tool, [spectoplay](https://github.com/spectoplay/spectoplay-cli) (it needs [Node.js](https://nodejs.org) 22 or newer):

```
npm install -g https://github.com/spectoplay/spectoplay-cli/archive/refs/tags/v0.3.0.tar.gz
```

```
spectoplay new my-plugin      # a starter that works at once (--video for a video plugin)
spectoplay studio my-plugin   # the plugin in Chrome, drawn as on the phone: music and video
spectoplay dev my-plugin      # the capsule: the plugin from your computer on your phone
spectoplay pack my-plugin     # the package to give out, and its plugin key
```

The author gives out the package (`.mpspkg`) and its plugin key (`MPK1.…`). A listener sends the package, with their phone's key, to the Telegram bot [@spectoplay_bot](https://t.me/spectoplay_bot), which prepares an installation file (`.mpsi`) that works on that phone only. See [How it works → Packaging and installation](docs/how-it-works.md#packaging-and-installation). Questions are welcome at [support@spectoplay.com](mailto:support@spectoplay.com).

## Terms

Plugins are written and distributed by their authors, under the [developer terms](https://spectoplay.com/terms/#developers).

The documentation, types, schemas and examples in this repository are under the [MIT license](LICENSE): copy the examples into your own plugin freely.
