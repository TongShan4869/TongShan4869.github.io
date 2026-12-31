# CLAUDE.md

## Project Overview

Personal academic site of Tong Shan, deployed at https://tongshan4869.github.io. Built with Next.js as plain HTML pages, hosted on GitHub Pages. Its look is a printed paper collage that one walks into, the sister of [cuinmusic.com](https://cuinmusic.com/) with teal instead of pink.

**Read before changing anything one can see:** [DESIGN.md](DESIGN.md) (the look and its rules) and [docs/scene.md](docs/scene.md) (how the pictures are made, how to add a study, where every photograph comes from).

## Repository Structure

- `next/`: Next.js application (all source code lives here)
  - `src/app/(site)/`: the pages: home, projects, publications, news, blog, cv, contact
  - `src/app/api/` and `src/app/keystatic/`: dev-only Keystatic CMS routes (removed before the production build)
  - `src/app/globals.css`: the only style sheet, colours at its top
  - `src/components/`: `Page` (frame of every page, with `Head`, `Cut`, `Arrow`, `Out`), `Publication`, `NewsTape`, `Links`, `Prose`
  - `src/content/`: papers.bib, projects, blog posts and news as .mdoc, singletons as JSON
  - `src/lib/`: reading the content, dates, BibTeX
  - `public/scene/`: everything that paints: scripts, cut-out pictures, letters, stills. Plain JavaScript modules that go to the browser as they are, no build step
  - `public/images/`, `public/files/`, `public/fonts/`
  - `scripts/`: `finish.mjs` (part of the build), `preview.mjs`, and `scene/` (how pictures, letters and fonts were made)
- `.github/workflows/nextjs-deploy.yml`: CI/CD workflow
- `docs/plans/`: plans of the first version of the site (March 2026), history only

## Tech Stack

- **Pages**: Next.js 15 (App Router) with TypeScript, static export
- **Pictures**: three.js with own shaders on one canvas behind the text
- **Styling**: plain CSS in one file. No Tailwind, no animation library
- **CMS**: Keystatic (dev-only, local mode)
- **Deployment**: GitHub Pages

## Development

```bash
cd next
npm install
npm run dev     # Dev server at localhost:3000 (includes Keystatic admin at /keystatic)
npm run build   # Production static export to next/out/ (first remove src/app/api and src/app/keystatic, as CI does)
npm run lint    # ESLint
```

`npm run dev` loads every link as a new page. For the way through a door and from page to page, build and serve `next/out` with any static server.

## Deployment

- Pushes to `master` trigger the GitHub Actions workflow
- The workflow removes the dev-only Keystatic routes (`src/app/api/`, `src/app/keystatic/`) before building, since they are incompatible with static export
- Build output (`next/out/`) is deployed to GitHub Pages

## Key Constraints

- **Static export only**: no server-side features (API routes, SSR, middleware) in production. All pages must be statically exportable.
- **No client components**: the pages have no React in the browser. `scripts/finish.mjs` takes the scripts of Next.js out of the exported pages, so a component with `"use client"` would do nothing. What moves belongs in `public/scene/js`.
- **Keystatic is dev-only**: do not add production dependencies on its routes.
- **New dynamic routes** must include `generateStaticParams()` to work with static export.
- **Every page must be readable without the canvas**: text, links and images are ordinary HTML. Without WebGL 2 the site shows the same pages in plain type.

## Design in short

The whole of it is in [DESIGN.md](DESIGN.md).

- Whatever is in a picture has to do with the page it leads to, and one sees that at a glance.
- Paper, grey photographs, black type and one ink: teal. No second accent colour.
- Every page has one large word, one large sign, one thing and one family of thin lines. Neither crowded nor empty.
- One push of the wheel, of a finger or of a key is one step on the first page. No words that tell people to scroll.
- Slow and calm movement; everything stands still with *reduced motion*.

## Projects

- Projects live in `src/content/projects/<slug>/index.mdoc`.
- `short` is the name on tags and headings (the full `title` stands above the text of the study), `venue` the small line under it, `world` the picture that belongs to it. Without `world` the study shows a plain cover.
- The five studies on the first page and their places are written in `public/scene/js/home.js`.

## CV

- **Content descriptions**: use semicolons (`;`) as separators in JSON. The CV page splits on semicolons and starts a new line for each. Do not use periods as separators (they break on abbreviations like "K. Maddox").

## Blog Posts

- Blog posts live in `src/content/posts/<slug>/index.mdoc` using Markdoc format with YAML frontmatter.
- Frontmatter fields: `title`, `date` (YYYY-MM-DD), `description`, `tags` (array), `cover` (image path).
- Cover images go in `public/images/posts/` and are referenced as `/images/posts/<filename>`. The cover is also the picture of the post when its link is shared.
- Inline images for a post go in `public/images/posts/<slug>/` and are referenced as `/images/posts/<slug>/<filename>`.
- Posts are rendered by `Prose` and styled by `.sheet` in `globals.css`.
- Posts are sorted by date (newest first) on the blog page.

## News

- News items live in `src/content/news/<slug>/index.mdoc` (Keystatic `news` collection).
- Frontmatter fields: `title`, `date` (YYYY-MM-DD, required), `category` (`talk` | `event` | `press`), `location`, `description`, `link` (optional). The `body` is unused in rendering.
- They stand on a paper tape (`NewsTape`): all of them on `/news`, with a choice of category that works without a script (radio buttons and CSS), and the latest five at the end of the home page.
- Category labels and the `formatMonthYear` date formatter live in `src/lib/date.ts`.
