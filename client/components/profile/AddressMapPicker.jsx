"use client";

import "leaflet/dist/leaflet.css";
import { useEffect, useRef, useState } from "react";
import { profileAPI } from "@/lib/axios";
import { useAuth } from "@/context/AuthContext";
import Modal from "@/components/ui/Modal";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import ErrorText from "@/components/ui/ErrorText";

// Kolkata localities for quick pin drops / search suggestions.
const LOCALITIES = [
  { name: "Esplanade", lat: 22.5645, lng: 88.3517, pincode: "700069" },
  { name: "College Street", lat: 22.5749, lng: 88.3639, pincode: "700073" },
  { name: "Lake Market", lat: 22.5119, lng: 88.3494, pincode: "700029" },
  { name: "Jadavpur", lat: 22.4995, lng: 88.3697, pincode: "700032" },
  { name: "Salt Lake", lat: 22.5867, lng: 88.4172, pincode: "700091" },
  { name: "New Town", lat: 22.5756, lng: 88.4798, pincode: "700156" },
  { name: "Howrah", lat: 22.5958, lng: 88.2636, pincode: "711101" },
  { name: "Dum Dum", lat: 22.6213, lng: 88.4179, pincode: "700028" },
];
const KOLKATA = { lat: 22.5726, lng: 88.3639 };
const LABELS = ["Home", "Hostel", "Office", "Other"];

/**
 * Amazon-style address picker: map with a centre pin, area search,
 * current location, then label / house / landmark / area / PIN form.
 * Saves through the profile API and selects the address as default
 * when `selectOnSave` is set.
 */
export default function AddressMapPicker({ open, onClose, address = null, onSaved, selectOnSave = true }) {
  const { refreshCustomer } = useAuth();
  const mapEl = useRef(null);
  const mapRef = useRef(null);
  const [pin, setPin] = useState(KOLKATA);
  const [mapReady, setMapReady] = useState(false);
  const [mapFailed, setMapFailed] = useState(false);
  const [query, setQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [form, setForm] = useState({ label: "Home", house: "", line1: "", area: "", landmark: "", pincode: "" });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  // Initialise form + pin when opened (adjust state during render,
  // per React docs, instead of an effect).
  const openKey = open ? address?._id || "new" : null;
  const [lastOpenKey, setLastOpenKey] = useState(null);
  if (openKey !== lastOpenKey) {
    setLastOpenKey(openKey);
    if (open) {
      setError("");
      setQuery("");
      if (address) {
        setForm({
          label: address.label || "Home",
          house: address.house || "",
          line1: address.line1 || "",
          area: address.area || "",
          landmark: address.landmark || "",
          pincode: address.pincode || "",
        });
        setPin(address.lat && address.lng ? { lat: address.lat, lng: address.lng } : KOLKATA);
      } else {
        setForm({ label: "Home", house: "", line1: "", area: "", landmark: "", pincode: "" });
        setPin(KOLKATA);
      }
    }
  }

  // Build the Leaflet map (dynamic import: Leaflet needs window).
  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    (async () => {
      try {
        const L = (await import("leaflet")).default;
        if (cancelled || !mapEl.current || mapRef.current) return;
        const map = L.map(mapEl.current, { zoomControl: true }).setView([pin.lat, pin.lng], 15);
        L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
          maxZoom: 19,
          attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        })
          .on("tileerror", () => setMapFailed(true))
          .addTo(map);
        map.on("moveend", () => {
          const c = map.getCenter();
          setPin({ lat: Number(c.lat.toFixed(6)), lng: Number(c.lng.toFixed(6)) });
        });
        mapRef.current = map;
        setMapReady(true);
        setTimeout(() => map.invalidateSize(), 60);
      } catch {
        setMapFailed(true);
      }
    })();
    return () => {
      cancelled = true;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
        setMapReady(false);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const movePin = (lat, lng, areaName, pincode) => {
    setPin({ lat, lng });
    mapRef.current?.setView([lat, lng], 16, { animate: true });
    setForm((f) => ({
      ...f,
      area: areaName || f.area,
      pincode: pincode || f.pincode,
      line1: f.line1 || (areaName ? `${areaName}, Kolkata` : f.line1),
    }));
  };

  const useCurrentLocation = () => {
    if (!navigator.geolocation) {
      setError("Location isn't available in this browser — search your area instead.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => movePin(Number(pos.coords.latitude.toFixed(6)), Number(pos.coords.longitude.toFixed(6))),
      () => setError("Couldn't get your location. Search your area or move the pin instead."),
      { timeout: 8000 }
    );
  };

  const suggestions = LOCALITIES.filter((l) =>
    l.name.toLowerCase().includes(query.trim().toLowerCase())
  );

  const searchArea = async (e) => {
    e.preventDefault();
    const q = query.trim();
    if (!q) return;
    const local = LOCALITIES.find((l) => l.name.toLowerCase() === q.toLowerCase());
    if (local) return movePin(local.lat, local.lng, local.name, local.pincode);
    setSearching(true);
    setError("");
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=in&q=${encodeURIComponent(q + ", Kolkata")}`
      );
      const data = await res.json();
      if (!data?.length) throw new Error("not found");
      movePin(Number(Number(data[0].lat).toFixed(6)), Number(Number(data[0].lon).toFixed(6)), q);
    } catch {
      setError(`Couldn't find "${q}". Try a locality below or move the pin.`);
    } finally {
      setSearching(false);
    }
  };

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    const payload = {
      ...form,
      line1: form.line1.trim(),
      pincode: form.pincode.trim(),
      lat: pin.lat,
      lng: pin.lng,
    };
    try {
      const { data } = address
        ? await profileAPI.updateAddress(address._id, payload)
        : await profileAPI.addAddress(payload);
      let addresses = data.addresses || [];
      const saved = address
        ? addresses.find((a) => a._id === address._id)
        : addresses[addresses.length - 1];
      if (selectOnSave && saved && !saved.isDefault) {
        const res = await profileAPI.setDefaultAddress(saved._id);
        addresses = res.data.addresses || addresses;
      }
      await refreshCustomer();
      onSaved?.(addresses, saved?._id);
      onClose?.();
    } catch (err) {
      setError(err.errors?.[0]?.message || err.message || "Could not save the address.");
    } finally {
      setSaving(false);
    }
  };

  const set = (name) => (e) => setForm((f) => ({ ...f, [name]: e.target.value }));

  return (
    <Modal open={open} onClose={onClose} title={address ? "Edit address" : "Add delivery address"} wide>
      {/* Search */}
      <form onSubmit={searchArea} className="flex gap-2">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search your area — Salt Lake, Jadavpur…"
          className="min-w-0 flex-1 rounded-full border-2 border-ink/15 bg-paper px-4 py-2.5 outline-none focus:border-flame"
          aria-label="Search area"
        />
        <Button type="submit" loading={searching}>Search</Button>
      </form>
      <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto pb-1">
        {suggestions.map((l) => (
          <button
            key={l.name}
            type="button"
            onClick={() => movePin(l.lat, l.lng, l.name, l.pincode)}
            className="shrink-0 rounded-full border-2 border-ink/15 bg-paper px-3.5 py-1.5 text-sm font-semibold hover:border-flame hover:text-flame"
          >
            📍 {l.name}
          </button>
        ))}
      </div>

      {/* Map with centre pin */}
      <div className="relative mt-3 overflow-hidden rounded-3xl border-2 border-ink/15">
        <div ref={mapEl} className="h-64 w-full bg-orange-100 sm:h-72" aria-label="Map — move it so the pin sits on your location" />
        <div className="pointer-events-none absolute inset-0 grid place-items-center" aria-hidden>
          <span className="-translate-y-3 text-4xl drop-shadow-[0_6px_6px_rgba(0,0,0,0.35)]">📍</span>
        </div>
        <button
          type="button"
          onClick={useCurrentLocation}
          className="absolute bottom-3 right-3 z-[500] rounded-full bg-paper px-4 py-2 text-sm font-bold shadow-lg border border-ink/10 hover:text-flame"
        >
          ◎ Use my current location
        </button>
        {(!mapReady || mapFailed) && (
          <p className="absolute left-3 top-3 z-[500] max-w-[70%] rounded-xl bg-paper/95 px-3 py-2 text-xs font-medium text-ink/70 shadow">
            {mapFailed
              ? "Map tiles couldn't load — pick a locality above, the pin still saves."
              : "Loading map of Kolkata…"}
          </p>
        )}
      </div>
      <p className="mt-2 text-center text-sm font-medium text-ink/60">
        Move the map so the pin is on your spot · {pin.lat.toFixed(4)}, {pin.lng.toFixed(4)}
      </p>

      {/* Address form */}
      <form onSubmit={save} className="mt-4 space-y-4">
        <div>
          <span className="mb-2 block text-sm font-semibold">Save as</span>
          <div className="flex flex-wrap gap-2">
            {LABELS.map((label) => (
              <button
                key={label}
                type="button"
                aria-pressed={form.label === label}
                onClick={() => setForm((f) => ({ ...f, label }))}
                className={`rounded-full border-2 px-4 py-1.5 font-semibold transition ${
                  form.label === label ? "border-flame bg-flame text-white" : "border-ink/15 bg-paper hover:border-flame"
                }`}
              >
                {label === "Home" ? "🏠" : label === "Hostel" ? "🎓" : label === "Office" ? "💼" : "📍"} {label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="House / flat no." placeholder="Flat 4B, 2nd floor" value={form.house} onChange={set("house")} />
          <Input label="PIN code" placeholder="700091" inputMode="numeric" maxLength={6} value={form.pincode} onChange={set("pincode")} />
        </div>
        <Input
          label="Address"
          placeholder="Street, building, locality"
          value={form.line1}
          onChange={set("line1")}
          required
          minLength={5}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Area" placeholder="Salt Lake" value={form.area} onChange={set("area")} />
          <Input label="Landmark (optional)" placeholder="Near City Centre" value={form.landmark} onChange={set("landmark")} />
        </div>

        <ErrorText>{error}</ErrorText>
        <Button type="submit" loading={saving} className="w-full py-3.5 text-base">
          📍 Deliver to this location
        </Button>
      </form>
    </Modal>
  );
}
