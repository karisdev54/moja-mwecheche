import Link from "next/link";
import Brand from "@/components/Brand";
import BackButton from "@/components/BackButton";
import ReadingProgress from "@/components/ReadingProgress";
import TocLink from "@/components/TocLink";
import ScrollReveal from "@/components/landing/ScrollReveal";
import { LEGAL, missingLegalDetails } from "@/lib/legal";
import "../app/motion.css";
import "../app/legal.css";

export type Section = { id: string; title: string; body: React.ReactNode };

export function P({ children }: { children: React.ReactNode }) {
  return <p className="text-[15px] leading-relaxed text-gray-800">{children}</p>;
}

export function UL({ children }: { children: React.ReactNode }) {
  return <ul className="list-disc pl-5 space-y-1.5 text-[15px] leading-relaxed text-gray-800">{children}</ul>;
}

export function A({ href, children }: { href: string; children: React.ReactNode }) {
  const cls = "underline font-semibold text-indigo-700";
  if (href.startsWith("mailto:") || href.startsWith("tel:")) {
    return <a href={href} className={cls}>{children}</a>;
  }
  if (href.startsWith("http")) {
    return <a href={href} className={cls} target="_blank" rel="noopener noreferrer">{children}</a>;
  }
  return <Link href={href} className={cls}>{children}</Link>;
}

export function Table({ head, rows }: { head: string[]; rows: React.ReactNode[][] }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-indigo-100">
      <table className="w-full text-left text-sm">
        <thead className="bg-indigo-50">
          <tr>
            {head.map((h) => (
              <th key={h} className="px-3 py-2 font-bold text-gray-900 align-bottom">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className="border-t border-indigo-100 align-top">
              {r.map((c, j) => (
                <td key={j} className="px-3 py-2 text-gray-800">{c}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function LegalPage({
  title,
  intro,
  sections,
  other,
}: {
  title: string;
  intro: React.ReactNode;
  sections: Section[];
  other: { href: string; label: string };
}) {
  const missing = missingLegalDetails();
  return (
    <main className="legal min-h-screen" style={{ background: "var(--bg)" }}>
      <ReadingProgress />
      <ScrollReveal />

      <header className="legal-bar" data-sticky>
        {/* Brand renders its own <Link href="/"> internally — never wrap it. */}
        <Brand size={34} />

        <div className="max-w-2xl mx-auto px-4 h-16 flex items-center gap-3">
          <BackButton />

          <Link href="/login" className="ml-auto glass inline-flex items-center rounded-full px-4 py-2 text-sm font-bold">
            Log in
          </Link>
        </div>
      </header>

      <div className="max-w-2xl mx-auto px-4 pt-5 pb-16 text-gray-900 space-y-5">
        <section className="legal-hero bg-white rounded-3xl shadow p-5 space-y-3">
          <p className="text-xs font-bold uppercase tracking-wider text-indigo-700">{LEGAL.brand}</p>
          <h1 className="text-3xl font-extrabold tracking-tight">{title}</h1>
          <p className="text-sm text-gray-700">Last updated: {LEGAL.updated}</p>
          <div className="space-y-3">{intro}</div>
        </section>

        {process.env.NODE_ENV !== "production" && missing > 0 && (
          <div className="rounded-2xl bg-amber-50 border-2 border-amber-300 text-amber-900 p-4 text-sm font-semibold">
            Draft: {missing} detail{missing === 1 ? "" : "s"} in lib/legal.ts are still in [brackets]. Fill them in before you publish.
            Only you see this note, while developing.
          </div>
        )}

        <details className="bg-white rounded-2xl shadow p-4">
          <summary className="cursor-pointer font-bold">On this page</summary>
          <ol className="mt-3 space-y-1.5 text-sm list-decimal pl-5">
            {sections.map((s) => (
              <li key={s.id}>
                <TocLink id={s.id}>{s.title}</TocLink>
              </li>
            ))}
          </ol>
        </details>

        {sections.map((s, i) => (
          <section
            key={s.id}
            id={s.id}
            data-reveal
            style={{ ["--d" as string]: `${Math.min(i, 3) * 60}ms` } as React.CSSProperties}
            className="bg-white rounded-2xl shadow p-5 space-y-3 scroll-mt-24"
          >
            <h2 className="text-lg font-extrabold tracking-tight">
              {i + 1}. {s.title}
            </h2>
            {s.body}
          </section>
        ))}

        <footer className="text-center text-sm text-gray-700 space-x-4">
          <Link href={other.href} className="underline">{other.label}</Link>
          <Link href="/" className="underline">Home</Link>
        </footer>
      </div>
    </main>
  );
}