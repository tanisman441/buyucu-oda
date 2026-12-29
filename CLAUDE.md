# Büyücünün Odası — notes for Claude

A small browser 3D game: a Hogwarts-style tower dormitory, a shared corridor and an open terrace above the clouds.
The castle lives in **one file, `index.html`**; the two-player Kimim Ben table lives in `kimim/*.js` (Three.js 0.169 + cannon-es 0.20 from jsDelivr via an import map, no build step).
The UI text is **Turkish**; keep it that way.

## How work arrives here

Change requests are typed into a Claude Code cloud session by **Muse** (Meta's AI agent) on behalf of the owner.
Muse then plays the published build and comes back with feedback in the same session. So for every request:

1. Make the change in `index.html` (and `models/` if an asset is added).
2. Run `python tools/check.py` — it syntax-checks the module script with Node. You cannot open a browser here, so this is the minimum check; re-read the code you touched for runtime mistakes (undefined names, wrong order of declarations, NaN-producing math).
3. Commit with a short Turkish message and **push the current branch**. Any push to any branch triggers `.github/workflows/pages.yml`, which publishes to **https://tanisman441.github.io/buyucu-oda/** in ~1–2 minutes.
4. Reply in Turkish, short, in this shape:
   - **Ne değişti:** 1–3 bullets.
   - **Nasıl denenir:** concrete steps (where to walk, which key, what should happen).
   - **Sürüm:** the short commit sha. The game shows `sürüm <sha> · <dal> · <saat>` in the bottom-right corner, so Muse can confirm the new build loaded (reload with `?v=<sha>` to skip cache).

Keep each change small and testable; if a request is large, split it and say what comes next.

## Code map (`index.html`, sections start with `// ----------------`)

- textures (procedural canvas textures: stone, planks, rug, sky, flame/glow sprites)
- room (walls via `wall()`, window `WIN`, curtains), lights (`sun` follows the player, `hemi`, `winFill`, god-ray `rayMat`)
- furniture (bed, trunk, desk, wand, fireplace `FIRE`, cauldron, bookshelf, banner, rug, floating candles, dust)
- castle (door `doorState`, corridor `CX0..CX1 / CZ0..CZ1`, terrace `TX0..TX1 / TZ0..TZ1`, library east of the corridor (`libDoor`, `LIB_BOOKS`, `CX1+T..LX1 / LZ0..LZ1`), Great Hall south of the corridor (`HALL`, `hallDoor`, `updateHall()`), house dormitory east of the tower room (`DORM`, `dormDoor`, `paintDorm()`, `rest()`), spell-practice targets on the terrace (`dummies`, `hitDummy()`, `updatePractice()`), spell classroom north of the corridor (`CLASS`, `classDoor`, `BOARD_LINES`), potions classroom north of the corridor (`POT`, `potDoor`, `CAULDRONS`, `updatePotions()`), owlery in the terrace's north-east corner (`OWL`, `owlDoor`, `owls`, `updateOwls()`; round walls = ring of `box()` colliders + `owlDoorBox`), sky dome, distant towers, clouds) and **`zones` + `walkable()`**: the wizard may only stand inside these rectangles — extend `zones` when adding walkable space (a zone with `gate: <door state>` is only walkable while that door is open), and `box()` adds rectangular obstacles
- sound (`sfx`, all procedural Web Audio, positional; `star`, `fanfare`, `dialog`, `hit`, …; mute button `#snd` / M key, localStorage `buyucu-ses`)
- physics (`world`; meshes tagged with `solid()` become static boxes, `loose(mesh, kg, kind)` or `userData.dynGroup` become movable objects)
- character: three bodies in `rigs`, chosen on the start screen (`look.tip`): `bilge` (Meshy sage, default; clips made in `kimim/model.js`), `kiz` and `erkek` (Quaternius students, `oda/kisi.js`: `students()` tints cloth by house, skin and hair by `look`; also the NPCs in `STUDENTS`). `addRig()` registers a body, `setBody()` swaps `wiz.mixer/act/wand/tip/paint`; a new action needs a clip under the same name for all of them (`CLIPS`; `playOnce()` for one-shots)
- never stuck: `reachable()` floods the walkable floor from the corridor, `freeSpot()/settle()` move the wizard to the nearest reachable spot; call `settle()` after placing the wizard anywhere by code. Teleport: hold Space (`tpAim()`, `PLACES` for the number keys), a short press jumps
- collectible stars (`STARS`, `collectStar()`, localStorage `buyucu-yildizlar`)
- house points (`housePoints`, `addPoints()`, `POINTS`, localStorage `buyucu-puanlar`; HUD `#pts`, Great Hall plaques via `drawHallScore()`)
- composer (bloom, grade), input, quests (`Q`, `setQuest`), interactions (`currentAction()` drives the E key and the bottom hint), lights state (`lights`), spell (force orb), levitation (right-click grab, curtains drag), main loop `frame()`

`window.__dbg` exposes helpers (teleport via `__dbg.wiz.root.position`, `setView`, `frame`, …) for debugging — keep it.

`kimim/` (Guess-Who table in the dormitory, created by `createKimim` in index.html): `game.js` rules, bot, HUD, invite link and the friend's
avatar; `table.js` props, cards and bodies; `desteler.js` the three decks (24 characters + questions each; every character must stay distinguishable by the questions) and card drawing, portraits in `kart/<deck>.jpg` built by `tools/kartlar/` (`index.html?kaydet` draws, `birlestir.py` packs); the deck choice is synced as `set` + `setN` in each side's state; `model.js` the Meshy models (table, stool, professor/Alaz, clips made in code); `lobi.js` the decoration around the table; `net.js` PeerJS star network (up to 8, the inviter relays messages and grants the two seats, `onSeats`); `kimim.css`. Each side sends
only its own state, the secret card never leaves the browser before the round ends, and everything received is sanitised (`clean`, `pose`).
Test with two tabs: `__dbg.kimim.dbg`. New top-level files must be added to the `cp` line in `.github/workflows/pages.yml`.

`oda/oda.js` (`furnish()`) dresses the castle with CC0 Poly Haven models (`models/oda/*.glb`) and materials (`models/doku/*.webp`), and with Quaternius props and plants (`models/esya/prop.glb`, `doga.glb`: one named node per model, `put('<node>', …)` or instanced with `many()`). It hides the plain
built-in pieces tagged `eski('<kind>', mesh)` in index.html once the better model has loaded (they stay as physics bodies and as the fallback), adds
colliders for new furniture and returns the per-frame function that draws only rooms that can be seen. After placing furniture, check that every star, spot and door is still reachable.

## Rules

- No bundler, no npm install for the game; pin CDN versions exactly.
- Third-party assets must be CC0 or similarly free; record them in `models/CREDITS.txt`.
- Never commit secrets. The repo is public.
