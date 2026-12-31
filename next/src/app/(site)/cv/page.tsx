import type { Metadata } from "next";
import Page, { Head } from "@/components/Page";
import { getCV, getSiteSettings } from "@/lib/content";

export const metadata: Metadata = { title: "CV", description: "Curriculum vitae of Tong Shan." };

// descriptions are lists: a semicolon begins a new line (never a full stop, it also stands in names)
const lines = (s: string) => s.split(/;\s*/).map((t) => t.replace(/\.$/, "").trim()).filter(Boolean);

type Entry = { title: string; year: string; at?: string; text?: string; kind?: string };
// A list of stations along a nerve fibre: every entry is a gap between two sleeves of myelin
function Fibre({ name, list }: { name: string; list: Entry[] }) {
  return (
    <section className="cv">
      <h2>{name}</h2>
      <ol className="fibre">
        {list.map((e, i) => (
          <li key={i}>
            <p className="fig">{e.year}{e.kind && <span>{e.kind}</span>}</p>
            <div><h3>{e.title}</h3>{e.at && <p className="where"><em>{e.at}</em></p>}{e.text && <ul>{lines(e.text).map((t) => <li key={t}>{t}</li>)}</ul>}</div>
          </li>
        ))}
      </ol>
    </section>
  );
}

export default async function CV() {
  const [cv, site] = await Promise.all([getCV(), getSiteSettings()]); if (!cv) return null;
  return (
    <Page here="cv">
      <Head word="Curriculum Vitae" sign="CV" cut="microscope"><p className="more"><a className="leaf" href={site?.cvPdfPath || "/files/cv.pdf"} target="_blank" rel="noopener noreferrer" download>Download PDF</a></p></Head>
      <div className="cvs">
        <Fibre name="Education" list={cv.education.map((e) => ({ title: e.degree, year: e.year, at: e.institution, text: e.description }))} />
        <Fibre name="Experience" list={cv.experience.map((e) => ({ title: e.title, year: e.year, at: e.institution, text: e.description }))} />
        <Fibre name="Awards" list={cv.awards.map((e) => ({ title: e.title, year: e.year }))} />
        <Fibre name="Conferences & Presentations" list={cv.conferences.map((e) => ({ title: e.title, year: e.year, at: e.venue, kind: e.type }))} />
        <section className="cv"><h2>Skills</h2><ul className="words">{cv.skills.map((s) => <li key={s}>{s}</li>)}</ul></section>
        <section className="cv"><h2>Languages</h2><ul className="words">{cv.languages.map((s) => <li key={s}>{s}</li>)}</ul></section>
        <section className="cv"><h2>Memberships</h2><ul className="stars">{cv.memberships.map((m) => <li key={m.name}>{m.name}{m.description && <small>{m.description}</small>}</li>)}</ul></section>
      </div>
    </Page>
  );
}
