# The scene: how the pictures of the site are made

Everything that is not text is painted on one canvas (`<canvas id="view">`) that lies behind every page. The text is ordinary HTML in front of it, so the site can be read, searched and printed without the canvas. Browsers without WebGL 2 get the class `flat` instead of `gl` and see the same pages set in plain type with the photographs in place.

There is no React in the browser. Next.js writes the pages, `next/scripts/finish.mjs` takes its scripts out again, and `public/scene/js/main.js` is the only script. **A component with `"use client"` would do nothing** unless that step is taken out of `build` in `package.json`.

## Files in `next/public/scene/js`

| File | What it does |
| --- | --- |
| `main.js` | The engine: size of the canvas, which page is shown, flights through doors, pointer, the opening |
| `route.js` | From page to page without loading everything anew: fetches the next page, swaps `main` and `.foot` |
| `steps.js` | One push = one step on the first page. Wheel, trackpad, finger, keys |
| `home.js` | The first page: every piece with its place. `P(wide, tall)` = one number for a wide window, one for a phone |
| `walk.js`, `stage.js` | The way into the depth; how pieces are placed and how they come in |
| `door.js`, `flight.js` | The five doors (`DOORS`) and the way through them |
| `world.js`, `worlds/*.js` | What lies behind a door, one file for each study |
| `play.js` | What one can do inside a study: tags, sliders, tones, reading aloud |
| `sheet.js` | Ordinary pages: hangs word, sign, thing (`THINGS`) and doors at the places the style sheet gives them |
| `ink.js`, `letters.js`, `gl.js` | Printing: letters, cut-outs, thin shapes, paper, grain; the lens; loading |
| `nerve.js`, `neuron.js` | The nerve fibres and the nerve cell |

The page tells the canvas what to paint through attributes: `data-word`, `data-sign`, `data-cut`, `data-around`, `data-world`, `data-door`. An element with one of them only keeps the place; its size and position come from `globals.css`.

## Adding things

**A study.** Create the project as before (Keystatic or `src/content/projects/<slug>/index.mdoc`). `short` is its name on tags and headings, `venue` the small line under it, `world` which door and world belong to it. On the first page there is room for the five studies that are there; which of them stands where is written in `home.js`. A featured project with a new world also needs a place there.

**A world.** Write `worlds/<id>.js` that returns a `World` (see `worlds/consonance.js`, the shortest one), a door in `DOORS` in `door.js`, its controls in `PLAY` in `play.js`, the choice in `keystatic.config.tsx`, and a still picture `public/scene/still/<id>.jpg` (1200 x 630): it is shown when a link to the study is shared, and to browsers without WebGL.

**The thing of a page.** `<Head word sign cut>` in `src/components/Page.tsx`. `cut` is the name of a picture in `public/scene/tex`; it needs an entry in `THINGS` in `sheet.js` (its circles and its star) and a place in `globals.css` (`.head .<name>`), once for wide windows and once for phones.

**A cut-out.** `next/scripts/scene/cut.py` cuts a photograph out and turns it to grey. The other scripts in that folder made the watch, the inkstand, the nerve cell, the letters, the fonts, the icon and the packed three.js; each says at its top how to run it.

## Looking at it

- `npm run dev` for texts and layout. There every link loads its page as usual.
- For the real thing: `npm run build`, then serve `next/out` with any static server.
- `node scripts/preview.mjs DIR` after a build writes a copy of the site that works from a single address (`#publications`, `#projects-…`), for a private preview.
- Try at least 1512 x 754, 390 x 844, 844 x 390 and an upright tablet (820 x 1180, it has rules of its own in `globals.css`), a study, and a page with *reduced motion*.
- On phones the bar of the browser may lie over the foot of the window. The first page is laid out for the height that is left (`.seen`, `fit()` in `gl.js`).
- The canvas never paints more points than the machine manages: when pictures come late it lowers the number of points (`keepPace` in `main.js`).

## Where the pictures come from

The photographs are in the public domain (CC0), from [Smithsonian Open Access](https://www.si.edu/openaccess). The last three pieces are not photographs: they were generated for cuinmusic.com.

| Picture | Thing | Museum number of the photograph |
| --- | --- | --- |
| `cello` | Nicolò Amati violoncello, the "Herbert", 1677 | National Museum of American History, NMAH-2008-6251-000003 |
| `banjo` | Boucher five-string fretless banjo, 1847 | NMAH-AHB2008q04336 |
| `watch` | Helen Keller's touch watch, about 1865. The case is the photograph, the figures on the dial are set anew | NMAH-99-36645 |
| `trumpet` | Speaking trumpet, the two hands of the watch | NMAH-AHB2011q00753 |
| `fork` | Adjustable tuning fork | NMAH-AHB2017q129907 |
| `typewriter` | Underwood Model 5, 1914 | NMAH-JN2014-3626 |
| `microscope` | R. & J. Beck microscope, about 1890 | NMAH-AHB2009q05364 |
| `inkstand` | Susan B. Anthony's inkstand, with a quill pen of about 1750 | NMAH-JN2013-1553, NMAH-JN2014-3979 |
| `letterbox` | Street lamppost letter box, 1889 | National Postal Museum, 1990.0473.1 |
| `microphone`, `scope`, `tv` | Studio microphone, oscilloscope, television | generated pictures, the same ones as on cuinmusic.com |

The story in the watch is the beginning of *Alice's Adventures in Wonderland* (Lewis Carroll, 1865). The two tunes in *Chimeric Music* are "Ode to Joy" and "Ah! vous dirai-je, maman". Tunes, tones and shapes in the worlds are examples of the idea, not recordings or data of the studies.

three.js is under the MIT licence (note at the top of `public/scene/lib/three.module.min.js`), the fonts are under the SIL Open Font License (`public/fonts/LICENSE.txt`).
