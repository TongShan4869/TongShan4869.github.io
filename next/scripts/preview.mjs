// node scripts/preview.mjs DIR : after `npm run build`, puts a copy of the site into DIR in which all pages live under one address and are told apart by what follows the #.
// Made for a private preview (a Claude artifact serves only files next to its page and passes on nothing but a plain #name). The site itself does not need this
import { readFile, writeFile, mkdir, rm, cp, readdir } from "node:fs/promises";
import path from "node:path";

const OUT = path.resolve("out"), DIR = path.resolve(process.argv[2] ?? "preview"), LIVE = "https://tongshan4869.github.io", used = new Set();
const name = (p) => p.replace(/^\/|\/$/g, "").replaceAll("/", "-") || "home";
async function* pages(dir) { for (const f of await readdir(dir, { withFileTypes: true })) { const p = path.join(dir, f.name); if (f.isDirectory()) { if (!["_next", "scene"].includes(f.name)) yield* pages(p); } else if (f.name.endsWith(".html")) yield p; } }

await rm(DIR, { recursive: true, force: true }); await mkdir(path.join(DIR, "pages"), { recursive: true });
let home, n = 0;
for await (const file of pages(OUT)) {
  const key = name(path.relative(OUT, file).replace(/\.html$/, "").replace(/^index$/, "")); let html = await readFile(file, "utf8");
  html = html
    .replace(/<link\b[^>]*rel="(?:stylesheet|preload|icon|apple-touch-icon)"[^>]*>/g, "").replace("</head>", '<link rel="stylesheet" href="look.css"></head>')
    .replace(/(src|href)="(\/[^"]*)"/g, (all, at, to) => {
      if (to.startsWith("//")) return all; if (to.startsWith("/images/")) { used.add(decodeURI(to)); return `${at}="${to.slice(1)}"`; } if (/^\/(scene|fonts)\//.test(to)) return `${at}="${to.slice(1)}"`;
      if (/\.\w+$/.test(to)) return `${at}="${LIVE}${to}"`; return `${at}="#${name(to)}"`;
    }).replaceAll("url(/scene/", "url(scene/");
  await writeFile(path.join(DIR, "pages", `${key}.html`), html); if (key === "home") home = html; n++;
}
const ABOUT = "Preview of a personal research website: a grey paper collage with one teal ink. The first page is a walk into the picture, past a nerve cell, half a cello grown together with half a banjo, a watch that has speaking trumpets for hands and a story round its dial, an oscilloscope, a tuning fork and a television; each is a door into a study with a small thing to play with. Further pages: projects, publications, news, blog, curriculum vitae, contact.";
home = home.replace(/<html\b/, "<html data-preview").replace(/<title>[^<]*<\/title>/, `<title>Research site preview</title><meta name="claude:search" content="${ABOUT}">`); await writeFile(path.join(DIR, "index.html"), home);
const css = (await readdir(path.join(OUT, "_next/static/css"))).filter((f) => f.endsWith(".css")); let look = ""; for (const f of css) look += await readFile(path.join(OUT, "_next/static/css", f), "utf8");
await writeFile(path.join(DIR, "look.css"), look.replace(/url\((["']?)\//g, "url($1"));
for (const d of ["scene", "fonts"]) await cp(path.join(OUT, d), path.join(DIR, d), { recursive: true, dereference: true });
for (const p of used) await cp(path.join(OUT, p), path.join(DIR, p), { recursive: true });
console.log(`preview: ${n} pages, ${used.size} pictures in ${DIR}`);
