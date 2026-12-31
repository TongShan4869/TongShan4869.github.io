import type { getAllNews } from "@/lib/content";
import { CATEGORY_LABELS, formatMonthYear } from "@/lib/date";
import { Out } from "./Page";

type Item = Awaited<ReturnType<typeof getAllNews>>[number];

// News comes on a strip of paper, like the notes of what was said into the microphone
export default function NewsTape({ news }: { news: Item[] }) {
  return (
    <ol className="tape">
      {news.map((n) => (
        <li key={n.slug} className={n.category ?? undefined}>
          <p className="fig"><time dateTime={n.date ?? undefined}>{formatMonthYear(n.date)}</time><span>{CATEGORY_LABELS[n.category ?? ""] ?? n.category}</span></p>
          <h3>{n.link ? <a href={n.link} target="_blank" rel="noopener noreferrer">{n.title}<Out /></a> : n.title}</h3>
          {n.location && <p className="where"><em>{n.location}</em></p>}
          {n.description && <p>{n.description}</p>}
        </li>
      ))}
    </ol>
  );
}
