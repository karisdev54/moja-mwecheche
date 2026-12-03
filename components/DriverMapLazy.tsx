"use client";
import dynamic from "next/dynamic";

const DriverMap = dynamic(() => import("@/components/DriverMap"), {
    ssr: false,
    loading: () => <div className="h-full w-full" style={{ background: "var(--bg)" }} aria-busy="true" />,
});

export default DriverMap;
export type { MapPin } from "@/components/DriverMap";