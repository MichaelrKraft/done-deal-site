import type { Metadata } from "next";
import { Inter, Lato } from "next/font/google";
import "./globals.css";
import { SITE_URL } from "@/lib/site";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const lato = Lato({
  variable: "--font-lato",
  weight: ["400", "700"],
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Done Deal - AI Transaction Coordination for Real Estate",
  description: "Stop overpaying for transaction coordination. AI TCs are half the cost of a human TC. Save up to 21 hours per transaction with Done Deal.",
  keywords: ["AI transaction coordination", "real estate", "TC", "transaction coordinator", "real estate automation"],
  openGraph: {
    title: "Done Deal - AI Transaction Coordination",
    description: "AI-powered transaction coordination at 50% less than traditional services. 24/7 availability, zero human error.",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Done Deal - AI Transaction Coordination",
    description: "AI-powered transaction coordination at 50% less than traditional services. 24/7 availability, zero human error.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${inter.variable} ${lato.variable} antialiased bg-[#faf8f5] text-[#2c2420]`}>
        {children}
      </body>
    </html>
  );
}
