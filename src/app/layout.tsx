import type { Metadata } from "next";
import localFont from "next/font/local";
import { Plus_Jakarta_Sans } from "next/font/google";
import { SupportPrompt } from "@/components/SupportPrompt";
import "./globals.css";

// Google Sans (SIL Open Font License), subset to Latin and served from this app.
const googleSans = localFont({
  src: [
    { path: "./fonts/GoogleSans-Latin.woff2", weight: "400 700", style: "normal" },
    { path: "./fonts/GoogleSans-Italic-Latin.woff2", weight: "400 700", style: "italic" },
  ],
  variable: "--font-google-sans",
  display: "swap",
});

// Plus Jakarta Sans for the hero title
const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], weight: ["600", "700", "800"], variable: "--font-jakarta", display: "swap" });

export const metadata: Metadata = {
  title: "Harvard-Style Resume Builder — Free, No Account",
  description:
    "Build a clean Harvard-style resume or academic CV in minutes. Choose a template, fill in your details, and download PDF or Word. Your data stays in your browser.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${googleSans.variable} ${jakarta.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-sans">
        {children}
        <SupportPrompt />
      </body>
    </html>
  );
}
