import { getSiteSettings } from "@/lib/content";
import { Out } from "./Page";

const NAMES = { githubUrl: "GitHub", linkedinUrl: "LinkedIn", scholarUrl: "Google Scholar", mediumUrl: "Medium", substackUrl: "Substack", xUrl: "X (Twitter)" } as const;

export default async function Links({ className = "links", handles = false }: { className?: string; handles?: boolean }) {
  const site = await getSiteSettings(); const list = (Object.keys(NAMES) as (keyof typeof NAMES)[]).flatMap((k) => (site?.[k] ? [[NAMES[k], site[k] as string]] : []));
  const handle = (url: string) => url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "").replace(/\?.*$/, "");
  return (
    <ul className={className}>
      {[...list, ["Music Portfolio", site?.musicUrl || "https://cuinmusic.com/"]].map(([name, url]) => <li key={name}><a href={url} target="_blank" rel="noopener noreferrer"><b>{name}</b><Out />{handles && <small>{handle(url)}</small>}</a></li>)}
    </ul>
  );
}
