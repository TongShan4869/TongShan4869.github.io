# TongShan4869.github.io

Personal academic site of Tong Shan: https://tongshan4869.github.io. A printed paper collage that one walks into, built with Next.js, three.js and Keystatic CMS.

- What it should look like and why: [DESIGN.md](DESIGN.md)
- How the pictures are made, how to add a study, where the photographs come from: [docs/scene.md](docs/scene.md)

## Development

```bash
cd next
npm install
npm run dev
```

Visit `http://localhost:3000` for the site and `http://localhost:3000/keystatic` for the CMS admin.

## Build

```bash
cd next
npm run build
```

Static output is generated in `next/out/`. The two folders `src/app/api` and `src/app/keystatic` only work in development; the workflow removes them before it builds.

## Deployment

Deployed to GitHub Pages via GitHub Actions on every push to `master`.
