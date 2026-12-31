import type { CSSProperties, ReactNode } from "react";
import { getSiteSettings } from "@/lib/content";

const WAYS = [["home", "/", "Home"], ["projects", "/projects", "Projects"], ["publications", "/publications", "Publications"], ["news", "/news", "News"], ["blog", "/blog", "Blog"], ["cv", "/cv", "CV"], ["contact", "/contact", "Contact"]] as const;
export type Here = (typeof WAYS)[number][0];

export const Out = () => <svg viewBox="0 0 10 10" aria-hidden="true"><path d="M1 9 9 1M2.500 1H9v6.500" /></svg>;
export const Arrow = () => <svg className="arrow" viewBox="0 0 34 10" aria-hidden="true"><path d="M0 5h33M28.500 1 33 5l-4.500 4" /></svg>;

export default async function Page({ here, className, children }: { here?: Here; className?: string; children: ReactNode }) {
  const site = await getSiteSettings();
  return (
    <div id="page" className={className} data-here={here ?? ""}>
      <header className="top">
        <input type="checkbox" id="menu" aria-label="Menu" />
        <label htmlFor="menu" className="fold" aria-hidden="true"><b>Menu</b><b>Close</b></label>
        <nav className="ways" aria-label="Pages">
          {WAYS.map(([id, href, name]) => <a key={id} href={href} data-page={id} aria-current={id === here ? "page" : undefined}>{name}</a>)}
        </nav>
        <nav className="ways out" aria-label="Music"><a href={site?.musicUrl || "https://cuinmusic.com/"}>Music<Out /></a></nav>
      </header>
      <main>{children}</main>
      <footer className="foot">
        <p className="copy">© {new Date().getFullYear()} {site?.name ?? "Tong Shan"}</p>
        <p>Get in touch: <a href={`mailto:${site?.email}`}>{site?.email}</a></p>
        <p className="credit">Most collage pieces: Smithsonian Open Access (National Museum of American History, National Postal Museum), public domain.</p>
      </footer>
    </div>
  );
}

// A thing cut out of an old photograph (bare = without the thin circles round it). It only keeps the place: the canvas paints it there, and without the canvas the style sheet does
export const Cut = ({ name, bare }: { name: string; bare?: boolean }) => <i className={`cut thing ${name}`} data-cut={name} data-bare={bare ? "" : undefined} style={{ "--img": `url(/scene/tex/${name}.webp)` } as CSSProperties} aria-hidden="true" />;

// The head of a page: its name in black over one large sign in the colour of the page, and a thing cut out of an old photograph. The canvas paints all three, the words here are for readers and for machines without it
export function Head({ word, sign, cut, children }: { word: string; sign: string; cut: string; children?: ReactNode }) {
  return (
    <header className={`head head-${cut}`}>
      <i className="sign" data-sign={sign} aria-hidden="true" />
      <h1 className="word" data-word={word}>{word}</h1>
      <Cut name={cut} />
      {children}
    </header>
  );
}
