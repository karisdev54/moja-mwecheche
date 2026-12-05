"use client";
import { useEffect } from "react";

// Reveals sections as they scroll into view, and gives a sticky header a shadow once the page moves.
// Nothing is hidden unless this runs, and nothing is hidden at all when the phone asks for less motion.
export default function ScrollReveal() {
    useEffect(() => {
        const sticky = Array.from(document.querySelectorAll<HTMLElement>("[data-sticky]"));
        let raf = 0;
        const onScroll = () => {
            if (raf) return;
            raf = requestAnimationFrame(() => {
                raf = 0;
                const on = window.scrollY > 8;
                sticky.forEach((el) => el.classList.toggle("is-scrolled", on));
            });
        };
        onScroll();
        window.addEventListener("scroll", onScroll, { passive: true });

        const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        let io: IntersectionObserver | null = null;
        if (!calm && "IntersectionObserver" in window) {
            const vh = window.innerHeight;
            const observer = new IntersectionObserver(
                (entries) => {
                    entries.forEach((e) => {
                        if (!e.isIntersecting) return;
                        e.target.classList.add("rv-in");
                        observer.unobserve(e.target);
                    });
                },
                { threshold: 0.12, rootMargin: "0px 0px -6% 0px" }
            );
            io = observer;
            document.querySelectorAll<HTMLElement>("[data-reveal]").forEach((el) => {
                if (el.getBoundingClientRect().top < vh * 0.9) return; // already on screen: leave it alone
                el.classList.add("rv");
                observer.observe(el);
            });
        }

        return () => {
            window.removeEventListener("scroll", onScroll);
            if (raf) cancelAnimationFrame(raf);
            io?.disconnect();
        };
    }, []);

    return null;
}