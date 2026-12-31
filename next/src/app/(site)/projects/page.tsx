import type { Metadata } from "next";
import Page from "@/components/Page";
import { getAllProjects } from "@/lib/content";

export const metadata: Metadata = { title: "Projects", description: "Studies by Tong Shan on how the brain hears speech and music." };

export default async function Projects() {
  const projects = await getAllProjects();
  return (
    <Page here="projects">
      <header className="head head-projects">
        <i className="sign" data-sign="&amp;" aria-hidden="true" />
        <h1 className="word" data-word="Projects">Projects</h1>
      </header>
      <ol className="studies">
        {projects.map((p, i) => (
          <li key={p.slug} className={i % 2 ? "right" : "left"}>
            <a href={`/projects/${p.slug}`}>
              {p.world ? <i className={`cut world ${p.world}`} data-world={p.world} aria-hidden="true" /> : p.cover && <img className="cut world" src={p.cover} alt="" loading="lazy" />}
              <div className={`slip leaf tilt-${i % 5}`}>
                <h2>{p.short || p.title}</h2>
                {p.short && p.short !== p.title && <h3>{p.title}</h3>}
                <p>{p.description}</p>
                <p className="fig">{[p.venue, ...(p.tags ?? [])].filter(Boolean).join(" · ")}</p>
              </div>
            </a>
          </li>
        ))}
      </ol>
    </Page>
  );
}
