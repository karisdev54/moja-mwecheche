"use client";
import { useEffect, useRef, useState } from "react";

export default function ReadingProgress() {
    const bar = useRef<HTMLDivElement>(null);
    const [show, setShow] = useState(false);

    useEffect(() => {
        let raf = 0;
        const update = () => {
            raf = 0;
            const h = document.documentElement;
            const max = h.scrollHeight - h.clientHeight;
            const p = max > 0 ? Math.min(1, window.scrollY / max) : 0;
            if (bar.current) bar.current.style.transform = `scaleX(${p})`;
            setShow(window.scrollY > 700);
        };
        const onScroll = () => {
            if (!raf) raf = requestAnimationFrame(update);
        };
        onScroll();
        window.addEventListener("scroll", onScroll, { passive: true });
        window.addEventListener("resize", onScroll);
        return () => {
            window.removeEventListener("scroll", onScroll);
            window.removeEventListener("resize", onScroll);
            if (raf) cancelAnimationFrame(raf);
        };
    }, []);

    return (
        <>
            <div ref={bar} className="legal-progress" aria-hidden="true" />
            <button
                type="button"
                className={`legal-top ${show ? "on" : ""}`}
                aria-label="Back to top"
                tabIndex={show ? 0 : -1}
                onClick={() => {
                    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
                    window.scrollTo({ top: 0, behavior: calm ? "auto" : "smooth" });
                }}
            >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M12 19V5" />
                    <path d="m5 12 7-7 7 7" />
                </svg>
            </button>
        </>
    );
}