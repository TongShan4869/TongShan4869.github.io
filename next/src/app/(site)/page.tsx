import Links from "@/components/Links";
import NewsTape from "@/components/NewsTape";
import Page, { Arrow, Cut } from "@/components/Page";
import Publication from "@/components/Publication";
import { getAbout, getAllNews, getFeaturedProjects, getSiteSettings } from "@/lib/content";
import { getSelectedPublications } from "@/lib/publications";

export default async function Home() {
  const [projects, about, news, site] = await Promise.all([getFeaturedProjects(), getAbout(), getAllNews(), getSiteSettings()]);
  return (
    <Page here="home">
      {/* the walk: three windows deep. The canvas paints it (public/scene/js/home.js); the tags are the doors into the studies */}
      <section className="walk">
        <div className="hud">
          <div className="first">
            <h1>Tong Shan <span lang="zh">单彤</span></h1>
            <p className="rd">Research &amp; Development</p>
            <p className="motto">Science is art.</p>
          </div>
          <nav className="doors" aria-label="Studies">
            {projects.map((p) => <a key={p.slug} className="door leaf" href={`/projects/${p.slug}`} data-door={p.world || undefined}><b>{p.short || p.title}</b>{p.venue && <small>{p.venue}</small>}</a>)}
          </nav>
        </div>
      </section>
      <section className="about" id="about">
        {about?.photo && <figure className="photo leaf" data-around="photo"><span><img src={about.photo} alt="Tong Shan" width={900} height={900} loading="lazy" decoding="async" /></span></figure>}
        <div className="me">
          <h2>Hey there! I am Tong <em>(aka. Cu)</em>.</h2>
          <p className="role">{site?.tagline}</p>
          <p className="lead">{about?.bioShort}</p>
          <Links />
        </div>
      </section>
      <section className="part some">
        <Cut name="typewriter" bare />
        <h2 className="word" data-word="Publications">Publications</h2>
        <ol className="slips">{getSelectedPublications().map((p, i) => <Publication key={p.key} pub={p} i={i} />)}</ol>
        <p className="more"><a href="/publications">All publications <Arrow /></a></p>
      </section>
      <section className="part latest">
        <h2 className="word" data-word="News">News</h2>
        <Cut name="microphone" />
        <NewsTape news={news.slice(0, 5)} />
        <p className="more"><a href="/news">All news <Arrow /></a></p>
      </section>
    </Page>
  );
}
