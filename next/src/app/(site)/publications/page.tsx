import type { Metadata } from "next";
import Page, { Head } from "@/components/Page";
import Publication from "@/components/Publication";
import { getPublicationsByYear } from "@/lib/publications";

export const metadata: Metadata = { title: "Publications", description: "Academic publications and conference presentations by Tong Shan." };

const PRESENTATIONS = ["ARO Mid-Winter Meeting 2024", "ARO Mid-Winter Meeting 2023", "ARO Mid-Winter Meeting 2022", "ARO Mid-Winter Meeting 2021", "ARO Mid-Winter Meeting 2020", "ARO Mid-Winter Meeting 2019", "Auditory System Gordon Research Conference/Seminar 2022", "Organization for Human Brain Mapping Conference 2017"];

export default function Publications() {
  const years = [...getPublicationsByYear()].sort(([a], [b]) => b - a); let n = 0;
  return (
    <Page here="publications">
      <Head word="Publications" sign="§" cut="typewriter" />
      <div className="years">
        {years.map(([year, pubs]) => (
          <section key={year} className="year">
            <h2>{year}</h2>
            <ol className="slips">{pubs.map((p) => <Publication key={p.key} pub={p} i={n++} />)}</ol>
          </section>
        ))}
      </div>
      <section className="plain">
        <h2>Conference Presentations</h2>
        <ul className="stars">{PRESENTATIONS.map((p) => <li key={p}>{p}</li>)}</ul>
      </section>
    </Page>
  );
}
