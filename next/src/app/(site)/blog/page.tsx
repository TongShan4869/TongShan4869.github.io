import type { Metadata } from "next";
import Page, { Head } from "@/components/Page";
import { getAllPosts } from "@/lib/content";
import { formatMonthYear } from "@/lib/date";

export const metadata: Metadata = { title: "Blog", description: "Blog posts by Tong Shan on research, engineering, and music." };

export default async function Blog() {
  const posts = await getAllPosts();
  return (
    <Page here="blog">
      <Head word="Blog" sign="¶" cut="inkstand" />
      <ol className="posts">
        {posts.map((p, i) => (
          <li key={p.slug} className={`tilt-${i % 5}`}>
            <a className="slip leaf" href={`/blog/${p.slug}`}>
              {p.cover && <span className="plate"><img src={p.cover} alt="" loading="lazy" /></span>}
              <p className="fig"><time dateTime={p.date ?? undefined}>{formatMonthYear(p.date)}</time></p>
              <h2>{p.title}</h2>
              <p>{p.description}</p>
              {(p.tags?.length ?? 0) > 0 && <p className="fig tags">{p.tags?.join(" · ")}</p>}
            </a>
          </li>
        ))}
      </ol>
      {posts.length === 0 && <p className="none">No posts yet. Check back soon for new content.</p>}
    </Page>
  );
}
