import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Page, { Arrow } from "@/components/Page";
import Prose from "@/components/Prose";
import { getAllPosts, getPost } from "@/lib/content";
import { formatMonthYear } from "@/lib/date";

type Params = { params: Promise<{ slug: string }> };
export async function generateStaticParams() { return (await getAllPosts()).map((p) => ({ slug: p.slug })); }
export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const p = await getPost((await params).slug); if (!p) return { title: "Post not found" };
  const title = p.title, description = p.description ?? undefined;
  return { title, description, openGraph: { title, description, type: "article", publishedTime: p.date ?? undefined, images: [p.cover ?? "/scene/still/home.jpg"] } };
}

export default async function Post({ params }: Params) {
  const post = await getPost((await params).slug); if (!post) notFound(); const body = await post.body();
  return (
    <Page here="blog" className="post">
      <header className="head head-post">
        <i className="sign" data-sign="¶" aria-hidden="true" />
        <p className="fig"><time dateTime={post.date ?? undefined}>{formatMonthYear(post.date)}</time>{(post.tags?.length ?? 0) > 0 && <span>{post.tags?.join(" · ")}</span>}</p>
        <h1>{post.title}</h1>
      </header>
      <article className="sheet">
        {post.cover && <img className="opener" src={post.cover} alt="" />}
        <Prose node={body.node} />
        <p className="more"><a href="/blog">All posts <Arrow /></a></p>
      </article>
    </Page>
  );
}
