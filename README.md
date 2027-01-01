# Woodshed

A guitar practice app: scrolling tabs, chord charts, a jam mode, a 30-lesson learning path with scoring, scales, a tuner, a metronome and an amp.

Live app: https://woodshed.immortalvenm.workers.dev

## What is where

| Path | What it is |
|---|---|
| `public/index.html` | The whole app: page, styles and code |
| `public/s/*.mp3` | Recorded sounds: steel-string acoustic (`st`), electric (`el`), bass (`ba`), drums (`dr`) and the studio jam track (`jam`) |
| `public/s/bg.jpg` | The metal background artwork |
| `public/s/v/*.mp3` | Spoken coach tips, named by level and lesson (`L0-0` is level 1, lesson 1) |
| `src/worker.js` | The Cloudflare Worker that serves the app and syncs progress |
| `schema.sql` | The D1 database table used for sync |
| `wrangler.jsonc` | Cloudflare settings |

## Run it on your PC

You need [Node.js](https://nodejs.org).

```
npx wrangler d1 execute woodshed --local --file schema.sql
npx wrangler dev
```

Open the address it prints. This uses a separate local database, not your real progress.

## Put a change live

Pushing to `main` publishes the app automatically. Cloudflare watches this repo and runs `npx wrangler deploy`. You can see each build in the Cloudflare dashboard, under the `woodshed` Worker.

## Sync code

The 20-character sync code is a password. Never commit it here. The Worker stores only a hash of it.

To run your own copy, create your own D1 database and put its id in `wrangler.jsonc`.

## Credits

- Acoustic guitar: [Meta Steel Guitar](https://github.com/facebookincubator/Meta-open-sound), public domain (CC0).
- Electric guitar and bass: [Karoryfer sample libraries](https://github.com/sfzinstruments), public domain (CC0).
- Drums: Virtuosity Drums, played by Austin McMahon, public domain (CC0).
- Studio jam, coach voice and the background artwork (`public/s/bg.jpg`): generated with ElevenLabs. They are here as part of this app and are not offered for reuse. ElevenLabs' terms apply.
