import type { Metadata } from "next";
import SiteLayout from "./(site)/layout";
import Page, { Arrow, Head } from "@/components/Page";

export const metadata: Metadata = { title: "Wrong address" };

export default function NotFound() {
  return (
    <SiteLayout>
      <Page className="lost">
        <Head word="Wrong address" sign="?" cut="letterbox">
          <p className="lead">No page lives here.</p>
          <p className="more"><a className="leaf" href="/">Back to the first page <Arrow /></a></p>
        </Head>
      </Page>
    </SiteLayout>
  );
}
