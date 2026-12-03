"use client";
import { preconnect } from "react-dom";
import AdminToaster from "@/components/AdminToaster";
import BottomNav from "@/components/BottomNav";
import DialogHost from "@/components/DialogHost";
import MfaGate from "@/components/MfaGate";
import NotificationListener from "@/components/NotificationListener";
import OfflineGate from "@/components/OfflineGate";
import PhoneGate from "@/components/PhoneGate";
import PushSync from "@/components/PushSync";
import SuspensionGate from "@/components/SuspensionGate";
import Toaster from "@/components/Toaster";

// Everything the signed-in app needs. The public pages never load this file.
export default function AppGates() {
    const db = process.env.NEXT_PUBLIC_SUPABASE_URL;
    if (db) preconnect(db, { crossOrigin: "anonymous" }); // start the connection early
    preconnect("https://api.mapbox.com", { crossOrigin: "anonymous" });

    return (
        <>
            <OfflineGate />
            <Toaster />
            <AdminToaster />
            <DialogHost />
            <SuspensionGate />
            <MfaGate />
            <PhoneGate />
            <NotificationListener />
            <PushSync />
            <BottomNav />
        </>
    );
}