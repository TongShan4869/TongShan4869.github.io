import type { Metadata } from "next";
import NewsTape from "@/components/NewsTape";
import Page, { Head } from "@/components/Page";
import { getAllNews } from "@/lib/content";

export const metadata: Metadata = { title: "News", description: "News, invited talks, events, and media coverage from Tong Shan." };

const NAMES: Record<string, string> = { talk: "Talks", event: "Events", press: "Press" };

export default async function News() {
  const news = await getAllNews(), kinds = Object.entries(NAMES).filter(([kind]) => news.some((n) => n.category === kind));
  return (
    <Page here="news">
      <Head word="News" sign="*" cut="microphone" />
      <div className="news">
        <div>
          <p className="say">Invited talks, science events, and media coverage.</p>
          {kinds.length > 1 && (
            <fieldset className="kinds" aria-label="Show">
              {[["", "All"], ...kinds].map(([value, name]) => <label key={value}><input type="radio" name="kind" value={value} defaultChecked={!value} />{name}</label>)}
            </fieldset>
          )}
        </div>
        <NewsTape news={news} />
      </div>
    </Page>
  );
}
