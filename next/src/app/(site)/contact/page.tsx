import type { Metadata } from "next";
import Links from "@/components/Links";
import Page, { Head } from "@/components/Page";
import { getSiteSettings } from "@/lib/content";

export const metadata: Metadata = { title: "Contact", description: "How to reach Tong Shan." };

export default async function Contact() {
  const site = await getSiteSettings();
  return (
    <Page here="contact">
      <Head word="Contact" sign="@" cut="letterbox" />
      <div className="lines">
        <p className="mail"><small className="fig">Email</small><a href={`mailto:${site?.email}`}>{site?.email}</a></p>
        <Links className="links large" handles />
        {site?.formspreeId && (
          <form className="slip leaf" action={`https://formspree.io/f/${site.formspreeId}`} method="POST">
            <label>Name<input type="text" name="name" required autoComplete="name" /></label>
            <label>Email<input type="email" name="email" required autoComplete="email" /></label>
            <label>Message<textarea name="message" rows={5} required /></label>
            <button type="submit">Send message</button>
          </form>
        )}
      </div>
    </Page>
  );
}
