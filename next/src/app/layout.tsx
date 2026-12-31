import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Tong Shan", template: "%s | Tong Shan" },
  description: "Researcher, Engineer, Creator. Auditory neuroscience, hearing science, and music.",
  metadataBase: new URL("https://tongshan4869.github.io"),
  openGraph: { title: "Tong Shan", description: "Research and development by Tong Shan: how the brain listens to speech, to music, to the world.", images: [{ url: "/scene/still/home.jpg", width: 1200, height: 630 }], type: "website" },
  twitter: { card: "summary_large_image" },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#e6e6e9" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}
