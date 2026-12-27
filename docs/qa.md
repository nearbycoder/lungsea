# Verification

These checks use the static release under a `/lungsea/` subdirectory. The release build was repeated from a clean tree with Blood 0.0.24, Node.js 26.10.0 and Playwright 1.66.1 on Linux. The Wasm and generated bindings matched the checked-in bytes. Run commands from the repository root. [Build instructions](../README.md#run-locally) cover the compiler and browser setup.

## A dive from an empty log

In one timed Chromium run on Explorer, the keyboard pilot reached **A full breath** in **4 minutes 4 seconds**. The dive clock read 178.78 seconds. Real time included the opening, chart, shopping, a pause and reload, and all seven unskipped story lines. The pilot knew the route and used the guiding lights. This is a reproducible traversal measurement. A new player can stop, explore both sides of each lobe, take short outings and come back another day.

- The pilot hauled the opening valve and spent four brass on an air flask at three seconds of dive time. At seven seconds the first reef was breathing. That unlocked surge and the first skiff.
- A reload after two reefs restored the exact saved frame. The pilot then crossed the hot vents, combs and Nightwell, reached the heart, rigged three pulleys, hooked Highwater and released all three stays under tension. The town moved from 3200 to 4490 world units, leaving the daylight flue clear.
- At the ending the pilot had five reefs, three species, all four modules at rank II and 57 brass delivered by skiffs. It took one launch.
- At **9 minutes 56 seconds** of total wall time the same expedition had reached ten reefs, ten field notes, five rescued fry, a 37.28 second circuit and the last encounter at the heart. The pilot had developed a rank III air garden and a rank III salvage co-op. The log recorded 503.17 seconds at sea, three launches including transfers, and 358 brass shipped.

A second full pass deliberately interrupted the voyage nine times. It compared all 384 saved values after the second reef, during the first conversation, with one stay free, during the last ascent scene, at the daylight menu, while escorting a fry, partway through the buoy circuit, during the optional encounter and with the companion on board. Each frame restored exactly. The run completed all four assignments in 9 minutes 52 seconds including those reloads.

The keyboard voyage uses browser key presses, Tab and Enter. It observes a copy of the same simulation data as the save writer. The browser tests expose that copy by instrumenting the return value in `engine.js` at request time. They never set the game state, advance the clock, grant cargo, teleport to an objective or bypass an encounter. The release contains no such test interface. The shorter input and site tests run the distribution unmodified.

A separate set of real-time voyages starts from new storage in each browser context. Each uses one input method for every action, including the title, shop, retries and tow. Touch uses a 390 × 844 portrait viewport at double pixel density with two simultaneous Chrome DevTools touch contacts. The controller is a software standard-mapping pad wired to `navigator.getGamepads()`. The mouse drives by holding and moving the pointer, releasing to click action buttons.

| Explorer voyage | Time to daylight | Seconds at sea | Launches |
| --- | ---: | ---: | ---: |
| Keyboard with chart, reload and eight purchases | 4:04 | 178.78 | 1 |
| Mouse with one flask | 4:51 | 249.42 | 3 |
| Touch with one flask | 4:49 | 247.28 | 3 |
| Simulated controller with one flask | 3:47 | 187.62 | 1 |

An additional controller run with the courier rig instead of a larger tank took 4 minutes 28 seconds and three launches. The Outfit menu now sends the first Down from the tabs to the first affordable module on every layout.

<details>
<summary>Browser captures from the timed runs, including the ending</summary>

Lantern takes the strain beneath Highwater in the two-thumb run.

<img src="verification/tow.webp" width="348" alt="The touch joystick, towline strain gauge and task to release three stays beneath Highwater.">

The keyboard run reaches daylight with 2:58 on the underwater clock. Menus and conversations stop that clock.

![A full breath, with five reefs and 57 brass shipped.](verification/daylight.webp)

The same log after the optional dives shows the completed survey, best circuit time and final passenger.

![The journal shows Pip on board, all ten reefs, ten species, five rescues and a 37.28 second circuit.](verification/complete.webp)

</details>

## Route and resource checks

Five pairs of hollows give 32 possible sets of first grafts. The fixed-step pilot completed all 32 sets under each of six conditions. Times below only count active simulation. They exclude story playback, menus and loading. Retries are totals across all 32 runs in the row.

| Pilot | Seconds at sea | Retries |
| --- | ---: | ---: |
| Explorer, regular purchases | 153–173 | 0 |
| Explorer, only one flask | 174–246 | 13 |
| Explorer, buy air only on retry | 190–246 | 41 |
| Explorer, brake at discoveries and coast often | 238–268 | 0 |
| Calm, deliberate pace without purchases | 273–306 | 0 |
| Squall, regular purchases | 153–207 | 13 |

The hardest stretch with a small tank was crossing from the Narrows into Nightwell. Collisions with hunters can cost several seconds of air in an instant. Flash them, wait still for them to drift away or surge through them. In a low tank, the blue marker points to an unobstructed air pearl if there is one nearby. The retry menu can fit a flask using earned brass. Calm keeps the air supply full.

A separate fixed-step run bought all **42 ranks** from a new save. The four ship modules cost 128 brass in total. The ten reefs cost another 710, split across five air gardens and five co-ops. After 556.6 simulated seconds and three circuit finishes, the pilot had received 594 brass by skiff. The rest came from active play. The test checked that every specialty was fully funded, further purchases were refused, the save restored exactly and another timed circuit could start.

For a first-dive challenge, plant the **East lip** reef and flash the **kettle curl** in the same outing. The Wasm test does it in under 20 seconds without a previous upgrade. The valve and the field note yield seven brass together.

## Reproduce the checks

| Command | Coverage |
| --- | --- |
| `npm run check` and `scripts/blood lint` | Blood 0.0.24 type check, ten native tests and lint. Covers contacts, tide, grafts, air, recovery, earnings, tow tension and save validation. |
| `npm run build` and `npm test` | Rebuild the Wasm and bindings. Run seven simulation checks and three distribution checks. Includes a save in the middle of a reel, all first graft sets, malformed saves, co-op deliveries and a saved companion pickup that credits exactly once. |
| `npm run qa:balance` | Exercise all 192 combinations in the table. |
| `npm run qa:host` | Compare every public file to the release tree, check response types, validate downloaded Wasm and seek to three offsets in the film. |
| `npm run qa` | Keyboard, mouse, touch, pad, blocked storage, empty tank, retry with a purchase, Firefox and WebKit. Includes pause on blur, continuing, a cancelled reset, a confirmed reset and settings persistence. |
| `npm run qa:site` | Marketing site, game links, gallery, guide, hydrophone, unlocked fourth recording, blocked storage, trailer playback, captions and seeking. |
| `npm run qa:film` | Play the complete minute in Chromium and compare all 20 active cues to WebVTT. Decode all 43 MP3s using Web Audio and check the durations of all 24 performed lines. |
| `npm run qa:access` | 26 axe-core scans on desktop and mobile. Includes the four different in-dive shortcut displays. |
| `npm run qa:focus` | Check that the arrow keys can reach every enabled control across ten menus at five viewport sizes. |
| `npm run qa:voyage -- --all` | Real-time keyboard journey through the optional story. Omit `-- --all` to finish after opening the postgame. Add `--interruptions` after `--all` to reopen the tab during the story, tow, rescues, race and ending. |
| `npm run qa:helm` | Real-time controller, touch and mouse journeys. Append `-- touch`, `-- mouse` or `-- pad` for just one. |

Run `npm ci` and install the Playwright browsers and their system dependencies for browser checks. WebKit on Linux needs working GStreamer H.264 and AAC decoders. Set `WEBKIT_EXECUTABLE_PATH` if using a custom Playwright WebKit launcher. The site, browser, film, access, focus, host and voyage checks accept `LUNGSEA_URL` with a trailing slash, for example `https://nearbycoder.github.io/lungsea/`. The flight tests write screenshots and logs under the ignored `.work/` directory. Set `CAPTURE=1` for site screenshots.

## Observations and limits

- On GitHub Pages the host check fetched 105 resources totalling 40,251,312 bytes. They matched the local distribution, including the two HTML documents at their directory URLs. The Wasm response used `application/wasm`, the film `video/mp4`, the track `text/vtt` and the MP3s `audio/mp3`. The local server uses `audio/mpeg` for the same sound files. All three range reads matched the corresponding movie bytes.
- The public keyboard run reached daylight in 4 minutes 20 seconds including the reload, all seven story lines and eight purchases. It took one launch, moved the town through all three stays, and started a rescue from the postgame journal. A separate two-contact touch run on the public site reached daylight in 4 minutes 25 seconds with one air retry and a single flask upgrade.
- The site was exercised in Chromium at 1366 × 768, 390 × 844, 320 × 568, 812 × 375 and 768 × 1024. Desktop Firefox and WebKit also passed launch, controls, video, captions and seeking. The long journeys ran in Chromium.
- Both the local and public films ran for 60 seconds with all 20 caption cues, 1,800 frames and zero reported drops on the test host. Speech, the music mix, scene transitions and representative gameplay frames were also reviewed during editing. Playback performance depends on hardware and network conditions.
- The tests use browser emulation for mobile input and a simulated pad. Physical phones and consoles, real gamepad models and assistive technology hardware were not tested. Automated accessibility checks do not measure how well a person can navigate a visual underwater environment by sound alone.
