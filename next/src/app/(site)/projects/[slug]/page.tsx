import type { CSSProperties } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Page, { Arrow, Out } from "@/components/Page";
import Prose from "@/components/Prose";
import { getAllProjects, getProject } from "@/lib/content";
import { formatMonthYear } from "@/lib/date";

type Params = { params: Promise<{ slug: string }> };
const LINKS = [["paper", "Paper"], ["github", "Code"], ["dataset", "Dataset"], ["poster", "Poster"], ["demo", "Demo"]] as const;

export async function generateStaticParams() { return (await getAllProjects()).map((p) => ({ slug: p.slug })); }
// the world of a study as a still picture: for links that are shared, and for browsers without WebGL
const still = (world?: string | null) => `/scene/still/${world || "home"}.jpg`;

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const p = await getProject((await params).slug); if (!p) return { title: "Project not found" }; const title = p.short || p.title, description = p.description ?? undefined;
  return { title, description, openGraph: { title, description, type: "article", images: [{ url: still(p.world), width: 1200, height: 630 }] } };
}

export default async function Study({ params }: Params) {
  const { slug } = await params, p = await getProject(slug); if (!p) notFound();
  const all = await getAllProjects(), next = all[(all.findIndex((q) => q.slug === slug) + 1) % all.length], links = LINKS.flatMap(([k, name]) => (p.links?.[k] ? [[name, p.links[k] as string]] : [])), body = await p.body();
  return (
    <Page here="projects" className={"study"}>
      <section className="cover" data-world={p.world || undefined} style={(p.world ? { "--still": `url(${still(p.world)})` } : {}) as CSSProperties}>
        <a className="back leaf" href={p.featured ? "/" : "/projects"} aria-label="Back" />
        <div className="title">
          <p className="fig">{p.venue || formatMonthYear(p.date)}</p>
          <h1>{p.short || p.title}</h1>
          <p className="lead">{p.description}</p>
          {links.length > 0 && <ul className="links">{links.map(([name, url]) => <li key={name}><a href={url} target="_blank" rel="noopener noreferrer"><b>{name}</b><Out /></a></li>)}</ul>}
        </div>
        <div className="play" />
      </section>
      <article className="sheet">
        {p.short && p.short !== p.title && <h2 className="whole">{p.title}</h2>}
        <Prose node={body.node} />
        {next && next.slug !== slug && <p className="more"><a href={`/projects/${next.slug}`}><small>Next study</small>{next.short || next.title} <Arrow /></a></p>}
      </article>
    </Page>
  );
}
