"use client";
import { useEffect, useId, useRef, useState } from "react";
import { retrievePlace, suggestPlaces, type LngLat, type Place, type Suggestion } from "@/lib/mapbox";
import { Icon } from "@/components/AdminUI";
import { friendlyError } from "@/lib/net";

const KIND: Record<string, string> = {
  poi: "Landmark",
  address: "Address",
  street: "Street",
  neighborhood: "Area",
  locality: "Town",
  place: "Town",
};

const newSession = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `s-${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;

export default function PlaceSearch({
  value,
  picked,
  near,
  placeholder,
  onTextChange,
  onPick,
}: {
  value: string;
  picked: boolean;
  near?: LngLat;
  placeholder?: string;
  onTextChange: (v: string) => void;
  onPick: (p: Place) => void;
}) {
  const [items, setItems] = useState<Suggestion[]>([]);
  const [busy, setBusy] = useState(false);
  const [searching, setSearching] = useState(false);
  const [err, setErr] = useState("");
  const [open, setOpen] = useState(false);
  const [hi, setHi] = useState(-1);
  const session = useRef("");
  const box = useRef<HTMLDivElement>(null);
  const listId = useId();
  const nearLng = near?.[0];
  const nearLat = near?.[1];

  const ensure = () => {
    if (!session.current) session.current = newSession();
    return session.current;
  };

  useEffect(() => {
    if (picked || value.trim().length < 3) return;
    let active = true;
    const t = setTimeout(() => {
      setSearching(true);
      setErr("");
      const prox: LngLat | undefined = nearLng !== undefined && nearLat !== undefined ? [nearLng, nearLat] : undefined;
      suggestPlaces(value, ensure(), prox)
        .then((r) => {
          if (active) setItems(r);
        })
        .catch((e) => {
          if (!active) return;
          setItems([]);
          setErr(friendlyError(e instanceof Error ? e.message : "The search did not work. Please try again."));
        })
        .finally(() => {
          if (active) setSearching(false);
        });
    }, 350);
    return () => {
      active = false;
      clearTimeout(t);
    };
  }, [value, picked, nearLng, nearLat]);

  // Close the list when the person taps somewhere else
  useEffect(() => {
    const onDown = (e: PointerEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, []);

  const choose = async (s: Suggestion) => {
    setBusy(true);
    setErr("");
    let p: Place | null = null;
    try {
      p = await retrievePlace(s.id, ensure());
    } catch (e) {
      setErr(friendlyError(e instanceof Error ? e.message : ""));
    }
    setBusy(false);
    if (!p) {
      setErr((cur) => cur || "Could not load that place. Try another, or choose it on the map.");
      return;
    }
    setItems([]);
    setOpen(false);
    setHi(-1);
    session.current = ""; // the next search starts a fresh session
    onPick(p);
  };

  const list = !picked && value.trim().length >= 3 ? items : [];
  const showList = open && list.length > 0;
  const tooShort = !picked && value.trim().length > 0 && value.trim().length < 3;

  const onKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Escape") return setOpen(false);
    if (!showList) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setHi((h) => (h + 1) % list.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHi((h) => (h <= 0 ? list.length - 1 : h - 1));
    } else if (e.key === "Enter" && hi >= 0) {
      e.preventDefault();
      void choose(list[hi]);
    }
  };

  return (
    <div ref={box} className="relative">
      <div className="relative">
        <span className="absolute inset-y-0 left-0 w-11 flex items-center justify-center text-indigo-500 pointer-events-none">
          <Icon name="search" className="w-5 h-5" />
        </span>
        <input
          role="combobox"
          aria-expanded={showList}
          aria-controls={listId}
          aria-autocomplete="list"
          autoComplete="off"
          className="w-full border-2 border-indigo-200 rounded-xl p-3 pl-11 pr-11 bg-white text-gray-900"
          placeholder={placeholder ?? "Search a landmark, mall, estate or street"}
          value={value}
          disabled={busy}
          onFocus={() => setOpen(true)}
          onKeyDown={onKey}
          onChange={(e) => {
            onTextChange(e.target.value);
            setOpen(true);
            setHi(-1);
          }}
        />
        <span className="absolute inset-y-0 right-0 w-11 flex items-center justify-center">
          {searching || busy ? (
            <span className="w-4 h-4 rounded-full border-2 border-indigo-200 border-t-indigo-700 animate-spin" />
          ) : picked ? (
            <span className="text-green-600">
              <Icon name="tick" className="w-5 h-5" />
            </span>
          ) : value ? (
            <button
              type="button"
              aria-label="Clear"
              onClick={() => {
                onTextChange("");
                setItems([]);
              }}
              className="w-8 h-8 rounded-full flex items-center justify-center text-gray-700 active:scale-90"
            >
              <Icon name="close" className="w-4 h-4" />
            </button>
          ) : null}
        </span>
      </div>

      {tooShort && <p className="text-xs text-gray-700 mt-1">Type at least 3 letters to search.</p>}
      {err && <p className="text-xs font-semibold text-red-600 mt-1">{err}</p>}

      {showList && (
        <ul
          id={listId}
          role="listbox"
          className="absolute z-20 left-0 right-0 mt-1 bg-white border-2 border-indigo-200 rounded-xl shadow-lg max-h-56 overflow-y-auto"
        >
          {list.map((s, i) => (
            <li key={s.id} role="option" aria-selected={i === hi}>
              <button
                type="button"
                onClick={() => void choose(s)}
                onMouseEnter={() => setHi(i)}
                className={`w-full text-left px-3 py-2.5 text-sm text-gray-900 border-b border-indigo-100 last:border-b-0 ${
                  i === hi ? "bg-indigo-50" : "hover:bg-indigo-50"
                }`}
              >
                <span className="flex items-center justify-between gap-2">
                  <span className="font-semibold">{s.name}</span>
                  <span className="text-[10px] font-bold uppercase text-indigo-700">{KIND[s.kind] ?? ""}</span>
                </span>
                <span className="block text-xs text-gray-700">{s.address}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}