import type { Metadata } from "next";
import { Fraunces, Inter } from "next/font/google";
import Sidebar from "@/components/Sidebar";
import { MobileMasthead, MobileTabbar } from "@/components/MobileNav";
import { LibraryProvider } from "@/lib/LibraryContext";
import "./globals.css";

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  display: "swap",
  style: ["normal", "italic"],
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "AfterTheBook — What stays after the last page.",
  description:
    "A private room, filled with books — and the thoughts that remained after reading them.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${fraunces.variable} ${inter.variable}`}>
      <body className="bg-paper text-ink antialiased">
        <LibraryProvider>
        <div className="min-h-screen md:flex md:items-stretch">
          <Sidebar />
          <div className="min-w-0 flex-1">
            <MobileMasthead />
            {/* Spacious reading column; bottom padding clears the mobile tab bar */}
            <main className="mx-auto w-full max-w-reading px-5 pb-28 pt-10 md:px-10 md:pb-20 md:pt-14">
              {children}
            </main>
            <MobileTabbar />
          </div>
        </div>
        </LibraryProvider>
      </body>
    </html>
  );
}
