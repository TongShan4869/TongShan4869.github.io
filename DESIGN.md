# Design System

## Overview

A research site that looks like a **printed paper collage one can walk into**. Grey photographs cut out with scissors, large black type, one coloured ink, thin circles, four-point stars, coarse grain. It is the sister of [cuinmusic.com](https://cuinmusic.com/): same paper, same type, same paper tags, same way of moving. Only the ink differs: teal here, pink there.

The feel is surreal and a little blurry, like an old print. Never glossy, never a realistic render.

Two rules come before all others:

1. **Whatever is in the picture has to do with the page it leads to, and one sees that at a glance.** Half a cello grown together with half a banjo is *Chimeric Music*; a watch that has speaking trumpets for hands and a story round its dial is *Temporal Integration of Speech*. A piece that has to be explained is the wrong piece.
2. **Neither crowded nor empty.** A page has one large word, one large sign, one thing, one family of lines.

How it is built, how to add a study and where every photograph comes from: [docs/scene.md](docs/scene.md).

## Colors

All of them are set once, at the top of `next/src/app/globals.css`. The canvas reads them from there.

- **Ink** `--ink` (#35b5c6): the one colour. Large signs, the worlds behind the doors.
- **Line** `--line` (#13879b): the same ink, darker, for thin lines, stars in the text, links. Readable on paper.
- **Pale** `--pale` (#f3fbfc): paper with a breath of the ink.
- **Paper** `--paper` (#e6e6e9): the ground of every page. **Leaf** `--leaf` (#f7f7f8): tags, slips, sheets that lie on it.
- **Coal** `--coal` (#19181d): type and solid shapes. **Night** (#131218): the ground of the worlds.

There is no second accent colour. Photographs are grey. Solid shapes such as stars are black; the ink is for signs, lines and worlds.

**Ink flip**: where black letters cross a letter in the ink of the page, they turn white (`Behind` in `ink.js`). It is the signature of both sites.

## Typography

- **Playfair**, black cut: the name, headings, large words. On the canvas they are outlines (`public/scene/letters.json`), sharp at any size, a little worn like wood type.
- **Old Standard TT**: running text. Its italic: names of studies on tags, leads, links.
- **B612 Mono**: figures, dates, venues.
- **Jiangcheng Lüdong Song**: only 单彤, in the seal.

The large word of a page is black and lies over one very large sign in the ink: `&` Projects, `§` Publications, `*` News, `¶` Blog, `CV`, `@` Contact, `?` for a wrong address.

## Elevation

Depth is real: the canvas is a space, and what is nearer moves more. On ordinary pages the sign lies behind the text and the thing in front of it, so they drift apart while one scrolls. Paper lies on paper with one short, soft shadow (`.leaf`). Slips and tags are turned by half a degree or less.

## Components

- **The walk** (first page): three windows deep. One push of the wheel, of a finger or of a key is one step; the eye never rests half way. First place: the name, a nerve cell, two doors. Second place: three doors. Then About, and from there the page scrolls as usual. There is no hint that says "scroll".
- **Door**: a cut-out thing with a hole, and in the hole the world of one study. Doors open by themselves in turn, about five seconds each, and at once under the pointer. A paper tag carries the name of the study. A press flies through.
- **World**: a moving print in three inks (night, ink, white) that fills the window, with one small thing to play with, on paper tags at its lower edge. The title lies on a sheet in the left corner.
- **Head of a page**: word, sign, thing, and round the thing one family of thin circles with a black star on one of them.
- **Slip** (publications), **tape** (news), **card** (blog), **fibre** (CV, a nerve fibre: every entry is a gap between two sleeves of myelin), **sheet** (long text).
- **Menu**: plain words, a small star under the page one is on. In a study it is printed on two strips of paper. On a phone it is a sheet that comes down.

## Motion

Slow and calm. A step of the walk takes about a second and a half, a flight through a door 2.5 s. Things float by a hair. Nothing blinks, nothing bounces. With *reduced motion* the pages change by a short fade and everything stands still.

## Do's and Don'ts

- **Do** ask of every new piece: would somebody who sees only this know which page it belongs to?
- **Do** keep the grain. It is what holds photographs, type and lines together.
- **Do** hang stars and beads on the lines instead of scattering them.
- **Do** keep lines off the words of the menu, off text and off faces.
- **Don't** add music notes as ornament, rings of spectrum bars, neon outlines, gradients or glass.
- **Don't** put new faces, people or single body parts into the pictures.
- **Don't** write captions that explain the picture, counts, or words that tell people what to do.
- **Don't** cover what makes a thing recognisable with its tag (the prongs of the tuning fork, the dial of the watch).
- **Don't** separate the lines of a CV entry with full stops: a semicolon begins a new line.
