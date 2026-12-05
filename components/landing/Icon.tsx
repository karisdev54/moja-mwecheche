import type { ReactNode } from "react";

export type LandingIconName = "arrow" | "check" | "shield" | "wallet" | "pin" | "car" | "id" | "key" | "bolt" | "star" | "lock" | "clock";

const PATHS: Record<LandingIconName, ReactNode> = {
    arrow: (
        <>
            <path d="M5 12h14" />
            <path d="m12 5 7 7-7 7" />
        </>
    ),
    check: <path d="M20 6 9 17l-5-5" />,
    shield: (
        <>
            <path d="M12 3 4.5 6v5.5c0 4.5 3 7.7 7.5 9.5 4.5-1.8 7.5-5 7.5-9.5V6L12 3Z" />
            <path d="m9 12 2 2 4-5" />
        </>
    ),
    wallet: (
        <>
            <rect x="3" y="6" width="18" height="14" rx="2" />
            <path d="M16 10h5v6h-5a3 3 0 0 1 0-6Z" />
            <path d="M7 6V4h10v2" />
        </>
    ),
    pin: (
        <>
            <path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z" />
            <circle cx="12" cy="10" r="2.5" />
        </>
    ),
    car: (
        <>
            <path d="m5 17-1 2m15-2 1 2M3 13l2-6h14l2 6v5H3v-5Z" />
            <path d="M5 13h14M7 16h.01M17 16h.01" />
        </>
    ),
    id: (
        <>
            <rect x="3" y="5" width="18" height="14" rx="2" />
            <circle cx="8" cy="11" r="2" />
            <path d="M5.5 16c.7-1.5 1.5-2 2.5-2s1.8.5 2.5 2M14 10h4M14 14h3" />
        </>
    ),
    key: <path d="m21 2-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777Zm0 0L15.5 7.5m0 0 3 3L22 7l-3-3m-3.5 3.5L19 4" />,
    bolt: <path d="M13 2 3 14h9l-1 8 10-12h-9l1-8Z" />,
    star: <path d="m12 2 3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2Z" fill="currentColor" />,
    lock: (
        <>
            <rect x="3" y="11" width="18" height="11" rx="2" />
            <path d="M7 11V7a5 5 0 0 1 10 0v4" />
        </>
    ),
    clock: (
        <>
            <circle cx="12" cy="12" r="10" />
            <path d="M12 6v6l4 2" />
        </>
    ),
};

// A tiny server-rendered icon set, so the home page does not load the app's icon library
export default function LandingIcon({ name, size = 20, className }: { name: LandingIconName; size?: number; className?: string }) {
    return (
        <svg
            width={size}
            height={size}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            focusable="false"
            className={className}
        >
            {PATHS[name]}
        </svg>
    );
}