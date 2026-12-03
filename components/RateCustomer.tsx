"use client";
import { useState } from "react";
import { supabase } from "@/lib/supabase";
import { Icon } from "@/components/AdminUI";
import { friendlyError } from "@/lib/net";
import { toast } from "@/lib/toast";

const WORDS = ["", "Poor", "Fair", "Good", "Very good", "Excellent"];

export default function RateCustomer({ bookingId, onDone }: { bookingId: string; onDone: () => void }) {
    const [rating, setRating] = useState(0);
    const [comment, setComment] = useState("");
    const [busy, setBusy] = useState(false);
    const [msg, setMsg] = useState("");

    const send = async () => {
        if (busy) return;
        if (rating < 1) return setMsg("Choose a rating from 1 to 5.");
        setBusy(true);
        setMsg("");
        const { error } = await supabase.rpc("rate_customer", {
            p_booking: bookingId,
            p_rating: rating,
            p_comment: comment.trim() || null,
        });
        setBusy(false);
        if (error) return setMsg(friendlyError(error.message));
        toast("Thanks for rating this customer", { tone: "ok" });
        onDone();
    };

    return (
        <div className="space-y-3">
            <p className="text-sm font-bold">How was this customer?</p>
            <div className="flex items-center gap-1" role="radiogroup" aria-label="Rating">
                {[1, 2, 3, 4, 5].map((n) => (
                    <button
                        key={n}
                        type="button"
                        role="radio"
                        aria-checked={rating === n}
                        aria-label={`${n} star${n === 1 ? "" : "s"}`}
                        onClick={() => {
                            setRating(n);
                            setMsg("");
                        }}
                        className="w-10 h-10 flex items-center justify-center rounded-xl active:scale-90 transition-transform"
                        style={{ color: n <= rating ? "#f59e0b" : "#9ca3af" }}
                    >
                        <Icon name="star" className="w-7 h-7" size={28} />
                    </button>
                ))}
                {rating > 0 && <span className="ml-2 text-sm font-semibold text-gray-800">{WORDS[rating]}</span>}
            </div>

            <input
                className="w-full border-2 border-indigo-200 rounded-xl p-3 bg-white text-sm"
                maxLength={200}
                placeholder="A short note (optional). Customers never see it."
                value={comment}
                onChange={(e) => {
                    setComment(e.target.value);
                    setMsg("");
                }}
            />

            {msg && <p className="slide-in text-sm font-semibold text-red-600">{msg}</p>}

            <button
                onClick={send}
                disabled={busy || rating < 1}
                className="btn-shine grad-bg w-full text-white font-bold rounded-xl p-3 shadow disabled:opacity-60 active:scale-[0.98] flex items-center justify-center gap-2"
            >
                {busy && <span className="w-4 h-4 rounded-full border-2 border-white/40 border-t-white animate-spin" />}
                {busy ? "Sending..." : "Send rating"}
            </button>
        </div>
    );
}