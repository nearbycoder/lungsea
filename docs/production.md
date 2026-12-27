# Making Lungsea

## The airway

A player first uses the hook to take something out of the water. The next time, they put something back. That reversal is the starting point for the whole game. The yellow vehicle and the town are brass and glass. Pink cilia mark the living places where those mechanisms can help.

Bellweather has one connected cross section. The starting town blocks a vertical flue. Below it, the water forks around a septum into kelp beds and hot chimneys. The branches meet again above a field of retracting combs. The deepest hollows are dark enough to need a flash before they open. The journey back uses the same terrain, shortcuts and living reefs. The shape of that return depends on where the pilot planted their valves.

<details>
<summary>Story and postgame spoilers</summary>

The island has held its breath to keep the town dry. The pilot threads the return line through a Nightwell reef, a Narrows reef and a Bellmouth reef. The tow works through the ring beneath Highwater. Thrust east and release three separate stays while the line has tension. Once the town is clear, drive into the reopened flue.

The dock can still be visited after the ending. Replant the other five hollows, finish the field guide, rescue a fry from each lobe and finish a buoy circuit. Visit the heart one more time. Pip, a tiny luminous fry, joins the pilot. She can see loose bundles of brass, swim to them, pick them up and bring them to the boat. If the pilot gets there first, she lets go of the job. The save records the return leg of her delivery too.

Ruth keeps Highwater’s light above the old lamp shop. The Post page of the journal contains an optional letter from her sister Nell, a postmaster in the mountains. Nothing in either story depends on a player finding that connection.

</details>

## The dive computer

[Blood](https://blood-lang.org/) owns the authoritative simulation. The Wasm library has no imports. The host allocates a 432-slot Float64 frame in the module’s memory, keeps views over it and feeds it normalized axes and four button bits. Input edges are consumed once, even on a long display frame. Integration uses 60 fixed steps per second. The first 384 slots are durable. The remaining space is a short event queue drained after every command or step.

| Entry point | Purpose |
| --- | --- |
| `dive_chart` | Copy the authored tables of walls, sockets, items, hazards, jets, fauna, race hoops, fry and alveoli into scratch space |
| `dive_reset` | Initialize Highwater, tank, module costs, first target and the rest of a fresh frame |
| `dive_step` | Apply thrust, current, contacts, the winch, ecology, air, deliveries and the active objective |
| `dive_command` | Check and execute a purchase, recall, transfer or postgame assignment |
| `dive_valid` | Reject invalid indices, non-finite values and inconsistent totals before resuming |

The [layout](../lungsea/state.blood) is the source of the JavaScript field bindings. [World data](../lungsea/world.blood) supply 93 capsule walls, 12 expanding air sacs, 19 jets, 35 hazards, 44 salvage and air sites, ten sockets, ten specimen tracks, five stranded fry and ten hoops. The renderer, chart, tests and capture camera use the same tables. The browser’s route search draws a guide to the current Blood objective. It has no control over the pilot.

[Water](../lungsea/water.blood) applies continuous drag toward the local flow and requested thrust. Releasing the controls lets the hull drift. A brake raises damping. An eight-second breath has a short, strong exhale and a longer return stroke. The same signal drives currents, wall expansion and surges. Collision response changes the normal component of velocity and leaves glancing momentum intact. A separate [winch](../lungsea/winch.blood) checks line of sight, working distance and time under tension.

[Ecology](../lungsea/ecology.blood) resolves lamp range, curiosity, pressure timings, hits, tank use and the accumulating fractional income of the reef network. [Colony rules](../lungsea/colony.blood) handle local investments and rescues. [Navigation](../lungsea/navigation.blood) selects reachable goals and scores buoy runs. [Pip](../lungsea/apprentice.blood) finds visible scrap, reserves a bundle on pickup and credits the player on delivery.

Ship ranks cost 4, 10 and 18 brass. Each module starts at rank zero. A valve brings 4 brass, loose salvage brings 7, and a newly observed animal brings 3. Reefs cost a valve to grow. Their three specialty ranks cost 8, 20 and 43 brass, with the last rank unlocked by the local rescue. Skiffs work only while diving. Each living reef pays a base rate of 1 brass per 24 seconds, plus 12% of that base per deeper lobe and 65% per local co-op rank. Each courier module adds 55% of the combined rate. A co-op can also send a spare valve every five eligible shipments. There is no real-time waiting gate or offline timer.

## Ink, light and motion

The [illustration prompts](art.md) record the plates created with built-in OpenAI ImageGen. The cover established the hull, colour key and sense of scale. The other plates supply distant environments, the town, hull, cutaway, flora, anatomical texture, salvaged parts and the field station’s specimen drawings. The plates are served locally as WebP.

[Ocean](../site/play/ocean.js) composes the water, rock, plants, animals and craft in depth order with Canvas 2D. The bed builds irregular contours from the collision field. Membranes retract when a latch opens. The reef grows in layers around a planted wheel. It gains skiffs, shoots, pods and returning fry. [Fauna](../site/play/fauna.js) are drawn as moving fins, shells, eyes, bells and tentacles. The sub's [cable](../site/play/lantern.js) has articulated segments, drag and constraints. Its moving hook follows the winch spool. A separate surface scene draws the final swell, reflected sunlight and bobbing hull.

The image budget is capped in physical pixels. Performance mode lowers the cap, updates less often and reduces particle detail. Reduced motion removes impact shake, steadies the camera and slows decorative movement. Currents and breathing hazards retain their gameplay timings.

## Hydrophone

The [sound notes](sound.md) include the original score, effects and spoken scripts. OpenAI Sound provided the source performances. Two Voicecaster presets cover Ruth and Bellweather. The release contains 24 edited in-game lines, three music cues, twelve effects and four field recordings. The marketing site also has a separate narrated trailer score. The game decodes local files through Web Audio, ducks effects and music under speech and adjusts propulsion with the pilot’s input. The site’s specimen waveforms are sampled from the actual edited audio.

The sound sessions and their WAV and DAT receipts are production masters. They are excluded from the published distribution. Gameplay, testing and normal builds use the finished local files without model access, credentials or microphone permission.

## Recording the trailer

The finished film and English captions are in [media](../site/media/). [The camera](../scripts/capture.mjs) runs the shipped simulation, artwork, ocean renderer and ending. It captures two ticks per picture at 1600 × 900 and 30 fps. A [pilot](../scripts/camera.mjs) steers with ordinary axes and buttons, buys upgrades, and pauses by each new reef. The camera omits browser instruments and holds the heart for the dialogue beat. The time steps between captured frames are independent of how fast the machine can encode them.

The four journal photographs are frames 107, 1599, 657 and 2936 of the capture. [The edit](../scripts/trailer.py) cuts 14 real-time shots to an original minute of music, adds the [closing title](../scripts/card.mjs) from the website’s own artwork, rides the score under the voices and places game effects against the action. The output is 1280 × 720 H.264 High Level 3.1, 30 fps, with 48 kHz stereo AAC and a front-loaded movie index. The [WebVTT track](../site/media/trailer.vtt) includes the speakers and sound cues.

To capture new material with Node, Playwright Chromium, Python 3 and FFmpeg with libx264 and libwebp, run these commands after installing the development dependencies. The intermediate capture needs about 700 MB. Small variations in particles and rasterization are expected.

```sh
node scripts/capture.mjs
node scripts/card.mjs
python3 scripts/trailer.py plates picture
```

That generates a fresh set of stills and an unvoiced cut. The existing directory already contains the mastered release video. The separate `mix` and `mux` stages and the audio preparation scripts [sound.py](../scripts/sound.py) and [hydrophone.py](../scripts/hydrophone.py) document the production session. Repeating the audio edit needs corresponding local source recordings in `.work/sound/`. No audio step runs as part of `npm run build`.

## Storage and deployment

The keys are `lungsea.dive.v1`, `lungsea.settings.v1` and `lungsea.hydrophone.v1`. No telemetry is sent. The expedition and settings are separate so that a new game keeps the player’s accessibility choices. Changes to mission state, menu entry, visibility and periodic checkpoints save locally. The game continues in memory when the storage API throws.

The default branch contains the full project. The Pages branch contains only the contents of [site](../site/), including `.nojekyll`. Any static server that serves the directory with WebAssembly, video, audio and text/vtt MIME types can host the same files. Paths within the site are relative, including asset URLs resolved from ES modules. The development server uses the same `/lungsea/` prefix and supports media range requests.
