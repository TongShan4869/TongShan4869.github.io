// Runs after `next build`. The pages are plain HTML with one script of their own (public/scene/js/main.js). None of them has a client component, so the browser does not need Next.js or React:
// their scripts are taken out of the exported pages. If you ever add a component with "use client", take this step out of "build" in package.json
import { readdir, readFile, writeFile, rm } from "node:fs/promises";
import path from "node:path";

const OUT = path.resolve("out");
async function* walk(dir) { for (const f of await readdir(dir, { withFileTypes: true })) { const p = path.join(dir, f.name); if (f.isDirectory()) { if (f.name !== "_next" && f.name !== "scene") yield* walk(p); } else yield p; } }

let pages = 0;
for await (const file of walk(OUT)) {
  if (file.endsWith(".txt") && !/robots\.txt$|LICENSE\.txt$/.test(file)) { await rm(file); continue; }      // what Next.js would have fetched when a link is pressed
  if (!file.endsWith(".html")) continue;
  const html = await readFile(file, "utf8");
  const plain = html
    .replace(/<script\b[^>]*\bsrc="\/_next\/[^"]*"[^>]*><\/script>/g, "")
    .replace(/<script>(?:\(self\.__next_f|self\.__next_f)[\s\S]*?<\/script>/g, "")
    .replace(/<script\b[^>]*\bid="_R_"[^>]*>[\s\S]*?<\/script>/g, "")
    .replace(/<link\b[^>]*\bas="script"[^>]*>/g, "")
    .replace(/<!--\/?\$-->|<!-- -->/g, "");
  await writeFile(file, plain); pages++;
}
await rm(path.join(OUT, "_next/static/chunks"), { recursive: true, force: true });
console.log(`finish: ${pages} pages without client scripts`);
