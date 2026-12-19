"use client";

import { useState } from "react";
import { profileAPI } from "@/lib/axios";
import { useAuth } from "@/context/AuthContext";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import ErrorText from "@/components/ui/ErrorText";

export default function WhatsappForm() {
  const { customer, refreshCustomer } = useAuth();
  const [whatsappNumber, setWhatsappNumber] = useState(customer?.whatsappNumber || "");
  const [altWhatsappNumber, setAltWhatsappNumber] = useState(customer?.altWhatsappNumber || "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    setSaved(false);
    try {
      await profileAPI.updateWhatsapp({
        whatsappNumber: whatsappNumber.trim(),
        altWhatsappNumber: altWhatsappNumber.trim() || null,
      });
      await refreshCustomer();
      setSaved(true);
    } catch (err) {
      setError(err.errors?.[0]?.message || err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <Input
        label="WhatsApp number (with country code)"
        placeholder="+919876543210"
        value={whatsappNumber}
        onChange={(e) => setWhatsappNumber(e.target.value)}
        required
      />
      <Input
        label="Alternate WhatsApp number (optional)"
        placeholder="+91…"
        value={altWhatsappNumber}
        onChange={(e) => setAltWhatsappNumber(e.target.value)}
      />
      <ErrorText>{error}</ErrorText>
      {saved && <p className="text-sm font-semibold text-leaf">✓ Saved</p>}
      <Button type="submit" loading={saving}>Save numbers</Button>
    </form>
  );
}
