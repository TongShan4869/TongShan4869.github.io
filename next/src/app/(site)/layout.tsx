import type { ReactNode } from "react";

// Everything that is not text is painted on one canvas behind the page (public/scene). It starts with this script and reads from the page what it has to paint: see DESIGN.md
const READY = `(c=>{c.add(window.WebGL2RenderingContext?"gl":"flat");addEventListener("error",e=>{if(e.target.type==="module"){c.remove("gl");c.add("flat")}},true)})(document.documentElement.classList)`;

export default function SiteLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: READY }} />
      <canvas id="view" aria-hidden="true" />
      {children}
      <script type="module" src="/scene/js/main.js" data-dev={process.env.NODE_ENV === "development" ? "" : undefined} />
    </>
  );
}
