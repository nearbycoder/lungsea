# Lungsea

[Play the game](https://nearbycoder.github.io/lungsea/play/) · [Read Ruth’s dive log](https://nearbycoder.github.io/lungsea/) · [Watch the one-minute trailer](https://nearbycoder.github.io/lungsea/media/trailer-720.mp4) · [English captions](site/media/trailer.vtt)

[![A yellow sub casts a beam through the flooded lungs of Bellweather Island.](site/media/cover.webp)](https://nearbycoder.github.io/lungsea/play/)

Highwater slipped its moorings in a gale. Now there are fish outside the lighthouse windows, and the walls are breathing.

Take the controls of *Lantern*, a one-person bathysphere with a lamp, a winch and a very short supply of air. Ride the exhale through the flooded airways of Bellweather Island. Grow an oxygen reef in each of its five lobes. Then listen to what the island has to say about your town.

A complete, free, single-player browser game. No accounts, ads or runtime services. All artwork, audio, fonts and game files ship with the site.

## Your first dive

1. At the starting position, use the winch once and let the hook pull in the brass wheel. It gives you a valve **and** four brass. Open **Outfit** for a permanent upgrade.
2. Steer down to either pink hollow. Use the winch again, stay close and watch the reef grow. It refills your air, becomes a return point and starts sending brass to Highwater.
3. Try a surge on the next exhale. Follow the flecks of light, or open the chart to choose a different route. Flash the lamp to study wildlife and quiet stingers.

For an early challenge, grow your first reef and record the kettle curl in one outing. Its shell glints near the eastern hollow. Every new field note is worth three brass.

[![Lantern meets a thread skate in the Lattice.](site/media/lattice.webp)](https://nearbycoder.github.io/lungsea/#log)

## Controls

| Action | Keyboard | Mouse | Touch | Standard gamepad |
| --- | --- | --- | --- | --- |
| Steer | WASD or arrows | Hold toward destination | Drag a thumb in the water | Left stick or D-pad |
| Reel, graft or rig | Space or E | Click target, right-click or use Winch | Tap the winch action | A |
| Flash | F | Flash | Flash | X |
| Surge | Shift | Surge | Surge | B or RT |
| Brake | Hold C | Hold Brake | Hold Brake | Hold Y or LT |
| Chart / Outfit / Journal | M / U / L | Map / up arrow / Pause → Journal | Same as mouse | View / RB / LB |
| Pause or resume | Esc or P | Pause or Resume | Pause or Resume | Menu |
| Navigate menus | Arrows or Tab, Enter, Esc | Click | Tap | D-pad, A, B, right stick to scroll |

K toggles sound. Press / while diving for the full guide. If your browser blocks audio on controller input, press a key or click the page once to enable sound.

**Explorer** is the default. **Calm** gives unlimited air, gentler currents and softer impacts. **Squall** drains air faster and makes encounters more dangerous. Change conditions in Options at any point. Captions, guiding lights, reduced motion, performance mode, mute and separate level controls are available there too. Revisit spoken lines under Journal → Radio.

A failed dive returns you to your most recent safe berth with your cargo, reefs and upgrades intact. The browser saves your current expedition on this device. Leaving the tab pauses play. With storage blocked, you can finish in a single session. Changing devices, clearing site data or starting a new expedition will leave the old save behind.

## Build a living network

Each of ten possible sites changes a local passage. The first reef unlocks surge, and the chart can carry you to established reefs. Four ship modules each have three ranks. Pick a larger air flask, stronger screws, a longer optical winch or a faster courier rig. Each living reef can also take three ranks in one specialty.

- **Air gardens** expand the shelter, recharge surge and give you a shield as you leave.
- **Salvage co-ops** boost shipments and send spare valves when your racks have room.

After the main voyage, take short dives to restore the remaining sites, complete a ten-species survey, escort five lost fry and race ten buoys against your best time. The island has a last surprise for anyone who finishes all four assignments.

## Run locally

Use Node.js 20 or newer. The checked-in WebAssembly and static assets are ready to serve.

```sh
npm start
```

Open [the field station](http://127.0.0.1:8427/lungsea/) or [the game](http://127.0.0.1:8427/lungsea/play/). Use HTTP so browser modules, audio, WASM and captions load correctly. Set `PORT` to change the local port.

The simulation is written in [Blood](https://blood-lang.org/). Rebuild it on a POSIX system with the **0.0.28** toolchain. The wrapper locates the versioned installation, accepts `BLOOD_BIN` as an absolute compiler path and keeps compiler state under `.work/`.

```sh
npm run check
npm run build
npm test
npm run qa:balance
npm run qa:host
```

The build regenerates [the shared state indices](site/play/indices.js) from [state.blood](lungsea/state.blood), then compiles the package directly to [game.wasm](site/play/game.wasm). The native checks and shipped-module tests require no npm dependencies. For the browser suite, install the development tools too.

```sh
npm ci
npx playwright install chromium firefox webkit
npm run qa
npm run qa:site
npm run qa:access
npm run qa:focus
npm run qa:film
npm run qa:voyage -- --all
npm run qa:helm
```

See [verification notes](docs/qa.md) for individual tests, environment requirements and measured playing times. [Production notes](docs/production.md) cover the simulation, rendering, capture and publishing process.

## Files, credits and reuse

- [Blood package](lungsea/) and [browser host](site/play/)
- [Illustration prompts](docs/art.md) and [original sound prompts and dialogue](docs/sound.md)
- [Cover](site/media/cover.webp), [trailer](site/media/trailer-720.mp4), [WebVTT](site/media/trailer.vtt) and [Ruth’s voice sample](site/media/voice.mp3) — “Our little reef is breathing.”
- [MIT license for code](LICENSE) and [credits, third-party notices and media terms](site/credits.txt)

Original media are available under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) to the extent that rights apply. The fonts retain their SIL Open Font License. The game was made with OpenAI ImageGen illustrations and original OpenAI Sound music, effects and voice performances.

[Buy nearbycoder a coffee](https://buymeacoffee.com/nearbycoder)
