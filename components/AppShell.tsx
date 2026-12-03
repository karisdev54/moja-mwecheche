"use client";
import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";

// Split into its own file, and never even requested on the public pages
const Gates = dynamic(() => import("@/components/AppGates"));
const PUBLIC = ["/", "/terms", "/privacy"];

export default function AppShell() {
    const path = usePathname();
    if (PUBLIC.includes(path)) return null;
    return <Gates />;
}