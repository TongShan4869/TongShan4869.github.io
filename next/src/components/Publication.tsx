import type { Publication as Pub } from "@/lib/publications";
import { Out } from "./Page";

// Cu's own name stands out among the authors
const Authors = ({ list }: { list: string[] }) => <>{list.map((a, i) => { const [last, first = ""] = a.split(/,\s*/), name = `${first} ${last}`.trim(); return <span key={a}>{i > 0 && ", "}{last === "Shan" ? <mark>{name}</mark> : name}</span>; })}</>;

export default function Publication({ pub, i = 0 }: { pub: Pub; i?: number }) {
  const url = pub.html ?? pub.url ?? (pub.doi ? `https://doi.org/${pub.doi}` : null), inside = (
    <>
      <h3>{pub.title}</h3>
      <p className="who"><Authors list={pub.authors} /></p>
      <p className="where"><em>{pub.journal}</em>{pub.volume && <span> {pub.volume}</span>} <span className="fig">{pub.year}</span>{pub.type === "phdthesis" && <span className="fig"> Ph.D. thesis</span>}{url && <Out />}</p>
    </>
  );
  return <li className={`slip leaf tilt-${i % 5}`}>{url ? <a href={url} target="_blank" rel="noopener noreferrer">{inside}</a> : <div>{inside}</div>}</li>;
}
