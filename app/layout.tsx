import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Family Tree Visualizer",
  description: "A beautiful way to explore and share your family tree."
};

export default function RootLayout({
  children
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="h-full">
      <body className="min-h-full bg-slate-950 text-slate-50 antialiased">
        <div className="fixed inset-0 -z-10 bg-gradient-to-br from-emerald-500/10 via-slate-900 to-sky-500/10" />
        <div className="fixed -left-20 top-40 h-72 w-72 rounded-full bg-emerald-500/10 blur-3xl" />
        <div className="fixed right-0 bottom-20 h-72 w-72 rounded-full bg-sky-500/10 blur-3xl" />
        <main className="relative mx-auto flex min-h-screen max-w-6xl flex-col px-4 pb-10 pt-8 sm:px-6 lg:px-8">
          {children}
        </main>
      </body>
    </html>
  );
}


