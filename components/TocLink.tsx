"use client";

// A link to a part of the same page. It scrolls smoothly, flashes the section, and does not add a history entry.
export default function TocLink({ id, children }: { id: string; children: React.ReactNode }) {
    return (
        <a
            href={`#${id}`}
            className="underline text-indigo-700"
            onClick={(e) => {
                const el = document.getElementById(id);
                if (!el) return;
                e.preventDefault();
                const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
                el.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "start" });
                window.history.replaceState(null, "", `#${id}`);
                el.classList.remove("legal-flash");
                void el.offsetWidth; // lets the flash start again
                el.classList.add("legal-flash");
                window.setTimeout(() => el.classList.remove("legal-flash"), 1500);
            }}
        >
            {children}
        </a>
    );
}