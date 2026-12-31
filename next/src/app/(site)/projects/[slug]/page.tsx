import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Page, { Arrow, Out } from "@/components/Page";
import Prose from "@/components/Prose";
import { getAllProjects, getProject } from "@/lib/content";
import { formatMonthYear } from "@/lib/date";

type Params = { params: Promise<{ slug: string }> };
const LINKS = [["paper", "Paper"], ["github", "Code"], ["dataset", "Dataset"], ["poster", "Poster"], ["demo", "Demo"]] as const;

export async function generateStaticParams() { return (await getAllProjects()).map((p) => ({ slug: p.slug })); }
export async function generateMetadata({ params }: Params): Promise<Metadata> { const p = await getProject((await params).slug); return p ? { title: p.short || p.title, description: p.description ?? undefined } : { title: "Project not found" }; }

export default async function Study({ params }: Params) {
  const { slug } = await params, p = await getProject(slug); if (!p) notFound();
  const all = await getAllProjects(), next = all[(all.findIndex((q) => q.slug === slug) + 1) % all.length], links = LINKS.flatMap(([k, name]) => (p.links?.[k] ? [[name, p.links[k] as string]] : [])), body = await p.body();
  return (
    <Page here="projects" className={"study"}>
      <section className="cover" data-world={p.world || undefined}>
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
