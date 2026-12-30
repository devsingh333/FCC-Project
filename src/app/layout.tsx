import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Navbar } from "@/components/Navbar";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "CloudWise — Service-Model & Cloud Cost Advisor | ABES Cloud Hackathon",
  description:
    "Problem 2 (CloudWise): Service-model recommendation, monthly ABES Cloud cost comparison, 24-hour elasticity simulator, and scenario comparison.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-slate-50 text-slate-900 font-sans">
        <Navbar />
        <main className="flex-1">{children}</main>
        <footer className="border-t border-slate-200 bg-white py-5 mt-12">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
            <p>
              <span className="font-semibold text-slate-700">CloudWise</span> ·
              Problem 2 · Fundamental Cloud Computing (25VA302) · ABES Engineering
              College
            </p>
            <p>
              Built by <span className="font-medium text-slate-700">DEV SINGH</span>{" "}
              · Roll No: <span className="font-mono">2500320100430</span> ·{" "}
              <span>CSE-14</span> · Simulated ABES Cloud Rate Card (₹0 real billing)
            </p>
          </div>
        </footer>
      </body>
    </html>
  );
}
